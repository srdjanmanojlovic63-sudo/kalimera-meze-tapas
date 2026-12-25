/** Bondgårdens djur: ko och får med mjuka kroppar av tvärsnitt, päls och ull. Formerna används också av älgen. Nosen mot +z. */
import { type Geo, mixc, shade } from '../render/geo.ts';
import { TAU, yta } from '../render/form.ts';
import { clamp } from '../../shared/math.ts';
import { hash2, noise3 } from '../../shared/rng.ts';

/** Ett tvärsnitt: mitten [y, z], lutning (radianer, 0 = lodrätt snitt), halva bredden, mått uppåt och nedåt. */
export type Snitt = [y: number, z: number, t: number, rx: number, up: number, ned: number];
type Punkt = [x: number, y: number, z: number];
/** Mjuk kurva genom raderna. t = 0..1. */
export function mellan<T extends readonly number[]>(S: readonly T[], t: number): number[] { const n = S.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = S[Math.max(0, i - 1)]!, b = S[i]!, c = S[i + 1]!, d = S[Math.min(n, i + 2)]!, k2 = k * k, k3 = k2 * k; return b.map((_, e) => 0.5 * (2 * b[e]! + (c[e]! - a[e]!) * k + (2 * a[e]! - 5 * b[e]! + 4 * c[e]! - d[e]!) * k2 + (3 * b[e]! - a[e]! - 3 * c[e]! + d[e]!) * k3)); }
/** Rundad form genom snitten, framifrån och bakåt. u = 0 är ovansidan. platt > 1 ger rakare sidor. ull = [cellstorlek, höjd] ger rundade tofsar. */
export function form(g: Geo, S: readonly Snitt[], nu: number, nv: number, o: { col?: (u: number, v: number, p: Punkt) => number; ao?: (u: number, v: number, p: Punkt) => number; platt?: number; x?: number; ull?: [number, number] } = {}): void {
  const p = 1 / (o.platt ?? 1), punkt = (u: number, v: number): Punkt => { const [y, z, t, rx, up, ned] = mellan(S, v) as Snitt, a = u * TAU, s = Math.sin(a), c = Math.cos(a), x = Math.sign(s) * Math.abs(s) ** p * Math.max(0, rx), q = Math.sign(c) * Math.abs(c) ** p * Math.max(0, c > 0 ? up : ned); const P: Punkt = [(o.x ?? 0) + x, y + q * Math.cos(t), z + q * Math.sin(t)]; if (o.ull) { const l = Math.sqrt(x * x + q * q) || 1, k = tofs(P[0], P[1], P[2], o.ull[0]) * o.ull[1] * Math.min(1, l / 0.09) /* spetsarna förblir slutna */; P[0] += (x / l) * k; P[1] += (q / l) * Math.cos(t) * k; P[2] += (q / l) * Math.sin(t) * k; } return P; };
  yta(g, nu, nv, punkt, { wrap: true, col: o.col && ((u, v) => o.col!(u, v, punkt(u, v))), ao: o.ao && ((u, v) => o.ao!(u, v, punkt(u, v))) });
}
/** Rundade knoppar: 1 mitt i en tofs, 0 i skåran mellan två. */
export function tofs(x: number, y: number, z: number, s: number): number { const X = x / s, Y = y / s, Z = z / s, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const p = i + a, q = j + b, r = k + c, dx = p + 0.2 + 0.6 * hash2(p + r * 57, q, 3) - X, dy = q + 0.2 + 0.6 * hash2(p + r * 57, q, 5) - Y, dz = r + 0.2 + 0.6 * hash2(p + r * 57, q, 7) - Z; m = Math.min(m, dx * dx + dy * dy + dz * dz); } return Math.sqrt(Math.max(0, 1 - m * 1.05)); }
const steg = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Öra som ett kupat blad längs +y, inre färg framåt. */
export function ora(g: Geo, l: number, w: number, c: number, inre: number, lager = 'pals' as 'pals' | 'krull'): void { for (const d of [1, -1]) { g.m({ c: d > 0 ? inre : c, l: lager, r: 1 }); yta(g, 8, 8, (u, v) => { const q = w * Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07) ** 0.8) + w * 0.1, a = (u - 0.5) * 2; return [d * a * q, v * l, w * 0.5 * a * a - (d > 0 ? 0.2 : 0.33) * w]; }); } }

/** Fläckig päls: c grundfärg, w fläckfärg, mangd 0..1 hur mycket av kroppen som är fläck. */
const flack = (c: number, w: number, fro: number, mangd: number) => (x: number, y: number, z: number): number => mixc(c, w, steg(-0.035, 0.035, noise3(x * 1.9 + fro, y * 1.9 + fro * 0.7, z * 1.5 - fro) - (1 - mangd) + clamp(0.95 - y, 0, 0.5) * 0.55));

