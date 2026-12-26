import { describe, expect, it } from 'vitest';
import { World } from '../src/shared/sim/world.ts';
import { noInput, B_CROUCH, B_SPRINT, B_FIRE, B_AIM, B_HORN, B_JUMP, type Input } from '../src/shared/sim/move.ts';
import { command, findUse } from '../src/shared/sim/uses.ts';
import { addDep, addPiece, buildCtx, cross, hurtDep, link, removeDep, removePiece } from '../src/shared/sim/base.ts';
import { findDepSpot, findPieceSpot, gangNej, krok, linkEnds, ut, verifySpot } from '../src/shared/sim/building.ts';
import { grasrok } from '../src/shared/sim/hus.ts';
import type { Gang } from '../src/shared/world/gang.ts';
import { loadWorld, saveWorld } from '../src/shared/net/save.ts';
import { count, give, mk } from '../src/shared/sim/inv.ts';
import { COP, CRIME, DOWN, JAIL, OK, S_MASK, type Actor, type DepS } from '../src/shared/sim/types.ts';
import { dist2, yawTo } from '../src/shared/math.ts';
import { addEv, requestWarrant } from '../src/shared/sim/police.ts';
import { panic } from '../src/shared/sim/npc.ts';
import { explode } from '../src/shared/sim/combat.ts';
import { beskriv, kladsel, PLAGG, randomLook, STILAR, UNIFORM, UNIFORMER, type Look } from '../src/shared/data/look.ts';
import { KLADPRIS } from '../src/shared/data/items.ts';
import { sitsar } from '../src/shared/world/sitsar.ts';
import { F_MOVE, F_SHOT } from '../src/shared/world/collide.ts';
import { OWN_LOS } from '../src/shared/world/solid.ts';
import { LOSA } from '../src/shared/data/losa.ts';
import { CARS } from '../src/shared/data/cars.ts';

const run = (w: World, s: number, f?: (t: number) => void) => { for (let i = 0; i < s * 30; i++) { f?.(i); w.step(); } };
const input = (a: Actor, o: Partial<Input>): Input => ({ ...noInput(), s: a.seq + 1, yaw: a.yaw, pitch: a.pitch, ay: a.ay, ap: a.ap, ...o });
const aim = (w: World, a: Actor, x: number, y: number, z: number) => { const e = w.eye(a); const yaw = yawTo(e.x, e.z, x, z), ap = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); a.yaw = a.ay = yaw; a.ap = a.pitch = ap; return { yaw, ay: yaw, ap, pitch: ap }; };
const mkWorld = () => { const w = new World({ seed: 3 }); const c = w.addPlayer(CRIME, 'Tjuv', null, false), p = w.addPlayer(COP, 'Snut', null, false); return { w, c, p }; };
const put = (a: Actor, x: number, y: number, z: number) => { a.mv.x = x; a.mv.y = y; a.mv.z = z; a.mv.vx = a.mv.vz = 0; a.hist = []; };

