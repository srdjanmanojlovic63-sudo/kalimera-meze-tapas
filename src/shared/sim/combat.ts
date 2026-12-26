/** Strid: skott med lag-kompensation, närstrid, insamling med verktyg, kastvapen, sprängningar och eld. */
import { clamp, dirFrom, fwdX, fwdZ, wrapAngle } from '../math.ts';
import { ITEMS, MELEE, type GunDef } from '../data/items.ts';
import { vapen, type Vapen } from '../data/delar.ts';
import { DEPLOY } from '../data/build.ts';
import { F_GLASS, F_LOS, F_SHOT, type RayHit, type SurfaceMat } from '../world/collide.ts';
import { OWN_DOOR, OWN_LOS, OWN_PANE, OWN_ROCK, OWN_TREE } from '../world/solid.ts';
import { groundKindAt, WATER_Y } from '../world/map.ts';
import { GROUND_SOUND } from '../world/types.ts';
import { B_AIM, B_FIRE, B_RELOAD, bodyH, TICK, type Input } from './move.ts';
import { CIV, COP, CRIME, DEAD, DOWN, GUARD, JAIL, OK, type Actor, type Car, type Dron } from './types.ts';
import { count, held, heldK, take } from './inv.ts';
import type { World } from './world.ts';
import { hurtDep, hurtPiece, waterCan } from './base.ts';
import { startHeal } from './uses.ts';
import { grav } from './tunnel.ts';
import { dronDa, hurtDron, jamma, startaDron } from './dronare.ts';

export const MATS: SurfaceMat[] = ['stone', 'wood', 'metal', 'glass', 'dirt', 'grass', 'flesh', 'cloth', 'water', 'sand'];

/** Spridning i radianer – används också av klientens sikte. */
export function gunSpread(g: GunDef, ads: number, speed: number, cr: number, air: boolean, kick: number): number { const b = g.hip + (g.ads - g.hip) * ads; const mv = Math.min(1, speed / 6.5) * (0.03 - 0.017 * ads); return b * (1 - cr * 0.25) + mv + (air ? 0.05 : 0) + kick * (1 - ads * 0.35); }

const D = { x: 0, y: 0, z: 0 };
/** Var var aktören vid tiden t? */
function past(a: Actor, t: number): [number, number, number, number] { const h = a.hist; for (let i = h.length - 5; i >= 0; i -= 5) if (h[i]! <= t) { const j = i + 5; if (j >= h.length) break; const k = clamp((t - h[i]!) / Math.max(1e-4, h[j]! - h[i]!), 0, 1); return [h[i + 1]! + (h[j + 1]! - h[i + 1]!) * k, h[i + 2]! + (h[j + 2]! - h[i + 2]!) * k, h[i + 3]! + (h[j + 3]! - h[i + 3]!) * k, h[i + 4]!]; } return [a.mv.x, a.mv.y, a.mv.z, a.mv.cr]; }
function raySphere(ox: number, oy: number, oz: number, d: typeof D, x: number, y: number, z: number, r: number): number { const px = x - ox, py = y - oy, pz = z - oz, b = px * d.x + py * d.y + pz * d.z; if (b < 0) return -1; const c = px * px + py * py + pz * pz - b * b; if (c > r * r) return -1; return b - Math.sqrt(r * r - c); }
function rayCyl(ox: number, oy: number, oz: number, d: typeof D, x: number, y0: number, y1: number, z: number, r: number): number { const px = ox - x, pz = oz - z, a = d.x * d.x + d.z * d.z; if (a < 1e-8) return -1; const b = px * d.x + pz * d.z, c = px * px + pz * pz - r * r, q = b * b - a * c; if (q < 0) return -1; const t = (-b - Math.sqrt(q)) / a; if (t < 0) return -1; const y = oy + d.y * t; return y >= y0 && y <= y1 ? t : -1; }

