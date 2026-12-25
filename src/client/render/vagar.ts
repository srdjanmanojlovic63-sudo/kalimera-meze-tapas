import type { MapData } from '../../shared/world/types.ts';
import { CITY, STREETS_H, STREETS_V } from '../../shared/world/map.ts';
import { FL_GROUND, FL_NIGHT, type Geo } from './geo.ts';
import { markY } from './terrain.ts';

/** Landsvägarna: målade linjer som följer marken, och kantstolpar med reflexer. Bara utseende, inget man krockar med. */
type Bana = { x: number; z: number; s: number }[];
type Stycke = { P: Bana; w: number; asf: boolean; L: number };
const VIT = 0xe9e6dc, LYFT = 0.022;

/** Mjuk kurva genom vägens punkter, ungefär en punkt per halvmeter, med vägsträckan i s. */
function mjuk(p: { x: number; z: number }[]): Bana {
  const out: Bana = []; let s = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!, n = Math.max(1, Math.ceil(Math.sqrt((c.x - b.x) ** 2 + (c.z - b.z) ** 2) / 0.5));
    for (let k = 0; k < n + (i === p.length - 2 ? 1 : 0); k++) {
      const t = k / n, f = (q0: number, q1: number, q2: number, q3: number) => 0.5 * (2 * q1 + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (3 * q1 - q0 - 3 * q2 + q3) * t * t * t), x = f(a.x, b.x, c.x, d.x), z = f(a.z, b.z, c.z, d.z), q = out[out.length - 1];
      if (q) s += Math.sqrt((x - q.x) ** 2 + (z - q.z) ** 2); out.push({ x, z, s });
    }
  }
  return out;
}
/** Punkt på vägen vid sträckan s, u meter åt höger sett i vägens riktning, och riktningen där. */
function vid(P: Bana, s: number, u: number): [x: number, z: number, dx: number, dz: number] {
  let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m]!.s <= s) lo = m; else hi = m; }
  const a = P[lo]!, b = P[hi]!, t = Math.min(1, Math.max(0, (s - a.s) / Math.max(1e-6, b.s - a.s))), p = P[Math.max(0, lo - 2)]!, q = P[Math.min(P.length - 1, hi + 2)]!, l = Math.sqrt((q.x - p.x) ** 2 + (q.z - p.z) ** 2) || 1, dx = (q.x - p.x) / l, dz = (q.z - p.z) / l;
  return [a.x + (b.x - a.x) * t - dz * u, a.z + (b.z - a.z) * t + dx * u, dx, dz];
}

