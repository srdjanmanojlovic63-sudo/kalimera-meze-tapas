import { describe, expect, it } from 'vitest';
import { World } from '../src/shared/sim/world.ts';
import { noInput, B_SPRINT, B_FIRE, B_AIM, type Input } from '../src/shared/sim/move.ts';
import { command, findUse } from '../src/shared/sim/uses.ts';
import { addDep, addPiece, buildCtx, cross, link, removePiece } from '../src/shared/sim/base.ts';
import { findPieceSpot } from '../src/shared/sim/building.ts';
import { count, give, mk } from '../src/shared/sim/inv.ts';
import { COP, CRIME, DOWN, JAIL, OK, type Actor } from '../src/shared/sim/types.ts';
import { yawTo } from '../src/shared/math.ts';
import { addEv, requestWarrant } from '../src/shared/sim/police.ts';
import { panic } from '../src/shared/sim/npc.ts';

const run = (w: World, s: number, f?: (t: number) => void) => { for (let i = 0; i < s * 30; i++) { f?.(i); w.step(); } };
const input = (a: Actor, o: Partial<Input>): Input => ({ ...noInput(), s: a.seq + 1, yaw: a.yaw, pitch: a.pitch, ay: a.ay, ap: a.ap, ...o });
const aim = (w: World, a: Actor, x: number, y: number, z: number) => { const e = w.eye(a); const yaw = yawTo(e.x, e.z, x, z), ap = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); a.yaw = a.ay = yaw; a.ap = a.pitch = ap; return { yaw, ay: yaw, ap, pitch: ap }; };
const mkWorld = () => { const w = new World({ seed: 3 }); const c = w.addPlayer(CRIME, 'Tjuv', null, false), p = w.addPlayer(COP, 'Snut', null, false); return { w, c, p }; };
const put = (a: Actor, x: number, y: number, z: number) => { a.mv.x = x; a.mv.y = y; a.mv.z = z; a.mv.vx = a.mv.vz = 0; a.hist = []; };

