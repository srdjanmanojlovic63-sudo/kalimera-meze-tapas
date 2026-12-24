/** Skrädderiet: verktyg som gjuter plagg från kroppens form med ledighet, fall och veck. */
import { clamp, lerp, sat, smooth } from '../../shared/math.ts';
import { noise3 } from '../../shared/rng.ts';
import { type Layer } from '../render/geo.ts';
import { type Body } from './body.ts';
import { C_CLOTH, type Att, type CG, type V3, type Wt } from './cg.ts';
import type { Region } from './head.ts';

export interface Surf { p: Float32Array; n: Float32Array; nu: number; nv: number; wrap: boolean }
export interface Mat { l: Layer; r: number; fl?: number }
/** Läser av läge och normal på en yta. s,t i 0–1. */
export function on(S: Surf, s: number, t: number, p: V3 = [0, 0, 0], n: V3 = [0, 0, 0]): [V3, V3] { const cu = S.wrap ? S.nu : S.nu - 1; let x = s * cu; if (S.wrap) x = ((x % cu) + cu) % cu; else x = clamp(x, 0, cu - 1e-6); const y = clamp(t, 0, 1) * (S.nv - 1); const i = Math.floor(x), j = Math.min(S.nv - 2, Math.floor(y)), a = x - i, b = y - j; const i1 = S.wrap ? (i + 1) % S.nu : Math.min(S.nu - 1, i + 1); const K = [(j * S.nu + i) * 3, (j * S.nu + i1) * 3, ((j + 1) * S.nu + i) * 3, ((j + 1) * S.nu + i1) * 3], W = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b]; for (let k = 0; k < 3; k++) { p[k] = 0; n[k] = 0; for (let q = 0; q < 4; q++) { p[k]! += S.p[K[q]! + k]! * W[q]!; n[k]! += S.n[K[q]! + k]! * W[q]!; } } const l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return [p, n]; }

/** Stort, mjukt veckmönster (0–1) */
export const crease = (a: number, v: number, f = 2.4, s = 0): number => { const n = noise3(Math.sin(a) * f + 5 + s, v * f * 2.2 + 9, Math.cos(a) * f + 3 + s * 2); return (1 - Math.abs(2 * n - 1)) ** 2; };

