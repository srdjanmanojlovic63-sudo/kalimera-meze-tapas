/** Smått som återkommer i många rum: kontorsstol, bildskärm, tangentbord, mugg, flaska, papper, telefon, pärmar och skrivbordslampa. */
import { FL_NOWET, shade, type Geo } from './geo.ts';
import { HP, TAU, dyna, fram, kurva, rund, sladd } from './form.ts';
import { pic } from './props_hamn.ts';
import type { PropCtx } from './props_out.ts';
import { jarn, plast, platt, skiva } from '../models/hem_bas.ts';

const W = FL_NOWET, S2 = [-1, 1] as const, flat = (g: Geo, c: number, r = 0.6) => g.m({ c, r, f: W }), glow = (g: Geo, c: number, e: number) => g.m({ c, e });

/** Flaska med etikett och kapsyl. typ 0 vin, 1 öl, 2 sprit. */
export function flaska(g: Geo, x: number, y: number, z: number, c: number, h = 0.26, r = 0.036, et = 0xf0e6cc, kap = 0xc9a24a, typ = 0): void {
  g.push().t(x, y, z); g.m({ c, r: 0.1, e: 0.06, f: W }); const b = typ === 1 ? 0.5 : typ === 2 ? 0.62 : 0.56, P: [number, number][] = [[0.001, 0], [r * 0.9, 0], [r, h * 0.02], [r, h * b]]; if (typ === 1) P.push([r * 0.72, h * 0.62], [r * 0.4, h * 0.74]); else if (typ === 2) P.push([r * 0.94, h * 0.68], [r * 0.4, h * 0.75]); else P.push([r * 0.86, h * 0.66], [r * 0.42, h * 0.78]); P.push([r * 0.36, h * 0.93]); g.lathe(P, 12); g.m({ c: kap, r: 0.35, f: W }); g.cyl(r * 0.42, r * 0.42, h * 0.075, 10, { y: h * 0.925 });
  g.only(3, () => { g.m({ c: et, r: 0.8, f: W }); g.cyl(r * 1.015, r * 1.015, h * 0.26, 12, { y: h * 0.16, cap: 'none' }); g.m({ c: shade(et, 0.45), r: 0.8, f: W }); g.cyl(r * 1.025, r * 1.025, h * 0.035, 12, { y: h * 0.3, cap: 'none' }); }); g.pop();
}
/** Mugg med öra. */
export const mugg = (g: Geo, x: number, y: number, z: number, c = 0xf0ece0, ry = 0) => { g.push().t(x, y, z).ry(ry); g.m({ c, r: 0.3, f: W }); g.lathe([[0.001, 0], [0.034, 0], [0.039, 0.006], [0.041, 0.09], [0.039, 0.095], [0.036, 0.09], [0.035, 0.07]], 14); g.m({ c: 0x3a2418, r: 0.2, f: W }); g.cyl(0.0355, 0.0355, 0.002, 12, { y: 0.072, cap: 'top' }); g.only(1, () => { g.m({ c, r: 0.3, f: W }); g.tube(kurva([[0.04, 0.076, 0], [0.066, 0.07, 0], [0.068, 0.034, 0], [0.039, 0.02, 0]], 3), 0.0055, 6); }); g.pop(); };
/** Papper på en skiva: en hög och ett par lösa blad med text. */
export function papper(g: Geo, x: number, y: number, z: number, a = 0.2, k = 0): void {
  const blad = (u: number, w: number, r: number, h: number, c: number, s: number) => { g.push().t(x + u, y + h, z + w).ry(r); flat(g, c, 0.92); g.box(0.21, 0.003, 0.297, 0); g.only(1, () => { g.t(0, 0.0034, 0).rx(-HP); flat(g, [0x2f5f9a, 0xb8352b, 0x2f7a5a][s % 3]!, 0.8); platt(g, -0.03, 0.12, 0.1, 0.014); flat(g, 0x5a6470, 0.9); for (let i = 0; i < 8; i++) platt(g, -0.008 - (i % 3) * 0.008, 0.088 - i * 0.022, 0.15 - (i % 3) * 0.016, 0.005); if (s % 2) { flat(g, 0x8a939b, 0.8); platt(g, 0.05, -0.105, 0.07, 0.04); } }); g.pop(); };
  g.push().t(x, y, z).ry(a); flat(g, 0xece7da, 0.95); g.box(0.21, 0.014, 0.297, 0.001); g.pop(); blad(0.004, -0.004, a + 0.05, 0.014, 0xf6f3ea, k); blad(0.09, 0.05, a + 0.45, 0.0175, 0xf6f3ea, k + 1);
  g.only(1, () => { g.push().t(x - 0.05, y + 0.0265, z + 0.06).ry(a + 0.9); flat(g, [0x1f4a8c, 0x23272b, 0xb8352b][k % 3]!, 0.35); g.cyl(0.0042, 0.0042, 0.13, 7, { rx: HP, z: -0.065 }); g.pop(); });
}
/** Bildskärm på fot. k = 0 registret, 1 lägeskartan, 2 kamerorna, 3 nyheter. */
export function skarmen(g: Geo, c: PropCtx, x: number, y: number, z: number, ry = 0, k = 0, w = 0.56): void {
  const h = w * 0.585; g.push().t(x, y, z).ry(ry); jarn(g, 0x2a2f34, 0.38); rund(g, 0.23, 0.011, 0.17, 0.005, { n: 1 }); g.box(0.052, 0.2, 0.018, 0.004, { y: 0.008, z: -0.05, rx: 0.08 }); plast(g, 0x1b1f23, 0.4); rund(g, w, h, 0.022, 0.007, { y: 0.125, n: 1 }); g.only(3, () => { rund(g, w * 0.62, h * 0.6, 0.028, 0.012, { y: 0.125 + h * 0.2, z: -0.022, n: 1 }); glow(g, 0x46ff8a, 4); g.box(0.012, 0.0025, 0.002, 0, { x: w * 0.44, y: 0.1305, z: 0.0112 }); });
  pic(g, c, k === 1 ? 'lage' : k === 2 ? 'kamera' : k === 3 ? 'nyhet' : 'register', w - 0.018, h - 0.028, 0, 0.132 + h / 2, 0.0135, 0, 1.6); g.pop();
}
/** Tangentbord och mus. */
export function tangent(g: Geo, x: number, y: number, z: number, ry = 0, mus = true): void {
  g.push().t(x, y, z).ry(ry); plast(g, 0x23272c, 0.5); rund(g, 0.43, 0.014, 0.14, 0.005, { rx: 0.05, n: 1 }); g.push().t(0, 0.0148, 0).rx(-HP + 0.05); g.only(2, () => { flat(g, 0x4a525a, 0.7); platt(g, 0, 0, 0.4, 0.115); }); g.only(1, () => { flat(g, 0x565f68, 0.6); for (let i = 0; i < 5; i++) for (let j = 0; j < 14; j++) { if (i === 4 && j > 3 && j < 10) continue; if ((i === 0 && j === 0) || (i === 2 && j === 13)) flat(g, i ? 0x2f7fc0 : 0xb8453a, 0.6); platt(g, -0.1885 + j * 0.029, 0.047 - i * 0.0235, 0.025, 0.0195, 0.0004); if ((i === 0 && j === 0) || (i === 2 && j === 13)) flat(g, 0x565f68, 0.6); } platt(g, 0, -0.047, 0.166, 0.0195, 0.0004); }); g.pop();
  if (mus) { plast(g, 0x2a2f35, 0.35); rund(g, 0.058, 0.03, 0.098, 0.014, { x: 0.3, z: 0.01, n: 2, topp: 0.006 }); g.only(1, () => { sladd(g, 0x1b1e21, [[0.3, 0.012, -0.04], [0.31, 0.004, -0.1], [0.26, 0.004, -0.2]], 0.003, { k: 3, seg: 4 }); }); } g.pop();
}
/** Bordstelefon med lur, knappar och liten skärm. */
export function telefon(g: Geo, x: number, y: number, z: number, ry = 0): void {
  g.push().t(x, y, z).ry(ry); plast(g, 0x2a2f34, 0.45); rund(g, 0.19, 0.034, 0.19, 0.01, { rx: 0.14, y: 0.008, n: 1 }); g.push().t(0.035, 0.044, 0.0).rx(-HP + 0.14); glow(g, 0x7fd0c0, 0.8); platt(g, 0, 0.062, 0.09, 0.03, 0.001); g.only(1, () => { flat(g, 0xd8dce0, 0.5); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) platt(g, -0.028 + j * 0.028, 0.028 - i * 0.022, 0.02, 0.014, 0.001); }); g.pop(); plast(g, 0x20252a, 0.4); g.push().t(-0.064, 0.052, 0).rx(0.14); rund(g, 0.042, 0.02, 0.2, 0.009, { y: 0.008, n: 2 }); for (const s of S2) rund(g, 0.046, 0.022, 0.052, 0.01, { y: -0.006, z: s * 0.076, n: 2 }); g.pop(); g.only(1, () => { g.m({ c: 0x20252a, r: 0.6, f: W }); g.tube(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = t * TAU * 6; return [-0.09 - 0.05 * Math.sin(t * Math.PI) + Math.cos(a) * 0.006, 0.02 - 0.012 * t + Math.sin(a) * 0.006, 0.1 - 0.17 * t]; }), 0.0025, 4); }); g.pop();
}
/** Rad av pärmar med ryggen mot +z. */
export function parmar(g: Geo, x: number, y: number, z: number, F: readonly number[], h = 0.31): void {
  F.forEach((c, i) => { const X = x + i * 0.073; flat(g, c, 0.55); g.box(0.069, h, 0.27, 0.003, { x: X, y, z, rz: i === F.length - 1 && F.length > 2 ? 0.07 : 0 }); g.only(3, () => { flat(g, 0xf3efe4, 0.9); platt(g, X, y + h * 0.68, 0.046, 0.1, z + 0.1365); g.only(1, () => { flat(g, 0x3a4148, 0.9); for (let k = 0; k < 3; k++) platt(g, X, y + h * 0.75 - k * 0.022, 0.034, 0.005, z + 0.1372); flat(g, 0x14171a, 0.8); skiva(g, X, y + h * 0.22, 0.011, z + 0.1368, 10); }); }); });
}
/** Kontorsstol med fotkryss, hjul, gaspelare, böjd rygg och armstöd. Den som sitter tittar mot +z, sitsen är 0,5 m upp. */
export function stol(g: Geo, c: number, o: { arm?: boolean; hog?: boolean } = {}): void {
  const SV = 0x1f2429, hog = o.hog ?? false; for (let i = 0; i < 5; i++) { g.push().ry((i / 5) * TAU + 0.35); plast(g, SV, 0.42); g.box(0.046, 0.026, 0.25, 0.006, { y: 0.062, z: 0.145, rx: 0.075 }); g.only(3, () => { g.box(0.034, 0.03, 0.044, 0.008, { y: 0.036, z: 0.268 }); g.m({ c: 0x14171a, l: 'rubber', r: 0.7, f: W }); for (const s of S2) g.cyl(0.026, 0.026, 0.014, 12, { x: s * 0.019 - 0.007, y: 0.026, z: 0.272, rz: -HP }); }); g.pop(); }
  plast(g, SV, 0.42); g.cyl(0.05, 0.04, 0.05, 14, { y: 0.056 }); g.cyl(0.031, 0.033, 0.15, 12, { y: 0.1 }); jarn(g, 0xc3cad0, 0.22); g.cyl(0.018, 0.018, 0.14, 10, { y: 0.24, cap: 'none' }); plast(g, SV, 0.5); rund(g, 0.2, 0.045, 0.24, 0.012, { y: 0.355, n: 1 }); g.only(1, () => { jarn(g, 0x9aa2a8, 0.35); g.tube([[0.1, 0.375, 0.06], [0.25, 0.37, 0.06]], 0.006, 6); plast(g, SV); rund(g, 0.05, 0.016, 0.024, 0.006, { x: 0.27, y: 0.362, z: 0.06, n: 1 }); });
  /* sits och rygg */ plast(g, SV, 0.5); rund(g, 0.46, 0.02, 0.44, 0.008, { y: 0.395, n: 1 }); const tyg = (k: number) => g.m({ c: shade(c, k), l: 'fabric', r: 0.95, uv: 1.8, f: W }); tyg(1); rund(g, 0.5, 0.078, 0.48, 0.036, { y: 0.41, n: 3, topp: 0.016, m: 5, sida: 0.006 });
  const H0 = 0.585, H1 = hog ? 1.2 : 1.06, mitt = (u: number, v: number): number[] => { const s = u * 2 - 1, t = v * 2 - 1, b = 0.232 * (1 - 0.16 * v * v) * (1 - 0.1 * t ** 6), lut = (v ** 1.5) * (hog ? 0.13 : 0.1); return [b * s * (1 - 0.06 * t ** 8), H0 + (H1 - H0) * v + 0.012 * (1 - s * s) * t, -0.222 - lut + 0.05 * s * s - 0.02 * Math.sin(v * Math.PI)]; }; tyg(1.06); dyna(g, 10, 10, mitt, 0.034, { bak: 0.5, ry: (u, v) => 0.012 * Math.exp(-(((v - 0.3) / 0.16) ** 2)) * (1 - (u * 2 - 1) ** 4) });
  plast(g, SV, 0.45); g.tube(kurva([[0, 0.372, -0.08], [0, 0.375, -0.24], [0, 0.42, -0.292], [0, 0.6, -0.285], [0, 0.78, -0.302]], 3), 0.017, 7); g.only(3, () => rund(g, 0.15, 0.2, 0.014, 0.005, { y: 0.67, z: -0.29, rx: -0.1, n: 1 }));
  if (o.arm !== false) for (const s of S2) { plast(g, SV, 0.45); g.tube(kurva([[s * 0.17, 0.385, -0.03], [s * 0.262, 0.392, -0.03], [s * 0.287, 0.43, -0.03], [s * 0.29, 0.63, -0.03]], 3), 0.0135, 7); g.m({ c: 0x2a2f35, l: 'rubber', r: 0.65, f: W }); rund(g, 0.062, 0.026, 0.25, 0.011, { x: s * 0.288, y: 0.628, z: 0.005, n: 2 }); }
}
/** Låg skrivbordslampa med böjd arm. */
export function bordslampa(g: Geo, x: number, y: number, z: number, ry: number, c = 0x2a2f34, e = 6): void {
  g.push().t(x, y, z).ry(ry); g.m({ c, l: 'metal', r: 0.38, f: W }); g.lathe([[0.001, 0], [0.07, 0], [0.072, 0.008], [0.06, 0.016], [0.012, 0.02]], 18); g.tube(kurva([[0, 0.015, 0], [0, 0.2, -0.02], [0, 0.34, 0.03], [0, 0.37, 0.13]], 4), 0.007, 6); g.push().t(0, 0.37, 0.14).rx(0.35); g.lathe([[0.07, -0.06], [0.066, -0.04], [0.03, 0.005], [0.016, 0.02], [0.001, 0.022]], 18); g.m({ c: 0xfff0d2, e: e * 0.2 }); g.lathe([[0.001, -0.02], [0.03, -0.018], [0.066, -0.058]], 18); glow(g, 0xffe2a8, e); g.sphere(0.022, 8, { y: -0.036 }); g.pop(); g.pop(); void fram;
}
