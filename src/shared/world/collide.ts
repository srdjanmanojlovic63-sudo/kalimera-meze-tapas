/**
 * 2.5D-kollision: alla fasta föremål är vertikala prismor (låda, cylinder, triangel) med
 * bottenhöjd och topphöjd. Lådor kan ha lutande ovansida (ramper/trappor/tak).
 * Enkelt, snabbt och helt deterministiskt – perfekt för stad, hus och spelarbyggen.
 */
import { clamp } from '../math.ts';
import type { Gang } from './gang.ts';
import type { Lina } from './takmatt.ts';

export const SK_BOX = 0, SK_CYL = 1, SK_TRI = 2;

export const F_MOVE = 1;   // stoppar rörelse
export const F_SHOT = 2;   // stoppar kulor
export const F_SIGHT = 4;  // stoppar sikt
export const F_GLASS = 8;  // glas – kan krossas
export const F_WATERY = 16;
export const F_NOBUILD = 32;
export const F_LOS = 64;   // lös sak som en bil kör omkull (se data/losa.ts)
export const F_LADDER = 128; // stege: stoppar ingenting, går bara att klättra på
export const F_BRANT = 256;  // så brant att man glider av (mansardtakens sidor)
export const F_MJUK = 512;   // mjukt att landa på: sopor, kartonger, tyg
export const F_SOLID = F_MOVE | F_SHOT | F_SIGHT;

export type SurfaceMat = 'stone' | 'wood' | 'metal' | 'glass' | 'dirt' | 'grass' | 'flesh' | 'cloth' | 'water' | 'sand';

export interface Shape {
  id: number;
  k: 0 | 1 | 2;
  x: number; z: number;
  y0: number; y1: number;
  /** Halva måtten. För cylinder är hx = radien. */
  hx: number; hz: number;
  /** cos/sin för yaw */
  c: number; s: number;
  /** Lutning: ovansidan är y1 + slope * lokal z / hz (går från y1-slope till y1+slope). */
  slope: number;
  /** Tjocklek för lutande skivor (tak). 0 = massiv kil ner till y0. */
  th: number;
  /** Triangel: tre lokala hörn (x,z) motsols. */
  pts: number[] | null;
  f: number;
  mat: SurfaceMat;
  /** Ägande entitet (byggdel, dörr, fordon) eller 0 för statisk värld. */
  own: number;
  r: number;
  q: number;
}

/** En lös sak: hur mycket den bromsar, vilken fart som krävs och dess former. */
export interface LosForm { m: number; v: number; s: Shape[] }
/** Bilen som körde på den. */
export interface LosBil { id: number; k: string; x: number; y: number; z: number; yaw: number; vx: number; vz: number }

export interface RayHit {
  t: number;
  x: number; y: number; z: number;
  nx: number; ny: number; nz: number;
  shape: Shape | null; // null = terräng
  /** Träffen är inne i en grävd gång. front = jorden längst in, där man gräver */ gang?: Gang; front?: boolean;
}

const CELL = 4;
const GRID = 176; // 704 m
const HALF = (GRID * CELL) / 2;

export function boxShape(x: number, z: number, y0: number, y1: number, hx: number, hz: number, yaw = 0, f = F_SOLID, mat: SurfaceMat = 'stone', own = 0): Shape {
  return { id: 0, k: SK_BOX, x, z, y0, y1, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), slope: 0, th: 0, pts: null, f, mat, own, r: Math.hypot(hx, hz), q: 0 };
}
/** Ramp/trappa/tak. Stiger längs lokal +z från yLow till yHigh. th=0 ger massiv kil. */
export function rampShape(x: number, z: number, yLow: number, yHigh: number, hx: number, hz: number, yaw: number, th = 0, f = F_SOLID, mat: SurfaceMat = 'stone', own = 0): Shape {
  const s = boxShape(x, z, yLow - (th > 0 ? th : 0.3), (yLow + yHigh) / 2, hx, hz, yaw, f, mat, own);
  s.slope = (yHigh - yLow) / 2; s.th = th;
  return s;
}
export function cylShape(x: number, z: number, y0: number, y1: number, r: number, f = F_SOLID, mat: SurfaceMat = 'stone', own = 0): Shape {
  return { id: 0, k: SK_CYL, x, z, y0, y1, hx: r, hz: r, c: 1, s: 0, slope: 0, th: 0, pts: null, f, mat, own, r, q: 0 };
}
export function triShape(x: number, z: number, y0: number, y1: number, pts: number[], yaw: number, f = F_SOLID, mat: SurfaceMat = 'stone', own = 0): Shape {
  let r = 0;
  for (let i = 0; i < 6; i += 2) r = Math.max(r, Math.hypot(pts[i]!, pts[i + 1]!));
  return { id: 0, k: SK_TRI, x, z, y0, y1, hx: r, hz: r, c: Math.cos(yaw), s: Math.sin(yaw), slope: 0, th: 0, pts, f, mat, own, r, q: 0 };
}

