/** Kunderna vid säljluckan. De kommer gående från vägen, plingar på klockan och handlar. Polisen kan följa efter dem, visitera dem eller handla själv i civila kläder. */
import { clamp, dampAngle, dist2, kr, lerp, yawTo } from '../math.ts';
import { randomLook, type Look } from '../data/look.ts';
import { itemName } from '../data/items.ts';
import { CARS } from '../data/cars.ts';
import { KASSA, LUCKA_VAROR, L_KUNDER, L_OPPEN, L_POLIS, L_RAZZIA, L_SLUT, L_STANGD, L_VAG, luckPris } from '../data/kund.ts';
import { ut } from './building.ts';
import { roadEdge } from './nav.ts';
import { MOD0 } from './move.ts';
import { addTo, mk, take } from './inv.ts';
import { addEv, inBase } from './police.ts';
import { nyNpc, walk } from './npc.ts';
import { CIV, COP, CRIME, DEAD, OK, S_VEST, type Actor, type Base, type DepS, type LuckS, type NpcState } from './types.ts';
import type { World } from './world.ts';

/** Det som gäller alla luckor tillsammans. rykte går från 0 till 1. */
export interface KundS { rykte: number; /** sekunder till nästa kund */ nasta: number; /** sålt som laget inte har fått höra om än */ sum: number; n: number; sagt: number; /** kunder kvar tills någon ringer polisen */ ring: number; /** kölapp */ lapp: number; /** nästa stamkund */ vem: number }
export const nyLuck = (): LuckS => ({ n: 0, sum: 0, st: 0, pa: 0, sp: 0, nej: 0, prov: 0, miss: 0 });
export const nyKund = (): KundS => ({ rykte: 0, nasta: 16, sum: 0, n: 0, sagt: 0, ring: 5, lapp: 0, vem: 0 });
/** En kund. st: 0 går dit, 1 står i kö, 2 handlar, 3 går hem, 4 springer därifrån. p = vägen just nu, hem = vägen tillbaka. */
export interface Gast { d: number; st: number; p: [number, number][]; i: number; hem: [number, number][]; t: number; fast: number; nr: number; kop: { k: string; n: number } | null; /** har polisen redan pratat med hen? */ klar: boolean; rakn: boolean }

/** Så många går samtidigt, hur fort (m/s) och hur nära en polis får komma innan de vänder (m). */
const FART = 2.4, SPRING = 5.3, POLIS_R = 22;
const GANG = { ...MOD0, speed: 1.15 }, JAGAD = { ...MOD0, speed: 0.82 };
/** Så långt från väggen står den som handlar (m), och dit räknas vägen: en bit längre ut, fri från disken. */
const PAUS = 0.95, FRAM = 1.75;

// ---------- Stamkunderna ----------
const KILLAR = ['Nisse', 'Robban', 'Peppe', 'Kenta', 'Ludde'], TJEJER = ['Jonna', 'Cissi', 'Tessan', 'Mona', 'Bibbi'];
let stam: { namn: string; look: Look }[] | null = null;
/** Samma tio ansikten kommer tillbaka gång på gång, så att man lär känna dem. */
function stamkund(i: number): { namn: string; look: Look } { if (!stam) { stam = []; let k = 0, t = 0; for (let s = 4100; stam.length < 10; s++) { const look = randomLook(s, true); if (look.sex ? t >= 5 : k >= 5) continue; stam.push({ namn: look.sex ? TJEJER[t++]! : KILLAR[k++]!, look }); } } return stam[i % stam.length]!; }

