/** Byggdelar i fem material. Varje del är en egen modell, inte bara en ny färg. */
import * as THREE from 'three';
import { APO, APO3, WALL_H, type PieceKind } from '../../shared/data/build.ts';
import { isTri, ROOF_H } from '../../shared/sim/building.ts';
import { Rng } from '../../shared/rng.ts';
import { Geo, shade, type MatOpt } from '../render/geo.ts';

const HP = Math.PI / 2;
const STICK: MatOpt = { c: 0xb78a5a, l: 'grain', r: 0.92 }, STICKD: MatOpt = { c: 0x94693f, l: 'grain', r: 0.95 }, ROPE: MatOpt = { c: 0xcdb98c, l: 'fabric', r: 1 };
const PLANK: MatOpt = { c: 0x9a6b45, l: 'planks', r: 0.86 }, BEAM: MatOpt = { c: 0x5d4230, l: 'grain', r: 0.85 };
const BRICK: MatOpt = { c: 0xb45f45, l: 'brick', r: 0.88 }, LIME: MatOpt = { c: 0xc4bbac, l: 'concrete', r: 0.9 };
const CONC: MatOpt = { c: 0xa3a5a6, l: 'concrete', r: 0.82 }, CONCD: MatOpt = { c: 0x7d8082, l: 'concrete', r: 0.85 };
const STEEL: MatOpt = { c: 0x7b858e, l: 'metal', r: 0.42, m: true }, STEELD: MatOpt = { c: 0x474e56, l: 'metal', r: 0.5, m: true }, WARN: MatOpt = { c: 0xe2a92f, l: 'metal', r: 0.55 }, HOLE: MatOpt = { c: 0x2a2c2e, r: 1 };

/** Prisma med plan ovansida: hörn (x,z) motsols sett uppifrån. */
function prism(g: Geo, p: [number, number][], y0: number, y1: number, side = true, bottom = true): void {
  const n = p.length; let a2 = 0; for (let i = 0; i < n; i++) { const [x, z] = p[i]!, [u, v] = p[(i + 1) % n]!; a2 += x * v - u * z; } const q = a2 > 0 ? [...p].reverse() : p;
  const t = q.map(([x, z]) => g.vert(x, y1, z, 0, 1, 0, x, z)); for (let i = 1; i < n - 1; i++) g.tri(t[0]!, t[i]!, t[i + 1]!);
  if (bottom) { const b = q.map(([x, z]) => g.vert(x, y0, z, 0, -1, 0, x, z)); for (let i = 1; i < n - 1; i++) g.tri(b[0]!, b[i + 1]!, b[i]!); }
  if (side) for (let i = 0; i < n; i++) { const [x, z] = q[i]!, [u, v] = q[(i + 1) % n]!; g.quad([x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]); }
}
/** Bredd på cellen vid ett visst z (kvadrat eller liksidig triangel). */
const halfAt = (tri: boolean, z: number) => (tri ? Math.max(0, 1.5 * (1 - (z + APO3) / 2.5980762)) : APO);
const strip = (tri: boolean, z0: number, z1: number): [number, number][] => { const a = halfAt(tri, z0), b = halfAt(tri, z1); return b < 0.01 ? [[-a, z0], [a, z0], [0, z1]] : [[-a, z0], [a, z0], [b, z1], [-b, z1]]; };
const zr = (tri: boolean): [number, number] => (tri ? [-APO3, 1.7320508] : [-APO, APO]);
const edgesOf = (tri: boolean): { yaw: number; d: number }[] => (tri ? [Math.PI, Math.PI / 3, -Math.PI / 3].map((yaw) => ({ yaw, d: APO3 })) : [0, HP, Math.PI, -HP].map((yaw) => ({ yaw, d: APO })));

function bolts(g: Geo, pts: [number, number][], z: number, r = 0.022): void { for (const [x, y] of pts) for (const s of [1, -1]) { g.push().t(x, y, s * z); if (s < 0) g.ry(Math.PI); g.rx(HP).cyl(r, r * 0.7, 0.016, 6, { cap: 'top' }); g.pop(); } }

