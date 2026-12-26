/**
 * Drönaren: flygsteget, batteriet, signalen, hemflygningen, krascherna och det kameran ser.
 * stepDron och stepPilot körs likadant på servern och i klientens förutsägelse.
 */
import { clamp, damp, dirFrom, dist2, fwdX, fwdZ, wrapAngle, yawTo } from '../math.ts';
import { F_MOVE, F_SIGHT, type CollisionWorld } from '../world/collide.ts';
import { WATER_Y } from '../world/map.ts';
import { B_AIM, B_CROUCH, B_DRON, B_JUMP, B_SPRINT, MOD0, stepMove, TICK, type Input, type MoveState } from './move.ts';
import { CIV, COP, CRIME, DOWN, OK, type Actor, type Dron, type DronKropp, type DepS } from './types.ts';
import { count, held, mk, take } from './inv.ts';
import { addEv, HEAT, inBase } from './police.ts';
import { vapenSyns } from './hus.ts';
import type { World } from './world.ts';

/** Drönarens radie, räckvidd i meter, flygtid i sekunder på fullt batteri och hur mycket den tål. */
export const DRON_R = 0.28, DRON_RACK = 170, DRON_TID = 150, DRON_HP = 22;
/** Marschfart, full fart, stigfart och högsta höjd över marken. */
export const DRON_V = 9, DRON_VMAX = 14, DRON_VY = 5.2, DRON_TAK = 45;
/** Så långt ser kameran i dagsljus, med lampan på, genom tak med värmebilden, och förbi en kylare som är igång. */
export const DRON_SYN = 45, DRON_LAMP = 32, DRON_VARM = 60, DRON_KYLD = 22;
/** Kamerans synfält (cosinus) och störsändarens räckvidd. */
const KON = 0.8, STOR_R = 40;
/** Så länge ligger en landad drönare kvar. */
const LIGGER = 240;
const N = { x: 0, z: 0 }, D = { x: 0, y: 0, z: 0 };

/** Ett steg i luften. mx, mz och upp är −1…1. Returnerar farten i en smäll mot något hårt, annars 0. */
export function stepDron(d: DronKropp, mx: number, mz: number, upp: number, yaw: number, pitch: number, fart: number, col: CollisionWorld, dt = TICK): number {
  const l = Math.sqrt(mx * mx + mz * mz); if (l > 1) { mx /= l; mz /= l; } const fx = fwdX(yaw), fz = fwdZ(yaw); d.yaw = yaw; d.pitch = pitch;
  d.vx = damp(d.vx, (fx * mz - fz * mx) * fart, 2.6, dt); d.vz = damp(d.vz, (fz * mz + fx * mx) * fart, 2.6, dt); d.vy = damp(d.vy, clamp(upp, -1, 1) * DRON_VY, 3.4, dt);
  const v = Math.sqrt(d.vx * d.vx + d.vy * d.vy + d.vz * d.vz), n = Math.max(1, Math.ceil((v * dt) / 0.2)), s = dt / n; let hit = 0;
  for (let k = 0; k < n; k++) {
    d.x += d.vx * s; d.z += d.vz * s; if (col.pushOut(d, DRON_R, d.y + 0.02, d.y + 0.14, N)) { const q = Math.sqrt(N.x * N.x + N.z * N.z); if (q > 0.01) { const nx = N.x / q, nz = N.z / q, m = d.vx * nx + d.vz * nz; if (m < 0) { hit = Math.max(hit, -m); d.vx -= nx * m * 1.25; d.vz -= nz * m * 1.25; } } }
    d.y += d.vy * s; const g = Math.max(col.ground(d.x, d.z, DRON_R * 0.8, d.y + 0.12).y, WATER_Y + 0.35) + 0.2; if (d.y < g) { if (d.vy < 0) { hit = Math.max(hit, -d.vy * 0.7); d.vy = 0; } d.y = g; } else if (d.vy > 0) { const c = col.ceiling(d.x, d.z, DRON_R * 0.8, d.y - 0.02) - 0.18; if (d.y > c) { hit = Math.max(hit, d.vy * 0.7); d.y = c; d.vy = 0; } }
  }
  d.x = clamp(d.x, -292, 292); d.z = clamp(d.z, -288, 286); const top = Math.max(WATER_Y, col.height(d.x, d.z)) + DRON_TAK; if (d.y > top) d.vy = Math.min(d.vy, (top - d.y) * 2.5); return hit;
}
/** Spelarens knappar översatta till ett steg. Knappar från innan man såg genom kameran betyder ingenting: då står den still i luften. */
export function styrDron(d: DronKropp, i: Input, col: CollisionWorld): number { if (!(i.b & B_DRON)) return stepDron(d, 0, 0, 0, d.yaw, d.pitch, 0, col); return stepDron(d, clamp(i.mx, -1, 1), clamp(i.mz, -1, 1), (i.b & B_JUMP ? 1 : 0) - (i.b & B_CROUCH ? 1 : 0), wrapAngle(+i.yaw || 0), clamp(+i.pitch || 0, -1.5, 0.7), i.b & B_SPRINT ? DRON_VMAX : DRON_V, col); }
const STILL: Input = { s: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ay: 0, ap: 0, b: 0, rt: 0 }, FRUSEN = { ...MOD0, frozen: true };
/** Den som flyger står kvar där den står, på huk om den hukade sig innan. */
export function stepPilot(m: MoveState, yaw: number, col: CollisionWorld): void { STILL.yaw = yaw; STILL.b = m.cr > 0.5 ? B_CROUCH : 0; stepMove(m, STILL, col, FRUSEN); }

