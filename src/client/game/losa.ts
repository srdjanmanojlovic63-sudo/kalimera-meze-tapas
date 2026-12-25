/** Lösa saker som någon kört omkull: soptunnor, skyltar, staket och brandposter flyger, studsar, rullar och lägger sig.
 *  Servern vet bara att saken inte står kvar. Hur den far iväg räknar varje spelare ut själv. */
import * as THREE from 'three';
import { clamp, lerp } from '../../shared/math.ts';
import { CARS } from '../../shared/data/cars.ts';
import { LOSA, type Los, type LosMat } from '../../shared/data/losa.ts';
import type { LosBil, Shape } from '../../shared/world/collide.ts';
import { WATER_Y } from '../../shared/world/map.ts';
import { OWN_LOS } from '../../shared/world/solid.ts';
import type { Prop } from '../../shared/world/types.ts';
import { DROP, LEAF, PAPPER, PUFF, RING, SHARD, type FX } from '../render/fx.ts';
import type { Gfx } from '../render/gfx.ts';
import { G } from '../render/glsl.ts';
import type { LosBit } from '../render/losgeo.ts';
import { Stralar } from '../render/strale.ts';
import type { Sfx } from './sfx.ts';
import type { Sync } from './sync.ts';

type C3 = [number, number, number];
/** studs = hur mycket fart som är kvar efter en studs, glid = friktion mot marken. */
const KAR: Record<LosMat, { studs: number; glid: number; slag: string; duns: string; flyter?: boolean; gnist?: boolean }> = {
  burk: { studs: 0.34, glid: 0.42, slag: 'los_burk', duns: 'duns_burk', gnist: true }, stal: { studs: 0.2, glid: 0.42, slag: 'los_stal', duns: 'duns_stal', gnist: true }, tra: { studs: 0.22, glid: 0.5, slag: 'los_tra', duns: 'duns_tra', flyter: true },
  plast: { studs: 0.42, glid: 0.5, slag: 'los_plast', duns: 'duns_plast', flyter: true }, lera: { studs: 0.12, glid: 0.6, slag: 'los_lera', duns: 'hit_stone' }, mjuk: { studs: 0.1, glid: 0.75, slag: 'los_mjuk', duns: 'duns_mjuk', flyter: true },
};
const TYNGD = 13, MAX = 64, VATTEN = 24, INGA: Shape[] = [];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const Q = new THREE.Quaternion(), QI = new THREE.Quaternion(), A = new THREE.Vector3(), R = new THREE.Matrix4(), T = { x: 0, z: 0 }, N = { x: 0, z: 0 };
/** Punkter som tar i marken i det här steget: läge från mitten, fart som ska studsa, tryck och friktion hittills. */
const CX = new Float64Array(64), CY = new Float64Array(64), CZ = new Float64Array(64), CB = new Float64Array(64), CN = new Float64Array(64), CT = new Float64Array(64);

class Kropp {
  p = new THREE.Vector3(); q = new THREE.Quaternion(); v = new THREE.Vector3(); w = new THREE.Vector3(); grupp = new THREE.Group();
  /** Omvänd tröghet kring egna axlar. */ I: [number, number, number]; /** ungefärlig radie i sidled och hela radien */ hr: number; r: number;
  /** Lägsta och högsta punkt just nu, räknat från mitten. */ lo: number; hi: number; vila = 0; sover = false; t = 0; hopp = 0; ljud = 0; vat = false; skrap = false; K: (typeof KAR)[LosMat]; tung: number;
  constructor(public i: number, public b: LosBit, public los: Los, /** bilen som slog iväg den */ public av: number) {
    const [x, y, z] = b.h; this.p.set(b.x, b.y, b.z); this.I = [3 / (y * y + z * z), 3 / (x * x + z * z), 3 / (x * x + y * y)].map((n) => Math.min(n, 60)) as [number, number, number]; this.hr = clamp(Math.min(x, z), 0.1, 0.42); this.r = Math.hypot(x, y, z); this.lo = -y; this.hi = y; this.K = KAR[los.k]; this.tung = clamp(los.m / 0.1, 0, 1);
  }
}
interface Bil { id: number; x: number; y: number; z: number; c: number; s: number; hw: number; hl: number; h: number; vx: number; vz: number; yr: number; v: number }
/** En avkörd brandpost sprutar vatten en stund. */
export interface Strale { x: number; y: number; z: number; t: number; acc: number; ring: number }
/** Det blöta runt en sprutande brandpost: växer medan det sprutar, torkar sedan långsamt. */
interface Pol { x: number; z: number; r: number; w: number }

