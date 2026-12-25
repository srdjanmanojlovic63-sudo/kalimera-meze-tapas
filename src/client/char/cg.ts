/** Byggare för skinnade figurer. Samma materialspråk som Geo, plus benvikter och en personlig textur (tatueringar, tryck, smink). */
import * as THREE from 'three';
import { Geo, L, type Layer } from '../render/geo.ts';

/** Flaggor i aMat.w */
export const C_SKIN = 1, C_HAIR = 2, C_EYE = 4, C_CLOTH = 8, C_METAL = 16, C_GLOSS = 32, C_LASH = 64;
/** Upp till tre ben med vikter. */
export interface Wt { a: number; b: number; c: number; wa: number; wb: number; wc: number }
export const wt = (a = 0, wa = 1, b = 0, wb = 0, c = 0, wc = 0): Wt => ({ a, b, c, wa, wb, wc });
/** su, sv = läge på sömnadsarket, sl = lager + 1 (0 = inget ark), st = trådens färg. fold blir arkets styrka när det finns ett.
 * För hår (sl = 0): su = tvärs över slingan, sv = från rot till spets, st = 1 slinga, 2 stubbens skal, 3 bryn, 4 fransar. */
export interface Att { c: number; ao: number; u: number; v: number; au: number; av: number; fold: number; su: number; sv: number; sl: number; st: number; w: Wt }
export type V3 = [number, number, number];

