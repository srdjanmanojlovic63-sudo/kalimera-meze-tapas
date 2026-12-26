import { describe, expect, it } from 'vitest';
import { World } from '../src/shared/sim/world.ts';
import { B_AIM, B_DRON, B_FIRE, B_JUMP, B_SPRINT, noInput, type Input } from '../src/shared/sim/move.ts';
import { command, findUse } from '../src/shared/sim/uses.ts';
import { addDep, addPiece } from '../src/shared/sim/base.ts';
import { mk } from '../src/shared/sim/inv.ts';
import { COP, CRIME, DOWN, OK, type Actor, type Dron } from '../src/shared/sim/types.ts';
import { DRON_KYLD, hetaPunkter, kyld } from '../src/shared/sim/dronare.ts';
import { loadWorld, saveWorld } from '../src/shared/net/save.ts';
import { Room } from '../src/shared/net/room.ts';
import { PROTO, type Snap } from '../src/shared/net/proto.ts';
import { DF } from '../src/shared/net/proto.ts';
import { yawTo } from '../src/shared/math.ts';
import { brain } from '../src/shared/sim/bot.ts';
import { spanaFran, skjutNer } from '../src/shared/sim/botdron.ts';

const input = (a: Actor, o: Partial<Input>): Input => ({ ...noInput(), s: a.seq + 1, yaw: a.yaw, pitch: a.pitch, ay: a.ay, ap: a.ap, ...o });
const put = (a: Actor, x: number, y: number, z: number) => { a.mv.x = x; a.mv.y = y; a.mv.z = z; a.mv.vx = a.mv.vz = 0; a.hist = []; };
const mkWorld = () => { const w = new World({ seed: 3 }); const c = w.addPlayer(CRIME, 'Tjuv', null, false), p = w.addPlayer(COP, 'Snut', null, false); w.time = 0.25 * 720; w.rainT = 1e6; return { w, c, p }; };
/** Ett steg där föraren trycker på något. Utan o står drönaren still i luften. */
const steg = (w: World, a: Actor, o: Partial<Input> = {}, n = 1) => { for (let i = 0; i < n; i++) { const d = a.dr ? w.dron.get(a.dr) : undefined; a.q.push(input(a, { yaw: d ? d.yaw : a.yaw, pitch: d ? d.pitch : a.pitch, rt: w.t, ...o, b: (o.b ?? 0) | (d ? B_DRON : 0) })); w.step(); } };
/** Låter den som flyger titta mot en punkt. */
const titta = (d: Dron, x: number, y: number, z: number): Partial<Input> => ({ yaw: yawTo(d.x, d.z, x, z), pitch: Math.atan2(y - d.y, Math.max(0.01, Math.hypot(x - d.x, z - d.z))) });
const starta = (w: World, a: Actor, bat?: number): Dron => { a.inv[2] = mk('drone', 1, bat); command(w, a, 'sel', [2]); steg(w, a, {}, 12); steg(w, a, { b: B_FIRE }); expect(a.dr, 'drönaren startade').toBeTruthy(); return w.dron.get(a.dr!)!; };
/** Ett litet odlingshus av trä med tak i en glänta. */
const hus = (w: World, c: Actor, tak = true) => {
  const q = w.m.clearings[0]!, y = w.col.height(q.x, q.z) + 0.3; for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) { addPiece(w, CRIME, 'fsq', q.x + x, y, q.z + z, 0, 1); if (tak) addPiece(w, CRIME, 'floor', q.x + x, y + 3, q.z + z, 0, 1); }
  for (const s of [-1.5, 1.5]) { addPiece(w, CRIME, 'wall', q.x + s, y, q.z - 3, Math.PI, 1); addPiece(w, CRIME, 'wall', q.x + s, y, q.z + 3, 0, 1); addPiece(w, CRIME, 'wall', q.x - 3, y, q.z + s, -Math.PI / 2, 1); addPiece(w, CRIME, 'wall', q.x + 3, y, q.z + s, Math.PI / 2, 1); }
  const odl = addDep(w, CRIME, 'planter', q.x - 1.8, y, q.z - 1.8, 0, c.id), gen = addDep(w, CRIME, 'gen', q.x + 2.2, y, q.z - 2.2, 0, c.id); odl.pl![0] = { g: 'GSXHTX', gr: 0.6, w: 1, hp: 1, x: false, f: 0 }; gen.s![0] = mk('fuel', 100); gen.on = true; if (tak) addDep(w, CRIME, 'growlamp', q.x - 1.8, y + 2.78, q.z - 1.8, 0, c.id); for (let i = 0; i < 60; i++) w.step(); const b = w.bases[0]!; expect(b).toBeTruthy(); b.born = -999; return { q, y, odl, gen, b };
};

