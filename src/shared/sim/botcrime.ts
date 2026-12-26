/** De kriminella bottarna: bygger, odlar, rånar, säljer, tvättar pengar och håller sig undan. */
import { arDel, basta } from './skruva.ts';
import { takNamn } from '../world/takvag.ts';
import { klippt, larmet } from './larm.ts';
import { ovan, plats } from './takkarta.ts';
import { flyktUpp, paTaket, taLeder, undanTak } from './bottak.ts';
import { clamp, dist2 } from '../math.ts';
import { GUNS, ITEMS, RECIPES, SHOPS } from '../data/items.ts';
import { DEPLOY } from '../data/build.ts';
import { kladsel, STILAR } from '../data/look.ts';
import { F_SIGHT } from '../world/collide.ts';
import { OWN_ROCK, OWN_TREE } from '../world/solid.ts';
import type { Shell } from '../world/types.ts';
import { sitsar } from '../world/sitsar.ts';
import { B_FIRE } from './move.ts';
import { COP, CRIME, DOWN, OK, type Actor, type Cont, type DepS, type Slot } from './types.ts';
import { canPay, count, nItems, recipeFor } from './inv.ts';
import { command, plantPos } from './uses.ts';
import { kladNej, OSEDD, type KladPlats } from './klad.ts';
import { findDepSpot, pieceShapes } from './building.ts';
import { buildCtx } from './base.ts';
import { EXPORT, heistUse, unitPrice } from './econ.ts';
import { flyktvag, genom, grava, ofardig, undan } from './botgang.ts';
import { gangAv } from './tunnel.ts';
import { depAt, DEPS, depSpot, findSite, nextSteps, pickSite, pieceAt, stepCost, stepDone, toWorld, type BpDep, type Step } from './blueprint.ts';
import { inCity, onRoad, type Bot, type Gen, type Site, type Want } from './botcore.ts';
import { dronMal, skjutNer } from './botdron.ts';
import { egna, fyllLuckan, kassan, kassor, saljluckor, snal, tomKassan, tomLuckan } from './botlucka.ts';
import type { World } from './world.ts';

const own = (w: World, k: string): DepS[] => [...w.deps.values()].filter((d) => d.team === CRIME && d.k === k);
const boxes = (w: World): DepS[] => [...w.deps.values()].filter((d) => d.team === CRIME && (d.k === 'box2' || d.k === 'box1' || d.k === 'safebox'));
/** Vad innehållet är värt vid en överlämning. */
export function worth(s: Slot[]): number { let v = 0; for (const q of s) if (q) v += q.k === 'dirty' ? q.n : (EXPORT[q.k] ?? 0) * (ITEMS[q.k]?.v ?? 0) * q.n; return v; }
export const stashWorth = (w: World) => boxes(w).reduce((n, d) => n + worth(d.s!), 0) + kassor(w);

/** Husets plats: hittar ett påbörjat hus eller väljer en ny glänta. */
export function site(b: Bot, make = true): Site | null {
  const M = b.mind, w = b.w; if (M.site) { if (M.site.own && w.t > M.siteT) { M.siteT = w.t + 20; let n = 0; for (const p of w.pieces.values()) if (p.team === CRIME && dist2(p.x, p.z, M.site.x, M.site.z) < 9) n++; if (!n) { M.site = null; return null; } } return M.site; }
  if (w.t < M.siteT) return null; M.siteT = w.t + 4; const f = findSite(w); if (f) { f.own = 1; return (M.site = f); } if (!make) return null; const s = pickSite(w, (i) => (M.been.get(i) ?? -1e9) > w.t - 900); if (s) { M.site = s; b.say(`Jag bygger vårt hus vid ${w.place(s.x, s.z)}`, 300, 'crime'); } return s;
}
/** Hus som en människa byggt och som bottarna hjälper till med. */
export function humanBase(b: Bot): { x: number; z: number } | null { const { w } = b; if (!w.players(CRIME).some((p) => !p.bot)) return null; const S = b.mind.site; let x = 0, z = 0, n = 0; for (const p of w.pieces.values()) if (p.team === CRIME && !(S && dist2(p.x, p.z, S.x, S.z) < 11)) { x += p.x; z += p.z; n++; } return n >= 4 ? { x: x / n, z: z / n } : null; }
export function home(b: Bot): { x: number; z: number } | null { const S = b.mind.site; if (S?.own) return S; return humanBase(b) ?? S; }
const busyCops = (w: World, x: number, z: number, r: number) => w.players(COP).some((c) => c.st === OK && dist2(c.mv.x, c.mv.z, x, z) < r);
const lay = (b: Bot, what: string) => b.say(what, 60);