describe('värld', () => {
  it('går en minut utan fel och snabbt', () => { const { w } = mkWorld(); const t = performance.now(); run(w, 60); const ms = (performance.now() - t) / 1800; console.log('ms per steg', ms.toFixed(2), 'aktörer', w.actors.size, 'bilar', w.cars.size); expect(ms).toBeLessThan(6); });
  it('dygnet går framåt', () => { const { w } = mkWorld(); const h = w.hour; run(w, 30); expect(w.hour).toBeGreaterThan(h); });
});
describe('sitta', () => {
  /** Ställer någon framför en ledig parkbänk på torget och sätter sig med E. */
  const satt = (w: World, c: Actor) => {
    const S = sitsar(w.m), i = S.findIndex((s) => Math.hypot(s.x - 32, s.z - 112) < 14 && !w.sitsTagen(s.x, s.z, s.y) && [0.9, 1.4].every((f) => !w.col.pushOut({ x: s.x - Math.sin(s.yaw!) * f, z: s.z - Math.cos(s.yaw!) * f }, 0.32, 0.64, 1.9, { x: 0, z: 0 }))), s = S[i]!;
    put(c, s.x - Math.sin(s.yaw!) * 1.1, s.y, s.z - Math.cos(s.yaw!) * 1.1); aim(w, c, s.x, s.y + 0.5, s.z); expect(findUse(w, c)?.k).toBe('sitt'); command(w, c, 'use', ['sitt', i]); expect(c.sits).toBeTruthy(); return s;
  };
  it('man sätter sig med E, vilar och reser sig när man går', () => {
    const { w, c } = mkWorld(); const s = satt(w, c); c.hp = 70; c.hurtT = 99; run(w, 4, () => c.q.push(input(c, { yaw: 2, ay: 2 }))); expect(Math.hypot(c.mv.x - s.x, c.mv.z - s.z)).toBeLessThan(0.01); expect(c.yaw).toBeCloseTo(s.yaw!, 2); expect(c.hp).toBeGreaterThan(80);
    c.q.push(input(c, { mz: 1 })); w.step(); expect(c.sits).toBeNull(); expect(c.emote).toBe(0); expect(w.col.pushOut({ x: c.mv.x, z: c.mv.z }, 0.3, c.mv.y + 0.5, c.mv.y + 1.8, { x: 0, z: 0 })).toBe(false); expect(Math.hypot(c.mv.x - s.x, c.mv.z - s.z)).toBeLessThan(1.3);
  });
  it('en efterlyst utan mask smälter in tills polisen kommer nära', () => {
    const { w, c, p } = mkWorld(); const s = satt(w, c), ställ = (f: number) => { put(p, s.x - Math.sin(s.yaw!) * f, s.y, s.z - Math.cos(s.yaw!) * f); aim(w, p, s.x, s.y + 1, s.z); }; c.wanted = 2; c.wantT = 150; c.seenT = 10; ställ(40); command(w, c, 'mask', []); w.step(); expect(c.mask).toBe(true); expect(w.smalter(c)).toBe(false); /* masken avslöjar */ run(w, 1); command(w, c, 'mask', []); w.step(); expect(c.mask).toBe(false); expect(c.inv[S_MASK]).toBeNull(); expect(count(c.inv, 'mask')).toBe(1); ställ(12); c.seenT = 10;
    run(w, 3, () => p.q.push(input(p, {}))); expect(c.seenT).toBeGreaterThan(12); expect(c.wantT).toBeLessThan(146); ställ(5); run(w, 1, () => p.q.push(input(p, {}))); expect(c.seenT).toBeLessThan(1);
  });
});
describe('byta om', () => {
  const utom = (L: Look, bort: readonly string[]) => JSON.stringify(Object.entries(L).filter(([k]) => !bort.includes(k)));
  /** Ställer någon framför garderoben, butiken eller skåpen, tittande på stället. */
  const vid = (w: World, a: Actor, i: number, dx: number, dz: number) => { const q = w.m.klad[i]!; put(a, q.x + dx, q.y, q.z + dz); aim(w, a, q.x, q.y + 1.2, q.z); return q; };
  const [POL, BUT, HEM] = [0, 1, 2], stil = (n: string) => STILAR.find((q) => q.n === n)!.p;
  it('nya kläder skakar av polisen, men bara om ingen ser på', () => {
    const { w, c, p } = mkWorld(); expect(w.m.klad.map((q) => q.n)).toEqual(['Skåpen', 'Klädbutiken', 'Garderoben']); vid(w, c, HEM, 0, 1.7); expect(findUse(w, c)?.k).toBe('klad'); w.ev.length = 0; command(w, c, 'use', ['klad', findUse(w, c)!.id]); expect(w.ev.some((e) => e.e === 'ui' && e.k === 'klad')).toBe(true); expect(c.act).toBeNull();
    const före = utom(c.look, PLAGG), nu = kladsel(c.look).join(); c.wanted = 3; c.wantT = 180; c.seenT = 20; command(w, c, 'klad', stil('Fiskaren')); run(w, 1); expect(kladsel(c.look).join()).toBe(nu); expect(c.act?.k).toBe('klad'); run(w, 0.6); expect(kladsel(c.look).join()).toBe(stil('Fiskaren').join()); expect(c.wanted).toBe(3); run(w, 1.3); expect(c.act).toBeNull(); expect(c.wanted).toBe(0); expect(utom(c.look, PLAGG)).toBe(före);
    /* samma sak med en polis i rummet */ c.wanted = 3; c.wantT = 180; c.seenT = 0; put(p, c.mv.x - 2, c.mv.y, c.mv.z + 2.5); command(w, c, 'klad', stil('Kontoret')); run(w, 3, () => { aim(w, p, c.mv.x, c.mv.y + 1, c.mv.z); p.q.push(input(p, {})); }); expect(kladsel(c.look).join()).toBe(stil('Kontoret').join()); expect(c.wanted).toBeGreaterThanOrEqual(3);
  });
  it('nästan samma kläder lurar ingen, och ett avbrutet ombyte ändrar inget', () => {
    const { w, c } = mkWorld(); vid(w, c, HEM, 0, 1.7); const n = kladsel(c.look); n[PLAGG.indexOf('shoe')] = (c.look.shoe + 1) % 5; c.wanted = 2; c.wantT = 150; c.seenT = 20; command(w, c, 'klad', n); run(w, 3); expect(kladsel(c.look).join()).toBe(n.join()); expect(c.wanted).toBe(2);
    command(w, c, 'klad', stil('Turisten')); run(w, 0.6); put(c, c.mv.x + 2, c.mv.y, c.mv.z); run(w, 0.2); expect(c.act).toBeNull(); expect(kladsel(c.look).join()).toBe(n.join()); vid(w, c, HEM, 0, 1.7); w.ev.length = 0; command(w, c, 'use', ['klad', findUse(w, c)!.id]); expect(w.ev.some((e) => e.e === 'ui' && e.k === 'klad')).toBe(true); expect(kladsel(c.look).join()).toBe(n.join());
  });
  it('butiken tar betalt, släpper inte in rånare och tipsar polisen', () => {
    const { w, c } = mkWorld(); vid(w, c, BUT, 0, 1.4); const har = kladsel(c.look).join(), nej = (re: RegExp) => { const u = findUse(w, c); expect(u?.k).toBe('klad'); expect(u?.sub).toMatch(re); expect(u?.bad).toBe(true); command(w, c, 'klad', stil('Turisten')); expect(c.act).toBeNull(); expect(kladsel(c.look).join()).toBe(har); };
    const kr = count(c.inv, 'dirty'); expect(kr).toBeGreaterThanOrEqual(KLADPRIS); command(w, c, 'mask', []); w.step(); nej(/maskerade/); run(w, 1); command(w, c, 'mask', []); w.step(); expect(c.mask).toBe(false); const t0 = w.t; w.alarms.set(w.m.shells.find((q) => q.kind === 'guld')!.id, { t: w.t + 60 } as never); nej(/larmet/); w.alarms.clear(); c.inv[4] = mk('pistol', 1); command(w, c, 'sel', [4]); run(w, 0.5); nej(/vapnet/); command(w, c, 'sel', [0]); run(w, 0.5); expect(w.t).toBeGreaterThan(t0);
    c.wanted = 2; c.wantT = 150; c.seenT = 20; command(w, c, 'klad', stil('Turisten')); run(w, 3); expect(c.wanted).toBe(0); expect(count(c.inv, 'dirty')).toBe(kr - KLADPRIS); w.pings.length = 0; run(w, 25); const tips = w.pings.find((q) => q.k === 'tip'); expect(tips?.tm).toBe(COP); expect(Math.hypot(tips!.x - w.m.klad[BUT]!.x, tips!.z - w.m.klad[BUT]!.z)).toBeLessThan(6);
    for (let i = 0; i < c.inv.length; i++) if (c.inv[i]?.k === 'dirty') c.inv[i] = null; const u = findUse(w, c); expect(u?.sub).toMatch(/400/); expect(u?.bad).toBe(true);
  });
  it('polisen byter uniform i skåpen och behåller sina egna kläder', () => {
    const { w, c, p } = mkWorld(); const q = vid(w, p, POL, 1.6, 0); expect(q.t).toBe(COP); expect(findUse(w, p)?.k).toBe('klad'); const före = utom(p.look, UNIFORM), U = UNIFORMER.find((o) => o.p.join() !== kladsel(p.look, true).join())!; command(w, p, 'klad', U.p); run(w, 3); expect(kladsel(p.look, true).join()).toBe(U.p.join()); expect(utom(p.look, UNIFORM)).toBe(före);
    /* tjuven kommer inte åt skåpen */ vid(w, c, POL, 1.6, 0); expect(findUse(w, c)?.k).not.toBe('klad'); command(w, c, 'klad', stil('Turisten')); expect(c.act).toBeNull();
  });
  it('en egen garderob i huset fungerar för laget men inte för polisen', () => {
    const { w, c, p } = mkWorld(); const q = w.m.clearings[0]!, y = w.col.height(q.x, q.z); addDep(w, CRIME, 'garderob', q.x, y, q.z, 0, c.id); const fram = (a: Actor) => { put(a, q.x, y, q.z + 1.6); aim(w, a, q.x, y + 1.2, q.z); return findUse(w, a); };
    expect(fram(p)?.k).not.toBe('klad'); command(w, p, 'klad', UNIFORMER[4]!.p); expect(p.act).toBeNull(); put(p, q.x + 30, y, q.z); const u = fram(c); expect(u?.k).toBe('klad'); w.ev.length = 0; command(w, c, 'use', ['klad', u!.id]); expect(w.ev.some((e) => e.e === 'ui' && e.k === 'klad')).toBe(true); command(w, c, 'klad', stil('Detektiven')); run(w, 3); expect(kladsel(c.look).join()).toBe(stil('Detektiven').join());
  });
  it('beskrivningen säger det man ser på håll', () => { const L = randomLook(5); L.jack = 2; L.jackC = 0; L.leg = 0; L.legC = 19; L.hat = 2; expect(beskriv(L)).toBe('Skinnjacka (svart), jeans (denim), keps'); L.jack = 0; L.top = 4; L.topC = 6; L.hat = 0; expect(beskriv(L)).toBe('Hoodie (röd), jeans (denim)'); });
});
describe('strid', () => {
  it('skott skadar, fäller och gripande ger poäng', () => {
    const { w, c, p } = mkWorld(); put(c, 0, 0.1, -60); put(p, 0, 0.1, -50); c.mv.y = w.col.height(0, -60); p.mv.y = w.col.height(0, -50); c.wanted = 2; run(w, 1);
    for (let i = 0; i < 400 && c.st === OK; i++) { const v = aim(w, p, c.mv.x, c.mv.y + 1.1, c.mv.z); p.q.push(input(p, { ...v, b: B_AIM | (i % 14 < 2 ? B_FIRE : 0), rt: w.t })); w.step(); }
    expect(c.st).toBe(DOWN); put(p, c.mv.x + 1, c.mv.y, c.mv.z); aim(w, p, c.mv.x, c.mv.y + 0.35, c.mv.z); const u = findUse(w, p); expect(u?.k).toBe('cuff'); command(w, p, 'use', ['cuff', c.id]); run(w, 2.5); expect(c.st).toBe(JAIL); expect(w.match.pts[2]).toBeGreaterThanOrEqual(4); run(w, 70); expect(c.st).toBe(OK);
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
describe('stege, luckor, räcken och trekantstak', () => {
  /** Ett litet hus i två plan: två golvrutor nere, väggar runt om och ett hål med stege i den ena rutan. Stegen står mot väggen i söder (+z). */
  const hus = (w: World, g = 1) => {
    const q = w.m.clearings[0]!, y = Math.max(...[-3, 0, 3].flatMap((a) => [-3, 0, 3].map((b) => w.col.height(q.x + a, q.z + b)))) + 0.22, P = (k: Parameters<typeof addPiece>[2], x: number, z: number, yaw = 0, h = 0) => addPiece(w, CRIME, k, q.x + x, y + h, q.z + z, yaw, g);
    P('fsq', 0, -1.5); P('fsq', 0, 1.5); P('wall', 0, 3); P('wall', 0, -3, Math.PI); for (const z of [-1.5, 1.5]) { P('wall', 1.5, z, Math.PI / 2); P('wall', -1.5, z, -Math.PI / 2); } P('floor', 0, -1.5, 0, 3); const l = P('lucka', 0, 1.5, 0, 3); run(w, 0.2); expect([...w.pieces.values()].some((p) => p.k === 'lucka')).toBe(true); return { q, y, l };
  };
  /** Rakt mot stegen är söder, och då är vinkeln π. */
  const S = Math.PI, gå = (w: World, a: Actor, sek: number, o: Partial<Input>) => run(w, sek, () => a.q.push(input(a, { yaw: S, ay: S, pitch: 0, ap: 0, ...o })));
  it('går man mot stegen klättrar man upp, kliver av och blir kvar där uppe', () => {
    const { w, c } = mkWorld(), { q, y } = hus(w); put(c, q.x, y, q.z + 0.6); let på = 0; run(w, 3, () => { c.q.push(input(c, { yaw: S, ay: S, mz: 1 })); if (c.mv.lad > 0) på++; }); expect(på).toBeGreaterThan(20); expect(på).toBeLessThan(75);
    expect(c.mv.y).toBeCloseTo(y + 3, 1); expect(c.mv.gr).toBe(true); gå(w, c, 3, { mz: 1 }); expect(c.mv.y, 'W hålls inne: man går inte ner i hålet igen').toBeCloseTo(y + 3, 1); expect(c.hp).toBe(100);
    gå(w, c, 0.2, {}); gå(w, c, 0.8, { yaw: 0, ay: 0, mz: 1 }); expect(c.mv.z).toBeLessThan(q.z - 0.3);
  });
  it('man går ner i hålet, tar tag i stegen och kommer ner utan skada', () => {
    const { w, c } = mkWorld(), { q, y } = hus(w); put(c, q.x, y + 3, q.z - 0.6); let lägst = 0; run(w, 2.5, () => { c.q.push(input(c, { yaw: S, ay: S, mz: 1 })); lägst = Math.min(lägst, c.mv.vy); }); expect(c.mv.y).toBeCloseTo(y, 1); expect(lägst).toBeGreaterThan(-6); expect(c.hp).toBe(100);
    /* och glider man går det nästan dubbelt så fort */ const ner = (o: Partial<Input>) => { put(c, q.x, y + 1.1, q.z + 2.24 - 0.02); c.mv.lad = 1; c.mv.gr = false; let n = 0; while (c.mv.y > y + 0.05 && n < 90) { c.q.push(input(c, { yaw: S, ay: S, ...o })); w.step(); n++; } return n; }; const s = ner({ mz: -1 }), g = ner({ b: B_CROUCH }); expect(s).toBeLessThan(20); expect(g).toBeLessThan(s * 0.75);
  });
  it('hänger man stilla blir man kvar, och mellanslag släpper taget', () => {
    const { w, c } = mkWorld(), { q, y } = hus(w); put(c, q.x, y, q.z + 0.9); gå(w, c, 0.9, { mz: 1 }); expect(c.mv.lad).toBe(1); const h = c.mv.y; expect(h).toBeGreaterThan(y + 0.4); gå(w, c, 1, {}); expect(c.mv.y).toBeCloseTo(h, 2); /* vapnet går inte att använda med händerna på stegen */ c.inv[0] = mk('pistol', 1, 12); command(w, c, 'sel', [0]); gå(w, c, 0.8, { b: B_FIRE }); expect(c.inv[0]!.d).toBe(12); gå(w, c, 0.8, { b: B_JUMP }); expect(c.mv.lad).toBeLessThanOrEqual(0); expect(c.mv.y).toBeCloseTo(y, 1);
  });
  it('en stängd lucka stoppar den som klättrar, och den går inte att stänga på någon', () => {
    const { w, c, p } = mkWorld(), { q, y, l } = hus(w); const f = findDepSpot('lucka1', buildCtx(w), q.x, y + 4.6, q.z - 0.6, 0, -0.62, 0.78, 0)!; expect(f.ok).toBe(true); expect(f.pid).toBe(l.id); c.inv[2] = mk('lucka1', 1); put(c, q.x, y + 3, q.z - 0.6); command(w, c, 'sel', [2]); command(w, c, 'dep', [2, f.x, f.y, f.z, f.yaw]); const d = [...w.deps.values()].find((v) => v.k === 'lucka1')!; expect(d).toBeTruthy(); expect(d.on).toBe(false); expect(findDepSpot('lucka2', buildCtx(w), q.x, y + 4.6, q.z - 0.6, 0, -0.62, 0.78, 0)!.ok).toBe(false); /* man går på den stängda luckan, men ställer inget där */ expect(findDepSpot('box1', buildCtx(w), q.x, y + 4.6, q.z + 0.3, 0, -0.62, 0.78, 0)!.why).toBe('Inte på en lucka');
    gå(w, c, 1, { mz: 1 }); expect(c.mv.y).toBeCloseTo(y + 3, 1); put(c, q.x, y, q.z + 0.6); gå(w, c, 3, { mz: 1 }); expect(c.mv.lad).toBe(1); expect(c.mv.y + 1.8).toBeLessThan(y + 3 - 0.02);
    /* polisen under en stängd lucka får ingen fråga om att öppna den */ put(p, q.x, y, q.z - 1); aim(w, p, d.x, d.y, d.z); expect(findUse(w, p)).toBeNull(); aim(w, c, d.x, d.y, d.z); const u = findUse(w, c)!; expect(u.k).toBe('dep'); expect(u.label).toBe('Öppna luckan'); command(w, c, 'use', ['dep', d.id]); expect(d.on).toBe(true); gå(w, c, 0.35, { mz: 1 }); expect(c.mv.y + 1.8).toBeGreaterThan(d.y + 0.1); gå(w, c, 0.05, {}); w.ev.length = 0; command(w, c, 'dep', []); aim(w, c, d.x, d.y + 0.06, d.z); command(w, c, 'use', ['dep', d.id]); expect(d.on).toBe(true); gå(w, c, 2, { mz: 1 }); expect(c.mv.y).toBeCloseTo(y + 3, 1);
  });
  it('bottar som går i huset fastnar inte på stegen', () => { const { w, c } = mkWorld(), { q, y } = hus(w); c.bot = true; put(c, q.x, y, q.z + 0.6); expect(w.modOf(c).lad).toBe(false); });
  it('räcket bär inget tak, släpper igenom skott och går att hoppa över', () => {
    const { w, c } = mkWorld(), { q, y } = hus(w); const P = (k: Parameters<typeof addPiece>[2], x: number, z: number, yaw: number, h: number) => addPiece(w, CRIME, k, q.x + x, y + h, q.z + z, yaw, 1); P('racke', 0, -3, Math.PI, 3); run(w, 0.2); expect([...w.pieces.values()].some((p) => p.k === 'racke')).toBe(true);
    expect(w.col.raycast(q.x + 0.3, y + 3.5, q.z - 2, 0, 0, -1, 2, F_SHOT)).toBeNull(); expect(w.col.raycast(q.x + 0.3, y + 3.5, q.z - 2, 0, 0, -1, 2, F_MOVE)).toBeTruthy(); put(c, q.x, y + 3, q.z - 1.5); gå(w, c, 1.2, { yaw: 0, ay: 0, mz: 1 }); expect(c.mv.z).toBeGreaterThan(q.z - 3); expect(c.mv.y).toBeCloseTo(y + 3, 1);
    P('roof', 0, -1.5, 0, 6); run(w, 0.2); expect([...w.pieces.values()].some((p) => p.k === 'roof'), 'taket rasar: ett räcke bär inget').toBe(false); gå(w, c, 0.1, {}); gå(w, c, 1.6, { yaw: 0, ay: 0, mz: 1, b: B_JUMP }); expect(c.mv.z).toBeLessThan(q.z - 3);
  });
  it('sex trekantstak blir en spetsig huv utan öppna gavlar', () => {
    const { w } = mkWorld(), q = w.m.clearings[0]!, y = Math.max(...[-3, 0, 3].flatMap((a) => [-3, 0, 3].map((b) => w.col.height(q.x + a, q.z + b)))) + 0.22, R = 1.732, A = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3);
    for (const a of A) { addPiece(w, CRIME, 'ftri', q.x - Math.sin(a) * R, y, q.z - Math.cos(a) * R, a, 1); addPiece(w, CRIME, 'wall', q.x - Math.sin(a) * R * 1.5, y, q.z - Math.cos(a) * R * 1.5, a + Math.PI, 1); } const t = A.map((a) => addPiece(w, CRIME, 'rooftri', q.x - Math.sin(a) * R, y + 3, q.z - Math.cos(a) * R, a, 1)); run(w, 0.3); expect([...w.pieces.values()].filter((p) => p.k === 'rooftri').length).toBe(6); expect(t.map((p) => p.h! & 3)).toEqual([0, 0, 0, 0, 0, 0]); expect(w.col.ground(q.x, q.z, 0.05, y + 9).y).toBeCloseTo(y + 3 + 2.1, 1);
    removePiece(w, t[2]!.id); run(w, 0.2); expect(t.map((p) => p.h! & 3).filter((h) => h).length, 'grannarna får gavlar').toBe(2);
  });
  it('polisens bottar tar sig upp till övervåningen vid en razzia, genom luckan och tillbaka ner', () => {
    const { w, c, p } = mkWorld(), { q, y, l } = hus(w), D = (k: string, x: number, h: number, z: number, yaw = 0, pid?: number) => addDep(w, CRIME, k, q.x + x, y + h, q.z + z, yaw, c.id, pid), [hx, hz] = ut(l, 0, 0.75), L = D('lucka1', hx - q.x, 2.92, hz - q.z, l.yaw, l.id); for (const z of [-1.5, 1.5]) for (const x of [-1.5, 1.5]) addPiece(w, CRIME, 'wall', q.x + x, y + 3, q.z + z, x > 0 ? Math.PI / 2 : -Math.PI / 2, 1);
    const box = D('box2', 0, 3, -2.4), rig = D('rig', -0.9, 3, -1, Math.PI / 2); box.s![0] = mk('pack', 40); rig.s![0] = mk('gpu', 2); put(c, q.x + 250, w.col.height(q.x + 200, q.z), q.z); run(w, 1); const B = w.bases[0]!; expect(B).toBeTruthy(); w.removeActor(p);
    const P = ['A', 'B'].map((n, i) => { const a = w.addPlayer(COP, n, randomLook(i + 5), true); a.key = 'bot'; put(a, B.x + 14 + i, w.col.height(B.x + 14 + i, B.z + 6), B.z + 6); a.inv[8] = mk('ram', 1, 100); return a; }); B.ev = 100; B.state = 'wait'; B.t = 1; let uppe = 0; run(w, 75, () => { if (P.some((a) => a.mv.y > y + 2.8)) uppe++; });
    expect(uppe).toBeGreaterThan(30); expect(L.on || !w.deps.has(L.id), 'luckan är inslagen').toBe(true); expect(B.seized).toBeGreaterThan(3); expect(P.every((a) => a.mv.y < y + 1.5), 'nere igen').toBe(true); expect(P.every((a) => a.hp === 100)).toBe(true);
  }, 20000);
  it('allt nytt följer med när man sparar och öppnar igen', () => {
    const { w, c } = mkWorld(), { q, y, l } = hus(w, 3), [hx, hz] = ut(l, 0, 0.75); addDep(w, CRIME, 'lucka2', hx, l.y - 0.08, hz, l.yaw, c.id, l.id); addPiece(w, CRIME, 'racke', q.x, y + 3, q.z - 3, Math.PI, 3); run(w, 0.2); const s = JSON.parse(JSON.stringify(saveWorld(w))), v = new World({ seed: 3 }); loadWorld(v, s); run(v, 0.2); expect(v.pieces.size).toBe(w.pieces.size); expect(v.col.stegar.filter((q) => q.own).length, 'stegen i luckan').toBe(1); expect(v.col.stegar.length).toBe(w.col.stegar.length); expect([...v.deps.values()].map((d) => [d.k, d.on])).toEqual([['lucka2', false]]);
  });
});
/** En färdig liten bas med el, odling och rigg. */
export function base(w: World, c: Actor) {
  const q = w.m.clearings[0]!, y = Math.max(...[-3, 0, 3].flatMap((a) => [-3, 0, 3].map((b) => w.col.height(q.x + a, q.z + b)))) + 0.22; for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) addPiece(w, CRIME, 'fsq', q.x + x, y, q.z + z, 0, 1); for (const x of [-1.5, 1.5]) { addPiece(w, CRIME, x > 0 ? 'door' : 'wall', q.x + x, y, q.z + 3, 0, 1); addPiece(w, CRIME, 'wall', q.x + x, y, q.z - 3, Math.PI, 1); addPiece(w, CRIME, 'wall', q.x + 3, y, q.z + x, Math.PI / 2, 1); addPiece(w, CRIME, 'wall', q.x - 3, y, q.z + x, -Math.PI / 2, 1); } for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) addPiece(w, CRIME, 'floor', q.x + x, y + 3, q.z + z, 0, 1);
  const D = (k: string, x: number, h: number, z: number, yaw = 0) => addDep(w, CRIME, k, q.x + x, y + h, q.z + z, yaw, c.id); const planter = D('planter', -1.8, 0, -1.8), lamp = D('growlamp', -1.8, 2.78, -1.8), gen = D('gen', 2.2, 0, -2.2), rig = D('rig', 2.2, 0, 0), router = D('router', 2.2, 0.95, 0), tank = D('tank', -2.2, 0, 1.4), spr = D('sprinkler', -1.6, 2.78, -0.8); for (const d of [lamp, rig, router, spr]) link(w, gen, d); gen.s![0] = mk('fuel', 200); gen.s![1] = mk('fuel', 200); rig.s![0] = mk('gpu', 2); tank.wtr = 300; run(w, 1); for (const h of w.bases) h.born = -999; return { q, y, planter, lamp, gen, rig, router, tank };
}
describe('rörelsevakt, panikknapp, kamin och vapenvägg', () => {
  /** Klipper alla kablar till d och kopplar in den mellan de andra. */
  const koppla = (w: World, d: DepS, ...till: DepS[]) => { for (const o of w.deps.values()) o.cn = o.cn.filter((i) => i !== d.id); d.cn = []; for (const o of till) link(w, d, o); };
  const anv = (w: World, a: Actor, x: number, y: number, z: number, k: string, id: number) => { aim(w, a, x, y, z); const u = findUse(w, a); expect(u?.k, u?.label).toBe(k); command(w, a, 'use', [k, id]); return u!; };
  it('rörelsevakten tänder när någon kommer, håller i sig tio sekunder och går att ställa om', () => {
    const { w, c, p } = mkWorld(), { q, y, gen } = base(w, c); put(c, q.x + 40, w.col.height(q.x + 40, q.z), q.z); put(p, q.x + 40, w.col.height(q.x + 40, q.z + 4), q.z + 4); const v = addDep(w, CRIME, 'sensor', q.x, y + 1.5, q.z - 2.84, 0, c.id), l = addDep(w, CRIME, 'lampc', q.x, y + 2.78, q.z, 0, c.id); koppla(w, v, gen); koppla(w, l, v); run(w, 1.5); expect(l.p).toBe(0);
    put(c, q.x, y, q.z + 1); run(w, 0.4); expect(v.p).toBe(1); expect(l.p, 'strömmen släpps fram direkt').toBe(1); put(c, q.x + 40, w.col.height(q.x + 40, q.z), q.z); run(w, 8); expect(l.p).toBe(1); run(w, 3); expect(l.p).toBe(0);
    /* bakom väggen syns man inte */ put(c, q.x, w.col.height(q.x, q.z - 5), q.z - 5); run(w, 0.5); expect(v.p).toBe(0);
    put(c, q.x, y, q.z - 1.2); run(w, 0.3); const u = anv(w, c, v.x, v.y + 0.16, v.z, 'vakt', v.id); expect(u.sub).toContain('tänder för alla'); expect(v.v).toBe(1); run(w, 0.4); expect(l.p, 'nu bryr den sig bara om främlingar').toBe(0); put(p, q.x, y, q.z + 1); run(w, 0.4); expect(l.p).toBe(1);
    command(w, c, 'use', ['vakt', v.id]); expect(v.v).toBe(2); expect(v.p, 'släcker när polisen är där').toBe(0); run(w, 0.2); expect(l.p).toBe(0); put(p, q.x + 40, w.col.height(q.x + 40, q.z + 4), q.z + 4); run(w, 11); expect(l.p).toBe(1);
  });
  it('panikknappen släcker och stänger allt, och sätter på just det igen', () => {
    const { w, c } = mkWorld(), { q, y, gen, rig, lamp, router } = base(w, c); const dörr = addDep(w, CRIME, 'door1', q.x + 1.5, y, q.z + 3, 0, c.id, [...w.pieces.values()].find((r) => r.k === 'door')!.id), b = addDep(w, CRIME, 'panik', q.x, y + 1.2, q.z - 2.83, 0, c.id), tv = addDep(w, CRIME, 'tvset', q.x - 2, y, q.z + 2.4, 0, c.id); tv.on = false; run(w, 1.2); expect(lamp.p).toBe(1); command(w, c, 'close', []); put(c, q.x, y, q.z - 1.3);
    dörr.on = true; dörr.t = w.t + 99; const u = anv(w, c, b.x, b.y + 0.16, b.z, 'panik', b.id); expect(u.bad).toBe(true); expect([gen.on, rig.on, lamp.on, router.on, dörr.on]).toEqual([false, false, false, true, false]); expect(lamp.p, 'mörkt på en gång').toBe(0); expect(b.v).toBe(1);
    run(w, 1); expect(anv(w, c, b.x, b.y + 0.16, b.z, 'panik', b.id).label).toBe('Sätt på allt igen'); expect([gen.on, rig.on, lamp.on, tv.on, dörr.on]).toEqual([true, true, true, false, false]); run(w, 1.2); expect(lamp.p).toBe(1);
  });
  it('kaminen eldar ved, läker och bränner upp bevisen men inte metallen', () => {
    const { w, c } = mkWorld(), { q, y } = base(w, c); const k = addDep(w, CRIME, 'kamin', q.x, y, q.z + 2.5, Math.PI, c.id); k.s![0] = mk('weed', 60); k.s![1] = mk('pistol', 1, 5); k.s![2] = mk('dirty', 9000); put(c, q.x, y, q.z + 0.4); c.hp = 70; run(w, 3); expect(k.p, 'utan ved blir det ingen eld').toBe(0); expect(count(k.s!, 'weed')).toBe(60);
    k.s![3] = mk('wood', 50); run(w, 3); expect(k.p).toBe(1); expect(grasrok(k)).toBe(true); run(w, 12); expect(count(k.s!, 'weed')).toBe(0); expect(count(k.s!, 'dirty')).toBe(0); expect(count(k.s!, 'pistol')).toBe(1); expect(grasrok(k)).toBe(false); expect(c.hp).toBeGreaterThan(85); expect(count(k.s!, 'wood')).toBeGreaterThan(36); expect(count(k.s!, 'wood')).toBeLessThan(44);
    const hp = c.hp; put(c, q.x, y, q.z + 1.5); k.s![0] = mk('moon', 1); run(w, 1.2); expect(c.hp, 'spriten flammar upp').toBeLessThan(hp - 8); /* släck den från panelen */ aim(w, c, k.x, k.y + 0.6, k.z); command(w, c, 'use', ['open', k.id]); expect(c.open).toBe(k.id); command(w, c, 'av', []); expect(k.on).toBe(false); expect(k.p).toBe(0); const n = count(k.s!, 'wood'); run(w, 4); expect(count(k.s!, 'wood')).toBe(n); command(w, c, 'av', []); run(w, 1.2); expect(k.p).toBe(1);
  });
  it('på vapenväggen hänger man upp det man håller i, och det kommer tillbaka i handen med samma skott', () => {
    const { w, c } = mkWorld(), { q, y } = base(w, c); put(c, q.x - 1.5, y, q.z + 0.6); c.inv[1] = mk('vapen', 1); const e = w.eye(c), f = findDepSpot('vapen', buildCtx(w), e.x, e.y, e.z, 0, 0, 1, 0)!; expect(f.why).toBeUndefined(); expect(f.ok).toBe(true); command(w, c, 'dep', [1, f.x, f.y, f.z, f.yaw]); const d = [...w.deps.values()].find((v) => v.k === 'vapen')!; expect(d).toBeTruthy();
    /* halvvägs ut i dörrhålet får den inte plats */ expect(findDepSpot('vapen', buildCtx(w), q.x + 0.4, e.y, e.z, 0, 0, 1, 0)?.ok ?? false).toBe(false);
    c.inv[0] = mk('rifle', 1, 17); command(w, c, 'sel', [0]); const [x, h, z] = krok(d, 2); expect(anv(w, c, x, h, z, 'upp', d.id).label).toBe('Häng upp Karbin AK 7'); expect(c.inv[0]).toBeNull(); expect(d.s![2]).toMatchObject({ k: 'rifle', d: 17 }); expect(anv(w, c, x, h, z, 'ner', d.id).label).toBe('Ta ner Karbin AK 7'); expect(c.inv[0]).toMatchObject({ k: 'rifle', d: 17 }); expect(d.s![2]).toBeNull();
    /* bara vapen och verktyg, och mitt emellan krokarna öppnar man hela väggen */ c.inv[0] = mk('wood', 50); aim(w, c, x, h, z); expect(findUse(w, c)!.k).toBe('open'); command(w, c, 'use', ['open', d.id]); command(w, c, 'mv', [0, 0, 1, 0, 0]); expect(d.s!.every((r) => !r)).toBe(true);
  });
  it('röken blir grön medan det brinner gräs, och allt är som man lämnade det när man laddar sparfilen', () => {
    const { w, c } = mkWorld(), { q, y, lamp } = base(w, c); put(c, q.x, y, q.z); const k = addDep(w, CRIME, 'kamin', q.x, y, q.z + 2.5, Math.PI, c.id), v = addDep(w, CRIME, 'sensor', q.x + 1.5, y + 1.5, q.z - 2.84, 0, c.id), p = addDep(w, CRIME, 'panik', q.x, y + 1.2, q.z - 2.83, 0, c.id), g = addDep(w, CRIME, 'vapen', q.x - 1.5, y + 1.6, q.z - 2.83, 0, c.id);
    k.s![0] = mk('wood', 40); run(w, 2.2); expect(k.p).toBe(1); expect(k.v ?? 0).toBe(0); k.s![1] = mk('weed', 200); run(w, 1.2); expect(k.v, 'grön rök').toBe(1); v.v = 2; g.s![4] = mk('rifle', 1, 17); put(c, q.x, y, q.z - 1.3); anv(w, c, p.x, p.y + 0.16, p.z, 'panik', p.id); expect(p.v).toBe(1); expect(lamp.on).toBe(false); expect(p.av).toContain(lamp.id);
    const d = JSON.parse(JSON.stringify(saveWorld(w))), n = new World({ seed: 9 }); expect(loadWorld(n, d)).toBe(true); const D = (o: DepS) => n.deps.get(o.id)!; expect(D(v).v).toBe(2); expect(D(g).s![4]).toMatchObject({ k: 'rifle', d: 17 }); expect(D(p).av).toContain(lamp.id); run(n, 2.2); expect(D(k).p, 'elden brinner vidare').toBe(1); expect(D(k).v).toBe(1);
    /* knappen kommer ihåg vad den släckte */ const o = n.players(CRIME)[0]!; put(o, q.x, y, q.z - 1.3); anv(n, o, p.x, p.y + 0.16, p.z, 'panik', p.id); expect(D(p).v).toBe(0); expect(D(lamp).on).toBe(true);
    /* sista gräset */ D(k).s![1] = null; run(n, 1.2); expect(D(k).v).toBe(0);
  });
  it('det som sitter på väggen följer med när väggen försvinner', () => { const { w, c } = mkWorld(), { q, y } = base(w, c); const a = addDep(w, CRIME, 'sensor', q.x - 1.5, y + 1.5, q.z - 2.84, 0, c.id), b = addDep(w, CRIME, 'panik', q.x - 2.84, y + 1.5, q.z - 1.5, Math.PI / 2, c.id); run(w, 0.5); const m = [...w.pieces.values()].find((r) => r.k === 'wall' && Math.abs(r.x - q.x + 1.5) < 0.1 && r.z < q.z - 2)!; removePiece(w, m.id); w.stabDirty = true; run(w, 0.5); expect(w.deps.has(a.id)).toBe(false); expect(w.deps.has(b.id)).toBe(true); });
});
describe('flykttunnel', () => {
  /** Husets ena lucka ligger mitt på golvet, den andra ute i skogen. Båda ställs ut med riktiga kommandon. */
  const tunnel = (w: World, c: Actor, klar = false) => {
    const { q, y } = base(w, c); const D = [16, 20, 24].flatMap((r) => Array.from({ length: 16 }, (_, i) => [q.x + Math.cos((i * Math.PI) / 8) * r, q.z + Math.sin((i * Math.PI) / 8) * r] as const)), lagg = (x: number, yy: number, z: number, from: [number, number]) => { c.inv[2] = mk('tunnel', 1); put(c, from[0], yy, from[1]); command(w, c, 'sel', [2]); aim(w, c, x, yy, z); const n = w.deps.size; command(w, c, 'dep', [2, x, yy, z, 0]); return w.deps.size > n ? [...w.deps.values()].at(-1)! : null; };
    const a = lagg(q.x + 0.4, y, q.z + 0.9, [q.x + 0.4, q.z - 0.7])!; expect(a, 'luckan i huset').toBeTruthy(); let b: DepS | null = null; for (const [x, z] of D) { b = lagg(x, w.col.height(x, z), z, [x + 1.5, z]); if (b) break; } expect(b, 'luckan i skogen').toBeTruthy(); const g = w.col.gangar[0]!; expect(g).toBeTruthy(); if (klar) { g.da = a.dug = g.L / 2; g.db = b!.dug = g.L / 2; } return { q, y, a, b: b!, g };
  };
  const mot = (g: Gang, s: number) => Math.atan2(-g.ux * s, -g.uz * s), kor = (w: World, a: Actor, sek: number, yaw: number, o: Partial<Input> = {}) => run(w, sek, () => a.q.push(input(a, { yaw, ay: yaw, pitch: 0, ap: 0, ...o })));
  const ner = (w: World, a: Actor, d: DepS) => { put(a, d.x + 0.9, d.y + 0.02, d.z); aim(w, a, d.x, d.y + 0.1, d.z); expect(findUse(w, a)?.k).toBe('tunnel'); command(w, a, 'use', ['tunnel', d.id]); };
  it('luckorna hör ihop, två personer gräver från var sitt håll och möts, och sedan springer man igenom', () => {
    const { w, c } = mkWorld(), e = w.addPlayer(CRIME, 'Kompis', null, false), { a, b, g, y } = tunnel(w, c); expect(a.lk).toBe(b.id); expect(b.lk).toBe(a.id); expect(g.L).toBeGreaterThan(12); expect(g.klar).toBe(false); expect([a.v ?? 0, b.v]).toEqual([0, 1]);
    ner(w, c, a); expect(c.mv.tn).toBe(g.id); kor(w, c, 1.2, mot(g, 1)); expect(c.mv.y).toBeCloseTo(g.golv(0), 1); expect(c.mv.y).toBeLessThan(y - 2.5); expect(c.mv.lad).toBeLessThanOrEqual(0); expect(c.hp).toBe(100); /* jorden är i vägen */ kor(w, c, 1.5, mot(g, 1), { mz: 1 }); expect(g.langs(c.mv.x, c.mv.z)).toBeLessThan(1.7); expect(findUse(w, c)?.k).toBe('info');
    ner(w, e, b); kor(w, e, 1, mot(g, -1)); for (const p of [c, e]) { p.inv[0] = mk('pick', 1, 100); command(w, p, 'sel', [0]); } const sten = count(c.inv, 'stone'); let n = 0; run(w, 60, () => { if (g.klar) return; n++; c.q.push(input(c, { yaw: mot(g, 1), ay: mot(g, 1), ap: 0, pitch: 0, mz: 1, b: B_FIRE })); e.q.push(input(e, { yaw: mot(g, -1), ay: mot(g, -1), ap: 0, pitch: 0, mz: 1, b: B_FIRE })); });
    expect(g.klar, 'genombrott').toBe(true); expect(n / 30).toBeLessThan(40); expect(g.da).toBeGreaterThan(5); expect(g.db).toBeGreaterThan(5); expect(a.dug! + b.dug!).toBeCloseTo(g.L, 1); expect(count(c.inv, 'stone')).toBeGreaterThan(sten + 9);
    /* spring hela vägen, klättra upp och stå ute i skogen */ let t = 0; run(w, 14, () => { if (!c.mv.tn) return; t++; c.q.push(input(c, { yaw: mot(g, 1), ay: mot(g, 1), pitch: 0, ap: 0, mz: 1, b: B_SPRINT })); }); expect(c.mv.tn).toBe(0); expect(t / 30).toBeLessThan(9); expect(Math.hypot(c.mv.x - b.x, c.mv.z - b.z)).toBeLessThan(0.8); expect(c.mv.y).toBeCloseTo(b.y, 0); expect(c.mv.gr).toBe(true); expect(b.on).toBe(false);
  });
  it('den som är där nere syns inte och går inte att skjuta uppifrån, men där nere kan man slåss', () => {
    const { w, c, p } = mkWorld(), { a, b, g } = tunnel(w, c, true); ner(w, c, a); kor(w, c, 1, mot(g, 1)); kor(w, c, 1.2, mot(g, 1), { mz: 1 }); const s = g.langs(c.mv.x, c.mv.z); expect(s).toBeGreaterThan(3); put(p, c.mv.x + 0.5, w.col.height(c.mv.x + 0.5, c.mv.z) + 0.02, c.mv.z); expect(w.sees(p, c, 60)).toBe(false); expect(w.sees(c, p, 60)).toBe(false); expect(findUse(w, p)).toBeNull();
    /* polisen kommer efter genom den andra luckan */ b.hitt = true; put(p, b.x + 0.9, b.y + 0.02, b.z); aim(w, p, b.x, b.y + 0.1, b.z); expect(findUse(w, p)?.k).toBe('tunnel'); run(w, 1.4, (i) => { if (!i) command(w, p, 'use', ['tunnel', b.id]); }); expect(p.mv.tn).toBe(g.id); kor(w, p, 1.2, mot(g, -1)); expect(w.sees(p, c, 60)).toBe(true); expect(w.sees(c, p, 60)).toBe(true);
    p.inv[0] = mk('pistol', 1, 12); command(w, p, 'sel', [0]); p.protect = c.protect = 0; run(w, 0.6); const h = aim(w, p, c.mv.x, c.mv.y + 1.1, c.mv.z), v = c.hp; p.q.push(input(p, { ...h, b: B_AIM })); w.step(); p.q.push(input(p, { ...h, b: B_AIM | B_FIRE })); run(w, 0.3); expect(c.hp).toBeLessThan(v);
    /* väskan ligger kvar i gången, inte uppe på marken */ const bag = w.dropBag([mk('weed', 5)], c.mv.x, c.mv.y, c.mv.z, CRIME)!; expect(bag.y).toBeCloseTo(c.mv.y, 1); aim(w, c, bag.x, bag.y + 0.2, bag.z); expect(findUse(w, c)?.k).toBe('grab'); /* och inget går att bygga där nere */ c.inv[3] = mk('box1', 1); command(w, c, 'sel', [3]); const n = w.deps.size; command(w, c, 'dep', [3, c.mv.x + g.ux, c.mv.y, c.mv.z + g.uz, 0]); expect(w.deps.size).toBe(n);
  });
  it('polisen hittar luckan när de ser någon gå ner, annars måste de leta, och kommer inte in i huset utan beslut', () => {
    const { w, c, p } = mkWorld(), { a, b, g } = tunnel(w, c, true); put(p, b.x + 12, w.col.height(b.x + 12, b.z) + 0.02, b.z); aim(w, p, b.x, b.y + 5, b.z); p.yaw += Math.PI; ner(w, c, b); expect(b.hitt, 'polisen tittade bort').toBeFalsy(); kor(w, c, 1.5, mot(g, -1)); put(p, b.x + 1, b.y + 0.02, b.z); aim(w, p, b.x, b.y + 0.1, b.z); expect(findUse(w, p)?.k).toBe('sok'); run(w, 2.6, (i) => { if (!i) command(w, p, 'use', ['sok', b.id]); }); expect(b.hitt).toBe(true); expect(b.v).toBe(2); expect(a.hitt).toBeFalsy();
    for (const B of w.bases) B.state = 'none'; run(w, 1.4, (i) => { if (!i) command(w, p, 'use', ['tunnel', b.id]); }); expect(p.mv.tn).toBe(g.id); put(c, c.mv.x + 200, 5, c.mv.z); c.mv.tn = c.tn = 0; run(w, 10, () => p.q.push(input(p, { yaw: mot(g, -1), ay: mot(g, -1), ap: 0, pitch: 0, mz: 1, b: B_SPRINT }))); expect(p.mv.tn, 'luckan i huset är reglad').toBe(g.id); expect(p.mv.y).toBeCloseTo(a.y - 1.92, 1); expect(a.on).toBe(false);
    const B = w.bases[0]!; B.state = 'raid'; B.t = 200; run(w, 1, () => p.q.push(input(p, { yaw: mot(g, -1), ay: mot(g, -1), ap: 0, pitch: 0, mz: 1 }))); expect(p.mv.tn).toBe(0); expect(p.mv.y).toBeCloseTo(a.y, 1); expect(a.hitt).toBe(true);
    /* med murbräckan slår de sönder den, och den andra luckan blir ensam */ p.inv[4] = mk('ram', 1, 100); command(w, p, 'sel', [4]); put(p, b.x + 0.9, b.y + 0.02, b.z); aim(w, p, b.x, b.y + 0.1, b.z); expect(findUse(w, p)?.k).toBe('riv'); run(w, 3.4, (i) => { if (!i) command(w, p, 'use', ['riv', b.id]); }); expect(w.deps.has(b.id)).toBe(false); expect(a.lk).toBeUndefined(); expect(w.col.gangar.length).toBe(0);
  });
  it('polis som ser någon försvinna ner i marken vet var luckan är', () => { const { w, c, p } = mkWorld(), { b } = tunnel(w, c, true); let ok = false; for (let i = 0; i < 12 && !ok; i++) { const an = (i * Math.PI) / 6, x = b.x + Math.cos(an) * 7, z = b.z + Math.sin(an) * 7; put(p, x, w.col.height(x, z) + 0.02, z); aim(w, p, b.x, b.y + 1, b.z); ok = w.col.los(x, w.eye(p).y, z, b.x, b.y + 0.9, b.z); } expect(ok).toBe(true); ner(w, c, b); expect(b.hitt).toBe(true); });
  it('försvinner en lucka rasar gången och alla kommer ut, och allt finns kvar i en sparad värld', () => {
    const { w, c } = mkWorld(), { a, b, g } = tunnel(w, c); g.da = a.dug = 5; ner(w, c, a); kor(w, c, 1.6, mot(g, 1), { mz: 0 }); const d = JSON.parse(JSON.stringify(saveWorld(w))), v = new World({ seed: 9 }); expect(loadWorld(v, d)).toBe(true); const h = v.col.gangar[0]!; expect(h.id).toBe(g.id); expect(h.da).toBeCloseTo(5, 3); expect(h.golv(3)).toBe(g.golv(3)); const o = v.players(CRIME)[0]!; expect(o.mv.tn).toBe(0); expect(o.mv.y).toBeCloseTo(a.y, 1);
    expect(c.mv.tn).toBe(g.id); w.dropBag([mk('weed', 5)], c.mv.x, c.mv.y, c.mv.z, CRIME); const bag = [...w.conts.values()].at(-1)!; removeDep(w, a.id, true); expect(c.mv.tn).toBe(0); expect(Math.hypot(c.mv.x - b.x, c.mv.z - b.z)).toBeLessThan(1); expect(Math.hypot(bag.x - b.x, bag.z - b.z)).toBeLessThan(1); expect(bag.y).toBeGreaterThan(b.y - 0.5); expect(c.hp).toBeGreaterThan(90);
  });
  /** En bot med rätt lag, stillastående mitt i det som händer. */
  const bot = (w: World, t: typeof CRIME | typeof COP, n: string, x: number, z: number, y?: number) => { const a = w.addPlayer(t, n, randomLook(5), true); a.key = 'bot'; put(a, x, y ?? w.col.height(x, z) + 0.05, z); return a; };
  it('bottar gräver från andra hållet, följer med ner och tar tunneln när polisen kommer', () => {
    const { w, c, p } = mkWorld(), { q, y, a, b, g } = tunnel(w, c); put(p, -200, w.col.height(-200, 0), 0); put(c, q.x - 0.4, y + 0.02, q.z + 1); const r = bot(w, CRIME, 'Rolf', q.x + 1.5, q.z + 6); r.inv[8] = mk('pick', 1, 100); run(w, 1); w.onChat!(c, 'Gräv tunneln!'); let t = 0; while (t < 90 && !g.klar) { run(w, 1); t++; } expect(g.klar, 'genombrott').toBe(true); expect(t).toBeLessThan(75);
    for (t = 0; t < 15 && r.mv.tn; t++) run(w, 1); expect(r.mv.tn, 'kom upp igen').toBe(0); w.onChat!(c, 'Följ mig!'); run(w, 4); ner(w, c, a); let med = false; for (t = 0; t < 50; t++) { if (c.mv.tn) kor(w, c, 0.4, mot(g, 1), { mz: 1 }); else run(w, 0.4); med ||= r.mv.tn > 0; } expect(c.mv.tn).toBe(0); expect(med, 'följde med').toBe(true); expect(r.mv.tn).toBe(0); expect(dist2(r.mv.x, r.mv.z, c.mv.x, c.mv.z)).toBeLessThan(8);
    /* jagad vid huset: ner i luckan, igenom och upp i skogen */ w.onChat!(c, 'Gör som du vill'); put(c, -200, w.col.height(-200, -200), -200); put(r, q.x + 1.5, w.col.height(q.x + 1.5, q.z + 4.6) + 0.05, q.z + 4.6); put(p, q.x + 3, w.col.height(q.x + 3, q.z + 17) + 0.05, q.z + 17); r.protect = 0; let nere = false, ute = false; for (t = 0; t < 400 && !ute; t++) { r.wanted = 2; r.seenT = 0; if (!nere) { r.lastHit = p.id; r.lastHitT = w.t; } run(w, 0.1); nere ||= r.mv.tn > 0; ute = nere && !r.mv.tn; } expect(nere, 'tog tunneln').toBe(true); expect(ute).toBe(true); expect(dist2(r.mv.x, r.mv.z, b.x, b.z)).toBeLessThan(4);
  }, 30000);
  it('polisbotten följer efter genom en känd lucka, och söker igenom golvet under en razzia', () => {
    const { w, c, p } = mkWorld(), { a, b, g } = tunnel(w, c, true), B = w.bases[0]!; B.state = 'raid'; B.t = 200; b.hitt = true; b.v = 2; put(p, -200, w.col.height(-200, 0), 0); put(c, b.x + 0.9, b.y + 0.02, b.z); c.protect = 0; const an = Math.atan2(b.z - B.z, b.x - B.x), l = bot(w, COP, 'Lind', b.x + Math.cos(an) * 13, b.z + Math.sin(an) * 13); aim(w, l, c.mv.x, c.mv.y + 1.2, c.mv.z); const N = l.inv.map(() => null as typeof l.inv[0]); N[2] = mk('cuffs', 1); N[3] = mk('baton', 1); l.inv = N; let i = 0, nere = false; c.wanted = 1; c.seenT = 0;
    while (i++ < 300 && !nere) { c.wanted = 1; if (!c.mv.tn && !c.lucT && dist2(l.mv.x, l.mv.z, c.mv.x, c.mv.z) < 7) { aim(w, c, b.x, b.y + 0.1, b.z); command(w, c, 'use', ['tunnel', b.id]); } if (c.mv.tn) kor(w, c, 0.1, mot(g, -1), { mz: 1 }); else run(w, 0.1); nere = l.mv.tn > 0; } expect(nere, 'polisen gick ner').toBe(true); for (i = 0; i < 15 && l.mv.tn; i++) { c.wanted = 1; kor(w, c, 1, mot(g, -1), { mz: c.mv.tn ? 1 : 0 }); } expect(l.mv.tn).toBe(0); expect(dist2(l.mv.x, l.mv.z, a.x, a.z), 'uppe i huset').toBeLessThan(5);
    /* en ny razzia: luckan är inte känd, men golvet söks igenom när rummen är tömda, och murbräckan slår sönder den */ const v = mkWorld(), T = tunnel(v.w, v.c, true), R = v.w.bases[0]!; put(v.c, -200, v.w.col.height(-200, -200), -200); put(v.p, -200, v.w.col.height(-200, 0), 0); R.ev = 90; R.state = 'raid'; R.t = 280; const k = bot(v.w, COP, 'Berg', T.q.x + 1.5, T.q.z + 9); k.inv[9] = mk('ram', 1); for (i = 0; i < 150 && v.w.deps.has(T.a.id); i++) { run(v.w, 1); R.state = 'raid'; R.t = 280; } expect(v.w.deps.has(T.a.id), 'luckan är sönderslagen').toBe(false);
  }, 60000);
  it('inget byggs ovanpå en lucka, och luckor läggs inte för nära, för långt bort eller tvärs över en annan gång', () => {
    const { w, c } = mkWorld(), { q, y, a, b, g } = tunnel(w, c, true), C = buildCtx(w), pa = (k: string, x: number, yy: number, z: number) => findDepSpot(k, C, x, yy + 1.5, z, 0, -1, 0, 0)!; expect(pa('box1', a.x, a.y, a.z).ok).toBe(false); expect(pa('rug', a.x, a.y, a.z).ok, 'mattan får gömma luckan').toBe(true); expect(verifySpot('fsq', C, { x: b.x, y: b.y + 0.6, z: b.z, yaw: 0 }).ok).toBe(false);
    expect(gangNej(C, { x: q.x, y, z: q.z }, { x: q.x + 4, y, z: q.z })).toContain('Minst'); expect(gangNej(C, { x: q.x, y, z: q.z }, { x: q.x + 60, y, z: q.z })).toContain('Högst'); const m = [g.px(g.L / 2, 0), g.pz(g.L / 2, 0)], P = (u: number) => ({ x: m[0]! - g.uz * u, y: w.col.height(m[0]! - g.uz * u, m[1]! + g.ux * u), z: m[1]! + g.ux * u }); expect(gangNej(C, P(-6), P(6))).toBe('Krockar med en annan tunnel'); expect(gangNej(C, P(5), P(13))).toBeNull(); expect(gangNej(C, { x: 0, y: 0.3, z: 198 }, { x: 0, y: 0.3, z: 225 }), 'hamnen').toContain('vatten');
  });
});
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
describe('tomten', () => {
  /** Går runt huset och ställer ut murar ände mot ände, precis som en spelare gör. gateAt = vilken i ordningen som blir grind. */
  const ring = (w: World, c: Actor, k = 'mur', gateAt = -1) => {
    const b = base(w, c); addDep(w, CRIME, 'cupboard', b.q.x + 0.9, b.y, b.q.z + 1.6, 0, c.id); const R = 10, out: DepS[] = []; const place = (x: number, z: number, tx: number, tz: number, rot = 0) => {
      const n = out.length === gateAt ? 'grind2' : k; const slot = c.inv.findIndex((q, i) => i < 6 && (!q || DEPS.has(q.k))); c.inv[slot] = mk(n, 1); command(w, c, 'sel', [slot]); put(c, x, w.col.height(x, z), z); const v = aim(w, c, tx, w.col.height(tx, tz), tz), e = w.eye(c); const s = findDepSpot(n, buildCtx(w), e.x, e.y, e.z, -Math.sin(v.yaw) * Math.cos(v.ap), Math.sin(v.ap), -Math.cos(v.yaw) * Math.cos(v.ap), rot, 7);
      expect(s, `mur ${out.length}`).toBeTruthy(); expect(s!.ok, `mur ${out.length}: ${s!.why}`).toBe(true); const was = new Set(w.deps.keys()); command(w, c, 'dep', [slot, s!.x, s!.y, s!.z, s!.yaw]); const d = [...w.deps.values()].find((q) => !was.has(q.id)); expect(d, `mur ${out.length} ställdes ut`).toBeTruthy(); out.push(d!); return d!; };
    const DEPS = new Set(['mur', 'plank', 'grind1', 'grind2']); const first = place(b.q.x - R + 2, b.q.z - R + 4, b.q.x - R + 2, b.q.z - R); let end = linkEnds(first).sort((p, q) => q[0] - p[0])[0]!, dir: [number, number] = [(end[0] - first.x) / 2, (end[1] - first.z) / 2]; const start = linkEnds(first).find((p) => p !== end && Math.hypot(p[0] - end[0], p[1] - end[1]) > 1)!;
    for (let i = 1; i < 20; i++) { if (i % 5 === 0) dir = [-dir[1], dir[0]]; const t = [end[0] + dir[0] * 1.6, end[1] + dir[1] * 1.6] as const, inn = [-dir[1], dir[0]] as const; const d = place(t[0] + inn[0] * 2.6, t[1] + inn[1] * 2.6, t[0], t[1]); const E = linkEnds(d); expect(Math.min(...E.map((p) => Math.hypot(p[0] - end[0], p[1] - end[1])))).toBeLessThan(0.02); end = Math.hypot(E[0][0] - end[0], E[0][1] - end[1]) > 1 ? E[0] : E[1]; }
    return { ...b, out, gap: Math.hypot(end[0] - start[0], end[1] - start[1]) };
  };
  it('murar hakar i varandra, ringen sluts och ingen kommer in', () => {
    const { w, c, p } = mkWorld(); const r = ring(w, c); expect(r.gap).toBeLessThan(0.05); const o = [r.q.x + 17, r.q.z + 2] as const; run(w, 0.2); for (const cop of [true, false]) { const path = w.grid.path(o[0], o[1], r.q.x + 5, r.q.z + 5, 20000, 6, cop, false); expect(!!path && w.grid.full, cop ? 'polisen' : 'tjuven').toBe(false); } expect(!!w.grid.path(o[0], o[1], r.q.x + 5, r.q.z + 5, 20000, 6, true, true) && w.grid.full, 'razzia').toBe(true);
    // Ingen tar sig över genom att hoppa och klättra
    for (const d of r.out.filter((_, i) => i % 3 === 0)) { const nx = d.x - r.q.x, nz = d.z - r.q.z, side = Math.sign(Math.sin(d.yaw) * nx + Math.cos(d.yaw) * nz), X = d.x + Math.sin(d.yaw) * side * 2, Z = d.z + Math.cos(d.yaw) * side * 2; put(p, X, w.col.height(X, Z), Z); const yaw = yawTo(X, Z, d.x, d.z); run(w, 4, (t) => { p.q.push(input(p, { mz: 1, yaw, ay: yaw, b: B_SPRINT | (t % 20 < 4 ? B_JUMP : 0) })); }); expect((p.mv.x - d.x) * Math.sin(d.yaw) * side + (p.mv.z - d.z) * Math.cos(d.yaw) * side, `mur vid ${d.x.toFixed(0)} ${d.z.toFixed(0)}`).toBeGreaterThan(0); }
  }, 30000);
  it('grinden öppnas för laget och av tutan, men inte för polisen', () => {
    const { w, c, p } = mkWorld(); const r = ring(w, c, 'plank', 2), g = r.out[2]!; expect(g.k).toBe('grind2'); const n = [Math.sin(g.yaw), Math.cos(g.yaw)] as const, side = Math.sign((g.x - r.q.x) * n[0] + (g.z - r.q.z) * n[1]); const X = g.x + n[0] * side * 2, Z = g.z + n[1] * side * 2; for (const [a, k] of [[p, null], [c, 'dep']] as const) { put(a, X, w.col.height(X, Z), Z); aim(w, a, g.x, g.y + 1.2, g.z); const u = findUse(w, a); if (k) expect(u?.k).toBe(k); else expect(u === null || !!u.bad).toBe(true); command(w, a, 'use', ['dep', g.id]); run(w, 0.3); expect(g.on).toBe(!!k); if (!k) put(a, X + 40, w.col.height(X + 40, Z), Z); }
    put(c, X + n[0] * side * 6, w.col.height(X, Z), Z + n[1] * side * 6); run(w, 14); expect(g.on, 'stängs av sig själv').toBe(false);
    const car = [...w.cars.values()].find((q) => q.k === 'sedan') ?? [...w.cars.values()].find((q) => q.k !== 'police')!; car.x = g.x + n[0] * side * 9; car.z = g.z + n[1] * side * 9; car.y = w.col.height(car.x, car.z); car.yaw = yawTo(car.x, car.z, g.x, g.z); w.enterCar(c, car, 0); expect(c.car).toBe(car.id); run(w, 0.4, () => c.q.push(input(c, { b: B_HORN }))); expect(g.on, 'tutan').toBe(true); run(w, 5, () => c.q.push(input(c, { mz: 0.6 }))); expect((car.x - g.x) * n[0] * side + (car.z - g.z) * n[1] * side, 'bilen kom in').toBeLessThan(-1);
  }, 30000);
  it('polisen får inte röra muren utan husrannsakan, och byggskåpet lagar den', () => {
    const { w, c, p } = mkWorld(); const r = ring(w, c), m = r.out[7]!, B = w.bases[0]!, hp = m.hp; hurtDep(w, m.id, 200, 'ram', p); expect(m.hp).toBe(hp); B.state = 'raid'; B.t = w.t + 200; hurtDep(w, m.id, 200, 'ram', p); expect(m.hp).toBeLessThan(hp); B.state = 'none'; const cup = [...w.deps.values()].find((d) => d.k === 'cupboard')!; cup.s![0] = mk('stone', 500); cup.s![1] = mk('metal', 200); m.hurt = -99; run(w, 20); expect(m.hp).toBe(hp); expect(count(cup.s!, 'stone')).toBeLessThan(500);
  }, 30000);
  it('polisbottarna slår sig igenom muren i en razzia, och hämtar murbräckan om de saknar den', () => {
    for (const ram of [true, false]) {
      const { w, c, p } = mkWorld(); const r = ring(w, c, 'mur', 2), box = addDep(w, CRIME, 'box2', r.q.x + 0.4, r.y, r.q.z - 0.6, 0, c.id); box.s![0] = mk('pack', 40); box.s![1] = mk('dirty', 8000); put(c, -200, w.col.height(-200, -200), -200); put(p, -200, w.col.height(-200, 0), 0); w.budget = 2000;
      for (const n of ['Lind', 'Berg']) { const a = w.addPlayer(COP, n, randomLook(5), true); a.key = 'bot'; put(a, r.q.x + 24, w.col.height(r.q.x + 24, r.q.z + 12), r.q.z + 12); if (ram && n === 'Lind') a.inv[9] = mk('ram', 1); }
      run(w, 0.4); const B = w.bases[0]!; B.ev = 80; B.state = 'wait'; B.t = 1; let t = 0; while (t < 240 && w.deps.has(box.id) && count(box.s!, 'pack')) { run(w, 1); t++; } expect(t, ram ? 'med murbräcka' : 'utan').toBeLessThan(ram ? 90 : 230); expect(r.out.some((d) => !w.deps.has(d.id) || d.on), 'det finns ett hål').toBe(true);
    }
  }, 60000);
  it('murar kräver byggskåp', () => { const { w, c } = mkWorld(); const q = w.m.clearings[0]!; put(c, q.x, w.col.height(q.x, q.z), q.z); c.inv[3] = mk('mur', 2); command(w, c, 'sel', [3]); const n = w.deps.size; command(w, c, 'dep', [3, q.x, w.col.height(q.x, q.z - 4), q.z - 4, 0]); expect(w.deps.size).toBe(n); expect(count(c.inv, 'mur')).toBe(2); });
  it('vridknappen vänder muren på samma plats, och framsidan hamnar utåt', () => {
    const { w, c } = mkWorld(); const b = base(w, c); addDep(w, CRIME, 'cupboard', b.q.x + 0.9, b.y, b.q.z + 1.6, 0, c.id); const see = (x: number, z: number, tx: number, tz: number, rot: number) => { put(c, x, w.col.height(x, z), z); const v = aim(w, c, tx, w.col.height(tx, tz), tz), e = w.eye(c); return findDepSpot('plank', buildCtx(w), e.x, e.y, e.z, -Math.sin(v.yaw) * Math.cos(v.ap), Math.sin(v.ap), -Math.cos(v.yaw) * Math.cos(v.ap), rot, 7)!; };
    const X = b.q.x, Z = b.q.z - 10, s = see(X, Z + 4, X, Z, 0); expect(s.ok, s.why).toBe(true); expect(Math.cos(s.yaw)).toBeLessThan(-0.9); addDep(w, CRIME, 'plank', s.x, s.y, s.z, s.yaw, c.id); const p = see(X + 3.4, Z + 4, X + 3.4, Z, 0), q = see(X + 3.4, Z + 4, X + 3.4, Z, Math.PI / 12); expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.01); expect(Math.cos(p.yaw - q.yaw)).toBeCloseTo(-1, 3); expect(Math.cos(p.yaw - s.yaw)).toBeCloseTo(1, 3);
  });
  it('lönndörren hittas bara av den som letar', () => {
    const { w, c, p } = mkWorld(); const b = base(w, c), D = [...w.pieces.values()].find((q) => q.k === 'door')!; const d = addDep(w, CRIME, 'lonn', D.x, D.y, D.z, D.yaw, c.id, D.id); run(w, 0.2); const B = w.bases[0]!; put(p, D.x + Math.sin(D.yaw) * 1.4, b.y, D.z + Math.cos(D.yaw) * 1.4); aim(w, p, d.x, d.y + 1.2, d.z); expect(findUse(w, p)?.k).not.toBe('leta'); B.state = 'raid'; B.t = w.t + 200; const u = findUse(w, p); expect(u?.k).toBe('leta'); expect(u!.label ?? '').not.toMatch(/lönn/i); command(w, p, 'use', ['leta', d.id]); run(w, 3.6); expect(d.on).toBe(true);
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
describe('lösa saker på gatan', () => {
  /** En sak av den sorten med fri, plan väg fram till den: nummer och riktningen dit. */
  const hitta = (w: World, t: string): { i: number; yaw: number } => {
    for (const [i, p] of w.m.props.entries()) if (p.t === t && w.col.losa.has(i)) for (let k = 0; k < 16; k++) {
      const yaw = (k / 16) * Math.PI * 2, fx = -Math.sin(yaw), fz = -Math.cos(yaw); if (![-8, -6, -4, -2.4].every((d) => Math.abs(w.col.ground(p.x + fx * d, p.z + fz * d, 0.3, p.y + 1).y - p.y) < 0.35)) continue;
      if (!w.col.overlapBox(p.x - fx * 2.3, p.z - fz * 2.3, p.y + 0.25, p.y + 1.6, 1.15, 6.6, yaw, F_MOVE, (s) => s.own !== OWN_LOS + i)) return { i, yaw };
    }
    throw new Error('ingen fri ' + t);
  };
  /** Kör rakt på saken i en viss fart. Säger hur stor del av farten som var kvar efter smällen och hur långt bilen kom förbi. */
  const kor = (w: World, a: Actor, kind: string, t: string, fart: number, q = hitta(w, t)) => {
    const p = w.m.props[q.i]!, fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), D = CARS[kind]!, st = D.hl + 1.2 + fart * 0.1, c = w.addCar(kind, p.x - fx * st, p.z - fz * st, q.yaw, 1, false, p.y + 0.05); w.step(); a.hp = 100; a.stun = 0; put(a, c.x + 2, c.y, c.z); w.enterCar(a, c, 0); c.vx = fx * fart; c.vz = fz * fart; w.ev.length = 0; let ev: Record<string, unknown> | undefined, kvar = 1;
    for (let i = 0; i < 45; i++) { const v = c.vx * fx + c.vz * fz, stod = !w.valt.has(q.i); a.q.push(input(a, {})); w.step(); if (stod && w.valt.has(q.i)) kvar = (c.vx * fx + c.vz * fz) / v; ev ??= w.ev.find((e) => e.e === 'valt' && e.i === q.i) as never; if ((c.x - p.x) * fx + (c.z - p.z) * fz > 1) break; } return { i: q.i, c, ev, kvar, forbi: (c.x - p.x) * fx + (c.z - p.z) * fz };
  };
  it('en soptunna flyger iväg utan att bilen stannar, och alla får veta det', () => {
    const { w, p } = mkWorld(); const r = kor(w, p, 'police', 'trashcan', 14); expect(w.valt.has(r.i)).toBe(true); expect(r.kvar).toBeGreaterThan(0.95); expect(r.ev).toBeTruthy(); expect(Math.hypot(Number(r.ev!.vx), Number(r.ev!.vz))).toBeGreaterThan(12); expect(w.dirty.has('l' + r.i)).toBe(true); expect(r.c.hp).toBeGreaterThan(CARS.police!.hp - 12);
  });
  it('allt som ger vika går att köra igenom i hög fart, och lätta saker även från stillastående', () => {
    const { w, p } = mkWorld(); const tappat: string[] = [], fast: string[] = []; for (const t of Object.keys(LOSA)) { let q; try { q = hitta(w, t); } catch { continue; } const r = kor(w, p, 'police', t, 15, q); if (!w.valt.has(r.i) || r.forbi < 0.5 || Math.abs(r.kvar - (1 - LOSA[t]!.m)) > 0.02) tappat.push(`${t} ${r.kvar.toFixed(2)} ${r.forbi.toFixed(1)}`); w.leaveCar(p); w.removeCar(r.c); }
    expect(tappat).toEqual([]); for (const t of ['trashcan', 'newsbox', 'cone', 'pallet']) { const { i, yaw } = hitta(w, t), q = w.m.props[i]!, fx = -Math.sin(yaw), fz = -Math.cos(yaw), c = w.addCar('armored', q.x - fx * 3.45, q.z - fz * 3.45, yaw, 1, false, q.y + 0.05); put(p, c.x + 2.4, c.y, c.z); w.enterCar(p, c, 0); for (let k = 0; k < 75; k++) { p.q.push(input(p, { mz: 1 })); w.step(); } if (!w.valt.has(i) || (c.x - q.x) * fx + (c.z - q.z) * fz < 0) fast.push(t); w.leaveCar(p); w.removeCar(c); } expect(fast).toEqual([]);
  });
  it('en brandpost stoppar den som kryper men inte den som gasar', () => {
    const { w, p } = mkWorld(); const sakta = kor(w, p, 'hatch', 'hydrant', 3); expect(w.valt.has(sakta.i)).toBe(false); expect(sakta.forbi).toBeLessThan(0); w.leaveCar(p); w.removeCar(sakta.c); const fort = kor(w, p, 'hatch', 'hydrant', 13); expect(w.valt.has(fort.i)).toBe(true); expect(fort.kvar).toBeCloseTo(0.89, 1);
  });
  it('saken reser sig igen när ingen ser på och platsen är fri', () => {
    const { w, c, p } = mkWorld(); const r = kor(w, p, 'police', 'trashcan', 14), q = w.m.props[r.i]!; w.leaveCar(p); r.c.x = q.x; r.c.z = q.z; r.c.vx = r.c.vz = 0; put(p, q.x + 90, 1, q.z); put(c, q.x - 90, 1, q.z); w.valt.set(r.i, w.t); run(w, 3); expect(w.valt.has(r.i)).toBe(true); /* bilen står i vägen */ w.removeCar(r.c); w.valt.set(r.i, w.t); w.dirty.clear(); run(w, 3); expect(w.valt.has(r.i)).toBe(false); expect(w.dirty.has('l' + r.i)).toBe(true); expect(w.col.losa.get(r.i)!.s.every((s) => w.col.shapes.has(s.id))).toBe(true);
  });
  it('en hacka ger ingen sten av en brandpost, och en sprängning kastar iväg den', () => {
    const { w, c } = mkWorld(); const i = w.m.props.findIndex((q, j) => q.t === 'hydrant' && w.col.losa.has(j) && !w.col.pushOut({ x: q.x + 1, z: q.z }, 0.34, q.y + 0.5, q.y + 1.8, { x: 0, z: 0 })), q = w.m.props[i]!; put(c, q.x + 1, q.y + 0.05, q.z); c.inv[2] = mk('pick', 1); command(w, c, 'sel', [2]); run(w, 0.6); const sten = count(c.inv, 'stone') + count(c.inv, 'metal'); for (let k = 0; k < 60; k++) { const v = aim(w, c, q.x, q.y + 0.6, q.z); c.q.push(input(c, { ...v, b: B_FIRE })); w.step(); } expect(count(c.inv, 'stone') + count(c.inv, 'metal')).toBe(sten);
    put(c, q.x + 40, 1, q.z); explode(w, q.x + 0.9, q.y + 0.3, q.z, null, 1); expect(w.valt.has(i)).toBe(true); const e = w.ev.find((o) => o.e === 'valt' && o.i === i)!; expect(Number(e.vx)).toBeLessThan(-2); expect(Number(e.vy)).toBeGreaterThan(1);
  });
  it('den som plöjer genom gatan blir efterlyst om någon ser det', () => {
    const { w, c, p } = mkWorld(); const { yaw } = hitta(w, 'trashcan'); void yaw; const l = [...w.col.losa.keys()].filter((i) => w.m.props[i]!.t === 'trashcan').slice(0, 3); const v = [...w.cars.values()].find((o) => o.k === 'hatch')!; put(c, v.x + 1.6, v.y, v.z); v.lock = false; w.enterCar(c, v, 0); put(p, v.x + 6, v.y, v.z); aim(w, p, v.x, v.y + 1, v.z); c.wanted = 0; w.falla(l[0]!, 9, 0, 0, v); w.falla(l[1]!, 9, 0, 0, v); expect(c.wanted).toBe(0); w.falla(l[2]!, 9, 0, 0, v); expect(c.wanted).toBe(1);
  });
});
