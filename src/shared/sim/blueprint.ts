/** Bottarnas husritning: ett fungerande gömställe med odling, el, mining och packning. Koordinaterna är lokala, fronten pekar mot +z. */
import { dist2 } from '../math.ts';
import { DEPLOY, pieceCost, type PieceKind } from '../data/build.ts';
import { freeSpot, verifySpot, type BuildCtx } from './building.ts';
import { buildCtx } from './base.ts';
import { CRIME, type DepS, type PieceS } from './types.ts';
import type { World } from './world.ts';
import type { Site } from './botcore.ts';

export interface BpPiece { k: PieceKind; x: number; y: number; z: number; r: number }
export interface BpDep { k: string; x: number; y: number; z: number; r: number; /** ersätter en enklare sak på samma plats */ over?: string }
const P = (k: PieceKind, x: number, z: number, r = 0, y = 0): BpPiece => ({ k, x, y, z, r });
const D = (k: string, x: number, z: number, r = 0, y = 0, over?: string): BpDep => ({ k, x, y, z, r, over });

export const FOUND: BpPiece[] = [P('fsq', 0, -1.5), P('fsq', 0, 1.5), P('fsq', -3, -1.5), P('fsq', -3, 1.5), P('fsq', 3, -1.5), P('fsq', 3, 1.5)];
export const WALLS: BpPiece[] = [P('door', 0, 3), P('win', -3, 3), P('win', 3, 3), P('wall', -4.5, 1.5, 3), P('wall', -4.5, -1.5, 3), P('wall', -3, -3, 2), P('wall', 0, -3, 2), P('wall', 3, -3, 2), P('wall', 4.5, -1.5, 1), P('win', 4.5, 1.5, 1)];
export const CEIL: BpPiece[] = [P('floor', -3, -1.5, 0, 3), P('floor', -3, 1.5, 0, 3), P('floor', 0, -1.5, 0, 3), P('floor', 0, 1.5, 0, 3), P('floor', 3, -1.5, 0, 3), P('floor', 3, 1.5, 0, 3)];
/** Övervåning med sadeltak, när det finns råd. */
export const UPPER: BpPiece[] = [P('wall', 4.5, -1.5, 1, 3), P('win', 4.5, 1.5, 1, 3), P('wall', 3, -3, 2, 3), P('win', 0, -3, 2, 3), P('win', 3, 3, 0, 3), P('win', 0, 3, 0, 3), P('wall', -1.5, 1.5, 3, 3), P('wall', -1.5, -1.5, 3, 3), P('roof', 3, 1.5, 2, 6), P('roof', 0, 1.5, 2, 6), P('roof', 3, -1.5, 0, 6), P('roof', 0, -1.5, 0, 6), P('half', -4.5, 1.5, 3, 3), P('half', -4.5, -1.5, 3, 3), P('half', -3, 3, 0, 3), P('half', -3, -3, 2, 3)];
export const DEPS = {
  door1: D('door1', 0, 3), door2: D('door2', 0, 3, 0, 0, 'door1'), pl0: D('planter', -3.5, -1.98), pl1: D('planter', -1.7, -1.98), pl2: D('planter', -3.5, 1.98), tank: D('tank', -1.72, 2.28, 2), gen: D('gen', 3.6, -2.5), lamp: D('growlamp', -2.6, 0, 0, 2.8), spr: D('sprinkler', -2.6, -0.9, 0, 2.8), dryer: D('dryer', 0.15, -2.62), packer: D('packer', 1.85, -2.5), cup: D('cupboard', -4.12, 0, 1),
  gl0: D('pane', 3, 3, 0, 3.9), gl1: D('pane', 0, 3, 0, 3.9), gl2: D('pane', 4.5, 1.5, 1, 3.9), gl3: D('pane', 0, -3, 2, 3.9), box: D('box2', 1.9, 2.45, 2), pc: D('pc', 4.05, 2.25, 3), rig0: D('rig', 4.12, -1.25, 3), rig1: D('rig', 4.12, -0.1, 3), rig2: D('rig', 4.12, 1.05, 3), router: D('router', 4.4, 0.5, 3, 2.3), filter: D('filter', -0.95, 0.1, 1, 2.8), bed: D('bedroll', 1.95, -0.3, 1), light: D('lampc', 1.6, 0.6, 0, 2.8), sh0: D('shut', -3, 3, 0, 0.9), sh1: D('shut', 4.5, 1.5, 1, 0.9), sh2: D('saljlucka', 3, 3, 0, 0.9), neon: D('neon', 0, 3.1, 0, 2.62), fan: D('fan', 2.75, 0.95, 1), poster: D('poster', 0.2, -2.9, 0, 2.12), bar0: D('barricade', -2.6, 6.2), bar1: D('barricade', 5.7, 5.3), wb: D('wb1', 5.3, -1.4, 1), gen1: D('gen', 1.4, -4.2, 2), gen2: D('gen', 3.2, -4.2, 2), cam: D('cam', -1.2, 3.1, 0, 2.6) } satisfies Record<string, BpDep>;
