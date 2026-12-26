/** Polisbottarna: patrullerar, rycker ut, spanar mot hus, jagar, griper och gör razzia. */
import { FOLK } from './npc.ts';
import { dist2 } from '../math.ts';
import { ARMORY } from '../data/items.ts';
import { DEPLOY } from '../data/build.ts';
import { F_MOVE } from '../world/collide.ts';
import { COP, CRIME, DEAD, DOWN, JAIL, OK, S_VEST, type Actor, type Base, type Cont, type DepS } from './types.ts';
import { count, nItems } from './inv.ts';
import { command } from './uses.ts';
import { inCity, onRoad, type Bot, type Gen, type Want } from './botcore.ts';
import { revive, rummage } from './botcrime.ts';
import { requestWarrant, seizeCap, seizeKvar } from './police.ts';
import { hitta } from './tunnel.ts';
import { hogt, slaSig, till, uppe } from './vaning.ts';
import { hal, jagaNere, utgang, vakta } from './botgang.ts';
import { dronMal, flygklar, skjutNer, sokUppifran, spanaFran, tappad } from './botdron.ts';
import { kundMedPase, stoppaKund } from './botlucka.ts';
import type { World } from './world.ts';

const taken = (b: Bot, k: string) => { const c = b.mind.claims.get(k); return !!c && c.by !== b.a.id && c.t > b.w.t && b.w.actors.has(c.by); };
const CRIMES = new Set(['hgrab', 'hpick', 'hdrill', 'pick', 'drill', 'van', 'mug', 'carpick', 'strip', 'load']);
const human = (w: World) => w.players(COP).some((p) => !p.bot);
/** Finns det skälig misstanke mot personen just nu? */
export function suspect(b: Bot, q: Actor): boolean {
  const { w, a } = b, M = b.mind; if (q.st === DOWN) return true; const base = w.bases.some((r) => r.state === 'raid' && dist2(r.x, r.z, q.mv.x, q.mv.z) < r.r + 16); const c = q.car ? w.cars.get(q.car) : null; const hit = a.lastHit === q.id && w.t - a.lastHitT < 8;
  if (q.wanted >= 1 || w.armed(q) || (q.mask && inCity(q.mv.x, q.mv.z)) || (q.act && CRIMES.has(q.act.k)) || base || hit || (c && c.team === COP)) { M.tips.set('s' + q.id, w.t); return true; } return w.t - (M.tips.get('s' + q.id) ?? -99) < 20;
}
export function copScan(b: Bot): void {
  const { w, a } = b; let o: Actor | null = null, bs = 1e9; b.foes = 0;
  const R = w.bases.find((q) => q.state === 'raid' && b.dist(q.x, q.z) < q.r + 40);
  for (const q of w.players(CRIME)) { if (q.gone || q.st === DEAD || q.st === JAIL) continue; const d = b.dist(q.mv.x, q.mv.z); /* den som flyger drönaren tittar i skärmen */ if ((a.dr && d > 26 && a.lastHit !== q.id) || d > (q.car && b.foe !== q.id ? 60 : 115) || w.dold(q, a) || !b.sees(q) || !suspect(b, q)) continue; if (R && q.st === OK && d > 20 && !(d < 50 && w.armed(q)) && !(a.lastHit === q.id && w.t - a.lastHitT < 6)) continue; if (q.st === OK) b.foes++; const s = d * (q.st === DOWN ? 0.6 : 1) * (a.lastHit === q.id && w.t - a.lastHitT < 4 ? 0.5 : 1); if (s < bs) { bs = s; o = q; } } if (o) { b.spot(o); b.say(o.st === DOWN ? `Misstänkt ligger vid ${w.place(o.mv.x, o.mv.z)}` : `Jag ser ${o.mask ? 'en maskerad' : 'en misstänkt'} vid ${w.place(o.mv.x, o.mv.z)}`, 45, 'cop'); } else b.vis = false;
  // En mossig lucka i skogen syns bara på nära håll
  if (w.col.gangar.length && !a.car && !a.mv.tn && w.rng.chance(0.04)) for (const d of w.deps.values()) if (d.k === 'tunnel' && d.v === 1 && !d.hitt && d.team === CRIME && b.dist(d.x, d.z) < 2.6 && Math.abs(d.y - a.mv.y) < 1.5) hitta(w, d, a);
  // Hus vi kört förbi stannar i minnet
  const l = w.bases; if (l.length) { const q = l[w.tick % l.length]!; if (!b.mind.known.has(q.id) && b.dist(q.x, q.z) < 62) { const e = w.eye(a); if (w.col.los(e.x, e.y + 0.5, e.z, q.x, q.y + 2.6, q.z, F_MOVE) || b.dist(q.x, q.z) < q.r + 9) { b.mind.known.add(q.id); b.say(`Det står ett hus vid ${w.place(q.x, q.z)}. Vi borde kolla det.`, 120, 'cop'); } } }
}
function* cuff(b: Bot, q: Actor): Gen { const { w } = b; b.claim('cuff' + q.id, 12); const t = w.t + 14; while (w.t < t && !q.car && (q.st === DOWN || (q.st === OK && (q.stun > 0.2 || q.hands)))) { if (yield* b.use('cuff', q.id, q.mv.x, q.mv.y + 0.5, q.mv.z, 1.9, { t: 8 })) { b.drop('cuff' + q.id); b.say(`${q.name} är gripen!`, 10, 'good'); return true; } yield; } b.drop('cuff' + q.id); return false; }
/** Hur mycket närmare punkten vi kommer om vi kör vägen dit och går sista biten. */
const gain = (b: Bot, x: number, z: number) => { const R = onRoad(b.w.m, x, z); return b.dist(x, z) - dist2(R.x, R.z, x, z); };
/** Så länge letar vi efter någon som kommit utom synhåll. */
const keen = (b: Bot, car: boolean) => (car ? [7, 10, 14] : [6, 8, 11])[b.skill]!;
/** Den vi jagar är på en annan våning. Dörrar får bara slås in när det är razzia. */
function* efter(b: Bot): Gen { const { w, a } = b, R = w.bases.some((r) => r.state === 'raid' && dist2(r.x, r.z, b.fx, b.fz) < r.r + 10); if (!(yield* till(b, b.fx, b.fy + 1, b.fz, 3, { bryt: R, stop: () => (b.vis && b.dist(b.fx, b.fz) < 7 && Math.abs(b.fy - a.mv.y) < 1.6) || w.t - b.seen > keen(b, false) })) && !b.vis) b.shun('upp', 9); return true; }
const annan = (b: Bot): boolean => b.dist(b.fx, b.fz) < 13 && !b.a.car && !b.shunned('upp') && (uppe(b) || (Math.abs(b.fy - b.a.mv.y) > 1.9 && hogt(b.w, b.fx, b.fy + 1, b.fz)));
/** Jakt till fots och i bil tills någon grips eller försvinner. */
export function* chase(b: Bot): Gen {
  const { w, a } = b, t0 = w.t; let next = 0;
  while (w.t - t0 < 150 && a.st === OK) {
    yield* b.beat(); const q = b.target(); if (!q) return true; const lost = w.t - b.seen, d = b.dist(q.mv.x, q.mv.z), easy = !q.car && (q.st === DOWN || q.stun > 0.6 || q.hands) && (!a.mv.tn || a.mv.tn === q.mv.tn); /* jakten fortsätter under jorden */ if (!easy && (a.mv.tn ? !b.vis || (d > 7.5 && !w.armed(q)) : lost > 0.6 && hal(b))) { yield* jagaNere(b, q); if (a.mv.tn || w.t - b.seen <= keen(b, false)) continue; return false; } if (lost > keen(b, !!a.car)) return false;
    if (easy && d < 60) { if (a.car) { yield* b.alight(); continue; } if (!(yield* cuff(b, q))) yield* b.wait(0.2); continue; }
    if (q.car) { const c = w.cars.get(q.car)!, v = Math.hypot(c.vx, c.vz); if (d < 9 && v < 2.4) { if (a.car) { yield* b.alight(); continue; } yield* b.use('drag', q.id, c.x, c.y + 0.9, c.z, 2.7, { t: 4, own: c.id }); continue; } if (a.car && a.seat === 0) { if (!b.car()!.siren) command(w, a, 'siren', []); yield* b.drive(q.mv.x, q.mv.z, 3, { fast: true, t: 40, chase: () => (q.car ? q : null), goal: () => [b.fx, b.fz], stop: () => { const k = q.car ? w.cars.get(q.car) : null; return !k || w.t - b.seen > keen(b, true) || (b.dist(k.x, k.z) < 8.5 && Math.hypot(k.vx, k.vz) < 2); } }); continue; } if (a.car) { yield; continue; } const mine = b.findCar(46); if (mine) { if (yield* b.board(mine)) continue; } if (b.vis && w.armed(q) && d < 45) { b.shoot(q); yield; continue; } b.say(`Misstänkt i bil på väg mot ${w.place(b.fx, b.fz)}!`, 20, 'cop'); yield* b.walk(b.fx, b.fz, 4, { run: true, t: 4 }); continue; }
    if (a.car) { if (d < 24 || a.seat !== 0 || gain(b, b.fx, b.fz) < 14) { yield* b.alight(); continue; } if (!b.car()!.siren) command(w, a, 'siren', []); yield* b.drive(b.fx, b.fz, 12, { fast: true, t: 20, goal: () => [b.fx, b.fz], stop: () => b.dist(q.mv.x, q.mv.z) < 20 || !!q.car || w.t - b.seen > keen(b, true) }); if (!q.car) yield* b.alight(); continue; }
    const armed = w.armed(q) || (a.lastHit === q.id && w.t - a.lastHitT < 9) || (q.wanted >= 3 && b.skill > 0 && d > 12); if (armed) {
      if (a.hp < 36 && b.n('bandage') + b.n('medkit') > 0 && w.t > next) { next = w.t + 15; const c = b.cover(b.fx, b.fy, b.fz, 11); if (c && (yield* b.walk(c[0], c[1], 0.8, { run: true, t: 5 }))) yield* b.heal(62); continue; }
      if (b.vis) { b.shoot(q); b.dance(q, 14); yield; continue; } b.reload(); if (lost < 1.6) { b.lookAt(b.fx, b.fy + 1.3, b.fz); yield; continue; } if (a.mv.tn) { yield* jagaNere(b, q); continue; } if (annan(b)) { yield* efter(b); continue; } yield* b.walk(b.fx, b.fz, 2, { t: 3, stop: () => b.vis }); if (!b.vis && b.dist(b.fx, b.fz) < 3) yield* b.idle(1.2); continue;
    }
    if (d > 45 && gain(b, b.fx, b.fz) > 35) { const c = b.findCar(20); if (c && (yield* b.board(c))) continue; } const zap = (a.inv.find((s) => s?.k === 'taser')?.d ?? 0) > 0 || b.n('atz') > 0; if (!b.vis || d > 9) b.mem.zap = w.t; if (b.vis && d < 0.8 && !a.mv.tn) { /* står vi på varandra går det varken att sikta eller sätta på bojor */ const v = d > 0.1 ? Math.atan2(a.mv.x - q.mv.x, a.mv.z - q.mv.z) : a.id * 2.4; b.lookAt(q.mv.x, q.mv.y + 1.1, q.mv.z); b.go(Math.sin(v), Math.cos(v)); yield; continue; } if (b.vis && d < 8.2 && zap) { if (w.t - (b.mem.zap ?? 0) > [1, 0.6, 0.2][b.skill]!) b.shoot(q, { taser: true }); else b.lookAt(q.mv.x, q.mv.y + 1.1, q.mv.z); if (d > 4.5) b.go(q.mv.x - a.mv.x, q.mv.z - a.mv.z); yield; continue; } if (b.vis && d < 2.4) { b.melee(q); b.go(q.mv.x - a.mv.x, q.mv.z - a.mv.z, true); yield; continue; }
    if (a.mv.tn) { yield* jagaNere(b, q); continue; } if (annan(b)) { yield* efter(b); continue; } const lead = Math.min(1.2, d * 0.05); yield* b.walk(b.fx + (b.vis ? q.mv.vx * lead : 0), b.fz + (b.vis ? q.mv.vz * lead : 0), 1.2, { run: true, t: 1.1, stop: () => b.vis && b.dist(q.mv.x, q.mv.z) < 8 && zap });
  } return true;
}

