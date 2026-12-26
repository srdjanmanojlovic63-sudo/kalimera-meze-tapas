/** Byggdelar i fem material. Varje del är en egen modell, inte bara en ny färg. */
import * as THREE from 'three';
import { APO, APO3, WALL_H, type PieceKind } from '../../shared/data/build.ts';
import { HAL, isTri, RACKE_H, ROOF_H, STEGE_Z } from '../../shared/sim/building.ts';
import { hash2, Rng } from '../../shared/rng.ts';
import { clamp } from '../../shared/math.ts';
import { Geo, mixc, shade, type MatOpt } from '../render/geo.ts';

const HP = Math.PI / 2;
const STICK: MatOpt = { c: 0xb78a5a, l: 'grain', r: 0.92 }, STICKD: MatOpt = { c: 0x94693f, l: 'grain', r: 0.95 }, ROPE: MatOpt = { c: 0xcdb98c, l: 'fabric', r: 1 };
const PLANK: MatOpt = { c: 0x977455, l: 'grain', r: 0.86 }, BEAM: MatOpt = { c: 0x5a4335, l: 'grain', r: 0.85 }, JARN: MatOpt = { c: 0x2b2f34, l: 'metal', r: 0.55, m: true };
const BRICK: MatOpt = { c: 0xa9634d, l: 'brick', r: 0.88 }, LIME: MatOpt = { c: 0xc4bbac, l: 'concrete', r: 0.9 };
const CONC: MatOpt = { c: 0xa3a5a6, l: 'concrete', r: 0.82 }, CONCD: MatOpt = { c: 0x7d8082, l: 'concrete', r: 0.85 };
const STEEL: MatOpt = { c: 0x7b858e, l: 'metal', r: 0.42, m: true }, STEELD: MatOpt = { c: 0x474e56, l: 'metal', r: 0.5, m: true }, WARN: MatOpt = { c: 0xe2a92f, l: 'metal', r: 0.55 }, HOLE: MatOpt = { c: 0x2a2c2e, r: 1 };

/** Prisma med plan ovansida: hörn (x,z) motsols sett uppifrån. */
function prism(g: Geo, p: [number, number][], y0: number, y1: number, side = true, bottom = true, tvar = false): void {
  const n = p.length; let a2 = 0; for (let i = 0; i < n; i++) { const [x, z] = p[i]!, [u, v] = p[(i + 1) % n]!; a2 += x * v - u * z; } const q = a2 > 0 ? [...p].reverse() : p;
  const t = q.map(([x, z]) => g.vert(x, y1, z, 0, 1, 0, tvar ? z : x, tvar ? x : z)); for (let i = 1; i < n - 1; i++) g.tri(t[0]!, t[i]!, t[i + 1]!);
  if (bottom) { const b = q.map(([x, z]) => g.vert(x, y0, z, 0, -1, 0, tvar ? z : x, tvar ? x : z)); for (let i = 1; i < n - 1; i++) g.tri(b[0]!, b[i + 1]!, b[i]!); }
  if (side) for (let i = 0; i < n; i++) { const [x, z] = q[i]!, [u, v] = q[(i + 1) % n]!; g.quad([x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]); }
}
/** Trä med egen bit av ådringen. k = hur mycket färgen får skilja mellan brädorna. */
const tra = (g: Geo, r: Rng, M: MatOpt, k = 0.06, gra = 0.2) => g.m({ ...M, l: 'grain', c: shade(mixc(M.c!, 0x8d8068, r.next() ** 2 * gra), r.range(1 - k, 1 + k)), uo: r.range(0, 9), vo: r.range(0, 9) });
/** Liggande balk med ådringen längs längden. Mitten i (x, y, z). */
const balk = (g: Geo, r: Rng, M: MatOpt, L: number, h: number, d: number, x: number, y: number, z = 0, rz = 0, bev = 0.014) => { tra(g, r, M, 0.05, 0); g.push().t(x, y, z).rz(HP + rz); g.box(h, L, d, bev, { c: true }); g.pop(); };
/** Balk längs z. */
const balkz = (g: Geo, r: Rng, M: MatOpt, w: number, h: number, L: number, x: number, y: number, z: number, bev = 0.012) => { tra(g, r, M, 0.05, 0); g.push().t(x, y, z).rx(HP); g.box(w, L, h, bev, { c: true }); g.pop(); };
/** Ojämnt breda brädor mellan a och b. */
const bredder = (r: Rng, a: number, b: number, w: number, f: (x: number, w: number, i: number) => void) => { const n = Math.max(1, Math.round((b - a) / w)), W = Array.from({ length: n }, () => r.range(0.78, 1.24)), s = (b - a) / W.reduce((p, q) => p + q, 0); let x = a; W.forEach((q, i) => { f(x + (q * s) / 2, q * s, i); x += q * s; }); };
/** Spikskallar i (x, y) på båda sidor om z = 0. */
const spik = (g: Geo, P: number[][], z: number, q = 0.0075) => g.only(1, () => { g.m({ c: 0x3a2f28, m: true, r: 0.6 }); for (const [x, y] of P as [number, number][]) { g.quad([x - q, y - q, z], [x + q, y - q, z], [x + q, y + q, z], [x - q, y + q, z]); g.quad([x + q, y - q, -z], [x - q, y - q, -z], [x - q, y + q, -z], [x + q, y + q, -z]); } });
/** Bredd på cellen vid ett visst z (kvadrat eller liksidig triangel). */
const halfAt = (tri: boolean, z: number) => (tri ? Math.max(0, 1.5 * (1 - (z + APO3) / 2.5980762)) : APO);
const strip = (tri: boolean, z0: number, z1: number): [number, number][] => { const a = halfAt(tri, z0), b = halfAt(tri, z1); return b < 0.01 ? [[-a, z0], [a, z0], [0, z1]] : [[-a, z0], [a, z0], [b, z1], [-b, z1]]; };
const zr = (tri: boolean): [number, number] => (tri ? [-APO3, 1.7320508] : [-APO, APO]);
const edgesOf = (tri: boolean): { yaw: number; d: number }[] => (tri ? [Math.PI, Math.PI / 3, -Math.PI / 3].map((yaw) => ({ yaw, d: APO3 })) : [0, HP, Math.PI, -HP].map((yaw) => ({ yaw, d: APO })));

function bolts(g: Geo, pts: [number, number][], z: number, r = 0.022): void { for (const [x, y] of pts) for (const s of [1, -1]) { g.push().t(x, y, s * z); if (s < 0) g.ry(Math.PI); g.rx(HP).cyl(r, r * 0.7, 0.016, 6, { cap: 'top' }); g.pop(); } }

