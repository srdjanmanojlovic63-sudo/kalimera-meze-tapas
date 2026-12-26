import { describe, expect, it } from 'vitest';
import { World } from '../src/shared/sim/world.ts';
import { command, findUse, startUse, stepAct } from '../src/shared/sim/uses.ts';
import { addDep, addPiece, buildCtx, luckaOm, toggleDoor } from '../src/shared/sim/base.ts';
import { DISK, findDepSpot } from '../src/shared/sim/building.ts';
import { kundPlats, stepKunder, type Gast } from '../src/shared/sim/kund.ts';
import { dra } from '../src/shared/sim/ror.ts';
import { panik } from '../src/shared/sim/hus.ts';
import { count, mk } from '../src/shared/sim/inv.ts';
import { COP, CRIME, OK, S_VEST, type Actor, type DepS } from '../src/shared/sim/types.ts';
import { KASSA, LUCKA_LAGE, LUCKA_VAROR, L_POLIS, L_SLUT, L_STANGD, luckPris } from '../src/shared/data/kund.ts';
import { ITEMS } from '../src/shared/data/items.ts';
import { loadWorld, saveWorld } from '../src/shared/net/save.ts';
import { Room } from '../src/shared/net/room.ts';
import { yawTo } from '../src/shared/math.ts';

const run = (w: World, s: number, f?: () => boolean | void) => { for (let i = 0; i < s * 30; i++) { if (f?.()) return true; w.step(); } return false; };
const put = (a: Actor, x: number, y: number, z: number) => { a.mv.x = x; a.mv.y = y; a.mv.z = z; a.mv.vx = a.mv.vz = 0; a.hist = []; };
const aim = (w: World, a: Actor, x: number, y: number, z: number) => { const e = w.eye(a); a.yaw = a.ay = yawTo(e.x, e.z, x, z); a.ap = a.pitch = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); };
const sag = (w: World, a: Actor): string[] => w.ev.filter((e) => e.e === 'msg' && (e.to === a.id || e.tm === a.team)).map((e) => String(e.txt));
const gaster = (w: World) => [...w.actors.values()].filter((a) => a.key === 'kund'), G = (a: Actor) => a.ai as Gast;
/** Ett hus på två gånger två rutor med tak och en säljlucka åt öster. Tjuven står inne, polisen långt bort. */
const hus = () => {
  const w = new World({ seed: 3 }), c = w.addPlayer(CRIME, 'Tjuv', null, false), p = w.addPlayer(COP, 'Snut', null, false); w.time = 0.25 * 720; w.rainT = 1e6; const q = w.m.clearings[0]!, y = w.col.height(q.x, q.z) + 0.3;
  for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) { addPiece(w, CRIME, 'fsq', q.x + x, y, q.z + z, 0, 1); addPiece(w, CRIME, 'floor', q.x + x, y + 3, q.z + z, 0, 1); }
  for (const s of [-1.5, 1.5]) { addPiece(w, CRIME, 'wall', q.x + s, y, q.z - 3, Math.PI, 1); addPiece(w, CRIME, 'wall', q.x + s, y, q.z + 3, 0, 1); addPiece(w, CRIME, 'wall', q.x - 3, y, q.z + s, -Math.PI / 2, 1); } addPiece(w, CRIME, 'wall', q.x + 3, y, q.z - 1.5, Math.PI / 2, 1); const win = addPiece(w, CRIME, 'win', q.x + 3, y, q.z + 1.5, Math.PI / 2, 1);
  const d = addDep(w, CRIME, 'saljlucka', win.x, y + 0.9, win.z, Math.PI / 2, c.id, win.id), D = (k: string, x: number, z: number) => addDep(w, CRIME, k, q.x + x, y, q.z + z, 0, c.id); addDep(w, CRIME, 'cupboard', q.x - 2.6, y, q.z - 2.6, 0, c.id);
  put(c, q.x, y, q.z); put(p, q.x + 160, w.col.height(q.x + 160, q.z), q.z); run(w, 1.5); w.kund.nasta = 1; return { w, c, p, q, y, d, D, win };
};
/** Kör tills den första kunden är i ett visst läge. */
const till = (w: World, st: number, s = 60): Actor => { let a: Actor | undefined; run(w, s, () => { a = gaster(w).find((b) => G(b).st === st); return !!a; }); expect(a, `en kund i läge ${st}`).toBeTruthy(); return a!; };