// ---------- Razzia ----------
/** Bryter sig fram till en punkt. Slår sönder det som står i vägen. */
function* breach(b: Bot, x: number, z: number, r: number, stop: () => boolean): Gen {
  const { w, a } = b, end = w.t + 90; let p: [number, number][] | null = null, i = 0, stuck = 0, cx = a.mv.x, cz = a.mv.z, ck = w.t + 1;
  while (w.t < end && a.st === OK && !stop()) {
    yield* b.beat(); if (a.car) { yield* b.alight(); continue; } if (b.dist(x, z) < r) return true; if (!p || i >= p.length) { p = w.grid.path(a.mv.x, a.mv.z, x, z, 14000, 2, true, true); i = 0; if (!p) return false; yield; if (!p.length) return false; }
    const q = p[i]!, dx = q[0] - a.mv.x, dz = q[1] - a.mv.z, d = Math.hypot(dx, dz); if (d < 0.5) { i++; continue; }
    let own = 0, hx = 0, hz = 0, hy = 0; for (const h of [0.95, 1.6]) { const s = w.col.raycast(a.mv.x, a.mv.y + h, a.mv.z, dx / d, 0, dz / d, Math.min(1.35, d + 0.35), F_MOVE); if (s?.shape && s.shape.own > 0 && s.shape.own < 1e6 && !w.cars.has(s.shape.own)) { own = s.shape.own; hx = s.x + dx / d * 0.1; hz = s.z + dz / d * 0.1; hy = s.y; break; } }
    if (own) { const r = yield* slaSig(b, own, hx, hy, hz, stop); if (!r) { if (stop() || b.mem.ram === w.t) return false; stuck += 2; } p = null; continue; }
    b.go(dx, dz, d > 4); b.doors(dx, dz); if (w.t > ck) { ck = w.t + 1; if (dist2(a.mv.x, a.mv.z, cx, cz) < 0.4) { p = null; b.i.b |= 1; if (++stuck > 6) return false; } cx = a.mv.x; cz = a.mv.z; } yield;
  } return b.dist(x, z) < r;
}
const holds = (d: DepS) => (d.pl ? d.pl.some((p) => p) : false) || (d.s ? d.s.some((s) => s && HOT.has(s.k)) : false) || (!!DEPLOY[d.k]!.hot && d.k !== 'planter');
const HOT = new Set(['bud', 'weed', 'pack', 'moon', 'jewel', 'gold', 'stolen', 'dirty', 'gpu', 'pistol', 'smg', 'shotgun', 'rifle', 'hunter', 'revolver', 'charge', 'drill']);
export function* raid(b: Bot, id: number): Gen {
  const { w, a } = b; const B = () => w.bases.find((q) => q.id === id && q.state === 'raid'); let q = B(); if (!q) return false; const off = () => !B(); const R = onRoad(w.m, q.x, q.z), an = Math.atan2(R.x - q.x, R.z - q.z); if (b.dist(q.x, q.z) > q.r + 26 && !(yield* b.travel(q.x + Math.sin(an) * (q.r + 9), q.z + Math.cos(an) * (q.r + 9), 4, { fast: true, siren: true, stop: off }))) if (off()) return false;
  b.say('Polis! Vi går in!', 60, 'cop'); const no = new Set<number>(); for (let n = 0; n < 40; n++) {
    q = B(); if (!q) return true; if (seizeCap(q) - q.seized <= 0) return true; if (seizeKvar(w, a, q) <= 0) { b.say('Jag håller vakt. Ta resten du!', 90, 'cop'); yield* b.idle(2); continue; } let o: DepS | null = null, bs = 1e9; for (const d of w.deps.values()) { if (d.team !== CRIME || no.has(d.id) || dist2(d.x, d.z, q.x, q.z) > q.r + 6 || !holds(d) || taken(b, 'z' + d.id)) continue; const s = b.dist(d.x, d.z) + Math.abs(d.y - a.mv.y - 0.5) * 2.5 + (DEPLOY[d.k]!.at === 'ceil' ? 6 : 0); if (s < bs) { bs = s; o = d; } } if (!o) break;
    b.claim('z' + o.id, 40); const f = DEPLOY[o.k]!, y = f.at === 'ceil' ? o.y - 0.1 : o.y + Math.min(1.1, f.h * 0.6); if (!(yield* (uppe(b) || hogt(w, o.x, y, o.z) ? till(b, o.x, y, o.z, 1.9, { own: o.id, bryt: true, stop: off }) : breach(b, o.x, o.z, 2.2, off)))) { b.drop('z' + o.id); if (off() || b.mem.ram === w.t) return true; no.add(o.id); continue; } if (!w.deps.has(o.id)) continue; if (!(yield* b.act('seize', o.id, () => b.lookAt(o!.x, y, o!.z)))) { no.add(o.id); if (!(yield* b.use('seize', o.id, o.x, y, o.z, 2.2, { own: o.id, t: 9 })) && off()) return true; else if (w.deps.has(o.id) && !holds(o)) no.add(o.id); } b.drop('z' + o.id);
  } yield* letaLucka(b, id); return true;
}
/** Rummen är tömda. Då känner vi efter i golvet efter en tunnellucka, och slår sönder den om vi har murbräckan. */
function* letaLucka(b: Bot, id: number): Gen {
  const { w } = b, q = w.bases.find((r) => r.id === id && r.state === 'raid'); if (!q) return false; const T = [...w.deps.values()].find((d) => d.k === 'tunnel' && d.team === CRIME && !d.v && dist2(d.x, d.z, q.x, q.z) < q.r + 6 && !b.shunned('lucka' + d.id) && !taken(b, 'lucka' + d.id)); if (!T) return false; b.shun('lucka' + T.id, 400); b.claim('lucka' + T.id, 40);
  if (!T.hitt) { /* under en matta är den svårare att känna */ if ([...w.deps.values()].some((d) => d.k === 'rug' && dist2(d.x, d.z, T.x, T.z) < 1.4) && !w.rng.chance(0.35)) return false; if (!(yield* b.use('sok', T.id, T.x, T.y + 0.1, T.z, 2.1, { own: T.id, t: 14, breach: true }))) return false; }
  if (!b.n('ram')) return true; const e = w.t + 2; while (!b.hold('ram') && w.t < e) yield; return yield* b.use('riv', T.id, T.x, T.y + 0.1, T.z, 2.1, { own: T.id, t: 10 });
}
function* deliver(b: Bot): Gen { const { w } = b, h = w.m.hq.evidence; b.say(`Jag kör in beslagen: ${b.n('evid')} poäng`, 60, 'cop'); if (!(yield* b.travel(h.x, h.z, 2.6, { fast: true, siren: true }))) return false; return yield* b.act('evid', 0, () => b.lookAt(h.x, h.y + 1, h.z)); }

