/**
 * Stenblock, malm och klippor. Varje kropp är huggen av plan med rundade kanter. Normalerna räknas fram ur
 * planen, så att brotten syns skarpt även när formen har få trianglar. Ytan (brott, mossa, lav) ritas av `berg` i shadern.
 */
import * as THREE from 'three';
import { Geo, shade } from './geo.ts';
import { CAST } from './shadow.ts';
import { Rng } from '../../shared/rng.ts';

type V3 = [number, number, number]; type Plan = [number, number, number, number]; // normal och avstånd i meter

const ICO = new Map<number, { p: THREE.Vector3[]; t: number[] }>();
function ico(d: number): { p: THREE.Vector3[]; t: number[] } {
  let r = ICO.get(d); if (r) return r; const a = new THREE.IcosahedronGeometry(1, d).getAttribute('position'), m = new Map<string, number>(); r = { p: [], t: [] };
  for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a, i), k = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`; let j = m.get(k); if (j === undefined) { m.set(k, (j = r.p.length)); r.p.push(v); } r.t.push(j); }
  ICO.set(d, r); return r;
}

/** En kropp runt c. d = indelning (20·(d+1)² trianglar), b = kanternas skärpa (stor = vass), mossa 0–1 (0,5 = som marken). bort(y) får vara sann där kroppen ligger under jord. */
export function kropp(g: Geo, c: V3, P: Plan[], d: number, b: number, col: number, mossa: number, ry = 0): void {
  const { p, t } = ico(d), cs = Math.cos(ry), sn = Math.sin(ry), e = P.map(() => 0), id: number[] = []; g.m({ c: col, l: 'berg', r: mossa });
  const F = (v: THREE.Vector3, R: number) => { let m = -1e9; P.forEach((q, i) => { e[i] = (v.x * q[0] + v.y * q[1] + v.z * q[2]) * R - q[3]; if (e[i]! > m) m = e[i]!; }); let s = 0; for (const x of e) s += Math.exp(b * (x - m)); return m + Math.log(s) / b; };
  for (const v of p) {
    let lo = 0, hi = 12; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (F(v, m) > 0) hi = m; else lo = m; } const f = F(v, lo); let nx = 0, ny = 0, nz = 0; P.forEach((q, i) => { const w = Math.exp(b * (e[i]! - f)); nx += w * q[0]; ny += w * q[1]; nz += w * q[2]; }); const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    const x = v.x * lo, z = v.z * lo; id.push(g.vert(c[0] + x * cs + z * sn, c[1] + v.y * lo, c[2] - x * sn + z * cs, nx * cs + nz * sn, ny, -nx * sn + nz * cs, x, z));
  }
  for (let i = 0; i < t.length; i += 3) g.tri(id[t[i]!]!, id[t[i + 1]!]!, id[t[i + 2]!]!);
}
/** Runt block: plan åt alla håll på en ellipsoid. */
export function rund(r: Rng, h: V3, n: number, lo = 0.8, hi = 0.99): Plan[] {
  const P: Plan[] = [], o = r.range(0, 6); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996 + o; const v = new THREE.Vector3(Math.cos(a) * q + r.range(-0.22, 0.22), y + r.range(-0.18, 0.18), Math.sin(a) * q + r.range(-0.22, 0.22)).normalize(); P.push([v.x, v.y, v.z, Math.sqrt((v.x * h[0]) ** 2 + (v.y * h[1]) ** 2 + (v.z * h[2]) ** 2) * r.range(lo, hi)]); } return P;
}
/** Kantigt block: sex sidor som lutar lite och några avslagna hörn. ner = hur mycket längre ner det fortsätter (i backen). */
function kant(r: Rng, h: V3, luta: number, horn: number, ner = 0): Plan[] {
  const P: Plan[] = [], add = (x: number, y: number, z: number, k: number) => { const l = Math.sqrt(x * x + y * y + z * z); x /= l; y /= l; z /= l; P.push([x, y, z, (Math.abs(x) * h[0] + Math.abs(y) * h[1] + Math.abs(z) * h[2]) * k]); };
  add(1, r.range(-0.05, 0.22), r.range(-0.2, 0.2), 0.96); add(-1, r.range(-0.05, 0.22), r.range(-0.2, 0.2), 0.96); add(r.range(-0.14, 0.14), 1, r.range(-0.1, 0.22), 0.95); P.push([0, -1, 0, h[1] + ner]); add(r.range(-0.16, 0.16), luta, 1, 0.94); add(r.range(-0.2, 0.2), 0, -1, 1);
  for (let i = 0; i < horn; i++) { const s = i % 2 ? 1 : -1; add(s * r.range(0.35, 1), r.range(0.15, 0.95), r.range(0.3, 1), r.range(0.70, 0.86)); } return P;
}

/** Stenblock i skogen: ett runt, mossigt block med några småstenar bredvid. nivå 0 nära, 1 långt håll. */
export function blockForm(v: number, niva: number): THREE.BufferGeometry {
  const r = new Rng(40 + v * 7), g = new Geo(), c = [0xffffff, 0xf2ece4, 0xe6ecf2][v % 3]!;
  kropp(g, [0, 0.22, 0], rund(r, [1.28, 0.98, 1.08], 17), niva ? 2 : 6, 11, c, 0.56);
  for (let i = 0; i < 3; i++) { const a = r.range(0, 6.28), s = r.range(0.16, 0.34); if (niva) break; kropp(g, [Math.cos(a) * 1.42, s * 0.25, Math.sin(a) * 1.3], rund(r, [s * 1.2, s * 0.8, s], 11), 2, 22, shade(c, 0.94), 0.5, a); }
  return g.groundAO(-0.15, 0.6, 0.5).build();
}
/** Sten eller malm att bryta: spruckna, ljusa skärvor som reser sig ur grus. Malmen har glänsande ådror. */
export function brytForm(metall: boolean, v: number, niva: number): THREE.BufferGeometry {
  const r = new Rng(90 + v * 5 + (metall ? 31 : 0)), g = new Geo(), c = metall ? 0xb39a8c : 0xffffff, m = 0.16;
  kropp(g, [0, 0.1, 0], rund(r, [1.12, 0.62, 1.0], 13), niva ? 2 : 4, 13, shade(c, 0.86), 0.34);
  const S: [number, number, number, number, number][] = [[0, 0, 0.52, 1.15, 0.05], [0.52, 0.2, 0.36, 0.82, 0.32], [-0.5, 0.26, 0.38, 0.72, -0.3], [0.12, -0.5, 0.40, 0.88, 0.2]]; S.forEach(([x, z, w, h, l], i) => { const P = kant(r, [w, h, w * 0.86], r.range(0.1, 0.35), 5); g.push().t(x, 0.1, z).rz(-l).rx(z * 0.4); kropp(g, [0, 0, 0], P, niva ? 1 : 3, 18, i === 1 && metall ? 0x9c8b84 : c, m, r.range(0, 6)); g.pop(); });
  for (let i = 0; i < (niva ? 0 : 7); i++) { const a = i * 0.9 + r.range(-0.2, 0.2), s = r.range(0.09, 0.2); kropp(g, [Math.cos(a) * r.range(1.1, 1.4), s * 0.2, Math.sin(a) * r.range(1.0, 1.3)], kant(r, [s, s * 0.7, s * 0.9], 0.2, 3), 1, 34, c, 0.2, a); }
  if (metall) for (let i = 0; i < (niva ? 6 : 15); i++) { /* ådror: korn av koppar och järn i brottytorna */ const a = r.range(0, 6.28), y = r.range(0.25, 1.0), q = lerpR(y); g.m({ c: r.pick([0xe08a4a, 0xf0a860, 0xc8d0d4, 0xd9803c]), l: 'metal', m: true, r: 0.26, e: 0.07 }); g.push().t(Math.cos(a) * q, y, Math.sin(a) * q * 0.9).ry(r.range(0, 6)).rx(r.range(0, 3)); g.box(r.range(0.13, 0.26), r.range(0.09, 0.17), r.range(0.11, 0.2), 0.03, { c: true }); g.pop(); }
  return g.groundAO(-0.1, 0.5, 0.5).build();
}
const lerpR = (y: number): number => 0.86 - y * 0.46;

/** Klippa i en brant: +z är nedför. Några stora block som skjuter ut ur berget. */
export function klippForm(v: number, niva: number): THREE.BufferGeometry {
  const r = new Rng(200 + v * 11), g = new Geo(), s = v % 2 ? -1 : 1, C = [0xffffff, 0xf3eee6, 0xe9edf2], D = (n: number) => (niva ? 1 : n);
  const B: [number, number, number, number, number, number, number][] = v === 2
    ? [[0, -0.9, -0.3, 3.0, 2.0, 1.5, 0.05], [1.7 * s, -0.1, -1.1, 1.7, 1.9, 1.3, 0.25], [-2.3 * s, -1.9, 0.7, 1.5, 1.4, 1.3, -0.3], [0.9 * s, -2.7, 1.7, 1.7, 1.0, 1.0, 0.12]]
    : [[0, -0.6, -0.2, 2.2, 2.0, 1.6, r.range(-0.1, 0.1)], [2.2 * s, -1.2, 0.3, 1.4, 1.6, 1.3, 0.3 * s], [-2.1 * s, -1.5, 0.4, 1.35, 1.35, 1.3, -0.28 * s], [0.5 * s, -2.5, 1.7, 1.6, 1.0, 1.0, r.range(-0.3, 0.3)], [-0.9 * s, 0.9, -1.5, 1.5, 0.9, 1.1, 0.2 * s]];
  B.forEach((b, i) => kropp(g, [b[0], b[1], b[2]], kant(r, [b[3] * r.range(0.94, 1.06), b[4], b[5]], r.range(0.10, 0.30), 6, 2.6), D(i === 0 ? 7 : 6), 9, C[(i + v) % 3]!, 0.52, b[6]));
  return g.build();
}

interface Sort { L: { id: number; x: number; z: number; M: THREE.Matrix4 }[]; near: THREE.InstancedMesh; far: THREE.InstancedMesh; r: number }
/** Alla lösa stenar. De är få nog att delas upp på en detaljerad och en enkel nivå varje gång spelaren gått några meter. */
export class Stenar {
  private S: Sort[] = []; private borta = new Set<number>(); private x = 1e9; private z = 1e9; private k = 0;
  constructor(private scene: THREE.Object3D, private mat: THREE.Material, private depth: THREE.Material) {}
  /** form(nivå) ger geometrin, r = hur långt bort (gånger detaljavståndet) den fina nivån används. dela = dela upp efter väderstreck, så att det bakom ryggen inte ritas. */
  sort(form: (n: number) => THREE.BufferGeometry, L: Sort['L'], r: number, dela = false): void {
    if (!L.length) return; const G = [form(0), form(1)]; if (!dela) { this.del(G, L, r); return; }
    const D = new Map<number, Sort['L']>(); for (const q of L) { const k = q.z < -200 ? (q.x < 0 ? 0 : 1) : q.x < 0 ? 2 : 3; if (!D.has(k)) D.set(k, []); D.get(k)!.push(q); } for (const l of D.values()) this.del(G, l, r);
  }
  private del(G: THREE.BufferGeometry[], L: Sort['L'], r: number): void {
    const [near, far] = [0, 1].map((n) => { const me = new THREE.InstancedMesh(G[n], this.mat, L.length); me.count = 0; me.matrixAutoUpdate = false; me.userData.depth = this.depth; me.userData.kask = n ? CAST[2] | CAST[3] : CAST[0] | CAST[1] | CAST[2]; this.scene.add(me); return me; }) as [THREE.InstancedMesh, THREE.InstancedMesh]; this.S.push({ L, near, far, r });
  }
  has(id: number): boolean { return this.S.some((s) => s.L.some((q) => q.id === id)); }
  set(id: number, on: boolean): void { if (on) this.borta.delete(id); else this.borta.add(id); this.x = 1e9; }
  update(x: number, z: number, lod: number): void {
    if (lod === this.k && (x - this.x) ** 2 + (z - this.z) ** 2 < 16) return; this.x = x; this.z = z; this.k = lod;
    for (const s of this.S) { let a = 0, b = 0, m = 1e9; const R = (s.r * lod) ** 2; for (const q of s.L) { if (this.borta.has(q.id)) continue; const d = (q.x - x) ** 2 + (q.z - z) ** 2; m = Math.min(m, d); if (d < R) s.near.setMatrixAt(a++, q.M); else s.far.setMatrixAt(b++, q.M); } /* de inre skuggkaskaderna ritas bara om någon sten är i närheten */ s.near.userData.kask = (m < 28 ** 2 ? CAST[0] : 0) | (m < 52 ** 2 ? CAST[1] : 0) | CAST[2]; s.near.count = a; s.far.count = b; s.near.visible = a > 0; s.far.visible = b > 0; s.near.instanceMatrix.needsUpdate = s.far.instanceMatrix.needsUpdate = true; for (const m of [s.near, s.far]) if (m.count) m.computeBoundingSphere(); }
  }
}
