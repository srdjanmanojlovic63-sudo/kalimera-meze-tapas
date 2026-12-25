/** Hjul: däck med spår och rundade skuldror, fälgar av sju slag, bromsskiva och ok. */
import * as THREE from 'three';
import { CARS } from '../../shared/data/cars.ts';
import { lerp } from '../../shared/math.ts';
import { Geo, type MatOpt } from '../render/geo.ts';
import { lodGeo } from './kaross.ts';
import { skoterhjul } from './moped.ts';
import { CHROME, DARK, HP, TAU } from './plat.ts';

/** 0 = fem dubbelekrar, 1 = mörka Y-ekrar, 2 = plåtfälg, 3 = turbinfälg, 4 = terräng, 5 = navkapsel i krom, 6 = moped, 7 = fem breda ekrar. */
const SORT: Record<string, number> = { hatch: 7, sedan: 3, taxi: 3, wagon: 0, sport: 1, van: 2, pickup: 4, epa: 5, moped: 6, police: 0, policevan: 2, armored: 2 };
type P2 = [number, number];

/** En eker längs +y från r0 till r1: bredd, höjd framåt och sidförskjutning ändras längs vägen. */
function eker(g: Geo, r0: number, r1: number, b0: number, b1: number, z0: number, z1: number, tj: number, o: { x0?: number; x1?: number; n?: number } = {}): void {
  const n = o.n ?? 2, x0 = o.x0 ?? 0, x1 = o.x1 ?? 0, rad = (t: number): number[][] => { const r = lerp(r0, r1, t), b = lerp(b0, b1, t) / 2, z = lerp(z0, z1, t ** 1.8), x = lerp(x0, x1, t), f = Math.min(0.005, b * 0.4); return [[x - b - 0.004, r, z - tj], [x - b, r, z - f], [x - b + f, r, z], [x + b - f, r, z], [x + b, r, z - f], [x + b + 0.004, r, z - tj]]; };
  let a = rad(0); for (let i = 1; i <= n; i++) { const c = rad(i / n); for (let j = 0; j < 5; j++) g.quad(a[j]!, a[j + 1]!, c[j + 1]!, c[j]!); a = c; }
}

