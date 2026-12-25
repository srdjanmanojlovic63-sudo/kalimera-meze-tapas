/** Huvudet: skulpterat ansikte med egna ytor för ögonlock, näsa, läppar och öron, plus bryn, ögon och tänder. Huvudrymd: origo i ögonhöjd, +z framåt. */
import { clamp, lerp, sat, smooth } from '../../shared/math.ts';
import { EYES, HAIR_COL, LIPS, METAL, SKIN } from '../../shared/data/look.ts';
import { mixc, shade } from '../render/geo.ts';
import { B, cone, ell, smax, smin, type Body } from './body.ts';
import { C_EYE, C_GLOSS, C_HAIR, C_LASH, C_METAL, C_SKIN, orient, wt, type Att, type CG, type V3, type Wt } from './cg.ts';
import * as THREE from 'three';

export interface Region { x: number; y: number; w: number; h: number; px: number; py: number; pw: number; ph: number }
type Falt = (x: number, y: number, z: number) => number;
const PI = Math.PI, TAU = PI * 2;
const n3 = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
/** Mjukt penseldrag: 1 mitt på sträckan (x0,y0)–(x1,y1), avtar med bredden w. */
const drag = (x: number, y: number, x0: number, y0: number, x1: number, y1: number, w: number): number => { const dx = x1 - x0, dy = y1 - y0, t = sat(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)), a = x - x0 - dx * t, b = y - y0 - dy * t, e = (a * a + b * b) / (w * w); return e > 9 ? 0 : Math.exp(-e); };
/** Huvudets textur: ansiktet får mest plats. t = varv från pannan (−1…1). */
/* .488: nackens skarv hamnar en bit innanför rutans kant, annars blandas grannrutan in */
const uAv = (t: number): number => 0.5 + 0.488 * Math.sign(t) * (1 - Math.pow(1 - Math.min(1, Math.abs(t)), 2));
const V0 = 0.2, VH = 0.335;

