/**
 * Kroppen: en implicit yta (mjukt sammansmälta former) som både hud och kläder "gjuts" ut från.
 * Modellrymd: figuren tittar längs +z, vänster sida är +x, y upp, meter. Bara |x| räknas – kroppen är symmetrisk.
 */
import { clamp, lerp, sat, smooth } from '../../shared/math.ts';
import type { Look } from '../../shared/data/look.ts';
import { type V3, type Wt } from './cg.ts';

// ---------- Ben ----------
export const B = { root: 0, spine: 1, chest: 2, neck: 3, head: 4, jaw: 5, brow: 6, lidL: 7, lidR: 8, eyeL: 9, eyeR: 10, clavL: 11, armL: 12, foreL: 13, twL: 14, handL: 15, clavR: 16, armR: 17, foreR: 18, twR: 19, handR: 20, thighL: 21, shinL: 22, footL: 23, toeL: 24, thighR: 25, shinR: 26, footR: 27, toeR: 28, f0L: 29, f0R: 39, /** fållen på långa plagg, fram och bak: skjuts utåt av låret men behåller sin höjd */ hemL: 49, hemLb: 50, hemR: 51, hemRb: 52, /** yttersta fingerleden på pekfinger till lillfinger */ f3L: 53, f3R: 57 } as const;
/** Fingrar: f0 + finger*2 + led (0 tumme, 1 pek, 2 lång, 3 ring, 4 lill). */
export const NB = 61;
export const PARENT = [-1, 0, 1, 2, 3, 4, 4, 4, 4, 4, 4, 2, 11, 12, 13, 14, 2, 16, 17, 18, 19, 0, 21, 22, 23, 0, 25, 26, 27, 15, 29, 15, 31, 15, 33, 15, 35, 15, 37, 20, 39, 20, 41, 20, 43, 20, 45, 20, 47, 0, 0, 0, 0, 32, 34, 36, 38, 42, 44, 46, 48];

