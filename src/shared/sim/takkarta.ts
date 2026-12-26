/** Kartan som bottarna använder på stadens tak: var någon är, och snabbaste vägen mellan tak och gata.
 *  Förbindelserna kommer från takvag.ts. Här räknas de om till sekunder, så att en lina över gatan är billigare än att klättra ner och upp igen. */
import { dist2, segDist } from '../math.ts';
import type { Shape } from '../world/collide.ts';
import { takHojd } from '../world/tak.ts';
import type { Vag } from '../world/takvag.ts';
import type { World } from './world.ts';

/** t = taket (−1 = marken). v = förbindelsen man är mitt på, −1 = ingen. */
export interface Plats { t: number; v: number }
/** En ände av en förbindelse. Nummer 2·v är början (nere), 2·v + 1 är slutet (uppe). */
export interface Ande { v: number; t: number; x: number; y: number; z: number }
/** En förbindelse på en rutt. upp = från början till slutet. mitt = vi är redan på den. */
export interface Led { v: number; upp: boolean; mitt?: boolean }
export interface Fara { x: number; y: number; z: number; /** så nära är det farligt, och så många sekunder är det värt att slippa */ r: number; k: number }
interface Karta { ruta: [number, number, number, number][]; A: Ande[]; s: (Shape | undefined)[]; upp: number[]; ner: number[] }

const cache = new WeakMap<World, Karta>();
const langd = (P: readonly (readonly [number, number, number])[]): number => { let l = 0; for (let i = 1; i < P.length; i++) l += dist2(P[i - 1]![0], P[i - 1]![2], P[i]![0], P[i]![2]) + Math.abs(P[i]![1] - P[i - 1]![1]) * 0.4; return l; };
export const vagar = (w: World): Vag[] => w.m.tak.vagar;
export function karta(w: World): Karta {
  let k = cache.get(w); if (k) return k; const T = w.m.tak, A: Ande[] = [], s: (Shape | undefined)[] = [], upp: number[] = [], ner: number[] = [];
  T.vagar.forEach((v, i) => {
    A.push({ v: i, t: v.fran, x: v.a[0], y: v.a[1], z: v.a[2] }, { v: i, t: v.till, x: v.b[0], y: v.b[1], z: v.b[2] }); const h = v.b[1] - v.a[1], L = dist2(v.a[0], v.a[2], v.b[0], v.b[2]);
    s.push(v.k === 'stege' ? w.col.stegar.filter((q) => q.own <= 0 && Math.abs(q.y0 - v.a[1]) < 0.6 && dist2(q.x, q.z, v.a[0], v.a[2]) < 1.2)[0] : undefined);
    if (v.k === 'stege') { upp.push(h / 2.6 + 1.6); ner.push(h / 4.4 + 1.8); } else if (v.k === 'lina') { upp.push(L / 9.5 + 1.8); ner.push(Infinity); } else { const t = (v.via ? langd([...v.via, v.b]) : L) / 4.6 + 0.3; upp.push(t); ner.push(t); }
  });
  k = { ruta: T.tak.map((t) => { const c = Math.abs(t.c), n = Math.abs(t.n), x = t.hw * c + t.hd * n, z = t.hw * n + t.hd * c; return [t.x - x, t.x + x, t.z - z, t.z + z]; }), A, s, upp, ner }; cache.set(w, k); return k;
}
/** Marken under en punkt, eller golvet i bottenvåningen. */
const markY = (w: World, x: number, z: number): number => { const k = w.grid.idx(x, z); if (k < 0) return w.col.height(x, z); w.grid.cell(k); return w.grid.h[k]!; };

/** Var är den som har fötterna här? På ett tak, mitt på en förbindelse eller nere på marken. */
export function plats(w: World, x: number, y: number, z: number): Plats {
  if (y < markY(w, x, z) + 1.9) return { t: -1, v: -1 }; const K = karta(w); let t = -1, h = -1e9; K.ruta.forEach((r, i) => { if (x < r[0] || x > r[1] || z < r[2] || z > r[3]) return; const q = takHojd(w.m.tak.tak[i]!, x, z); if (q > h && y > q - 1.1 && y < q + 3.4) { h = q; t = i; } }); if (t >= 0) return { t, v: -1 };
  /* på en avsats eller i början av en bro hör man till taket bredvid */ let e = -1, ed = 2; K.A.forEach((q, i) => { if (Math.abs(q.y - y) > 0.7) return; const d = dist2(q.x, q.z, x, z); if (d < ed) { ed = d; e = i; } }); if (e >= 0) return { t: K.A[e]!.t, v: -1 };
  let v = -1, bd = 1.3; w.m.tak.vagar.forEach((q, i) => {
    if (q.k === 'lina') { const l = w.m.tak.linor[q.i - 1]!, p = segDist(x, z, l.ax, l.az, l.bx, l.bz); if (p.d < bd && y > Math.min(l.ay, l.by) - 5 && y < l.ay) { bd = p.d; v = i; } return; }
    const P = q.via ?? [q.a, q.b]; for (let j = 1; j < P.length; j++) { const a = P[j - 1]!, b = P[j]!, p = segDist(x, z, a[0], a[2], b[0], b[2]), yy = a[1] + (b[1] - a[1]) * p.t; if (q.k === 'stege' ? y < q.a[1] - 0.6 || y > q.b[1] + 0.6 : Math.abs(y - yy) > 1.2) continue; if (p.d < bd) { bd = p.d; v = i; } }
  }); if (v >= 0) return { t: w.m.tak.vagar[v]!.till, v }; ed = 4.5; K.A.forEach((q, i) => { if (Math.abs(q.y - y) > 1.2) return; const d = dist2(q.x, q.z, x, z); if (d < ed) { ed = d; e = i; } }); if (e >= 0) return { t: K.A[e]!.t, v: -1 };
  /* strax utanför takkanten: någon som hoppar, eller en gissning som hamnade lite fel */ ed = 1.8; K.ruta.forEach((r, i) => { const X = Math.min(r[1] - 0.05, Math.max(r[0] + 0.05, x)), Z = Math.min(r[3] - 0.05, Math.max(r[2] + 0.05, z)), d = dist2(X, Z, x, z); if (d >= ed) return; const q = takHojd(w.m.tak.tak[i]!, X, Z); if (y > q - 1.1 && y < q + 2.6) { ed = d; t = i; } }); return { t, v: -1 };
}
/** Är platsen ovanför gatan, på ett tak eller på väg upp? */
export const ovan = (p: Plats): boolean => p.t >= 0 || p.v >= 0;

