/** Rörposten i 3D: glasrör där kapslar blåses mellan maskinerna. Vägen räknas ut så att rören följer taket och går vinkelrätt mot väggarna, utan att skära varandra eller lamporna. */
import * as THREE from 'three';
import { DEPLOY, FLOOR_T } from '../../shared/data/build.ts';
import { ROR, rorVad } from '../../shared/data/ror.ts';
import type { DepInfo, PieceInfo } from '../../shared/net/proto.ts';
import { pumpKraft } from '../../shared/sim/ror.ts';
import { F_MOVE, type CollisionWorld } from '../../shared/world/collide.ts';
import { damp } from '../../shared/math.ts';
import { itemGeo } from '../models/items.ts';
import { ORANGE } from '../models/hem_ror.ts';
import { HP, TAU } from './form.ts';
import { Geo } from './geo.ts';
import { husrum, len, pa, runda, type V } from './kablar.ts';

/** Rörets radie, avståndet mellan två rör under varandra, böjens radie och kapslarnas fart (m/s). */
export const R = 0.062; const STEG = 0.17, BOJ = 0.17, FART = 2.7, MELLAN = 0.62;
/** Var rören sitter på varje sak, i sakens egna mått. ner = hur högt ett rör som kommer underifrån når. plat = öppen ställning, så att röret får en fästplåt. */
interface Port { in: V[]; ut: V[]; ner: number; plat?: boolean }
const bada = (P: V[], ner = 0): Port => ({ in: P, ut: [...P].reverse(), ner });
const PORT: Record<string, Port> = {
  dryer: { in: [[-0.5, 1.8, 0], [-0.26, 1.8, 0], [-0.02, 1.8, 0]], ut: [[0.5, 1.8, 0], [0.26, 1.8, 0]], ner: 0.21, plat: true }, packer: { in: [[-0.15, 0.858, -0.23], [-0.15, 0.858, 0], [-0.15, 0.858, 0.22]], ut: [[0.035, 0.858, -0.23], [0.035, 0.858, 0], [0.035, 0.858, 0.22]], ner: 0.82 },
  still: { in: [[-0.42, 1.06, -0.12], [-0.08, 1.06, -0.16], [-0.42, 1.06, 0.12]], ut: [[0.47, 0.965, -0.07], [0.47, 0.965, 0.1]], ner: 0.42 }, rig: { in: [[-0.3, 0.876, -0.11], [0.3, 0.876, -0.11], [0, 0.876, -0.11]], ut: [], ner: 0.07, plat: true }, gen: { in: [[0.2, 0.735, 0], [-0.22, 0.735, 0]], ut: [], ner: 0.3 },
  trap: { in: [[0, 0.745, -0.16], [0, 0.745, 0.04]], ut: [], ner: 0.4 }, kamin: { in: [[0.3, 0.6, 0], [0.3, 0.6, 0.17]], ut: [], ner: 0.05 }, cupboard: { in: [[0.02, 1.868, -0.1], [0.02, 1.868, 0.12], [-0.24, 1.868, 0.16], [0.28, 1.868, 0.16]], ut: [], ner: 0 }, lastare: { in: [[0, 2.1, 0], [0.13, 2.04, 0.1], [-0.13, 2.04, 0.1], [0, 2.04, -0.16]], ut: [], ner: 0 },
  saljlucka: { in: [[-0.45, 1.272, -0.218], [-0.22, 1.272, -0.218]], ut: [[0.45, 1.272, -0.218], [0.22, 1.272, -0.218]], ner: 0 },
  box1: bada([[-0.1, 0.545, -0.12], [0.1, 0.545, -0.12], [-0.1, 0.545, 0.12], [0.1, 0.545, 0.12]]), box2: bada([[-0.47, 0.85, 0], [-0.1, 0.85, 0], [0.1, 0.85, 0], [0.47, 0.85, 0]]), safebox: bada([[-0.16, 0.94, -0.12], [0.16, 0.94, -0.12], [-0.16, 0.94, 0.1], [0.16, 0.94, 0.1]]), shelf: bada([[-0.32, 2.1, 0], [-0.1, 2.1, 0], [0.1, 2.1, 0], [0.32, 2.1, 0]]),
};
/** Färgen på ringarna visar vad röret för. */
const FARG: [RegExp, number][] = [[/^(bud|weed|pack|seed)$/, 0x5fb84a], [/^(potato|sugar|moon)$/, 0xf2c23a], [/^(fuel|a12)$/, 0xe0442c], [/^dirty$/, 0xb6f0cc], [/^gpu$/, 0x43a0ff], [/^(wood|stone|metal|tech)$/, 0xb98a5a]];
const farg = (a: string, b: string): number => { const v = rorVad(a, b); return v === '*' || !v ? ORANGE : FARG.find(([r]) => r.test(v[0]!))?.[1] ?? ORANGE; };

