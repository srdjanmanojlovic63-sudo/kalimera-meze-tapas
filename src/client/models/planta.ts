/** Cannabisplantor, toppar och torkande grenar. Bladen är tandade småblad (lagret blad), topparna är uppbyggda av små droppformade fjäll i spiral. */
import * as THREE from 'three';
import { Rng } from '../../shared/rng.ts';
import { FL_WIND, Geo, mixc, shade } from '../render/geo.ts';

const TAU = Math.PI * 2, GOLD = 2.39996;
type V = [number, number, number];
const add = (a: V, b: V, k: number): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => { const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix2 = (a: V, b: V, x: number, y: number): V => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
/** En riktning vinkelrät mot d som pekar så mycket uppåt som möjligt. */
const upp = (d: V): V => { const u: V = Math.abs(d[1]) > 0.96 ? [1, 0, 0] : [0, 1, 0], k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; return norm(add(u, d, -k)); };

/** Ett småblad från P längs D med ovansidan mot U. curl böjer spetsen nedåt (radianer), fold viker upp kanterna. */
export function finger(g: Geo, P: V, D: V, U: V, len: number, w: number, curl: number, fold: number, c: number, n = 3, ao0 = 0.55, both = false): void {
  const T = n > 2 ? [0, 0.34, 0.7, 1] : [0, 0.48, 1], W = n > 2 ? [0.2, 1, 0.74, 0.05] : [0.22, 1, 0.05], cf = Math.cos(fold), sf = Math.sin(fold), ca = g.ca; let p = P, d = D, u = U; const R: number[][] = [];
  g.m({ c, l: 'blad', r: 0.62 });
  for (let i = 0; i < T.length; i++) {
    if (i) { const a = (curl * (T[i]! - T[i - 1]!)) * 1.0, k = Math.cos(a), s = Math.sin(a), dn = mix2(d, u, k, -s); u = mix2(u, d, k, s); d = dn; p = add(p, d, len * (T[i]! - T[i - 1]!)); }
    const x = cross(u, d), q = w * W[i]!, t = T[i]!; g.ca = Math.round(ca * Math.min(1, ao0 + (1 - ao0) * t * 1.8)); const nl = mix2(u, x, cf, sf), nr = mix2(u, x, cf, -sf), a = add(add(p, x, -q * cf), u, q * sf), b = add(add(p, x, q * cf), u, q * sf);
    R.push([g.vert(...a, ...nl, 0, t), g.vert(...p, ...nl, 0.5, t), g.vert(...p, ...nr, 0.5, t), g.vert(...b, ...nr, 1, t)]);
    if (both) R[i]!.push(g.vert(...a, -nl[0], -nl[1], -nl[2], 0, t), g.vert(...p, -nl[0], -nl[1], -nl[2], 0.5, t), g.vert(...p, -nr[0], -nr[1], -nr[2], 0.5, t), g.vert(...b, -nr[0], -nr[1], -nr[2], 1, t));
  }
  for (let i = 1; i < R.length; i++) { const A = R[i - 1]!, B = R[i]!; for (const k of [0, 2]) { g.tri(A[k]!, A[k + 1]!, B[k + 1]!); g.tri(A[k]!, B[k + 1]!, B[k]!); if (both) { g.tri(A[k + 4]!, B[k + 5]!, A[k + 5]!); g.tri(A[k + 4]!, B[k + 4]!, B[k + 5]!); } } } g.ca = ca;
}
const F7 = [[0, 1], [0.46, 0.93], [-0.46, 0.93], [0.95, 0.74], [-0.95, 0.74], [1.66, 0.42], [-1.66, 0.42]], F5 = [[0, 1], [0.58, 0.86], [-0.58, 0.86], [1.25, 0.55], [-1.25, 0.55]], F3 = [[0, 1], [0.7, 0.72], [-0.7, 0.72]];
/** Handflikigt blad med fästet i P. */
export function blad(g: Geo, r: Rng, P: V, D: V, U: V, L: number, c: number, nf = 7, curl = 0.7, both = false): void {
  const x = cross(U, D); for (const [a, k] of (nf > 5 ? F7 : nf > 3 ? F5 : F3) as [number, number][]) { const q = a + r.range(-0.06, 0.06), d = mix2(D, x, Math.cos(q), Math.sin(q)), l = L * k; finger(g, P, d, U, l, l * 0.125 + L * 0.012, curl * r.range(0.75, 1.25) * (0.7 + 0.5 * Math.abs(a)), 0.36, shade(c, (1.06 - 0.12 * Math.abs(a)) * r.range(0.95, 1.05)), L > 0.09 && nf > 3 ? 3 : 2, 0.55, both); }
}
/** Droppformat fjäll: en halv skida från P längs D med utsidan mot O. Insidan syns aldrig, så den finns inte. */
function fjall(g: Geo, P: V, D: V, O: V, s: number, c0: number, c1: number, c2: number, cols: number): void {
  const k = O[0] * D[0] + O[1] * D[1] + O[2] * D[2], X = norm(add(O, D, -k)), Y = cross(D, X), ca = g.ca, W = cols - 1, F = cols > 3 ? 1.95 : 1.65; let L: number[] = []; g.m({ c: c0, r: 0.72 });
  const rad = (r: number, y: number, ny: number, c: number, ao: number): number[] => { g.cr = (c >> 16) & 255; g.cg = (c >> 8) & 255; g.cb = c & 255; g.ca = Math.round(ca * ao); const R: number[] = []; for (let i = 0; i < cols; i++) { const a = (i / W - 0.5) * 2 * F, q = mix2(X, Y, Math.cos(a), Math.sin(a)); R.push(g.vert(...add(add(P, q, s * r), D, s * y), ...norm(mix2(q, D, 1, ny)), 0, 0)); } return R; };
  const band = (R: number[]) => { for (let i = 0; i < W; i++) { g.tri(L[i]!, L[i + 1]!, R[i + 1]!); g.tri(L[i]!, R[i + 1]!, R[i]!); } L = R; };
  L = rad(0.5, -0.25, -0.5, c0, 0.4); band(rad(1, 0.42, 0.05, mixc(c0, c1, 0.7), 0.85)); band(rad(0.8, 1.15, 0.45, c1, 1)); g.cr = (c2 >> 16) & 255; g.cg = (c2 >> 8) & 255; g.cb = c2 & 255; const t = g.vert(...add(P, D, s * 2.15), ...norm(mix2(X, D, 0.5, 1)), 0, 0); for (let i = 0; i < W; i++) g.tri(L[i]!, L[i + 1]!, t); g.ca = ca;
}
export interface ColaO { /** antal fjäll */ n: number; /** fjällens storlek mot radien */ s?: number; /** 0 = nyutslagen med vita strån, 1 = mogen med orange */ ripe: number; c: number; leaf: number; knut?: number; both?: boolean; torr?: boolean; cols?: number; blad?: number }
/** En blomtopp från P längs A, höjd H och radie R. */
export function cola(g: Geo, r: Rng, P: V, A: V, H: number, R: number, o: ColaO): void {
  const X = upp(A), Y = cross(A, X), kn = o.knut ?? 3, ut = (a: number) => mix2(X, Y, Math.cos(a), Math.sin(a)), env = (t: number) => R * Math.pow(1 - t * 0.95, 0.5) * (0.6 + 0.4 * Math.min(1, t * 6)) * (1 + 0.13 * Math.cos(t * TAU * kn)), fas = r.range(0, TAU), buckla = (a: number, t: number) => 1 + 0.16 * Math.sin(a * 2 + t * 8 + fas) + 0.07 * Math.sin(a * 3 - t * 13), frost = o.torr ? 0xd8cc98 : 0xf2f6e0, tip = mixc(o.c, frost, 0.12 + 0.1 * o.ripe), topp = mixc(o.c, frost, 0.34 + 0.2 * o.ripe), bas = mixc(o.c, 0x1c3014, 0.42), S = o.s ?? 0.42, cols = o.cols ?? 3;
  const karna = (k: number, c: number, seg: number) => { g.m({ c, r: 0.95 }); g.push(); const Z = cross(X, A), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...A), new THREE.Vector3(...Z)); M.setPosition(...P); g.M.multiply(M); g.t(0, 0, 0); g.lathe([[R * 0.3 * k, -H * 0.02], ...[0.06, 0.3, 0.62].map((t) => [env(t) * k, H * t] as [number, number]), [0.001, H * 1.0]], seg); g.pop(); };
  g.only(1, () => {
    karna(0.7, bas, 6);
    for (let i = 0; i < o.n; i++) { const t = Math.min(0.99, Math.max(0, Math.pow((i + 0.4) / o.n, 1.06) + r.range(-0.012, 0.012))), a = i * GOLD + r.range(-0.2, 0.2), q = ut(a), e = env(t) * buckla(a, t), s = R * S * (1 - 0.34 * t) * r.range(0.8, 1.2), d = norm(mix2(q, A, 0.85 - 0.6 * t, 0.8 + 0.5 * t)), k = r.range(0.9, 1.1); fjall(g, add(add(P, A, H * t * 0.93), q, e * 0.66), d, q, s, bas, shade(tip, k), shade(topp, k), cols); }
    for (let i = 0; i < 3; i++) { const q = ut(i * 2.094 + 0.3); fjall(g, add(add(P, A, H * 0.9), q, R * 0.06), norm(mix2(A, q, 1, 0.14)), q, R * S * 0.6, bas, tip, topp, cols); }
    const hc = o.ripe > 0.5 ? (o.torr ? 0xc87430 : 0xff9a34) : 0xfdf8e8, m = Math.round(o.n * (0.9 + 0.5 * (1 - o.ripe))); for (let i = 0; i < m; i++) { const t = r.range(0.04, 1), q = ut(r.range(0, TAU)), e = env(t), p0 = add(add(P, A, H * t * 0.93), q, e * 0.98), d = norm(mix2(q, A, 1, r.range(0.2, 1.6))), l = R * r.range(0.4, 0.75), s = norm(cross(d, A)), w = Math.min(0.0026, R * 0.07), k = r.range(-0.5, 0.5), nn = norm(mix2(q, A, 1, 0.6)); g.m({ c: shade(hc, r.range(0.88, 1.12)), r: 0.7, f: FL_WIND }); const v0 = g.vert(...add(p0, s, -w), ...nn, 0, 0), v1 = g.vert(...add(p0, s, w), ...nn, 0, 0), v2 = g.vert(...add(add(p0, d, l * 0.6), s, l * k * 0.3 + w * 0.7), ...nn, 0, 0), v3 = g.vert(...add(add(p0, d, l), s, l * k), ...nn, 0, 0); g.tri(v0, v1, v2); g.tri(v0, v2, v3); if (o.both) { g.tri(v0, v2, v1); g.tri(v0, v3, v2); } }
    const b = o.blad ?? Math.round(o.n / 8); for (let i = 0; i < b; i++) { const t = 0.05 + (0.8 * (i + r.next() * 0.5)) / b, q = ut(i * GOLD + 1), e = env(t), d = norm(mix2(q, A, 1, 0.7 + t)), l = R * r.range(1.3, 2.1) * (1 - 0.35 * t) + 0.014; finger(g, add(add(P, A, H * t * 0.93), q, e * 0.5), d, upp(d), l + e * 0.4, l * 0.18, o.torr ? -1.6 : 0.8, 0.5, shade(mixc(o.leaf, o.c, 0.3), r.range(0.95, 1.15)), 2, 0.5, o.both); }
  });
  g.only(6, () => { karna(1.12, mixc(o.c, tip, 0.5), 6); });
}

