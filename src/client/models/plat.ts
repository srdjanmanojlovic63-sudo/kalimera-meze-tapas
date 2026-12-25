/** Plåt: mjuka ytor, upphöjda plattor, fogar, nummerskyltar och dekor. Används av alla fordon. */
import * as THREE from 'three';
import { lerp } from '../../shared/math.ts';
import { Rng } from '../../shared/rng.ts';
import { FL_PAINT, Geo, type MatOpt } from '../render/geo.ts';

export type P3 = [number, number, number];
export type S2 = (a: number, b: number) => P3;
export const HP = Math.PI / 2, TAU = Math.PI * 2;
export const PAINT: MatOpt = { c: 0xffffff, r: 0.24, f: FL_PAINT }, PLAST: MatOpt = { c: 0x1d2024, r: 0.62 }, CHROME: MatOpt = { c: 0xd4dadf, m: true, r: 0.2 }, DARK: MatOpt = { c: 0x0e1013, r: 0.95 }, LINING: MatOpt = { c: 0x23262b, r: 0.9 }, GLOSS: MatOpt = { c: 0x0b0d10, r: 0.12 };

/** Mjuk monoton kurva genom punkter. */
export function curve(p: [number, number][]): (x: number) => number {
  const n = p.length; if (n === 1) return () => p[0]![1]; const d: number[] = [], m: number[] = []; for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1]![1] - p[i]![1]) / (p[i + 1]![0] - p[i]![0]); m[0] = d[0]!; m[n - 1] = d[n - 2]!; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1]! * d[i]! <= 0 ? 0 : (2 * d[i - 1]! * d[i]!) / (d[i - 1]! + d[i]!);
  return (x) => { if (x <= p[0]![0]) return p[0]![1]; if (x >= p[n - 1]![0]) return p[n - 1]![1]; let i = 0; while (x > p[i + 1]![0]) i++; const h = p[i + 1]![0] - p[i]![0], t = (x - p[i]![0]) / h, t2 = t * t, t3 = t2 * t; return p[i]![1] * (2 * t3 - 3 * t2 + 1) + m[i]! * h * (t3 - 2 * t2 + t) + p[i + 1]![1] * (3 * t2 - 2 * t3) + m[i + 1]! * h * (t3 - t2); };
}
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const CEN: P3 = [0, 0.8, 0];
export function normalAt(S: S2, a: number, b: number, e = 2e-3): P3 { return unit(cross(sub(S(a + e, b), S(a - e, b)), sub(S(a, b + e), S(a, b - e)))); }

