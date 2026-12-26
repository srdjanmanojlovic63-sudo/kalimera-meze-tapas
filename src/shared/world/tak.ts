/** Taken på husen. Samma siffror används när taken ritas, när man går på dem, när ljuset räknas och när bottarna letar väg.
 *  Takets egna riktningar: lx längs nocken och lz tvärs över den. Alla höjder är världens. */
import { Rng } from '../rng.ts';
import { boxShape, F_BRANT, F_MOVE, F_SOLID, rampShape, triShape, type Shape, type SurfaceMat } from './collide.ts';
import type { Building, Shell } from './types.ts';

export interface Tak {
  k: 'platt' | 'sadel' | 'valm' | 'mansard' | 'sag';
  x: number; z: number; yaw: number; c: number; n: number;
  /** halva måtten till väggarnas utsida */ hw: number; hd: number;
  /** väggarnas överkant */ H: number;
  /** ytan närmast väggen: det platta takets yta, takfotens höjd (valm) eller samma som H */ y: number;
  /** lutning, höjd per meter */ lut: number;
  topp: number;
  /** halva måtten med taksprång, och halva nocken */ X: number; Z: number; rx: number;
  /** mansard: brottet mellan den branta och den flacka delen */ X1: number; Z1: number; y1: number; lut2: number;
  /** krönets höjd över ett platt tak */ krans: number;
  plat: boolean;
  b: Building | null; s: Shell | null;
}

/** Så här mycket sticker taket ut utanför väggen, och så tjockt är krönet på platta tak. */
export const SPRANG = 0.3, SPRANG_STUGA = 0.45, KRANS_T = 0.28;
const HP = Math.PI / 2;
export const stuga = (b: Building): boolean => b.style === 'falu' || b.style === 'villa' || b.style === 'boat' || b.style === 'barn' || b.style === 'church';
/** Falsad plåt i stället för tegelpannor. */
export const platTak = (b: Building): boolean => b.style === 'church' || b.style === 'ind' || (b.style === 'plaster' && b.roofTint === 0x33383f) || b.roofTint === 0x5f8f7f;

const tom = (x: number, z: number, yaw: number, hw: number, hd: number, H: number): Tak => ({ k: 'platt', x, z, yaw, c: Math.cos(yaw), n: Math.sin(yaw), hw, hd, H, y: H, lut: 0, topp: H, X: hw, Z: hd, rx: 0, X1: 0, Z1: 0, y1: H, lut2: 0, krans: 0, plat: false, b: null, s: null });

export function takPa(b: Building): Tak {
  const zr = b.ridge === 'z' && b.roof !== 'flat' && b.roof !== 'saw', hw = (zr ? b.d : b.w) / 2, hd = (zr ? b.w : b.d) / 2, H = b.y0 + b.h, t = tom(b.x, b.z, b.yaw + (zr ? HP : 0), hw, hd, H); t.b = b; t.plat = platTak(b);
  if (b.roof === 'flat') { const ind = b.style === 'ind'; t.y = t.topp = H + (ind ? 0.05 : 0.1); t.krans = ind ? 0.22 : 0.54; t.plat = false; }
  else if (b.roof === 'saw') { t.k = 'sag'; t.lut = 2 / (b.w / 4); t.topp = H + 2; }
  else if (b.roof === 'gable') { const cot = stuga(b), ov = cot ? SPRANG_STUGA : SPRANG; t.k = 'sadel'; t.lut = b.style === 'church' ? 1.25 : b.style === 'boat' ? 0.95 : cot ? 0.85 : 0.72; t.topp = H + hd * t.lut; t.X = hw + ov; t.Z = hd + ov; t.rx = hw; }
  else if (b.roof === 'hip') { t.k = 'valm'; const rise = Math.min(hw, hd) * 0.62; t.X = hw + SPRANG; t.Z = hd + SPRANG; t.y = H - 0.02; t.lut = (rise + 0.02) / t.Z; t.topp = H + rise; t.rx = Math.max(0, t.X - t.Z); }
  else { t.k = 'mansard'; const u = SPRANG * 0.6; t.X = hw + u; t.Z = hd + u; t.X1 = hw - 1.15; t.Z1 = hd - 1.15; t.lut = 2.5 / (1.15 + u); t.y1 = H + 2.5; t.topp = t.y1 + t.Z1 * 0.36; t.rx = Math.max(0.2, t.X1 - t.Z1); t.lut2 = (t.topp - t.y1) / (t.X1 - t.rx); }
  return t;
}
/** Lokaler med eget tak: macken och skroten är platta, de andra har sadeltak. */
export function takPaLokal(s: Shell): Tak | null {
  if (!s.roofed) return null; if (s.style === 'modern' || s.kind === 'skrot') { const t = tom(s.x, s.z, s.yaw, s.w / 2, s.d / 2, s.y + s.h); t.s = s; t.y = t.topp = s.y + s.h + 0.14; t.krans = 0.18; return t; }
  const cot = s.style === 'falu' || s.style === 'boat' || s.style === 'villa', hw = s.w / 2 + 0.15, hd = s.d / 2 + 0.15, H = s.y + s.h + 0.02, t = tom(s.x, s.z, s.yaw, hw, hd, H); t.s = s; t.k = 'sadel'; t.lut = s.kind === 'lager' ? 0.42 : cot ? 0.8 : 0.5; t.topp = H + hd * t.lut; t.X = hw + 0.5; t.Z = hd + 0.5; t.rx = hw; t.plat = s.kind === 'lager' || s.kind === 'gomstalle'; return t;
}

