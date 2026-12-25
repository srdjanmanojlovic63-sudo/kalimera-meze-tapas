/** Träden: gran, tall, björk och stadslind. Stammar och grenar är rör med egen radie, barr och löv är böjda nät och kort med mjuka normaler. */
import * as THREE from 'three';
import { mixc } from './geo.ts';
import { Leaf, blob } from './nature.ts';
import { Rng } from '../../shared/rng.ts';
import { clamp, lerp } from '../../shared/math.ts';

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, GYL = 2.39996, smooth = (x: number) => x * x * (3 - 2 * x);

/** Stammens mittlinje: mjuk S-kurva. ger [x, y, z] vid höjden y */
type Linje = (y: number) => [number, number, number];
const linje = (r: Rng, H: number, lut: number, sving: number): Linje => { const a = r.range(0, TAU), b = r.range(0, TAU), f = r.range(3, 4.6), x = Math.cos(a) * lut, z = Math.sin(a) * lut, sx = Math.cos(b) * sving, sz = Math.sin(b) * sving; return (y) => { const t = clamp(y / H, 0, 1), s = Math.sin(t * f) * t * (1.3 - t); return [x * t * t + sx * s, y, z * t * t + sz * s]; }; };
/** Stam med rotben: radien sväller ner mot marken. */
const stam = (L: Leaf, l: Linje, H: number, r0: number, r1: number, rows: number, seg: number, c: (y: number) => number, a = 255) => { const P: number[][] = []; for (let i = 0; i <= rows; i++) { const t = i / rows, y = -0.35 + (H + 0.35) * t ** 1.25, [x, , z] = l(Math.max(0, y)), R = lerp(r0, r1, clamp(y / H, 0, 1) ** 0.9) * (1 + 0.75 * Math.exp(-Math.max(0, y + 0.1) * 3.4)); P.push([x, y, z, R]); } L.ror(P, seg, c, a); };