// ---------- Luckan ----------
/** Var kund nummer n i kön står. */
export const kundPlats = (d: { x: number; z: number; yaw: number }, n: number): [number, number] => ut(d, n ? 0.3 * (n % 2 ? 1 : -1) : 0, PAUS + n * 1.05);
/** Platserna med något att sälja. */
const varor = (d: DepS): number[] => { const o: number[] = []; for (let i = 0; i < KASSA; i++) { const q = d.s![i]; if (q && LUCKA_VAROR[q.k]) o.push(i); } return o; };
export const basVid = (w: World, d: DepS): Base | undefined => w.bases.filter((b) => inBase(b, d)).sort((p, q) => dist2(p.x, p.z, d.x, d.z) - dist2(q.x, q.z, d.x, d.z))[0];
const gast = (a: Actor): Gast | null => (a.key === 'kund' ? (a.ai as Gast) : null);
const kunder = (w: World): Actor[] => { const o: Actor[] = []; for (const a of w.actors.values()) if (a.key === 'kund') o.push(a); return o; };
const rykte = (w: World, n: number): void => { w.kund.rykte = clamp(w.kund.rykte + n, 0, 1); };
/** En polis i civila kläder väcker ingen misstanke, om hen inte håller i ett vapen, har västen på sig eller sitter i en polisbil. */
export const civil = (w: World, p: Actor): boolean => p.look.uni === 4 && !w.armed(p) && !p.inv[S_VEST] && !(p.car && CARS[w.cars.get(p.car)?.k ?? '']?.cop);
/** Den närmaste polisen som en kund skulle bli rädd för. */
function polis(w: World, a: Actor): { p: Actor; l: number } | null { let b: Actor | null = null, bl = 1e9; for (const p of w.players(COP)) { if (p.st !== OK || civil(w, p)) continue; const l = dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z), R = p.car && w.cars.get(p.car)?.siren ? 48 : POLIS_R; if (l < R && l < bl && w.sees(a, p, R)) { b = p; bl = l; } } return b && { p: b, l: bl }; }
/** Ser någon den här platsen? En bot räknas bara på nära håll. */
const ses = (w: World, x: number, y: number, z: number, R: number): boolean => w.players().some((p) => { const l = dist2(p.mv.x, p.mv.z, x, z); if (l < 26) return true; if (p.bot || l > R) return false; const e = w.eye(p); return w.col.los(e.x, e.y, e.z, x, y + 1.3, z); });

/** Försöker skicka en kund till luckan, från en plats som ingen ser. 1 = på väg, 0 = ingen bra plats just nu, -1 = det gick inte att komma fram därifrån. */
export function skicka(w: World, d: DepS): number {
  const [fx, fz] = ut(d, 0, FRAM), v0 = w.rng.next() * 6.283, slump = 9 + 14 * (d.ku?.miss ?? 0); let b: { x: number; z: number; v: number } | null = null;
  for (let i = 0; i < 16; i++) for (const r of [46, 60, 76]) { const v = v0 + i * 0.3927, x = fx + Math.sin(v) * r, z = fz + Math.cos(v) * r, y = w.col.height(x, z); if (Math.abs(x) > 285 || Math.abs(z) > 285 || y < 0) continue; const n = Math.max(0, roadEdge(w.m, x, z)) + r * 0.12 + w.rng.next() * slump; if ((!b || n < b.v) && !ses(w, x, y, z, 110)) b = { x, z, v: n }; }
  const s = b && w.grid.spot(b.x, b.z, 3); if (!s) return 0; /* först utåt: är tomten stängd tar det slut nästan direkt */ if (!w.grid.path(fx, fz, s[0], s[1], 7000, 2, true) || !w.grid.full) return -1; const p = w.grid.path(s[0], s[1], fx, fz, 9000, 2, true); if (!p || !w.grid.full) return -1;
  const S = stamkund(w.kund.vem++), h = w.grid.h[w.grid.idx(s[0], s[1])]!, a = w.addActor('ped', CIV, S.namn, S.look, s[0], h, s[1], yawTo(s[0], s[1], p[0]![0], p[0]![1])); a.key = 'kund'; a.npc = nyNpc(s[0], h, s[1], a.yaw, -1); a.ai = { d: d.id, st: 0, p, i: 0, hem: [...p.slice(0, -1).reverse(), s], t: 0, fast: 0, nr: 0, kop: null, klar: false, rakn: false } satisfies Gast; return 1;
}