// ---------- Tillverka, hugga, leta och handla ----------
function bench(b: Bot, l: number): { x: number; y: number; z: number; id: number } | null { const { w } = b; let o: { x: number; y: number; z: number; id: number } | null = null, bd = 1e9; const add = (x: number, y: number, z: number, id: number) => { const d = b.dist(x, z); if (d < bd) { bd = d; o = { x, y, z, id }; } }; for (const d of w.deps.values()) if (d.team === CRIME && DEPLOY[d.k]!.use === 'bench' && +d.k[2]! >= l) add(d.x, d.y, d.z, d.id); if (l <= 1) { const h = w.m.hideout.bench; add(h.x, h.y, h.z, 0); } return o; }
export function* craft(b: Bot, k: string, n = 1): Gen {
  const { w, a } = b, r = recipeFor(k), R = RECIPES[r]; if (!R || !canPay(a.inv, R.in, n)) return false; if (R.wb > w.benchLevel(a)) { const p = bench(b, R.wb); if (!p) return false; const s = b.stand(p.x, p.y + 0.8, p.z, 2.6, p.id); if (b.dist(p.x, p.z) > 45 ? !(yield* b.travel(s?.[0] ?? p.x, s?.[1] ?? p.z, s ? 0.8 : 2.4)) : !(yield* b.walk(s?.[0] ?? p.x, s?.[1] ?? p.z, s ? 0.6 : 2.4))) return false; }
  const had = b.n(k); command(w, a, 'craft', [r, n]); if (!a.craft.length) return false; const p = R.wb ? bench(b, R.wb) : null; const end = w.t + R.t * n + 5; while (a.craft.length && w.t < end) { if (p && b.dist(p.x, p.z) < 4) b.lookAt(p.x, p.y + 0.9, p.z, 5); yield; } return b.n(k) > had;
}
type Res = 'wood' | 'stone' | 'metal';
interface Spot { id: number; x: number; y: number; z: number; r: number; own: number; key: string; d: number }
function node(b: Bot, k: Res): Spot | null {
  const { w } = b, H = home(b); let o: Spot | null = null, bs = 1e9; const add = (id: number, x: number, y: number, z: number, r: number, ow: number, key: string) => { const d = b.dist(x, z), s = d + (H ? dist2(x, z, H.x, H.z) * 0.35 : 0) + (inCity(x, z) ? 70 : 0); if (s >= bs || b.shunned(key)) return; const c = b.mind.claims.get(key); if (c && c.by !== b.a.id && c.t > w.t) return; bs = s; o = { id, x, y, z, r, own: ow, key, d }; };
  if (k === 'wood') { for (const t of w.m.trees) if (t.k !== 3 && (w.trees.get(t.id)?.left ?? 1) > 0) add(t.id, t.x, t.y, t.z, 0.25 * t.s, OWN_TREE + t.id, 't' + t.id); } else { for (const r of w.m.rocks) if (r.k === k && (w.rocks.get(r.id)?.left ?? 1) > 0) add(r.id, r.x, r.y, r.z, 0.95 * r.s, OWN_ROCK + r.id, 'r' + r.id); if (k === 'metal') for (const s of w.m.scraps) if ((w.scraps.get(s.id)?.left ?? 1) > 0) add(s.id, s.x, s.y, s.z, 0.4, 0, 'k' + s.id); } return o;
}
const leftOf = (w: World, n: Spot) => (n.key[0] === 't' ? w.trees : n.key[0] === 'r' ? w.rocks : w.scraps).get(n.id)?.left ?? 1;
export function* harvest(b: Bot, k: Res, want: number): Gen {
  const { w, a } = b, T = k === 'wood' ? 'axe' : 'pick'; if (!b.n(T) && b.n('wood') >= 60 && b.n('metal') >= 50) yield* craft(b, T); let miss = 0;
  while (b.n(k) < want && (b.room() > 0 || b.n(k) % 1000 > 0)) {
    const tool = b.n(T) ? T : b.n('axe') ? 'axe' : b.n('pick') ? 'pick' : 'rock'; const n = node(b, k); if (!n || n.d > 300) return false; b.claim(n.key, 60); const s = b.stand(n.x, n.y + 0.8, n.z, n.r + 1.75, n.own); if (!(yield* b.walk(s?.[0] ?? n.x, s?.[1] ?? n.z, s ? 0.45 : n.r + 1.2))) { b.shun(n.key, 200); if (++miss > 4) return false; continue; }
    let got = b.n(k), gt = w.t; while (leftOf(w, n) > 0 && b.n(k) < want + 60) { b.lookAt(n.x, k === 'wood' ? n.y + 1.25 : n.own ? n.y + 0.5 : n.y + 0.2, n.z, 8); if (b.dist(n.x, n.z) > n.r + 1.9) b.go(n.x - a.mv.x, n.z - a.mv.z); if (b.hold(tool) && b.off(n.x, n.z) < 0.25) b.i.b |= B_FIRE; yield; if (b.n(k) !== got) { got = b.n(k); gt = w.t; } else if (w.t - gt > 4) { b.shun(n.key, 240); miss++; break; } } b.drop(n.key); if (miss > 4) return false;
  }
  return b.n(k) >= want;
}
const USEFUL: Record<string, number> = { tech: 9, gpu: 9, cloth: 7, dirty: 9, pistol: 8, smg: 9, revolver: 7, shotgun: 7, a9: 6, a12: 4, a357: 3, vest1: 7, vest2: 9, medkit: 8, bandage: 6, seed: 5, fuel: 6, metal: 6, pickset: 7, usb: 5, powder: 4, bag: 6, soil: 5, wood: 3, jewel: 9, gold: 9, stolen: 8, pack: 8, weed: 6, a556: 3, drill: 8, charge: 5, axe: 3, pick: 3, hammer: 3, plan: 3, moon: 7, evid: 9, radio: 5, rifle: 9, smoke: 2, rodpunkt: 5, vlampa: 4, grepp: 5, laser: 5, magplus: 6, broms: 5, choke: 4, dampare: 6, kikare: 4 };
/** Tar allt nyttigt ur en låda eller väska. */
export function* rummage(b: Bot, c: { id: number; x: number; y: number; z: number; s: Slot[] }): Gen {
  const { w, a } = b; if (!(yield* b.use('open', c.id, c.x, c.y + 0.45, c.z, 2.1, { t: 10 + b.dist(c.x, c.z) * 0.5 }))) return false; yield* b.wait(0.4); const l = c.s.map((q, i) => ({ q, i })).filter((o) => o.q && USEFUL[o.q.k]).sort((p, q) => USEFUL[q.q!.k]! - USEFUL[p.q!.k]!);
  for (const { q, i } of l) { if (a.open !== c.id) break; if (!q || c.s[i] !== q) continue; if (['axe', 'pick', 'hammer', 'plan', 'bag', 'drill'].includes(q.k) && b.n(q.k)) continue; if (arDel(q.k) && basta(a, q.k) < 0) continue; /* en del utan vapen är bara skräp */ command(w, a, 'quick', [1, i]); yield* b.wait(0.22); } command(w, a, 'close', []); b.dress(); return true;
}
function lootSpot(b: Bot, kinds: string[]): Cont | null { const { w } = b; let o: Cont | null = null, bs = 1e9; for (const c of w.conts.values()) { if (c.k !== 'loot' || c.nb || !kinds.includes(c.lk ?? 'crate') || b.shunned('l' + c.id)) continue; const q = w.grid.idx(c.x, c.z); if (q < 0 || (w.grid.cell(q), c.y > w.grid.h[q]! + 1.4)) continue; /* övre däck och kranen når de inte */ const d = b.dist(c.x, c.z); if ((d < 45 && !nItems(c.s)) || (b.mind.claims.get('l' + c.id)?.t ?? 0) > w.t) continue; const s = d + (c.lk === 'tech' || c.lk === 'weapon' ? -25 : 0); if (s < bs && d < 190) { bs = s; o = c; } } return o; }
export function* scavenge(b: Bot, kinds = ['trash', 'crate', 'tool', 'tech', 'weapon'], n = 3): Gen { let any = false; for (let i = 0; i < n; i++) { const c = lootSpot(b, kinds); if (!c) break; b.claim('l' + c.id, 60); if (b.dist(c.x, c.z) > 110) yield* b.travel(c.x, c.z, 3); if (yield* rummage(b, c)) any = true; b.shun('l' + c.id, 260); if (b.room() < 3) break; } return any; }
function seller(w: World, shop: string): { x: number; y: number; z: number } | null { if (shop === 'skrot') { for (const a of w.actors.values()) if (a.kind === 'dealer') return a.mv; return null; } const v = w.m.villages.find((q) => q.key === shop); return v ? { x: v.buyer.x, y: v.y, z: v.buyer.z } : null; }
function* visit(b: Bot, shop: string): Gen { const p = seller(b.w, shop); if (!p) return false; const s = b.w.grid.spot(p.x, p.z, 4); return (yield* b.travel(s?.[0] ?? p.x, s?.[1] ?? p.z, 2.7)) || b.dist(p.x, p.z) < 5; }
export function* shopRun(b: Bot, shop: string, list: [string, number][], keep = 0): Gen {
  const { w, a } = b; if (!(yield* visit(b, shop))) { b.shun('shop' + shop, 90); return false; } const p = seller(w, shop)!; let any = false; for (const [k, n] of list) { const i = SHOPS[shop]!.sells.findIndex((s) => s[0] === k); if (i < 0) continue; for (let q = 0; q < n; q++) { if (b.n('dirty') - keep < SHOPS[shop]!.sells[i]![2] || b.room() < 1) break; command(w, a, 'buy', [shop, i, 1]); any = true; yield* b.wait(0.3, () => b.lookAt(p.x, p.y + 1.4, p.z)); } } const del = SHOPS[shop]!.sells.findIndex(([k, , pris]) => arDel(k) && basta(a, k) >= 0 && b.n('dirty') - keep > pris + 2400); if (del >= 0 && b.room() > 1) { command(w, a, 'buy', [shop, del, 1]); any = true; yield* b.wait(0.4, () => b.lookAt(p.x, p.y + 1.4, p.z)); } b.dress(); return any;
}

