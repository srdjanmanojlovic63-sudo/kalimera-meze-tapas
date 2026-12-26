/** Bakad ljusvolym: lampor, neon och himmelssikt i ett 3D-rutnät (2 m). Ger mjukt, trovärdigt ljus överallt utan hundratals dyra ljuskällor. */
import * as THREE from 'three';
import type { LightDef, MapData, Shell } from '../../shared/world/types.ts';
import { G } from './glsl.ts';
import { groundHeight } from '../../shared/world/map.ts';
import { takHojd, type Tak } from '../../shared/world/tak.ts';

const RES = 2, NX = 300, NZ = 300, NY = 24, Y0 = -4;
export interface VolLight { x: number; y: number; z: number; c: number; i: number; r: number; k: LightDef['k'] | 'player' }

export class LightVolume {
  n = new Float32Array(NX * NY * NZ * 4); // rgb nattlampor, a himmelssikt
  a = new Float32Array(NX * NY * NZ * 4); // rgb alltid tänt
  private hn: Uint16Array<ArrayBuffer>; private ha: Uint16Array<ArrayBuffer>;
  tn: THREE.Data3DTexture; ta: THREE.Data3DTexture;
  private inside = new Uint8Array(NX * NY * NZ);
  roof = new Float32Array(NX * NZ).fill(-99); // högsta tak per kolumn

  constructor(private m: MapData, private renderer: THREE.WebGLRenderer) {
    this.hn = new Uint16Array(this.n.length); this.ha = new Uint16Array(this.a.length);
    const mk = (d: Uint16Array<ArrayBuffer>) => { const t = new THREE.Data3DTexture(d, NX, NY, NZ); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.unpackAlignment = 1; return t; };
    this.tn = mk(this.hn); this.ta = mk(this.ha);
    G.uVolN.value = this.tn; G.uVolA.value = this.ta; G.uVolMin.value.set(-300, Y0, -300); G.uVolInv.value.set(1 / (NX * RES), 1 / (NY * RES), 1 / (NZ * RES));
  }
  private idx(i: number, j: number, k: number) { return k * NX * NY + j * NX + i; }