export const takLokal = (t: Tak, x: number, z: number): [number, number] => { const dx = x - t.x, dz = z - t.z; return [dx * t.c - dz * t.n, dx * t.n + dz * t.c]; };
export const takVarld = (t: Tak, lx: number, lz: number): [number, number] => [t.x + lx * t.c + lz * t.n, t.z - lx * t.n + lz * t.c];
/** Ytans höjd i takets egna mått. Utanför väggarna fortsätter ett lutande tak neråt som taksprånget gör. */
export function takYta(t: Tak, lx: number, lz: number): number {
  const ax = Math.abs(lx), az = Math.abs(lz);
  switch (t.k) {
    case 'platt': return t.y;
    case 'sadel': return t.H + t.lut * (t.hd - az);
    case 'valm': return Math.min(t.topp, t.y + t.lut * Math.min(t.Z - az, t.X - ax));
    case 'mansard': return ax <= t.X1 && az <= t.Z1 ? Math.min(t.topp, t.y1 + Math.min((t.Z1 - az) * 0.36, (t.X1 - ax) * t.lut2)) : t.H + t.lut * Math.min(t.Z - az, t.X - ax);
    case 'sag': { const sw = t.hw / 2, f = Math.min(3.9999, Math.max(0, (lx + t.hw) / sw)); return t.H + (f - Math.floor(f)) * 2; }
  }
}
export const inomTak = (t: Tak, lx: number, lz: number, m = 0): boolean => Math.abs(lx) <= t.hw + m && Math.abs(lz) <= t.hd + m;
/** Takets höjd i en punkt på kartan, eller −Infinity utanför. */
export function takHojd(t: Tak, x: number, z: number): number { const [lx, lz] = takLokal(t, x, z); return inomTak(t, lx, lz) ? takYta(t, lx, lz) : -Infinity; }

/** Det som sticker upp ur taket och hör till huset. x och z i takets mått, y = foten i världen, ry = hållet framsidan vänder. */
export interface TakSak { k: 'skorsten' | 'kupa' | 'mkupa'; x: number; y: number; z: number; ry: number; w: number }
/** En plats på taket som måste vara fri: där en stege, en bro eller en lina kommer upp. */
export interface Fritt { x: number; z: number; /** så långt runt om får inget sticka upp */ r: number; /** halva öppningen i krönet eller räcket, 0 = ingen */ b: number }