// ---------- Bygga ----------
function pieceStand(b: Bot, k: Step & { t: 'p' }, q: { x: number; y: number; z: number; yaw: number }): [number, number] | null | true {
  const { w, a } = b, G = w.grid, sh = pieceShapes({ id: 0, k: k.p.k, x: q.x, y: q.y, z: q.z, yaw: q.yaw, g: 0, hp: 1, st: 1, b: 0 }); const ok = (x: number, z: number, y: number) => { const d = dist2(x, z, q.x, q.z); return d < 6.8 && d > (q.y > y + 2 ? 0 : 1) && !sh.some((s) => s.y1 > y + 0.3 && s.y0 < y + 1.9 && w.col.overlapXZ(s, x, z, 0.5)); };
  if (ok(a.mv.x, a.mv.z, a.mv.y)) return true; let o: [number, number] | null = null, bs = 1e9; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const x = Math.floor(q.x) + i + 0.5, z = Math.floor(q.z) + j + 0.5, c = G.idx(x, z); if (c < 0 || G.cell(c) !== 1 || !ok(x, z, G.h[c]!)) continue; const s = b.dist(x, z) + Math.abs(dist2(x, z, q.x, q.z) - 4) * 0.5; if (s < bs) { bs = s; o = [x, z]; } } return o;
}
/** Ett steg ur ritningen: resa, uppgradera eller ställa ut. */
export function* buildStep(b: Bot, S: Site, t: Step): Gen {
  const { w, a } = b; if (t.t === 'p') {
    const q = toWorld(S, t.p.x, t.p.y, t.p.z, t.p.r); if (!b.n('plan') && !(yield* craft(b, 'plan'))) return false; for (let n = 0; n < 3; n++) { const s = pieceStand(b, t, q); if (!s) return false; if (s !== true && !(yield* b.walk(s[0], s[1], 0.5))) return false; const e = w.t + 1.6; while (w.t < e) { b.lookAt(q.x, q.y + 1.2, q.z, 6); if (b.hold('plan') && b.off(q.x, q.z) < 0.35) break; yield; } yield* b.wait(b.rnd(0.12, 0.4)); command(w, a, 'place', [t.p.k, q.x, q.y, q.z, q.yaw]); yield; if (pieceAt(w, S, t.p)) { S.own = 1; return true; } b.go(b.rnd(-1, 1), b.rnd(-1, 1)); yield* b.wait(0.7); } return false;
  }
  if (t.t === 'u') { const p = pieceAt(w, S, t.p); if (!p) return true; if (!b.n('hammer') && !(yield* craft(b, 'hammer'))) return false; if (Math.hypot(b.dist(p.x, p.z), p.y + 1 - a.mv.y - 1.6) > 6.4) { const s = pieceStand(b, { id: '', t: 'p', p: t.p }, p); if (!s) return false; if (s !== true && !(yield* b.walk(s[0], s[1], 0.5))) return false; } const e = w.t + 1.5; while (w.t < e) { b.lookAt(p.x, p.y + 1.2, p.z, 6); if (b.hold('hammer') && b.off(p.x, p.z) < 0.4) break; yield; } yield* b.wait(b.rnd(0.1, 0.3)); command(w, a, 'up', [p.id, t.g]); yield; return p.g >= t.g; }
  const k = t.d.k; if (!b.n(k) && !(yield* craft(b, k))) return false; if (t.d.over) { const o = [...w.deps.values()].find((d) => d.k === t.d.over && dist2(d.x, d.z, depSpot(w, S, t.d).x, depSpot(w, S, t.d).z) < 0.8); if (o) { if (!(yield* near(b, o.x, o.z, 4)) || !(yield* ready(b, 'hammer', o.x, o.y + 1, o.z))) return false; command(w, a, 'raze', [o.id]); yield; } }
  return yield* putDown(b, k, depSpot(w, S, t.d));
}
function* near(b: Bot, x: number, z: number, r: number): Gen { if (b.dist(x, z) < r) return true; const s = b.stand(x, b.w.grid.h[b.w.grid.idx(x, z)]! + 1, z, r); return yield* b.walk(s?.[0] ?? x, s?.[1] ?? z, s ? 0.6 : r); }
function* ready(b: Bot, k: string, x: number, y: number, z: number): Gen { const e = b.w.t + 2; while (b.w.t < e) { b.lookAt(x, y, z, 7); if (b.hold(k) && b.off(x, z) < 0.3) return true; yield; } return false; }
/** Ställer ut en sak ur fickan. Letar upp en plats att stå på där sikten är fri. */
export function* putDown(b: Bot, k: string, q: { x: number; y: number; z: number; yaw: number }): Gen {
  const { w, a } = b, G = w.grid, f = DEPLOY[k]!, ty = f.at === 'door' || f.at === 'garage' ? q.y + 1.1 : f.at === 'win' ? q.y + 0.55 : q.y; const c = buildCtx(w); const fits = (x: number, z: number, y: number) => { const ey = y + 1.62, l = Math.hypot(q.x - x, ty - ey, q.z - z); if (l > 5.6 || l < 0.9 || (f.solid && dist2(x, z, q.x, q.z) < Math.max(f.w, f.dp) * 0.5 + 0.42)) return false; const s = findDepSpot(k, c, x, ey, z, (q.x - x) / l, (ty - ey) / l, (q.z - z) / l, 0, 6.6, q.yaw); return !!s && s.ok && Math.hypot(s.x - q.x, s.z - q.z) < 0.45 && Math.abs(s.y - q.y) < 0.6; };
  const l: [number, number, number][] = []; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const x = Math.floor(q.x) + i + 0.5, z = Math.floor(q.z) + j + 0.5, n = G.idx(x, z); if (n < 0 || G.cell(n) !== 1) continue; l.push([x, z, b.dist(x, z) + Math.abs(dist2(x, z, q.x, q.z) - 2) * 0.6]); } l.sort((p, r) => p[2] - r[2]); let tries = 0;
  if (!fits(a.mv.x, a.mv.z, a.mv.y)) { let ok = false; for (const [x, z] of l) { if (!fits(x, z, G.h[G.idx(x, z)]!)) continue; if (yield* b.walk(x, z, 0.35)) { ok = true; break; } if (++tries > 2) break; } if (!ok) return false; }
  if (!(yield* ready(b, k, q.x, ty, q.z))) return false; yield* b.wait(0.25, () => b.lookAt(q.x, ty, q.z)); const had = b.n(k); const i = a.inv.findIndex((s) => s?.k === k); command(w, a, 'dep', [i, q.x, q.y, q.z, q.yaw]); yield; return b.n(k) < had;
}
/** Har vi (eller kan vi tillverka) det som steget kräver? */
function can(b: Bot, t: Step): boolean { if (t.t === 'd') { if (b.n(t.d.k)) return true; const R = RECIPES[recipeFor(t.d.k)]!; return canPay(b.a.inv, R.in) && (R.wb === 0 || !!bench(b, R.wb)); } return canPay(b.a.inv, stepCost(t)) && (t.t === 'p' ? b.n('plan') > 0 || b.n('wood') > 60 : b.n('hammer') > 0 || b.n('wood') > 120); }
export function* construct(b: Bot): Gen {
  const { w } = b; for (let n = 0; n < 40; n++) {
    const S = site(b); if (!S) return false; const l = nextSteps(w, S, 9, (t) => b.shunned('s' + t.id) || taken(b, 's' + t.id)); if (!l.length) return false; const t = l.find((q) => can(b, q)); if (!t) return n > 0;
    if (b.dist(S.x, S.z) > 60) { if (!(yield* b.travel(S.x + 1.5, S.z + 7, 6))) return false; } if (!stepDone(w, S, t)) { b.claim('s' + t.id, 45); const ok = yield* buildStep(b, S, t); b.drop('s' + t.id); if (!ok) { b.trace('misslyckades: ' + t.id); b.shun('s' + t.id, 50); } } yield;
  }
  return true;
}
// ---------- Flykttunneln ----------
/** Luckan inne i huset ligger på den fria ytan innanför dörren. */
const LUCKA: BpDep = { k: 'tunnel', x: 0.1, y: 0, z: -0.9, r: 0 };
const luckor = (b: Bot, S: Site): DepS[] => [...b.w.deps.values()].filter((d) => d.k === 'tunnel' && d.team === CRIME && dist2(d.x, d.z, S.x, S.z) < 60);
/** Utgången: en bit in i skogen, långt från vägen och helst bland träden. */
function utplats(b: Bot, i: DepS): { x: number; y: number; z: number; yaw: number } | null {
  const { w } = b, c = buildCtx(w); let o: { x: number; y: number; z: number; yaw: number } | null = null, bs = -1e9; for (let n = 0; n < 40; n++) { const v = b.rnd(0, 6.28), r = b.rnd(15, 27), x = i.x + Math.cos(v) * r, z = i.z + Math.sin(v) * r, k = w.grid.idx(x, z); if (k < 0 || w.grid.cell(k) !== 1) continue; const q = findDepSpot('tunnel', c, x, w.col.height(x, z) + 1.5, z, 0, -1, 0, v, 4); if (!q?.ok) continue; let t = 0; for (const e of w.m.trees) if (dist2(e.x, e.z, x, z) < 6) t++; const s = Math.min(30, onRoad(w.m, x, z).d) + Math.min(4, t) * 4 - r * 0.5; if (s > bs) { bs = s; o = { x: q.x, y: q.y, z: q.z, yaw: q.yaw }; } } return o;
}
/** Vad som fattas till en färdig tunnel, eller null om det redan finns en (eller inte är dags). */
function tunnelbehov(b: Bot, S: Site): Record<string, number> | null {
  const { w } = b; if (b.skill < 1 || w.t < 300 || b.shunned('tunnla') || taken(b, 'tunnel') || !depAt(w, S, DEPS.cup)) return null; const l = luckor(b, S); if (l.some((d) => gangAv(w, d)?.klar)) return null; const n = Math.max(0, 2 - l.length - b.n('tunnel')), C = DEPLOY.tunnel!.cost, P = b.n('pick') ? {} : RECIPES[recipeFor('pick')]!.in as Record<string, number>, o: Record<string, number> = {}; for (const k of ['wood', 'metal']) o[k] = Math.max(0, (C[k] ?? 0) * n + (P[k] ?? 0) - b.n(k)); return o;
}
/** Sätter ut luckorna och gräver från huset ut i skogen. */
function* tunnla(b: Bot, S: Site): Gen {
  const { w } = b; b.claim('tunnel', 260); try {
    if (!b.n('pick')) yield* craft(b, 'pick'); for (let n = 0; n < 2; n++) { const l = luckor(b, S); if (l.length >= 2) break; if (!b.n('tunnel') && !(yield* craft(b, 'tunnel'))) break; const q = l.length ? utplats(b, l[0]!) : depSpot(w, S, LUCKA); if (!q) break; if (l.length && b.dist(q.x, q.z) > 9) yield* b.walk(q.x, q.z, 4, { run: false }); if (!(yield* putDown(b, 'tunnel', q))) break; }
    const g = ofardig(b, 90); if (!g) { b.shun('tunnla', 150); return false; } b.say('Jag gräver en flykttunnel från huset ut i skogen.', 200, 'crime'); if (yield* grava(b, g)) return true; b.shun('tunnla', 60); return false;
  } finally { b.drop('tunnel'); }
}
const taken = (b: Bot, k: string) => { const c = b.mind.claims.get(k); return !!c && c.by !== b.a.id && c.t > b.w.t && b.w.actors.has(c.by); };
/** Vad som fattas till de närmaste stegen. */
export function lack(b: Bot, n = 6): Record<string, number> { const S = site(b); if (!S) return {}; const need: Record<string, number> = {}; for (const t of nextSteps(b.w, S, n, (q) => b.shunned('s' + q.id) || taken(b, 's' + q.id))) { if (t.t === 'd' && b.n(t.d.k)) continue; for (const [k, v] of Object.entries(stepCost(t))) need[k] = (need[k] ?? 0) + v; } const o: Record<string, number> = {}; for (const [k, v] of Object.entries(need)) { const q = v - b.n(k); if (q > 0) o[k] = q; } return o; }
/** Finns det bensin i huset eller i fickan? */
/** Räcker bensinen till så många elverk som huset behöver? */
const fuelLow = (b: Bot) => { const g = own(b.w, 'gen'); if (!g.length || b.n('fuel') >= 5) return false; let dem = 0; for (const n of b.w.nets.values()) dem = Math.max(dem, n.dem); return g.filter((d) => count(d.s!, 'fuel') >= 10).length < clamp(Math.ceil(dem / 16), 1, g.length); };
const stashCash = (b: Bot) => boxes(b.w).reduce((n, d) => n + (b.dist(d.x, d.z) < 90 ? count(d.s!, 'dirty') : 0), 0);
/** Hämtar pengar ur lådorna hemma. */
function* fetchCash(b: Bot, need: number): Gen { for (const d of boxes(b.w)) { if (b.n('dirty') >= need) break; if (!count(d.s!, 'dirty') || b.dist(d.x, d.z) > 90) continue; if (yield* b.open(d)) { yield* b.wait(0.35); b.grab('dirty', need - b.n('dirty')); command(b.w, b.a, 'close', []); } } return b.n('dirty') >= need; }
/** Inköpslista till skroten, det viktigaste först. */
function skrotList(b: Bot, need: Record<string, number>): [string, number][] { const l: [string, number][] = []; let c = b.n('dirty'); const add = (k: string, n: number, p: number) => { n = Math.min(n, Math.floor(c / p)); if (n > 0) { l.push([k, n]); c -= n * p; } }; if (b.n('fuel') < 25 && (fuelLow(b) || (b.w.t < 240 && !own(b.w, 'gen').length))) add('fuel', b.w.t < 240 ? 1 : 2, 320); if (need.tech) add('tech', Math.min(4, Math.ceil(need.tech / 8)), 520); if (need.metal && need.metal > 50) add('metal', Math.min(2, Math.ceil(need.metal / 200)), 520); if (c > 2200) add('fuel', 1, 320); return l; }
/** Skaffar det som fattas på bästa sätt: hugger, bryter, letar eller handlar. */
export function* procure(b: Bot, need: Record<string, number>): Gen {
  const cash = b.n('dirty'); if (((need.tech ?? 0) > 0 || (need.metal ?? 0) > 120) && cash > 900 && !b.shunned('shopskrot') && !taken(b, 'skrothandel')) { b.claim('skrothandel', 70); const ok = yield* shopRun(b, 'skrot', skrotList(b, need)); b.drop('skrothandel'); if (ok) return true; }
  let any = false; for (const k of ['wood', 'stone', 'metal'] as const) { const n = need[k]; if (!n) continue; const cap = k === 'metal' ? 700 : 950; if (yield* harvest(b, k, b.n(k) + clamp(n + 60, k === 'metal' ? 120 : 240, cap))) any = true; } if (any) return true;
  if (need.cloth && cash > 900 && !b.shunned('shopbjorkby') && b.w.rng.chance(0.3)) return yield* shopRun(b, 'bjorkby', [['cloth', 2]]); return yield* scavenge(b, need.tech ? ['tech', 'tool', 'crate', 'trash'] : ['trash', 'crate'], 3);
}