/** Trianglar för ett rutnät av hörn (rad för rad), glesare på håll. */
export function weave(g: Geo, id: number[], na: number, nb: number, sg: number, ma = Math.min(2, na), mb = Math.min(2, nb), fa = Math.min(na, Math.max(2, Math.round(na / 4))), fb = Math.min(nb, Math.max(2, Math.round(nb / 4)))): void {
  const w = na + 1, run = (sa: number, sb: number) => { for (let j = 0; j < nb; j += sb) for (let i = 0; i < na; i += sa) { const i1 = Math.min(na, i + sa), j1 = Math.min(nb, j + sb), a = id[j * w + i]!, b = id[j * w + i1]!, c = id[j1 * w + i1]!, d = id[j1 * w + i]!; if (sg > 0) { g.tri(a, b, c); g.tri(a, c, d); } else { g.tri(a, c, b); g.tri(a, d, c); } } };
  if (!g.lod) { run(1, 1); return; } g.only(1, () => run(1, 1)); g.only(2, () => run(ma, mb)); g.only(4, () => run(fa, fb));
}
/** Mjuk yta S(a,b) som ett rutnät. */
export function surf(g: Geo, S: S2, a0: number, a1: number, na: number, b0: number, b1: number, nb: number, o: { c?: P3; inw?: boolean; ao?: (a: number, b: number) => number } = {}): void {
  const P: P3[] = [], N: P3[] = [], ea = (a1 - a0) * 2e-3, eb = (b1 - b0) * 2e-3; let s = 0; const C = o.c ?? CEN;
  for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const a = lerp(a0, a1, i / na), b = lerp(b0, b1, j / nb), p = S(a, b); const A0 = i ? a - ea : a, A1 = i < na ? a + ea : a, B0 = j ? b - eb : b, B1 = j < nb ? b + eb : b; const n = unit(cross(sub(S(A1, b), S(A0, b)), sub(S(a, B1), S(a, B0)))); P.push(p); N.push(n); s += dot(n, unit(sub(p, C))); }
  const sg = (s < 0 ? -1 : 1) * (o.inw ? -1 : 1), id: number[] = []; const ca = g.ca; let k = 0; for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++, k++) { const p = P[k]!, n = N[k]!; if (o.ao) g.ca = Math.round(ca * o.ao(i / na, j / nb)); const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]); const [u, v] = ax > ay && ax > az ? [p[2], p[1]] : ay > az ? [p[0], p[2]] : [p[0], p[1]]; id.push(g.vert(p[0], p[1], p[2], n[0] * sg, n[1] * sg, n[2] * sg, u, v)); }
  g.ca = ca; weave(g, id, na, nb, sg);
}
/** Upphöjd platta på en yta. q = fyra hörn i ytans parametrar, d = tjocklek. */
export function pad(g: Geo, S: S2, q: [number, number][], d: number, o: { nx?: number; ny?: number; bev?: number; base?: number; c?: P3; rnd?: number; n?: P3 } = {}): void {
  const nx = o.nx ?? 2, ny = o.ny ?? 2, bev = o.bev ?? Math.min(0.008, Math.abs(d) * 0.7), base = o.base ?? -0.01, C = o.c ?? CEN;
  const [q0, q1, q2, q3] = q as [[number, number], [number, number], [number, number], [number, number]]; const T = (s: number, t: number): [number, number] => [lerp(lerp(q0[0], q1[0], s), lerp(q3[0], q2[0], s), t), lerp(lerp(q0[1], q1[1], s), lerp(q3[1], q2[1], s), t)];
  const mid = T(0.5, 0.5), nm = normalAt(S, mid[0], mid[1]), sg = o.n ? (dot(nm, o.n) < 0 ? -1 : 1) : dot(nm, sub(S(mid[0], mid[1]), C)) < 0 ? -1 : 1;
  const ori = ((q1[0] - q0[0]) * (q3[1] - q0[1]) - (q1[1] - q0[1]) * (q3[0] - q0[0]) < 0 ? -1 : 1) * sg; // åt vilket håll hörnen går runt, sett utifrån
  const R = (s: number, t: number, off: number): P3 => { const [a, b] = T(s, t), p = S(a, b), n = normalAt(S, a, b); return [p[0] + n[0] * sg * off, p[1] + n[1] * sg * off, p[2] + n[2] * sg * off]; };
  const ls = Math.max(1e-3, Math.hypot(...sub(R(1, 0.5, 0), R(0, 0.5, 0)))), lt = Math.max(1e-3, Math.hypot(...sub(R(0.5, 1, 0), R(0.5, 0, 0)))), is = Math.min(0.45, bev / ls), it = Math.min(0.45, bev / lt), rs = Math.min(0.5, (o.rnd ?? 0) / ls), rt = Math.min(0.5, (o.rnd ?? 0) / lt);
  // Rundade hörn: rutnätets ytterkant dras in
  const m = (s: number, t: number): [number, number] => { if (!rs) return [s, t]; const cs = s < rs ? rs : s > 1 - rs ? 1 - rs : s, ct = t < rt ? rt : t > 1 - rt ? 1 - rt : t; const dx = (s - cs) / rs, dy = (t - ct) / rt, k = Math.max(Math.abs(dx), Math.abs(dy)), l = Math.hypot(dx, dy); return l > 1 ? [cs + (dx / l) * k * rs, ct + (dy / l) * k * rt] : [s, t]; };
  const gx: number[] = [], gy: number[] = []; const seq = (n: number, r: number) => (r ? [0, r * 0.35, r * 0.7, r, ...Array.from({ length: n - 1 }, (_, i) => lerp(r, 1 - r, (i + 1) / n)), 1 - r, 1 - r * 0.7, 1 - r * 0.35, 1] : Array.from({ length: n + 1 }, (_, i) => i / n)); gx.push(...seq(nx, rs)); gy.push(...seq(ny, rt));
  const inn = (s: number, t: number): [number, number] => { const [x, y] = m(s, t); return [lerp(is, 1 - is, x), lerp(it, 1 - it, y)]; };
  const id: number[] = [], Nx = gx.length, Ny = gy.length; for (const t of gy) for (const s of gx) { const [x, y] = inn(s, t), p = R(x, y, d), [a, b] = T(x, y), n = normalAt(S, a, b); id.push(g.vert(p[0], p[1], p[2], n[0] * sg, n[1] * sg, n[2] * sg, x * ls, y * lt)); }
  const lv = g.level(ls, lt, Math.abs(d)); g.only(lv, () => weave(g, id, Nx - 1, Ny - 1, ori, 3, 3, Nx - 1 > 11 ? Math.ceil((Nx - 1) / 5) : Nx - 1 > 4 ? Math.ceil((Nx - 1) / 2) : Nx - 1, Ny - 1));
  const ring: [number, number][] = []; for (let i = 0; i < Nx - 1; i++) ring.push([gx[i]!, 0]); for (let j = 0; j < Ny - 1; j++) ring.push([1, gy[j]!]); for (let i = Nx - 1; i > 0; i--) ring.push([gx[i]!, 1]); for (let j = Ny - 1; j > 0; j--) ring.push([0, gy[j]!]);
  if (g.lod && !(g.mask & 1)) return; const side = () => { for (let i = 0; i < ring.length; i++) { const A = ring[i]!, B = ring[(i + 1) % ring.length]!; const a = R(...m(...A), base), b = R(...m(...B), base), c = R(...inn(...B), d), e = R(...inn(...A), d); if (ori > 0) g.quad(a, b, c, e); else g.quad(b, a, e, c); } }; if (g.lod) g.only(Math.abs(d) > 0.02 && lv > 1 ? 3 : 1, side); else side();
}
/** Smal fog eller list längs en yta. */
/** En fog kan gå över flera ytor i rad (huv, front …): alla punkter samlas till ett enda band så att hörnen blir hela. */
export function fog(g: Geo, delar: [S2, [number, number][]][], w: number, off = 0.0022): void {
  const P: P3[] = [], N: P3[] = [];
  for (const [S, raw] of delar) {
    const pts: [number, number][] = [raw[0]!], dela = (a: [number, number], b: [number, number], A: P3, B: P3, n: number): void => { const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], M = S(m[0], m[1]), l = Math.hypot(...sub(A, B)), d = Math.hypot(M[0] - (A[0] + B[0]) / 2, M[1] - (A[1] + B[1]) / 2, M[2] - (A[2] + B[2]) / 2); if (n < 6 && (l > 0.22 || d > 0.0009)) { dela(a, m, A, M, n + 1); dela(m, b, M, B, n + 1); } else pts.push(b); };
    for (let i = 1; i < raw.length; i++) { const a = raw[i - 1]!, b = raw[i]!; dela(a, b, S(a[0], a[1]), S(b[0], b[1]), 0); }
    for (const [a, b] of pts) { const p = S(a, b), n = normalAt(S, a, b), m: P3 = dot(n, sub(p, CEN)) < 0 ? [-n[0], -n[1], -n[2]] : n, l = P.length - 1; if (l >= 0 && Math.hypot(...sub(P[l]!, p)) < 0.006) { N[l] = unit([N[l]![0] + m[0], N[l]![1] + m[1], N[l]![2] + m[2]]); continue; } P.push(p); N.push(m); }
  }
  let pa = -1, pb = -1;
  g.only(w > 0.012 ? 3 : 1, () => { for (let i = 0; i < P.length; i++) { const p = P[i]!, u = unit(sub(p, P[Math.max(0, i - 1)]!)), v2 = unit(sub(P[Math.min(P.length - 1, i + 1)]!, p)), a0 = i ? u : v2, b0 = i < P.length - 1 ? v2 : u, t = unit([a0[0] + b0[0], a0[1] + b0[1], a0[2] + b0[2]]), n = N[i]!, s = unit(cross(n, t)), kk = 1 / Math.max(0.6, Math.sqrt((1 + dot(a0, b0)) / 2)); const v = (k: number) => g.vert(p[0] + s[0] * k * kk + n[0] * off, p[1] + s[1] * k * kk + n[1] * off, p[2] + s[2] * k * kk + n[2] * off, n[0], n[1], n[2], k, i * 0.1); const a = v(w / 2), b = v(-w / 2); if (i) { g.tri(pb, b, a); g.tri(pb, a, pa); } pa = a; pb = b; } });
}
export function seam(g: Geo, S: S2, raw: [number, number][], w: number, off = 0.0022): void { fog(g, [[S, raw]], w, off); }