/** Träffar strålen en kropp? t<0 = miss. */
export function rayActor(w: World, a: Actor, ox: number, oy: number, oz: number, d: typeof D, rt: number): { t: number; head: boolean } {
  let [x, y, z, cr] = past(a, rt); if (a.car) { const e = w.eye(a); x = e.x; y = e.y - 1.25; z = e.z; cr = 0; const h = raySphere(ox, oy, oz, d, x, e.y, z, 0.17); if (h >= 0) return { t: h, head: true }; return { t: rayCyl(ox, oy, oz, d, x, e.y - 0.7, e.y - 0.1, z, 0.27), head: false }; }
  if (a.st === DOWN) return { t: raySphere(ox, oy, oz, d, x, y + 0.3, z, 0.42), head: false }; if (Math.hypot(x - ox, z - oz) > 400) return { t: -1, head: false };
  const H = bodyH(cr); const hd = raySphere(ox, oy, oz, d, x + fwdX(a.yaw) * 0.04, y + H - 0.15, z + fwdZ(a.yaw) * 0.04, 0.155); const to = rayCyl(ox, oy, oz, d, x, y + H * 0.45, y + H - 0.3, z, 0.27), lg = rayCyl(ox, oy, oz, d, x, y, y + H * 0.45, z, 0.21); let t = -1, head = false; if (to >= 0) t = to; if (lg >= 0 && (t < 0 || lg < t)) t = lg; if (hd >= 0 && (t < 0 || hd < t + 0.05)) { t = hd; head = true; } return { t, head };
}

export function matAt(w: World, h: RayHit): SurfaceMat { return h.shape ? h.shape.mat : h.gang ? 'dirt' : h.y < WATER_Y ? 'water' : GROUND_SOUND[groundKindAt(w.m, h.x, h.z)]; }

function shoot(w: World, a: Actor, k: string, g: Vapen, i: Input): void {
  const e = w.eye(a), rt = clamp(i.rt || w.t, w.t - 0.4, w.t); const sp = gunSpread(g, a.ads, Math.hypot(a.mv.vx, a.mv.vz), a.mv.cr, !a.mv.gr && !a.car, a.spread); const out: number[] = []; const ig = a.car; const taken = new Map<Actor, { d: number; h: boolean; dx: number; dz: number }>();
  for (let p = 0; p < g.pellets; p++) {
    const an = w.rng.next() * 6.283, rr = Math.sqrt(w.rng.next()) * sp; dirFrom(i.ay + Math.cos(an) * rr / Math.max(0.3, Math.cos(i.ap)), i.ap + Math.sin(an) * rr, D); let ox = e.x, oy = e.y, oz = e.z, left = g.stun ? 9 : 420, gone = 0, end: RayHit | null = null; const broke = new Set<number>();
    for (let q = 0; q < 6; q++) { const h = w.col.raycast(ox, oy, oz, D.x, D.y, D.z, left, F_SHOT, ig, (s) => !broke.has(s.id)); if (h && h.shape && h.shape.f & F_GLASS) { broke.add(h.shape.id); glassHit(w, h.shape.own, 30, a); gone += h.t; left -= h.t; ox = h.x; oy = h.y; oz = h.z; continue; } end = h; break; }
    const tw = gone + (end ? end.t : left); let bt = tw, ba: Actor | null = null, bh = false;
    for (const b of w.actors.values()) { if (b === a || b.gone || b.st === DEAD || b.st === JAIL || (b.car && b.car === a.car)) continue; const h = rayActor(w, b, e.x, e.y, e.z, D, rt); if (h.t >= 0 && h.t < bt + (b.car ? 1.4 : 0) && (!b.car || h.t < bt + 1.4)) { bt = Math.min(bt, h.t); ba = b; bh = h.head; } }
    let bd: Dron | null = null; for (const b of w.dron.values()) { if (b.st === 4 || b.team === a.team) continue; const q = dronDa(b, rt), t = raySphere(e.x, e.y, e.z, D, q.x, q.y, q.z, 0.36); if (t >= 0 && t < bt) { bt = t; bd = b; } }
    const x = e.x + D.x * bt, y = e.y + D.y * bt, z = e.z + D.z * bt; const fall = g.min + (1 - g.min) * clamp(1 - (bt - g.r0) / (g.r1 - g.r0), 0, 1);
    if (bd) { hurtDron(w, bd, g.stun ? 99 : g.dmg * fall, a, k); out.push(rd(x), rd(y), rd(z), 2); }
    else if (ba) { const v = taken.get(ba) ?? { d: 0, h: false, dx: D.x, dz: D.z }; v.d += g.dmg * fall * (bh ? g.head : 1); v.h ||= bh; taken.set(ba, v); out.push(rd(x), rd(y), rd(z), 6); }
    else if (end) { const m = matAt(w, end); out.push(rd(x), rd(y), rd(z), MATS.indexOf(m)); if (end.shape && end.shape.own) hitOwn(w, end.shape.own, g.bdmg, 'bullet', a, x, y, z); } else out.push(rd(x), rd(y), rd(z), -1);
  }
  for (const [b, v] of taken) { if (g.stun) { if (b.team !== a.team || b.kind !== 'pl') { b.stun = Math.max(b.stun, g.stun); b.act = null; w.snd('zap', b.mv.x, b.mv.y + 1, b.mv.z, 25); w.emit({ e: 'hit', to: a.id, d: 4, h: false, k: false, v: b.id }); w.emit({ e: 'stun', to: b.id, t: g.stun }); if (b.npc) w.emit({ e: '_npchurt', v: b.id, by: a.id }); } } else w.hurt(b, v.d, a, k, { head: v.h, dx: v.dx, dz: v.dz }); }
  w.emit({ e: 'shot', a: a.id, g: k, x: rd(e.x), y: rd(e.y), z: rd(e.z), h: out, r: g.tyst ? 75 : g.loud * 2.2, ...(g.tyst ? { q: 1 } : g.broms ? { q: 2 } : {}), not: a.bot ? undefined : a.id }); a.noise = Math.max(a.noise, g.loud); a.spread = Math.min(0.09, a.spread + g.kick); if (!g.stun) gunfire(w, a, g.loud);
}
const rd = (v: number) => Math.round(v * 100) / 100;
function gunfire(w: World, a: Actor, loud: number): void { w.emit({ e: '_gun', id: a.id, x: a.mv.x, z: a.mv.z, l: loud }); }

