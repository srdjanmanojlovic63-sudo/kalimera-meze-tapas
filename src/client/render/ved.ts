/** Ved, stockar och huggkubbar: allt som är sågat eller kluvet. Stockar ligger längs z med mitten i origo. */
import type { Rng } from '../../shared/rng.ts';
import { mixc, shade, type Geo } from './geo.ts';
import { HP, TAU, yta } from './form.ts';

const BARK = 0x8a6a50, SPLINT = 0xe6c795, KARNA = 0xc0905a;
/** Sågad snittyta mot +z: splint, kärna, årsringar, bark i kanten och torksprickor. P = konturen motsols sett från +z. */
export function snitt(g: Geo, r: Rng, P: number[][], z: number, ringar = 5, c = SPLINT): void {
  const n = P.length; let mx = 0, my = 0; for (const p of P) { mx += p[0]! / n; my += p[1]! / n; } const cx = mx + r.range(-0.08, 0.08) * (P[0]![0]! - mx), cy = my + r.range(-0.08, 0.08) * (P[0]![0]! - mx), k = shade(mixc(c, KARNA, 0.75), r.range(0.94, 1.06));
  const ring = (q: number): number[] => P.map((p) => g.vert(cx + (p[0]! - cx) * q, cy + (p[1]! - cy) * q, z, 0, 0, 1, p[0]! * q, p[1]! * q)), band = (a: number, b: number, col: number) => { g.m({ c: col, l: 'flat', r: 0.92 }); const A = ring(a), B = ring(b); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(A[i]!, B[i]!, B[j]!); g.tri(A[i]!, B[j]!, A[j]!); } }, mitt = (q: number, col: number) => { g.m({ c: col, l: 'flat', r: 0.92 }); const o = g.vert(cx, cy, z, 0, 0, 1, 0, 0), A = ring(q); for (let i = 0; i < n; i++) g.tri(o, A[i]!, A[(i + 1) % n]!); };
  g.only(6, () => { band(0.93, 1, shade(BARK, 0.7)); band(0.6, 0.93, c); mitt(0.6, k); });
  g.only(1, () => {
    band(0.94, 1, shade(BARK, 0.62)); let q = 0.94; for (let i = 0; i < ringar; i++) { const w = 0.94 / (ringar + 0.6), m = q - w * 0.72, e = q - w, u = i / (ringar - 1 || 1); band(m, q, mixc(c, k, u < 0.4 ? 0 : Math.min(1, (u - 0.3) * 1.5))); band(e, m, shade(mixc(c, k, u), 0.82)); q = e; } mitt(q, shade(k, 0.72));
    g.m({ c: 0x5d3f28, l: 'flat', r: 1 }); for (let i = 0; i < 3; i++) { const p = P[Math.floor(r.range(0, n))]!, dx = p[0]! - cx, dy = p[1]! - cy, L = r.range(0.45, 0.9), w = 0.035; g.triP([cx + dx * 0.06, cy + dy * 0.06, z + 0.0015], [cx + dx * L + dy * w, cy + dy * L - dx * w, z + 0.0015], [cx + dx * L - dy * w, cy + dy * L + dx * w, z + 0.0015]); }
  });
}
/** Rundstock med bark, lätt oval och knölig, sågad i båda ändar. */
export function stock(g: Geo, r: Rng, R0: number, R1: number, L: number, o: { c?: number; seg?: number; ringar?: number; sno?: number } = {}): void {
  const n = o.seg ?? 14, f = r.range(0, 6), h = r.range(-0.012, 0.012) * L, bark = shade(o.c ?? BARK, r.range(0.86, 1.12)), pa = (a: number, t: number): number[] => { const k = (R0 + (R1 - R0) * t) * (1 + 0.035 * Math.sin(a * 2 + f) + 0.022 * Math.sin(a * 5 + t * 5 + f) + (t > 0.03 && t < 0.97 ? 0.03 * Math.sin(t * 19 + a * 3) : 0)); return [Math.cos(a) * k, Math.sin(a) * k + h * Math.sin(t * Math.PI), (t - 0.5) * L]; };
  g.m({ c: bark, l: 'bark', r: 1 }); yta(g, n, 5, (u, v) => pa(u * TAU, v), { wrap: true, ao: (u) => 0.62 + 0.38 * Math.max(0, 0.5 + 0.6 * Math.sin(u * TAU)) });
  const E = (t: number) => Array.from({ length: n }, (_, i) => pa((i / n) * TAU, t)); snitt(g, r, E(1), L / 2 + 0.002, o.ringar ?? 5); g.push().ry(Math.PI); snitt(g, r, E(0).map((p) => [-p[0]!, p[1]!]).reverse(), L / 2 + 0.002, o.ringar ?? 5); g.pop();
  g.only(1, () => { for (let i = 0; i < 2; i++) { const a = r.range(0.3, 2.8), t = r.range(0.2, 0.8), p = pa(a, t); g.push().t(p[0]!, p[1]!, p[2]!).rz(a - HP); g.m({ c: bark, l: 'bark', r: 1 }); g.cyl(R0 * 0.17, R0 * 0.13, R0 * 0.13, 7, { y: -0.012, cap: 'none' }); g.m({ c: KARNA, l: 'flat', r: 0.9 }); g.cyl(R0 * 0.13, R0 * 0.13, 0.003, 7, { y: R0 * 0.13 - 0.014, cap: 'top' }); g.pop(); } });
}
/** Vedträ längs z: barken på utsidan, ljus ved i snitt och klyvytor. Ibland en hel liten stam. kol = förkolnat. */
export function vedtra(g: Geo, r: Rng, R: number, L: number, kol = false): void {
  const hel = r.chance(0.25), v = hel ? TAU : r.range(1.5, 2.6), n = hel ? 10 : 6, B: number[][] = Array.from({ length: n + (hel ? 0 : 1) }, (_, i) => { const a = -v / 2 + (v * i) / n, q = R * r.range(0.93, 1.05); return [Math.sin(a) * q, Math.cos(a) * q]; }), lj = kol ? 0x2a2320 : mixc(0xcbb597, 0xb09069, r.next()), bk = kol ? 0x191614 : mixc(0x5d4634, 0x8a7868, r.next());
  const dy = hel ? 0 : -R * 0.42, P = (p: number[], z: number) => [p[0]!, p[1]! + dy, z], m = B.length; g.m({ c: bk, l: 'bark', r: 0.95, uv: 1.6 }); for (let i = 0; i < (hel ? m : m - 1); i++) { const a = B[i]!, b = B[(i + 1) % m]!; g.quad(P(b, L / 2), P(b, -L / 2), P(a, -L / 2), P(a, L / 2)); }
  g.m({ c: lj, l: 'grain', r: 0.9, uv: 1.4, uo: r.range(0, 5) }); if (!hel) { const o = [0, 0], a = B[0]!, b = B[m - 1]!; g.quad(P(a, L / 2), P(a, -L / 2), P(o, -L / 2), P(o, L / 2)); g.quad(P(o, L / 2), P(o, -L / 2), P(b, -L / 2), P(b, L / 2)); }
  for (const s of [1, -1]) { const c = hel ? [0, 0] : [0, R * 0.5]; g.m({ c: shade(lj, 1.06), l: 'grain', r: 0.92, uv: 2 }); const o = g.vert(c[0]!, c[1]! + dy, (s * L) / 2, 0, 0, s, 0, 0), I = B.map((p) => g.vert(p[0]!, p[1]! + dy, (s * L) / 2, 0, 0, s, p[0]!, p[1]!)); if (!hel) I.push(g.vert(0, dy, (s * L) / 2, 0, 0, s, 0, 0)); for (let i = 0; i < I.length; i++) { const a = I[i]!, b = I[(i + 1) % I.length]!; if (s > 0) g.tri(o, b, a); else g.tri(o, a, b); } }
  g.only(1, () => { g.m({ c: shade(lj, 0.74), r: 0.95 }); const q = L / 2 + 0.0012, N = hel ? 12 : 6; for (const k of [0.34, 0.62, 0.86]) for (let i = 0; i < N; i++) { const a = -v / 2 + (v * i) / N, b = -v / 2 + (v * (i + 1)) / N, p = (t: number, e: number) => [Math.sin(t) * R * e, Math.cos(t) * R * e + dy, q]; g.quad(p(b, k * 0.93), p(a, k * 0.93), p(a, k), p(b, k)); } });
}
