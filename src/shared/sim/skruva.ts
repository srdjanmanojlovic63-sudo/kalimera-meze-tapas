/** Skruvar på och av vapendelar. Delen flyttar in i vapnets kod (m) och kommer tillbaka som ett eget föremål när den tas av. */
import { DELAR, delarna, koda, passar, PLATSER, slackt, vapen, vaxla, yta, type DelDef } from '../data/delar.ts';
import { GUNS, ITEMS, itemName } from '../data/items.ts';
import { held, mk } from './inv.ts';
import { BELT, MAIN, type Actor, type Item, type Slot } from './types.ts';
import type { World } from './world.ts';

export const arDel = (k?: string): boolean => ITEMS[k ?? '']?.cat === 'del';
const liten = (s: string): string => s[0]!.toLowerCase() + s.slice(1);
/** Vapnet får en ny uppsättning delar. Ryms inte alla skott i magasinet hamnar resten i fickan. */
function satt(w: World, a: Actor, q: Item, L: DelDef[]): void {
  q.m = koda(L, yta(q.m), slackt(q.m)); if (q.m === undefined) delete q.m; const g = vapen(q.k, q.m)!, over = (q.d ?? 0) - g.mag; if (over > 0) { q.d = g.mag; w.giveOrDrop(a, g.ammo, over); }
  if (held(a) === q) { a.rel = 0; a.ads = 0; a.draw = Math.max(a.draw, 0.35); } w.snd('skruva', a.mv.x, a.mv.y + 1.1, a.mv.z, 9);
}
/** Delen i F[i] på vapnet i T[j]. Satt det redan något där hamnar det i delens gamla ruta. */
export function skruvaPa(w: World, a: Actor, F: Slot[], i: number, T: Slot[], j: number): boolean {
  const d = F[i], q = T[j], D = d && DELAR[d.k]; if (!D || !q || !GUNS[q.k]) return false; if (!passar(q.k, d.k)) { w.toast(a, q.k === 'hunter' && D.p === 'sikte' ? 'Älgstudsaren har redan ett kikarsikte' : `${itemName(d.k)} passar inte på ${itemName(q.k)}`, 'bad'); return false; }
  const L = delarna(q.m), old = L.find((x) => x.p === D.p); if (old === D) { w.toast(a, 'Den delen sitter redan på', 'info'); return false; } F[i] = old ? mk(old.k) : null; satt(w, a, q, [...L.filter((x) => x !== old), D]); w.statEn(a, 'skruv', q.k + D.k, 600); return true;
}
/** Tar av delen på plats p. Den hamnar i ryggsäcken. */
export function skruvaAv(w: World, a: Actor, T: Slot[], j: number, p: number): boolean {
  const q = T[j], L = q && GUNS[q.k] ? delarna(q.m) : [], D = L.find((x) => x.p === PLATSER[p]); if (!q || !D) return false; const i = ledig(a); if (i < 0) { w.toast(a, 'Ryggsäcken är full', 'bad'); return false; } a.inv[i] = mk(D.k); satt(w, a, q, L.filter((x) => x !== D)); return true;
}
function ledig(a: Actor): number { for (let i = BELT; i < MAIN; i++) if (!a.inv[i]) return i; for (let i = 0; i < BELT; i++) if (!a.inv[i]) return i; return -1; }
/** Vapnet som delen i ruta i gör mest nytta på: helst det i handen, annars det första med en ledig plats. */
export function basta(a: Actor, k: string): number {
  const D = DELAR[k]; if (!D) return -1; const fri = (q: Slot): boolean => !!q && passar(q.k, k) && !delarna(q.m).some((x) => x.p === D.p); if (fri(held(a))) return a.sel; const j = a.inv.findIndex((q, i) => i < MAIN && fri(q)); if (j >= 0) return j; const h = held(a); return h && passar(h.k, k) && !delarna(h.m).includes(D) ? a.sel : -1;
}
/** Tänder eller släcker lasern på vapnet i handen. */
export function laserVaxla(a: Actor): boolean { const q = held(a); if (!q?.m || !delarna(q.m).includes(DELAR.laser!)) return false; q.m = vaxla(q.m); return true; }
/** Högerklick på en del: skruva på den på det vapen där den passar. */
export function skruvaSjalv(w: World, a: Actor, i: number): boolean {
  const k = a.inv[i]?.k ?? '', D = DELAR[k]; if (!D) return false; const j = basta(a, k); if (j >= 0) return skruvaPa(w, a, a.inv, i, a.inv, j); const har = a.inv.some((q) => q && passar(q.k, k)); w.toast(a, har ? 'Dina vapen har redan en sådan del' : `Du har inget vapen för ${liten(itemName(k))}. Passar på ${D.till.map(itemName).join(', ')}.`, 'info'); return false;
}
/** En bot skruvar på allt den har hittat. */
export function skruvaAllt(w: World, a: Actor): boolean { let nagot = false; for (let i = 0; i < a.inv.length; i++) { const k = a.inv[i]?.k; if (!arDel(k)) continue; const D = DELAR[k!]!; const j = a.inv.findIndex((q) => q && passar(q.k, k!) && !delarna(q.m).some((x) => x.p === D.p)); if (j >= 0 && skruvaPa(w, a, a.inv, i, a.inv, j)) nagot = true; } return nagot; }
