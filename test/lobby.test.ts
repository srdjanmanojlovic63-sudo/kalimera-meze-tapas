import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK } from '../src/shared/data/look.ts';
import { Hub, type Peer } from '../src/shared/net/lobby.ts';
import { PROTO, type Hello, type LobbyMsg, type ToClient } from '../src/shared/net/proto.ts';

const guest = (h: Hub) => { const got: ToClient[] = []; const p: Peer = h.connect({ send: (m) => got.push(JSON.parse(JSON.stringify(m)) as ToClient) }); return { p, got, lob: () => got.filter((m): m is LobbyMsg => m.t === 'lobby').at(-1), err: () => got.find((m) => m.t === 'err') }; };
const hello = (o: Partial<Hello> = {}): Hello => ({ t: 'hello', v: PROTO, name: 'Anna', look: DEFAULT_LOOK, team: 0, tok: 'tok-a', ...o });

describe('väntrum', () => {
  it('skapar rum, släpper in med kod och startar bara för värden', () => {
    const h = new Hub(), a = guest(h), b = guest(h); h.msg(a.p, hello({ opt: { mode: 'match', days: 1, target: 100, size: 2, bots: true } })); const code = a.lob()!.code; expect(code).toMatch(/^[A-Z2-9]{4}$/); expect(a.lob()!.host).toBe(true);
    h.msg(b.p, hello({ name: 'Bosse', tok: 'tok-b', room: code.toLowerCase(), team: 2 })); expect(b.lob()!.players.map((q) => q.team).sort()).toEqual([1, 2]); h.msg(b.p, { t: 'start' }); expect(h.rooms.get(code)!.room).toBeNull(); h.msg(b.p, { t: 'opt', opt: { bots: false } }); expect(h.rooms.get(code)!.opt.bots).toBe(true);
    h.msg(a.p, { t: 'start' }); for (let i = 0; i < 12; i++) h.tick(); for (const q of [a, b]) { expect(q.got.some((m) => m.t === 'welcome')).toBe(true); expect(q.got.filter((m) => m.t === 's').length).toBeGreaterThan(3); } expect(h.rooms.get(code)!.room!.w.players().length).toBe(4);
  });
  it('säger till när koden är fel och när rummet är fullt', () => {
    const h = new Hub(), a = guest(h); h.msg(a.p, hello({ room: 'XXXX' })); expect((a.err() as { txt: string }).txt).toContain('finns inte'); h.msg(a.p, hello()); const code = a.lob()!.code; for (const t of ['b', 'c', 'd']) h.msg(guest(h).p, hello({ tok: t, room: code })); const e = guest(h); h.msg(e.p, hello({ tok: 'e', room: code })); expect((e.err() as { txt: string }).txt).toContain('fullt'); const l = a.lob()!; expect(l.players.filter((q) => q.team === 1).length).toBe(2);
  });
  it('snabbspel hittar ett öppet rum, och den som tappar nätet kommer tillbaka', () => {
    const h = new Hub(), a = guest(h), b = guest(h); h.msg(a.p, hello({ room: '*' })); h.msg(b.p, hello({ room: '*', tok: 'b' })); expect(h.rooms.size).toBe(1); expect(h.list()[0]!.n).toBe(2); h.msg(a.p, { t: 'start' }); for (let i = 0; i < 6; i++) h.tick(); const L = [...h.rooms.values()][0]!, id = b.p.cl!.a.id; h.close(b.p); expect(L.room!.w.actors.get(id)!.bot).toBe(true); const b2 = guest(h); h.msg(b2.p, hello({ room: L.code, tok: 'b' })); expect(b2.p.cl!.a.id).toBe(id); expect(L.room!.w.actors.get(id)!.bot).toBe(false);
  });
  it('sparar fria rum och öppnar dem igen med samma kod', () => {
    const disk = new Map<string, { opt: never; data: unknown }>(); const mk = () => new Hub({ store: (c, opt, data) => disk.set(c, JSON.parse(JSON.stringify({ opt, data }))), load: (c) => disk.get(c) ?? null }); const h = mk(), a = guest(h); h.msg(a.p, hello({ opt: { mode: 'sandbox', days: 9, target: 300, size: 2, bots: false } })); h.msg(a.p, { t: 'start' }); for (let i = 0; i < 30; i++) h.tick(); const code = a.lob()!.code; h.saveAll(); const h2 = mk(), c = guest(h2); h2.msg(c.p, hello({ room: code })); expect(c.got.some((m) => m.t === 'welcome')).toBe(true); expect(h2.rooms.get(code)!.opt.mode).toBe('sandbox');
  });
  it('överlever skräpdata', () => { const h = new Hub(), a = guest(h); for (const m of [null, 1, 'x', {}, { t: 'hello' }, { t: 'c' }, { t: 'i', i: 5 }]) expect(() => h.msg(a.p, m as never)).not.toThrow(); h.msg(a.p, hello()); h.msg(a.p, { t: 'start' }); for (const m of [{ t: 'c', c: 5 }, { t: 'c', c: 'mv', a: [{}, 'x', null] }, { t: 'i', i: [[1, 'a', null, {}, [], NaN, 1, 2, 3], 5] }, { t: 'look', look: { face: 'x', tat: [{ z: 1e9 }] } }, { t: 'c', c: 'place', a: ['hopp', NaN, 1e300] }, { t: 'debug', c: 'give', a: ['gold', 99] }]) expect(() => { h.msg(a.p, m as never); h.tick(); }).not.toThrow(); });
});