// ---------- Spaning och patrull ----------
/** Går runt ett misstänkt hus på lagom avstånd och samlar bevis. */
function* investigate(b: Bot, q: Base): Gen {
  const { w, a } = b, k = b.mind.known.has(q.id) ? 0 : Math.max(0, 1 - q.ev / 60), x = q.x + q.ox * k, z = q.z + q.oz * k; b.claim('i' + q.id, 120); b.say(`Spanar mot ett hus i ${w.place(q.x, q.z)}`, 90, 'cop'); /* först från luften om det går, sedan till fots för resten */ if (flygklar(b) && !b.shunned('flyg')) { b.shun('flyg', 40); yield* spanaFran(b, x, z, { bas: q, r: q.r + 6 + 14 * k }); b.pr = 48; if (!w.bases.includes(q) || q.state !== 'none' || q.ev >= 60) { b.drop('i' + q.id); b.mind.tips.set('i' + q.id, w.t); return true; } } if (!(yield* b.travel(x + 8, z + 8, 9))) return false; const e = w.t + 42; let an = Math.atan2(a.mv.x - q.x, a.mv.z - q.z), far = 0;
  while (w.t < e && w.bases.includes(q) && q.state === 'none' && q.imm < w.t) { an += 0.75; const r = q.r + 7 + far + Math.sin(an * 2) * 3; const p = w.grid.spot(q.x + Math.sin(an) * r, q.z + Math.cos(an) * r, 3); /* når vi inte fram står det en mur i vägen, då går vi runt längre ut */ if (p && !(yield* b.walk(p[0], p[1], 1.5, { run: false, t: 9, tick: () => { if (w.tick % 60 < 24) b.lookAt(q.x, q.y + 1.5, q.z, 5); } }))) far = Math.min(16, far + 4); yield* b.wait(1.4, () => b.lookAt(q.x, q.y + 1.3, q.z)); if (q.hot <= 0 && w.t > e - 45) { b.shun('i' + q.id, 300); break; } }
  b.drop('i' + q.id); b.mind.tips.set('i' + q.id, w.t); b.shun('i' + q.id, q.state === 'none' ? 80 : 5); return true;
}
function* respond(b: Bot, p: { x: number; y: number; z: number; r: number; t: number }, siren: boolean): Gen {
  const { w } = b; b.say(`Jag åker till ${w.place(p.x, p.z)}`, 40, 'cop'); const s = w.grid.spot(p.x, p.z, 7); if (!(yield* b.travel(s?.[0] ?? p.x, s?.[1] ?? p.z, Math.max(4, p.r * 0.25), { fast: true, siren }))) return false; const n = p.r > 15 ? 4 : 2; for (let i = 0; i < n; i++) { yield* b.idle(2.2); const an = b.rnd(0, 6.28), r = Math.max(6, p.r * b.rnd(0.3, 0.9)), q = w.grid.spot(p.x + Math.cos(an) * r, p.z + Math.sin(an) * r, 4); if (q) yield* b.walk(q[0], q[1], 1.5, { t: 12, run: false }); } return true;
}
/** Finns det en människa bland poliserna får hen första tjing: boten väntar 70 s, och håller sig undan om spelaren redan är nära. */
const ledig = (w: World, c: { x: number; z: number; t: number }): boolean => w.players(COP).every((p) => p.bot || p.st !== OK || (c.t < 130 && dist2(p.mv.x, p.mv.z, c.x, c.z) > 45));
function* job(b: Bot, id: number): Gen { const { w } = b, c = w.calls.find((q) => q.id === id); if (!c) return false; b.claim('job' + id, 90); const s = w.grid.spot(c.x, c.z, 4); if (!(yield* b.travel(s?.[0] ?? c.x, s?.[1] ?? c.z, 2.6))) { b.shun('job' + id, 200); return false; } const ok = yield* b.act('job', id, () => b.lookAt(c.x, c.y + 1.2, c.z)); if (!ok) b.shun('job' + id, 60); return ok; }
function* patrol(b: Bot): Gen {
  const { w, a } = b, M = b.mind, r = w.rng; const talk = [...w.actors.values()].filter((q) => (q.kind === 'ped' || q.kind === 'buyer') && !FOLK.has(q.key) && !q.gone && q.st === OK && q.npc && q.npc.talk < w.t && b.dist(q.mv.x, q.mv.z) < 24)[0]; if (talk && r.chance(0.55) && !a.car) { if (yield* b.use('ask', talk.id, talk.mv.x, talk.mv.y + 1.3, talk.mv.z, 2.3, { t: 12 })) return true; }
  const roll = r.next(); let x: number, z: number, rad = 5; if (roll < 0.4) { const n = r.pick(w.m.nav.filter((q) => inCity(q.x, q.z))); x = n.x; z = n.z; rad = 9; } else if (roll < 0.65) { const v = r.pick(w.m.villages); x = v.buyer.x; z = v.buyer.z; } else { const l = w.m.clearings.map((c, i) => ({ c, i })).filter((q) => (M.been.get(q.i) ?? -1e9) < w.t - 420); const q = l.length ? r.pick(l) : null; if (!q) return false; M.been.set(q.i, w.t); x = q.c.x; z = q.c.z; rad = 16; }
  const s = w.grid.spot(x, z, 6); if (!(yield* b.travel(s?.[0] ?? x, s?.[1] ?? z, rad))) return false; yield* b.idle(r.range(2, 5)); return true;
}
const price = (k: string) => ARMORY.findIndex((q) => q[0] === k);
/** Inköpslista i vapenförrådet. En människa i laget får förtur till anslaget. */
function wish(b: Bot): string[] { const { w, a } = b, o: string[] = []; let m = w.budget - (human(w) ? 900 : 0); const want = (k: string, ok: boolean) => { const p = ARMORY[price(k)]![2]; if (ok && m >= p) { m -= p; o.push(k); } }; const soon = w.bases.some((q) => q.ev > 30 || q.state !== 'none'); const v = a.inv[S_VEST]; want('a9', b.n('a9') < 30); want('bandage', b.n('bandage') < 2); want('atz', b.n('atz') < 3); want('ram', soon && !w.players(COP).some((q) => count(q.inv, 'ram'))); /* en drönare när det finns ett hus att titta på */ want('drone', m >= 1150 && w.bases.some((q) => q.state === 'none' && (q.ev >= 8 || b.mind.known.has(q.id))) && w.t - (b.mind.tips.get('drone') ?? -999) > 420 && ![...w.dron.values()].some((d) => d.team === COP) && !w.players(COP).some((q) => count(q.inv, 'drone'))); want('vest2', !v || (v.d ?? 0) < 45); want('medkit', !b.n('medkit') && m > 500); want('smg', m > 2100 && !b.n('smg') && !b.n('rifle')); want('rifle', m > 4200 && !b.n('rifle')); if (o.includes('rifle')) o.push('a556', 'a556'); return o; }
function* equip(b: Bot): Gen { const { w, a } = b, h = w.m.hq.armory, s = b.stand(h.x, h.y + 1, h.z, 3.4) ?? [h.x, h.z]; if (!(yield* b.travel(s[0], s[1], 1.6))) return false; for (const k of wish(b)) { command(w, a, 'arm', [price(k)]); if (k === 'drone') b.mind.tips.set('drone', w.t); yield* b.wait(0.35, () => b.lookAt(h.x, h.y + 1.2, h.z)); } b.dress(); return true; }

