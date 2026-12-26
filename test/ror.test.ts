import { describe, expect, it } from 'vitest';
import { World } from '../src/shared/sim/world.ts';
import { noInput, type Input } from '../src/shared/sim/move.ts';
import { command, findUse, plantPos } from '../src/shared/sim/uses.ts';
import { addDep, addPiece, link, removeDep, removePiece } from '../src/shared/sim/base.ts';
import { count, mk } from '../src/shared/sim/inv.ts';
import { COP, CRIME, type Actor, type DepS } from '../src/shared/sim/types.ts';
import { ROR, rorTxt, rorVad } from '../src/shared/data/ror.ts';
import { DEPLOY } from '../src/shared/data/build.ts';
import { ITEMS } from '../src/shared/data/items.ts';
import { loadWorld, saveWorld } from '../src/shared/net/save.ts';
import { Room } from '../src/shared/net/room.ts';
import { yawTo } from '../src/shared/math.ts';

const run = (w: World, s: number, f?: (t: number) => void) => { for (let i = 0; i < s * 30; i++) { f?.(i); w.step(); } };
const input = (a: Actor, o: Partial<Input>): Input => ({ ...noInput(), s: a.seq + 1, yaw: a.yaw, pitch: a.pitch, ay: a.ay, ap: a.ap, ...o });
const put = (a: Actor, x: number, y: number, z: number) => { a.mv.x = x; a.mv.y = y; a.mv.z = z; a.mv.vx = a.mv.vz = 0; a.hist = []; };
const aim = (w: World, a: Actor, x: number, y: number, z: number) => { const e = w.eye(a); a.yaw = a.ay = yawTo(e.x, e.z, x, z); a.ap = a.pitch = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); };
/** Ett hus på två gånger två rutor med tak, dörrkarm i öster, elverk och pump. */
const hus = () => {
  const w = new World({ seed: 3 }), c = w.addPlayer(CRIME, 'Tjuv', null, false), p = w.addPlayer(COP, 'Snut', null, false); w.time = 0.25 * 720; w.rainT = 1e6; const q = w.m.clearings[0]!, y = w.col.height(q.x, q.z) + 0.3;
  for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) { addPiece(w, CRIME, 'fsq', q.x + x, y, q.z + z, 0, 1); addPiece(w, CRIME, 'floor', q.x + x, y + 3, q.z + z, 0, 1); }
  for (const s of [-1.5, 1.5]) { addPiece(w, CRIME, 'wall', q.x + s, y, q.z - 3, Math.PI, 1); addPiece(w, CRIME, 'wall', q.x + s, y, q.z + 3, 0, 1); addPiece(w, CRIME, 'wall', q.x - 3, y, q.z + s, -Math.PI / 2, 1); } addPiece(w, CRIME, 'wall', q.x + 3, y, q.z + 1.5, Math.PI / 2, 1); const karm = addPiece(w, CRIME, 'door', q.x + 3, y, q.z - 1.5, Math.PI / 2, 1);
  const D = (k: string, x: number, z: number, h = 0) => addDep(w, CRIME, k, q.x + x, y + h, q.z + z, 0, c.id), gen = D('gen', -2.3, 2.4), pump = D('rorpump', -1, 2.4); gen.s![0] = mk('fuel', 200); put(c, q.x, y, q.z); put(p, q.x + 90, w.col.height(q.x + 90, q.z), q.z); c.inv[2] = mk('rortang'); command(w, c, 'sel', [2]); run(w, 1.2); expect(pump.p).toBe(1);
  return { w, c, p, q, y, D, gen, pump, karm, ror: (a: DepS, b: DepS | null) => command(w, c, 'ror', [a.id, b?.id ?? 0]) };
};
const sag = (w: World, a: Actor): string[] => w.ev.filter((e) => e.e === 'msg' && (e.to === a.id || e.tm === a.team)).map((e) => String(e.txt));