/** En gång i sekunden: nya kunder, läget i varje lucka och det som laget får höra. */
export function stepKunder(w: World): void {
  const D: DepS[] = []; for (const d of w.deps.values()) if (d.k === 'saljlucka') D.push(d); const G = kunder(w), K = w.kund; if (!D.length && !G.length) return;
  for (const a of G) { const g = gast(a)!; if (a.st === DEAD && !g.rakn) { g.rakn = true; rykte(w, -0.3); const d = w.deps.get(g.d), b = d && basVid(w, d); if (b) addEv(w, b, 8, 'kunder'); } }
  const oppna: DepS[] = []; let fler = 2 + Math.round(2 * K.rykte);
  for (const d of D) {
    const u = (d.ku ??= nyLuck()), b = basVid(w, d), pa = G.filter((a) => a.st === OK && gast(a)!.d === d.id && gast(a)!.st < 3).length, fast = b?.state === 'raid' || b?.state === 'wait'; const st = !d.on ? L_STANGD : fast ? L_RAZZIA : !varor(d).length ? L_SLUT : u.sp > w.t ? L_POLIS : pa ? L_KUNDER : u.nej > w.t ? L_VAG : L_OPPEN;
    if (st !== u.st || pa !== u.pa) { u.st = st; u.pa = pa; w.mark('D', d.id); } if (st === L_OPPEN || st === L_KUNDER) oppna.push(d);
  }
  if (!oppna.length) K.nasta = Math.max(K.nasta, 12); else if ((K.nasta -= 1) <= 0) {
    for (const a of G) if (a.st === OK && gast(a)!.st < 3) fler--; if (fler <= 0) K.nasta = 5; else {
      const d = w.rng.pick(oppna), u = d.ku!, r = skicka(w, d), h = w.hour; if (r > 0) { u.miss = 0; u.nej = 0; K.nasta = lerp(46, 24, K.rykte) * (h >= 17 || h < 3 ? 0.75 : h > 5 && h < 10 ? 1.3 : 1) * (w.rain > 0.4 ? 1.25 : 1) * w.rng.range(0.75, 1.25); }
      else if (r < 0 && ++u.miss > 4) { u.miss = 0; u.nej = w.t + 26; K.nasta = 14; w.saga('luckvag', 90, CRIME, 'Kunderna hittar ingen väg fram till säljluckan. Öppna en grind eller lämna en glipa i muren.', 'bad'); } else K.nasta = r < 0 ? 1 : 3;
    }
  }
  if (K.n && w.t - K.sagt > 38) { K.sagt = w.t; w.team(CRIME, `Säljluckan: ${K.n} ${K.n > 1 ? 'kunder' : 'kund'}, ${kr(K.sum)}`, 'money'); K.n = K.sum = 0; }
}

// ---------- En kund ----------
/** Går längs sin väg. Svarar true när den är slut. */
function gaVagen(w: World, a: Actor, g: Gast, run: boolean, near: boolean, dt: number): boolean {
  const q = g.p[g.i]; if (!q) return true; const l = dist2(a.mv.x, a.mv.z, q[0], q[1]);
  if (!near) { /* ingen är i närheten: glid fram utan att räkna på krockar */ const s = (run ? SPRING : FART) * dt; a.yaw = yawTo(a.mv.x, a.mv.z, q[0], q[1]); a.mv.vx = a.mv.vz = 0; if (l <= s) { a.mv.x = q[0]; a.mv.z = q[1]; g.i++; } else { a.mv.x += ((q[0] - a.mv.x) / l) * s; a.mv.z += ((q[1] - a.mv.z) / l) * s; } const k = w.grid.idx(a.mv.x, a.mv.z); if (k >= 0) { w.grid.cell(k); a.mv.y = w.grid.h[k]!; } return g.i >= g.p.length; }
  if (walk(w, a, q[0], q[1], run, true, run ? JAGAD : GANG) < 0.6) g.i++; if (Math.hypot(a.mv.vx, a.mv.vz) < 0.4) g.fast += dt; else g.fast = Math.max(0, g.fast - dt * 2);
  if (g.fast > 1.6) { g.fast = 0; const e = g.p[g.p.length - 1]!, p = w.grid.path(a.mv.x, a.mv.z, e[0], e[1], 7000, 2, true); if (p && w.grid.full) { g.p = p; g.i = 0; } else if (g.st < 3) hem(w, a, g, true); else g.i++; } return g.i >= g.p.length;
}
/** Vänder om. sur = gick dit förgäves, och det berättar hen för andra. */
function hem(w: World, a: Actor, g: Gast, sur: boolean): void {
  if (sur) { rykte(w, -0.06); const d = w.deps.get(g.d); w.saga('lucksur', 70, CRIME, !d ? 'En kund kom till en lucka som inte finns kvar' : d.on ? 'Kunderna går hem tomhänta. Fyll på säljluckan!' : 'Kunderna möts av en stängd lucka och går hem', 'bad'); }
  g.st = 3; g.t = 0; g.fast = 0; g.i = 0; /* börja vid den punkt på hemvägen som ligger närmast, om man vänder mitt på vägen */ let b = 0, bd = 1e9; g.hem.forEach((q, i) => { const l = dist2(q[0], q[1], a.mv.x, a.mv.z); if (l < bd) { bd = l; b = i; } }); g.p = g.hem.slice(b); if (g.p.length > 1 && bd > 1) { const [p, q] = [g.p[0]!, g.p[1]!]; if (dist2(a.mv.x, a.mv.z, q[0], q[1]) < dist2(p[0], p[1], q[0], q[1])) g.p.shift(); }
}
function fly(w: World, a: Actor, g: Gast): void { if (g.st < 3) hem(w, a, g, false); g.st = 4; g.t = 0; if (w.rng.chance(0.5)) w.snd('gasp', a.mv.x, a.mv.y + 1.5, a.mv.z, 22, 0.8); }
/** Hur många i kön står före? */
const fore = (w: World, g: Gast): number => { let n = 0; for (const a of w.actors.values()) { const q = gast(a); if (q && q !== g && q.d === g.d && a.st === OK && (q.st === 1 || q.st === 2) && q.nr < g.nr) n++; } return n; };