/** Lokala koordinater för en världspunkt. Yaw roterar motsols sett uppifrån med +z söderut. */
export function toLocal(s: Shape, x: number, z: number): [number, number] {
  const dx = x - s.x, dz = z - s.z;
  return [dx * s.c - dz * s.s, dx * s.s + dz * s.c];
}
export function toWorldDir(s: Shape, lx: number, lz: number): [number, number] {
  return [lx * s.c + lz * s.s, -lx * s.s + lz * s.c];
}

export class CollisionWorld {
  private cells: (Shape[] | undefined)[] = new Array(GRID * GRID);
  private stamp = 1;
  private nextId = 1;
  shapes = new Map<number, Shape>();
  /** Rörliga hinder (fordon). Testas linjärt. */
  dynamic: Shape[] = [];
  /** Stegar. De ligger utanför rutnätet, så inget annat märker av dem. */
  stegar: Shape[] = [];
  /** Linorna mellan taken, i nummerordning. */
  linor: Lina[] = [];
  /** Grävda gångar under marken. Den som är där nere ser, skjuter och går bara i sin egen gång. */
  gangar: Gang[] = [];
  /** Lösa saker, efter nummer i kartans lista över rekvisita. */
  losa = new Map<number, LosForm>();
  /** Anropas när en bil kör omkull något löst. broms = så stor del av farten som är kvar efteråt. */
  onLos: ((i: number, c: LosBil, broms: number) => void) | null = null;
  constructor(public height: (x: number, z: number) => number) {}

  private ci(v: number): number { return clamp(Math.floor((v + HALF) / CELL), 0, GRID - 1); }