export function vagar(m: MapData, ruta: (x: number, z: number) => Geo): void {
  const V: Stycke[] = m.roads.map((r) => { const P = mjuk(r.pts); return { P, w: r.w, asf: r.kind === 'asphalt', L: P[P.length - 1]!.s }; });
  /** Hur långt utanför någon annan vägs kant punkten ligger (minus = inne på den vägen). */
  const annan = (x: number, z: number, jag: Stycke, bara?: boolean) => { let d = 1e9; for (const o of V) { if (o === jag || (bara && !o.asf)) continue; for (let i = 0; i < o.P.length; i += 2) { const q = o.P[i]!, e = Math.abs(q.x - x) + Math.abs(q.z - z); if (e > 40) { i += Math.floor(e / 2) & ~1; continue; } d = Math.min(d, Math.sqrt((q.x - x) ** 2 + (q.z - z) ** 2) - o.w / 2); } } return d; };
  const stad = (x: number, z: number) => Math.max(CITY.x0 - x, x - CITY.x1, 9 - z);
  /** Målad linje från s0 till s1 på avståndet u från mitten. */
  const linje = (v: Stycke, s0: number, s1: number, u: number, b: number) => {
    const n = Math.max(1, Math.round((s1 - s0) / 0.75)), y = (x: number, z: number) => markY(m, x, z) + LYFT;
    for (let i = 0; i < n; i++) {
      const a = s0 + ((s1 - s0) * i) / n, c = s0 + ((s1 - s0) * (i + 1)) / n, [ax, az] = vid(v.P, a, u - b / 2), [bx, bz] = vid(v.P, a, u + b / 2), [cx, cz] = vid(v.P, c, u + b / 2), [dx, dz] = vid(v.P, c, u - b / 2), g = ruta(ax, az);
      g.m({ c: VIT, l: 'paint', r: 0.75, f: FL_GROUND }); g.quad([ax, y(ax, az), az], [bx, y(bx, bz), bz], [cx, y(cx, cz), cz], [dx, y(dx, dz), dz], u, a, u + b, c);
    }
  };
  for (const v of V) {
    if (!v.asf) continue;
    // Mittlinje: tre meter målat, sex meter lucka. Kantlinjer: en meter målat, två meter lucka
    for (let s = 1; s + 3 < v.L; s += 9) { const [x, z] = vid(v.P, s + 1.5, 0); if (stad(x, z) > 2.6 && annan(x, z, v, true) > 2.5) linje(v, s, s + 3, 0, 0.12); }
    for (const u of [-1, 1]) for (let s = 0.5; s + 1 < v.L; s += 3) { const [x, z] = vid(v.P, s + 0.5, u * (v.w / 2 - 0.34)); if (stad(x, z) > 2.2 && annan(x, z, v) > 1) linje(v, s, s + 1, u * (v.w / 2 - 0.34), 0.11); }
    // Stopplinje i körfältet där landsvägen möter stadens gata
    for (const e of [0, 1]) { const f = (k: number) => (e ? v.L - k : k); let k = 0; while (k < 14 && stad(...(vid(v.P, f(k), 0).slice(0, 2) as [number, number])) < 1.5) k += 0.25; const [x, z] = vid(v.P, f(k), 0); if (k > 0 && k < 14 && stad(x, z) < 4) { const h = e ? 1 : -1, s0 = f(k), n = 6, w = v.w / 2 - 0.55; for (let i = 0; i < n; i++) { const u = h * (0.2 + (w * (i + 0.5)) / n); linje(v, s0 - 0.17, s0 + 0.17, u, w / n + 0.004); } } }
  }
  // Kantstolpar var 22:a meter på båda sidor, utom i byar, vägskäl och där något annat står
  const upptaget = [...m.props.filter((p) => p.t !== 'bush'), ...m.doors, ...m.cars, ...m.trees, ...m.rocks, ...m.poles, ...m.scraps, ...m.loot].map((p) => ({ x: p.x, z: p.z }));
  const ledigt = (x: number, z: number) => !upptaget.some((p) => Math.abs(p.x - x) < 1.6 && Math.abs(p.z - z) < 1.6) && !m.shells.some((q) => Math.abs(q.x - x) < q.w / 2 + 2 && Math.abs(q.z - z) < q.d / 2 + 2) && !m.buildings.some((q) => Math.abs(q.x - x) < q.w / 2 + 1 && Math.abs(q.z - z) < q.d / 2 + 1);
  /** (dx, dz) = färdriktningen: reflexerna sitter på fram- och baksidan. */
  const stolpe = (x: number, z: number, dx: number, dz: number, u: number) => {
    const g = ruta(x, z); g.push().t(x, markY(m, x, z) - 0.05, z).ry(Math.atan2(dx, dz)).rz(((x * 7.3 + z * 3.1) % 1) * 0.05);
    g.m({ c: 0xeeece4, l: 'flat', r: 0.55 }); g.box(0.13, 1.0, 0.05, 0.02);
    g.m({ c: 0x1d2023, l: 'flat', r: 0.6 }); g.box(0.136, 0.24, 0.056, 0.02, { y: 0.71 });
    for (const s of [-1, 1]) { g.m({ c: s === u ? 0xfff3d6 : 0xffb33c, l: 'flat', r: 0.2, e: 2.6, f: FL_NIGHT }); g.box(0.055, 0.15, 0.006, 0, { y: 0.755, z: s * 0.031 }); }
    g.pop();
  };
  for (const v of V) if (v.asf) for (const u of [-1, 1]) for (let s = 14; s < v.L - 8; s += 22) {
    const [x, z, dx, dz] = vid(v.P, s, u * (v.w / 2 + 1.15)); if (stad(x, z) < 6 || annan(x, z, v) < 3 || !ledigt(x, z) || m.villages.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r * 0.85) ** 2)) continue;
    stolpe(x, z, dx, dz, u);
  }
  // Längs stadens ytterkant
  const kant = (x: number, z: number, dx: number, dz: number, u: number) => { if (annan(x, z, V[0]!) > 3 && stadNara(V[0]!, x, z) > 3 && ledigt(x, z)) stolpe(x, z, dx, dz, u); };
  for (let x = CITY.x0 + 8; x < CITY.x1 - 4; x += 18) kant(x, 9 - 3.9, 1, 0, -1);
  for (let z = 22; z < 196; z += 18) { kant(CITY.x0 - 0.9, z, 0, 1, 1); kant(CITY.x1 + 0.9, z, 0, 1, -1); }
}
function stadNara(v: Stycke, x: number, z: number): number { let d = 1e9; for (const q of v.P) d = Math.min(d, Math.sqrt((q.x - x) ** 2 + (q.z - z) ** 2)); return d - v.w / 2; }

/** Heldragna kantlinjer på stadens yttersta gator, med lucka där landsvägarna kommer in. */
export function ytterkant(m: MapData, line: (x: number, z: number, w: number, d: number) => void): void {
  const fri = (x: number, z: number) => !m.roads.some((r) => r.pts.some((p) => Math.abs(p.x - x) < r.w / 2 + 2.6 && Math.abs(p.z - z) < r.w / 2 + 2.6)), H = STREETS_H[0]!, z0 = H.z - H.w / 2 + 0.3, vx = STREETS_V[0]!.x - STREETS_V[0]!.w / 2 + 0.3, ox = STREETS_V[4]!.x + STREETS_V[4]!.w / 2 - 0.3;
  for (let x = vx; x < ox - 0.1; x += 3) { const e = Math.min(x + 3, ox); if (fri((x + e) / 2, z0)) line((x + e) / 2, z0, e - x, 0.13); }
  for (const x of [vx, ox]) for (let z = z0; z < 199; z += 3) if (fri(x, z + 1.5)) line(x, z + 1.5, 0.13, 3);
}
