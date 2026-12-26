/** Bygger hela den fasta kollisionsvärlden ur kartan: hus, väggar med öppningar, rekvisita, träd, dörrar och glas. */
import { boxShape, CollisionWorld, cylShape, rampShape, F_GLASS, F_LOS, F_MOVE, F_SHOT, F_SOLID, type Shape } from './collide.ts';
import { groundHeight } from './map.ts';
import type { MapData, Shell } from './types.ts';
import { LOSA } from '../data/losa.ts';
import { PROP_COL } from '../data/props.ts';
import { takFormer } from './tak.ts';

/** Ägar-id för statiska saker som kan ändra läge. */
export const OWN_DOOR = 1_000_000, OWN_PANE = 1_100_000, OWN_TREE = 1_200_000, OWN_ROCK = 1_300_000, OWN_LOS = 1_400_000;

export interface Solid { col: CollisionWorld; doors: Shape[]; panes: Shape[]; trees: Map<number, Shape>; rocks: Map<number, Shape> }

export function shellToWorld(s: Pick<Shell, 'x' | 'z' | 'yaw'>, lx: number, lz: number): [number, number] { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + lx * c + lz * n, s.z - lx * n + lz * c]; }

export function buildSolid(m: MapData): Solid {
  const col = new CollisionWorld((x, z) => groundHeight(m, x, z));
  const T = m.tak; col.linor = T.linor; for (const [i, t] of T.tak.entries()) for (const q of takFormer(t, T.fritt[i])) col.add(q);
  for (const b of m.buildings) {
    const mat = b.style === 'falu' || b.style === 'boat' || b.style === 'barn' || b.style === 'villa' ? 'wood' : 'stone';
    col.add(boxShape(b.x, b.z, b.lift > 0 ? b.y0 + b.lift : b.y0 - 2, b.y0 + b.h, b.w / 2, b.d / 2, b.yaw, F_SOLID, mat));
  }
  for (const s of m.shells) {
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw); const mat = s.kind === 'handel' || s.kind === 'gomstalle' ? 'wood' : 'stone';
    const add = (lx: number, lz: number, y0: number, y1: number, hx: number, hz: number, yaw: number, f = F_SOLID, mt: 'wood' | 'stone' | 'metal' = mat) => { if (y1 - y0 < 0.02 || hx < 0.01) return; col.add(boxShape(s.x + lx * c + lz * n, s.z - lx * n + lz * c, s.y + y0, s.y + y1, hx, hz, s.yaw + yaw, f, mt)); };
    add(0, 0, -0.6, 0, s.w / 2, s.d / 2, 0, F_SOLID, 'stone');
    if (s.roofed) add(0, 0, s.h, s.h + 0.12, s.w / 2 + 0.2, s.d / 2 + 0.2, 0);
    for (const w of s.walls) {
      const dx = w.x1 - w.x0, dz = w.z1 - w.z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(-uz, ux);
      const part = (a: number, b: number, y0: number, y1: number, f = F_SOLID) => { const q = (a + b) / 2; add(w.x0 + ux * q, w.z0 + uz * q, y0, y1, (b - a) / 2, w.t / 2, yaw, f); };
      const op = [...w.op].sort((a, b) => a.a - b.a); let p = 0;
      for (const o of op) { if (o.a > p) part(p, o.a, 0, w.h); if (o.y0 > 0.02) part(o.a, o.b, 0, o.y0); if (o.y1 < w.h - 0.02) part(o.a, o.b, o.y1, w.h); if (o.k === 'bars') part(o.a, o.b, o.y0, o.y1, F_MOVE); p = Math.max(p, o.b); }
      if (p < L - 0.01) part(p, L, 0, w.h);
    }
  }
  for (const [i, p] of m.props.entries()) {
    const q = PROP_COL[p.t]; if (!q) continue; const list = typeof q === 'function' ? q(p) : q; const c = Math.cos(p.r), n = Math.sin(p.r); const L = LOSA[p.t];
    if (L) { // går att köra omkull: samma krock som förut för den som går, men bilar flyttar på den
      const own = OWN_LOS + i, s: Shape[] = []; for (const k of list) { const wx = p.x + k[1] * c + k[2] * n, wz = p.z - k[1] * n + k[2] * c; if (k[0] === 'b') s.push(boxShape(wx, wz, p.y + k[3], p.y + k[4], k[5], k[6], p.r, (k[8] ?? F_SOLID) | F_LOS, k[7], own)); else if (k[0] === 'c') s.push(cylShape(wx, wz, p.y + k[3], p.y + k[4], k[5], (k[7] ?? F_SOLID) | F_LOS, k[6], own)); }
      if (!s.length && L.t) s.push(boxShape(p.x, p.z, p.y, p.y + L.t[2], L.t[0], L.t[1], p.r, F_LOS, 'metal', own)); for (const f of s) col.add(f); if (s.length) col.losa.set(i, { m: L.m, v: L.v, s }); continue;
    }
    for (const k of list) {
      const wx = p.x + k[1] * c + k[2] * n, wz = p.z - k[1] * n + k[2] * c;
      if (k[0] === 'b') { const f = k[8] ?? F_SOLID; if (f) col.add(boxShape(wx, wz, p.y + k[3], p.y + k[4], k[5], k[6], p.r, f, k[7])); }
      else if (k[0] === 'c') { const f = k[7] ?? F_SOLID; if (f) col.add(cylShape(wx, wz, p.y + k[3], p.y + k[4], k[5], f, k[6])); }
      else col.add(rampShape(wx, wz, p.y + k[3], p.y + k[4], k[5], k[6], p.r + k[7], k[9] ?? 0, k[10] ?? F_SOLID, k[8]));
    }
  }
  const trees = new Map<number, Shape>(), rocks = new Map<number, Shape>();
  for (const t of m.trees) trees.set(t.id, col.add(cylShape(t.x, t.z, t.y - 0.5, t.y + 6 * t.s, (t.k === 2 ? 0.17 : 0.25) * t.s, F_MOVE | F_SHOT, 'wood', OWN_TREE + t.id)));
  for (const r of m.rocks) rocks.set(r.id, col.add(cylShape(r.x, r.z, r.y - 0.5, r.y + 1.05 * r.s, 0.95 * r.s, F_SOLID, r.k === 'metal' ? 'metal' : 'stone', OWN_ROCK + r.id)));
  const doors = m.doors.map((d, i) => col.add(boxShape(d.x, d.z, d.y, d.y + d.h, d.w / 2, d.look === 'vault' ? 0.17 : 0.05, d.yaw, d.look === 'glass' ? F_MOVE | F_SHOT | F_GLASS : d.look === 'bars' ? F_MOVE : F_SOLID, d.look === 'glass' ? 'glass' : d.look === 'wood' ? 'wood' : 'metal', OWN_DOOR + i)));
  const panes = m.panes.map((p, i) => col.add(boxShape(p.x, p.z, p.y0, p.y1, p.hw, 0.03, p.yaw, F_MOVE | F_SHOT | F_GLASS, 'glass', OWN_PANE + i)));
  return { col, doors, panes, trees, rocks };
}