export function takSaker(t: Tak, fritt: readonly Fritt[] = []): TakSak[] {
  const b = t.b, ut: TakSak[] = []; if (t.k === 'platt' || t.k === 'sag') return ut; if (!b) { const s = t.s!; if (s.style === 'falu' || s.style === 'boat' || s.style === 'villa') ut.push({ k: 'skorsten', x: t.hw * 0.45, y: t.topp - 0.7, z: 0.4, ry: 0, w: 0.62 }); return ut; } const r = new Rng(b.seed * 3 + 41), cot = stuga(b), F = fritt.map((f) => { const [x, z] = takLokal(t, f.x, f.z); return { x, z, r: f.r }; });
  const fri = (x: number, z: number, m: number) => !F.some((f) => (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z) < (f.r + m) * (f.r + m));
  /** Skorstenen flyttas längs nocken tills den inte står i vägen. */
  const pipa = (x: number, z: number, y: number, max: number) => { for (let q = 0; q <= max * 4; q++) { const u = x + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.5; if (Math.abs(u) > max || !fri(u, z, 0.75)) continue; ut.push({ k: 'skorsten', x: u, y, z, ry: 0, w: cot ? 0.62 : 0.8 }); return; } };
  if (t.k === 'sadel') {
    if (b.style !== 'church' && b.style !== 'barn' && b.style !== 'boat' && b.style !== 'ind') pipa(r.range(-t.hw * 0.4, t.hw * 0.4), t.hd * 0.12, t.topp - 0.6, t.hw - 1.4);
    if (!cot && b.floors > 1) { const n = Math.floor((t.hw * 2 - 2) / 3.6), z = t.hd * 0.72, y = t.H + t.hd * 0.28 * t.lut; for (const q of [1, -1]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 3.6; if (fri(x, q * (z - 0.7), 1)) ut.push({ k: 'kupa', x, y, z: q * z, ry: q > 0 ? 0 : Math.PI, w: 1.2 }); } }
  } else if (t.k === 'valm') { pipa(t.rx * 0.4, -0.6, t.topp - 0.9, Math.max(0.6, t.rx)); pipa(-t.rx * 0.6, 0.6, t.topp - 0.9, Math.max(0.6, t.rx)); }
  else {
    pipa(t.rx * 0.5 + 0.4, 0.5, t.topp - 0.9, t.X1 - 1); pipa(-t.rx * 0.7 - 0.4, -0.5, t.topp - 0.9, t.X1 - 1);
    for (const [ry, len, dep] of [[0, t.X * 2, t.hd], [Math.PI, t.X * 2, t.hd], [HP, t.Z * 2, t.hw], [-HP, t.Z * 2, t.hw]] as const) { const n = Math.floor((len - 1.4) / 2.7), c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 2.7, v = dep - 0.32, x = u * c + v * s, z = -u * s + v * c; if (fri(x, z, 0.85)) ut.push({ k: 'mkupa', x, y: t.H + 0.45, z, ry, w: 1.3 }); } }
  }
  return ut;
}

/** Krönets bitar runt ett platt tak i takets mått: [mitt x, mitt z, halv längd, längs x?]. Där det ska vara fritt blir det en öppning. */
export function krans(t: Tak, fritt: readonly Fritt[]): [number, number, number, boolean][] {
  const ut: [number, number, number, boolean][] = []; if (t.k !== 'platt' || !t.krans) return ut; const F = fritt.map((f) => { const [x, z] = takLokal(t, f.x, f.z); return { x, z, r: f.b }; }).filter((f) => f.r > 0), h = KRANS_T / 2;
  for (const [lx, L, at] of [[true, t.hw, t.hd - h], [true, t.hw, h - t.hd], [false, t.hd - KRANS_T, t.hw - h], [false, t.hd - KRANS_T, h - t.hw]] as const) {
    const hal = F.filter((f) => Math.abs((lx ? f.z : f.x) - at) < 0.9).map((f) => [(lx ? f.x : f.z) - f.r, (lx ? f.x : f.z) + f.r] as const).sort((a, b) => a[0] - b[0]); let a = -L;
    for (const [p, q] of [...hal, [L, L] as const]) { const e = Math.min(p, L); if (e - a > 0.05) ut.push(lx ? [(a + e) / 2, at, (e - a) / 2, true] : [at, (a + e) / 2, (e - a) / 2, false]); a = Math.max(a, q); }
  }
  return ut;
}

