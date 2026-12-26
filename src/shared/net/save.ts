/** Sparar och läser in en värld (hus, lager, pengar, byarnas förtroende). */
import { DEPLOY, PIECES } from '../data/build.ts';
import { ITEMS } from '../data/items.ts';
import { sanitizeLook } from '../data/look.ts';
import { pieceShapes, depShapes, isRoof, roofMask } from '../sim/building.ts';
import { gangarnaIn, narLucka } from '../sim/tunnel.ts';
import { INV, type Cont, type DepS, type PieceS, type Slot } from '../sim/types.ts';
import type { World } from '../sim/world.ts';

interface SaveP { slot: number; team: number; name: string; key: string; bot: boolean; inv: Slot[]; x: number; y: number; z: number; yaw: number; hp: number; bed: number; look: unknown; stats: unknown }
export interface SaveData { v: 1; at: number; time: number; day: number; coins: number; budget: number; pts: number[]; pieces: PieceS[]; deps: DepS[]; conts: Cont[]; vil: World['villages']; bases: World['bases']; pl: SaveP[]; nid: number; mode: string }
const slots = (s: unknown, n: number): Slot[] => Array.from({ length: n }, (_, i) => { const q = (s as Slot[] | null)?.[i]; return q && ITEMS[q.k] && q.n > 0 ? { k: q.k, n: Math.floor(q.n), ...(q.d !== undefined ? { d: +q.d } : {}), ...(q.m !== undefined ? { m: String(q.m) } : {}) } : null; });

/** Saker där t är sekunder kvar. För alla andra är t ett klockslag, och klockan börjar om när världen läses in. */
const KVAR = new Set(['still', 'dryer', 'packer', 'gen', 'kamin', 'sensor']);
export function saveWorld(w: World): SaveData {
  return JSON.parse(JSON.stringify({ v: 1, at: Date.now(), time: w.time, day: w.day, coins: w.coins, budget: w.budget, pts: w.match.pts, mode: w.match.mode, pieces: [...w.pieces.values()], deps: [...w.deps.values()], conts: [...w.conts.values()].filter((c) => c.k === 'stash' || c.k === 'bag'), vil: w.villages, bases: w.bases, nid: w.id(), pl: w.players().map((a) => { const m = narLucka(w, a) ?? a.mv; return { slot: a.slot, team: a.team, name: a.name, key: a.key, bot: a.bot, inv: a.inv, x: m.x, y: m.y, z: m.z, yaw: a.yaw, hp: a.hp, bed: a.bed, look: a.look, stats: a.stats }; }) } satisfies SaveData)) as SaveData;
}
export function loadWorld(w: World, d: unknown): boolean {
  const s = d as SaveData; if (!s || s.v !== 1 || !Array.isArray(s.pieces)) return false; w.setNext(s.nid + 1); w.time = s.time; w.day = s.day; w.coins = s.coins; w.budget = s.budget; w.match.pts = [0, s.pts[1] ?? 0, s.pts[2] ?? 0];
  for (const p of s.pieces) if (PIECES[p.k]) { p.hurt = -99; if (isRoof(p.k)) p.h = roofMask(p, s.pieces); w.pieces.set(p.id, p); const q = pieceShapes(p); for (const x of q) w.col.add(x); w.shp.set(p.id, q); }
  for (const q of s.deps) { const f = DEPLOY[q.k]; if (!f) continue; q.t = KVAR.has(q.k) ? q.t : 0; q.hurt = -99; if (q.s) q.s = slots(q.s, f.store ?? q.s.length); w.deps.set(q.id, q); const sh = depShapes(q); if (sh.length) w.shp.set(q.id, sh.map((s) => w.col.add(s))); }
  gangarnaIn(w); for (const c of s.conts) { c.s = slots(c.s, c.s.length); c.t = c.k === 'bag' ? w.t + 200 : 0; w.conts.set(c.id, c); }
  s.vil.forEach((v, i) => { if (w.villages[i]) Object.assign(w.villages[i]!, v, { order: null }); }); w.bases = s.bases.map((b) => ({ ...b, state: b.state === 'raid' || b.state === 'wait' ? 'ready' : b.state, scan: -99, imm: 0, born: -999 }));
  for (const p of s.pl) { const a = w.addPlayer(p.team as 1 | 2, p.name, sanitizeLook(p.look), true); a.key = p.key; a.slot = p.slot; a.inv = slots(p.inv, INV); a.mv.x = p.x; a.mv.y = p.y + 0.02; a.mv.z = p.z; a.yaw = p.yaw; a.hp = Math.max(30, p.hp); a.bed = p.bed; Object.assign(a.stats, p.stats); }
  w.gomLosa(); w.groddar = 0; w.baseDirty = w.stabDirty = true; return true;
}