export class Losa {
  kroppar: Kropp[] = []; stralar: Strale[] = []; private polar: Pol[] = []; private vy = new Stralar(); private t = 0; private bilar: Bil[] = [];
  /** Det som inte står kvar. ok = servern håller med (annars har bara vi sett smällen än). */
  private nere = new Map<number, { t: number; ok: boolean }>();
  /** Väntar tills bilen som körde på saken också har kommit fram i bild: andra bilar ritas en aning efter servern. */
  private vantar = new Map<number, { T: number; e: Record<string, unknown> | null }>();
  constructor(private g: Gfx, private s: Sync, private fx: FX, private sfx: Sfx) { g.scene.add(this.vy.mesh); }

  // ---------- Vad som händer ----------
  /** Vår egen bil: smällen syns direkt, utan att vänta på servern. */
  egen(i: number, c: LosBil): void { if (this.nere.has(i)) return; this.nere.set(i, { t: this.t, ok: false }); const D = CARS[c.k]!; this.slapp(i, c.vx, 0, c.vz, { id: c.id, x: c.x, y: c.y, z: c.z, yaw: c.yaw, hw: D.hw }); }
  /** Raden från servern: saken ligger eller har rests igen. */
  rad(i: number, ner: boolean, first: boolean): void {
    if (ner) { const q = this.nere.get(i); if (q) { q.ok = true; return; } this.nere.set(i, { t: this.t, ok: true }); if (first) this.gom(i); else this.vantar.set(i, { T: this.s.T, e: null }); return; }
    this.nere.delete(i); this.vantar.delete(i); this.g.world.los.visa(i, true); for (const k of this.kroppar) if (k.i === i) k.skrap = true; this.stralar = this.stralar.filter((q) => { const p = this.s.m.props[i]!; return Math.abs(q.x - p.x) + Math.abs(q.z - p.z) > 0.1; });
  }
  /** Händelsen från servern: hur den som körde på saken rörde sig. */
  ev(e: Record<string, unknown>): void { const q = this.vantar.get(Number(e.i)); if (q) q.e = e; }
  private gom(i: number): void { this.g.world.los.visa(i, false); this.fx.wipe(OWN_LOS + i); }
  /** Servern såg aldrig smällen: ställ tillbaka saken. */
  private angra(i: number): void { this.nere.delete(i); for (let j = this.kroppar.length - 1; j >= 0; j--) if (this.kroppar[j]!.i === i) this.bort(j); const C = this.s.col; for (const s of C.losa.get(i)?.s ?? []) if (!C.shapes.has(s.id)) C.add(s); this.g.world.los.visa(i, true); }

