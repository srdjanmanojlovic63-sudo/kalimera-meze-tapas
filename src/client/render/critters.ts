/** Djuren i Norrhamn: duvor och måsar som lyfter när någon kommer, höns, änder, får och kor.
 *  De finns bara i bilden – servern vet inget om dem – och räknas bara ut när de är nära kameran. */
import * as THREE from 'three';
import type { MapData } from '../../shared/world/types.ts';
import { groundHeight, WATER_Y } from '../../shared/world/map.ts';
import { clamp, damp, dampAngle } from '../../shared/math.ts';
import { hash2 } from '../../shared/rng.ts';
import { Geo, shade } from './geo.ts';

const HP = Math.PI / 2, TAU = Math.PI * 2, rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ---------- Modeller (nosen mot +z) ----------
const dbl = (g: Geo, a: number[], b: number[], c: number[], d: number[]) => { g.quad(a, b, c, d); g.quad(d, c, b, a); };
interface Plume { b: number; w: number; t: number; h: number; k: number; l: number; ring?: number }
const GULL: Plume = { b: 0xf4f4f0, w: 0xaab6c0, t: 0x2a2e33, h: 0xf8f8f4, k: 0xf0b02c, l: 0xe88a3a }, DOVE: Plume = { b: 0x8792a0, w: 0x9aa6b2, t: 0x4a525c, h: 0x4f6a72, k: 0x3a3a3a, l: 0xd8735a, ring: 0x5a8a6a }, DOVE2: Plume = { b: 0xece8e0, w: 0xd8d0c4, t: 0x9a8a7a, h: 0xe8e0d6, k: 0xc8a08a, l: 0xd8735a };
function standing(g: Geo, c: Plume): void {
  g.m({ c: c.b, r: 0.8 }); g.sphere(0.1, 8, { y: 0.17, sx: 0.9, sy: 0.92, sz: 1.65 }); g.cyl(0.055, 0.045, 0.13, 7, { y: 0.19, z: 0.1, rx: 0.25 }); g.m({ c: c.h, r: 0.8 }); g.sphere(0.056, 8, { y: 0.325, z: 0.14 }); if (c.ring) { g.m({ c: c.ring, r: 0.5 }); g.cyl(0.058, 0.055, 0.045, 7, { y: 0.235, z: 0.112, rx: 0.25, cap: 'none' }); }
  g.m({ c: c.w, r: 0.8 }); for (const s of [-1, 1]) g.sphere(0.085, 7, { x: s * 0.058, y: 0.188, z: -0.035, sx: 0.42, sy: 0.72, sz: 1.75 }); g.m({ c: c.t, r: 0.8 }); g.box(0.075, 0.018, 0.14, 0.005, { y: 0.165, z: -0.2 }); for (const s of [-1, 1]) g.box(0.02, 0.03, 0.12, 0.005, { x: s * 0.045, y: 0.18, z: -0.17 });
  g.m({ c: c.k, r: 0.5 }); g.cyl(0.017, 0.004, 0.075, 6, { y: 0.318, z: 0.185, rx: HP }); g.m({ c: 0x111111, r: 0.2 }); for (const s of [-1, 1]) g.sphere(0.0095, 5, { x: s * 0.047, y: 0.337, z: 0.165 }); g.m({ c: c.l, r: 0.6 }); for (const s of [-1, 1]) { g.cyl(0.008, 0.008, 0.1, 4, { x: s * 0.032 }); g.box(0.035, 0.008, 0.05, 0, { x: s * 0.032, z: 0.015 }); }
}
function flying(g: Geo, c: Plume): void {
  g.m({ c: c.b, r: 0.8 }); g.sphere(0.09, 8, { sx: 0.9, sy: 0.85, sz: 1.9 }); g.m({ c: c.h, r: 0.8 }); g.sphere(0.055, 8, { y: 0.02, z: 0.18 }); g.m({ c: c.k, r: 0.5 }); g.cyl(0.017, 0.004, 0.075, 6, { y: 0.015, z: 0.225, rx: HP }); g.m({ c: c.t === 0x2a2e33 ? c.b : c.t, r: 0.8 }); dbl(g, [-0.035, 0, -0.13], [0.035, 0, -0.13], [0.09, 0, -0.29], [-0.09, 0, -0.29]); g.m({ c: 0x111111, r: 0.2 }); for (const s of [-1, 1]) g.sphere(0.0095, 5, { x: s * 0.046, y: 0.034, z: 0.2 });
}
function wing(g: Geo, c: Plume, s: number): void {
  const A = [0, 0, 0.075], B = [s * 0.24, 0.055, 0.1], C = [s * 0.48, 0.02, 0.02], D = [s * 0.62, 0, -0.07], E = [s * 0.44, 0.015, -0.075], F = [s * 0.23, 0.05, -0.095], G = [0, 0, -0.11]; g.m({ c: c.w, r: 0.8 }); dbl(g, A, B, F, G); dbl(g, B, C, E, F); g.m({ c: c.t, r: 0.8 }); g.triP(C, D, E); g.triP(E, D, C);
}
function hen(g: Geo, b: number, w: number): void {
  g.m({ c: b, r: 0.85 }); g.sphere(0.155, 9, { y: 0.29, sx: 0.86, sy: 0.92, sz: 1.2 }); g.cyl(0.095, 0.05, 0.24, 8, { y: 0.32, z: 0.1, rx: 0.35 }); g.sphere(0.062, 8, { y: 0.565, z: 0.195 }); g.m({ c: w, r: 0.85 }); for (const s of [-1, 1]) g.sphere(0.12, 7, { x: s * 0.095, y: 0.3, z: -0.03, sx: 0.36, sy: 0.7, sz: 1.2 }); for (const s of [-1, 0, 1]) g.box(0.03, 0.2, 0.1, 0.012, { x: s * 0.035, y: 0.33, z: -0.17, rx: -0.6, rz: s * -0.2 });
  g.m({ c: 0xd62c22, r: 0.6 }); for (let i = 0; i < 3; i++) g.sphere(0.024, 6, { y: 0.625 - i * 0.004, z: 0.232 - i * 0.034, sx: 0.5 }); g.sphere(0.02, 6, { y: 0.518, z: 0.25, sx: 0.6, sy: 1.4 }); g.m({ c: 0xf0a42c, r: 0.5 }); g.cyl(0.018, 0.003, 0.055, 6, { y: 0.56, z: 0.247, rx: HP }); g.m({ c: 0x111111, r: 0.2 }); for (const s of [-1, 1]) g.sphere(0.01, 5, { x: s * 0.052, y: 0.58, z: 0.215 });
}
function duck(g: Geo, m: boolean): void {
  const b = m ? 0xd8d4c8 : 0x9a7450, w = m ? 0x8d8a84 : 0x7a5a3c; g.m({ c: b, r: 0.8 }); g.sphere(0.16, 9, { y: 0.045, sy: 0.66, sz: 1.55 }); g.m({ c: w, r: 0.8 }); for (const s of [-1, 1]) g.sphere(0.12, 7, { x: s * 0.085, y: 0.085, z: -0.03, sx: 0.5, sy: 0.55, sz: 1.6 }); g.m({ c: m ? 0x2a2622 : 0x6a4e34, r: 0.8 }); g.box(0.09, 0.05, 0.12, 0.02, { y: 0.07, z: -0.25, rx: 0.5 }); g.m({ c: m ? 0x7a4a34 : b, r: 0.8 }); g.sphere(0.09, 7, { y: 0.09, z: 0.15 });
  g.m({ c: m ? 0x1f6e4a : 0x8a6442, r: 0.35 }); g.cyl(0.05, 0.042, 0.13, 7, { y: 0.11, z: 0.17, rx: 0.15 }); g.sphere(0.064, 8, { y: 0.275, z: 0.2 }); if (m) { g.m({ c: 0xffffff }); g.cyl(0.054, 0.052, 0.022, 7, { y: 0.125, z: 0.174, rx: 0.15, cap: 'none' }); } g.m({ c: 0xe8b02c, r: 0.5 }); g.box(0.05, 0.022, 0.09, 0.008, { y: 0.25, z: 0.285 }); g.m({ c: 0x111111, r: 0.2 }); for (const s of [-1, 1]) g.sphere(0.01, 5, { x: s * 0.055, y: 0.292, z: 0.225 });
}
function sheep(g: Geo, wool: number): void {
  g.m({ c: wool, l: 'knit', r: 1 }); g.sphere(0.34, 9, { y: 0.7, sy: 0.95, sz: 1.35, flat: true }); for (let i = 0; i < 16; i++) { const a = i * 2.4, z = -0.4 + (i / 15) * 0.8, q = 0.3 * Math.sqrt(Math.max(0.1, 1 - (z / 0.52) ** 2)); g.m({ c: shade(wool, 0.94 + (i % 3) * 0.04), l: 'knit', r: 1 }); g.sphere(0.135, 6, { x: Math.sin(a) * q, y: 0.73 + Math.cos(a) * q * 0.85, z, flat: true }); } g.sphere(0.07, 6, { y: 0.78, z: -0.5, sy: 1.5 });
}
function sheepHead(g: Geo, wool: number, face: number): void {
  g.m({ c: wool, l: 'knit', r: 1 }); g.sphere(0.15, 7, { y: 0, z: 0.06, flat: true }); g.sphere(0.1, 6, { y: 0.17, z: 0.2, sy: 0.7, flat: true }); g.m({ c: face, r: 0.85 }); g.sphere(0.105, 8, { y: 0.07, z: 0.27, sy: 1.05, sz: 1.5 }); g.sphere(0.07, 7, { y: 0.025, z: 0.4 }); for (const s of [-1, 1]) g.sphere(0.07, 6, { x: s * 0.135, y: 0.13, z: 0.2, sx: 1.2, sy: 0.4, sz: 0.6 }); g.m({ c: 0x111111, r: 0.15 }); for (const s of [-1, 1]) g.sphere(0.017, 5, { x: s * 0.088, y: 0.11, z: 0.33 });
}
function cow(g: Geo, c: number, w: number): void {
  g.m({ c, r: 0.85 }); g.box(0.66, 0.68, 1.5, 0.16, { y: 0.72 }); g.sphere(0.34, 9, { y: 1.12, z: 0.62, sx: 0.8, sy: 0.85, sz: 0.8 }); g.sphere(0.36, 9, { y: 1.1, z: -0.56, sx: 0.94, sy: 0.88, sz: 0.7 }); g.box(0.12, 0.09, 1.3, 0.04, { y: 1.37 }); g.m({ c: w, r: 0.85 }); for (const [x, y, z, r] of [[0.31, 1.14, 0.1, 0.24], [-0.31, 1.02, -0.3, 0.26], [0.3, 0.98, -0.55, 0.17], [-0.3, 1.18, 0.4, 0.18]] as const) g.sphere(r, 8, { x, y, z, sx: 0.2, sy: 0.85 }); g.box(0.5, 0.1, 1.05, 0.05, { y: 0.69 });
  g.m({ c: 0xe8a596, r: 0.7 }); g.sphere(0.17, 8, { y: 0.7, z: -0.42, sy: 0.75 }); for (const s of [-1, 1]) g.cyl(0.02, 0.016, 0.08, 5, { x: s * 0.07, y: 0.53, z: -0.42 }); g.m({ c, r: 0.85 }); g.tube([[0, 1.28, -0.77], [0, 1.1, -0.88], [0, 0.7, -0.87]], 0.022, 5); g.m({ c: w, r: 1 }); g.sphere(0.055, 6, { y: 0.64, z: -0.87, sy: 1.8 });
}
function cowHead(g: Geo, c: number, w: number): void {
  g.m({ c, r: 0.85 }); g.cyl(0.21, 0.15, 0.46, 9, { y: -0.12, z: -0.12, rx: 1.05 }); g.box(0.27, 0.31, 0.36, 0.08, { y: 0, z: 0.38 }); g.m({ c: w, r: 0.85 }); g.box(0.13, 0.05, 0.44, 0.02, { y: 0.27, z: 0.42, rx: 0.12 }); g.m({ c: 0xe8b0a0, r: 0.6 }); g.box(0.23, 0.2, 0.2, 0.07, { y: -0.01, z: 0.62 }); g.m({ c: 0x6a3f38 }); for (const s of [-1, 1]) g.sphere(0.02, 5, { x: s * 0.055, y: 0.12, z: 0.715 });
  g.m({ c, r: 0.85 }); for (const s of [-1, 1]) g.sphere(0.1, 6, { x: s * 0.22, y: 0.24, z: 0.26, sx: 1.3, sy: 0.55, sz: 0.5 }); g.m({ c: 0xeadfc4, r: 0.5 }); for (const s of [-1, 1]) g.tube([[s * 0.1, 0.3, 0.26], [s * 0.21, 0.37, 0.27], [s * 0.23, 0.48, 0.3]], 0.026, 6, false, 0.008); g.m({ c: 0x111111, r: 0.12 }); for (const s of [-1, 1]) g.sphere(0.026, 6, { x: s * 0.133, y: 0.21, z: 0.45 });
}
const leg = (c: number, hoof: number, r: number, h: number) => (g: Geo) => { g.m({ c, r: 0.85 }); g.cyl(r * 0.62, r, h, 7, { y: -h }); g.m({ c: hoof, r: 0.6 }); g.cyl(r * 0.8, r * 0.68, h * 0.12, 7, { y: -h }); };