/** Snöräcken en bit in från takfoten på stadens lutande tak, och runt den flacka delen på mansardtak. x, y, z = mitten i takets mått, L = halva längden, ry = hållet mot kanten, lut = takets lutning där. */
export interface Rasskydd { x: number; y: number; z: number; ry: number; L: number; lut: number }
export function rasskydd(t: Tak, fritt: readonly Fritt[]): Rasskydd[] {
  const ut: Rasskydd[] = []; if (t.k === 'platt' || t.k === 'sag' || (t.b && stuga(t.b)) || (t.s && t.s.kind !== 'lager')) return ut; const F = fritt.map((f) => { const [x, z] = takLokal(t, f.x, f.z); return { x, z, r: f.b }; }).filter((f) => f.r > 0), man = t.k === 'mansard', hw = man ? t.X1 - 0.08 : t.hw - 0.4, hd = man ? t.Z1 - 0.08 : t.hd - 0.4;
  for (const [ry, L, at] of [[0, man ? hw : t.k === 'sadel' ? t.hw - 0.15 : hw, hd], [Math.PI, man ? hw : t.k === 'sadel' ? t.hw - 0.15 : hw, hd], [HP, hd, hw], [-HP, hd, hw]] as const) {
    if (t.k === 'sadel' && ry !== 0 && ry !== Math.PI) continue; const c = Math.cos(ry), s = Math.sin(ry); const hal = F.map((f) => ({ u: f.x * c - f.z * s, v: f.x * s + f.z * c, r: f.r })).filter((f) => Math.abs(f.v - at) < 1).map((f) => [f.u - f.r, f.u + f.r] as const).sort((a, b) => a[0] - b[0]); let a = -L;
    for (const [p, q] of [...hal, [L, L] as const]) { const e = Math.min(p, L); if (e - a > 0.5) { const u = (a + e) / 2, x = u * c + at * s, z = -u * s + at * c; ut.push({ x, z, y: takYta(t, x, z), ry, L: (e - a) / 2, lut: man ? (Math.abs(c) > 0.5 ? 0.36 : t.lut2) : t.lut }); } a = Math.max(a, q); }
  }
  return ut;
}