describe('värld', () => {
  it('går en minut utan fel och snabbt', () => { const { w } = mkWorld(); const t = performance.now(); run(w, 60); const ms = (performance.now() - t) / 1800; console.log('ms per steg', ms.toFixed(2), 'aktörer', w.actors.size, 'bilar', w.cars.size); expect(ms).toBeLessThan(6); });
  it('dygnet går framåt', () => { const { w } = mkWorld(); const h = w.hour; run(w, 30); expect(w.hour).toBeGreaterThan(h); });
});
describe('strid', () => {
  it('skott skadar, fäller och gripande ger poäng', () => {
    const { w, c, p } = mkWorld(); put(c, 0, 0.1, -60); put(p, 0, 0.1, -50); c.mv.y = w.col.height(0, -60); p.mv.y = w.col.height(0, -50); c.wanted = 2; run(w, 1);
    for (let i = 0; i < 400 && c.st === OK; i++) { const v = aim(w, p, c.mv.x, c.mv.y + 1.1, c.mv.z); p.q.push(input(p, { ...v, b: B_AIM | (i % 14 < 2 ? B_FIRE : 0), rt: w.t })); w.step(); }
    expect(c.st).toBe(DOWN); put(p, c.mv.x + 1, c.mv.y, c.mv.z); aim(w, p, c.mv.x, c.mv.y + 0.35, c.mv.z); const u = findUse(w, p); expect(u?.k).toBe('cuff'); command(w, p, 'use', ['cuff', c.id]); run(w, 2.5); expect(c.st).toBe(JAIL); expect(w.match.pts[2]).toBeGreaterThanOrEqual(6); run(w, 70); expect(c.st).toBe(OK);
  });
});
describe('samla och tillverka', () => {
  it('yxa ger trä och recept fungerar', () => {
    const { w, c } = mkWorld(); const t = w.m.trees.find((q) => q.z < -40 && q.k !== 3)!; put(c, t.x + 1.1, w.col.height(t.x + 1.1, t.z), t.z); command(w, c, 'sel', [1]); const was = count(c.inv, 'wood');
    run(w, 6, () => { const v = aim(w, c, t.x, t.y + 1.2, t.z); c.q.push(input(c, { ...v, b: B_FIRE })); }); expect(count(c.inv, 'wood')).toBeGreaterThan(was + 90);
    give(c, 'wood', 500); give(c, 'metal', 200); command(w, c, 'craft', [w && 2, 1]); const n = c.craft.length; expect(n).toBe(1); run(w, 8); expect(count(c.inv, 'plan')).toBeGreaterThanOrEqual(2);
  });
});
describe('bygge', () => {
  const site = (w: World, c: Actor) => { const q = w.m.clearings[0]!; put(c, q.x, w.col.height(q.x, q.z), q.z + 5); give(c, 'wood', 6000); command(w, c, 'sel', [2]); return q; };
  it('sockelbygge: grund, väggar, tak och ras', () => {
    const { w, c } = mkWorld(); const q = site(w, c); const see = (k: 'fsq' | 'wall' | 'floor', x: number, y: number, z: number) => { const v = aim(w, c, x, y, z), e = w.eye(c); const s = findPieceSpot(k, buildCtx(w), e.x, e.y, e.z, -Math.sin(v.yaw) * Math.cos(v.ap), Math.sin(v.ap), -Math.cos(v.yaw) * Math.cos(v.ap), 0); expect(s, k).toBeTruthy(); expect(s!.ok, `${k}: ${s!.why}`).toBe(true); command(w, c, 'place', [k, s!.x, s!.y, s!.z, s!.yaw]); return s!; };
    const f = see('fsq', q.x, w.col.height(q.x, q.z), q.z); expect(w.pieces.size).toBe(1); const wl = see('wall', f.x, f.y + 1.4, f.z + 1.5); expect(w.pieces.size).toBe(2); expect(Math.hypot(wl.x - f.x, wl.z - f.z)).toBeCloseTo(1.5, 1);
    for (const [ox, oz] of [[1.5, 0], [-1.5, 0], [0, -1.5]] as const) command(w, c, 'place', ['wall', f.x + ox, f.y, f.z + oz, 0]); expect(w.pieces.size).toBeGreaterThanOrEqual(3); see('floor', f.x, f.y + 3, f.z + 0.4); run(w, 1); const fl = [...w.pieces.values()].find((p) => p.k === 'floor')!; expect(fl.y).toBeCloseTo(f.y + 3, 2);
    for (const p of [...w.pieces.values()]) if (p.k === 'wall') removePiece(w, p.id); run(w, 1); expect([...w.pieces.values()].some((p) => p.k === 'floor')).toBe(false);
  });
  it('väggen hamnar på den kant man tittar på', () => {
    const { w } = mkWorld(), q = w.m.clearings[0]!, f = addPiece(w, CRIME, 'fsq', q.x, w.col.height(q.x, q.z) + 0.3, q.z, 0, 0), bad: string[] = [];
    for (const far of [0, 3, 4.5]) for (let a = 0; a < 8; a++) { const A = (a * Math.PI) / 4, px = q.x + Math.sin(A) * far, pz = q.z + Math.cos(A) * far, ey = (far ? w.col.height(px, pz) : f.y) + 1.62; for (const k of ['wall', 'door', 'win'] as const) for (let e = 0; e < 4; e++) { const sx = Math.sin((e * Math.PI) / 2), sz = Math.cos((e * Math.PI) / 2), dx = q.x + sx * 1.45 - px, dy = f.y - ey, dz = q.z + sz * 1.45 - pz, l = Math.hypot(dx, dy, dz); const s = findPieceSpot(k, buildCtx(w), px, ey, pz, dx / l, dy / l, dz / l, 0); if (!s || Math.hypot(s.x - q.x - sx * 1.5, s.z - q.z - sz * 1.5) > 0.3) bad.push(`${k} ${far} m, ${a * 45}°, kant ${e}`); } }
    expect(bad).toEqual([]);
  });
  it('får inte bygga i stan', () => { const { w, c } = mkWorld(); put(c, -30, 0.14, 100); give(c, 'wood', 900); command(w, c, 'sel', [2]); command(w, c, 'place', ['fsq', -30, 0.3, 96, 0]); expect(w.pieces.size).toBe(0); });
});
/** En färdig liten bas med el, odling och rigg. */
export function base(w: World, c: Actor) {
  const q = w.m.clearings[0]!, y = Math.max(...[-3, 0, 3].flatMap((a) => [-3, 0, 3].map((b) => w.col.height(q.x + a, q.z + b)))) + 0.22; for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) addPiece(w, CRIME, 'fsq', q.x + x, y, q.z + z, 0, 1); for (const x of [-1.5, 1.5]) { addPiece(w, CRIME, x > 0 ? 'door' : 'wall', q.x + x, y, q.z + 3, 0, 1); addPiece(w, CRIME, 'wall', q.x + x, y, q.z - 3, Math.PI, 1); addPiece(w, CRIME, 'wall', q.x + 3, y, q.z + x, Math.PI / 2, 1); addPiece(w, CRIME, 'wall', q.x - 3, y, q.z + x, -Math.PI / 2, 1); } for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) addPiece(w, CRIME, 'floor', q.x + x, y + 3, q.z + z, 0, 1);
  const D = (k: string, x: number, h: number, z: number, yaw = 0) => addDep(w, CRIME, k, q.x + x, y + h, q.z + z, yaw, c.id); const planter = D('planter', -1.8, 0, -1.8), lamp = D('growlamp', -1.8, 2.78, -1.8), gen = D('gen', 2.2, 0, -2.2), rig = D('rig', 2.2, 0, 0), router = D('router', 2.2, 0.95, 0), tank = D('tank', -2.2, 0, 1.4), spr = D('sprinkler', -1.6, 2.78, -0.8); for (const d of [lamp, rig, router, spr]) link(w, gen, d); gen.s![0] = mk('fuel', 200); gen.s![1] = mk('fuel', 200); rig.s![0] = mk('gpu', 2); tank.wtr = 300; run(w, 1); for (const h of w.bases) h.born = -999; return { q, y, planter, lamp, gen, rig, router, tank };
}
describe('illegal ekonomi', () => {
  it('odling, mining, el och försäljning', () => {
    const { w, c } = mkWorld(); const b = base(w, c); for (let i = 0; i < 4; i++) b.planter.pl![i] = { g: 'GGSSHD', gr: 0, w: 0.6, hp: 1, x: false, f: 0 }; run(w, 5); expect(b.lamp.p).toBe(1); expect(b.rig.p).toBe(1); run(w, 330); expect(w.coins).toBeGreaterThan(3); expect(b.planter.pl!.every((p) => p && p.gr >= 1), JSON.stringify(b.planter.pl)).toBe(true); expect(w.bases.length).toBe(1); expect(w.bases[0]!.ev).toBeGreaterThan(5);
    put(c, b.planter.x + 1.4, b.y, b.planter.z + 1.2); const p = b.planter; aim(w, c, p.x + 0.4, p.y + 1, p.z + 0.4); expect(findUse(w, c)?.k).toBe('harvest'); command(w, c, 'use', ['harvest', findUse(w, c)!.id]); run(w, 2); expect(count(c.inv, 'bud')).toBeGreaterThan(8);
    give(c, 'pack', 40); const v = w.m.villages[1]!; put(c, v.buyer.x, v.y + 0.3, v.buyer.z); const m = count(c.inv, 'dirty'); command(w, c, 'sell', ['pack', 40]); expect(count(c.inv, 'dirty') - m).toBeGreaterThan(3500);
  });
  it('korsning tar grannarnas goda gener', () => { const { w } = mkWorld(); const P = (g: string) => ({ g, gr: 0.6, w: 1, hp: 1, x: false, f: 0 }); const pl = [P('XXXXXX'), P('GGSHHD'), P('GGSHHD'), null]; cross(w, pl, 0); expect(pl[0]!.g).toBe('GGSHHD'); });
  it('extraktion tvättar pengar till poäng', () => { const { w, c } = mkWorld(); const e = w.m.extracts[0]!; put(c, e.x, e.y + 0.1, e.z); give(c, 'dirty', 20000); command(w, c, 'use', ['call', 0]); run(w, 65); expect(w.ext[0]!.st).toBe('here'); command(w, c, 'use', ['load', 0]); run(w, 3); expect(w.match.pts[1]).toBeGreaterThanOrEqual(19); expect(count(c.inv, 'dirty')).toBe(1000); });
});
describe('polisen', () => {
  it('bevis leder till husrannsakan, razzia och beslag', () => {
    const { w, c, p } = mkWorld(); const b = base(w, c); for (let i = 0; i < 4; i++) b.planter.pl![i] = { g: 'GGSSHD', gr: 0.9, w: 1, hp: 1, x: true, f: 0 }; run(w, 3); const B = w.bases[0]!; put(p, b.q.x + 1.5, b.y, b.q.z + 5); const wall = [...w.pieces.values()].find((q) => q.k === 'wall')!; const hp = wall.hp; command(w, p, 'sel', [2]); w.step(); addEv(w, B, 80, 'syn'); expect(B.state).toBe('none'); addEv(w, B, 30, 'vittnen'); expect(B.state).toBe('ready'); requestWarrant(w, p, B.id); run(w, 22); expect(B.state).toBe('raid'); expect(wall.hp).toBe(hp); put(p, b.planter.x + 1.5, b.y, b.planter.z + 1.2); aim(w, p, b.planter.x, b.planter.y + 0.4, b.planter.z); expect(findUse(w, p)?.k).toBe('seize'); command(w, p, 'use', ['seize', b.planter.id]); run(w, 4); const n = count(p.inv, 'evid'); expect(n).toBeGreaterThan(3); const h = w.m.hq.evidence; put(p, h.x, h.y, h.z + 1); aim(w, p, h.x, h.y + 1, h.z); const s = w.match.pts[2]; command(w, p, 'use', ['evid', 0]); run(w, 2); expect(w.match.pts[2]).toBe(s + n);
  });
});
describe('användknappen', () => {
  it('plockar upp en ensam tappad sak direkt', () => { const { w, c } = mkWorld(); put(c, 0, w.col.height(0, -60), -60); run(w, 0.5); const n = count(c.inv, 'rock'); command(w, c, 'drop', [c.inv.findIndex((q) => q?.k === 'rock'), 1]); run(w, 1.5); expect(count(c.inv, 'rock')).toBe(n - 1); const b = [...w.conts.values()].find((q) => q.k === 'bag')!; aim(w, c, b.x, b.y + 0.1, b.z); const u = findUse(w, c); expect(u?.k).toBe('grab'); command(w, c, 'use', [u!.k, u!.id]); run(w, 1); expect(count(c.inv, 'rock')).toBe(n); expect(w.conts.has(b.id)).toBe(false); });
  it('sätter dig vid ratten om den är ledig, annars på en annan plats', () => { const { w, c, p } = mkWorld(); const q = [...w.cars.values()].find((v) => v.k === 'police')!; for (const [i, a] of [p, c].entries()) { put(a, q.x + Math.cos(q.yaw) * 1.7, q.y, q.z - Math.sin(q.yaw) * 1.7); aim(w, a, q.x, q.y + 0.8, q.z); const u = findUse(w, a); expect(u?.k).toBe('car'); command(w, a, 'use', [u!.k, u!.id]); run(w, 1.5); const st = q.seats.indexOf(a.id); if (i) expect(st).toBeGreaterThan(0); else expect(st).toBe(0); } });
});
describe('torget', () => {
  it('säljer mat i stånden, och försäljaren kommer tillbaka efter skrämseln', () => {
    const { w, c } = mkWorld(); const q = [...w.actors.values()].find((x) => x.kind === 'seller' && x.key === 'ost')!; expect(q).toBeDefined(); put(c, q.mv.x, 0.14, q.mv.z - 2.4); give(c, 'dirty', 100); const kr = count(c.inv, 'dirty'); c.hp = 50; aim(w, c, q.mv.x, q.mv.y + 1.2, q.mv.z);
    expect(findUse(w, c)?.k).toBe('snack'); command(w, c, 'use', ['snack', q.id]); run(w, 0.2); expect(c.hp).toBeGreaterThan(60); expect(count(c.inv, 'dirty')).toBe(kr - 45); command(w, c, 'use', ['snack', q.id]); expect(count(c.inv, 'dirty')).toBe(kr - 45);
    const h = q.npc!.home; panic(w, q, c.mv.x, c.mv.z, 5); run(w, 4); expect(Math.hypot(q.mv.x - h.x, q.mv.z - h.z)).toBeGreaterThan(4); run(w, 45); expect(Math.hypot(q.mv.x - h.x, q.mv.z - h.z)).toBeLessThan(0.6); expect(Math.abs(Math.sin((q.yaw - h.yaw) / 2))).toBeLessThan(0.1);
  });
});
describe('kartan', () => { it('har inga fordon inne i husen', () => { const { w } = mkWorld(); const inne = (x: number, z: number) => [...w.m.shells, ...w.m.buildings].some((s) => { const c = Math.cos(s.yaw ?? 0), n = Math.sin(s.yaw ?? 0), dx = x - s.x, dz = z - s.z; return Math.abs(dx * c - dz * n) < s.w / 2 && Math.abs(dx * n + dz * c) < s.d / 2; }); expect([...w.cars.values()].filter((c) => inne(c.x, c.z)).map((c) => `${c.k} ${c.x} ${c.z}`)).toEqual([]); }); });
describe('bilar', () => { it('går att köra och kliva ur', () => { const { w, p } = mkWorld(); const c = [...w.cars.values()].find((q) => q.k === 'police')!; put(p, c.x, c.y, c.z + 1.5); w.enterCar(p, c, 0); const x = c.x, z = c.z; run(w, 3, () => p.q.push(input(p, { mz: 1, b: B_SPRINT }))); expect(Math.hypot(c.x - x, c.z - z)).toBeGreaterThan(8); command(w, p, 'exit', []); expect(p.car).toBe(0); }); });
