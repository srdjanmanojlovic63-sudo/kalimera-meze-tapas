/** Allt man kan göra med E: hitta målet, starta, avbryta och slutföra. Plus kommandon från gränssnittet. */
import { clamp, dirFrom, dist2, fwdX, fwdZ, kr } from '../math.ts';
import { ARMORY, GUNS, ITEMS, SHOPS } from '../data/items.ts';
import { DEPLOY, type PieceKind } from '../data/build.ts';
import { CARS } from '../data/cars.ts';
import { boxShape, F_MOVE } from '../world/collide.ts';
import { carSpeed } from './drive.ts';
import { BELT, COP, CRIME, DEAD, DOWN, INV, JAIL, OK, S_BAG, XTRA, type Actor, type Car, type Cont, type DepS, type Slot } from './types.ts';
import { addTo, count, fits, give, hasBag, held, heldK, mk, moveSlot, nItems, quick, take } from './inv.ts';
import { cmdWire, demolish, placeDep, placePiece, plantYield, repair, toggleDoor, upgradePiece } from './base.ts';
import { buyCoins, callExtract, depositExtract, heistDone, heistUse, sellGoods, startAlarm } from './econ.ts';
import { armoryBuy, askPed, callDone, depositEvidence, requestWarrant, seize } from './police.ts';
import type { World } from './world.ts';

export interface Use { k: string; id: number; label: string; dur: number; q: number; arg?: number; x: number; y: number; z: number; /** visas i rött */ bad?: boolean; sub?: string }
const D = { x: 0, y: 0, z: 0 };
const tool = (a: Actor, k: string) => count(a.inv, k) > 0;