// ---------- Start och landning ----------
const laddning = (d: number | undefined) => d ?? 100;
export const stord = (w: World, x: number, z: number): boolean => w.jam.some((j) => j.t > w.t && dist2(j.x, j.z, x, z) < STOR_R);
/** Slår på störsändaren: larm i närheten blir tysta och drönare tappar signalen. Den räcker till en gång. */
export function jamma(w: World, a: Actor): void { if (a.st !== OK || !count(a.inv, 'radio')) return; take(a.inv, 'radio', 1); w.jam.push({ x: a.mv.x, z: a.mv.z, t: w.t + 45 }); w.toast(a, 'Störsändaren är på i 45 sekunder. Larmen är tysta och drönare faller ner.', 'crime'); w.snd('jam', a.mv.x, a.mv.y + 1, a.mv.z, 15); }
/** Kastar upp drönaren man håller i handen. Den tas ur bältet och kommer tillbaka till samma plats. */
export function startaDron(w: World, a: Actor): Dron | null {
  const it = held(a), m = a.mv; if (!it || it.k !== 'drone' || a.car || a.dr || a.sits || m.sw || m.lad > 0) return null; if (m.tn) { w.toast(a, 'Ingen signal här nere', 'bad'); return null; }
  if (laddning(it.d) < 15) { w.toast(a, 'Batteriet är nästan tomt. Det laddas medan du bär drönaren.', 'bad'); return null; }
  let x = m.x + fwdX(a.yaw) * 0.95, z = m.z + fwdZ(a.yaw) * 0.95, y = m.y + 1.35; const e = w.eye(a), P = { x, z }; if (!w.col.los(e.x, e.y, e.z, x, y, z, F_MOVE) || w.col.pushOut(P, DRON_R, y, y + 0.14, N)) { x = m.x; z = m.z; y = m.y + 2.15; }
  if (w.col.ceiling(x, z, 0.35, m.y + 1.1) < m.y + 4.5) { w.toast(a, 'För lågt i tak. Gå ut och starta drönaren där.', 'bad'); return null; } if (stord(w, x, z)) { w.toast(a, 'Något stör signalen här', 'bad'); return null; }
  const d: Dron = { id: w.id(), own: a.id, team: a.team, slot: a.sel, x, y, z, vx: 0, vy: 3, vz: 0, yaw: a.yaw, pitch: -0.25, hp: DRON_HP, bat: laddning(it.d), lamp: false, varm: false, st: 0, sig: 1, t: 0, hx: m.x + fwdX(a.yaw) * 0.95, hy: m.y, hz: m.z + fwdZ(a.yaw) * 0.95, mal: null, hinder: 0, pingT: -9, varn: [], fynd: [], ev: -1, hist: [] };
  if (!w.col.los(e.x, e.y, e.z, d.hx, e.y, d.hz, F_MOVE)) { d.hx = m.x; d.hz = m.z; } a.inv[a.sel] = null; a.dr = d.id; a.act = null; a.ads = 0; a.rel = 0; a.emote = 0; a.emT = 0; w.dron.set(d.id, d); w.snd('dron_start', x, y, z, 45); w.mark('A', a.id); return d;
}
/** Släpper kontrollen: drönaren flyger hem själv, eller går ner där den är. */
export function slappDron(w: World, a: Actor, ner = false): void { const d = a.dr ? w.dron.get(a.dr) : undefined; a.dr = 0; w.mark('A', a.id); if (d && d.st === 0) { d.st = ner ? 2 : 1; d.t = 0; d.varm = false; d.mal = null; d.fynd = []; d.ev = -1; } }
function hemma(w: World, a: Actor, d: Dron): void { w.dron.delete(d.id); if (a.dr === d.id) a.dr = 0; const b = Math.round(d.bat); if (!a.inv[d.slot]) a.inv[d.slot] = mk('drone', 1, b); else w.giveOrDrop(a, 'drone', 1, b); w.snd('dron_hem', d.x, d.y, d.z, 25); w.toast(a, 'Drönaren är tillbaka. Den laddas medan du bär den.', 'info'); }
/** Tar upp en drönare som står på marken. Vem som helst får ta den. */
export function taDron(w: World, a: Actor, id: number): void { const d = w.dron.get(id); if (!d || d.st !== 3) return; w.dron.delete(id); w.giveOrDrop(a, 'drone', 1, Math.round(d.bat)); w.snd('equip', d.x, d.y, d.z, 12); const o = w.actors.get(d.own); if (o && o !== a && o.team !== a.team) { w.toast(o, 'Någon tog din drönare!', 'bad'); w.toast(a, d.team === COP ? 'Du har tagit polisens drönare' : 'Du har tagit de kriminellas drönare', 'good'); } }

