/** Bottarna och flykttunnlarna: ner genom luckan, längs gången, upp i andra änden, grävandet och jakten under jord. */
import { dist2 } from '../math.ts';
import { SCHAKT, type Gang } from '../world/gang.ts';
import { heldK } from './inv.ts';
import { B_FIRE } from './move.ts';
import { andar, gangHos, gangLas } from './tunnel.ts';
import { COP, CRIME, OK, type Actor, type DepS } from './types.ts';
import type { Bot, Gen } from './botcore.ts';

export interface GangOpt { run?: boolean; stop?: () => boolean; tick?: () => void }
/** En gång och änden vi menar: A är den första luckan. */
export interface Ingang { g: Gang; A: boolean }
const bit = (A: boolean) => (A ? 1 : 2);
/** Går åt ett håll i gången och håller sig i mitten. k = 1 mot den andra luckan, −1 mot den första. */
const styr = (b: Bot, g: Gang, k: number, run = false): void => { const u = g.sida(b.a.mv.x, b.a.mv.z) * 0.9; b.go(g.ux * k + g.uz * u, g.uz * k - g.ux * u, run); };
const har = (b: Bot, g: Gang) => g.langs(b.a.mv.x, b.a.mv.z);

/** Längs gången till s meter från den första luckan. */
export function* langs(b: Bot, s: number, r = 0.6, o: GangOpt = {}): Gen {
  const { w, a } = b, g = gangHos(w, a); if (!g) return false; const mal = Math.min(g.L - SCHAKT - 0.4, Math.max(SCHAKT + 0.4, s)), end = w.t + 5 + Math.abs(har(b, g) - mal) / 2.5;
  while (a.mv.tn === g.id && a.st === OK && w.t < end) {
    if (a.mv.lad === 2) { yield; continue; } const q = har(b, g), d = mal - q; if (a.mv.lad <= 0 && Math.abs(d) <= r) return true; if (o.stop?.()) return false; const [lo, hi] = g.oppen(q), k = d > 0 ? 1 : -1; if (k > 0 ? q > hi - 0.6 : q < lo + 0.6) return false;
    styr(b, g, k, !!o.run); o.tick?.(); yield;
  } return false;
}
/** Upp genom luckan i den ena änden. */
export function* uppUr(b: Bot, A: boolean, o: GangOpt = {}): Gen {
  const { w, a } = b, g = gangHos(w, a); if (!g) return true; const end = w.t + 8 + (A ? har(b, g) : g.L - har(b, g)) / 2.5;
  while (a.mv.tn === g.id && a.st === OK) { const [lo, hi] = g.oppen(har(b, g)); if (w.t > end || (A ? lo > 0 : hi < g.L) || gangLas(w, a) & bit(A) || (a.mv.lad <= 0 && o.stop?.())) return false; styr(b, g, A ? -1 : 1, !!o.run); o.tick?.(); yield; }
  while (a.mv.mt > 0 && a.st === OK) yield; return !a.mv.tn && a.st === OK;
}
/** Vilka ändar går att komma upp genom härifrån? */
const oppna = (b: Bot, g: Gang): boolean[] => { const [lo, hi] = g.oppen(har(b, g)), las = gangLas(b.w, b.a); return [lo < 0 && !(las & 1), hi > g.L && !(las & 2)]; };
/** Närmaste vägen upp till ljuset, åt det håll vi ska sedan. */
export function* upp(b: Bot, x: number, z: number, o: GangOpt = {}): Gen {
  const { w, a } = b; for (let n = 0; n < 3; n++) {
    const g = gangHos(w, a); if (!g) return true; const s = har(b, g), ok = oppna(b, g), l = [{ A: true, d: s + dist2(g.ax, g.az, x, z) }, { A: false, d: g.L - s + dist2(g.bx, g.bz, x, z) }].filter((q) => ok[q.A ? 0 : 1]).sort((p, q) => p.d - q.d);
    for (const q of l) { if (yield* uppUr(b, q.A, o)) return true; if (a.st !== OK || o.stop?.()) return false; } yield;
  } return !a.mv.tn;
}
/** Får vi använda luckan? Polisen måste ha hittat den först. */
const min = (b: Bot, d?: DepS): d is DepS => !!d && (b.a.team === COP ? !!d.hitt : d.team === b.a.team);
/** Ner i gången genom luckan i den ena änden. */
export function* nerI(b: Bot, g: Gang, A: boolean, o: GangOpt = {}): Gen {
  const { w, a } = b, d = andar(w, g)[A ? 0 : 1]; if (!min(b, d)) return false; if (a.mv.tn === g.id) return true;
  if (heldK(a) === 'ram') { /* med murbräckan i handen slår man sönder luckan */ const e = w.t + 1.5; while (!b.hold(b.n('baton') ? 'baton' : 'cuffs') && w.t < e) yield; } return (yield* b.use('tunnel', d.id, d.x, d.y + 0.1, d.z, 2.1, { own: d.id, tick: o.tick })) && a.mv.tn === g.id;
}
/** Tar sig till någon eller något som ligger nere i en gång. */
export function* tillI(b: Bot, g: Gang, x: number, z: number, r: number, o: GangOpt = {}): Gen {
  const { w, a } = b, s = g.langs(x, z); if (a.mv.tn && a.mv.tn !== g.id && !(yield* upp(b, x, z, o))) return false;
  if (a.mv.tn !== g.id) { const [lo, hi] = g.oppen(s), l = [{ A: true, ok: lo < 0 }, { A: false, ok: hi > g.L }].filter((q) => q.ok && min(b, andar(w, g)[q.A ? 0 : 1])).sort((p, q) => b.dist(p.A ? g.ax : g.bx, p.A ? g.az : g.bz) - b.dist(q.A ? g.ax : g.bx, q.A ? g.az : g.bz)); let nere = false; for (const q of l) if (yield* nerI(b, g, q.A, o)) { nere = true; break; } if (!nere) return false; }
  return Math.abs(har(b, g) - s) <= r || (yield* langs(b, s, Math.max(0.5, r * 0.6), o));
}