// ------------------------------------------------------------------ dekoratlas

export interface Rect { u0: number; v0: number; u1: number; v1: number }
class DecalAtlas {
  cv = document.createElement('canvas'); tex: THREE.CanvasTexture; private x = 0; private y = 0; private rh = 0; private m = new Map<string, Rect>(); private S = 1024;
  constructor() { this.cv.width = this.cv.height = this.S; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.NoColorSpace; this.tex.anisotropy = 8; }
  draw(key: string, w: number, h: number, f: (c: CanvasRenderingContext2D, w: number, h: number) => void): Rect { const o = this.m.get(key); if (o) return o; if (this.x + w + 4 > this.S) { this.x = 0; this.y += this.rh + 4; this.rh = 0; } if (this.y + h + 4 > this.S) console.warn('dekoratlasen är full:', key); const c = this.cv.getContext('2d')!; c.save(); c.translate(this.x + 2, this.y + 2); c.beginPath(); c.rect(0, 0, w, h); c.clip(); f(c, w, h); c.restore(); const r = { u0: (this.x + 2.5) / this.S, v0: 1 - (this.y + 1.5 + h) / this.S, u1: (this.x + 1.5 + w) / this.S, v1: 1 - (this.y + 2.5) / this.S }; this.x += w + 4; this.rh = Math.max(this.rh, h); this.m.set(key, r); this.tex.needsUpdate = true; return r; }
}
let ATL: DecalAtlas | null = null; export const atl = (): DecalAtlas => (ATL ??= new DecalAtlas());
export function word(txt: string, col: string, o: { font?: string; bg?: string; w?: number; h?: number; ital?: boolean; out?: string } = {}): Rect {
  const h = o.h ?? 72, f = `${o.ital ? 'italic ' : ''}900 ${Math.round(h * 0.78)}px ${o.font ?? 'Rubik, sans-serif'}`; const c = atl().cv.getContext('2d')!; c.font = f; const w = o.w ?? Math.ceil(c.measureText(txt).width + h * 0.4);
  return atl().draw(txt + col + f + (o.bg ?? '') + w, w, h, (x) => { if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, w, h); } x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; if (o.out) { x.strokeStyle = o.out; x.lineWidth = h * 0.12; x.lineJoin = 'round'; x.strokeText(txt, w / 2, h * 0.54); } x.fillStyle = col; x.fillText(txt, w / 2, h * 0.54); });
}
export const PLATES = 24;
export function plateRect(i: number): Rect {
  const r = new Rng(700 + i), A = 'ABCDEFGHJKLMNOPRSTUWXYZ'; const t = `${A[r.int(0, 22)]}${A[r.int(0, 22)]}${A[r.int(0, 22)]} ${r.int(1, 9)}${r.int(0, 9)}${r.int(0, 9)}`;
  return atl().draw('plate' + i, 164, 36, (c, w, h) => { c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f55b5'; c.fillRect(0, 0, 17, h); c.fillStyle = '#ffd43a'; c.font = '900 13px Rubik'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', 8.5, h * 0.66); c.fillStyle = '#15171a'; c.font = '700 31px "Barlow Condensed", Rubik, sans-serif'; c.fillText(t, w / 2 + 8, h * 0.56); c.strokeStyle = '#8d8d88'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2); });
}
export class Decals {
  p: number[] = []; n: number[] = []; uv: number[] = []; s: number[] = []; id: number[] = [];
  /** Läggs på en yta, a går åt höger i texten och b uppåt. */
  on(S: S2, q: [number, number][], r: Rect, o: { nx?: number; ny?: number; off?: number; glow?: number; c?: P3; lit?: boolean } = {}): void {
    const nx = o.nx ?? 6, ny = o.ny ?? 2, [q0, q1, q2, q3] = q as [[number, number], [number, number], [number, number], [number, number]], b0 = this.p.length / 3, C = o.c ?? CEN; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const s = i / nx, t = j / ny, a = lerp(lerp(q0[0], q1[0], s), lerp(q3[0], q2[0], s), t), b = lerp(lerp(q0[1], q1[1], s), lerp(q3[1], q2[1], s), t); const p = S(a, b); let n = normalAt(S, a, b); if (dot(n, sub(p, C)) < 0) n = [-n[0], -n[1], -n[2]]; const k = o.off ?? 0.005; this.p.push(p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k); this.n.push(...n); this.uv.push(lerp(r.u0, r.u1, s), lerp(r.v0, r.v1, t)); this.s.push(o.glow ?? 0, 0, o.lit === false ? 0 : 1, 0); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b0 + j * (nx + 1) + i; this.id.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  }
  geom(): THREE.BufferGeometry | null { if (!this.id.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aSig', new THREE.Float32BufferAttribute(this.s, 4)); g.setIndex(this.id); return g; }
}
