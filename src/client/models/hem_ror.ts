/** Rörposten i spelarens hus: pumpen, skördearmen med alla leder, laströret och dörröppnaren. Mått och lägen (på, v) är desamma som i data/build.ts och render/robot.ts. */
import { shade, type Geo } from '../render/geo.ts';
import { HP, TAU, rund, siffror, sladd } from '../render/form.ts';
import type { Fn } from './deps.ts';
import { SVART, flakt, jarn, lampa, plast, platt, skiva, veck } from './hem_bas.ts';

export const ORANGE = 0xf08424;
const GRA = 0xd9dee2, STALM = 0x2b3038, GUL = 0xf2b92a, TANK = 0x2f8a86;
/** Skördearmen: länkarnas längd, hur långt under taket axeln sitter, var stångens nederkant är i viloläget och hur långt den når nedåt därifrån. */
export const ARM = { L: 1.27, y: -0.4, ner: -0.55, ut: 1.36, spets: 0.16 };
/** Dörröppnarens två länkar (m). */
export const LANK = 0.42;
/** Avlång platta i planet, med rund ände i origo (radie a) och i x = L (radie b). */
const lank = (L: number, a: number, b: number): [number, number][] => { const P: [number, number][] = []; for (let i = 0; i <= 10; i++) { const t = HP + (i / 10) * Math.PI; P.push([Math.cos(t) * a, Math.sin(t) * a]); } for (let i = 0; i <= 10; i++) { const t = -HP + (i / 10) * Math.PI; P.push([L + Math.cos(t) * b, Math.sin(t) * b]); } return P; };
/** Ritar f liggande, så att det som är +z i f pekar nedåt. */
const under = (g: Geo, x: number, y: number, z: number, f: () => void): void => { g.push().t(x, y, z).rx(HP); f(); g.pop(); };
/** Gul och svart varselkant längs x. */
const varsel = (g: Geo, x: number, y: number, z: number, w: number, d: number, n: number): void => { for (let i = 0; i < n; i++) { g.m({ c: i % 2 ? SVART : GUL, r: 0.55 }); g.box(w / n - 0.001, 0.004, d, 0, { x: x - w / 2 + (w / n) * (i + 0.5), y, z }); } };
/** Tryckmätare mot +z. */
const matare = (g: Geo, x: number, y: number, z: number, r: number, v: number): void => { g.push().t(x, y, z); g.m({ c: 0xb8c0c8, l: 'metal', m: true, r: 0.25 }); g.push().rx(HP); g.lathe([[r * 0.9, -0.03], [r, -0.024], [r, 0.004], [r * 0.9, 0.008], [r * 0.88, 0.001]], 22); g.pop(); g.m({ c: 0xf4f1e6, r: 0.35 }); skiva(g, 0, 0, r * 0.89, 0.0015, 20); g.only(3, () => { for (let i = 0; i <= 8; i++) { const a = -2.3 + (i / 8) * 4.6; g.m({ c: i > 6 ? 0xd8322a : 0x23262b, r: 0.6 }); g.push().rz(-a); platt(g, 0, r * 0.68, r * 0.06, r * 0.2, 0.0025); g.pop(); } }); g.m({ c: 0xd8322a, r: 0.4 }); g.push().rz(-(-2.3 + v * 4.6)); platt(g, 0, r * 0.26, r * 0.07, r * 0.8, 0.0035); g.pop(); g.m({ c: 0x23262b, r: 0.4 }); skiva(g, 0, 0, r * 0.12, 0.0045, 10); g.pop(); };