/** Skada på något som har en ägare: dörr, glas, bil, byggdel, föremål. */
export function hitOwn(w: World, own: number, dmg: number, how: 'bullet' | 'melee' | 'boom' | 'ram' | 'fire', by: Actor | null, x: number, y: number, z: number, tool = ''): void {
  if (own >= OWN_TREE) return; if (own >= OWN_PANE) { w.breakPane(own - OWN_PANE); return; }
  if (own >= OWN_DOOR) { const i = own - OWN_DOOR, d = w.doors[i]!, q = w.m.doors[i]!; if (d.open) return; if (q.look === 'glass') { d.hp -= dmg * 4; } else if (q.look === 'vault') { if (how !== 'boom') return; d.hp -= dmg * 5; } else d.hp -= how === 'ram' ? 120 : how === 'boom' ? dmg * 3 : q.look === 'wood' ? dmg * 1.5 : dmg * 0.2; if (d.hp <= 0) { d.lock = false; w.setDoor(i, true); d.t = w.t + 60; d.hp = q.look === 'vault' ? 2000 : q.look === 'steel' || q.look === 'bars' ? 500 : 160; w.fx('chips', q.x, q.y + 1.2, q.z, 60, { m: q.look === 'glass' ? 3 : q.look === 'wood' ? 1 : 2 }); if (by) w.emit({ e: '_break', id: by.id, shell: q.shell, x: q.x, z: q.z }); } return; }
  const c = w.cars.get(own); if (c) { hurtCarAt(w, c, how === 'boom' ? dmg * 2.2 : how === 'bullet' ? dmg * 3 : dmg, by, y); return; }
  if (w.pieces.has(own)) hurtPiece(w, own, dmg, how, by, tool); else if (w.deps.has(own)) hurtDep(w, own, dmg, how, by);
}
function hurtCarAt(w: World, c: Car, dmg: number, by: Actor | null, y: number): void { if (y < c.y + 0.42 && dmg < 60 && w.rng.chance(0.25)) { c.flat = true; w.snd('tire', c.x, c.y, c.z, 40); w.mark('V', c.id); } w.hurtCar(c, dmg, by); }
function glassHit(w: World, own: number, dmg: number, by: Actor): void { if (own >= OWN_PANE && own < OWN_TREE) { const i = own - OWN_PANE; w.breakPane(i); w.emit({ e: '_break', id: by.id, shell: w.m.panes[i]!.shell, x: w.m.panes[i]!.x, z: w.m.panes[i]!.z }); } else hitOwn(w, own, dmg, 'bullet', by, 0, 0, 0); }

