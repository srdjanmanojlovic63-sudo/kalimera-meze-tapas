/** Allt i världen som går att sitta på: var man hamnar, hur högt och åt vilket håll man tittar. */
import type { MapData, Prop } from './types.ts';
import { DEPLOY } from '../data/build.ts';

/** yaw = null betyder att man sitter åt det håll man redan tittar, som på en barpall. */
export interface Sits { x: number; y: number; z: number; yaw: number | null }
/** Platsen på möbeln, hållet man tittar åt (0,0 = fritt) och sitsens höjd. */
type Plats = [lx: number, lz: number, dx: number, dz: number, h: number];
const H = Math.PI / 2, /** höjden som figurens sittande är ritad för */ RITAD = 0.46;
const rund = (n: number, r: number, a: (i: number) => number, h = RITAD): Plats[] => Array.from({ length: n }, (_, i) => { const v = a(i); return [Math.sin(v) * r, Math.cos(v) * r, -Math.sin(v), -Math.cos(v), h]; });
const rad = (n: number, x: (i: number) => number, z: number, h: number): Plats[] => Array.from({ length: n }, (_, i) => [x(i), z, 0, 1, h]);

const MOBLER: Record<string, (p: { w?: number; v: number }) => Plats[]> = {
  bench: () => rad(2, (i) => (i ? -0.42 : 0.42), 0, RITAD),
  parasol: (p) => rund(4, 0.78, (i) => i * H + 0.5 + p.v), cafetable: () => rund(3, 0.72, (i) => [0.4, 2.6, 4.6][i]!),
  picnic: () => [1, -1].flatMap((s) => [-0.45, 0.45].map((x): Plats => [x, s * 0.72, 0, -s, RITAD])),
  longtable: (p) => { const w = (p.w ?? 5) / 2, o: Plats[] = []; for (const s of [1, -1]) for (let x = 0.6 - w; x < w - 0.3; x += 0.85) o.push([x, s * 0.86, 0, -s, RITAD]); return o; },
  waitbench: (p) => { const w = p.w ?? 3, n = Math.round(w / 0.62); return rad(n, (i) => -w / 2 + ((i + 0.5) * w) / n, 0, 0.47); },
  lockbench: (p) => { const w = p.w ?? 2.4; return rad(2, (i) => (i ? w * 0.42 : 0), 0, 0.465); },
  sofa: (p) => { const w = p.w ?? 2.2, n = Math.max(1, Math.round((w - 0.4) / 0.75)), a = (w - 0.42) / n; return rad(n, (i) => -w / 2 + 0.21 + (i + 0.5) * a, 0.06, 0.48); },
  couch: () => rad(2, (i) => (i ? 0.44 : -0.44), 0.06, 0.54), armchair: () => rad(1, () => 0, 0.05, 0.48), booth: () => rad(2, (i) => (i ? 0.5 : -0.5), -0.24, 0.45),
  chair: () => rad(1, () => 0, 0, 0.5), stool: () => [[0, 0, 0, 0, 0.585]],
  desk: (p) => (p.v > 0.3 ? [[0.1, 0.72, -0.2, -0.98, 0.5]] : []), station: () => [[0.05, 1.16, 0.296, -0.955, 0.5], [-0.17, -1.16, 0.479, 0.878, 0.5]], cellbord: () => [[0.62, 0, -1, 0, RITAD], [-0.62, 0, 1, 0, RITAD]],
};
/** Spelarens egna möbler. */
const EGNA: Record<string, Plats[]> = { sofa: rad(2, (i) => (i ? 0.387 : -0.387), 0.07, 0.49), chairw: rad(1, () => 0, 0.01, 0.48) };

const ut = (x: number, y: number, z: number, r: number, [lx, lz, dx, dz, h]: Plats): Sits => { const c = Math.cos(r), n = Math.sin(r); return { x: x + lx * c + lz * n, y: y + h - RITAD, z: z - lx * n + lz * c, yaw: dx || dz ? Math.atan2(-(dx * c + dz * n), dx * n - dz * c) : null }; };
const sparat = new WeakMap<MapData, Sits[]>();
/** Alla sittplatser på kartan, i samma ordning varje gång: numret är platsens id. */
export function sitsar(m: MapData): Sits[] { let o = sparat.get(m); if (!o) { o = m.props.flatMap((p: Prop) => (MOBLER[p.t]?.(p) ?? []).map((q) => ut(p.x, p.y, p.z, p.r, q))); sparat.set(m, o); } return o; }
/** Hur många som får plats på något spelaren byggt. */
export const egnaSitsar = (k: string): number => (DEPLOY[k] ? EGNA[k]?.length ?? 0 : 0);
export const egenSits = (d: { k: string; x: number; y: number; z: number; yaw: number }, i: number): Sits | null => { const q = EGNA[d.k]?.[i]; return q ? ut(d.x, d.y, d.z, d.yaw, q) : null; };
/** En egen möbels plats har negativt id, så att den aldrig blandas ihop med kartans. */
export const egetId = (dep: number, i: number): number => -(dep * 4 + i) - 1;
export const urEgetId = (id: number): [dep: number, i: number] => [Math.floor((-id - 1) / 4), (-id - 1) % 4];