// ---------- Flykten ----------
/** En färdig flykttunnel som vi hinner fram till före polisen. */
export function flyktvag(b: Bot, max = 45): Ingang | null {
  const { w, a } = b; let o: Ingang | null = null, bs = max; if (a.team === COP || a.car || a.mv.tn) return null; const hot = b.vis || w.t - b.seen < 12;
  for (const g of w.col.gangar) { if (!g.klar || b.shunned('gang' + g.id)) continue; const [p, q] = andar(w, g); if (!p || !q || p.team !== a.team) continue;
    for (const A of [true, false]) { const d = A ? p : q, e = A ? q : p, l = b.dist(d.x, d.z) + Math.abs(d.y - a.mv.y) * 1.5; if (l > 6 && hot && dist2(d.x, d.z, b.fx, b.fz) < l + 2) continue; /* står polisen redan vid utgången är det ingen idé */ if (w.players(COP).some((c) => c.st === OK && dist2(c.mv.x, c.mv.z, e.x, e.z) < 12 && b.dist(e.x, e.z) < 60 && e.hitt)) continue; const s = l + (d.hitt ? 8 : 0) + (e.hitt ? 14 : 0); if (s < bs) { bs = s; o = { g, A }; } } } return o;
}
/** Rakt igenom och upp på andra sidan. */
export function* genom(b: Bot, v: Ingang): Gen {
  const { w } = b, d = andar(w, v.g)[v.A ? 1 : 0]; if (!(yield* nerI(b, v.g, v.A))) { b.shun('gang' + v.g.id, 25); return false; } if (!(yield* uppUr(b, !v.A, { run: true }))) return false; if (d) b.say(`Jag är ute på andra sidan, vid ${w.place(d.x, d.z)}.`, 40, 'good'); return true;
}
/** Jagad nere i gången: bort från den som jagar. */
export function* undan(b: Bot): Gen {
  const { w, a } = b, g = gangHos(w, a); if (!g) return true; const s = har(b, g), nere = w.col.gangVid(b.fx, b.fy + 0.6, b.fz) === g, ok = oppna(b, g); let A = nere ? s < g.langs(b.fx, b.fz) : dist2(g.ax, g.az, b.fx, b.fz) > dist2(g.bx, g.bz, b.fx, b.fz); if (!ok[A ? 0 : 1]) A = !A;
  if (yield* uppUr(b, A, { run: true })) return true; yield; return false;
}
/** Följer en lagkamrat ner, längs och upp ur gången. Sant så länge det finns något att göra under jord. */
export function* foljNere(b: Bot, p: Actor): Gen {
  const { w, a } = b, P = gangHos(w, p), g = gangHos(w, a); if (g && P !== g) return yield* upp(b, p.mv.x, p.mv.z, { stop: () => p.mv.tn === g.id }); if (!P) return true; const s = P.langs(p.mv.x, p.mv.z);
  if (!g) { const A = P.oppen(s)[0] < 0; return (yield* nerI(b, P, A)) || (P.klar && (yield* nerI(b, P, !A))); } const d = Math.abs(har(b, g) - s); if (d > 2.6) return yield* langs(b, s, 2.1, { run: d > 7, stop: () => p.mv.tn !== g.id }); b.lookAt(p.mv.x, p.mv.y + 1.4, p.mv.z, 3); yield; return true;
}