export function copPlan(b: Bot, min: number): Want | null {
  const { w, a } = b, t = w.t, M = b.mind; const mk = (n: string, pr: number, g: () => Gen, hold = pr): Want => ({ n, pr, g, hold }); const danger = b.vis || (t - b.seen < 4 && b.foe !== 0);
  if (min < 88 && danger) { const q = b.target(); if (q && (q.st === OK || (q.st === DOWN && !taken(b, 'cuff' + q.id)))) return mk('jagar', 88, () => chase(b)); }
  if (min < 84) for (const q of w.players(COP)) if (q !== a && q.st === DOWN && b.dist(q.mv.x, q.mv.z) < 70 && !taken(b, 'up' + q.id)) return mk('hjälper', 84, () => revive(b, q)); if (min < 78 && !danger && a.hp < 55 && b.n('bandage') + b.n('medkit') > 0) return mk('lägger om', 78, () => b.heal(80));
  const evid = b.n('evid'), R = w.bases.find((q) => q.state === 'raid'), H = w.m.hq.evidence; if (!evid) b.mem.evT = t; /* för en enda påse kör man inte hela vägen in på en gång */ const lamna = evid > 2 || (evid > 0 && (t - (b.mem.evT ?? t) > 150 || b.dist(H.x, H.z) < 70)); if (min < 77) { const bag = [...w.conts.values()].find((c: Cont) => c.k === 'bag' && c.ev && nItems(c.s) > 0 && b.dist(c.x, c.z) < 60 && !b.shunned('b' + c.id) && !taken(b, 'b' + c.id)); if (bag) { b.claim('b' + bag.id, 20); b.shun('b' + bag.id, 20); return mk('tar beslaget', 77, () => rummage(b, bag)); } }
  if (min < 75 && R && R.t > 110 && t - (b.mem.ram ?? -99) < 40 && !taken(b, 'murbräcka') && wish(b).includes('ram')) return mk('hämtar murbräckan', 75, function* () { b.claim('murbräcka', 90); const ok = yield* equip(b); b.drop('murbräcka'); b.mem.ram = -99; if (ok) b.bad.delete('raid' + R.id); return ok; });
  if (min < 76 && lamna && (!R || evid >= seizeCap(R) * 0.6 || R.t < 30)) return mk('lämnar beslag', 76, () => deliver(b)); if (min < 75 && R && R.t > 40 && !b.shunned('vakt' + R.id) && !taken(b, 'vakt' + R.id) && !b.n('ram') && w.players(COP).some((q) => q !== a && q.st === OK && (q.bot || dist2(q.mv.x, q.mv.z, R.x, R.z) < R.r + 40))) { const d = utgang(b, R.x, R.z, R.r); if (d) return mk('vaktar tunneln', 75, function* () { b.claim('vakt' + R.id, 90); b.shun('vakt' + R.id, 120); return yield* vakta(b, d, () => R.state !== 'raid' || b.vis); }); } if (min < 75 && R && !b.shunned('raid' + R.id)) return mk('razzia', 75, function* () { const ok = yield* raid(b, R.id); if (ok) b.shun('raid' + R.id, 25); return ok; });
  const wt = w.bases.find((q) => q.state === 'wait'); if (min < 73 && wt && b.dist(wt.x, wt.z) > wt.r + 40) { if (!b.n('ram') && w.budget >= 400 && b.dist(w.m.hq.armory.x, w.m.hq.armory.z) < 70 && wish(b).includes('ram')) return mk('hämtar murbräckan', 73, () => equip(b)); return mk('samling', 72, function* () { yield* b.travel(wt.x, wt.z, wt.r + 24, { fast: true, siren: true, stop: () => wt.state === 'raid' && b.dist(wt.x, wt.z) < wt.r + 30 }); while (wt.state === 'wait') yield* b.idle(1); return true; }); }
  if (min < 71 && !R && !wt) { const q = w.bases.find((r) => r.state === 'ready'); if (q && !w.players(COP).some((p) => count(p.inv, 'ram')) && wish(b).includes('ram')) { if (!taken(b, 'murbräcka')) return mk('hämtar murbräckan', 71, function* () { b.claim('murbräcka', 90); const ok = yield* equip(b); b.drop('murbräcka'); return ok; }); } else if (q) { const k = 'warr' + q.id; if (!b.bad.has(k)) b.bad.set(k, t + (human(w) ? 45 : 6 - b.skill * 2)); if (!b.shunned(k)) { requestWarrant(w, a, q.id); b.bad.delete(k); } else if (human(w)) b.say('Bevisen räcker! Begär husrannsakan vid tavlan eller på kartan.', 60, 'cop'); } }
  if (min < 67 && !R && !wt && !danger) { const q = kundMedPase(b); if (q) return mk('stoppar en kund', 67, () => stoppaKund(b, q)); }
  if (min < 66) { let o: (typeof w.pings)[0] | null = null, bs = 1e9; for (const p of w.pings) { if (p.tm !== COP || (p.k !== 'alarm' && p.k !== 'tip' && !(p.k === 'enemy' && w.actors.get(p.a)?.dr))) continue; const age = t - p.t, key = `p${Math.round(p.x / 12)},${Math.round(p.z / 12)}`; if (age > (p.k === 'alarm' ? 70 : 55) || age < [7, 4, 1.5][b.skill]! || b.shunned(key) || (taken(b, key) && (p.k === 'tip' || b.dist(p.x, p.z) > 90))) continue; const s = b.dist(p.x, p.z) + age * 3 - (p.k === 'alarm' ? 130 : 0); if (s < bs) { bs = s; o = p; } } if (o) { const p = o, key = `p${Math.round(p.x / 12)},${Math.round(p.z / 12)}`; const pr = p.k === 'alarm' ? 66 : 60; if (pr > min) return mk('utryckning', pr, function* () { b.claim(key, 80); const ok = yield* respond(b, p, p.k === 'alarm'); b.shun(key, 90); return ok; }); } }
  if (min < 62 && !danger) { const d = dronMal(b); if (d) return mk('skjuter på drönaren', 62, () => skjutNer(b, d)); } if (min < 58 && b.skill > 0 && b.foe && t - b.seen > 4 && t - b.seen < 30 && flygklar(b) && !b.shunned('flyg') && (b.target()?.wanted ?? 0) > 0 && b.dist(b.fx, b.fz) < 120) return mk('letar från luften', 58, function* () { b.shun('flyg', 60); return yield* sokUppifran(b, b.fx, b.fz); }, 70);
  if (min < 56) { const l = w.calls.filter((c) => !b.shunned('job' + c.id) && !taken(b, 'job' + c.id) && b.dist(c.x, c.z) / 7 < c.t && ledig(w, c)).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0]; if (l) return mk('utryckning', 56, () => job(b, l.id)); }
  if (min < 53 && t > (b.mem.eq ?? 25)) { const n = wish(b), far = b.dist(w.m.hq.armory.x, w.m.hq.armory.z); if (n.length && (far < 60 || n.length > 2 || n.includes('ram'))) { b.mem.eq = t + 60; return mk('utrustar', 53, () => equip(b)); } b.mem.eq = t + 8; }
  const luft = flygklar(b) && !b.shunned('flyg'), kollega = !luft && w.players(COP).some((q) => q !== a && q.bot && q.st === OK && ((q.ai as Bot | null)?.pr ?? 99) < 48 && flygklar(q.ai as Bot)); /* den som har en laddad drönare får spana */ if (min < 48 && !kollega) { const l = w.bases.filter((q) => (q.ev >= 8 || M.known.has(q.id)) && q.state === 'none' && q.imm < t && t - (M.tips.get('i' + q.id) ?? -999) > [230, 170, 110][b.skill]! && !b.shunned('i' + q.id) && !taken(b, 'i' + q.id)).sort((p, q) => q.ev - p.ev)[0]; if (l) return mk('spanar', 48, () => investigate(b, l), luft ? 66 : 48); const d = min < 46 ? tappad(b) : null; if (d) return mk('hämtar drönaren', 46, function* () { b.shun('dron' + d.id, 90); return (yield* b.travel(d.x, d.z, 6)) && (yield* b.use('dron', d.id, d.x, d.y, d.z, 2, { t: 20 })); }); } if (min < 20) return mk('patrull', 20, () => patrol(b)); return null;
}