/** Gran: varv av böjda grenar som hänger och lyfter i spetsen, runt en mörk kärna. */
function gran(L: Leaf, r: Rng, v: number, lod: number): void {
  const H = [12.4, 10.4, 11.4][v]! + r.range(-0.3, 0.3), R0 = [2.55, 2.1, 2.9][v]!, y0 = [1.30, 1.05, 1.85][v]!, top = H - 0.8, l = linje(r, H, 0.25, 0.06), W = 17, cols = [[0x44694a, 0x3b5f45, 0x4c734d], [0x3f6750, 0x386049, 0x487355], [0x4a6b45, 0x41613f, 0x54764a]][v]!;
  stam(L, l, H * 0.94, 0.21, 0.04, lod ? 3 : 7, lod ? 5 : 8, (y) => mixc(0x6d5343, 0x7a5a45, clamp(y / 5, 0, 1)));
  const vidd = (y: number) => { const t = clamp((y - y0) / (top - y0), 0, 1); return (1 - t) ** 0.88 * R0 * (0.9 + 0.1 * smooth(clamp(t * 6, 0, 1))) + 0.3; };
  // Mörk kärna: gör granen tät utan att den behöver fler grenar
  const K: number[][] = []; for (let i = 0; i <= (lod ? 1 : 3); i++) { const y = lerp(y0 + 0.25, top - 0.3, i / (lod ? 1 : 3)), [x, , z] = l(y); K.push([x, y, z, vidd(y) * (lod ? 0.42 : 0.27)]); } const kn = L.pos.length / 3; L.ror(K, lod ? 5 : 7, () => 0x213a2c, 0); for (let i = kn; i < L.pos.length / 3; i++) { L.uv[i * 2] = 0.875; L.uv[i * 2 + 1] = 0.75; }
  // Långt bort: tio kjolar av sex grenar var räcker och täcker hela vägen runt
  if (lod) for (let i = 0; i < 10; i++) { const t = 1 - (1 - i / 9) ** 1.2, y = lerp(y0, top, t), [cx, , cz] = l(y), R = vidd(y) * 1.05, dr = R * 0.56 + 0.34, a0 = i * 0.61; for (let j = 0; j < 6; j++) { const a = a0 + (j / 6) * TAU, q = r.range(0.86, 1.14), yy = y + r.range(-0.12, 0.12), w = 0.62, P: number[][][] = [[-1, 1].map((k) => [cx + Math.sin(a + k * w) * R * 0.16, yy, cz + Math.cos(a + k * w) * R * 0.16]), [-1, 1].map((k) => [cx + Math.sin(a + k * w * 0.94) * R * q, yy - dr, cz + Math.cos(a + k * w * 0.94) * R * q])]; L.net(P, 1, (x, Y, z) => V3((x - cx) * 0.9, 0.55 * R + (Y - y) * 0.4, (z - cz) * 0.9).normalize(), r.pick(cols), (ii) => (ii ? 1.16 : 0.52) * (0.86 + 0.26 * t)); } }
  else for (let i = 0; i < W; i++) {
    const t = 1 - (1 - i / (W - 1)) ** 1.22, yv = lerp(y0, top, t), dy = ((top - y0) / W) * (1.25 - 0.5 * t), n = Math.max(4, Math.round(lerp(7, 5, t))), a0 = i * GYL;
    for (let j = 0; j < n; j++) {
      const y = Math.min(top, Math.max(y0 * 0.92, yv + r.range(-0.42, 0.42) * dy)), [cx, , cz] = l(y), R = vidd(y), a = a0 + (j / n) * TAU + r.range(-0.24, 0.24), ox = Math.sin(a), oz = Math.cos(a), len = R * r.range(0.82, 1.14), e1 = lerp(-0.22, 0.06, t) + r.range(-0.08, 0.08), e2 = lerp(-0.60, -0.42, t) + r.range(-0.09, 0.09), w = Math.min(1.05, len * 0.46 + 0.08), rull = r.range(-0.22, 0.22), hang = 0.78, rad = [0.02, 0.4, 0.74, 1], P: number[][][] = [];
      for (const s of rad) { const px = cx + ox * len * s, pz = cz + oz * len * s, py = y + len * (e1 * s + (e2 - e1) * s * s + 0.42 * Math.max(0, s - 0.7) ** 2), hw = w * (0.8 + 0.2 * Math.sin(s * 2.6)), row: number[][] = []; for (const q of [-1, 0, 1]) row.push([px + oz * hw * q, py - Math.abs(q) * hw * hang * (0.75 + 0.5 * s) + q * hw * rull, pz - ox * hw * q]); P.push(row); }
      L.net(P, 1, (x, yy, z, ii, jj) => { const q = jj - 1; return V3((x - cx) * 0.9 + oz * q * 0.6 * R, 0.55 * R + (yy - y) * 0.4 + (ii ? 0 : 0.2), (z - cz) * 0.9 - ox * q * 0.6 * R).normalize(); }, r.pick(cols), (ii) => (0.52 + 0.70 * rad[ii]!) * (0.86 + 0.26 * t), 0, rad.map((s) => (s - rad[0]!) / (1 - rad[0]!)));
    }
  }
  // Toppskott: två korsade grenar rakt upp
  const [tx, , tz] = l(H); if (!lod) for (let i = 0; i < 7; i++) { const a = i * GYL, ox = Math.sin(a), oz = Math.cos(a), y = top - 0.25 + (i % 3) * 0.24, q = 0.44 - (i % 3) * 0.08; L.net([0, 1].map((s) => [-1, 1].map((k) => [tx + ox * q * s + oz * 0.17 * k, y + s * q * 0.55, tz + oz * q * s - ox * 0.17 * k])), 1, (x, _y, z) => V3((x - tx) * 2, 0.6, (z - tz) * 2).normalize(), cols[1]!, (ii) => 0.75 + ii * 0.4); }
  for (let i = 0; i < 2; i++) { const a = i * 1.571 + 0.4, ox = Math.sin(a), oz = Math.cos(a), h = 1.4; L.net([0, 1].map((s) => [-1, 1].map((q) => [tx + ox * q * 0.24, top - 0.2 + s * h, tz + oz * q * 0.24])), 1, (x, _y, z) => V3((x - tx) * 2, 0.5, (z - tz) * 2).normalize(), cols[2]!, (ii) => 0.95 + ii * 0.3); }
}