export class CG {
  private cap = 6000; n = 0;
  pos = new Float32Array(this.cap * 3); nor = new Int16Array(this.cap * 4); uv = new Float32Array(this.cap * 4); col = new Uint8Array(this.cap * 4); mat = new Uint8Array(this.cap * 4); si = new Uint8Array(this.cap * 4); sw = new Uint8Array(this.cap * 4); se = new Uint16Array(this.cap * 4);
  /** far = glesare trianglar för figurer på håll. */
  idx: number[] = []; far: number[] = []; lay = 0; em = 0; ro = 200; fl = 0;
  private grow(): void { this.cap *= 2; const g = <T extends Float32Array | Int16Array | Uint8Array | Uint16Array>(a: T, k: number): T => { const b = new (a.constructor as new (n: number) => T)(this.cap * k); b.set(a as never); return b; }; this.pos = g(this.pos, 3); this.nor = g(this.nor, 4); this.uv = g(this.uv, 4); this.col = g(this.col, 4); this.mat = g(this.mat, 4); this.si = g(this.si, 4); this.sw = g(this.sw, 4); this.se = g(this.se, 4); }
  /** Material för kommande hörn. */
  m(l: Layer, r = 0.8, fl = 0, e = 0): this { this.lay = L[l]; this.ro = Math.round(r * 255); this.fl = fl; this.em = Math.round(Math.min(1, e / 10) ** 0.5 * 255); return this; }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, A: Att): number {
    if (this.n >= this.cap) this.grow(); const i = this.n++, i4 = i * 4; this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; this.nor[i4] = Math.round((nx / l) * 32767); this.nor[i4 + 1] = Math.round((ny / l) * 32767); this.nor[i4 + 2] = Math.round((nz / l) * 32767); this.nor[i4 + 3] = Math.round(Math.min(1, A.fold) * 32767);
    this.uv[i4] = A.u; this.uv[i4 + 1] = A.v; this.uv[i4 + 2] = A.au; this.uv[i4 + 3] = A.av; this.col[i4] = (A.c >> 16) & 255; this.col[i4 + 1] = (A.c >> 8) & 255; this.col[i4 + 2] = A.c & 255; this.col[i4 + 3] = Math.round(Math.max(0, Math.min(1, A.ao)) * 255);
    this.mat[i4] = this.lay; this.mat[i4 + 1] = this.em; this.mat[i4 + 2] = this.ro; this.mat[i4 + 3] = this.fl; const w = A.w, s = w.wa + w.wb + w.wc || 1; let a = Math.round((w.wa / s) * 255), b = Math.round((w.wb / s) * 255); if (a + b > 255) b = 255 - a; this.si[i4] = w.a; this.si[i4 + 1] = w.b; this.si[i4 + 2] = w.c; this.sw[i4] = a; this.sw[i4 + 1] = b; this.sw[i4 + 2] = 255 - a - b; if (A.sl || A.st) { this.se[i4] = Math.round(Math.min(1.9999, Math.max(0, A.su)) * 32768); this.se[i4 + 1] = Math.round(A.sv * 65535); this.se[i4 + 2] = A.sl; this.se[i4 + 3] = A.st; } return i;
  }
  /**
   * Rutnät nu×nv. pt ger position, at fyller i egenskaper (normalen är redan känd). wrap sluter varvet i u-led.
   * hole(i,j)=true hoppar över en ruta. Returnerar positioner och normaler för påbyggnad.
   */
  grid(nu: number, nv: number, wrap: boolean, pt: (i: number, j: number, o: V3) => void, at: (i: number, j: number, p: V3, n: V3, a: Att) => void, o: { flip?: boolean; nrm?: (p: V3, n: V3, i: number, j: number) => void; hole?: (i: number, j: number) => boolean } = {}): { p: Float32Array; n: Float32Array; nu: number; nv: number; base: number } {
    const P = new Float32Array(nu * nv * 3), N = new Float32Array(nu * nv * 3), q: V3 = [0, 0, 0], m: V3 = [0, 0, 0];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { pt(i, j, q); const k = (j * nu + i) * 3; P[k] = q[0]; P[k + 1] = q[1]; P[k + 2] = q[2]; }
    const s = o.flip ? -1 : 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const il = wrap ? (i + nu - 1) % nu : Math.max(0, i - 1), ir = wrap ? (i + 1) % nu : Math.min(nu - 1, i + 1), jd = Math.max(0, j - 1), ju = Math.min(nv - 1, j + 1); const a = (j * nu + il) * 3, b = (j * nu + ir) * 3, c = (jd * nu + i) * 3, d = (ju * nu + i) * 3;
      const ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[d]! - P[c]!, vy = P[d + 1]! - P[c + 1]!, vz = P[d + 2]! - P[c + 2]!; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z); if (l > 1e-12) { x /= l; y /= l; z /= l; } const k = (j * nu + i) * 3; N[k] = x * s; N[k + 1] = y * s; N[k + 2] = z * s;
    }
    // Urartade rader (poler): låna medelnormalen av grannraden
    for (const [j, k] of [[0, 1], [nv - 1, nv - 2]] as const) { let sx = 0, sy = 0, sz = 0, bad = false; for (let i = 0; i < nu; i++) { const t = (j * nu + i) * 3; if (Math.hypot(N[t]!, N[t + 1]!, N[t + 2]!) < 0.5) bad = true; const r = (k * nu + i) * 3; sx += N[r]!; sy += N[r + 1]!; sz += N[r + 2]!; } if (bad) { const l = Math.hypot(sx, sy, sz) || 1; for (let i = 0; i < nu; i++) { const t = (j * nu + i) * 3; N[t] = sx / l; N[t + 1] = sy / l; N[t + 2] = sz / l; } } }
    const base = this.n, cols = wrap ? nu + 1 : nu; const A: Att = { c: 0xffffff, ao: 1, u: 0, v: 0, au: 0, av: 0, fold: 0, su: 0, sv: 0, sl: 0, st: 0, w: wt() };
    for (let j = 0; j < nv; j++) for (let i = 0; i < cols; i++) { const k = (j * nu + (i % nu)) * 3; q[0] = P[k]!; q[1] = P[k + 1]!; q[2] = P[k + 2]!; m[0] = N[k]!; m[1] = N[k + 1]!; m[2] = N[k + 2]!; if (o.nrm) o.nrm(q, m, i, j); A.ao = 1; A.fold = 0; A.au = 0; A.av = 0; A.sl = 0; A.st = 0; at(i, j, q, m, A); this.vert(q[0], q[1], q[2], m[0], m[1], m[2], A); }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < cols - 1; i++) { if (o.hole?.(i, j)) continue; const a = base + j * cols + i, b = a + 1, c = a + cols + 1, d = a + cols; if (o.flip) this.idx.push(a, c, b, a, d, c); else this.idx.push(a, b, c, a, c, d); }
    const su = cols > 27 ? 3 : cols > 10 ? 2 : 1, sv = nv > 20 ? 3 : nv > 5 ? 2 : 1, F = this.far, cell = (i: number, j: number, i1: number, j1: number) => { const a = base + j * cols + i, b = base + j * cols + i1, c = base + j1 * cols + i1, d = base + j1 * cols + i; if (o.flip) F.push(a, c, b, a, d, c); else F.push(a, b, c, a, c, d); };
    for (let j = 0; j < nv - 1; j += sv) for (let i = 0; i < cols - 1; i += su) { const i1 = Math.min(cols - 1, i + su), j1 = Math.min(nv - 1, j + sv); let h = false; if (o.hole) for (let y = j; y < j1; y++) for (let x = i; x < i1; x++) h ||= o.hole(x, y); if (!h) cell(i, j, i1, j1); else for (let y = j; y < j1; y++) for (let x = i; x < i1; x++) if (!o.hole!(x, y)) cell(x, y, x + 1, y + 1); }
    return { p: P, n: N, nu, nv, base };
  }
  /** Lägger in hårda delar byggda med Geo. Färgen följer med; alla hörn får samma vikter. */
  rigid(w: Wt, f: (g: Geo) => void, M?: THREE.Matrix4, fl?: number): void {
    const g = new Geo(); g.lod = true; g.dropMid = 0.02; g.dropFar = 0.06; if (M) { g.M.copy(M); g.push().pop(); } f(g); const A: Att = { c: 0, ao: 1, u: 0, v: 0, au: 0, av: 0, fold: 0, su: 0, sv: 0, sl: 0, st: 0, w }; const b = this.n; const ol = this.lay, oe = this.em, or = this.ro, of = this.fl;
    for (let i = 0; i < g.n; i++) { this.lay = g.mat[i * 4]!; this.em = g.mat[i * 4 + 1]!; this.ro = g.mat[i * 4 + 2]!; this.fl = fl ?? ((g.mat[i * 4 + 3]! & 16) | C_CLOTH); A.c = (g.col[i * 4]! << 16) | (g.col[i * 4 + 1]! << 8) | g.col[i * 4 + 2]!; A.ao = g.col[i * 4 + 3]! / 255; A.u = g.uv[i * 2]!; A.v = g.uv[i * 2 + 1]!; this.vert(g.pos[i * 3]!, g.pos[i * 3 + 1]!, g.pos[i * 3 + 2]!, g.nor[i * 4]!, g.nor[i * 4 + 1]!, g.nor[i * 4 + 2]!, A); }
    for (const i of g.idx) this.idx.push(b + i); for (const i of g.far) this.far.push(b + i); this.lay = ol; this.em = oe; this.ro = or; this.fl = of;
  }
  /** Det färdiga resultatet som rena talfält. */
  falt(): Falt { const n = this.n, ix = (a: number[]) => (n > 65535 ? new Uint32Array(a) : new Uint16Array(a)); return { n, pos: this.pos.slice(0, n * 3), nor: this.nor.slice(0, n * 4), uv: this.uv.slice(0, n * 4), col: this.col.slice(0, n * 4), mat: this.mat.slice(0, n * 4), se: this.se.slice(0, n * 4), si: this.si.slice(0, n * 4), sw: this.sw.slice(0, n * 4), idx: ix(this.idx), far: ix(this.far) }; }
  build(): THREE.BufferGeometry { return geoAv(this.falt()); }
}
/** En figurdel som rena talfält, så att den kan lämnas över mellan trådar utan att kopieras. */
export interface Falt { n: number; pos: Float32Array<ArrayBuffer>; nor: Int16Array<ArrayBuffer>; uv: Float32Array<ArrayBuffer>; col: Uint8Array<ArrayBuffer>; mat: Uint8Array<ArrayBuffer>; se: Uint16Array<ArrayBuffer>; si: Uint8Array<ArrayBuffer>; sw: Uint8Array<ArrayBuffer>; idx: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>; far: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer> }
export const buffertar = (f: Falt): ArrayBuffer[] => [f.pos, f.nor, f.uv, f.col, f.mat, f.se, f.si, f.sw, f.idx, f.far].map((a) => a.buffer);
export function geoAv(f: Falt): THREE.BufferGeometry {
  const A = (a: THREE.TypedArray, k: number, norm = false) => new THREE.BufferAttribute(a, k, norm), nb = A(f.nor, 4, true), T: Record<string, THREE.BufferAttribute> = { position: A(f.pos, 3), normal: nb, aNor: nb, aUv: A(f.uv, 4), aCol: A(f.col, 4, true), aMat: A(f.mat, 4), aSew: A(f.se, 4), skinIndex: A(f.si, 4), skinWeight: A(f.sw, 4, true) }, B = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
  const [g, q] = [f.idx, f.far].map((ix) => { const h = new THREE.BufferGeometry(); for (const k in T) h.setAttribute(k, T[k]!); h.setIndex(A(ix, 1)); h.boundingSphere = B; return h; }) as [THREE.BufferGeometry, THREE.BufferGeometry]; g.userData.far = q; return g;
}
/** Matris som ställer lokal +z längs n, lokal +y så nära up som möjligt, i punkten p. */
export function orient(p: ArrayLike<number>, n: ArrayLike<number>, up: V3 = [0, 1, 0]): THREE.Matrix4 { const z = new THREE.Vector3(n[0], n[1], n[2]).normalize(), u = new THREE.Vector3(...up); if (Math.abs(z.dot(u)) > 0.98) u.set(0, 0, 1); const x = u.clone().cross(z).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p[0]!, p[1]!, p[2]!); }