/** Skada på en drönare i luften eller på marken. */
export function hurtDron(w: World, d: Dron, dmg: number, by: Actor | null, how: string): void {
  if (d.st === 4 || dmg <= 0 || (by && by.team === d.team && by.id !== d.own)) return; d.hp -= dmg; w.fx('sparks', d.x, d.y, d.z, 70); if (by) w.emit({ e: 'hit', to: by.id, d: Math.round(dmg), k: d.hp <= 0 }); if (d.hp > 0) return;
  const a = w.actors.get(d.own); if (a?.dr === d.id) a.dr = 0; d.st = 4; d.t = 0; d.lamp = d.varm = false; d.fynd = []; w.snd('dron_dod', d.x, d.y, d.z, 90); if (a) { w.mark('A', a.id); w.toast(a, by ? 'Drönaren blev nedskjuten!' : 'Drönaren kraschade!', 'bad'); }
  if (by && by.team !== d.team) { w.emit({ e: 'feed', a: by.name, at: by.team, b: d.team === COP ? 'Polisens drönare' : 'De kriminellas drönare', bt: d.team, how, k: 'down' }); if (by.team === CRIME || by.team === COP) { w.score(by.team, 2, 'Sköt ner en drönare'); w.stat(by, 'dronare'); } }
}
/** Vraket: elektronik och lite metall till den som hinner först. */
function vrak(w: World, d: Dron): void { w.dron.delete(d.id); if (d.y < WATER_Y + 0.6) { w.snd('splash', d.x, WATER_Y, d.z, 40); w.fx('water', d.x, WATER_Y, d.z, 60); return; } w.fx('sparks', d.x, d.y + 0.1, d.z, 90); w.fx('smokebig', d.x, d.y + 0.2, d.z, 120); w.snd('crash', d.x, d.y, d.z, 55, 0.5); w.dropBag([mk('tech', 3), mk('metal', 12)], d.x, d.y, d.z, CIV); }