/** Tegelväggens insida (-z): kalkat tegel med målad bröstpanel i pärlspont under. */
const KALK: MatOpt = { c: 0xb4a995, l: 'brick', r: 0.92 }, SPONT = 0x4f6f6b, BROST = 0.9;
function inne(g: Geo, x0: number, x1: number, y0: number, y1: number): void {
  const z = -0.095, b = Math.min(y1, BROST), sp = y0 < 0.01 && b > 0.3; g.m(KALK); const k = sp ? b : y0; if (y1 - k > 0.01) g.quad([x1, k, z], [x0, k, z], [x0, y1, z], [x1, y1, z]); if (!sp) return;
  const n = Math.max(1, Math.round((x1 - x0) / 0.14)), bw = (x1 - x0) / n, f = z - 0.0105, d = z - 0.003, q = 0.008, yb = 0.13, yt = b - 0.04; g.m({ c: SPONT, l: 'grain', r: 0.55, uv: 0.8 });
  g.only(1, () => { for (let i = 0; i < n; i++) { const a = x0 + bw * i, e = a + bw; g.quad([e - q, yb, f], [a + q, yb, f], [a + q, yt, f], [e - q, yt, f]); g.quad([a + q, yb, f], [a, yb, d], [a, yt, d], [a + q, yt, f]); g.quad([e, yb, d], [e - q, yb, f], [e - q, yt, f], [e, yt, d]); } }); g.only(6, () => g.quad([x1, yb, f], [x0, yb, f], [x0, yt, f], [x1, yt, f]));
  g.m({ c: shade(SPONT, 0.86), l: 'grain', r: 0.5, uv: 0.8 }); g.box(x1 - x0, 0.045, 0.034, 0.009, { x: (x0 + x1) / 2, y: b - 0.045, z: z - 0.009 });
}
/** En rektangulär väggyta, mitten i z = 0. reg = vilka liggande balkar som ritas: b nere, t uppe. */
function panel(g: Geo, gr: number, x0: number, x1: number, y0: number, y1: number, r: Rng, reg = 'bt'): void {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2; if (w < 0.02 || h < 0.02) return;
  if (gr === 0) {
    g.m(STICK); const n = Math.max(1, Math.round(w / 0.5)); for (let i = 0; i <= n; i++) { const x = x0 + 0.05 + ((w - 0.1) * i) / n; g.m(i % 2 ? STICK : STICKD); g.box(0.09, h, 0.09, 0.012, { x: x + r.range(-0.01, 0.01), y: y0, z: -0.02 }); }
    g.m(STICKD); g.box(w, 0.09, 0.14, 0.012, { x: cx, y: y0 }); g.box(w, 0.09, 0.14, 0.012, { x: cx, y: y1 - 0.09 }); const m = Math.max(0, Math.round(h / 0.62) - 1); for (let i = 1; i <= m; i++) { g.m(i % 2 ? STICKD : STICK); g.box(w - 0.02, 0.07, 0.035, 0.008, { x: cx, y: y0 + (h * i) / (m + 1) + r.range(-0.03, 0.03), z: 0.055, rz: r.range(-0.012, 0.012) }); }
    if (w > 1.4 && h > 1.4) { const a = Math.atan2(h - 0.2, w * 0.48), L = Math.hypot(h - 0.2, w * 0.48); g.m(STICK); g.box(L, 0.085, 0.035, 0.008, { x: cx - w * 0.23, y: y0 + h / 2, z: -0.085, rz: a, c: true }); g.box(L, 0.085, 0.035, 0.008, { x: cx + w * 0.23, y: y0 + h / 2, z: -0.085, rz: -a, c: true }); g.m(ROPE); g.box(0.13, 0.13, 0.16, 0.03, { x: cx, y: y1 - 0.18, z: -0.03 }); }
  } else if (gr === 1) {
    const bh = Math.min(0.15, h * 0.3), S: number[][] = [], bn = reg.includes('b') ? bh : 0, tn = reg.includes('t') ? bh : 0; bredder(r, x0, x1, 0.215, (x, bw) => { tra(g, r, PLANK); g.box(bw - 0.008, h - 0.02, 0.102 + r.range(0, 0.012), 0.009, { x, y: y0 + 0.01 }); for (const s of [-0.3, 0.3]) S.push([x + s * bw, y0 + bn + 0.045], [x + s * bw, y1 - tn - 0.045]); }); g.m({ c: 0x33241a, r: 1 }); g.box(w - 0.02, h - 0.04, 0.05, 0, { x: cx, y: y0 + 0.02 }); if (h > 0.6) spik(g, S, 0.0585);
    if (bn) balk(g, r, BEAM, w, bh, 0.19, cx, y0 + bh / 2); if (tn) balk(g, r, BEAM, w, bh, 0.19, cx, y1 - bh / 2); if (h > 2) balk(g, r, BEAM, w, 0.115, 0.165, cx, y0 + h * 0.5); if (w > 2.4 && h > 2) { const a = Math.atan2(h / 2 - 0.2, w * 0.42), L = Math.sqrt((h / 2 - 0.2) ** 2 + (w * 0.42) ** 2); for (const s of [-1, 1]) balk(g, r, BEAM, L, 0.10, 0.155, cx + s * w * 0.235, y0 + h * 0.255, 0, -a * s, 0.012); }
    if (w > 2.4 && h > 2) { g.m(JARN); for (const s of [-1, 1]) for (const y of [y0 + h * 0.5, y1 - bh / 2]) g.box(0.17, 0.062, 0.2, 0.006, { x: cx + s * (w / 2 - 0.19), y, c: true }); g.m({ c: 0x6f7880, m: true, r: 0.4 }); bolts(g, [-1, 1].flatMap((s) => [y0 + h * 0.5, y1 - bh / 2].flatMap((y) => [-0.05, 0.05].map((q): [number, number] => [cx + s * (w / 2 - 0.19) + q, y]))), 0.1, 0.013); }
  } else if (gr === 2) {
    g.m(BRICK); g.box(w, h, 0.19, 0.006, { x: cx, y: y0, skip: 'n' }); inne(g, x0, x1, y0, y1); if (y0 < 0.01) { g.m(LIME); g.box(w, 0.14, 0.215, 0.014, { x: cx, y: y0 }); } if (y1 > WALL_H - 0.01) { g.m(LIME); g.box(w, 0.13, 0.215, 0.014, { x: cx, y: y1 - 0.13 }); }
  } else if (gr === 3) {
    const nx = Math.max(1, Math.round(w / 1.5)), ny = Math.max(1, Math.round(h / 1.5)); g.m(CONCD); g.box(w, h, 0.15, 0, { x: cx, y: y0 }); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const pw = w / nx, ph = h / ny, px = x0 + pw * (i + 0.5), py = y0 + ph * j; g.m({ ...CONC, c: shade(CONC.c!, r.range(0.95, 1.05)) }); g.box(pw - 0.014, ph - 0.014, 0.2, 0.012, { x: px, y: py + 0.007 }); if (pw > 0.7 && ph > 0.7) { g.m(HOLE); for (const a of [-0.3, 0.3]) for (const b of [0.2, 0.8]) for (const s of [1, -1]) { g.push().t(px + a * pw, py + b * ph, s * 0.1005); if (s < 0) g.ry(Math.PI); g.rx(HP).cyl(0.026, 0.026, 0.001, 9, { cap: 'top' }); g.pop(); } } }
    if (y0 < 0.01 && h > 0.6) { g.m({ c: 0x667f7e, l: 'concrete', r: 0.6 }); const b = Math.min(h, 0.86); g.box(w - 0.006, b, 0.207, 0.004, { x: cx, y: y0 }); g.m({ c: 0xd8a23c, l: 'flat', r: 0.6 }); g.box(w - 0.006, 0.03, 0.2095, 0.003, { x: cx, y: y0 + b - 0.03 }); }
  } else {
    g.m(STEEL); g.box(w, h, 0.12, 0.004, { x: cx, y: y0 }); const f = Math.min(0.12, w * 0.3, h * 0.3); g.m(STEELD); g.box(w, f, 0.2, 0.012, { x: cx, y: y0 }); g.box(w, f, 0.2, 0.012, { x: cx, y: y1 - f }); g.box(f, h - 2 * f + 0.01, 0.196, 0.012, { x: x0 + f / 2, y: y0 + f - 0.005 }); g.box(f, h - 2 * f + 0.01, 0.196, 0.012, { x: x1 - f / 2, y: y0 + f - 0.005 }); if (w > 1.6) { g.box(0.09, h - 2 * f + 0.01, 0.17, 0.01, { x: cx, y: y0 + f - 0.005 }); if (h > 2) { g.m(WARN); g.box(w - 2 * f, 0.10, 0.126, 0.003, { x: cx, y: y0 + 0.36 }); g.m({ c: 0x23262a, l: 'metal', r: 0.6 }); for (let i = 0; i < Math.floor((w - 2 * f) / 0.24); i++) g.box(0.09, 0.10, 0.128, 0.001, { x: x0 + f + 0.12 + i * 0.24, y: y0 + 0.36 }); } }
    g.m({ c: 0xa3adb6, m: true, r: 0.35 }); const P: [number, number][] = []; const nx = Math.max(1, Math.round(w / 0.36)); for (let i = 0; i <= nx; i++) { const x = x0 + f / 2 + ((w - f) * i) / nx; P.push([x, y0 + f / 2], [x, y1 - f / 2]); } const ny = Math.round(h / 0.42); for (let i = 1; i < ny; i++) { const y = y0 + (h * i) / ny; P.push([x0 + f / 2, y], [x1 - f / 2, y]); } bolts(g, P, 0.1);
  }
}
/** Stolpe i väggens ändar som täcker hörnen. */
function post(g: Geo, gr: number, x: number, y0: number, y1: number): void {
  const h = y1 - y0; if (gr === 0) { g.m(STICKD); g.box(0.13, h, 0.13, 0.02, { x, y: y0 }); g.m(ROPE); for (const y of [y0 + 0.12, y1 - 0.24]) g.box(0.155, 0.1, 0.155, 0.03, { x, y }); }
  else if (gr === 1) { g.m({ ...BEAM, uo: x * 3.1, vo: x }); g.box(0.235, h, 0.235, 0.025, { x, y: y0 }); g.m(JARN); g.box(0.243, 0.05, 0.243, 0.012, { x, y: y0 + 0.22 }); } else if (gr === 2) { g.m({ ...BRICK, c: 0x9a4c38 }); g.box(0.25, h, 0.25, 0.012, { x, y: y0 }); g.m(LIME); g.box(0.28, 0.13, 0.28, 0.014, { x, y: y1 - 0.13 }); g.box(0.28, 0.14, 0.28, 0.014, { x, y: y0 }); }
  else if (gr === 3) { g.m(CONCD); g.box(0.255, h, 0.255, 0.03, { x, y: y0 }); } else { g.m(STEELD); g.box(0.26, h, 0.26, 0.035, { x, y: y0 }); g.m(WARN); g.box(0.265, 0.12, 0.265, 0.03, { x, y: y0 + 1.0 }); }
}
const TRIM: MatOpt[] = [STICKD, { c: 0x4a3425, l: 'grain', r: 0.8 }, LIME, { c: 0x5f6365, l: 'concrete', r: 0.8 }, { c: 0x2f353b, l: 'metal', m: true, r: 0.45 }];
/** Karm runt en öppning. */
function frame(g: Geo, gr: number, x0: number, x1: number, y0: number, y1: number, sill: boolean): void { const t = 0.075, d = 0.245; g.m(TRIM[gr]!); g.box(t, y1 - y0 + (sill ? 0 : t), d, 0.012, { x: x0 - t / 2 + 0.02, y: y0 }); g.box(t, y1 - y0 + (sill ? 0 : t), d, 0.012, { x: x1 + t / 2 - 0.02, y: y0 }); g.box(x1 - x0 + 2 * t, t, d + 0.01, 0.012, { x: (x0 + x1) / 2, y: y1 - 0.02 }); if (sill) g.box(x1 - x0 + 2 * t + 0.06, 0.06, d + 0.09, 0.012, { x: (x0 + x1) / 2, y: y0 - 0.045 }); }

