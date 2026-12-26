import { beforeEach, describe, expect, it } from 'vitest';
import { GRADER, gradAv, stadaKort, TITLAR, TOPP, TROFEER, UPPDRAG, visaTitel } from '../src/shared/data/karriar.ts';
import { GLYPH } from '../src/client/ui/dom.ts';
import { Room } from '../src/shared/net/room.ts';
import { addDep } from '../src/shared/sim/base.ts';
import { depositExtract, heistDone, sellGoods } from '../src/shared/sim/econ.ts';
import { mk } from '../src/shared/sim/inv.ts';
import { klipp } from '../src/shared/sim/larm.ts';
import { noInput, taLina } from '../src/shared/sim/move.ts';
import { addEv, callDone, depositEvidence } from '../src/shared/sim/police.ts';
import { skruvaPa } from '../src/shared/sim/skruva.ts';
import { COP, CRIME, type Actor } from '../src/shared/sim/types.ts';
import { startUse } from '../src/shared/sim/uses.ts';
import type { World } from '../src/shared/sim/world.ts';

let w: World, tjuv: Actor, snut: Actor, bot: Actor, R: Record<string, number>;
const kor = (s: number): void => { for (let i = 0; i < Math.round(s * 30); i++) w.step(); };
beforeEach(() => {
  w = new Room('T', { mode: 'match', bots: false } as never).w; R = {}; const emit = w.emit.bind(w); w.emit = (e) => { if (e.e === 'stat') { const k = `${e.to}:${String(e.k)}`; R[k] = (R[k] ?? 0) + (e.n as number); } emit(e); };
  tjuv = w.addPlayer(CRIME, 'Tjuv', null as never, false); snut = w.addPlayer(COP, 'Snut', null as never, false); bot = w.addPlayer(CRIME, 'Bot', null as never, true);
});
const fick = (a: Actor, k: string): number => R[`${a.id}:${k}`] ?? 0;

describe('räknarna till karriären', () => {
  it('räknar rånet en gång per ställe, och för sig när larmet är klippt', () => {
    const shell = w.m.shells.find((q) => q.kind === 'narlivs')!.id, H = w.m.heists.map((h, i) => [h, i] as const).filter(([h]) => h.shell === shell); heistDone(w, tjuv, H[0]![1], 'hgrab'); heistDone(w, tjuv, H[1]![1], 'hgrab'); expect(fick(tjuv, 'ran')).toBe(1); expect(fick(tjuv, 'tystran')).toBe(0);
    const bank = w.larm.find((q) => q.namn === 'Norrhamns Sparbank')!; klipp(w, tjuv, bank.shell); expect(fick(tjuv, 'klipp')).toBe(1); heistDone(w, tjuv, w.m.heists.findIndex((h) => h.shell === bank.shell && h.k === 'register'), 'hgrab'); expect(fick(tjuv, 'ran')).toBe(2); expect(fick(tjuv, 'tystran')).toBe(1);
  });
  it('ger hela laget pengarna som lastas men bara säljaren det som säljs', () => {
    const v = w.m.villages[1]!; tjuv.mv.x = v.buyer.x; tjuv.mv.z = v.buyer.z; tjuv.inv[8] = mk('pack', 3); sellGoods(w, tjuv, 'pack', 3); expect(fick(tjuv, 'salj')).toBeGreaterThan(300);
    const kompis = w.addPlayer(CRIME, 'Kompis', null as never, false); w.ext[0]!.st = 'here'; tjuv.inv = tjuv.inv.map(() => null); tjuv.inv[6] = mk('dirty', 9000); depositExtract(w, tjuv, 0); expect(fick(tjuv, 'ut')).toBe(8000); expect(fick(kompis, 'ut')).toBe(8000); expect(fick(snut, 'ut')).toBe(0); expect(fick(bot, 'ut')).toBe(0);
  });
  it('mäter linan i meter', () => { const l = w.col.linor[0]!; tjuv.mv.x = l.ax; tjuv.mv.z = l.az; tjuv.mv.y = l.ay - 2; taLina(tjuv.mv, w.col, 0); for (let i = 0; i < 90; i++) { tjuv.q.push({ ...noInput(), s: tjuv.seq + 1 }); w.step(); } expect(fick(tjuv, 'lina')).toBeGreaterThan(l.L * 0.6); expect(fick(tjuv, 'lina')).toBeLessThan(l.L + 2); });
  it('räknar inte samma vapendel två gånger i rad', () => { tjuv.inv[0] = mk('rifle', 1, 10); for (let i = 0; i < 4; i++) { tjuv.inv[8] = mk('rodpunkt', 1); delete tjuv.inv[0]!.m; skruvaPa(w, tjuv, tjuv.inv, 8, tjuv.inv, 0); } expect(fick(tjuv, 'skruv')).toBe(1); tjuv.inv[8] = mk('laser', 1); skruvaPa(w, tjuv, tjuv.inv, 8, tjuv.inv, 0); expect(fick(tjuv, 'skruv')).toBe(2); });
  it('räknar polisens arbete', () => {
    tjuv.inv = tjuv.inv.map(() => null); w.jail(tjuv, snut); expect(fick(snut, 'grip')).toBe(0); /* fel person */ tjuv.wanted = 2; w.jail(tjuv, snut); expect(fick(snut, 'grip')).toBe(1); snut.inv[8] = mk('evid', 7); depositEvidence(w, snut); expect(fick(snut, 'besl')).toBe(7);
    for (let i = 0; i < 60 && !w.calls.length; i++) kor(1); callDone(w, snut, w.calls[0]!.id); expect(fick(snut, 'kall')).toBe(1);
  });
  it('samlar bevis i hela tal till hela polislaget', () => { for (let i = 0; i < 4; i++) addDep(w, CRIME, i ? 'planter' : 'cupboard', 60 + i * 2, w.col.height(60 + i * 2, -100), -100, 0, tjuv.id); kor(2); const b = w.bases[0]!; expect(b).toBeTruthy(); b.born = -9999; expect(addEv(w, b, 10, 'syn')).toBeGreaterThan(3); kor(1.2); const n = fick(snut, 'bevis'); expect(n).toBeGreaterThanOrEqual(3); expect(Number.isInteger(n)).toBe(true); expect(fick(tjuv, 'bevis')).toBe(0); });
  it('räknar den som hjälper upp en kompis', () => { const k = w.addPlayer(CRIME, 'Kompis', null as never, false); w.hurt(k, 500, null, 'fall', { raw: true }); expect(k.st).toBe(1); k.mv.x = tjuv.mv.x + 0.8; k.mv.z = tjuv.mv.z; k.mv.y = tjuv.mv.y; startUse(w, tjuv, 'revive', k.id, true); kor(6); expect(fick(tjuv, 'hjalp')).toBe(1); });
  it('är tyst för bottar och när matchen är slut', () => { w.stat(bot, 'ran'); expect(fick(bot, 'ran')).toBe(0); w.match.over = 1; w.stat(tjuv, 'ran'); expect(fick(tjuv, 'ran')).toBe(0); });
});

