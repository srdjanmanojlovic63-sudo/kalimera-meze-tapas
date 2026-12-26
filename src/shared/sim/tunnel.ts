/** Flykttunnlar: para ihop två luckor, gräva mellan dem, ta sig ner och upp, och polisens jakt på luckorna. */
import { dist2 } from '../math.ts';
import { Gang, GROP } from '../world/gang.ts';
import type { RayHit } from '../world/collide.ts';
import { addEv } from './police.ts';
import { raidOn } from './base.ts';
import { gangPar } from './building.ts';
import { heldK } from './inv.ts';
import { newMove, REGLAD } from './move.ts';
import { COP, CRIME, OK, type Actor, type DepS } from './types.ts';
import type { World } from './world.ts';

/** Meter per hugg med olika verktyg. Hackan är gjord för det här. */
export const GRAV: Record<string, number> = { pick: 0.45, ram: 0.3, rock: 0.2, crowbar: 0.2, axe: 0.18, hammer: 0.14, bat: 0.06, baton: 0.06, knife: 0.04 };
/** Så länge står en lucka öppen efter att någon passerat. */
const OPPEN = 1.4;

/** Luckorna i gångens båda ändar. */
export const andar = (w: World, g: Gang): [DepS | undefined, DepS | undefined] => { const a = w.deps.get(g.id); return [a, a?.lk ? w.deps.get(a.lk) : undefined]; };
export const gangAv = (w: World, d: DepS): Gang | undefined => (d.lk ? w.col.gangar.find((g) => g.id === Math.min(d.id, d.lk!)) : undefined);
export const gangHos = (w: World, a: Actor): Gang | undefined => (a.mv.tn ? w.col.gangar.find((g) => g.id === a.mv.tn) : undefined);

function lagg(w: World, p: DepS, q: DepS): void { const [a, b] = p.id < q.id ? [p, q] : [q, p]; const g = new Gang(a.id, [a.x, a.y, a.z], [b.x, b.y, b.z], (x, z) => w.col.height(x, z)); g.da = a.dug ?? GROP; g.db = b.dug ?? GROP; w.col.gangar.push(g); }
/** En ny lucka är utställd. Finns det en ensam lucka inom räckhåll hör de ihop från och med nu. */
export function knyt(w: World, d: DepS, by: Actor | null): void {
  d.v = w.col.ground(d.x, d.z, 0.1, d.y + 0.1).s ? 0 : 1; /* 0 = inne på en grund, 1 = ute och täckt med mossa, 2 = ute och upptäckt */ d.dug = 0; const q = gangPar({ deps: w.deps.values() }, d.x, d.z, d.id); w.mark('D', d.id); if (!q) { if (by) w.toast(by, 'Sätt en lucka till, 6 till 45 meter bort', 'info'); return; }
  const o = q.d as DepS; d.lk = o.id; o.lk = d.id; d.dug = o.dug = GROP; lagg(w, d, o); w.mark('D', o.id); if (by) w.toast(by, `Luckorna hör ihop. Klättra ner och gräv ${Math.round(q.l - 2 * GROP)} meter med hackan.`, 'good');
}
/** Efter inläsning av en sparad värld. */
export function gangarnaIn(w: World): void { w.col.gangar = []; for (const d of w.deps.values()) { if (d.k !== 'tunnel' || !d.lk) continue; const o = w.deps.get(d.lk); if (o?.lk !== d.id) { d.lk = undefined; d.dug = 0; } else if (d.id < o.id) lagg(w, d, o); d.on = false; } }
/** Luckan är borta, så gången rasar. Alla där nere tar sig ut genom den andra luckan. */
export function rasa(w: World, d: DepS): void {
  const g = gangAv(w, d); if (!g) return; const o = w.deps.get(d.lk!), e = o ?? d; w.col.gangar.splice(w.col.gangar.indexOf(g), 1); if (o) { o.lk = undefined; o.dug = 0; w.mark('D', o.id); }
  for (const c of w.conts.values()) if (c.k === 'bag' && g.inne(c.x, c.y + 0.2, c.z)) { c.x = e.x + (w.rng.next() - 0.5); c.z = e.z + (w.rng.next() - 0.5); c.y = w.col.ground(c.x, c.z, 0.2, e.y + 0.6).y; w.mark('C', c.id); }
  for (const a of w.actors.values()) if (a.mv.tn === g.id) { const st = a.mv.st; a.mv = newMove(e.x, e.y + 0.02, e.z); a.mv.st = st; a.tn = 0; a.act = null; w.toast(a, 'Tunneln rasade. Du hann precis ut!', 'bad'); }
  for (const q of [d, e]) { w.fx('dust', q.x, q.y + 0.3, q.z, 60); w.snd('rockbreak', q.x, q.y, q.z, 40); }
}

