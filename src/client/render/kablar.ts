/** Elkablar i spelarnas hus. De följer tak, väggar och golv i stället för att hänga tvärs genom rummen. */
import { APO, APO3, DEPLOY, FLOOR_T } from '../../shared/data/build.ts';
import type { DepInfo, PieceInfo } from '../../shared/net/proto.ts';
import { ROOF_H } from '../../shared/sim/building.ts';
import type { CollisionWorld } from '../../shared/world/collide.ts';
import { Geo } from './geo.ts';

export type V = [number, number, number];
/** En kabelände: P = fästet, over = ovansidan på bjälklaget ovanför, under = golvet eller marken, mark = står på mark eller grund. */
interface Ande { d: DepInfo; P: V; tak: boolean; vagg: boolean; over?: number; under: number; mark: boolean; fore: V[]; /** förskjutning i sidled, så att flera sladdar ur samma sak ligger bredvid varandra */ u: number }

/** Var sladden sitter på golvsaker: [höjd, avstånd bakom mitten]. Annars halva höjden, högst en halvmeter, på baksidan. */
const UTTAG: Record<string, [number, number]> = { fan: [0.03, 0.15], flood: [0.25, 0.06], stereo: [0.08, 0.1], battery: [0.2, 0.19], rig: [0.22, 0.25], trap: [0.12, 0.3], tvset: [0.3, 0.2] };
const R = 0.0085, HAL = R + 0.003, VAGG = /^(wall|door|win|garage)$/, CELL = /^(fsq|ftri|floor|floortri|lucka)$/, UPPE = /^(floor|floortri|lucka)$/;
export const len = (a: V, b: V): number => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
/** Ligger x, z på byggdelen? e = marginal i meter. */
export function pa(p: PieceInfo, x: number, z: number, e: number): boolean {
  const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4) return false;
  if (p.k === 'ftri' || p.k === 'floortri' || p.k === 'rooftri') return [Math.PI, Math.PI / 3, -Math.PI / 3].every((a) => dx * Math.sin(a + p.yaw) + dz * Math.cos(a + p.yaw) <= APO3 + e);
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return Math.abs(dx * c - dz * s) <= APO + e && Math.abs(dx * s + dz * c) <= APO + e;
}
/** Rundar av hörnen så att kabeln böjer sig mjukt. n = antal steg i varje böj. */
export function runda(L: V[], r: number, n = 3): V[] {
  const P = L.filter((p, i) => i === 0 || len(p, L[i - 1]!) > 0.004), O: V[] = [P[0]!];
  for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1]!, b = P[i]!, c = P[i + 1]!, u = len(a, b), v = len(b, c), q = Math.min(r, u * 0.45, v * 0.45), A = b.map((x, k) => x + ((a[k]! - x) * q) / u) as V, C = b.map((x, k) => x + ((c[k]! - x) * q) / v) as V; const rak = b.every((x, k) => Math.abs((x - a[k]!) / u - (c[k]! - x) / v) < 0.06); if (rak) { O.push(b); continue; } for (let j = 0; j <= n; j++) { const t = j / n; O.push(b.map((x, k) => A[k]! * (1 - t) ** 2 + 2 * x * t * (1 - t) + C[k]! * t * t) as V); } }
  O.push(P[P.length - 1]!); return O;
}

/** Husets golv, bjälklag och väggar, så som kablar och rör behöver känna till dem. */
export function husrum(pieces: PieceInfo[], col: CollisionWorld) {
  const celler = pieces.filter((p) => CELL.test(p.k)), vaggar = pieces.filter((p) => VAGG.test(p.k)), tak = pieces.filter((p) => p.k === 'roof' || p.k === 'rooftri');
  const golv = (x: number, y: number, z: number): { y: number; mark: boolean } => { let b = col.height(x, z), mark = true; for (const p of celler) if (p.y <= y && p.y > b && pa(p, x, z, 0.02)) { b = p.y; mark = !UPPE.test(p.k); } return { y: b, mark }; };
  const over = (x: number, y: number, z: number): number | undefined => { let b: number | undefined; for (const p of celler) if (UPPE.test(p.k) && p.y - FLOOR_T > y - 0.12 && p.y < y + 3.4 && (b === undefined || p.y < b) && pa(p, x, z, 0.16)) b = p.y; return b; };
  const vagg = (x: number, z: number, y: number): number => { let m = 9; for (const w of vaggar) if (Math.abs(w.y + 1.5 - y) < 2) { const s = Math.sin(w.yaw), c = Math.cos(w.yaw), l = Math.max(0, Math.abs((x - w.x) * c - (z - w.z) * s) - APO), n = (x - w.x) * s + (z - w.z) * c; m = Math.min(m, Math.sqrt(l * l + n * n)); } return m; };
  /** Finns det ett bjälklag i höjd med y rakt ovanför? */ const inne = (x: number, y: number, z: number): boolean => celler.some((q) => UPPE.test(q.k) && Math.abs(q.y - y) < 0.4 && pa(q, x, z, -0.02));
  return { celler, vaggar, tak, golv, over, vagg, inne };
}