// ---------- Grävandet ----------
const VERKTYG = ['pick', 'ram', 'crowbar', 'rock', 'axe', 'hammer'];
/** Vår närmaste tunnel som inte är färdig. */
export function ofardig(b: Bot, max = 400): Gang | null { const { w, a } = b; let o: Gang | null = null, bs = max; for (const g of w.col.gangar) { if (g.klar || w.deps.get(g.id)?.team !== a.team) continue; const d = Math.min(b.dist(g.ax, g.az), b.dist(g.bx, g.bz)); if (d < bs) { bs = d; o = g; } } return o; }
/** Gräver tills gången är klar. Är någon redan i gång från ena hållet tar vi det andra. */
export function* grava(b: Bot, g: Gang): Gen {
  const { w, a } = b, mitt = () => (g.da + g.L - g.db) / 2, sida = (q: Actor) => g.langs(q.mv.x, q.mv.z) < mitt(), T = VERKTYG.find((k) => b.n(k)); if (!T) return false;
  if (a.mv.tn && a.mv.tn !== g.id && !(yield* upp(b, g.ax, g.az))) return false;
  if (!a.mv.tn) { const upptagen = (A: boolean) => [...w.actors.values()].some((q) => q !== a && q.mv.tn === g.id && sida(q) === A), l = [true, false].map((A) => ({ A, d: b.dist(A ? g.ax : g.bx, A ? g.az : g.bz) + (upptagen(A) ? 200 : 0) })).sort((p, q) => p.d - q.d); let nere = false; for (const q of l) { if (b.dist(q.A ? g.ax : g.bx, q.A ? g.az : g.bz) > 60) yield* b.travel(q.A ? g.ax : g.bx, q.A ? g.az : g.bz, 6); if (yield* nerI(b, g, q.A)) { nere = true; break; } } if (!nere) return false; }
  const end = w.t + 30 + (g.L - g.da - g.db) * (T === 'pick' ? 4 : 9); while (!g.klar && a.st === OK && a.mv.tn === g.id && w.t < end) {
    const A = sida(a), f = A ? g.da : g.L - g.db, k = A ? 1 : -1; if (a.mv.lad > 0 || Math.abs(f - har(b, g)) > 1.2) { styr(b, g, k); yield; continue; } const y = Math.atan2(-g.ux * k, -g.uz * k); b.look(y, -0.12 + 0.1 * Math.sin(w.t * 0.9), 6); if (b.hold(T) && Math.abs(Math.sin((a.yaw - y) / 2)) < 0.14) b.i.b |= B_FIRE; yield;
  } return g.klar;
}