export function stepWeapon(w: World, a: Actor, i: Input): void {
  const dt = TICK; a.cool = Math.max(0, a.cool - dt); a.draw = Math.max(0, a.draw - dt); a.spread = Math.max(0, a.spread - dt * (0.055 + a.spread * 3.2)); const it = held(a), k = it?.k ?? '', g = vapen(k, it?.m); const can = a.st === OK && a.stun <= 0 && !a.hands && a.draw <= 0 && !a.act && !a.emote && a.mv.lad <= 0;
  a.ads = clamp(a.ads + (g && can && (i.b & B_AIM) !== 0 && a.rel <= 0 ? dt / g.adsT : -dt / (g?.adsT ?? 0.2)), 0, 1);
  if (a.swing > 0) { a.swing -= dt; if (a.swing <= 0) { meleeHit(w, a, i); } }
  if (!can) { if (a.st !== OK) a.rel = 0; return; } const fire = (i.b & B_FIRE) !== 0, fresh = fire && !(a.pb & B_FIRE);
  if (a.car && a.seat === 0) return;
  if (g && it) {
    if (a.rel > 0) { a.rel -= dt; if (g.shell && fresh && (it.d ?? 0) > 0) { a.rel = 0; } else if (a.rel <= 0) { a.rel = 0; const need = g.mag - (it.d ?? 0); const n = take(a.inv, g.ammo, g.shell ? Math.min(1, need) : need); it.d = (it.d ?? 0) + n; if (g.shell && it.d < g.mag && count(a.inv, g.ammo) > 0) startReload(w, a, g, k); } return; }
    if (i.b & B_RELOAD && (it.d ?? 0) < g.mag) { if (count(a.inv, g.ammo) > 0) startReload(w, a, g, k); return; }
    if (!(g.auto ? fire : fresh) || a.cool > 0) return; if ((it.d ?? 0) <= 0) { if (count(a.inv, g.ammo) > 0) startReload(w, a, g, k); else { if (fresh) { w.snd('dry', a.mv.x, a.mv.y + 1.4, a.mv.z, 6); } a.cool = 0.25; } return; }
    it.d = (it.d ?? 0) - 1; a.cool = 60 / g.rpm; shoot(w, a, k, g, i); if (a.protect > 0) a.protect = 0; return;
  }
  a.rel = 0; const cat = ITEMS[k]?.cat; if (cat === 'med') { if (fresh) startHeal(w, a, k); return; }
  if (cat === 'throw') { if (a.mv.tn) { if (fresh) w.toast(a, 'För trångt för att kasta', 'bad'); return; } if (fresh && a.cool <= 0 && it) { a.cool = 0.9; throwIt(w, a, k, i); it.n--; if (it.n <= 0) a.inv[a.sel] = null; } return; }
  if (k === 'drone') { if (fresh && a.cool <= 0) { a.cool = 0.5; startaDron(w, a); } return; }
  if (k === 'radio') { if (fresh && a.cool <= 0) { a.cool = 0.8; jamma(w, a); } return; }
  if (k === 'can') { if (fire && a.cool <= 0) { a.cool = 0.12; waterCan(w, a, it!); } return; }
  if (k === 'plan' || k === 'wire' || k === 'rortang' || k === 'scanner' || DEPLOY[k] || k === 'pickset' || k === 'drill' || k === 'cuffs') return;
  if (a.car) return; const m = MELEE[k] ?? MELEE['']!; if (fire && a.cool <= 0 && a.swing <= 0) { a.cool = m.rate; a.swing = m.rate * 0.42; a.swingK = k; w.emit({ e: 'anim', a: a.id, k: 'swing', x: a.mv.x, z: a.mv.z, r: 80, not: a.bot ? undefined : a.id }); a.noise = Math.max(a.noise, 14); }
}
function startReload(w: World, a: Actor, g: GunDef, k: string): void { a.rel = g.reload; w.emit({ e: 'anim', a: a.id, k: 'reload', d: g.reload, x: a.mv.x, z: a.mv.z, r: 60 }); w.snd('reload_' + (g.shell ? 'shell' : k), a.mv.x, a.mv.y + 1.2, a.mv.z, 14); }