type Draw = (g: Geo) => void;
interface Kind { body: Draw; fly?: Draw; wl?: Draw; wr?: Draw; head?: [Draw, number, number]; leg?: [Draw, [number, number, number][]]; /** gång, flykt, radie där de blir skrämda */ v: number; run: number; fear: number; s: [number, number]; night?: boolean; snd?: string }
const bird = (c: Plume, s: number, snd?: string, night = false): Kind => ({ body: (g) => standing(g, c), fly: (g) => flying(g, c), wl: (g) => wing(g, c, 1), wr: (g) => wing(g, c, -1), v: 0.35, run: 7.5, fear: 2.6, s: [s * 0.94, s * 1.08], snd, night });
const four = (x: number, y: number, z0: number, z1: number): [number, number, number][] => [[-x, y, z0], [x, y, z1], [x, y, z0], [-x, y, z1]];
const KINDS: Record<string, Kind> = {
  gull: bird(GULL, 1.35, 'bird3', true), dove: bird(DOVE, 0.95), dove2: bird(DOVE2, 0.95),
  hen: { body: (g) => hen(g, 0xf2ece0, 0xe0d6c4), leg: [leg(0xe8a83a, 0xd8922c, 0.013, 0.2), [[-0.05, 0.2, 0], [0.05, 0.2, 0]]], v: 0.4, run: 2.7, fear: 2.4, s: [0.95, 1.1], snd: 'cluck' }, hen2: { body: (g) => hen(g, 0xa8603a, 0x8a4a2c), leg: [leg(0xe8a83a, 0xd8922c, 0.013, 0.2), [[-0.05, 0.2, 0], [0.05, 0.2, 0]]], v: 0.4, run: 2.7, fear: 2.4, s: [0.95, 1.1], snd: 'cluck' },
  duck: { body: (g) => duck(g, true), v: 0.28, run: 1, fear: 3.4, s: [1, 1.12], night: true, snd: 'quack' }, duck2: { body: (g) => duck(g, false), v: 0.28, run: 1, fear: 3.4, s: [0.92, 1.02], night: true, snd: 'quack' },
  sheep: { body: (g) => sheep(g, 0xf0eadc), head: [(g) => sheepHead(g, 0xf0eadc, 0x4a403a), 0.84, 0.42], leg: [leg(0x3f3731, 0x1f1a17, 0.045, 0.45), four(0.17, 0.46, 0.28, -0.28)], v: 0.45, run: 3, fear: 3.2, s: [0.92, 1.06], night: true, snd: 'baa' }, sheep2: { body: (g) => sheep(g, 0x4a4038), head: [(g) => sheepHead(g, 0x4a4038, 0x2a2420), 0.84, 0.42], leg: [leg(0x2a2420, 0x15110f, 0.045, 0.45), four(0.17, 0.46, 0.28, -0.28)], v: 0.45, run: 3, fear: 3.2, s: [0.92, 1], night: true, snd: 'baa' },
  cow: { body: (g) => cow(g, 0x8f4a2a, 0xf0e8da), head: [(g) => cowHead(g, 0x8f4a2a, 0xf0e8da), 1.18, 0.82], leg: [leg(0x8f4a2a, 0x2a211c, 0.095, 0.78), four(0.21, 0.8, 0.52, -0.55)], v: 0.4, run: 1.5, fear: 1.7, s: [0.96, 1.05], night: true, snd: 'moo' }, cow2: { body: (g) => cow(g, 0xefe9dd, 0x2c2a2a), head: [(g) => cowHead(g, 0xefe9dd, 0x2c2a2a), 1.18, 0.82], leg: [leg(0xefe9dd, 0x2a211c, 0.095, 0.78), four(0.21, 0.8, 0.52, -0.55)], v: 0.4, run: 1.5, fear: 1.7, s: [0.96, 1.05], night: true, snd: 'moo' },
};
/** Sort på kartan → vilka djur som blandas. */
const MIX: Record<string, string[]> = { pigeons: ['dove', 'dove', 'dove2', 'dove', 'dove'], gulls: ['gull'], hens: ['hen', 'hen2'], ducks: ['duck', 'duck2'], sheep: ['sheep', 'sheep', 'sheep2', 'sheep'], cows: ['cow', 'cow', 'cow2'] };
export const HERDS = new Set(Object.keys(MIX));
/** Måsar som alltid cirklar: x, z, höjd, antal, radie. */
const SKY: [number, number, number, number, number][] = [[-96, 214, 15, 5, 17], [58, 214, 21, 4, 22], [-216, 128, 14, 4, 18], [176, 236, 20, 3, 14]];