/** Letar upp det bästa man kan göra just nu. want = bara den handlingen, och då räcker det att stå nära (bottar siktar inte på pixeln). */
export function findUse(w: World, a: Actor, want?: { k: string; id: number }): Use | null {
  if (a.st !== OK || a.stun > 0 || a.hands) return null; const me = a.mv; if (a.car) return null; const e = w.eye(a); dirFrom(a.ay, a.ap, D); let best: Use | null = null; const crime = a.team === CRIME, cop = a.team === COP;
  const add = (k: string, id: number, label: string, dur: number, x: number, y: number, z: number, r = 2.6, wide = 0.75, o: Partial<Use> = {}) => { const px = x - e.x, py = y - e.y, pz = z - e.z, d = Math.hypot(px, pz); if (d > r || Math.abs(y - me.y - 1) > 2.1) return; if (want) { if (k === want.k && (want.id < 0 || id === want.id) && (!best || d < best.q)) best = { k, id, label, dur, q: d, x, y, z, ...o }; return; } const t = Math.max(0, px * D.x + py * D.y + pz * D.z); const miss = Math.hypot(e.x + D.x * t - x, e.y + D.y * t - y, e.z + D.z * t - z); if (miss > wide + (d < 1 ? 0.5 : 0)) return; const q = miss + d * 0.16; if (!best || q < best.q) best = { k, id, label, dur, q, x, y, z, ...o }; };
  for (const b of w.actors.values()) {
    if (b === a || b.gone || b.st === JAIL || Math.abs(b.mv.x - me.x) > 4 || Math.abs(b.mv.z - me.z) > 4) continue; const y = b.mv.y + (b.st === DOWN || b.st === DEAD ? 0.35 : 1.2), p = b.mv;
    if (b.kind === 'pl') { if (b.car) continue; if (b.team === a.team && b.st === DOWN) add('revive', b.id, `Hjälp upp ${b.name}`, 4, p.x, y, p.z, 2.4, 1.1); else if (cop && b.team === CRIME && (b.st === DOWN || b.stun > 0 || b.hands)) add('cuff', b.id, `Grip ${b.name}`, b.st === DOWN ? 2 : 1.6, p.x, y, p.z, 2.4, 1.2); else if (crime && b.team === COP && b.st === DOWN) add('strip', b.id, 'Ta polisens utrustning', 3, p.x, y, p.z, 2.3, 1); continue; }
    if (b.st !== OK) continue; if (b.kind === 'dealer' && crime) add('shop', b.id, 'Handla med Rostig', 0, p.x, y, p.z, 3.4, 1); else if (b.kind === 'buyer') { if (crime) add('trade', b.id, 'Handla med byn', 0, p.x, y, p.z, 3.6, 1.1); else add('ask', b.id, 'Fråga ut', 2.5, p.x, y, p.z, 3.4, 1); } else if (b.kind === 'desk' && cop) add('desk', b.id, 'Lägesrapport', 0, p.x, y, p.z, 3, 0.9); else if (b.kind === 'bartender') add('beer', b.id, 'Köp en lättöl, 60 kr', 0, p.x, y, p.z, 2.9, 0.9); else if (b.kind === 'ped' || b.kind === 'dancer') { if (cop) add('ask', b.id, 'Fråga ut vittne', 2, p.x, y, p.z, 2.6, 0.8); else if (crime && b.npc && b.npc.robbed < w.t && (w.armed(a) || heldK(a) === 'knife' || heldK(a) === 'bat')) add('mug', b.id, 'Råna', 2.5, p.x, y, p.z, 2.6, 0.8, { bad: true }); }
  }
  w.m.doors.forEach((q, i) => { if (Math.abs(q.x - me.x) > 4.5 || Math.abs(q.z - me.z) > 4.5) return; const d = w.doors[i]!, y = q.y + 1.15, W = Math.max(0.85, q.w * 0.5); if (d.open) { if (q.look !== 'vault') add('door', i, 'Stäng', 0, q.x, y, q.z, 2.6, W); return; }
    if (!d.lock || (cop && q.lock !== 'vault')) { if (q.lock === 'cell' && cop && [...w.actors.values()].some((b) => b.st === JAIL)) return; add('door', i, q.lock === 'staff' && crime ? 'Öppna (personal)' : 'Öppna', 0, q.x, y, q.z, 2.9, W + 0.2); return; } if (!crime) return;
    if (q.lock === 'vault') { if (tool(a, 'drill')) add('drill', i, 'Borra upp valvet', 34, q.x, y, q.z, 3, 1.4, { bad: true, arg: 1 }); else add('info', i, 'Valv: kräver borrmaskin eller sprängdeg', 0, q.x, y, q.z, 3, 1.4, { bad: true }); return; } const j = q.lock === 'cell' && [...w.actors.values()].some((b) => b.st === JAIL && b.team === CRIME && dist2(b.mv.x, b.mv.z, q.x, q.z) < 8);
    if (tool(a, 'pickset')) add('pick', i, j ? 'Bryt ut din kompis' : 'Dyrka upp', q.lock === 'cell' ? 7 : q.lock === 'police' ? 9 : 5, q.x, y, q.z, 2.7, W + 0.2, { bad: true }); else add('info', i, 'Låst. Kräver dyrkset.', 0, q.x, y, q.z, 2.7, W + 0.2, { bad: true }); });
  for (const d of w.deps.values()) {
    if (Math.abs(d.x - me.x) > 4 || Math.abs(d.z - me.z) > 4) continue; const f = DEPLOY[d.k]!, own = d.team === a.team; const y = f.at === 'ceil' ? d.y - f.h / 2 : f.at === 'wall' ? d.y : d.y + Math.min(1.1, f.h * 0.6);
    if (f.use === 'door') { if (own) add('dep', d.id, d.on ? 'Stäng' : 'Öppna', 0, d.x, d.y + 1.1, d.z, 2.9, f.w * 0.55 + 0.3); else if (cop && w.bases.some((b) => b.state === 'raid' && dist2(b.x, b.z, d.x, d.z) < b.r + 14)) add('info', d.id, 'Slå in dörren med murbräcka, skott eller sprängdeg', 0, d.x, d.y + 1.1, d.z, 2.6, 0.9, { bad: true }); continue; }
    if (own) { const wd = Math.max(0.5, f.w * 0.45); if (f.use === 'store') add('open', d.id, f.n, 0, d.x, y, d.z, 2.7, wd); else if (f.use === 'plant') plantUse(w, a, d, add); else if (f.use === 'tank') add('info', d.id, `Vatten: ${Math.floor(d.wtr)} liter`, 0, d.x, y, d.z, 2.4, 0.7); else if (f.use === 'pc') add('pc', d.id, d.p > 0.4 ? 'Använd datorn' : 'Datorn saknar ström', 0, d.x, y, d.z, 2.5, 0.8); else if (f.use === 'switch') add('toggle', d.id, d.on ? 'Slå av' : 'Slå på', 0, d.x, y, d.z, 2.5, 0.5); else if (f.use === 'bed') add('bed', d.id, a.bed === d.id ? 'Du vaknar här' : 'Gör till din säng', 0, d.x, y, d.z, 2.3, 0.8); else if (f.use === 'bench') add('bench', d.id, 'Tillverka', 0, d.x, y, d.z, 2.7, 1); else if (f.use === 'text') add('text', d.id, 'Skriv på skylten', 0, d.x, y, d.z, 3, 0.8); else if (f.el && d.k !== 'cam') add('toggle', d.id, d.on ? 'Slå av' : 'Slå på', 0, d.x, y, d.z, 2.4, 0.45); }
    else if (cop && w.bases.some((b) => b.state === 'raid' && dist2(b.x, b.z, d.x, d.z) < b.r + 14)) { const h = (d.pl ? d.pl.some((p) => p) : false) || (d.s && nItems(d.s) > 0) || (f.hot && d.k !== 'planter'); if (h) add('seize', d.id, d.pl ? 'Beslagta odlingen' : `Genomsök ${f.n.toLowerCase()}`, d.k === 'safebox' ? 7 : 3, d.x, y, d.z, 2.7, Math.max(0.6, f.w * 0.5)); } else if (crime && f.cop && !own) add('info', d.id, f.n, 0, d.x, y, d.z, 2, 0.4);
  }
  for (const c of w.conts.values()) { if (c.k === 'trunk' || Math.abs(c.x - me.x) > 3.5 || Math.abs(c.z - me.z) > 3.5) continue; if (c.k === 'loot' && nItems(c.s) === 0) continue; add('open', c.id, c.k === 'bag' ? (c.ev ? 'Beslagsväska' : 'Väska') : LOOT[c.lk ?? 'crate'] ?? 'Låda', 0, c.x, c.y + (c.k === 'bag' ? 0.2 : 0.5), c.z, 2.6, 0.7); }
  for (const c of w.cars.values()) {
    const dx = c.x - me.x, dz = c.z - me.z; if (dx * dx + dz * dz > 25 || c.hp <= 0) continue; const d = CARS[c.k]!; const fx = fwdX(c.yaw), fz = fwdZ(c.yaw); const vel = Math.hypot(c.vx, c.vz); if (vel > 4) continue; const b = -(dx * fx + dz * fz), s = -(dx * -fz + dz * fx); const back = b < -d.hl * 0.72 && Math.abs(s) < d.hw + 0.5;
    if (back && d.trunk && !d.two) { const own = c.team === CIV_ || c.team === a.team || !c.lock; add(own ? 'open' : 'info', c.cont, d.n === 'Pickup' || c.k === 'epa' ? 'Flaket' : 'Bagageutrymmet', 0, c.x - fx * d.hl, c.y + 0.9, c.z - fz * d.hl, 2.6, 1.1); if (c.k !== 'armored') continue; } if (c.k === 'armored') { if (crime && back) { if (w.van.st === 1) { if (tool(a, 'drill')) add('van', c.id, 'Borra upp bakdörren', 18, c.x - fx * d.hl, c.y + 1.3, c.z - fz * d.hl, 3, 1.3, { bad: true }); else add('info', c.id, 'Kräver borrmaskin eller sprängdeg', 0, c.x - fx * d.hl, c.y + 1.3, c.z - fz * d.hl, 3, 1.3, { bad: true }); } } continue; }
    if (cop && c.seats.some((q) => { const o = w.actors.get(q); return o && o.team === CRIME && vel < 1.8; })) { const o = w.actors.get(c.seats.find((q) => w.actors.get(q)?.team === CRIME)!)!; add('drag', o.id, `Dra ut ${o.name}`, 1.7, c.x - fz * s * 0.5, c.y + 0.9, c.z + fx * s * 0.5, 3, 1.6); continue; }
    const side = clamp(s, -d.hw, d.hw), bb = clamp(b, -d.hl * 0.6, d.hl * 0.6); const X = c.x + fx * bb - fz * side, Z = c.z + fz * bb + fx * side; if (c.lock && !(cop && c.team === COP)) { if (crime || cop) { if (tool(a, 'pickset')) add('carpick', c.id, 'Dyrka upp bilen', 4, X, c.y + 0.8, Z, 2.4, 1, { bad: true }); else add('info', c.id, 'Låst bil. Kräver dyrkset.', 0, X, c.y + 0.8, Z, 2.4, 1, { bad: true }); } continue; }
    const st = b > d.hl * 0.1 || d.two || c.seats.length < 3 ? (s < 0 || d.two ? 0 : 1) : s < 0 ? 2 : 3; const free = c.seats[st] ? c.seats.indexOf(0) : st; if (free >= 0) { const dr = free === 0; add('car', c.id, dr ? (c.team === COP && crime ? 'Stjäl polisbilen' : 'Kör') : 'Åk med', 0, X, c.y + 0.8, Z, 2.4, 1, { arg: free }); }
  }
  w.m.heists.forEach((h, i) => { if (Math.abs(h.x - me.x) > 4 || Math.abs(h.z - me.z) > 4) return; const u = heistUse(w, a, i); if (u) add(u.k, i, u.label, u.dur, h.x, h.y + (h.k === 'safe' ? 0.6 : 1), h.z, h.r + 1.1, 1, { bad: u.bad, sub: u.sub }); });
  w.m.extracts.forEach((q, i) => { if (dist2(q.x, q.z, me.x, me.z) > q.r + 1.5) return; const s = w.ext[i]!; if (crime) { if (s.st === 'idle') add('call', i, `Ring in ${q.name.toLowerCase()}`, 2, me.x + D.x, me.y + 1, me.z + D.z, 9, 9); else if (s.st === 'here') add('load', i, `Lasta på ${q.name.toLowerCase()}`, 2.2, me.x + D.x, me.y + 1, me.z + D.z, 9, 9); else add('info', i, s.st === 'called' ? `${q.name} kommer om ${Math.ceil(s.t)} s` : `${q.name} är tillbaka om ${Math.ceil(s.t)} s`, 0, me.x + D.x, me.y + 1, me.z + D.z, 9, 9); } });
  const hq = w.m.hq; if (cop) { add('armory', 0, 'Vapenförrådet', 0, hq.armory.x, hq.armory.y + 1.1, hq.armory.z, 3, 1.3); if (count(a.inv, 'evid') > 0) add('evid', 0, `Lämna in beslag (${count(a.inv, 'evid')} p)`, 1.2, hq.evidence.x, hq.evidence.y + 1, hq.evidence.z, 3.6, 2); add('board', 0, 'Spaningstavlan', 0, hq.board.x, hq.board.y + 1.5, hq.board.z, 3.2, 1.6); }
  if (crime) { const h = w.m.hideout; add('bench', 0, 'Tillverka', 0, h.bench.x, h.bench.y + 0.9, h.bench.z, 2.8, 1); add('hstash', 0, 'Gömställets låda', 0, h.stash.x, h.stash.y + 0.5, h.stash.z, 2.8, 0.9); }
  for (const c of w.calls) if (cop && dist2(c.x, c.z, me.x, me.z) < 4.5) add('job', c.id, CALLS[c.k] ?? 'Ta hand om det', 3, me.x + D.x, me.y + 1, me.z + D.z, 9, 9);
  for (const p of w.m.props) { if (Math.abs(p.x - me.x) > 3 || Math.abs(p.z - me.z) > 3) continue; if (p.t === 'pump') add('fuel', p.id, 'Tanka 10 liter, 120 kr', 1, p.x, p.y + 1, p.z, 2.6, 0.8); else if (p.t === 'vending') add('soda', p.id, 'Energidryck, 40 kr', 0, p.x, p.y + 1, p.z, 2.4, 0.7); }
  return best;
}
const CIV_ = 0;
const LOOT: Record<string, string> = { trash: 'Sopcontainer', crate: 'Trälåda', tool: 'Verktygslåda', weapon: 'Vapenlåda', tech: 'Teknikskåp' };
const CALLS: Record<string, string> = { theft: 'Ta fast snattaren', fight: 'Avbryt bråket', elk: 'Mota bort älgen', drunk: 'Hjälp den berusade', park: 'Skriv böter', noise: 'Kontrollera störningen' };
type Add = (k: string, id: number, label: string, dur: number, x: number, y: number, z: number, r?: number, wide?: number, o?: Partial<Use>) => void;
export const plantPos = (d: { x: number; z: number; yaw: number }, i: number): [number, number] => { const lx = i % 2 ? 0.4 : -0.4, lz = i < 2 ? -0.4 : 0.4, c = Math.cos(d.yaw), s = Math.sin(d.yaw); return [d.x + lx * c + lz * s, d.z - lx * s + lz * c]; };
function plantUse(w: World, a: Actor, d: DepS, add: Add): void {
  const it = held(a); d.pl!.forEach((p, i) => { const [x, z] = plantPos(d, i), y = d.y + 0.6; const id = d.id * 4 + i; if (!p) { if (count(a.inv, 'seed')) add('sow', id, 'Så ett frö', 0.6, x, y, z, 2.7, 0.42); else add('info', id, 'Tom kruka. Behöver frö.', 0, x, y, z, 2.6, 0.4); return; } const g = `${p.g}  ·  ${Math.round(p.gr * 100)} %  ·  vatten ${Math.round(p.w * 100)} %`; if (p.gr >= 1) add('harvest', id, `Skörda ${plantYield(p)} knoppar`, 1.1, x, y + 0.4, z, 2.8, 0.5, { sub: g }); else if (it?.k === 'soil' && p.f <= 0) add('feed', id, 'Ge näring', 0.6, x, y, z, 2.7, 0.45, { sub: g }); else if (p.gr > 0.5 && !(p as { cut?: boolean }).cut) add('clone', id, 'Ta sticklingar', 1.4, x, y + 0.2, z, 2.7, 0.45, { sub: g }); else add('info', id, p.w < 0.25 ? 'Torstig planta' : d.dose < 0.3 ? 'Behöver mer ljus' : 'Växer', 0, x, y, z, 2.7, 0.45, { sub: g, bad: p.w < 0.25 || d.dose < 0.3 }); }); void w;
}

