/** Lådor, väskor, skrothögar, älgen och transporterna som hämtar varor. Origo i botten, framsidan +z. */
import * as THREE from 'three';
import { clamp, damp } from '../../shared/math.ts';
import { Rng } from '../../shared/rng.ts';
import { Geo, shade, type Layer, type MatOpt } from '../render/geo.ts';
import { OUT } from '../render/props_out.ts';
import type { Prop } from '../../shared/world/types.ts';

const HP = Math.PI / 2, TAU = Math.PI * 2;
type Bo = { ry?: number; rx?: number; rz?: number; c?: boolean };
const B = (g: Geo, c: number, l: Layer, w: number, h: number, d: number, x = 0, y = 0, z = 0, bev = 0.01, o: Bo & Omit<MatOpt, 'c'> = {}) => { g.m({ c, l, r: o.r ?? (l === 'metal' ? 0.45 : 0.85), m: o.m, e: o.e, f: o.f, uv: o.uv }); g.box(w, h, d, bev, { x, y, z, ry: o.ry, rx: o.rx, rz: o.rz, c: o.c }); };
const C = (g: Geo, c: number, l: Layer, r0: number, r1: number, h: number, x = 0, y = 0, z = 0, seg = 14, o: Bo & Omit<MatOpt, 'c'> & { cap?: 'both' | 'top' | 'bot' | 'none' } = {}) => { g.m({ c, l, r: o.r ?? (l === 'metal' ? 0.4 : 0.8), m: o.m, e: o.e }); g.cyl(r0, r1, h, seg, { x, y, z, rx: o.rx, rz: o.rz, cap: o.cap }); };
/** Gångjärn: ritar ett lock i eget koordinatsystem, vridet runt x. */
const lid = (g: Geo, y: number, z: number, a: number, f: () => void) => { g.push().t(0, y, z).rx(-a); f(); g.pop(); };

