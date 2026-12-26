/** Säljluckan: utåt en liten kaffekiosk med randig markis, inåt en hylla med varor. Origo mitt på fönsterbrädan, och +z är kundens sida. Disken har samma mått som i sim/building.ts. */
import { shade, type Geo } from '../render/geo.ts';
import { HP, TAU, brada, fram, kurva, rund, skruv, yta } from '../render/form.ts';
import type { Fn } from './deps.ts';
import { MORK, SVART, TRA, burk, jarn, lagg, lampa, plast, platt, skiva } from './hem_bas.ts';

const ROD = 0xb23527, GRADDE = 0xf0e6d0, GRON = 0x2d5a4b, KAFFE = 0x5a3420, MASSING = 0xb98a3a;
/** Var rören sitter på kåpan: två för varor och två för pengar. */
export const LUCKA_ROR = [-0.45, -0.22, 0.22, 0.45];
/** En liten färgprick som sitter mot rummet och visar vad röret är till för. */
const skiva2 = (g: Geo, x: number, y: number, z: number): void => { g.push().t(x, y, z).ry(Math.PI); skiva(g, 0, 0, 0.017, 0, 12); g.pop(); };
/** Markisen: halva bredden, bakkant och framkant (y, z). */
const MARKIS = { w: 0.88, y0: 1.47, z0: 0.1, y1: 1.27, z1: 0.86 };
function markis(g: Geo): void {
  const M = MARKIS, n = 9, B = (2 * M.w) / n, P = (x: number, v: number) => { const s = Math.sin(v * Math.PI) * (0.022 + 0.014 * Math.cos((x / M.w) * HP)); return [x, M.y0 + (M.y1 - M.y0) * v - s, M.z0 + (M.z1 - M.z0) * v]; };
  for (let i = 0; i < n; i++) { const c = i % 2 ? GRADDE : ROD, x0 = -M.w + i * B; g.m({ c, l: 'fabric', r: 0.92, uv: 0.5 }); yta(g, 1, 6, (u, v) => P(x0 + B * (1 - u), v), { both: true, ao: (_, v) => 0.86 + 0.14 * v });
    /* volang med rundade tungor */ yta(g, 6, 2, (u, v) => { const x = x0 + B * u, ner = 0.075 + 0.05 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)); return [x, M.y1 - ner * (1 - v), M.z1 + 0.01 * (1 - v)]; }, { both: true }); }
  jarn(g, 0x3a4248, 0.4); g.tube([[-M.w, M.y1 - 0.012, M.z1 - 0.012], [M.w, M.y1 - 0.012, M.z1 - 0.012]], 0.012, 8); for (const s of [-1, 1]) { const x = s * (M.w - 0.03); g.tube([[x, 1.0, 0.13], [x, M.y1 - 0.02, M.z1 - 0.015]], 0.011, 8); g.box(0.045, 0.11, 0.014, 0.004, { x, y: 0.945, z: 0.12 }); g.box(0.045, 0.09, 0.014, 0.004, { x, y: M.y0 - 0.075, z: 0.12 }); }
}
/** Emaljskylten med en rykande kaffekopp. Kiosken säljer kaffe, om någon undrar. */
function skylt(g: Geo, x: number, y: number, z: number): void {
  g.push().t(x, y, z); g.m({ c: GRON, r: 0.3 }); g.push().rx(HP); g.lathe([[0.001, -0.004], [0.186, -0.004], [0.192, 0.006], [0.188, 0.016], [0.17, 0.0175]], 34); g.pop(); g.m({ c: 0xf6eedc, r: 0.26 }); skiva(g, 0, 0, 0.171, 0.0172, 34); g.m({ c: GRON, r: 0.3 }); skiva(g, 0, 0, 0.158, 0.0182, 34, 0.15); skruv(g, [[-0.178, 0], [0.178, 0]], 0.0165, 0.0055, 0xd9dee2);
  g.t(0, 0, 0.0195); g.m({ c: KAFFE, r: 0.4 }); const K: [number, number][] = [[-0.066, 0.022]]; for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; K.push([Math.cos(a) * 0.066, -0.012 + Math.sin(a) * 0.05]); } K.push([0.066, 0.022]); g.extrude(K, 0.004, 0); g.push().t(0.072, -0.004, 0.0005); skiva(g, 0, 0, 0.03, 0.0015, 18, 0.018); g.pop(); g.box(0.17, 0.011, 0.004, 0.002, { y: -0.079 }); g.m({ c: ROD, r: 0.4 }); g.box(0.132, 0.012, 0.0046, 0.001, { y: 0.0 });
  g.m({ c: shade(KAFFE, 1.5), r: 0.5 }); for (const s of [-1, 0, 1]) yta(g, 1, 8, (u, v) => [s * 0.034 + Math.sin(v * 5.6 + s) * 0.0085 + (u - 0.5) * 0.0085 * (1 - v * 0.55), 0.038 + v * 0.066 * (s ? 0.82 : 1), 0.002]); g.pop();
}
/** Griffeltavla med tre rader krita. */
function tavla(g: Geo, x: number, y: number, z: number, r: { range(a: number, b: number): number }): void {
  g.push().t(x, y, z).rz(0.045); g.m({ c: 0x8a5c38, l: 'grain', r: 0.8 }); for (const s of [-1, 1]) { g.box(0.026, 0.4, 0.022, 0.005, { x: s * 0.137, y: -0.2 }); g.box(0.3, 0.026, 0.022, 0.005, { y: s < 0 ? -0.2 : 0.174 }); } g.m({ c: 0x1e2a27, r: 0.85 }); g.box(0.26, 0.36, 0.008, 0, { y: -0.18, z: -0.002 });
  g.only(3, () => { g.m({ c: 0xf2efe4, r: 0.95 }); for (let i = 0; i < 9; i++) platt(g, -0.062 + i * 0.0155, 0.138 + Math.sin(i * 1.7) * 0.005, 0.011, 0.024 + (i % 3) * 0.004, 0.003); [0x8fd07a, 0xd8b26a, 0xbfe0ee].forEach((c, i) => { const Y = 0.075 - i * 0.082; g.m({ c, r: 0.95 }); skiva(g, -0.088, Y, 0.017, 0.003, 9); g.m({ c: 0xe9e6da, r: 0.95 }); let q = -0.055; for (let k = 0; k < 4; k++) { const w = r.range(0.014, 0.03); platt(g, q + w / 2, Y + r.range(-0.002, 0.002), w, 0.0065, 0.003); q += w + 0.007; } platt(g, 0.09, Y, 0.03, 0.017, 0.003); g.m({ c: 0x1e2a27, r: 0.9 }); platt(g, 0.09, Y, 0.017, 0.006, 0.0036); }); }); g.pop();
}
/** En påse på hyllan: riktig modell på nära håll, en enkel form längre bort. */
const pase = (g: Geo, x: number, y: number, z: number, ry: number, i: number): void => { lagg(g, 'pack', x, y, z, { ry, n: 1 }); g.only(2, () => { g.m({ c: 0xcfe0e2, r: 0.3 }); g.box(0.12, 0.15, 0.036, 0, { x, y, z, ry }); g.m({ c: i % 2 ? 0x4c8a34 : 0x5a9a3c, r: 0.7 }); g.box(0.1, 0.075, 0.04, 0, { x, y: y + 0.012, z, ry }); g.m({ c: 0xf08424, r: 0.6 }); g.box(0.05, 0.035, 0.041, 0, { x, y: y + 0.095, z, ry }); }); };
/** Pappmugg med lock, eller en hel stapel muggar. */
const mugg = (g: Geo, x: number, y: number, z: number, n = 1): void => { g.push().t(x, y, z); for (let i = 0; i < n; i++) { g.m({ c: i % 2 ? shade(GRADDE, 0.94) : GRADDE, r: 0.7 }); g.push().t(0, i * 0.013, 0); g.lathe([[0.027, 0], [0.036, 0.09], [0.0385, 0.092], [0.0375, 0.096]], 14); g.pop(); } g.m({ c: ROD, r: 0.6 }); if (n < 2) { g.lathe([[0.0302, 0.028], [0.0338, 0.064]], 14); g.m({ c: 0x23262b, r: 0.4 }); g.lathe([[0.0395, 0.092], [0.0395, 0.1], [0.033, 0.106], [0.001, 0.106]], 14); } g.pop(); };