// ---------- Tidsstyrda handlingar ----------
export function startUse(w: World, a: Actor, k: string, id: number, near = false): boolean {
  if (a.act) return false; const u = findUse(w, a, near ? { k, id } : undefined); if (!u || u.k === 'info') { if (u?.k === 'info' && u.bad) w.toast(a, u.label, 'bad'); return false; } if (k && u.k !== k) return false;
  if (u.dur <= 0) { finish(w, a, u.k, u.id, u.arg ?? 0); return true; } a.act = { k: u.k, id: u.id, t: 0, dur: actDur(w, a, u), x: a.mv.x, z: a.mv.z, label: u.label, arg: u.arg }; a.rel = 0; onStart(w, a); return true;
}
function actDur(w: World, a: Actor, u: Use): number { void w; void a; return u.dur; }
function onStart(w: World, a: Actor): void { const c = a.act!; const p = a.mv; if (c.k === 'drill' || c.k === 'van' || c.k === 'hdrill') w.snd('drill', p.x, p.y + 1, p.z, 60); if (c.k === 'pick' || c.k === 'carpick') w.snd('pick', p.x, p.y + 1, p.z, 12); if (c.k === 'mug') { const b = w.actors.get(c.id); if (b?.npc) { b.npc.hold = 3; } } if (c.k === 'pick' || c.k === 'drill') { const q = w.m.doors[c.id]!; if (q.lock === 'police' || q.lock === 'cell') w.team(COP, 'Någon bryter sig in på polishuset!', 'bad'); else if (q.lock === 'vault') startAlarm(w, q.shell, a, 'inbrott'); } if (c.k === 'hgrab' || c.k === 'hpick' || c.k === 'hdrill') { const h = w.m.heists[c.id]!; startAlarm(w, h.shell, a, 'rån'); } if (c.k === 'van') w.team(COP, 'Värdetransporten bryts upp!', 'bad'); }
export function startHeal(w: World, a: Actor, k: string): void { if (a.act) return; if (k !== 'energy' && a.hp >= 100) { w.toast(a, 'Du är redan hel', 'info'); return; } a.act = { k: 'heal', id: 0, t: 0, dur: k === 'medkit' ? 4 : k === 'energy' ? 1 : 2.2, x: a.mv.x, z: a.mv.z, label: k === 'energy' ? 'Dricker' : 'Lägger om' }; w.snd(k === 'energy' ? 'can' : 'cloth', a.mv.x, a.mv.y + 1, a.mv.z, 8); }
export function stopUse(a: Actor): void { if (a.act && a.act.k !== 'heal') a.act = null; }
export function stepAct(w: World, a: Actor, dt: number): void {
  const c = a.act; if (!c) return; if (a.st !== OK || a.stun > 0 || a.car) { a.act = null; return; } if (c.k !== 'heal' && dist2(a.mv.x, a.mv.z, c.x, c.z) > 1.1) { a.act = null; return; } if (c.k === 'heal') { const k = heldK(a); if (ITEMS[k]?.cat !== 'med') { a.act = null; return; } }
  if (c.k === 'revive' || c.k === 'cuff' || c.k === 'strip' || c.k === 'mug' || c.k === 'ask' || c.k === 'drag') { const b = w.actors.get(c.id); if (!b || b.gone || (c.k !== 'drag' && dist2(b.mv.x, b.mv.z, a.mv.x, a.mv.z) > 3.6) || (c.k === 'revive' && b.st !== DOWN) || (c.k === 'cuff' && !(b.st === DOWN || (b.st === OK && (b.stun > 0 || b.hands)))) || (c.k === 'drag' && !b.car)) { a.act = null; return; } if (c.k === 'cuff' && b.st === OK && c.t > c.dur * 0.45) b.stun = Math.max(b.stun, 0.3); if (c.k === 'revive') b.stT = Math.max(b.stT, 3); if (c.k === 'mug' && b.npc) b.npc.hold = 1; }
  c.t += dt; if ((c.k === 'drill' || c.k === 'hdrill' || c.k === 'van') && Math.floor(c.t / 1.6) !== Math.floor((c.t - dt) / 1.6)) { w.snd('drill', a.mv.x, a.mv.y + 1, a.mv.z, 60); w.fx('sparks', a.mv.x + fwdX(a.yaw) * 0.9, a.mv.y + 1.1, a.mv.z + fwdZ(a.yaw) * 0.9, 40); a.noise = 50; } if (c.t < c.dur) return; a.act = null; if (c.k === 'heal') { heal(w, a); return; } finish(w, a, c.k, c.id, c.arg ?? 0);
}
function heal(w: World, a: Actor): void { const it = held(a); if (!it) return; const k = it.k; if (k === 'bandage') a.hp = Math.min(100, a.hp + 25); else if (k === 'medkit') a.hp = Math.min(100, a.hp + 80); else if (k === 'energy') { a.hp = Math.min(100, a.hp + 10); a.mv.st = 1; a.food = 45; } else return; it.n--; if (it.n <= 0) a.inv[a.sel] = null; w.emit({ e: 'healed', to: a.id, k }); }