type Fn = (g: Geo, full: boolean, r: Rng) => void;
export const LOOT: Record<string, Fn> = {
  trash(g, full, r) {
    const c = 0x2f6a4c; g.m({ c, l: 'metal', r: 0.62 }); g.push().ry(HP); g.extrude([[-0.56, 0.16], [0.46, 0.16], [0.6, 1.08], [-0.6, 1.24]], 1.8, 0.025); g.pop(); for (const x of [-0.6, 0, 0.6]) B(g, shade(c, 0.82), 'metal', 0.07, 0.9, 0.05, x, 0.18, 0.55, 0.01, { rx: 0.13 }); B(g, shade(c, 0.7), 'metal', 1.86, 0.07, 0.07, 0, 1.03, 0.62, 0.015); for (const s of [-1, 1]) { B(g, 0x8c969c, 'metal', 0.05, 0.05, 0.6, s * 0.94, 0.78, 0, 0.01, { m: true }); for (const z of [-0.42, 0.36]) { C(g, 0x202326, 'rubber', 0.085, 0.085, 0.05, s * 0.72 - 0.025, 0.085, z, 12, { rz: -HP }); } }
    B(g, 0xf0e9d8, 'paint', 0.5, 0.3, 0.012, -0.45, 0.52, 0.565, 0.002, { rx: 0.13 }); g.m({ c: 0x141618, l: 'flat', r: 1 }); g.box(1.7, 0.02, 1.08, 0, { y: 0.98 }); for (const s of [-1, 1]) lid(g, 1.25, -0.6, s < 0 || full ? 0.0 : 1.9, () => { g.push().rx(0.13); B(g, 0x23282c, 'rubber', 0.88, 0.045, 1.24, s * 0.45, 0, 0.62, 0.015, { r: 0.6 }); for (const z of [0.25, 0.65, 1.0]) B(g, 0x30363b, 'rubber', 0.8, 0.02, 0.05, s * 0.45, 0.045, z, 0.006); B(g, 0x14171a, 'rubber', 0.2, 0.04, 0.05, s * 0.45, 0.01, 1.25, 0.01); g.pop(); });
    if (full) for (let i = 0; i < 3; i++) { g.m({ c: [0x1b1e22, 0x25292e, 0x16181c][i]!, l: 'rubber', r: 0.35 }); g.sphere(0.24, 9, { x: 1.18 + i * 0.05 - (i === 2 ? 0.1 : 0), y: 0.19 + (i === 2 ? 0.28 : 0), z: -0.28 + i * 0.4 - (i === 2 ? 0.5 : 0), sy: 0.86, flat: true }); } else { B(g, 0xb48b5c, 'grain', 0.5, 0.02, 0.36, 1.2, 0.0, 0.2, 0.004, { ry: 0.5 }); C(g, 0x8fa3a8, 'metal', 0.035, 0.035, 0.12, 1.05, 0.035, 0.5, 10, { rx: HP }); } void r;
  },
  crate(g, full, r) {
    const W = 1.05, H = 0.7, D = 0.72, c = 0xa87b4c; const side = (w: number, h: number) => { for (let i = 0; i < 4; i++) B(g, shade(c, r.range(0.86, 1.1)), 'planks', w, h / 4 - 0.012, 0.03, 0, (h / 4) * i + 0.03, 0, 0.005); for (const x of [-1, 1]) B(g, shade(c, 0.78), 'planks', 0.09, h, 0.03, x * (w / 2 - 0.045), 0.02, 0.028, 0.006); };
    for (const [y, x, z, w] of [[0, 0, D / 2, W], [Math.PI, 0, -D / 2, W], [HP, W / 2, 0, D], [-HP, -W / 2, 0, D]] as const) { g.push().t(x, 0, z).ry(y); side(w, H); g.pop(); } B(g, 0x2a2119, 'planks', W - 0.06, 0.02, D - 0.06, 0, full ? H - 0.08 : 0.06, 0, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0.03, H - 0.08]) { B(g, 0x4a5056, 'metal', 0.11, 0.06, 0.012, x * (W / 2 - 0.045), y, z * (D / 2 + 0.046), 0.002); }
    const top = () => { for (let i = 0; i < 4; i++) B(g, shade(c, r.range(0.88, 1.12)), 'planks', W + 0.06, 0.03, D / 4 + 0.006, 0, 0, -D / 2 + (D / 4) * (i + 0.5), 0.005); for (const x of [-1, 1]) B(g, shade(c, 0.78), 'planks', 0.09, 0.03, D + 0.04, x * 0.36, 0.03, 0, 0.006); };
    if (full) { g.push().t(0, H + 0.02, 0); top(); g.pop(); B(g, 0x8a2f22, 'paint', 0.34, 0.2, 0.004, 0, 0.3, D / 2 + 0.018, 0); } else { g.push().t(0.1, 0.44, D / 2 + 0.24).rx(1.18); top(); g.pop(); for (let i = 0; i < 8; i++) B(g, 0xd9c186, 'grain', 0.24, 0.008, 0.012, r.range(-0.4, 0.4), 0.09, r.range(-0.25, 0.25), 0, { ry: r.range(0, 3) }); }
  },
  tool(g, full) {
    const c = 0xc23a28; B(g, c, 'metal', 0.78, 0.74, 0.46, 0, 0.14, 0, 0.018, { r: 0.38 }); B(g, shade(c, 0.7), 'metal', 0.74, 0.05, 0.42, 0, 0.1, 0, 0.01); for (const x of [-0.31, 0.31]) for (const z of [-0.16, 0.16]) C(g, 0x1b1d20, 'rubber', 0.055, 0.055, 0.04, x - 0.02, 0.055, z, 12, { rz: -HP });
    const rows: [number, number][] = [[0.17, 0.2], [0.385, 0.16], [0.56, 0.12], [0.695, 0.12]]; rows.forEach(([y, h], i) => { const o = !full && i % 2 === 1 ? 0.24 : 0; if (o) { B(g, 0x5a2018, 'metal', 0.66, h - 0.05, o, 0, y + 0.01, 0.23 + o / 2, 0.004); g.m({ c: 0x17191c, l: 'flat', r: 1 }); g.box(0.62, 0.005, o - 0.03, 0, { y: y + h - 0.045, z: 0.23 + o / 2 }); } B(g, shade(c, 1.12), 'metal', 0.72, h - 0.014, 0.022, 0, y, 0.236 + o, 0.006, { r: 0.35 }); B(g, 0xc9d0d4, 'metal', 0.58, 0.022, 0.022, 0, y + h - 0.05, 0.255 + o, 0.006, { m: true, r: 0.25 }); });
    lid(g, 0.88, -0.22, full ? 0 : 1.25, () => { B(g, c, 'metal', 0.78, 0.06, 0.45, 0, 0, 0.22, 0.02, { r: 0.36 }); if (!full) B(g, 0x24282c, 'rubber', 0.7, 0.01, 0.38, 0, -0.012, 0.22, 0); }); B(g, 0xc9d0d4, 'metal', 0.03, 0.03, 0.34, 0.425, 0.72, 0, 0.01, { m: true, r: 0.25 }); for (const z of [-0.15, 0.15]) B(g, 0xc9d0d4, 'metal', 0.05, 0.03, 0.03, 0.4, 0.72, z, 0.005, { m: true }); B(g, 0xf2e6c8, 'paint', 0.2, 0.07, 0.004, -0.2, 0.225, 0.25, 0); if (!full) { C(g, 0xaab2b8, 'metal', 0.012, 0.012, 0.22, -0.1, 0.9, 0.05, 8, { rz: HP, m: true }); }
  },
  weapon(g, full, r) {
    const c = 0x4f5a37, d = 0x3a4329; B(g, c, 'metal', 1.32, 0.3, 0.5, 0, 0.03, 0, 0.025, { r: 0.72 }); for (const x of [-0.52, 0, 0.52]) B(g, d, 'metal', 0.09, 0.32, 0.54, x, 0.02, 0, 0.012, { r: 0.6 }); for (const x of [-0.45, 0.45]) B(g, 0x202318, 'rubber', 0.14, 0.03, 0.54, x, 0, 0, 0.004); for (const s of [-1, 1]) { B(g, 0x23261d, 'metal', 0.02, 0.12, 0.02, s * 0.67, 0.12, -0.09); B(g, 0x23261d, 'metal', 0.02, 0.12, 0.02, s * 0.67, 0.12, 0.09); C(g, 0x1c1e19, 'rubber', 0.014, 0.014, 0.2, s * 0.69, 0.14, -0.1, 8, { rx: HP }); }
    g.m({ c: 0x15170f, l: 'fabric', r: 1 }); g.box(1.22, 0.01, 0.42, 0, { y: 0.32 }); if (!full) { for (let i = 0; i < 3; i++) B(g, 0x2b2e22, 'fabric', 0.9, 0.012, 0.07, 0, 0.325, -0.14 + i * 0.14, 0.004); }
    lid(g, 0.335, -0.25, full ? 0 : 1.75, () => { B(g, c, 'metal', 1.32, 0.13, 0.5, 0, 0, 0.25, 0.03, { r: 0.72 }); for (const x of [-0.52, 0, 0.52]) B(g, d, 'metal', 0.09, 0.145, 0.53, x, 0, 0.25, 0.012, { r: 0.6 }); B(g, 0xe8c23a, 'paint', 0.34, 0.012, 0.08, -0.26, 0.128, 0.16, 0); B(g, 0xe8c23a, 'paint', 0.22, 0.012, 0.05, -0.26, 0.128, 0.3, 0); for (const x of [-0.26, 0.26]) B(g, 0xaab0a8, 'metal', 0.08, 0.09, 0.02, x, -0.05, 0.512, 0.004, { m: true, r: 0.3 }); }); void r;
  },
  tech(g, full) {
    const c = 0x2f3a46; B(g, c, 'metal', 0.74, 1.12, 0.52, 0, 0.09, 0, 0.02, { r: 0.45 }); for (const x of [-0.3, 0.3]) for (const z of [-0.18, 0.18]) C(g, 0x17191c, 'rubber', 0.045, 0.045, 0.04, x - 0.02, 0.045, z, 10, { rz: -HP }); for (const y of [0.09, 1.17]) B(g, 0x9aa5ae, 'metal', 0.78, 0.035, 0.56, 0, y, 0, 0.01, { m: true, r: 0.32 }); for (const x of [-1, 1]) for (const z of [-1, 1]) B(g, 0x9aa5ae, 'metal', 0.035, 1.1, 0.035, x * 0.375, 0.1, z * 0.265, 0.008, { m: true, r: 0.32 });
    const face = () => { B(g, shade(c, 0.86), 'metal', 0.66, 1.02, 0.02, 0.33, 0, 0, 0.006); for (let i = 0; i < 6; i++) B(g, 0x14181d, 'mesh', 0.5, 0.018, 0.006, 0.33, 0.62 + i * 0.05, 0.012, 0); B(g, 0xc9d0d4, 'metal', 0.02, 0.16, 0.03, 0.6, 0.42, 0.02, 0.005, { m: true, r: 0.25 }); B(g, 0x37c3ff, 'flat', 0.16, 0.05, 0.004, 0.2, 0.32, 0.012, 0, { e: 0.5 }); };
    if (full) { g.push().t(-0.33, 0.14, 0.27); face(); g.pop(); for (let i = 0; i < 4; i++) B(g, i % 2 ? 0x35e08a : 0x37c3ff, 'flat', 0.02, 0.02, 0.006, -0.22 + i * 0.05, 1.08, 0.285, 0, { e: 5 }); } else { g.m({ c: 0x0d1014, l: 'flat', r: 1 }); g.box(0.64, 1.0, 0.01, 0, { y: 0.15, z: 0.262 }); for (let i = 0; i < 4; i++) B(g, 0x59636c, 'metal', 0.62, 0.02, 0.02, 0, 0.32 + i * 0.22, 0.268, 0.002); g.push().t(-0.33, 0.14, 0.27).ry(-1.9); face(); g.pop(); g.m({ c: 0x2a5a78, r: 0.6, l: 'rubber' }); g.tube([[0.1, 0.8, 0.26], [0.16, 0.6, 0.36], [0.05, 0.4, 0.33], [0.1, 0.3, 0.36]], 0.008, 5); }
  },
  bag(g) {
    g.m({ c: 0x2f3338, l: 'fabric', r: 0.9 }); g.push().t(-0.34, 0.165, 0).rz(-HP); g.lathe([[0.001, -0.02], [0.12, 0], [0.165, 0.05], [0.172, 0.18], [0.168, 0.5], [0.16, 0.64], [0.12, 0.69], [0.001, 0.71]], 16); g.pop(); for (const x of [-0.17, 0.17]) { g.m({ c: 0x14161a, l: 'fabric', r: 0.8 }); g.push().t(x, 0.165, 0); g.tube(Array.from({ length: 18 }, (_, i) => [0, Math.cos((i / 18) * TAU) * 0.178, Math.sin((i / 18) * TAU) * 0.178]), 0.014, 5, true); g.pop(); g.tube([[x, 0.31, 0.1], [x * 0.7, 0.42, 0.1], [0, 0.45, 0.09], [-x * 0.7, 0.42, 0.1], [-x, 0.31, 0.1]].slice(0, 5), 0.013, 6); } B(g, 0xc9a24a, 'metal', 0.5, 0.012, 0.02, 0, 0.33, 0, 0.003, { m: true, r: 0.3 }); B(g, 0xff7a2a, 'fabric', 0.13, 0.08, 0.012, 0.0, 0.18, 0.168, 0.004);
  },
  evid(g) {
    B(g, 0xb98d5e, 'grain', 0.5, 0.32, 0.36, 0, 0, 0, 0.008); B(g, 0xc79a69, 'grain', 0.53, 0.09, 0.39, 0, 0.25, 0, 0.008); B(g, 0x2a5fd0, 'paint', 0.534, 0.05, 0.394, 0, 0.18, 0, 0.002); for (let i = 0; i < 6; i++) B(g, 0xf4f4f0, 'paint', 0.05, 0.05, 0.398, -0.22 + i * 0.09, 0.18, 0, 0.001); B(g, 0xf4f0e2, 'paint', 0.2, 0.1, 0.004, 0.08, 0.05, 0.182, 0); g.m({ c: 0x1c2a4a }); for (let i = 0; i < 3; i++) g.box(0.14, 0.008, 0.002, 0, { x: 0.08, y: 0.07 + i * 0.022, z: 0.185 }); g.m({ c: 0x37c3ff, e: 2.5 }); g.box(0.04, 0.012, 0.04, 0, { y: 0.341 });
  },
  stash(g) {
    const c = 0x465a48; B(g, c, 'metal', 1.1, 0.42, 0.56, 0, 0.02, 0, 0.02, { r: 0.6 }); B(g, shade(c, 0.9), 'metal', 1.13, 0.13, 0.59, 0, 0.44, 0, 0.03, { r: 0.55 }); for (const x of [-0.38, 0.38]) { B(g, 0xb99a4a, 'metal', 0.09, 0.14, 0.02, x, 0.37, 0.295, 0.005, { m: true, r: 0.3 }); B(g, shade(c, 0.7), 'metal', 0.05, 0.5, 0.6, x * 1.26, 0.03, 0, 0.01); } B(g, 0xb99a4a, 'metal', 0.12, 0.16, 0.025, 0, 0.36, 0.295, 0.006, { m: true, r: 0.3 }); B(g, 0xf2ead8, 'paint', 0.36, 0.1, 0.004, 0, 0.16, 0.282, 0); for (const x of [-0.42, 0.42]) B(g, 0x2a2119, 'planks', 0.1, 0.03, 0.56, x, 0, 0, 0.004);
  },
};
const cache = new Map<string, THREE.BufferGeometry>();
export function lootGeo(k: string, full: boolean): THREE.BufferGeometry { const q = k + (full ? 1 : 0); let b = cache.get(q); if (!b) { const g = new Geo(); (LOOT[k] ?? LOOT.crate!)(g, full, new Rng(5)); b = g.build(); cache.set(q, b); } return b; }