export function kablar(deps: Map<number, DepInfo>, pieces: PieceInfo[], col: CollisionWorld): Geo | null {
  const { vaggar, tak, golv, over, vagg, inne } = husrum(pieces, col), antal = new Map<number, number>();
  const ande = (d: DepInfo): Ande => {
    const f = DEPLOY[d.k]!, s = Math.sin(d.yaw), c = Math.cos(d.yaw), T = f.at === 'ceil', W = f.at === 'wall' || f.at === 'win' || f.at === 'door' || f.at === 'karm'; const n = antal.get(d.id) ?? 0; antal.set(d.id, n + 1); const u = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.045, q = UTTAG[d.k], b = W ? 0.004 : T ? 0 : -(q?.[1] ?? f.dp * 0.5);
    const P: V = [d.x + s * b + c * u, T ? d.y - 0.04 : W ? d.y : d.y + (q?.[0] ?? Math.min(0.5, f.h * 0.5)), d.z + c * b - s * u], G = golv(P[0], P[1] + (T || W ? -0.3 : 0.1), P[2]); return { d, P, tak: T, vagg: W, over: over(P[0], P[1], P[2]), under: G.y, mark: G.mark, fore: [], u };
  };
  /** Lampa under snedtak: kabeln följer taket ner till väggen och sedan ner till golvet. */
  const snett = (E: Ande): boolean => {
    const p = tak.find((q) => q.y < E.P[1] + 0.3 && q.y + ROOF_H > E.P[1] - 0.6 && pa(q, E.P[0], E.P[2], 0.08)); if (!p) return false; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), z = 0.14 - (p.k === 'rooftri' ? APO3 : APO), y = p.y + 0.06; let lx = (E.P[0] - p.x) * c - (E.P[2] - p.z) * s, x = p.x + lx * c + z * s, q = p.z - lx * s + z * c;
    const w = vaggar.find((v) => Math.abs(v.y + 3 - p.y) < 0.4 && Math.abs((x - v.x) * Math.sin(v.yaw) + (q - v.z) * Math.cos(v.yaw)) < 0.3 && (x - v.x) ** 2 + (q - v.z) ** 2 < 2.6); if (!w) return false;
    /* är det ett fönster eller en dörr där går kabeln ner vid stolpen bredvid */ if (w.k !== 'wall') { lx = lx < 0 ? -1.33 : 1.33; x = p.x + lx * c + z * s; q = p.z - lx * s + z * c; } const G = golv(x, y - 0.4, q); E.fore = [E.P, [x, y, q]]; E.P = [x, G.y + 0.3, q]; E.tak = false; E.over = undefined; E.under = G.y; E.mark = G.mark; return true;
  };
  /** Lampa i ett rum, den andra änden utomhus: längs taket till ytterväggen, ner där och ut vid golvet. */
  const vidVagg = (E: Ande, o: V): boolean => {
    const yc = E.over! - FLOOR_T - HAL; let B: { t: number; x: number; z: number } | null = null; const dx = o[0] - E.P[0], dz = o[2] - E.P[2];
    for (const w of vaggar) { if (Math.abs(w.y + 3 - E.over!) > 0.2) continue; const nx = Math.sin(w.yaw), nz = Math.cos(w.yaw), q = dx * nx + dz * nz; if (Math.abs(q) < 1e-4) continue; const t = ((w.x - E.P[0]) * nx + (w.z - E.P[2]) * nz) / q; if (t < 0 || t > 1) continue; const X = E.P[0] + dx * t - w.x, Z = E.P[2] + dz * t - w.z; let l = X * nz - Z * nx; if (Math.abs(l) > APO + 0.02) continue; if (w.k !== 'wall') l = l < 0 ? -1.4 : 1.4; const k = -Math.sign(q) * 0.125; if (!B || t > B.t) B = { t, x: w.x + l * nz + nx * k, z: w.z - l * nx + nz * k }; }
    if (!B) return false; const G = golv(B.x, yc - 0.4, B.z); E.fore = [E.P, [E.P[0], yc, E.P[2]], ...horn([E.P[0], yc, E.P[2]], [B.x, yc, B.z]), [B.x, yc, B.z]]; E.P = [B.x, G.y + 0.3, B.z]; E.tak = false; E.over = undefined; E.under = G.y; E.mark = G.mark; return true;
  };
  /** Hörnet på en rät väg mellan två punkter i taket, helst längs en vägg inomhus. */
  const horn = (a: V, b: V): V[] => { if (Math.abs(a[0] - b[0]) < 0.05 || Math.abs(a[2] - b[2]) < 0.05) return []; const K: V[] = [[b[0], a[1], a[2]], [a[0], a[1], b[2]]], w = K.map((p) => vagg(p[0], p[2], p[1]) + (inne(p[0], p[1], p[2]) ? 0 : 3)); return [K[w[0]! <= w[1]! ? 0 : 1]!]; };
  /** Flyttar änden till närmaste vägg på samma våning, längs taket om den hänger där och annars längs golvet. */
  const tillVagg = (E: Ande): boolean => {
    if (!E.tak && vagg(E.P[0], E.P[2], E.P[1]) < 0.3) return true; let B: V | null = null, m = 1e9;
    for (const w of vaggar) { if (Math.abs(w.y - E.under) > 0.4) continue; const s = Math.sin(w.yaw), c = Math.cos(w.yaw), n = (E.P[0] - w.x) * s + (E.P[2] - w.z) * c, u = (E.P[0] - w.x) * c - (E.P[2] - w.z) * s, l = w.k === 'wall' ? Math.max(-1.4, Math.min(1.4, u)) : u < 0 ? -1.4 : 1.4, k = n < 0 ? -0.125 : 0.125, x = w.x + l * c + k * s, z = w.z - l * s + k * c, d = Math.abs(x - E.P[0]) + Math.abs(z - E.P[2]); if (d < m) { m = d; B = [x, E.under + 0.3, z]; } }
    if (!B) return false; const y = E.tak ? E.over! - FLOOR_T - HAL : E.under + HAL, a: V = [E.P[0], y, E.P[2]], b: V = [B[0], y, B[2]]; E.fore = [...E.fore, E.P, a, ...horn(a, b), b]; E.P = B; E.tak = E.vagg = false; return true;
  };
  /** Står saken framför ett fönster, en dörr eller en port? Då går sladden längs golvet till stolpen bredvid och upp där, i stället för tvärs över öppningen. F = den andra änden. */
  const stolpe = (E: Ande, F: V): void => {
    if (E.tak || E.vagg || E.fore.length) return; for (const w of vaggar) {
      const hal = w.k === 'win' ? 0.72 : w.k === 'door' ? 0.62 : w.k === 'garage' ? 1.32 : 0; if (!hal || Math.abs(w.y - E.under) > 0.4) continue; const s = Math.sin(w.yaw), c = Math.cos(w.yaw), n = (E.P[0] - w.x) * s + (E.P[2] - w.z) * c, u = (E.P[0] - w.x) * c - (E.P[2] - w.z) * s; if (Math.abs(n) > 0.75 || Math.abs(u) > hal) continue;
      const k = (n < 0 ? -1 : 1) * (0.125 + Math.abs(E.u) * 0.5), at = (l: number, h: number): V => [w.x + l * c + k * s, h, w.z - l * s + k * c], y = E.under + HAL, K = [-1.4, 1.4].map((l) => ({ l: l - Math.sign(l) * Math.abs(E.u), m: Math.abs(l - u) + len(at(l, y), [F[0], y, F[2]]) })), l = (K[0]!.m <= K[1]!.m ? K[0]! : K[1]!).l;
      E.fore = [E.P, [E.P[0], y, E.P[2]], at(u, y), at(l, y)]; E.P = at(l, E.under + 0.3); return;
    }
  };
  const g = new Geo(); let ngn = false;
  for (const d of deps.values()) for (const id of d.cn ?? []) {
    if (id < d.id) continue; const o = deps.get(id); if (!o) continue; const A = ande(d), B = ande(o); let L: V[] | null = null, klamma: [V, V][] = [];
    for (const [E, F] of [[A, B], [B, A]] as const) if (E.tak && E.over === undefined) snett(E); else if (E.tak && !F.tak && F.over === undefined && Math.abs(F.under - E.over!) > 0.3) vidVagg(E, F.P);
    /* välj den väg som ger minst kabel längs väggarna: i taket, på golvet eller genom bjälklaget */
    const val = (): { y: number; golv: boolean; k: number } | undefined => { const V1: { y: number; golv: boolean; k: number }[] = []; const lika = (a?: number, b?: number, e = 0.08) => a !== undefined && b !== undefined && Math.abs(a - b) < e; const i = (E: Ande, y: number) => Math.abs(E.P[1] - y);
    if (lika(A.over, B.over)) { const y = A.over! - FLOOR_T - HAL; V1.push({ y, golv: false, k: i(A, y) + i(B, y) }); } if (!A.tak && !B.tak && lika(A.under, B.under, A.mark && B.mark ? 1.7 : 0.08)) V1.push({ y: 0, golv: true, k: i(A, A.under) + i(B, B.under) });
    for (const [E, F] of [[A, B], [B, A]] as const) if (!F.tak && lika(E.over, F.under)) { const y = E.over! - FLOOR_T - HAL; V1.push({ y, golv: false, k: i(E, y) + i(F, y) }); }
    return V1.sort((a, b) => a.k - b.k)[0]; }; let v = val();
    /* olika våningar: till väggen och rakt ner längs den, genom bjälklagen, tills båda är på samma golv */
    if (!v) for (const E of [A, B]) if (E.tak && E.over !== undefined && tillVagg(E) && (v = val())) break;
    if (!v) { const [E, F] = A.under > B.under ? [A, B] : [B, A]; for (let j = 0; j < 6 && !v && !E.tak && E.under - F.under > 0.5 && tillVagg(E); j++) { const [x, , z] = E.P, G = golv(x, E.under - 0.4, z); E.fore = [...E.fore, E.P]; E.P = [x, G.y + 0.3, z]; E.under = G.y; E.mark = G.mark; E.over = over(x, G.y + 0.3, z); v = val(); } }
    if (v && !v.golv) { stolpe(A, B.P); stolpe(B, A.P); const a: V = [A.P[0], v.y, A.P[2]], b: V = [B.P[0], v.y, B.P[2]], h = horn(a, b); L = [A.P, a, ...h, b, B.P]; const q = [a, ...h, b]; for (let j = 1; j < q.length; j++) klamma.push([q[j - 1]!, q[j]!]); }
    else if (v) {
      /* står båda ändarna vid en vägg går sladden rätt över golvet, annars ligger den lite slingrigt */
      const y = Math.max(A.under, B.under) + 0.3, a: V = [A.P[0], A.under + 0.4, A.P[2]], b: V = [B.P[0], B.under + 0.4, B.P[2]], h = vagg(a[0], a[2], a[1]) < 0.45 && vagg(b[0], b[2], b[1]) < 0.45 && Math.min(Math.abs(a[0] - b[0]), Math.abs(a[2] - b[2])) > 0.3 ? horn(a, b) : [], S = [a, ...h, b]; L = [A.P]; let f = A.under;
      for (let e = 1; e < S.length; e++) { const p = S[e - 1]!, q = S[e]!, dx = q[0] - p[0], dz = q[2] - p[2], l = Math.sqrt(dx * dx + dz * dz), n = Math.max(1, Math.ceil(l / 0.3)), w = h.length ? 0 : Math.min(0.09, l * 0.035) * (id % 2 ? 1 : -1);
        for (let j = e > 1 ? 1 : 0; j <= n; j++) { const t = j / n, s = Math.sin(t * Math.PI * 2) * w, x = p[0] + dx * t + (dz / (l || 1)) * s, z = p[2] + dz * t - (dx / (l || 1)) * s, G = golv(x, y, z).y; if (j && Math.abs(G - f) > 0.12) L.push([x, Math.min(G, f) + HAL, z]); L.push([x, G + HAL, z]); f = G; } } L.push(B.P);
    } else { const a = A.P, b = B.P, l = len(a, b), sag = Math.min(0.5, l * 0.08); L = []; for (let j = 0; j <= 8; j++) { const t = j / 8; L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); } }
    /* väggsaker: sladden kommer fram vid kanten, inte framför */
    for (const [E, i, j] of [[A, 0, 1], [B, L.length - 1, L.length - 2]] as const) if (E.vagg) { const q = L[j]![1] - E.P[1], k = DEPLOY[E.d.k]!.h / 2 - 0.02; if (Math.abs(q) > k) L[i] = [E.P[0], E.P[1] + Math.sign(q) * k, E.P[2]]; }
    if (A.fore.length) { const q = A.fore.at(-1)!; klamma.push([q, [q[0], A.under, q[2]]]); L = [...A.fore, ...L]; } if (B.fore.length) { const q = B.fore.at(-1)!; klamma.push([q, [q[0], B.under, q[2]]]); L = [...L, ...[...B.fore].reverse()]; }
    g.m({ c: d.p > 0.3 || o.p > 0.3 ? 0xe06a1c : 0x2a2d31, l: 'rubber', r: 0.55 }); g.tube(runda(L, 0.06), R, 6); g.m({ c: 0x23262a, r: 0.6 }); for (const [a, b] of klamma) { const l = len(a, b), n = Math.floor(l / 0.9); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; g.box(0.034, 0.024, 0.034, 0, { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t - 0.012, z: a[2] + (b[2] - a[2]) * t }); } } ngn = true;
  }
  return ngn ? g : null;
}