export const KIOSK: Record<string, Fn> = {
  saljlucka(g, { on, v, r }) {
    const a = g.dropMid, b = g.dropFar;
    // karm i öppningen och poster på båda sidor av väggen
    jarn(g, 0x39434a, 0.48); g.dropMid = g.dropFar = 0; for (const s of [-1, 1]) g.box(0.024, 1.1, 0.25, 0.004, { x: s * 0.638 }); g.box(1.3, 0.024, 0.25, 0.004, { y: 1.076 }); g.box(1.3, 0.014, 0.25, 0.003); g.m({ c: GRON, r: 0.46 }); for (const s of [-1, 1]) { rund(g, 0.09, 1.16, 0.085, 0.014, { x: s * 0.695, y: -0.05, z: 0.13, n: 2 }); g.box(0.075, 1.24, 0.03, 0.006, { x: s * 0.685, y: -0.07, z: -0.128 }); } g.box(1.45, 0.075, 0.03, 0.006, { y: 1.1, z: -0.128 });
    // jalusins kåpa
    rund(g, 1.52, 0.21, 0.2, 0.045, { y: 1.1, z: 0.185, n: 3 }); g.dropMid = a; g.dropFar = b; g.m({ c: 0x0f1316, r: 0.9 }); g.box(1.27, 0.004, 0.07, 0, { y: 1.0972, z: 0.128 }); g.m({ c: shade(GRON, 0.72), r: 0.5 }); for (const x of [-0.5, 0.5]) g.box(0.012, 0.15, 0.004, 0.001, { x, y: 1.13, z: 0.2845 }); skruv(g, [[-0.7, 1.15], [0.7, 1.15], [-0.7, 1.26], [0.7, 1.26]], 0.2845, 0.0075); skruv(g, [-1, 1].flatMap((s) => [0.02, 0.36, 0.7, 1.02].map((y) => [s * 0.695, y])), 0.1725, 0.007);
    // disk av två plankor på konsoler
    g.dropMid = g.dropFar = 0; for (const z of [0.186, 0.352]) brada(g, r, 0xa8733f, 1.48, 0.038, 0.161, 0, 0.011, z, { bev: 0.007, k: 0.09 }); jarn(g, 0x7c868d, 0.35); g.box(1.5, 0.052, 0.012, 0.004, { y: -0.02, z: 0.4385 }); g.dropMid = a; g.dropFar = b; jarn(g, 0x2c3237, 0.48); for (const x of [-0.56, 0.56]) { g.push().t(x, -0.01, 0.112).ry(-HP); g.extrude([[0, 0], [0, -0.27], [0.035, -0.27], [0.27, -0.045], [0.3, -0.045], [0.3, 0]], 0.03, 0.004); g.pop(); } skruv(g, [-0.68, -0.23, 0.23, 0.68].map((x) => [x, 0.008]), 0.4445, 0.006, 0xd0d5d9);
    // galler med en öppning där varorna lämnas ut
    jarn(g, 0x23282d, 0.42); g.dropMid = g.dropFar = 0; for (let i = -4; i <= 4; i++) { const x = i * 0.128, y = Math.abs(i) < 3 ? 0.36 : 0.012; if (i % 2) g.dropFar = b; else g.dropFar = 0; g.cyl(0.0095, 0.0095, 1.07 - y, 8, { x, y, cap: 'none' }); } g.box(1.27, 0.03, 0.016, 0.004, { y: 0.348 }); g.dropMid = a; g.dropFar = b; g.box(1.27, 0.022, 0.014, 0.004, { y: 0.74 }); for (const s of [-1, 1]) g.box(0.024, 0.35, 0.024, 0.004, { x: s * 0.32, y: 0.008 });
    // hyllan på insidan, med ett trappsteg så att allt syns
    brada(g, r, TRA, 1.36, 0.03, 0.3, 0, -0.004, -0.272, { bev: 0.006 }); brada(g, r, MORK, 1.3, 0.11, 0.13, 0, 0.066, -0.35, { bev: 0.006 }); g.dropMid = 0; jarn(g, 0x2c3237, 0.5); for (const x of [-0.52, 0.52]) { g.push().t(x, -0.018, -0.14).ry(HP); g.extrude([[0, 0], [0, -0.22], [0.03, -0.22], [0.24, -0.03], [0.27, -0.03], [0.27, 0]], 0.026, 0.003); g.pop(); } g.dropMid = a;
    // kåpan på insidan, där rören kopplas in, och rännorna ner till hyllan
    rund(g, 1.42, 0.13, 0.15, 0.022, { y: 1.142, z: -0.218, n: 2 }); jarn(g, 0x7c868d, 0.32); for (const s of [-1, 1]) g.tube(kurva([[s * 0.7, 1.16, -0.2], [s * 0.7, 0.62, -0.2], [s * 0.7, 0.17, -0.2], [s * 0.655, 0.075, -0.215]], 3), 0.024, 8); for (const x of LUCKA_ROR) { jarn(g, 0x39434a, 0.4); g.push().t(x, 1.27, -0.218); g.lathe([[0.076, 0], [0.076, 0.008], [0.066, 0.013], [0.001, 0.013]], 20); g.pop(); g.m({ c: x < 0 ? 0x5fb84a : 0xf2c23a, r: 0.45 }); skiva2(g, x, 1.2, -0.294); }
    // markis, skylt och tavla
    markis(g); skylt(g, 1.03, 0.66, 0.118); tavla(g, -1.02, 0.6, 0.126, r);
    // lampan över disken
    jarn(g, 0x2a3036, 0.4); g.tube(kurva([[0, 1.19, 0.28], [0, 1.2, 0.35], [0, 1.175, 0.405], [0, 1.1, 0.415]], 4), 0.0095, 8); fram(g, 0, 1.19, 0.283, () => { g.cyl(0.03, 0.026, 0.012, 14, { cap: 'top' }); }); g.push().t(0, 0.985, 0.415); g.m({ c: GRON, r: 0.28 }); g.lathe([[0.122, 0], [0.12, 0.012], [0.07, 0.05], [0.034, 0.08], [0.024, 0.118], [0.001, 0.12]], 26); g.m({ c: 0xf5efe0, e: on ? 1.6 : 0, r: 0.5 }); g.lathe([[0.026, 0.08], [0.066, 0.048], [0.118, 0.008], [0.122, 0]], 26); g.m({ c: 0xffdcb2, e: on ? 8 : 0, r: 0.3 }); g.sphere(0.034, 12, { y: 0.022, sy: 1.15 }); g.pop();
    lampa(g, on ? 0x54e08a : 0xff4a3c, 0.655, 1.205, 0.285, true, 0.013);
    // hotellklocka
    g.push().t(0.44, 0.03, 0.31); g.m({ c: 0x23262b, r: 0.5 }); g.cyl(0.047, 0.045, 0.012, 20); g.m({ c: MASSING, m: true, r: 0.2 }); g.lathe([[0.04, 0.015], [0.0405, 0.022], [0.034, 0.041], [0.018, 0.052], [0.006, 0.055], [0.006, 0.062], [0.001, 0.063]], 20); g.pop();
    if (on) { // termos, muggar och en kopp på väg att bli såld
      g.push().t(-0.57, 0.03, 0.27); g.m({ c: 0xaeb8c0, m: true, r: 0.24 }); g.lathe([[0.052, 0], [0.055, 0.006], [0.055, 0.2], [0.046, 0.226], [0.046, 0.232]], 22); g.m({ c: SVART, r: 0.4 }); g.lathe([[0.049, 0.23], [0.05, 0.236], [0.046, 0.275], [0.03, 0.285], [0.001, 0.285]], 20); g.box(0.024, 0.02, 0.06, 0.006, { y: 0.246, z: 0.058 }); g.tube(kurva([[-0.053, 0.19, 0], [-0.1, 0.185, 0], [-0.1, 0.08, 0], [-0.053, 0.07, 0]], 4), 0.008, 7); g.pop(); mugg(g, -0.42, 0.03, 0.25, 7); mugg(g, -0.33, 0.03, 0.34); g.only(3, () => { g.m({ c: 0xf3ead6, r: 0.9 }); for (let i = 0; i < 5; i++) g.box(0.11, 0.003, 0.11, 0, { x: 0.62, y: 0.03 + i * 0.0031, z: 0.24, ry: 0.08 * i }); });
    }
    // varorna
    if (v & 1) { [-0.585, -0.455, -0.325, -0.195].forEach((x, i) => pase(g, x, 0.122, -0.35, r.range(-0.16, 0.16), i)); [-0.53, -0.4, -0.265, -0.14].forEach((x, i) => pase(g, x, 0.012, -0.2, r.range(-0.3, 0.3), i)); }
    if (v & 2) { burk(g, 0.0, 0.122, -0.35, 0.068, 0.21, 0x5f8f3e, 0xb4bcc3, 0.8); burk(g, 0.15, 0.122, -0.35, 0.062, 0.17, 0x7aa04a, 0xb4bcc3, 0.6); plast(g, 0x23272e, 0.4); rund(g, 0.16, 0.028, 0.17, 0.01, { x: 0.06, y: 0.012, z: -0.205, n: 2 }); jarn(g, 0xc4ccd3, 0.22); g.box(0.13, 0.006, 0.115, 0.002, { x: 0.06, y: 0.04, z: -0.225 }); g.m({ c: on ? 0x7fe8a0 : 0x1a2a20, e: on ? 1.6 : 0, r: 0.2 }); g.push().t(0.06, 0.0215, -0.119); platt(g, 0, 0, 0.06, 0.013, 0); g.pop(); lagg(g, 'weed', 0.055, 0.068, -0.235, { s: 0.75, ry: 0.5, n: 1 }); }
    if (v & 4) { for (const [x, z, i] of [[0.33, -0.35, 0], [0.44, -0.345, 1], [0.555, -0.352, 0]] as const) lagg(g, 'moon', x, 0.122, z, { s: 1.16, ry: x * 9, n: i ? 1 : 3 }); lagg(g, 'moon', 0.58, 0.012, -0.21, { s: 1.16, ry: 0.4 }); }
    // kassaskrinet
    g.push().t(0.32, 0.012, -0.215).ry(-0.12); g.m({ c: 0x37566f, r: 0.42 }); g.box(0.21, 0.008, 0.15, 0.002); for (const s of [-1, 1]) { g.box(0.006, 0.055, 0.15, 0.002, { x: s * 0.102 }); g.box(0.21, 0.055, 0.006, 0.002, { z: s * 0.072 }); } g.push().t(0, 0.055, -0.075).rx(-0.5); g.box(0.21, 0.12, 0.007, 0.002); g.pop(); if (v & 8) lagg(g, 'dirty', -0.004, 0.014, 0.0, { s: 0.92, ry: HP * 0.04 }); g.pop();
  },
  /** Jalusin, som rullar upp i kåpan. Underkanten i y = 0. */
  jalusi(g) {
    const n = 13, h = 1.05 / n; g.dropMid = g.dropFar = 0; for (let i = 0; i < n; i++) { const c = shade(0x93a0a6, i % 2 ? 0.96 : 1.02), y = i * h; g.m({ c, r: 0.5 }); yta(g, 1, 4, (u, v) => { const t = v * Math.PI; return [-0.632 + 1.264 * u, y + h * v, 0.004 + Math.sin(t) * 0.0125]; }, { ao: (_, v) => 0.62 + 0.38 * Math.sin(Math.min(1, v * 1.15) * Math.PI) }); yta(g, 1, 1, (u, v) => [0.632 - 1.264 * u, y + h * v, -0.004]); }
    g.m({ c: 0x2f353b, l: 'rubber', r: 0.8 }); g.box(1.264, 0.03, 0.034, 0.006, { y: 0 }); g.m({ c: GRADDE, r: 0.5 }); for (let i = 0; i < 8; i++) { g.m({ c: i % 2 ? GRADDE : ROD, r: 0.5 }); g.box(0.1575, 0.048, 0.007, 0.001, { x: -0.5513 + i * 0.1575, y: 0.034, z: 0.0175 }); } jarn(g, 0x2a2f34, 0.4); g.tube(kurva([[-0.07, 0.115, 0.016], [-0.07, 0.115, 0.045], [0.07, 0.115, 0.045], [0.07, 0.115, 0.016]], 3), 0.0085, 8); g.m({ c: MASSING, m: true, r: 0.3 }); rund(g, 0.045, 0.05, 0.022, 0.007, { x: 0.35, y: 0.09, z: 0.028, n: 2 }); jarn(g, 0xb4bcc3, 0.25); g.tube(Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * Math.PI; return [0.35 + Math.cos(t) * 0.014, 0.139 + Math.sin(t) * 0.02, 0.028]; }), 0.0035, 6); void TAU;
  },
};
