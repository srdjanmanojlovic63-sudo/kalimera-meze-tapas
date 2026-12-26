/** Bottarna på stadens tak: tar sig upp, över och ner, flyr undan polisen, följer efter och vaktar vägen ner. */
import { dist2 } from '../math.ts';
import { F_SIGHT } from '../world/collide.ts';
import { takNamn } from '../world/takvag.ts';
import { B_CROUCH, B_WALK, LINA } from './move.ts';
import { COP, OK, type Actor } from './types.ts';
import { linLedig, startUse } from './uses.ts';
import { folj, klattra, sok, stup, type Opt, type Punkt } from './vaning.ts';
import { karta, leder, ovan, plats, rutt, tider, vagar, type Fara, type Led, type Plats } from './takkarta.ts';
import { inCity, type Bot, type Gen } from './botcore.ts';

export const har = (b: Bot): Plats => { const m = b.a.mv; return plats(b.w, m.x, m.y, m.z); };
/** Står boten på ett tak, en bro eller en trappa ovanför gatan? */
export const paTaket = (b: Bot): boolean => !b.a.car && !b.a.mv.tn && ovan(har(b));

/** Över taket till en punkt på samma tak, en bit i taget. */
export function* overTak(b: Bot, x: number, y: number, z: number, o: Opt = {}, r = 0.45): Gen {
  const { a } = b, m = a.mv; for (let n = 0; n < 7; n++) {
    const d = b.dist(x, z); if (d <= r && Math.abs(m.y - y) < 1.5) return true; if (o.stop?.() || a.st !== OK) return false;
    const P = yield* sok(b, d < 11 ? (X, Y, Z) => dist2(X, Z, x, z) < r && Math.abs(Y - y) < 1.5 : (X, _Y, Z) => dist2(X, Z, x, z) < d - 8, { x, y: y + 1, z }, { ...o, kant: true }); if (!P || !(yield* folj(b, P, o))) return b.dist(x, z) <= r + 0.3 && Math.abs(m.y - y) < 1.5;
  } return false;
}
/** Tar en enda förbindelse: stegen, trappan, bron eller linan. */
function* ta(b: Bot, q: Led, o: Opt): Gen {
  const { w, a } = b, m = a.mv, v = vagar(w)[q.v]!, till = q.upp ? v.b : v.a, P = (l: readonly (readonly [number, number, number])[]): Punkt[] => l.map(([x, y, z]) => ({ x, y, z }));
  switch (v.k) {
    case 'lina': { if (!q.mitt) { /* ställ dig vid starten, vänd dig åt rätt håll och vänta på din tur: en i taget */ const t0 = w.t; while (w.t - t0 < 9 && (!linLedig(w, v.i) || (w.t - t0 < 1.4 && (b.off(v.b[0], v.b[2]) > 0.35 || Math.hypot(m.vx, m.vz) > 1.2)))) { if (o.stop?.() || a.st !== OK) return false; b.lookAt(v.b[0], v.b[1] + 1, v.b[2], 8); if (b.dist(v.a[0], v.a[2]) > 0.3) { b.go(v.a[0] - m.x, v.a[2] - m.z); b.i.b |= B_WALK; } yield; } if (!startUse(w, a, 'lina', v.i, true)) return false; while (a.act?.k === 'lina') yield; } while (a.st === OK && (m.lad >= LINA || !m.gr)) yield; /* boten vaknar först när den har landat */ return a.st === OK && dist2(m.x, m.z, v.b[0], v.b[2]) < 5; }
    case 'bro': return yield* folj(b, P([till]), o);
    case 'trappa': { const l = [...v.via!, v.b]; if (!q.upp) l.reverse(); if (!q.mitt) return yield* folj(b, P(l), o); /* mitt i trappan: fortsätt från den närmaste avsatsen */ let k = 0, bd = 1e9; l.forEach((p, i) => { const d = dist2(p[0], p[2], m.x, m.z) + Math.abs(p[1] - m.y) * 2; if (d < bd) { bd = d; k = i; } }); return yield* folj(b, P(l.slice(k)), o); }
    case 'stege': { const s = karta(w).s[q.v]; return !!s && (yield* klattra(b, { x: till[0], y: till[1], z: till[2], s, upp: q.upp }, o)); }
  }
}
/** Går en hel rutt: fram till varje förbindelse och över den. */
export function* taLeder(b: Bot, R: readonly Led[], o: Opt = {}): Gen {
  const { w, a } = b; for (const q of R) {
    const v = vagar(w)[q.v]!, p = q.upp ? v.a : v.b, t = q.upp ? v.fran : v.till; if (a.st !== OK || o.stop?.()) return false;
    if (!q.mitt) { if (t >= 0) { if (!(yield* overTak(b, p[0], p[1], p[2], o, 0.3))) return false; } else { if (b.dist(p[0], p[2]) > 60 && !(yield* b.travel(p[0], p[2], 5, { fast: true, stop: o.stop }))) return false; if (!(yield* b.walk(p[0], p[2], 0.5, { run: o.run, stop: o.stop, tick: o.tick }))) return false; } }
    b.trace(`${v.k} ${q.v} ${q.upp ? 'upp' : 'ner'} mot ${takNamn(w.m, q.upp ? v.till : v.fran)}`); if (!(yield* ta(b, q, o))) return false; b.mem.takv = q.v; b.mem['tv' + q.v] = w.t;
  } return true;
}
/** Poliser som boten har koll på: den som jagar, och de den ser nu. */
function kanda(b: Bot): { x: number; y: number; z: number }[] { const { w, a } = b, o: { x: number; y: number; z: number }[] = []; if (b.foe && w.t - b.seen < 60) o.push({ x: b.fx, y: b.fy, z: b.fz }); for (const c of w.players(a.team === COP ? 1 : COP)) if (c.id !== b.foe && c.st === OK && b.dist(c.mv.x, c.mv.z) < 45 && w.sees(a, c, 45)) o.push(c.mv); return o; }
const faror = (b: Bot, r = 11, k = 14): Fara[] => (b.a.team === COP ? [] : kanda(b).map((p) => ({ x: p.x, y: p.y, z: p.z, r, k })));
/** Byter till taket som punkten ligger på, eller ner till marken. Utan x och z duger vilken nedgång som helst. */
export function* bytTak(b: Bot, x: number | undefined, y: number | undefined, z: number | undefined, o: Opt = {}): Gen {
  const { w, a } = b; for (let n = 0; n < 4; n++) {
    const m = a.mv /* ny kropp efter en bilresa */, S = har(b), T: Plats = y === undefined ? { t: -1, v: -1 } : plats(w, x!, y, z!); if (S.v < 0 && S.t === T.t) return true; if (T.v >= 0 && S.v === T.v) return true; if (a.st !== OK || o.stop?.()) return false; if (!m.gr && m.lad <= 0) { yield; n--; if (m.y < -20) return false; continue; }
    const R = rutt(w, S, m.x, m.z, { t: T.t, ...(x === undefined ? {} : { x, z }) }, faror(b), (v) => b.shunned('led' + v)); if (!R) { b.trace(`ingen väg från ${takNamn(w.m, S.t)} till ${takNamn(w.m, T.t)}`); return false; } const f = b.mem.takv; if (yield* taLeder(b, R, o)) continue; if (o.stop?.() || a.st !== OK) return false; /* kom inte fram: prova en annan väg nästa gång */ const q = R.find((r) => r.v !== f) ?? R[0]; if (q) b.shun('led' + q.v, 30); yield;
  } const S = har(b); return S.v < 0 && S.t === (y === undefined ? -1 : plats(w, x!, y, z!).t);
}