export function stepKund(w: World, a: Actor, n: NpcState, dt: number, near: boolean): void {
  const g = gast(a)!, d = w.deps.get(g.d); if (n.mood === 2) { n.mood = 0; if (g.st !== 4) fly(w, a, g); } g.t += dt;
  if (g.st < 3 && !d) hem(w, a, g, true);
  if (w.tick % 6 === a.id % 6) { const q = polis(w, a); if (q) { if (g.st < 3) { if (d?.ku) d.ku.sp = w.t + 20; rykte(w, -0.02); w.saga('luckpolis', 60, CRIME, 'En kund såg polis nära luckan och vände', 'bad'); if (q.l < 10) fly(w, a, g); else hem(w, a, g, false); } else if (g.st === 3 && g.kop && q.l < 14 && !g.klar) fly(w, a, g); } if (g.st < 3 && d?.ku?.st === L_RAZZIA) fly(w, a, g); }
  switch (g.st) {
    case 0: { const [x, z] = kundPlats(d!, 0); if (gaVagen(w, a, g, false, near, dt) || dist2(a.mv.x, a.mv.z, x, z) < 3.4) { if (g.st !== 0) break; g.st = 1; g.t = 0; g.nr = ++w.kund.lapp; } break; }
    case 1: {
      const i = fore(w, g), [x, z] = kundPlats(d!, i), l = dist2(a.mv.x, a.mv.z, x, z); if (l > 0.28 && g.t < 60) { if (near) walk(w, a, x, z, false, true, GANG); else { a.mv.x = x; a.mv.z = z; } } if (l < 0.6) { a.yaw = dampAngle(a.yaw, yawTo(a.mv.x, a.mv.z, d!.x, d!.z), 7, dt); if (l <= 0.28) a.mv.vx = a.mv.vz = 0; }
      if (i === 0 && (l <= 0.28 || (l < 0.7 && g.t > 4)) && g.t > 0.5 && d!.on && varor(d!).length) { g.st = 2; g.t = 0; w.snd('pling', d!.x, d!.y + 0.2, d!.z, 30); } else if (g.t > (i ? 40 : 9)) hem(w, a, g, true); break;
    }
    case 2: {
      a.mv.vx = a.mv.vz = 0; a.yaw = dampAngle(a.yaw, yawTo(a.mv.x, a.mv.z, d!.x, d!.z), 7, dt); if (!d!.on || (!g.kop && !varor(d!).length)) { a.sel = -1; g.st = 1; g.t = 3; break; }
      if (g.t > 1 && a.sel < 0) { a.inv[0] = mk('dirty', 200); a.sel = 0; } if (g.t > 2.3 && !g.kop) handla(w, a, g, d!); if (g.t > 3.2) hem(w, a, g, false); break;
    }
    default: {
      if (a.sel === 0 && g.t > 8) a.sel = -1; /* ner i fickan */ if (gaVagen(w, a, g, g.st === 4 && g.t < 14, near, dt) || (g.t > 12 && g.i > 0)) { if (!ses(w, a.mv.x, a.mv.y, a.mv.z, 90)) { w.removeActor(a); return; } if (g.i >= g.p.length) { /* någon tittar: fortsätt bort */ const v = Math.atan2(a.mv.x - (d?.x ?? n.home.x), a.mv.z - (d?.z ?? n.home.z)) + w.rng.range(-0.7, 0.7), s = w.grid.spot(a.mv.x + Math.sin(v) * 24, a.mv.z + Math.cos(v) * 24, 4), p = s && w.grid.path(a.mv.x, a.mv.z, s[0], s[1], 3000, 2, true); g.p = p ?? []; g.i = 0; if (!p) a.mv.vx = a.mv.vz = 0; } }
    }
  }
}