function upp(w: World, d: DepS): void { d.t = w.t + OPPEN; if (d.on) return; d.on = true; w.mark('D', d.id); w.snd('luckatra', d.x, d.y + 0.2, d.z, 18); }
/** Ner genom luckan. */
export function gaNer(w: World, a: Actor, d: DepS): boolean {
  const g = gangAv(w, d), m = a.mv; if (!g || m.tn || a.car || a.sits || a.st !== OK) return false; if (dist2(m.x, m.z, d.x, d.z) > 3.2 || Math.abs(m.y - d.y) > 1.6) return false;
  m.tn = a.tn = g.id; m.lad = 2; m.x = d.x; m.z = d.z; m.y = d.y - 0.9; m.vx = m.vz = 0; m.vy = -3; m.gr = m.sw = m.sp = false; m.mt = 0; m.land = 0; a.emote = 0; a.rel = 0; a.act = null; const s = d.id === g.id ? 1 : -1; a.yaw = Math.atan2(-g.ux * s, -g.uz * s); upp(w, d); if (a.team === COP) hitta(w, d, a); else sedd(w, a, d); return true;
}
/** Polis som ser någon försvinna ner i eller dyka upp ur marken vet var luckan är. */
function sedd(w: World, a: Actor, d: DepS): void { if (d.hitt || a.team === COP) return; for (const c of w.players(COP)) if (c.st === OK && dist2(c.mv.x, c.mv.z, d.x, d.z) < 40 && w.facing(c, d.x, d.z, 0.1) && w.col.los(c.mv.x, w.eye(c).y, c.mv.z, d.x, d.y + 0.9, d.z)) { hitta(w, d, c); return; } }
/** Luckan är upptäckt: hela polisen ser den, och den är ett bevis mot huset den hör till. */
export function hitta(w: World, d: DepS, by: Actor): void {
  if (d.hitt) return; d.hitt = true; if (d.v === 1) d.v = 2; w.mark('D', d.id); w.toast(by, 'Du hittade en tunnellucka!', 'good'); const at = w.place(d.x, d.z); w.team(COP, `Tunnel hittad vid ${at}`, 'cop', 'Sambandscentralen'); w.emit({ e: 'ping', tm: COP, x: d.x, y: d.y, z: d.z, k: 'tip', r: 0 }); w.team(CRIME, `Polisen har hittat er tunnellucka vid ${at}`, 'bad'); w.snd('harvest', d.x, d.y, d.z, 14); if (d.v) w.fx('leaves', d.x, d.y + 0.1, d.z, 30);
  const o = d.lk ? w.deps.get(d.lk) : undefined; for (const b of w.bases) if ([d, o].some((q) => q && dist2(b.x, b.z, q.x, q.z) < b.r + 4)) { addEv(w, b, 20, 'syn'); break; }
}
/** Får den här personen inte ta sig upp genom någon av luckorna? 1 = första luckan, 2 = den andra. Polisen kommer inte in i ett hus den vägen utan beslut. */
export function gangLas(w: World, a: Actor): number { if (!a.mv.tn || a.team !== COP) return 0; const g = gangHos(w, a); if (!g) return 0; const [p, q] = andar(w, g), l = (d?: DepS) => !!d && !d.v && !raidOn(w, d); return (l(p) ? 1 : 0) | (l(q) ? 2 : 0); }

/** Varje steg för den som är, eller nyss var, i en gång. */
export function gangKoll(w: World, a: Actor): void {
  const m = a.mv, was = a.tn; a.tn = m.tn; if (was && !m.tn) { const g = w.col.gangar.find((q) => q.id === was); if (!g || m.mt <= 0) return; const [p, q] = andar(w, g), d = g.langs(m.x, m.z) < g.L / 2 ? p : q; if (!d) return; upp(w, d); if (a.team === COP) hitta(w, d, a); else sedd(w, a, d); return; }
  if (m.lad <= 0) return; const g = gangHos(w, a); if (!g) return; const A = g.langs(m.x, m.z) < g.L / 2, y1 = A ? g.ay : g.by; if (m.y < y1 - REGLAD - 0.06) return; const d = andar(w, g)[A ? 0 : 1]; if (!d) return;
  if (gangLas(w, a) & (A ? 1 : 2)) { if (m.vy >= 0 && w.t > (a.lucT ?? 0)) { a.lucT = w.t + 4; w.snd('luckatra', d.x, d.y, d.z, 9, 0.5); w.toast(a, 'Luckan är reglad inifrån. Ni behöver en husrannsakan.', 'cop'); } return; }
  /* huvudet är på väg upp: luckan lyfts, och den som tittar åt det hållet ser det */ if (m.y < y1 - 1.72) return; upp(w, d); if (a.team === COP) hitta(w, d, a); else if (w.tick % 5 === 0) sedd(w, a, d);
}
/** Stänger luckorna efter dem som gått igenom. */
export function stepTunnlar(w: World): void { for (const g of w.col.gangar) for (const d of andar(w, g)) if (d?.on && w.t > d.t) { if ([...w.actors.values()].some((a) => a.mv.tn === g.id && a.mv.lad > 0 && a.mv.y > d.y - 2 && dist2(a.mv.x, a.mv.z, d.x, d.z) < 1)) { d.t = w.t + 0.5; continue; } d.on = false; w.mark('D', d.id); w.snd('luckatra', d.x, d.y + 0.2, d.z, 14, 0.7); } }

