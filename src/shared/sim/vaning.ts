/** Vägar i flera plan: in genom dörren, uppför trappan eller stegen och vidare på övervåningen. Rutnätet i nav.ts känner bara till marken. Vägarna mellan stadens tak ligger i bottak.ts. */
import { DEPLOY } from '../data/build.ts';
import { dist2 } from '../math.ts';
import { F_MOVE, type Shape } from '../world/collide.ts';
import { isWall } from './building.ts';
import { avkliv, B_CROUCH, HALL } from './move.ts';
import { bite, toggleDoor } from './base.ts';
import { COP, OK, type DepS } from './types.ts';
import { count } from './inv.ts';
import { upp } from './botgang.ts';
import { bytTak, overTak, paTaket } from './bottak.ts';
import { ovan, plats } from './takkarta.ts';
import type { Bot, Gen } from './botcore.ts';
import type { World } from './world.ts';

/** En punkt på vägen. s = stegen som leder hit, uppåt eller neråt. slag = något måste slås sönder på vägen hit. */
export interface Punkt { x: number; y: number; z: number; s?: Shape; upp?: boolean; slag?: boolean }
export interface Opt { /** får slå sönder det som står i vägen */ bryt?: boolean; stop?: () => boolean; tick?: () => void; /** saken vi ska till räknas inte som hinder */ own?: number; run?: boolean; /** håller sig en bit från kanten där det är högt ner */ kant?: boolean; /** dit vi ska sedan: då väljs vägen ner åt det hållet */ mot?: [number, number] }
const C = 0.4, R = 13, KROPP = 0.25, T: Shape[] = [], BRYT = [8, 14, 30, 45, 70];

/** Luckan i hålet ovanför stegen. */
const lucka = (w: World, s: Shape): DepS | null => { const x = s.x - s.s * 0.49, z = s.z - s.c * 0.49; for (const d of w.deps.values()) if (DEPLOY[d.k]!.at === 'lucka' && Math.abs(d.x - x) < 0.3 && Math.abs(d.z - z) < 0.3 && Math.abs(d.y - s.y1) < 0.4) return d; return null; };
/** Vad kostar det att stå här? 0 = fritt, −1 = går inte. Dörrar och väggar kostar tiden det tar att slå in dem. */
function hinder(w: World, x: number, z: number, y: number, team: number, bryt: boolean): number {
  const col = w.col; let c = 0; for (const q of col.query(x - KROPP, z - KROPP, x + KROPP, z + KROPP, T)) {
    if (!(q.f & F_MOVE)) continue; const top = col.topAt(q, x, z), bot = q.th > 0 ? top - q.th : q.y0; if (top <= y + 0.5 || bot >= y + 1.7 || !col.overlapXZ(q, x, z, KROPP)) continue; if (q.own <= 0 || q.own >= 1e6) return -1;
    const d = w.deps.get(q.own); if (d) { const f = DEPLOY[d.k]!; if (f.use === 'door' && d.team === team) c += 0.5; else if (bryt && (f.use === 'door' || f.link || d.k === 'barricade' || d.k === 'sandbag')) c += f.use === 'door' ? 9 : 14; else return -1; continue; }
    const p = w.pieces.get(q.own); if (!p || !bryt) return -1; c += BRYT[p.g]! * (p.k === 'racke' || p.k === 'half' ? 0.4 : 1);
  } return c;
}
/** Går det att gå rakt mellan två punkter utan att något är i vägen? */
function rakt(w: World, a: Punkt, b: Punkt, team: number, kant = false): boolean { const L = dist2(a.x, a.z, b.x, b.z), n = Math.ceil(L / 0.3), ux = ((b.x - a.x) / L) * 0.42, uz = ((b.z - a.z) / L) * 0.42; for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t; if (Math.abs(w.col.ground(x, z, 0.18, y + 0.45, 0).y - y) > 0.3 || hinder(w, x, z, y, team, false) !== 0) return false; if (kant && (stup(w, x - uz, z + ux, y) || stup(w, x + uz, z - ux, y))) return false; } return true; }
/** Är det långt ner här? */
export const stup = (w: World, x: number, z: number, y: number, h = 1.3): boolean => y - w.col.ground(x, z, 0.1, y + 0.5, 0).y > h;