interface Beast { k: string; K: Kind; x: number; y: number; z: number; yaw: number; tilt: number; roll: number; hd: number; st: 0 | 1 | 2; t: number; act: number; tx: number; tz: number; sp: number; ph: number; s: number; vx: number; vy: number; vz: number; oa: number; or: number; oh: number; od: number; dl: number }
interface Flock { x: number; z: number; y: number; r: number; fix: boolean; sky: boolean; L: Beast[]; alarm: number; ax: number; az: number; on: boolean; snd: number }
interface Set3 { cap: number; body: THREE.InstancedMesh; fly?: THREE.InstancedMesh; wl?: THREE.InstancedMesh; wr?: THREE.InstancedMesh; head?: THREE.InstancedMesh; leg?: THREE.InstancedMesh }
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3();

export class Critters {
  /** Det som skrämmer dem just nu: människor och bilar i rörelse. Fylls på av spelet. */
  threats: { x: number; z: number; v: number }[] = [];
  onSound: (k: string, x: number, y: number, z: number, v: number) => void = () => {};
  private flocks: Flock[] = []; private sets = new Map<string, Set3>(); private n = new Map<string, [number, number, number]>(); private t = 0;
  constructor(private m: MapData, scene: THREE.Object3D, mat: THREE.Material, depth: THREE.Material) {
    const cap: Record<string, number> = {}; const add = (x: number, z: number, y: number, r: number, mix: string[], n: number, seed: number, sky = 0) => {
      const f: Flock = { x, z, y, r, fix: Math.abs(groundHeight(m, x, z) - y) > 0.3 || y < -0.5, sky: sky > 0, L: [], alarm: 0, ax: 0, az: 0, on: false, snd: rnd(3, 14) };
      for (let i = 0; i < n; i++) { const k = mix[i % mix.length]!, K = KINDS[k]!, a = hash2(seed, i, 1) * TAU, q = Math.sqrt(hash2(seed, i, 2)) * r; cap[k] = (cap[k] ?? 0) + 1; const b: Beast = { k, K, x: x + Math.sin(a) * q, y, z: z + Math.cos(a) * q, yaw: hash2(seed, i, 3) * TAU, tilt: 0, roll: 0, hd: 0, st: sky ? 1 : 0, t: hash2(seed, i, 4) * 6, act: 0, tx: x, tz: z, sp: sky ? 6 : 0, ph: hash2(seed, i, 5) * 9, s: K.s[0] + (K.s[1] - K.s[0]) * hash2(seed, i, 6), vx: 0, vy: 0, vz: 0, oa: a, or: sky ? r * (0.6 + hash2(seed, i, 7) * 0.7) : 9, oh: sky ? sky + hash2(seed, i, 8) * 7 : 8, od: hash2(seed, i, 9) < 0.5 ? -1 : 1, dl: 0 }; if (!f.fix) b.y = groundHeight(m, b.x, b.z); if (sky) b.y = y + b.oh; f.L.push(b); } this.flocks.push(f);
    };
    for (const p of m.props) { const mix = MIX[p.t]; if (mix) add(p.x, p.z, p.y + (p.t === 'ducks' ? 0.09 : 0), p.d ?? 1.3, mix, p.w ?? 4, p.id); } SKY.forEach(([x, z, h, n, r], i) => add(x, z, WATER_Y, r, ['gull'], n, 7000 + i, h));
    for (const [k, c] of Object.entries(cap)) { const K = KINDS[k]!, mk = (d: Draw | undefined, q = 1) => { if (!d) return undefined; const g = new Geo(); d(g); const me = new THREE.InstancedMesh(g.build(), mat, c * q); me.count = 0; me.frustumCulled = false; me.matrixAutoUpdate = false; me.userData.depth = depth; me.userData.reach = 2; scene.add(me); return me; }; this.sets.set(k, { cap: c, body: mk(K.body)!, fly: mk(K.fly), wl: mk(K.wl), wr: mk(K.wr), head: mk(K.head?.[0]), leg: mk(K.leg?.[0], K.leg?.[1].length) }); }
  }
  /** Ett skott eller en smäll: alla fåglar i närheten lyfter. */
  scare(x: number, z: number, r: number): void { for (const f of this.flocks) if (Math.hypot(f.x - x, f.z - z) < r + f.r && !f.alarm) { f.alarm = 1e-6; f.ax = x; f.az = z; for (const b of f.L) b.dl = Math.random() * 0.35; } }
  private danger(b: Beast): { x: number; z: number; v: number } | null { let o = null, best = 0; for (const t of this.threats) { const d = Math.hypot(t.x - b.x, t.z - b.z), R = b.K.fear + t.v * 0.75; if (d < R && R - d > best) { best = R - d; o = t; } } return o; }
  private floor(f: Flock, x: number, z: number): number { return f.fix ? f.y : groundHeight(this.m, x, z); }