/** Golv eller tak: ovansida vid y = 0, tjocklek 0,2. */
function deck(g: Geo, gr: number, tri: boolean, r: Rng, under = true): void {
  const [za, zb] = zr(tri), L = zb - za;
  if (gr === 0) { const n = 9; for (let i = 0; i < n; i++) { const z = za + (L * i) / n; g.m(i % 2 ? STICK : STICKD); prism(g, strip(tri, z + 0.02, Math.min(zb, z + L / n - 0.05)), -0.055 - r.range(0, 0.012), 0 - r.range(0, 0.012)); } g.m(STICKD); for (const x of [-1.15, -0.38, 0.38, 1.15]) { const z1 = tri ? Math.min(zb, za + 2.598 * (1 - Math.abs(x) / 1.5)) : zb; if (z1 - za > 0.3) g.box(0.10, 0.13, z1 - za - 0.04, 0.01, { x, y: -0.195, z: (za + z1) / 2 }); } }
  else if (gr === 1) {
    bredder(r, za, zb, 0.215, (z, w, i) => { const a = z - w / 2 + 0.003, b = z + w / 2 - 0.003, y = -r.range(0, 0.004), P = strip(tri, a, b), M = { ...PLANK, c: 0xae8156 }; /* skarvar i olika lägen, som i ett riktigt brädgolv */ const sk = tri ? 9 : [-0.62, 0.41, 1.02, -1.05, 0.05][i % 5]! + r.range(-0.12, 0.12); if (Math.abs(sk) > 1.4) { tra(g, r, M, 0.055); prism(g, P, -0.07, y, true, false, true); } else for (const [u, v] of [[-APO, sk - 0.002], [sk + 0.002, APO]] as const) { tra(g, r, M, 0.055); prism(g, [[u, a], [v, a], [v, b], [u, b]], -0.07, y, true, false, true); }
      g.only(1, () => { g.m({ c: 0x3a2f28, m: true, r: 0.6 }); for (const x of [-1.38, -0.46, 0.46, 1.38]) for (const q of [-0.3, 0.3]) { const Z = z + q * w, k = 0.007; if (Math.abs(x) < halfAt(tri, Z) - 0.03) g.quad([x - k, y + 0.001, Z + k], [x + k, y + 0.001, Z + k], [x + k, y + 0.001, Z - k], [x - k, y + 0.001, Z - k]); } }); });
    /* papp mellan golvet och undertaket, annars syns himlen genom springorna */ g.m({ c: 0x1d1612, r: 1 }); prism(g, strip(tri, za + 0.004, zb - 0.004), -0.0685, -0.0675, false, true);
    bredder(r, za + 0.01, zb - 0.01, 0.3, (z, w) => { tra(g, r, { ...PLANK, c: 0x7c5a3e }, 0.05); prism(g, strip(tri, z - w / 2 + 0.003, z + w / 2 - 0.003), -0.092, -0.066, true, true, true); }); for (const x of [-1.38, -0.46, 0.46, 1.38]) { const z1 = tri ? Math.min(zb, za + 2.598 * (1 - Math.abs(x) / 1.5)) : zb; if (z1 - za > 0.3) balkz(g, r, BEAM, 0.12, 0.13, z1 - za - 0.02, x, -0.135, (za + z1) / 2); } }
  else if (gr === 2) { g.m({ c: 0xa98a76, l: 'paving', r: 0.85, uv: 0.8 }); prism(g, strip(tri, za, zb), -0.06, 0, false, false); g.m(LIME); prism(g, strip(tri, za, zb), -0.2, -0.001, true, true); }
  else if (gr === 3) { const n = tri ? 1 : 2; if (tri) { g.m(CONC); prism(g, strip(tri, za, zb), -0.2, 0); } else for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.m({ ...CONC, c: shade(CONC.c!, r.range(0.96, 1.05)) }); g.box(1.5 - 0.008, 0.2, 1.5 - 0.008, 0.008, { x: -0.75 + i * 1.5, y: -0.2, z: -0.75 + j * 1.5 }); } }
  else { g.m({ c: 0x6a737c, l: 'scale', r: 0.5, m: true, uv: 0.55 }); prism(g, strip(tri, za, zb), -0.05, 0, false, false); g.m(STEELD); prism(g, strip(tri, za, zb), -0.07, -0.001, true, true); if (under) for (const e of edgesOf(tri)) { g.push().ry(e.yaw).t(0, 0, e.d - 0.07); g.box(2.86, 0.14, 0.13, 0.01, { y: -0.2 }); g.pop(); } for (const x of [-0.6, 0.6]) { const z1 = tri ? za + 2.598 * (1 - Math.abs(x) / 1.5) : zb; g.box(0.08, 0.12, z1 - za - 0.2, 0.01, { x, y: -0.19, z: (za + z1) / 2 }); } g.m({ c: 0xa3adb6, m: true, r: 0.35 }); for (const e of edgesOf(tri)) { g.push().ry(e.yaw).t(0, 0, e.d - 0.09); for (let i = -2; i <= 2; i++) g.cyl(0.022, 0.016, 0.012, 6, { x: i * 0.55, cap: 'top' }); g.pop(); } }
}
function skirt(g: Geo, gr: number, r: Rng): void { // lokal +z = utåt, y från −2,6 till −0,1
  const y0 = -2.6, H = 2.48;
  if (gr === 0) { g.m(STICKD); for (const x of [-1.4, 1.4]) g.box(0.14, H, 0.14, 0.02, { x, y: y0, z: -0.10 }); g.m(STICK); g.box(2.8, 0.12, 0.08, 0.01, { y: -0.3, z: -0.06 }); g.box(2.75, 0.09, 0.05, 0.01, { y: -0.95, z: -0.05, rz: 0.24 }); g.box(2.75, 0.09, 0.05, 0.01, { y: -0.95, z: -0.10, rz: -0.24 }); for (let i = 0; i < 7; i++) { g.m(i % 2 ? STICK : STICKD); g.box(0.10, r.range(1.7, 2.3), 0.04, 0.008, { x: -1.15 + i * 0.38, y: y0 + 0.4, z: -0.04 }); } }
  else if (gr === 1) { for (let i = 0; i < 9; i++) balk(g, r, { ...PLANK, c: 0x84603f }, 3, H / 9 - 0.01, 0.09, 0, y0 + (H * (i + 0.5)) / 9, -0.055, 0, 0.01); for (const x of [-1.42, 0, 1.42]) { tra(g, r, BEAM, 0.04, 0); g.box(0.17, H, 0.14, 0.015, { x, y: y0, z: -0.055 }); } }
  else if (gr === 2) { g.m({ c: 0x8d8479, l: 'rock', r: 0.92 }); g.box(3, H, 0.16, 0.01, { y: y0, z: -0.08 }); g.m(LIME); g.box(3, 0.16, 0.2, 0.015, { y: -0.30, z: -0.08 }); }
  else if (gr === 3) { for (let i = 0; i < 2; i++) { g.m({ ...CONC, c: shade(0x8f9293, r.range(0.96, 1.04)) }); g.box(1.49, H, 0.16, 0.014, { x: -0.75 + i * 1.5, y: y0, z: -0.08 }); } }
  else { g.m({ c: 0x59626b, l: 'corr', m: true, r: 0.5 }); g.box(2.98, H, 0.08, 0.004, { y: y0, z: -0.06 }); g.m(STEELD); g.box(3, 0.14, 0.14, 0.014, { y: -0.30, z: -0.07 }); for (const x of [-1.43, 1.43]) g.box(0.14, H, 0.14, 0.014, { x, y: y0, z: -0.07 }); }
}
const TREAD: MatOpt[] = [STICK, { ...PLANK, c: 0xa87a50 }, { ...LIME, c: 0xb0a596 }, CONC, { c: 0x6a737c, l: 'scale', m: true, r: 0.5, uv: 0.55 }];
function stairs(g: Geo, gr: number, r: Rng): void {
  const n = 10, x = -0.8, w = 1.36, rise = WALL_H / n, run = 3 / n; for (let i = 0; i < n; i++) { const y = (i + 1) * rise, z = -APO + (i + 0.5) * run; g.m(TREAD[gr]!); if (gr === 2 || gr === 3) { g.box(w, 0.42, run + 0.005, 0.012, { x, y: y - 0.42, z }); if (gr === 2) { g.m(BRICK); g.box(w - 0.02, rise - 0.07, 0.02, 0, { x, y: y - rise + 0.01, z: z - run / 2 - 0.004 }); } } else { g.box(w - 0.12, 0.055, run + 0.05, 0.01, { x: x + r.range(-0.005, 0.005) * (gr ? 0 : 1), y: y - 0.055, z: z + 0.01 }); } }
  const sl = Math.atan2(WALL_H, 3), Ls = Math.hypot(WALL_H, 3); if (gr === 0 || gr === 1 || gr === 4) { g.m(gr === 0 ? STICKD : gr === 1 ? BEAM : STEELD); for (const s of [-1, 1]) { g.push().t(x + s * (w / 2 - 0.03), WALL_H / 2 - 0.04, 0).rx(-sl); g.box(0.075, 0.24, Ls - 0.1, 0.012, { c: true, y: -0.02 }); g.pop(); } } else { g.m(gr === 2 ? LIME : CONCD); g.push().t(x, WALL_H / 2 - 0.24, 0.08).rx(-sl); g.box(w, 0.16, Ls - 0.42, 0.01, { c: true }); g.pop(); }
  // Räcke mot öppningen
  g.m(gr === 4 ? WARN : TRIM[gr]!); const rx = x + w / 2 - 0.02; for (let i = 0; i < 4; i++) { const z = -1.3 + i * 0.86, y = ((z + APO) / 3) * WALL_H; g.box(0.05, 0.95, 0.05, 0.01, { x: rx, y, z }); } g.push().t(rx, WALL_H / 2 + 0.93, 0).rx(-sl); g.box(0.065, 0.055, Ls - 0.5, 0.015, { c: true }); g.pop();
}
/** Skiva som står i xy-planet, mitten i z = 0. */
const slab = (g: Geo, p: [number, number][], t: number): void => { g.push().rx(HP); prism(g, p.map(([x, y]) => [x, -y]), -t / 2, t / 2); g.pop(); };
/** Taket ligger så här högt över väggens överkant, så att listen inte sticker upp genom pannorna. */
const LIFT = 0.11, RA = Math.atan2(ROOF_H, 3), RL = Math.hypot(ROOF_H, 3);
/** Trekantig gavel under taket: noll vid x = −1,5 och full höjd vid x = 1,5. Utsidan är +z. */
function gable(g: Geo, gr: number, r: Rng): void {
  const k = ROOF_H / 3, h = (x: number) => Math.max(0, (x + APO) * k + LIFT - 0.06), tri: [number, number][] = [[-APO + 0.02, 0], [APO, 0], [APO, h(APO)], [-APO + 0.02, h(-APO + 0.02)]]; const low = (y: number) => y / k - APO + 0.1;
  const rail = (w: number, t: number) => { g.push().t(0, ROOF_H / 2 + LIFT, 0).rz(RA); g.box(RL - 0.3, w, t, 0.012, { x: 0.14, y: -0.2 - w }); g.pop(); }, bar = (y: number, w: number, t: number, z = 0) => { const a = low(y + w); if (a < 1.3) g.box(APO - a, w, t, 0.012, { x: (a + APO) / 2, y, z }); };
  if (gr === 0) { for (let i = 1; i < 7; i++) { const x = -1.45 + i * 0.483, H = h(x) - 0.12; g.m(i % 2 ? STICK : STICKD); if (H > 0.12) g.box(0.09, H, 0.09, 0.012, { x: x + r.range(-0.01, 0.01), y: 0, z: -0.02 }); } for (let i = 1; i < 4; i++) { g.m(i % 2 ? STICKD : STICK); bar(i * 0.42, 0.07, 0.035, 0.055); } g.m(STICKD); bar(0, 0.09, 0.14); rail(0.09, 0.14); }
  else if (gr === 1) { bredder(r, -APO, APO, 0.215, (x, w) => { const a = x - w / 2 + 0.004, b = x + w / 2 - 0.004; tra(g, r, PLANK); slab(g, [[a, 0.01], [b, 0.01], [b, h(b)], [a, h(a)]], 0.102 + r.range(0, 0.012)); }); g.m({ c: 0x33241a, r: 1 }); slab(g, tri, 0.05); for (const [y, w, t] of [[0, 0.15, 0.19], [0.92, 0.115, 0.165]] as const) { const a = low(y + w); balk(g, r, BEAM, APO - a, w, t, (a + APO) / 2, y + w / 2); } g.push().t(0, ROOF_H / 2 + LIFT, 0).rz(RA); balk(g, r, BEAM, RL - 0.3, 0.13, 0.18, 0.14, -0.265); g.pop(); tra(g, r, BEAM, 0.04, 0); g.box(0.12, ROOF_H - 0.2, 0.18, 0.012, { x: APO - 0.06, y: 0 }); }
  else if (gr === 2) { g.m(BRICK); slab(g, tri, 0.19); g.m(LIME); bar(0, 0.14, 0.215); rail(0.13, 0.215); }
  else if (gr === 3) { g.m(CONC); slab(g, tri, 0.2); g.m(CONCD); bar(0, 0.05, 0.215); }
  else { g.m(STEEL); slab(g, tri, 0.12); g.m(STEELD); bar(0, 0.12, 0.2); rail(0.12, 0.2); g.box(0.1, ROOF_H - 0.2, 0.19, 0.012, { x: APO - 0.05, y: 0 }); g.m({ c: 0xa3adb6, m: true, r: 0.35 }); bolts(g, [-0.9, -0.5, -0.1, 0.3, 0.7, 1.1].map((x) => [x, 0.06]), 0.1); }
}
/** Tegelpannans kupiga profil tvärs över: [andel av bredden, höjd]. Nära och på mellanhåll. */
const KUPA: [number, number][][] = [[[0, 0], [0.12, 0.009], [0.2, 0.038], [0.3, 0.056], [0.4, 0.038], [0.48, 0.009], [0.6, 0], [1, 0]], [[0, 0], [0.3, 0.056], [0.6, 0], [1, 0]]];
/** Tegeltak med riktiga pannor, rad för rad från nocken zb ner till takfoten za. L och H = vänster och höger kant vid ett visst z. */
function pannor(g: Geo, za: number, zb: number, L: (z: number) => number, H: (z: number) => number, fro = 0): void {
  const B = 0.25, ST = 0.41, C = 0xa8563f; g.only(4, () => { g.m({ c: C, l: 'tiles', r: 0.8 }); g.quad([L(zb), 0.02, zb], [H(zb), 0.02, zb], [H(za), 0.02, za], [L(za), 0.02, za]); }); g.only(3, () => { g.m({ c: 0x4a2a20, r: 1 }); g.quad([L(zb) - 0.01, -0.012, zb], [H(zb) + 0.01, -0.012, zb], [H(za) + 0.01, -0.012, za], [L(za) - 0.01, -0.012, za]); });
  for (const lv of [0, 1]) g.only(1 << lv, () => {
    const P = KUPA[lv]!, n = P.length, h = (u: number): number => { for (let j = 1; j < n; j++) { const [b, y] = P[j]!, [a, x] = P[j - 1]!; if (u <= b) return x + ((y - x) * (u - a)) / (b - a); } return 0; };
    for (let i = 0; ; i++) {
      const b = zb - i * ST, a = Math.max(za, b - ST); if (b - a < 0.05) break; const t = Math.min(zb, b + 0.03), la = L(a), ha = H(a), lt = L(t), ht = H(t);
      for (let k = Math.floor(Math.min(la, lt) / B); k * B < Math.max(ha, ht) - 0.004; k++) {
        const x0 = k * B; if (x0 + B < Math.min(la, lt) + 0.004) continue; const q = hash2(k + 40, i, 7 + fro), m = hash2(k + 40, i, 19 + fro); g.m({ c: shade(m > 0.94 ? 0x8b4a39 : m < 0.05 ? 0xb4694e : C, 0.9 + 0.18 * q), l: 'plaster', r: 0.78, uo: q * 7, vo: m * 7 }); const O: number[] = [], U: number[] = [], F: number[] = [], G: number[] = [], lyft = 0.034 + 0.005 * m;
        for (let j = 0; j < n; j++) { const x = x0 + P[j]![0] * B, xa = clamp(x, la, ha), xt = clamp(x, lt, ht), hy = h((xa - x0) / B), ht2 = h((xt - x0) / B), dl = j ? (P[j]![1] - P[j - 1]![1]) / ((P[j]![0] - P[j - 1]![0]) * B) : 0, dr = j < n - 1 ? (P[j + 1]![1] - P[j]![1]) / ((P[j + 1]![0] - P[j]![0]) * B) : 0, s = -(dl + dr) / 2, l = Math.sqrt(s * s + 1.005), top = P[j]![1] / 0.056;
          g.ao(0.45 + 0.5 * top); O.push(g.vert(xt, 0.004 + ht2, t, s / l, 1 / l, -0.07 / l, xt, t)); g.ao(0.7 + 0.3 * top); U.push(g.vert(xa, lyft + hy, a, s / l, 1 / l, -0.07 / l, xa, a)); F.push(g.vert(xa, lyft + hy, a, 0, 0.2, -0.98, xa, 0)); g.ao(0.5); G.push(g.vert(xa, lyft + hy - 0.028, a, 0, 0, -1, xa, 0.03)); }
        g.ao(1); for (let j = 0; j < n - 1; j++) { g.tri(O[j]!, O[j + 1]!, U[j + 1]!); g.tri(O[j]!, U[j + 1]!, U[j]!); g.tri(G[j + 1]!, G[j]!, F[j]!); g.tri(G[j + 1]!, F[j]!, F[j + 1]!); }
      }
    }
  });
}
/** Tak som lutar från takfoten (−z) upp mot nocken (+z). m = stängda sidor, se roofMask. */
function roof(g: Geo, gr: number, r: Rng, m: number): void {
  const x0 = -APO - (m & 1 ? 0.25 : 0), x1 = APO + (m & 2 ? 0.25 : 0), z1 = RL / 2, z0 = -z1 - (m & 8 ? (gr === 2 ? 0.41 : 0.34) : 0), W = x1 - x0, cx = (x0 + x1) / 2, LL = z1 - z0, cz = (z0 + z1) / 2; const rows = (st: number, f: (z: number, i: number) => void) => { for (let i = 0; z1 - (i + 0.5) * st > z0 - 0.02; i++) f(z1 - (i + 0.5) * st, i); };
  for (const s of [-1, 1]) if (m & (s < 0 ? 1 : 2)) { g.push().t(s * APO, 0, 0).ry(-HP); if (s > 0) g.sc(1, 1, -1); gable(g, gr, r); g.pop(); } if (m & 4) { g.push().t(0, 0, APO); panel(g, gr, -APO, APO, 0, ROOF_H + LIFT - 0.08, r); for (const x of [-APO, APO]) post(g, gr, x, 0, ROOF_H); g.pop(); }
  g.push().t(0, ROOF_H / 2 + LIFT, 0).rx(-RA);
  if (gr === 0) { rows(RL / 11, (z, i) => { g.m(i % 2 ? STICK : STICKD); g.box(W, 0.05, 0.25, 0.01, { x: cx, y: -0.06, z, rx: r.range(-0.02, 0.02) }); }); g.m(STICKD); for (const x of [-1.4, -0.47, 0.47, 1.4]) g.box(0.1, 0.13, LL, 0.012, { x, y: -0.19, z: cz }); }
  else if (gr === 1) { const st = RL / 13; rows(st, (z, i) => { g.only(3, () => { bredder(r, x0 - 0.01, x1 + 0.01, 0.34, (x, w) => { tra(g, r, { c: 0x775038 }, 0.1, 0.5); g.push().t(x, -0.045 + r.range(0, 0.006), z + r.range(-0.012, 0.012)).rx(0.10); g.box(w - 0.006, 0.035, st + 0.07, 0.007, { skip: 'b' }); g.pop(); }); }); g.only(4, () => { g.m({ c: shade(0x775038, i % 2 ? 0.94 : 1.05), l: 'grain', r: 0.9 }); g.box(W + 0.02, 0.035, st + 0.07, 0, { x: cx, y: -0.045, z, rx: 0.10 }); }); });
    bredder(r, z0 + 0.01, z1 - 0.01, 0.26, (z, w) => { tra(g, r, { ...PLANK, c: 0x7c5a3e }, 0.05); g.push().t(cx, -0.075, z).rz(HP); g.box(0.03, W, w - 0.006, 0, { c: true }); g.pop(); }); for (const x of [-1.38, -0.46, 0.46, 1.38]) balkz(g, r, BEAM, 0.12, 0.14, LL - 0.03, x, -0.14, cz); }
  else if (gr === 2) { pannor(g, z0 - 0.03, z1, () => x0, () => x1); g.m({ c: 0x6a4a34, l: 'planks' }); g.box(W, 0.1, LL, 0.004, { x: cx, y: -0.12, z: cz }); g.m(BEAM); for (const x of [-1.42, 1.42]) g.box(0.12, 0.12, LL + 0.06, 0.012, { x, y: -0.2, z: cz }); }
  else if (gr === 3) { g.m(CONC); g.box(W, 0.2, LL, 0.012, { x: cx, y: -0.2, z: cz }); g.m({ c: 0x3f4447, l: 'concrete', r: 0.95 }); g.box(W - 0.2, 0.015, LL - 0.2, 0.004, { x: cx, y: 0, z: cz }); }
  else { g.m({ c: 0x3f4a55, l: 'seam', m: true, r: 0.45 }); g.box(W + 0.01, 0.05, LL + 0.04, 0.006, { x: cx, y: -0.05, z: cz }); g.m(STEELD); for (let x = -1.49; x < x1; x += 0.4966) g.box(0.035, 0.05, LL + 0.03, 0.008, { x, y: -0.005, z: cz }); g.box(W, 0.13, 0.12, 0.01, { x: cx, y: -0.18, z: z0 + 0.1 }); g.box(W, 0.13, 0.12, 0.01, { x: cx, y: -0.18, z: z1 - 0.1 }); g.box(W, 0.13, 0.12, 0.01, { x: cx, y: -0.18 }); }
  // Vindskivor, takfot och nock
  const tr = gr === 2 ? { ...BEAM, c: 0x4a3425 } : TRIM[gr]!; g.m(tr); for (const s of [-1, 1]) if (m & (s < 0 ? 1 : 2)) g.box(0.045, 0.2, LL + 0.02, 0.01, { x: s < 0 ? x0 : x1, y: -0.185, z: cz }); if (m & 8 && gr !== 3) { g.box(W, 0.13, 0.04, 0.008, { x: cx, y: -0.17, z: z0 + 0.01 }); if (gr === 2 || gr === 4) { g.m({ c: 0x2f353b, m: true, r: 0.5 }); g.push().t(cx, -0.07, z0 - 0.06).rz(HP).cyl(0.055, 0.055, W, 8, { y: -W / 2, cap: 'both' }); g.pop(); } }
  if (gr === 2) { g.m({ c: 0x9a4630, l: 'flat', r: 0.8 }); const n = Math.round(W / 0.375); for (let i = 0; i < n; i++) { g.push().t(x0 + (W * (i + 0.5)) / n, -0.03, z1 - 0.02).rz(HP).cyl(0.11, 0.125, W / n + 0.03, 8, { y: -W / n / 2 }); g.pop(); } } else if (gr !== 3) { g.m(gr === 1 ? { c: 0x4a3425, l: 'grain', r: 0.85 } : tr); g.box(W + 0.02, 0.04, 0.2, 0.01, { x: cx, y: 0, z: z1 - 0.07 }); }
  g.pop();
}
function ramp(g: Geo, gr: number, r: Rng): void { // höjden är 1 och skalas
  const M = [PLANK, { ...PLANK, c: 0xa87a50 }, { ...LIME, c: 0xa89d8e }, CONC, TREAD[4]!][gr]!; const n = gr < 2 ? 10 : 1; for (let i = 0; i < n; i++) { g.m(gr < 2 ? { ...M, c: shade(M.c!, r.range(0.85, 1.1)) } : M); const z0 = -APO + (3 * i) / n + (gr < 2 ? 0.006 : 0), z1 = -APO + (3 * (i + 1)) / n - (gr < 2 ? 0.006 : 0), y = (z: number) => -1 + (z + APO) / 3; g.quad([1.5, y(z0), z0], [-1.5, y(z0), z0], [-1.5, y(z1), z1], [1.5, y(z1), z1]); }
  g.m(gr === 0 ? STICKD : gr === 1 ? BEAM : gr === 2 ? BRICK : gr === 3 ? CONCD : STEELD); g.quad([1.5, -2, APO], [1.5, -2, -APO], [1.5, -1, -APO], [1.5, 0, APO]); g.quad([-1.5, -2, -APO], [-1.5, -2, APO], [-1.5, 0, APO], [-1.5, -1, -APO]);
}