/** Söker sig fram i rutor på fyra decimeter, även uppför trappor och stegar. Tänker lite i taget så att världen inte stannar. */
export function* sok(b: Bot, mal: (x: number, y: number, z: number) => boolean, hit: { x: number; y: number; z: number } | null, o: Opt): Generator<void, Punkt[] | null, void> {
  const { w, a } = b, col = w.col, n = Math.ceil(R / C), W = n * 2 + 1, X0 = a.mv.x - n * C, Z0 = a.mv.z - n * C, Y0 = a.mv.y, bryt = !!o.bryt, P: Punkt[] = [], G: number[] = [], F: number[] = [], klar: boolean[] = [], best = new Map<number, number>(), hk: number[] = [], hv: number[] = [];
  const push = (k: number, f: number) => { let i = hk.length; hk.push(k); hv.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hv[p]! <= f) break; hk[i] = hk[p]!; hv[i] = hv[p]!; i = p; } hk[i] = k; hv[i] = f; };
  const pop = (): number => { const r = hk[0]!, k = hk.pop()!, f = hv.pop()!, m = hk.length; if (m) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && hv[c + 1]! < hv[c]!) c++; if (hv[c]! >= f) break; hk[i] = hk[c]!; hv[i] = hv[c]!; i = c; } hk[i] = k; hv[i] = f; } return r; };
  const ny = (p: Punkt, g: number, from: number): void => { const i = Math.round((p.x - X0) / C), j = Math.round((p.z - Z0) / C); if (i < 0 || j < 0 || i >= W || j >= W) return; const key = (j * W + i) * 64 + Math.max(0, Math.min(63, Math.round((p.y - Y0) / 0.9) + 32)), e = best.get(key); if (e !== undefined && (klar[e] || G[e]! <= g)) return; const k = P.length; P.push(p); G.push(g); F.push(from); klar.push(false); best.set(key, k); push(k, g + (hit ? dist2(p.x, p.z, hit.x, hit.z) + Math.abs(p.y + 1 - hit.y) * 0.5 : 0)); };
  ny({ x: a.mv.x, y: a.mv.y, z: a.mv.z }, 0, -1); const stegar = (o.kant ? /* mellan stadens tak är det kartan som bestämmer */ [] : col.stegar).filter((s) => Math.abs(s.x - a.mv.x) < R && Math.abs(s.z - a.mv.z) < R).map((s) => { const L = lucka(w, s), top = avkliv(col, s, s.x - HALL * s.s, s.z - HALL * s.c, 0), x = s.x - s.s * 0.55, z = s.z - s.c * 0.55; return { s, x, z, y: col.ground(x, z, 0.18, s.y0 + 0.5, 0).y, top, pris: !L || L.on ? 4 : L.team === a.team ? 5 : bryt ? (L.k === 'lucka2' ? 26 : 14) : -1 }; }).filter((q) => q.top && q.pris > 0);
  for (let v = 0; hk.length && v < 6000; ) {
    const k = pop(); if (klar[k]) continue; klar[k] = true; const p = P[k]!, g = G[k]!; if (++v % 36 === 0) yield; if (mal(p.x, p.y, p.z)) { const l: Punkt[] = []; for (let i = k; i > 0; i = F[i]!) l.push(P[i]!); l.reverse(); if (!l.length) return [p]; const ut: Punkt[] = []; let i = -1; while (i < l.length - 1) { const fr = i < 0 ? P[0]! : l[i]!; let j = i + 1; if (!l[j]!.s) for (let q = Math.min(l.length - 1, i + 14); q > j; q--) { let ok = true; for (let e = i + 1; e <= q; e++) if (l[e]!.s) { ok = false; break; } if (ok && rakt(w, fr, l[q]!, a.team, o.kant)) { j = q; break; } } ut.push(l[j]!); i = j; } return ut; }
    let kc = 0; if (o.kant) for (let d = 0; d < 4; d++) if (stup(w, p.x + DX[d]! * 0.55, p.z + DZ[d]! * 0.55, p.y)) kc += 0.9;
    for (let d = 0; d < 8; d++) {
      const dx = DX[d]!, dz = DZ[d]!, x = p.x + dx * C, z = p.z + dz * C, y = col.ground(x, z, 0.18, p.y + 0.52, 0).y, fall = p.y - y; if (fall < -0.56 || fall > 4.3) continue; let c = hinder(w, x, z, y, a.team, bryt); if (c < 0) continue; if (fall > 0.52) { const e = hinder(w, x, z, p.y, a.team, bryt); if (e < 0) continue; c += e + 2 + fall; }
      ny({ x, y, z, slag: c > 5 }, g + (dx && dz ? 1.414 : 1) * C + c + kc, k);
    }
    for (const q of stegar) { const t = q.top!; if (Math.abs(p.y - q.y) < 0.6 && dist2(p.x, p.z, q.x, q.z) < 0.45) ny({ x: t.x, y: t.y, z: t.z, s: q.s, upp: true }, g + q.pris, k); else if (Math.abs(p.y - t.y) < 0.3 && dist2(p.x, p.z, t.x, t.z) < 0.45) ny({ x: q.x, y: q.y, z: q.z, s: q.s }, g + q.pris, k); }
  } return null;
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];

