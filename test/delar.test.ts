import { describe, expect, it } from 'vitest';
import { World } from '../src/shared/sim/world.ts';
import { command } from '../src/shared/sim/uses.ts';
import { addDep } from '../src/shared/sim/base.ts';
import { count, hotOf, hotValue, mk } from '../src/shared/sim/inv.ts';
import { basta, skruvaAllt } from '../src/shared/sim/skruva.ts';
import { vapenHang, vapenTa } from '../src/shared/sim/hus.ts';
import { noInput } from '../src/shared/sim/move.ts';
import { COP, CRIME, OK, type Actor } from '../src/shared/sim/types.ts';
import { DELAR, delarna, harPlats, ihop, isar, koda, likaDelar, passar, PLATSER, slackt, STORT, vapen, vaxla, yta } from '../src/shared/data/delar.ts';
import { ARMORY, GUNS, ITEMS, RECIPES, SHOPS } from '../src/shared/data/items.ts';
import { loadWorld, saveWorld } from '../src/shared/net/save.ts';

const run = (w: World, s: number, f?: () => boolean | void) => { for (let i = 0; i < s * 30; i++) { if (f?.()) return true; w.step(); } return false; };
const put = (a: Actor, x: number, y: number, z: number) => { a.mv.x = x; a.mv.y = y; a.mv.z = z; a.mv.vx = a.mv.vz = 0; a.hist = []; };
const sag = (w: World, a: Actor): string[] => w.ev.filter((e) => e.e === 'msg' && (e.to === a.id || e.tm === a.team)).map((e) => String(e.txt));
/** Trycker på knapparna b i n steg. */
const tryck = (w: World, a: Actor, b: number, n: number) => { for (let i = 0; i < n; i++) { const q = noInput(); q.s = a.seq + 1; q.rt = w.t; q.b = b; q.yaw = q.ay = a.yaw; q.pitch = q.ap = a.pitch; a.q.push(q); w.step(); } };
/** En ensam tjuv i skogen med tom ryggsäck, polisen långt bort. */
const start = (...inv: ReturnType<typeof mk>[]) => { const w = new World({ seed: 3 }), c = w.addPlayer(CRIME, 'Tjuv', null, false), p = w.addPlayer(COP, 'Snut', null, false); w.time = 0.25 * 720; w.rainT = 1e6; const q = w.m.clearings[0]!; put(c, q.x, w.col.height(q.x, q.z), q.z); put(p, q.x + 180, w.col.height(q.x + 180, q.z), q.z); c.inv.fill(null); inv.forEach((s, i) => (c.inv[i] = s)); c.sel = 0; run(w, 0.5); w.ev = []; return { w, c, p }; };

