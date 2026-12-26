/** Masken och ombytet: hur man gör sig till någon annan mitt i spelet. */
import { dist2, kr } from '../math.ts';
import { DEPLOY } from '../data/build.ts';
import { beskriv, kladOm, kladsel } from '../data/look.ts';
import { BELT, COP, CRIME, MAIN, OK, S_MASK, S_VEST, type Actor } from './types.ts';
import { count, moveSlot } from './inv.ts';
import type { Use } from './uses.ts';
import type { World } from './world.ts';

export interface KladPlats { n: string; pris: number; x: number; y: number; z: number }
/** Hur länge ett ombyte tar, i sekunder. Kläderna byts halvvägs. */
export const BYTE_T = 2.6;
/** Så många sekunder måste polisen ha tappat en ur sikte för att nya kläder ska hjälpa. */
export const OSEDD = 3;
/** Klädbutiken låser när ett larm ringer så här nära. */
const LARM = 45;

/** Drar masken över huvudet, eller stoppar undan den i ryggsäcken. */
export function toggleMask(w: World, a: Actor): void {
  const I = a.inv, on = !I[S_MASK]; let j = -1; if (on) j = I.findIndex((s, i) => s?.k === 'mask' && i !== S_MASK); else { for (let i = BELT; i < MAIN && j < 0; i++) if (!I[i]) j = i; for (let i = 0; i < BELT && j < 0; i++) if (!I[i]) j = i; }
  if (j < 0) { w.toast(a, on ? 'Du har ingen rånarluva. Tillverka en i ryggsäcken.' : 'Ryggsäcken är full', 'bad'); return; } moveSlot(I, on ? j : S_MASK, I, on ? S_MASK : j, 0, () => true, () => true); a.maskT = w.t; w.snd('cloth', a.mv.x, a.mv.y + 1.5, a.mv.z, 7);
}
/** Garderoben, butiken eller skåpen man står vid. */
export function kladPlats(w: World, a: Actor): KladPlats | null {
  const p = a.mv; for (const q of w.m.klad) if (q.t === a.team && dist2(q.x, q.z, p.x, p.z) < 3.4 + q.v && Math.abs(q.y - p.y) < 1.5) return q;
  for (const d of w.deps.values()) if (d.team === a.team && DEPLOY[d.k]!.use === 'klad' && dist2(d.x, d.z, p.x, p.z) < 3.4 && Math.abs(d.y - p.y) < 1.5) return { n: DEPLOY[d.k]!.n, pris: 0, x: d.x, y: d.y, z: d.z }; return null;
}
/** Varför det inte går att handla kläder just nu. Hemma i garderoben är det alltid fritt fram. */
export function kladNej(w: World, a: Actor, q: { pris: number; x: number; z: number }): string {
  if (!q.pris) return ''; if (a.mask) return 'Butiken släpper inte in maskerade'; if (w.armed(a)) return 'Stoppa undan vapnet först'; for (const [id, l] of w.alarms) if (l.t > w.t) { const s = w.m.shells.find((o) => o.id === id); if (s && dist2(s.x, s.z, q.x, q.z) < LARM) return 'Butiken har låst medan larmet går'; } return count(a.inv, 'dirty') < q.pris ? `Du behöver ${kr(q.pris)}` : '';
}
/** Underraden till Byt kläder. */
export function kladHint(w: World, a: Actor, q: { pris: number; x: number; z: number }): Partial<Use> { const nej = kladNej(w, a, q); if (nej) return { sub: nej, bad: true }; return a.team === CRIME && a.wanted > 0 ? (a.seenT > OSEDD ? { sub: 'Ingen ser dig. Nya kläder skakar av polisen' } : { sub: 'Polisen ser dig!', bad: true }) : {}; }
/** Hur många av de plagg som syns på håll som skiljer. */
const olika = (a: number[], b: number[]): number => [0, 1, 3, 4, 5, 6, 9].reduce((n, i) => n + (a[i] !== b[i] ? 1 : 0), 0);
/** Kommandot från garderoben: börja byta om. */
export function kladStart(w: World, a: Actor, v: readonly unknown[]): void {
  if (a.st !== OK || a.car || a.act || a.hands || a.sits || a.stun > 0) return; const q = kladPlats(w, a); if (!q) return; const nej = kladNej(w, a, q); if (nej) { w.toast(a, nej, 'bad'); return; }
  const cop = a.team === COP, n = kladsel(kladOm(a.look, v, cop), cop); if (n.join() === kladsel(a.look, cop).join()) { w.toast(a, 'De kläderna har du redan på dig', 'info'); return; } a.nyk = n; a.rel = 0; a.emote = 0; a.act = { k: 'klad', id: 0, t: 0, dur: BYTE_T, x: a.mv.x, z: a.mv.z, label: 'Byter om', arg: 1 }; w.snd('cloth', a.mv.x, a.mv.y + 1, a.mv.z, 7);
}
/** Till civila kläder hör ingen väst med POLIS på ryggen. Den åker ner i väskan, och på igen tillsammans med uniformen. */
function vasten(w: World, a: Actor, av: boolean): void {
  const I = a.inv; if (av === !I[S_VEST]) return; let j = -1; if (av) { for (let i = BELT; i < MAIN && j < 0; i++) if (!I[i]) j = i; } else for (const k of ['vest1', 'vest2']) { const i = I.findIndex((s, i) => s?.k === k && i !== S_VEST); if (i >= 0) j = i; }
  if (j < 0) return; moveSlot(I, av ? S_VEST : j, I, av ? j : S_VEST, 0, () => true, () => true); w.toast(a, av ? 'Västen ligger i väskan. I civila kläder kan du handla i säljluckor.' : 'Du tog på dig västen igen', 'info');
}
/** Halvvägs: de nya kläderna är på. */
export function kladByt(w: World, a: Actor): void {
  const q = kladPlats(w, a), n = a.nyk!, cop = a.team === COP, g = kladsel(a.look, cop); a.nyk = null; if (!q || (q.pris && !w.pay(a, q.pris))) { a.act = null; return; } const uni = a.look.uni; a.look = kladOm(a.look, n, cop); if (cop && (uni === 4) !== (a.look.uni === 4)) vasten(w, a, a.look.uni === 4); a.act!.arg = q.pris ? 3 : 2; if (!cop && olika(g, n) < 2) a.act!.arg = 1; if (a.team === CRIME && a.inv[S_MASK]) toggleMask(w, a); w.mark('A', a.id); w.snd(q.pris ? 'cash' : 'cloth', a.mv.x, a.mv.y + 1, a.mv.z, 8);
}
/** Klart. Den som inte är sedd går därifrån som en helt annan. arg: 1 = nästan samma kläder, 2 = nya, 3 = nya från butiken. */
export function kladKlar(w: World, a: Actor, arg: number): void {
  if (a.wanted <= 0) return; if (arg < 2) { w.toast(a, 'Du ser nästan likadan ut. Polisen känner fortfarande igen dig.', 'bad'); return; } if (a.seenT <= OSEDD) { w.toast(a, 'Polisen såg dig byta om. De letar fortfarande efter dig.', 'bad'); return; } a.wantT = 0; if (arg < 3) return;
  /* expediten känner igen någon som har bråttom */ const x = a.mv.x, y = a.mv.y, z = a.mv.z, t = beskriv(a.look); w.later.push({ t: w.t + 3, f: () => w.toast(a, 'Expediten såg fundersam ut. Dröj inte kvar.', 'info') }, { t: w.t + 25, f: () => { w.team(COP, `Tips från klädbutiken: en kund hade bråttom. ${t}.`, 'cop', 'Sambandscentralen'); w.emit({ e: 'ping', tm: COP, x, y, z, k: 'tip', r: 25 }); } });
}