/** Köpet: varan ut genom luckan, pengarna i kassan. */
function handla(w: World, a: Actor, g: Gast, d: DepS): void {
  const K = w.kund, i = w.rng.pick(varor(d)), it = d.s![i]!, k = it.k, [lo, hi] = LUCKA_VAROR[k]!, n = Math.min(it.n, w.rng.int(lo, hi)), sum = luckPris(k, K.rykte) * n, u = d.ku!; it.n -= n; if (it.n <= 0) d.s![i] = null; addTo(d.s!, 'dirty', sum, undefined, undefined, [KASSA]);
  g.kop = { k, n }; a.inv[0] = mk(k, n); a.sel = 0; u.n++; u.sum += sum; K.n++; K.sum += sum; rykte(w, 0.02 * (1 - 0.5 * K.rykte)); w.mark('D', d.id); w.snd('cash', d.x, d.y + 0.4, d.z, 16);
  w.sellRest += sum; if (w.sellRest >= 3000) { const p = Math.floor(w.sellRest / 3000); w.sellRest -= p * 3000; w.score(CRIME, p, 'Affärer i luckan'); } const e = w.actors.get(d.own); if (e?.kind === 'pl') { e.stats.earn += sum; w.stat(e, 'kund'); if (k === 'moon') w.stat(e, 'sprit', sum); }
  const b = basVid(w, d); if (!b) return; addEv(w, b, 1, 'kunder');
  for (const p of w.players(COP)) if (p.st === OK && sagKopet(w, p, a)) { addEv(w, b, 5, 'kunder'); w.toast(p, 'Du såg en kund handla i luckan. (+5 bevis)', 'cop'); }
  if (--K.ring <= 0) { K.ring = w.rng.int(5, 8); addEv(w, b, 3, 'tips'); const v = w.rng.next() * 6.283, r = 12 + w.rng.next() * 26; w.team(COP, `Boende undrar vart alla är på väg i ${w.place(b.x, b.z)}. Folk kommer därifrån med påsar.`, 'cop', 'Sambandscentralen'); w.emit({ e: 'ping', tm: COP, x: d.x + Math.sin(v) * r, y: d.y, z: d.z + Math.cos(v) * r, k: 'tip', r: 48 }); }
}
/** Ser polisen köpet, med egna ögon eller med drönaren? */
function sagKopet(w: World, p: Actor, a: Actor): boolean { const q = p.dr ? w.dron.get(p.dr) : null; if (q) return Math.hypot(q.x - a.mv.x, q.y - a.mv.y, q.z - a.mv.z) < 55 && w.col.los(q.x, q.y - 0.1, q.z, a.mv.x, a.mv.y + 1.5, a.mv.z); return dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) < 70 && w.facing(p, a.mv.x, a.mv.z, 0.5) && w.sees(p, a, 70); }