export type DepKey = keyof typeof DEPS;
export type Step = { id: string; t: 'p'; p: BpPiece } | { id: string; t: 'd'; d: BpDep; key: DepKey } | { id: string; t: 'u'; g: number; p: BpPiece };
const ps = (l: BpPiece[], n: string): Step[] => l.map((p, i) => ({ id: n + i, t: 'p', p })), ds = (...k: DepKey[]): Step[] => k.map((key) => ({ id: key, t: 'd', d: DEPS[key], key })), us = (l: BpPiece[], g: number, n: string): Step[] => l.map((p, i) => ({ id: `u${g}${n}${i}`, t: 'u', g, p }));
/** Hela bygget i ordning. */
export const STEPS: Step[] = [
  ...ps(FOUND, 'f'), ...ps(WALLS, 'w'), ...ps(CEIL, 'c'), ...ds('door1', 'wb', 'pl0', 'tank', 'gen', 'lamp', 'spr', 'sh0', 'sh1', 'pl1', 'dryer', 'bed'), ...us(WALLS, 1, 'w'), ...ds('pl2', 'box', 'packer', 'cup', 'sh2', 'gen1', 'router', 'rig0', 'pc'), ...us(FOUND, 1, 'f'), ...us(CEIL, 1, 'c'),
  ...ds('filter', 'door2', 'light'), ...us(WALLS, 2, 'w'), ...ds('fan', 'rig1', 'gen2', 'neon', 'bar0', 'bar1'), ...ps(UPPER, 'o'), ...us(UPPER, 1, 'o'), ...ds('gl0', 'gl1', 'gl2', 'gl3', 'rig2', 'poster', 'cam'), ...us(WALLS, 3, 'w'), ...us(FOUND, 2, 'f'),
];
const CS = [1, 0, -1, 0], SN = [0, 1, 0, -1];
/** Lokalt till världen. */
export function toWorld(s: Site, x: number, y: number, z: number, r: number): { x: number; y: number; z: number; yaw: number } { const c = CS[s.q]!, n = SN[s.q]!; let yaw = ((s.q + r) % 4) * (Math.PI / 2); if (yaw > Math.PI) yaw -= Math.PI * 2; return { x: s.x + x * c + z * n, y: s.y + y, z: s.z - x * n + z * c, yaw }; }
/** Var saken ska stå: inne på golvet, i taket eller på väggen, ute på marken. */
export function depSpot(w: World, s: Site, d: BpDep): { x: number; y: number; z: number; yaw: number } { const q = toWorld(s, d.x, d.y, d.z, d.r); if (!d.y && (Math.abs(d.x) > 4.6 || Math.abs(d.z) > 3.2)) q.y = w.col.height(q.x, q.z); return q; }
export const pieceAt = (w: World, s: Site, p: BpPiece): PieceS | null => { const q = toWorld(s, p.x, p.y, p.z, p.r); for (const o of w.pieces.values()) if (o.k === p.k && Math.abs(o.x - q.x) < 0.4 && Math.abs(o.z - q.z) < 0.4 && Math.abs(o.y - q.y) < 0.5) return o; return null; };
export const depAt = (w: World, s: Site, d: BpDep): DepS | null => { const q = depSpot(w, s, d); for (const o of w.deps.values()) if (o.k === d.k && Math.abs(o.x - q.x) < 0.75 && Math.abs(o.z - q.z) < 0.75 && Math.abs(o.y - q.y) < 0.9) return o; return null; };
export function stepDone(w: World, s: Site, t: Step): boolean { if (t.t === 'p') return !!pieceAt(w, s, t.p); if (t.t === 'u') { const p = pieceAt(w, s, t.p); return !p || p.g >= t.g; } if (depAt(w, s, t.d)) return true; return t.key === 'door1' && !!depAt(w, s, DEPS.door2); }
/** De närmaste stegen som inte är gjorda. */
export function nextSteps(w: World, s: Site, n: number, skip: (t: Step) => boolean): Step[] { const o: Step[] = []; for (const t of STEPS) { if (skip(t) || stepDone(w, s, t)) continue; o.push(t); if (o.length >= n) break; } return o; }
export const stepCost = (t: Step): Record<string, number> => (t.t === 'p' ? pieceCost(t.p.k, 0) : t.t === 'u' ? pieceCost(t.p.k, t.g) : DEPLOY[t.d.k]!.cost);