// ---------- Autopilot ----------
/** Högsta punkten rakt under en plats, tak och allt. */
const topp = (w: World, x: number, z: number) => Math.max(WATER_Y, w.col.ground(x, z, 0.6, 1e3).y);
/** Flyger mot en punkt. Är målet långt bort håller den sig ovanför taken på vägen dit. */
function mot(w: World, d: Dron, tx: number, ty: number, tz: number, marsch: number, dt: number, blick?: { x: number; y: number; z: number }): number {
  const dx = tx - d.x, dz = tz - d.z, h = Math.sqrt(dx * dx + dz * dz), ux = h > 0.01 ? dx / h : 0, uz = h > 0.01 ? dz / h : 0; let Y = ty, k = clamp(h / 5, 0, 1);
  if (h > 3) { let t = topp(w, d.x, d.z); for (const q of [4, 9, 15]) if (q < h + 2) t = Math.max(t, topp(w, d.x + ux * q, d.z + uz * q)); Y = Math.max(ty, t + marsch); if (w.tick % 5 === d.id % 5 && w.col.raycast(d.x, d.y, d.z, ux, 0, uz, Math.min(8, h), F_MOVE)) d.hinder = w.t + 0.7; if (d.hinder > w.t) { k = 0; Y = d.y + 5; } else if (d.y < Y - 2.5) k *= 0.35; }
  const want = blick ? yawTo(d.x, d.z, blick.x, blick.z) : h > 1.5 ? yawTo(d.x, d.z, tx, tz) : d.yaw, yaw = wrapAngle(d.yaw + clamp(wrapAngle(want - d.yaw), -2.6 * dt, 2.6 * dt)), pp = blick ? clamp(Math.atan2(blick.y - d.y, Math.max(0.5, dist2(d.x, d.z, blick.x, blick.z))), -1.45, 0.3) : -0.3, fx = fwdX(yaw), fz = fwdZ(yaw);
  stepDron(d, (fx * uz - fz * ux) * k, (fx * ux + fz * uz) * k, clamp((Y - d.y) * 0.9, -1, 1), yaw, damp(d.pitch, pp, 3, dt), h > 25 ? DRON_VMAX : DRON_V, w.col, dt); return h;
}
function hem(w: World, d: Dron, a: Actor | undefined, dt: number): void {
  const p = a && a.st === OK && !a.mv.tn ? a.mv : null, fri = p && w.col.ceiling(p.x, p.z, 0.4, p.y + 1.85, a!.car) > 1e8, tx = fri ? p.x : d.hx, tz = fri ? p.z : d.hz, ty = (fri ? p.y + 1.55 : d.hy + 0.25); const h = mot(w, d, tx, dist2(d.x, d.z, tx, tz) > 2.6 ? ty + 5 : ty, tz, 5, dt);
  if (p && Math.sqrt((p.x - d.x) ** 2 + (p.z - d.z) ** 2) < (a!.car ? 2.8 : 1.6) && Math.abs(p.y + 1.4 - d.y) < 1.5) { hemma(w, a!, d); return; } if ((!fri && h < 1 && d.y < d.hy + 1) || d.t > 100) { d.st = 2; d.t = 0; if (a) w.toast(a, 'Drönaren står där du startade den', 'info'); }
}

