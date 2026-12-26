import { beforeEach, describe, expect, it } from 'vitest';
import { randomLook } from '../src/shared/data/look.ts';
import { brain } from '../src/shared/sim/bot.ts';
import type { Bot, Gen } from '../src/shared/sim/botcore.ts';
import { rob } from '../src/shared/sim/botcrime.ts';
import { bytTak, flyktUpp, har, hanger, paTaket, taLeder } from '../src/shared/sim/bottak.ts';
import { klippt } from '../src/shared/sim/larm.ts';
import { LINA } from '../src/shared/sim/move.ts';
import { karta, ovan, plats, rutt, vagar } from '../src/shared/sim/takkarta.ts';
import { COP, CRIME, OK, type Actor } from '../src/shared/sim/types.ts';
import { findUse, startUse } from '../src/shared/sim/uses.ts';
import { World } from '../src/shared/sim/world.ts';

let w: World, sagt: string[];
beforeEach(() => { w = new World({ seed: 1, mode: 'sandbox' } as never); w.time = 200; sagt = []; const t = w.team.bind(w); w.team = (tm, txt, ...o) => { sagt.push(txt); t(tm, txt, ...o); }; });
const ny = (team: number, x: number, y: number, z: number, namn = 'Prov', bot = true): Actor => { const a = w.addPlayer(team as never, namn, randomLook(5), bot); satt(a, x, y, z); return a; };
const satt = (a: Actor, x: number, y: number, z: number): void => { const m = a.mv; m.x = x; m.y = y; m.z = z; m.vx = m.vy = m.vz = 0; m.lad = 0; m.gr = true; };
const steg = (s: number, till?: () => boolean): boolean => { for (let i = 0; i < s * 30; i++) { w.step(); w.ev.length = 0; if (till?.()) return true; } return false; };
/** Kör en uppgift tills den är klar och ger svaret. */
const kor = (b: Bot, g: Gen, sek: number): boolean | null => { let svar: boolean | null = null; b.start('prov', 99, (function* () { const r = yield* g; svar = !!r; return !!r; })()); steg(sek, () => svar !== null); return svar; };
/** Startar en jakt: polisen har just sett den misstänkte. */
const jaga = (p: Actor, t: Actor): Bot => { const b = brain(w, p); b.foe = t.id; b.seen = w.t; b.fx = t.mv.x; b.fy = t.mv.y; b.fz = t.mv.z; return b; };

describe('kartan över taken', () => {
  it('vet vilket tak varje ände hör till', () => { for (const e of karta(w).A) expect(plats(w, e.x, e.y, e.z), `väg ${e.v}`).toEqual({ t: e.t, v: -1 }); });
  it('skiljer på gatan, taket, stegen och den som just hoppat', () => {
    expect(plats(w, 0, 0.1, 100)).toEqual({ t: -1, v: -1 }); const v = vagar(w)[7]!, m = plats(w, v.a[0], 7, v.a[2]); expect(m.v).toBe(7); expect(ovan(m)).toBe(true); expect(ovan(plats(w, v.a[0], 0.14, v.a[2]))).toBe(false);
    /* strax utanför kanten men i takhöjd räknas som taket, längre ut gör det inte det */ const t = plats(w, -44, 13.6, 92).t; expect(t).toBeGreaterThanOrEqual(0); expect(plats(w, -42.6, 13.6, 94.4).t).toBe(t); expect(plats(w, -38, 13.6, 94.4).t).toBe(-1); expect(plats(w, -42.6, 8, 94.4).t).toBe(-1);
  });
  it('hittar vägen upp till varje tak och ner igen, men inte genom det som är stängt', () => {
    const T = [...new Set(karta(w).A.map((e) => e.t).filter((t) => t >= 0))]; expect(T.length).toBeGreaterThan(20);
    for (const t of T) { const upp = rutt(w, { t: -1, v: -1 }, 0, 100, { t })!; expect(upp?.length, `upp till ${t}`).toBeGreaterThan(0); const e = karta(w).A.find((q) => q.t === t)!, ner = rutt(w, { t, v: -1 }, e.x, e.z, { t: -1 })!; expect(ner?.length, `ner från ${t}`).toBeGreaterThan(0); for (const q of ner) if (vagar(w)[q.v]!.k === 'lina') expect(q.upp).toBe(true); }
    expect(rutt(w, { t: -1, v: -1 }, 0, 100, { t: T[0]! }, [], () => true)).toBeNull();
  });
});