// ---------- Flykten ----------
/** Närmaste stege eller trappa från gatan som vi hinner upp för före polisen. −1 = ingen. */
export function flyktUpp(b: Bot): number {
  const { w, a } = b; if (a.car || a.mv.tn || a.hp < 25 || b.shunned('takflykt') || !inCity(a.mv.x, a.mv.z)) return -1; const P = kanda(b); let o = -1, bs = 1e9;
  vagar(w).forEach((v, i) => { if (v.fran >= 0 || v.k === 'lina' || b.shunned('led' + i)) return; const d = b.dist(v.a[0], v.a[2]); if (d > 30) return; const t = w.m.tak.tak[v.till]!; /* inte upp på polishuset, och inte till ett tak man bara kan vända på */ if (t.b?.style === 'modern' && t.b.h > 14 && t.x < -90) return; if (!vagar(w).some((q, j) => j !== i && (q.fran === v.till || (q.till === v.till && q.k !== 'lina')))) return; let c = 60; for (const p of P) c = Math.min(c, dist2(p.x, p.z, v.a[0], v.a[2])); /* på en stege är man ett lätt mål för elpistolen: den vane kräver mer försprång */ if (c < d + (v.k === 'trappa' ? 6 : [6, 10, 14][b.skill]!)) return; const s = d - Math.min(30, c) * 0.35 - (v.k === 'trappa' ? 4 : 0); if (s < bs) { bs = s; o = i; } }); return o;
}
/** Vart härnäst när någon är efter oss uppe på taken? Långt från polisen men nära till hands, och inte tillbaka samma väg. */
function vidare(b: Bot): Led[] | null {
  const { w, a } = b, S = har(b), P = kanda(b), K = karta(w), T = tider(w, S, a.mv.x, a.mv.z, faror(b, 12, 20), (v) => b.shunned('led' + v)); let o = -1, bs = -1e9;
  K.A.forEach((e, i) => { const c = T.d[i]!; if (c > 34 || !T.satt[i] || (e.t === S.t && S.v < 0)) return; let n = 50; for (const p of P) n = Math.min(n, Math.hypot(p.x - e.x, p.z - e.z, (p.y - e.y) * 0.8)); const s = n - c * 1.7 + (vagar(w)[e.v]!.k === 'lina' ? 7 : 0) + (e.t < 0 ? 2 : 0) - ((b.mem['tv' + e.v] ?? -99) > w.t - 45 ? 13 : 0) + b.rnd(0, 6); if (s > bs) { bs = s; o = i; } }); return o < 0 ? null : leder(T, o);
}
/** Ett ställe på samma tak dit den som jagar inte ser, en bit från stegar och kanter. */
function* gom(b: Bot): Gen {
  const { w } = b, S = har(b), A = karta(w).A.filter((e) => e.t === S.t), dold = (x: number, y: number, z: number) => !w.col.los(b.fx, b.fy + 1.6, b.fz, x, y + 0.9, z, F_SIGHT) && !A.some((e) => dist2(e.x, e.z, x, z) < 2.6) && plats(w, x, y, z).t === S.t && ![0, 1, 2, 3].some((k) => stup(w, x + [1, -1, 0, 0][k]!, z + [0, 0, 1, -1][k]!, y)); if (S.v >= 0) return false;
  const P = yield* sok(b, dold, null, { kant: true, stop: () => b.vis }); return !!P && (yield* folj(b, P, { run: true, kant: true, stop: () => b.vis }));
}
/** Uppe på taken med polisen efter sig: byter tak så länge någon ser oss, gömmer sig annars och väntar. Sant = lugnt igen. */
export function* undanTak(b: Bot): Gen {
  const { w, a } = b, t0 = w.t, lugn = b.rnd(14, 24); let gomd = false, blick = 0;
  while (a.st === OK && w.t - t0 < 100) {
    yield* b.beat(); if (!paTaket(b)) return false; const hot = b.vis || w.t - b.seen < 2;
    if (hot) { gomd = false; const R = vidare(b); if (!R) { if (b.vis) b.lookAt(b.fx, b.fy + 1.2, b.fz); yield; continue; } const v = vagar(w)[R[0]!.v]!; if (v.k === 'lina') b.say('Jag tar linan!', 30, 'bad', 'taklina'); else b.say(`Jag är på ${takNamn(w.m, har(b).t)}. Fortsätter över taken.`, 40, 'bad', 'takflykt');
      /* polisen står i vägen: välj om */ const mot = () => { const q = b.target(); if (!b.vis || !q || a.mv.lad > 0) return false; const e = R.at(-1)!, n = vagar(w)[e.v]!, p = e.upp ? n.b : n.a, d = b.dist(q.mv.x, q.mv.z); return d < 9 && Math.abs(q.mv.y - a.mv.y) < 3 && dist2(q.mv.x, q.mv.z, p[0], p[2]) < b.dist(p[0], p[2]) - 2; };
      if (!(yield* taLeder(b, R, { run: true, kant: true, stop: mot })) && !b.vis) b.shun('led' + R[0]!.v, 15); continue; }
    if (w.t - b.seen > lugn && a.hurtT > 6) return true; if (!gomd) { gomd = true; if (yield* gom(b)) b.say('Jag ligger lågt här uppe tills det lugnat sig.', 60, 'crime', 'takgom'); continue; }
    if (w.t > blick) { blick = w.t + b.rnd(1.2, 2.6); b.mem.gy = b.rnd(-0.9, 0.9); } if (a.hp < 70 && b.n('bandage') + b.n('medkit') > 0 && w.t - b.seen > 4) { yield* b.heal(80); continue; } b.i.b |= B_CROUCH; b.look(Math.atan2(-(b.fx - a.mv.x), -(b.fz - a.mv.z)) + (b.mem.gy ?? 0), 0, 3); yield;
  } return a.st === OK;
}