// ---------- Kameran ----------
const synlig = (q: DepS) => (q.pl && q.pl.some((p) => p)) || q.k === 'rig' || q.k === 'still' || vapenSyns(q) || (q.k === 'growlamp' && q.p > 0);
const varmt = (q: DepS) => (HEAT.has(q.k) && (q.k === 'dryer' || q.p > 0)) || (q.k === 'kamin' && q.p > 0);
/** En kylare som är igång intill gör att värmen inte syns uppifrån. */
export const kyld = (w: World, q: DepS): boolean => { for (const c of w.deps.values()) if (c.k === 'ac' && c.p > 0 && c.team === q.team && Math.abs(c.y - q.y) < 3 && dist2(c.x, c.z, q.x, q.z) < 6) return true; return false; };
/** Ser kameran punkten? Returnerar avståndet, annars 0. */
function ser(w: World, d: Dron, x: number, y: number, z: number, max: number, genom = false, ig = 0): number {
  const dx = x - d.x, dy = y - d.y, dz = z - d.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > max || l < 0.1 || (dx * D.x + dy * D.y + dz * D.z) / l < KON) return 0; if (genom) return l; if (w.smokes.length && w.smokeBetween(d.x, d.y, d.z, x, y, z)) return 0; return w.col.los(d.x, d.y - 0.1, d.z, x, y, z, F_SIGHT, ig) ? l : 0;
}
/** Polisens kamera pekar bara ut den som ser misstänkt ut. Den som går i folkmassan utan mask eller vapen är vem som helst. */
const misstankt = (w: World, p: Actor): boolean => p.wanted > 0 || p.mask || w.armed(p) || w.bases.some((b) => b.ev >= 8 && dist2(b.x, b.z, p.mv.x, p.mv.z) < b.r + 6);
/** Fem gånger i sekunden: vad kameran ser, och vad det betyder. */
function spana(w: World, d: Dron): void {
  dirFrom(d.yaw, d.pitch, D); const dag = w.sun() > 0.1; d.fynd = []; d.ev = -1;
  if (d.team === COP) for (const b of w.bases) {
    if (dist2(b.x, b.z, d.x, d.z) > DRON_VARM + b.r) continue; let syn = 0, varm = 0;
    for (const q of w.deps.values()) {
      if (!inBase(b, q)) continue; if (d.varm && HEAT.has(q.k) && varmt(q)) { if (ser(w, d, q.x, q.y + 0.4, q.z, kyld(w, q) ? DRON_KYLD : DRON_VARM, true)) { varm++; if (d.fynd.length < 24) d.fynd.push([q.id, 1]); } continue; }
      if (!synlig(q)) continue; const y = q.y + (q.k === 'growlamp' ? -0.15 : q.k === 'vapen' ? 0 : 0.6); if (ser(w, d, q.x, y, q.z, dag || (q.k === 'growlamp' && q.p > 0) ? DRON_SYN : d.lamp ? DRON_LAMP : 0, false, q.id)) { syn++; if (d.fynd.length < 24) d.fynd.push([q.id, 0]); }
    }
    if (!syn && !varm) continue; /* en dryg halv minut i luften för allt kameran kan ge: tid nog att gå ut och skjuta ner den */ w.matt(w.actors.get(d.own), 'drbevis', addEv(w, b, syn ? 0.26 : 0.2, 'drönare')); d.ev = Math.max(d.ev, Math.round(b.ev)); d.full = (b.src['drönare'] ?? 0) >= 39.9;
  }
  for (const p of w.players(d.team === COP ? CRIME : COP)) {
    if ((p.st !== OK && p.st !== DOWN) || p.mv.tn || (d.team === COP && !misstankt(w, p))) continue; const y = p.car ? p.mv.y + 1.1 : p.mv.y + 1.3 - 0.5 * p.mv.cr, l = ser(w, d, p.mv.x, y, p.mv.z, dag ? 90 : d.varm ? 70 : d.lamp ? 36 : p.lamp || p.car ? 60 : 12, false, p.car); if (!l || (w.smalter(p) && p.seenT > 2 && l > 9)) continue;
    d.fynd.push([p.id, 2]); if (d.team === COP && p.wanted > 0) { p.hunt += Math.min(0.2, p.seenT); p.seenT = 0; } if ((d.team === CRIME || p.wanted > 0) && w.t - d.pingT > 2.5) { d.pingT = w.t; w.emit({ e: 'ping', tm: d.team, x: p.mv.x, y: p.mv.y + 1, z: p.mv.z, k: 'enemy', a: d.own }); }
  }
}
/** Det som lyser varmt i värmebilden: [x, y, z, styrka]. */
export function hetaPunkter(w: World, d: Dron): number[][] {
  const o: number[][] = [], r = (n: number) => Math.round(n * 10) / 10; if (!d.varm) return o; dirFrom(d.yaw, d.pitch, D);
  for (const q of w.deps.values()) { if (!varmt(q) || dist2(q.x, q.z, d.x, d.z) > DRON_VARM) continue; const l = Math.hypot(q.x - d.x, q.y - d.y, q.z - d.z); if (l > (kyld(w, q) ? DRON_KYLD : DRON_VARM) || (l > 6 && ((q.x - d.x) * D.x + (q.y - d.y) * D.y + (q.z - d.z) * D.z) / l < 0.3)) continue; o.push([r(q.x), r(q.y + (q.k === 'growlamp' ? -0.1 : 0.5)), r(q.z), q.k === 'dryer' ? 0.5 : q.k === 'growlamp' ? 0.8 : 1]); if (o.length > 47) break; } return o;
}