const LEAF = [0x5aa844, 0x3f9868, 0x82ac40, 0x5a8a66], BUD = [0x74a83e, 0x4f9a66, 0xb0b03c, 0x8a56b4];
const cache = new Map<string, THREE.BufferGeometry[]>();
export const PLANT_ST = 7;
export const plantStage = (gr: number): number => (gr >= 1 ? 6 : gr > 0.8 ? 5 : gr > 0.62 ? 4 : gr > 0.42 ? 3 : gr > 0.22 ? 2 : gr > 0.07 ? 1 : 0);
/** Steg 0–6: grodd, planta, tillväxt, buske, blomstart, blom, mogen. strain ger färg. Tre detaljnivåer. */
export function plantLv(st: number, strain: number): THREE.BufferGeometry[] {
  const key = `${st}|${strain}`, hit = cache.get(key); if (hit) return hit; const g = new Geo(), r = new Rng(400 + strain * 17); g.lod = true; const leaf = LEAF[strain]!, bc = BUD[strain]!, H = [0.05, 0.17, 0.35, 0.57, 0.73, 0.86, 0.96][st]!, sr = [0.003, 0.004, 0.007, 0.010, 0.012, 0.014, 0.015][st]!, stc = 0x8aa858;
  g.m({ c: stc, r: 0.75 }); const S: V[] = [0, 0.3, 0.62, 1].map((t, i) => [i === 1 ? 0.008 : i === 2 ? -0.006 : 0, H * t, i === 1 ? 0.005 : 0]); g.tube(S, sr, 6, false, sr * 0.4);
  const bladP = (P: V, az: number, el: number, L: number, c: number, nf: number, stj: number) => { const d: V = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], b = add(P, norm([d[0], d[1] + 0.35, d[2]]), stj); g.m({ c: mixc(stc, leaf, 0.3), r: 0.75 }); if (stj > 0.012) g.only(3, () => { g.tube([P, add(add(P, d, stj * 0.5), [0, 1, 0], stj * 0.12), b], Math.min(0.0032, sr * 0.45), 4, false, 0.0016); }); const D = norm([d[0], d[1] - 0.12, d[2]]); g.only(3, () => { blad(g, r, b, D, upp(D), L, c, nf); }); g.only(4, () => { finger(g, b, D, upp(D), L * 0.85, L * 0.3, 0.6, 0.3, c, 2); }); };
  if (st === 0) { for (const s of [0, 1]) { const a = s * Math.PI + 0.4, d: V = [Math.sin(a), 0.35, Math.cos(a)]; finger(g, [0, H, 0], norm(d), upp(norm(d)), 0.03, 0.011, 0.5, 0.3, 0x9ad06a, 2); bladP([0, H, 0], a + 1.57, 0.5, 0.042, 0x86c45a, 3, 0.006); } }
  else {
    const nodes = [0, 3, 5, 6, 7, 7, 7][st]!, blom = st >= 4, L0 = [0, 0.105, 0.155, 0.19, 0.195, 0.195, 0.19][st]!, B0 = [0, 0, 0.05, 0.13, 0.17, 0.19, 0.2][st]!, ripe = st === 6 ? 1 : 0, top = blom ? [0.16, 0.25, 0.33][st - 4]! : 0;
    for (let i = 0; i < nodes; i++) {
      const t = (i + 0.35) / nodes, y = (H - top * 0.92) * (0.16 + 0.84 * t), a0 = i * 1.571 + r.range(-0.22, 0.22), form = i === 0 ? 0.8 : 1.12 - 0.62 * t, br = B0 * form, L = L0 * (1.12 - 0.42 * t) * r.range(0.92, 1.08);
      for (const s of [0, Math.PI]) {
        const a = a0 + s, o: V = [Math.sin(a), 0, Math.cos(a)], P0: V = [0, y, 0], E: V = [o[0] * br, y + br * 0.62, o[2] * br];
        if (br > 0.02) { g.m({ c: stc, r: 0.75 }); g.tube([P0, [o[0] * br * 0.6, y + br * 0.2, o[2] * br * 0.6], E], sr * 0.5, 5, false, sr * 0.3); }
        const gul = st === 6 && i < 3 ? mixc(leaf, strain === 3 ? 0x8a4a8a : 0xd8b84a, 0.38) : leaf, c = shade(gul, 0.86 + 0.2 * t); if (!(st === 6 && (i * 2 + (s ? 1 : 0)) % 7 === 2)) bladP(P0, a + (s ? 0.42 : -0.42), 0.28 + 0.45 * t, L, c, st > 1 ? 7 : 5, L * 0.55 + br * 0.55);
        if (st >= 2) { const lt = shade(leaf, 1.1); for (const [q, e, k] of blom ? [[0.9, 0.35, 0.55], [-1.1, 0.25, 0.5]] : [[0, 0.75, 0.72], [1.7, 0.6, 0.6], [-1.7, 0.6, 0.6]]) bladP(blom ? [E[0] * 0.8, E[1] - br * 0.1, E[2] * 0.8] : E, a + q!, e!, L * k!, lt, 5, L * 0.12); }
        if (blom) { const k = [0.42, 0.72, 1][st - 4]! * (1 - 0.3 * t) * (i === 0 ? 0.8 : 1); cola(g, r, E, norm([o[0] * 0.28, 1, o[2] * 0.28]), 0.19 * k + 0.02, 0.036 * k + 0.008, { n: Math.round(12 + 26 * k), s: 0.46, ripe, c: shade(bc, 0.92 + 0.1 * t), leaf, knut: 2, blad: 5 }); }
      }
    }
    if (blom) { const k = [0.55, 0.82, 1][st - 4]!; cola(g, r, [0, H - top, 0], [0, 1, 0], top, 0.052 * k + 0.004, { n: Math.round(26 + 70 * k), s: 0.36, cols: 4, ripe, c: bc, leaf, knut: 4, blad: 8 }); } else for (let i = 0; i < 4; i++) bladP([0, H, 0], i * 1.571 + 0.4, 0.85, L0 * 0.62, shade(leaf, 1.2), 5, 0.008);
  }
  const b = g.levels(); for (const q of b) q.computeBoundingSphere(); cache.set(key, b); return b;
}
/** En gren som torkar upp och ner. Snöret sitter i y = 0. */
export function grenLv(v: number): THREE.BufferGeometry[] {
  const key = `gren${v}`, hit = cache.get(key); if (hit) return hit; const g = new Geo(), r = new Rng(91 + v * 7); g.lod = true; const bc = [0x93a84e, 0x7f9a58, 0xa89a52][v % 3]!, leaf = 0x6f7f42;
  g.m({ c: 0xd8c49a, l: 'knit', r: 0.9 }); g.tube([[0, 0.012, 0], [0.006, 0, 0.004], [0, -0.045, 0]], 0.0035, 5); g.tube(Array.from({ length: 9 }, (_, i) => [Math.sin(i * 1.6) * 0.009, -0.045 - i * 0.0014, Math.cos(i * 1.6) * 0.009]), 0.003, 4);
  g.m({ c: 0x8f8a52, l: 'grain', r: 0.9 }); g.tube([[0, -0.03, 0], [0.004, -0.12, 0.003], [0, -0.22, 0]], 0.0062, 6, false, 0.004);
  const N: [number, number, number, number][] = [[-0.085, 0.4, 0.1, 0.021], [-0.125, 2.5, 0.12, 0.024], [-0.165, 4.6, 0.11, 0.022]]; for (const [y, a, l, R] of N) { const o: V = [Math.sin(a), 0, Math.cos(a)], E: V = [o[0] * 0.034, y - 0.035, o[2] * 0.034]; g.m({ c: 0x8f8a52, l: 'grain', r: 0.9 }); g.tube([[0, y, 0], [o[0] * 0.022, y - 0.01, o[2] * 0.022], E], 0.0036, 5, false, 0.0028); cola(g, r, E, norm([o[0] * 0.2, -1, o[2] * 0.2]), l, R, { n: 24, s: 0.52, ripe: 1, c: shade(bc, r.range(0.94, 1.06)), leaf, knut: 2, torr: true, blad: 3 }); }
  cola(g, r, [0, -0.205, 0], [0, -1, 0], 0.21, 0.034, { n: 48, s: 0.46, ripe: 1, c: bc, leaf, knut: 3, torr: true, blad: 6 });
  g.only(3, () => { for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.5, d = norm([Math.sin(a), -0.9, Math.cos(a)]); blad(g, r, [Math.sin(a) * 0.008, -0.07 - i * 0.028, Math.cos(a) * 0.008], d, upp(d), 0.062, shade(leaf, r.range(0.85, 1.1)), 5, -1.9); } });
  const b = g.levels(); for (const q of b) q.computeBoundingSphere(); cache.set(key, b); return b;
}