export class Head {
  s: number; f: number[]; skin: number; P: Record<string, number[]>; eyeN: V3; eyeT: V3; mouthY: number; mouthW: number; lipK: number;
  /** Ögats öppning: halv bredd, höjd uppåt och nedåt. */
  aw: number; uh: number; lh: number; /** Näsans mitt, som dess egen yta byggs ut från. */ private nO: V3;
  /** Bara huvudet, huvudrymd, ax=|x|. H0 = utan näsa. */
  H: Falt; H0: Falt;
  constructor(public b: Body) {
    const L = b.L, s = (this.s = b.s), f = (this.f = L.face.slice()), v = (a: number, c: number) => lerp(a, c, s); this.skin = SKIN[L.skin]!; const E = b.eye, eg = E.r / v(0.0188, 0.0196);
    const fat = Math.max(0, L.w) * 0.5 + (f[11] ?? 0) * 0.5, jw = f[0]!, ch = f[1]!, ck = f[2]!, nl = f[3]!, nw = f[4]!, br = f[9]!, age = L.age;
    this.lipK = 1 + 0.32 * f[5]! + 0.12 * s; this.eyeN = n3([0.22, 0, 1]); this.eyeT = [this.eyeN[2], 0, -this.eyeN[0]]; this.mouthY = v(-0.0680, -0.0640); this.mouthW = v(0.0272, 0.0244) * (1 + 0.08 * f[5]!); this.aw = v(0.0168, 0.0181) * eg; this.uh = v(0.0072, 0.0089) * eg; this.lh = v(0.0060, 0.0066) * eg;
    // ---------- Skallen och ansiktets stora former ----------
    const cx = v(0.0765, 0.0742), cy = v(0.0868, 0.0855), cz = v(0.0990, 0.0962), fx = v(0.0635, 0.0610), fz = 0.0285 + 0.0022 * br, fr = v(0.0610, 0.0598), mx = v(0.0540, 0.0504) * (1 + 0.06 * fat), my = v(0.0800, 0.0745), mz = v(0.0585, 0.0575);
    const gx = v(0.0386, 0.0324) * (1 + 0.13 * jw), gy = v(-0.0680, -0.0640), gz = 0.002, gr = v(0.0130, 0.0114) + 0.0036 * fat, kx = v(0.0190, 0.0125) * (1 + 0.20 * jw), ky = v(-0.1045, -0.0955) - 0.0040 * ch, kz = 0.0590, kr = v(0.0152, 0.0122) + 0.0020 * fat;
    const hy = v(-0.1070, -0.0975) - 0.0055 * ch, hz = v(0.0700, 0.0690) + 0.0035 * ch, hx = v(0.0225, 0.0160) * (1 + 0.14 * jw), hr = v(0.0165, 0.0150), hd = v(0.0180, 0.0165);
    const bx = 0.0335 + 0.0010 * ck, by = v(-0.0205, -0.0195), bz = v(0.0640, 0.0635) + 0.0022 * ck, b0 = v(0.0128, 0.0134) + 0.0016 * ck, ax1 = v(0.0600, 0.0570) + 0.0022 * ck, ar = v(0.0105, 0.0098);
    const px = 0.0350, py = -0.0520, pz = 0.0450, pr = 0.0165 + 0.0130 * fat, ux = v(0.0305, 0.0268), uy = v(-0.0660, -0.0620), ur = v(0.0275, 0.0245), uz = v(0.0350, 0.0345);
    const wr = v(0.0088, 0.0066) + 0.0018 * br, wz = v(0.0832, 0.0822) + 0.0012 * br, wy = v(0.0180, 0.0212);
    // ---------- Näsan: rygg, spets, vingar, skiljevägg och näsborrar ----------
    const ty = v(-0.0308, -0.0258) - 0.0055 * nl, tz = v(0.1040, 0.0996) + 0.0032 * nl, tr = v(0.0100, 0.0080) * (1 + 0.12 * nw), sy = 0.0060, sz = v(0.0790, 0.0776), sr = v(0.0072, 0.0052) * (1 + 0.14 * nw), vx = v(0.0120, 0.0090) * (1 + 0.24 * nw), vy = ty - v(0.0054, 0.0050), vz = v(0.0908, 0.0886), vr = v(0.0070, 0.0054) * (1 + 0.14 * nw), qx = v(0.0156, 0.0122) * (1 + 0.16 * nw), bot = vy - v(0.0083, 0.0074);
    this.P = { ala: [vx, vy, vz, vr], tip: [ty, tz + tr, tr], bas: [bot] }; this.nO = [0, ty + 0.0010, 0.0700];
    const nasa: Falt = (ax, y, z) => { let d = cone(ax, y, z, 0, sy, sz, sr, 0, ty + 0.0020, tz - 0.0010, tr * 0.90); d = smin(d, cone(ax, y, z, 0, sy - 0.0040, 0.0690, sr + 0.0032, 0, ty - 0.0020, 0.0850, qx), 0.0110); d = smin(d, ell(ax, y, z, 0, ty, tz, tr * 1.08, tr * 0.92, tr), 0.0050); d = smin(d, ell(ax, y, z, vx, vy, vz, vr, vr * 1.14, vr * 1.62), 0.0055); return smin(d, cone(ax, y, z, 0, ty - 0.0078, tz - 0.0010, 0.0036, 0, bot + 0.0010, 0.0885, 0.0042), 0.0060); };
    const form = (ax: number, y: number, z: number, nos: boolean): number => {
      let d = smin(ell(ax, y, z, 0, 0.036, -0.016, cx, cy, cz), ell(ax, y, z, 0, 0.030, fz, fx, 0.0520, fr), 0.030); d = smin(d, ell(ax, y, z, 0, -0.036, 0.024, mx, my, mz), 0.035);
      if (y < 0.045) { d = smin(d, cone(ax, y, z, ax1 - 0.004, -0.020, -0.010, 0.0105, gx, gy, gz, gr), 0.022); d = smin(d, cone(ax, y, z, gx, gy, gz, gr, kx, ky, kz, kr), 0.022); d = smin(d, ell(ax, y, z, 0, hy, hz, hx, hr, hd), 0.016); d = smin(d, cone(ax, y, z, bx, by, bz, b0, ax1, -0.0085, 0.0165, ar), 0.020); d = smin(d, ell(ax, y, z, px, py, pz, pr, pr * 0.98, pr), 0.028); d = smin(d, ell(ax, y, z, 0, uy, 0.0560, ux, ur, uz), 0.020); if (fat > 0) d = smin(d, ell(ax, y, z, 0, hy + 0.002, 0.036, 0.034, 0.012 + 0.012 * fat, 0.032), 0.026); }
      if (z > 0.018) {
        // Brynbenet i två delar så att det rinner ut i tinningen
        if (y > -0.045 && y < 0.075) {
          const m = Math.min(cone(ax, y, z, 0.006, wy - 0.0015, wz, wr, 0.0310, wy + 0.0012, wz - 0.0085, wr * 0.96), cone(ax, y, z, 0.0310, wy + 0.0012, wz - 0.0085, wr * 0.96, 0.0540, wy - 0.0060, 0.0440, wr * 0.46)); d = smin(d, m, 0.018);
          d = smax(d, -ell(ax, y, z, E.x + 0.0018, -0.0004, E.z + E.r + 0.0152, 0.0270 * eg, 0.0168 * eg, 0.0190), 0.015);
        }
        if (y > -0.012 && ax < 0.025) d += v(0.0040, 0.0030) * drag(ax, y, 0, wy - 0.0125, 0.004, wy - 0.0125, 0.0082);
        if (nos && ax < 0.05 && y < 0.035 && y > -0.075 && z > 0.05) d = smin(d, nasa(ax, y, z), 0.0105);
        if (y < 0.006) { d += (0.0005 + 0.0017 * age + 0.0006 * fat) * drag(ax, y, 0.0190, -0.0420, 0.0310, -0.0650, 0.0066) + (0.0006 + 0.0012 * age) * drag(ax, y, 0.0180, -0.0125, 0.0350, -0.0190, 0.0060) + 0.0016 * drag(ax, y, 0, uy - 0.0185, 0.0130, uy - 0.0170, 0.0052) + v(0.0004, 0.0001) * (1 - 0.8 * fat) * drag(ax, y, 0.0500, -0.0420, 0.0430, -0.0700, 0.0130); if (ax < 0.013) d += 0.0012 * drag(ax, y, 0, bot, 0, uy + 0.0080, 0.0029) - 0.0006 * drag(ax, y, 0.0046, bot, 0.0056, uy + 0.0080, 0.0021) + v(0.0005, 0) * drag(ax, y, 0, hy, 0, hy - 0.010, 0.0042); }
      }
      return d;
    };
    this.H = (ax, y, z) => form(ax, y, z, true); this.H0 = (ax, y, z) => form(ax, y, z, false);
  }
  /** Huvud + hals i huvudrymd. */
  G = (x: number, y: number, z: number): number => { const h = this.H(Math.abs(x), y, z); if (y > 0 || z > 0.079) return h; const c = this.b.hc; return smin(h, this.b.F(x, y + c[1], z + c[2]), 0.022); };
  /** Samma utan näsa: den stora ytan ligger alltid under näsans egen. */
  private G0 = (x: number, y: number, z: number): number => { const h = this.H0(Math.abs(x), y, z); if (y > 0 || z > 0.079) return h; const c = this.b.hc; return smin(h, this.b.F(x, y + c[1], z + c[2]), 0.022); };
  /** Ytans z rakt fram vid (x,y). */
  zAt(x: number, y: number): number { return this.b.march(x, y, 0.02, 0, 0, 1, 0.14, 0, this.G) + 0.02; }
  /** Ytpunkt i riktning a (runt) och ph (upp) från huvudets mitt. */
  dir(a: number, ph: number, ease: number, o: V3, oy = 0.02, oz = -0.012): V3 { const c = Math.cos(ph), dx = Math.sin(a) * c, dy = Math.sin(ph), dz = Math.cos(a) * c; const r = this.b.march(0, oy, oz, dx, dy, dz, 0.2, 0, this.G) + ease; o[0] = dx * r; o[1] = oy + dy * r; o[2] = oz + dz * r; return o; }
  /** Avstånd längs en stråle när grannens avstånd g redan är känt. Faller tillbaka på hela sökningen när gissningen inte håller. */
  private nara(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, g: number, max: number, F: Falt): number {
    let a = g, da = F(ox + dx * a, oy + dy * a, oz + dz * a); if (Math.abs(da) < 1e-5) return a; let c = a - clamp(da * 1.1, -0.012, 0.012), dc = F(ox + dx * c, oy + dy * c, oz + dz * c);
    for (let i = 0; i < 6; i++) { if (Math.abs(dc) < 1.5e-5) return c; const st = dc === da ? 1 : (c - a) / (dc - da); const n = c - clamp(dc * (st > 0 ? st : 1), -0.010, 0.010); a = c; da = dc; c = n; dc = F(ox + dx * c, oy + dy * c, oz + dz * c); } return Math.abs(dc) < 2e-4 && c > 0.02 && c < max ? c : this.b.march(ox, oy, oz, dx, dy, dz, max, 0, F);
  }
  uv(x: number, y: number, z: number, R: Region, o: [number, number]): void { o[0] = R.x + uAv(Math.atan2(x, z) / PI) * R.w; o[1] = R.y + (1 - sat((y + V0) / VH)) * R.h; }
  /** Pixelläge i huvudets textur för en punkt i ansiktet. */
  px(x: number, y: number, R: Region): [number, number] { return this.pa(Math.atan2(x, this.zAt(x, y)), y, R); }
  /** Pixelläge för vinkeln a (0 = rakt fram) på höjden y. */
  pa(a: number, y: number, R: Region): [number, number] { return [R.px + uAv(a / PI) * R.pw, R.py + (1 - (y + V0) / VH) * R.ph]; }
  /** Pixlar per meter i texturen vid (x,y): i sidled och i höjdled. */
  skala(x: number, y: number, R: Region): [number, number] { const a = this.px(x - 0.002, y, R), c = this.px(x + 0.002, y, R); return [(c[0] - a[0]) / 0.004, R.ph / VH]; }

