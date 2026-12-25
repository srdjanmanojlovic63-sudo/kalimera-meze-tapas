/** Byggklossar för stora modeller: mjuka skal, hjul, fönster, räcken och stegar. */
import type { Rng } from '../../shared/rng.ts';
import { FL_NIGHT, mixc, shade, type Geo, type MatOpt } from './geo.ts';

export const HP = Math.PI / 2, TAU = Math.PI * 2;
export const lack = (g: Geo, c: number, r = 0.36) => g.m({ c, l: 'metal', r });
export const krom = (g: Geo) => g.m({ c: 0xd2d8da, l: 'metal', r: 0.18, m: true });
export const gummi = (g: Geo, c = 0x1b1d1f) => g.m({ c, l: 'rubber', r: 0.8 });
export const glas = (g: Geo) => g.m({ c: 0x1b2b34, r: 0.05 });

/** Rundad rektangel i xy, motsols sedd från +z. x mitt i, y från y0 till y1, r = hörnradie uppe och rb nere (0 = skarpt hörn). */
export function rrect(w: number, y0: number, y1: number, r: number, n = 3, rb = r): number[][] {
  const P: number[][] = [], x = w / 2, arc = (cx: number, cy: number, R: number, a0: number) => { if (R < 1e-4) { P.push([cx, cy], [cx, cy]); return; } for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * HP; P.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } };
  arc(x - rb, y0 + rb, rb, -HP); arc(x - r, y1 - r, r, 0); arc(r - x, y1 - r, r, HP); arc(rb - x, y0 + rb, rb, Math.PI); return P;
}
/** Välvt tak: platt undersida och en båge ovanpå, motsols sett från +z. */
export function valv(w: number, y0: number, h: number, n = 8, side = 0.06): number[][] { const P: number[][] = [[w / 2, y0], [w / 2, y0], [w / 2, y0 + side]]; for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI; P.push([(Math.cos(a) * w) / 2, y0 + side + Math.sin(a) ** 0.8 * (h - side)]); } P.push([-w / 2, y0 + side], [-w / 2, y0], [-w / 2, y0]); return P; }
/** Ellips i xy. */
export const oval = (rx: number, ry: number, cy = 0, n = 14): number[][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * rx, cy + Math.sin((i / n) * TAU) * ry]);
export const vid = (P: number[][], z: number): number[][] => P.map((p) => [p[0]!, p[1]!, z]);

/** Mjukt skal genom tvärsnitt som ligger efter varandra längs +z (varje snitt motsols sett från +z). Två lika punkter eller snitt i följd ger en skarp kant. caps: '0' stänger början, '1' slutet. */
export function loft(g: Geo, S: number[][][], caps = '01', open = false): void {
  const n = S.length, m = S[0]!.length, J = open ? m - 1 : m, N = S.map((s) => s.map(() => [0, 0, 0])), dist = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!), ref = S[n >> 1]!, U = [0], V = [0], F: [number, number][] = [];
  for (let j = 1; j <= J; j++) U.push(U[j - 1]! + dist(ref[j % m]!, ref[j - 1]!)); for (let i = 1; i < n; i++) V.push(V[i - 1]! + (dist(S[i]![0]!, S[i - 1]![0]!) + dist(S[i]![m >> 1]!, S[i - 1]![m >> 1]!)) / 2);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < J; j++) { const k = (j + 1) % m, a = S[i]![j]!, b = S[i]![k]!, c = S[i + 1]![k]!, d = S[i + 1]![j]!, p = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!], q = [d[0]! - b[0]!, d[1]! - b[1]!, d[2]! - b[2]!], v = [p[1]! * q[2]! - p[2]! * q[1]!, p[2]! * q[0]! - p[0]! * q[2]!, p[0]! * q[1]! - p[1]! * q[0]!]; if (Math.hypot(v[0]!, v[1]!, v[2]!) < 1e-6) continue; F.push([i, j]); for (const t of [N[i]![j]!, N[i]![k]!, N[i + 1]![k]!, N[i + 1]![j]!]) for (let e = 0; e < 3; e++) t[e]! += v[e]!; }
  const id = new Map<number, number>(), at = (i: number, j: number): number => { const k = i * (m + 1) + j; let q = id.get(k); if (q === undefined) { const p = S[i]![j % m]!, w = N[i]![j % m]!; q = g.vert(p[0]!, p[1]!, p[2]!, w[0]!, w[1]!, w[2]!, U[j]!, V[i]!); id.set(k, q); } return q; };
  for (const [i, j] of F) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); g.tri(a, b, c); g.tri(a, c, d); }
  const cap = (s: number[][], s1: number) => { const c = [0, 0, 0]; for (const p of s) for (let e = 0; e < 3; e++) c[e]! += p[e]! / s.length; const v = [0, 0, 0]; for (let j = 0; j < s.length; j++) { const a = s[j]!, b = s[(j + 1) % s.length]!; v[0]! += (a[1]! - b[1]!) * (a[2]! + b[2]!); v[1]! += (a[2]! - b[2]!) * (a[0]! + b[0]!); v[2]! += (a[0]! - b[0]!) * (a[1]! + b[1]!); } const l = (Math.hypot(v[0]!, v[1]!, v[2]!) || 1) * s1, P = (p: number[]) => g.vert(p[0]!, p[1]!, p[2]!, v[0]! / l, v[1]! / l, v[2]! / l, p[0]!, p[1]!), o = P(c), I = s.map(P); for (let j = 0; j < s.length; j++) { const a = I[j]!, b = I[(j + 1) % s.length]!; if (dist(s[j]!, s[(j + 1) % s.length]!) < 1e-6) continue; if (s1 > 0) g.tri(o, a, b); else g.tri(o, b, a); } };
  if (caps.includes('0')) cap(S[0]!, -1); if (caps.includes('1')) cap(S[n - 1]!, 1);
}
/** Ritar f med full upplösning nära och grövre på håll. */
export function mjuk(g: Geo, f: (n: number) => void, hi = 3, lo = 1): void { g.only(1, () => f(hi)); g.only(6, () => f(lo)); }