// ---------- Odling och maskiner ----------
/** Får plantorna vatten av sig själva? */
const wet = (w: World, d: DepS) => own(w, 'sprinkler').some((s) => s.p > 0 && dist2(s.x, s.z, d.x, d.z) < 4.2 && own(w, 'tank').some((t) => t.wtr > 6 && dist2(t.x, t.z, s.x, s.z) < 9));
/** Pågår det en razzia här? */
const siege = (w: World, x: number, z: number) => w.bases.some((q) => (q.state === 'raid' || q.state === 'wait') && dist2(q.x, q.z, x, z) < q.r + 12);
const powerLeft = (w: World) => { let m = 0; for (const n of w.nets.values()) m = Math.max(m, n.sup + own(w, 'gen').filter((g) => g.net === n.id && !g.p && count(g.s!, 'fuel') > 3).length * 16 - n.dem); return m; };
/** Nästa syssla i huset, eller null när allt är gjort. */
export function chore(b: Bot): { n: string; pr: number; x: number; z: number; g: () => Gen } | null {
  const { w, a } = b; let o: { n: string; pr: number; x: number; z: number; g: () => Gen } | null = null; const add = (n: string, pr: number, d: DepS, g: () => Gen) => { const key = n + d.id; if (b.shunned(key) || taken(b, key)) return; const p = pr - Math.min(8, b.dist(d.x, d.z) * 0.02); if (!o || p > o.pr) o = { n, pr: p, x: d.x, z: d.z, g: function* () { b.claim(key, 40); const ok = yield* g(); b.drop(key); if (!ok) b.shun(key, 45); return ok; } }; };
  for (const d of w.deps.values()) {
    if (d.team !== CRIME || siege(w, d.x, d.z)) continue; const f = DEPLOY[d.k]!;
    if (d.pl) { const ripe = d.pl.some((p) => p && p.gr >= 1), dry = d.pl.some((p) => p && p.w < 0.3), hole = d.pl.some((p) => !p); if (ripe) add('skördar', 58, d, () => reap(b, d)); else if (dry && !wet(w, d) && b.n('can')) add('vattnar', 57, d, () => pour(b, d)); if (hole && b.n('seed') && (wet(w, d) || (b.n('can') && w.sun() > 0.3))) add('sår', 54, d, () => sow(b, d)); }
    else if (d.k === 'gen') { const n = count(d.s!, 'fuel'); if (n < 12 && b.n('fuel') >= 3) add('tankar', n < 3 ? 60 : 50, d, () => fill(b, d, 'fuel', 60)); }
    else if (d.k === 'dryer') { if (b.n('bud')) add('torkar', 55, d, () => fill(b, d, 'bud', 1e9)); else if (count(d.s!, 'weed') >= 12 && !count(d.s!, 'bud')) add('hämtar', 53, d, () => empty(b, d, ['weed'])); }
    else if (d.k === 'packer') { if (b.n('weed') && d.p >= 0 && own(w, 'gen').some((g) => g.p > 0 || count(g.s!, 'fuel') > 0)) add('packar', 55, d, () => fill(b, d, 'weed', 1e9)); else if (count(d.s!, 'pack') >= 10 && !count(d.s!, 'weed')) add('hämtar', 53, d, () => empty(b, d, ['pack'])); }
    else if (d.k === 'rig' && b.n('gpu') && count(d.s!, 'gpu') < 4 && powerLeft(w) > 3) add('monterar', 52, d, () => fill(b, d, 'gpu', Math.min(4 - count(d.s!, 'gpu'), Math.floor(powerLeft(w) / 3)))); else if (d.k === 'pc' && d.p > 0.4 && w.coins * w.rate > 2600) add('säljer krypto', 49, d, function* () { if (!(yield* b.use('pc', d.id, d.x, d.y + 0.75, d.z, 2.1, { own: d.id, fx: Math.sin(d.yaw), fz: Math.cos(d.yaw) }))) return false; yield* b.wait(1.2); command(w, a, 'coin', ['net', w.coins]); return true; });
    else if ((d.k === 'box2' || d.k === 'box1' || d.k === 'safebox') && nItems(d.s!) < d.s!.length - 2 && (b.n('dirty') > 5500 || b.n('jewel') + b.n('gold') + b.n('stolen') > 0) && b.dist(d.x, d.z) < 60) add('gömmer', 47, d, () => hide(b, d)); else if (d.k === 'saljlucka') { if (snal(b) === d) add('fyller luckan', 55, d, () => fyllLuckan(b, d)); else if (kassan(b) === d) add('tömmer kassan', 51, d, () => tomKassan(b, d)); } void f;
  }
  return o;
}
function* reap(b: Bot, d: DepS): Gen { let any = false; for (let i = 0; i < 4; i++) { const p = d.pl![i]; if (!p || p.gr < 1) continue; const [x, z] = plantPos(d, i); if (yield* b.use('harvest', d.id * 4 + i, x, d.y + 0.9, z, 2.3, { own: d.id })) any = true; } if (any && b.n('seed')) yield* sow(b, d); return any; }
function* sow(b: Bot, d: DepS): Gen { let any = false; for (let i = 0; i < 4; i++) { if (d.pl![i] || !b.n('seed')) continue; const best = b.a.inv.map((s, j) => ({ s, j })).filter((q) => q.s?.k === 'seed').sort((p, q) => gene(q.s!.m) - gene(p.s!.m))[0]; if (best && best.j !== b.a.sel) { const o = b.a.inv.findIndex((s) => s?.k === 'seed'); if (o >= 0 && o !== best.j) { const t = b.a.inv[o]!; b.a.inv[o] = b.a.inv[best.j]!; b.a.inv[best.j] = t; } } const [x, z] = plantPos(d, i); if (yield* b.use('sow', d.id * 4 + i, x, d.y + 0.6, z, 2.3, { own: d.id })) any = true; } return any; }
const gene = (m = '') => [...m].reduce((n, c) => n + (c === 'S' ? 3 : c === 'G' ? 2.4 : c === 'H' ? 1 : c === 'D' ? 1.2 : -1.5), 0);
function* pour(b: Bot, d: DepS): Gen { const { w, a } = b; const T = own(w, 'tank').filter((t) => t.wtr > 20 && dist2(t.x, t.z, d.x, d.z) < 14)[0]; for (let n = 0; n < 3; n++) { const c = a.inv.find((s) => s?.k === 'can'); if (!c) return false; if ((c.d ?? 0) < 20) { if (!T || !(yield* near(b, T.x, T.z, 2))) return false; const e = w.t + 6; while (w.t < e && (c.d ?? 0) < 95) { b.lookAt(T.x, T.y + 0.8, T.z); if (b.hold('can') && b.off(T.x, T.z) < 0.4) b.i.b |= B_FIRE; yield; } } if (!(yield* near(b, d.x, d.z, 1.9))) return false; const e = w.t + 7; while (w.t < e && (c.d ?? 0) > 0 && d.pl!.some((p) => p && p.w < 0.92)) { b.lookAt(d.x, d.y + 0.5, d.z); if (b.hold('can') && b.off(d.x, d.z) < 0.4) b.i.b |= B_FIRE; yield; } if (!d.pl!.some((p) => p && p.w < 0.7)) return true; } return false; }
function* fill(b: Bot, d: DepS, k: string, n: number): Gen { if (!(yield* b.open(d))) return false; yield* b.wait(0.35); const m = b.put(k, n); command(b.w, b.a, 'close', []); return m > 0; }
function* empty(b: Bot, d: DepS, ks: string[]): Gen { if (!(yield* b.open(d))) return false; yield* b.wait(0.35); let m = 0; for (const k of ks) m += b.grab(k); command(b.w, b.a, 'close', []); return m > 0; }
function* hide(b: Bot, d: DepS): Gen { if (!(yield* b.open(d))) return false; yield* b.wait(0.4); const x = b.n('dirty') - 3000; if (x > 0) b.put('dirty', x); for (const k of ['jewel', 'gold', 'stolen', 'moon']) b.put(k); command(b.w, b.a, 'close', []); return true; }