/** Allt man går på och slår i uppe på taket. */
export function takFormer(t: Tak, fritt: readonly Fritt[] = []): Shape[] {
  const ut: Shape[] = [], mat: SurfaceMat = t.k === 'platt' ? 'dirt' : t.plat ? 'metal' : 'stone';
  const lada = (lx: number, lz: number, y0: number, y1: number, hx: number, hz: number, ry = 0, m: SurfaceMat = mat, f = F_SOLID) => { const [x, z] = takVarld(t, lx, lz); ut.push(boxShape(x, z, y0, y1, hx, hz, t.yaw + ry, f, m)); };
  /** Sluttar uppåt åt hållet ry (0 = +lz). */
  const ramp = (lx: number, lz: number, ya: number, yb: number, hx: number, hz: number, ry: number, f = F_SOLID, bas = ya, m: SurfaceMat = mat) => { const [x, z] = takVarld(t, lx, lz), s = rampShape(x, z, ya, yb, hx, hz, t.yaw + ry, 0, f, m); s.y0 = bas; ut.push(s); };
  /** Trekant med tre hörn i takets mått. Höjden är yta(lx, lz), som stiger åt hållet ry. */
  const tri = (P: readonly [number, number][], ry: number, lut: number, yta: (x: number, z: number) => number, bas: number, f = F_SOLID) => {
    const mx = (P[0]![0] + P[1]![0] + P[2]![0]) / 3, mz = (P[0]![1] + P[1]![1] + P[2]![1]) / 3, c = Math.cos(ry), s = Math.sin(ry), q = P.map(([x, z]) => [(x - mx) * c - (z - mz) * s, (x - mx) * s + (z - mz) * c] as [number, number]);
    /* hörnen ska gå åt det håll som krockarna räknar med */ if ((q[1]![0] - q[0]![0]) * (q[2]![1] - q[0]![1]) - (q[1]![1] - q[0]![1]) * (q[2]![0] - q[0]![0]) < 0) q.reverse(); const [x, z] = takVarld(t, mx, mz), o = triShape(x, z, bas, yta(mx, mz), q.flat(), t.yaw + ry, f, mat); o.slope = lut * o.hz; ut.push(o);
  };
  const yta = (x: number, z: number) => takYta(t, x, z);
  /** Fyra fall som möts i en nock: rektangel hw × hd, halva nocken rx. */
  const fall = (hw: number, hd: number, rx: number, lz: number, lx: number, y: (x: number, z: number) => number, bas: number) => { const top = y(0, 0); for (const q of [1, -1]) { if (rx > 0.01) ramp(0, (q * hd) / 2, y(0, hd), top, rx, hd / 2, q > 0 ? Math.PI : 0, F_SOLID, bas); for (const s of [1, -1]) tri([[s * rx, 0], [s * rx, q * hd], [s * hw, q * hd]], q > 0 ? Math.PI : 0, lz, (_, z) => y(0, z), bas); } for (const s of [1, -1]) tri([[s * rx, 0], [s * hw, hd], [s * hw, -hd]], s > 0 ? -HP : HP, lx, (x) => y(x, 0), bas); };
  if (t.k === 'platt') { lada(0, 0, t.H - 0.3, t.y, t.hw, t.hd); if (t.s) ut[0]!.y0 = t.H; for (const [x, z, L, lx] of krans(t, fritt)) lada(x, z, t.y, t.y + t.krans, lx ? L : KRANS_T / 2, lx ? KRANS_T / 2 : L, 0, 'stone'); }
  else if (t.k === 'sadel') { for (const q of [1, -1]) ramp(0, (q * t.hd) / 2, t.H, t.topp, t.hw, t.hd / 2, q > 0 ? Math.PI : 0, F_SOLID | (t.lut > 1.1 ? F_BRANT : 0)); }
  else if (t.k === 'valm') fall(t.hw, t.hd, t.rx, t.lut, t.lut, yta, t.H - 0.1);
  else if (t.k === 'sag') { const sw = t.hw / 2; for (let i = 0; i < 4; i++) ramp(-t.hw + (i + 0.5) * sw, 0, t.H, t.H + 2, t.hd, sw / 2, HP, F_SOLID, t.H - 0.1); }
  else {
    const f = F_SOLID | F_BRANT, yv = t.H + t.lut * (t.Z - t.hd), bz = (t.hd - t.Z1) / 2, bas = t.H - 0.1; lada(0, 0, bas, t.y1, t.X1, t.Z1); fall(t.X1, t.Z1, t.rx, 0.36, t.lut2, yta, t.y1 - 0.1);
    for (const q of [1, -1]) { ramp(0, q * (t.Z1 + bz), yv, t.y1, t.X1, bz, q > 0 ? Math.PI : 0, f, bas); ramp(q * (t.X1 + bz), 0, yv, t.y1, t.Z1, bz, q > 0 ? -HP : HP, f, bas); for (const s of [1, -1]) { tri([[s * t.X1, q * t.Z1], [s * t.X1, q * t.hd], [s * t.hw, q * t.hd]], q > 0 ? Math.PI : 0, t.lut, (_, z) => t.H + t.lut * (t.Z - Math.abs(z)), bas, f); tri([[s * t.X1, q * t.Z1], [s * t.hw, q * t.Z1], [s * t.hw, q * t.hd]], s > 0 ? -HP : HP, t.lut, (x) => t.H + t.lut * (t.X - Math.abs(x)), bas, f); } }
  }
  /* räcket är lite högre än det ser ut: den som kommer uppifrån har fötterna högre än räckets fot */ for (const s of rasskydd(t, fritt)) lada(s.x, s.z, s.y - 0.1, s.y + 0.6 + s.lut * 0.36, s.L, 0.03, s.ry, 'metal', F_MOVE);
  for (const s of takSaker(t, fritt)) {
    const c = Math.cos(s.ry), n = Math.sin(s.ry); if (s.k === 'skorsten') lada(s.x, s.z, s.y, s.y + 1.86, s.w / 2 + 0.03, s.w * 0.4 + 0.03, 0, 'stone'); /* kupans lilla tak stiger in mot nocken */
    else if (s.k === 'kupa') ramp(s.x - 0.78 * n, s.z - 0.78 * c, s.y + 1.24, s.y + 1.58, 0.68, 0.95, s.ry + Math.PI, F_SOLID, s.y - 0.3); else lada(s.x - 0.55 * n, s.z - 0.55 * c, s.y - 0.4, s.y + 1.78, 0.68, 0.76, s.ry);
  }
  return ut;
}