/** Skrothög att plocka metall ur. */
export function scrapGeo(v: number): THREE.BufferGeometry {
  const q = 'scrap' + v; let b = cache.get(q); if (b) return b; const g = new Geo(), r = new Rng(31 + v * 7); g.m({ c: 0x6f4f3c, l: 'rust', r: 0.95 }); g.lathe([[1.0, -0.05], [0.86, 0.14], [0.55, 0.34], [0.25, 0.46], [0.001, 0.5]], 11, { flat: true }); const cols = [0x8c5a3a, 0x5f6a72, 0x9a9fa3, 0x7a3f2c, 0x4f6a78];
  for (let i = 0; i < 11; i++) { const a = r.range(0, TAU), d = r.range(0.15, 0.85), y = 0.52 * (1 - d) + 0.05; B(g, cols[i % 5]!, i % 3 ? 'rust' : 'metal', r.range(0.25, 0.6), 0.015, r.range(0.2, 0.42), Math.cos(a) * d, y, Math.sin(a) * d, 0.003, { rx: r.range(-0.7, 0.7), rz: r.range(-0.7, 0.7), ry: a }); }
  // Däck, tvättmaskin, rör, avgasrör
  g.m({ c: 0x1c1e20, l: 'rubber', r: 0.9 }); g.push().t(0.72, 0.14, 0.36).rx(0.25).rz(0.12); g.lathe([[0.17, 0], [0.31, 0], [0.33, 0.06], [0.33, 0.14], [0.31, 0.2], [0.17, 0.2], [0.17, 0]], 18, { hard: true }); g.pop();
  if (v % 2 === 0) { g.push().t(-0.38, 0.2, 0.12).ry(0.5).rz(0.32); B(g, 0xe2e4e2, 'metal', 0.55, 0.78, 0.5, 0, 0, 0, 0.03, { r: 0.5 }); g.m({ c: 0x2a3036, r: 0.2 }); g.push().t(0, 0.42, 0.25).rx(HP); g.cyl(0.19, 0.19, 0.03, 20); g.pop(); B(g, 0xb9c0c4, 'metal', 0.5, 0.09, 0.01, 0, 0.66, 0.252, 0.002); g.pop(); } else { g.push().t(-0.34, 0.24, 0.05).ry(0.9).rx(-0.75); B(g, 0x3b6e8f, 'metal', 0.95, 0.5, 0.06, 0, 0, 0, 0.02, { r: 0.4 }); B(g, 0x3b6e8f, 'metal', 0.06, 0.42, 0.05, -0.44, 0.46, 0, 0.01); B(g, 0x3b6e8f, 'metal', 0.9, 0.05, 0.05, 0, 0.86, 0, 0.01); B(g, 0x22262a, 'metal', 0.13, 0.03, 0.03, 0.34, 0.38, 0.04, 0.006); g.pop(); }
  for (let i = 0; i < 3; i++) { g.m({ c: [0x8f9aa0, 0xa8673c, 0x6f777c][i]!, l: 'metal', r: 0.4, m: true }); const a = 0.8 + i * 1.9; g.tube([[Math.cos(a) * 0.95, 0.08, Math.sin(a) * 0.95], [Math.cos(a) * 0.3, 0.55 + i * 0.1, Math.sin(a) * 0.3], [Math.cos(a + 2.4) * 0.45, 0.62 + i * 0.07, Math.sin(a + 2.4) * 0.45]], 0.035, 7); }
  b = g.build(); cache.set(q, b); return b;
}