export interface TorsoOpt { y0: number; top: (a: number) => number; ease: (v: number, a: number) => number; disp?: (v: number, a: number) => number; slope?: number; hull?: number; open?: (v: number) => number; nu?: number; nv?: number; col: (v: number, a: number, s: number) => number; fold?: (v: number, a: number) => number; R?: Region | null; M: Mat; wt?: (p: V3, w: Wt) => void; ao?: (v: number, a: number) => number }
export class Tailor {
  constructor(public g: CG, public b: Body, public q: number) {}
  private N(n: number): number { return Math.max(6, Math.round(n * this.q)); }
  /** Bålplagg. Kolumn 0 ligger vid vänster sida; ryggens mitt vid u=.25 och bröstets vid u=.75. */
  torso(o: TorsoOpt): Surf {
    const b = this.b, nu = this.N(o.nu ?? 48), nv = this.N(o.nv ?? 30), v0 = b.torsoV(o.y0), op = o.open; const R = new Float32Array(nu * nv); const AA = new Float32Array(nu * nv), VV = new Float32Array(nu * nv); const O: V3 = [0, 0, 0], D: V3 = [0, 0, 0];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const s = j / (nv - 1); let a: number; if (op) { const vm = v0 + (o.top(Math.PI) - v0) * s; const d = op(vm); a = d + (Math.PI * 2 - 2 * d) * (i / (nu - 1)); } else a = Math.PI / 2 + (i / nu) * Math.PI * 2;
      const v = v0 + (o.top(a) - v0) * s, e = o.ease(v, a), k = j * nu + i; AA[k] = a; VV[k] = v; b.torsoRay(v, a, O, D); const y = O[1]; let r: number;
      if (y > b.crotch + 0.03) { const sx = Math.abs(D[0]), lim = v > 0.5 ? (b.S[0] + 0.012 + e * 0.6) / Math.max(0.05, sx) : 1; r = b.march(O[0], O[1], O[2], D[0], D[1], D[2], Math.min(lim, 0.45), e); } else r = this.outer(O, D, 0.42, e); R[k] = r;
    }
    // Tyget spänner över gropar och hänger från det som sticker ut
    const hull = o.hull ?? 0.8, sl = o.slope ?? 0.3; const T = new Float32Array(nu); const span = Math.max(2, Math.round(nu * 0.13)); for (let j = nv - 1; j >= 0; j--) {
      for (let i = 0; i < nu; i++) { let m = R[j * nu + i]!; const v = VV[j * nu + i]!; const h = hull * (1 - smooth(0.85, 1.05, v)); if (h > 0) { let x = m; for (let d = -span; d <= span; d++) { let q = i + d; if (op) { if (q < 0 || q >= nu) continue; } else q = (q + nu) % nu; const dd = (d / nu) * Math.PI * 2; x = Math.max(x, R[j * nu + q]! * Math.cos(dd)); } m = lerp(m, x, h); } T[i] = m; } for (let i = 0; i < nu; i++) R[j * nu + i] = T[i]!;
      if (j < nv - 1) for (let i = 0; i < nu; i++) { const k = j * nu + i, v = VV[k]!; if (v > 1) continue; const dy = (VV[k + nu]! - v) * (b.yc - b.crotch); R[k] = Math.max(R[k]!, R[k + nu]! - sl * dy * (VV[k + nu]! > 1 ? 3 : 1)); }
    }
    this.g.m(o.M.l, o.M.r, o.M.fl ?? C_CLOTH); const ga: V3 = [0, 0, 0]; const cf = (x: number, y: number, z: number) => b.F(x, y, z);
    const G = this.g.grid(nu, nv, !op, (i, j, p) => { const k = j * nu + i, v = VV[k]!, a = AA[k]!; b.torsoRay(v, a, O, D); const r = R[k]! + (o.disp ? o.disp(v, a) : 0); p[0] = O[0] + D[0] * r; p[1] = O[1] + D[1] * r; p[2] = O[2] + D[2] * r; }, (i, j, p, _n, A) => { const k = j * nu + (i % nu), v = VV[k]!, a = AA[k]! + (i >= nu ? Math.PI * 2 : 0), s = j / (nv - 1); const u = op ? 0.25 + (a - Math.PI) / (Math.PI * 2) : i / nu; A.c = o.col(v, a, s); A.u = a * 0.155; A.v = p[1]; A.fold = o.fold ? o.fold(v, a) : 0.3; A.ao = (o.ao ? o.ao(v, a) : 1) * (1 - 0.35 * smooth(0.55, 0.8, v) * smooth(b.S[0] - 0.045, b.S[0] - 0.005, Math.abs(p[0]))); if (o.R) { A.au = o.R.x + sat(u) * o.R.w; A.av = o.R.y + (1 - s) * o.R.h; } if (o.wt) o.wt(p, A.w); else b.wTorso(p, A.w); }, { nrm: (p, n, i, j) => { const v = VV[j * nu + (i % nu)]!; const k = Math.max(smooth(0.95, 1.15, v), smooth(0.5, 0.65, v) * smooth(b.S[0] - 0.075, b.S[0] - 0.04, Math.abs(p[0]))) * 0.85; if (k > 0) { b.grad(p, ga, cf, 0.006); for (let m = 0; m < 3; m++) n[m] = lerp(n[m]!, ga[m]!, k); } } });
    return { p: G.p, n: G.n, nu, nv, wrap: !op };
  }
  /** Utifrån och in: för kjolar, långa rockar och allt nedanför grenen. */
  private outer(O: V3, D: V3, rmax: number, e: number): number { let r = rmax; for (let i = 0; i < 40; i++) { const d = this.b.F(O[0] + D[0] * r, O[1] + D[1] * r, O[2] + D[2] * r) - e; if (d < 0.0004) return r; r -= Math.max(0.003, d * 0.7); if (r < 0.02) return 0.02; } return r; }

  sleeve(sg: number, o: { t0?: number; t1: number; ease: (t: number, a: number) => number; disp?: (t: number, a: number) => number; col: (t: number, a: number) => number; fold?: (t: number, a: number) => number; R?: Region | null; M: Mat; nu?: number; nv?: number }): Surf {
    const b = this.b, t0 = o.t0 ?? -(b.S[0] - 0.112) / (2 * b.sE), nu = this.N(o.nu ?? 22), nv = this.N(o.nv ?? Math.max(10, Math.round((o.t1 - t0) * 28))); this.g.m(o.M.l, o.M.r, o.M.fl ?? C_CLOTH); const ga: V3 = [0, 0, 0], T = (j: number) => t0 + (o.t1 - t0) * (j / (nv - 1)); const f = (x: number, y: number, z: number) => b.F(x, y, z);
    const G = this.g.grid(nu, nv, true, (i, j, p) => { const a = -Math.PI + (i / nu) * Math.PI * 2, t = T(j); b.armPt(t, a, o.ease(t, a) + (o.disp ? o.disp(t, a) : 0), p); p[0] *= sg; }, (i, j, p, _n, A) => { const a = -Math.PI + (i / nu) * Math.PI * 2, t = T(j); A.c = o.col(t, a); A.u = a * 0.055; A.v = t * 0.52; A.fold = o.fold ? o.fold(t, a) : 0.35; A.ao = 1 - 0.25 * Math.exp(-(((t - 0.01) / 0.025) ** 2)) - 0.3 * smooth(0.6, 1, -Math.cos(a)) * smooth(0.35, 0.1, t); if (o.R) { A.au = o.R.x + (i / nu) * o.R.w; A.av = o.R.y + sat(t) * o.R.h; } b.wArm(sg, t, p, A.w); }, { flip: sg < 0, nrm: (p, n, _i, j) => { const t = T(j), k = 1 - smooth(0.12, 0.3, t); if (k > 0) { b.grad(p, ga, f, 0.005); for (let m = 0; m < 3; m++) n[m] = lerp(n[m]!, ga[m]!, k); } } });
    return { p: G.p, n: G.n, nu, nv, wrap: true };
  }
  leg(sg: number, o: { y0: number; y1: number; ease: (y: number, a: number) => number; disp?: (y: number, a: number) => number; col: (y: number, a: number) => number; fold?: (y: number, a: number) => number; R?: Region | null; M: Mat; nu?: number; nv?: number }): Surf {
    const b = this.b, nu = Math.max(8, Math.round(this.N(o.nu ?? 26) / 8) * 8), nv = this.N(o.nv ?? Math.max(8, Math.round((o.y1 - o.y0) * 40))); this.g.m(o.M.l, o.M.r, o.M.fl ?? C_CLOTH); const ga: V3 = [0, 0, 0], Y = (j: number) => o.y0 + (o.y1 - o.y0) * (j / (nv - 1)); const f = (x: number, y: number, z: number) => b.F(x, y, z);
    // Där låren möts får ringen ett hörn precis i dalen, fram och bak. Annars blir det ett svart hack mellan benen
    const HP = Math.PI / 2, QP = Math.PI / 4, CF = new Float32Array(nv).fill(QP), CB = new Float32Array(nv).fill(QP), LP: V3 = [0, 0, 0]; let cf = QP, cb = QP;
    for (let j = 0; j < nv; j++) { const y = Y(j), e = o.ease(y, -HP), [cx, cz] = b.legC(y, LP); let hit = false; if (y > b.crotch - 0.3 && f(0.0005, y, cz) < e) { const zf = b.march(0.0005, y, cz, 0, 0, 1, 0.24, e), zb = b.march(0.0005, y, cz, 0, 0, -1, 0.24, e); if (zf > 0.013 && zb > 0.013) { hit = true; cf = clamp(Math.atan2(cx, zf), 0.5, 1.2); cb = clamp(Math.atan2(cx, zb), 0.5, 1.2); } } if (!hit) { cf = lerp(cf, QP, 0.16); cb = lerp(cb, QP, 0.16); } CF[j] = cf; CB[j] = cb; }
    const ang = (i: number, j: number): number => { const a = -HP + (i / nu) * Math.PI * 2, inner = (d: number, c: number) => (d < QP ? (d / QP) * c : c + ((d - QP) / QP) * (HP - c)); return a < 0 ? -inner(-a, CF[j]!) : a > Math.PI ? Math.PI + inner(a - Math.PI, CB[j]!) : a; };
    const G = this.g.grid(nu, nv, true, (i, j, p) => { const a = ang(i, j), y = Y(j); b.legPt(y, a, o.ease(y, a) + (o.disp ? o.disp(y, a) : 0), p); p[0] *= sg; }, (i, j, p, _n, A) => { const a = -Math.PI * 0.5 + (i / nu) * Math.PI * 2, y = Y(j); A.c = o.col(y, a); A.u = a * 0.085; A.v = y; A.fold = o.fold ? o.fold(y, a) : 0.35; A.ao = 1 - 0.35 * smooth(0.3, 1, -Math.sin(a)) * smooth(b.crotch - 0.25, b.crotch, y); if (o.R) { A.au = o.R.x + (i / nu) * o.R.w; A.av = o.R.y + (1 - j / (nv - 1)) * o.R.h; } b.wLeg(sg, y, p, A.w); }, { flip: sg > 0, nrm: (p, n, _i, j) => { const k = smooth(b.crotch - 0.12, b.crotch - 0.02, Y(j)); if (k > 0) { b.grad(p, ga, f, 0.006); for (let m = 0; m < 3; m++) n[m] = lerp(n[m]!, ga[m]!, k); } } });
    return { p: G.p, n: G.n, nu, nv, wrap: true };
  }
  /** Band längs en kurva på en yta: linningar, muddar, dragkedjor, sömmar, kedjor. */
  ribbon(P: V3[], N: V3[], closed: boolean, w: number, th: number, c: number | ((k: number, s: number) => number), M: Mat, W: (p: V3, w: Wt) => void, o: { seg?: number; sink?: number; uv?: number; fold?: number; w1?: number } = {}): void {
    const n = P.length, seg = o.seg ?? 6; if (n < 2) return; this.g.m(M.l, M.r, M.fl ?? C_CLOTH); let len = 0; const L = [0]; for (let i = 1; i <= n; i++) { const a = P[i % n]!, b = P[i - 1]!; len += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); L.push(len); }
    this.g.grid(seg, n + (closed ? 1 : 0), true, (i, j, p) => { const k = j % n, a = P[closed ? (k + n - 1) % n : Math.max(0, k - 1)]!, b = P[closed ? (k + 1) % n : Math.min(n - 1, k + 1)]!, c0 = P[k]!, m = N[k]!; const t: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const x: V3 = [m[1] * t[2] - m[2] * t[1], m[2] * t[0] - m[0] * t[2], m[0] * t[1] - m[1] * t[0]]; const l = Math.hypot(...x) || 1; const an = (i / seg) * Math.PI * 2 + Math.PI / seg; const ww = (o.w1 !== undefined ? lerp(w, o.w1, j / (n - 1)) : w) * 0.5; const cx = Math.sign(Math.cos(an)) * Math.min(1, Math.abs(Math.cos(an)) * 1.25) * ww, cy = Math.sin(an) * th * 0.5 + (o.sink ?? th * 0.25); for (let q = 0; q < 3; q++) p[q] = c0[q]! + (x[q]! / l) * cx + m[q]! * cy; }, (i, j, p, _n, A) => { A.c = typeof c === 'number' ? c : c(j / (n - 1), i / seg); A.u = (i / seg) * w * 2 * (o.uv ?? 1); A.v = L[j]!; A.fold = o.fold ?? 0; W(p, A.w); });
  }
  /** Kurva på en yta: s(k), t(k) för k i 0–1 */
  path(S: Surf, n: number, s: (k: number) => number, t: (k: number) => number, off = 0, closed = false): [V3[], V3[]] { const P: V3[] = [], N: V3[] = []; for (let i = 0; i < n; i++) { const k = closed ? i / n : i / (n - 1); const [p, m] = on(S, s(k), t(k), [0, 0, 0], [0, 0, 0]); p[0] += m[0] * off; p[1] += m[1] * off; p[2] += m[2] * off; P.push(p); N.push(m); } return [P, N]; }
  /** Bältes- och halsband: ring runt bålen vid v */
  ring(v: (a: number) => number, ease: number, n: number, a0 = 0, a1 = Math.PI * 2): [V3[], V3[]] { const P: V3[] = [], N: V3[] = []; const closed = a1 - a0 > 6.2; for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (closed ? n : n - 1); const p: V3 = [0, 0, 0], m: V3 = [0, 0, 0]; this.b.torsoPt(v(a), a, ease, p); this.b.grad(p, m, undefined, 0.005); P.push(p); N.push(m); } return [P, N]; }
  wT = (p: V3, w: Wt): void => { this.b.wTorso(p, w); };
  wA(sg: number, t: number): (p: V3, w: Wt) => void { return (p, w) => this.b.wArm(sg, t, p, w); }
  wL(sg: number, y: number): (p: V3, w: Wt) => void { return (p, w) => this.b.wLeg(sg, y, p, w); }
  /** Vikter vid en punkt, för hårda detaljer. */
  wtAt(p: V3, f: (p: V3, w: Wt) => void): Wt { const w: Wt = { a: 0, b: 0, c: 0, wa: 1, wb: 0, wc: 0 }; f(p, w); return w; }
}
export type AttFn = (A: Att) => void;
