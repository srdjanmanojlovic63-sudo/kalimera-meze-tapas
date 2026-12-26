/** Förråd: lägga till, ta bort, flytta, tillverka. */
import { ITEMS, RECIPES } from '../data/items.ts';
import { delarna, ihop } from '../data/delar.ts';
import '../data/build.ts';
import { BELT, INV, S_BAG, S_MASK, S_VEST, XTRA, type Actor, type Item, type Slot } from './types.ts';

export const mk = (k: string, n = 1, d?: number, m?: string): Item => { const o: Item = { k, n }; if (d !== undefined) o.d = d; if (m !== undefined) o.m = m; return o; };
const same = (a: Item, k: string, d?: number, m?: string) => a.k === k && a.m === m && (a.d ?? -1) === (d ?? -1);
export const stackOf = (k: string) => ITEMS[k]?.stack ?? 1;

/** Får föremålet ligga i den här platsen? */
export function fits(i: number, k: string, hasBag: boolean): boolean { if (i === S_VEST) return k === 'vest1' || k === 'vest2'; if (i === S_MASK) return k === 'mask'; if (i === S_BAG) return k === 'bag'; if (i >= XTRA) return hasBag && k !== 'bag'; return true; }
export const hasBag = (a: Actor) => a.inv[S_BAG]?.k === 'bag';

/** Lägger i en lista. Returnerar hur mycket som inte fick plats. */
export function addTo(s: Slot[], k: string, n: number, d?: number, m?: string, order?: number[]): number {
  const st = stackOf(k); const idx = order ?? s.map((_, i) => i);
  if (st > 1) for (const i of idx) { const q = s[i]; if (q && same(q, k, d, m) && q.n < st) { const t = Math.min(n, st - q.n); q.n += t; n -= t; if (!n) return 0; } }
  for (const i of idx) if (!s[i]) { const t = Math.min(n, st); s[i] = mk(k, t, d, m); n -= t; if (!n) return 0; }
  return n;
}
/** Hur mycket till får plats i en lista? */
export const rum = (s: Slot[], k: string, d?: number, m?: string): number => { const st = stackOf(k); let n = 0; for (const q of s) n += !q ? st : same(q, k, d, m) ? Math.max(0, st - q.n) : 0; return n; };
const MAIN_FIRST = [...Array.from({ length: 24 }, (_, i) => i + 6), ...Array.from({ length: 6 }, (_, i) => i)], BELT_FIRST = [...Array.from({ length: 6 }, (_, i) => i), ...Array.from({ length: 24 }, (_, i) => i + 6)];
const EXTRA = Array.from({ length: INV - XTRA }, (_, i) => i + XTRA);
const BELTY = new Set(['tool', 'gun', 'melee', 'med', 'throw']);
export function give(a: Actor, k: string, n = 1, d?: number, m?: string): number { const base = BELTY.has(ITEMS[k]?.cat ?? '') ? BELT_FIRST : MAIN_FIRST; return addTo(a.inv, k, n, d, m, hasBag(a) ? [...base, ...EXTRA] : base); }
export const count = (s: Slot[], k: string) => { let n = 0; for (const q of s) if (q && q.k === k) n += q.n; return n; };
export function take(s: Slot[], k: string, n: number): number { let left = n; for (let i = s.length - 1; i >= 0 && left > 0; i--) { const q = s[i]; if (!q || q.k !== k) continue; const t = Math.min(q.n, left); q.n -= t; left -= t; if (q.n <= 0) s[i] = null; } return n - left; }
export const canPay = (s: Slot[], c: Record<string, number>, mul = 1) => Object.entries(c).every(([k, n]) => count(s, k) >= n * mul);
export function pay(s: Slot[], c: Record<string, number>, mul = 1): boolean { if (!canPay(s, c, mul)) return false; for (const [k, n] of Object.entries(c)) take(s, k, n * mul); return true; }
export const held = (a: Actor): Slot => (a.sel >= 0 && a.sel < BELT ? a.inv[a.sel]! : null) ?? null;
export const heldK = (a: Actor): string => held(a)?.k ?? '';
/** Saken i handen med sina delar: "pistol#rdl". */
export const heldS = (a: Actor): string => { const q = held(a); return q ? ihop(q.k, q.m) : ''; };

/** Flyttar mellan två platser. n=0 betyder allt. */
export function moveSlot(A: Slot[], i: number, B: Slot[], j: number, n: number, okA: (i: number, k: string) => boolean, okB: (i: number, k: string) => boolean): boolean {
  const a = A[i]; if (!a || i < 0 || j < 0 || i >= A.length || j >= B.length || (A === B && i === j)) return false;
  if (!okB(j, a.k)) return false; const b = B[j]; const amt = n > 0 ? Math.min(n, a.n) : a.n;
  if (!b) { if (amt === a.n) { B[j] = a; A[i] = null; } else { a.n -= amt; B[j] = mk(a.k, amt, a.d, a.m); } return true; }
  if (same(b, a.k, a.d, a.m) && b.n < stackOf(a.k)) { const t = Math.min(amt, stackOf(a.k) - b.n); b.n += t; a.n -= t; if (a.n <= 0) A[i] = null; return true; }
  if (amt !== a.n || !okA(i, b.k)) return false; A[i] = b; B[j] = a; return true;
}
/** Snabbflytt: hela stapeln till ett annat förråd. */
export function quick(A: Slot[], i: number, B: Slot[], order?: number[]): boolean { const a = A[i]; if (!a) return false; const left = addTo(B, a.k, a.n, a.d, a.m, order); if (left === a.n) return false; if (left) a.n = left; else A[i] = null; return true; }

export const recipeFor = (k: string) => RECIPES.findIndex((r) => r.out === k);
export const nItems = (s: Slot[]) => s.reduce((n, q) => n + (q ? 1 : 0), 0);
/** Beslagsvärdet på en sak, med det som sitter på den. */
export const hotOf = (q: Item): number => { let v = (ITEMS[q.k]?.hot ?? 0) * q.n; if (q.m && ITEMS[q.k]?.cat === 'gun') for (const d of delarna(q.m)) v += ITEMS[d.k]?.hot ?? 0; return v; };
/** Sammanlagt beslagsvärde i kronor. */
export function hotValue(s: Slot[]): number { let v = 0; for (const q of s) if (q) v += hotOf(q); return v; }
export const heavy = (s: Slot[]) => { const g = count(s, 'gold'); return g ? Math.max(0.55, 0.9 - g * 0.05) : 1; };