  /** Klipper ut saken ur staden och skickar iväg bitarna. */
  private slapp(i: number, vx: number, vy: number, vz: number, bil: { id: number; x: number; y: number; z: number; yaw: number; hw: number } | null): void {
    const W = this.g.world, p = this.s.m.props[i]!, L = LOSA[p.t]!, s = Math.hypot(vx, vz), cam = this.g.cam.position, d = Math.hypot(p.x - cam.x, p.z - cam.z); if (W.los.dold(i)) return;
    if (d < 135) { const dx = s > 0.01 ? vx / s : 0, dz = s > 0.01 ? vz / s : 0; for (const b of W.los.bitar(i)) this.kasta(new Kropp(i, b, L, bil?.id ?? 0), p, dx, dz, s, vy, bil); this.stoj(p, dx, dz, s, vy, d); } this.gom(i);
  }
  private kasta(k: Kropp, p: Prop, dx: number, dz: number, s: number, vy: number, bil: { x: number; y: number; z: number; yaw: number; hw: number } | null): void {
    k.q.setFromAxisAngle(A.set(0, 1, 0), p.r); const { v, w, tung } = k;
    if (bil) {
      const rx = Math.cos(bil.yaw), rz = -Math.sin(bil.yaw), sida = (k.p.x - bil.x) * rx + (k.p.z - bil.z) * rz, o = clamp(sida / bil.hw, -1.4, 1.4), traff = clamp((bil.hw + 0.45 - Math.abs(sida)) / 0.35, 0.22, 1); /* bitar utanför bilen följer bara med lite */
      const F = s * lerp(1.17, 0.95, tung) * rnd(0.95, 1.08) * traff, upp = lerp(1.3 + s * 0.17, 0.7 + s * 0.085, tung) * rnd(0.75, 1.25) * traff, at = o * s * 0.3 + rnd(-0.07, 0.07) * s; v.set(dx * F * 0.35, 0, dz * F * 0.35);
      /* stöten kommer från stötfångaren, en halvmeter över marken: höga saker fälls över huven, låga rullar iväg */ const ry = clamp(bil.y + 0.5 - k.p.y, k.lo, k.hi); this.stot(k, -dx * k.hr + rx * o * 0.1, ry, -dz * k.hr + rz * o * 0.1, dx * F * 0.65, 0, dz * F * 0.65, 0.8); v.x += rx * at; v.z += rz * at; v.y = upp; k.p.x += dx * 0.12; k.p.z += dz * 0.12;
    } else { v.set(dx * s * rnd(0.8, 1.15), vy * rnd(0.8, 1.2), dz * s * rnd(0.8, 1.15)); w.set(rnd(-8, 8), rnd(-4, 4), rnd(-8, 8)); }
    w.x += rnd(-1.4, 1.4); w.y += rnd(-1.6, 1.6); w.z += rnd(-1.4, 1.4); this.lagg(k);
  }
  private lagg(k: Kropp): void {
    const M = this.g.world.mat, m = [M.world, M.sig, M.fol, M.win]; k.b.g.forEach((g, j) => { if (!g) return; const me = new THREE.Mesh(g, m[j]); if (j === 0 || j === 2) { me.userData.depth = j ? M.fdepth : M.depth; me.userData.reach = 2; } if (j === 1) me.renderOrder = 20; k.grupp.add(me); });
    k.grupp.position.copy(k.p); k.grupp.quaternion.copy(k.q); this.g.scene.add(k.grupp); this.kroppar.push(k); if (this.kroppar.length > MAX) { const cam = this.g.cam.position; let b = 0, bd = -1; this.kroppar.forEach((q, j) => { const d = q.p.distanceToSquared(cam) * (q.sover ? 3 : 1); if (d > bd) { bd = d; b = j; } }); this.bort(b); }
  }
  private bort(j: number): void { const k = this.kroppar[j]!; k.grupp.removeFromParent(); for (const g of k.b.g) g?.dispose(); this.kroppar.splice(j, 1); }
  dispose(): void { while (this.kroppar.length) this.bort(0); this.stralar.length = 0; this.vy.dispose(); for (const v of G.uPol.value) v.set(0, 0, 1, 0); for (const i of this.nere.keys()) this.g.world.los.visa(i, true); this.nere.clear(); this.vantar.clear(); }

