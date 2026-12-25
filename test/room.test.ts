import { describe, expect, it } from 'vitest';
import { Room, type Conn } from '../src/shared/net/room.ts';
import { PROTO, type Snap, type ToClient } from '../src/shared/net/proto.ts';
import { DEFAULT_LOOK } from '../src/shared/data/look.ts';
import { saveWorld } from '../src/shared/net/save.ts';
import { addDep, addPiece } from '../src/shared/sim/base.ts';

const mk = () => { const got: ToClient[] = []; const conn: Conn & { got: ToClient[] } = { got, send(m) { got.push(JSON.parse(JSON.stringify(m)) as ToClient); } }; return conn; };
const hello = (tok: string, team: 0 | 1 | 2, name = 'Test') => ({ t: 'hello' as const, v: PROTO, name, look: DEFAULT_LOOK, team, tok });
const snaps = (c: { got: ToClient[] }) => c.got.filter((m) => m.t === 's') as Snap[];

describe('spelrum', () => {
  it('släpper in spelare, fyller med bottar och skickar rimligt stora paket', () => {
    const r = new Room('TEST', { mode: 'match', days: 3, target: 300, size: 2, bots: true, seed: 3 }); expect(r.w.players().length).toBe(4);
    const c = mk(); const cl = r.join(c, hello('a', 1)); if (typeof cl === 'string') throw new Error(cl); expect(r.w.players().length).toBe(4);
    for (let i = 0; i < 300; i++) { r.msg(cl, { t: 'i', i: [[i + 1, 0, 1, 0, 0, 0, 0, 0, r.w.t]] }); r.tick(); }
    const s = snaps(c); expect(s.length).toBe(150); expect(s[s.length - 1]!.me.s).toBeGreaterThan(290); expect(s[0]!.d!.some((d) => d[0] === 'A' && d[1] === cl.a.id)).toBe(true);
    expect(JSON.stringify(s.slice(75)).length / 75).toBeLessThan(6000);
  });
  it('visar inte fiender genom väggar', () => {
    const r = new Room('T2', { mode: 'match', days: 3, target: 300, size: 1, bots: false, seed: 3 }); const a = mk(), b = mk(); const A = r.join(a, hello('a', 1, 'Tjuv')), B = r.join(b, hello('b', 2, 'Polis')); if (typeof A === 'string' || typeof B === 'string') throw new Error('nej');
    for (let i = 0; i < 40; i++) r.tick(); expect(snaps(a).some((s) => s.A?.some((q) => q[0] === B.a.id))).toBe(false);
  });
  it('återansluter till samma gestalt och låter en bot ta över emellan', () => {
    const r = new Room('T3', { mode: 'match', days: 3, target: 300, size: 2, bots: true, seed: 5 }); const A = r.join(mk(), hello('tok', 2)); if (typeof A === 'string') throw new Error('nej'); const id = A.a.id; r.leave(A); expect(r.w.actors.get(id)!.bot).toBe(true); const B = r.join(mk(), hello('tok', 2)); if (typeof B === 'string') throw new Error('nej'); expect(B.a.id).toBe(id); expect(B.a.bot).toBe(false);
  });
  it('alla som ser vapenväggen ser vad som hänger där, men inte vad som ligger i lådan', () => {
    const r = new Room('T6', { mode: 'match', days: 3, target: 300, size: 1, bots: false, seed: 3 }), a = mk(), b = mk(), A = r.join(a, hello('a', 1, 'Tjuv')), B = r.join(b, hello('b', 2, 'Polis')); if (typeof A === 'string' || typeof B === 'string') throw new Error('nej'); const w = r.w, y = w.col.height(-60, -40) + 0.5;
    addPiece(w, 1, 'fsq', -60, y, -40, 0, 2); addPiece(w, 1, 'wall', -60, y, -41.5, Math.PI, 2); const v = addDep(w, 1, 'vapen', -60, y + 1.6, -41.33, 0, A.a.id), l = addDep(w, 1, 'box1', -60.8, y, -40, 0, A.a.id); v.s![1] = { k: 'rifle', n: 1, d: 30 }; l.s![0] = { k: 'weed', n: 12 }; for (const p of [A.a, B.a]) { p.mv.x = -60; p.mv.z = -36; p.mv.y = w.col.height(-60, -36) + 0.02; } for (let i = 0; i < 40; i++) r.tick();
    for (const c of [a, b]) { const rad = (id: number) => snaps(c).flatMap((s) => s.d ?? []).filter((d) => d[0] === 'D' && d[1] === id).at(-1)?.[2] as { sk?: string[] } | undefined; expect(rad(v.id)?.sk).toEqual(['', 'rifle', '', '', '', '']); expect(rad(l.id)).toBeTruthy(); expect(JSON.stringify(rad(l.id))).not.toContain('weed'); }
  });
  it('sparar och läser in ett hus med innehåll', () => {
    const o = { mode: 'sandbox' as const, days: 99, target: 9999, size: 1, bots: false, seed: 5, solo: true }; const r = new Room('T4', o); const A = r.join(mk(), hello('me', 1)); if (typeof A === 'string') throw new Error('nej'); const w = r.w;
    addPiece(w, 1, 'fsq', -60, 6, -40, 0, 2); const d = addDep(w, 1, 'box2', -60, 6, -40, 0, A.a.id); d.s![0] = { k: 'weed', n: 12 }; w.coins = 1.5;
    const save = JSON.parse(JSON.stringify(saveWorld(w))) as unknown; const q = new Room('T5', o, save); expect(q.w.pieces.size).toBe(1); expect([...q.w.deps.values()][0]!.s![0]).toEqual({ k: 'weed', n: 12 }); expect(q.w.coins).toBe(1.5); expect(q.w.players(1)[0]!.key).toBe('me'); expect(q.w.id()).toBeGreaterThan(d.id);
  });
});