/** Ett rör: P = hörnen, L = vägen med mjuka böjar, s = sträckan fram till varje punkt på L. */
export interface Vag { fran: number; till: number; P: V[]; L: V[]; s: number[]; lang: number; farg: number; /** fästen: punkt, uppåt (1) eller nedåt (−1), med plåt */ fast: { p: V; upp: number; plat: boolean }[] }
/** Kortaste avståndet mellan två sträckor. */
function luft(a: V, b: V, c: V, d: V): number {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2], wx = a[0] - c[0], wy = a[1] - c[1], wz = a[2] - c[2], A = ux * ux + uy * uy + uz * uz, B = ux * vx + uy * vy + uz * vz, C = vx * vx + vy * vy + vz * vz, D = ux * wx + uy * wy + uz * wz, E = vx * wx + vy * wy + vz * wz, q = A * C - B * B; const s01 = (v: number) => Math.max(0, Math.min(1, v));
  let s = q > 1e-7 ? s01((B * E - C * D) / q) : 0; const t = C > 1e-9 ? s01((B * s + E) / C) : 0; s = A > 1e-9 ? s01((B * t - D) / A) : 0; const x = wx + ux * s - vx * t, y = wy + uy * s - vy * t, z = wz + uz * s - vz * t; return Math.sqrt(x * x + y * y + z * z);
}
/** Räknar ut var alla rör ska gå. Samma ordning in som ut; null = någon av ändarna syns inte härifrån. */
export function vagar(deps: Map<number, DepInfo>, pieces: PieceInfo[], col: CollisionWorld, par: readonly (readonly [number, number])[]): (Vag | null)[] {
  const { celler, vaggar, golv, over, vagg, inne } = husrum(pieces, col), nIn = new Map<number, number>(), nUt = new Map<number, number>(), upptaget: [V, V][] = []; const lampor = [...deps.values()].filter((d) => DEPLOY[d.k]?.at === 'ceil');
  const rakna = (m: Map<number, number>, id: number) => { const n = m.get(id) ?? 0; m.set(id, n + 1); return n; };
  interface Ande { d: DepInfo; p: V; tak: boolean; over?: number; golv: number; port: Port | undefined }
  const ande = (d: DepInfo, ut: boolean): Ande => { const n = rakna(ut ? nUt : nIn, d.id); if (DEPLOY[d.k]!.at === 'ceil') { const y = d.y - 0.1; return { d, p: [d.x, y, d.z], tak: true, over: over(d.x, y - 0.4, d.z) ?? d.y + FLOOR_T, golv: golv(d.x, y - 0.4, d.z).y, port: undefined }; } const Q = PORT[d.k] ?? bada([[0, DEPLOY[d.k]!.h, 0]]), l = ut ? Q.ut : Q.in, q = l[n % Math.max(1, l.length)] ?? [0, DEPLOY[d.k]!.h, 0], c = Math.cos(d.yaw), s = Math.sin(d.yaw), p: V = [d.x + q[0] * c + q[2] * s, d.y + q[1], d.z - q[0] * s + q[2] * c]; return { d, p, tak: false, over: over(p[0], p[1], p[2]), golv: DEPLOY[d.k]!.at === 'win' ? golv(p[0], d.y, p[2]).y : d.y, port: Q }; };
  /** Hur illa det är att gå från a till b: andra rör, lampor och sprinklers i vägen. */
  const krock = (a: V, b: V, A: Ande, B: Ande): number => {
    let n = 0; for (const [c, d] of upptaget) if (luft(a, b, c, d) < R * 2 + 0.02) n += 1; if (Math.abs(a[1] - b[1]) > 0.01) return n;
    for (const d of lampor) { if (d === A.d || d === B.d || Math.abs(d.y - a[1]) > 0.8) continue; const f = DEPLOY[d.k]!, h = d.k === 'growlamp' ? 0.17 : f.h; if (a[1] + R < d.y - h || a[1] - R > d.y) continue; const c = Math.cos(d.yaw), s = Math.sin(d.yaw), l = len(a, b), m = Math.max(1, Math.ceil(l / 0.08)); for (let i = 0; i <= m; i++) { const t = i / m, x = a[0] + (b[0] - a[0]) * t - d.x, z = a[2] + (b[2] - a[2]) * t - d.z; if (Math.abs(x * c - z * s) < f.w / 2 + R && Math.abs(x * s + z * c) < f.dp / 2 + R) { n += 1; break; } } } return n;
  };
  return par.map(([a, b]) => {
    const da = deps.get(a), db = deps.get(b); if (!da || !db || !DEPLOY[da.k] || !DEPLOY[db.k]) return null; const A = ande(da, true), B = ande(db, false), fast: Vag['fast'] = []; const nara = (p?: number, q?: number) => p !== undefined && q !== undefined && Math.abs(p - q) < 0.12;
    /* husets riktning, så att rören går längs väggarna även när huset står på snedden */ const cell = celler.find((p) => Math.abs(p.y - A.golv) < 0.5 && pa(p, A.p[0], A.p[2], 0.1)) ?? celler.find((p) => Math.abs(p.y - B.golv) < 0.5 && pa(p, B.p[0], B.p[2], 0.1)), yaw = cell?.yaw ?? 0, C = Math.cos(yaw), S = Math.sin(yaw);
    const horn = (p: V, q: V, i: number): V[] => { const u0 = p[0] * C - p[2] * S, v0 = p[0] * S + p[2] * C, u1 = q[0] * C - q[2] * S, v1 = q[0] * S + q[2] * C; if (Math.abs(u0 - u1) < 0.07 || Math.abs(v0 - v1) < 0.07) return []; const u = i ? u0 : u1, v = i ? v1 : v0; return [[u * C + v * S, p[1], -u * S + v * C]]; };
    /** Den bästa vägen i höjd med y0 − n steg. */
    const plan = (p: V, q: V, y0: number, upp: boolean): V[] => { let best: V[] = [], bk = 1e9; for (let n = 0; n < 4; n++) for (const i of [0, 1]) { const y = upp ? y0 + n * STEG : y0 - n * STEG, P: V = [p[0], y, p[2]], Q: V = [q[0], y, q[2]], h = horn(P, Q, i), W = [P, ...h, Q]; if (i && !h.length) continue; let k = n * 0.5 + ((A.tak || B.tak) && n > 1 ? 5 : 0); for (const e of h) k += Math.min(1.2, vagg(e[0], e[2], e[1])) * 0.3 + (upp || inne(e[0], e[1], e[2]) ? 0 : 2); const alla: V[] = [p, ...W, q]; for (let j = 1; j < alla.length; j++) k += krock(alla[j - 1]!, alla[j]!, A, B) * 6; if (k < bk) { bk = k; best = W; } } return best; };
    const UNDER = FLOOR_T + R + 0.035; let P: V[];
    /** Rör som kommer in genom golvet: upp till sakens undersida. */
    const nerifran = (E: Ande): V => { const y = E.d.y + (E.port?.ner ?? 0) - 0.02; return [E.p[0], y, E.p[2]]; };
    const oppen = (E: Ande, sista: boolean): void => { if (!E.tak) fast.push({ p: E.p, upp: 1, plat: !!E.port?.plat }); void sista; };
    if (nara(A.over, B.over)) { oppen(A, false); oppen(B, true); P = [A.p, ...plan(A.p, B.p, A.over! - UNDER, false), B.p]; }
    else if (A.over !== undefined && !B.tak && B.golv > A.over - 0.3) { oppen(A, false); const q = nerifran(B); P = [A.p, ...plan(A.p, q, A.over - UNDER, false), q]; if ((B.port?.ner ?? 0) > 0.06) fast.push({ p: q, upp: -1, plat: false }); }
    else if (B.over !== undefined && !A.tak && A.golv > B.over - 0.3) { oppen(B, true); const q = nerifran(A); P = [q, ...plan(q, B.p, B.over - UNDER, false), B.p]; if ((A.port?.ner ?? 0) > 0.06) fast.push({ p: q, upp: -1, plat: false }); }
    else if ((A.tak || B.tak) && A.over !== undefined && B.over !== undefined) {
      /* armen sitter en våning upp: längs dess tak till en vägg, rakt ner genom bjälklaget och sedan under taket där nere */
      const H = A.over > B.over ? A : B, N = H === A ? B : A; oppen(A, false); oppen(B, true); let m: V | null = null, mk = 1e9; for (const w of vaggar) { if (Math.abs(w.y - H.golv) > 0.4 || w.k !== 'wall') continue; const s = Math.sin(w.yaw), c = Math.cos(w.yaw), n = (H.p[0] - w.x) * s + (H.p[2] - w.z) * c, k = (n < 0 ? -1 : 1) * (0.1 + R + 0.035); for (const l of [-1.1, -0.5, 0, 0.5, 1.1]) { const x = w.x + l * c + k * s, z = w.z - l * s + k * c, d = Math.abs(x - H.p[0]) + Math.abs(z - H.p[2]) + Math.abs(x - N.p[0]) + Math.abs(z - N.p[2]) + ((over(x, N.golv + 1, z) ?? -9) - N.over! ? 0 : -1); if (d < mk && Math.abs((over(x, N.golv + 1, z) ?? -9) - N.over!) < 0.2) { mk = d; m = [x, 0, z]; } } }
      const T: V = m ? [m[0], N.over! - UNDER, m[2]] : [N.p[0], N.over! - UNDER, N.p[2]], q1 = plan(H.p, T, H.over! - UNDER, false), q2 = m ? plan(T, N.p, N.over! - UNDER, false) : []; const V1 = [H.p, ...q1, ...q2, N.p]; P = H === A ? V1 : V1.reverse();
    } else { oppen(A, false); oppen(B, true); const o = A.over ?? B.over, hog = Math.max(A.p[1], B.p[1]) + 0.2; if (o !== undefined && o - UNDER > hog) P = [A.p, ...plan(A.p, B.p, o - UNDER, false), B.p]; else P = [A.p, ...plan(A.p, B.p, hog + 0.25, true), B.p]; }
    P = P.filter((p, i) => i === 0 || len(p, P[i - 1]!) > 0.03); for (let i = 1; i < P.length; i++) upptaget.push([P[i - 1]!, P[i]!]); const L = runda(P, BOJ, 6), s = [0]; for (let i = 1; i < L.length; i++) s.push(s[i - 1]! + len(L[i - 1]!, L[i]!)); return { fran: a, till: b, P, L, s, lang: s.at(-1)!, farg: farg(da.k, db.k), fast };
  });
}