// ---------- Älgen ----------
function elkGeo(part: 'body' | 'head' | 'leg' | 'shin'): THREE.BufferGeometry {
  const g = new Geo(), F = 0x5c4432, D = 0x3b2c22, L = 0xa8937c; g.m({ c: F, l: 'hair', r: 0.95 });
  if (part === 'body') { g.push().t(0, 1.42, -0.95).rx(HP); g.lathe([[0.001, -0.03], [0.22, 0.02], [0.33, 0.18], [0.37, 0.5], [0.39, 0.95], [0.43, 1.4], [0.41, 1.72], [0.28, 1.95], [0.001, 2.05]], 18); g.pop(); g.m({ c: shade(F, 0.85), l: 'hair', r: 0.95 }); g.sphere(0.36, 14, { y: 1.68, z: 0.52, sx: 0.72, sy: 0.8, sz: 1.25 }); g.push().t(0, 1.52, 0.85).rx(0.72); g.lathe([[0.27, 0], [0.24, 0.3], [0.19, 0.62], [0.17, 0.8]], 14); g.pop(); g.m({ c: D, l: 'hair' }); g.sphere(0.06, 8, { y: 1.5, z: -1.02, sy: 1.8 }); }
  else if (part === 'head') { g.push().rx(HP + 0.32); g.lathe([[0.001, -0.16], [0.13, -0.1], [0.155, 0.05], [0.125, 0.3], [0.115, 0.5], [0.13, 0.64], [0.1, 0.74], [0.001, 0.77]], 14); g.pop(); g.m({ c: D, l: 'hair' }); g.sphere(0.115, 12, { y: -0.24, z: 0.66, sx: 0.95, sy: 0.85, sz: 0.8 }); g.push().t(0, -0.3, 0.2).rx(0.2); g.sphere(0.07, 8, { sy: 2.4, sx: 0.5 }); g.pop(); for (const s of [-1, 1]) { g.m({ c: F, l: 'hair' }); g.push().t(s * 0.13, 0.12, -0.06).rz(-s * 1.0).rx(0.2); g.sphere(0.06, 8, { y: 0.12, sy: 2.4, sz: 0.5 }); g.pop(); g.m({ c: 0x0c0a08, r: 0.1 }); g.sphere(0.022, 8, { x: s * 0.125, y: 0.03, z: 0.16 }); g.m({ c: 0x15100c, r: 0.4 }); g.sphere(0.02, 6, { x: s * 0.05, y: -0.22, z: 0.75 }); // Horn
      g.m({ c: L, l: 'bark', r: 0.7 }); g.push().t(s * 0.07, 0.14, -0.02).rz(-s * 1.05); g.cyl(0.032, 0.03, 0.3, 8); g.pop(); g.push().t(s * 0.34, 0.3, -0.04).rz(-s * 0.75).ry(s > 0 ? 0 : 0); for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.32; g.push().rx(a); g.cyl(0.05, 0.012, 0.46 - Math.abs(i - 2.5) * 0.05, 6, { y: 0.02 }); g.pop(); } g.sphere(0.17, 10, { y: 0.1, sx: 0.28, sy: 0.9, sz: 1.25 }); g.pop(); } }
  else if (part === 'leg') { g.push().t(0, -0.74, 0); g.lathe([[0.055, 0], [0.075, 0.2], [0.12, 0.5], [0.15, 0.78]], 10); g.pop(); } else { g.m({ c: L, l: 'hair', r: 0.95 }); g.push().t(0, -0.7, 0); g.lathe([[0.05, 0.08], [0.04, 0.22], [0.042, 0.5], [0.058, 0.72]], 9); g.pop(); g.m({ c: 0x1a1612, r: 0.5 }); g.box(0.1, 0.09, 0.15, 0.02, { y: -0.7, z: 0.02 }); }
  return g.build();
}
let ELK: Record<string, THREE.BufferGeometry> | null = null;
export class ElkMesh {
  group = new THREE.Group(); private in = new THREE.Group(); private head = new THREE.Group(); private legs: { a: THREE.Group; b: THREE.Group; p: number; f: boolean }[] = []; private ph = 0; private sp = 0; private t = Math.random() * 9; private fall = 0; private graze = 0;
  constructor(wm: THREE.Material, dm: THREE.Material) {
    ELK ??= { body: elkGeo('body'), head: elkGeo('head'), leg: elkGeo('leg'), shin: elkGeo('shin') }; const me = (k: string) => { const m = new THREE.Mesh(ELK![k]!, wm); m.userData.depth = dm; return m; }; this.group.add(this.in); this.in.add(me('body')); this.head.position.set(0, 2.08, 1.36); this.head.add(me('head')); this.in.add(this.head);
    for (const [x, z, p] of [[0.2, 0.62, 0], [-0.2, 0.62, 0.5], [0.2, -0.74, 0.5], [-0.2, -0.74, 0]] as const) { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, 1.36, z); b.position.y = -0.7; a.add(me('leg'), b); b.add(me('shin')); this.in.add(a); this.legs.push({ a, b, p, f: z > 0 }); }
  }
  update(dt: number, v: number, dead: boolean): void {
    this.t += dt; this.sp = damp(this.sp, v, 6, dt); const s = this.sp; this.ph = (this.ph + dt * (0.35 + s * 0.42) * (s > 0.15 ? 1 : 0)) % 1; const w = clamp(s / 1.2, 0, 1), run = clamp((s - 2.5) / 3, 0, 1); this.graze = damp(this.graze, s < 0.2 && Math.sin(this.t * 0.21) > 0.2 ? 1 : 0, 1.5, dt); this.fall = damp(this.fall, dead ? 1 : 0, 4, dt);
    for (const l of this.legs) { const p = (this.ph + (run > 0.5 ? (l.f ? 0 : 0.42) + l.p * 0.24 : l.p)) * TAU, A = Math.sin(p) * (0.38 + run * 0.3) * w; l.a.rotation.x = A + this.fall * (l.f ? 0.7 : -0.7); l.b.rotation.x = Math.max(0, Math.cos(p)) * (0.5 + run * 0.5) * w * (l.f ? 1 : -0.6) + this.fall * 0.9 * (l.f ? 1 : -1); }
    this.in.position.y = Math.abs(Math.sin(this.ph * TAU)) * 0.05 * w * (1 + run * 1.6) - this.fall * 0.95; this.in.rotation.z = this.fall * 1.35; this.in.rotation.x = Math.sin(this.ph * TAU) * 0.05 * run; this.head.rotation.x = 0.1 + this.graze * 0.55 + Math.sin(this.ph * TAU * 2) * 0.05 * w - run * 0.25; this.head.rotation.y = Math.sin(this.t * 0.6) * 0.3 * (1 - w);
  }
}