  /** Hudton med varma partier: kinder, nästipp, öron och haka. */
  tone(x: number, y: number, z: number): number {
    const c = this.skin, ax = Math.abs(x), lj = (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255; const w = z < 0.02 ? 0 : 0.40 * Math.exp(-(((ax - 0.043) / 0.019) ** 2 + ((y + 0.034) / 0.016) ** 2)) + (z > 0.085 ? 0.42 * Math.exp(-((x / 0.013) ** 2 + ((y - this.P.tip![0]!) / 0.011) ** 2)) : 0) + 0.16 * Math.exp(-((x / 0.02) ** 2 + ((y + 0.106) / 0.014) ** 2)) + 0.15 * Math.exp(-(((ax - 0.034) / 0.02) ** 2 + ((y - 0.011) / 0.006) ** 2));
    return mixc(c, mixc(c, 0xd2483a, 0.5), Math.min(0.9, w) * lerp(0.34, 0.74, smooth(0.35, 0.85, lj)));
  }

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
  /** Näsans yta slutar här: avstånd från näsans mitt i framvyn, åt hållet (c, s). */
  private kant(c: number, s: number): number { const up = s > 0, e = 1 / Math.sqrt((c / 0.0285) ** 2 + (s / (up ? 0.0104 - this.nO[1] : 0.0240 + (this.nO[1] + 0.030) * 0.9)) ** 2); return up ? e * (1 - 0.88 * s * s * c * c) : e; }

  build(g: CG, R: Region, q: number): void {
    this.rng[0] = g.n; const b = this.b, L = b.L, hc = b.hc, s = this.s, E = b.eye, G = this.G, uv: [number, number] = [0, 0], N0: V3 = [0, 0, 0], N1: V3 = [0, 0, 0], O = this.nO; const nu = Math.round(92 * q), nF = Math.round(68 * q), nN = 5, nv = nN + nF;
    /** Normal ur formen i stället för ur nätet: slät hud även med glesa hörn. */
    const slat = (p: V3, n: V3, rund = 0.22): V3 => { N0[0] = p[0] - hc[0]; N0[1] = p[1] - hc[1]; N0[2] = p[2] - hc[2]; b.grad(N0, n, G, 0.0020); const k = rund * smooth(-0.115, -0.085, N0[1]) * smooth(-0.01, 0.04, N0[2]), l = Math.hypot(N0[0], N0[1] * 0.75, N0[2] + 0.045) || 1; n[0] += (N0[0] / l - n[0]) * k; n[1] += ((N0[1] * 0.75) / l - n[1]) * k; n[2] += ((N0[2] + 0.045) / l - n[2]) * k; return n3(n); };
    /** Skuggning i veck och gropar, mätt i formen. */
    const djup = (x: number, y: number, z: number, n: V3): number => { let a = 0; for (const [h, k] of DJUP) a += k * sat((h - G(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h); return 1 - Math.min(0.72, a); };
    const inEye = (ax: number, y: number, z: number) => { const u = (ax - E.x) * this.eyeT[0] + (z - E.z) * this.eyeT[2] * 0.3; return Math.hypot(u / (u > 0 ? 0.0285 : 0.0185), (y - 0.0012) / 0.0180); }, inMouth = (ax: number, y: number) => Math.hypot(ax / 0.0335, (y - this.mouthY) / 0.0165), inNose = (x: number, y: number) => { const dx = x - O[0], dy = y - O[1], d = Math.hypot(dx, dy); return d < 1e-5 ? 0 : d / this.kant(dx / d, dy / d); };
    const skinAt = (p: V3, A: Att, n: V3) => { const x = p[0], y = p[1] - hc[1], z = p[2] - hc[2]; A.c = this.tone(x, y, z); this.uv(x, y, z, R, uv); A.au = uv[0]; A.av = uv[1]; A.u = x; A.v = y; A.ao = djup(x, y, z, n) * (1 - 0.30 * smooth(-0.172, -0.108, y) * (1 - smooth(-0.102, -0.084, y)) * smooth(-0.05, 0.02, z)) * (1 - 0.22 * smooth(0.05, 0.7, -n[1]) * smooth(-0.07, -0.095, y)); /* mjuk skugga under hakan */ };
    // ---------- Skalle, ansikte och hals ----------
    const ang = (i: number) => { const u = -1 + (2 * i) / nu; return PI * (0.40 * u + 0.60 * u * u * u); }, oy = -0.055, rowT = (j: number) => (j - nN) / (nF - 1), phF = (t: number) => (t < 0.1 ? lerp(-50, -43, t / 0.1) : t < 0.74 ? lerp(-43, 48, (t - 0.1) / 0.64) : lerp(48, 90, (t - 0.74) / 0.26)) * (PI / 180), phB = (t: number) => lerp(-8, 90, t) * (PI / 180), yn = b.yn - 0.03 - hc[1], hals: Falt = (x, y, z) => { const h = this.H0(Math.abs(x), y, z), f = b.F(x, y + hc[1], z + hc[2]); return y > 0 || z > 0.079 ? Math.min(h, f) : Math.min(smin(h, f, 0.022), f); };
    const inne = new Float32Array(nu * nv).fill(9), forr = new Float32Array(nu), yta = new Float32Array(nu * nv * 3), ytan = (i: number, j: number, p: V3): V3 => { const k = (j * nu + (i % nu)) * 3; p[0] = yta[k]!; p[1] = yta[k + 1]!; p[2] = yta[k + 2]!; return p; }, Y: V3 = [0, 0, 0], /* hörn som bara rör hål i ytan (ögon, näsa, mun) behöver varken normal eller skugga */ dold = (i: number, j: number) => { if (j < nN + 1 || inne[j * nu + (i % nu)]! >= 0.72) return false; for (let y = j - 1; y <= Math.min(nv - 1, j + 1); y++) for (let x = i - 1; x <= i + 1; x++) if (inne[y * nu + ((x + nu) % nu)]! >= 0.72) return false; return true; }; g.m('flat', 0.52, C_SKIN);
    g.grid(nu, nv, true, (i, j, o) => {
      const a = ang(i), w = Math.pow((1 + Math.cos(a)) / 2, 0.8), sx = Math.sin(a), sz = Math.cos(a); let r: number;
      if (j < nN) { const k = j / (nN - 1), y = lerp(yn, lerp(-0.072, -0.1085 + 0.006 * s, w), k), oz = lerp(-0.030, -0.012, k); r = j ? this.nara(0, y, oz, sx, 0, sz, forr[i]!, 0.082, j < 3 ? hals : this.G0) : b.march(0, y, oz, sx, 0, sz, 0.082, 0, hals); forr[i] = r; r += [-0.0024, 0.0007, 0.0006, 0.0003, 0][j]!; /* nedersta kanten sjunker in under bålens hud */ o[0] = sx * r; o[1] = y; o[2] = oz + sz * r; }
      else { const t = rowT(j), ph = lerp(phB(t), phF(t), w), c = Math.cos(ph), sy = Math.sin(ph); r = j === nN ? b.march(0, oy, 0, sx * c, sy, sz * c, 0.24, 0, this.G0) : this.nara(0, oy, 0, sx * c, sy, sz * c, forr[i]!, 0.24, this.G0); forr[i] = r; o[0] = sx * c * r; o[1] = oy + sy * r; o[2] = sz * c * r; Y[0] = o[0]; Y[1] = o[1]; Y[2] = o[2]; const ax = Math.abs(o[0]); if (o[2] > 0.045) { const e = inEye(ax, o[1], o[2]), m = inMouth(ax, o[1]), nn = inNose(o[0], o[1]); inne[j * nu + i] = Math.min(e, m * 0.76, nn); /* munnens hål går ända ut under läpparna, annars syns kindens hud i mungipan när hen skrattar */ if (e < 0.9) o[2] -= Math.min(0.022, (0.9 - e) * 0.09); else if (nn < 0.92) o[2] -= Math.min(0.012, (0.92 - nn) * 0.06); if (m < 0.88) o[2] -= Math.min(0.016, (0.88 - m) * 0.07); } }
      if (j < nN) { Y[0] = o[0]; Y[1] = o[1]; Y[2] = o[2]; } const k = (j * nu + i) * 3; for (let a = 0; a < 3; a++) { yta[k + a] = Y[a]! + hc[a]!; o[a] = o[a]! + hc[a]!; }
    }, (i, j, p, n, A) => { if (dold(i, j)) { A.w.a = B.head; A.w.wa = 1; A.w.wb = A.w.wc = 0; return; } skinAt(ytan(i, j, Y), A, n); A.u = ang(i) * 0.088; if (i === 0 || i === nu) A.au = R.x + uAv(i ? 1 : -1) * R.w; /* skarven i nacken */ if (j < nN) { A.ao = lerp(1, A.ao, j / (nN - 1)); b.wTorso(p, A.w); return; } const y = p[1] - hc[1], z = p[2] - hc[2], hw = smooth(-0.05, 0.10, rowT(j)), wj = smooth(-0.064, -0.086, y) * smooth(-0.004, 0.034, z); A.w.a = B.neck; A.w.wa = 1 - hw; A.w.b = B.head; A.w.wb = hw * (1 - wj); A.w.c = B.jaw; A.w.wc = hw * wj; }, { nrm: (_p, n, i, j) => { if (dold(i, j)) return; ytan(i, j, Y); if (j > 2) { slat(Y, n); return; } N0[0] = Y[0] - hc[0]; N0[1] = Y[1] - hc[1]; N0[2] = Y[2] - hc[2]; b.grad(N0, n, hals, 0.0030); }, hole: (i, j) => { const k = (i + 1) % nu, a = j * nu, c = (j + 1) * nu; return Math.max(inne[a + i]!, inne[a + k]!, inne[c + i]!, inne[c + k]!) < 0.72; } });

    // ---------- Näsan ----------
    { const na = Math.round(44 * q), nr = Math.max(9, Math.round(16 * q)), kn: [V3, number][] = []; for (let i = 0; i < na; i++) { const t = (i / na) * TAU, c = Math.cos(t), sn = Math.sin(t), k = this.kant(c, sn), x = O[0] + c * k, y = O[1] + sn * k, z = this.zAt(x, y); kn.push([[x, y, z], Math.atan2(k, z - O[2])]); }
      const rf = new Float32Array(na).fill(0.045); g.m('flat', 0.48, C_SKIN); g.grid(na, nr, true, (i, j, o) => { const [e, am] = kn[i]!; if (j === nr - 1) { o[0] = hc[0] + e[0]; o[1] = hc[1] + e[1]; o[2] = hc[2] + e[2] - 0.0007; return; } const t = (i / na) * TAU, a = am * (j / (nr - 1)), sa = Math.sin(a), dx = sa * Math.cos(t), dy = sa * Math.sin(t), dz = Math.cos(a), r = b.march(O[0], O[1], O[2], dx, dy, dz, 0.08, 0, G); rf[i] = r; o[0] = hc[0] + O[0] + dx * r; o[1] = hc[1] + O[1] + dy * r; o[2] = hc[2] + O[2] + dz * r; }, (_i, _j, p, n, A) => { skinAt(p, A, n); A.w.a = B.head; A.w.wa = 1; A.w.wb = A.w.wc = 0; }, { flip: true, nrm: (p, n, _i, j) => slat(p, n, lerp(0.10, 0.22, (j / (nr - 1)) ** 2)) });
      // Näsborrar: mörka droppar på undersidan, spetsen vänd framåt och inåt
      const V = this.P.ala!, T = this.P.tip!, cz = T[1]! - T[2]! - 0.0040, dark = shade(mixc(this.skin, 0x6a1a14, 0.55), 0.22); for (const sg of [1, -1]) g.grid(Math.max(10, Math.round(16 * q)), 4, true, (i, j, o) => { const t = (i / Math.max(10, Math.round(16 * q))) * TAU, k = [0, 0.62, 0.86, 1][j]!, dz = Math.sin(t) * 0.0044 * k, x = V[0]! * 0.52 + Math.cos(t) * 0.0029 * k * (1 - 0.35 * Math.sin(t)) - dz * 0.40, z = cz + dz, r = Math.min(T[0]! - this.P.bas![0]! + 0.0015, b.march(x, T[0]!, z, 0, -1, 0, 0.04, 0, G)); o[0] = hc[0] + x * sg; o[1] = hc[1] + T[0]! - r - 0.0006 * (1 - k * k) - 0.0001; o[2] = hc[2] + z; }, (_i, j, p, n, A) => { skinAt(p, A, n); A.c = mixc(dark, A.c, [0, 0.05, 0.55, 1][j]!); A.ao *= [0.35, 0.45, 0.75, 1][j]!; A.au = A.av = 0; A.w.a = B.head; A.w.wa = 1; A.w.wb = A.w.wc = 0; }, { flip: sg > 0, nrm: slat }); }

    // ---------- Ögon ----------
    const tilt = 0.055 + 0.055 * s + 0.11 * this.f[7]!, { aw, uh, lh } = this, irisC = EYES[L.eye]![1], sk = this.skin, ljus = lerp(0.62, 1, smooth(0.16, 0.55, (((sk >> 16) & 255) * 0.3 + ((sk >> 8) & 255) * 0.59 + (sk & 255) * 0.11) / 255)), hairC = HAIR_COL[L.hc]![1], lashC = mixc(shade(hairC, 0.4), 0x120c10, 0.6);
    for (const sg of [1, -1]) {
      const N: V3 = [this.eyeN[0] * sg, 0, this.eyeN[2]], T: V3 = [this.eyeT[0], 0, this.eyeT[2] * sg], C: V3 = [E.x * sg, 0, E.z], rr = E.r, o0 = sg > 0 ? 0 : 1, lid = B.lidL;
      // Lokalt: u längs T (utåt för vänster öga), v uppåt, w längs N
      const W3 = (u: number, v: number, w: number, o: V3) => { o[0] = hc[0] + C[0] + T[0] * u + N[0] * w; o[1] = hc[1] + v; o[2] = hc[2] + C[2] + T[2] * u + N[2] * w; }, face = (u: number, v: number): number => b.march(C[0] + T[0] * u - N[0] * 0.03, v, C[2] + T[2] * u - N[2] * 0.03, N[0], 0, N[2], 0.09, 0, G) - 0.03;
      const ct = Math.cos(tilt * sg), stt = Math.sin(tilt * sg), edge = (th: number, k: number): [number, number] => { const c = Math.cos(th), sn = Math.sin(th), o = c * sg, u = aw * k * c, v = sn >= 0 ? uh * k * Math.pow(sn, 0.78) * (1 - 0.14 * o * sn) : -lh * k * Math.pow(-sn, 0.92) * (1 + 0.16 * o * -sn); return [u * ct - v * stt, u * stt + v * ct]; };
      const nt = Math.max(18, Math.round(34 * q)), S = q > 0.7 ? [0, 0.045, 0.12, 0.23, 0.34, 0.43, 0.51, 0.60, 0.72, 0.86, 1] : [0, 0.07, 0.28, 0.45, 0.60, 0.80, 1], nr = S.length, Rl = rr + 0.0022, veck = v2(0.0017, 0.0015, s) * (1 - 0.35 * L.age); g.m('flat', 0.5, C_SKIN);
      g.grid(nt, nr, true, (i, j, o) => {
        const th = (i / nt) * TAU, st = S[j]!, c = Math.cos(th), sn = Math.sin(th), [u0, v0] = edge(th, 1), u1 = (c * sg > 0 ? 0.0320 : 0.0205) * c, v1 = (sn > 0 ? 0.0212 : 0.0185) * sn, u = lerp(u0, u1, st), v = lerp(v0, v1, st), rl = lerp(rr + 0.0003, Rl, smooth(0, 0.05, st)), zl = Math.sqrt(Math.max(1e-7, rl * rl - u * u - v * v)); let w: number;
        if (j >= nr - 1) w = face(u, v); else if (st < 0.02) w = zl; else { const zf = face(u, v), up = sat(sn * 1.6), ned = sat(-sn * 1.4); w = lerp(zl, smax(zl, zf, 0.0028), smooth(0.02, 0.32, st)) - up * veck * Math.exp(-(((st - 0.43) / 0.075) ** 2)) + up * veck * 0.75 * Math.exp(-(((st - 0.63) / 0.12) ** 2)) - ned * (0.0001 + 0.0014 * L.age) * Math.exp(-(((st - 0.55) / 0.10) ** 2)) + ned * 0.0003 * Math.exp(-(((st - 0.30) / 0.12) ** 2)); const mi = (rr + 0.0015) ** 2 - u * u - v * v; /* locket får aldrig sjunka in i ögat, inte ens halvstängt */ if (mi > 0) w = Math.max(w, Math.sqrt(mi)); } W3(u, v, w, o);
      }, (i, j, p, n, A) => { skinAt(p, A, n); const th = ((i % nt) / nt) * TAU, sn = Math.sin(th), st = S[j]!; if (j <= 1) A.c = sn > 0.10 ? mixc(A.c, lashC, s ? 0.94 : 0.66) : mixc(A.c, 0xd06a5e, 0.36); else if (j === 2) A.c = mixc(A.c, sn > 0 ? lashC : 0xa85a4a, sn > 0 ? (s ? 0.62 : 0.30) : 0.14); const inre = Math.exp(-(((Math.cos(th) * sg + 1) / 0.12) ** 2)); if (j <= 2) A.c = mixc(A.c, 0xd87a70, inre * 0.7); const vk = q > 0.7 ? Math.exp(-(((st - 0.43) / 0.07) ** 2)) * sat(sn * 1.6) : 0; A.ao = (st < 0.5 ? (sn > 0 ? 0.90 : 0.96) : A.ao) * (1 - 0.42 * vk); const up = sn > 0 ? (1 - smooth(0.04, 0.46, st)) * Math.pow(sn, 0.62) : 0; A.w.a = B.head; A.w.wa = 1 - up; A.w.b = lid + o0; A.w.wb = up; A.w.wc = 0; }, { flip: true, nrm: (p, n, _i, j) => { const k = smooth(0.70, 1, S[j]!); if (k > 0) { slat(p, N1); for (let a = 0; a < 3; a++) n[a] = lerp(n[a]!, N1[a]!, k); } } });
      // Fransar
      const nl = Math.max(9, Math.round(17 * q)); g.m('flat', 0.6, C_LASH); g.grid(nl, 3, false, (i, j, o) => { const k = i / (nl - 1), th = PI * lerp(0.93, 0.02, k), t2 = sg > 0 ? th : PI - th, [u, v] = edge(t2, 1.01), out = (j / 2) * (s ? lerp(0.0012, 0.0050, k ** 1.7) : lerp(0.0008, 0.0019, k)), z = Math.sqrt(Math.max(1e-7, (rr + 0.0021) ** 2 - u * u - v * v)); W3(u + out * 0.80 * sg * k, v + out * (0.60 + 0.45 * k) * (0.55 + 0.45 * (j / 2)), z + out * (0.70 - 0.2 * (j / 2)), o); }, (i, j, _p, _n, A) => { A.c = lashC; A.su = i / (nl - 1); A.sv = j / 2; A.st = 4; A.w.a = lid + o0; A.w.wa = 0.95; A.w.b = B.head; A.w.wb = 0.05; }, { flip: sg < 0 });
      // Ögonglob: uv = riktning i ögats rymd, färg = iris
      const ne = Math.round(22 * q), me = Math.round(13 * q), ir = 1.16; g.m('flat', 0.08, C_EYE); g.grid(ne, me, true, (i, j, o) => { const ph = (j / (me - 1)) * 1.75, a = (i / ne) * TAU, u = Math.sin(ph) * Math.cos(a) * rr, v = Math.sin(ph) * Math.sin(a) * rr, w = Math.cos(ph) * rr + 0.0008 * Math.exp(-((ph / 0.42) ** 2)); W3(u, v, w, o); }, (i, j, _p, n, A) => { const ph = (j / (me - 1)) * 1.75, a = (i / ne) * TAU; A.c = irisC; A.ao = ljus; A.u = Math.sin(ph) * Math.cos(a) * ir; A.v = Math.sin(ph) * Math.sin(a) * ir; if (ph > 1.5) A.u *= 3; A.w.a = B.eyeL + o0; A.w.wa = 1; A.w.wb = 0; A.w.wc = 0; }, { nrm: (_p, n, i, j) => { const ph = (j / (me - 1)) * 1.75, a = (i / ne) * TAU, u = Math.sin(ph) * Math.cos(a), w = Math.cos(ph); n[0] = T[0] * u + N[0] * w; n[1] = Math.sin(ph) * Math.sin(a); n[2] = T[2] * u + N[2] * w; } });
      // Tårkanalen i inre ögonvrån
      { const [u, v] = edge(sg > 0 ? PI : 0, 0.94), z = Math.sqrt(Math.max(1e-7, rr * rr - u * u - v * v)), Pq: V3 = [0, 0, 0]; W3(u, v, z - 0.0004, Pq); g.rigid(wt(B.head, 1), (x) => { x.m({ c: mixc(0xe08a80, this.skin, 0.25), r: 0.25 }); x.sphere(0.0023, 7, { sx: 1.25, sy: 0.8, sz: 0.7 }); }, orient(Pq, N), C_GLOSS); }
      this.bryn(g, sg, q, L.skin > 6 && L.hc < 4 ? mixc(hairC, 0x060405, 0.62) : hairC); /* mörk hy: brynen måste vara mörkare än huden för att synas */ const e0 = g.n; this.ear(g, sg, q, skinAt); this.ears.push([e0, g.n]);
    }

    // ---------- Mun ----------
    const mw = this.mouthW, my = this.mouthY, nt = Math.max(20, Math.round(40 * q)), lk = this.lipK, lipC = L.lip ? LIPS[L.lip]![1] : mixc(this.skin, L.skin > 6 ? 0x8a3a3a : 0xc4524c, L.skin > 6 ? 0.42 : 0.40);
    const up = (t: number) => v2(0.0054, 0.0068, s) * lk * Math.pow(Math.max(0, 1 - t * t), 0.66) * (1 - 0.24 * Math.exp(-((t / 0.13) ** 2)) + 0.10 * Math.exp(-(((Math.abs(t) - 0.28) / 0.15) ** 2))), lo = (t: number) => v2(0.0074, 0.0088, s) * lk * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.5)), 0.66), line = (t: number) => v2(0.0024, 0.0034, s) * t * t - 0.0006 * Math.exp(-((t / 0.26) ** 2)) + 0.0007 * Math.exp(-(((Math.abs(t) - 0.45) / 0.24) ** 2));
    const K = [0, -0.05, 0.30, 0.62, 0.88, 1, 1, 0.45, 0.75, 1], DU = [-0.0075, -0.0004, 0.0030, 0.0040, 0.0027, 0.0013, 0.0011, 0, 0, 0], DL = [-0.0075, -0.0002, 0.0038, 0.0052, 0.0040, 0.0014, 0.0002, 0, 0, 0], nr = K.length;
    g.m('flat', L.lip ? 0.30 : 0.40, C_SKIN); g.grid(nt, nr, true, (i, j, o) => {
      const th = (i / nt) * TAU, t = Math.cos(th), sn = Math.sin(th), U = sn >= 0, x = mw * t, h = U ? up(t) : -lo(t), y0 = my + line(t), xo = 0.0372 * t, yo = my - 0.001 + 0.7 * line(t) + (U ? 0.0186 : 0.0215) * sn, bul = Math.pow(Math.max(0, 1 - t * t), 0.55), k = K[j]!; let X = x, Y = y0 + h * k; if (j === 6) { Y += (U ? 0.0011 : -0.0010) * bul; X *= 1.025; } else if (j > 6) { X = lerp(x * 1.025, xo, k); Y = lerp(y0 + h, yo, k); } const hor = Math.exp(-(((Math.abs(t) - 1) / 0.10) ** 2)); o[0] = hc[0] + X; o[1] = hc[1] + Y; o[2] = hc[2] + this.zAt(X, Y) + (U ? DU : DL)[j]! * (j === 0 ? 1 : bul * (j < 6 ? lk : 1)) - 0.0011 * hor * [1, 1, 1, 1, 1, 1, 0.9, 0.34, 0.08, 0][j]! - (j === nr - 1 ? 0.0006 : 0);
    }, (i, j, p, n, A) => { skinAt(p, A, n); const th = ((i % nt) / nt) * TAU, U = Math.sin(th) >= 0, t = Math.cos(th); if (j <= 5) { A.c = j === 0 ? shade(lipC, 0.30) : j === 1 ? shade(lipC, 0.50) : j === 5 && !L.lip ? mixc(lipC, A.c, 0.5) : U && !L.lip ? shade(lipC, 0.92) : lipC; const hor = smooth(0.84, 1, Math.abs(t)); if (j > 1) A.c = mixc(A.c, this.skin, hor * 0.75); if (L.lip) A.au = A.av = 0; } A.ao = j <= 1 ? 0.45 : j <= 5 ? (U ? 0.9 : 1) : A.ao * (j <= 7 && !U ? 0.86 : 1); const jw = U ? 0 : (1 - smooth(0.6, 1, Math.abs(t)) * 0.8) * (j < 9 ? 1 : 0.9); A.w.a = B.head; A.w.wa = 1 - jw; A.w.b = B.jaw; A.w.wb = jw; A.w.wc = 0; }, { flip: true, nrm: (p, n, _i, j) => { if (j >= 7) { slat(p, N1); const k = [0.75, 1, 1][j - 7]!; for (let a = 0; a < 3; a++) n[a] = lerp(n[a]!, N1[a]!, k); } } });
    // Tänder: en jämn rad med rundade hörn. Munhålan är en mörk ficka som växer inåt från läppens insida, så att kinden aldrig syns inifrån
    const zm = this.zAt(0, my), nT = 8, BR = [0.86, 0.92, 0.94, 1.28], NED = [0.0031, 0.0040, 0.0036, 0.0042], fin = q > 0.7, hb = [0, 1, 2, 3].reduce((x, k) => x + BR[k]!, 0); for (const u of [1, 0]) { let v0 = -0.95; for (let k = 0; k < nT; k++) { const mitt = Math.min(k, nT - 1 - k), br = (0.95 * BR[mitt]!) / hb, a0 = v0, a1 = v0 + br * 0.965; v0 += br; const gold = L.grill === 2 || (L.grill === 1 && u && k === 2), c = gold ? METAL[L.jm]![1] : 0xe8dfd0, r = u ? 0.0225 : 0.0212, yA = my + (u ? -NED[mitt]! : -0.0030), yB = my + (u ? 0.0085 : -0.0100), w = u ? B.head : B.jaw, nx = fin ? 4 : 2; g.m('flat', gold ? 0.22 : 0.24, gold ? C_METAL : C_GLOSS); g.grid(nx, 2, false, (i, j, o) => { const f = fin ? [0, 0.2, 0.8, 1][i]! : i, a = lerp(a0, a1, f); o[0] = hc[0] + Math.sin(a) * r; o[1] = hc[1] + (j ? yB : yA + (fin && (i === 0 || i === 3) ? (u ? 0.0007 : -0.0005) : 0)); o[2] = hc[2] + zm - 0.0045 - r + Math.cos(a) * r; }, (_i, j, _p, _n, A) => { A.c = c; A.ao = [0.50, 0.68, 0.86, 1][mitt]! * (j ? 0.55 : 1); A.w.a = w; A.w.wa = 1; A.w.wb = A.w.wc = 0; }); } }
    const nm = Math.max(10, Math.round(16 * q)); g.m('flat', 0.9, 0); g.grid(nm, 4, true, (i, j, o) => { const th = (i / nm) * TAU, t = Math.cos(th), sn = Math.sin(th), X = mw * [1.03, 1.12, 0.86, 0][j]! * t, Y = my + line(t) * (j ? 0 : 1) + [0.0016, 0.0105, 0.0125, 0][j]! * sn; o[0] = hc[0] + X; o[1] = hc[1] + Y; o[2] = hc[2] + (j === 0 ? this.zAt(X, my) - 0.0068 : zm - [0, 0.0185, 0.0320, 0.0345][j]!); }, (i, j, _p, _n, A) => { const th = ((i % nm) / nm) * TAU, t = Math.cos(th), jw = j === 3 ? 0.4 : Math.sin(th) >= 0 ? 0 : 1 - smooth(0.6, 1, Math.abs(t)) * 0.8; A.c = [0x9a4440, 0x7e302c, 0x541c1a, 0x3a1210][j]!; A.ao = [0.9, 0.8, 0.7, 0.6][j]!; A.w.a = B.head; A.w.wa = 1 - jw; A.w.b = B.jaw; A.w.wb = jw; A.w.wc = 0; }, { flip: false });
    if (fin) g.rigid(wt(B.jaw, 1), (x) => { x.m({ c: 0xc05a56, r: 0.35 }); x.sphere(0.0125, 9, { sx: 1.2, sy: 0.44, sz: 1.1 }); }, new THREE.Matrix4().makeTranslation(hc[0], hc[1] + my - 0.0042, hc[2] + zm - 0.0225), C_GLOSS); // tungan
    this.rng[1] = g.n; this.pierce(g); this.rng[2] = g.n;
  }