describe('vapendelar', () => {
  it('koden för delarna är alltid i samma ordning, tål skräp och bär ytan', () => {
    const L = ['laser', 'rodpunkt', 'magplus', 'dampare'].map((k) => DELAR[k]!); expect(koda(L)).toBe('rdml'); expect(delarna('lmdr').map((d) => d.k).sort()).toEqual(L.map((d) => d.k).sort()); expect(delarna('x?r9').map((d) => d.k)).toEqual(['rodpunkt']); expect(delarna('rk').map((d) => d.k), 'två sikten går inte').toEqual(['rodpunkt']);
    expect(koda([])).toBeUndefined(); expect(koda([], 'guld')).toBe(':guld'); expect(yta('rd:guld')).toBe('guld'); expect(delarna('rd:guld')).toHaveLength(2); expect(delarna(':guld')).toHaveLength(0); expect(isar(ihop('pistol', 'rdl'))).toEqual(['pistol', 'rdl']); expect(isar(ihop('bandage'))).toEqual(['bandage', undefined]); expect(ihop('usb', 'x')).toBe('usb');
  });
  it('utan delar är vapnet exakt som förut, och varje del gör det den säger', () => {
    for (const k of Object.keys(GUNS)) expect(vapen(k), k).toMatchObject(GUNS[k]!); expect(vapen('hammer')).toBeUndefined(); const G = GUNS.rifle!, V = (m: string) => vapen('rifle', m)!; expect(V('r').ads).toBeCloseTo(G.ads * 0.65, 6); expect(V('r').hip).toBe(G.hip); expect(V('r').optik).toBe(1); expect(V('k').optik).toBe(2); expect(V('k').adsT).toBeGreaterThan(G.adsT); expect(V('m').mag).toBe(45); expect(V('m').reload).toBeGreaterThan(G.reload); expect(V('d').tyst).toBe(true); expect(V('d').loud).toBeLessThan(60); expect(V('d').dmg).toBeLessThan(G.dmg); expect(V('b').rv).toBeCloseTo(G.rv * 0.65, 6); expect(V('g').rv).toBeLessThan(G.rv); expect(V('l').hip).toBeLessThan(G.hip); expect(V('l').laser).toBe(true); expect(V('v').lampa).toBe(true);
    /* en del som inte hör till vapnet räknas inte, och sikten samlar inte haglen */ expect(vapen('pistol', 'c')).toMatchObject(GUNS.pistol!); const s = GUNS.shotgun!; expect(vapen('shotgun', 'r')!.ads).toBeGreaterThan(s.ads * 0.7); expect(vapen('shotgun', 'c')!.ads).toBeCloseTo(s.ads * 0.68, 6); expect(vapen('pump', 'm')!.reload, 'laddas ett skott i taget').toBe(GUNS.pump!.reload); expect(vapen('hunter')!.optik).toBe(2); expect(harPlats('hunter', 'sikte')).toBe(false); expect(harPlats('taser', 'under')).toBe(false);
  });
  it('varje del går att tillverka, köpa och hämta ut, och har något vapen att sitta på', () => {
    const affar = new Set(Object.values(SHOPS).flatMap((s) => s.sells.map((q) => q[0]))), bok = new Set(Object.values(DELAR).map((d) => d.c)); expect(bok.size).toBe(Object.keys(DELAR).length);
    for (const d of Object.values(DELAR)) { expect(ITEMS[d.k]?.cat, d.k).toBe('del'); expect(RECIPES.some((r) => r.out === d.k && r.tab === 'delar'), 'recept ' + d.k).toBe(true); expect(affar.has(d.k), 'säljs ' + d.k).toBe(true); expect(d.till.length).toBeGreaterThan(0); for (const g of d.till) expect(GUNS[g], g).toBeTruthy(); expect(PLATSER).toContain(d.p); } for (const g of Object.keys(STORT)) { expect(passar(g, 'magplus')).toBe(true); expect(STORT[g]!).toBeGreaterThan(GUNS[g]!.mag); } expect(ARMORY.filter((q) => ITEMS[q[0]]!.cat === 'del').length).toBeGreaterThan(4);
  });
  it('en del som släpps på ett vapen skruvas på, och den gamla kommer tillbaka', () => {
    const { w, c } = start(mk('rifle', 1, 30), mk('hunter', 1, 5)); c.inv[8] = mk('rodpunkt'); c.inv[9] = mk('kikare'); c.inv[10] = mk('choke'); const mv = (i: number, j: number) => command(w, c, 'mv', [0, i, 0, j, 0]);
    mv(8, 0); expect(c.inv[0]).toMatchObject({ k: 'rifle', d: 30, m: 'r' }); expect(c.inv[8]).toBeNull(); expect(c.draw).toBeGreaterThan(0.3); mv(9, 0); expect(c.inv[0]!.m).toBe('k'); expect(c.inv[9]).toMatchObject({ k: 'rodpunkt' }); w.ev = []; mv(10, 0); expect(c.inv[0]!.m, 'chokern passar inte').toBe('k'); expect(c.inv[10]).toMatchObject({ k: 'choke' }); expect(sag(w, c).join()).toContain('passar inte'); w.ev = []; mv(9, 1); expect(c.inv[1]!.m).toBeUndefined(); expect(sag(w, c)).toContain('Älgstudsaren har redan ett kikarsikte');
    /* av igen */ command(w, c, 'lossa', [0, 0, 0]); expect(c.inv[0]!.m).toBeUndefined(); expect(count(c.inv, 'kikare')).toBe(1); command(w, c, 'lossa', [0, 0, 0]); command(w, c, 'lossa', [0, 0, 9]); command(w, c, 'lossa', [0, 8, 0]); command(w, c, 'lossa', [1, 0, 0]); expect(count(c.inv, 'kikare')).toBe(1); /* full ryggsäck */ mv(c.inv.findIndex((q) => q?.k === 'kikare'), 0); for (let i = 0; i < 30; i++) c.inv[i] ??= mk('stone', 1000); w.ev = []; command(w, c, 'lossa', [0, 0, 0]); expect(c.inv[0]!.m).toBe('k'); expect(sag(w, c)).toContain('Ryggsäcken är full');
  });
  it('högerklick hittar rätt vapen själv: helst det i handen, annars det med en ledig plats', () => {
    const { w, c } = start(mk('pistol', 1, 15), mk('rifle', 1, 30)); c.inv[8] = mk('rodpunkt'); c.inv[9] = mk('rodpunkt'); c.inv[10] = mk('rodpunkt'); c.inv[11] = mk('grepp'); c.inv[12] = mk('choke'); const q = (i: number) => command(w, c, 'quick', [0, i]); q(8); expect(c.inv[0]!.m).toBe('r'); q(9); expect(c.inv[1]!.m).toBe('r'); w.ev = []; q(10); expect(c.inv[10]).toMatchObject({ k: 'rodpunkt' }); expect(sag(w, c)).toContain('Dina vapen har redan en sådan del'); q(11); expect(c.inv[1]!.m).toBe('rg'); w.ev = []; q(12); expect(sag(w, c).join()).toContain('Passar på Avsågad'); expect(c.inv[12]).toMatchObject({ k: 'choke' }); expect(basta(c, 'laser')).toBe(0); expect(basta(c, 'choke')).toBe(-1);
  });
  it('stort magasin rymmer fler, och skotten som blir över hamnar i fickan', () => {
    const { w, c } = start(mk('pistol', 1, 3, 'm'), mk('a9', 40)); tryck(w, c, 64, 2); expect(c.rel).toBeGreaterThan(GUNS.pistol!.reload); expect(run(w, 5, () => c.rel <= 0 && c.inv[0]!.d === 22)).toBe(true); expect(count(c.inv, 'a9')).toBe(21); command(w, c, 'lossa', [0, 0, 2]); expect(c.inv[0]).toMatchObject({ k: 'pistol', d: 15 }); expect(count(c.inv, 'a9')).toBe(28); expect(count(c.inv, 'magplus')).toBe(1);
  });
  it('med ljuddämpare springer inte hela gatan, och polisen får inget larm', () => {
    const prova = (m?: string) => { const { w, c, p } = start(mk('pistol', 1, 15, m)); const s = w.m.shells.find((q) => q.key === 'narlivs')!; put(c, s.x + 14, 0.14, s.z + 18); put(p, 120, 0.14, 190); c.yaw = c.ay = 0; c.pitch = c.ap = 0.9; run(w, 0.3); for (const a of w.actors.values()) if (a.npc) { a.npc.mood = 0; a.wanted = 0; } w.ev = []; tryck(w, c, 0, 2); tryck(w, c, 16, 2); tryck(w, c, 0, 4); const skott = w.ev.find((e) => e.e === 'shot'); return { d: c.inv[0]!.d, q: skott?.q, r: skott?.r as number, radda: [...w.actors.values()].filter((a) => a.npc && a.npc.mood > 0).length, larm: w.ev.some((e) => e.e === 'msg' && e.tm === COP && String(e.txt).startsWith('Skottlossning')) }; };
    const hog = prova(), tyst = prova('d'); expect(hog.d).toBe(14); expect(tyst.d).toBe(14); expect(hog.q).toBeUndefined(); expect(tyst.q).toBe(1); expect(tyst.r).toBeLessThan(hog.r); expect(hog.larm).toBe(true); expect(tyst.larm).toBe(false); expect(hog.radda).toBeGreaterThan(tyst.radda);
  });
  it('delarna följer med när vapnet byter ägare, hängs upp eller sparas', () => {
    const { w, c } = start(mk('rifle', 1, 12, 'rdml')); const D = addDep(w, CRIME, 'vapen', c.mv.x + 1, c.mv.y, c.mv.z, 0, c.id); vapenHang(w, c, D, 2); expect(c.inv[0]).toBeNull(); expect(D.s![2]).toMatchObject({ k: 'rifle', d: 12, m: 'rdml' }); vapenTa(w, c, D, 2); const j = c.inv.findIndex((q) => q?.k === 'rifle'); expect(c.inv[j]).toMatchObject({ d: 12, m: 'rdml' }); command(w, c, 'drop', [j]); const b = [...w.conts.values()].find((q) => q.s.some((s) => s?.k === 'rifle'))!; expect(b.s.find((s) => s?.k === 'rifle')).toMatchObject({ d: 12, m: 'rdml' });
    c.inv[0] = mk('pistol', 1, 9, 'rl'); D.s![1] = mk('smg', 1, 20, 'kdg'); const w2 = new World({ seed: 3 }); expect(loadWorld(w2, JSON.parse(JSON.stringify(saveWorld(w))))).not.toBe(false); const c2 = [...w2.actors.values()].find((a) => a.kind === 'pl' && a.team === CRIME)!; expect(c2.inv[0]).toMatchObject({ k: 'pistol', d: 9, m: 'rl' }); expect([...w2.deps.values()].find((d) => d.k === 'vapen')!.s![1]).toMatchObject({ k: 'smg', d: 20, m: 'kdg' });
  });
  it('en ljuddämpare gör vapnet värt mer för polisen', () => { const r = mk('rifle', 1, 30), d = mk('rifle', 1, 30, 'rd'); expect(hotOf(d) - hotOf(r)).toBe(ITEMS.dampare!.hot); expect(hotValue([d, null])).toBe(hotOf(d)); });
  it('en bot skruvar på det den har hittat', () => { const { w, c } = start(mk('pistol', 1, 15), mk('pump', 1, 8), mk('laser'), mk('choke'), mk('kikare')); expect(skruvaAllt(w, c)).toBe(true); expect(c.inv[0]!.m).toBe('l'); expect(c.inv[1]!.m).toBe('c'); expect(count(c.inv, 'kikare'), 'passar inte på något').toBe(1); expect(skruvaAllt(w, c)).toBe(false); expect(c.st).toBe(OK); });
  it('lasern går att släcka och tända utan att vapnet tappar något', () => {
    expect(vaxla('rdl')).toBe('rdL'); expect(vaxla('rdL:guld')).toBe('rdl:guld'); expect(slackt('rdL')).toBe(true); expect(slackt('rdl:Ljus')).toBe(false); expect(likaDelar('rdl', 'rdL')).toBe(true); expect(likaDelar('rdl', 'rd')).toBe(false); const pa = vapen('rifle', 'rdl')!, av = vapen('rifle', 'rdL')!; expect([pa.laser, pa.slackt, av.laser, av.slackt]).toEqual([true, false, false, true]); expect(av.hip).toBeCloseTo(vapen('rifle', 'rd')!.hip); expect(pa.hip).toBeLessThan(av.hip); expect(av.delar.map((d) => d.k)).toContain('laser');
    const { w, c } = start(mk('rifle', 1, 21, 'rl'), mk('magplus')); c.draw = 0; command(w, c, 'laser', []); expect(c.inv[0]).toMatchObject({ m: 'rL', d: 21 }); expect(c.draw, 'inget ryck i vapnet').toBe(0); command(w, c, 'mv', [0, 1, 0, 0, 1]); expect(c.inv[0]!.m, 'fortfarande släckt när en annan del skruvas på').toBe('rmL'); command(w, c, 'laser', []); expect(c.inv[0]!.m).toBe('rml'); command(w, c, 'laser', []); command(w, c, 'lossa', [0, 0, PLATSER.indexOf('under')]); expect(c.inv[0]!.m).toBe('rm'); expect(count(c.inv, 'laser')).toBe(1); command(w, c, 'laser', []); expect(c.inv[0]!.m, 'inget att tända').toBe('rm');
  });
});