/** Får hela grunden plats här? Dörrar hamnar mitt i en ruta på vägfinningens rutnät. */
export function fitSite(w: World, x: number, z: number, q: number): Site | null {
  const c: BuildCtx = buildCtx(w), s: Site = q % 2 ? { x: Math.round(x), z: Math.floor(z) + 0.5, y: 0, q, own: 0 } : { x: Math.floor(x) + 0.5, z: Math.round(z), y: 0, q, own: 0 }; let top = -1e9;
  for (const p of FOUND) { const o = toWorld(s, p.x, 0, p.z, 0), f = verifySpot('fsq', { ...c, pieces: w.pieces.values(), deps: w.deps.values() }, { ...o, y: freeSpot('fsq', c, o.x, o.z, o.yaw).y }); if (!f.ok) return null; top = Math.max(top, f.y); }
  const d = toWorld(s, 0, 0, 5, 0); if (top - w.col.height(d.x, d.z) > 0.5) return null; s.y = top; return s;
}
/** Väljer byggplats: nära gömstället, gott om träd, långt från andra byggen. */
export function pickSite(w: World, avoid: (i: number) => boolean): Site | null {
  const h = w.m.hideout, l = w.m.clearings.map((c, i) => { let t = 0; for (const q of w.m.trees) if (dist2(q.x, q.z, c.x, c.z) < 40) t++; return { c, i, s: dist2(c.x, c.z, h.x, h.z) - Math.min(30, t) * 2 + w.rng.next() * 85 }; }).filter((q) => !avoid(q.i) && ![...w.pieces.values()].some((p) => p.team === CRIME && dist2(p.x, p.z, q.c.x, q.c.z) < 24)).sort((a, b) => a.s - b.s);
  for (const { c } of l) { let r = w.m.nav[0]!, rd = 1e9; for (const n of w.m.nav) { const d = dist2(n.x, n.z, c.x, c.z); if (d < rd) { rd = d; r = n; } } const a = Math.atan2(r.x - c.x, r.z - c.z), q = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4; for (const o of [q, (q + 1) % 4, (q + 3) % 4, (q + 2) % 4]) { const s = fitSite(w, c.x, c.z, o); if (s) return s; } }
  return null;
}
/** Hittar tillbaka till ett hus som redan är påbörjat (efter omstart eller sparat spel). */
export function findSite(w: World): Site | null { const f = [...w.pieces.values()].filter((p) => p.team === CRIME && p.k === 'fsq'); if (f.length < 4) return null; let b: Site | null = null, bn = 3; for (const p of f) for (let q = 0; q < 4; q++) for (const o of FOUND) { const c = CS[q]!, n = SN[q]!, s: Site = { x: p.x - (o.x * c + o.z * n), z: p.z - (-o.x * n + o.z * c), y: p.y, q, own: 0 }; let m = 0; for (const e of FOUND) if (pieceAt(w, s, e)) m++; if (pieceAt(w, s, WALLS[0]!)) m += 2; if (m > bn) { bn = m; b = s; } } return bn >= 6 ? b : null; }