describe('rörpost', () => {
  it('bara det maskinen gör åker vidare, och bara åt rätt håll', () => {
    expect(rorVad('dryer', 'packer')).toEqual(['weed']); expect(rorVad('packer', 'dryer')).toBeNull(); expect(rorVad('box1', 'still')).toEqual(['potato', 'sugar']); expect(rorVad('box1', 'box2')).toBe('*'); expect(rorVad('cupboard', 'box1')).toBeNull(); expect(rorTxt(rorVad('skord', 'box1'))).toBe('färska knoppar och frön');
    for (const k of Object.keys(ROR)) { expect(DEPLOY[k], k).toBeTruthy(); for (const v of [ROR[k]!.in, ROR[k]!.ut]) if (v && v !== '*') for (const i of v) expect(ITEMS[i], i).toBeTruthy(); }
  });
  it('knoppar i lådan blir packade påsar i nästa låda utan att någon rör dem', () => {
    const { w, c, D, ror, gen } = hus(), a = D('box1', -2.3, -2.4), t = D('dryer', -0.8, -2.4), b = D('packer', 1, -2.4), z = D('box1', 1.5, 1); a.s![0] = mk('bud', 30); a.s![1] = mk('wood', 100); ror(a, t); ror(t, b); w.ev = []; ror(b, z); expect(sag(w, c)).toEqual(['Packbordet skickar weedpåsar till trälådan']);
    run(w, 3.2); expect(a.rk).toEqual(['bud']); expect(count(t.s!, 'bud') + count(t.s!, 'weed')).toBeGreaterThan(4); run(w, 60); expect(count(z.s!, 'pack')).toBe(30); expect(count(a.s!, 'bud')).toBe(0); expect(count(a.s!, 'wood'), 'veden ligger kvar').toBe(100); expect(a.rk).toEqual(['']);
    /* utan ström står allt stilla */ gen.on = false; run(w, 1.2); a.s![0] = mk('bud', 10); run(w, 5); expect(count(a.s!, 'bud')).toBe(10);
  });
  it('röret vänds rätt av sig självt, tas bort med samma klick och kan inte gå runt', () => {
    const { w, c, D, ror } = hus(), t = D('dryer', -0.8, -2.4), b = D('packer', 1, -2.4), x = D('box1', 1.5, 1), z = D('box1', 2.4, 2.4), s = D('sofa', -2, 0);
    ror(b, t); expect(t.rr).toEqual([b.id]); expect(b.rr ?? []).toEqual([]); ror(t, b); expect(t.rr).toEqual([]); ror(x, z); expect(x.rr).toEqual([z.id]); ror(z, x); expect(z.rr, 'tvärtom vänder röret').toEqual([x.id]); expect(x.rr).toEqual([]);
    const y = D('box1', 0.2, 1.6); ror(x, y); w.ev = []; ror(y, z); expect(sag(w, c)).toEqual(['Då åker varorna bara runt i en ring']); expect(y.rr ?? []).toEqual([]); /* genom en maskin går det bra */ ror(y, b); ror(b, y); expect(b.rr, 'påsarna får läggas i samma låda').toEqual([y.id]); expect(y.rr).toEqual([]);
    w.ev = []; ror(s, x); expect(s.rr).toBeUndefined(); const g = [...w.deps.values()].find((d) => d.k === 'gen')!; ror(g, t); expect(sag(w, c)).toEqual(['Elverket har inget att skicka till torkställningen']); const l = addDep(w, CRIME, 'box1', t.x + 13, t.y, t.z, 0, c.id); w.ev = []; put(c, t.x + 6, t.y, t.z); ror(t, l); expect(sag(w, c)[0]).toContain('räcker bara 12 meter');
    put(c, x.x, x.y, x.z - 1); ror(x, null); expect(x.rr).toEqual([]); expect(z.rr).toEqual([]); command(w, c, 'sel', [3]); ror(t, b); expect(t.rr, 'utan rörtång går det inte').toEqual([]);
  });
  it('maskinerna tar först, och lådan får det som blir över', () => {
    const { w, D, ror } = hus(), a = D('box2', -2, -2.2), b = D('packer', 1, -2.4), z = D('box1', 1.5, 1); a.s![0] = mk('weed', 20); a.s![1] = mk('jewel', 2); a.s![2] = mk('bud', 5); ror(a, b); ror(a, z); run(w, 14); expect(count(z.s!, 'weed')).toBe(0); expect(count(z.s!, 'jewel')).toBe(2); expect(count(z.s!, 'bud')).toBe(5); expect(count(b.s!, 'weed') + count(b.s!, 'pack')).toBe(20);
    /* potatis och socker fylls på jämnt, och apparaten får plats med flaskorna */ const h = D('still', 2.2, -1), v = D('box1', -2.4, 0); for (let i = 0; i < 6; i++) v.s![i] = mk('potato', 100); v.s![6] = mk('sugar', 100); ror(v, h); run(w, 60); expect(count(h.s!, 'potato')).toBeLessThanOrEqual(200); expect(count(h.s!, 'sugar')).toBeGreaterThan(90); expect(h.s!.filter((s) => !s).length).toBeGreaterThan(3);
  });
  it('rören försvinner med saken, och finns kvar i sparfilen', () => {
    const { w, D, ror } = hus(), t = D('dryer', -0.8, -2.4), b = D('packer', 1, -2.4), z = D('box1', 1.5, 1); ror(t, b); ror(b, z); t.rk = ['weed']; const n = new World({ seed: 9 }); expect(loadWorld(n, JSON.parse(JSON.stringify(saveWorld(w))))).toBe(true); expect(n.deps.get(t.id)!.rr).toEqual([b.id]); expect(n.deps.get(t.id)!.rk).toEqual(['']); expect(n.deps.get(b.id)!.rr).toEqual([z.id]);
    removeDep(w, b.id, false); expect(t.rr).toEqual([]); expect(w.deps.get(z.id)).toBeTruthy(); run(w, 2);
  });
  it('laströret fyller bilen som står bredvid, men inte en bil som är låst', () => {
    const { w, q, y, D, ror } = hus(), a = D('box1', 2.4, 2), l = addDep(w, CRIME, 'lastare', q.x + 4.6, y, q.z + 2, 0, 0); a.s![0] = mk('pack', 40); ror(a, l); run(w, 4); expect(count(a.s!, 'pack'), 'ingen bil, inget åker').toBe(40); const c = w.addCar('van', q.x + 4.9, q.z + 2 - 4.4, 0, 0, true); run(w, 3); expect(count(a.s!, 'pack')).toBe(40); c.lock = false; run(w, 14); expect(count(w.conts.get(c.cont)!.s, 'pack')).toBeGreaterThan(30);
  });
  it('både laget och polisen ser vart rören går och vad som åker', () => {
    const { w, D, ror, c } = hus(); void c; const t = D('dryer', -0.8, -2.4), b = D('packer', 1, -2.4); t.s![0] = mk('weed', 90); ror(t, b); run(w, 2); const r = new Room('T', { mode: 'match', bots: false } as never), i = r.depInfo(t, false); expect(i.rr).toEqual([b.id]); expect(i.rk).toEqual(['weed']); expect(i.cn, 'kablarna är lagets hemlighet').toBeUndefined();
  });
});