// ---------- Sälja och tvätta ----------
function sellSpot(b: Bot): { i: number; v: number } | null { const { w } = b; let o: { i: number; v: number } | null = null; w.m.villages.forEach((v, i) => { if (b.shunned('v' + i)) return; let s = 0; for (const k of ['pack', 'weed', 'moon']) { let n = b.n(k), p = unitPrice(w, i, k); if (!p) continue; const dem = w.villages[i]!.dem[k] ?? 1, dr = (ITEMS[k]!.v ?? 0) / 26000; for (let q = 0; n > 0; q++, n--) s += p * Math.max(0.35, dem - q * dr) / dem; } const r = w.villages[i]!.order; if (r && b.n(r.k) >= r.n) s *= 1.3; s -= b.dist(v.x, v.z) * 5; if (busyCops(w, v.x, v.z, 45)) s *= 0.4; if (!o || s > o.v) o = { i, v: s }; }); return o; }
export function* sell(b: Bot): Gen { const { w, a } = b, t = sellSpot(b); if (!t) return false; const v = w.m.villages[t.i]!; lay(b, `Åker till ${v.name} och säljer`); if (!(yield* visit(b, v.key))) { b.shun('v' + t.i, 120); return false; } let any = false; for (const k of ['pack', 'moon', 'weed']) { const n = b.n(k); if (!n || !unitPrice(w, t.i, k)) continue; const cap = Math.max(10, Math.floor(((w.villages[t.i]!.dem[k] ?? 1) - 0.45) / ((ITEMS[k]!.v ?? 100) / 26000))); yield* b.wait(0.8, () => b.lookAt(v.buyer.x, v.y + 1.5, v.buyer.z)); command(w, a, 'sell', [k, Math.min(n, cap)]); any = true; } return any; }
function pickExt(b: Bot): number { const { w } = b; let o = -1, bs = 1e9; w.m.extracts.forEach((q, i) => { const e = w.ext[i]!; if (b.shunned('x' + i) || (e.st === 'cool' && e.t > 40)) return; if (e.st !== 'here' && e.st !== 'called' && w.ext.some((r) => r.st === 'here' || r.st === 'called')) return; const s = b.dist(q.x, q.z) + (busyCops(w, q.x, q.z, 55) ? 160 : 0) - (e.st === 'here' || e.st === 'called' ? 400 : 0); if (s < bs) { bs = s; o = i; } }); return o; }
export function* wash(b: Bot, force = -1): Gen {
  const { w, a } = b; b.claim('wash', 300); if (worth(a.inv) < 12000) for (const d of boxes(w)) if (worth(d.s!) > 1500 && b.dist(d.x, d.z) < 260) { if (b.dist(d.x, d.z) > 50) yield* b.travel(d.x, d.z, 4); if (yield* b.open(d)) { yield* b.wait(0.5); for (const k of ['dirty', 'gold', 'jewel', 'stolen', 'pack', 'moon']) b.grab(k); command(w, a, 'close', []); } } { const d = kassan(b, 500, 90); if (d) yield* tomKassan(b, d); } if (worth(a.inv) < 1500) { b.drop('wash'); return false; }
  const i = force >= 0 ? force : pickExt(b); if (i < 0) { b.drop('wash'); return false; } const q = w.m.extracts[i]!; b.say(`Jag tar pengarna till ${q.name.toLowerCase()}. Möt mig där!`, 60, 'money'); if (!(yield* b.travel(q.x, q.z, Math.max(1.5, q.r * 0.5), { park: 9 }))) { b.shun('x' + i, 100); b.drop('wash'); return false; }
  const end = w.t + 170; let hidden: [number, number] | null = null; while (w.t < end) { yield* b.beat();
    const e = w.ext[i]!; if (e.st === 'idle') { if (w.ext.some((r) => r.st === 'called' || r.st === 'here')) break; if (b.dist(q.x, q.z) > q.r * 0.8) yield* b.walk(q.x, q.z, q.r * 0.6); if (!(yield* b.act('call', i))) { yield* b.wait(1); } continue; }
    if (e.st === 'here') { if (b.dist(q.x, q.z) > q.r * 0.85) { yield* b.walk(q.x, q.z, q.r * 0.7, { run: true }); } if (yield* b.act('load', i)) { b.say('Pengarna är lastade!', 20, 'money'); b.drop('wash'); return true; } yield* b.wait(0.5); continue; } if (e.st === 'cool') break;
    if (!hidden) { hidden = b.cover(q.x, q.y, q.z, 14) ?? [q.x, q.z]; yield* b.walk(hidden[0], hidden[1], 1); } if (!(yield* b.idle(Math.min(3, Math.max(0.3, e.t))))) break;
  } b.shun('x' + i, 60); b.drop('wash'); return false;
}