/** Trä, sten och metall ur naturen med närstridsverktyg. */
export const TREE_WOOD = 260, ROCK_AMT = 260, SCRAP_AMT = 130;
const SNETT = [0, 0.12, -0.12, 0.25, -0.25, 0.38, -0.38], D2 = { x: 0, y: 0, z: 0 };
function meleeHit(w: World, a: Actor, i: Input): void {
  const k = heldK(a) === a.swingK ? a.swingK : ''; const m = MELEE[k] ?? MELEE['']!; const e = w.eye(a); dirFrom(i.ay, i.ap, D); let h = w.col.raycast(e.x, e.y, e.z, D.x, D.y, D.z, m.reach + 0.35, F_SHOT); let tw = h ? h.t : m.reach + 0.35, best: Actor | null = null, bh = false;
  for (const b of w.actors.values()) { if (b === a || b.gone || b.car || b.st === DEAD || b.st === JAIL || (a.team !== CIV && b.team === a.team)) continue; const dx = b.mv.x - a.mv.x, dz = b.mv.z - a.mv.z, d = Math.hypot(dx, dz); if (d > m.reach + 0.25 || Math.abs(b.mv.y - a.mv.y) > 1.4) continue; const an = Math.abs(wrapAngle(Math.atan2(-dx, -dz) - i.ay)); if (an > (d < 0.9 ? 1.1 : 0.55) || d - 0.3 > tw) continue; if (!best || d < tw) { best = b; tw = Math.max(0, d - 0.3); bh = Math.abs(e.y + D.y * d - (b.mv.y + bodyH(b.mv.cr) - 0.15)) < 0.22 && an < 0.22; } }
  if (best) { const back = Math.abs(wrapAngle(best.yaw - a.yaw)) < 0.9; w.hurt(best, m.dmg * (bh ? 1.35 : 1) * (k === 'knife' && back ? 2.4 : 1), a, k || 'fist', { head: bh, dx: D.x, dz: D.z }); if (m.stun) best.stun = Math.max(best.stun, m.stun); w.snd('hit_' + m.snd, best.mv.x, best.mv.y + 1.2, best.mv.z, 24); w.fx('blood', best.mv.x, best.mv.y + 1.2, best.mv.z, 40, { dx: D.x, dz: D.z }); return; }
  for (const d of w.dron.values()) if (d.st !== 4 && d.team !== a.team && Math.hypot(d.x - e.x, d.y - e.y, d.z - e.z) < m.reach + 0.5) { const t = raySphere(e.x, e.y, e.z, D, d.x, d.y, d.z, 0.55); if (t >= 0 && t < tw + 0.5) { hurtDron(w, d, m.dmg, a, k || 'fist'); w.snd('hit_metal', d.x, d.y, d.z, 26); return; } }
  if (h?.gang) { if (h.front) { grav(w, a, h, k); return; } w.snd('hit_dirt', h.x, h.y, h.z, 14); w.fx('jord', h.x, h.y, h.z, 24, { dx: h.nx, dz: h.nz }); return; } if (a.mv.tn) { w.snd('whoosh', a.mv.x, a.mv.y + 1.2, a.mv.z, 10, 1, a.bot ? undefined : a.id); return; }
  // Skrothögar är inte solida: kolla dem först
  for (const s of w.m.scraps) { const nd = w.scraps.get(s.id); if (nd && nd.left <= 0) continue; const px = e.x + D.x * Math.min(tw, 1.9), pz = e.z + D.z * Math.min(tw, 1.9); if (Math.hypot(s.x - px, s.z - pz) > 1.05 && Math.hypot(s.x - a.mv.x, s.z - a.mv.z) > 1) continue; if (Math.abs(s.y - a.mv.y) > 1.5) continue; const n = nd ?? { left: SCRAP_AMT, t: 0 }; const amt = Math.min(n.left, m.metal ? Math.round(m.metal * 0.9) + 6 : 5); n.left -= amt; w.scraps.set(s.id, n); w.giveOrDrop(a, 'metal', amt); if (w.rng.chance(0.4)) w.giveOrDrop(a, 'tech', w.rng.int(1, 2)); w.snd('hit_metal', s.x, s.y + 0.4, s.z, 30); w.fx('chips', s.x, s.y + 0.4, s.z, 40, { m: 2 }); if (n.left <= 0) { n.t = w.t + 260; } w.mark('k', s.id); return; }
  /* slår man strax bredvid ett träd eller en sten träffar man ändå, så länge inget annat är i vägen */
  if (!h?.shape && (m.wood || m.stone || m.metal)) for (const o of SNETT) { dirFrom(i.ay + o, clamp(i.ap, -0.5, 0.35), D2); const q = w.col.raycast(e.x, e.y, e.z, D2.x, D2.y, D2.z, m.reach + 0.35, F_SHOT), own = q?.shape?.own ?? 0; if (q && ((m.wood && own >= OWN_TREE && own < OWN_ROCK) || ((m.stone || m.metal) && own >= OWN_ROCK && own < OWN_LOS))) { h = q; break; } }
  if (!h) { w.snd('whoosh', a.mv.x, a.mv.y + 1.2, a.mv.z, 10, 1, a.bot ? undefined : a.id); return; } const mt = matAt(w, h), own = h.shape?.own ?? 0; const hx = h.x + h.nx * 0.05, hz = h.z + h.nz * 0.05;
  if (own >= OWN_TREE && own < OWN_ROCK && m.wood) { const id = own - OWN_TREE, n = w.trees.get(id) ?? { left: TREE_WOOD, t: 0 }; const amt = Math.min(n.left, m.wood); n.left -= amt; w.trees.set(id, n); w.giveOrDrop(a, 'wood', amt); w.snd('chop', h.x, h.y, h.z, 45); w.fx('chips', hx, h.y, hz, 45, { m: 1, dx: h.nx, dz: h.nz }); if (n.left <= 0) { n.t = w.t + 420; const s = w.sol.trees.get(id); if (s) { w.col.remove(s); w.grid.dirty(s.x, s.z, 2); } w.fx('treefall', h.shape!.x, h.y, h.shape!.z, 140, { id, yaw: a.yaw }); w.snd('treefall', h.x, h.y, h.z, 80); w.mark('t', id); } return; }
  if (own >= OWN_ROCK && own < OWN_LOS && (m.stone || m.metal)) { const id = own - OWN_ROCK, r = w.m.rocks.find((q) => q.id === id); const n = w.rocks.get(id) ?? { left: Math.round(ROCK_AMT * (r?.s ?? 1)), t: 0 }; const amt = Math.min(n.left, r?.k === 'metal' ? m.metal : m.stone); n.left -= amt; w.rocks.set(id, n); if (amt > 0) w.giveOrDrop(a, r?.k === 'metal' ? 'metal' : 'stone', amt); w.snd('mine', h.x, h.y, h.z, 45); w.fx('chips', hx, h.y, hz, 45, { m: r?.k === 'metal' ? 2 : 0, dx: h.nx, dz: h.nz }); if (n.left <= 0) { n.t = w.t + 420; const s = w.sol.rocks.get(id); if (s) { w.col.remove(s); w.grid.dirty(s.x, s.z, 3); } w.snd('rockbreak', h.x, h.y, h.z, 60); w.fx('dust', h.x, h.y, h.z, 60); w.mark('r', id); } return; }
  w.snd(k === 'ram' ? 'ram' : 'hit_' + mt, h.x, h.y, h.z, k === 'ram' ? 70 : 28); w.fx('chips', hx, h.y, hz, 40, { m: MATS.indexOf(mt), dx: h.nx, dz: h.nz }); if (own) hitOwn(w, own, k === 'ram' ? 60 : m.dmg * 0.35, k === 'ram' ? 'ram' : 'melee', a, h.x, h.y, h.z, k);
}

