/** Huvudet: skulpterat ansikte med egna ögonlock, läppar, öron, bryn och tänder. Huvudrymd: origo i ögonhöjd, +z framåt. */
import { clamp, lerp, sat, smooth } from '../../shared/math.ts';
import { EYES, HAIR_COL, LIPS, METAL, SKIN } from '../../shared/data/look.ts';
import { mixc, shade } from '../render/geo.ts';
import { B, cone, ell, smax, smin, type Body } from './body.ts';
import { C_EYE, C_GLOSS, C_HAIR, C_LASH, C_METAL, C_SKIN, orient, wt, type CG, type V3, type Wt } from './cg.ts';

export interface Region { x: number; y: number; w: number; h: number; px: number; py: number; pw: number; ph: number }
const n3 = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };

export class Head {
  s: number; f: number[]; skin: number; P: Record<string, number[]>; eyeN: V3; eyeT: V3; mouthY: number; mouthW: number; nose: number; lipK: number; wide: number;
  constructor(public b: Body) {
    const L = b.L, s = (this.s = b.s), f = (this.f = L.face.slice()), v = (a: number, c: number) => lerp(a, c, s); this.skin = SKIN[L.skin]!; const fat = Math.max(0, L.w) * 0.5 + (f[11] ?? 0) * 0.5, jw = 1 + 0.11 * f[0]! + 0.05 * fat, ch = f[1]!, ck = f[2]!, nl = f[3]!, nw = f[4]!, br = f[9]!; this.nose = nl; this.lipK = 1 + 0.32 * f[5]! + 0.12 * s; this.wide = jw;
    this.P = {
      cran: [0, 0.034, -0.014, v(0.0775, 0.0755), v(0.0925, 0.0905), v(0.0985, 0.0960)], fore: [0, 0.032, 0.028 + 0.003 * br, v(0.0640, 0.0615), v(0.050, 0.050), v(0.0620, 0.0620) + 0.002 * br],
      face: [0, -0.040, 0.026, v(0.0605, 0.0565) * (1 + 0.04 * fat), v(0.0800, 0.0740), v(0.0605, 0.0590)], jawA: [v(0.0500, 0.0435) * jw, v(-0.0640, -0.0590), -0.002, v(0.0215, 0.0180)], jawB: [v(0.0210, 0.0140) * jw, v(-0.1045, -0.0965) - 0.004 * ch, 0.060, v(0.0190, 0.0150)],
      chin: [0, v(-0.1080, -0.0990) - 0.006 * ch, 0.0715 + 0.004 * ch, v(0.0240, 0.0170) * jw, 0.0165, v(0.0190, 0.0165)], cheek: [0.0480 + 0.002 * ck, -0.0195, 0.0495 + 0.002 * ck, 0.0225 + 0.003 * ck, 0.0150 + 0.002 * ck, 0.0260 + 0.002 * ck], fat: [0.036, -0.052, 0.046, 0.026 + 0.008 * fat, 0.026 + 0.006 * fat, 0.026 + 0.008 * fat],
      muz: [0, v(-0.0680, -0.0640), 0.0580, v(0.0310, 0.0265), v(0.0270, 0.0235), v(0.0370, 0.0355)], brow: [0.010, 0.0200, v(0.0840, 0.0805), v(0.0105, 0.0070), 0.0500, 0.0225, v(0.0665, 0.0640), v(0.0100, 0.0070)],
      nb: [0.012, v(0.0835, 0.0810), v(0.0080, 0.0062) * (1 + 0.15 * nw)], nt: [v(-0.0310, -0.0290) - 0.005 * nl, v(0.1055, 0.1025) + 0.0035 * nl, v(0.0108, 0.0092) * (1 + 0.13 * nw)], ala: [v(0.0118, 0.0096) * (1 + 0.22 * nw), v(-0.0370, -0.0340) - 0.005 * nl, 0.0940, v(0.0084, 0.0066) * (1 + 0.14 * nw)],
    };
    this.eyeN = n3([0.20, 0, 1]); this.eyeT = [this.eyeN[2], 0, -this.eyeN[0]]; this.mouthY = v(-0.0685, -0.0645); this.mouthW = v(0.0245, 0.0215) * (1 + 0.08 * f[5]!);
  }
  /** Bara huvudet, huvudrymd, ax=|x|. */
  H(ax: number, y: number, z: number): number {
    const P = this.P, e = (p: number[]) => ell(ax, y, z, p[0]!, p[1]!, p[2]!, p[3]!, p[4]!, p[5]!); let d = smin(e(P.cran!), e(P.fore!), 0.030); d = smin(d, e(P.face!), 0.035); const A = P.jawA!, J = P.jawB!; d = smin(d, cone(ax, y, z, A[0]!, A[1]!, A[2]!, A[3]!, J[0]!, J[1]!, J[2]!, J[3]!), 0.024); d = smin(d, e(P.chin!), 0.016); d = smin(d, e(P.cheek!), 0.022); d = smin(d, e(P.fat!), 0.030); d = smin(d, e(P.muz!), 0.022);
    if (z > 0.03) { const w = P.brow!; d = smin(d, cone(ax, y, z, w[0]!, w[1]!, w[2]!, w[3]!, w[4]!, w[5]!, w[6]!, w[7]!), 0.012); const E = this.b.eye; d = smax(d, -ell(ax, y, z, E.x + 0.001, -0.0015, E.z + 0.0235, 0.0235, 0.0150, 0.0185), 0.013); const nb = P.nb!, nt = P.nt!, al = P.ala!; d = smin(d, cone(ax, y, z, 0, nb[0]!, nb[1]!, nb[2]!, 0, nt[0]!, nt[1]!, nt[2]!), 0.011); d = smin(d, Math.hypot(ax - al[0]!, y - al[1]!, z - al[2]!) - al[3]!, 0.007); }
    return d;
  }
  /** Huvud + hals i huvudrymd. */
  G = (x: number, y: number, z: number): number => { const h = this.H(Math.abs(x), y, z); if (y > 0) return h; const c = this.b.hc; return smin(h, this.b.F(x, y + c[1], z + c[2]), 0.022); };
  /** Ytans z rakt fram vid (x,y). */
  zAt(x: number, y: number): number { return this.b.march(x, y, 0.02, 0, 0, 1, 0.14, 0, this.G) + 0.02; }
  /** Ytpunkt i riktning a (runt) och ph (upp) från huvudets mitt. */
  dir(a: number, ph: number, ease: number, o: V3, oy = 0.02, oz = -0.012): V3 { const c = Math.cos(ph), dx = Math.sin(a) * c, dy = Math.sin(ph), dz = Math.cos(a) * c; const r = this.b.march(0, oy, oz, dx, dy, dz, 0.2, 0, this.G) + ease; o[0] = dx * r; o[1] = oy + dy * r; o[2] = oz + dz * r; return o; }
  uv(x: number, y: number, z: number, R: Region, o: [number, number]): void { const t = Math.atan2(x, z) / Math.PI; const u = 0.5 + 0.5 * (1.45 * t - 0.45 * t * t * t), v = (y + 0.2) / 0.335; o[0] = R.x + sat(u) * R.w; o[1] = R.y + (1 - sat(v)) * R.h; }
  /** Pixelläge i huvudets textur för en punkt i ansiktet. */
  px(x: number, y: number, R: Region): [number, number] { const z = this.zAt(x, y); const t = Math.atan2(x, z) / Math.PI; return [R.px + (0.5 + 0.5 * (1.45 * t - 0.45 * t * t * t)) * R.pw, R.py + (1 - (y + 0.2) / 0.335) * R.ph]; }