  update(dt: number, cam: THREE.Vector3, hour: number): void {
    dt = Math.min(dt, 0.1); this.t += dt; const night = hour > 22 || hour < 4.6; for (const k of this.sets.keys()) { const q = this.n.get(k); if (q) q[0] = q[1] = q[2] = 0; else this.n.set(k, [0, 0, 0]); }
    for (const f of this.flocks) {
      const d = Math.hypot(f.x - cam.x, f.z - cam.z) - f.r, on = d < (f.sky ? 190 : 120) && dt > 0; if (!on) { if (f.on) { f.on = false; f.alarm = 0; if (!f.sky) for (const b of f.L) if (b.st) this.home(f, b); } if (dt > 0 || d >= 120) continue; } f.on = true;
      if (f.alarm) { f.alarm += dt; if (f.alarm > 3) f.alarm = 0; } if ((f.snd -= dt) <= 0) { f.snd = rnd(7, 22); const b = f.L[Math.floor(Math.random() * f.L.length)]!; if (b.K.snd && d < 45 && !(night && !b.K.night)) this.onSound(b.K.snd, b.x, b.y + 0.4, b.z, 0.5); }
      for (const b of f.L) { if (night && !b.K.night) continue; if (b.K.fly) this.stepBird(f, b, dt); else this.stepWalker(f, b, dt); this.draw(b, d > 60); }
    }
    for (const [k, s] of this.sets) { const [a, c, l] = this.n.get(k)!; const put = (me: THREE.InstancedMesh | undefined, n: number) => { if (!me) return; me.count = n; me.visible = n > 0; if (n) { me.instanceMatrix.clearUpdateRanges(); me.instanceMatrix.addUpdateRange(0, n * 16); me.instanceMatrix.needsUpdate = true; } }; put(s.body, a); put(s.head, a); put(s.leg, l); put(s.fly, c); put(s.wl, c); put(s.wr, c); }
  }
  private home(f: Flock, b: Beast): void { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * f.r; b.x = f.x + Math.sin(a) * q; b.z = f.z + Math.cos(a) * q; b.y = this.floor(f, b.x, b.z); b.st = 0; b.t = rnd(0, 3); b.act = 0; b.roll = 0; b.vx = b.vy = b.vz = 0; }
  private spot(f: Flock, b: Beast): void { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * f.r; b.tx = f.x + Math.sin(a) * q; b.tz = f.z + Math.cos(a) * q; }