export const smin = (a: number, b: number, k: number): number => { const e = a - b; if (e >= k) return b; if (e <= -k) return a; const h = k - (e < 0 ? -e : e); return (e < 0 ? a : b) - (h * h * 0.25) / k; };
export const smax = (a: number, b: number, k: number): number => -smin(-a, -b, k);
export function ell(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number { x -= cx; y -= cy; z -= cz; x /= rx; y /= ry; z /= rz; const k0 = Math.sqrt(x * x + y * y + z * z); x /= rx; y /= ry; z /= rz; const k1 = Math.sqrt(x * x + y * y + z * z); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1; }
/** Rundad kon mellan två punkter (enkel variant). */
export function cone(x: number, y: number, z: number, ax: number, ay: number, az: number, ra: number, bx: number, by: number, bz: number, rb: number): number { const dx = bx - ax, dy = by - ay, dz = bz - az; x -= ax; y -= ay; z -= az; const t = sat((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz)); x -= dx * t; y -= dy * t; z -= dz * t; return Math.sqrt(x * x + y * y + z * z) - (ra + (rb - ra) * t); } /* hypot är tio gånger långsammare */

/** Tabell med mjuk interpolation, förberäknad för snabb uppslagning. */
class Tab {
  private d: Float32Array; private n = 96; a: number; b: number; k: number;
  constructor(rows: number[][]) {
    this.a = rows[0]![0]!; this.b = rows[rows.length - 1]![0]!; this.k = rows[0]!.length - 1; this.d = new Float32Array((this.n + 1) * this.k);
    for (let i = 0; i <= this.n; i++) { const t = this.a + ((this.b - this.a) * i) / this.n; let j = 0; while (j < rows.length - 2 && rows[j + 1]![0]! < t) j++; const p1 = rows[j]!, p2 = rows[j + 1]!, p0 = rows[Math.max(0, j - 1)]!, p3 = rows[Math.min(rows.length - 1, j + 2)]!; const h = p2[0]! - p1[0]!, u = (t - p1[0]!) / h; for (let c = 1; c <= this.k; c++) { const m1 = (p2[c]! - p0[c]!) / Math.max(1e-6, p2[0]! - p0[0]!) * h, m2 = (p3[c]! - p1[c]!) / Math.max(1e-6, p3[0]! - p1[0]!) * h; const u2 = u * u, u3 = u2 * u; this.d[i * this.k + c - 1] = (2 * u3 - 3 * u2 + 1) * p1[c]! + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[c]! + (u3 - u2) * m2; } }
  }
  /** Alla kolumner på en gång: [bredd, fram, bak, mitt, exponent]. */
  rad(t: number, o: number[]): void { const f = clamp((t - this.a) / (this.b - this.a), 0, 1) * this.n, i = Math.min(this.n - 1, Math.floor(f)), u = f - i, w = 1 - u, d = this.d, p = i * this.k, q = p + this.k; for (let c = 0; c < this.k; c++) o[c] = d[p + c]! * w + d[q + c]! * u; }
  get(t: number, c: number): number { const f = clamp((t - this.a) / (this.b - this.a), 0, 1) * this.n, i = Math.min(this.n - 1, Math.floor(f)), u = f - i; return this.d[i * this.k + c]! * (1 - u) + this.d[(i + 1) * this.k + c]! * u; }
}

const mixRows = (a: number[][], b: number[][], s: number) => a.map((r, i) => r.map((v, j) => lerp(v, b[i]![j]!, s)));
// y, halv bredd, fram, bak, z-mitt, exponent
const TORSO_M = [[0.80, 0.150, 0.095, 0.100, -0.005, 2.3], [0.87, 0.164, 0.100, 0.114, -0.008, 2.3], [0.93, 0.165, 0.100, 0.116, -0.010, 2.4], [1.00, 0.151, 0.098, 0.098, -0.008, 2.4], [1.06, 0.143, 0.097, 0.086, -0.004, 2.4], [1.13, 0.147, 0.103, 0.087, -0.004, 2.4], [1.21, 0.162, 0.112, 0.096, -0.006, 2.5], [1.29, 0.176, 0.118, 0.106, -0.010, 2.6], [1.36, 0.178, 0.110, 0.112, -0.014, 2.6], [1.42, 0.158, 0.090, 0.102, -0.018, 2.4], [1.465, 0.103, 0.064, 0.078, -0.022, 2.2], [1.50, 0.064, 0.055, 0.062, -0.022, 2.1]];
const TORSO_F = [[0.765, 0.150, 0.090, 0.100, -0.005, 2.3], [0.83, 0.172, 0.099, 0.120, -0.008, 2.2], [0.885, 0.171, 0.097, 0.120, -0.012, 2.2], [0.945, 0.148, 0.091, 0.098, -0.010, 2.2], [1.01, 0.121, 0.086, 0.079, -0.006, 2.2], [1.075, 0.118, 0.086, 0.077, -0.005, 2.2], [1.15, 0.131, 0.092, 0.084, -0.008, 2.3], [1.22, 0.145, 0.097, 0.092, -0.012, 2.3], [1.285, 0.147, 0.093, 0.096, -0.016, 2.3], [1.34, 0.130, 0.077, 0.087, -0.020, 2.2], [1.385, 0.084, 0.055, 0.067, -0.022, 2.1], [1.42, 0.052, 0.047, 0.053, -0.022, 2.1]];
// t (0 axel, .5 armbåge, 1 handled), ut, in, fram, bak
const ARM_M = [[-0.12, 0.050, 0.050, 0.054, 0.054], [0, 0.060, 0.050, 0.060, 0.058], [0.10, 0.061, 0.050, 0.060, 0.058], [0.22, 0.051, 0.047, 0.054, 0.052], [0.35, 0.045, 0.044, 0.050, 0.048], [0.47, 0.039, 0.038, 0.040, 0.041], [0.53, 0.039, 0.038, 0.040, 0.040], [0.64, 0.044, 0.040, 0.046, 0.041], [0.80, 0.034, 0.032, 0.038, 0.034], [0.94, 0.0245, 0.0235, 0.031, 0.028], [1.03, 0.0235, 0.0225, 0.032, 0.030]];
const ARM_F = [[-0.12, 0.040, 0.041, 0.043, 0.043], [0, 0.047, 0.042, 0.047, 0.046], [0.10, 0.046, 0.041, 0.046, 0.045], [0.22, 0.040, 0.038, 0.042, 0.041], [0.35, 0.036, 0.036, 0.039, 0.038], [0.47, 0.031, 0.031, 0.032, 0.033], [0.53, 0.031, 0.031, 0.032, 0.032], [0.64, 0.035, 0.033, 0.036, 0.033], [0.80, 0.028, 0.027, 0.031, 0.028], [0.94, 0.0205, 0.0195, 0.0255, 0.0235], [1.03, 0.0195, 0.019, 0.0265, 0.025]];
// t (0 höft, .5 knä, 1 fotled), ut, in, fram, bak
const LEG_M = [[-0.12, 0.086, 0.075, 0.086, 0.100], [0.05, 0.088, 0.092, 0.089, 0.098], [0.12, 0.085, 0.083, 0.088, 0.092], [0.20, 0.081, 0.073, 0.087, 0.084], [0.35, 0.068, 0.060, 0.075, 0.068], [0.47, 0.056, 0.054, 0.061, 0.056], [0.53, 0.053, 0.052, 0.057, 0.055], [0.66, 0.056, 0.053, 0.052, 0.073], [0.80, 0.044, 0.042, 0.043, 0.055], [0.94, 0.034, 0.033, 0.037, 0.041], [1.06, 0.035, 0.034, 0.040, 0.044]];
const LEG_F = [[-0.12, 0.092, 0.080, 0.084, 0.098], [0.05, 0.090, 0.092, 0.086, 0.094], [0.12, 0.086, 0.083, 0.085, 0.087], [0.20, 0.081, 0.073, 0.083, 0.080], [0.35, 0.065, 0.059, 0.070, 0.063], [0.47, 0.050, 0.049, 0.055, 0.050], [0.53, 0.047, 0.047, 0.051, 0.049], [0.66, 0.048, 0.046, 0.045, 0.063], [0.80, 0.037, 0.036, 0.037, 0.047], [0.94, 0.028, 0.028, 0.031, 0.035], [1.06, 0.029, 0.029, 0.034, 0.038]];

export class Body {
  /** Klädernas halva bredd i höjd med händerna, så att händerna hänger utanför vida plagg. */
  sida = 0;
  s: number; m: number; w: number; J: V3[]; S: V3; E: V3; W: V3; H: V3; K: V3; A: V3; dir: V3; out: V3; lenA: number; sE: number; yc: number; yn: number; hc: V3; torso: Tab; arm: Tab; leg: Tab; neckR: [number, number]; breast = 0; glute: number; belly: number; trap: number; scale: number; crotch: number; waist: number;
  constructor(public L: Look) {
    const s = (this.s = L.sex), m = (this.m = L.m), w = (this.w = L.w), v = (a: number, b: number) => lerp(a, b, s); this.scale = 1 + 0.045 * L.h; const wp = Math.max(0, w), wn = Math.min(0, w), mp = Math.max(0, m), hip = L.hip, sho = L.sho;
    const T = mixRows(TORSO_M, TORSO_F, s); const y0 = T[0]![0]!, y1 = T[T.length - 1]![0]!;
    for (const r of T) { const f = (r[0]! - y0) / (y1 - y0); const bell = (c: number, d: number) => Math.exp(-(((f - c) / d) ** 2)); const low = 1 - smooth(0.7, 0.95, f); r[1]! += low * (0.034 * wp + 0.012 * wn) + bell(0.72, 0.16) * (0.014 * m * (s ? 0.5 : 1) + 0.012 * sho) + bell(0.18, 0.16) * 0.016 * hip; r[2]! += bell(0.36, 0.2) * 0.075 * wp + low * (0.018 * wp + 0.012 * wn) + bell(0.74, 0.14) * 0.010 * mp * (1 - s); r[3]! += low * (0.022 * wp + 0.008 * wn) + bell(0.72, 0.18) * 0.012 * mp + bell(0.17, 0.12) * 0.010 * hip; }
    this.torso = new Tab(T); const ar = (0.0065 * m + 0.0075 * w) * v(1, 0.7); this.arm = new Tab(mixRows(ARM_M, ARM_F, s).map((r) => { const k = 1 - smooth(0.75, 1, r[0]!) * 0.75; const bi = Math.exp(-(((r[0]! - 0.26) / 0.13) ** 2)) * 0.006 * m * v(1, 0.5); return [r[0]!, r[1]! + ar * k + bi * 0.6, r[2]! + ar * k * 0.8, r[3]! + ar * k + bi, r[4]! + ar * k + bi]; }));
    const lr = 0.011 * w + 0.004 * m; this.leg = new Tab(mixRows(LEG_M, LEG_F, s).map((r) => { const k = 1 - smooth(0.6, 1, r[0]!) * 0.6; const ca = Math.exp(-(((r[0]! - 0.68) / 0.1) ** 2)) * 0.007 * m; return [r[0]!, r[1]! + lr * k + hip * 0.006 * (1 - r[0]!), r[2]! + lr * k * 0.9, r[3]! + lr * k, r[4]! + lr * k + ca]; }));
    const sx = v(0.178, 0.152) + 0.013 * sho + 0.007 * m, sy = v(1.418, 1.342); this.S = [sx, sy, -0.018]; const d = Math.SQRT1_2; const lz = 0.0; this.dir = [d, -d, lz]; this.out = [d, d, 0]; this.sE = v(0.278, 0.258); this.lenA = this.sE + v(0.252, 0.234); this.E = [sx + d * this.sE, sy - d * this.sE, -0.018]; this.W = [sx + d * this.lenA, sy - d * this.lenA, -0.018];
    this.H = [v(0.092, 0.092) + hip * 0.005, v(0.915, 0.872), -0.004]; this.K = [v(0.108, 0.098), v(0.500, 0.478), 0.008]; this.A = [v(0.116, 0.100), v(0.090, 0.088), -0.022];
    this.yc = v(1.33, 1.255); this.yn = v(1.475, 1.398); this.hc = [0, v(1.655, 1.568), 0.004]; this.neckR = [v(0.0580, 0.0470) + 0.005 * m * v(1, 0.4) + 0.006 * wp, v(0.0508, 0.0428) + 0.0035 * m * v(1, 0.3) + 0.008 * wp]; this.glute = v(0.078, 0.088) + 0.008 * hip + 0.012 * wp; this.belly = wp; this.trap = v(0.043, 0.030) + 0.010 * mp * v(1, 0.5); this.breast = s * (0.054 + 0.006 * wp - 0.004 * wn); this.crotch = v(0.862, 0.822); this.waist = v(1.015, 0.985);
    const J: V3[] = Array.from({ length: NB }, () => [0, 0, 0]); const set = (i: number, p: V3) => { J[i] = p; }; const hc = this.hc;
    set(B.root, [0, v(0.945, 0.9), -0.005]); set(B.spine, [0, v(1.04, 0.985), -0.012]); set(B.chest, [0, v(1.19, 1.12), -0.016]); set(B.neck, [0, v(1.475, 1.395), -0.026]); set(B.head, [0, v(1.572, 1.484), -0.010]); set(B.jaw, [0, hc[1] - 0.025, hc[2] + 0.004]); set(B.brow, [0, hc[1] + 0.02, hc[2] + 0.07]);
    const er = v(0.0188, 0.0196) * (1 + 0.09 * (L.face[6] ?? 0)); this.eye = { x: v(0.0330, 0.0326) * (1 + 0.09 * (L.face[8] ?? 0)), y: 0, z: v(0.0806, 0.0802) - er, r: er };
    for (const [i, sg] of [[B.eyeL, 1], [B.eyeR, -1], [B.lidL, 1], [B.lidR, -1]] as const) set(i, [this.eye.x * sg, hc[1], hc[2] + this.eye.z]);
    for (const sg of [1, -1]) { const o = sg > 0 ? 0 : 5, l = sg > 0 ? 0 : 4; const mx = (p: V3): V3 => [p[0] * sg, p[1], p[2]]; set(B.clavL + o, [0.028 * sg, sy + 0.012, -0.006]); set(B.armL + o, mx(this.S)); set(B.foreL + o, mx(this.E)); const mid: V3 = [lerp(this.E[0], this.W[0], 0.5), lerp(this.E[1], this.W[1], 0.5), -0.018]; set(B.twL + o, mx(mid)); set(B.handL + o, mx(this.W)); set(B.thighL + l, mx(this.H)); set(sg > 0 ? B.hemL : B.hemR, mx(this.H)); set(sg > 0 ? B.hemLb : B.hemRb, mx(this.H)); set(B.shinL + l, mx(this.K)); set(B.footL + l, mx(this.A)); set(B.toeL + l, [this.A[0] * sg + 0.006 * sg, 0.026, this.A[2] + v(0.135, 0.120)]); }
    this.J = J; this.hand = v(1.0, 0.89) * (1 + 0.03 * m); for (const sg of [1, -1]) for (let f = 0; f < 5; f++) for (let q = 0; q < 2; q++) J[(sg > 0 ? B.f0L : B.f0R) + f * 2 + q] = this.fromHand(sg, ...this.fingerJoint(f, q)); for (const sg of [1, -1]) for (let f = 1; f < 5; f++) J[(sg > 0 ? B.f3L : B.f3R) + f - 1] = this.fromHand(sg, ...this.fingerJoint(f, 2));
  }
  eye: { x: number; y: number; z: number; r: number }; hand: number;

  // ---------- Handens lokala rymd: a längs handen, b mot tummen (fram), c mot handryggen (ut) ----------
  fromHand(sg: number, a: number, b: number, c: number): V3 { const k = this.hand, d = this.dir, o = this.out, W = this.W; return [(W[0] + (d[0] * a + o[0] * c) * k) * sg, W[1] + (d[1] * a + o[1] * c) * k, W[2] + b * k]; }
  /** Fingrarnas knogar (q=0) och mellanleder (q=1) i handens rymd. */
  fingerJoint(f: number, q: number): V3 { if (q === 2) { const a = this.fingerJoint(f, 1), t = this.fingerTip(f); return [lerp(a[0], t[0], 0.53), lerp(a[1], t[1], 0.53), lerp(a[2], t[2], 0.53)]; } if (f === 0) return q ? [0.060, 0.058, -0.010] : [0.026, 0.034, -0.008]; const b = [0, 0.031, 0.0105, -0.0105, -0.030][f]!, a = [0, 0.092, 0.096, 0.092, 0.083][f]!, l = [0, 0.036, 0.040, 0.037, 0.029][f]!; const sp = [0, 0.05, 0.01, -0.03, -0.075][f]!; return q ? [a + l, b + l * sp * 1.5, 0.001] : [a, b, 0.002]; }
  fingerTip(f: number): V3 { if (f === 0) return [0.092, 0.072, -0.011]; const j = this.fingerJoint(f, 1), l = [0, 0.040, 0.044, 0.041, 0.034][f]!; const sp = [0, 0.05, 0.01, -0.03, -0.075][f]!; return [j[0] + l, j[1] + l * sp * 1.5, -0.002]; }

  // ---------- Implicit yta ----------
  torsoF(ax: number, y: number, z: number): number { const T = this.torso; T.rad(y, RAD); const hw = RAD[0]!, n = RAD[4]!, dz = z - RAD[3]!, dp = dz > 0 ? RAD[1]! : RAD[2]!; let q = Math.pow(Math.pow(ax / hw, n) + Math.pow(Math.abs(dz) / dp, n), 1 / n); const u = (this.crotch + 0.080 - y) / 0.090; if (u > 0) q = Math.sqrt(q * q + u * u); /* rundad undersida precis vid grenen */ let d = (q - 1) * Math.min(hw, dp); if (y > T.b) d = Math.max(d, y - T.b) + (y - T.b) * 0.5; return d; }
  armT(x: number, y: number, z: number): number { const l = (x - this.S[0]) * this.dir[0] + (y - this.S[1]) * this.dir[1] + (z - this.S[2]) * this.dir[2]; return l < this.sE ? (0.5 * l) / this.sE : 0.5 + (0.5 * (l - this.sE)) / (this.lenA - this.sE); }
  armF(x: number, y: number, z: number): number { const t = this.armT(x, y, z); const px = x - this.S[0], py = y - this.S[1], pu = px * this.out[0] + py * this.out[1], pf = z - this.S[2]; const ru = this.arm.get(t, pu > 0 ? 0 : 1), rf = this.arm.get(t, pf > 0 ? 2 : 3); const a = pu / ru, c = pf / rf; let d = (Math.sqrt(a * a + c * c) - 1) * Math.min(ru, rf); if (t < -0.05) d += (-0.05 - t) * 0.40; return d; }
  /** Benets mittlinje vid höjd y → [x, z, t] */
  legC(y: number, o: V3): V3 { const { H, K, A } = this; const t = y > K[1] ? 0.5 * ((H[1] - y) / (H[1] - K[1])) : 0.5 + 0.5 * ((K[1] - y) / (K[1] - A[1])); const u = t < 0.5 ? smoothish(t * 2) : smoothish((t - 0.5) * 2); const P = t < 0.5 ? H : K, Q = t < 0.5 ? K : A; o[0] = lerp(P[0], Q[0], u); o[1] = lerp(P[2], Q[2], u) + (t > 0.5 ? -0.010 * Math.sin(Math.min(1, (t - 0.5) * 2) * Math.PI) : 0); o[2] = t; return o; }
  legF(ax: number, y: number, z: number): number { const c = this.legC(y, LC); const t = c[2], pu = ax - c[0], pf = z - c[1]; let ru = this.leg.get(t, pu > 0 ? 0 : 1), rf = this.leg.get(t, pf > 0 ? 2 : 3); if (t < 0.04) { const u = (0.04 - t) / 0.24; if (u >= 1) return 0.05 + (u - 1) * 0.1 + Math.hypot(pu, pf) * 0.2; const k = Math.sqrt(1 - u * u); ru *= k; rf *= k; } const a = pu / ru, b = pf / rf; return (Math.sqrt(a * a + b * b) - 1) * Math.min(ru, rf); }
  /** Avstånd till kroppens yta (utan huvud). */
  F(x: number, y: number, z: number): number {
    const ax = Math.abs(x), s = this.s, sy = this.S[1]; let d: number;
    if (y > sy - 0.22) { const h = cone(ax, y, z, 0, sy + 0.01, -0.026, this.neckR[0], 0, this.hc[1] - 0.05, -0.008, this.neckR[1]); d = (y - this.torso.b) * 1.4 > h + 0.045 ? h : smin(this.torsoF(ax, y, z), h, 0.045); /* ovanför bålen styr bara halsen */ d = smin(d, cone(ax, y, z, 0.026, sy + 0.075, -0.034, this.trap * 0.72, this.S[0] - 0.032, sy + 0.006, -0.024, this.trap * 0.8), 0.045); } else d = this.torsoF(ax, y, z);
    if (y > sy + 0.12 && d < 0.06) return d;
    if (ax > this.S[0] - 0.16 && y > this.E[1] - 0.6) d = smin(d, this.armF(ax, y, z), 0.05);
    if (y < this.H[1] + 0.16) d = smin(d, this.legF(ax, y, z), 0.035);
    if (this.breast > 0) { const by = sy - 0.105; d = smin(d, ell(ax, y, z, 0.066, by, 0.052, this.breast * 1.08, this.breast, this.breast * 0.98), 0.035); } else if (y > sy - 0.25) { const m = this.m * 0.5 + 0.5; d = smin(d, ell(ax, y, z, 0.072, sy - 0.092, 0.058, 0.076, 0.050, 0.036 + 0.014 * m), 0.030); }
    if (y < 1.1) d = smin(d, ell(ax, y, z, 0.074, this.H[1] - 0.012, -0.052, this.glute, this.glute * 1.04, this.glute * (0.84 + 0.12 * s)), 0.05);
    if (this.belly > 0) d = smin(d, ell(ax, y, z, 0, this.waist + 0.045, 0.036, 0.13, 0.12, 0.075 + 0.06 * this.belly), 0.06); return d;
  }
  /** Går längs strålen från insidan tills ytan (+ease) nås. */
  march(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, rmax: number, ease: number, f: (x: number, y: number, z: number) => number = this.f): number { let r = 0.012, d = f(ox + dx * r, oy + dy * r, oz + dz * r) - ease; if (d > 0) return r; let p = r, pd = d; for (let i = 0; i < 26; i++) { p = r; pd = d; r += Math.max(0.0035, -d * 0.85); if (r >= rmax) return rmax; d = f(ox + dx * r, oy + dy * r, oz + dz * r) - ease; if (d >= 0) break; } if (d < 0) return r; for (let i = 0; i < 4; i++) { const q = p + ((r - p) * -pd) / (d - pd || 1e-9); const e = f(ox + dx * q, oy + dy * q, oz + dz * q) - ease; if (e < 0) { p = q; pd = e; } else { r = q; d = e; } if (Math.abs(e) < 2e-5) return q; } return p + ((r - p) * -pd) / (d - pd || 1e-9); }
  private f = (x: number, y: number, z: number) => this.F(x, y, z);
  grad(p: ArrayLike<number>, n: V3, f: (x: number, y: number, z: number) => number = this.f, e = 0.003): V3 { const x = p[0]!, y = p[1]!, z = p[2]!; n[0] = f(x + e, y, z) - f(x - e, y, z); n[1] = f(x, y + e, z) - f(x, y - e, z); n[2] = f(x, y, z + e) - f(x, y, z - e); const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return n; }

  // ---------- Strålgångar ----------
  /** Bålens stråle för v: 0 vid grenen, 1 vid bröstet, 1→2 solfjäder upp mot halsen. */
  torsoRay(v: number, a: number, o: V3, d: V3): void { const yb = this.crotch; const y = v < 1 ? lerp(yb, this.yc, v) : this.yc, ph = v < 1 ? 0 : (v - 1) * 1.27; o[0] = 0; o[1] = y; o[2] = this.torso.get(y, 3); const c = Math.cos(ph); d[0] = Math.sin(a) * c; d[1] = Math.sin(ph); d[2] = Math.cos(a) * c; }
  torsoV(y: number): number { return (y - this.crotch) / (this.yc - this.crotch); }
  torsoPt(v: number, a: number, ease: number, p: V3): number { this.torsoRay(v, a, RO, RD); const sx = Math.abs(RD[0]); const lim = v > 0.55 ? (this.S[0] + 0.012) / Math.max(0.05, sx) : 1; const r = this.march(RO[0], RO[1], RO[2], RD[0], RD[1], RD[2], Math.min(lim, 0.42), ease); p[0] = RO[0] + RD[0] * r; p[1] = RO[1] + RD[1] * r; p[2] = RO[2] + RD[2] * r; return r; }
  /** Armens ring vid t, vinkel a (0 = ut/upp, π/2 = fram). Vänster sida (+x). */
  armC(t: number, o: V3): V3 { if (t < 0) { const l = t * 2 * this.sE; o[0] = this.S[0] + l * 0.98; o[1] = this.S[1] - l * 0.10; o[2] = this.S[2]; return o; } const l = t < 0.5 ? t * 2 * this.sE : this.sE + (t - 0.5) * 2 * (this.lenA - this.sE); o[0] = this.S[0] + this.dir[0] * l; o[1] = this.S[1] + this.dir[1] * l; o[2] = this.S[2]; return o; }
  armPt(t: number, a: number, ease: number, p: V3): number { this.armC(t, RO); const cu = Math.cos(a), cf = Math.sin(a), th = Math.PI / 4 + (1 - smooth(-0.12, 0.16, t)) * (Math.PI / 4 + 0.12); RD[0] = Math.cos(th) * cu; RD[1] = Math.sin(th) * cu; RD[2] = cf; let r: number; if (t > 0.42) { const ru = this.arm.get(t, cu > 0 ? 0 : 1), rf = this.arm.get(t, cf > 0 ? 2 : 3); r = 1 / Math.hypot(cu / ru, cf / rf) + ease; } else r = this.march(RO[0], RO[1], RO[2], RD[0], RD[1], RD[2], 0.095 + ease, ease); p[0] = RO[0] + RD[0] * r; p[1] = RO[1] + RD[1] * r; p[2] = RO[2] + RD[2] * r; return r; }
  /** Benets ring vid höjd y, vinkel a (0 = fram, π/2 = ut). */
  legPt(y: number, a: number, ease: number, p: V3): number { this.legC(y, LC); const cx = LC[0], cz = LC[1], t = LC[2], sx = Math.sin(a), sz = Math.cos(a); let r: number; if (t > 0.3) { const ru = this.leg.get(t, sx > 0 ? 0 : 1), rf = this.leg.get(t, sz > 0 ? 2 : 3); r = 1 / Math.hypot(sx / ru, sz / rf) + ease; } else { const lim = sx < -0.01 ? (cx - 0.001) / -sx : 1; r = this.march(cx, y, cz, sx, 0, sz, Math.min(lim, 0.24), ease); } p[0] = Math.max(0.0005, cx + sx * r); p[1] = y; p[2] = cz + sz * r; return r; }

  // ---------- Benvikter ----------
  /** Bål, axlar och armar. Beror bara på läget, så överlappande ytor följs åt. */
  wTorso(p: ArrayLike<number>, w: Wt): void {
    const x = p[0]!, y = p[1]!, ax = Math.abs(x), sg = x >= 0 ? 0 : 5, J = this.J; const ys = J[B.spine]![1], yc = J[B.chest]![1], yn = J[B.neck]![1];
    if (y > this.S[1] - 0.24 && ax > 0.05) { const t = this.armT(ax, y, p[2]!); const ux = ax - this.S[0], uy = y - this.S[1], l = ux * this.dir[0] + uy * this.dir[1]; const px = ux - this.dir[0] * l, py = uy - this.dir[1] * l, dist = Math.hypot(px, py, p[2]! - this.S[2]), inn = smooth(0.02, 0.09, -(px * this.out[0] + py * this.out[1])); /* bålens sida under armhålan ska inte följa med när armen lyfts */ const arm = smooth(-0.24, 0.24, t) * (1 - smooth(lerp(0.085, 0.062, inn), lerp(0.15, 0.112, inn), dist)); if (arm > 0.001) { const cl = smooth(0.05, this.S[0], ax) * (1 - arm) * 0.75; w.a = B.armL + sg; w.wa = arm; w.b = B.clavL + sg; w.wb = cl; w.c = B.chest; w.wc = 1 - arm - cl; return; } const cl = smooth(0.05, this.S[0], ax) * smooth(this.S[1] - 0.14, this.S[1], y) * 0.7; w.a = B.chest; w.wa = 1 - cl; w.b = B.clavL + sg; w.wb = cl; w.wc = 0; w.c = 0; const nk = smooth(yn - 0.03, yn + 0.05, y) * (1 - smooth(0.06, 0.12, ax)); if (nk > 0) { w.c = B.neck; w.wc = nk; w.wa *= 1 - nk; w.wb *= 1 - nk; } return; }
    if (y > yn - 0.04) { const k = smooth(yn - 0.04, yn + 0.05, y), h = smooth(J[B.head]![1] - 0.045, J[B.head]![1] + 0.02, y); w.a = B.chest; w.wa = 1 - k; w.b = B.neck; w.wb = k * (1 - h); w.c = B.head; w.wc = k * h; return; }
    if (y < ys - 0.07) { const f = 1 - smooth(ys - 0.115, ys - 0.07, y); this.wLeg(sg ? -1 : 1, y, p, w); w.wb *= f; w.wc *= f; w.wa = 1 - w.wb - w.wc; const z = p[2]! - this.H[2], h = sg ? B.hemR : B.hemL, m = w.wc * smooth(0.055, 0.085, Math.abs(z)); w.wb += w.wc - m; if (m > 1e-4) { const bk = z > 0 ? 0 : 1; w.b = h + bk; w.c = (sg ? B.hemL : B.hemR) + bk; w.wc = m; } else { const q = w.wb, k = smooth(-0.055, 0.055, z); w.b = h; w.wb = q * k; w.c = h + 1; w.wc = q * (1 - k); } return; } // nederkanten skjuts ut av låren, annars sticker byxorna fram
    const c = smooth(yc - 0.09, yc + 0.07, y), s = smooth(ys - 0.07, ys + 0.06, y); w.a = B.root; w.wa = 1 - s; w.b = B.spine; w.wb = s * (1 - c); w.c = B.chest; w.wc = s * c;
  }
  wArm(sg: number, t: number, p: ArrayLike<number>, w: Wt): void { const o = sg > 0 ? 0 : 5; if (t < 0.3) { this.wTorso(p, w); const k = smooth(0.12, 0.29, t); if (k > 0) { if (w.a === B.armL + o) w.wa = lerp(w.wa, 1, k); else { w.c = B.armL + o; w.wc = k; w.wa *= 1 - k; } w.wb *= 1 - k; if (w.a === B.armL + o) w.wc *= 1 - k; } return; } const e = smooth(0.41, 0.59, t), tw = smooth(0.62, 0.86, t), h = smooth(0.95, 1.04, t); if (t < 0.62) { w.a = B.armL + o; w.wa = 1 - e; w.b = B.foreL + o; w.wb = e; w.c = 0; w.wc = 0; } else { w.a = B.foreL + o; w.wa = (1 - tw) * (1 - h); w.b = B.twL + o; w.wb = tw * (1 - h); w.c = B.handL + o; w.wc = h; } }
  wLeg(sg: number, y: number, p: ArrayLike<number>, w: Wt): void {
    const o = sg > 0 ? 0 : 4; this.legC(y, LC); const t = LC[2]; const h = smooth(-0.16, 0.13, t + (p[2]! > 0 ? 0.03 : -0.03)), k = smooth(0.42, 0.58, t), a = smooth(0.93, 1.03, t);
    if (t < 0.42) { const c = 1 - smooth(0, lerp(0.075, 0.150, smooth(this.crotch - 0.02, this.crotch + 0.045, y)), Math.abs(p[0]!)), m = 0.5 * c * smooth(this.crotch - 0.16, this.crotch - 0.02, y), q = h * (1 - 0.45 * c * smooth(this.crotch - 0.03, this.crotch + 0.05, y)); w.a = B.root; w.wa = 1 - q; w.b = B.thighL + o; w.wb = q * (1 - m); w.c = B.thighL + 4 - o; w.wc = q * m; return; } // mitt mellan benen följer tyget båda låren lika mycket
    w.a = B.root; w.wa = 1 - h; w.b = t < 0.7 ? B.thighL + o : B.footL + o; w.c = B.shinL + o; if (t < 0.7) { w.wb = h * (1 - k); w.wc = h * k; } else { w.wa = 0; w.wb = a; w.wc = 1 - a; }
  }
}
const smoothish = (t: number) => { t = clamp(t, -0.4, 1.4); return t; };
const RAD = [0, 0, 0, 0, 0], LC: V3 = [0, 0, 0], RO: V3 = [0, 0, 0], RD: V3 = [0, 0, 0];
