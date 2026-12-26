/** Bottarna och säljluckan. De kriminella fyller på hyllan och tömmer kassan, och polisen stoppar kunder som nyss har handlat. */
import { dist2 } from '../math.ts';
import { KASSA, LUCKA_VAROR } from '../data/kund.ts';
import { CRIME, OK, type Actor, type DepS } from './types.ts';
import { count } from './inv.ts';
import { command } from './uses.ts';
import type { Gast } from './kund.ts';
import type { Bot, Gen } from './botcore.ts';
import type { World } from './world.ts';

/** Så mycket vill bottarna ha på hyllan, när det är dags att fylla på och när kassan ska tömmas. Hellre lite åt gången, för polisen tar allt som ligger framme. */
const HYLLA = 15, SNALT = 7, FULL_KASSA = 1500;
const taken = (b: Bot, k: string): boolean => { const c = b.mind.claims.get(k); return !!c && c.by !== b.a.id && c.t > b.w.t && b.w.actors.has(c.by); };
export const saljluckor = (w: World): DepS[] => [...w.deps.values()].filter((d) => d.k === 'saljlucka' && d.team === CRIME);
/** Luckorna som bottarna har hand om själva. En människas kassa rör de inte. */
export const egna = (w: World): DepS[] => saljluckor(w).filter((d) => w.actors.get(d.own)?.bot !== false || !w.players(CRIME).some((p) => !p.bot));
const lager = (d: DepS): number => Object.keys(LUCKA_VAROR).reduce((n, k) => n + count(d.s!, k), 0);
const lugnt = (b: Bot, d: DepS): boolean => !b.w.bases.some((q) => (q.state === 'raid' || q.state === 'wait') && dist2(q.x, q.z, d.x, d.z) < q.r + 12);

/** Öppnar luckan inifrån huset. */
function* framme(b: Bot, d: DepS): Gen { return (yield* b.use('open', d.id, d.x, d.y + 0.5, d.z, 2.2, { own: d.id, fx: -Math.sin(d.yaw), fz: -Math.cos(d.yaw), t: 20 })) && (yield* b.wait(0.4), true); }
/** En öppen lucka i närheten som börjar ta slut, när boten har något att lägga i den. */
export function snal(b: Bot): DepS | null { if (b.n('pack') + b.n('moon') < 4) return null; return saljluckor(b.w).filter((d) => d.on && b.dist(d.x, d.z) < 45 && lager(d) < SNALT && lugnt(b, d) && !b.shunned('lk' + d.id) && !taken(b, 'lk' + d.id)).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0] ?? null; }
export function* fyllLuckan(b: Bot, d: DepS): Gen {
  b.claim('lk' + d.id, 25); let n = 0; if (yield* framme(b, d)) { n = b.put('pack', HYLLA - lager(d)); n += b.put('moon', Math.min(3, HYLLA - lager(d))); command(b.w, b.a, 'close', []); } b.drop('lk' + d.id); if (!n) { b.shun('lk' + d.id, 45); return false; } b.say('Jag fyllde på luckan', 150, 'crime'); return true;
}
/** En kassa som det är dags att tömma. */
export function kassan(b: Bot, minst = FULL_KASSA, R = 60): DepS | null { return egna(b.w).find((d) => count(d.s!, 'dirty') >= minst && b.dist(d.x, d.z) < R && !b.shunned('ks' + d.id) && !taken(b, 'ks' + d.id)) ?? null; }
export function* tomKassan(b: Bot, d: DepS): Gen { b.claim('ks' + d.id, 25); const n = (yield* framme(b, d)) ? b.grab('dirty') : 0; command(b.w, b.a, 'close', []); b.drop('ks' + d.id); if (!n) b.shun('ks' + d.id, 45); return n > 0; }
/** Polisen är på väg: allt av värde ut ur luckan. */
export function* tomLuckan(b: Bot, d: DepS): Gen { if (!(yield* framme(b, d))) return false; for (const k of ['dirty', ...Object.keys(LUCKA_VAROR)]) b.grab(k); command(b.w, b.a, 'close', []); return true; }
export const kassor = (w: World): number => egna(w).reduce((n, d) => n + (d.s![KASSA]?.n ?? 0), 0);

/** En kund som har handlat och går hem med varorna, inom synhåll för polisen. */
export function kundMedPase(b: Bot, R = 34): Actor | null {
  const { w } = b; let o: Actor | null = null, bs = R; for (const q of w.actors.values()) { if (q.key !== 'kund' || q.gone || q.st !== OK) continue; const g = q.ai as Gast; if (g.klar || !g.kop || b.shunned('kund' + q.id) || taken(b, 'kund' + q.id)) continue; const l = b.dist(q.mv.x, q.mv.z); if (l < bs && b.sees(q)) { bs = l; o = q; } } return o;
}
/** Springer ifatt kunden och känner igenom fickorna. */
export function* stoppaKund(b: Bot, q: Actor): Gen {
  const { w, a } = b, g = q.ai as Gast, e = w.t + 18, k = 'kund' + q.id; b.claim(k, 20); b.say(`Jag stoppar någon som kommer från ett hus vid ${w.place(q.mv.x, q.mv.z)}`, 60, 'cop'); try {
    while (w.t < e && w.actors.has(q.id) && q.st === OK && !g.klar) {
      yield* b.beat(); if (a.car) { yield* b.alight(); continue; } if (b.dist(q.mv.x, q.mv.z) > 2) { yield* b.walk(q.mv.x + q.mv.vx * 0.5, q.mv.z + q.mv.vz * 0.5, 1.3, { run: true, t: 1.2, stop: () => b.dist(q.mv.x, q.mv.z) < 1.8 }); continue; }
      yield* b.act('visit', q.id, () => b.lookAt(q.mv.x, q.mv.y + 1.2, q.mv.z)); if (!g.klar) yield* b.wait(0.2);
    } return g.klar;
  } finally { b.drop(k); b.shun(k, 200); }
}