function throwIt(w: World, a: Actor, k: string, i: Input): void { const e = w.eye(a); dirFrom(i.ay, clamp(i.ap + 0.12, -1.5, 1.5), D); const v = k === 'charge' ? 8 : 17; w.thrown.push({ id: w.id(), k, x: e.x + D.x * 0.4, y: e.y + D.y * 0.4 - 0.1, z: e.z + D.z * 0.4, vx: D.x * v + a.mv.vx * 0.5, vy: D.y * v + 1.2, vz: D.z * v + a.mv.vz * 0.5, t: k === 'flash' ? 1.6 : k === 'smoke' ? 1.8 : k === 'charge' ? 7 : 9, own: a.id, stuck: 0, team: a.team }); w.emit({ e: 'anim', a: a.id, k: 'throw', x: a.mv.x, z: a.mv.z, r: 60 }); a.protect = 0; }
export function stepThrown(w: World, dt: number): void {
  for (let q = w.thrown.length - 1; q >= 0; q--) {
    const o = w.thrown[q]!; o.t -= dt; if (o.k === 'charge' && o.stuck && Math.floor(o.t * (o.t < 2 ? 4 : 1.5)) !== Math.floor((o.t + dt) * (o.t < 2 ? 4 : 1.5))) w.snd('beep', o.x, o.y, o.z, 30); let boom = o.t <= 0;
    if (!o.stuck) { o.vy -= 14 * dt; const l = Math.hypot(o.vx, o.vy, o.vz), s = l * dt; if (s > 1e-4) { const h = w.col.raycast(o.x, o.y, o.z, o.vx / l, o.vy / l, o.vz / l, s + 0.06, F_SHOT); if (h) { if (h.shape && h.shape.f & F_GLASS) { hitOwn(w, h.shape.own, 60, 'bullet', w.actors.get(o.own) ?? null, h.x, h.y, h.z); o.vx *= 0.7; o.vz *= 0.7; continue; } o.x = h.x + h.nx * 0.07; o.y = h.y + h.ny * 0.07; o.z = h.z + h.nz * 0.07; if (o.k === 'molotov') boom = true; else if (o.k === 'charge') { o.stuck = (h.shape && !(h.shape.f & F_LOS) && h.shape.own) || -1; o.t = 6; w.snd('stick', o.x, o.y, o.z, 20); const by = w.actors.get(o.own); if (by) w.toast(by, 'Laddning satt! Sex sekunder!', 'crime'); } else { const d = o.vx * h.nx + o.vy * h.ny + o.vz * h.nz; o.vx = (o.vx - 1.45 * d * h.nx) * 0.62; o.vy = (o.vy - 1.45 * d * h.ny) * 0.62; o.vz = (o.vz - 1.45 * d * h.nz) * 0.62; if (l > 2) w.snd('clink', o.x, o.y, o.z, 18); if (Math.hypot(o.vx, o.vy, o.vz) < 0.7 && h.ny > 0.5) o.stuck = -1; } } else { o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; } } if (o.y < WATER_Y - 1) { w.thrown.splice(q, 1); continue; } }
    if (!boom) continue; w.thrown.splice(q, 1); const by = w.actors.get(o.own) ?? null;
    if (o.k === 'flash') { w.fx('flash', o.x, o.y, o.z, 90); w.snd('flashbang', o.x, o.y, o.z, 160); for (const a of w.actors.values()) { if (a.gone || a.st !== OK) continue; const e = w.eye(a), d = Math.hypot(e.x - o.x, e.y - o.y, e.z - o.z); if (d > 17 || !w.col.los(e.x, e.y, e.z, o.x, o.y + 0.15, o.z)) continue; const f = w.facing(a, o.x, o.z, 0.1) ? 1 : 0.35; a.flash = Math.max(a.flash, 4.6 * f * (1 - d / 24)); if (f === 1 && d < 9) a.stun = Math.max(a.stun, a.bot || a.npc ? 2 : 0.25); a.spread = 0.08; w.emit({ e: 'flashed', to: a.id, t: a.flash }); } }
    else if (o.k === 'smoke') { w.smokes.push({ id: o.id, x: o.x, y: o.y, z: o.z, t: 0 }); w.snd('smoke', o.x, o.y, o.z, 40); } else if (o.k === 'molotov') { w.snd('glass', o.x, o.y, o.z, 50); w.snd('fire', o.x, o.y, o.z, 40); w.fires.push({ id: o.id, x: o.x, y: w.col.ground(o.x, o.z, 0.1, o.y + 0.4).y, z: o.z, t: 10, own: o.own, r: 2.5 }); } else explode(w, o.x, o.y, o.z, by, 1, o.stuck);
  }
  for (const s of w.smokes) s.t += dt; if (w.smokes.length && w.smokes[0]!.t > 17) w.smokes.shift();
}
export function explode(w: World, x: number, y: number, z: number, by: Actor | null, pow: number, stuck = 0): void {
  w.fx('boom', x, y, z, 320, { p: pow }); w.snd('boom', x, y, z, 380); const R = 5.2 * pow; const team = by?.team ?? 0;
  for (const a of [...w.actors.values()]) { if (a.gone || a.st === DEAD || a.st === JAIL) continue; const e = w.eye(a), d = Math.hypot(e.x - x, e.y - 0.5 - y, e.z - z); if (d > R) continue; const cover = w.col.los(e.x, e.y - 0.3, e.z, x, y + 0.25, z) ? 1 : 0.25; w.hurt(a, 150 * pow * (1 - d / R) * cover, a.team === team && by !== a ? null : by, 'charge', { dx: a.mv.x - x, dz: a.mv.z - z }); a.stun = Math.max(a.stun, 0.6 * cover); if (!a.car) { const l = Math.hypot(a.mv.x - x, a.mv.z - z) || 1; a.mv.vx += ((a.mv.x - x) / l) * 7 * cover; a.mv.vz += ((a.mv.z - z) / l) * 7 * cover; a.mv.vy = 3 * cover; a.mv.gr = false; } }
  for (const d of [...w.dron.values()]) if (Math.hypot(d.x - x, d.y - y, d.z - z) < R + 1) hurtDron(w, d, 90, null, 'charge'); if (stuck > 0) hitOwn(w, stuck, 560 * pow, 'boom', by, x, y, z); const seen = new Set<number>([stuck]);
  for (const s of w.col.query(x - 3.2, z - 3.2, x + 3.2, z + 3.2, [])) { if (!s.own || seen.has(s.own)) continue; const d = Math.max(0, Math.hypot(s.x - x, s.z - z) - Math.min(s.hx, s.hz) * 0.7); if (d > 3 || s.y0 > y + 2.6 || s.y1 < y - 1.6) continue; seen.add(s.own); if (s.f & F_LOS) { /* lösa saker kastas bort från smällen */ const i = s.own - OWN_LOS, l = Math.hypot(s.x - x, s.z - z) || 1, v = (11 * pow * (1 - d / 5)) / (1 + 7 * w.col.losa.get(i)!.m); w.falla(i, ((s.x - x) / l) * v, v * 0.65, ((s.z - z) / l) * v, null); continue; } hitOwn(w, s.own, 240 * pow * (1 - d / 3.4), 'boom', by, x, y, z); } for (const d of [...w.deps.values()]) if (!seen.has(d.id) && Math.hypot(d.x - x, d.y - y, d.z - z) < 2.8) hurtDep(w, d.id, 240 * pow, 'boom', by);
  for (const [i, q] of w.m.doors.entries()) if (Math.hypot(q.x - x, q.z - z) < 2.6 && Math.abs(q.y + 1.2 - y) < 2.5 && !seen.has(OWN_DOOR + i)) hitOwn(w, OWN_DOOR + i, 700, 'boom', by, x, y, z);
  w.emit({ e: '_boom', x, y, z, id: by?.id ?? 0 }); if (by) gunfire(w, by, 200);
}
export function stepFires(w: World, dt: number): void {
  for (let q = w.fires.length - 1; q >= 0; q--) { const f = w.fires[q]!; f.t -= dt * (1 + w.rain * 0.6); if (f.t <= 0) { w.fires.splice(q, 1); continue; } if (w.tick % 6) continue; const by = w.actors.get(f.own) ?? null; for (const a of [...w.actors.values()]) if (!a.gone && !a.car && Math.hypot(a.mv.x - f.x, a.mv.z - f.z) < f.r && Math.abs(a.mv.y - f.y) < 1.6) w.hurt(a, 3.4, by === a || !by || by.team !== a.team ? by : null, 'fire', { raw: true }); for (const p of [...w.pieces.values()]) if (p.g <= 1 && Math.hypot(p.x - f.x, p.z - f.z) < f.r + 1.2 && Math.abs(p.y - f.y) < 3) hurtPiece(w, p.id, 3, 'fire', by, ''); for (const d of [...w.deps.values()]) if (Math.hypot(d.x - f.x, d.z - f.z) < f.r + 0.3 && Math.abs(d.y - f.y) < 2) hurtDep(w, d.id, 4, 'fire', by); }
}
export { CRIME, COP, GUARD };