describe('säljluckan', () => {
  it('en kund går fram, handlar och går hem, och pengarna hamnar i kassan', () => {
    const { w, d } = hus(); for (const k of Object.keys(LUCKA_VAROR)) expect(ITEMS[k], k).toBeTruthy(); d.s![0] = mk('pack', 9); const a = till(w, 0, 12); expect(Math.hypot(a.mv.x - d.x, a.mv.z - d.z)).toBeGreaterThan(38); till(w, 2); expect(Math.hypot(a.mv.x - kundPlats(d, 0)[0], a.mv.z - kundPlats(d, 0)[1])).toBeLessThan(0.6); expect(a.mv.y).toBeLessThan(d.y);
    till(w, 3, 6); const n = 9 - count(d.s!, 'pack'); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(4); expect(d.s![KASSA]).toMatchObject({ k: 'dirty', n: n * luckPris('pack', 0) }); expect(a.inv[0]).toMatchObject({ k: 'pack', n }); expect(a.sel).toBe(0); expect(d.ku).toMatchObject({ n: 1, sum: n * luckPris('pack', 0) }); expect(w.kund.rykte).toBeGreaterThan(0); expect(run(w, 60, () => !w.actors.has(a.id)), 'försvinner när ingen ser').toBe(true); expect(w.bases[0]!.src.kunder).toBeGreaterThan(0);
  });
  it('tom eller stängd lucka lockar ingen, och den som redan är på väg går hem tomhänt', () => {
    const { w, c, d } = hus(); run(w, 20); expect(gaster(w).length).toBe(0); expect(d.ku!.st).toBe(L_SLUT); d.s![0] = mk('moon', 2); const a = till(w, 0, 40), r = (w.kund.rykte = 0.3); luckaOm(w, d, false); w.ev = []; till(w, 3); expect(G(a).kop).toBeNull(); expect(w.kund.rykte).toBeLessThan(r); expect(sag(w, c)).toContain('Kunderna möts av en stängd lucka och går hem'); expect(d.ku!.st).toBe(L_STANGD); expect(count(d.s!, 'moon')).toBe(2);
  });
  it('den vänder sig alltid utåt, och kunderna måste nå upp', () => {
    const { w, q, y, d, win } = hus(); w.deps.delete(d.id); const B = buildCtx(w), sikta = (x: number, h: number) => { const dx = win.x - x, L = Math.hypot(dx, h - 1.45); return findDepSpot('saljlucka', B, x, y + h, win.z, dx / L, (1.45 - h) / L, 0, 0, 5)!; }; for (const x of [q.x + 1, q.x + 5]) for (const h of [1.6, 1.2]) { const s = sikta(x, h); expect(s.ok, s.why).toBe(true); expect(Math.cos(s.yaw - Math.PI / 2)).toBeGreaterThan(0.99); }
    /* väggen kan vara vänd åt fel håll när den byggs */ win.yaw = -Math.PI / 2; expect(Math.cos(sikta(q.x + 1, 1.6).yaw - Math.PI / 2)).toBeGreaterThan(0.99); const upp = addPiece(w, CRIME, 'win', q.x + 3, y + 3, q.z - 1.5, Math.PI / 2, 1), s = findDepSpot('saljlucka', buildCtx(w), q.x + 1, y + 4.6, upp.z, 1, -0.07, 0, 0, 5)!; expect(s.ok).toBe(false); expect(s.why).toContain('För högt upp');
  });
  it('bara varor får läggas i, och kassan går bara att tömma', () => {
    const { w, c, q, y, d } = hus(); put(c, q.x + 1.8, y, q.z + 1.5); aim(w, c, d.x, d.y + 0.5, d.z); expect(findUse(w, c)).toMatchObject({ k: 'open', id: d.id }); c.open = d.id; c.inv[10] = mk('dirty', 500); c.inv[11] = mk('pack', 20); c.inv[12] = mk('wood', 50); const mv = (A: number, i: number, B: number, j: number) => command(w, c, 'mv', [A, i, B, j, 0]);
    mv(0, 12, 1, 0); expect(d.s![0]).toBeNull(); mv(0, 11, 1, KASSA); expect(d.s![KASSA]).toBeNull(); mv(0, 10, 1, KASSA); expect(d.s![KASSA]).toBeNull(); mv(0, 11, 1, 2); expect(d.s![2]).toMatchObject({ k: 'pack', n: 20 }); d.s![KASSA] = mk('dirty', 900); mv(1, KASSA, 0, 12); expect(d.s![KASSA], 'byter inte plats med ved').toMatchObject({ n: 900 }); command(w, c, 'quick', [1, KASSA]); expect(d.s![KASSA]).toBeNull(); expect(count(c.inv, 'dirty')).toBe(1400 + (c.inv.some((s) => s?.k === 'dirty' && s.n > 1400) ? 2500 : 0));
    for (let i = 0; i < 5; i++) d.s![i] = mk('moon', 24); c.inv[13] = mk('weed', 40); command(w, c, 'quick', [0, 13]); expect(d.s![KASSA], 'snabbflytten rör inte kassan').toBeNull(); expect(c.inv[13]).toMatchObject({ k: 'weed', n: 40 }); d.s![4] = null; command(w, c, 'dump', [1]); expect(d.s![4]).toMatchObject({ k: 'weed', n: 40 }); expect(d.s![KASSA]).toBeNull();
    command(w, c, 'av', []); expect(d.on).toBe(false); expect(d.p).toBe(0); command(w, c, 'av', []); expect(d.on).toBe(true);
  });
  it('en uniform skrämmer kunderna, en spanare i civila kläder kan handla själv', () => {
    const { w, c, p, d, q } = hus(); d.s![0] = mk('pack', 30); const a = till(w, 0, 12); put(p, d.x + 9, w.col.height(d.x + 9, d.z), d.z); w.ev = []; till(w, 3); expect(G(a).kop).toBeNull(); expect(sag(w, c)).toContain('En kund såg polis nära luckan och vände'); stepKunder(w); expect(d.ku!.st).toBe(L_POLIS);
    put(p, d.x + 1.1, w.col.ground(d.x + 1.1, d.z, 0.3, d.y).y, d.z); aim(w, p, d.x, d.y + 0.5, d.z); expect(findUse(w, p)).toMatchObject({ k: 'info', label: 'De säljer inte till uniformer' }); p.look = { ...p.look, uni: 4 }; expect(findUse(w, p)).toMatchObject({ k: 'info', label: 'Ta av västen innan du handlar' }); p.inv[S_VEST] = null; p.sel = 0; expect(findUse(w, p)).toMatchObject({ k: 'info', label: 'Göm vapnet innan du handlar' }); p.sel = 2; const u = findUse(w, p)!; expect(u.k).toBe('provkop'); expect(u.sub).toContain('ur anslaget');
    w.bases[0]!.born = -999; const e = w.bases[0]!.ev, B = w.budget, n = count(d.s!, 'pack'); w.ev = []; startUse(w, p, 'provkop', d.id); for (let i = 0; i < 90; i++) stepAct(w, p, 1 / 30); expect(count(d.s!, 'pack')).toBe(n - 1); expect(w.budget).toBe(B - luckPris('pack', w.kund.rykte)); expect(count(d.s!, 'dirty')).toBe(luckPris('pack', w.kund.rykte)); expect(w.bases[0]!.ev - e).toBeCloseTo(15, 5); expect(w.ev.some((o) => o.e === 'ping' && o.tm === COP)).toBe(true); expect(findUse(w, p)).toMatchObject({ k: 'info', label: 'Du har nyss handlat här' });
    /* från insidan går det inte */ put(p, q.x + 1.6, d.y - 0.9, d.z); expect(findUse(w, p)?.id === d.id).toBe(false); w.kund.nasta = 1; d.ku!.sp = 0; put(p, d.x + 9, w.col.height(d.x + 9, d.z), d.z); const b = till(w, 0, 40); expect(b).toBeTruthy(); till(w, 2); expect(count(d.s!, 'dirty')).toBeGreaterThan(0);
  });
  it('polisen kan visitera den som har handlat och får veta vilket hus det är', () => {
    const { w, c, p, d } = hus(); d.s![0] = mk('weed', 30); const a = till(w, 3, 70); w.bases[0]!.born = -999; const e = w.bases[0]!.ev, x = a.mv.x + 1.4; put(p, x, w.col.ground(x, a.mv.z, 0.3, a.mv.y + 1).y, a.mv.z); aim(w, p, a.mv.x, a.mv.y + 1.2, a.mv.z); expect(findUse(w, p)).toMatchObject({ k: 'visit', id: a.id }); expect(startUse(w, p, 'visit', a.id)).toBe(true); w.ev = []; run(w, 2.2, () => { p.idle = 0; }); expect(count(p.inv, 'evid')).toBe(1); expect(count(a.inv, 'weed')).toBe(0); expect(w.bases[0]!.ev - e).toBeGreaterThan(8.9); expect(sag(w, p).join()).toContain('pekar ut'); expect(sag(w, c)).toContain('Polisen har stoppat en av era kunder'); expect(w.ev.some((o) => o.e === 'ping' && o.tm === COP && Math.hypot(o.x! - d.x, o.z! - d.z) < 1)).toBe(true); expect(findUse(w, p, { k: 'visit', id: a.id }), 'bara en gång per kund').toBeNull(); expect(a.hands).toBe(false);
  });
  it('ett plank runt tomten stänger ute kunderna tills grinden är öppen', () => {
    const { w, c, q, d } = hus(), R = 8, H = (x: number, z: number) => w.col.height(x, z); let g: DepS | null = null; for (let i = -2; i < 2; i++) for (const [x, z, v] of [[i * 4 + 2, -R, 0], [i * 4 + 2, R, 0], [-R, i * 4 + 2, Math.PI / 2], [R, i * 4 + 2, Math.PI / 2]] as const) { const X = q.x + x, Z = q.z + z, o = addDep(w, CRIME, x === R && i === 0 ? 'grind1' : 'plank', X, Math.min(H(X, Z), H(X + 1.5, Z), H(X - 1.5, Z)) - 0.2, Z, v, c.id); if (o.k === 'grind1') g = o; }
    d.s![0] = mk('pack', 10); w.ev = []; run(w, 14); expect(gaster(w).length).toBe(0); expect(sag(w, c).join()).toContain('ingen väg fram'); toggleDoor(w, g!, true); w.kund.nasta = 1; for (let i = 0; i < 40 && !gaster(w).length; i++) { g!.t = w.t + 9; run(w, 1); } expect(gaster(w).length).toBeGreaterThan(0); const a = gaster(w)[0]!; run(w, 60, () => { g!.t = w.t + 9; return G(a).st === 2; }); expect(G(a).st).toBe(2);
  });
  it('panikknappen drar ner jalusin och upp igen, och den stoppar både kulor och blickar', () => {
    const { w, c, d, D, y } = hus(), k = D('panik', 0, 0), se = (m: number) => w.col.los(d.x - 1, d.y + 0.6, d.z, d.x + 1.2, d.y + 0.6, d.z, m); expect(se(4) && se(2)).toBe(true); panik(w, c, k); expect(d.on).toBe(false); expect(se(4)).toBe(false); expect(se(2)).toBe(false); run(w, 1); panik(w, c, k); expect(d.on).toBe(true); expect(d.p).toBe(1); expect(se(4)).toBe(true); /* disken går att stå vid men inte gå igenom */ expect(w.col.overlapBox(d.x + DISK.z, d.z, y + 0.5, y + 1.2, 0.05, 0.05, 0, 1)).toBeTruthy(); void d;
  });
  it('rören fyller på luckan och tömmer kassan', () => {
    const { w, d, D } = hus(), g = D('gen', -2.3, 2.4), r = D('rorpump', -1, 2.4), b = D('packer', 1, -2.4), s = D('safebox', 2.3, -2.4), o = D('box1', 0, 2.4); g.s![0] = mk('fuel', 200); b.s![0] = mk('pack', 50); d.s![KASSA] = mk('dirty', 4000); d.on = false; void r; dra(w, b, d); dra(w, b, o); dra(w, d, s); run(w, 24); expect(count(d.s!, 'pack')).toBe(20); expect(count(o.s!, 'pack'), 'resten går till lådan').toBe(30); expect(count(d.s!, 'dirty')).toBe(0); expect(count(s.s!, 'dirty')).toBe(4000);
  });
  it('rånade kunder sprider ordet, och ryktet följer med i sparfilen', () => {
    const { w, c, d } = hus(); d.s![0] = mk('pack', 10); w.kund.rykte = 0.6; const a = till(w, 1); c.inv[1] = mk('knife'); c.sel = 1; put(c, a.mv.x + 1.2, a.mv.y, a.mv.z + 0.6); aim(w, c, a.mv.x, a.mv.y + 1.2, a.mv.z); expect(startUse(w, c, 'mug', a.id)).toBe(true); run(w, 2.7); expect(w.kund.rykte).toBeCloseTo(0.35, 2); expect(G(a).st).toBe(4); d.ku!.n = 7; d.ku!.sp = w.t + 99; const n = new World({ seed: 9 }); expect(loadWorld(n, JSON.parse(JSON.stringify(saveWorld(w))))).toBe(true); expect(n.kund.rykte).toBeCloseTo(w.kund.rykte, 5); expect(n.deps.get(d.id)!.ku).toMatchObject({ n: 7, sp: 0 }); const gammal = JSON.parse(JSON.stringify(saveWorld(w))); delete gammal.kund; for (const q of gammal.deps) delete q.ku; const m = new World({ seed: 9 }); expect(loadWorld(m, gammal)).toBe(true); expect(m.kund.rykte).toBe(0); run(m, 2);
  });
  it('laget ser hur affärerna går, polisen ser bara vad som ligger framme', () => {
    const { w, d } = hus(); d.s![0] = mk('pack', 10); d.s![1] = mk('moon', 3); d.s![KASSA] = mk('dirty', 50); run(w, 1.2); const r = new Room('T', { mode: 'match', bots: false } as never), o = r.depInfo(d, true), f = r.depInfo(d, false); expect(o.v).toBe(1 | 4 | 8); expect(f.v).toBe(o.v); expect(o.ku!.length).toBe(4); expect(LUCKA_LAGE[o.ku![3]]).toBeTruthy(); expect(f.ku).toBeUndefined();
    /* och kunderna stannar vid liv även när ingen är i närheten */ w.actors.forEach((a) => { if (a.kind === 'pl') put(a, 250, 30, 250); }); w.kund.nasta = 1; const a = till(w, 3, 90); expect(a.st).toBe(OK); expect(run(w, 60, () => !w.actors.has(a.id))).toBe(true);
  });
});
