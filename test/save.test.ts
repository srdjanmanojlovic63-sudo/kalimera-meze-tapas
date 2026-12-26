/** Sparade världar från äldre versioner ska alltid gå att öppna och spela vidare i. */
import { describe, expect, it } from 'vitest';
import { DEPLOY, PIECE_ORDER } from '../src/shared/data/build.ts';
import { DEFAULT_LOOK } from '../src/shared/data/look.ts';
import { Rng } from '../src/shared/rng.ts';
import { PROTO, type ToClient } from '../src/shared/net/proto.ts';
import { saveWorld } from '../src/shared/net/save.ts';
import { Room } from '../src/shared/net/room.ts';
import { addDep, addPiece } from '../src/shared/sim/base.ts';
import { COP, CRIME } from '../src/shared/sim/types.ts';
import { World } from '../src/shared/sim/world.ts';

/** En värld med minst en av varje husdel och varje sak, och med växter, varor och bas. */
const full = (): Record<string, unknown> => {
  const w = new World({ seed: 3, mode: 'sandbox' } as never), c = w.addPlayer(CRIME, 'Tjuv', null, false); w.addPlayer(COP, 'Snut', null, false); const q = w.m.clearings[0]!, y = w.col.height(q.x, q.z) + 0.3;
  PIECE_ORDER.forEach((k, i) => addPiece(w, CRIME, k, q.x + (i % 5) * 3, y + 0.2, q.z + Math.floor(i / 5) * 3, 0, i % 5)); Object.keys(DEPLOY).filter((k) => DEPLOY[k]!.use !== 'tunnel').forEach((k, i) => { const d = addDep(w, CRIME, k, q.x + (i % 9) * 1.6, y + 0.2, q.z + Math.floor(i / 9) * 1.6, 0, c.id); if (d.s) d.s[0] = { k: 'wood', n: 20 }; if (d.pl) d.pl[0] = { g: 'GGYYHH', gr: 0.5, w: 0.5, hp: 1, x: false, f: 0 }; });
  const s = JSON.parse(JSON.stringify(saveWorld(w))) as Record<string, unknown>; /* sånt som hänger faller när det saknar vägg, så sakerna sparas först och basen efteråt */ for (let i = 0; i < 60; i++) w.step(); s.bases = JSON.parse(JSON.stringify(w.bases)); return s;
};
const opt = { mode: 'sandbox', size: 2, bots: true, solo: true, days: 3, target: 150, seed: 3 } as never;
const spela = (save: unknown): { room: Room; ut: ToClient[] } => { const ut: ToClient[] = [], room = new Room('T', opt, save), c = room.join({ send: (m) => ut.push(m) }, { t: 'hello', v: PROTO, name: 'Jag', look: DEFAULT_LOOK, team: CRIME, tok: 'jag' }); expect(typeof c, String(c)).toBe('object'); return { room, ut }; };
/** Alla tal i världen är riktiga tal. */
const hel = (o: unknown, vag = ''): void => { if (typeof o === 'number') expect(Number.isFinite(o), vag).toBe(true); else if (Array.isArray(o)) o.forEach((q, i) => hel(q, `${vag}[${i}]`)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) hel(v, `${vag}.${k}`); };

describe('gamla sparningar', () => {
  const S = full();
  it('en värld med allt i går att spara och öppna', () => { const { room } = spela(structuredClone(S)); expect((S.bases as unknown[]).length).toBe(1); expect(room.w.deps.size).toBeGreaterThan(50); expect(room.w.pieces.size).toBe(PIECE_ORDER.length); for (let i = 0; i < 90; i++) room.tick(); expect(room.w.bases.length).toBe(1); });
  it('fält som fattas eller är tomma fylls i', () => {
    for (let n = 0; n < 6; n++) {
      const r = new Rng(n + 1), s = structuredClone(S) as Record<string, Record<string, unknown>[]>;
      for (const l of ['pieces', 'deps', 'bases', 'vil', 'pl']) for (const o of s[l]!) for (const k of Object.keys(o)) { if (['id', 'k', 'x', 'y', 'z', 'yaw', 'team', 'inv'].includes(k)) continue; if (r.chance(0.3)) { if (r.chance(0.5)) delete o[k]; else o[k] = null; } }
      const { room } = spela(s); expect(room.w.deps.size).toBeGreaterThan(50); for (let i = 0; i < 90; i++) room.tick(); for (const d of room.w.deps.values()) hel({ ...d, txt: 0 }, d.k); for (const p of room.w.pieces.values()) hel(p, p.k); hel(room.w.bases, 'bas'); hel(room.w.villages, 'by');
    }
  });
  it('okända saker hoppas över och skräp startar en ny värld', () => {
    const s = structuredClone(S) as Record<string, unknown[]>; s.deps!.push({ id: 9999, k: 'finnsinte', x: 0, y: 0, z: 0 }, null as never); s.pieces!.push({ id: 9998, k: 'finnsinte' }); const { room } = spela(s); for (let i = 0; i < 30; i++) room.tick(); expect(room.w.deps.has(9999)).toBe(false);
    for (const x of [{ v: 1, pieces: 'nej' }, { v: 2 }, 'text', { v: 1, pieces: [], deps: 7, vil: 3, bases: null, pl: {} }]) { const { room: q, ut } = spela(x); for (let i = 0; i < 10; i++) q.tick(); expect(ut.some((m) => m.t === 's')).toBe(true); expect(q.w.players(CRIME).length).toBe(2); }
  });
});