  // ---------- Varje bildruta ----------
  update(dt: number, own: { x: number; y: number; z: number; vx: number; vz: number } | null): void {
    this.t += dt; const cam = this.g.cam.position, rt = this.s.rt();
    for (const [i, q] of this.vantar) { if (!q.e) { this.vantar.delete(i); this.gom(i); } else if (rt >= q.T) { this.vantar.delete(i); const n = (k: string) => Number(q.e![k]) || 0, c = this.s.cars.get(n('c')), k = c?.info?.k; this.slapp(i, n('vx'), n('vy'), n('vz'), c && k ? { id: c.id, x: c.x, y: c.y, z: c.z, yaw: c.yaw, hw: CARS[k]!.hw } : null); } }
    if (!this.s.paused) for (const [i, q] of this.nere) if (!q.ok && this.t - q.t > 1.8) this.angra(i);
    if (this.kroppar.length) {
      const C = this.s.col, D = C.dynamic, B = this.bilar; B.length = 0; for (const c of this.s.cars.values()) { const v = Math.hypot(c.vx, c.vz); if (v < 0.4 || !c.info || Math.abs(c.x - cam.x) > 150 || Math.abs(c.z - cam.z) > 150) continue; const F = CARS[c.info.k]!; B.push({ id: c.id, x: c.x, y: c.y, z: c.z, c: Math.cos(c.yaw), s: Math.sin(c.yaw), hw: F.hw, hl: F.hl, h: F.h, vx: c.vx, vz: c.vz, yr: c.yr, v }); }
      C.dynamic = INGA; /* bilarna sköts här, inte som väggar */ try {
        for (let j = this.kroppar.length - 1; j >= 0; j--) {
          const k = this.kroppar[j]!, d = Math.hypot(k.p.x - cam.x, k.p.z - cam.z); if (d > 175 || k.p.y < -9 || (k.skrap && d > 48)) { this.bort(j); continue; }
          k.t += dt; k.hopp -= dt; k.ljud -= dt; for (const c of B) this.bilMot(k, c); if (own) this.foten(k, own); if (k.sover) continue;
          const n = clamp(Math.ceil(Math.max(dt * 100, k.v.length() * dt * 4)), 1, 7); for (let q = 0; q < n; q++) this.steg(k, dt / n); k.grupp.position.copy(k.p); k.grupp.quaternion.copy(k.q);
        }
      } finally { C.dynamic = D; }
    }
    this.vatten(dt, cam);
  }
  private vack(k: Kropp): void { k.sover = false; k.vila = 0; }
  /** Stöt i en punkt (räknat från mitten): ger fart och får saken att snurra. */
  private stot(k: Kropp, rx: number, ry: number, rz: number, jx: number, jy: number, jz: number, vrid = 0.7): void {
    k.v.x += jx; k.v.y += jy; k.v.z += jz; A.set(ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx).applyQuaternion(QI.copy(k.q).invert()); A.set(A.x * k.I[0], A.y * k.I[1], A.z * k.I[2]).applyQuaternion(k.q); k.w.addScaledVector(A, vrid); const l = k.w.length(), m = 15; if (l > m) k.w.multiplyScalar(m / l);
  }
  /** En bil i rörelse knuffar undan det som ligger i vägen, eller kör över det som ligger platt. */
  private bilMot(k: Kropp, c: Bil): void {
    if (c.id === k.av && k.t < 0.35) return; const dx = k.p.x - c.x, dz = k.p.z - c.z, hr = k.hr; if (dx * dx + dz * dz > (c.hl + hr + 1) ** 2) return; const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, ox = c.hw + hr - Math.abs(lx), oz = c.hl + hr - Math.abs(lz); if (ox <= 0 || oz <= 0 || k.p.y + k.lo > c.y + c.h * 0.6 || k.p.y + k.hi < c.y - 0.1) return;
    if (k.p.y + k.hi < c.y + 0.26) { if (k.hopp > 0 || c.v < 1.5) return; k.hopp = 0.4; this.vack(k); k.v.y += rnd(0.6, 1.5); k.v.x += c.vx * rnd(0.08, 0.25); k.v.z += c.vz * rnd(0.08, 0.25); k.w.x += rnd(-2.5, 2.5); k.w.z += rnd(-2.5, 2.5); this.duns(k, 0.5); return; }
    let nx: number, nz: number; if (ox < oz) { const q = lx < 0 ? -1 : 1; nx = q * c.c; nz = -q * c.s; } else { const q = lz < 0 ? -1 : 1; nx = q * c.s; nz = q * c.c; } const vr = (k.v.x - c.vx - c.yr * dz) * nx + (k.v.z - c.vz + c.yr * dx) * nz, ut = Math.min(ox, oz); this.vack(k);
    if (vr < 0) { const j = -vr * lerp(1.16, 0.98, k.tung); this.stot(k, -nx * hr, clamp(c.y + 0.45 - k.p.y, k.lo, k.hi), -nz * hr, nx * j, Math.min(3.4, j * 0.15) * rnd(0.4, 1.2), nz * j); if (j > 1.6 && k.hopp <= 0) { k.hopp = 0.22; this.sfx.play(k.K.slag, k.p, clamp(j / 14, 0.15, 0.8), 70); } } k.p.x += nx * ut * 0.7; k.p.z += nz * ut * 0.7;
  }
  /** Lätta saker rullar undan när man går in i dem. */
  private foten(k: Kropp, o: { x: number; y: number; z: number; vx: number; vz: number }): void {
    if (k.los.m > 0.035) return; const dx = k.p.x - o.x, dz = k.p.z - o.z, d = Math.hypot(dx, dz), r = 0.3 + k.hr; if (d > r || k.p.y + k.hi < o.y + 0.04 || k.p.y + k.lo > o.y + 1) return; const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0, vr = (k.v.x - o.vx) * nx + (k.v.z - o.vz) * nz; if (vr > -0.5) return;
    this.vack(k); this.stot(k, -nx * k.hr, clamp(o.y + 0.25 - k.p.y, k.lo, k.hi), -nz * k.hr, -vr * nx * 1.1, 0.35, -vr * nz * 1.1, 0.5); if (k.hopp <= 0) { k.hopp = 0.3; this.duns(k, 0.35); }
  }
  private duns(k: Kropp, v: number): void { if (k.ljud > 0) return; k.ljud = 0.1; this.sfx.play(k.K.duns, k.p, clamp(v, 0.08, 1), 45); }