/** Ett hugg i jorden längst in. */
export function grav(w: World, a: Actor, h: RayHit, k: string): void {
  const g = h.gang!, A = g.oppen(g.langs(a.mv.x, a.mv.z))[0] < 0, was = Math.floor(g.da + g.db), kvar = g.L - g.da - g.db; let n = Math.min(kvar, GRAV[k] ?? 0.03); if (kvar - n < 0.45) n = kvar; if (A) g.da += n; else g.db += n; const [p, q] = andar(w, g); if (p) { p.dug = g.da; w.mark('D', p.id); } if (q) { q.dug = g.db; w.mark('D', q.id); }
  w.snd('grav', h.x, h.y, h.z, 16); w.fx('jord', h.x, h.y, h.z, 24, { dx: h.nx, dz: h.nz }); const nu = Math.floor(g.da + g.db); if (nu > was) w.giveOrDrop(a, 'stone', 3 * (nu - was)); a.stats.built += nu > was ? 1 : 0; w.matt(a, 'gang', n);
  if (!g.klar) return; w.snd('rockbreak', h.x, h.y, h.z, 40); w.fx('dust', h.x - h.nx * 0.4, h.y - 0.4, h.z - h.nz * 0.4, 40); w.team(a.team, a.team === CRIME ? `Genombrott! Tunneln är klar, ${Math.round(g.L)} meter.` : 'Genombrott! Tunneln är öppen hela vägen.', 'good');
}
type Add = (k: string, id: number, label: string, dur: number, x: number, y: number, z: number, r?: number, wide?: number, o?: { sub?: string; bad?: boolean }) => void;
/** Det man kan göra med en lucka ovanifrån. */
export function luckUse(w: World, a: Actor, d: DepS, add: Add): void {
  const g = gangAv(w, d), y = d.y + 0.1, own = d.team === a.team; if (own) { if (!g) add('info', d.id, 'Tunnellucka utan utgång', 0, d.x, y, d.z, 2.5, 0.6, { sub: 'Sätt en lucka till, 6 till 45 meter bort' }); else add('tunnel', d.id, 'Klättra ner', 0, d.x, y, d.z, 2.6, 0.7, { sub: (g.klar ? `${Math.round(g.L)} meter till andra änden` : `Grävd ${Math.floor(g.da + g.db)} av ${Math.round(g.L)} meter`) + (d.hitt ? '. Polisen känner till luckan!' : ''), bad: !!d.hitt }); return; }
  if (a.team !== COP) return; if (!d.hitt) { add('sok', d.id, d.v ? 'Undersök marken' : 'Undersök golvet', 2.2, d.x, y, d.z, 2.5, 0.7); return; }
  if (heldK(a) === 'ram' || !g) add('riv', d.id, 'Slå sönder luckan', 3, d.x, y, d.z, 2.6, 0.7, { sub: 'Då rasar tunneln' }); else add('tunnel', d.id, 'Klättra ner', 0.8, d.x, y, d.z, 2.6, 0.7, { sub: 'Med murbräckan i handen slår du sönder luckan i stället' });
}
/** Det man kan göra nere i gången. */
export function gangUse(w: World, a: Actor, add: Add): void {
  const g = gangHos(w, a); if (!g || g.klar || a.mv.lad > 0) return; const s = g.langs(a.mv.x, a.mv.z), [lo, hi] = g.oppen(s), f = lo < 0 ? hi : lo; if (Math.abs(s - f) > 2.4) return;
  add('info', g.id, (GRAV[heldK(a)] ?? 0) > 0.1 ? 'Hugg för att gräva vidare' : 'Ta fram hackan och gräv vidare', 0, g.px(f, 0), g.golv(f) + 1.3, g.pz(f, 0), 3, 1.3, { sub: `${Math.floor(g.da + g.db)} av ${Math.round(g.L)} meter klara` });
}
/** Närmaste lucka till någon som är nere i en gång. */
export function narLucka(w: World, a: Actor): DepS | null { const g = gangHos(w, a); if (!g) return null; const [p, q] = andar(w, g); return (g.langs(a.mv.x, a.mv.z) < g.L / 2 ? p : q) ?? null; }