/** Platt dyna av barr (tall) eller löv: kort på en ellipsoid, mörkare undersida. */
function dyna(L: Leaf, r: Rng, x: number, y: number, z: number, rx: number, ry: number, n: number, s: number, tile: number, cols: number[], mitt: THREE.Vector3, kupa = true): void {
  const ax = V3(0, 0, 0), ay = V3(0, 0, 0), f = V3(0, 0, 0), u = V3(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const h = lerp(1, -0.35, (i + 0.5) / n), a = i * GYL + r.range(-0.3, 0.3), c = Math.sqrt(1 - h * h), dx = Math.sin(a) * c, dz = Math.cos(a) * c, q = r.range(0.62, 0.95), px = x + dx * rx * q, py = y + h * ry * q, pz = z + dz * rx * q, k = s * r.range(0.82, 1.2);
    f.set(dx * 0.75 + r.gauss() * 0.3, h + 0.35 + r.gauss() * 0.25, dz * 0.75 + r.gauss() * 0.3).normalize(); u.set(r.gauss(), r.gauss(), r.gauss()); ax.crossVectors(u, f).normalize().multiplyScalar(k); ay.crossVectors(f, ax).normalize().multiplyScalar(k);
    const N = (X: number, Y: number, Z: number) => V3((X - x) / rx + (X - mitt.x) * 0.16, ((Y - y) / ry) * 0.75 + 0.42 + (Y - mitt.y) * 0.10, (Z - z) / rx + (Z - mitt.z) * 0.16).normalize(), kk = lerp(0.56, 1.06, smooth(clamp((h + 0.35) / 1.2, 0, 1))); if (kupa) L.kupa(px, py, pz, ax, ay, f, tile, N, r.pick(cols), kk); else L.card(px, py, pz, ax, ay, tile, N, r.pick(cols), kk);
  }
}

/** Tall: hög stam som blir orange uppåt, knotiga grenar och barrdynor i våningar. */
function tall(L: Leaf, r: Rng, v: number, lod: number): void {
  const H = [12.6, 11.2, 13.4][v]! + r.range(-0.3, 0.3), kr = [0.50, 0.42, 0.62][v]!, l = linje(r, H, [0.7, 1.1, 0.5][v]!, [0.22, 0.34, 0.18][v]!), cols = [[0x55784f, 0x4b6d49, 0x628457], [0x4f7355, 0x46684d, 0x5b805e], [0x5a7a4b, 0x4f6e45, 0x678754]][v]!, fz = (y: number) => mixc(0x6a5b4a, 0xbd7747, smooth(clamp((y / H - 0.26) / 0.30, 0, 1)));
  stam(L, l, H * 0.97, 0.25, 0.06, lod ? 4 : 10, lod ? 5 : 9, fz); const mitt = V3(...l(H * 0.8)), n = lod ? 9 : [11, 12, 9][v]!;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.4) / n, y = H * lerp(kr, 0.94, t), a = i * GYL + r.range(-0.35, 0.35), ox = Math.sin(a), oz = Math.cos(a), [bx, , bz] = l(y), len = lerp(2.35, 0.95, t ** 1.4) * r.range(0.8, 1.15) * (i === 0 ? 0.8 : 1), up = lerp(0.12, 0.62, t), knyck = r.range(-0.3, 0.3);
    const p1 = [bx + (ox + oz * knyck) * len * 0.45, y + len * (up * 0.35 + 0.02), bz + (oz - ox * knyck) * len * 0.45], p2 = [bx + ox * len, y + len * (up + 0.10), bz + oz * len]; const R = lerp(0.085, 0.05, t);
    if (!lod) { L.ror([[bx, y - 0.05, bz, R], [lerp(bx, p1[0]!, 0.6), lerp(y, p1[1]!, 0.35), lerp(bz, p1[2]!, 0.6), R * 0.86], [p1[0]!, p1[1]!, p1[2]!, R * 0.68], [p2[0]!, p2[1]!, p2[2]!, R * 0.26]], 5, () => mixc(0xa86a42, 0x8a5a40, t)); const a2 = a + (knyck > 0 ? -0.9 : 0.9), q = len * 0.52, e = [p1[0]! + Math.sin(a2) * q, p1[1]! + q * 0.42, p1[2]! + Math.cos(a2) * q]; L.ror([[p1[0]!, p1[1]!, p1[2]!, R * 0.5], [e[0]!, e[1]!, e[2]!, R * 0.2]], 4, () => 0x8a5a40); dyna(L, r, e[0]!, e[1]! + 0.12, e[2]!, 0.72, 0.34, 5, 0.50, 4, cols, mitt); }
    else L.ror([[bx, y, bz, R * 1.2], [p2[0]!, p2[1]!, p2[2]!, R * 0.4]], 3, () => 0x9a6240);
    const s = lerp(1.12, 0.9, t) * r.range(0.88, 1.12) * (lod ? 1.1 : 1); dyna(L, r, p2[0]! - ox * 0.1, p2[1]! + 0.12, p2[2]! - oz * 0.1, s, s * 0.46, lod ? 4 : 10, lod ? 0.92 : 0.60, 4, cols, mitt, !lod);
  }
  const [tx, , tz] = l(H * 0.97); dyna(L, r, tx, H * 0.985, tz, 0.95, 0.6, lod ? 5 : 11, lod ? 0.88 : 0.60, 4, cols, mitt, !lod);
  // Torra grenstumpar under kronan
  if (!lod) for (let i = 0; i < 6; i++) { const y = H * lerp(0.2, kr * 0.97, (i + r.next() * 0.6) / 6), a = r.range(0, TAU), q = r.range(0.25, 0.85), [bx, , bz] = l(y); L.ror([[bx + Math.sin(a) * 0.1, y, bz + Math.cos(a) * 0.1, 0.034], [bx + Math.sin(a) * q * 0.6, y + q * 0.02, bz + Math.cos(a) * q * 0.6, 0.022], [bx + Math.sin(a + 0.3) * q, y - q * 0.12, bz + Math.cos(a + 0.3) * q, 0.008]], 4, () => 0x6e5f56); }
}