/** En rektangulär väggyta, mitten i z = 0. */
function panel(g: Geo, gr: number, x0: number, x1: number, y0: number, y1: number, r: Rng): void {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2; if (w < 0.02 || h < 0.02) return;
  if (gr === 0) {
    g.m(STICK); const n = Math.max(1, Math.round(w / 0.5)); for (let i = 0; i <= n; i++) { const x = x0 + 0.05 + ((w - 0.1) * i) / n; g.m(i % 2 ? STICK : STICKD); g.box(0.09, h, 0.09, 0.012, { x: x + r.range(-0.01, 0.01), y: y0, z: -0.02 }); }
    g.m(STICKD); g.box(w, 0.09, 0.14, 0.012, { x: cx, y: y0 }); g.box(w, 0.09, 0.14, 0.012, { x: cx, y: y1 - 0.09 }); const m = Math.max(0, Math.round(h / 0.62) - 1); for (let i = 1; i <= m; i++) { g.m(i % 2 ? STICKD : STICK); g.box(w - 0.02, 0.07, 0.035, 0.008, { x: cx, y: y0 + (h * i) / (m + 1) + r.range(-0.03, 0.03), z: 0.055, rz: r.range(-0.012, 0.012) }); }
    if (w > 1.4 && h > 1.4) { const a = Math.atan2(h - 0.2, w * 0.48), L = Math.hypot(h - 0.2, w * 0.48); g.m(STICK); g.box(L, 0.085, 0.035, 0.008, { x: cx - w * 0.23, y: y0 + h / 2, z: -0.085, rz: a, c: true }); g.box(L, 0.085, 0.035, 0.008, { x: cx + w * 0.23, y: y0 + h / 2, z: -0.085, rz: -a, c: true }); g.m(ROPE); g.box(0.13, 0.13, 0.16, 0.03, { x: cx, y: y1 - 0.18, z: -0.03 }); }
  } else if (gr === 1) {
    const n = Math.max(1, Math.round(w / 0.27)); for (let i = 0; i < n; i++) { const bw = w / n; g.m({ ...PLANK, c: shade(PLANK.c!, r.range(0.84, 1.12)) }); g.box(bw - 0.012, h - 0.02, 0.10 + r.range(0, 0.022), 0.008, { x: x0 + bw * (i + 0.5), y: y0 + 0.01 }); } g.m(HOLE); g.box(w - 0.02, h - 0.04, 0.05, 0, { x: cx, y: y0 + 0.02 });
    g.m(BEAM); const bh = Math.min(0.15, h * 0.3); g.box(w, bh, 0.19, 0.014, { x: cx, y: y0 }); g.box(w, bh, 0.19, 0.014, { x: cx, y: y1 - bh }); if (h > 2) g.box(w, 0.12, 0.17, 0.014, { x: cx, y: y0 + h * 0.5 - 0.06 }); if (w > 2.4) for (const s of [-1, 1]) { const a = Math.atan2(h / 2 - 0.2, w * 0.42) * s; g.box(Math.hypot(h / 2 - 0.2, w * 0.42), 0.11, 0.165, 0.012, { x: cx + s * w * 0.235, y: y0 + h * 0.255, rz: -a, c: true }); }
  } else if (gr === 2) {
    g.m(BRICK); g.box(w, h, 0.19, 0.006, { x: cx, y: y0 }); if (y0 < 0.01) { g.m(LIME); g.box(w, 0.14, 0.215, 0.014, { x: cx, y: y0 }); } if (y1 > WALL_H - 0.01) { g.m(LIME); g.box(w, 0.13, 0.215, 0.014, { x: cx, y: y1 - 0.13 }); }
  } else if (gr === 3) {
    const nx = Math.max(1, Math.round(w / 1.5)), ny = Math.max(1, Math.round(h / 1.5)); g.m(CONCD); g.box(w, h, 0.15, 0, { x: cx, y: y0 }); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const pw = w / nx, ph = h / ny, px = x0 + pw * (i + 0.5), py = y0 + ph * j; g.m({ ...CONC, c: shade(CONC.c!, r.range(0.95, 1.05)) }); g.box(pw - 0.014, ph - 0.014, 0.2, 0.012, { x: px, y: py + 0.007 }); if (pw > 0.7 && ph > 0.7) { g.m(HOLE); for (const a of [-0.3, 0.3]) for (const b of [0.2, 0.8]) for (const s of [1, -1]) { g.push().t(px + a * pw, py + b * ph, s * 0.1005); if (s < 0) g.ry(Math.PI); g.rx(HP).cyl(0.026, 0.026, 0.001, 9, { cap: 'top' }); g.pop(); } } }
  } else {
    g.m(STEEL); g.box(w, h, 0.12, 0.004, { x: cx, y: y0 }); const f = Math.min(0.12, w * 0.3, h * 0.3); g.m(STEELD); g.box(w, f, 0.2, 0.012, { x: cx, y: y0 }); g.box(w, f, 0.2, 0.012, { x: cx, y: y1 - f }); g.box(f, h - 2 * f + 0.01, 0.196, 0.012, { x: x0 + f / 2, y: y0 + f - 0.005 }); g.box(f, h - 2 * f + 0.01, 0.196, 0.012, { x: x1 - f / 2, y: y0 + f - 0.005 }); if (w > 1.6) { g.box(0.09, h - 2 * f + 0.01, 0.17, 0.01, { x: cx, y: y0 + f - 0.005 }); if (h > 2) { g.m(WARN); g.box(w - 2 * f, 0.10, 0.126, 0.003, { x: cx, y: y0 + 0.36 }); g.m({ c: 0x23262a, l: 'metal', r: 0.6 }); for (let i = 0; i < Math.floor((w - 2 * f) / 0.24); i++) g.box(0.09, 0.10, 0.128, 0.001, { x: x0 + f + 0.12 + i * 0.24, y: y0 + 0.36 }); } }
    g.m({ c: 0xa3adb6, m: true, r: 0.35 }); const P: [number, number][] = []; const nx = Math.max(1, Math.round(w / 0.36)); for (let i = 0; i <= nx; i++) { const x = x0 + f / 2 + ((w - f) * i) / nx; P.push([x, y0 + f / 2], [x, y1 - f / 2]); } const ny = Math.round(h / 0.42); for (let i = 1; i < ny; i++) { const y = y0 + (h * i) / ny; P.push([x0 + f / 2, y], [x1 - f / 2, y]); } bolts(g, P, 0.1);
  }
}
/** Stolpe i väggens ändar som täcker hörnen. */
function post(g: Geo, gr: number, x: number, y0: number, y1: number): void {
  const h = y1 - y0; if (gr === 0) { g.m(STICKD); g.box(0.13, h, 0.13, 0.02, { x, y: y0 }); g.m(ROPE); for (const y of [y0 + 0.12, y1 - 0.24]) g.box(0.155, 0.1, 0.155, 0.03, { x, y }); }
  else if (gr === 1) { g.m(BEAM); g.box(0.235, h, 0.235, 0.025, { x, y: y0 }); } else if (gr === 2) { g.m({ ...BRICK, c: 0x9a4c38 }); g.box(0.25, h, 0.25, 0.012, { x, y: y0 }); g.m(LIME); g.box(0.28, 0.13, 0.28, 0.014, { x, y: y1 - 0.13 }); g.box(0.28, 0.14, 0.28, 0.014, { x, y: y0 }); }
  else if (gr === 3) { g.m(CONCD); g.box(0.255, h, 0.255, 0.03, { x, y: y0 }); } else { g.m(STEELD); g.box(0.26, h, 0.26, 0.035, { x, y: y0 }); g.m(WARN); g.box(0.265, 0.12, 0.265, 0.03, { x, y: y0 + 1.0 }); }
}
const TRIM: MatOpt[] = [STICKD, { c: 0x4a3425, l: 'grain', r: 0.8 }, LIME, { c: 0x5f6365, l: 'concrete', r: 0.8 }, { c: 0x2f353b, l: 'metal', m: true, r: 0.45 }];
/** Karm runt en öppning. */
function frame(g: Geo, gr: number, x0: number, x1: number, y0: number, y1: number, sill: boolean): void { const t = 0.075, d = 0.245; g.m(TRIM[gr]!); g.box(t, y1 - y0 + (sill ? 0 : t), d, 0.012, { x: x0 - t / 2 + 0.02, y: y0 }); g.box(t, y1 - y0 + (sill ? 0 : t), d, 0.012, { x: x1 + t / 2 - 0.02, y: y0 }); g.box(x1 - x0 + 2 * t, t, d + 0.01, 0.012, { x: (x0 + x1) / 2, y: y1 - 0.02 }); if (sill) g.box(x1 - x0 + 2 * t + 0.06, 0.06, d + 0.09, 0.012, { x: (x0 + x1) / 2, y: y0 - 0.045 }); }