export function buildWheel(k: string): Geo {
  if (k === 'moped') { const a = lodGeo(), b = lodGeo(); skoterhjul(a, CARS.moped!.wr); b.add(a, new THREE.Matrix4().makeRotationY(HP)); return b; }
  const st = SORT[k]!, r = CARS[k]!.wr + (k === 'sport' || k === 'wagon' || k === 'police' ? 0.02 : k === 'pickup' ? 0.01 : 0), w = st === 6 ? 0.055 : k === 'pickup' ? 0.145 : k === 'sport' ? 0.135 : k === 'armored' ? 0.16 : 0.115, ri = r * (st === 6 ? 0.62 : st === 1 ? 0.74 : st === 4 ? 0.58 : st === 0 || st === 7 ? 0.70 : 0.66), g = lodGeo(); g.push().rx(HP); // axel längs z
  g.m({ c: 0x17181a, l: 'rubber', r: 0.92 }); const sp = st === 6 ? [] : [-0.36, 0, 0.36], P: P2[] = [[ri, -w * 0.90], [r * 0.80, -w * 0.99], [r * 0.90, -w], [r * 0.965, -w * 0.88], [r, -w * 0.62]];
  if (st !== 6) for (const q of sp) P.push([r, w * (q - 0.055)], [r - 0.012, w * (q - 0.04)], [r - 0.012, w * (q + 0.04)], [r, w * (q + 0.055)]); P.push([r, w * 0.62], [r * 0.965, w * 0.88], [r * 0.90, w], [r * 0.80, w * 0.99], [ri, w * 0.90]); g.only(1, () => g.lathe(P, 32)); g.only(6, () => g.lathe([[ri, -w * 0.90], [r * 0.90, -w], [r, -w * 0.6], [r, w * 0.6], [r * 0.90, w], [ri, w * 0.90]], 18));
  if (st === 4) for (let i = 0; i < 24; i++) { g.push().ry((i / 24) * TAU); for (const s of [-1, 1]) g.box(0.040, w * 0.52, 0.022, 0.004, { x: s * 0.012, y: s * w * 0.62 - w * 0.26, z: r * 0.996 }); g.pop(); } else if (st !== 6) { g.m({ c: 0x2a2c2f, l: 'rubber', r: 0.85 }); g.only(1, () => g.lathe([[r * 0.845, w * 1.001], [r * 0.85, w * 1.012], [r * 0.865, w * 1.012], [r * 0.87, w * 1.001]], 32)); }
  const RIM: MatOpt = st === 1 ? { c: 0x32373d, m: true, r: 0.32 } : st === 2 ? { c: 0xb4bac0, m: true, r: 0.45 } : st === 4 ? { c: 0x2a2d31, m: true, r: 0.42 } : { c: 0xcdd3d8, m: true, r: 0.27 }, BLANK: MatOpt = { c: 0xd9dee2, m: true, r: 0.2 }; g.m(st === 1 || st === 4 ? BLANK : RIM);
  g.lathe([[ri + 0.012, w * 0.94], [ri + 0.002, w * 0.985], [ri - 0.012, w * 0.96], [ri - 0.022, w * 0.74]], 32); g.m({ c: 0x3a3e43, m: true, r: 0.5 }); g.lathe([[ri - 0.022, w * 0.74], [ri - 0.034, w * 0.2], [ri - 0.036, -w * 0.85]], 24); g.m({ c: 0x101214, r: 0.9 }); g.cyl(ri - 0.035, ri - 0.035, 0.01, 20, { y: -w * 0.5 }); g.pop();
  if (st === 0 || st === 1 || st === 3 || st === 4 || st === 7) { g.m({ c: 0x8a9097, m: true, r: 0.35 }); g.cyl(ri * 0.70, ri * 0.70, 0.012, 24, { z: w * 0.06, rx: HP }); g.m({ c: 0x565c62, m: true, r: 0.5 }); g.cyl(ri * 0.36, ri * 0.34, 0.022, 14, { z: w * 0.10, rx: HP }); g.m(st === 1 ? { c: 0xd9471f, r: 0.35 } : { c: 0x9d2a24, r: 0.45 }); g.push().rz(-0.9); g.box(ri * 0.62, ri * 0.24, 0.055, 0.016, { y: ri * 0.47, z: w * 0.08 }); g.pop(); }
  const Z = w * 0.80, N = w * 0.52, U = ri - 0.014; g.m(RIM);
  if (st === 0) for (let i = 0; i < 5; i++) { g.push().rz((i / 5) * TAU); for (const s of [-1, 1]) eker(g, ri * 0.14, U, 0.026, 0.030, N, Z, 0.034, { x0: s * 0.016, x1: s * ri * 0.17 }); g.pop(); }
  else if (st === 1) for (let i = 0; i < 5; i++) { g.push().rz((i / 5) * TAU); eker(g, ri * 0.14, ri * 0.52, 0.036, 0.030, N, lerp(N, Z, 0.35), 0.034, { n: 1 }); for (const s of [-1, 1]) eker(g, ri * 0.48, U, 0.020, 0.026, lerp(N, Z, 0.30), Z, 0.032, { x0: s * 0.008, x1: s * ri * 0.25 }); g.m(BLANK); g.only(1, () => { for (const s of [-1, 1]) eker(g, ri * 0.50, U - 0.004, 0.005, 0.008, lerp(N, Z, 0.32) + 0.002, Z + 0.002, 0.002, { x0: s * 0.010, x1: s * ri * 0.25 }); }); g.m(RIM); g.pop(); }
  else if (st === 7) { for (let i = 0; i < 5; i++) { g.push().rz((i / 5) * TAU); eker(g, ri * 0.14, U, 0.050, 0.092, N, Z, 0.036); g.m({ c: 0x23272b, r: 0.6 }); g.only(1, () => eker(g, ri * 0.40, U - 0.016, 0.008, 0.034, lerp(N, Z, 0.30) + 0.0025, Z + 0.0015, 0.002)); g.m(RIM); g.pop(); } }
  else if (st === 3) { for (let i = 0; i < 14; i++) { g.push().rz((i / 14) * TAU); eker(g, ri * 0.24, U, 0.014, 0.036, N * 1.15, Z, 0.030, { x0: 0, x1: ri * 0.13 }); g.pop(); } g.push().rx(HP); g.lathe([[ri * 0.28, N * 0.7], [ri * 0.27, N * 1.10], [ri * 0.20, N * 1.36], [0.001, N * 1.42]], 20); g.pop(); }
  else if (st === 4) for (let i = 0; i < 6; i++) { g.push().rz((i / 6) * TAU); eker(g, ri * 0.16, U, 0.052, 0.076, N * 1.1, Z * 0.96, 0.045); g.pop(); }
  else if (st === 2 || st === 5) { g.push().rx(HP); g.lathe([[ri - 0.012, w * 0.86], [ri * 0.86, w * 0.52], [ri * 0.5, w * 0.40], [ri * 0.36, w * 0.74], [ri * 0.33, w * 0.78], [0.001, w * 0.78]], 28); g.pop(); g.m(DARK); for (let i = 0; i < 10; i++) { g.push().rz((i / 10) * TAU); g.cyl(ri * 0.068, ri * 0.068, 0.012, 9, { y: ri * 0.70, z: w * 0.45, rx: HP }); g.pop(); } if (st === 5) { g.m(CHROME); g.sphere(ri * 0.40, 16, { z: w * 0.62, sz: 0.42 }); g.push().rx(HP); g.lathe([[ri * 0.50, w * 0.50], [ri * 0.46, w * 0.66], [ri * 0.40, w * 0.60]], 20); g.pop(); } }
  else for (let i = 0; i < 10; i++) { g.push().rz((i / 10) * TAU); g.box(0.012, ri, 0.012, 0.003, { y: 0 }); g.pop(); }
  // Nav och bultar
  if (st !== 3 && st !== 5) { g.m(st === 6 || st === 2 ? CHROME : RIM); const z = st === 6 ? w * 0.3 : st === 2 ? w * 0.70 : N; g.cyl(ri * 0.20, ri * 0.175, 0.020, 16, { z: z - 0.004, rx: HP }); g.m({ c: 0x15181b, r: 0.3 }); g.cyl(ri * 0.115, ri * 0.105, 0.008, 12, { z: z + 0.014, rx: HP }); if (st === 4 || st === 2) { g.m(ALU); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.cyl(0.011, 0.011, 0.02, 6, { x: Math.sin(a) * ri * 0.27, y: Math.cos(a) * ri * 0.27, z: w * 0.74, rx: HP }); } } }
  const o = lodGeo(); o.add(g, new THREE.Matrix4().makeRotationY(HP)); return o;
}
const ALU: MatOpt = { c: 0x9aa0a6, m: true, r: 0.35 };
