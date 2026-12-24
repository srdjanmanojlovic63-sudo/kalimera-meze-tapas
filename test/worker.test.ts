// Arbetstråden är spelvärlden när man spelar ensam. Allt som sidan skickar måste nå fram till den, inte bara rörelserna.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_LOOK } from '../src/shared/data/look.ts';
import { RECIPES } from '../src/shared/data/items.ts';
import { PROTO, type Snap, type ToClient, type ToServer } from '../src/shared/net/proto.ts';

type W = { postMessage(m: unknown): void; onmessage: ((e: { data: unknown }) => void) | null };
const got: ToClient[] = []; const w: W = { postMessage: (m) => { got.push(m as ToClient); }, onmessage: null }; const old = (globalThis as { self?: unknown }).self;
const send = (m: unknown): void => { w.onmessage!({ data: structuredClone(m) }); };
const until = async (f: () => boolean, ms = 4000): Promise<boolean> => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 20)); } return f(); };
/** hur mycket spelaren har av en sak enligt det senaste som världen har berättat */
const has = (k: string): number => { let v: Snap['inv']; for (const m of got) if (m.t === 's' && m.inv) v = m.inv; return (v ?? []).reduce((s: number, r) => s + (r && r[0] === k ? r[1] : 0), 0); };

describe('ensamläget', () => {
  beforeAll(async () => { Object.defineProperty(globalThis, 'self', { value: w, configurable: true, writable: true }); await import('../src/client/worker.ts'); send({ t: 'hello', v: PROTO, name: 'Test', look: DEFAULT_LOOK, team: 1, tok: 'x', opt: { mode: 'sandbox', bots: false } } as ToServer); await until(() => got.some((m) => m.t === 's' && !!m.inv)); }, 30000);
  afterAll(() => { send({ t: 'stop' }); Object.defineProperty(globalThis, 'self', { value: old, configurable: true, writable: true }); });
  it('startar en värld och berättar vad spelaren bär på', () => { expect(got.some((m) => m.t === 'welcome')).toBe(true); expect(has('rock')).toBe(1); });
  it('kommandon når fram till världen', async () => {
    const n = has('wood'); send({ t: 'debug', c: 'give', a: ['wood', 300] }); expect(await until(() => has('wood') === n + 300)).toBe(true);
    const i = RECIPES.findIndex((r) => r.wb === 0 && Object.keys(r.in).join() === 'wood'), R = RECIPES[i]!; expect(R).toBeTruthy(); const f = has(R.out); send({ t: 'c', c: 'craft', a: [i, 1] }); expect(await until(() => has(R.out) > f, 12000)).toBe(true); expect(has('wood')).toBeLessThan(n + 300);
  }, 25000);
});