  private stepBird(f: Flock, b: Beast, dt: number): void {
    b.ph += dt; if (b.st === 0) {
      const o = this.danger(b); if (o && !f.alarm) { f.alarm = 1e-6; f.ax = o.x; f.az = o.z; for (const q of f.L) q.dl = q === b ? 0 : 0.05 + Math.random() * 0.45; } if (f.alarm && f.alarm > b.dl) { b.st = 1; b.t = rnd(8, 16); const dx = b.x - f.ax, dz = b.z - f.az, l = Math.hypot(dx, dz) || 1; b.vx = (dx / l) * 2.4 + rnd(-1, 1); b.vz = (dz / l) * 2.4 + rnd(-1, 1); b.vy = rnd(2.6, 4); b.oa = Math.atan2(dx, dz); b.or = rnd(7, 15); b.oh = rnd(6, 11); b.sp = rnd(6.4, 8.6); b.od = Math.random() < 0.5 ? -1 : 1; if (b.dl < 0.12) this.onSound('flutter', b.x, b.y + 0.4, b.z, 0.7); return; }
      b.t -= dt; b.roll = 0; if (b.act === 1) { const dx = b.tx - b.x, dz = b.tz - b.z, l = Math.hypot(dx, dz); if (l < 0.08 || b.t < -5) { b.act = 0; b.t = rnd(0.4, 2); } else { b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 8, dt); b.x += Math.sin(b.yaw) * b.K.v * dt; b.z += Math.cos(b.yaw) * b.K.v * dt; b.y = this.floor(f, b.x, b.z); b.tilt = Math.sin(b.ph * 14) * 0.06; } } else if (b.act === 2) { b.tilt = Math.max(0, Math.sin(b.ph * 9)) * 0.85; if (b.t < 0) { b.act = 0; b.t = rnd(0.5, 2.4); } } else { b.tilt = damp(b.tilt, 0, 10, dt); if (b.t < 0) { const q = Math.random(); if (q < 0.42) { b.act = 2; b.t = rnd(0.7, 2.2); } else if (q < 0.8) { b.act = 1; b.t = 0; this.spot(f, b); } else { b.yaw += rnd(-1.2, 1.2); b.t = rnd(0.6, 2.6); } } } return;
    }
    let tx: number, ty: number, tz: number, v = b.sp; if (b.st === 1) { b.oa += ((b.od * v) / b.or) * dt; tx = f.x + Math.sin(b.oa) * b.or; tz = f.z + Math.cos(b.oa) * b.or; ty = f.y + b.oh + Math.sin(b.ph * 0.6) * 1.3; if (!f.sky && (b.t -= dt) < 0) { if (this.threats.some((q) => Math.hypot(q.x - f.x, q.z - f.z) < f.r + 7)) b.t = 3; else { b.st = 2; this.spot(f, b); } } } else { tx = b.tx; tz = b.tz; ty = this.floor(f, tx, tz); const l = Math.hypot(tx - b.x, ty - b.y, tz - b.z); v = clamp(l * 1.25, 0.8, b.sp); if (l < 0.14) { b.st = 0; b.x = tx; b.y = ty; b.z = tz; b.t = rnd(0.5, 2); b.act = 0; b.tilt = 0; b.roll = 0; return; } if (f.alarm) { b.st = 1; b.t = rnd(5, 9); } }
    const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, l = Math.hypot(dx, dy, dz) || 1, a = Math.min(1, dt * (b.st === 2 ? 3.4 : 1.9)); b.vx += ((dx / l) * v - b.vx) * a; b.vy += ((dy / l) * v - b.vy) * a; b.vz += ((dz / l) * v - b.vz) * a; b.x += b.vx * dt; b.y = Math.max(b.y + b.vy * dt, f.y - 0.1); b.z += b.vz * dt; const h = Math.hypot(b.vx, b.vz), y0 = b.yaw; if (h > 0.3) b.yaw = dampAngle(b.yaw, Math.atan2(b.vx, b.vz), 7, dt); let w = b.yaw - y0; while (w > Math.PI) w -= TAU; while (w < -Math.PI) w += TAU; b.roll = damp(b.roll, clamp((-w / Math.max(dt, 1e-3)) * 0.42, -0.8, 0.8), 5, dt); b.tilt = damp(b.tilt, clamp(-Math.atan2(b.vy, Math.max(1, h)) * 0.7, -0.7, 0.5), 6, dt);
  }
  private stepWalker(f: Flock, b: Beast, dt: number): void {
    const o = this.danger(b), duck = b.k.startsWith('duck'), big = !!b.K.head; let v = 0; b.t -= dt; if ((o || (f.alarm && !duck && f.alarm > b.dl)) && b.act !== 3) { b.act = 3; b.t = rnd(0.9, 2); const ax = o ? o.x : f.ax, az = o ? o.z : f.az, a = Math.atan2(b.x - ax, b.z - az) + rnd(-0.6, 0.6); b.tx = b.x + Math.sin(a) * 5; b.tz = b.z + Math.cos(a) * 5; const q = Math.hypot(b.tx - f.x, b.tz - f.z), R = f.r * 1.25; if (q > R) { b.tx = f.x + ((b.tx - f.x) / q) * R; b.tz = f.z + ((b.tz - f.z) / q) * R; } if (b.K.snd && !big && Math.random() < 0.5) this.onSound(b.K.snd, b.x, b.y + 0.3, b.z, 0.7); }
    if (b.act === 1 || b.act === 3) { const dx = b.tx - b.x, dz = b.tz - b.z, l = Math.hypot(dx, dz); v = b.act === 3 ? b.K.run : b.K.v; if (l < (big ? 0.4 : 0.1) || b.t < (b.act === 3 ? 0 : -14)) { b.act = 0; b.t = rnd(0.5, 3); v = 0; } else { const ny = dampAngle(b.yaw, Math.atan2(dx, dz), b.act === 3 ? 7 : big ? 1.6 : 4, dt); b.yaw = ny; } } else if (b.t < 0) { const q = Math.random(); if (q < (big ? 0.75 : 0.5) && !duck) { b.act = 2; b.t = big ? rnd(6, 16) : rnd(0.8, 2.6); } else if (q < 0.9 || duck) { b.act = 1; b.t = 0; this.spot(f, b); } else { b.act = 0; b.t = rnd(1, 4); } }
    b.sp = damp(b.sp, v, big ? 4 : 9, dt); if (b.sp > 0.01) { let nx = b.x + Math.sin(b.yaw) * b.sp * dt, nz = b.z + Math.cos(b.yaw) * b.sp * dt; if (big) for (const q of f.L) if (q !== b) { const dx = nx - q.x, dz = nz - q.z, l = Math.hypot(dx, dz), R = b.k.startsWith('cow') ? 1.7 : 0.95; if (l < R && l > 0.01) { nx += (dx / l) * (R - l) * 0.5; nz += (dz / l) * (R - l) * 0.5; } } b.x = nx; b.z = nz; b.y = this.floor(f, nx, nz); } b.ph += dt * (big ? 1 : 1.4) + b.sp * dt * (big ? (b.k.startsWith('cow') ? 4.4 : 7) : 13);
    if (duck) { b.y = f.y + Math.sin(this.t * 1.7 + b.s * 90) * 0.012; b.tilt = 0; b.roll = Math.sin(this.t * 1.3 + b.s * 70) * 0.03; } else if (!big) b.tilt = b.act === 2 ? damp(b.tilt, 0.35 + Math.max(0, Math.sin(b.ph * 6)) * 0.55, 18, dt) : damp(b.tilt, Math.sin(b.ph) * 0.05 * Math.min(1, b.sp), 10, dt); else b.hd = damp(b.hd, b.act === 2 ? 1.02 + Math.sin(this.t * 2.2 + b.ph) * 0.05 : b.act === 3 ? -0.15 : 0.05, 2.6, dt);
  }
  private draw(b: Beast, far: boolean): void {
    const s = this.sets.get(b.k)!, n = this.n.get(b.k)!; E.set(b.tilt, b.yaw, b.roll); Q.setFromEuler(E); P.set(b.x, b.y, b.z); S.setScalar(b.s); M.compose(P, Q, S);
    if (b.st) { const i = n[1]++, dove = b.k !== 'gull', up = b.vy > 0.6 || b.st === 2 || dove, gl = !up && Math.sin(this.t * 0.45 + b.ph * 0.13) < 0.72, f = this.t * (dove ? 34 : up ? 19 : 11) + b.s * 200, a = gl ? 0.1 + Math.sin(this.t * 1.4 + b.s * 90) * 0.06 : Math.sin(f) * (dove ? 0.95 : 0.7) + 0.12; s.fly!.setMatrixAt(i, M); M3.multiplyMatrices(M, M2.makeRotationZ(a).setPosition(0.045, 0.03, 0.02)); s.wl!.setMatrixAt(i, M3); M3.multiplyMatrices(M, M2.makeRotationZ(-a).setPosition(-0.045, 0.03, 0.02)); s.wr!.setMatrixAt(i, M3); return; }
    const i = n[0]++; if (b.K.head) { const bob = Math.abs(Math.sin(b.ph)) * 0.02 * Math.min(1, b.sp * 2); M.multiply(M2.makeTranslation(0, bob, 0)); } s.body.setMatrixAt(i, M); if (b.K.head) { M3.multiplyMatrices(M, M2.makeRotationX(b.hd).setPosition(0, b.K.head[1], b.K.head[2])); s.head!.setMatrixAt(i, M3); } if (b.K.leg && !(far && !b.K.head)) b.K.leg[1].forEach(([x, y, z], j) => { const w = Math.min(1, b.sp * 2.2), a = Math.sin(b.ph + (j % 4 < 2 ? j * Math.PI : j * Math.PI + 1.4)) * 0.48 * w; M3.multiplyMatrices(M, M2.makeRotationX(a - b.tilt * (b.K.head ? 0 : 1)).setPosition(x, y, z)); s.leg!.setMatrixAt(n[2]++, M3); });
  }
}