// ---------- Polisen ----------
const pekar = (w: World, d: DepS, r: number, fel: number): void => { const v = w.rng.next() * 6.283; w.emit({ e: 'ping', tm: COP, x: d.x + Math.sin(v) * fel, y: d.y, z: d.z + Math.cos(v) * fel, k: 'tip', r }); };
/** Kroppsvisitation. Den som har handlat har varorna på sig och pekar ut huset. */
export function visitera(w: World, a: Actor, b: Actor): void {
  const g = gast(b), d = g && w.deps.get(g.d), bas = d && basVid(w, d); if (!g || g.klar) return; g.klar = true; w.stat(a, 'vis');
  if (g.kop) {
    const { k, n } = g.kop, e = bas ? 9 : 0; g.kop = null; take(b.inv, k, n); b.sel = -1; w.giveOrDrop(a, 'evid', 1); w.snd('seize', a.mv.x, a.mv.y + 1, a.mv.z, 16); rykte(w, -0.05); if (bas) addEv(w, bas, e, 'kunder'); if (d) pekar(w, d, 10, 0);
    w.toast(a, `${b.name} hade ${n} × ${itemName(k).toLowerCase()} på sig${d ? ` och pekar ut en lucka i ${w.place(d.x, d.z)}. (+${e} bevis)` : '.'}`, 'cop'); w.saga('luckvisit', 40, CRIME, 'Polisen har stoppat en av era kunder', 'bad');
  } else if (d && w.rng.chance(dist2(d.x, d.z, b.mv.x, b.mv.z) < 30 ? 0.75 : 0.4)) { if (bas) addEv(w, bas, 4, 'kunder'); pekar(w, d, 40, 24); w.toast(a, `${b.name}: ${w.rng.pick(['Jag skulle bara köpa lite…', 'Okej, okej. De säljer ur ett fönster.', 'Alla går ju dit!'])} (+4 bevis)`, 'cop'); }
  else w.toast(a, `${b.name}: ${w.rng.pick(['Jag är ute och går. Är det förbjudet?', 'Jag plockar svamp.', 'Letar efter min hund.'])}`, 'info');
  hem(w, b, g, false);
}
/** Vad som ligger framme, för modellen: 1 påsar, 2 lös weed, 4 flaskor, 8 pengar. */
export const hyllan = (d: DepS): number => { let v = 0; for (const q of d.s!) if (q) v |= q.k === 'pack' ? 1 : q.k === 'weed' ? 2 : q.k === 'moon' ? 4 : 8; return v; };
/** Vad det kostar ur anslaget att handla i luckan i civila kläder. */
export const provPris = (w: World, d: DepS): number => { const i = varor(d)[0]; return i === undefined ? 0 : luckPris(d.s![i]!.k, w.kund.rykte); };
/** Polis i civila kläder handlar i luckan. Pengarna hamnar i de kriminellas kassa, och påsen blir bevis. */
export function provkop(w: World, a: Actor, d: DepS): void {
  const i = varor(d)[0], u = d.ku; if (i === undefined || !d.on || !u) { w.toast(a, 'Det är slutsålt', 'info'); return; } const pris = provPris(w, d); if (w.budget < pris) { w.toast(a, 'Anslaget räcker inte', 'bad'); return; } const it = d.s![i]!, k = it.k; if (--it.n <= 0) d.s![i] = null; w.budget -= pris; addTo(d.s!, 'dirty', pris, undefined, undefined, [KASSA]); u.prov = w.t + 100; w.mark('D', d.id); w.mark('w', 0); w.giveOrDrop(a, 'evid', 1); w.snd('cash', d.x, d.y + 0.4, d.z, 12);
  const b = basVid(w, d); if (b) addEv(w, b, 15, 'kunder'); pekar(w, d, 10, 0); w.toast(a, `Provköp: 1 × ${itemName(k).toLowerCase()} för ${kr(pris)}. (+15 bevis)`, 'cop'); if (w.rng.chance(0.5)) w.later.push({ t: w.t + 14 + w.rng.next() * 12, f: () => w.team(CRIME, 'En av kunderna i luckan ställde ovanligt många frågor…', 'bad', 'Kontakten') });
}
/** De kriminella rånade sin egen kund. Sånt pratas det om. */
export function ranad(w: World, b: Actor): void { const g = gast(b); if (!g) return; rykte(w, -0.25); g.kop = null; b.sel = -1; fly(w, b, g); w.saga('luckran', 30, CRIME, 'Ryktet går: ni rånar era egna kunder', 'bad'); }