/** Slår sönder en dörr, vägg eller lucka. 1 = borta, 0 = går inte, 2 = vänta, någon i laget har murbräckan. */
export function* slaSig(b: Bot, own: number, x: number, y: number, z: number, stop?: () => boolean): Generator<void, 0 | 1 | 2, void> {
  const { w, a } = b; if (!b.n('ram') && !(b.n('pump') && b.n('a12')) && bite(w, own) < 0.5) { /* batongen biter inte på betong och stål */ if (w.players(COP).some((q) => q !== a && q.st === OK && count(q.inv, 'ram') > 0 && b.dist(q.mv.x, q.mv.z) < 40)) { yield* b.wait(1.2, () => b.lookAt(x, y, z)); return 2; } b.mem.ram = w.t; b.say('Det här är för hårt för batongen. Vi behöver murbräckan!', 60, 'cop'); return 0; }
  const f = DEPLOY[w.deps.get(own)?.k ?? '']; b.trace(`slår sönder ${w.deps.get(own)?.k ?? w.pieces.get(own)?.k} på höjden ${y.toFixed(1)}`); b.say(f?.link ? 'Vi bryter oss igenom muren!' : f?.at === 'lucka' ? 'Slår in luckan!' : 'Slår in dörren!', 40, 'cop');
  return (yield* b.smash(x, y, z, () => { const o = w.deps.get(own); /* bara dörrar kan öppnas, en mur eller barrikad måste bort */ return o ? DEPLOY[o.k]!.use === 'door' && !!o.on : !w.pieces.has(own); }, 50, stop)) ? 1 : 0;
}
/** Upp eller ner på en stege. Neråt går man rakt ut över kanten och får tag i den i luften. */
export function* klattra(b: Bot, q: Punkt, o: Opt): Gen {
  const { w, a } = b, s = q.s!, m = a.mv; const L = lucka(w, s); if (L && !L.on) { if (L.team === a.team) { yield* b.wait(0.3, () => b.lookAt(L.x, L.y, L.z)); toggleDoor(w, L, true); } else { if (!o.bryt) return false; for (let i = 0; i < 9; i++) { const r = yield* slaSig(b, L.id, L.x, L.y, L.z, o.stop); if (r === 1) break; if (!r) return false; } } }
  const hx = s.x - HALL * s.s, hz = s.z - HALL * s.c, d0 = dist2(m.x, m.z, hx, hz) || 1, x = q.upp ? s.s : (hx - m.x) / d0, z = q.upp ? s.c : (hz - m.z) / d0; let tag = false; a.kl = true;
  try {
    const end = w.t + 5 + (s.y1 - s.y0) / 1.9; while (w.t < end && a.st === OK) {
      const pa = m.lad > 0; b.steg = { x, z, ner: !q.upp, t: w.tick }; if (q.upp ? m.lad <= 0 && m.gr && m.mt <= 0 && m.y > s.y1 - 0.25 : m.gr && m.y < s.y0 + 0.45) return true; if ((!pa && m.gr && o.stop?.()) || /* föll ner igen */ (tag && !pa && m.gr && q.upp && m.y < s.y1 - 1.2)) return false; tag ||= pa;
      /* W mot stegen betyder upp, och ner för den som kommer uppifrån. Den som har bråttom ner släpper och glider. */ if (pa && !q.upp && o.run) b.i.b |= B_CROUCH; else if (q.upp && !pa && m.gr) { const u = ((m.x - s.x) * s.c - (m.z - s.z) * s.s) * 1.3; b.go(x - u * s.c, z + u * s.s); } else b.go(x, z);
      yield;
    } return false;
  } finally { /* avbruten halvvägs upp: stepBot klättrar klart åt oss, annars faller vi */ a.kl = m.lad > 0; if (!a.kl) b.steg = null; }
}
export function* folj(b: Bot, P: Punkt[], o: Opt): Gen {
  const { w, a } = b, m = a.mv; for (let i = 0; i < P.length; i++) {
    const q = P[i]!; if (q.s) { if (!(yield* klattra(b, q, o))) return false; continue; } const sist = i === P.length - 1; let end = w.t + 4 + b.dist(q.x, q.z) * 0.7, ck = w.t + 0.8, cx = m.x, cz = m.z, fast = 0;
    for (;;) {
      if (a.st !== OK || o.stop?.()) return false; const dx = q.x - m.x, dz = q.z - m.z, d = Math.sqrt(dx * dx + dz * dz); if (d < (sist ? 0.2 : 0.28) && Math.abs(m.y - q.y) < 1.2) break; if (w.t > end) return false;
      if (o.bryt && d > 0.05 && (q.slag || P[i + 1]?.slag || P[i - 1]?.slag)) { let own = 0, X = 0, Y = 0, Z = 0; for (const h of [0.7, 1.6]) { const r = w.col.raycast(m.x, m.y + h, m.z, dx / d, 0, dz / d, Math.min(1.1, d + 0.4), F_MOVE), e = r?.shape?.own ?? 0, pk = w.pieces.get(e)?.k; if (r && e > 0 && e < 1e6 && e !== o.own && !w.cars.has(e) && (pk ? isWall(pk) : w.deps.get(e)?.team !== a.team)) { own = e; X = r.x + (dx / d) * 0.1; Y = r.y; Z = r.z + (dz / d) * 0.1; break; } } if (own) { const r = yield* slaSig(b, own, X, Y, Z, o.stop); if (!r) return false; end = w.t + 4 + d * 0.7; ck = w.t + 0.8; continue; } }
      b.go(sist ? dx : dx / d, sist ? dz : dz / d, !!o.run && d > 2.2); if (d < 0.6 && sist) b.go((dx / d) * 0.6, (dz / d) * 0.6); b.doors(dx, dz); o.tick?.(); if (w.t > ck) { ck = w.t + 0.8; if (dist2(m.x, m.z, cx, cz) < 0.25) { b.i.b |= 1; if (++fast > 5) return false; } cx = m.x; cz = m.z; } yield;
    }
  } return true;
}