// ---------- Jakten ----------
const malPlats = (b: Bot): Plats => plats(b.w, b.fx, b.fy, b.fz);
/** Polisen: går jakten över taken just nu? */
export const takJakt = (b: Bot): boolean => !b.a.car && !b.a.mv.tn && !b.shunned('takjakt') && (paTaket(b) || (b.foe !== 0 && ovan(malPlats(b))));
/** Radio och öron: kollegan berättar var den misstänkte är, och steg på plåten hörs. */
export function lyssna(b: Bot, q: Actor): void {
  const { w, a } = b; if (b.vis) return; for (const c of w.players(a.team)) { const k = c.ai as Bot | null; if (c === a || c.st !== OK || !c.bot || !k || k.foe !== q.id || k.seen <= b.seen + 0.5) continue; b.seen = k.seen - 0.3; b.fx = k.fx; b.fy = k.fy; b.fz = k.fz; }
  const d = Math.hypot(q.mv.x - a.mv.x, q.mv.y - a.mv.y, q.mv.z - a.mv.z); if (q.st === OK && !q.car && q.noise > d * 1.1 && w.t - b.seen > 0.8) { b.seen = w.t - 0.8; b.fx = q.mv.x + b.rnd(-1, 1); b.fy = q.mv.y; b.fz = q.mv.z + b.rnd(-1, 1); }
}
/** Hänger den misstänkte på en stege eller i luften, för högt upp för att nå? */
export const hanger = (b: Bot, q: Actor): boolean => !q.car && !q.mv.tn && (q.mv.lad > 0 || !q.mv.gr) && Math.abs(q.mv.y - b.a.mv.y) > 2.2 && plats(b.w, q.mv.x, q.mv.y, q.mv.z).v >= 0;
/** Den misstänkte har fått en stöt mitt på stegen och glider ner: vänta nedanför, var sin sida, i stället för att klättra förbi. */
export function* underStegen(b: Bot, q: Actor): Gen {
  const { w, a } = b, v = vagar(w)[plats(w, q.mv.x, q.mv.y, q.mv.z).v]; if (!v || paTaket(b)) { b.lookAt(q.mv.x, q.mv.y + 1, q.mv.z); yield; return true; } const dx = v.a[0] - v.b[0], dz = v.a[2] - v.b[2], l = Math.sqrt(dx * dx + dz * dz) || 1, n = b.mind.claims.get('fot' + q.id)?.by === a.id || b.claim('fot' + q.id, 6) ? 0.4 : -1.5, s = w.grid.spot(v.a[0] + (dx / l) * 1.3 - (dz / l) * n, v.a[2] + (dz / l) * 1.3 + (dx / l) * n, 3) ?? [v.a[0], v.a[2]], stop = () => q.st !== OK || !hanger(b, q) || (b.vis && q.stun < 0.3);
  if (b.dist(s[0], s[1]) > 0.7) yield* b.walk(s[0], s[1], 0.6, { run: true, t: 5, stop }); const t = w.t + 4; while (w.t < t && !stop()) { b.lookAt(q.mv.x, q.mv.y + 1, q.mv.z, 7); yield; } return true;
}
/** Ett steg i jakten över taken. En klättrar efter, den andra vaktar närmaste väg ner. */
export function* jagaTak(b: Bot, q: Actor): Gen {
  const { w, a } = b, m = a.mv, S = har(b), T = malPlats(b), k = 'tak' + q.id, nara = () => b.vis && b.dist(q.mv.x, q.mv.z) < 7.5 && Math.abs(q.mv.y - m.y) < 2.5, bytt = () => { lyssna(b, q); return nara() || malPlats(b).t !== T.t || w.t - b.seen > 32; };
  if (S.v < 0 && S.t === T.t) {
    b.claim(k, 12); const X = b.fx, Y = b.fy, Z = b.fz; if (b.dist(X, Z) > 1.8) { if (!(yield* overTak(b, X, Y, Z, { run: true, stop: () => bytt() || dist2(X, Z, b.fx, b.fz) > 3 }, 1.4)) && !bytt() && dist2(X, Z, b.fx, b.fz) <= 3) b.shun('takjakt', 6); return true; }
    /* framme, och ingen här: se sig om, och gissa sedan på en väg vidare */ const e = w.t + b.rnd(1.2, 2.2), g = a.yaw; while (w.t < e) { if (bytt() || dist2(X, Z, b.fx, b.fz) > 3) return true; b.look(g + Math.sin((w.t - e) * 2.4) * 1.9, -0.05, 5); yield; }
    const A = karta(w).A.map((p, i) => ({ p, i })).filter(({ p, i }) => p.t === S.t && p.v !== b.mem.takv && !b.shunned('gis' + p.v) && !(vagar(w)[p.v]!.k === 'lina' && i & 1)).map((r) => ({ ...r, v: b.rnd(0.4, 1) / (4 + dist2(r.p.x, r.p.z, X, Z)) })).sort((r, s) => s.v - r.v)[0]; if (!A) { b.seen = -99; return true; }
    b.shun('gis' + A.p.v, 25); const o = karta(w).A[A.i ^ 1]!; b.fx = o.x; b.fy = o.y + 0.05; b.fz = o.z; return true;
  }
  if (ovan(T) && !ovan(S) && !b.claim(k, 14)) return yield* vakt(b, q, T, bytt); b.claim(k, 14); if (ovan(T)) b.say(`Misstänkt på ${takNamn(w.m, T.t)}! Jag klättrar efter.`, 30, 'cop', 'takjakt'); const ok = yield* bytTak(b, b.fx, b.fy, b.fz, { run: true, stop: bytt, tick: () => b.claim(k, 14) }); if (!ok && !bytt()) b.shun('takjakt', 8); return ok;
}
/** Väntar en bit från stegen eller trappan som ligger närmast den som flyr. */
function* vakt(b: Bot, q: Actor, T: Plats, bytt: () => boolean): Gen {
  const { w } = b, K = karta(w), D = tider(w, T, b.fx, b.fz), kol = w.players(COP).map((c) => (c.ai as Bot | null)?.mem?.takv ?? -1); let o = -1, bs = 1e9; K.A.forEach((e, i) => { if (e.t >= 0 || !D.satt[i]) return; const c = D.d[i]! + b.dist(e.x, e.z) * 0.12 + (kol.includes(e.v) ? 7 : 0); if (c < bs) { bs = c; o = i; } }); if (o < 0) { b.shun('takjakt', 10); return false; }
  const e = K.A[o]!, v = vagar(w)[e.v]!, dx = v.a[0] - v.b[0], dz = v.a[2] - v.b[2], l = Math.sqrt(dx * dx + dz * dz) || 1, s = w.grid.spot(e.x + (dx / l) * 3.2, e.z + (dz / l) * 3.2, 3) ?? [e.x, e.z]; b.say(`Jag vaktar ${v.k === 'trappa' ? 'trappan' : 'stegen'} ner från ${takNamn(w.m, e.t < 0 ? v.till : e.t)}.`, 30, 'cop', 'takvakt'); const slut = () => { lyssna(b, q); return (b.vis && Math.abs(q.mv.y - b.a.mv.y) < 2.5) || w.t - b.seen > 32; };
  if (b.dist(s[0], s[1]) > 1.6 && !(yield* b.walk(s[0], s[1], 1.4, { run: true, stop: slut }))) { if (!slut()) b.shun('takjakt', 5); return true; } const X = b.fx, Z = b.fz, t = w.t + 12; while (w.t < t && !slut() && dist2(X, Z, b.fx, b.fz) < 9 && !(bytt() && malPlats(b).t < 0)) { const y = 1.4 + (Math.sin(w.t * 0.7) * 0.5 + 0.5) * (v.b[1] - v.a[1]) * 0.75; if (b.vis) b.lookAt(q.mv.x, q.mv.y + 1.2, q.mv.z, 6); else b.lookAt(v.b[0], v.a[1] + y, v.b[2], 3); yield; } return true;
}