describe('skördearm', () => {
  const odl = () => { const h = hus(), P = h.D('planter', 1.2, -1.2), arm = addDep(h.w, CRIME, 'skord', h.q.x + 1.2, h.y + 2.79, h.q.z - 1.2, 0, h.c.id), plant = (g: string, gr: number) => ({ g, gr, w: 1, hp: 1, x: true, f: 0 }); return { ...h, P, arm, plant }; };
  it('klipper det som är moget, sår nytt med bästa fröet och skickar knopparna vidare', () => {
    const { w, D, ror, P, arm, plant } = odl(), t = D('dryer', -0.8, -2.4); P.pl = [plant('GGGSSS', 1), plant('GSXHTX', 0.4), plant('GSXHTX', 1), null]; arm.s![0] = mk('seed', 2, undefined, 'XXXXTT'); arm.s![1] = mk('seed', 1, undefined, 'GGGGSS'); ror(arm, t); run(w, 2); expect(arm.v).toBeGreaterThan(0); expect(Math.floor((arm.v! - 1) / 4)).toBe(P.id);
    run(w, 2.6); expect(P.pl.filter((p) => p && p.gr >= 1).length, 'en i taget').toBe(1); run(w, 14); expect(P.pl[1]!.gr).toBeLessThan(0.7); expect(P.pl.every((p) => p && p.gr < 0.7), 'tomma platser har fått frön').toBe(true); expect(P.pl.some((p) => p!.g === 'GGGGSS'), 'det bästa fröet först').toBe(true); expect(arm.v).toBe(0); expect(count(arm.s!, 'bud')).toBe(0); expect(count(t.s!, 'bud') + count(t.s!, 'weed')).toBeGreaterThan(15);
  });
  it('når inte för långt eller genom väggen, och står still utan ström', () => {
    const { w, q, y, c, D, P, arm, plant, gen } = odl(), F = D('planter', -2, 1); P.pl = [null, null, null, null]; F.pl = [plant('GGGSSS', 1), null, null, null]; run(w, 6); expect(F.pl[0]!.gr).toBe(1); addPiece(w, CRIME, 'fsq', q.x + 4.5, y, q.z - 1.5, 0, 1); const ute = addDep(w, CRIME, 'planter', q.x + 4, y, q.z - 1.2, 0, c.id); w.stabDirty = false; const k = [...w.pieces.values()].find((p) => p.k === 'door')!; removePiece(w, k.id, false); w.stabDirty = false; addPiece(w, CRIME, 'wall', q.x + 3, y, q.z - 1.5, Math.PI / 2, 1); ute.pl![0] = plant('GGGSSS', 1); arm.x = q.x + 2.4; run(w, 6); expect(Math.hypot(plantPos(ute, 0)[0] - arm.x, plantPos(ute, 0)[1] - arm.z)).toBeLessThan(2.5); expect(ute.pl![0]!.gr).toBe(1); expect(arm.v ?? 0).toBe(0);
    gen.on = false; run(w, 1.2); P.pl[0] = plant('GGGSSS', 1); run(w, 6); expect(P.pl[0]!.gr).toBe(1); gen.on = true; run(w, 6); expect(P.pl[0]).toBeNull();
  });
  it('magasinet fylls aldrig av frön, och en full arm säger till', () => {
    const { w, c, P, arm, plant } = odl(); arm.s![0] = mk('seed', 3, undefined, 'XXXXXX'); arm.s![1] = mk('seed', 3, undefined, 'XXXXXT'); for (let n = 0; n < 10; n++) { P.pl = [plant('GGGSS' + 'GSHDXT'[n % 6]!, 1), plant('GG', 0.2), plant('GG', 0.2), plant('GG', 0.2)]; run(w, 5.5); } expect(arm.s!.filter((s) => s?.k === 'seed').length).toBeLessThanOrEqual(2); expect(count(arm.s!, 'bud')).toBeGreaterThan(100); expect(arm.s!.some((s) => s?.k === 'seed' && s.m!.startsWith('GGGSS')), 'de bästa sparas').toBe(true);
    P.pl = [1, 2, 3, 4].map(() => plant('GG', 0.2)); run(w, 4); expect(arm.v).toBe(0); arm.s = arm.s!.map((s) => (s?.k === 'seed' ? s : mk('bud', 98))); P.pl = [plant('GGGSSS', 1), null, null, null]; w.ev = []; run(w, 3); expect(P.pl[0]!.gr).toBe(1); void c; expect(w.ev.some((e) => String(e.txt).includes('Skördearmen är full'))).toBe(true);
  });
});