// ---------- Varje steg ----------
export function stepDronar(w: World, dt: number): void {
  if (!w.dron.size) return; const syn = w.tick % 6 === 5, sek = w.tick % 30 === 11;
  for (const d of [...w.dron.values()]) {
    const a = w.actors.get(d.own); d.t += dt; if (d.st < 3) { d.bat = Math.max(0, d.bat - (dt * 100 * (d.lamp ? 1.12 : 1) * (d.varm ? 1.08 : 1)) / DRON_TID); d.hist.push(w.t, d.x, d.y, d.z); if (d.hist.length > 72) d.hist.splice(0, 4); }
    if (d.st === 0) {
      const l = a ? Math.hypot(a.mv.x - d.x, a.mv.y - d.y, a.mv.z - d.z) : 1e9; d.sig = clamp((DRON_RACK - l) / 55, 0, 1);
      if (!a || a.dr !== d.id) { d.st = 1; d.t = 0; } else if (stord(w, d.x, d.z)) { slappDron(w, a, true); w.toast(a, 'Signalen är borta! Drönaren går ner där den är.', 'bad'); w.saga('drstor' + d.id, 60, d.team === COP ? CRIME : COP, 'Drönaren tappade signalen och går ner', 'good'); }
      else if (d.sig <= 0) { slappDron(w, a); w.toast(a, 'För långt bort. Drönaren flyger hem.', 'bad'); } else if (d.bat <= 4 + l * 0.06) { /* så att den hinner hela vägen */ slappDron(w, a); w.toast(a, 'Batteriet är nästan slut. Drönaren flyger hem.', 'bad'); }
      else if (d.mal) { const q = d.mal; q.t += dt; const v = q.v + q.t * 0.42, h = mot(w, d, q.x + Math.cos(v) * q.r, q.y, q.z + Math.sin(v) * q.r, 9, dt, dist2(d.x, d.z, q.x, q.z) < q.r + 26 ? { x: q.x, y: q.y - q.h, z: q.z } : undefined); void h; if (dist2(d.x, d.z, q.x, q.z) > q.r + 8) q.t = 0; }
      if (syn && d.st === 0) spana(w, d);
    } else if (d.st === 1) { if (d.bat <= 0 || stord(w, d.x, d.z)) { d.st = 2; d.t = 0; } else hem(w, d, a, dt); }
    else if (d.st === 2) { stepDron(d, 0, 0, -0.34, d.yaw, damp(d.pitch, 0, 2, dt), 0, w.col, dt); const g = w.col.ground(d.x, d.z, DRON_R * 0.8, d.y + 0.12).y; if (g < WATER_Y && d.y < WATER_Y + 0.7) { if (a) w.toast(a, 'Drönaren landade i vattnet', 'bad'); vrak(w, { ...d, y: WATER_Y }); continue; } if (d.y < g + 0.24) { d.st = 3; d.t = 0; d.y = g + 0.2; d.vx = d.vy = d.vz = 0; d.lamp = false; w.snd('dron_hem', d.x, d.y, d.z, 25); } }
    else if (d.st === 3) { d.bat = Math.max(0, d.bat); if (d.t > LIGGER && !w.actorNear(d.x, d.z, 14)) w.dron.delete(d.id); continue; }
    else { d.vy -= 15 * dt; d.vx *= 1 - 0.5 * dt; d.vz *= 1 - 0.5 * dt; d.yaw = wrapAngle(d.yaw + 11 * dt); d.pitch = damp(d.pitch, -0.9, 3, dt); d.x += d.vx * dt; d.z += d.vz * dt; w.col.pushOut(d, DRON_R, d.y, d.y + 0.14, N); d.y += d.vy * dt; const g = Math.max(WATER_Y, w.col.ground(d.x, d.z, 0.2, d.y + 0.5 - d.vy * dt).y); if (d.y <= g + 0.1 || d.t > 8) { d.y = g; vrak(w, d); } continue; }
    if (sek && d.st < 3) for (const p of w.players(d.team === COP ? CRIME : COP)) if (!p.bot && p.st === OK && !d.varn.includes(p.id) && Math.hypot(p.mv.x - d.x, p.mv.y - d.y, p.mv.z - d.z) < 52) { d.varn.push(p.id); w.toast(p, d.team === COP ? 'En polisdrönare surrar i närheten. Skjut ner den, stör den eller håll dig under tak.' : 'En drönare surrar i närheten. Någon spanar på er.', 'bad'); }
  }
}
/** Spelarens steg vid kontrollen. Falskt = den har tappat kontrollen. */
export function flygSteg(w: World, a: Actor, i: Input): boolean {
  const d = w.dron.get(a.dr!); if (!d || d.st !== 0 || a.st !== OK || a.stun > 0 || a.hands || a.car || a.mv.sw || (a.bot && !d.mal)) { slappDron(w, a); return false; } stepPilot(a.mv, a.yaw, w.col); if (a.bot) return true;
  d.varm = (i.b & B_AIM) !== 0 && (i.b & B_DRON) !== 0; const v = styrDron(d, i, w.col); if (v > 8) { w.snd('dron_small', d.x, d.y, d.z, 35); hurtDron(w, d, (v - 8) * 2.2, null, 'crash'); } return true;
}
/** Drönarens plats vid en tidigare tidpunkt, så att den som skjuter träffar det den såg. */
export function dronDa(d: Dron, t: number): { x: number; y: number; z: number } { const h = d.hist; for (let i = h.length - 4; i >= 0; i -= 4) if (h[i]! <= t) { const j = i + 4; if (j >= h.length) break; const k = clamp((t - h[i]!) / Math.max(1e-4, h[j]! - h[i]!), 0, 1), L = (q: number) => h[i + q]! + (h[j + q]! - h[i + q]!) * k; return { x: L(1), y: L(2), z: L(3) }; } return d; }
/** Laddar drönare som folk bär på. En gång i sekunden. */
export function laddaDronare(w: World): void { for (const a of w.players()) for (const s of a.inv) if (s && s.k === 'drone' && s.d !== undefined) { s.d = Math.min(100, Math.round(s.d) + 1); if (s.d >= 100) delete s.d; } }