/** Björk: slank vit stam, grenar som bågnar och kvistar som hänger. */
function bjork(L: Leaf, r: Rng, v: number, lod: number): void {
  const H = [10.6, 9.2, 11.4][v]! + r.range(-0.3, 0.3), l = linje(r, H, [0.7, 1.0, 0.45][v]!, [0.20, 0.30, 0.14][v]!), cols = [[0x7a9f4a, 0x6e9345, 0x87aa54], [0x86a34b, 0x799746, 0x93ae52], [0x6f9849, 0x648c44, 0x7da353]][v]!, mitt = V3(...l(H * 0.62)), KV = 0x4a3a36;
  stam(L, l, H * 0.96, 0.15, 0.022, lod ? 4 : 10, lod ? 5 : 8, (y) => mixc(0xe9e4da, 0xb9a79a, smooth(clamp((y / H - 0.62) / 0.36, 0, 1))), 200);
  const n = lod ? 11 : [15, 13, 16][v]!, hang = (x: number, y: number, z: number, w: number, h: number, a: number, k: number) => { const ox = Math.sin(a), oz = Math.cos(a), b = r.range(-0.12, 0.12) * h; L.net([0, 0.5, 1].slice(0, lod ? 3 : 3).filter((s) => !lod || s !== 0.5).map((s) => [-1, 1].map((q) => [x + ox * w * q * (0.8 + 0.2 * s) + oz * b * s * s, y - h * s, z + oz * w * q * (0.8 + 0.2 * s) - ox * b * s * s])), 5, (X, Y, Z) => V3((X - mitt.x) * 0.55 + (X - x) * 0.6, (Y - mitt.y) * 0.18 + 0.75, (Z - mitt.z) * 0.55 + (Z - z) * 0.6).normalize(), r.pick(cols), (i) => k * (1.06 - i * (lod ? 0.2 : 0.1))); };
  for (let i = 0; i < n; i++) {
    const t = (i + 0.3) / n, y = H * lerp([0.24, 0.30, 0.34][v]!, 0.93, t), a = i * GYL + r.range(-0.3, 0.3), ox = Math.sin(a), oz = Math.cos(a), [bx, , bz] = l(y), len = (0.62 + 1.55 * Math.sin(Math.PI * clamp(0.16 + t * 0.82, 0, 1)) ** 0.8) * r.range(0.84, 1.14), R = lerp(0.042, 0.022, t), P: number[][] = []; for (const s of lod ? [0, 1] : [0, 0.3, 0.62, 1]) P.push([bx + ox * len * (s * 0.95), y + len * (1.02 * s - 0.70 * s * s), bz + oz * len * (s * 0.95), R * (1 - s * 0.82)]);
    L.ror(P, 3, () => KV); const at = (s: number): number[] => [bx + ox * len * s * 0.95, y + len * (1.02 * s - 0.70 * s * s), bz + oz * len * s * 0.95], k0 = lerp(0.82, 1.04, t);
    // Lövklungor längs grenen och en slöja av kvistar som hänger under ytterändan
    const e = at(1), m = at(0.55); dyna(L, r, e[0]!, e[1]! + 0.02, e[2]!, lerp(0.74, 0.5, t) * (lod ? 1.15 : 1), 0.5, lod ? 4 : 6, lod ? 0.84 : 0.52, 0, cols, mitt, !lod); if (lod && i % 2) dyna(L, r, m[0]! * 0.8 + bx * 0.2, m[1]! + 0.1, m[2]! * 0.8 + bz * 0.2, 0.6, 0.5, 3, 0.8, 0, cols, mitt, false); if (!lod) dyna(L, r, m[0]!, m[1]! + 0.16, m[2]!, 0.52, 0.42, 4, 0.48, 0, cols, mitt);
    hang(e[0]! - ox * 0.12, e[1]! + 0.16, e[2]! - oz * 0.12, lod ? 0.78 : 0.64, (lod ? 1.6 : 1.4) * lerp(1.15, 0.7, t) * r.range(0.85, 1.15), a + 1.571 + r.range(-0.5, 0.5), k0); if (!lod) hang(e[0]! - ox * 0.35, e[1]! + 0.18, e[2]! - oz * 0.35, 0.5, 1.05 * lerp(1.1, 0.7, t) * r.range(0.8, 1.2), a + r.range(-0.5, 0.5), k0 * 0.92);
  }
  const [cx, , cz] = l(H * 0.95); dyna(L, r, cx, H * 0.95, cz, 0.45, 0.55, lod ? 4 : 8, lod ? 0.7 : 0.5, 0, cols, mitt, !lod);
  const [tx, , tz] = l(H * 0.96); for (let i = 0; i < 2; i++) hang(tx, H * 0.99 + 0.05, tz, 0.42, 1.0, i * 1.57, 1.05);
}