  /** Hudton med varma partier. */
  tone(x: number, y: number, z: number): number { const c = this.skin; const warm = 0.34 * Math.exp(-(((Math.abs(x) - 0.042) / 0.018) ** 2 + ((y + 0.036) / 0.018) ** 2)) * (z > 0 ? 1 : 0) + 0.36 * Math.exp(-((x / 0.012) ** 2 + ((y + 0.034) / 0.012) ** 2)) * (z > 0.08 ? 1 : 0); return mixc(c, mixc(c, 0xd0493c, 0.5), warm * (this.b.L.skin > 6 ? 0.34 : 0.75)); }

  /** Hörn i figurens nät: [huvudets första, piercingens första, efter sista] och öronen. */
  rng: [number, number, number] = [0, 0, 0]; private ears: [number, number][] = [];
  /** Huvudet som det ligger under en mask: det som täcks trycks in, öron och smycken göms. */
  squash(src: Float32Array, k: number): Float32Array {
    const hc = this.b.hc, [a, m] = this.rng, o = src.slice();
    for (let i = 0; i < src.length / 3; i++) {
      const v = i + a, x = src[i * 3]! - hc[0], y = src[i * 3 + 1]! - hc[1], z = src[i * 3 + 2]! - hc[2]; let t: number, s: number;
      if (k === 6) t = smooth(-0.006, -0.022, y) * smooth(-0.03, 0.01, z) * smooth(-0.150, -0.125, y); else if (k === 4) t = smooth(-0.005, 0.025, z) * smooth(-0.130, -0.110, y) * smooth(0.100, 0.082, y); else { t = smooth(-0.140, -0.115, y); if (k <= 1 && z > 0.02) t *= smooth(1.03, 1.3, Math.hypot(x / 0.064, (y - 0.002) / 0.0185)); }
      if (k !== 4 && k !== 6 && (v >= m || this.ears.some(([p, q]) => v >= p && v < q))) s = 0; else s = 1 - 0.15 * t; o[i * 3] = hc[0] + x * s; o[i * 3 + 1] = hc[1] - 0.02 + (y + 0.02) * s; o[i * 3 + 2] = hc[2] + z * s;
    }
    return o;
  }
  build(g: CG, R: Region, q: number): void { this.rng[0] = g.n;
    const b = this.b, L = b.L, hc = b.hc, s = this.s, E = b.eye, uv: [number, number] = [0, 0]; const nu = Math.round(76 * q), nF = Math.round(54 * q), nN = 5, nv = nN + nF; const wh = wt(B.head, 1);
    const ang = (i: number) => { const u = -1 + (2 * i) / nu; return Math.PI * (0.42 * u + 0.58 * u * u * u); }; const oy = -0.055; const rowT = (j: number) => (j - nN) / (nF - 1);
    const phF = (t: number) => (t < 0.1 ? lerp(-50, -43, t / 0.1) : t < 0.74 ? lerp(-43, 48, (t - 0.1) / 0.64) : lerp(48, 90, (t - 0.74) / 0.26)) * (Math.PI / 180), phB = (t: number) => lerp(-8, 90, t) * (Math.PI / 180);
    const yn = b.yn - 0.03 - hc[1]; const inEye = (ax: number, y: number, z: number) => { const dx = ax - E.x, u = dx * this.eyeT[0] + (z - E.z) * this.eyeT[2] * 0.3; return Math.hypot(u / 0.0265, (y - 0.0012) / 0.0165); }; const inMouth = (ax: number, y: number) => Math.hypot(ax / 0.0325, (y - this.mouthY) / 0.0195);
    const skinAt = (p: V3, A: { c: number; au: number; av: number; u: number; v: number; ao: number }, n: V3) => { const x = p[0], y = p[1] - hc[1], z = p[2] - hc[2]; A.c = this.tone(x, y, z); this.uv(x, y, z, R, uv); A.au = uv[0]; A.av = uv[1]; A.u = x; A.v = y; A.ao = 1 - 0.34 * smooth(-0.095, -0.125, y) * sat(0.4 - n[1]) - 0.18 * smooth(0.02, 0.012, Math.abs(Math.abs(x) - E.x)) * (y > -0.004 && y < 0.016 && z > 0.05 ? 1 : 0) - (Math.abs(x) < 0.012 && y < -0.036 && y > -0.05 && z > 0.08 ? 0.3 : 0); };
    g.m('flat', 0.52, C_SKIN);
    g.grid(nu, nv, true, (i, j, o) => {
      const a = ang(i), w = Math.pow((1 + Math.cos(a)) / 2, 0.8), sx = Math.sin(a), sz = Math.cos(a); let r: number;
      if (j < nN) { const k = j / (nN - 1); const y = lerp(yn, lerp(-0.072, -0.1085 + 0.006 * s, w), k); const oz = lerp(-0.030, -0.012, k); r = b.march(0, y, oz, sx, 0, sz, 0.082, 0, this.G); o[0] = sx * r; o[1] = y; o[2] = oz + sz * r; }
      else { const t = rowT(j), ph = lerp(phB(t), phF(t), w), c = Math.cos(ph), sy = Math.sin(ph); r = b.march(0, oy, 0, sx * c, sy, sz * c, 0.24, 0, this.G); o[0] = sx * c * r; o[1] = oy + sy * r; o[2] = sz * c * r; const ax = Math.abs(o[0]); if (o[2] > 0.045) { const e = inEye(ax, o[1], o[2]); if (e < 0.9) o[2] -= Math.min(0.022, (0.9 - e) * 0.09); const m = inMouth(ax, o[1]); if (m < 0.88) o[2] -= Math.min(0.016, (0.88 - m) * 0.07); } }
      o[0] += hc[0]; o[1] += hc[1]; o[2] += hc[2];
    }, (i, j, p, n, A) => { skinAt(p, A, n); if (j < nN) { b.wTorso(p, A.w); return; } const y = p[1] - hc[1], z = p[2] - hc[2], hw = smooth(-0.05, 0.10, rowT(j)), wj = smooth(-0.064, -0.086, y) * smooth(-0.004, 0.034, z); A.w.a = B.neck; A.w.wa = 1 - hw; A.w.b = B.head; A.w.wb = hw * (1 - wj); A.w.c = B.jaw; A.w.wc = hw * wj; }, { nrm: (p, n) => { NQ[0] = p[0] - hc[0]; NQ[1] = p[1] - hc[1]; NQ[2] = p[2] - hc[2]; b.grad(NQ, n, this.G, 0.0022); } });

    // ---------- Ögon ----------
    const tilt = (0.075 + 0.05 * s + 0.11 * this.f[7]!) as number, size = E.r / 0.016, aw = (0.0148 + 0.0008 * s) * size, uh = (0.0066 + 0.0010 * s) * size, lh = (0.0056 + 0.0006 * s) * size; const lid = B.lidL, irisC = EYES[L.eye]![1], hairC = HAIR_COL[L.hc]![1]; const lashC = mixc(shade(hairC, 0.4), 0x120c10, 0.6);
    for (const sg of [1, -1]) {
      const N: V3 = [this.eyeN[0] * sg, 0, this.eyeN[2]], T: V3 = [this.eyeT[0], 0, this.eyeT[2] * sg], C: V3 = [E.x * sg, 0, E.z]; const rr = E.r; const o0 = sg > 0 ? 0 : 1;
      // Lokalt: u längs T (utåt för vänster öga), v uppåt, w längs N
      const W3 = (u: number, v: number, w: number, o: V3) => { o[0] = hc[0] + C[0] + T[0] * u + N[0] * w; o[1] = hc[1] + v; o[2] = hc[2] + C[2] + T[2] * u + N[2] * w; };
      const face = (u: number, v: number): number => b.march(C[0] + T[0] * u - N[0] * 0.03, v, C[2] + T[2] * u - N[2] * 0.03, N[0], 0, N[2], 0.09, 0, this.G) - 0.03;
      const edge = (th: number, k: number): [number, number] => { const c = Math.cos(th), sn = Math.sin(th); let u = aw * k * c, v: number; const o = c * sg; if (sn >= 0) v = uh * k * Math.pow(sn, 0.80) * (1 + 0.10 * -o * sn); else v = -lh * k * Math.pow(-sn, 0.95) * (1 + 0.14 * o * -sn); const ct = Math.cos(tilt * sg), st = Math.sin(tilt * sg); const uu = u * ct - v * st; v = u * st + v * ct; u = uu; return [u, v]; };
      const nt = Math.max(16, Math.round(30 * q)), nr = q > 0.7 ? 9 : 6, Rl = rr + 0.0024; const S = q > 0.7 ? [0, 0.045, 0.14, 0.28, 0.42, 0.55, 0.70, 0.86, 1] : [0, 0.07, 0.3, 0.55, 0.78, 1];
      const lidC = L.lid ? 0 : 0; void lidC; g.m('flat', 0.5, C_SKIN);
      g.grid(nt, nr, true, (i, j, o) => {
        const th = (i / nt) * Math.PI * 2, st = S[j]!; const [u0, v0] = edge(th, 1), u1 = 0.0300 * Math.cos(th), v1 = Math.sin(th) > 0 ? 0.0200 * Math.sin(th) : 0.0178 * Math.sin(th); const u = lerp(u0, u1, st), v = lerp(v0, v1, st); const rl = lerp(rr + 0.0004, Rl, smooth(0, 0.06, st)); const zl = Math.sqrt(Math.max(1e-7, rl * rl - u * u - v * v)); let w: number; if (j >= nr - 1) w = face(u, v); else if (st < 0.02) w = zl; else { const zf = face(u, v); w = lerp(zl, smax(zl, zf, 0.0045), smooth(0.02, 0.34, st)); } W3(u, v, w, o);
      }, (i, j, p, n, A) => { skinAt(p, A, n); const th = ((i % nt) / nt) * Math.PI * 2, sn = Math.sin(th), st = S[j]!; if (j <= 1) A.c = sn > 0.12 ? mixc(A.c, lashC, s ? 0.92 : 0.6) : mixc(A.c, 0xc05a50, 0.32); else if (j === 2) A.c = mixc(A.c, 0xa85a4a, 0.14); A.ao = st < 0.5 ? (sn > 0 ? 0.86 : 0.95) : A.ao; const up = sn > 0 ? (1 - smooth(0.04, 0.64, st)) * Math.pow(sn, 0.62) : 0; A.w.a = B.head; A.w.wa = 1 - up; A.w.b = lid + o0; A.w.wb = up; A.w.wc = 0; }, { flip: true, nrm: (p, n, _i, j) => { const k = smooth(0.62, 1, S[j]!); if (k > 0) { NQ[0] = p[0] - hc[0]; NQ[1] = p[1] - hc[1]; NQ[2] = p[2] - hc[2]; b.grad(NQ, NR, this.G, 0.0022); for (let a = 0; a < 3; a++) n[a] = lerp(n[a]!, NR[a]!, k); } } });
      // Fransar
      const nl = Math.max(7, Math.round(13 * q)); g.m('flat', 0.6, C_LASH); g.grid(nl, 2, false, (i, j, o) => { const th = Math.PI * lerp(0.95, 0.03, i / (nl - 1)), t2 = sg > 0 ? th : Math.PI - th; const [u, v] = edge(t2, 1.02); const k = i / (nl - 1), out = j * (s ? lerp(0.0016, 0.0058, k ** 1.6) : lerp(0.0008, 0.0020, k)); const z = Math.sqrt(Math.max(1e-7, (rr + 0.0022) ** 2 - u * u - v * v)); W3(u + out * 0.75 * sg * k, v + out * (0.75 + 0.35 * k), z + out * 0.55, o); }, (i, j, _p, _n, A) => { void j; A.c = lashC; A.w.a = lid + o0; A.w.wa = 0.95; A.w.b = B.head; A.w.wb = 0.05; void i; }, { flip: sg < 0 });
      // Ögonglob: uv = riktning i ögats rymd, färg = iris
      const ne = Math.round(20 * q), me = Math.round(12 * q); g.m('flat', 0.08, C_EYE); g.grid(ne, me, true, (i, j, o) => { const ph = (j / (me - 1)) * 1.75, a = (i / ne) * Math.PI * 2; const u = Math.sin(ph) * Math.cos(a) * rr, v = Math.sin(ph) * Math.sin(a) * rr, w = Math.cos(ph) * rr + 0.0008 * Math.exp(-((ph / 0.42) ** 2)); W3(u, v, w, o); }, (i, j, _p, n, A) => { const ph = (j / (me - 1)) * 1.75, a = (i / ne) * Math.PI * 2; A.c = irisC; A.u = Math.sin(ph) * Math.cos(a); A.v = Math.sin(ph) * Math.sin(a); if (ph > 1.5) A.u *= 3; A.w.a = B.eyeL + o0; A.w.wa = 1; A.w.wb = 0; A.w.wc = 0; if (j === 0) { n[0] = N[0]; n[1] = 0; n[2] = N[2]; } });
      // Bryn
      if (L.brow !== 5) { const nb = Math.max(7, Math.round(15 * q)), thick = [0.0048, 0.0030, 0.0068, 0.0050, 0.0048, 0][L.brow]! * (s ? 0.78 : 1.08), arch = (L.brow === 3 ? 0.0005 : 0.0042) + 0.0022 * s; g.m('hair', 0.75, C_HAIR); const y0 = 0.0215 + 0.0018 * s; g.grid(nb, 5, false, (i, j, o) => { const k = i / (nb - 1), x = lerp(0.0115, 0.0525, k), cy = y0 + arch * Math.sin(Math.min(1, k * 1.35) * Math.PI * 0.62) - 0.0075 * smooth(0.55, 1, k) * (L.brow === 3 ? 0.5 : 1); let w2 = thick * (k < 0.18 ? lerp(0.32, 1, Math.sqrt(k / 0.18)) : lerp(1, 0.14, ((k - 0.18) / 0.82) ** 1.5)); if (L.brow === 4 && sg > 0 && k > 0.62 && k < 0.72) w2 *= 0.05; const t = (j / 4) * 2 - 1; const y = cy + t * w2; const z = this.zAt(x, y); o[0] = hc[0] + x * sg; o[1] = hc[1] + y; o[2] = hc[2] + z + 0.0024 * (1 - t * t) * (w2 / thick) - 0.0004; }, (i, j, _p, _n, A) => { void j; A.c = mixc(hairC, 0x1a1210, L.hc >= 10 ? 0.55 : 0.28); A.u = j * 0.004; A.v = i * 0.004; A.w.a = B.brow; A.w.wa = 0.75; A.w.b = B.head; A.w.wb = 0.25; A.w.wc = 0; }, { flip: sg < 0 }); }
      const e0 = g.n; this.ear(g, sg, q, skinAt); this.ears.push([e0, g.n]);
    }

    // ---------- Mun ----------
    const mw = this.mouthW, my = this.mouthY, nt = Math.max(18, Math.round(34 * q)), lk = this.lipK; const lipC = L.lip ? LIPS[L.lip]![1] : mixc(this.skin, L.skin > 6 ? 0x8a3a3a : 0xc0504a, L.skin > 6 ? 0.42 : 0.42); const up = (t: number) => (0.0062 + 0.0004 * s) * lk * Math.pow(Math.max(0, 1 - t * t), 0.62) * (1 - 0.26 * Math.exp(-((t / 0.13) ** 2)) + 0.10 * Math.exp(-(((Math.abs(t) - 0.30) / 0.16) ** 2))), lo = (t: number) => (0.0082 + 0.0006 * s) * lk * Math.pow(Math.max(0, 1 - t * t), 0.8); const line = (t: number) => 0.0022 * t * t - 0.0009 * Math.exp(-((t / 0.2) ** 2));
    g.m('flat', L.lip ? 0.32 : 0.42, C_SKIN); g.grid(nt, 8, true, (i, j, o) => {
      const th = (i / nt) * Math.PI * 2, t = Math.cos(th), sn = Math.sin(th), U = sn >= 0, x = mw * t; const h = U ? up(t) : -lo(t), y0 = my + line(t); const xo = 0.0365 * t, yo = my - 0.001 + (U ? 0.0205 : 0.0235) * sn; const k = [0, 0.02, 0.52, 1, 1, 0.45, 0.75, 1][j]!; let X = x, Y = y0 + h * k, dz = 0; const bulge = Math.pow(Math.max(0, 1 - t * t), 0.6); if (j === 0) dz = -0.0075; else if (j === 1) dz = -0.0010; else if (j === 2) dz = (U ? 0.0040 : 0.0050) * bulge * lk; else if (j === 3) dz = 0.0010 * bulge; else if (j === 4) { Y += (U ? 0.0012 : -0.0012) * bulge; X *= 1.03; } else { X = lerp(x * 1.03, xo, k); Y = lerp(y0 + h, yo, k); } const z = this.zAt(X, Y); o[0] = hc[0] + X; o[1] = hc[1] + Y; o[2] = hc[2] + z + dz;
    }, (i, j, p, n, A) => { skinAt(p, A, n); const th = ((i % nt) / nt) * Math.PI * 2, U = Math.sin(th) >= 0, t = Math.cos(th); if (j <= 3) { A.c = j === 0 ? shade(lipC, 0.35) : j === 1 ? shade(lipC, 0.55) : j === 3 && !L.lip ? mixc(lipC, A.c, 0.35) : lipC; if (L.lip) A.au = A.av = 0; } A.ao = j <= 1 ? 0.45 : j >= 4 && !U ? 0.88 : 1; const jw = U ? 0 : (1 - smooth(0.6, 1, Math.abs(t)) * 0.8) * (j < 7 ? 1 : 0.9); A.w.a = B.head; A.w.wa = 1 - jw; A.w.b = B.jaw; A.w.wb = jw; A.w.wc = 0; }, { flip: true, nrm: (p, n, _i, j) => { if (j >= 5) { NQ[0] = p[0] - hc[0]; NQ[1] = p[1] - hc[1]; NQ[2] = p[2] - hc[2]; b.grad(NQ, NR, this.G, 0.0022); const k = [0, 0, 0, 0, 0, 0.3, 0.7, 1][j]!; for (let a = 0; a < 3; a++) n[a] = lerp(n[a]!, NR[a]!, k); } } });
    // Tänder och munhåla
    const zm = this.zAt(0, my); const nT = 8; for (const u of [1, 0]) { const W: Wt = wt(u ? B.head : B.jaw, 1); g.m('flat', 0.18, C_GLOSS); for (let k = 0; k < nT; k++) { const a0 = ((k - nT / 2) / nT) * 1.9, a1 = a0 + 1.9 / nT * 0.94; const gold = L.grill === 2 || (L.grill === 1 && u && k === 2); const c = gold ? METAL[L.jm]![1] : 0xf6f1e6; g.m('flat', gold ? 0.22 : 0.2, gold ? C_METAL : C_GLOSS); const r = 0.0225, yA = my + (u ? 0.0008 : -0.0022), yB = my + (u ? 0.0085 : -0.0095); g.grid(2, 2, false, (i, j, o) => { const a = i ? a1 : a0; o[0] = hc[0] + Math.sin(a) * r; o[1] = hc[1] + (j ? yB : yA); o[2] = hc[2] + zm - 0.0045 - r + Math.cos(a) * r; }, (_i, _j, _p, _n, A) => { A.c = c; A.w.a = W.a; A.w.wa = 1; A.w.wb = A.w.wc = 0; }); } }
    g.m('flat', 0.9, 0); g.grid(8, 5, false, (i, j, o) => { const a = (i / 7 - 0.5) * 2.4, r = 0.021; o[0] = hc[0] + Math.sin(a) * r * 1.05; o[1] = hc[1] + my + (j / 4 - 0.5) * 0.034; o[2] = hc[2] + zm - 0.0078 - r + Math.cos(a) * r - 0.004; }, (_i, j, _p, _n, A) => { A.c = 0x35100f; A.ao = 0.4; const k = j < 2 ? 0.8 : 0; A.w.a = B.head; A.w.wa = 1 - k; A.w.b = B.jaw; A.w.wb = k; A.w.wc = 0; });
    this.rng[1] = g.n; this.pierce(g); this.rng[2] = g.n; void wh;
  }