/** Golv eller tak: ovansida vid y = 0, tjocklek 0,2. */
function deck(g: Geo, gr: number, tri: boolean, r: Rng, under = true): void {
  const [za, zb] = zr(tri), L = zb - za;
  if (gr === 0) { const n = 9; for (let i = 0; i < n; i++) { const z = za + (L * i) / n; g.m(i % 2 ? STICK : STICKD); prism(g, strip(tri, z + 0.02, Math.min(zb, z + L / n - 0.05)), -0.055 - r.range(0, 0.012), 0 - r.range(0, 0.012)); } g.m(STICKD); for (const x of [-1.15, -0.38, 0.38, 1.15]) { const z1 = tri ? Math.min(zb, za + 2.598 * (1 - Math.abs(x) / 1.5)) : zb; if (z1 - za > 0.3) g.box(0.10, 0.13, z1 - za - 0.04, 0.01, { x, y: -0.195, z: (za + z1) / 2 }); } }
  else if (gr === 1) { const n = 11; for (let i = 0; i < n; i++) { const z = za + (L * i) / n; g.m({ ...PLANK, c: shade(0xa87a50, r.range(0.84, 1.1)) }); prism(g, strip(tri, z + 0.005, z + L / n - 0.007), -0.07, -r.range(0, 0.006)); } g.m({ c: 0x3a2a1e, l: 'grain' }); prism(g, strip(tri, za + 0.01, zb - 0.01), -0.09, -0.06, true, true); g.m(BEAM); for (const x of [-1.38, -0.46, 0.46, 1.38]) { const z1 = tri ? Math.min(zb, za + 2.598 * (1 - Math.abs(x) / 1.5)) : zb; if (z1 - za > 0.3) g.box(0.12, 0.13, z1 - za - 0.02, 0.01, { x, y: -0.2, z: (za + z1) / 2 }); } }
  else if (gr === 2) { g.m({ c: 0xa98a76, l: 'paving', r: 0.85 }); prism(g, strip(tri, za, zb), -0.06, 0, false, false); g.m(LIME); prism(g, strip(tri, za, zb), -0.2, -0.001, true, true); }
  else if (gr === 3) { const n = tri ? 1 : 2; if (tri) { g.m(CONC); prism(g, strip(tri, za, zb), -0.2, 0); } else for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.m({ ...CONC, c: shade(CONC.c!, r.range(0.96, 1.05)) }); g.box(1.5 - 0.008, 0.2, 1.5 - 0.008, 0.008, { x: -0.75 + i * 1.5, y: -0.2, z: -0.75 + j * 1.5 }); } }
  else { g.m({ c: 0x6a737c, l: 'scale', r: 0.5, m: true, uv: 0.55 }); prism(g, strip(tri, za, zb), -0.05, 0, false, false); g.m(STEELD); prism(g, strip(tri, za, zb), -0.07, -0.001, true, true); if (under) for (const e of edgesOf(tri)) { g.push().ry(e.yaw).t(0, 0, e.d - 0.07); g.box(2.86, 0.14, 0.13, 0.01, { y: -0.2 }); g.pop(); } for (const x of [-0.6, 0.6]) { const z1 = tri ? za + 2.598 * (1 - Math.abs(x) / 1.5) : zb; g.box(0.08, 0.12, z1 - za - 0.2, 0.01, { x, y: -0.19, z: (za + z1) / 2 }); } g.m({ c: 0xa3adb6, m: true, r: 0.35 }); for (const e of edgesOf(tri)) { g.push().ry(e.yaw).t(0, 0, e.d - 0.09); for (let i = -2; i <= 2; i++) g.cyl(0.022, 0.016, 0.012, 6, { x: i * 0.55, cap: 'top' }); g.pop(); } }
}
function skirt(g: Geo, gr: number, r: Rng): void { // lokal +z = utåt, y från −2,6 till −0,1
  const y0 = -2.6, H = 2.48;
  if (gr === 0) { g.m(STICKD); for (const x of [-1.4, 1.4]) g.box(0.14, H, 0.14, 0.02, { x, y: y0, z: -0.10 }); g.m(STICK); g.box(2.8, 0.12, 0.08, 0.01, { y: -0.3, z: -0.06 }); g.box(2.75, 0.09, 0.05, 0.01, { y: -0.95, z: -0.05, rz: 0.24 }); g.box(2.75, 0.09, 0.05, 0.01, { y: -0.95, z: -0.10, rz: -0.24 }); for (let i = 0; i < 7; i++) { g.m(i % 2 ? STICK : STICKD); g.box(0.10, r.range(1.7, 2.3), 0.04, 0.008, { x: -1.15 + i * 0.38, y: y0 + 0.4, z: -0.04 }); } }
  else if (gr === 1) { for (let i = 0; i < 9; i++) { g.m({ ...PLANK, c: shade(0x7d5638, r.range(0.85, 1.1)) }); g.box(3, H / 9 - 0.012, 0.09, 0.01, { y: y0 + (H * i) / 9, z: -0.055 }); } g.m(BEAM); for (const x of [-1.42, 0, 1.42]) g.box(0.17, H, 0.14, 0.015, { x, y: y0, z: -0.055 }); }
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
  else if (gr === 1) { const n = 11, bw = 3 / n; for (let i = 0; i < n; i++) { const a = -APO + bw * i + 0.006, b = a + bw - 0.012;  g.m({ ...PLANK, c: shade(PLANK.c!, r.range(0.84, 1.12)) }); slab(g, [[a, 0.01], [b, 0.01], [b, h(b)], [a, h(a)]], 0.10 + r.range(0, 0.022)); } g.m(HOLE); slab(g, tri, 0.05); g.m(BEAM); bar(0, 0.15, 0.19); bar(0.92, 0.12, 0.17); rail(0.13, 0.18); g.box(0.12, ROOF_H - 0.2, 0.18, 0.012, { x: APO - 0.06, y: 0 }); }
  else if (gr === 2) { g.m(BRICK); slab(g, tri, 0.19); g.m(LIME); bar(0, 0.14, 0.215); rail(0.13, 0.215); }
  else if (gr === 3) { g.m(CONC); slab(g, tri, 0.2); g.m(CONCD); bar(0, 0.05, 0.215); }
  else { g.m(STEEL); slab(g, tri, 0.12); g.m(STEELD); bar(0, 0.12, 0.2); rail(0.12, 0.2); g.box(0.1, ROOF_H - 0.2, 0.19, 0.012, { x: APO - 0.05, y: 0 }); g.m({ c: 0xa3adb6, m: true, r: 0.35 }); bolts(g, [-0.9, -0.5, -0.1, 0.3, 0.7, 1.1].map((x) => [x, 0.06]), 0.1); }
}
/** Tak som lutar från takfoten (−z) upp mot nocken (+z). m = stängda sidor, se roofMask. */
function roof(g: Geo, gr: number, r: Rng, m: number): void {
  const x0 = -APO - (m & 1 ? 0.25 : 0), x1 = APO + (m & 2 ? 0.25 : 0), z1 = RL / 2, z0 = -z1 - (m & 8 ? (gr === 2 ? 0.41 : 0.34) : 0), W = x1 - x0, cx = (x0 + x1) / 2, LL = z1 - z0, cz = (z0 + z1) / 2; const rows = (st: number, f: (z: number, i: number) => void) => { for (let i = 0; z1 - (i + 0.5) * st > z0 - 0.02; i++) f(z1 - (i + 0.5) * st, i); };
  for (const s of [-1, 1]) if (m & (s < 0 ? 1 : 2)) { g.push().t(s * APO, 0, 0).ry(-HP); if (s > 0) g.sc(1, 1, -1); gable(g, gr, r); g.pop(); } if (m & 4) { g.push().t(0, 0, APO); panel(g, gr, -APO, APO, 0, ROOF_H + LIFT - 0.08, r); for (const x of [-APO, APO]) post(g, gr, x, 0, ROOF_H); g.pop(); }
  g.push().t(0, ROOF_H / 2 + LIFT, 0).rx(-RA);
  if (gr === 0) { rows(RL / 11, (z, i) => { g.m(i % 2 ? STICK : STICKD); g.box(W, 0.05, 0.25, 0.01, { x: cx, y: -0.06, z, rx: r.range(-0.02, 0.02) }); }); g.m(STICKD); for (const x of [-1.4, -0.47, 0.47, 1.4]) g.box(0.1, 0.13, LL, 0.012, { x, y: -0.19, z: cz }); }
  else if (gr === 1) { const st = RL / 13; rows(st, (z) => { g.m({ c: shade(0x6f4a33, r.range(0.82, 1.12)), l: 'planks', r: 0.9 }); g.box(W + 0.02, 0.035, st + 0.07, 0.008, { x: cx, y: -0.045, z, rx: 0.10 }); }); g.m({ c: 0x4a3425, l: 'planks' }); g.box(W, 0.03, LL - 0.02, 0, { x: cx, y: -0.09, z: cz }); g.m(BEAM); for (const x of [-1.38, -0.46, 0.46, 1.38]) g.box(0.12, 0.14, LL - 0.03, 0.012, { x, y: -0.21, z: cz }); }
  else if (gr === 2) { g.m({ c: 0xb8573a, l: 'tiles', r: 0.8 }); g.quad([x0 - 0.01, 0, z1], [x1 + 0.01, 0, z1], [x1 + 0.01, 0, z0 - 0.02], [x0 - 0.01, 0, z0 - 0.02]); const n = Math.round(W / 0.25); for (let i = 0; i < n; i++) { g.m({ c: shade(0xb8573a, r.range(0.8, 1.12)), l: 'flat', r: 0.8 }); rows(0.41, (z) => { if (r.next() < 0.45) return; g.push().t(x0 + 0.125 + i * 0.25, -0.03, z); g.rx(HP).cyl(0.065, 0.075, 0.42, 8, { y: -0.21, a0: HP, a1: HP * 3 }); g.pop(); }); } g.m({ c: 0x6a4a34, l: 'planks' }); g.box(W, 0.1, LL, 0.004, { x: cx, y: -0.12, z: cz }); g.m(BEAM); for (const x of [-1.42, 1.42]) g.box(0.12, 0.12, LL + 0.06, 0.012, { x, y: -0.2, z: cz }); }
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

const cache = new Map<string, THREE.BufferGeometry>();
/** m gäller bara tak: vilka sidor som är stängda (roofMask). */
export function pieceGeo(k: PieceKind, gr: number, m = 0): THREE.BufferGeometry {
  const key = `${k}${gr}.${m}`, hit = cache.get(key); if (hit) return hit; const g = new Geo(), r = new Rng(77 + gr * 31 + k.length * 7 + k.charCodeAt(0)); const tri = isTri(k), H = WALL_H;
  switch (k) {
    case 'fsq': case 'ftri': deck(g, gr, tri, r, false); for (const e of edgesOf(tri)) { g.push().ry(e.yaw).t(0, 0, e.d); skirt(g, gr, r); g.pop(); } break;
    case 'floor': case 'floortri': deck(g, gr, tri, r); break;
    case 'wall': panel(g, gr, -APO, APO, 0, H, r); for (const x of [-APO, APO]) post(g, gr, x, 0, H); break;
    case 'half': panel(g, gr, -APO, APO, 0, 1.04, r); for (const x of [-APO, APO]) post(g, gr, x, 0, 1.12); g.m(TRIM[gr]!); g.box(3, 0.08, 0.27, 0.015, { y: 1.02 }); break;
    case 'door': panel(g, gr, -APO, -0.55, 0, H, r); panel(g, gr, 0.55, APO, 0, H, r); panel(g, gr, -0.55, 0.55, 2.2, H, r); frame(g, gr, -0.55, 0.55, 0, 2.2, false); for (const x of [-APO, APO]) post(g, gr, x, 0, H); g.m(TRIM[gr]!); g.box(1.1, 0.012, 0.24, 0.002, { y: 0 }); break;
    case 'garage': panel(g, gr, -APO, -1.25, 0, H, r); panel(g, gr, 1.25, APO, 0, H, r); panel(g, gr, -1.25, 1.25, 2.5, H, r); frame(g, gr, -1.25, 1.25, 0, 2.5, false); for (const x of [-APO, APO]) post(g, gr, x, 0, H); break;
    case 'win': panel(g, gr, -APO, APO, 0, 0.9, r); panel(g, gr, -APO, APO, 2.0, H, r); panel(g, gr, -APO, -0.65, 0.9, 2, r); panel(g, gr, 0.65, APO, 0.9, 2, r); frame(g, gr, -0.65, 0.65, 0.9, 2, true); for (const x of [-APO, APO]) post(g, gr, x, 0, H); break;
    case 'stairs': stairs(g, gr, r); break; case 'roof': roof(g, gr, r, m); break; case 'ramp': ramp(g, gr, r); break;
  }
  const b = g.build(); b.computeBoundingSphere(); cache.set(key, b); return b;
}
export const gradeColor = (g: number) => [0xb78a5a, 0x9a6b45, 0xb45f45, 0xa3a5a6, 0x7b858e][g]!;