// ---------- Transporterna ----------
/** Smugglarbåten: mattsvart racerbåt med dubbla utombordare. Fören pekar mot +z. */
function speedboat(g: Geo): void {
  const S: number[][][] = []; const n = 12, L0 = 9.4; for (let i = 0; i <= n; i++) { const t = i / n, z = -L0 / 2 + t * L0; const w = 1.35 * (t < 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2.2))), k = t < 0.6 ? 0 : ((t - 0.6) / 0.4) ** 2; S.push([[0, -0.42 + k * 1.15, z], [w * 0.72, -0.12 + k * 0.95, z], [w, 0.42 + k * 0.42, z], [w * 0.97, 0.78 + k * 0.26, z]]); }
  for (let i = 0; i < n; i++) { const a = S[i]!, b = S[i + 1]!; for (let k = 0; k < 3; k++) { g.m({ c: k === 0 ? 0x8f2a22 : k === 1 ? 0x1a1d21 : 0x23272c, l: 'metal', r: 0.28 }); g.quad(b[k + 1]!, a[k + 1]!, a[k]!, b[k]!); const m = (p: number[]) => [-p[0]!, p[1]!, p[2]!]; g.quad(m(a[k + 1]!), m(b[k + 1]!), m(b[k]!), m(a[k]!)); } g.m({ c: 0xe2572f, l: 'metal', r: 0.3 }); const st = (p: number[], q: number[], s: number) => { const A = [s * (p[0]! + 0.006), p[1]! - 0.1, p[2]!], Q2 = [s * (q[0]! + 0.006), q[1]! - 0.1, q[2]!], D = [A[0]!, A[1]! - 0.05, A[2]!], E = [Q2[0]!, Q2[1]! - 0.05, Q2[2]!]; if (s > 0) g.quad(Q2, A, D, E); else g.quad(A, Q2, E, D); }; st(a[3]!, b[3]!, 1); st(a[3]!, b[3]!, -1);
    if (i >= 7) { g.m({ c: 0x30353b, l: 'metal', r: 0.4 }); const y = 0.02; g.quad([-a[3]![0]!, a[3]![1]! + y, a[3]![2]!], [a[3]![0]!, a[3]![1]! + y, a[3]![2]!], [b[3]![0]!, b[3]![1]! + y, b[3]![2]!], [-b[3]![0]!, b[3]![1]! + y, b[3]![2]!]); } }
  const a = S[0]!; g.m({ c: 0x1a1d21, l: 'metal', r: 0.4 }); g.quad([-a[3]![0]!, a[3]![1]!, a[3]![2]!], [-a[1]![0]!, a[1]![1]!, a[1]![2]!], [a[1]![0]!, a[1]![1]!, a[1]![2]!], [a[3]![0]!, a[3]![1]!, a[3]![2]!]);
  B(g, 0x8a6a48, 'planks', 2.4, 0.04, 5.4, 0, 0.3, -1.9, 0.004); B(g, 0x262a30, 'metal', 1.1, 0.62, 0.55, 0.45, 0.34, 0.3, 0.05); g.m({ c: 0x37c3ff, e: 2 }); g.box(0.4, 0.1, 0.01, 0, { x: 0.45, y: 0.8, z: 0.02 }); g.m({ c: 0x101418, l: 'metal', r: 0.2 }); g.push().t(0.45, 0.88, -0.02).rx(1.1); g.tube(Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * TAU) * 0.17, 0, Math.sin((i / 14) * TAU) * 0.17]), 0.016, 6, true); g.pop();
  g.m({ c: 0x1c2c34, r: 0.06 }); g.box(2.3, 0.42, 0.03, 0.01, { y: 0.92, z: 0.72, rx: -0.55 }); for (const x of [-0.5, 0.5]) { B(g, 0xb8452e, 'leather', 0.52, 0.14, 0.5, x, 0.52, -0.65, 0.04); B(g, 0xb8452e, 'leather', 0.52, 0.56, 0.13, x, 0.6, -0.92, 0.04, { rx: -0.12 }); B(g, 0x23272c, 'metal', 0.12, 0.22, 0.12, x, 0.32, -0.65); }
  for (const x of [-0.42, 0.42]) { B(g, 0x14171a, 'metal', 0.42, 0.56, 0.6, x, 0.82, -4.95, 0.1, { r: 0.3 }); B(g, 0xe2572f, 'metal', 0.43, 0.06, 0.5, x, 1.08, -4.97, 0.02); B(g, 0x1f2327, 'metal', 0.16, 1.2, 0.26, x, -0.4, -4.98, 0.03); } for (const [x, z, k] of [[-0.6, -2.4, 0], [0.55, -2.7, 1], [-0.1, -3.4, 0]] as const) { g.push().t(x, 0.34, z).ry(x); LOOT[k ? 'weapon' : 'crate']!(g, true, new Rng(3)); g.pop(); }
  g.m({ c: 0xff3a30, e: 6 }); g.sphere(0.05, 8, { x: 0.5, y: 1.08, z: 3.2 }); g.m({ c: 0x35e08a, e: 6 }); g.sphere(0.05, 8, { x: -0.5, y: 1.08, z: 3.2 }); g.m({ c: 0xfff2d0, e: 6 }); g.sphere(0.06, 8, { y: 1.9, z: -4.3 }); C(g, 0xc4cbce, 'metal', 0.02, 0.02, 1.2, 0, 0.75, -4.3, 6);
}
const fake = (v: number, c?: number): Prop => ({ id: 1, t: '', x: 0, y: 0, z: 0, r: 0, s: 1, v, c });
/** Transport som rör sig: båt, tåg eller flygplan. Fronten pekar mot +z. */
export function transportGeo(k: 'boat' | 'train' | 'plane'): THREE.BufferGeometry {
  let b = cache.get('T' + k); if (b) return b; const g = new Geo(); const ctx = { r: new Rng(1) } as never; if (k === 'boat') speedboat(g); else if (k === 'train') { g.push().t(0, 0, 21); OUT.loco!(g, fake(0.2), ctx); g.pop(); for (const [z, v] of [[7, 0.1], [-6.5, 0.5]] as const) { g.push().t(0, 0, z); OUT.boxcar!(g, fake(v), ctx); g.pop(); } g.push().t(0, 0, -20); OUT.tankcar!(g, fake(0.4), ctx); g.pop(); for (const z of [14, 0.2, -13]) B(g, 0x2a2e31, 'metal', 0.2, 0.2, 1.6, 0, 0.85, z, 0.02); } else OUT.propplane!(g, fake(0.3), ctx);
  b = g.build(); cache.set('T' + k, b); return b;
}