/** Stadslind: rund, tät krona på en kort stam med fem grova grenar. */
function lind(L: Leaf, r: Rng, v: number, lod: number): void {
  const H = 6.6, cols = v % 3 === 2 ? [0xc48c3e, 0xd39c48, 0xb47a34] : [0x688f48, 0x5d8343, 0x759b50], l = linje(r, H, 0.08, 0.05), c = V3(0, 4.35, 0);
  stam(L, l, 3.4, 0.19, 0.12, lod ? 2 : 5, lod ? 5 : 9, () => 0x7a6455);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, ox = Math.sin(a), oz = Math.cos(a), q = r.range(1.1, 1.5), y = 2.15 + i * 0.13; L.ror([[0, y, 0, 0.09], [ox * q * 0.45, y + 0.75, oz * q * 0.45, 0.07], [ox * q, y + 2.0, oz * q, 0.03]], lod ? 3 : 5, () => 0x74604f); }
  const kn = L.pos.length / 3; L.ror([[0, 2.75, 0, 0.7], [0, 3.6, 0, 1.45], [0, 4.7, 0, 1.4], [0, 5.9, 0, 0.55]], lod ? 6 : 9, () => mixc(cols[1]!, 0x16241a, 0.72), 0); for (let i = kn; i < L.pos.length / 3; i++) { L.uv[i * 2] = 0.875; L.uv[i * 2 + 1] = 0.75; }
  const pts: [number, number, number, number][] = [[0, 5.75, 0, 1.15], [1.1, 4.75, 0.35, 1.15], [-1.0, 4.85, 0.55, 1.12], [0.25, 4.7, 1.15, 1.15], [-0.25, 4.65, -1.2, 1.15], [1.0, 3.65, -0.75, 1], [-1.05, 3.6, -0.5, 1], [0.8, 3.55, 0.95, 0.95], [-0.7, 3.5, 1.0, 0.95], [0.1, 6.25, 0.1, 0.85]];
  for (const [x, y, z, R] of pts) blob(L, r, x, y, z, R, lod ? 8 : 17, lod ? 0.88 : 0.56, cols, c, 6, !lod);
}

/** Enkel, sluten form för skuggan långt bort. Där är en skuggpunkt flera decimeter, så grenarna syns ändå inte. */
export function skuggform(k: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], S = 6; const varv = (R: [number, number][]) => { const b = pos.length / 3; for (const [q, y] of R) for (let i = 0; i < S; i++) { const a = (i / S) * TAU; pos.push(Math.sin(a) * q, y, Math.cos(a) * q); } for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < S; i++) { const A = b + j * S + i, B = b + j * S + ((i + 1) % S), C = B + S, D = A + S; idx.push(A, B, C, A, C, D); } };
  if (k === 0) varv([[0.01, 0.4], [2.2, 0.6], [0.02, 11.4]]); else if (k === 1) { varv([[0.2, -0.3], [0.12, 7]]); varv([[0.01, 5.9], [1.9, 6.9], [1.6, 9.8], [0.02, 12.6]]); } else if (k === 2) { varv([[0.13, -0.3], [0.1, 4]]); varv([[0.01, 2.4], [1.7, 4.2], [1.4, 7.2], [0.02, 10.4]]); } else { varv([[0.16, -0.3], [0.14, 3]]); varv([[0.02, 2.7], [1.9, 3.6], [1.8, 5.2], [0.02, 7]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); return g;
}

/** k: 0 gran, 1 tall, 2 björk, 3 stadslind. v: 0–2. lod: 0 nära, 1 långt bort. */
export function treeGeometry(k: number, v: number, lod: number): THREE.BufferGeometry { const L = new Leaf(), r = new Rng(k * 100 + v * 7 + 3); [gran, tall, bjork, lind][k]!(L, r, v, lod); return L.build(); }