function finish(w: World, a: Actor, k: string, id: number, arg: number): void {
  const p = a.mv; const b = w.actors.get(id);
  switch (k) {
    case 'revive': if (b) { b.st = OK; b.hp = 35; b.stT = 0; b.protect = 1.2; w.toast(b, `${a.name} hjälpte dig upp`, 'good'); w.snd('revive', p.x, p.y, p.z, 12); w.mark('A', b.id); } break;
    case 'cuff': if (b) w.jail(b, a); break;
    case 'drag': if (b && b.car) { w.leaveCar(b); b.stun = 2.6; w.toast(b, 'Du blev utdragen ur bilen', 'bad'); } break;
    case 'strip': if (b) { for (const [i, s] of b.inv.entries()) if (s && ['a9', 'a12', 'a556', 'smg', 'pump', 'rifle', 'flash', 'smoke', 'medkit', 'evid'].includes(s.k)) { b.inv[i] = null; w.giveOrDrop(a, s.k, s.n, s.d, s.m); } w.crime(a, 3, 'våld mot tjänsteman'); } break;
    case 'mug': if (b?.npc) { b.npc.robbed = w.t + 400; const n = w.rng.int(150, 900); w.giveOrDrop(a, 'dirty', n); if (w.rng.chance(0.15)) w.giveOrDrop(a, 'jewel', 1); a.stats.earn += n; w.crime(a, 1, 'personrån'); b.npc.mood = 2; b.npc.t = 9; b.npc.fx = a.mv.x; b.npc.fz = a.mv.z; } break;
    case 'ask': if (b) askPed(w, a, b); break;
    case 'door': { const d = w.doors[id]!; w.setDoor(id, !d.open); break; }
    case 'pick': case 'drill': { const d = w.doors[id]!, q = w.m.doors[id]!; if (k === 'pick' && w.rng.chance(0.25)) { take(a.inv, 'pickset', 1); w.toast(a, 'Dyrken gick av', 'bad'); } d.lock = false; w.setDoor(id, true); d.t = w.t + (q.look === 'vault' ? 1e9 : 25); w.crime(a, q.lock === 'police' || q.lock === 'cell' ? 3 : 1, 'inbrott'); if (q.lock === 'cell') for (const c of w.actors.values()) if (c.st === JAIL && dist2(c.mv.x, c.mv.z, q.x, q.z) < 8) { w.release(c, true); w.score(CRIME, 5, 'Fritagning'); } if (q.lock !== 'police' && q.lock !== 'cell') w.emit({ e: '_break', id: a.id, shell: q.shell, x: q.x, z: q.z }); break; }
    case 'carpick': { const c = w.cars.get(id); if (c) { c.lock = false; w.mark('V', c.id); w.crime(a, 1, 'bilstöld'); w.snd('cardoor', c.x, c.y, c.z, 20); if (w.rng.chance(0.2)) take(a.inv, 'pickset', 1); } break; }
    case 'car': { const c = w.cars.get(id); if (c) { if (c.team === COP && a.team === CRIME) w.crime(a, 2, 'stöld av polisbil'); w.enterCar(a, c, arg); } break; }
    case 'van': w.emit({ e: '_van', id: a.id }); break;
    case 'open': { const c = w.conts.get(id), d = w.deps.get(id); if (c || (d && d.s)) { a.open = id; if (c && c.k === 'loot') w.snd('lootopen', c.x, c.y, c.z, 10); else w.snd('open', p.x, p.y + 0.6, p.z, 8); } break; }
    case 'hstash': { let c = [...w.conts.values()].find((q) => q.k === 'stash'); if (!c) { const h = w.m.hideout.stash; c = w.addCont('stash', h.x, h.y, h.z, 0, 24, CRIME); } a.open = c.id; break; }
    case 'bench': case 'shop': case 'trade': case 'armory': case 'board': case 'desk': case 'pc': case 'text': if (k === 'pc' && (w.deps.get(id)?.p ?? 0) < 0.4) { w.toast(a, 'Datorn saknar ström', 'bad'); break; } a.open = 0; w.emit({ e: 'ui', to: a.id, k: k === 'desk' ? 'board' : k, id, key: b?.key ?? '' }); break;
    case 'dep': { const d = w.deps.get(id); if (d) toggleDoor(w, d, !d.on); break; }
    case 'toggle': { const d = w.deps.get(id); if (d) { d.on = !d.on; w.mark('D', d.id); w.snd('switch', d.x, d.y, d.z, 8); } break; }
    case 'bed': a.bed = id; w.toast(a, 'Du vaknar här nästa gång', 'good'); break;
    case 'sow': case 'harvest': case 'feed': case 'clone': plantAct(w, a, k, id); break;
    case 'seize': { const d = w.deps.get(id); if (d) seize(w, a, d); break; }
    case 'hgrab': case 'hpick': case 'hdrill': heistDone(w, a, id, k); break;
    case 'call': callExtract(w, a, id); break; case 'load': depositExtract(w, a, id); break;
    case 'evid': depositEvidence(w, a); break; case 'job': callDone(w, a, id); break;
    case 'fuel': if (w.pay(a, 120)) { w.giveOrDrop(a, 'fuel', 10); w.snd('pour', p.x, p.y, p.z, 10); } break;
    case 'soda': if (a.team === COP ? w.budget >= 40 && ((w.budget -= 40), true) : w.pay(a, 40)) { w.giveOrDrop(a, 'energy', 1); w.snd('vend', p.x, p.y, p.z, 12); } break;
    case 'beer': if (a.team === COP) { w.toast(a, 'Inte i tjänsten!', 'bad'); break; } if (w.pay(a, 60)) { a.hp = Math.min(100, a.hp + 8); w.emit({ e: 'drunk', to: a.id }); w.snd('can', p.x, p.y, p.z, 8); } break;
  }
}
function plantAct(w: World, a: Actor, k: string, id: number): void {
  const d = w.deps.get(Math.floor(id / 4)), i = id % 4; if (!d?.pl) return; const p = d.pl[i];
  if (k === 'sow' && !p) { const h = held(a); let s = h?.k === 'seed' ? a.sel : -1; if (s < 0) s = a.inv.findIndex((q) => q?.k === 'seed'); const q = a.inv[s]; if (!q) return; d.pl[i] = { g: q.m ?? w.gene(), gr: 0, w: 0.5, hp: 1, x: false, f: 0 }; q.n--; if (q.n <= 0) a.inv[s] = null; w.snd('plant', d.x, d.y, d.z, 10); }
  else if (k === 'harvest' && p && p.gr >= 1) { w.giveOrDrop(a, 'bud', plantYield(p)); if (w.rng.chance(0.75)) w.giveOrDrop(a, 'seed', w.rng.int(1, 2), undefined, p.g); d.pl[i] = null; w.snd('harvest', d.x, d.y + 0.5, d.z, 14); w.fx('leaves', d.x, d.y + 0.9, d.z, 30); }
  else if (k === 'feed' && p) { if (take(a.inv, 'soil', 1)) { p.f = 200; w.snd('plant', d.x, d.y, d.z, 10); } } else if (k === 'clone' && p && p.gr > 0.5) { w.giveOrDrop(a, 'seed', 2, undefined, p.g); p.gr = 0.3; (p as { cut?: boolean }).cut = true; w.snd('harvest', d.x, d.y + 0.5, d.z, 14); } w.mark('D', d.id);
}