const STAL = 0x2b3038;
/** Vrider g så att +y pekar längs (dx, dy, dz). */
const langs = (g: Geo, p: V, dx: number, dy: number, dz: number): Geo => { g.push().t(p[0], p[1], p[2]); const h = Math.sqrt(dx * dx + dz * dz); if (h > 1e-4) g.ry(Math.atan2(dx, dz)); g.rx(Math.atan2(h, dy)); return g; };
/** Skarvringar, fästen, flänsar och kragar. */
function beslag(g: Geo, v: Vag, H: ReturnType<typeof husrum>, col: CollisionWorld): void {
  const jarn = () => g.m({ c: STAL, l: 'metal', m: true, r: 0.42 });
  /* skarvringen är en kon som pekar åt det håll varorna åker */
  const ring = (p: V, d: V) => { langs(g, p, d[0], d[1], d[2]); jarn(); g.lathe([[R - 0.001, -0.034], [R + 0.011, -0.032], [R + 0.011, 0.02], [R - 0.001, 0.022]], 16); g.m({ c: v.farg, r: 0.36 }); g.lathe([[R + 0.01, -0.022], [R + 0.021, -0.019], [R + 0.012, 0.014], [R + 0.01, 0.014]], 16); g.pop(); };
  for (const { p, upp, plat } of v.fast) {
    g.push().t(p[0], p[1], p[2]); if (upp < 0) g.rx(Math.PI); if (plat) { jarn(); g.box(0.21, 0.012, 0.21, 0.003, { y: -0.012 }); g.box(0.11, 0.07, 0.11, 0.004, { y: -0.08 }); } jarn(); g.lathe([[0.094, 0], [0.097, 0.004], [0.097, 0.013], [0.077, 0.018], [0.075, 0.05], [0.082, 0.054], [0.082, 0.07], [R - 0.002, 0.071]], 18); g.m({ c: v.farg, r: 0.36 }); g.lathe([[0.0755, 0.026], [0.079, 0.028], [0.079, 0.042], [0.0755, 0.044]], 18); g.only(3, () => { g.m({ c: 0xb8c0c8, l: 'metal', m: true, r: 0.3 }); for (let i = 0; i < 4; i++) g.cyl(0.008, 0.008, 0.008, 6, { x: Math.cos((i + 0.5) * HP) * 0.086, y: 0.012, z: Math.sin((i + 0.5) * HP) * 0.086, cap: 'top' }); }); g.pop();
  }
  for (let i = 1; i < v.P.length; i++) {
    const a = v.P[i - 1]!, b = v.P[i]!, l = len(a, b), d: V = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], u0 = i > 1 ? Math.min(BOJ, l * 0.45) + 0.02 : 0.14, u1 = i < v.P.length - 1 ? Math.min(BOJ, l * 0.45) + 0.02 : 0.14, plan = Math.abs(d[1]) < 0.3, M = l - u0 - u1, n = M > 0.12 ? Math.max(1, Math.round(M / 1.25)) : 0; const at = (t: number): V => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
    if (l > 0.3) for (let j = 0; j <= n; j++) {
      if (!n && j) break; const t = n ? u0 + (M * j) / n : l / 2; if ((i === 1 && j === 0 && !plan) || (i === v.P.length - 1 && j === n && !plan)) continue; const p = at(t); ring(p, d); if (!plan) continue;
      /* upphängning: kort bygel under ett bjälklag, stång upp till ett snedtak och annars en stolpe ner i marken */
      const o = H.over(p[0], p[1] - 0.3, p[2]), y1 = o !== undefined ? o - FLOOR_T : (() => { const h = col.raycast(p[0], p[1] + 0.1, p[2], 0, 1, 0, 2.6, F_MOVE); return h ? h.y : 0; })(); jarn(); if (y1 > p[1]) { const h = y1 - p[1] - R; if (h > 0.01) { g.box(0.018, h + 0.008, 0.03, 0.002, { x: p[0], y: p[1] + R - 0.004, z: p[2], ry: Math.atan2(d[0], d[2]) }); g.box(0.1, 0.008, 0.05, 0.002, { x: p[0], y: y1 - 0.008, z: p[2], ry: Math.atan2(d[0], d[2]) + HP }); } } else if (j % 2 === 0) { const q = H.golv(p[0], p[1] - 0.2, p[2]).y; g.cyl(0.02, 0.02, p[1] - R - q, 8, { x: p[0], y: q, z: p[2] }); g.cyl(0.07, 0.06, 0.012, 12, { x: p[0], y: q, z: p[2] }); }
    }
    if (plan) for (const w of H.vaggar) { if (a[1] < w.y || a[1] > w.y + 3.1) continue; const nx = Math.sin(w.yaw), nz = Math.cos(w.yaw), q = (b[0] - a[0]) * nx + (b[2] - a[2]) * nz; if (Math.abs(q) < 0.05) continue; const t = ((w.x - a[0]) * nx + (w.z - a[2]) * nz) / q; if (t < 0 || t > 1) continue; const p = at(t * l), e = (p[0] - w.x) * nz - (p[2] - w.z) * nx; if (Math.abs(e) > 1.52) continue; for (const s of [-1, 1]) { langs(g, [p[0] + nx * s * 0.1, p[1], p[2] + nz * s * 0.1], nx * s, 0, nz * s); jarn(); g.lathe([[0.1, 0], [0.104, 0.003], [0.104, 0.01], [0.075, 0.016], [R, 0.016]], 18); g.pop(); } }
    else for (const c of H.celler) { if (c.y < Math.min(a[1], b[1]) + 0.05 || c.y - FLOOR_T > Math.max(a[1], b[1]) - 0.02 || !/^(floor|floortri|lucka)$/.test(c.k) || !pa(c, a[0], a[2], -0.02)) continue; for (const [y, s] of [[c.y, 1], [c.y - FLOOR_T, -1]] as const) { langs(g, [a[0], y, a[2]], 0, s, 0); jarn(); g.lathe([[0.1, 0], [0.104, 0.003], [0.104, 0.01], [0.075, 0.016], [R, 0.016]], 18); g.pop(); } }
  }
}
/** Alla rörs glas i en geometri och alla beslag i en annan. */
export function rorGeo(V: Vag[], pieces: PieceInfo[], col: CollisionWorld): { glas: Geo; beslag: Geo } { const glas = new Geo(), b = new Geo(); b.lod = true; const H = husrum(pieces, col); for (const v of V) { glas.m({ c: 0xffffff }); glas.tube(v.L, R, 12); beslag(b, v, H, col); } return { glas, beslag: b }; }