// ---------- Rån ----------
const RISK: Record<string, number> = { narlivs: 0, mack: 0, guld: 1, klubb: 2, lager: 2, bank: 3 };
export function jobList(b: Bot): { s: Shell; v: number }[] {
  const { w } = b, gun = !!b.gun(10), tool = b.n('drill') || b.n('pickset'); const o: { s: Shell; v: number }[] = []; for (const s of w.m.shells) { const r = RISK[s.kind]; if (r === undefined || b.shunned('rob' + s.id) || taken(b, 'rob' + s.id) || (r > 1 && (!gun || b.a.arm < 20 || b.a.hp < 85 || !b.n('bandage'))) || (r === 3 && b.skill < 2) || (w.alarms.get(s.id)?.t ?? 0) > w.t) continue; let v = 0; w.m.heists.forEach((h, i) => { if (h.shell !== s.id || w.heists[i]!.cool > w.t) return; v += h.k === 'register' ? 2000 : h.k === 'display' ? 3600 : h.k === 'safe' ? (tool ? 6000 : 0) : h.k === 'crates' ? 7500 : h.k === 'vault' && b.n('drill') ? 30000 : 0; }); if (v < 1500) continue; if (busyCops(w, s.x, s.z, 60)) v *= 0.15; o.push({ s, v: v / (1 + r * 0.35) - b.dist(s.x, s.z) * 4 }); } return o.sort((p, q) => q.v - p.v);
}
/** Vakterna först: skjut från dörren i stället för att bli skjuten i ryggen. */
function* clearGuards(b: Bot, s: Shell): Gen {
  const { w, a } = b; for (let n = 0; n < 5; n++) { const g = [...w.actors.values()].filter((q) => q.kind === 'guard' && !q.gone && q.st === OK && q.npc?.shell === s.id).sort((p, q) => b.dist(p.mv.x, p.mv.z) - b.dist(q.mv.x, q.mv.z))[0]; if (!g) return true; if (a.hp < 50) return false; if (!b.sees(g) || b.dist(g.mv.x, g.mv.z) > 16) yield* b.walk(g.mv.x, g.mv.z, 3, { run: false, t: 9, stop: () => b.sees(g) && b.dist(g.mv.x, g.mv.z) < 15 }); if (!b.sees(g)) { yield* b.idle(0.5); continue; } b.spot(g); const e = w.t + 12; yield* fight(b, () => g.st !== OK || w.t > e); } return a.hp >= 50;
}
const copNear = (w: World, x: number, z: number, r: number) => w.players(COP).some((c) => c.st === OK && dist2(c.mv.x, c.mv.z, x, z) < r && (c.car ? w.cars.get(c.car)?.siren : true));
/** Klipper larmet på taket före rånet. De lugna struntar oftast i det, de vassa gör det nästan alltid. */
function* klippForst(b: Bot, s: Shell): Gen {
  const { w, a } = b, q = larmet(w, s.id), T = q ? plats(w, q.x, q.y, q.z) : null; if (!q || !T || T.t < 0 || q.till > w.t || q.vila > w.t || a.wanted >= 1 || b.shunned('klipp' + s.id) || b.rnd() > (b.order?.k === 'rob' ? 1 : [0.15, 0.55, 0.9][b.skill]!)) return false;
  b.shun('klipp' + s.id, 200); b.say(`Jag klipper larmet på ${takNamn(w.m, T.t)} först.`, 90, 'crime'); return yield* b.use('klipp', s.id, q.x, q.y + 0.85, q.z, 2);
}
export function* rob(b: Bot, s: Shell): Gen {
  const { w, a } = b; b.claim('rob' + s.id, 200); b.mem.rob = w.t; const door = w.m.doors.filter((d) => d.shell === s.id && d.lock === 'none')[0] ?? { x: s.x, z: s.z, yaw: 0 }; const out = Math.sign((door.x - s.x) * Math.sin(door.yaw) + (door.z - s.z) * Math.cos(door.yaw)) || 1; const ox = door.x + Math.sin(door.yaw) * out * 5, oz = door.z + Math.cos(door.yaw) * out * 5;
  if (!b.n('pickset') && !b.n('drill') && b.n('metal') >= 40 && b.n('tech') >= 2 && own(w, 'wb1').some((d) => b.dist(d.x, d.z) < 70)) yield* craft(b, 'pickset');
  b.say(`Jag tar ${s.name.toLowerCase()}. Håll utkik!`, 90, 'crime'); b.mask(false); if (!(yield* b.travel(ox, oz, 3, { park: 6 }))) { b.shun('rob' + s.id, 200); b.drop('rob' + s.id); return false; } const wait = w.t + 25; while (w.t < wait && w.players(COP).some((c) => c.st === OK && dist2(c.mv.x, c.mv.z, a.mv.x, a.mv.z) < 55 && b.sees(c))) yield* b.idle(1.5); if (w.t >= wait) { b.shun('rob' + s.id, 120); b.drop('rob' + s.id); return false; }
  if (yield* klippForst(b, s)) { yield* b.walk(ox, oz, 3, { run: true, t: 60 }); if (b.vis) return false; }
  b.mask(true); b.mem.masked = w.t; const t0 = w.t, lim = [26, 38, 36][b.skill]! + (RISK[s.kind]! > 1 ? 30 : 0) + /* utan siren har vi tid på oss */ (klippt(w, s.id) ? 25 : 0); const list = w.m.heists.map((h, i) => ({ h, i })).filter((q) => q.h.shell === s.id).sort((p, q) => dist2(p.h.x, p.h.z, door.x, door.z) - dist2(q.h.x, q.h.z, door.x, door.z)); let got = 0; if (RISK[s.kind]! === 2 && !(yield* clearGuards(b, s))) { b.shun('rob' + s.id, 300); b.drop('rob' + s.id); return false; }
  if (list.some((q) => q.h.k === 'vault') && b.n('drill')) { const d = w.m.doors.findIndex((q) => q.shell === s.id && q.lock === 'vault'); if (d >= 0 && !w.doors[d]!.open) { const q = w.m.doors[d]!; yield* b.use('drill', d, q.x, q.y + 1.15, q.z, 2.4, { own: 1e6 + d }); } }
  for (const { h, i } of list) for (let n = 0; n < 5; n++) { b.mem.masked = w.t; const u = heistUse(w, a, i); if (!u || u.k === 'info' || (b.skill > 1 && got && copNear(w, s.x, s.z, 70)) || /* den slipade går när sirenerna hörs */ w.t - t0 > lim + (h.k === 'vault' ? 60 : 0)) break; if (!(yield* b.use(u.k, i, h.x, h.y + (h.k === 'safe' ? 0.6 : 1), h.z, h.r + 0.7, { t: 16 }))) break; got++; }
  b.trace(`rån klart: ${got} grepp på ${(w.t - t0).toFixed(0)} s`); b.drop('rob' + s.id); if (!got) { b.shun('rob' + s.id, 240); return false; } b.say('Klart! Vi drar!', 30, 'crime'); const H = home(b) ?? w.m.hideout, c = b.findCar(60); if (c) yield* b.board(c); b.mem.masked = w.t - 3; if (worth(a.inv) > 12000 && !taken(b, 'wash')) return yield* wash(b); yield* b.travel(H.x, H.z + 6, 8, { fast: true }); return true;
}