/** Står boten på ett golv i ett bygge ovanför markplanet, eller på ett av stadens tak? */
export function uppe(b: Bot): boolean { const { w } = b, m = b.a.mv, k = w.grid.idx(m.x, m.z); if (k < 0 || b.a.car || !m.gr) return false; w.grid.cell(k); if (m.y < w.grid.h[k]! + 1.9) return false; if (paTaket(b)) return true; const s = w.col.ground(m.x, m.z, 0.25, m.y + 0.3, 0).s; return !!s && s.own > 0 && s.own < 1e6 && w.pieces.has(s.own); }
/** Golvet i markplan under en punkt. */
export function mark(w: World, x: number, z: number): number { const k = w.grid.idx(x, z); if (k < 0) return w.col.height(x, z); w.grid.cell(k); return w.grid.h[k]!; }
/** Når man inte saken från markplanet? */
export const hogt = (w: World, x: number, y: number, z: number): boolean => Math.abs(mark(w, x, z) + 1 - y) > 2.05;
/** Tar sig till en plats där händerna når punkten, på vilken våning den än är. */
export function* till(b: Bot, x: number, y: number, z: number, r = 1.9, o: Opt = {}): Gen {
  const { w, a } = b, own = o.own ?? 0; if (a.car) yield* b.alight(); if (a.mv.tn && !(yield* upp(b, x, z, o))) return false; const T = plats(w, x, y - 1, z), tak = ovan(T);
  if ((tak || paTaket(b)) && !(yield* bytTak(b, x, y - 1, z, o))) return false; if (tak) { if (b.dist(x, z) > 8 && !(yield* overTak(b, x, y - 1, z, o, 5))) return false; }
  else if (b.dist(x, z) > 10 && !uppe(b) && !(yield* b.walk(x, z, 8.5, { breach: o.bryt, stop: o.stop, tick: o.tick })) && b.dist(x, z) > 11.5) return false;
  const ser = (X: number, Y: number, Z: number) => { if (dist2(X, Z, x, z) > r || Math.abs(Y + 1 - y) > 1.95) return false; const ey = Y + 1.4, l = Math.hypot(x - X, y - ey, z - Z), h = w.col.raycast(X, ey, Z, (x - X) / l, (y - ey) / l, (z - Z) / l, l, F_MOVE, own); return !h || h.t > l - 0.5; };
  for (let q = 0; q < 3; q++) { if (o.stop?.() || a.st !== OK) return false; if (a.mv.gr && ser(a.mv.x, a.mv.y, a.mv.z)) return true; const P = yield* sok(b, ser, { x, y, z }, tak ? { ...o, kant: true } : o); if (!P) return false; if (yield* folj(b, P, o)) return true; if (b.mem.ram === w.t) return false; }
  return ser(a.mv.x, a.mv.y, a.mv.z);
}
/** Ner till markplanet igen. */
export function* ner(b: Bot, o: Opt = {}): Gen {
  const { w, a } = b; if (paTaket(b)) { if (yield* bytTak(b, o.mot?.[0], undefined, o.mot?.[1], o)) return true; if (o.stop?.() || a.st !== OK) return false; } for (let q = 0; q < 3; q++) { if (!uppe(b)) return true; if (paTaket(b)) break; const P = yield* sok(b, (x, y, z) => { const k = w.grid.idx(x, z); return k >= 0 && w.grid.cell(k) === 1 && Math.abs(w.grid.h[k]! - y) < 0.6; }, null, o); if (P && (yield* folj(b, P, o))) return true; if (o.stop?.() || a.st !== OK) return false; }
  /* instängd: ingen människa ser på, så boten får hjälp ner */ const s = w.grid.spot(a.mv.x, a.mv.z, paTaket(b) ? 24 : 9); if (uppe(b) && s && !w.players().some((p) => !p.bot && dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) < 40)) { const m = a.mv; m.x = s[0]; m.z = s[1]; m.y = mark(w, s[0], s[1]) + 0.05; m.vx = m.vy = m.vz = 0; yield; return true; } return !uppe(b);
}