describe('bottarna på taken', () => {
  it('tar varenda stege, trappa, bro och lina åt båda hållen utan att slå sig', () => {
    const a = ny(CRIME, 0, 0.1, 100), b = brain(w, a), hp = a.hp; a.wanted = 0;
    vagar(w).forEach((v, i) => { for (const upp of v.k === 'lina' ? [true] : [true, false]) { const p = upp ? v.a : v.b, q = upp ? v.b : v.a, t = upp ? v.till : v.fran; satt(a, p[0], p[1] + 0.02, p[2]); w.step(); let dar = -9; const r = kor(b, (function* () { const s = yield* taLeder(b, [{ v: i, upp }], { run: true }); dar = plats(w, a.mv.x, a.mv.y, a.mv.z).t; return s; })(), 25); expect(r, `${v.k} ${i} ${upp ? 'upp' : 'ner'}`).toBe(true); expect(dar, `${v.k} ${i} ${upp ? 'upp' : 'ner'}`).toBe(t); expect(Math.hypot(a.mv.x - q[0], a.mv.z - q[2])).toBeLessThan(5); } });
    expect(a.hp).toBe(hp);
  });
  it('byter tak på egen hand, från gatan och tillbaka', () => { const a = ny(CRIME, -30, 0.2, 90), b = brain(w, a), e = karta(w).A.find((q) => q.v === 18 && q.t !== -1)!; expect(kor(b, bytTak(b, e.x, e.y, e.z, { run: true }), 90)).toBe(true); expect(har(b).t).toBe(e.t); expect(kor(b, bytTak(b, undefined, undefined, undefined, { run: true }), 60)).toBe(true); expect(paTaket(b)).toBe(false); expect(a.st).toBe(OK); }, 20000);
  it('springer aldrig över kanten', () => {
    const a = ny(CRIME, -49, 13.62, 90), b = brain(w, a); for (let n = 0; n < 12; n++) { satt(a, -49 + (n % 3) * 2, 13.62, 86 + n); const v = (n / 12) * Math.PI * 2; kor(b, (function* () { for (let i = 0; i < 120; i++) { b.go(Math.cos(v), Math.sin(v), true); yield; } return true; })(), 5); expect(a.mv.y, `håll ${n}`).toBeGreaterThan(13); }
  });
  it('fortsätter upp när något annat blir viktigare mitt på stegen', () => {
    const v = vagar(w)[7]!, a = ny(CRIME, v.a[0], v.a[1] + 0.02, v.a[2]), b = brain(w, a); b.start('prov', 99, taLeder(b, [{ v: 7, upp: true }], { run: true })); steg(3.2); expect(a.mv.lad).toBeGreaterThan(0); expect(a.mv.y).toBeGreaterThan(4); b.start('annat', 100, (function* () { for (let i = 0; i < 300; i++) yield; return true; })()); steg(5); expect(a.hp).toBe(100); expect(a.mv.y).toBeGreaterThan(v.b[1] - 0.6);
  });
});