/** Sekunder från en plats till alla ändar, och hur man kom dit. sett: 0 = gick, 1 = tog förbindelsen, 2 = var redan mitt på den. */
export interface Tider { d: Float64Array; fran: Int16Array; satt: Uint8Array }
const GA = 4.4, GATA = 4.8;
const gang = (t: number, x: number, z: number, X: number, Z: number): number => (t < 0 ? (dist2(x, z, X, Z) * 1.2) / GATA + 0.6 : dist2(x, z, X, Z) / GA + 0.1);
export function tider(w: World, S: Plats, x: number, z: number, fara: readonly Fara[] = [], stangd?: (v: number, upp: boolean) => boolean): Tider {
  const K = karta(w), n = K.A.length, d = new Float64Array(n).fill(1e9), fran = new Int16Array(n).fill(-1), satt = new Uint8Array(n), klar = new Uint8Array(n), risk = (e: Ande) => { let r = 0; for (const f of fara) { const q = Math.hypot(f.x - e.x, (f.y - e.y) * 0.7, f.z - e.z); if (q < f.r) r += ((f.r - q) / f.r) * f.k; } return r; };
  if (S.v >= 0) { const v = w.m.tak.vagar[S.v]!; for (const e of [S.v * 2, S.v * 2 + 1]) { if (v.k === 'lina' && !(e & 1)) continue; const q = K.A[e]!; d[e] = dist2(x, z, q.x, q.z) / GA + (v.k === 'trappa' ? 2 : 0) + risk(q); satt[e] = 2; } }
  else K.A.forEach((q, e) => { if (q.t === S.t) d[e] = gang(S.t, x, z, q.x, q.z) + risk(q); });
  for (let r = 0; r < n; r++) {
    let e = -1, b = 1e8; for (let i = 0; i < n; i++) if (!klar[i] && d[i]! < b) { b = d[i]!; e = i; } if (e < 0) break; klar[e] = 1; const q = K.A[e]!, upp = !(e & 1), o = e ^ 1, c = upp ? K.upp[q.v]! : K.ner[q.v]!;
    if (c < 1e8 && !stangd?.(q.v, upp)) { const g = b + c + risk(K.A[o]!); if (g < d[o]!) { d[o] = g; fran[o] = e; satt[o] = 1; } }
    for (let i = 0; i < n; i++) { if (klar[i] || K.A[i]!.t !== q.t || i === o) continue; const p = K.A[i]!, g = b + gang(q.t, q.x, q.z, p.x, p.z) + risk(p); if (g < d[i]!) { d[i] = g; fran[i] = e; satt[i] = 0; } }
  } return { d, fran, satt };
}
/** Lederna man tar för att komma till en ände. */
export function leder(T: Tider, e: number): Led[] { const o: Led[] = []; for (let i = e; i >= 0; i = T.fran[i]!) if (T.satt[i]) o.push({ v: i >> 1, upp: !!(i & 1), ...(T.satt[i] === 2 ? { mitt: true } : {}) }); return o.reverse(); }
/** Snabbaste vägen till ett tak, eller till marken (mal.t = −1; utan x och z duger vilken nedgång som helst). Tom lista = vi är redan där. null = det går inte. */
export function rutt(w: World, S: Plats, x: number, z: number, mal: { t: number; x?: number; z?: number }, fara: readonly Fara[] = [], stangd?: (v: number, upp: boolean) => boolean): Led[] | null {
  if (S.v < 0 && S.t === mal.t) return []; const K = karta(w), T = tider(w, S, x, z, fara, stangd); let o = -1, b = 1e8; K.A.forEach((q, e) => { if (q.t !== mal.t || T.d[e]! > 1e8 || !T.satt[e]) return; const c = T.d[e]! + (mal.x === undefined ? 0 : gang(mal.t, q.x, q.z, mal.x, mal.z!)); if (c < b) { b = c; o = e; } }); return o < 0 ? null : leder(T, o);
}