/** Hjul med däck och fälg. Axeln ligger längs x och s = ±1 pekar utåt. klack = antal traktorklackar. */
export function wheel(g: Geo, x: number, y: number, z: number, R: number, W: number, s: number, o: { rim?: number; rr?: number; hub?: number; deep?: number; bolt?: number; klack?: number; seg?: number; ry?: number; vit?: boolean } = {}): void {
  const rr = o.rr ?? R * 0.6, d = o.deep ?? W * 0.28, seg = o.seg ?? 20, h = W / 2, hub = rr * 0.34; g.push().t(x, y, z); if (o.ry) g.ry(o.ry); g.rz(-s * HP);
  gummi(g); g.lathe([[rr, -h], [R * 0.88, -h], [R * 0.97, -h * 0.72], [R, -h * 0.4], [R, h * 0.4], [R * 0.97, h * 0.72], [R * 0.88, h], [rr, h * 0.96]], seg); if (o.vit) { g.m({ c: 0xf0ece0, r: 0.7 }); g.only(3, () => { g.lathe([[R * 0.86, h + 0.004], [R * 0.72, h + 0.004]], seg); }); }
  lack(g, o.rim ?? 0xc8cdcf, 0.35); g.lathe([[rr * 1.02, h * 0.9], [rr * 1.02, h * 1.02], [rr * 0.93, h * 1.02], [rr * 0.86, h - d], [hub * 1.5, h - d], [hub, h - d * 0.35], [hub * 0.55, h - d * 0.1], [0.001, h - d * 0.1]], seg, { hard: true }); g.cyl(rr * 0.98, rr * 0.98, 0.01, 10, { y: -h, cap: 'bot' });
  g.only(1, () => { const b = o.bolt ?? 5; g.m({ c: 0x34393d, l: 'metal', r: 0.4 }); for (let i = 0; i < b; i++) { const a = (i / b) * TAU; g.cyl(rr * 0.055, rr * 0.055, d * 0.4, 6, { x: Math.sin(a) * rr * 0.6, y: h - d, z: Math.cos(a) * rr * 0.6, cap: 'top' }); } });
  if (o.klack) { gummi(g, 0x202325); g.only(3, () => { for (let i = 0; i < o.klack!; i++) for (const q of [-1, 1]) g.push().ry(((i + (q > 0 ? 0.5 : 0)) / o.klack!) * TAU).t(0, q * h * 0.44, R * 0.99).rz(q * 0.75).box(R * 0.1, h * 1.15, R * 0.09, 0.01, { c: true }).pop(); }); } g.pop();
}
/** Fönster med mörk list. Mitten vid (x,y,z), vänt åt ry. ljus > 0 lyser på natten. */
export function ruta(g: Geo, w: number, h: number, x: number, y: number, z: number, ry = 0, rx = 0, ljus = 0, list = 0x15191c): void { g.push().t(x, y, z); if (ry) g.ry(ry); if (rx) g.rx(rx); gummi(g, list); g.box(w + 0.09, h + 0.09, 0.05, 0.02, { c: true }); if (ljus) g.m({ c: 0xffd9a0, e: ljus, r: 0.1, f: FL_NIGHT }); else glas(g); g.box(w, h, 0.05, 0.015, { c: true, z: 0.014 }); g.pop(); }
/** Räcke längs en bana av fotpunkter: stolpar, överliggare och mellanliggare. */
export function rail(g: Geo, P: number[][], h = 1, r = 0.022, mid = 1, posts = true): void { const up = (y: number) => P.map((p) => [p[0]!, p[1]! + y, p[2]!]); g.tube(up(h), r * 1.15, 6); for (let k = 1; k <= mid; k++) g.tube(up((h * k) / (mid + 1)), r * 0.8, 4); if (posts) for (const p of P) g.cyl(r, r, h, 5, { x: p[0], y: p[1], z: p[2], cap: 'none' }); }
/** Punkter med jämnt avstånd mellan två punkter. */
export const steg = (a: number[], b: number[], n: number): number[][] => Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map((k) => a[k]! + ((b[k]! - a[k]!) * i) / n));
/** Stege rakt upp från (x,y,z), pinnarna längs x (före vridning). */
export function stege(g: Geo, x: number, y: number, z: number, h: number, w = 0.42, ry = 0, r = 0.02): void { g.push().t(x, y, z); if (ry) g.ry(ry); for (const s of [-1, 1]) g.cyl(r, r, h, 5, { x: (s * w) / 2, cap: 'none' }); g.only(3, () => { for (let q = 0.2; q < h; q += 0.3) g.push().t(-w / 2, q, 0).rz(-HP).cyl(r * 0.8, r * 0.8, w, 4, { cap: 'none' }).pop(); }); g.pop(); }
/** Strålkastare: kromring och lampa vid (x,y,z), vänd åt ry. */
export function lykta(g: Geo, x: number, y: number, z: number, r: number, ry = 0, e = 5, c = 0xfff0c8, f = 0): void { g.push().t(x, y, z); if (ry) g.ry(ry); g.rx(HP); krom(g); g.cyl(r * 1.22, r * 1.12, r * 0.5, 14, { y: -r * 0.2 }); g.m({ c, e, f }); g.cyl(r, r * 0.86, r * 0.16, 12, { y: r * 0.3, cap: 'top' }); g.pop(); }
const SEG: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', S: 'afgcd', E: 'afged', N: 'efabc', R: 'efab' };
/** Schablonsiffror av små plattor, mittpunkt i origo, framsidan mot +z. */
export function siffror(g: Geo, t: string, h: number, x: number, y: number, z: number, ry = 0): void { const w = h * 0.52, k = h * 0.15, step = w + k * 1.5; g.push().t(x, y, z); if (ry) g.ry(ry); g.t(-((t.length - 1) * step) / 2, 0, 0); for (const c of t) { for (const s of SEG[c] ?? '') { const H = 'adg'.includes(s), px = H ? 0 : ('bc'.includes(s) ? 1 : -1) * (w / 2 - k / 2), py = H ? (s === 'a' ? 1 : s === 'd' ? -1 : 0) * (h / 2 - k / 2) : ('bf'.includes(s) ? 1 : -1) * (h / 4 - k / 8); g.box(H ? w : k, H ? k : h / 2 + k / 4, 0.012, 0, { c: true, x: px, y: py }); } g.t(step, 0, 0); } g.pop(); }
/** Boggi med n axlar kring z: hjul, axellådor, fjädrar och sidoram. */
export function boggi(g: Geo, z: number, n: number, R = 0.46, gap = 1.15): void {
  g.push().t(0, 0.24, z); const Z = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap), L = gap * (n - 1) / 2 + 0.42;
  for (const q of Z) { g.m({ c: 0x4a5054, l: 'metal', r: 0.35, m: true }); g.push().t(-0.86, R, q).rz(-HP).cyl(0.07, 0.07, 1.72, 7, { cap: 'none' }).pop(); for (const s of [-1, 1]) { g.push().t(s * 0.7, R, q).rz(-s * HP); g.lathe([[R + 0.035, -0.07], [R + 0.035, -0.035], [R, -0.03], [R - 0.01, 0.07], [R * 0.82, 0.07], [R * 0.76, 0.03], [R * 0.34, 0.025], [R * 0.3, 0.09], [0.001, 0.09]], 18, { hard: true }); g.pop(); } }
  for (const s of [-1, 1]) { lack(g, 0x2b3034, 0.6); g.push().t(s * 1.0, 0, 0).ry(-HP); g.extrude([[-L, 0.5], [-L + 0.2, 0.42], [L - 0.2, 0.42], [L, 0.5], [L, 0.72], [L - 0.28, 0.8], [0.4, 0.62], [-0.4, 0.62], [-L + 0.28, 0.8], [-L, 0.72]], 0.1, 0.015); g.pop(); for (const q of Z) { g.box(0.2, 0.26, 0.26, 0.03, { x: s * 1.03, y: R - 0.13, z: q }); g.m({ c: 0x8a9296, l: 'metal', r: 0.4 }); g.cyl(0.07, 0.07, 0.03, 8, { x: s * 1.13, y: R, z: q, rz: -s * HP, cap: 'top' }); lack(g, 0x2b3034, 0.6); g.only(3, () => { for (const e of [-0.17, 0.17]) g.cyl(0.055, 0.055, 0.26, 7, { x: s * 0.98, y: 0.62, z: q + e, cap: 'none' }); }); } } g.box(1.8, 0.2, 0.5, 0.03, { y: 0.62 }); g.pop();
}
/** Buffertar, koppel och slangar vid vagnsände: z = ändplåten, s = åt vilket håll. */
export function buffert(g: Geo, z: number, s: number, balk = 0xb8362a): void { lack(g, balk, 0.5); g.box(2.6, 0.38, 0.12, 0.02, { y: 0.88, z }); for (const x of [-0.86, 0.86]) { g.m({ c: 0x34393d, l: 'metal', r: 0.4 }); g.push().t(x, 1.06, z).rx(s * HP).cyl(0.1, 0.1, 0.16, 9, { cap: 'none' }).cyl(0.07, 0.07, 0.26, 8, { cap: 'none' }).cyl(0.2, 0.2, 0.035, 14, { y: 0.24, bev: 0.01 }).pop(); } g.m({ c: 0x23282b, l: 'metal', r: 0.45 }); g.box(0.12, 0.16, 0.26, 0.02, { y: 0.96, z: z + s * 0.14 }); g.only(1, () => { for (const x of [-0.42, 0.42]) g.tube([[x, 0.95, z + s * 0.05], [x, 0.8, z + s * 0.16], [x * 0.92, 0.6, z + s * 0.18]], 0.022, 5); }); }
const mix = (a: number, b: number, t: number) => a + (b - a) * t, mjukt = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** Rundat hus (däckshus, hytt, tak): väggar från y0 till y1 runt en rundad rektangel, z0 akter och z1 för. tak = färg på ovansidan. */
export function hus(g: Geo, w: number, z0: number, z1: number, y0: number, y1: number, rf: number, ra: number, tak?: () => void, botten = false): void { mjuk(g, (n) => { g.push().rx(-HP); const P = rrect(w, -z1, -z0, ra, n, rf), a = vid(P, y0), b = vid(P, y1); loft(g, [a, b], (botten ? '0' : '') + (tak ? '' : '1')); g.pop(); }, 4, 2); if (tak) { tak(); mjuk(g, (n) => { g.push().rx(-HP); const b = vid(rrect(w, -z1, -z0, ra, n, rf), y1); loft(g, [b, b], '1'); g.pop(); }, 4, 1); } }
/** Båtskrov med mjuka linjer. Fören mot +z, vattenlinjen vid y = 0. band = färgfält från vattenlinjen (0) till relingen (1). */
export interface SkrovO { L: number; B: number; h: number; kol: number; dk?: number; lo: number; band: [number, number, number][]; wl?: number; ut?: 'metal' | 'planks'; dack?: () => void; inn?: number; aft?: number; upp?: number; aupp?: number; rake?: number; t0?: number; reling?: number; rr?: number; sh?: (t: number) => number; n?: number; slag?: number; ro?: number }
export function skrov(g: Geo, o: SkrovO): { X: (t: number, y: number) => number; P: (t: number, y: number, s?: number) => number[]; top: (t: number) => number } {
  const { L, B, h, kol } = o, aft = o.aft ?? 0.85, t0 = o.t0 ?? 0.45, wl = o.wl ?? 0.14, up = o.upp ?? h * 0.6, au = o.aupp ?? h * 0.1, rake = o.rake ?? L * 0.08, sl = o.slag ?? 0.36, top = o.sh ?? ((t: number) => h + au * Math.max(0, (0.3 - t) / 0.3) ** 2 + up * Math.max(0, (t - 0.38) / 0.62) ** 2);
  const pl = (t: number, p: number, q: number) => mix(aft, 1, mjukt(t / 0.32)) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - t0) / (1 - t0)), p)), q), ky = (t: number) => -kol * (1 - 0.6 * Math.max(0, (t - 0.6) / 0.4) ** 2), V = (t: number, y: number) => Math.min(1, Math.max(0, (y - ky(t)) / (top(t) - ky(t))));
  const X = (t: number, y: number) => { const v = V(t, y), b = mix(pl(t, 1.7, 0.95), pl(t, 2.4, 0.6), v ** 1.2); return (B / 2) * b * (v < sl ? Math.sqrt(1 - (1 - v / sl) ** 2) : 1); }, P = (t: number, y: number, s = 1) => { const v = 1 - V(t, y); return [s * X(t, y), y, -L / 2 + t * L - v ** 1.3 * rake * mjukt((t - 0.5) / 0.5) + v * rake * 0.25 * mjukt((0.3 - t) / 0.3)]; };
  const T = (n: number) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return u * (1.25 - 0.25 * u); }), sida = (n: number, k: number, ya: (t: number) => number, yb: (t: number) => number, th = 0) => { for (const s of [1, -1]) loft(g, T(n).map((t) => Array.from({ length: k + 1 }, (_, j) => { const u = (s > 0) !== th > 0 ? j / k : 1 - j / k, q = P(t, mix(ya(t), yb(t), u), s); if (th) q[0] = s * Math.max(0, Math.abs(q[0]!) - th); return q; })), '', true); }, akter = (k: number, ya: number, yb: number) => { const R = Array.from({ length: k + 1 }, (_, j) => P(0, mix(ya, yb, j / k))), S = [...R, ...R.map((q) => [-q[0]!, q[1]!, q[2]!]).reverse()]; loft(g, [S, S], '0'); };
  const f = (n: number, k: number) => { const l = o.ut ?? 'metal', ro = o.ro ?? 0.42; g.m({ c: o.lo, l, r: 0.6 }); sida(n, k + 1, ky, () => wl); akter(k + 1, ky(0), wl); for (const [a, b, c] of o.band) { g.m({ c, l, r: ro }); const ya = (t: number) => mix(wl, top(t), a), yb = (t: number) => mix(wl, top(t), b); sida(n, Math.max(1, Math.round((b - a) * k)), ya, yb); akter(Math.max(1, Math.round((b - a) * k)), ya(0), yb(0)); } if (o.dk !== undefined) { const dk = o.dk, th = 0.07; g.m({ c: o.inn ?? 0xf0ece0, l, r: 0.6 }); sida(n, 1, () => dk, top, th); const a0 = P(0, top(0)), a1 = P(0, dk); g.quad([a1[0]! * -1, dk, a1[2]! + th], [a1[0]!, dk, a1[2]! + th], [a0[0]!, a0[1]!, a0[2]! + th], [-a0[0]!, a0[1]!, a0[2]! + th]); if (o.dack) o.dack(); else g.m({ c: 0xb08a5c, l: 'planks', r: 0.8 }); const Q = T(n).map((t) => P(t, dk)); for (let i = 0; i < n; i++) { const a = Q[i]!, b = Q[i + 1]!, xa = Math.max(0, a[0]! - th * 0.5), xb = Math.max(0, b[0]! - th * 0.5); g.quad([-xb, dk, b[2]!], [xb, dk, b[2]!], [xa, dk, a[2]!], [-xa, dk, a[2]!], 0, a[2]!, xa * 2, b[2]!); } } };
  g.only(1, () => f(o.n ?? 22, 5)); g.only(6, () => f(Math.ceil((o.n ?? 22) / 2), 2)); if (o.rr !== 0) { const r = o.rr ?? 0.05, W = T(16).map((t) => P(t, top(t))); if (o.reling !== undefined) g.m({ c: o.reling, l: 'grain', r: 0.5 }); else lack(g, 0xe8e2d2, 0.4); g.tube([...W, ...W.slice(0, -1).reverse().map((q) => [-q[0]!, q[1]!, q[2]!])], r, 6, true); }
  return { X, P, top };
}
/** Rep som hänger mellan två punkter. */
export function tross(g: Geo, a: number[], b: number[], sag = 0.4, r = 0.03, c = 0xd8c49a): void { g.m({ c, l: 'knit', r: 0.9 }); g.tube(steg(a, b, 9).map((p, i) => [p[0]!, p[1]! - Math.sin((i / 9) * Math.PI) * sag, p[2]!]), r, 5); }
/** Livboj i rött och vitt, mitten vid (x,y,z), vänd åt ry. */
export function livboj(g: Geo, x: number, y: number, z: number, ry = 0, R = 0.3): void { g.push().t(x, y, z); if (ry) g.ry(ry); for (let i = 0; i < 8; i++) { g.m({ c: i % 2 ? 0xf6f2e8 : 0xe2452a, r: 0.6 }); g.tube(Array.from({ length: 4 }, (_, k) => { const q = ((i + k / 3) / 8) * TAU; return [Math.sin(q) * R, Math.cos(q) * R, 0]; }), R * 0.22, 6); } g.pop(); }
/** Runt fönster med mässingsring. */
export function ventil(g: Geo, x: number, y: number, z: number, ry: number, r = 0.17, ljus = 0): void { g.push().t(x, y, z).ry(ry).rx(HP); g.m({ c: 0xc79a4a, m: true, r: 0.3 }); g.cyl(r * 1.25, r * 1.18, 0.05, 14, { y: -0.01 }); if (ljus) g.m({ c: 0xffd9a0, e: ljus, r: 0.1, f: FL_NIGHT }); else glas(g); g.cyl(r, r, 0.01, 12, { y: 0.036, cap: 'top' }); g.pop(); }
/** Fackverksbalk mellan två punkter: fyra stänger och snedstag. w och h är tvärmåtten i början, k = hur stor den är i slutet. */
export function fack(g: Geo, a: number[], b: number[], w: number, h: number, n: number, r: number, k = 1, r2 = r * 0.55): void {
  const d = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], l = Math.hypot(d[0]!, d[1]!, d[2]!), t = d.map((q) => q / l), up = Math.abs(t[1]!) > 0.95 ? [0, 0, 1] : [0, 1, 0], sx = [up[1]! * t[2]! - up[2]! * t[1]!, up[2]! * t[0]! - up[0]! * t[2]!, up[0]! * t[1]! - up[1]! * t[0]!], sl = Math.hypot(sx[0]!, sx[1]!, sx[2]!), X = sx.map((q) => q / sl), Y = [t[1]! * X[2]! - t[2]! * X[1]!, t[2]! * X[0]! - t[0]! * X[2]!, t[0]! * X[1]! - t[1]! * X[0]!], C = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
  const p = (u: number, c: number[]) => { const q = 1 + (k - 1) * u; return [0, 1, 2].map((e) => a[e]! + d[e]! * u + (X[e]! * c[0]! * w * q) / 2 + (Y[e]! * c[1]! * h * q) / 2); }; for (const c of C) g.tube([p(0, c), p(1, c)], r, 6); g.only(3, () => { for (let i = 0; i < n; i++) for (let e = 0; e < 4; e++) { const c = C[(e + (i % 2)) % 4]!, c2 = C[(e + 1 + (i % 2)) % 4]!; if ((e + i) % 2) g.tube([p(i / n, c), p((i + 1) / n, c2)], r2, 4); else g.tube([p(i / n, c2), p((i + 1) / n, c)], r2, 4); } }); g.only(1, () => { for (let i = 1; i < n; i++) for (let e = 0; e < 4; e++) g.tube([p(i / n, C[e]!), p(i / n, C[(e + 1) % 4]!)], r2, 4); });
}
/** Varningsränder: gula och svarta fält runt en stolpe med tvärsnittet w × d. */
export function rander(g: Geo, x: number, y: number, z: number, w: number, d: number, n = 5, h = 0.22): void { for (let i = 0; i < n; i++) { lack(g, i % 2 ? 0x1b1d1f : 0xf2c230, 0.5); g.box(w + 0.02, h, d + 0.02, 0, { x, y: y + i * h, z, skip: i ? 'bt' : 'b' }); } }
export { shade };