  /** Örats mittpunkt i huvudrymd. */
  earC(sg: number): V3 { const P = this.b; void P; const x = this.b.march(0, -0.012, -0.012, 1, 0, 0, 0.12, 0, this.G); return [(x + 0.0035) * sg, -0.012, -0.013]; }
  private ear(g: CG, sg: number, q: number, skinAt: (p: V3, A: { c: number; au: number; av: number; u: number; v: number; ao: number }, n: V3) => void): void {
    const hc = this.b.hc, k = (1 + 0.2 * this.f[10]!) * lerp(1, 0.92, this.s), C = this.earC(1); const yaw = 0.42, cz = Math.cos(yaw), sz = Math.sin(yaw), roll = 0.16, cr = Math.cos(roll), sr = Math.sin(roll);
    const f = (x: number, y: number, z: number) => { x /= k; y /= k; z /= k; let d = ell(x, y, z, 0, 0.002, 0, 0.0085, 0.0300, 0.0190); d = smin(d, ell(x, y, z, 0.0, -0.0225, 0.0055, 0.0065, 0.0105, 0.0085), 0.010); d = smax(d, -ell(x, y, z, 0.0125, 0.0035, 0.0018, 0.0115, 0.0222, 0.0125), 0.0045); return d * k; };
    const nu = Math.round(24 * q), nv = Math.round(15 * q); g.m('flat', 0.5, C_SKIN); const loc: V3[] = []; void loc;
    g.grid(nu, nv, true, (i, j, o) => { const a = (i / nu) * Math.PI * 2, ph = (j / (nv - 1)) * Math.PI; const dx = Math.cos(ph), dy = Math.sin(ph) * Math.cos(a), dz = Math.sin(ph) * Math.sin(a); const r = this.b.march(-0.0035 * k, 0, 0, dx, dy, dz, 0.06, 0, f); let x = -0.0035 * k + dx * r, y = dy * r, z = dz * r; const y2 = y * cr + z * sr, z2 = -y * sr + z * cr; y = y2; z = z2; const x3 = x * cz - z * sz * 0.55, z3 = z * cz + x * sz; void sz; o[0] = hc[0] + (C[0] + x3) * sg; o[1] = hc[1] + C[1] + y; o[2] = hc[2] + C[2] + z3; }, (i, j, p, n, A) => { skinAt(p, A, n); void i; const inn = j < nv * 0.32 ? 1 : 0; A.c = mixc(this.skin, 0xc8503e, 0.20 + 0.12 * inn); A.ao = inn ? 0.62 : 1; A.au = A.av = 0; A.w.a = B.head; A.w.wa = 1; A.w.wb = A.w.wc = 0; }, { flip: sg > 0 });
  }
  /** Piercingar och örhängen. */
  private pierce(g: CG): void {
    const L = this.b.L, hc = this.b.hc, mc = METAL[L.jm]![1], W = wt(B.head, 1); const at = (x: number, y: number, dz = 0): V3 => [hc[0] + x, hc[1] + y, hc[2] + this.zAt(x, y) + dz]; const M = (p: V3, n: V3 = [0, 0, 1]) => orient(p, n); const mt = { c: mc, m: true, r: 0.22 };
    const al = this.P.ala!, p = L.pierce; if (p === 1 || p === 5) g.rigid(W, (q) => { q.m(mt); q.push().ry(0.9); torus(q, 0.0048, 0.0008); q.pop(); }, M(at(al[0]! + 0.004, al[1]! - 0.003, -0.002)), C_METAL); if (p === 2 || p === 5) g.rigid(W, (q) => { q.m(mt); torus(q, 0.0050, 0.0009); }, M([hc[0], hc[1] + al[1]! - 0.0095, hc[2] + 0.0985]), C_METAL); if (p === 3 || p === 5) for (const d of [0, 0.009]) g.rigid(W, (q) => { q.m(mt); q.sphere(0.0016, 7); }, M(at(-0.0465, 0.0215 + d, 0.001)), C_METAL); if (p === 4 || p === 5) g.rigid(wt(B.jaw, 1), (q) => { q.m(mt); q.sphere(0.0017, 7); }, M(at(0, this.mouthY - 0.0165, 0.0005)), C_METAL);
    if (!L.ear) return; for (const sg of [1, -1]) { const C = this.earC(1), k = 1 + 0.2 * this.f[10]!; const lobe: V3 = [hc[0] + (C[0] + 0.0055) * sg, hc[1] + C[1] - 0.0275 * k, hc[2] + C[2] + 0.0065]; const e = L.ear; const O = orient(lobe, [sg, 0, 0.35]);
      if (e === 1 || e === 6 || e === 4) g.rigid(W, (q) => { q.m(e === 1 ? { c: 0xeaf4ff, r: 0.05, m: true } : mt); q.sphere(0.0026, 8); }, O, C_METAL); if (e === 6) for (let i = 1; i < 4; i++) g.rigid(W, (q) => { q.m(mt); q.sphere(0.0018, 6); }, orient([lobe[0] + sg * 0.002, lobe[1] + 0.012 * i, lobe[2] - 0.010 - i * 0.003], [sg, 0, 0]), C_METAL); if (e === 2 || e === 3) { const r = e === 2 ? 0.0065 : 0.0190; g.rigid(W, (q) => { q.m(mt); q.t(0, -r, 0).ry(Math.PI / 2 + 0.5 * sg); torus(q, r, e === 2 ? 0.0012 : 0.0016, 20); }, orient(lobe, [0, 0, 1]), C_METAL); } if (e === 4) g.rigid(W, (q) => { q.m(mt); q.box(0.0022, 0.022, 0.0016, 0.0004, { y: -0.026 }); q.box(0.011, 0.0022, 0.0016, 0.0004, { y: -0.013 }); q.cyl(0.0004, 0.0004, 0.006, 5, { y: -0.005 }); }, O, C_METAL); if (e === 5) g.rigid(W, (q) => { q.m({ c: 0x1c1c20, r: 0.35 }); q.rx(Math.PI / 2); q.cyl(0.0052, 0.0052, 0.005, 14, { y: -0.0025, bev: 0.001 }); q.m(mt); q.cyl(0.0040, 0.0040, 0.0056, 12, { y: -0.0028 }); }, O, 0);
    }
  }
}
const NQ: V3 = [0, 0, 0], NR: V3 = [0, 0, 0];
export function torus(g: import('../render/geo.ts').Geo, R: number, r: number, n = 14, k = 6): void { const P: number[][] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; P.push([Math.cos(a) * R, Math.sin(a) * R, 0]); } g.tube(P, r, k, true); }
void clamp;