export function ko(g: Geo, c: number, w: number, fro: number, mangd: number): void {
  const pals = (k: number, uv = 1) => g.m({ c: k, l: 'pals', r: 1, uv }), F = flack(c, w, fro, mangd);
  pals(c); form(g, [[1.06, 0.93, 0.3, 0.002, 0.002, 0.002], [1.07, 0.915, 0.3, 0.12, 0.13, 0.2], [1.09, 0.83, 0.3, 0.19, 0.2, 0.33], [1.09, 0.68, 0.2, 0.25, 0.265, 0.41], [1.07, 0.46, 0.06, 0.315, 0.315, 0.42], [1.05, 0.16, 0, 0.35, 0.31, 0.4], [1.04, -0.16, 0, 0.36, 0.315, 0.4], [1.06, -0.46, 0, 0.345, 0.32, 0.345], [1.08, -0.7, 0, 0.315, 0.3, 0.31], [1.07, -0.86, 0, 0.22, 0.235, 0.28], [1.04, -0.95, 0, 0.002, 0.002, 0.002]], 28, 34, { platt: 1.28, col: (_, __, p) => F(p[0], p[1], p[2]), ao: (u) => 1 - 0.36 * clamp(-Math.cos(u * TAU), 0, 1) });
  g.m({ c: 0xe3a493, r: 0.7 }); g.sphere(0.165, 12, { y: 0.7, z: -0.44, sx: 1.05, sy: 0.78, sz: 1.1 }); for (const s of [-1, 1]) for (const z of [-0.36, -0.5]) g.cyl(0.021, 0.015, 0.075, 7, { x: s * 0.075, y: 0.53, z });
  pals(shade(F(0, 1.3, -0.9), 0.9), -1); g.tube([[0, 1.31, -0.84], [0, 1.24, -0.95], [0, 1, -0.985], [0, 0.72, -0.965]], 0.028, 7, false, 0.016); pals(w, -1); form(g, [[0.76, -0.965, 1.57, 0.018, 0.018, 0.018], [0.66, -0.965, 1.57, 0.045, 0.045, 0.045], [0.54, -0.96, 1.57, 0.035, 0.035, 0.035], [0.47, -0.955, 1.57, 0.002, 0.002, 0.002]].reverse() as Snitt[], 8, 8);
}
export function koHuvud(g: Geo, c: number, w: number, fro: number, mangd: number, blas: number): void {
  const F = flack(c, w, fro, mangd), S: Snitt[] = [[-0.06, 0.93, 0.62, 0.002, 0.002, 0.002], [-0.055, 0.915, 0.62, 0.088, 0.062, 0.085], [-0.035, 0.87, 0.62, 0.122, 0.092, 0.122], [0.01, 0.78, 0.6, 0.114, 0.094, 0.125], [0.07, 0.66, 0.56, 0.102, 0.092, 0.135], [0.135, 0.53, 0.52, 0.13, 0.1, 0.175], [0.185, 0.4, 0.5, 0.146, 0.1, 0.2], [0.19, 0.27, 0.55, 0.128, 0.098, 0.2], [0.13, 0.12, 0.66, 0.122, 0.12, 0.215], [0.04, -0.06, 0.66, 0.145, 0.165, 0.27], [-0.05, -0.24, 0.6, 0.18, 0.2, 0.34], [-0.08, -0.36, 0.6, 0.1, 0.12, 0.2]];
  g.m({ c, l: 'pals', r: 1 }); form(g, S, 24, 32, { platt: 1.18, col: (u, v, p) => { const top = Math.cos(u * TAU), mule = steg(0.27, 0.15, v), b = steg(0.55, 0.8, top) * steg(0.15, 0.24, v) * steg(0.68, 0.54, v); return mixc(mixc(v > 0.6 ? F(p[0], p[1] + 1.18, p[2] + 0.82) : c, w, b * blas), 0xdba596, mule); }, ao: (u) => 1 - 0.3 * clamp(-Math.cos(u * TAU), 0, 1) });
  for (const s of [-1, 1]) {
    g.m({ c: 0x5a332d, r: 0.5 }); g.push().t(s * 0.066, 0.0, 0.93).ry(s * 0.35).rx(0.5); g.sphere(0.026, 9, { sx: 1, sy: 0.8, sz: 0.5 }); g.pop(); g.m({ c: 0x0c0806, r: 0.06 }); g.sphere(0.034, 12, { x: s * 0.129, y: 0.205, z: 0.47 }); g.m({ c: shade(c, 0.72), l: 'pals', r: 1 }); g.push().t(s * 0.131, 0.236, 0.462).rz(-s * 0.45).rx(0.35); g.sphere(0.045, 10, { sx: 0.7, sy: 0.36, sz: 1.2 }); g.pop();
    g.push().t(s * 0.12, 0.225, 0.29).rz(-s * 1.62).ry(s * 0.35); ora(g, 0.23, 0.066, shade(c, 0.86), 0xc89484); g.pop();
    g.m({ c: 0xe6dabd, r: 0.5 }); g.tube([[s * 0.07, 0.265, 0.27], [s * 0.145, 0.305, 0.27], [s * 0.195, 0.35, 0.29], [s * 0.2, 0.41, 0.32]], 0.034, 9, false, 0.008);
  }
  /* lugg mellan hornen */ g.m({ c: shade(mixc(c, w, blas * 0.5), 0.92), l: 'pals', r: 1 }); g.push().t(0, 0.285, 0.31).rx(0.75); g.sphere(0.075, 9, { sx: 1.05, sy: 0.5, sz: 1.25 }); g.pop();
}
export const koBen = (c: number, w: number, strumpa: number) => (g: Geo): void => {
  g.m({ c, l: 'pals', r: 1, uv: -1 }); form(g, [[0.2, 0.01, 1.57, 0.03, 0.05, 0.05], [0.12, 0.01, 1.57, 0.1, 0.13, 0.13], [-0.04, 0.01, 1.57, 0.118, 0.145, 0.15], [-0.2, 0, 1.57, 0.088, 0.1, 0.11], [-0.33, 0, 1.57, 0.062, 0.07, 0.07], [-0.4, 0.004, 1.57, 0.064, 0.074, 0.064], [-0.5, 0, 1.57, 0.044, 0.048, 0.05], [-0.62, 0, 1.57, 0.043, 0.048, 0.05], [-0.68, 0.006, 1.57, 0.056, 0.062, 0.058], [-0.725, 0.014, 1.57, 0.05, 0.062, 0.052], [-0.74, 0.014, 1.57, 0.03, 0.04, 0.03]].reverse() as Snitt[], 12, 18, { col: (_, v) => mixc(w, c, steg(strumpa - 0.06, strumpa + 0.06, v)) });
  for (const s of [-1, 1]) { g.m({ c: 0x2b221c, r: 0.45 }); g.push().t(s * 0.027, -0.79, 0.016); g.lathe([[0.036, 0], [0.038, 0.02], [0.031, 0.06], [0.001, 0.075]], 10); g.sphere(0.026, 8, { y: 0.02, z: 0.03, sy: 0.75, sz: 1.25 }); g.pop(); }
};