// ---------- Jakten ----------
/** Den vi jagar försvann ner i marken vid en lucka som vi känner till och som nyss var öppen. */
export function hal(b: Bot): Ingang | null {
  const { w, a } = b; if (a.team !== COP || a.mv.tn || a.car || b.vis || b.shunned('hal')) return null; for (const g of w.col.gangar) { const p = andar(w, g); for (const i of [0, 1]) { const d = p[i]; if (d?.hitt && (d.on || w.t - d.t < 14) && dist2(d.x, d.z, b.fx, b.fz) < 7 && b.dist(d.x, d.z) < 45) return { g, A: i === 0 }; } } return null;
}
/** Jakten går under jorden: ner genom luckan, genom gången och upp på andra sidan. Är luckan reglad vänder vi. */
export function* jagaNere(b: Bot, q: Actor): Gen {
  const { w, a } = b; let g = gangHos(w, a); if (!g) { const h = hal(b); if (!h) return false; b.say('Den misstänkte försvann ner i en tunnel! Jag följer efter.', 30, 'cop'); const T = b.seen; if (!(yield* nerI(b, h.g, h.A))) { b.shun('hal', 12); return false; } b.seen = Math.max(T, w.t - 2); b.mem.hall = h.A ? 1 : -1; g = h.g; }
  if (b.vis && q.mv.tn === g.id) { /* med elpistol räcker det att komma inom skotthåll, annars måste vi ända fram */ const s = g.langs(q.mv.x, q.mv.z), nara = b.a.inv.some((k) => k?.k === 'taser' && (k.d ?? 0) > 0) || b.n('atz') > 0 ? 7 : 1.9; b.mem.hall = s > har(b, g) ? 1 : -1; styr(b, g, b.mem.hall, true); yield; if (Math.abs(s - har(b, g)) > nara) yield* langs(b, s, 1.6, { run: true, stop: () => !b.vis || q.mv.tn !== g.id || b.dist(q.mv.x, q.mv.z) < nara }); return true; }
  const A = (b.mem.hall ?? 1) < 0; if (oppna(b, g)[A ? 0 : 1]) { if (yield* uppUr(b, A, { run: true, stop: () => b.vis })) { /* uppe på andra sidan: någonstans här är den misstänkte */ b.seen = w.t; b.fx = a.mv.x + g.ux * (A ? -6 : 6); b.fz = a.mv.z + g.uz * (A ? -6 : 6); b.fy = a.mv.y; } return true; }
  if (g.klar) b.say('Luckan är reglad från andra sidan. Vi behöver en husrannsakan.', 60, 'cop'); b.shun('hal', 40); b.seen = -99; yield* upp(b, a.mv.x, a.mv.z); return false;
}
/** En upptäckt lucka utomhus som hör till huset vi gör razzia mot. Där kommer de upp. */
export function utgang(b: Bot, x: number, z: number, r: number): DepS | null { const { w } = b; for (const g of w.col.gangar) { if (!g.klar) continue; const p = andar(w, g); for (const i of [0, 1]) { const d = p[i], e = p[1 - i]; if (d?.hitt && d.v && e && d.team === CRIME && dist2(e.x, e.z, x, z) < r + 4 && dist2(d.x, d.z, x, z) > 8) return d; } } return null; }
/** Står på lur en bit från luckan medan kollegan går in i huset. */
export function* vakta(b: Bot, d: DepS, till: () => boolean): Gen {
  const { w } = b; b.say(`Jag vaktar tunnelns utgång vid ${w.place(d.x, d.z)}.`, 60, 'cop'); const s = b.stand(d.x, d.y + 1, d.z, 5.5) ?? w.grid.spot(d.x + 4, d.z, 4); if (!s || !(yield* b.travel(s[0], s[1], 1.6, { fast: true, siren: true, stop: till }))) return false; const e = w.t + 70; while (w.t < e && !till() && w.deps.has(d.id)) { b.lookAt(d.x, d.y + 0.6, d.z, 3); yield; } return true;
}