  add(s: Shape): Shape {
    s.id = this.nextId++;
    this.shapes.set(s.id, s);
    if (s.f === F_LADDER) { this.stegar.push(s); return s; }
    const x0 = this.ci(s.x - s.r), x1 = this.ci(s.x + s.r), z0 = this.ci(s.z - s.r), z1 = this.ci(s.z + s.r);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const i = z * GRID + x;
      (this.cells[i] ??= []).push(s);
    }
    return s;
  }

  remove(s: Shape): void {
    if (!this.shapes.delete(s.id)) return;
    if (s.f === F_LADDER) { const i = this.stegar.indexOf(s); if (i >= 0) this.stegar.splice(i, 1); return; }
    const x0 = this.ci(s.x - s.r), x1 = this.ci(s.x + s.r), z0 = this.ci(s.z - s.r), z1 = this.ci(s.z + s.r);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const a = this.cells[z * GRID + x];
      if (!a) continue;
      const k = a.indexOf(s);
      if (k >= 0) { a[k] = a[a.length - 1]!; a.pop(); }
    }
  }

  /** Alla former vars celler överlappar rutan. Varje form högst en gång. */
  query(x0: number, z0: number, x1: number, z1: number, out: Shape[]): Shape[] {
    out.length = 0;
    const st = ++this.stamp;
    const a = this.ci(x0), b = this.ci(x1), c = this.ci(z0), d = this.ci(z1);
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) {
      const list = this.cells[z * GRID + x];
      if (!list) continue;
      for (let i = 0; i < list.length; i++) {
        const s = list[i]!;
        if (s.q === st) continue;
        s.q = st;
        out.push(s);
      }
    }
    for (const s of this.dynamic) if (s.x + s.r > x0 && s.x - s.r < x1 && s.z + s.r > z0 && s.z - s.r < z1) out.push(s);
    return out;
  }

  /** Ovansidans höjd i en given världspunkt (utan kontroll att punkten ligger inom formen). */
  topAt(s: Shape, x: number, z: number): number {
    if (s.slope === 0) return s.y1;
    const lz = (x - s.x) * s.s + (z - s.z) * s.c;
    return s.y1 + s.slope * clamp(lz / s.hz, -1, 1);
  }

  /** Är cirkeln (x,z,r) i kontakt med formens fotavtryck? */
  overlapXZ(s: Shape, x: number, z: number, r: number): boolean {
    if (s.k === SK_CYL) return (x - s.x) ** 2 + (z - s.z) ** 2 < (s.hx + r) ** 2;
    const [lx, lz] = toLocal(s, x, z);
    if (s.k === SK_BOX) {
      const dx = Math.max(Math.abs(lx) - s.hx, 0), dz = Math.max(Math.abs(lz) - s.hz, 0);
      return dx * dx + dz * dz < r * r;
    }
    const p = s.pts!;
    let max = -1e9;
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      const ax = p[i * 2]!, az = p[i * 2 + 1]!, bx = p[j * 2]!, bz = p[j * 2 + 1]!;
      const ex = bx - ax, ez = bz - az, l = Math.hypot(ex, ez);
      const d = ((lx - ax) * ez - (lz - az) * ex) / l;
      if (d > max) max = d;
    }
    return max < r;
  }

  private tmp: Shape[] = [];

  /**
   * Högsta gångbara yta under en cirkel, sökt nedåt från yMax.
   * Returnerar höjd och formen (null = terräng).
   */
  ground(x: number, z: number, r: number, yMax: number, ignoreOwn = 0): { y: number; s: Shape | null } {
    let y = this.height(x, z), best: Shape | null = null;
    const list = this.query(x - r, z - r, x + r, z + r, this.tmp);
    for (const s of list) {
      if (!(s.f & F_MOVE) || (ignoreOwn && s.own === ignoreOwn)) continue;
      const top = this.topAt(s, x, z);
      if (top > yMax || top <= y || !this.overlapXZ(s, x, z, r)) continue;
      y = top; best = s;
    }
    return { y, s: best };
  }

  /** Lägsta undersida ovanför yMin inom cirkeln (tak). */
  ceiling(x: number, z: number, r: number, yMin: number, ignoreOwn = 0): number {
    let y = 1e9;
    const list = this.query(x - r, z - r, x + r, z + r, this.tmp);
    for (const s of list) {
      if (!(s.f & F_MOVE) || (ignoreOwn && s.own === ignoreOwn)) continue;
      const b = s.th > 0 ? this.topAt(s, x, z) - s.th : s.y0;
      if (b < yMin || b >= y || !this.overlapXZ(s, x, z, r)) continue;
      y = b;
    }
    return y;
  }

  /**
   * Knuffar ut en stående cylinder ur alla former i höjdspannet [yLo,yHi].
   * Muterar p. Returnerar sant om något träffades, med total normal i n.
   */
  pushOut(p: { x: number; z: number }, r: number, yLo: number, yHi: number, n: { x: number; z: number }, ignoreOwn = 0): boolean {
    let hit = false;
    n.x = 0; n.z = 0;
    for (let it = 0; it < 4; it++) {
      const list = this.query(p.x - r, p.z - r, p.x + r, p.z + r, this.tmp);
      let any = false;
      for (const s of list) {
        if (!(s.f & F_MOVE) || (ignoreOwn && s.own === ignoreOwn)) continue;
        const top = s.slope !== 0 ? this.topAt(s, p.x, p.z) : s.y1;
        const bot = s.th > 0 ? top - s.th : s.y0;
        if (top <= yLo || bot >= yHi) continue;
        let nx = 0, nz = 0, depth = 0;
        if (s.k === SK_CYL) {
          const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), R = s.hx + r;
          if (d >= R) continue;
          if (d > 1e-5) { nx = dx / d; nz = dz / d; } else { nx = 1; }
          depth = R - d;
        } else if (s.k === SK_BOX) {
          const [lx, lz] = toLocal(s, p.x, p.z);
          const qx = clamp(lx, -s.hx, s.hx), qz = clamp(lz, -s.hz, s.hz);
          const dx = lx - qx, dz = lz - qz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          let lnx = 0, lnz = 0;
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2); lnx = dx / d; lnz = dz / d; depth = r - d;
          } else {
            const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz);
            if (px < pz) { lnx = lx < 0 ? -1 : 1; depth = px + r; } else { lnz = lz < 0 ? -1 : 1; depth = pz + r; }
          }
          [nx, nz] = toWorldDir(s, lnx, lnz);
        } else {
          const [lx, lz] = toLocal(s, p.x, p.z);
          const q = s.pts!;
          let max = -1e9, mx = 0, mz = 0;
          for (let i = 0; i < 3; i++) {
            const j = (i + 1) % 3;
            const ax = q[i * 2]!, az = q[i * 2 + 1]!, ex = q[j * 2]! - ax, ez = q[j * 2 + 1]! - az, l = Math.hypot(ex, ez);
            const d = ((lx - ax) * ez - (lz - az) * ex) / l;
            if (d > max) { max = d; mx = ez / l; mz = -ex / l; }
          }
          if (max >= r) continue;
          depth = r - max;
          [nx, nz] = toWorldDir(s, mx, mz);
        }
        p.x += nx * depth; p.z += nz * depth;
        n.x += nx; n.z += nz;
        any = hit = true;
      }
      if (!any) break;
    }
    return hit;
  }

  /** Skärning stråle mot en form. Returnerar t eller -1, normal i out. */
  rayShape(s: Shape, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, out: { x: number; y: number; z: number }): number {
    if (s.k === SK_CYL) {
      const px = ox - s.x, pz = oz - s.z;
      const a = dx * dx + dz * dz, b = px * dx + pz * dz, c = px * px + pz * pz - s.hx * s.hx;
      let best = -1;
      if (a > 1e-9) {
        const D = b * b - a * c;
        if (D < 0) return -1;
        const t = (-b - Math.sqrt(D)) / a;
        if (t >= 0 && t < max) {
          const y = oy + dy * t;
          if (y >= s.y0 && y <= s.y1) { best = t; out.x = (px + dx * t) / s.hx; out.y = 0; out.z = (pz + dz * t) / s.hx; }
        }
      }
      if (best < 0 && Math.abs(dy) > 1e-9) {
        const t = ((dy < 0 ? s.y1 : s.y0) - oy) / dy;
        if (t >= 0 && t < max && (px + dx * t) ** 2 + (pz + dz * t) ** 2 <= s.hx * s.hx) { best = t; out.x = 0; out.y = dy < 0 ? 1 : -1; out.z = 0; }
      }
      return best;
    }
    const lx = (ox - s.x) * s.c - (oz - s.z) * s.s, lz = (ox - s.x) * s.s + (oz - s.z) * s.c;
    const vx = dx * s.c - dz * s.s, vz = dx * s.s + dz * s.c;
    let t0 = 0, t1 = max, nx = 0, ny = 0, nz = 0;
    // Halvplansklippning: varje plan n·p <= d
    const clip = (px: number, py: number, pz: number, d: number): boolean => {
      const den = px * vx + py * dy + pz * vz;
      const num = d - (px * lx + py * oy + pz * lz);
      if (Math.abs(den) < 1e-9) return num >= 0;
      const t = num / den;
      if (den < 0) { if (t > t0) { t0 = t; nx = px; ny = py; nz = pz; } } else if (t < t1) t1 = t;
      return t0 <= t1;
    };
    if (s.k === SK_BOX) {
      if (!clip(1, 0, 0, s.hx) || !clip(-1, 0, 0, s.hx) || !clip(0, 0, 1, s.hz) || !clip(0, 0, -1, s.hz)) return -1;
    } else {
      const p = s.pts!;
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        const ax = p[i * 2]!, az = p[i * 2 + 1]!, ex = p[j * 2]! - ax, ez = p[j * 2 + 1]! - az, l = Math.hypot(ex, ez);
        const mx = ez / l, mz = -ex / l;
        if (!clip(mx, 0, mz, mx * ax + mz * az)) return -1;
      }
    }
    if (s.slope !== 0) {
      const k = -s.slope / s.hz, l = Math.hypot(k, 1);
      if (!clip(0, 1 / l, k / l, s.y1 / l)) return -1;
      if (s.th > 0) { if (!clip(0, -1 / l, -k / l, -(s.y1 - s.th) / l)) return -1; } else if (!clip(0, -1, 0, -s.y0)) return -1;
    } else if (!clip(0, 1, 0, s.y1) || !clip(0, -1, 0, -s.y0)) return -1;
    if (t0 <= 0) return -1; // startar inuti – ignorera
    const w = toWorldDir(s, nx, nz);
    out.x = w[0]; out.y = ny; out.z = w[1];
    return t0;
  }

  private rayN = { x: 0, y: 0, z: 0 };

  /** Gången som en punkt under marken ligger i. */
  gangVid(x: number, y: number, z: number): Gang | null { for (const g of this.gangar) if (g.inne(x, y, z)) return g; return null; }

  /** Närmaste träff längs strålen (riktningen ska vara normerad). */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, mask = F_SHOT, ignoreOwn = 0, filter?: (s: Shape) => boolean): RayHit | null {
    if (this.gangar.length) { const g = this.gangVid(ox, oy, oz); if (g) { const h = g.strale(ox, oy, oz, dx, dy, dz, max); return h && { t: h.t, x: ox + dx * h.t, y: oy + dy * h.t, z: oz + dz * h.t, nx: h.nx, ny: h.ny, nz: h.nz, shape: null, gang: g, front: h.front }; } }
    let best = max, bs: Shape | null = null, found = false, bnx = 0, bny = 0, bnz = 0;
    const st = ++this.stamp;
    const n = this.rayN;
    const test = (s: Shape) => {
      if (s.q === st) return;
      s.q = st;
      if (!(s.f & mask) || (ignoreOwn && s.own === ignoreOwn) || (filter && !filter(s))) return;
      const t = this.rayShape(s, ox, oy, oz, dx, dy, dz, best, n);
      if (t >= 0 && t < best) { best = t; bs = s; found = true; bnx = n.x; bny = n.y; bnz = n.z; }
    };
    for (const s of this.dynamic) test(s);
    // DDA genom rutnätet
    let cx = Math.floor((ox + HALF) / CELL), cz = Math.floor((oz + HALF) / CELL);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : 1e9, tdz = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : 1e9;
    let tx = Math.abs(dx) > 1e-9 ? ((cx + (dx > 0 ? 1 : 0)) * CELL - HALF - ox) / dx : 1e9;
    let tz = Math.abs(dz) > 1e-9 ? ((cz + (dz > 0 ? 1 : 0)) * CELL - HALF - oz) / dz : 1e9;
    let t = 0;
    for (let i = 0; i < 400 && t < best; i++) {
      if (cx >= 0 && cz >= 0 && cx < GRID && cz < GRID) {
        const list = this.cells[cz * GRID + cx];
        if (list) for (let k = 0; k < list.length; k++) test(list[k]!);
      }
      if (tx < tz) { t = tx; tx += tdx; cx += sx; } else { t = tz; tz += tdz; cz += sz; }
    }
    // Terräng
    const step = 1.5;
    let pt = 0, ph = oy - this.height(ox, oz);
    if (ph >= 0 && (dy < 0.35 || ph < 12)) {
      for (let q = step; pt < best; q += step) {
        const tt = Math.min(q, best);
        const h = oy + dy * tt - this.height(ox + dx * tt, oz + dz * tt);
        if (h < 0) {
          let a = pt, b = tt;
          for (let k = 0; k < 7; k++) {
            const m = (a + b) / 2;
            if (oy + dy * m - this.height(ox + dx * m, oz + dz * m) < 0) b = m; else a = m;
          }
          best = a; bs = null; found = true;
          const X = ox + dx * a, Z = oz + dz * a, e = 0.6;
          const gx = this.height(X - e, Z) - this.height(X + e, Z), gz = this.height(X, Z - e) - this.height(X, Z + e);
          const l = Math.hypot(gx, 2 * e, gz);
          bnx = gx / l; bny = (2 * e) / l; bnz = gz / l;
          break;
        }
        pt = tt;
        if (tt >= best) break;
      }
    }
    if (!found) return null;
    return { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx: bnx, ny: bny, nz: bnz, shape: bs };
  }

  /** Fri sikt mellan två punkter? */
  los(ax: number, ay: number, az: number, bx: number, by: number, bz: number, mask = F_SIGHT, ignoreOwn = 0): boolean {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz);
    if (l < 0.01) return true;
    return this.raycast(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05, mask, ignoreOwn) === null;
  }

  /** Överlappar en orienterad låda någon form? Används för byggplacering. */
  overlapBox(x: number, z: number, y0: number, y1: number, hx: number, hz: number, yaw: number, mask: number, filter?: (s: Shape) => boolean): Shape | null {
    const r = Math.hypot(hx, hz);
    const list = this.query(x - r, z - r, x + r, z + r, this.tmp);
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    for (const s of list) {
      if (!(s.f & mask) || (filter && !filter(s))) continue;
      if (s.y1 + Math.abs(s.slope) <= y0 || s.y0 >= y1) continue;
      if (s.k === SK_CYL) {
        const dx = s.x - x, dz = s.z - z;
        const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
        const qx = Math.max(Math.abs(lx) - hx, 0), qz = Math.max(Math.abs(lz) - hz, 0);
        if (qx * qx + qz * qz < s.hx * s.hx) return s;
        continue;
      }
      if (satOverlap(x, z, hx, hz, c, sn, s)) return s;
    }
    return null;
  }
}