// ---------- Kapslarna ----------
const KLUMP: Record<string, [number, 'krull' | 'fabric' | 'flat', number]> = { bud: [0x74b84a, 'krull', 0.7], weed: [0x6f8f3e, 'krull', 0.8], seed: [0x9a7a4a, 'krull', 0.8], potato: [0xb98a52, 'flat', 0.85], sugar: [0xf4f0e6, 'fabric', 0.9], soil: [0x4a3626, 'krull', 0.95], powder: [0x3a3d42, 'fabric', 0.9], stone: [0x9aa0a6, 'flat', 0.85] };
/** En kapsel ligger längs +z: två filtringar med gavlar, och varan emellan. */
function kapsel(k: string): THREE.BufferGeometry {
  const g = new Geo(), l = 0.088, q = KLUMP[k]; for (const s of [-1, 1]) { g.push().rx(HP).t(0, s * l, 0); g.m({ c: 0x1d2025, l: 'fabric', r: 0.95 }); g.cyl(0.054, 0.054, 0.018, 16, { y: -0.009 }); g.m({ c: ORANGE, r: 0.35 }); g.cyl(0.044, 0.044, 0.03, 16, { y: -0.015 }); g.pop(); } g.m({ c: 0xc9d0d6, l: 'metal', m: true, r: 0.28 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; g.push().rx(HP); g.cyl(0.0035, 0.0035, l * 2, 5, { x: Math.cos(a) * 0.046, y: -l, z: Math.sin(a) * 0.046, cap: 'none' }); g.pop(); }
  if (q) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.021 : 0, z = -0.056 + (i / 8) * 0.112; g.m({ c: q[0], l: q[1], r: q[2], uv: 2 }); g.sphere(0.024 + (i % 3) * 0.003, 7, { x: Math.cos(a) * r, y: Math.sin(a) * r, z }); } return g.build(); }
  const o = itemGeo(k), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < o.n; i++) for (let e = 0; e < 3; e++) { const p = o.pos[i * 3 + e]!; b[e] = Math.min(b[e]!, p); b[e + 3] = Math.max(b[e + 3]!, p); } const d = [b[3]! - b[0]!, b[4]! - b[1]!, b[5]! - b[2]!], lang = d.indexOf(Math.max(...d)), o1 = d[(lang + 1) % 3]!, o2 = d[(lang + 2) % 3]!, sk = Math.min(0.14 / d[lang]!, 0.088 / Math.sqrt(o1 * o1 + o2 * o2)); g.push(); if (lang === 0) g.ry(HP); else if (lang === 1) g.rx(HP); g.sc(sk); g.t(-(b[0]! + b[3]!) / 2, -(b[1]! + b[4]!) / 2, -(b[2]! + b[5]!) / 2); g.add(o); g.pop(); return g.build();
}
interface Ror { v: Vag; k: string; /** kapslarna: sträckan de har åkt, och vad som är i */ K: { d: number; k: string; i: number }[]; acc: number; kraft: number; fart: number }
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
export class RorVy {
  readonly group = new THREE.Group(); private ror = new Map<string, Ror>(); private glas: THREE.Mesh | null = null; private fast: THREE.Mesh | null = null; private pool = new Map<string, THREE.InstancedMesh>(); private t = 0;
  /** Det som hände i bilden: något stoppades i eller kom fram, med platsen. */ readonly hor: { k: 'in' | 'ut'; p: V }[] = [];
  constructor(private glasmat: THREE.Material, private wm: THREE.Material, private dm: THREE.Material) {}
  /** Ritar om rören. Kapslar som redan är på väg fortsätter där de var. */
  bygg(deps: Map<number, DepInfo>, pieces: PieceInfo[], col: CollisionWorld): void {
    const par: [number, number][] = []; for (const d of deps.values()) for (const r of d.rr ?? []) par.push([d.id, r]); par.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (!par.length && !this.ror.size) return; const V = vagar(deps, pieces, col, par).filter((v): v is Vag => !!v), nya = new Map<string, Ror>();
    for (const v of V) { const k = v.fran + '>' + v.till, o = this.ror.get(k); if (o) { if (Math.abs(o.v.lang - v.lang) > 0.01) for (const q of o.K) { q.d *= v.lang / o.v.lang; q.i = 0; } o.v = v; nya.set(k, o); } else nya.set(k, { v, k: '', K: [], acc: (v.fran * 0.37) % MELLAN, kraft: 0, fart: 0 }); } this.ror = nya; this.t = 0;
    for (const m of [this.glas, this.fast]) if (m) { this.group.remove(m); m.geometry.dispose(); for (const q of (m.userData.lv as THREE.BufferGeometry[] | undefined) ?? []) q.dispose(); } this.glas = this.fast = null; if (!V.length) return; const g = rorGeo(V, pieces, col), lv = g.beslag.levels(); this.glas = new THREE.Mesh(g.glas.build(), this.glasmat); this.glas.renderOrder = 12; this.fast = new THREE.Mesh(lv[0], this.wm); this.fast.userData.depth = this.dm; this.fast.userData.reach = 2; this.fast.userData.lv = lv; this.group.add(this.glas, this.fast);
  }
  /** Beslagen byter detaljnivå efter hur långt bort huset är. */
  lod(cx: number, cy: number, cz: number, k: number): void { const m = this.fast; if (!m) return; const s = m.geometry.boundingSphere!, d = (Math.sqrt((s.center.x - cx) ** 2 + (s.center.y - cy) ** 2 + (s.center.z - cz) ** 2) - s.radius) / k, lv = m.userData.lv as THREE.BufferGeometry[], n = d < 14 ? 0 : d < 45 ? 1 : 2; if (m.geometry !== lv[n]) { m.geometry = lv[n]!; m.geometry.boundingSphere ??= s; } }
  update(dt: number, deps: Map<number, DepInfo>, cx: number, cz: number, lod: number): void {
    this.hor.length = 0; if (!this.ror.size) { for (const m of this.pool.values()) m.visible = false; return; } this.t -= dt; const ny = this.t <= 0; if (ny) this.t = 0.4; const N = new Map<THREE.InstancedMesh, number>();
    for (const r of this.ror.values()) {
      const v = r.v, a = deps.get(v.fran), b = deps.get(v.till); if (!a || !b) continue; if (ny) r.kraft = pumpKraft(deps.values(), a, b); const i = a.rr?.indexOf(v.till) ?? -1, k = i < 0 ? '' : a.rk?.[i] ?? ''; r.fart = damp(r.fart, r.kraft > 0 ? 1 : 0, 3.2, dt); const f = FART * r.fart * dt; r.acc += f; if (k && r.acc > MELLAN * FART * 0.62) { r.acc = 0; r.K.push({ d: 0, k, i: 0 }); this.hor.push({ k: 'in', p: v.L[0]! }); } for (const q of r.K) q.d += f; while (r.K.length && r.K[0]!.d >= v.lang) { r.K.shift(); this.hor.push({ k: 'ut', p: v.L.at(-1)! }); }
      const m = v.P[1] ?? v.P[0]!; if (Math.abs(m[0] - cx) > lod * 0.55 || Math.abs(m[2] - cz) > lod * 0.55) continue;
      for (const q of r.K) {
        while (q.i < v.s.length - 2 && v.s[q.i + 1]! < q.d) q.i++; const A = v.L[q.i]!, B = v.L[q.i + 1]!, l = v.s[q.i + 1]! - v.s[q.i]!, t = l > 0 ? (q.d - v.s[q.i]!) / l : 0; Z.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); if (Math.abs(Z.y) > 0.93) X.set(1, 0, 0); else X.set(Z.z, 0, -Z.x).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); M.setPosition(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
        let p = this.pool.get(q.k); if (!p) { p = new THREE.InstancedMesh(kapsel(q.k), this.wm, 128); p.frustumCulled = false; p.count = 0; this.pool.set(q.k, p); this.group.add(p); } const n = N.get(p) ?? 0; if (n < 128) { p.setMatrixAt(n, M); N.set(p, n + 1); }
      }
    }
    for (const p of this.pool.values()) { const n = N.get(p) ?? 0; p.count = n; p.visible = n > 0; if (n) p.instanceMatrix.needsUpdate = true; }
  }
  /** Rör där något åker, för ljudet: mitten på röret och hur starkt det blåser. */
  *blas(): Iterable<{ id: string; p: V; v: number }> { for (const [id, r] of this.ror) if (r.kraft > 0) yield { id, p: r.v.P[1] ?? r.v.P[0]!, v: r.K.length ? 1 : 0.4 }; }
  dispose(): void { this.group.removeFromParent(); for (const p of this.pool.values()) p.dispose(); }
}
/** Finns det något att rita rör till på den här saken? */
export const rorSak = (k: string): boolean => k in ROR;