export const RORMOD: Record<string, Fn> = {
  rorpump(g, { on }) {
    // ram på gummifötter
    jarn(g, STALM, 0.45); for (const z of [-0.2, 0.2]) g.box(0.66, 0.05, 0.055, 0.01, { y: 0.028, z }); for (const x of [-0.24, 0.24]) g.box(0.06, 0.04, 0.38, 0.008, { x, y: 0.033 }); g.m({ c: SVART, l: 'rubber', r: 0.85 }); for (const x of [-0.29, 0.29]) for (const z of [-0.2, 0.2]) g.cyl(0.032, 0.026, 0.03, 12, { x, z }); varsel(g, 0, 0.0785, 0.2, 0.64, 0.05, 10);
    // tryckluftstank med svetsfogar
    g.push().t(0, 0.255, -0.02).rz(HP); g.m({ c: TANK, l: 'metal', r: 0.36 }); g.lathe([[0.001, -0.33], [0.075, -0.322], [0.128, -0.29], [0.158, -0.235], [0.163, -0.2], [0.163, 0.2], [0.158, 0.235], [0.128, 0.29], [0.075, 0.322], [0.001, 0.33]], 30); g.m({ c: shade(TANK, 0.78), l: 'metal', r: 0.4 }); for (const y of [-0.205, 0.205]) g.lathe([[0.162, y - 0.008], [0.1665, y - 0.004], [0.1665, y + 0.004], [0.162, y + 0.008]], 30); g.m({ c: 0xb8863a, m: true, r: 0.3 }); g.cyl(0.022, 0.022, 0.03, 8, { y: -0.35, cap: 'bot' }); g.pop();
    jarn(g, STALM, 0.45); for (const x of [-0.15, 0.15]) { g.push().t(x, 0.255, -0.02).rz(HP); g.lathe([[0.164, -0.02], [0.1685, -0.018], [0.1685, 0.018], [0.164, 0.02]], 26); g.pop(); g.box(0.04, 0.07, 0.24, 0.006, { x, y: 0.05, z: -0.02 }); }
    // motor med kylflänsar
    g.box(0.6, 0.018, 0.25, 0.005, { y: 0.428, z: -0.03 }); g.push().t(-0.05, 0.558, -0.03).rz(HP); g.m({ c: 0x566472, l: 'metal', r: 0.42 }); g.lathe([[0.001, 0.0], [0.09, 0.0], [0.092, 0.01], [0.092, 0.24], [0.085, 0.262], [0.05, 0.27], [0.001, 0.27]], 26); g.only(3, () => { for (let i = 0; i < 9; i++) g.cyl(0.108, 0.108, 0.008, 26, { y: 0.028 + i * 0.0225 }); }); g.m({ c: STALM, m: true, r: 0.45 }); g.cyl(0.1, 0.092, 0.028, 26, { y: 0.24 }); g.pop(); jarn(g, STALM, 0.45); for (const x of [-0.25, -0.12]) g.box(0.035, 0.04, 0.17, 0.005, { x, y: 0.44, z: -0.03 }); plast(g, GRA, 0.4); rund(g, 0.1, 0.055, 0.09, 0.012, { x: -0.19, y: 0.652, z: -0.03, n: 2 });
    // snäckhuset: fläkten framåt och utblåset uppåt
    g.push().t(0.13, 0.6, -0.02).rx(HP); g.m({ c: ORANGE, r: 0.34 }); g.lathe([[0.001, -0.09], [0.15, -0.09], [0.172, -0.075], [0.172, 0.06], [0.15, 0.076], [0.135, 0.076]], 34); g.m({ c: shade(ORANGE, 0.8), r: 0.4 }); g.lathe([[0.1715, -0.008], [0.1765, -0.005], [0.1765, 0.005], [0.1715, 0.008]], 34); g.pop(); g.push().t(0.13, 0.6, 0.049); g.m({ c: 0x14171b, r: 0.8 }); skiva(g, 0, 0, 0.137, 0.0005, 26); g.push().t(0, 0, 0.012); flakt(g, 0.125, on, 0x43e0ff, 9); g.pop(); g.pop();
    g.m({ c: ORANGE, r: 0.34 }); rund(g, 0.125, 0.19, 0.125, 0.02, { x: 0.238, y: 0.6, z: -0.027, n: 2 }); g.push().t(0.238, 0.785, -0.027); g.m({ c: STALM, l: 'metal', m: true, r: 0.4 }); g.lathe([[0.075, 0], [0.078, 0.004], [0.078, 0.014], [0.056, 0.018], [0.056, 0.05], [0.066, 0.053], [0.066, 0.066], [0.05, 0.066], [0.05, 0.03]], 24); g.m({ c: GUL, r: 0.4 }); g.lathe([[0.0565, 0.028], [0.0575, 0.03], [0.0575, 0.042], [0.0565, 0.044]], 24); g.pop();
    // mätare, styrlåda och kablar
    g.m({ c: 0xb8863a, m: true, r: 0.3 }); g.cyl(0.011, 0.011, 0.07, 8, { x: -0.16, y: 0.29, z: 0.11, rx: HP }); matare(g, -0.16, 0.29, 0.196, 0.056, on ? 0.72 : 0.06); plast(g, 0x23272d, 0.45); rund(g, 0.17, 0.12, 0.05, 0.01, { x: 0.13, y: 0.215, z: 0.165, n: 2 }); lampa(g, on ? 0x35e08a : 0xff4d3a, 0.075, 0.3, 0.191, true, 0.009); g.m({ c: 0xd8322a, r: 0.35 }); g.push().t(0.13, 0.275, 0.19).rx(HP); g.cyl(0.02, 0.024, 0.012, 14, { cap: 'top' }); g.pop(); g.m({ c: 0xf0f2f3, r: 0.4 }); g.box(0.022, 0.034, 0.012, 0.004, { x: 0.185, y: 0.262, z: 0.195, rx: on ? 0.3 : -0.3, c: true }); g.only(3, () => { g.m({ c: GUL, r: 0.5 }); platt(g, 0.13, 0.232, 0.13, 0.014, 0.1905); });
    sladd(g, SVART, [[0.13, 0.335, 0.165], [0.1, 0.4, 0.17], [-0.05, 0.45, 0.13], [-0.16, 0.6, 0.06], [-0.19, 0.67, 0.02]], 0.009, { seg: 6, k: 4 }); g.m({ c: 0xb87838, l: 'metal', m: true, r: 0.3 }); g.tube([[0.29, 0.62, -0.1], [0.325, 0.6, -0.1], [0.332, 0.5, -0.1], [0.332, 0.32, -0.08], [0.31, 0.27, -0.06]], 0.011, 7);
  },
  // ---------------------------------------------------------------- skördearmen, uppifrån och ner
  skord(g, { on }) {
    jarn(g, STALM, 0.42); g.cyl(0.2, 0.205, 0.022, 34, { y: -0.022 }); g.m({ c: 0xb8c0c8, l: 'metal', m: true, r: 0.3 }); for (let i = 0; i < 6; i++) g.cyl(0.014, 0.014, 0.01, 6, { x: Math.cos((i / 6) * TAU) * 0.172, y: -0.032, z: Math.sin((i / 6) * TAU) * 0.172, cap: 'bot' });
    // frömagasinet med fönster runt om
    g.m({ c: GRA, r: 0.3 }); g.lathe([[0.1, -0.262], [0.15, -0.26], [0.168, -0.246], [0.172, -0.23], [0.172, -0.07], [0.168, -0.054], [0.15, -0.042], [0.1, -0.04]], 40); g.m({ c: ORANGE, r: 0.34 }); g.lathe([[0.172, -0.092], [0.1745, -0.09], [0.1745, -0.072], [0.172, -0.07]], 40); g.lathe([[0.172, -0.246], [0.1745, -0.244], [0.1745, -0.226], [0.172, -0.224]], 40);
    for (let i = 0; i < 4; i++) { g.push().ry((i + 0.5) * HP).t(0, -0.16, 0.166); g.m({ c: 0x14181c, r: 0.12 }); rund(g, 0.13, 0.085, 0.016, 0.02, { y: -0.0425, n: 1 }); g.m({ c: 0x9a7a4a, l: 'krull', r: 0.8, uv: 2 }); rund(g, 0.108, 0.036, 0.018, 0.01, { y: -0.036, n: 1 }); g.pop(); }
    g.m({ c: on ? 0x35e08a : 0x24402f, e: on ? 5 : 0, r: 0.3 }); g.lathe([[0.118, -0.284], [0.123, -0.28], [0.123, -0.268], [0.118, -0.264]], 34); jarn(g, STALM, 0.38); g.lathe([[0.001, -0.392], [0.108, -0.392], [0.118, -0.38], [0.118, -0.29], [0.1, -0.284]], 34); g.m({ c: 0x8a949e, l: 'metal', m: true, r: 0.32 }); g.lathe([[0.118, -0.345], [0.1205, -0.342], [0.1205, -0.332], [0.118, -0.329]], 34);
  },
  /** Överarmen: från axeln i origo till armbågen i x = L. */
  skorda(g, { on }) {
    const L = ARM.L; g.push().t(0, -0.046, 0).rx(HP); g.m({ c: ORANGE, r: 0.32 }); g.extrude(lank(L, 0.112, 0.086), 0.072, 0.016); g.m({ c: STALM, l: 'metal', r: 0.4 }); g.push().t(0, 0, 0.034); g.extrude(lank(L, 0.082, 0.058), 0.012, 0.004); g.pop(); g.pop();
    g.m({ c: 0xb8c0c8, l: 'metal', m: true, r: 0.3 }); for (const [x, z] of [[0, 0.06], [0, -0.06], [0.45, 0.055], [0.45, -0.055], [L, 0.042], [L, -0.042]] as const) g.cyl(0.008, 0.008, 0.005, 6, { x, y: -0.091, z, cap: 'bot' }); g.only(3, () => { g.m({ c: on ? 0x43e0ff : 0x2a3a44, e: on ? 3.5 : 0, r: 0.3 }); g.box(0.36, 0.003, 0.01, 0, { x: 0.75, y: -0.089, z: 0 }); g.m({ c: 0xf4f1e6, r: 0.5 }); under(g, 0.27, -0.087, 0, () => siffror(g, '07', 0.062, 0, 0, 0.0005)); });
    jarn(g, STALM, 0.4); g.cyl(0.09, 0.08, 0.02, 26, { y: -0.01 }); g.cyl(0.07, 0.066, 0.02, 24, { x: L, y: -0.012 }); g.cyl(0.056, 0.056, 0.07, 22, { x: L, y: -0.152 }); g.m({ c: SVART, l: 'rubber', r: 0.7 }); veck(g, [[0.02, 0.0, 0.03], [0.09, 0.075, 0.035], [0.36, 0.086, 0.03], [0.8, 0.08, 0.02], [L - 0.1, 0.066, 0.01], [L - 0.005, 0.0, 0]], 0.021, 40, 0.005); g.m({ c: ORANGE, r: 0.4 }); for (const x of [0.36, 0.8]) g.box(0.03, 0.09, 0.052, 0.008, { x, y: 0.0, z: 0.025 });
  },
  /** Underarmen: från armbågen i origo till handleden i x = L, med hylsan som stången glider i. */
  skordb(g, { on }) {
    const L = ARM.L; g.push().t(0, -0.182, 0).rx(HP); g.m({ c: ORANGE, r: 0.32 }); g.extrude(lank(L, 0.084, 0.066), 0.06, 0.014); g.m({ c: STALM, l: 'metal', r: 0.4 }); g.push().t(0, 0, 0.028); g.extrude(lank(L - 0.12, 0.056, 0.042), 0.012, 0.004); g.pop(); g.pop(); g.m({ c: 0xb8c0c8, l: 'metal', m: true, r: 0.3 }); for (const [x, z] of [[0, 0.04], [0, -0.04], [0.6, 0.038], [0.6, -0.038]] as const) g.cyl(0.007, 0.007, 0.005, 6, { x, y: -0.222, z, cap: 'bot' });
    g.push().t(L, 0, 0); jarn(g, STALM, 0.36); g.lathe([[0.034, -0.56], [0.046, -0.556], [0.05, -0.546], [0.05, -0.2], [0.05, -0.135], [0.04, -0.125], [0.001, -0.125]], 24); g.m({ c: ORANGE, r: 0.34 }); for (const y of [-0.52, -0.27]) g.lathe([[0.05, y - 0.016], [0.054, y - 0.012], [0.054, y + 0.012], [0.05, y + 0.016]], 24); g.m({ c: on ? 0x35e08a : 0x24402f, e: on ? 5 : 0 }); g.lathe([[0.05, -0.488], [0.0525, -0.486], [0.0525, -0.478], [0.05, -0.476]], 24); g.pop();
    g.m({ c: SVART, l: 'rubber', r: 0.7 }); veck(g, [[0.05, -0.16, 0.05], [0.14, -0.125, 0.085], [0.6, -0.13, 0.09], [L - 0.15, -0.16, 0.085], [L - 0.04, -0.3, 0.07], [L, -0.44, 0.055]], 0.018, 40, 0.0045);
  },
  /** Stången är fyra rör som skjuts ut ur varandra. Överkanten i y = −0.17. */
  skordr(g, { v }) { const r = [0.034, 0.0275, 0.021, 0.015][v] ?? 0.015; g.m({ c: v % 2 ? 0xc6ced6 : 0xaab4be, l: 'metal', m: true, r: 0.22 }); g.cyl(r, r, -0.17 - ARM.ner, 16, { y: ARM.ner }); g.m({ c: STALM, r: 0.5 }); if (v < 3) g.lathe([[r, ARM.ner], [r + 0.004, ARM.ner + 0.002], [r + 0.004, ARM.ner + 0.012], [r, ARM.ner + 0.014]], 16); },
  /** Handen: lampa, sugmunstycke och fästet för bladen. Origo i stångens nederkant. */
  skordt(g, { on }) {
    jarn(g, STALM, 0.38); g.lathe([[0.03, -0.075], [0.044, -0.066], [0.046, -0.03], [0.034, -0.008], [0.014, 0]], 20); g.m({ c: on ? 0x9dffcf : 0x2a4a3a, e: on ? 7 : 0, r: 0.3 }); g.lathe([[0.0455, -0.05], [0.049, -0.047], [0.049, -0.037], [0.0455, -0.034]], 20); g.m({ c: ORANGE, r: 0.4 }); g.box(0.09, 0.022, 0.03, 0.006, { y: -0.092 }); g.push().t(0, -0.075, -0.034).rx(-0.35); g.m({ c: SVART, l: 'rubber', r: 0.7 }); g.lathe([[0.032, -0.06], [0.035, -0.058], [0.024, -0.02], [0.02, 0.0]], 16); g.lathe([[0.019, 0.0], [0.022, -0.02], [0.031, -0.058], [0.032, -0.06]], 16); g.pop();
  },
  /** Ett saxblad. Vrids kring z i origo. */
  skordsax(g) { g.m({ c: 0xd4dce3, l: 'metal', m: true, r: 0.18 }); g.extrude([[-0.012, 0.004], [0.012, 0.004], [0.021, -0.03], [0.02, -0.06], [0.004, -0.092], [-0.001, -0.092], [0.006, -0.06], [0.004, -0.03]].reverse() as [number, number][], 0.006, 0.0015); g.m({ c: STALM, m: true, r: 0.4 }); g.push().rx(HP); g.cyl(0.013, 0.013, 0.014, 12, { y: -0.007 }); g.pop(); },
  /** Hela armen i ett stycke, för ikonen i väskan. */
  skordikon(g, o) {
    RORMOD.skord!(g, o); const v1 = 0.5, v2 = -1.95, L = ARM.L; g.push().t(0, ARM.y, 0).ry(v1); RORMOD.skorda!(g, o); g.push().t(L, 0, 0).ry(v2); RORMOD.skordb!(g, o); g.push().t(L, 0, 0); for (let i = 0; i < 4; i++) { g.push().t(0, -0.1 * (i + 1), 0); RORMOD.skordr!(g, { ...o, v: i }); g.pop(); } g.t(0, ARM.ner - 0.4, 0); RORMOD.skordt!(g, o); for (const s of [-1, 1]) { g.push().t(s * 0.012, -0.088, 0).rz(s * 0.34); if (s < 0) g.ry(Math.PI); RORMOD.skordsax!(g, o); g.pop(); } g.pop(); g.pop(); g.pop();
  },
  // ---------------------------------------------------------------- laströret
  lastare(g) {
    jarn(g, 0x3f474f, 0.5); g.box(0.5, 0.022, 0.5, 0.006); varsel(g, 0, 0.0225, 0.215, 0.49, 0.06, 8); g.m({ c: 0xb8c0c8, l: 'metal', m: true, r: 0.3 }); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.13]) g.cyl(0.016, 0.016, 0.014, 6, { x, y: 0.022, z, cap: 'top' });
    // stolpe med stag
    g.m({ c: 0x4b555f, l: 'metal', r: 0.42 }); g.box(0.09, 1.9, 0.09, 0.012, { y: 0.02, z: -0.19 }); for (const s of [-1, 1]) { g.push().t(s * 0.1, 0.02, -0.19).rz(s * 0.42); g.box(0.022, 0.24, 0.05, 0.004); g.pop(); } g.push().t(0, 0.02, -0.11).rx(-0.42); g.box(0.05, 0.2, 0.022, 0.004); g.pop();
    // uppsamlaren: trumma, kon och lock
    g.m({ c: GRA, r: 0.32 }); g.lathe([[0.082, 1.3], [0.086, 1.32], [0.2, 1.68], [0.205, 1.7], [0.205, 2.0], [0.2, 2.01]], 36); g.m({ c: ORANGE, r: 0.34 }); for (const [y, h] of [[1.7, 0.034], [1.965, 0.02]] as const) g.lathe([[0.2045, y], [0.2095, y + 0.004], [0.2095, y + h - 0.004], [0.2045, y + h]], 36); jarn(g, STALM, 0.4); g.lathe([[0.205, 2.004], [0.216, 2.008], [0.216, 2.034], [0.205, 2.05], [0.12, 2.075], [0.12, 2.096], [0.11, 2.1], [0.001, 2.1]], 36); g.m({ c: 0xb8c0c8, l: 'metal', m: true, r: 0.3 }); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * HP; g.push().ry(a).t(0, 1.985, 0.212); g.box(0.022, 0.05, 0.014, 0.004); g.pop(); }
    jarn(g, STALM, 0.45); for (const y of [1.76, 1.9]) { g.lathe([[0.2045, y - 0.012], [0.2085, y - 0.01], [0.2085, y + 0.01], [0.2045, y + 0.012]], 36); g.box(0.07, 0.03, 0.05, 0.005, { y: y - 0.015, z: -0.2 }); }
    // siktglas med värme i och pil åt det håll varorna åker
    g.push().t(0, 1.835, 0.2); g.m({ c: STALM, m: true, r: 0.35 }); g.push().rx(HP); g.lathe([[0.055, -0.006], [0.06, 0.0], [0.06, 0.014], [0.046, 0.018], [0.045, 0.008]], 24); g.pop(); g.m({ c: 0x3a2a14, e: 0.8, r: 0.08 }); skiva(g, 0, 0, 0.046, 0.009, 20); g.m({ c: 0xffb84a, e: 2.4 }); skiva(g, 0, -0.012, 0.022, 0.0105, 14); g.pop();
    // slangen ut mot bilen
    g.m({ c: SVART, l: 'rubber', r: 0.65 }); veck(g, [[0, 1.31, 0], [0, 1.19, 0.004], [0, 1.06, 0.05], [0, 0.985, 0.16], [0, 0.95, 0.29]], 0.074, 22, 0.011); g.push().t(0, 0.946, 0.3).rx(HP + 0.23); g.m({ c: ORANGE, r: 0.34 }); g.lathe([[0.088, -0.03], [0.092, -0.025], [0.1, 0.06], [0.096, 0.064]], 26); g.m({ c: 0x14171b, r: 0.8 }); g.lathe([[0.096, 0.064], [0.084, -0.02], [0.001, -0.02]], 26); g.pop(); jarn(g, STALM, 0.45); g.lathe([[0.082, 1.288], [0.094, 1.29], [0.094, 1.318], [0.084, 1.322]], 26); g.tube([[0.0, 1.12, -0.15], [0.0, 1.08, -0.06], [0.0, 1.06, -0.01]], 0.013, 7);
    // styrlåda på stolpen
    plast(g, 0x23272d, 0.45); rund(g, 0.13, 0.19, 0.07, 0.012, { x: 0.0, y: 0.52, z: -0.118, n: 2 }); lampa(g, 0x35e08a, -0.035, 0.67, -0.082, true, 0.009); lampa(g, 0xffa52a, 0.0, 0.67, -0.082, false, 0.009); g.m({ c: 0xd8322a, r: 0.35 }); g.push().t(0.035, 0.67, -0.082).rx(HP); g.cyl(0.015, 0.018, 0.012, 14, { cap: 'top' }); g.pop(); g.m({ c: GUL, r: 0.5 }); platt(g, 0, 0.585, 0.1, 0.07, -0.0815); g.m({ c: SVART, r: 0.6 }); platt(g, 0, 0.6, 0.018, 0.034, -0.0808); g.tri(g.vert(-0.026, 0.583, -0.0806, 0, 0, 1, 0, 0), g.vert(0, 0.557, -0.0806, 0, 0, 1, 0, 0), g.vert(0.026, 0.583, -0.0806, 0, 0, 1, 0, 0)); sladd(g, SVART, [[0.02, 0.71, -0.12], [0.06, 0.9, -0.13], [0.06, 1.4, -0.15], [0.05, 1.72, -0.18]], 0.008, { seg: 5, k: 3 });
  },
  // ---------------------------------------------------------------- dörröppnaren. v: 1 = garageport, +2 = styrs av strömmen
  dorrm(g, { on, v }) {
    const port = v % 2 > 0; jarn(g, STALM, 0.45); g.box(port ? 0.66 : 0.52, 0.15, 0.014, 0.004, { y: -0.078, z: -0.063 }); g.m({ c: GRA, r: 0.32 }); rund(g, 0.44, 0.125, 0.118, 0.034, { y: -0.062, n: 3 }); for (const s of [-1, 1]) { g.m({ c: ORANGE, r: 0.34 }); rund(g, 0.034, 0.131, 0.124, 0.034, { x: s * 0.215, y: -0.065, n: 3 }); }
    g.m({ c: 0x12151a, r: 0.1 }); g.push().t(-0.12, -0.012, 0.055).sc(1, 0.8, 0.6); g.sphere(0.034, 16); g.pop(); g.m({ c: on ? 0xff5a3a : 0x3a1a14, e: on ? 3 : 0 }); g.push().t(-0.12, -0.012, 0.0745); g.sphere(0.0045, 8); g.pop(); lampa(g, v > 1 ? 0x2f62ff : 0x35e06a, 0.15, 0.016, 0.0592, on, 0.012); g.only(3, () => { g.m({ c: 0xaab2b9, r: 0.5 }); for (let i = 0; i < 6; i++) g.box(0.12, 0.004, 0.003, 0, { x: 0.03, y: -0.036 + i * 0.013, z: 0.0592 }); });
    if (port) { for (const s of [-1, 1]) { jarn(g, STALM, 0.45); g.box(0.05, 0.11, 0.1, 0.006, { x: s * 1.2, y: -0.055, z: -0.02 }); } } else { g.m({ c: 0x9aa4ae, l: 'metal', m: true, r: 0.28 }); g.cyl(0.021, 0.021, 0.055, 16, { y: -0.115 }); }
  },
  dorra(g) { g.m({ c: 0xb4bec8, l: 'metal', m: true, r: 0.3 }); g.box(LANK, 0.012, 0.03, 0.003, { x: LANK / 2 }); g.cyl(0.026, 0.026, 0.018, 16, { y: -0.003 }); g.m({ c: ORANGE, r: 0.35 }); g.cyl(0.022, 0.022, 0.02, 16, { x: LANK, y: -0.004 }); },
  dorrb(g) { g.m({ c: 0x8f99a3, l: 'metal', m: true, r: 0.3 }); g.box(LANK, 0.012, 0.026, 0.003, { x: LANK / 2, y: -0.016 }); g.m({ c: STALM, m: true, r: 0.4 }); g.cyl(0.018, 0.018, 0.03, 14, { x: LANK, y: -0.03 }); g.box(0.06, 0.01, 0.05, 0.002, { x: LANK, y: -0.032 }); },
  /** Axeln som lindar upp porten. Snurrar kring x. */
  dorraxel(g) { g.push().rz(-HP); g.m({ c: 0xb4bec8, l: 'metal', m: true, r: 0.28 }); g.cyl(0.017, 0.017, 2.44, 12, { y: -1.22 }); for (const s of [-1, 1]) { g.m({ c: STALM, l: 'metal', m: true, r: 0.4 }); g.lathe([[0.02, s * 1.06 - 0.05], [0.058, s * 1.06 - 0.05], [0.058, s * 1.06 - 0.04], [0.044, s * 1.06 - 0.036], [0.044, s * 1.06 + 0.036], [0.058, s * 1.06 + 0.04], [0.058, s * 1.06 + 0.05], [0.02, s * 1.06 + 0.05]], 20, { hard: true }); g.m({ c: ORANGE, r: 0.4 }); g.box(0.012, 0.102, 0.012, 0, { x: 0.053, y: s * 1.06 - 0.051 }); } g.m({ c: ORANGE, r: 0.4 }); for (const y of [-0.7, 0.7]) g.box(0.036, 0.03, 0.036, 0.004, { y, c: true }); g.pop(); },
};
