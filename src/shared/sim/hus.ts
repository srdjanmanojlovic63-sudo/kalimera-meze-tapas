/** Husets finare saker: rörelsevakt, panikknapp, järnkamin och vapenvägg. */
import { itemName, ITEMS } from '../data/items.ts';
import { DEPLOY } from '../data/build.ts';
import { F_SIGHT } from '../world/collide.ts';
import { DOWN, OK, type Actor, type DepS } from './types.ts';
import { give, held, take } from './inv.ts';
import { krok } from './building.ts';
import { luckaOm, power, toggleDoor } from './base.ts';
import type { Use } from './uses.ts';
import type { World } from './world.ts';

type Add = (k: string, id: number, label: string, dur: number, x: number, y: number, z: number, r?: number, wide?: number, o?: Partial<Use>) => void;

// ---------- Rörelsevakten ----------
/** Vad vakten gör när någon kommer. Läget ligger i d.v. */
export const VAKT = ['Tänder för alla', 'Tänder för främlingar', 'Släcker för främlingar'];
/** Så långt ser den (m), och så länge håller den i sig (s). */
export const VAKT_R = 8, VAKT_T = 10;
function ser(w: World, d: DepS): boolean {
  const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), x = d.x + nx * 0.12, y = d.y + 0.16, z = d.z + nz * 0.12;
  for (const a of w.actors.values()) {
    if (a.kind !== 'pl' || a.gone || a.mv.tn || (d.v && a.team === d.team) || (a.st !== OK && a.st !== DOWN)) continue;
    const dx = a.mv.x - x, dy = a.mv.y + 1 - y, dz = a.mv.z - z, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < VAKT_R && (l < 1.2 || dx * nx + dz * nz > 0.08 * l) && w.col.los(x, y, z, a.mv.x, a.mv.y + (a.st === DOWN ? 0.35 : 1.1), a.mv.z, F_SIGHT)) return true;
  }
  return false;
}
/** Några gånger i sekunden. dt = tiden sedan sist. Strömmen räknas om direkt när någon vakt slår om. */
export function vakter(w: World, dt: number): void {
  let om = false; for (const d of w.deps.values()) { if (d.k !== 'sensor') continue; d.t = ser(w, d) ? VAKT_T : Math.max(0, d.t - dt); const p = d.t > 0 !== (d.v === 2) ? 1 : 0; if (p === d.p) continue; d.p = p; om = true; w.mark('D', d.id); w.snd('rela', d.x, d.y, d.z, 9); }
  if (om) power(w);
}
export function vaktLage(w: World, a: Actor, d: DepS): void { d.v = ((d.v ?? 0) + 1) % VAKT.length; d.t = 0; w.mark('D', d.id); w.snd('switch', d.x, d.y, d.z, 8); w.toast(a, VAKT[d.v]!, 'info'); vakter(w, 0); }

// ---------- Panikknappen ----------
/** Det som syns, låter eller drar ström. Kolfiltret, kamerorna och larmet får gå vidare. */
const SLACKS = new Set(['growlamp', 'sprinkler', 'lampc', 'neon', 'stereo', 'tvset', 'disco', 'flood', 'rig', 'pc', 'gen', 'still', 'packer', 'fan', 'ac', 'rorpump', 'skord', 'dorrm']);
export const PANIK_R = 25;
export function panik(w: World, a: Actor, d: DepS): void {
  if (w.t < d.t) return; d.t = w.t + 0.6;
  if (!d.v) {
    d.v = 1; d.av = []; for (const o of w.deps.values()) { if (o.team !== d.team || Math.abs(o.y - d.y) > 12 || Math.hypot(o.x - d.x, o.z - d.z) > PANIK_R) continue; if (SLACKS.has(o.k)) { if (o.on) { o.on = false; d.av.push(o.id); w.mark('D', o.id); } } else if (o.k === 'saljlucka') { if (o.on) { luckaOm(w, o, false); d.av.push(o.id); } } else if (DEPLOY[o.k]!.use === 'door' && o.on) toggleDoor(w, o, false); }
    w.team(d.team, `${a.name} slog på panikknappen. Allt är släckt och stängt.`, 'bad'); w.snd('panik', d.x, d.y, d.z, 26);
  } else {
    d.v = 0; for (const id of d.av ?? []) { const o = w.deps.get(id); if (o && !o.on) { if (o.k === 'saljlucka') luckaOm(w, o, true); else { o.on = true; w.mark('D', id); } } } d.av = undefined; w.team(d.team, 'Huset är igång igen', 'good'); w.snd('panikpa', d.x, d.y, d.z, 22);
  }
  w.mark('D', d.id); power(w);
}