// ---------- Kommandon ----------
interface Store { s: Slot[]; ok: (i: number, k: string) => boolean; pos: { x: number; y: number; z: number }; id: number; c?: Cont; d?: DepS }
const DEP_OK: Record<string, string[]> = { rig: ['gpu'], gen: ['fuel'], still: ['potato', 'sugar', 'moon'], dryer: ['bud', 'weed'], packer: ['weed', 'pack'], trap: ['a12'], cupboard: ['wood', 'stone', 'metal', 'tech'] };
export function store(w: World, a: Actor, id = a.open): Store | null {
  if (!id) return null; const c = w.conts.get(id); if (c) { if (Math.hypot(c.x - a.mv.x, c.z - a.mv.z) > 4.4) return null; const car = c.ref ? w.cars.get(c.ref) : null; if (car && Math.abs(carSpeed(car)) > 2) return null; return { s: c.s, ok: () => true, pos: c, id, c }; } const d = w.deps.get(id); if (d?.s && d.team === a.team) { if (Math.hypot(d.x - a.mv.x, d.z - a.mv.z) > 4.2) return null; const l = DEP_OK[d.k]; return { s: d.s, ok: (_, k) => !l || l.includes(k), pos: d, id, d }; } return null;
}
const own = (a: Actor) => (i: number, k: string) => fits(i, k, hasBag(a));
export function command(w: World, a: Actor, c: string, v: unknown[]): void {
  const n = (i: number, d = 0) => { const q = Number(v[i]); return Number.isFinite(q) ? q : d; }; const s = (i: number) => String(v[i] ?? ''); const ok = a.st === OK;
  switch (c) {
    case 'sel': { const i = n(0, -1); if (i === a.sel || i < -1 || i >= BELT) break; a.sel = i; a.rel = 0; a.ads = 0; a.swing = 0; a.draw = GUNS[heldK(a)]?.draw ?? 0.22; if (a.act?.k === 'heal') a.act = null; break; }
    case 'use': startUse(w, a, s(0), n(1, -1)); break; case 'unuse': stopUse(a); break;
    case 'close': a.open = 0; break;
    case 'mv': { if (!ok) break; const [A, i, B, j, m] = [n(0), n(1), n(2), n(3), n(4)]; const S = A || B ? store(w, a) : null; const f = A ? S : { s: a.inv, ok: own(a) }, t = B ? S : { s: a.inv, ok: own(a) }; if (!f || !t) break; if (!B && j >= XTRA && !hasBag(a)) break; if (!A && i === S_BAG && a.inv.slice(XTRA).some((q) => q)) { w.toast(a, 'Töm väskan först', 'bad'); break; } if (moveSlot(f.s, i, t.s, j, Math.floor(m), f.ok, t.ok)) touch(w, a, S); break; }
    case 'quick': { if (!ok) break; const S = store(w, a), i = n(1); if (n(0)) { if (S) { const it = S.s[i]; if (!it) break; const left = give(a, it.k, it.n, it.d, it.m); if (left) it.n = left; else S.s[i] = null; if (left) w.toast(a, 'Ryggsäcken är full', 'bad'); touch(w, a, S); } } else { const it = a.inv[i]; if (!it) break; if (i === S_BAG && a.inv.slice(XTRA).some((q) => q)) break; if (S) { if (S.ok(0, it.k) && quick(a.inv, i, S.s)) touch(w, a, S); } else { const ws = it.k.startsWith('vest') ? 30 : it.k === 'mask' ? 31 : it.k === 'bag' ? 32 : -1; if (ws >= 0 && i !== ws) { const o = a.inv[ws] ?? null; a.inv[ws] = it; a.inv[i] = o; } else if (i < BELT || i >= 30) quick(a.inv, i, a.inv, range(6, 30)); else quick(a.inv, i, a.inv, range(0, 6)); } } break; }
    case 'all': { const S = store(w, a); if (!ok || !S) break; S.s.forEach((it, i) => { if (!it) return; const left = give(a, it.k, it.n, it.d, it.m); if (left) it.n = left; else S.s[i] = null; }); touch(w, a, S); break; }
    case 'dump': { const S = store(w, a); if (!ok || !S) break; for (let i = 6; i < INV; i++) { const it = a.inv[i]; if (!it || i === 30 || i === 31 || i === 32) continue; if (!S.ok(0, it.k)) continue; if (!S.s.some((q) => q?.k === it.k) && S.c?.k !== 'trunk' && n(0) !== 1) continue; quick(a.inv, i, S.s); } touch(w, a, S); break; }
    case 'drop': { if (!ok) break; const i = n(0), it = a.inv[i]; if (!it) break; if (i === S_BAG && a.inv.slice(XTRA).some((q) => q)) break; const m = n(1) > 0 ? Math.min(it.n, Math.floor(n(1))) : it.n; it.n -= m; if (it.n <= 0) a.inv[i] = null; w.dropBag([mk(it.k, m, it.d, it.m)], a.mv.x + fwdX(a.yaw) * 0.8, a.mv.y, a.mv.z + fwdZ(a.yaw) * 0.8, a.team, it.k === 'evid'); w.snd('drop', a.mv.x, a.mv.y, a.mv.z, 10); break; }
    case 'craft': w.craft(a, n(0), n(1, 1)); break; case 'uncraft': w.cancelCraft(a, n(0)); break;
    case 'place': placePiece(w, a, s(0) as PieceKind, n(1), n(2), n(3), n(4)); break; case 'up': upgradePiece(w, a, n(0), n(1)); break; case 'fix': repair(w, a, n(0)); break; case 'raze': demolish(w, a, n(0)); break;
    case 'dep': placeDep(w, a, n(0), n(1), n(2), n(3), n(4)); break; case 'wire': cmdWire(w, a, n(0), n(1)); break;
    case 'text': { const d = w.deps.get(n(0)); if (d && d.team === a.team && DEPLOY[d.k]!.use === 'text' && dist2(d.x, d.z, a.mv.x, a.mv.z) < 5) { d.txt = s(1).replace(/[^\p{L}\p{N} !?.,&+*#-]/gu, '').slice(0, 14); w.mark('D', d.id); } break; }
    case 'buy': buy(w, a, s(0), n(1), n(2, 1)); break; case 'sell': sellGoods(w, a, s(0), n(1)); break; case 'coin': buyCoins(w, a, s(0), n(1)); break; case 'bribe': bribe(w, a); break;
    case 'arm': armoryBuy(w, a, n(0)); break; case 'warrant': requestWarrant(w, a, n(0)); break;
    case 'exit': if (a.car && ok) w.leaveCar(a); break; case 'seat': { const c2 = w.cars.get(a.car); if (c2) { const j = n(0); if (j >= 0 && j < c2.seats.length && !c2.seats[j]) { c2.seats[a.seat] = 0; if (a.seat === 0) c2.engine = false; c2.seats[j] = a.id; a.seat = j; if (j === 0) { c2.engine = true; } w.mark('V', c2.id); } } break; }
    case 'siren': { const c2 = w.cars.get(a.car); if (c2 && CARS[c2.k]!.cop && a.seat === 0) { c2.siren = !c2.siren; w.mark('V', c2.id); } break; } case 'lights': { const c2 = w.cars.get(a.car); if (c2 && a.seat === 0) { c2.lights = !c2.lights; w.mark('V', c2.id); } else a.lamp = !a.lamp; break; }
    case 'hands': if (ok && !a.car) { a.hands = !a.hands; a.rel = 0; a.act = null; } break; case 'emote': if (ok && !a.car && a.mv.gr) { a.emote = clamp(n(0), 0, 12); a.emT = 8; } break;
    case 'giveup': if (a.st === DOWN) w.kill(a, w.actors.get(a.lastHit) ?? null, 'bleed'); break;
    case 'ping': { const x = n(0), y = n(1), z = n(2); w.emit({ e: 'ping', tm: a.team, x, y, z, k: 'mate', a: a.id }); break; }
    case 'jam': if (ok && count(a.inv, 'radio')) { take(a.inv, 'radio', 1); w.jam.push({ x: a.mv.x, z: a.mv.z, t: w.t + 45 }); w.toast(a, 'Larmen här är tysta i 45 sekunder', 'crime'); w.snd('jam', a.mv.x, a.mv.y + 1, a.mv.z, 15); } break;
  }
}
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
function touch(w: World, a: Actor, S: Store | null): void { w.emit({ e: '_inv', id: a.id }); if (S?.d) w.mark('D', S.d.id); if (S?.c) { w.mark('C', S.c.id); if (S.c.k === 'bag' && nItems(S.c.s) === 0) w.dropCont(S.c.id); } w.snd('cloth', a.mv.x, a.mv.y + 1, a.mv.z, 5); }
function buy(w: World, a: Actor, shop: string, i: number, n: number): void { const S = SHOPS[shop], r = S?.sells[i]; if (!r || a.st !== OK || a.team !== CRIME) return; if (!nearShop(w, a, shop)) return; n = clamp(Math.floor(n), 1, 10); const vi = w.m.villages.findIndex((v) => v.key === shop), rep = vi >= 0 ? w.villages[vi]!.rep : 0; const pr = Math.round(r[2] * (1 - Math.min(0.15, rep * 0.015))) * n; if (!w.pay(a, pr)) return; const g = GUNS[r[0]]; const left = give(a, r[0], r[1] * n, g ? Math.ceil(g.mag / 2) : r[0] === 'vest1' ? 50 : r[0] === 'vest2' ? 100 : r[0] === 'can' ? 0 : undefined, r[0] === 'seed' ? w.gene(0.36) : undefined); if (left) w.dropBag([mk(r[0], left)], a.mv.x, a.mv.y, a.mv.z, a.team); w.snd('cash', a.mv.x, a.mv.y + 1, a.mv.z, 12); w.toast(a, `Köpte ${ITEMS[r[0]]!.n.toLowerCase()} för ${kr(pr)}`, 'money'); }
export function nearShop(w: World, a: Actor, shop: string): boolean { for (const b of w.actors.values()) if ((b.kind === 'buyer' || b.kind === 'dealer') && (b.key === shop || b.key === 'handel-' + shop) && dist2(b.mv.x, b.mv.z, a.mv.x, a.mv.z) < 5.5) return true; return false; }
function bribe(w: World, a: Actor): void { if (!nearShop(w, a, 'skrot')) return; const b = w.bases.filter((q) => q.state !== 'raid' && q.ev > 0).sort((p, q) => q.ev - p.ev)[0]; if (!b) { w.toast(a, 'Polisen har inga bevis att sopa undan', 'info'); return; } if (!w.pay(a, 6000)) return; b.ev = Math.max(0, b.ev - 30); if (b.ev < 60 && b.state === 'ready') b.state = 'none'; w.toast(a, 'Kontakten har "tappat bort" en pärm på stationen', 'crime'); }
export { DEAD, addTo, boxShape, F_MOVE, ARMORY, type Car };