describe('dörröppnare', () => {
  const dorr = () => { const h = hus(), d = addDep(h.w, CRIME, 'door2', h.karm.x, h.karm.y, h.karm.z, h.karm.yaw, h.c.id, h.karm.id); h.c.inv[3] = mk('dorrm'); command(h.w, h.c, 'sel', [3]); put(h.c, h.karm.x - 2, h.y, h.karm.z); aim(h.w, h.c, h.karm.x, h.y + 2.3, h.karm.z); command(h.w, h.c, 'dep', [3, h.karm.x - 0.17, h.y + 2.31, h.karm.z, -Math.PI / 2]); const o = [...h.w.deps.values()].find((v) => v.k === 'dorrm')!; expect(o, 'sitter ovanför dörren').toBeTruthy(); return { ...h, d, o }; };
  /** Går rakt åt öster (eller väster) så länge det går. */
  const ga = (w: World, a: Actor, hall: number, s: number) => run(w, s, () => { a.q.push(input(a, { mz: 1, yaw: hall > 0 ? -Math.PI / 2 : Math.PI / 2, ay: 0 })); });
  it('öppnar för laget, stänger bakom dem och öppnar inte för polisen', () => {
    const { w, c, p, d, o, karm, y } = dorr(); expect(o.pid).toBe(karm.id); expect(o.x, 'på den sida man stod').toBeLessThan(karm.x); run(w, 1.2); expect(o.p).toBe(1); expect(d.on, 'bara att stå där räcker inte').toBe(false); ga(w, c, 1, 0.7); expect(d.on).toBe(true); ga(w, c, 1, 2); expect(c.mv.x, 'man kommer igenom').toBeGreaterThan(karm.x + 1); run(w, 2.5); expect(d.on, 'och den stänger').toBe(false);
    put(p, karm.x + 2.2, y, karm.z); put(c, karm.x + 30, w.col.height(karm.x + 30, karm.z), karm.z); ga(w, p, -1, 2); expect(d.on).toBe(false); expect(p.mv.x).toBeGreaterThan(karm.x);
  });
  it('går att ställa om så att en strömbrytare styr dörren', () => {
    const { w, c, d, o, gen, y, q, karm } = dorr(), s = addDep(w, CRIME, 'switch', q.x, y + 1.3, q.z - 2.85, 0, c.id); for (const e of w.deps.values()) e.cn = e.cn.filter((i) => i !== o.id && i !== s.id); o.cn = []; s.cn = []; link(w, s, gen); link(w, o, s); s.on = false; run(w, 1.2); put(c, karm.x - 1.6, y, karm.z); aim(w, c, o.x, o.y, o.z); const u = findUse(w, c); expect(u?.k).toBe('oppnare'); expect(u?.sub).toBe('Saknar ström'); command(w, c, 'use', ['oppnare', o.id]); expect(o.v).toBe(1); put(c, q.x - 2, y, q.z); run(w, 1); expect(d.on).toBe(false);
    s.on = true; run(w, 12); expect(d.on, 'öppen så länge strömmen är på').toBe(true); s.on = false; run(w, 2); expect(d.on).toBe(false); expect(o.v).toBe(1);
  });
  it('sitter kvar när dörren byts och försvinner med karmen', () => { const { w, d, o, karm } = dorr(); removeDep(w, d.id, false); run(w, 1); expect(w.deps.has(o.id)).toBe(true); removePiece(w, karm.id); run(w, 0.5); expect(w.deps.has(o.id)).toBe(false); });
});

describe('riggen', () => {
  it('rymmer fyra kort hur man än lägger i dem', () => {
    const { w, c, D } = hus(), r = D('rig', 1.5, 1.5); put(c, r.x, r.y, r.z - 1.2); aim(w, c, r.x, r.y + 0.5, r.z); command(w, c, 'use', ['open', r.id]); expect(c.open).toBe(r.id); c.inv[10] = mk('gpu', 3); c.inv[11] = mk('gpu', 4); command(w, c, 'quick', [0, 10]); expect(count(r.s!, 'gpu')).toBe(3); command(w, c, 'quick', [0, 11]); expect(count(r.s!, 'gpu')).toBe(4); expect(c.inv[11]!.n).toBe(3); command(w, c, 'mv', [0, 11, 1, 2, 0]); expect(count(r.s!, 'gpu')).toBe(4); command(w, c, 'mv', [1, 0, 0, 12, 0]); command(w, c, 'mv', [0, 11, 1, 2, 0]); expect(count(r.s!, 'gpu')).toBeLessThanOrEqual(4);
  });
});