describe('listorna', () => {
  it('har grader som bara går uppåt, lika många på båda sidor', () => { for (const s of [1, 2] as const) { expect(GRADER[s]).toHaveLength(TOPP + 1); GRADER[s].forEach((g, i) => { if (i) expect(g[1]).toBeGreaterThan(GRADER[s][i - 1]![1]); }); } expect(gradAv(1, 0)).toBe(0); expect(gradAv(1, 29)).toBe(0); expect(gradAv(1, 30)).toBe(1); expect(gradAv(2, 1e9)).toBe(TOPP); });
  it('har uppdrag med egna namn, stigande mål, text och en symbol som finns', () => { expect(new Set(UPPDRAG.map((q) => q.k)).size).toBe(UPPDRAG.length); for (const q of UPPDRAG) { expect(q.n[1]).toBeGreaterThanOrEqual(q.n[0]); expect(q.n[2]).toBeGreaterThanOrEqual(q.n[1]); expect(GLYPH[q.g], q.k).toBeTruthy(); for (const n of q.n) expect(q.t(n)).not.toMatch(/undefined|NaN|\bett (dörr|komp|kund|drön|razz|tunn|utryck|plant|best|vapen|miss)/); } });
  it('har minst fyra uppdrag för en ny spelare på varje sida', () => { for (const s of [1, 2]) expect(UPPDRAG.filter((q) => (q.s === 0 || q.s === s) && !q.fran).length).toBeGreaterThanOrEqual(6); });
  it('har troféer som räknar något som finns', () => { const K = new Set([...UPPDRAG.map((q) => q.k), 'match', 'vinst']); for (const t of TROFEER) { expect(K.has(t.k), t.id).toBe(true); expect(GLYPH[t.g], t.id).toBeTruthy(); } expect(new Set(TITLAR).size).toBe(TITLAR.length); });
  it('städar kortet från nätet', () => { expect(stadaKort(undefined)).toEqual([0, 0, 0]); expect(stadaKort([99, -4, 'x'])).toEqual([TOPP, 0, 0]); expect(stadaKort([3.7, 2, 1])).toEqual([3, 2, 1]); expect(visaTitel([3, 1, 0], 1)).toBe(GRADER[1][3]![0]); expect(visaTitel([3, 1, 2], 1)).toBe(TITLAR[2]); });
});