// ---------- Bjälklag med stege ----------
type Ruta = (x0: number, x1: number, z0: number, z1: number) => void;
const ruta4 = (x0: number, x1: number, z0: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Stegen: står på golvet 3 m ner, i hålets bortre kant. Pinnarna sitter där figurens händer och fötter hamnar. */
function stegen(g: Geo, gr: number, r: Rng): void {
  const z = STEGE_Z, y0 = -WALL_H, yp = (i: number) => y0 + 0.15 + i * 0.3;
  if (gr === 0) {
    for (const s of [-1, 1]) { tra(g, r, s < 0 ? STICK : STICKD, 0.05, 0); g.box(0.07, 2.92, 0.07, 0.014, { x: s * 0.245, y: y0, z: z + 0.012, rz: s * 0.004 }); }
    for (let i = 0; i < 10; i++) { const y = yp(i); balk(g, r, i % 2 ? STICK : STICKD, r.range(0.6, 0.66), 0.046, 0.046, 0, y, z - 0.03, r.range(-0.03, 0.03), 0.014); g.only(3, () => { g.m(ROPE); for (const s of [-1, 1]) { g.box(0.088, 0.024, 0.128, 0.01, { x: s * 0.245, y: y - 0.034, z }); g.box(0.088, 0.024, 0.128, 0.01, { x: s * 0.245, y: y + 0.01, z }); } }); }
    return;
  }
  if (gr < 3) {
    const M: MatOpt = gr === 1 ? { ...PLANK, c: 0x8b6544 } : BEAM;
    for (const s of [-1, 1]) { tra(g, r, M, 0.04, 0); g.box(0.042, 2.9, 0.088, 0.008, { x: s * 0.25, y: y0, z }); g.m(JARN); g.box(0.05, 0.19, 0.1, 0.005, { x: s * 0.25, y: -0.33, z: z + 0.002 }); g.box(0.05, 0.07, 0.1, 0.005, { x: s * 0.25, y: y0, z }); g.only(1, () => { g.m({ c: 0x9aa4ad, m: true, r: 0.35 }); for (let i = 0; i < 10; i++) { g.push().t(s * 0.2715, yp(i), z).rz(-s * HP).cyl(0.011, 0.008, 0.005, 6, { cap: 'top' }); g.pop(); } }); }
    for (let i = 0; i < 10; i++) { tra(g, r, { ...PLANK, c: 0xb58a5e }, 0.08, 0.1); g.push().t(0, yp(i), z).rz(HP); g.cyl(0.0195, 0.0195, 0.47, 9, { y: -0.235, cap: 'none' }); g.pop(); }
    return;
  }
  const M: MatOpt = gr === 3 ? { c: 0x98a2aa, l: 'metal', r: 0.4, m: true } : { c: 0xe0a42a, l: 'metal', r: 0.5 };
  for (const s of [-1, 1]) { g.m(M); g.box(0.02, 2.94, 0.07, 0.006, { x: s * 0.25, y: y0 + 0.01, z }); g.m(STEELD); g.box(0.09, 0.016, 0.13, 0.004, { x: s * 0.26, y: y0, z }); g.box(0.07, 0.12, 0.012, 0.004, { x: s * 0.25, y: -0.2, z: z + 0.045 }); }
  for (let i = 0; i < 10; i++) { g.m(gr === 3 ? M : { c: 0x3c434a, l: 'metal', r: 0.5, m: true }); g.push().t(0, yp(i), z).rz(HP); g.cyl(0.0155, 0.0155, 0.48, 8, { y: -0.24, cap: 'none' }); g.pop(); g.only(1, () => { g.m({ c: 0x2a2f34, l: 'metal', r: 0.8 }); for (let k = -4; k <= 4; k++) g.box(0.012, 0.004, 0.024, 0, { x: k * 0.045, y: yp(i) + 0.0135, z }); }); }
}
/** Bjälklag med ett hål mot +z och en stege ner till våningen under. */
function luckhal(g: Geo, gr: number, r: Rng): void {
  const a = HAL.z - HAL.r, b = HAL.z + HAL.r, h = HAL.r, span: [number, number][] = [[-APO, a], [a, b], [b, APO]];
  const runt = (f: Ruta) => { f(-APO, APO, -APO, a); f(-APO, APO, b, APO); f(-APO, -h, a, b); f(h, APO, a, b); };
  if (gr === 0) {
    let i = 0; for (const [u, v] of span) { const n = Math.max(1, Math.round((v - u) / 0.33)); for (let j = 0; j < n; j++, i++) for (const [x0, x1] of u === a ? [[-APO, -h], [h, APO]] : [[-APO, APO]]) { tra(g, r, i % 2 ? STICK : STICKD, 0.05, 0); prism(g, ruta4(x0!, x1!, u + ((v - u) * j) / n + 0.012, u + ((v - u) * (j + 1)) / n - 0.03), -0.055 - r.range(0, 0.012), -r.range(0, 0.012), true, true, true); } }
    for (const x of [-1.15, -0.62, 0.62, 1.15]) balkz(g, r, STICKD, 0.10, 0.13, 2.96, x, -0.13, 0); for (const z of [a - 0.07, b + 0.07]) balk(g, r, STICKD, 1.16, 0.12, 0.09, 0, -0.13, z);
  } else if (gr === 1) {
    for (const [u, v] of span) bredder(r, u, v, 0.215, (z, w, i) => {
      const z0 = z - w / 2 + 0.003, z1 = z + w / 2 - 0.003, y = -r.range(0, 0.004), sk = [-0.62, 0.41, 1.02, -1.05, 0.05][i % 5]! + r.range(-0.12, 0.12); for (const [x0, x1] of u === a ? [[-APO, -h], [h, APO]] : [[-APO, sk - 0.002], [sk + 0.002, APO]]) { tra(g, r, { ...PLANK, c: 0xae8156 }, 0.055); prism(g, ruta4(x0!, x1!, z0, z1), -0.07, y, true, false, true); }
      g.only(1, () => { g.m({ c: 0x3a2f28, m: true, r: 0.6 }); for (const x of u === a ? [-1.38, -0.7, 0.7, 1.38] : [-1.38, -0.62, 0.62, 1.38]) for (const q of [-0.3, 0.3]) { const Z = z + q * w, k = 0.007; g.quad([x - k, y + 0.001, Z + k], [x + k, y + 0.001, Z + k], [x + k, y + 0.001, Z - k], [x - k, y + 0.001, Z - k]); } });
    });
    for (const [u, v] of span) bredder(r, u + 0.002, v - 0.002, 0.3, (z, w) => { for (const [x0, x1] of u === a ? [[-APO, -h], [h, APO]] : [[-APO, APO]]) { tra(g, r, { ...PLANK, c: 0x7c5a3e }, 0.05); prism(g, ruta4(x0!, x1!, z - w / 2 + 0.002, z + w / 2 - 0.002), -0.092, -0.066, true, true, true); } });
    for (const x of [-1.38, -0.63, 0.63, 1.38]) balkz(g, r, BEAM, 0.12, 0.13, 2.98, x, -0.135, 0); for (const z of [a - 0.08, b + 0.08]) balk(g, r, BEAM, 1.14, 0.13, 0.12, 0, -0.135, z);
  } else if (gr === 2) { g.m({ c: 0xa98a76, l: 'paving', r: 0.85, uv: 0.8 }); runt((x0, x1, z0, z1) => prism(g, ruta4(x0, x1, z0, z1), -0.06, 0, false, false)); g.m(LIME); runt((x0, x1, z0, z1) => prism(g, ruta4(x0, x1, z0, z1), -0.2, -0.001, true, true)); }
  else if (gr === 3) runt((x0, x1, z0, z1) => { g.m({ ...CONC, c: shade(CONC.c!, r.range(0.97, 1.04)) }); prism(g, ruta4(x0, x1, z0, z1), -0.2, 0); });
  else {
    g.m({ c: 0x6a737c, l: 'scale', r: 0.5, m: true, uv: 0.55 }); runt((x0, x1, z0, z1) => prism(g, ruta4(x0, x1, z0, z1), -0.05, 0, false, false)); g.m(STEELD); runt((x0, x1, z0, z1) => prism(g, ruta4(x0, x1, z0, z1), -0.07, -0.001, true, true));
    for (const e of edgesOf(false)) { g.push().ry(e.yaw).t(0, 0, e.d - 0.07); g.box(2.86, 0.14, 0.13, 0.01, { y: -0.2 }); g.pop(); } for (const x of [-0.61, 0.61]) g.box(0.08, 0.12, 2.76, 0.01, { x, y: -0.19 }); for (const z of [a - 0.06, b + 0.05]) g.box(1.14, 0.12, 0.07, 0.01, { y: -0.19, z });
    g.m({ c: 0xa3adb6, m: true, r: 0.35 }); for (const e of edgesOf(false)) { g.push().ry(e.yaw).t(0, 0, e.d - 0.09); for (let i = -2; i <= 2; i++) g.cyl(0.022, 0.016, 0.012, 6, { x: i * 0.55, cap: 'top' }); g.pop(); }
  }
  // Karm runt hålet, med en fals nertill som luckan vilar på
  const T = gr === 4 ? WARN : gr === 0 ? STICKD : TRIM[gr]!; g.m(T); for (const s of [-1, 1]) { g.box(0.07, 0.014, 2 * h + 0.14, 0.004, { x: s * (h + 0.035), y: 0, z: HAL.z }); g.box(2 * h, 0.014, 0.07, 0.004, { y: 0, z: HAL.z + s * (h + 0.035) }); }
  if (gr === 4) { g.m({ c: 0x23262a, l: 'metal', r: 0.6 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { g.box(0.072, 0.003, 0.09, 0, { x: s * (h + 0.035), y: 0.0135, z: a + 0.12 + i * 0.215, ry: 0.5 }); g.box(0.09, 0.003, 0.072, 0, { x: -h + 0.12 + i * 0.215, y: 0.0135, z: HAL.z + s * (h + 0.035), ry: 0.5 }); } }
  g.m(gr === 0 ? STICK : TRIM[gr]!); for (const s of [-1, 1]) { g.box(0.03, 0.112, 2 * h, 0.004, { x: s * (h - 0.014), y: -0.2, z: HAL.z }); g.box(2 * h - 0.06, 0.112, 0.03, 0.004, { y: -0.2, z: HAL.z + s * (h - 0.014) }); }
  stegen(g, gr, r);
}

// ---------- Räcke ----------
function racke(g: Geo, gr: number, r: Rng): void {
  const H = RACKE_H, P = [-1.44, 0, 1.44]; /** snedställd list från (x0, y0) till (x1, y1) */ const sned = (M: MatOpt, x0: number, y0: number, x1: number, y1: number, w: number, d: number, z: number) => balk(g, r, M, Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2), w, d, (x0 + x1) / 2, (y0 + y1) / 2, z, Math.atan2(y1 - y0, x1 - x0), 0.008);
  if (gr === 0) {
    for (const x of P) { tra(g, r, STICKD, 0.05, 0); g.box(0.085, H - 0.03, 0.085, 0.016, { x, rz: r.range(-0.012, 0.012) }); } balk(g, r, STICK, 3, 0.072, 0.078, 0, H - 0.036, 0, 0, 0.016); balk(g, r, STICK, 2.94, 0.05, 0.045, 0, 0.14, 0.01, r.range(-0.006, 0.006), 0.012);
    for (const s of [-1, 1]) { sned(s < 0 ? STICK : STICKD, s * 1.4, 0.16, s * 0.04, 0.93, 0.05, 0.035, 0.035); sned(STICK, s * 1.4, 0.93, s * 0.04, 0.16, 0.05, 0.035, -0.02); g.m(ROPE); g.box(0.085, 0.085, 0.1, 0.02, { x: s * 0.72, y: 0.503, z: 0.008 }); } g.m(ROPE); for (const x of P) for (const y of [0.1, H - 0.12]) g.box(0.105, 0.075, 0.105, 0.022, { x, y });
  } else if (gr === 1) {
    for (const x of P) { tra(g, r, BEAM, 0.04, 0); g.box(0.1, H - 0.03, 0.1, 0.012, { x }); } balk(g, r, { ...PLANK, c: 0x8b6544 }, 3, 0.045, 0.13, 0, H - 0.0225, 0, 0, 0.014); balk(g, r, BEAM, 2.9, 0.07, 0.05, 0, H - 0.085, 0, 0, 0.008); balk(g, r, BEAM, 2.9, 0.075, 0.06, 0, 0.12, 0, 0, 0.008);
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const x = s * (0.128 + i * 0.1315); tra(g, r, PLANK, 0.07); g.box(0.036, 0.75, 0.036, 0.006, { x, y: 0.155 }); g.only(1, () => { g.box(0.05, 0.05, 0.05, 0.012, { x, y: 0.5 }); }); }
  } else if (gr === 2) {
    g.m(LIME); g.box(3, 0.1, 0.17, 0.012, {}); for (const s of [-1, 1]) { g.m({ ...BRICK, c: 0x9a4c38 }); g.box(0.21, H - 0.17, 0.21, 0.008, { x: s * 1.395, y: 0.1 }); g.m(LIME); g.box(0.27, 0.07, 0.27, 0.014, { x: s * 1.395, y: H - 0.07 }); }
    g.m(JARN); g.box(2.6, 0.03, 0.055, 0.008, { y: H - 0.045 }); g.box(2.6, 0.02, 0.035, 0.004, { y: H - 0.2 }); g.box(2.6, 0.02, 0.035, 0.004, { y: 0.15 }); g.box(0.045, H - 0.12, 0.045, 0.006, { y: 0.09 });
    for (let i = 0; i < 20; i++) { const x = -1.235 + i * 0.13; g.m(JARN); g.cyl(0.0085, 0.0085, H - 0.34, 6, { x, y: 0.16, cap: 'none' }); g.only(1, () => { g.tube(Array.from({ length: 14 }, (_, k) => [x + Math.sin((k / 14) * Math.PI * 2) * 0.052, H - 0.12 + Math.cos((k / 14) * Math.PI * 2) * 0.052, 0]), 0.0065, 5, true); if (i % 2) g.sphere(0.019, 6, { x, y: 0.52 }); }); }
  } else if (gr === 3) {
    g.m(CONC); g.box(3, 0.2, 0.15, 0.014, {}); g.m({ c: 0x8d979f, l: 'metal', r: 0.35, m: true }); for (const x of P) { g.box(0.014, H - 0.23, 0.075, 0.004, { x, y: 0.2 }); g.box(0.11, 0.014, 0.12, 0.003, { x, y: 0.2 }); } for (let i = 0; i < 5; i++) { g.push().t(0, 0.32 + i * 0.125, 0).rz(HP).cyl(0.0075, 0.0075, 2.94, 6, { y: -1.47, cap: 'none' }); g.pop(); }
    g.push().t(0, H - 0.028, 0).rz(HP); g.m({ c: 0x8b6544, l: 'grain', r: 0.55 }); g.cyl(0.027, 0.027, 3, 12, { y: -1.5, cap: 'both' }); g.pop(); g.only(1, () => { g.m({ c: 0x596168, l: 'metal', r: 0.4, m: true }); for (const x of P) for (let i = 0; i < 5; i++) { g.push().t(x, 0.32 + i * 0.125, 0).rz(HP).cyl(0.014, 0.014, 0.05, 6, { y: -0.025 }); g.pop(); } });
  } else {
    g.m(STEELD); for (const x of P) { g.box(0.065, H - 0.05, 0.065, 0.008, { x }); g.box(0.15, 0.014, 0.13, 0.003, { x }); } g.m(WARN); for (const [y, q] of [[H - 0.03, 0.03], [0.62, 0.019], [0.36, 0.019]] as const) { g.push().t(0, y, 0).rz(HP).cyl(q, q, 3, 10, { y: -1.5, cap: 'both' }); g.pop(); }
    g.m(WARN); g.box(2.96, 0.16, 0.012, 0.003, { y: 0.03, z: 0.036 }); g.m({ c: 0x23262a, l: 'metal', r: 0.6 }); for (let i = 0; i < 14; i++) { const x = -1.36 + i * 0.209; for (const s of [-1, 1]) slab4(g, x, 0.03, 0.19, 0.09, 0.05, 0.036 + s * 0.0068, s); } g.only(1, () => { g.m({ c: 0xa3adb6, m: true, r: 0.35 }); for (const x of P) for (const a of [-0.055, 0.055]) for (const b of [-0.045, 0.045]) g.cyl(0.011, 0.009, 0.012, 6, { x: x + a, y: 0.013, z: b, cap: 'top' }); });
  }
}
/** Sned rand målad på en stående plåt. */
const slab4 = (g: Geo, x: number, y0: number, y1: number, w: number, k: number, z: number, s: number): void => { const a = [x, y0, z], b = [x + w, y0, z], c = [x + w + k, y1, z], d = [x + k, y1, z]; if (s > 0) g.quad(a, b, c, d); else g.quad(b, a, d, c); };

// ---------- Trekantigt tak ----------
const HJ = 2.5980762, RA3 = Math.atan2(ROOF_H, HJ), RL3 = Math.sqrt(ROOF_H ** 2 + HJ ** 2), KV = 1.5 / RL3, KN = Math.sqrt(1 + KV * KV);
/** Lutar från sin takfot (−z) upp till hörnet i +z. m = öppna sidor: 1 vänster, 2 höger, 8 takfoten. 16 = det här taket bär spiran. */
function takTri(g: Geo, gr: number, r: Rng, m: number): void {
  const e = m & 8 ? (gr === 2 ? 0.41 : 0.34) : 0, ov = m & 1 ? 0.2 * KN : 0, oh = m & 2 ? 0.2 * KN : 0, t = Math.min(RL3 + (ov + oh) / (2 * KV), RL3 + (ov + oh ? 0.1 : 0));
  /* i takplanet: s = meter uppför lutningen, L och H = vänster och höger kant där */
  const L = (s: number) => -(1.5 - s * KV) - ov, H = (s: number) => 1.5 - s * KV + oh, trap = (a: number, b: number, q = 0): [number, number][] => [[L(a) + q, a], [H(a) - q, a], [Math.max(H(b) - q, L(b) + q + 0.001), b], [L(b) + q, b]];
  const uppat = (x: number, q: number): number => Math.min(t, x < 0 ? (1.5 + x + ov) / KV : (1.5 - x + oh) / KV) - q; const rader = (st: number, f: (a: number, b: number, i: number) => void) => { for (let i = 0; ; i++) { const b = t - i * st, a = Math.max(-e, b - st); if (b - a < 0.02) break; f(a, b, i); if (a <= -e) break; } };
  for (const s of [-1, 1]) if (m & (s < 0 ? 1 : 2)) { g.push().t(s * 0.75, 0, 0.4330127).ry(s < 0 ? -Math.PI / 3 : (-2 * Math.PI) / 3); if (s > 0) g.sc(1, 1, -1); gable(g, gr, r); g.pop(); }
  g.push().t(0, LIFT, -APO3).rx(-RA3); const spar = (M: MatOpt, X: number[], w: number, h: number, y: number) => { for (const x of X) { const u = uppat(x, 0.12); if (u + e > 0.3) balkz(g, r, M, w, h, u + e - 0.04, x, y, (u - e) / 2); } };
  if (gr === 0) { rader(RL3 / 12, (a, b, i) => { tra(g, r, i % 2 ? STICK : STICKD, 0.05, 0); prism(g, trap(a + 0.01, b - 0.035), -0.06, -0.01 - r.range(0, 0.012), true, true, true); }); spar(STICKD, [-0.95, -0.02, 0.95], 0.1, 0.13, -0.125); }
  else if (gr === 1) {
    rader(RL3 / 14, (a, b, i) => { const z = (a + b) / 2, st = b - a, x0 = L(z) - 0.02, x1 = H(z) + 0.02; if (x1 - x0 < 0.08) return; g.only(3, () => { bredder(r, x0, x1, Math.min(0.34, x1 - x0), (x, w) => { tra(g, r, { c: 0x775038 }, 0.1, 0.5); g.push().t(x, -0.045 + r.range(0, 0.006), z + r.range(-0.012, 0.012)).rx(0.10); g.box(w - 0.006, 0.035, st + 0.07, 0.007, { skip: 'b' }); g.pop(); }); }); g.only(4, () => { g.m({ c: shade(0x775038, i % 2 ? 0.94 : 1.05), l: 'grain', r: 0.9 }); g.box(x1 - x0, 0.035, st + 0.07, 0, { x: (x0 + x1) / 2, y: -0.045, z, rx: 0.10 }); }); });
    rader(0.27, (a, b) => { tra(g, r, { ...PLANK, c: 0x7c5a3e }, 0.05); prism(g, trap(a + 0.003, b - 0.003), -0.09, -0.06, true, true, true); }); spar(BEAM, [-0.92, 0, 0.92], 0.12, 0.14, -0.14);
  } else if (gr === 2) {
    pannor(g, -e - 0.03, t, L, H, 3);
    rader(0.27, (a, b) => { tra(g, r, { ...PLANK, c: 0x6a4a34 }, 0.05); prism(g, trap(a + 0.003, b - 0.003), -0.1, -0.05, true, true, true); }); spar(BEAM, [-0.95, 0, 0.95], 0.12, 0.12, -0.15);
  } else if (gr === 3) { g.m(CONC); prism(g, trap(-e, t), -0.2, 0); g.m({ c: 0x3f4447, l: 'concrete', r: 0.95 }); prism(g, trap(-e + 0.1, t - 0.24, 0.1), -0.001, 0.014, true, false); }
  else { g.m({ c: 0x3f4a55, l: 'seam', m: true, r: 0.45 }); prism(g, trap(-e - 0.02, t), -0.05, 0); g.m(STEELD); for (let i = -3; i <= 3; i++) { const x = i * 0.4966, u = uppat(x, 0.02); if (u + e > 0.1) g.box(0.035, 0.05, u + e + 0.02, 0.008, { x, y: -0.005, z: (u - e) / 2 }); } spar(STEELD, [-0.75, 0.75], 0.1, 0.12, -0.11); const w = H(0.06) - L(0.06); g.box(w - 0.1, 0.13, 0.12, 0.01, { x: (H(0.06) + L(0.06)) / 2, y: -0.18, z: 0.06 }); }
  // Vindskivor, valmar och takfot
  const T = gr === 2 ? { ...BEAM, c: 0x4a3425 } : TRIM[gr]!; for (const s of [-1, 1]) {
    const f = s < 0 ? L : H, a = -e, x0 = f(a), x1 = f(t), len = Math.sqrt((x1 - x0) ** 2 + (t - a) ** 2); g.push().t((x0 + x1) / 2, 0, (a + t) / 2).ry(Math.atan2(x1 - x0, t - a));
    if (m & (s < 0 ? 1 : 2)) { g.m(T); g.box(0.045, 0.2, len + 0.02, 0.01, { x: s * 0.01, y: -0.185 }); if (gr === 1) { g.m({ c: 0x4a3425, l: 'grain', r: 0.85 }); g.box(0.1, 0.03, len + 0.03, 0.008, { x: -s * 0.02, y: 0.008 }); } }
    else { g.rz(-s * VALM); /* i valmens eget plan: lodrätt genom kanten. Gratsparren under skarven delas av två takfall, så bara det ena ritar den */
      if (s > 0 && gr !== 3) balkz(g, r, gr === 0 ? STICKD : gr === 4 ? STEELD : BEAM, 0.14, 0.17, len - 0.08, 0, -0.155, 0.03);
      if (gr === 0) balkz(g, r, STICKD, 0.09, 0.07, len, 0, 0.02, 0, 0.016); else if (gr === 1) for (const q of [-1, 1]) { tra(g, r, { c: 0x5b4030 }, 0.04, 0.2); g.push().rz(-q * VALM); g.box(0.15, 0.028, len, 0.007, { x: q * 0.07, y: 0.012 }); g.pop(); }
      else if (gr === 2) { const n = Math.round(len / 0.36); for (let i = 0; i < n; i++) { g.m({ c: shade(0x9a4630, r.range(0.9, 1.08)), l: 'flat', r: 0.8 }); g.push().t(0, -0.035, -len / 2 + (len * (i + 0.5)) / n).rx(HP).cyl(0.105, 0.122, len / n + 0.03, 8, { y: -len / n / 2 }); g.pop(); } }
      else if (gr === 3) { g.m(CONCD); for (const q of [-1, 1]) { g.push().rz(-q * VALM); g.box(0.16, 0.02, len, 0.004, { x: q * 0.075, y: 0.006 }); g.pop(); } } else { g.m({ c: 0x39434d, l: 'metal', m: true, r: 0.45 }); for (const q of [-1, 1]) { g.push().rz(-q * VALM); g.box(0.15, 0.02, len, 0.004, { x: q * 0.07, y: 0.012 }); g.pop(); } g.m(STEELD); g.box(0.03, 0.06, len, 0.006, { y: 0.01 }); } }
    g.pop();
  }
  if (m & 8 && gr !== 3) { const x0 = L(-e), x1 = H(-e), W = x1 - x0, cx = (x0 + x1) / 2; g.m(T); g.box(W, 0.13, 0.04, 0.008, { x: cx, y: -0.17, z: -e + 0.01 }); if (gr === 2 || gr === 4) { g.m({ c: 0x2f353b, m: true, r: 0.5 }); g.push().t(cx, -0.07, -e - 0.06).rz(HP).cyl(0.055, 0.055, W, 8, { y: -W / 2, cap: 'both' }); g.pop(); } }
  g.pop();
  if (m & 16) spira(g, gr);
}
/** Halva vinkeln mellan två takfall som möts i en sexkantig huv. */
const VALM = 0.3195;
/** Spiran där takfallen möts. */
function spira(g: Geo, gr: number): void {
  g.push().t(0, ROOF_H + LIFT, 2 * APO3); if (gr === 0) { g.m(STICKD); g.box(0.09, 0.75, 0.09, 0.02, { y: -0.2 }); g.m(ROPE); g.box(0.13, 0.12, 0.13, 0.03, { y: 0.06 }); g.m({ c: 0xc7352d, l: 'fabric', r: 0.9 }); for (const s of [1, -1]) { const a = [0.03, 0.52, s * 0.002], b = [0.4, 0.42, s * 0.03], c = [0.03, 0.3, s * 0.002]; if (s > 0) g.triP(c, b, a); else g.triP(a, b, c); } }
  else if (gr === 1) { g.m({ c: 0x4a3425, l: 'grain', r: 0.7 }); g.lathe([[0.17, -0.12], [0.17, 0.03], [0.09, 0.07], [0.055, 0.13], [0.05, 0.22], [0.095, 0.27], [0.115, 0.34], [0.09, 0.42], [0.04, 0.47], [0.022, 0.56], [0, 0.62]], 14); }
  else if (gr === 2) { const K: MatOpt = { c: 0x5c9a86, l: 'metal', r: 0.55 }; g.m(K); g.lathe([[0.2, -0.14], [0.2, 0.02], [0.1, 0.1], [0.045, 0.24], [0.035, 0.34], [0.075, 0.37], [0.11, 0.43], [0.12, 0.49], [0.1, 0.56], [0.05, 0.61], [0.018, 0.68], [0.012, 1.04], [0, 1.08]], 14); g.box(0.3, 0.012, 0.012, 0.002, { y: 0.8 }); g.m({ c: 0xd9a441, l: 'metal', r: 0.3, m: true }); g.push().t(0.02, 0.89, 0); g.extrude([[-0.24, 0.02], [-0.1, 0.0], [0.06, -0.03], [0.24, 0.035], [0.1, 0.07], [0.12, 0.13], [-0.02, 0.075], [-0.16, 0.075], [-0.25, 0.11]], 0.012); g.pop(); }
  else { g.m(STEELD); g.lathe([[0.18, -0.12], [0.18, 0.03], [0.05, 0.09], [0.03, 0.1], [0.022, 0.9], [0, 0.92]], 10); g.m({ c: 0xb9c2c9, l: 'metal', r: 0.35, m: true }); for (let i = 0; i < 4; i++) { g.push().t(0, 0.4 + i * 0.12, 0).rz(HP).cyl(0.007, 0.007, 0.5 - i * 0.09, 5, { y: -0.25 + i * 0.045 }); g.pop(); } g.m({ c: 0xff3b30, e: 7, r: 0.3 }); g.sphere(0.035, 8, { y: 0.94 }); }
  g.pop();
}

const cache = new Map<string, THREE.BufferGeometry>();
/** m gäller bara tak: vilka sidor som är stängda (roofMask). */
export function pieceGeo(k: PieceKind, gr: number, m = 0): THREE.BufferGeometry {
  const key = `${k}${gr}.${m}`, hit = cache.get(key); if (hit) return hit; const g = new Geo(); g.lod = true; const r = new Rng(77 + gr * 31 + k.length * 7 + k.charCodeAt(0)); const tri = isTri(k), H = WALL_H;
  switch (k) {
    case 'fsq': case 'ftri': deck(g, gr, tri, r, false); for (const e of edgesOf(tri)) { g.push().ry(e.yaw).t(0, 0, e.d); skirt(g, gr, r); g.pop(); } break;
    case 'floor': case 'floortri': deck(g, gr, tri, r); break;
    case 'wall': panel(g, gr, -APO, APO, 0, H, r); for (const x of [-APO, APO]) post(g, gr, x, 0, H); break;
    case 'half': panel(g, gr, -APO, APO, 0, 1.04, r); for (const x of [-APO, APO]) post(g, gr, x, 0, 1.12); g.m(TRIM[gr]!); g.box(3, 0.08, 0.27, 0.015, { y: 1.02 }); break;
    case 'door': panel(g, gr, -APO, -0.55, 0, H, r); panel(g, gr, 0.55, APO, 0, H, r); panel(g, gr, -0.55, 0.55, 2.2, H, r, 't'); frame(g, gr, -0.55, 0.55, 0, 2.2, false); for (const x of [-APO, APO]) post(g, gr, x, 0, H); g.m(TRIM[gr]!); g.box(1.1, 0.012, 0.24, 0.002, { y: 0 }); break;
    case 'garage': panel(g, gr, -APO, -1.25, 0, H, r); panel(g, gr, 1.25, APO, 0, H, r); panel(g, gr, -1.25, 1.25, 2.5, H, r, 't'); frame(g, gr, -1.25, 1.25, 0, 2.5, false); for (const x of [-APO, APO]) post(g, gr, x, 0, H); break;
    case 'win': panel(g, gr, -APO, APO, 0, 0.9, r); panel(g, gr, -APO, APO, 2.0, H, r); panel(g, gr, -APO, -0.65, 0.9, 2, r, ''); panel(g, gr, 0.65, APO, 0.9, 2, r, ''); frame(g, gr, -0.65, 0.65, 0.9, 2, true); for (const x of [-APO, APO]) post(g, gr, x, 0, H); break;
    case 'stairs': stairs(g, gr, r); break; case 'roof': roof(g, gr, r, m); break; case 'ramp': ramp(g, gr, r); break;
    case 'lucka': luckhal(g, gr, r); break; case 'racke': racke(g, gr, r); break; case 'rooftri': takTri(g, gr, r, m); break;
  }
  const l = g.levels(), b = l[0]; b.userData.lv = l; cache.set(key, b); return b;
}
export const gradeColor = (g: number) => [0xb78a5a, 0x9a6b45, 0xb45f45, 0xa3a5a6, 0x7b858e][g]!;
