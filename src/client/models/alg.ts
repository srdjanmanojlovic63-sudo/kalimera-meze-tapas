/** Älgen: en kropp av tvärsnitt längs ryggraden, puckel, mule, skägg, skovelhorn och ljusa ben med klövar. */
import * as THREE from 'three';
import { Geo, mixc, shade } from '../render/geo.ts';
import { TAU, yta } from '../render/form.ts';
import { clamp } from '../../shared/math.ts';

/** Ett tvärsnitt: mitten [y, z], lutning (radianer, 0 = lodrätt snitt), halva bredden, mått uppåt och nedåt. */
type Snitt = [y: number, z: number, t: number, rx: number, up: number, ned: number];
/** Mjuk kurva genom raderna. t = 0..1. */
function mellan<T extends readonly number[]>(S: readonly T[], t: number): number[] { const n = S.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = S[Math.max(0, i - 1)]!, b = S[i]!, c = S[i + 1]!, d = S[Math.min(n, i + 2)]!, k2 = k * k, k3 = k2 * k; return b.map((_, e) => 0.5 * (2 * b[e]! + (c[e]! - a[e]!) * k + (2 * a[e]! - 5 * b[e]! + 4 * c[e]! - d[e]!) * k2 + (3 * b[e]! - a[e]! - 3 * c[e]! + d[e]!) * k3)); }
/** Rundad form genom snitten, framifrån och bakåt. u = 0 är ovansidan. platt > 1 ger rakare sidor. */
function form(g: Geo, S: readonly Snitt[], nu: number, nv: number, o: { col?: (u: number, v: number) => number; ao?: (u: number, v: number) => number; platt?: number; x?: number } = {}): void {
  const p = 1 / (o.platt ?? 1); yta(g, nu, nv, (u, v) => { const [y, z, t, rx, up, ned] = mellan(S, v) as Snitt, a = u * TAU, s = Math.sin(a), c = Math.cos(a), x = Math.sign(s) * Math.abs(s) ** p * Math.max(0, rx), q = Math.sign(c) * Math.abs(c) ** p * Math.max(0, c > 0 ? up : ned); return [(o.x ?? 0) + x, y + q * Math.cos(t), z + q * Math.sin(t)]; }, { wrap: true, col: o.col, ao: o.ao });
}
const PALS = 0x574436, MORK = 0x2e2621, LJUS = 0xa99a88, HORN = 0x9d8463;

