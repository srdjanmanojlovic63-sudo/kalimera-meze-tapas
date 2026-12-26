/** Sparar och läser in en värld (hus, lager, pengar, byarnas förtroende). */
import { DEPLOY, GRADES, pieceHp, PIECES } from '../data/build.ts';
import { ITEMS } from '../data/items.ts';
import { sanitizeLook } from '../data/look.ts';
import { pieceShapes, depShapes, isRoof, roofMask } from '../sim/building.ts';
import { nyBas, nyDep } from '../sim/base.ts';
import { gangarnaIn, narLucka } from '../sim/tunnel.ts';
import { nyKund, nyLuck, type KundS } from '../sim/kund.ts';
import { CRIME, INV, MAIN, type Actor, type Base, type Cont, type DepS, type PieceS, type Plant, type Slot } from '../sim/types.ts';
import type { World } from '../sim/world.ts';

interface SaveP { slot: number; team: number; name: string; key: string; bot: boolean; inv: Slot[]; x: number; y: number; z: number; yaw: number; hp: number; bed: number; look: unknown; stats: unknown }
export interface SaveData { v: 1; at: number; time: number; day: number; coins: number; budget: number; pts: number[]; pieces: PieceS[]; deps: DepS[]; conts: Cont[]; vil: World['villages']; bases: World['bases']; pl: SaveP[]; nid: number; mode: string; kund?: KundS }
const slots = (s: unknown, n: number): Slot[] => Array.from({ length: n }, (_, i) => { const q = (s as Slot[] | null)?.[i]; return q && ITEMS[q.k] && q.n > 0 ? { k: q.k, n: Math.floor(q.n), ...(q.d !== undefined ? { d: +q.d } : {}), ...(q.m !== undefined ? { m: String(q.m) } : {}) } : null; });

/** Fyller i det som fattas eller har fel sort, så att en värld som sparades av en äldre version går att spela vidare. */
const helt = <T extends object>(mall: T, q: unknown): T => { const o = { ...(q as object) } as Record<string, unknown>; for (const [k, v] of Object.entries(mall)) { const x = o[k]; if (v === undefined) continue; if (v === null ? x === undefined : x === null || typeof x !== typeof v || Array.isArray(x) !== Array.isArray(v)) o[k] = v; } return o as T; };
const lista = <T>(q: unknown): T[] => (Array.isArray(q) ? (q as T[]).filter((x) => !!x && typeof x === 'object') : []), tal = (q: unknown, d: number): number => (typeof q === 'number' && Number.isFinite(q) ? q : d);