  /** Ögonbryn: en låg vall av strån som följer brynbenet. */
  private bryn(g: CG, sg: number, q: number, hairC: number): void {
    const L = this.b.L, hc = this.b.hc, s = this.s; if (L.brow === 5) return; const nb = Math.max(8, Math.round(18 * q)), thick = [0.0046, 0.0029, 0.0066, 0.0049, 0.0046, 0][L.brow]! * (s ? 0.86 : 1.10), arch = L.brow === 3 ? 0.0012 : v2(0.0050, 0.0064, s), y0 = v2(0.0174, 0.0212, s), mitt = (k: number) => y0 + arch * (k < 0.64 ? Math.sin((k / 0.64) * PI * 0.5) : 1 - 0.62 * smooth(0, 1, (k - 0.64) / 0.36)); g.m('hair', 0.75, C_HAIR);
    g.grid(nb, 6, false, (i, j, o) => { const k = i / (nb - 1), x = lerp(0.0105, 0.0535, k), cy = mitt(k); let w = thick * (k < 0.16 ? lerp(0.45, 1, Math.sqrt(k / 0.16)) : lerp(1, 0.16, ((k - 0.16) / 0.84) ** 1.6)); if (L.brow === 4 && sg > 0 && k > 0.62 && k < 0.72) w *= 0.05; const t = (j / 5) * 2 - 1, y = cy + t * w; o[0] = hc[0] + x * sg; o[1] = hc[1] + y; o[2] = hc[2] + this.zAt(x, y) + 0.0011 * (1 - t * t) * (w / thick) - 0.0003; }, (i, j, _p, _n, A) => { const k = i / (nb - 1); A.c = mixc(hairC, 0x1a1210, L.hc >= 10 ? 0.55 : 0.28); const x = k * 0.045, y = (j / 5 - 0.5) * 2 * thick; A.u = (x * 0.42 - y * 0.91) * 4 + 0.3; A.v = (x * 0.91 + y * 0.42) * 4; A.su = j / 5; A.sv = k; A.st = 3; A.w.a = B.brow; A.w.wa = 0.75; A.w.b = B.head; A.w.wb = 0.25; A.w.wc = 0; }, { flip: sg < 0 });
    // Strån ovanpå: uppåt närmast näsan, längs bågen i mitten och nedåt mot tinningen
    const ns = q > 0.8 ? 19 : q > 0.55 ? 12 : 0; for (let b = 0; b < ns; b++) { const k = b / (ns - 1), h = (Math.sin(b * 12.99 + sg) * 43758.5) % 1, hh = Math.abs(h); if (L.brow === 4 && sg > 0 && k > 0.56 && k < 0.72) continue; const x0 = lerp(0.0100, 0.0480, k), cy = mitt(k), v0 = lerp(L.brow === 2 ? 1.25 : 1.05, L.brow === 3 ? 0.02 : -0.22, Math.pow(k, 0.62)) + (hh - 0.5) * 0.30, ln = thick * lerp(1.75, 2.5, smooth(0, 0.5, k)) * lerp(0.85, 1.15, hh), br = thick * lerp(0.62, 0.34, k), yb = cy - thick * lerp(0.62, 0.10, k) + (hh - 0.5) * thick * 0.5, cs = Math.cos(v0), sn = Math.sin(v0), col = shade(mixc(hairC, 0x1a1210, L.hc >= 10 ? 0.5 : 0.24), 0.92 + 0.2 * hh);
      g.grid(2, 4, false, (i, j, o) => { const t = j / 3, w = (i - 0.5) * br * (1 - t * t * 0.9), x = x0 + cs * ln * t - sn * w, y = yb + sn * ln * t - 0.12 * ln * t * t + cs * w; o[0] = hc[0] + x * sg; o[1] = hc[1] + y; o[2] = hc[2] + this.zAt(x, y) + 0.0007 + 0.0007 * Math.sin(t * PI) + 0.0003 * hh; }, (i, j, _p, _n, A) => { A.c = col; A.u = (hh + i * br) * 4; A.v = hh * 3 + (j / 3) * ln * 4; A.su = i; A.sv = j / 3; A.st = 1; A.ao = lerp(0.85, 1, j / 3); A.w.a = B.brow; A.w.wa = 0.75; A.w.b = B.head; A.w.wb = 0.25; A.w.wc = 0; }, { flip: sg < 0, nrm: (_p, n) => { n[0] = 0.4 * sg; n[1] = 0.25; n[2] = 0.88; } }); }
  }