// ---------- Fly, strid och hjälp ----------
/** En punkt bort från faran, helst utom synhåll. */
function away(b: Bot): [number, number] {
  const { w, a } = b, G = w.grid, dx = a.mv.x - b.fx, dz = a.mv.z - b.fz, an = Math.atan2(dz, dx); let o: [number, number] = [a.mv.x + dx, a.mv.z + dz], bs = -1e9; const H = home(b) ?? w.m.hideout;
  for (let i = 0; i < 16; i++) { const t = an + (((i % 8) - 3.5) / 3.5) * 1.9, r = i < 8 ? 24 : 42, x = a.mv.x + Math.cos(t) * r, z = a.mv.z + Math.sin(t) * r; const p = G.spot(x, z, 3); if (!p) continue; const h = G.h[G.idx(p[0], p[1])]!; const seen = w.col.los(b.fx, b.fy + 1.6, b.fz, p[0], h + 1.2, p[1], F_SIGHT); const s = dist2(p[0], p[1], b.fx, b.fz) + (seen ? 0 : 26) + (inCity(p[0], p[1]) ? 0 : 8) - dist2(p[0], p[1], H.x, H.z) * 0.12 + b.rnd(0, 8); if (s > bs) { bs = s; o = p; } } return o;
}
export function* flee(b: Bot): Gen {
  const { w, a } = b, t0 = w.t, tak = b.rnd() < [0.35, 0.6, 0.75][b.skill]!; b.say(`Polisen jagar mig vid ${w.place(a.mv.x, a.mv.z)}!`, 45, 'bad');
  while (w.t - t0 < 100) { yield* b.beat(); if (a.mv.tn) { yield* undan(b); continue; } if (paTaket(b)) { if (yield* undanTak(b)) break; continue; } const T = flyktvag(b); if (T) { b.say('Jag tar tunneln!', 40, 'bad'); if (yield* genom(b, T)) continue; }
    if (w.t - b.seen > 9 && a.hurtT > 6) break; if (a.car && a.seat === 0) { const c = b.car()!; let g = w.m.nav[0]!, bs = -1e9; for (let i = 0; i < 26; i++) { const n = w.rng.pick(w.m.nav), d = dist2(n.x, n.z, c.x, c.z); if (d < 90 || d > 320) continue; const s = dist2(n.x, n.z, b.fx, b.fz) - d * 0.25 + (inCity(n.x, n.z) ? 0 : 50); if (s > bs) { bs = s; g = n; } } const ok = yield* b.drive(g.x, g.z, 14, { fast: true, t: 45, stop: () => w.t - b.seen > 16 }); if (!ok && a.car) yield* b.alight(); continue; }
    if (tak) { const u = flyktUpp(b); if (u >= 0) { const f = w.m.tak.vagar[u]!; b.shun('takflykt', 70); b.say('Jag tar taket!', 40, 'bad'); const ok = yield* taLeder(b, [{ v: u, upp: true }], { run: true, kant: true, stop: () => { const q = b.target(); return b.vis && !!q && a.mv.lad <= 0 && a.mv.y < f.a[1] + 1 && dist2(q.mv.x, q.mv.z, f.a[0], f.a[2]) < b.dist(f.a[0], f.a[2]) - 1; } }); if (!ok) b.shun('led' + u, 40); continue; } }
    if (w.t > (b.mem.noCar ?? 0)) { const c = b.findCar(20); if (c && dist2(c.x, c.z, b.fx, b.fz) > b.dist(c.x, c.z) + 5) { if (yield* b.board(c)) continue; } b.mem.noCar = w.t + 12; } const p = away(b), e = w.t + 7; yield* b.walk(p[0], p[1], 1.6, { run: true, t: 8, stop: () => w.t > e });
  } if (a.hp < 70) yield* b.heal(85); return true;
}
/** Eldstrid: skjut när målet syns, byt plats, ta skydd för att ladda och lägga om. */
export function* fight(b: Bot, stop?: () => boolean): Gen {
  const { w, a } = b, t0 = w.t; let next = 0; while (w.t - t0 < 60) { yield* b.beat();
    const q = b.target(); if (!q || q.st !== OK || stop?.()) return true; const d = b.dist(q.mv.x, q.mv.z), k = b.gun(d); if (a.hp < 38 && b.n('bandage') + b.n('medkit') > 0 && w.t > next) { next = w.t + 14; const c = b.cover(b.fx, b.fy, b.fz, 11); if (c && (yield* b.walk(c[0], c[1], 0.8, { run: true, t: 5 }))) yield* b.heal(60); continue; } if (!k && d > 4) return false;
    if (a.car) { yield* b.alight(); continue; } if (b.vis) { b.shoot(q); if (!k) b.go(q.mv.x - a.mv.x, q.mv.z - a.mv.z, true); else b.dance(q, k === 'shotgun' || k === 'pump' ? 6 : k === 'smg' ? 11 : k === 'hunter' ? 40 : 17); yield; continue; }
    const lost = w.t - b.seen; if (lost > 9) { b.reload(); yield; return true; } b.reload(); if (lost < 2.2 || (b.skill < 1 && lost < 5) || paTaket(b) || ovan(plats(w, b.fx, b.fy, b.fz))) { b.lookAt(b.fx, b.fy + 1.3, b.fz, 7); yield; continue; } yield* b.walk(b.fx, b.fz, 2, { t: 5, run: false, stop: () => b.vis || !!stop?.() }); if (!b.vis && b.dist(b.fx, b.fz) < 3) { yield* b.idle(2); return true; }
  } return true;
}
export function* revive(b: Bot, q: Actor): Gen { b.claim('up' + q.id, 20); b.say(`Håll ut ${q.name}, jag kommer!`, 20); const ok = yield* b.use('revive', q.id, q.mv.x, q.mv.y + 0.3, q.mv.z, 1.9, { t: 26 }); b.drop('up' + q.id); return ok; }
const suspicious = (b: Bot) => b.a.wanted >= 1 || (b.a.mask && inCity(b.a.mv.x, b.a.mv.z)) || b.w.armed(b.a);
/** Vem är farlig just nu? Körs fem gånger i sekunden. */
export function crimeScan(b: Bot): void {
  const { w, a } = b; let o: Actor | null = null, bs = 1e9; b.foes = 0; const raid = w.bases.some((q) => q.state === 'raid' && b.dist(q.x, q.z) < q.r + 25), hot = suspicious(b) || raid;
  for (const q of w.actors.values()) { if (q.gone || q.st !== OK || (q.kind !== 'pl' && q.kind !== 'guard') || q.team === CRIME) continue; const d = b.dist(q.mv.x, q.mv.z), hit = a.lastHit === q.id && w.t - a.lastHitT < 5; if (d > 95 || (!hit && w.dold(a, q))) continue; const g = q.kind === 'guard'; if (g && q.npc?.tgt !== a.id && !hit) continue; if (!hit && !b.sees(q)) continue; if (!g) { b.mem.cop = w.t; /* bara när det rör den som spelar: polisen är på väg mot någon, eller det var länge sedan */ b.say(`Polis vid ${w.place(q.mv.x, q.mv.z)}`, w.players(CRIME).some((p) => !p.bot && dist2(p.mv.x, p.mv.z, q.mv.x, q.mv.z) < 70) ? 40 : 150, 'bad', 'polis'); } if (!g && !hot && !hit && !(q.act?.k === 'cuff' && q.act.id === a.id)) continue; b.foes++; const s = d * (hit ? 0.5 : 1); if (s < bs) { bs = s; o = q; } }
  if (o) b.spot(o); else b.vis = false;
}
const brave = (b: Bot) => { const { w, a } = b; if (!b.gun(15) || a.hp < 36 + (b.skill < 1 ? 25 : 0)) return false; const mates = w.players(CRIME).filter((q) => q !== a && q.st === OK && b.dist(q.mv.x, q.mv.z) < 40).length; return b.foes <= 1 + mates || b.dist(b.fx, b.fz) < 9; };
/** Tar värdesakerna och lämnar huset innan razzian. */
function* evacuate(b: Bot, x: number, z: number): Gen { const { w, a } = b; b.say('Razzia på väg! Jag räddar det viktigaste.', 60, 'bad'); for (const d of boxes(w)) if (worth(d.s!) > 800 && dist2(d.x, d.z, x, z) < 20 && b.dist(d.x, d.z) < 70) { if (yield* b.open(d)) { yield* b.wait(0.4); for (const k of ['dirty', 'gold', 'jewel', 'stolen', 'pack', 'moon', 'gpu']) b.grab(k); command(w, a, 'close', []); } } for (const d of saljluckor(w)) if (worth(d.s!) > 500 && dist2(d.x, d.z, x, z) < 20 && b.dist(d.x, d.z) < 50) yield* tomLuckan(b, d); for (const d of own(w, 'packer')) if (count(d.s!, 'pack') > 5 && b.dist(d.x, d.z) < 30) yield* empty(b, d, ['pack']); const T = b.dist(x, z) < 16 ? flyktvag(b, 30) : null; if (T) { b.say('Jag tar tunneln ut!', 40, 'bad'); yield* genom(b, T); } b.fx = x; b.fz = z; b.fy = a.mv.y; for (let i = 0; i < 3 && b.dist(x, z) < 60; i++) { const p = away(b); yield* b.walk(p[0], p[1], 2, { run: true, t: 12 }); } b.mem.evac = w.t + 60; return true; }
/** Närmaste lediga bänk, helst med folk omkring. */
function bank(b: Bot): number { const { w, a } = b, S = sitsar(w.m); let o = -1, bs = 42; S.forEach((s, i) => { const d = b.dist(s.x, s.z); if (d > 42 || Math.abs(s.y - a.mv.y) > 1.2 || b.shunned('bank' + i) || w.sitsTagen(s.x, s.z, s.y)) return; let folk = 0; for (const q of w.actors.values()) if (q.kind === 'ped' && !q.gone && dist2(q.mv.x, q.mv.z, s.x, s.z) < 9) folk++; const v = d - Math.min(4, folk) * 5; if (v < bs) { bs = v; o = i; } }); return o; }
/** Närmaste ställe att byta om på: garderoben i gömstället, en egen, eller klädbutiken om det finns pengar. */
function ombyte(b: Bot, max: number): KladPlats | null {
  const { w, a } = b, L: KladPlats[] = w.m.klad.filter((q) => q.t === CRIME); for (const d of own(w, 'garderob')) L.push({ n: 'g' + d.id, pris: 0, x: d.x, y: d.y, z: d.z }); let o: KladPlats | null = null, bs = max;
  for (const q of L) { const d = b.dist(q.x, q.z) + (q.pris ? 12 : 0); if (d < bs && !b.shunned('klad' + q.n) && !/låst|behöver/.test(kladNej(w, a, q))) { bs = d; o = q; } } return o;
}
/** Går dit, stoppar undan vapnet och tar på sig något helt annat. */
function* bytOm(b: Bot, q: KladPlats): Gen {
  const { w, a } = b; b.shun('klad' + q.n, 90); b.mask(false); const s = b.stand(q.x, q.y + 1, q.z, 2.4); if (!(yield* b.walk(s?.[0] ?? q.x, s?.[1] ?? q.z, s ? 0.5 : 1.8, { run: true, t: 30, stop: () => b.vis }))) return false;
  if (w.armed(a)) { const i = a.inv.findIndex((v, j) => j < 6 && !(v && GUNS[v.k])); if (i < 0) return false; command(w, a, 'sel', [i]); yield* b.wait(0.4); } const e = w.t + 5; while (a.seenT <= OSEDD && w.t < e) { if (b.vis) return false; b.lookAt(q.x, q.y + 1.2, q.z); yield; }
  const har = kladsel(a.look).join(), V = STILAR.filter((v) => v.p.join() !== har); command(w, a, 'klad', V[Math.floor(b.rnd(0, V.length - 0.01))]!.p); if (!a.act) return false; b.say('Jag byter om. Ge mig en sekund.', 90, 'crime'); while (a.act?.k === 'klad') { b.lookAt(q.x, q.y + 1.2, q.z); yield; } return true;
}
/** Håller sig undan: byter om eller sätter sig bland folket om det går i närheten, annars hem. */
function* lieLow(b: Bot): Gen {
  if (!b.a.car && b.w.t - b.seen > 4) { const q = ombyte(b, 70); if (q && (yield* bytOm(b, q)) && b.a.wanted < 1) return true; }
  const { w, a } = b, i = !a.car && w.t - b.seen > 4 && !w.players(COP).some((c) => c.st === OK && b.dist(c.mv.x, c.mv.z) < 25) ? bank(b) : -1; b.mask(false);
  if (i >= 0) { const s = sitsar(w.m)[i]!; b.shun('bank' + i, 60); if ((yield* b.use('sitt', i, s.x, s.y + 0.55, s.z, 1.8, { t: 20 })) && a.sits) { b.say('Jag sitter still en stund. De känner inte igen mig här.', 90, 'crime'); while (a.sits && a.wanted >= 1) yield; w.res(a); return true; } }
  const H = home(b) ?? b.w.m.hideout; yield* b.travel(H.x, H.z + 7, 6, { fast: true }); const g = a.car || b.vis ? null : ombyte(b, 26); if (g && a.wanted >= 1) yield* bytOm(b, g); if (!inCity(a.mv.x, a.mv.z)) return true; return yield* b.idle(8);
}