// ---------------------------------------------------------------- mjuka former för möbler och maskiner
export interface Lage { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number }
const lage = (g: Geo, o: Lage, dy = 0) => { g.push().t(o.x ?? 0, (o.y ?? 0) + dy, o.z ?? 0); if (o.ry) g.ry(o.ry); if (o.rx) g.rx(o.rx); if (o.rz) g.rz(o.rz); };
const nrm = (a: number[]): number[] => { const l = Math.sqrt(a[0]! * a[0]! + a[1]! * a[1]! + a[2]! * a[2]!) || 1; return [a[0]! / l, a[1]! / l, a[2]! / l]; };
const farg = (g: Geo, c: number) => { g.cr = (c >> 16) & 255; g.cg = (c >> 8) & 255; g.cb = c & 255; };
/** Sex sidor: normal, u och v med u × v = normalen. */
const SIDOR = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]] as const;
/** Låda med helt runda, mjuka kanter. Origo mitt i botten. r = kantradie, n = hur fint kanten delas, topp och sida = hur mycket ytorna buktar ut (m rutor), ao = mörkare nertill. */
export function rund(g: Geo, w: number, h: number, d: number, r: number, o: Lage & { n?: number; m?: number; topp?: number; sida?: number; ao?: number; skip?: string } = {}): void {
  const H = [w / 2, h / 2, d / 2], R = Math.min(r, H[0]! * 0.98, H[1]! * 0.98, H[2]! * 0.98), ca = g.ca; lage(g, o, h / 2); const lv = g.lod ? g.level(w, h, d) : 7;
  const rita = (n: number, m: number) => SIDOR.forEach(([N, U, V], q) => {
    if (o.skip?.includes('ewtbsn'[q]!)) return; const dim = (a: readonly number[]) => Math.abs(a[0]!) * H[0]! + Math.abs(a[1]!) * H[1]! + Math.abs(a[2]!) * H[2]!, hn = dim(N), iu = dim(U) - R, iv = dim(V) - R, bk = q === 2 ? o.topp ?? 0 : q === 3 ? 0 : o.sida ?? 0, k = bk ? m : 1;
    const ax = (I: number): [number, number, number][] => { const L: [number, number, number][] = []; for (let i = n; i > 0; i--) L.push([-I, -Math.tan((i / n) * HP * 0.5), -(i / n) * HP * 0.5]); for (let i = 0; i <= k; i++) L.push([-I + (2 * I * i) / k, 0, 0]); for (let i = 1; i <= n; i++) L.push([I, Math.tan((i / n) * HP * 0.5), (i / n) * HP * 0.5]); return L; };
    const A = ax(iu), B = ax(iv), id: number[][] = []; for (const [u, au, fu] of A) { const row: number[] = []; for (const [v, av, fv] of B) { const D = nrm([0, 1, 2].map((e) => N[e]! + U[e]! * au + V[e]! * av)); let b = 0, bu = 0, bv = 0; if (bk && !au && !av && iu > 1e-4 && iv > 1e-4) { const s = u / iu, t = v / iv, p = 1 - s * s, z = 1 - t * t; b = bk * p * p * z * z; bu = (-4 * bk * s * p * z * z) / iu; bv = (-4 * bk * t * z * p * p) / iv; } const P = [0, 1, 2].map((e) => U[e]! * u + V[e]! * v + N[e]! * (hn - R + b) + D[e]! * R), M = b || bu || bv ? [0, 1, 2].map((e) => N[e]! - U[e]! * bu - V[e]! * bv) : D; if (o.ao) g.ca = Math.round(ca * (1 - o.ao * Math.max(0, 0.5 - P[1]! / h) ** 1.5)); row.push(g.vert(P[0]!, P[1]!, P[2]!, M[0]!, M[1]!, M[2]!, u + fu * R, v + fv * R)); } id.push(row); }
    for (let i = 1; i < id.length; i++) for (let j = 1; j < B.length; j++) { const a = id[i - 1]![j - 1]!, b = id[i]![j - 1]!, c = id[i]![j]!, e = id[i - 1]![j]!; g.tri(a, b, c); g.tri(a, c, e); }
  });
  g.only(lv & 1, () => rita(o.n ?? 2, o.m ?? 5)); if (g.lod) g.only(lv & 6, () => rita(1, 2)); g.ca = ca; g.pop();
}
/** Kropp med rundad rektangel som tvärsnitt, som en svarvad form fast fyrkantig. P = [utbuktning från måttet, höjd, färg] nerifrån och upp. Kanten blir skarp där profilen svänger tvärt. */
export function rskal(g: Geo, w: number, d: number, R: number, P: (readonly [number, number, number?])[], o: Lage & { n?: number; caps?: string } = {}): void {
  lage(g, o); const caps = o.caps ?? 'bt', dir = P.slice(1).map((p, i) => { const e = p[0] - P[i]![0], y = p[1] - P[i]![1], l = Math.sqrt(e * e + y * y) || 1; return [y / l, -e / l] as const; });
  const rita = (n: number) => {
    const pt = (e: number): number[][] => { const q = Math.max(0, R + e), f = Math.min(0, R + e), L: number[][] = []; for (let c = 0; c < 4; c++) { const sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1, cx = sx * (w / 2 - R + f), cz = sz * (d / 2 - R + f); for (let i = 0; i <= n; i++) { const a = c * HP + (i / n) * HP; L.push([cx + Math.cos(a) * q, cz + Math.sin(a) * q, Math.cos(a), Math.sin(a)]); } } return L; };
    const ref = pt(0), U = [0]; for (let i = 1; i <= ref.length; i++) { const a = ref[i % ref.length]!, b = ref[i - 1]!; U.push(U[i - 1]! + Math.sqrt((a[0]! - b[0]!) ** 2 + (a[1]! - b[1]!) ** 2)); }
    let v = 0; const rad = (k: number, ny: readonly number[]): number[] => { const p = P[k]!, L = pt(p[0]); if (p[2] !== undefined) farg(g, p[2]); return Array.from({ length: L.length + 1 }, (_, i) => { const q = L[i % L.length]!; return g.vert(q[0]!, p[1], q[1]!, q[2]! * ny[0]!, ny[1]!, q[3]! * ny[0]!, -U[i]!, v); }); };
    const mitt = (k: number): readonly number[] => { const a = dir[k - 1], b = dir[k]; return !a ? b! : !b ? a : [a[0] + b[0], a[1] + b[1]]; }, skarp = (k: number) => { const a = dir[k - 1], b = dir[k]; return !!a && !!b && a[0] * b[0] + a[1] * b[1] < 0.72; };
    let lo = rad(0, dir[0]!); for (let k = 0; k < dir.length; k++) { const p = P[k]!, q = P[k + 1]!; v += Math.sqrt((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2); const hi = rad(k + 1, skarp(k + 1) ? dir[k]! : mitt(k + 1)); for (let i = 1; i < lo.length; i++) { g.tri(lo[i - 1]!, hi[i]!, lo[i]!); g.tri(lo[i - 1]!, hi[i - 1]!, hi[i]!); } lo = skarp(k + 1) ? rad(k + 1, dir[k + 1]!) : hi; }
    for (const [k, s, c] of [[0, -1, 'b'], [P.length - 1, 1, 't']] as const) { if (!caps.includes(c)) continue; const p = P[k]!, L = pt(p[0]); if (p[2] !== undefined) farg(g, p[2]); const o0 = g.vert(0, p[1], 0, 0, s, 0, 0, 0), I = L.map((q) => g.vert(q[0]!, p[1], q[1]!, 0, s, 0, q[0]!, q[1]!)); for (let i = 0; i < I.length; i++) { const a = I[i]!, b = I[(i + 1) % I.length]!; if (s > 0) g.tri(o0, b, a); else g.tri(o0, a, b); } }
  };
  g.only(1, () => rita(o.n ?? 4)); if (g.lod) g.only(6, () => rita(1)); g.pop();
}
/** Yta av punkter f(u, v), u och v går 0–1. Framsidan är åt det håll u × v pekar. Texturen läggs i meter. ao = mörkning, col = färg per punkt. */
export function yta(g: Geo, nu: number, nv: number, f: (u: number, v: number) => number[], o: { wrap?: boolean; col?: (u: number, v: number) => number; ao?: (u: number, v: number) => number; both?: boolean; /** rutor som ska vara öppna */ hal?: (i: number, j: number) => boolean; /** rutor som delas längs den andra diagonalen (så att veck följer kanterna) */ snett?: (i: number, j: number) => boolean } = {}): void {
  const P: number[][][] = [], ca = g.ca; for (let i = 0; i <= nu; i++) { P.push([]); for (let j = 0; j <= nv; j++) P[i]!.push(f(i / nu, j / nv)); } const dist = (a: number[], b: number[]) => Math.sqrt((a[0]! - b[0]!) ** 2 + (a[1]! - b[1]!) ** 2 + (a[2]! - b[2]!) ** 2), U = [0], V = [0], jm = nv >> 1, im = nu >> 1;
  for (let i = 1; i <= nu; i++) U.push(U[i - 1]! + dist(P[i]![jm]!, P[i - 1]![jm]!)); for (let j = 1; j <= nv; j++) V.push(V[j - 1]! + dist(P[im]![j]!, P[im]![j - 1]!)); const sidor = o.both ? [1, -1] : [1];
  for (const s of sidor) {
    const id = P.map((row, i) => row.map((p, j) => { const a = o.wrap && i === 0 ? P[nu - 1]![j]! : P[Math.max(0, i - 1)]![j]!, b = o.wrap && i === nu ? P[1]![j]! : P[Math.min(nu, i + 1)]![j]!, c = row[Math.max(0, j - 1)]!, d = row[Math.min(nv, j + 1)]!, u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], v = [d[0]! - c[0]!, d[1]! - c[1]!, d[2]! - c[2]!], n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]; if (Math.abs(n[0]!) + Math.abs(n[1]!) + Math.abs(n[2]!) < 1e-12) n[1] = 1; if (o.col) farg(g, o.col(i / nu, j / nv)); if (o.ao) g.ca = Math.round(ca * Math.max(0, Math.min(1, o.ao(i / nu, j / nv)))); return g.vert(p[0]!, p[1]!, p[2]!, n[0]! * s, n[1]! * s, n[2]! * s, U[i]!, V[j]!); }));
    const nat = (di: number, dj: number) => { for (let i = 0; i + di <= nu; i += di) for (let j = 0; j + dj <= nv; j += dj) { if (o.hal?.(i, j)) continue; const a = id[i]![j]!, b = id[i + di]![j]!, c = id[i + di]![j + dj]!, d = id[i]![j + dj]!; if (o.snett?.(i, j)) { if (s > 0) { g.tri(a, b, d); g.tri(b, c, d); } else { g.tri(a, d, b); g.tri(b, d, c); } } else if (s > 0) { g.tri(a, b, c); g.tri(a, c, d); } else { g.tri(a, c, b); g.tri(a, d, c); } } }, gles = (n: number) => (n % 3 === 0 && n > 5 ? 3 : n % 2 === 0 && n > 3 ? 2 : 1);
    g.only(1, () => nat(1, 1)); if (g.lod) g.only(6, () => nat(gles(nu), gles(nv)));
  }
  g.ca = ca;
}
/** Kudde: mjukt stoppad, hörnen sticker ut lite och en söm löper runt. Origo mitt i. nyp = hur mycket kanterna dras in mellan hörnen. */
export function kudde(g: Geo, w: number, h: number, d: number, o: Lage & { nyp?: number; n?: number; som?: number; skrynk?: number } = {}): void {
  lage(g, o); const nyp = o.nyp ?? 0.07, n = o.n ?? 12, sk = o.skrynk ?? 0.05, q = (t: number) => Math.sin((t * 2 - 1) * HP), pl = (s: number, t: number): [number, number] => [(w / 2) * s * (1 - nyp * (1 - t * t)), (d / 2) * t * (1 - nyp * (1 - s * s))];
  for (const e of [1, -1]) yta(g, n, n, (u, v) => { const s = q(u), t = -q(v) * e, [x, z] = pl(s, t), b = Math.sqrt(Math.max(0, (1 - s ** 4) * (1 - t ** 4))), kr = 1 - sk * (Math.sin(s * 9 + t * 4) * Math.sin(t * 7 - s * 3) * (1 - b) * 2 + 0.6 * Math.sin(s * 5 - 1) * Math.sin(t * 6 + 2)); return [x, e * (h / 2) * b ** 0.62 * kr, z]; });
  if (o.som !== undefined) { const L: number[][] = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const a = -1 + (i / 6) * 2, [s, t] = k === 0 ? [a, -1] : k === 1 ? [1, a] : k === 2 ? [-a, 1] : [-1, -a], [x, z] = pl(s!, t!); L.push([x, 0, z]); } farg(g, o.som); g.only(3, () => { g.tube(L, Math.min(0.008, h * 0.07), 5, true); }); }
  g.pop();
}
/** Mjuk kurva genom punkterna (Catmull–Rom), k bitar mellan varje par. */
export function kurva(P: number[][], k = 4): number[][] { const L: number[][] = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)]!, b = P[i]!, c = P[i + 1]!, d = P[Math.min(P.length - 1, i + 2)]!; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; L.push([0, 1, 2].map((e) => 0.5 * (2 * b[e]! + (c[e]! - a[e]!) * t + (2 * a[e]! - 5 * b[e]! + 4 * c[e]! - d[e]!) * t2 + (3 * b[e]! - a[e]! - 3 * c[e]! + d[e]!) * t3))); } } L.push([...P[P.length - 1]!]); return L; }
/** Sladd eller slang längs en mjuk kurva. */
export const sladd = (g: Geo, c: number, P: number[][], r = 0.008, o: { k?: number; seg?: number; l?: MatOpt['l']; ro?: number } = {}): void => { g.m({ c, r: o.ro ?? 0.6, l: o.l ?? 'rubber' }); g.tube(kurva(P, o.k ?? 4), r, o.seg ?? 6); };
/** Cirkel av punkter kring y-axeln. */
export const cirkel = (r: number, n: number, y = 0): number[][] => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r]);
/** Kör f med lokala y-axeln vriden utåt mot +z, för runda saker som sitter på en framsida. */
export const fram = (g: Geo, x: number, y: number, z: number, f: () => void, ry = 0): void => { g.push().t(x, y, z); if (ry) g.ry(ry); g.rx(HP); f(); g.pop(); };
/** Trä med egen bit av ådringen. k = hur mycket färgen får skilja mellan bitarna. */
export const tra = (g: Geo, r: Rng, c: number, k = 0.06, ro = 0.85) => g.m({ c: shade(mixc(c, 0x8d8068, r.next() ** 2 * k * 3), r.range(1 - k, 1 + k)), l: 'grain', r: ro, uo: r.range(0, 9), vo: r.range(0, 9) });
/** Bräda längs x med ådringen längs längden. Mitten i (x, y, z), h uppåt och d på djupet. */
export const brada = (g: Geo, r: Rng, c: number, L: number, h: number, d: number, x: number, y: number, z: number, o: { bev?: number; rz?: number; ry?: number; rx?: number; k?: number } = {}) => { tra(g, r, c, o.k); g.push().t(x, y, z); if (o.ry) g.ry(o.ry); if (o.rx) g.rx(o.rx); g.rz(HP + (o.rz ?? 0)); g.box(h, L, d, o.bev ?? 0.008, { c: true }); g.pop(); };
/** Bräda längs z. */
export const bradaz = (g: Geo, r: Rng, c: number, w: number, h: number, L: number, x: number, y: number, z: number, o: { bev?: number; k?: number } = {}) => { tra(g, r, c, o.k); g.push().t(x, y, z).rx(HP); g.box(w, L, h, o.bev ?? 0.008, { c: true }); g.pop(); };
/** Skruvar eller nitar med fronten mot +z. */
export const skruv = (g: Geo, P: number[][], z: number, r = 0.008, c = 0xaab2b8) => g.only(1, () => { g.m({ c, m: true, r: 0.35 }); for (const [x, y] of P as [number, number][]) fram(g, x, y, z, () => { g.cyl(r, r * 0.75, r * 0.7, 6, { cap: 'top' }); }); });
/** Låga: stående ark med brusande eld (lager hud i materials.ts). fas skiljer arken åt. */
export const laga = (g: Geo, w: number, h: number, x: number, y: number, z: number, fas: number, o: { ry?: number; e?: number; both?: boolean } = {}) => { g.push().t(x, y, z); if (o.ry) g.ry(o.ry); g.m({ c: 0xff8a1e, l: 'hud', e: o.e ?? 4, r: fas }); g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], 0, 0, 1, 1); if (o.both) g.quad([w / 2, 0, 0], [-w / 2, 0, 0], [-w / 2, h, 0], [w / 2, h, 0], 0, 0, 1, 1); g.pop(); };