  /** Ett litet tidssteg för en stel kropp: tyngd, mark, väggar och vatten. */
  private steg(k: Kropp, h: number): void {
    const { p, q, v, w, K } = k, C = this.s.col, P = k.b.P, W0 = p.y; v.y -= TYNGD * h; p.x += v.x * h; p.y += v.y * h; p.z += v.z * h; const wl = w.length(); if (wl > 1e-4) q.premultiply(Q.setFromAxisAngle(A.copy(w).multiplyScalar(1 / wl), wl * h)).normalize();
    const e = R.makeRotationFromQuaternion(q).elements, [ix, iy, iz] = k.I, a = (m: number, n: number) => e[m]! * e[n]! * ix + e[4 + m]! * e[4 + n]! * iy + e[8 + m]! * e[8 + n]! * iz, xx = a(0, 0), xy = a(0, 1), xz = a(0, 2), yy = a(1, 1), yz = a(1, 2), zz = a(2, 2);
    // Marken under, och hur den lutar
    const g = C.ground(p.x, p.z, 0.05, p.y + 0.25), g0 = g.y; let nx = 0, ny = 1, nz = 0; if (!g.s && p.y - g0 < k.r + 0.3) { const D = 0.4; nx = C.height(p.x - D, p.z) - C.height(p.x + D, p.z); nz = C.height(p.x, p.z - D) - C.height(p.x, p.z + D); const l = 1 / Math.sqrt(nx * nx + nz * nz + 4 * D * D); nx *= l; nz *= l; ny = 2 * D * l; }
    let n = 0, djup = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < P.length; i += 3) {
      const X = P[i]!, Y = P[i + 1]!, Z = P[i + 2]!, ry = e[1]! * X + e[5]! * Y + e[9]! * Z; if (ry < lo) lo = ry; if (ry > hi) hi = ry; const y = p.y + ry; if (y > g0 + 0.45 || n >= 60) continue; const rx = e[0]! * X + e[4]! * Y + e[8]! * Z, rz = e[2]! * X + e[6]! * Y + e[10]! * Z, d = C.ground(p.x + rx, p.z + rz, 0.02, y + 0.3).y - y; if (d <= -0.004) continue; if (d > djup) djup = d;
      const un = (v.x + w.y * rz - w.z * ry) * nx + (v.y + w.z * rx - w.x * rz) * ny + (v.z + w.x * ry - w.y * rx) * nz; CX[n] = rx; CY[n] = ry; CZ[n] = rz; CB[n] = un < -1 ? -un * K.studs : 0; CN[n] = CT[n] = 0; n++;
    }
    k.lo = lo; k.hi = hi; let slag = 0, slap = 0;
    for (let it = 0; it < 5; it++) for (let j = 0; j < n; j++) {
      const rx = CX[j]!, ry = CY[j]!, rz = CZ[j]!; let ux = v.x + w.y * rz - w.z * ry, uy = v.y + w.z * rx - w.x * rz, uz = v.z + w.x * ry - w.y * rx, un = ux * nx + uy * ny + uz * nz; if (!it && -un > slag) slag = -un;
      let ax = ry * nz - rz * ny, ay = rz * nx - rx * nz, az = rx * ny - ry * nx, bx = xx * ax + xy * ay + xz * az, by = xy * ax + yy * ay + yz * az, bz = xz * ax + yz * ay + zz * az; const f0 = CN[j]!, f = Math.max(0, f0 + (CB[j]! - un) / (1 + ax * bx + ay * by + az * bz)), dj = f - f0; CN[j] = f; v.x += nx * dj; v.y += ny * dj; v.z += nz * dj; w.x += bx * dj; w.y += by * dj; w.z += bz * dj;
      ux = v.x + w.y * rz - w.z * ry; uy = v.y + w.z * rx - w.x * rz; uz = v.z + w.x * ry - w.y * rx; un = ux * nx + uy * ny + uz * nz; let tx = ux - nx * un, ty = uy - ny * un, tz = uz - nz * un; const ut = Math.sqrt(tx * tx + ty * ty + tz * tz); if (ut < 1e-3) continue; if (ut > slap) slap = ut; tx /= ut; ty /= ut; tz /= ut; ax = ry * tz - rz * ty; ay = rz * tx - rx * tz; az = rx * ty - ry * tx; bx = xx * ax + xy * ay + xz * az; by = xy * ax + yy * ay + yz * az; bz = xz * ax + yz * ay + zz * az;
      const ft = Math.min(ut / (1 + ax * bx + ay * by + az * bz), Math.max(0, K.glid * f - CT[j]!)); CT[j]! += ft; v.x -= tx * ft; v.y -= ty * ft; v.z -= tz * ft; w.x -= bx * ft; w.y -= by * ft; w.z -= bz * ft;
    }
    if (n) { p.y += Math.max(0, djup - 0.008) * 0.5; const b = Math.exp(-h * 1.3); w.multiplyScalar(b); if (slag > 1.3) { this.duns(k, slag / 8); if (slag > 3.2 && K !== KAR.mjuk) this.fx.puff(p.x, p.y + lo + 0.05, p.z, [0.58, 0.55, 0.5], 0.5, 1, 0.2, 0.3, 0.7, 0.7); } if (K.gnist && slap > 5 && Math.random() < h * 26 && this.g.world.los && hard(this.s, p.x, p.z)) this.fx.sparks(p.x, p.y + lo + 0.03, p.z, 2, 3.2, v.x * 0.06, 0.3, v.z * 0.06); } else w.multiplyScalar(Math.exp(-h * 0.12));
    // Väggar, stolpar och hus
    T.x = p.x; T.z = p.z; if (C.pushOut(T, k.hr, p.y - 0.06, p.y + 0.12, N)) { const l = Math.hypot(N.x, N.z) || 1, X = N.x / l, Z = N.z / l, vn = v.x * X + v.z * Z; p.x = T.x; p.z = T.z; if (vn < 0) { v.x -= X * vn * (1 + K.studs); v.z -= Z * vn * (1 + K.studs); w.multiplyScalar(0.7); w.y += rnd(-2, 2) * clamp(-vn / 6, 0, 1); if (vn < -1.5) this.duns(k, -vn / 9); } }
    // Vatten
    if (p.y < WATER_Y) { if (!k.vat) { k.vat = true; if (W0 >= WATER_Y - 0.2) { this.fx.splash(p.x, WATER_Y, p.z, clamp(k.r * 1.6, 0.4, 1.5)); this.sfx.play('splash', p, 0.7, 60); } } const b = Math.exp(-h * 2.6); v.multiplyScalar(b); w.multiplyScalar(b); if (K.flyter) v.y += TYNGD * h * clamp((WATER_Y + 0.12 - p.y) * 3.2, 0, 2.2); else v.y += TYNGD * h * 0.55; }
    // Somna när allt är stilla
    if (n > 1 && v.lengthSq() + w.lengthSq() * k.r * k.r * 0.5 < (k.t > 9 ? 0.5 : 0.045)) { if ((k.vila += h) > 0.3) { k.sover = true; v.set(0, 0, 0); w.set(0, 0, 0); } } else k.vila = 0;
  }

  // ---------- Det som sprutar och skräpar ner ----------
  private stoj(p: Prop, dx: number, dz: number, s: number, vy: number, d: number): void {
    const L = LOSA[p.t]!, F = this.fx, { x, y, z } = p, st = clamp(s / 16, 0.12, 1), vx = dx * s, vz = dz * s; this.sfx.play(KAR[L.k].slag, { x, y: y + 0.5, z }, 0.3 + 0.7 * st, 95); this.g.world.critters.scare(x, z, 26); if (d > 85) return;
    F.puff(x, y + 0.15, z, [0.62, 0.58, 0.52], 0.8 + st * 0.6, 2 + Math.round(st * 4), 0.26, 0.5, 0.7 + s * 0.05, 0.9);
    const papper = (n: number, c: C3, k: number, h: number) => { for (let i = 0; i < n; i++) F.p(PAPPER, x + rnd(-0.2, 0.2), y + h + rnd(-0.1, 0.3), z + rnd(-0.2, 0.2), vx * rnd(0.15, 0.75) + rnd(-1.6, 1.6), rnd(1.2, 4.6) + vy * 0.4, vz * rnd(0.15, 0.75) + rnd(-1.6, 1.6), rnd(7, 16), k * rnd(0.8, 1.2), k, [c[0] * rnd(0.85, 1), c[1] * rnd(0.85, 1), c[2] * rnd(0.85, 1)], 1, { g: rnd(2.2, 3.4), dr: 1.1, vr: rnd(-5, 5), bo: 0 }); };
    const smul = (n: number, c: C3, k: number, h: number) => { for (let i = 0; i < n; i++) F.p(SHARD, x + rnd(-0.25, 0.25), y + h * rnd(0.3, 1), z + rnd(-0.25, 0.25), vx * rnd(0.3, 1) + rnd(-1.6, 1.6), rnd(0.8, 4), vz * rnd(0.3, 1) + rnd(-1.6, 1.6), rnd(0.8, 2.6), k * rnd(0.6, 1.3), k * 0.8, c, 1, { g: 12, vr: rnd(-12, 12), bo: 0.3 }); };
    const bitar = (k: string, n: number, sk: number, c: number, h: number) => { for (let i = 0; i < n; i++) F.chunk(k, x + rnd(-0.3, 0.3), y + rnd(0.2, h), z + rnd(-0.3, 0.3), vx * rnd(0.35, 1.05) + rnd(-1.8, 1.8), rnd(1, 4.4), vz * rnd(0.35, 1.05) + rnd(-1.8, 1.8), sk * rnd(0.6, 1.2), rnd(7, 13), c); };
    switch (p.t) {
      case 'hydrant': this.stralar.push({ x, y, z, t: VATTEN, acc: 0, ring: 0 }); F.splash(x, y + 0.1, z, 1.4); break;
      case 'trashcan': papper(9, [0.86, 0.84, 0.76], 0.17, 0.8); papper(4, [0.62, 0.47, 0.3], 0.14, 0.8); smul(7, [0.5, 0.14, 0.1], 0.06, 0.8); break;
      case 'trashbags': papper(6, [0.8, 0.78, 0.72], 0.16, 0.4); smul(8, [0.16, 0.17, 0.18], 0.07, 0.4); break;
      case 'newsbox': papper(20, [0.88, 0.87, 0.82], 0.24, 0.7); smul(9, [0.72, 0.86, 0.9], 0.05, 0.8); break;
      case 'postbox': case 'mailboxes': papper(16, [0.94, 0.93, 0.88], 0.15, 1); break;
      case 'parkmeter': for (let i = 0; i < 16; i++) F.chunk('shell', x + rnd(-0.1, 0.1), y + rnd(0.9, 1.4), z + rnd(-0.1, 0.1), vx * rnd(0.2, 0.9) + rnd(-1.6, 1.6), rnd(1.5, 4.5), vz * rnd(0.2, 0.9) + rnd(-1.6, 1.6), 2.6, rnd(6, 11), i % 3 ? 0xffffff : 0xc9d2d8); smul(5, [0.7, 0.85, 0.9], 0.04, 1.2); break;
      case 'planter': smul(26, [0.17, 0.11, 0.07], 0.09, 0.6); bitar('stone', 4, 0.8, 0xb5b0a6, 0.5); F.leaves(x, y + 0.7, z, 18, 0.5); F.puff(x, y + 0.4, z, [0.3, 0.22, 0.15], 1.3, 6, 0.5, 0.8, 1.4, 1.1); break;
      case 'hay': for (let i = 0; i < 70; i++) F.p(LEAF, x + rnd(-0.6, 0.6), y + rnd(0.1, 1.2), z + rnd(-0.6, 0.6), vx * rnd(0.1, 0.8) + rnd(-2, 2), rnd(0.6, 4), vz * rnd(0.1, 0.8) + rnd(-2, 2), rnd(1.6, 4), rnd(0.07, 0.13), 0.08, [0.74, 0.58, 0.24], 1, { g: 2.6, dr: 1.5, vr: rnd(-6, 6), bo: 0 }); F.puff(x, y + 0.6, z, [0.72, 0.6, 0.36], 1.6, 6, 0.32, 0.8, 1.5, 1.4); break;
      case 'picket': bitar('wood', 9, 0.75, 0xffffff, 0.9); smul(12, [0.86, 0.83, 0.74], 0.05, 0.8); break;
      case 'roundpole': bitar('wood', 10, 0.95, 0xc8b89a, 1); smul(12, [0.45, 0.39, 0.3], 0.05, 0.9); break;
      case 'crate': case 'pallet': case 'fishbox': case 'lobster': case 'milkstand': case 'infoboard': case 'cabledrum': case 'beehives': bitar(p.t === 'fishbox' ? 'metal' : 'wood', 6, 0.8, p.t === 'fishbox' ? 0xd2e2ea : 0xffffff, 0.8); smul(8, [0.5, 0.36, 0.22], 0.05, 0.6); break;
      case 'gnome': smul(18, [0.62, 0.13, 0.1], 0.07, 0.5); smul(10, [0.16, 0.28, 0.5], 0.07, 0.4); break;
      default: if (KAR[L.k].gnist) F.sparks(x + dx * 0.2, y + 0.5, z + dz * 0.2, Math.round(6 + st * 16), 4 + s * 0.2, dx, 0.5, dz); break;
    }
    if (L.k === 'stal' && p.t !== 'hydrant') F.sparks(x, y + 0.15, z, Math.round(8 + st * 18), 6, dx * 0.6, 0.6, dz * 0.6);
  }
  private vatten(dt: number, cam: THREE.Vector3): void {
    const F = this.fx, V: { x: number; y: number; z: number; kraft: number; alder: number; kvar: number; fro: number; d: number }[] = [];
    for (let i = this.stralar.length - 1; i >= 0; i--) {
      const q = this.stralar[i]!; q.t -= dt; if (q.t <= 0) { this.stralar.splice(i, 1); continue; } const k = clamp(q.t / 5, 0.1, 1), P = this.polar.find((o) => Math.abs(o.x - q.x) + Math.abs(o.z - q.z) < 0.2); if (P) { P.r = Math.min(4.6, P.r + dt * 0.7 * (4.8 - P.r)); P.w = Math.min(1, P.w + dt * 1.6); } else this.polar.push({ x: q.x, z: q.z, r: 0.4, w: 0.2 });
      const d = Math.hypot(q.x - cam.x, q.z - cam.z); if (d > 150) continue; V.push({ x: q.x, y: q.y + 0.03, z: q.z, kraft: k * (1 + 0.05 * Math.sin(this.t * 9) + 0.03 * Math.sin(this.t * 23)), alder: VATTEN - q.t, kvar: q.t, fro: (q.x * 0.37 + q.z * 0.61) % 1, d }); if (d > 75) continue;
      const tat = d < 32 ? 1 : 0.4, topp = 4.1 * k; q.acc += dt * 62 * tat; while (q.acc > 1) { /* lösa droppar ur kronan och dimma runt om */
        q.acc--; const a = rnd(0, 6.283), r = Math.sqrt(Math.random()), v = rnd(0.5, 1.9) * r; F.p(DROP, q.x + Math.cos(a) * r * 0.35, q.y + topp * rnd(0.72, 1.08), q.z + Math.sin(a) * r * 0.35, Math.cos(a) * v, rnd(-0.4, 2.2), Math.sin(a) * v, 1.6, rnd(0.022, 0.05), rnd(0.02, 0.035), [0.84, 0.94, 1], 0.85, { g: 9.8, bo: 0.15 });
        if (Math.random() < 0.16) F.p(PUFF, q.x + Math.cos(a) * r * 0.7, q.y + topp * rnd(0.2, 1), q.z + Math.sin(a) * r * 0.7, rnd(-0.4, 0.6), rnd(-0.6, 0.5), rnd(-0.4, 0.5), rnd(0.9, 1.6), 0.5, rnd(1.5, 2.4), [0.88, 0.94, 0.98], 0.11, { g: 1.2, dr: 0.8, vr: rnd(-0.4, 0.4) });
        if (Math.random() < 0.12) F.p(PUFF, q.x + Math.cos(a) * r * 1.9 * k, q.y + 0.12, q.z + Math.sin(a) * r * 1.9 * k, Math.cos(a) * 0.9, rnd(0.2, 0.7), Math.sin(a) * 0.9, rnd(0.5, 0.9), 0.25, rnd(0.8, 1.3), [0.9, 0.95, 0.98], 0.2, { dr: 1.4, vr: rnd(-0.6, 0.6) });
      }
      if (d < 45 && (q.ring -= dt) <= 0) { q.ring = 0.045; const a = rnd(0, 6.283), r = 0.35 + Math.sqrt(Math.random()) * 1.9 * k, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = this.s.col.ground(x, z, 0.05, q.y + 0.3).y; F.p(RING, x, y + 0.025, z, 0, 0, 0, 0.5, 0.08, rnd(0.45, 0.8), [0.85, 0.95, 1], 0.5); for (let j = 0; j < 3; j++) F.p(DROP, x, y + 0.03, z, rnd(-0.8, 0.8), rnd(0.9, 2.2), rnd(-0.8, 0.8), 0.45, rnd(0.014, 0.028), 0.012, [0.84, 0.94, 1], 0.85, { g: 9.8 }); }
    }
    V.sort((a, b) => a.d - b.d); this.vy.satt(V);
    for (let i = this.polar.length - 1; i >= 0; i--) { const P = this.polar[i]!; if (!this.stralar.some((q) => Math.abs(P.x - q.x) + Math.abs(P.z - q.z) < 0.2) && (P.w -= dt / 45) <= 0) this.polar.splice(i, 1); } if (this.polar.length > 1) this.polar.sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z)); for (let i = 0; i < 2; i++) { const P = this.polar[i]; G.uPol.value[i]!.set(P?.x ?? 0, P?.z ?? 0, P?.r ?? 1, P?.w ?? 0); }
  }

}
/** Hårt underlag, där plåt slår gnistor. */
function hard(s: Sync, x: number, z: number): boolean { return x > -131 && x < 131 && z > 6 && z < 202 && s.col.height(x, z) < 0.3; }