  bake(): void {
    const m = this.m;
    // Tak och insidor
    const T = new Map<unknown, Tak>(m.tak.tak.map((t) => [t.b ?? t.s, t])); /* taket räknas ruta för ruta, annars blir det mörkt vid takfoten */
    const mark = (cx: number, cz: number, w: number, d: number, yaw: number, y0: number, y1: number, tak?: Tak) => {
      const R = Math.hypot(w, d) / 2 + 1, c = Math.cos(yaw), s = Math.sin(yaw);
      for (let k = Math.max(0, Math.floor((cz - R + 300) / RES)); k <= Math.min(NZ - 1, (cz + R + 300) / RES); k++) for (let i = Math.max(0, Math.floor((cx - R + 300) / RES)); i <= Math.min(NX - 1, (cx + R + 300) / RES); i++) {
        const x = i * RES - 300 + 1 - cx, z = k * RES - 300 + 1 - cz, lx = x * c - z * s, lz = x * s + z * c;
        if (Math.abs(lx) > w / 2 || Math.abs(lz) > d / 2) continue;
        const h = tak ? Math.max(y1, takHojd(tak, x + cx, z + cz)) : y1; this.roof[k * NX + i] = Math.max(this.roof[k * NX + i]!, h);
        for (let j = 0; j < NY; j++) { const y = Y0 + j * RES + 1; if (y > y0 && y < h) this.inside[this.idx(i, j, k)] = 1; }
      }
    };
    for (const b of m.buildings) mark(b.x, b.z, b.w, b.d, b.yaw, b.y0 + b.lift, b.y0 + b.h, T.get(b));
    for (const s of m.shells) mark(s.x, s.z, s.w, s.d, s.yaw, s.y + s.h + 0.6, s.y + s.h, T.get(s));
    const covers: { x: number; z: number; w: number; d: number; yaw: number; y: number; k: number }[] = [];
    for (const p of m.props) {
      if (p.t === 'canopy') covers.push({ x: p.x, z: p.z, w: p.w!, d: p.d!, yaw: p.r, y: p.y + p.h!, k: 0.4 });
      if (p.t === 'parkdeck') covers.push({ x: p.x, z: p.z + 4, w: p.w!, d: p.d! - 8, yaw: 0, y: p.y + p.h!, k: 0.28 });
      if (p.t === 'pavilion') covers.push({ x: p.x, z: p.z, w: 6.6, d: 6.6, yaw: 0, y: p.y + 3, k: 0.4 });
    }
    // Himmelssikt
    const near = new Uint8Array(NX * NZ);
    for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) if (this.roof[k * NX + i]! > -90) for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) { const a = i + dx, b = k + dz; if (a >= 0 && b >= 0 && a < NX && b < NZ) near[b * NX + a] = 1; }
    const canopy = new Float32Array(NX * NZ);
    for (const t of m.trees) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const i = Math.floor((t.x + 300) / RES) + dx, k = Math.floor((t.z + 300) / RES) + dz; if (i >= 0 && k >= 0 && i < NX && k < NZ) canopy[k * NX + i]! += dx || dz ? 0.07 : 0.16; }
    const DIR = Array.from({ length: 10 }, (_, q) => [Math.cos((q / 10) * 6.283), Math.sin((q / 10) * 6.283)] as const);
    const interior = (x: number, y: number, z: number): Shell | null => { for (const s of m.shells) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z; if (Math.abs(dx * c - dz * n) < s.w / 2 && Math.abs(dx * n + dz * c) < s.d / 2 && y > s.y - 1 && y < s.y + s.h + 0.6) return s; } return null; };
    for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) {
      const c = k * NX + i, x = i * RES - 299, z = k * RES - 299;
      const cov = covers.filter((q) => { const s = Math.sin(q.yaw), co = Math.cos(q.yaw), dx = x - q.x, dz = z - q.z; return Math.abs(dx * co - dz * s) < q.w / 2 && Math.abs(dx * s + dz * co) < q.d / 2; });
      const cf = 1 - Math.min(0.5, canopy[c]!);
      const gy = near[c] ? groundHeight(m, x, z) : 0;
      for (let j = 0; j < NY; j++) {
        const y = Y0 + j * RES + 1; let v = 1;
        if (near[c]) {
          const sh = this.roof[c]! > -90 && y < this.roof[c]! ? interior(x, y, z) : null;
          if (sh) v = 0.05;
          else { let s = 0; for (const [dx, dz] of DIR) { let mx = 0; for (let q = 1; q <= 13; q++) { const a = Math.round(i + dx * q), b = Math.round(k + dz * q); if (a < 0 || b < 0 || a >= NX || b >= NZ) break; const h = this.roof[b * NX + a]! - y; if (h > 0) { const t = h / (q * RES); if (t > mx) mx = t; } } s += 1 / (1 + mx * mx); } v = s / DIR.length; }
          if (y < gy - 0.5) v = Math.max(v, 0.5);
        }
        if (canopy[c]! > 0 && y < groundHeight(m, x, z) + 6) v *= cf;
        for (const q of cov) if (y < q.y) v = Math.min(v, q.k);
        this.n[this.idx(i, j, k) * 4 + 3] = v;
      }
    }
    for (const l of m.lights) this.addLight(l);
    this.dilate();
    this.upload();
  }

  private wallsNear(l: VolLight): Shell[] { return this.m.shells.filter((s) => Math.hypot(s.x - l.x, s.z - l.z) < Math.hypot(s.w, s.d) / 2 + l.r); }
  private blocked(l: VolLight, x: number, y: number, z: number, shells: Shell[], blds: MapData['buildings']): boolean {
    for (const b of blds) { // OBB-slab
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), ox = (l.x - b.x) * c - (l.z - b.z) * s, oz = (l.x - b.x) * s + (l.z - b.z) * c, px = (x - b.x) * c - (z - b.z) * s, pz = (x - b.x) * s + (z - b.z) * c;
      let t0 = 0, t1 = 1; const H = [b.w / 2 - 0.05, b.d / 2 - 0.05], O = [ox, oz], D = [px - ox, pz - oz]; let ok = true;
      for (let a = 0; a < 2; a++) { if (Math.abs(D[a]!) < 1e-6) { if (Math.abs(O[a]!) > H[a]!) { ok = false; break; } } else { let u = (-H[a]! - O[a]!) / D[a]!, v = (H[a]! - O[a]!) / D[a]!; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } }
      if (ok) { const dy = y - l.y, lo = b.y0 + b.lift, hi = b.y0 + b.h; if (Math.abs(dy) < 1e-6) { if (l.y < lo || l.y > hi) ok = false; } else { let u = (lo - l.y) / dy, v = (hi - l.y) / dy; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } }
      if (ok && t1 - t0 > 0.02) return true;
    }
    for (const s of shells) {
      const c = Math.cos(s.yaw), n = Math.sin(s.yaw), ax = (l.x - s.x) * c - (l.z - s.z) * n, az = (l.x - s.x) * n + (l.z - s.z) * c, bx = (x - s.x) * c - (z - s.z) * n, bz = (x - s.x) * n + (z - s.z) * c;
      for (const w of s.walls) {
        const ex = w.x1 - w.x0, ez = w.z1 - w.z0, dx = bx - ax, dz = bz - az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue;
        const t = ((w.x0 - ax) * ez - (w.z0 - az) * ex) / den, u = ((w.x0 - ax) * dz - (w.z0 - az) * dx) / den; if (t <= 0 || t >= 1 || u < 0 || u > 1) continue;
        const h = l.y + (y - l.y) * t - s.y; if (h > w.h || h < -0.5) continue;
        const L = Math.hypot(ex, ez), q = u * L; let open = false; for (const o of w.op) if (q > o.a - 0.1 && q < o.b + 0.1 && h > o.y0 && h < o.y1 + 0.2 && o.k !== 'garage') { open = true; break; }
        if (!open) return true;
      }
      // Tak: ljus får inte gå genom taket
      const T = s.y + s.h; if ((l.y < T) !== (y < T)) { const t = (T - l.y) / (y - l.y), hx = ax + (bx - ax) * t, hz = az + (bz - az) * t; if (Math.abs(hx) < s.w / 2 && Math.abs(hz) < s.d / 2) return true; }
    }
    return false;
  }

  addLight(l: VolLight, sign = 1): void {
    const r = l.r, dst = l.k === 'always' || l.k === 'red' || l.k === 'player' ? this.a : this.n;
    const f = (s: number) => (((l.c >> s) & 255) / 255) ** 2.2; const cr = f(16) * l.i * 2.6 * sign, cg = f(8) * l.i * 2.6 * sign, cb = f(0) * l.i * 2.6 * sign;
    const shells = this.wallsNear(l), blds = this.m.buildings.filter((b) => Math.hypot(b.x - l.x, b.z - l.z) < Math.hypot(b.w, b.d) / 2 + r);
    const i0 = Math.max(0, Math.floor((l.x - r + 300) / RES)), i1 = Math.min(NX - 1, Math.floor((l.x + r + 300) / RES)), k0 = Math.max(0, Math.floor((l.z - r + 300) / RES)), k1 = Math.min(NZ - 1, Math.floor((l.z + r + 300) / RES)), j0 = Math.max(0, Math.floor((l.y - r - Y0) / RES)), j1 = Math.min(NY - 1, Math.floor((l.y + r - Y0) / RES));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * RES - 299, y = Y0 + j * RES + 1, z = k * RES - 299, d2 = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2; if (d2 >= r * r) continue;
      const q = this.idx(i, j, k); if (this.inside[q]) continue;
      let att = 1 - d2 / (r * r); att = (att * att) / (1 + d2 * 0.09); if (att < 0.002) continue;
      if (this.blocked(l, x, y, z, shells, blds)) continue;
      dst[q * 4]! += cr * att; dst[q * 4 + 1]! += cg * att; dst[q * 4 + 2]! += cb * att;
    }
  }

  /** Fyll solida celler från grannarna så att väggytor inte blir svarta av interpolering. */
  private dilate(): void {
    const ST = [1, -1, NX, -NX, NX * NY, -NX * NY];
    const src = [this.n.slice(), this.a.slice()], dst = [this.n, this.a];
    for (let q = 0; q < this.inside.length; q++) if (this.inside[q]) for (let t = 0; t < 2; t++) { let r = 0, g = 0, b = 0, a = 0, c = 0; for (const s of ST) { const p = q + s; if (p < 0 || p >= this.inside.length || this.inside[p]) continue; r += src[t]![p * 4]!; g += src[t]![p * 4 + 1]!; b += src[t]![p * 4 + 2]!; a += src[t]![p * 4 + 3]!; c++; } if (c) { dst[t]![q * 4] = r / c; dst[t]![q * 4 + 1] = g / c; dst[t]![q * 4 + 2] = b / c; if (t === 0) dst[0]![q * 4 + 3] = a / c; } }
  }
  private upload(): void { half(this.n, this.hn); half(this.a, this.ha); this.tn.needsUpdate = true; this.ta.needsUpdate = true; void this.renderer; }
  /** Uppdaterar bara spelarens lampor (växtlampor m.m.) – anropas när basen ändras. */
  refreshAlways(): void { half(this.a, this.ha); this.ta.needsUpdate = true; }

  private base = new Map<number, Float32Array>();
  /** Räknar om himmelssikt och lampor där spelarna byggt. Bara den lilla rutan skickas till grafikkortet. */
  region(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, walls: boolean, los: (x: number, y: number, z: number, X: number, Y: number, Z: number) => boolean, lamps: VolLight[]): void {
    const i0 = Math.max(0, Math.floor((x0 + 300) / RES)), i1 = Math.min(NX - 1, Math.floor((x1 + 300) / RES)), k0 = Math.max(0, Math.floor((z0 + 300) / RES)), k1 = Math.min(NZ - 1, Math.floor((z1 + 300) / RES)), j0 = Math.max(0, Math.floor((y0 - Y0) / RES)), j1 = Math.min(NY - 1, Math.floor((y1 - Y0) / RES)); if (i1 < i0 || k1 < k0 || j1 < j0) return;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = this.idx(i, j, k), x = i * RES - 299, y = Y0 + j * RES + 1, z = k * RES - 299; let b = this.base.get(q); if (!b) { b = new Float32Array(8); for (let c = 0; c < 4; c++) { b[c] = this.n[q * 4 + c]!; b[c + 4] = this.a[q * 4 + c]!; } this.base.set(q, b); }
      let vis = 1; if (walls) { let n = 0, s = 0; for (const [dx, dy, dz, w] of HEMI) { s += w; if (los(x, y, z, x + dx * 9, y + dy * 9, z + dz * 9)) n += w; } vis = /* lite ljus studsar in även i ett tätt rum */ 0.07 + 0.93 * (n / s) ** 1.25; }
      for (let c = 0; c < 3; c++) { this.n[q * 4 + c] = b[c]! * (0.12 + 0.88 * vis); this.a[q * 4 + c] = b[c + 4]!; } this.n[q * 4 + 3] = b[3]! * vis;
      for (const l of lamps) { const d2 = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2; if (d2 >= l.r * l.r) continue; let att = 1 - d2 / (l.r * l.r); att = (att * att) / (1 + d2 * 0.09); if (!los(l.x, l.y, l.z, x, y, z)) att *= 0.12; for (let c = 0; c < 3; c++) this.a[q * 4 + c]! += (((l.c >> (16 - c * 8)) & 255) / 255) ** 2.2 * l.i * 2.6 * att; }
    }
    const w = i1 - i0 + 1, h = j1 - j0 + 1, d = k1 - k0 + 1; for (const [src, dst, full] of [[this.n, this.tn, this.hn], [this.a, this.ta, this.ha]] as const) { const f = new Float32Array(w * h * d * 4); let o = 0; for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { const s = this.idx(i0, j, k) * 4; f.set(src.subarray(s, s + w * 4), o); o += w * 4; } const u = new Uint16Array(f.length); half(f, u); o = 0; for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { full.set(u.subarray(o, o + w * 4), this.idx(i0, j, k) * 4); o += w * 4; }
      const t = new THREE.Data3DTexture(u, w, h, d); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.unpackAlignment = 1; t.needsUpdate = true; this.renderer.copyTextureToTexture(t, dst, null, new THREE.Vector3(i0, j0, k0)); t.dispose(); }
  }

  /** Ljusnivå på en punkt – används för HUD (hur synlig du är) och ansiktsljus. */
  sample(x: number, y: number, z: number, night: number): number {
    const i = Math.floor((x + 300) / RES), j = Math.floor((y - Y0) / RES), k = Math.floor((z + 300) / RES); if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) return 1;
    const q = this.idx(i, j, k) * 4; return this.a[q]! + this.a[q + 1]! + this.a[q + 2]! + (this.n[q]! + this.n[q + 1]! + this.n[q + 2]!) * night;
  }
  skyAt(x: number, y: number, z: number): number { const i = Math.floor((x + 300) / RES), j = Math.floor((y - Y0) / RES), k = Math.floor((z + 300) / RES); if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) return 1; return this.n[this.idx(i, j, k) * 4 + 3]!; }
}
/** Riktningar över halvklotet med vikt. */
const HEMI: [number, number, number, number][] = [[0, 1, 0, 1.6], ...Array.from({ length: 6 }, (_, i): [number, number, number, number] => [Math.cos(i * 1.047) * 0.6, 0.8, Math.sin(i * 1.047) * 0.6, 1]), ...Array.from({ length: 8 }, (_, i): [number, number, number, number] => [Math.cos(i * 0.785 + 0.3) * 0.94, 0.34, Math.sin(i * 0.785 + 0.3) * 0.94, 0.55])];
const fb = new Float32Array(1), ib = new Uint32Array(fb.buffer);
function half(s: Float32Array, d: Uint16Array): void {
  for (let i = 0; i < s.length; i++) { const v = s[i]!; if (v === 0) { d[i] = 0; continue; } if (v === 1) { d[i] = 0x3c00; continue; } fb[0] = v; const x = ib[0]!, e = ((x >>> 23) & 255) - 112; d[i] = e <= 0 ? 0 : e >= 31 ? 0x7bff : ((x >>> 16) & 0x8000) | (e << 10) | ((x >>> 13) & 0x3ff); }
}