// ---------- Järnkaminen ----------
/** Så mycket brinner upp i sekunden, per fack. Det som inte står här (metall, sten, glas) ligger kvar i askan. */
const BRINNER: Record<string, number> = { cloth: 5, bud: 6, weed: 6, pack: 4, seed: 10, dirty: 3000, potato: 3, sugar: 3, evid: 1, bandage: 1, mask: 0.5, bag: 0.4, plan: 1, bat: 0.2, vest1: 0.2 };
/** Det här flammar upp i ansiktet på den som står framför. */
const FLAMMAR: Record<string, number> = { fuel: 5, moon: 1, powder: 15, molotov: 1 };
/** Sekunder per vedträ, och hur långt värmen når. */
export const VED_T = 1.6, VARME_R = 3.2;
export const brinner = (k: string): number => BRINNER[k] ?? FLAMMAR[k] ?? (DEPLOY[k] && !DEPLOY[k]!.el && (DEPLOY[k]!.mat === 'wood' || DEPLOY[k]!.mat === 'cloth') ? 0.35 : 0);
/** En gång i sekunden. d.v = 1 medan det brinner gräs: då blir röken grön. */
export function elda(w: World, d: DepS): void { bal(w, d); const v = grasrok(d) ? 1 : 0; if (v !== (d.v ?? 0)) { d.v = v; w.mark('D', d.id); } }
/** d.t = sekunder kvar på det som redan fått fyr. */
function bal(w: World, d: DepS): void {
  const s = d.s!, forut = d.p; if (d.t > 0) d.t -= 1; if (d.on && d.t <= 0 && take(s, 'wood', 1)) d.t = Math.max(0, d.t) + VED_T; d.p = d.on && d.t > 0 ? 1 : 0;
  if (d.p !== forut) { w.mark('D', d.id); if (d.p) w.snd('whoosh', d.x, d.y + 0.5, d.z, 12, 0.4); } if (!d.p) return;
  const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), x = d.x + nx * 0.4, y = d.y + 0.5, z = d.z + nz * 0.4; let flamma = false;
  for (let i = 0; i < s.length; i++) { const q = s[i], r = q && q.k !== 'wood' ? brinner(q.k) : 0; if (!q || !r) continue; const n = Math.min(q.n, r >= 1 ? r : w.rng.chance(r) ? 1 : 0); if (!n) continue; if (FLAMMAR[q.k]) flamma = true; q.n -= n; if (q.n <= 0) s[i] = null; }
  if (flamma) { w.fx('sparks', x, y, z, 40); w.snd('whoosh', x, y, z, 26); }
  for (const a of w.actors.values()) {
    if (a.kind !== 'pl' || a.st !== OK || a.car || Math.abs(a.mv.y - d.y) > 1.6) continue; const l = Math.hypot(a.mv.x - x, a.mv.z - z); if (l > VARME_R || !w.col.los(x, y, z, a.mv.x, a.mv.y + 1.1, a.mv.z, F_SIGHT, d.id)) continue;
    if (flamma && l < 1.9) w.hurt(a, 14, null, 'fire', { raw: true }); else if (a.hurtT > 4 && a.hp < 100) a.hp = Math.min(100, a.hp + 1.5);
  }
}
/** Brinner det gräs i kaminen? Den röken går ut genom taket, förbi alla kolfilter. */
export const grasrok = (d: DepS): boolean => d.k === 'kamin' && d.p > 0 && d.s!.some((q) => q && (q.k === 'bud' || q.k === 'weed' || q.k === 'pack'));

// ---------- Vapenväggen ----------
/** Det som går att hänga på krokarna. */
export const HANGER = Object.values(ITEMS).filter((i) => i.cat === 'gun' || i.cat === 'melee' || i.cat === 'tool').map((i) => i.k);
/** Vapen som polisen reagerar på om de ser dem genom ett fönster. */
export const vapenSyns = (d: DepS): boolean => d.k === 'vapen' && d.s!.some((q) => q && (ITEMS[q.k]?.hot ?? 0) >= 600);
/** Man tittar på en krok. Hänger det något där tar man ner det, annars hänger man upp det man håller i. */
export function vapenUse(a: Actor, d: DepS, add: Add): void {
  const it = held(a), kan = it && HANGER.includes(it.k); d.s!.forEach((q, i) => { const [x, y, z] = krok(d, i); if (q) add('ner', d.id, `Ta ner ${itemName(q.k)}`, 0, x, y, z, 2.9, 0.26, { arg: i }); else if (kan) add('upp', d.id, `Häng upp ${itemName(it.k)}`, 0, x, y, z, 2.9, 0.26, { arg: i }); });
  add('open', d.id, 'Vapenvägg', 0, d.x, d.y, d.z, 2.9, 1);
}
export function vapenTa(w: World, a: Actor, d: DepS, i: number): void {
  const q = d.s![i]; if (!q) return; const n = q.n;
  if (a.sel >= 0 && a.sel < 6 && !a.inv[a.sel]) { a.inv[a.sel] = q; d.s![i] = null; a.draw = 0.35; a.rel = 0; } else { const kvar = give(a, q.k, q.n, q.d, q.m); if (kvar) { q.n = kvar; w.toast(a, 'Ryggsäcken är full', 'bad'); } else d.s![i] = null; if (kvar === n) return; }
  w.emit({ e: 'got', to: a.id, k: q.k, n: 1 }); w.emit({ e: '_inv', id: a.id }); w.mark('D', d.id); w.snd('hakaner', d.x, d.y, d.z, 10);
}
export function vapenHang(w: World, a: Actor, d: DepS, i: number): void { const it = held(a); if (!it || d.s![i] || !HANGER.includes(it.k)) return; d.s![i] = it; a.inv[a.sel] = null; a.rel = 0; a.ads = 0; w.emit({ e: '_inv', id: a.id }); w.mark('D', d.id); w.snd('haka', d.x, d.y, d.z, 10); }