/** Saker där t är sekunder kvar. För alla andra är t ett klockslag, och klockan börjar om när världen läses in. */
const KVAR = new Set(['still', 'dryer', 'packer', 'gen', 'kamin', 'sensor']);
/** Det man bär på, med drönaren man har i luften eller har landat i närheten. */
function buret(w: World, a: Actor): Slot[] { let inv = a.inv; for (const d of w.dron.values()) if (d.own === a.id && d.st !== 4) { inv = [...inv]; const i = inv[d.slot] ? inv.findIndex((q, k) => k < MAIN && !q) : d.slot; if (i >= 0) inv[i] = { k: 'drone', n: 1, d: Math.round(d.bat) }; } return inv; }
export function saveWorld(w: World): SaveData {
  return JSON.parse(JSON.stringify({ v: 1, at: Date.now(), time: w.time, day: w.day, coins: w.coins, budget: w.budget, pts: w.match.pts, mode: w.match.mode, pieces: [...w.pieces.values()], deps: [...w.deps.values()], conts: [...w.conts.values()].filter((c) => c.k === 'stash' || c.k === 'bag'), vil: w.villages, bases: w.bases, kund: w.kund, nid: w.id(), pl: w.players().map((a) => { const m = narLucka(w, a) ?? a.mv; return { slot: a.slot, team: a.team, name: a.name, key: a.key, bot: a.bot, inv: buret(w, a), x: m.x, y: m.y, z: m.z, yaw: a.yaw, hp: a.hp, bed: a.bed, look: a.look, stats: a.stats }; }) } satisfies SaveData)) as SaveData;
}
export function loadWorld(w: World, d: unknown): boolean {
  const s = d as SaveData; if (!s || s.v !== 1 || !Array.isArray(s.pieces)) return false; w.setNext(tal(s.nid, 100000) + 1); w.time = tal(s.time, w.time); w.day = tal(s.day, 1); w.coins = tal(s.coins, 0); w.budget = tal(s.budget, 600); w.match.pts = [0, tal(s.pts?.[1], 0), tal(s.pts?.[2], 0)];
  const P = lista<PieceS>(s.pieces).filter((p) => PIECES[p.k]).map((p) => helt<PieceS>({ id: 0, k: p.k, x: 0, y: 0, z: 0, yaw: 0, g: 0, hp: pieceHp(p.k, GRADES[p.g] ? p.g : 0), st: 1, b: 0, team: CRIME, hurt: -99 }, p));
  for (const p of P) { p.hurt = -99; if (!GRADES[p.g]) p.g = 0; if (isRoof(p.k)) p.h = roofMask(p, P); w.pieces.set(p.id, p); const q = pieceShapes(p); for (const x of q) w.col.add(x); w.shp.set(p.id, q); }
  const D = lista<DepS>(s.deps).filter((q) => DEPLOY[q.k]).map((q) => helt(nyDep(q.k), q)), finns = new Set(D.map((q) => q.id));
  for (const q of D) { const f = DEPLOY[q.k]!; q.t = KVAR.has(q.k) ? q.t : 0; q.hurt = -99; q.s = f.store ? slots(q.s, f.store) : null; q.cn = q.cn.filter((c) => finns.has(c)); q.rr = Array.isArray(q.rr) ? q.rr.filter((c) => finns.has(c)) : []; q.rk = q.rr.map(() => ''); q.rt = q.rr.map(() => 0); q.opp = false; if (q.k === 'saljlucka') { q.p = q.on ? 1 : 0; q.ku = { ...helt(nyLuck(), q.ku ?? {}), st: 0, pa: 0, sp: 0, nej: 0, prov: 0, miss: 0 }; } if (q.pl) q.pl = nyDep(q.k).pl!.map((_, i) => (q.pl![i] ? helt<Plant>({ g: '', gr: 0, w: 0.5, hp: 1, x: false, f: 0 }, q.pl![i]) : null)); w.deps.set(q.id, q); const sh = depShapes(q); if (sh.length) w.shp.set(q.id, sh.map((s) => w.col.add(s))); }
  gangarnaIn(w); for (const c of lista<Cont>(s.conts)) { if (!Array.isArray(c.s)) continue; c.s = slots(c.s, c.s.length); c.t = c.k === 'bag' ? w.t + 200 : 0; w.conts.set(c.id, c); }
  lista<World['villages'][number]>(s.vil).forEach((v, i) => { const o = w.villages[i]; if (o) Object.assign(o, helt(o, v), { order: null, dem: helt(o.dem, v.dem) }); }); w.bases = lista<Base>(s.bases).map((q) => { const b = helt(nyBas(), q); return { ...b, state: b.state === 'raid' || b.state === 'wait' ? 'ready' : b.state, scan: -99, imm: 0, born: -999 }; });
  for (const p of lista<SaveP>(s.pl)) { const a = w.addPlayer(p.team === 2 ? 2 : 1, String(p.name ?? 'Spelare'), sanitizeLook(p.look), true); a.key = p.key; a.slot = tal(p.slot, a.slot); a.inv = slots(p.inv, INV); if ([p.x, p.y, p.z].every((q) => Number.isFinite(q))) { a.mv.x = p.x; a.mv.y = p.y + 0.02; a.mv.z = p.z; } a.yaw = tal(p.yaw, 0); a.hp = Math.max(30, tal(p.hp, 100)); a.bed = tal(p.bed, 0); Object.assign(a.stats, helt(a.stats, p.stats)); }
  w.kund = { ...helt(nyKund(), s.kund ?? {}), sum: 0, n: 0, sagt: 0 }; w.gomLosa(); w.groddar = 0; w.baseDirty = w.stabDirty = true; return true;
}