describe('flykten och jakten', () => {
  it('flyr upp bara när försprånget räcker', () => {
    const v = vagar(w)[16]!, a = ny(CRIME, v.a[0] + 4, 0.16, v.a[2]), b = brain(w, a), p = ny(COP, v.a[0] + 34, 0.16, v.a[2], 'Ek'); b.lv = 2; const vet = (): void => { b.foe = p.id; b.seen = w.t; b.fx = p.mv.x; b.fy = p.mv.y; b.fz = p.mv.z; };
    vet(); expect(flyktUpp(b)).toBe(16); satt(p, v.a[0] + 9, 0.16, v.a[2]); vet(); expect(flyktUpp(b)).not.toBe(16); a.hp = 15; satt(p, v.a[0] + 34, 0.16, v.a[2]); vet(); expect(flyktUpp(b)).toBe(-1);
  });
  it('en polis klättrar efter medan den andra vaktar en väg ner', () => {
    const v = vagar(w)[12]!, t = ny(CRIME, v.b[0] - 1.5, v.b[1], v.b[2] - 2, 'Räv', false); t.wanted = 2; t.wantT = 300; t.noise = 22; ny(COP, -100, 0.2, 60, 'Chefen', false) /* bottarna pratar bara när en människa hör på */; const p = [ny(COP, v.a[0] + 3, 0.16, v.a[2] + 6, 'Ek'), ny(COP, v.a[0] + 8, 0.16, v.a[2] + 2, 'Berg')], B = p.map((q) => jaga(q, t)); let upp = 0, bada = 0, vakt = 0; const ner = karta(w).A.filter((e) => e.t < 0);
    steg(14, () => { t.noise = 22; const n = B.filter(paTaket).length; upp = Math.max(upp, n); if (n > 1) bada++; if (n === 1) { const q = p[paTaket(B[0]!) ? 1 : 0]!; if (ner.some((e) => Math.hypot(e.x - q.mv.x, e.z - q.mv.z) < 5)) vakt++; } return t.st !== OK; });
    expect(upp).toBe(1); expect(bada).toBe(0); expect(vakt).toBeGreaterThan(30); expect(sagt.some((s) => s.includes('klättrar efter'))).toBe(true); expect(sagt.some((s) => s.startsWith('Jag vaktar'))).toBe(true);
  });
  it('polisen väntar nedanför när någon har fått en stöt mitt på stegen', () => {
    const v = vagar(w)[13]!, t = ny(CRIME, v.a[0], 0.16, v.a[2], 'Räv'), p = ny(COP, v.a[0] + 9, 0.16, v.a[2] - 3, 'Ek'), b = brain(w, t), P = brain(w, p); b.start('prov', 99, taLeder(b, [{ v: 13, upp: true }], { run: true })); P.start('prov', 99, (function* () { for (let i = 0; i < 900; i++) yield; return true; })()); expect(steg(5, () => t.mv.y > 5.5)).toBe(true); P.quit(); t.wanted = 2; t.wantT = 300; t.stun = 3; jaga(p, t); let hogst = 0, hang = 0; steg(12, () => { hogst = Math.max(hogst, p.mv.y); if (hanger(brain(w, p), t)) hang++; return t.st !== OK; }); expect(hang).toBeGreaterThan(10); expect(hogst).toBeLessThan(1.5); expect(t.st).not.toBe(OK); expect(t.hp).toBeGreaterThan(0);
  });
  it('bara en i taget får åka på en lina', () => {
    const v = vagar(w)[30]!, a = ny(CRIME, v.a[0], v.a[1] + 0.02, v.a[2], 'Ett', false), c = ny(CRIME, v.a[0], v.a[1] + 0.02, v.a[2] + 0.7, 'Två', false); steg(0.3); expect(findUse(w, c, { k: 'lina', id: v.i })?.k).toBe('lina'); startUse(w, a, 'lina', v.i, true); steg(0.6); expect(a.mv.lad).toBeGreaterThanOrEqual(LINA); expect(findUse(w, c, { k: 'lina', id: v.i })).toBeNull(); expect(findUse(w, c, { k: 'info', id: v.i })?.label).toContain('Någon åker'); steg(9, () => a.mv.lad < LINA); steg(0.2); expect(findUse(w, c, { k: 'lina', id: v.i })?.k).toBe('lina');
  });
});

describe('larmskåpen och bottarna', () => {
  it('rånaren klipper larmet först, och polisen klättrar upp och lagar det', () => {
    const s = w.m.shells.find((q) => q.key === 'narlivs')!, a = ny(CRIME, s.x + 46, 0.16, s.z + 14, 'Räv'), b = brain(w, a); ny(CRIME, 150, 1.2, 52, 'Boss', false); b.lv = 2; b.order = { k: 'rob', x: s.x, z: s.z, by: a.id } as never; let svar: boolean | null = null; b.start('prov', 99, (function* () { const r = yield* rob(b, s); svar = !!r; return !!r; })()); expect(steg(90, () => klippt(w, s.id) || svar !== null)).toBe(true); expect(klippt(w, s.id)).toBe(true); expect(sagt.some((q) => q.startsWith('Jag klipper larmet'))).toBe(true);
    b.quit(); w.removeActor(a); ny(COP, -100, 0.2, 60, 'Chefen', false); const p = ny(COP, s.x + 20, 0.16, s.z + 20, 'Ek'); brain(w, p).lv = 1; expect(steg(140, () => !klippt(w, s.id))).toBe(true); expect(sagt.some((q) => q.includes('lagar larmet'))).toBe(true); expect(w.larm.find((q) => q.shell === s.id)!.vila).toBeGreaterThan(w.t);
  }, 30000);
});