  /** Örats mittpunkt i huvudrymd. */
  earC(sg: number): V3 { const x = this.b.march(0, -0.012, -0.012, 1, 0, 0, 0.12, 0, this.G); return [(x + 0.0035) * sg, -0.012, -0.013]; }
  /** Örat som höjdkarta i sitt eget plan: rullad ytterkant, fåra, åsen innanför, musslan, tragus och en rund snibb. */
  private ear(g: CG, sg: number, q: number, skinAt: (p: V3, A: Att, n: V3) => void): void {
    const hc = this.b.hc, k = (1 + 0.2 * this.f[10]!) * lerp(1, 0.92, this.s), C = this.earC(1), yaw = 0.42, cz = Math.cos(yaw), sz = Math.sin(yaw), cr = Math.cos(0.17), sr = Math.sin(0.17), nu = Math.round(36 * q);
    const P = q > 0.6 ? [0, 0.22, 0.38, 0.49, 0.58, 0.67, 0.75, 0.83, 0.90, 0.96, 1] : [0, 0.30, 0.50, 0.62, 0.76, 0.90, 1], nf = P.length, nv = nf + 3; g.m('flat', 0.5, C_SKIN);
    g.grid(nu, nv, true, (i, j, o) => {
      const deg = (i / nu) * 360, th = deg * (PI / 180), R = kontur(deg), p = j < nf ? P[j]! : [0.985, 0.86, 0.55][j - nf]!, h = j < nf ? orhojd(deg, p) : orhojd(deg, 1) - [2.4, 5.0, 11][j - nf]!, z = Math.cos(th) * R * p * 0.001, y = Math.sin(th) * R * p * 0.001, X = h * 0.001 * k, Y = (y * cr + z * sr) * k, Z = (z * cr - y * sr) * k;
      o[0] = hc[0] + (C[0] + 0.0010 + X * cz - Z * sz) * sg; o[1] = hc[1] + C[1] + Y; o[2] = hc[2] + C[2] + Z * cz + X * sz;
    }, (i, j, p, n, A) => { skinAt(p, A, n); const deg = (i / nu) * 360, ro = j < nf ? P[j]! : 1.2; A.c = mixc(this.skin, 0xcc4e3c, 0.08 + 0.12 * smooth(0.6, 1, ro)); A.ao = j >= nf ? [0.85, 0.6, 0.45][j - nf]! : 1 - 0.50 * Math.exp(-((ro / 0.36) ** 2)) - 0.24 * Math.exp(-(((ro - 0.745) / 0.07) ** 2)) * smooth(12, 48, deg) * smooth(255, 205, deg); A.au = A.av = 0; A.w.a = B.head; A.w.wa = 1; A.w.wb = A.w.wc = 0; }, { flip: sg < 0 });
  }
  /** Piercingar och örhängen. */
  private pierce(g: CG): void {
    const L = this.b.L, hc = this.b.hc, mc = METAL[L.jm]![1], W = wt(B.head, 1); const at = (x: number, y: number, dz = 0): V3 => [hc[0] + x, hc[1] + y, hc[2] + this.zAt(x, y) + dz]; const M = (p: V3, n: V3 = [0, 0, 1]) => orient(p, n); const mt = { c: mc, m: true, r: 0.22 };
    const al = this.P.ala!, p = L.pierce, bot = this.P.bas![0]!; if (p === 1 || p === 5) g.rigid(W, (q) => { q.m(mt); q.push().ry(0.9); torus(q, 0.0048, 0.0008); q.pop(); }, M([hc[0] + al[0]! + al[3]! * 0.86, hc[1] + al[1]! - 0.0015, hc[2] + al[2]! + 0.0042]), C_METAL); if (p === 2 || p === 5) g.rigid(W, (q) => { q.m(mt); torus(q, 0.0052, 0.0009); }, M([hc[0], hc[1] + bot - 0.0012, hc[2] + this.P.tip![1]! - 0.0160]), C_METAL); if (p === 3 || p === 5) for (const d of [0, 0.009]) g.rigid(W, (q) => { q.m(mt); q.sphere(0.0016, 7); }, M(at(-0.0465, v2(0.0200, 0.0235, this.s) + d, 0.001)), C_METAL); if (p === 4 || p === 5) g.rigid(wt(B.jaw, 1), (q) => { q.m(mt); q.sphere(0.0017, 7); }, M(at(0, this.mouthY - 0.0165, 0.0005)), C_METAL);
    if (!L.ear) return; for (const sg of [1, -1]) { const C = this.earC(1), k = (1 + 0.2 * this.f[10]!) * lerp(1, 0.92, this.s); const lobe: V3 = [hc[0] + (C[0] + 0.0058) * sg, hc[1] + C[1] - 0.0205 * k, hc[2] + C[2] + 0.0034]; const e = L.ear; const O = orient(lobe, [sg, 0, 0.35]);
      if (e === 1 || e === 6 || e === 4) g.rigid(W, (q) => { q.m(e === 1 ? { c: 0xeaf4ff, r: 0.05, m: true } : mt); q.sphere(0.0026, 8); }, O, C_METAL); if (e === 6) for (let i = 1; i < 4; i++) g.rigid(W, (q) => { q.m(mt); q.sphere(0.0018, 6); }, orient([lobe[0] + sg * (0.0034 + i * 0.0015), lobe[1] + 0.012 * i, lobe[2] - 0.012 - i * 0.0022], [sg, 0, -0.5]), C_METAL); if (e === 2 || e === 3) { const r = e === 2 ? 0.0065 : 0.0190; g.rigid(W, (q) => { q.m(mt); q.t(0, -r, 0).ry(Math.PI / 2 + 0.5 * sg); torus(q, r, e === 2 ? 0.0012 : 0.0016, 20); }, orient(lobe, [0, 0, 1]), C_METAL); } if (e === 4) g.rigid(W, (q) => { q.m(mt); q.box(0.0022, 0.022, 0.0016, 0.0004, { y: -0.026 }); q.box(0.011, 0.0022, 0.0016, 0.0004, { y: -0.013 }); q.cyl(0.0004, 0.0004, 0.006, 5, { y: -0.005 }); }, O, C_METAL); if (e === 5) g.rigid(W, (q) => { q.m({ c: 0x1c1c20, r: 0.35 }); q.rx(Math.PI / 2); q.cyl(0.0052, 0.0052, 0.005, 14, { y: -0.0025, bev: 0.001 }); q.m(mt); q.cyl(0.0040, 0.0040, 0.0056, 12, { y: -0.0028 }); }, O, 0);
    }
  }
}
/** Örats ytterkontur: [grader, mm från mitten]. 0 = framåt, 90 = uppåt. */
const ORA: [number, number][] = [[0, 10.5], [28, 15], [52, 23], [75, 28.6], [95, 30.6], [120, 30], [145, 26.6], [170, 22.6], [198, 19.8], [222, 19.8], [243, 22.4], [262, 25.2], [280, 25.2], [298, 21.6], [318, 16], [340, 12], [360, 10.5]];
function kontur(d: number): number { const n = ORA.length - 1; let i = 0; while (i < n - 1 && d >= ORA[i + 1]![0]) i++; const a = ORA[i]!, b = ORA[i + 1]!, p = i ? ORA[i - 1]! : [ORA[n - 1]![0] - 360, ORA[n - 1]![1]], q = i + 2 <= n ? ORA[i + 2]! : [ORA[1]![0] + 360, ORA[1]![1]], h = b[0] - a[0], t = (d - a[0]) / h, m = ((b[1] - p[1]!) / (b[0] - p[0]!)) * h, k = ((q[1]! - a[1]) / (q[0]! - a[0])) * h, t2 = t * t, t3 = t2 * t; return a[1] * (2 * t3 - 3 * t2 + 1) + m * (t3 - 2 * t2 + t) + b[1] * (3 * t2 - 2 * t3) + k * (t3 - t2); }
/** Örats höjd ut från sitt plan i mm. d = grader, p = andel av konturen. */
function orhojd(d: number, p: number): number {
  const g = (x: number, w: number) => Math.exp(-((x / w) ** 2)), win = (a: number, b: number, c: number, e: number) => smooth(a, b, d) * smooth(e, c, d), hel = win(14, 50, 205, 252), as = win(62, 95, 225, 262), tr = d > 180 ? d - 352 : d + 8;
  let h = -6.4 * g(p, 0.42) + 1.0 * smooth(0.3, 0.7, p); h += 3.4 * hel * g(p - 0.90, 0.085) - 1.3 * hel * g(p - 0.745, 0.065) + 2.6 * as * g(p - 0.57, 0.10); h += 3.6 * g(tr, 20) * g(p - 0.62, 0.20) + 2.0 * g(d - 292, 18) * g(p - 0.46, 0.13) + 1.4 * win(232, 256, 286, 312) * smooth(0.45, 0.7, p);
  return h - 3.0 * Math.max(0, (p - 0.92) / 0.08) ** 2 - Math.max(smooth(38, 10, d), smooth(312, 342, d)) * 5 * smooth(0.68, 1, p);
}
/** Avstånd och vikt för skuggningen i veck. */
const DJUP: [number, number][] = [[0.0045, 0.16], [0.010, 0.30], [0.022, 0.34]];
const v2 = (a: number, b: number, s: number): number => lerp(a, b, s);
export function torus(g: import('../render/geo.ts').Geo, R: number, r: number, n = 14, k = 6): void { const P: number[][] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; P.push([Math.cos(a) * R, Math.sin(a) * R, 0]); } g.tube(P, r, k, true); }