/** SAT i XZ mellan en orienterad låda och en låda/triangel. */
export function satOverlap(x: number, z: number, hx: number, hz: number, c: number, sn: number, s: Shape): boolean {
  const A: number[] = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const lx = a * hx, lz = b * hz;
    A.push(x + lx * c + lz * sn, z - lx * sn + lz * c);
  }
  const B = shapeCorners(s);
  return !separated(A, B) && !separated(B, A);
}
export function shapeCorners(s: Shape): number[] {
  const out: number[] = [];
  if (s.k === SK_TRI) {
    for (let i = 0; i < 3; i++) { const w = toWorldDir(s, s.pts![i * 2]!, s.pts![i * 2 + 1]!); out.push(s.x + w[0], s.z + w[1]); }
  } else {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const w = toWorldDir(s, a * s.hx, b * s.hz); out.push(s.x + w[0], s.z + w[1]); }
  }
  return out;
}
/** Går det att dra en rak linje mellan hörnlistorna A och B? Prova åt båda hållen. */
export function separated(A: number[], B: number[]): boolean {
  const n = A.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ex = A[j * 2]! - A[i * 2]!, ez = A[j * 2 + 1]! - A[i * 2 + 1]!;
    const nx = ez, nz = -ex;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let k = 0; k < A.length; k += 2) { const p = A[k]! * nx + A[k + 1]! * nz; if (p < a0) a0 = p; if (p > a1) a1 = p; }
    for (let k = 0; k < B.length; k += 2) { const p = B[k]! * nx + B[k + 1]! * nz; if (p < b0) b0 = p; if (p > b1) b1 = p; }
    if (a1 <= b0 + 1e-4 || b1 <= a0 + 1e-4) return true;
  }
  return false;
}