describe('drönare', () => {
  it('startar ur handen, flyger dit man styr och kommer hem till samma plats i bältet', () => {
    const { w, p } = mkWorld(); put(p, 150, w.col.height(150, 100), 100); p.yaw = -Math.PI / 2; const d = starta(w, p); expect(p.inv[2]).toBeNull(); expect(w.dron.size).toBe(1); steg(w, p, { b: B_JUMP }, 60); expect(d.y).toBeGreaterThan(p.mv.y + 8);
    steg(w, p, { mz: 1, yaw: -Math.PI / 2, b: B_SPRINT }, 90); expect(d.x).toBeGreaterThan(175); expect(p.mv.x, 'den som flyger står kvar').toBeCloseTo(150, 1); expect(p.yaw, 'och vrider sig inte').toBeCloseTo(-Math.PI / 2, 2); expect(findUse(w, p)).toBeNull();
    command(w, p, 'dron', []); expect(p.dr).toBe(0); expect(d.st).toBe(1); for (let i = 0; i < 900 && w.dron.size; i++) steg(w, p); expect(w.dron.size).toBe(0); expect(p.inv[2]?.k).toBe('drone'); expect(p.inv[2]?.d).toBeLessThan(100); const b = p.inv[2]!.d!; steg(w, p, {}, 90); expect(p.inv[2]!.d, 'laddas medan man bär den').toBeGreaterThan(b);
  });
  it('kan inte startas under tak eller med tomt batteri', () => {
    const { w, p } = mkWorld(); const s = w.m.spawns.police[0]!; put(p, s.x, s.y, s.z); p.inv[2] = mk('drone', 1); command(w, p, 'sel', [2]); steg(w, p, {}, 12); steg(w, p, { b: B_FIRE }); expect(p.dr ?? 0).toBe(0); expect(p.inv[2]?.k).toBe('drone'); put(p, 150, w.col.height(150, 100), 100); p.inv[2] = mk('drone', 1, 5); steg(w, p, {}, 20); steg(w, p, { b: B_FIRE }); expect(p.dr ?? 0).toBe(0); expect(p.inv[2]?.k).toBe('drone');
  });
  it('flyger hem när signalen eller batteriet tar slut', () => {
    const { w, p } = mkWorld(); put(p, 60, w.col.height(60, -100), -100); const d = starta(w, p); steg(w, p, { b: B_JUMP }, 75); steg(w, p, { mz: 1, yaw: Math.PI / 2, b: B_SPRINT }, 480); expect(p.dr).toBe(0); expect(d.st).toBeGreaterThan(0); expect(Math.hypot(d.x - 60, d.z + 100)).toBeLessThan(180); for (let i = 0; i < 1500 && w.dron.size; i++) steg(w, p); expect(p.inv[2]?.k).toBe('drone');
    const e = starta(w, p, 16); steg(w, p, { b: B_JUMP }, 450); expect(p.dr).toBe(0); for (let i = 0; i < 900 && w.dron.size; i++) steg(w, p); expect(w.dron.has(e.id)).toBe(false); expect(p.inv[2]?.k).toBe('drone');
  });
  it('kameran ger bevis mot en öppen odling, men aldrig nog på egen hand', () => {
    const { w, c, p } = mkWorld(), { q, y, b } = hus(w, c, false); put(c, -200, w.col.height(-200, -200), -200); put(p, q.x + 30, w.col.height(q.x + 30, q.z), q.z); const d = starta(w, p); d.x = q.x + 10; d.z = q.z; d.y = y + 15; b.ev = 0; b.src = {}; const look = () => titta(d, q.x - 1.8, y + 0.6, q.z - 1.8); steg(w, p, look(), 60); expect(d.fynd.some((f) => f[1] === 0), 'plantan syns').toBe(true); expect(b.src['drönare']).toBeGreaterThan(2);
    d.bat = 100; for (let i = 0; i < 1500; i++) { d.bat = 100; steg(w, p, look()); } expect(b.src['drönare']).toBeGreaterThan(39); expect(b.src['drönare']).toBeLessThan(40.01); expect(d.full).toBe(true); expect(b.state).toBe('none');
  });
  it('taket gömmer plantorna, värmebilden ser elverket och kylaren gömmer det igen', () => {
    const { w, c, p } = mkWorld(), { q, y, gen, b } = hus(w, c); put(c, -200, w.col.height(-200, -200), -200); put(p, q.x + 30, w.col.height(q.x + 30, q.z), q.z); const d = starta(w, p); d.x = q.x + 14; d.z = q.z; d.y = y + 24; b.ev = 0; b.src = {}; const look = () => titta(d, q.x, y + 0.5, q.z); steg(w, p, look(), 60); expect(d.fynd.length, 'taket är i vägen').toBe(0); expect(b.src['drönare'] ?? 0).toBe(0);
    steg(w, p, { ...look(), b: B_AIM }, 60); expect(d.fynd.some((f) => f[0] === gen.id && f[1] === 1), 'elverket lyser').toBe(true); expect(b.src['drönare']).toBeGreaterThan(1); expect(hetaPunkter(w, d).length).toBe(2);
    const ac = addDep(w, CRIME, 'ac', q.x, y, q.z - 1, 0, c.id); ac.p = 1; expect(kyld(w, gen)).toBe(true); expect(Math.hypot(d.x - gen.x, d.y - gen.y, d.z - gen.z)).toBeGreaterThan(DRON_KYLD); expect(hetaPunkter(w, d).some((h) => Math.abs(h[0]! - gen.x) < 0.2 && Math.abs(h[2]! - gen.z) < 0.2)).toBe(false);
  });
  it('kan skjutas ner och lämnar ett vrak med elektronik', () => {
    const { w, c, p } = mkWorld(); put(p, 150, w.col.height(150, 100), 100); put(c, 172, w.col.height(172, 100), 100); const d = starta(w, p); d.x = 172; d.z = 88; d.y = c.mv.y + 9; steg(w, p, {}, 8); c.inv[0] = mk('pistol', 1, 15); command(w, c, 'sel', [0]); steg(w, c, {}, 20); const e = w.eye(c), yaw = yawTo(e.x, e.z, d.x, d.z), ap = Math.atan2(d.y - e.y, Math.hypot(d.x - e.x, d.z - e.z)), pts = w.match.pts[1];
    for (let i = 0; i < 40 && d.st === 0; i++) { c.q.push(input(c, { yaw, ay: yaw, pitch: ap, ap, rt: w.t, b: B_AIM | (i > 12 && i % 6 === 0 ? B_FIRE : 0) })); w.step(); } expect(d.st, 'träffad').toBe(4); expect(p.dr).toBe(0); expect(w.match.pts[1]).toBe(pts + 2); for (let i = 0; i < 120 && w.dron.size; i++) w.step(); expect(w.dron.size).toBe(0); expect([...w.conts.values()].some((k) => k.k === 'bag' && k.s.some((s) => s?.k === 'tech') && Math.hypot(k.x - 172, k.z - 88) < 6)).toBe(true); expect(p.inv.some((s) => s?.k === 'drone')).toBe(false);
  });
  it('störsändaren tar ner den, och vem som helst kan ta upp den', () => {
    const { w, c, p } = mkWorld(); put(p, 150, w.col.height(150, 100), 100); put(c, 178, w.col.height(178, 100), 100); const d = starta(w, p); d.x = 176; d.z = 100; d.y = w.col.height(176, 100) + 8; c.inv[0] = mk('radio', 1); command(w, c, 'sel', [0]); steg(w, c, {}, 12); steg(w, c, { b: B_FIRE }); expect(c.inv[0], 'sändaren är förbrukad').toBeNull(); expect(p.dr).toBe(0); expect(d.st).toBe(2); for (let i = 0; i < 300 && d.st !== 3; i++) w.step(); expect(d.st).toBe(3);
    put(c, d.x + 1.2, w.col.height(d.x + 1.2, d.z), d.z); const e = w.eye(c); c.yaw = c.ay = yawTo(e.x, e.z, d.x, d.z); c.ap = c.pitch = Math.atan2(d.y - e.y, 1.2); expect(findUse(w, c)?.k).toBe('dron'); command(w, c, 'use', ['dron', d.id]); for (let i = 0; i < 30; i++) w.step(); expect(w.dron.size).toBe(0); expect(c.inv.some((s) => s?.k === 'drone')).toBe(true);
  });
  it('den som blir träffad tappar kontrollen, och drönaren flyger hem', () => { const { w, c, p } = mkWorld(); put(p, 150, w.col.height(150, 100), 100); const d = starta(w, p); steg(w, p, { b: B_JUMP }, 40); w.hurt(p, 200, c, 'pistol', {}); expect(p.st).toBe(DOWN); expect(p.dr).toBe(0); expect(d.st).toBe(1); steg(w, p); expect(p.st).not.toBe(OK); });
  it('en drönare i luften följer med när man sparar', () => { const { w, p } = mkWorld(); put(p, 150, w.col.height(150, 100), 100); starta(w, p); steg(w, p, { b: B_JUMP }, 30); const v = new World({ seed: 3 }); expect(loadWorld(v, JSON.parse(JSON.stringify(saveWorld(w))))).toBe(true); expect(v.players(COP)[0]!.inv[2]?.k).toBe('drone'); expect(v.dron.size).toBe(0); expect(p.inv[2], 'spelet som pågår är orört').toBeNull(); });
  it('den som flyger ser med drönarens ögon över nätet', () => {
    const r = new Room('T', { mode: 'sandbox', days: 3, target: 150, size: 2, bots: false, seed: 3, solo: true }), ut: Snap[] = [], c = r.join({ send: (m) => { if (m.t === 's') ut.push(m); } }, { t: 'hello', v: PROTO, name: 'Snut', look: {} as never, team: 2, tok: 'a' }); if (typeof c === 'string') throw new Error(c); const w = r.w, a = c.a, x = w.addPlayer(CRIME, 'Tjuv', null, false); put(a, 0, w.col.ground(0, 100, 0.3, 3).y, 100); /* en gata bort, bakom husen */ const plats = [-60, -52, -44, 40, 48, 56, 64].flatMap((X) => [130, 140, 150, 160].map((Z) => [X, Z] as const)).find(([X, Z]) => { const g = w.col.ground(X, Z, 0.3, 30).y; if (g > 0.4 || w.col.ceiling(X, Z, 0.4, 1) < 1e8) return false; put(x, X, g, Z); return !w.sees(a, x) && w.col.los(X - 2, g + 20, Z, X, g + 1.6, Z, 2); })!; expect(plats).toBeTruthy(); put(x, plats[0], w.col.ground(...plats, 0.3, 30).y, plats[1]); for (let i = 0; i < 20; i++) r.tick(); expect(ut.some((s) => s.A?.some((q) => q[0] === x.id))).toBe(false);
    a.inv[2] = mk('drone', 1); command(w, a, 'sel', [2]); const go = (o: Partial<Input>) => { a.q.push(input(a, { rt: w.t, ...o })); r.tick(); }; for (let i = 0; i < 12; i++) go({}); go({ b: B_FIRE }); expect(a.dr).toBeTruthy(); const d = w.dron.get(a.dr!)!; d.x = plats[0] - 2; d.z = plats[1]; d.y = x.mv.y + 20; ut.length = 0; for (let i = 0; i < 20; i++) go({ yaw: 0, pitch: -1.2, b: B_AIM | B_DRON }); const s = ut.at(-1)!; expect(s.me.dr?.id).toBe(d.id); expect(ut.some((q) => q.N?.some((n) => n[0] === d.id && n[6] & DF.varm))).toBe(true); expect(ut.some((q) => q.A?.some((n) => n[0] === x.id)), 'tjuven under drönaren syns').toBe(true); expect(ut.some((q) => q.A?.some((n) => n[0] === a.id && n[13] === 'dron')), 'andra ser att man flyger').toBe(true);
  });
  it('polisboten sköter en drönare själv: upp, runt huset, filmar och tillbaka i väskan', () => {
    const { w, c } = mkWorld(), { q, y, b } = hus(w, c); put(c, -200, w.col.height(-200, -200), -200); b.ev = 12; b.src = {}; const p = w.addPlayer(COP, 'Ek', null, true); const g = w.grid.spot(q.x + 58, q.z + 6, 14)!; put(p, g[0], w.col.ground(g[0], g[1], 0.3, 1e3).y + 0.05, g[1]); p.inv[10] = mk('drone', 1); const h = brain(w, p); h.start('spanar', 99, spanaFran(h, b.x, b.z, { bas: b, r: b.r + 6 })); let hogst = 0, narmast = 1e9;
    for (let i = 0; i < 30 * 150 && h.name === 'spanar'; i++) { w.step(); const d = [...w.dron.values()][0]; if (d) { hogst = Math.max(hogst, d.y - y); narmast = Math.min(narmast, Math.hypot(d.x - b.x, d.z - b.z)); } } expect(hogst).toBeGreaterThan(12); expect(narmast).toBeLessThan(b.r + 12); expect(b.src['drönare']).toBeGreaterThan(15); expect(p.dr).toBeFalsy(); expect(w.dron.size).toBe(0); expect(p.inv.some((s) => s?.k === 'drone'), 'drönaren är hemma igen').toBe(true);
  });
  it('den kriminella boten kan skjuta ner en drönare som hänger still', () => {
    const { w, c, p } = mkWorld(); const q = w.m.clearings[0]!; put(c, -200, w.col.height(-200, -200), -200); put(p, q.x + 40, w.col.height(q.x + 40, q.z), q.z); const k = w.addPlayer(CRIME, 'Zlatko', null, true); put(k, q.x, w.col.height(q.x, q.z) + 0.05, q.z); k.inv[1] = mk('pistol', 1, 15); k.inv[12] = mk('a9', 90); const d = starta(w, p); let ner = 0;
    for (let n = 0; n < 6 && !ner; n++) { const h = brain(w, k); h.start('prov', 99, skjutNer(h, d)); for (let i = 0; i < 30 * 12 && !ner; i++) { d.x = q.x + 9; d.y = k.mv.y + 11; d.z = q.z + 4; d.vx = d.vy = d.vz = 0; d.bat = 90; steg(w, p); if (!w.dron.has(d.id) || d.st >= 4) ner = i + 1; } } expect(ner, 'träffade aldrig').toBeGreaterThan(20);
  });
});