export function algGeo(del: 'body' | 'head' | 'legF' | 'shinF' | 'legB' | 'shinB'): THREE.BufferGeometry {
  const g = new Geo(), pals = (c: number, uv = 1) => g.m({ c, l: 'pals', r: 1, uv }); /* uv -1 vänder hårens riktning */
  if (del === 'body') {
    pals(PALS); form(g, [[1.95, 1.46, 0.5, 0.11, 0.1, 0.16], [1.885, 1.3, 0.5, 0.175, 0.17, 0.29], [1.76, 1.06, 0.42, 0.215, 0.25, 0.38], [1.65, 0.82, 0.22, 0.26, 0.38, 0.41], [1.56, 0.58, 0.06, 0.31, 0.545, 0.42], [1.51, 0.33, 0, 0.34, 0.54, 0.42], [1.47, 0.04, 0, 0.355, 0.44, 0.4], [1.46, -0.3, 0, 0.35, 0.365, 0.355], [1.48, -0.62, 0, 0.33, 0.325, 0.31], [1.48, -0.88, 0, 0.28, 0.27, 0.29], [1.46, -1.05, 0, 0.18, 0.18, 0.21], [1.46, -1.12, 0, 0.002, 0.002, 0.002]], 28, 40,
      { platt: 1.12, col: (u, v) => { const c = Math.cos(u * TAU); return mixc(mixc(PALS, MORK, clamp(-c * 0.9 - 0.1, 0, 0.6)), 0x786250, clamp(c * 1.4 - 0.7, 0, 0.5) * clamp(1.5 - Math.abs(v - 0.42) * 2.6, 0, 1) * clamp(4.5 - c * 4.6, 0, 1)); } /* mörk rygglinje, ljusare flanker på puckeln */, ao: (u) => 1 - 0.35 * clamp(-Math.cos(u * TAU), 0, 1) });
    // Kort svans
    pals(MORK, -1); g.push().t(0, 1.6, -1.05).rx(0.25); g.sphere(0.07, 10, { y: -0.07, sx: 0.85, sy: 1.8, sz: 0.6 }); g.pop();
  } else if (del === 'head') {
    pals(PALS); form(g, [[-0.375, 0.685, 0.7, 0.002, 0.002, 0.002], [-0.365, 0.665, 0.7, 0.095, 0.075, 0.095], [-0.335, 0.605, 0.66, 0.138, 0.122, 0.165], [-0.28, 0.505, 0.55, 0.136, 0.118, 0.16], [-0.205, 0.38, 0.46, 0.108, 0.1, 0.13], [-0.125, 0.25, 0.42, 0.112, 0.108, 0.14], [-0.045, 0.12, 0.4, 0.142, 0.126, 0.165], [0.01, -0.01, 0.4, 0.145, 0.118, 0.19], [0.01, -0.14, 0.45, 0.13, 0.1, 0.19], [-0.02, -0.27, 0.5, 0.07, 0.05, 0.12]], 24, 32,
      { platt: 1.12, col: (u, v) => { const mule = clamp(1 - v * 4.4, 0, 1), c = Math.cos(u * TAU); return mixc(mixc(PALS, 0x84735f, clamp(1.05 - Math.abs(v - 0.34) * 3.4, 0, 0.7)), 0x3f342d, Math.max(mule * 0.85, clamp(-c, 0, 1) * 0.3)); }, ao: (u) => 1 - 0.3 * clamp(-Math.cos(u * TAU), 0, 1) });
    // Skägget under hakan
    pals(shade(MORK, 1.15), -1); form(g, [[-0.14, 0.13, 1.57, 0.035, 0.08, 0.08], [-0.25, 0.12, 1.57, 0.055, 0.1, 0.09], [-0.37, 0.1, 1.57, 0.05, 0.08, 0.075], [-0.48, 0.07, 1.57, 0.032, 0.05, 0.045], [-0.57, 0.05, 1.57, 0.002, 0.002, 0.002]].reverse() as Snitt[], 12, 10);
    for (const s of [-1, 1]) {
      // Näsborre, öga med lock, öra
      g.m({ c: 0x0f0b09, r: 0.5 }); g.push().t(s * 0.092, -0.3, 0.69).ry(s * 0.75).rx(0.35); g.sphere(0.03, 9, { sx: 0.65, sy: 1.25, sz: 0.45 }); g.pop(); g.m({ c: 0x0b0806, r: 0.06 }); g.sphere(0.03, 12, { x: s * 0.124, y: 0.008, z: 0.135 }); pals(shade(PALS, 0.75)); g.push().t(s * 0.124, 0.036, 0.13).rz(-s * 0.45).rx(0.25); g.sphere(0.041, 10, { sx: 0.72, sy: 0.36, sz: 1.25 }); g.pop();
      g.push().t(s * 0.1, 0.1, -0.075).rz(-s * 1.12).ry(s * 0.5); const ora = (d: number, c: number) => { pals(c); yta(g, 8, 9, (u, v) => { const w = 0.062 * Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07) ** 0.8) + 0.006, a = (u - 0.5) * 2; return d > 0 ? [a * w, v * 0.27, 0.03 * a * a - 0.012] : [-a * w, v * 0.27, 0.03 * a * a - 0.02]; }); }; ora(1, 0xa58c76); ora(-1, shade(PALS, 0.85)); g.pop();
      // Skovelhorn: en kort stång och en kupad skovel med taggar i ytterkanten. Ytan går ut på ovansidan och tillbaka på undersidan
      g.m({ c: shade(HORN, 0.62), l: 'plaster', r: 0.75 }); g.tube([[s * 0.06, 0.12, -0.03], [s * 0.15, 0.17, -0.05], [s * 0.25, 0.19, -0.06], [s * 0.33, 0.22, -0.05]], 0.03, 9, false, 0.036); g.sphere(0.042, 9, { x: s * 0.07, y: 0.125, z: -0.035, sy: 0.8 });
      const tagg = [0.4, 0.43, 0.5, 0.46, 0.51, 0.44, 0.41], N = tagg.length; g.m({ c: HORN, l: 'plaster', r: 0.7 }); yta(g, N * 8, 14, (u0, v) => { const u = s > 0 ? u0 : 1 - u0, f = u * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, topp = Math.max(0, 1 - Math.abs(k - 0.5) * 2.9), R0 = 0.28 + 0.07 * Math.sin(u * Math.PI), R = R0 + (tagg[i]! - 0.27) * topp ** 0.62 * 0.72, q = 1 - Math.abs(2 * v - 1), r = q * R, a = -1.45 + u * 2.95, under = v < 0.5 ? 1 : -1, tj = 0.02 * Math.sqrt(Math.max(0, 1 - q * q)) * (1 - 0.35 * q); return [s * (0.27 + Math.cos(a) * r * 1.05), 0.2 + 0.95 * r * r + 0.22 * Math.max(0, Math.cos(a)) * r + under * tj, -0.05 + Math.sin(a) * r * 1.05]; }, { col: (_, v) => mixc(shade(HORN, 0.72), 0xcfbc9c, clamp((1 - Math.abs(2 * v - 1)) * 1.6 - 0.75, 0, 1)) });
    }
  } else if (del === 'legF') {
    pals(PALS, -1); form(g, [[0.34, 0.02, 1.57, 0.03, 0.05, 0.05], [0.24, 0.02, 1.57, 0.105, 0.13, 0.15], [0.08, 0.01, 1.57, 0.143, 0.175, 0.2], [-0.09, 0.0, 1.57, 0.138, 0.165, 0.185], [-0.26, 0.0, 1.57, 0.105, 0.12, 0.14], [-0.45, 0.0, 1.57, 0.072, 0.082, 0.088], [-0.62, 0.0, 1.57, 0.057, 0.062, 0.064], [-0.72, 0.005, 1.57, 0.06, 0.066, 0.06], [-0.76, 0.005, 1.57, 0.04, 0.05, 0.045]].reverse() as Snitt[], 14, 16, { col: (_, v) => mixc(0x7f6f60, PALS, clamp(v * 2 - 0.3, 0, 1)) });
  } else if (del === 'legB') {
    pals(PALS, -1); form(g, [[0.36, 0.02, 1.57, 0.03, 0.06, 0.06], [0.25, 0.03, 1.57, 0.1, 0.17, 0.19], [0.08, 0.05, 1.57, 0.143, 0.215, 0.25], [-0.09, 0.06, 1.57, 0.142, 0.2, 0.235], [-0.27, 0.07, 1.57, 0.112, 0.14, 0.18], [-0.45, 0.03, 1.57, 0.075, 0.085, 0.11], [-0.61, -0.03, 1.57, 0.054, 0.056, 0.072], [-0.71, -0.045, 1.57, 0.052, 0.056, 0.064], [-0.76, -0.04, 1.57, 0.035, 0.045, 0.045]].reverse() as Snitt[], 14, 16, { col: (_, v) => mixc(0x7f6f60, PALS, clamp(v * 2 - 0.3, 0, 1)) });
  } else { const z = del === 'shinB' ? -0.04 : 0.005;
    pals(LJUS, -1); form(g, [[0.03, z, 1.57, 0.035, 0.04, 0.04], [-0.02, z, 1.57, 0.054, 0.058, 0.054], [-0.12, z, 1.57, 0.044, 0.046, 0.046], [-0.32, z * 0.6, 1.57, 0.036, 0.038, 0.04], [-0.5, z * 0.3, 1.57, 0.037, 0.04, 0.042], [-0.585, 0.004, 1.57, 0.048, 0.052, 0.052], [-0.64, 0.02, 1.57, 0.045, 0.054, 0.048], [-0.655, 0.02, 1.57, 0.03, 0.04, 0.035]].reverse() as Snitt[], 12, 15, { col: (_, v) => mixc(0xb3a48f, 0x7f6f60, clamp(v * 1.7 - 0.75, 0, 1)) });
    for (const s of [-1, 1]) { g.m({ c: 0x1c1612, r: 0.45 }); g.push().t(s * 0.026, -0.7, 0.028).ry(s * 0.1); g.lathe([[0.034, 0], [0.036, 0.02], [0.028, 0.07], [0.001, 0.085]], 10); g.sphere(0.024, 8, { y: 0.02, z: 0.032, sy: 0.8, sz: 1.3 }); g.pop(); }
  }
  return g.build();
}