/** Väljer nästa uppgift. Bara sådant som är viktigare än min räknas. */
export function crimePlan(b: Bot, min: number): Want | null {
  const { w, a } = b, t = w.t, M = b.mind; const mk = (n: string, pr: number, g: () => Gen, hold = pr): Want => ({ n, pr, g, hold }); const danger = b.vis || (t - b.seen < 3 && b.foe !== 0), hot = a.wanted >= 1;
  if (danger && b.vis) { const q = b.target(); if (q && min < 88 && !a.car && brave(b)) return mk('strid', 88, () => fight(b)); if (q && min < 86 && !(a.car && b.dist(q.mv.x, q.mv.z) > 60)) return mk('flyr', 86, () => flee(b)); }
  if (min < 84) for (const q of w.players(CRIME)) if (q !== a && q.st === DOWN && b.dist(q.mv.x, q.mv.z) < 60 && !taken(b, 'up' + q.id) && !(danger && b.dist(b.fx, b.fz) < 22)) return mk('hjälper', 84, () => revive(b, q));
  if (min < 78 && !danger && a.hp < 55 && b.n('bandage') + b.n('medkit') > 0) return mk('lägger om', 78, () => b.heal(80)); if (min < 56 && !danger && a.hp < 78 && b.n('bandage') > 0 && !a.car) return mk('lägger om', 56, () => b.heal(80)); if (min < 56 && !danger && b.n('bandage') < 2 && b.n('cloth') >= 24 && !a.car) return mk('gör förband', 56, () => craft(b, 'bandage'));
  if (min < 74) for (const q of w.bases) if ((q.state === 'wait' || q.state === 'ready' || (q.state === 'raid' && b.dist(q.x, q.z) < 40)) && t > (b.mem.evac ?? 0) && b.dist(q.x, q.z) < 90) { let v = 0; for (const d of [...boxes(w), ...egna(w)]) if (dist2(d.x, d.z, q.x, q.z) < 20) v += worth(d.s!); if (q.state === 'raid' && b.gun(15) && b.skill > 0 && a.hp > 60) continue; if (v > 800 || q.state !== 'ready') return mk('evakuerar', 74, () => evacuate(b, q.x, q.z)); }
  const mine = worth(a.inv); if (min < 72 && mine > (hot ? 3000 : 6500)) { const i = w.ext.findIndex((e, j) => (e.st === 'called' || e.st === 'here') && b.dist(w.m.extracts[j]!.x, w.m.extracts[j]!.z) < (e.st === 'here' ? e.t * 4.5 : 260) && !b.shunned('x' + j)); if (i >= 0) return mk('till överlämningen', 72, () => wash(b, i), 73); }
  const luft = b.order ? 82 : 70; if (min < luft && !(danger && b.vis)) { const d = dronMal(b); if (d) return mk('skjuter på drönaren', luft, () => skjutNer(b, d)); } if (min < 66 && hot && inCity(a.mv.x, a.mv.z)) return mk('drar sig undan', 66, () => lieLow(b));
  const left0 = w.match.mode === 'match' ? (w.match.days - w.day + 1) * 720 - w.time : 1e9, rigs = left0 > 600 ? own(w, 'rig').reduce((n, d) => n + 4 - count(d.s!, 'gpu'), 0) - b.n('gpu') : 0;
  if (min < 61 && rigs > 0 && !hot && !taken(b, 'gpu') && !b.shunned('shopostervik')) { const spare = powerLeft(w) - b.n('gpu') * 3, purse = b.n('dirty') + stashCash(b); if (spare > 3.5 && purse > 4300) return mk('köper grafikkort', 61, function* () { b.claim('gpu', 150); const n = Math.min(rigs, Math.floor(spare / 3), Math.floor((purse - 1300) / 2600)); yield* fetchCash(b, n * 2600 + 800); return yield* shopRun(b, 'ostervik', [['gpu', Math.min(n, Math.floor((b.n('dirty') - 400) / 2600))]], 400); }, 63); }
  const left = w.match.mode === 'match' ? (w.match.days - w.day + 1) * 720 - w.time : 1e9, late = left < 330; const all = mine + stashWorth(w); if (min < 62 && !taken(b, 'wash') && t > (b.mem.wash ?? 0) && all > (late ? 2000 : [17500, 16500, 11500][b.skill]! - (w.bases.some((q) => q.ev > 40) ? 4000 : 0))) { b.mem.wash = t + 45; return mk('tvättar', 62, () => wash(b), 73); }
  if (min < 60) { const packs = b.n('pack') * 100 + b.n('moon') * 400 + (own(w, 'packer').length ? 0 : b.n('weed') * 60); if (packs > (late ? 800 : 3400) && t > (b.mem.sell ?? 0)) { const L = snal(b); if (L) return mk('fyller luckan', 60, () => fyllLuckan(b, L), 64); b.mem.sell = t + 25; return mk('säljer', 60, () => sell(b), 64); } }
  if (min < 57) { const l = [...w.conts.values()].filter((c) => c.k === 'bag' && !b.shunned('b' + c.id) && b.dist(c.x, c.z) < 38 && c.s.some((s) => s && (USEFUL[s.k] ?? 0) >= 6)).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0]; if (l && b.room() > 2 && (l.team === CRIME ? !taken(b, 'b' + l.id) : true)) { b.shun('b' + l.id, 25); return mk('plockar upp', 57, () => rummage(b, l)); } }
  if (min < 56) { const c = chore(b); if (c && c.pr > min) return mk(c.n, c.pr, c.g); }
  const hum = w.players(CRIME).some((p) => !p.bot), hb = humanBase(b), robber = a.slot % 2 === 1; if (min >= 50) return null;
  // Rån när det är dags, oftare för den som är lagd åt det hållet
  const R = w.bases.find((q) => q.state === 'raid'), gap = R ? 60 : (robber ? 120 : 270) - b.skill * 20; if (a.hp >= 55 && !hot && t > 100 + (robber ? 60 : 260) && t - (b.mem.rob ?? -1e3) > gap && t - M.heist > 60 && (!robber || t > (b.mem.robT ?? 0))) { b.mem.robT = t + 20; const j = jobList(b)[0]; if (j && j.v > 900) { M.heist = t; return mk('rånar', 50, () => rob(b, j.s), 70); } }
  if (!hot && !b.gun(12) && t > [340, 280, 150][b.skill]! && t > (b.mem.arm ?? 0)) { b.mem.arm = t + 90; const g = arm(b); if (g) return mk('skaffar vapen', 49, g, 63); }
  const seedless = own(w, 'planter').some((d) => d.pl!.some((p) => !p)) && !b.n('seed'); const S = hb || (hum && t < 260 && !M.site) ? null : site(b); const fuel = fuelLow(b); const cash = b.n('dirty');
  if (!hot && fuel && cash + stashCash(b) > 330 && !taken(b, 'skrothandel')) return mk('köper bensin', 48, function* () { b.claim('skrothandel', 90); if (b.n('dirty') < 660) yield* fetchCash(b, 1400); return yield* shopRun(b, 'skrot', skrotList(b, S && cash > 1400 ? lack(b, 8) : {})); }, 63); if (seedless && cash > 500 && t > (b.mem.seed ?? 0) && !taken(b, 'frön')) { b.mem.seed = t + 60; return mk('köper frön', 47, function* () { b.claim('frön', 150); return yield* shopRun(b, nearVillage(b, ['bjorkby', 'tallmo', 'strandnas']), [['seed', 3]]); }, 63); }
  if (S && !siege(w, S.x, S.z)) { const l = nextSteps(w, S, 9, (q) => b.shunned('s' + q.id) || taken(b, 's' + q.id)), T = !hot && left0 > 420 ? tunnelbehov(b, S) : null; if (T && !T.wood && !T.metal && min < 45) return mk('gräver tunnel', 45, () => tunnla(b, S), 52); if (T && !l.length && min < 40) return mk('samlar', 40, () => procure(b, T), 48); if (l.length) { if (b.name !== 'samlar' && l.some((q) => can(b, q))) return mk('bygger', 44, () => construct(b), 52); const need = lack(b, w.t < 90 ? 7 : 11); if (T) for (const k of ['wood', 'metal']) if (T[k]) need[k] = Math.max(need[k] ?? 0, T[k]!); if (Object.keys(need).length) return mk('samlar', 40, () => procure(b, need), 48); } }
  if (hum && t > (b.mem.help ?? 0)) { b.mem.help = t + 30; const n = b.n('wood') < 800 ? 'wood' : b.n('stone') < 700 ? 'stone' : b.n('metal') < 500 ? 'metal' : ''; const box = [...w.deps.values()].find((d) => d.team === CRIME && (d.k === 'cupboard' || d.k === 'box2' || d.k === 'box1') && nItems(d.s!) < d.s!.length - 1); if (box && b.n('wood') + b.n('stone') + b.n('metal') > 900) return mk('lämnar material', 43, function* () { if (b.dist(box.x, box.z) > 60) yield* b.travel(box.x, box.z, 5); if (!(yield* b.open(box))) return false; yield* b.wait(0.4); for (const k of ['wood', 'stone', 'metal', 'tech']) b.put(k, Math.max(0, b.n(k) - (k === 'wood' ? 120 : 60))); command(w, a, 'close', []); b.say('Jag la material i lådan', 60, 'good'); return true; }); if (n) return mk('samlar', 39, () => harvest(b, n as Res, b.n(n) + 520)); }
  if (min < 20) return mk('letar', 20, () => scavenge(b)); return null;
}
const nearVillage = (b: Bot, l: string[]) => l.map((k) => b.w.m.villages.find((v) => v.key === k)!).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0]!.key;
function arm(b: Bot): (() => Gen) | null { const m = b.n('metal'), c = b.n('dirty'); if (m >= 260 && b.n('wood') >= 40 && b.n('tech') >= 3 && b.n('stone') >= 40) return function* () { if (!(yield* craft(b, 'pistol'))) return false; yield* craft(b, 'powder'); yield* craft(b, 'a9', 2); return true; }; if (c > 2900 && !b.shunned('shopskrot')) return () => shopRun(b, 'skrot', [['shotgun', 1], ['a12', 2], ['vest1', 1]]); if (c > 3300) return () => shopRun(b, 'strandnas', [['pistol', 1], ['a9', 2]]); return null; }