export function far(g: Geo, ull: number): void {
  const U = (uv = 1) => g.m({ c: ull, l: 'krull', r: 1, uv }), O = { ull: [0.135, 0.085] as [number, number], platt: 1.08, col: (_: number, __: number, p: Punkt) => shade(ull, 0.5 + 0.54 * tofs(p[0], p[1], p[2], 0.135)), ao: (u: number) => 1 - 0.34 * clamp(-Math.cos(u * TAU), 0, 1) };
  U(); form(g, [[0.73, 0.5, 0.1, 0.002, 0.002, 0.002], [0.73, 0.475, 0.1, 0.14, 0.15, 0.17], [0.715, 0.38, 0.05, 0.235, 0.235, 0.26], [0.7, 0.18, 0, 0.29, 0.275, 0.285], [0.695, -0.05, 0, 0.305, 0.275, 0.285], [0.7, -0.28, 0, 0.285, 0.265, 0.265], [0.705, -0.43, 0, 0.205, 0.21, 0.22], [0.7, -0.51, 0, 0.09, 0.1, 0.11], [0.7, -0.525, 0, 0.002, 0.002, 0.002]].map(([y, z, t, a, b, c]) => [y, z, t, a! * 0.9, b! * 0.88, c! * 0.88]) as Snitt[], 57, 51, O);
  U(); form(g, [[0.84, -0.47, 1.35, 0.002, 0.002, 0.002], [0.82, -0.485, 1.4, 0.05, 0.05, 0.05], [0.72, -0.53, 1.5, 0.06, 0.055, 0.05], [0.62, -0.535, 1.57, 0.04, 0.04, 0.04], [0.57, -0.53, 1.57, 0.002, 0.002, 0.002]].reverse() as Snitt[], 10, 10, { ull: [0.07, 0.02] });
}
export function farHuvud(g: Geo, ull: number, nos: number): void {
  g.m({ c: nos, l: 'pals', r: 1 }); form(g, [[-0.015, 0.52, 0.55, 0.002, 0.002, 0.002], [-0.012, 0.51, 0.55, 0.042, 0.036, 0.042], [0.003, 0.475, 0.55, 0.062, 0.052, 0.066], [0.045, 0.39, 0.5, 0.064, 0.058, 0.08], [0.085, 0.31, 0.48, 0.084, 0.07, 0.105], [0.11, 0.21, 0.5, 0.086, 0.07, 0.115], [0.09, 0.1, 0.6, 0.07, 0.06, 0.1]], 20, 22, { platt: 1.12, col: (_, v) => mixc(shade(nos, 0.62), nos, steg(0.1, 0.3, v)), ao: (u) => 1 - 0.3 * clamp(-Math.cos(u * TAU), 0, 1) });
  const O = { ull: [0.12, 0.05] as [number, number], col: (_: number, __: number, p: Punkt) => shade(ull, 0.62 + 0.42 * tofs(p[0], p[1], p[2], 0.12)), ao: (u: number) => 1 - 0.3 * clamp(-Math.cos(u * TAU), 0, 1) };
  g.m({ c: ull, l: 'krull', r: 1 }); form(g, [[0.09, 0.215, 0.5, 0.002, 0.002, 0.002], [0.09, 0.2, 0.5, 0.06, 0.05, 0.09], [0.08, 0.14, 0.5, 0.1, 0.09, 0.14], [0.03, 0.03, 0.6, 0.125, 0.135, 0.17], [-0.05, -0.1, 0.6, 0.16, 0.16, 0.2], [-0.1, -0.2, 0.6, 0.1, 0.1, 0.12], [-0.11, -0.25, 0.6, 0.002, 0.002, 0.002]], 24, 20, O); g.m({ c: ull, l: 'krull', r: 1 }); form(g, [[0.15, 0.315, 0.6, 0.002, 0.002, 0.002], [0.155, 0.3, 0.6, 0.035, 0.022, 0.03], [0.165, 0.24, 0.5, 0.062, 0.03, 0.05], [0.15, 0.15, 0.4, 0.07, 0.04, 0.07], [0.1, 0.07, 0.4, 0.05, 0.03, 0.05], [0.09, 0.03, 0.4, 0.002, 0.002, 0.002]], 18, 16, O);
  for (const s of [-1, 1]) { g.m({ c: 0x6e5426, r: 0.1 }); g.sphere(0.021, 11, { x: s * 0.079, y: 0.118, z: 0.33 }); g.m({ c: 0x0a0706, r: 0.08 }); g.sphere(0.0125, 9, { x: s * 0.0898, y: 0.118, z: 0.333, sx: 0.8, sy: 0.75, sz: 1.3 }); g.m({ c: shade(nos, 0.8), l: 'pals', r: 1 }); g.push().t(s * 0.083, 0.137, 0.325).rz(-s * 0.45).rx(0.3); g.sphere(0.028, 9, { sx: 0.7, sy: 0.34, sz: 1.2 }); g.pop(); g.m({ c: 0x120d0b, r: 0.5 }); g.push().t(s * 0.03, 0.013, 0.522).ry(s * 0.5).rz(s * 0.5); g.sphere(0.012, 7, { sx: 0.55, sy: 1.2, sz: 0.5 }); g.pop(); g.push().t(s * 0.075, 0.12, 0.225).rz(-s * 1.95).ry(s * 0.5); ora(g, 0.15, 0.042, nos, mixc(nos, 0xc89484, 0.5)); g.pop(); }
}
export const farBen = (c: number, ull: number) => (g: Geo): void => {
  g.m({ c: ull, l: 'krull', r: 1 }); form(g, [[0.12, 0, 1.57, 0.03, 0.04, 0.04], [0.06, 0, 1.57, 0.08, 0.095, 0.095], [-0.03, 0, 1.57, 0.078, 0.09, 0.09], [-0.1, 0, 1.57, 0.05, 0.055, 0.055], [-0.12, 0, 1.57, 0.002, 0.002, 0.002]].reverse() as Snitt[], 14, 10, { ull: [0.09, 0.02] });
  g.m({ c, l: 'pals', r: 1, uv: -1 }); form(g, [[-0.05, 0, 1.57, 0.045, 0.05, 0.05], [-0.17, 0, 1.57, 0.032, 0.037, 0.036], [-0.23, 0.002, 1.57, 0.033, 0.04, 0.033], [-0.3, 0, 1.57, 0.022, 0.025, 0.026], [-0.38, 0, 1.57, 0.025, 0.029, 0.028], [-0.41, 0.004, 1.57, 0.03, 0.035, 0.03], [-0.425, 0.006, 1.57, 0.015, 0.02, 0.015]].reverse() as Snitt[], 9, 12); for (const s of [-1, 1]) { g.m({ c: 0x17110e, r: 0.45 }); g.push().t(s * 0.014, -0.458, 0.006); g.lathe([[0.019, 0], [0.02, 0.012], [0.016, 0.036], [0.001, 0.044]], 8); g.sphere(0.014, 7, { y: 0.012, z: 0.016, sy: 0.8, sz: 1.2 }); g.pop(); }
};
