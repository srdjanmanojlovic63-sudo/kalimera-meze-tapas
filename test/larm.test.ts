import { beforeEach, describe, expect, it } from 'vitest';
import { Room } from '../src/shared/net/room.ts';
import type { EcoInfo } from '../src/shared/net/proto.ts';
import { startAlarm } from '../src/shared/sim/econ.ts';
import { ANAR_T, KLIPPT_T, KLIPP_FORT, KLIPP_T, klippt, LAGA_T, TYST_T, type LarmS } from '../src/shared/sim/larm.ts';
import { mk } from '../src/shared/sim/inv.ts';
import { COP, CRIME, type Actor } from '../src/shared/sim/types.ts';
import { findUse, startUse } from '../src/shared/sim/uses.ts';
import type { World } from '../src/shared/sim/world.ts';

let w: World, rum: { eco(a: Actor): EcoInfo }, tjuv: Actor, snut: Actor, bank: LarmS, sagt: { tm: number; txt: string }[];
const kor = (s: number): void => { for (let i = 0; i < Math.round(s * 30); i++) w.step(); };
const vid = (a: Actor, q: LarmS, sida = 1.15): void => { const x = q.x + Math.cos(q.yaw) * sida, z = q.z - Math.sin(q.yaw) * sida; a.mv.x = x; a.mv.z = z; a.mv.y = w.col.ground(x, z, 0.23, q.y + 1.5).y; a.mv.vx = a.mv.vy = a.mv.vz = 0; };
const gor = (a: Actor, k: string, s: number): void => { startUse(w, a, k, bank.shell, true); kor(s + 0.2); };
const hort = (tm: number, ord: string): boolean => sagt.some((q) => q.tm === tm && q.txt.includes(ord));

beforeEach(() => {
  const r = new Room('T', { mode: 'match', bots: false } as never); w = r.w; rum = r as never; sagt = []; const team = w.team.bind(w); w.team = (tm, txt, ...o) => { sagt.push({ tm, txt }); team(tm, txt, ...o); };
  tjuv = w.addPlayer(CRIME, 'Tjuv', null as never, false); snut = w.addPlayer(COP, 'Snut', null as never, false); bank = w.larm.find((q) => q.namn === 'Norrhamns Sparbank')!; vid(tjuv, bank); snut.mv.x = -100; snut.mv.z = 60; snut.mv.y = w.col.height(-100, 60) + 0.1; kor(0.5);
});

describe('larmen i stan', () => {
  it('syns för polisen, och tiden är sekunder kvar', () => {
    startAlarm(w, bank.shell, tjuv, 'rån'); kor(1); const a = rum.eco(tjuv).alarms[0]!; expect(a.d).toBeGreaterThan(0); expect(rum.eco(snut).alarms).toHaveLength(0);
    kor(5); const p = rum.eco(snut).alarms[0]!; expect(p.shell).toBe(bank.shell); expect(p.t).toBeGreaterThan(60); expect(p.t).toBeLessThanOrEqual(90); expect(p.d).toBeUndefined(); expect(p.q).toBeUndefined(); expect(hort(COP, 'Larm: Norrhamns Sparbank')).toBe(true);
  });
  it('har ett skåp på taket vid sex lokaler', () => { expect(w.larm.map((q) => q.namn).sort()).toEqual(['Guldsmeden', 'Hamnlagret', 'Klubb Midnatt', 'Norrhamns Sparbank', 'Närlivs', 'Tanka 24']); });
});

describe('larmskåpet', () => {
  it('går att klippa, fortare med kabelvinda, och bara av tjuvar', () => {
    const u = findUse(w, tjuv, { k: 'klipp', id: bank.shell }); expect(u?.k).toBe('klipp'); expect(u?.dur).toBe(KLIPP_T); tjuv.inv[8] = mk('wire', 1); expect(findUse(w, tjuv, { k: 'klipp', id: bank.shell })?.dur).toBe(KLIPP_FORT); vid(snut, bank, -1.15); expect(findUse(w, snut, { k: 'klipp', id: bank.shell })?.k).not.toBe('klipp');
    gor(tjuv, 'klipp', KLIPP_FORT); expect(klippt(w, bank.shell)).toBe(true);
  });
  it('ger tjuvarna tid: polisen får veta först när ett vittne ringer', () => {
    gor(tjuv, 'klipp', KLIPP_T); startAlarm(w, bank.shell, tjuv, 'rån'); kor(TYST_T - 3); expect(rum.eco(snut).alarms).toHaveLength(0); expect(hort(COP, 'rån')).toBe(false); kor(5); expect(rum.eco(snut).alarms[0]?.q).toBe(1); expect(hort(COP, 'Vittnen ringer')).toBe(true);
  });
  it('hinner klippas medan ett rån redan pågår', () => { startAlarm(w, bank.shell, tjuv, 'rån'); w.alarms.get(bank.shell)!.jam = w.t + 20; gor(tjuv, 'klipp', KLIPP_T); kor(20); expect(rum.eco(snut).alarms).toHaveLength(0); });
  it('tystnar när det redan ringer', () => { startAlarm(w, bank.shell, tjuv, 'rån'); kor(6); expect(rum.eco(snut).alarms[0]?.q).toBeUndefined(); gor(tjuv, 'klipp', KLIPP_T); expect(rum.eco(snut).alarms[0]?.q).toBe(1); });
  it('märks av larmcentralen efter en stund', () => { gor(tjuv, 'klipp', KLIPP_T); expect(rum.eco(snut).larm).toHaveLength(0); expect(rum.eco(tjuv).larm[0]?.v).toBe(0); kor(ANAR_T + 2); expect(hort(COP, 'Larmfel')).toBe(true); expect(rum.eco(snut).larm).toHaveLength(1); expect(rum.eco(tjuv).larm[0]?.v).toBe(1); });
  it('kan lagas av polisen, och då går larmet direkt om rånet pågår', () => {
    gor(tjuv, 'klipp', KLIPP_T); startAlarm(w, bank.shell, tjuv, 'rån'); kor(4); vid(snut, bank, -1.15); expect(findUse(w, snut, { k: 'laga', id: bank.shell })?.k).toBe('laga'); const p = w.match.pts[COP]!; gor(snut, 'laga', LAGA_T); kor(1.5);
    expect(klippt(w, bank.shell)).toBe(false); expect(w.match.pts[COP]).toBe(p + 1); expect(rum.eco(snut).alarms[0]?.q).toBeUndefined(); expect(hort(COP, 'Larm: Norrhamns Sparbank')).toBe(true); expect(findUse(w, tjuv, { k: 'klipp', id: bank.shell })?.k).not.toBe('klipp');
  });
  it('startar om av sig självt', () => { gor(tjuv, 'klipp', KLIPP_T); kor(KLIPPT_T + 2); expect(klippt(w, bank.shell)).toBe(false); expect(hort(CRIME, 'Reservlarmet')).toBe(true); });
});
