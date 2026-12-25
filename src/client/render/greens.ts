/** Blad och blommor för rabatter, lådor, häckar och krukor. Lövkorten hamnar i rutans lövnät (samma material som träden), kronbladen i vanlig geometri. */
import * as THREE from 'three';
import { shade, type Geo } from './geo.ts';
import type { Leaf } from './nature.ts';
import type { Rng } from '../../shared/rng.ts';

export const LOV = [0x618c46, 0x547f3f, 0x72a04e];
export const MORKT = [0x4a7440, 0x3f6638, 0x578248];
const SMALL = 77; // alfa i lövnätet: liten växt som bara darrar lite och aldrig tonas bort intill kameran
const P = new THREE.Vector3(), C = new THREE.Vector3(), AX = new THREE.Vector3(), AY = new THREE.Vector3(), F0 = new THREE.Vector3(), UP = new THREE.Vector3(), N = new THREE.Vector3(), L3 = new THREE.Matrix3();

/** Ett lövkort vid (x,y,z) som vetter åt d, med mjuk normal från (cx,cy,cz). Allt i g:s koordinater. */
function card(g: Geo, F: Leaf, r: Rng, x: number, y: number, z: number, dx: number, dy: number, dz: number, cx: number, cy: number, cz: number, R: number, s: number, c: number, k: number): void {
  F0.set(dx + r.gauss() * 0.5, dy + r.gauss() * 0.5, dz + r.gauss() * 0.5).normalize(); UP.set(r.gauss(), r.gauss(), r.gauss()).normalize(); AX.crossVectors(UP, F0).normalize(); AY.crossVectors(F0, AX);
  L3.setFromMatrix4(g.M); AX.multiplyScalar(s).applyMatrix3(L3); AY.multiplyScalar(s).applyMatrix3(L3); P.set(x, y, z).applyMatrix4(g.M); C.set(cx, cy, cz).applyMatrix4(g.M);
  F.card(P.x, P.y, P.z, AX, AY, 0, (X, Y, Z) => N.set(X - C.x, (Y - C.y) * 1.1 + R * 0.45, Z - C.z).normalize(), c, k, SMALL);
}

export interface Tuft { x?: number; y?: number; z?: number; rx: number; ry: number; rz?: number; /** antal kort, annars efter ytan */ n?: number; /** halva kortets sida */ s?: number; c?: number[]; /** lägsta riktning i höjdled, −1 till 1 */ lo?: number; core?: boolean; far?: boolean }

/** En lövtuva: ellipsoid av lövkort runt en mörk kärna. På långt håll blir den en enkel rundad form. */
export function tuft(g: Geo, F: Leaf | undefined, r: Rng, o: Tuft): void {
  const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0, rx = o.rx, ry = o.ry, rz = o.rz ?? rx, cols = o.c ?? LOV, lo = o.lo ?? -0.35, R = Math.min(rx, ry, rz), s0 = o.s ?? Math.min(0.24, Math.max(0.07, R * 0.6));
  if (o.far !== false) { g.m({ c: shade(cols[0]!, 0.95), l: 'forest', r: 1 }); g.only(F ? 4 : 7, () => { g.sphere(1, 6, { x, y, z, sx: rx, sy: ry, sz: rz }); }); }
  if (!F || !(g.rt & g.mask & 3)) return;
  if (o.core !== false) { g.m({ c: shade(cols[0]!, 0.58), l: 'forest', r: 1 }); g.only(3, () => { g.sphere(1, 7, { x, y, z, sx: rx * 0.62, sy: ry * 0.62, sz: rz * 0.62 }); }); }
  const area = 4 * Math.PI * ((((rx * ry) ** 1.6 + (rx * rz) ** 1.6 + (ry * rz) ** 1.6) / 3) ** 0.625), n = o.n ?? Math.round((area / (s0 * s0)) * 0.42);
  for (let i = 0; i < n; i++) {
    /* jämnt utspridda längs en spiral, annars blir det hål där den mörka kärnan syns */ const h = lo + (1 - lo) * ((i + 0.5) / n), v = i * 2.39996 + r.gauss() * 0.22, w = Math.sqrt(Math.max(0, 1 - h * h)); let a = Math.sin(v) * w, b = h + r.gauss() * 0.07, c = Math.cos(v) * w; const l = Math.sqrt(a * a + b * b + c * c) || 1; a /= l; b /= l; c /= l;
    const q = 0.74 + 0.3 * r.next(); card(g, F, r, x + a * rx * q, y + b * ry * q, z + c * rz * q, a / rx * R, b / ry * R, c / rz * R, x, y, z, R, s0 * r.range(0.8, 1.2), r.pick(cols), 0.68 + 0.38 * Math.min(1, Math.max(0, (b + 0.5) / 1.4)));
  }
}

/** Lövgirlang längs en bana: rosenbågar, midsommarstång, murgröna. */
export function garland(g: Geo, F: Leaf | undefined, r: Rng, path: number[][], R: number, n: number, s: number, cols = LOV): void {
  g.m({ c: shade(cols[0]!, 0.95), l: 'forest', r: 1 }); g.only(F ? 4 : 7, () => { g.tube(path, R * 0.8, 5); }); if (!F || !(g.rt & g.mask & 3)) return;
  const len = path.slice(1).map((p, i) => Math.hypot(p[0]! - path[i]![0]!, p[1]! - path[i]![1]!, p[2]! - path[i]![2]!)), T = len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) {
    let t = ((i + r.next()) / n) * T, k = 0; while (k < len.length - 1 && t > len[k]!) { t -= len[k]!; k++; } const A = path[k]!, B = path[k + 1]!, f = Math.min(1, t / (len[k]! || 1)), m = [0, 1, 2].map((q) => A[q]! + (B[q]! - A[q]!) * f);
    let a = r.gauss(), b = r.gauss(), c = r.gauss(); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; const q = R * r.range(0.55, 1.05);
    card(g, F, r, m[0]! + a * q, m[1]! + b * q, m[2]! + c * q, a, b, c, m[0]!, m[1]!, m[2]!, R, s * r.range(0.8, 1.2), r.pick(cols), 0.72 + 0.32 * Math.min(1, Math.max(0, (b + 0.6) / 1.4)));
  }
}

/** En blomma som tittar åt d: kronblad nära, en färgfläck på håll. ros = två kransar utan gul mitt. */
export function bloom(g: Geo, x: number, y: number, z: number, R: number, c: number, dx = 0, dy = 1, dz = 0, ros = false): void {
  const l = Math.hypot(dx, dy, dz) || 1, nx = dx / l, ny = dy / l, nz = dz / l; let ux = nz, uy = 0, uz = -nx; const ul = Math.hypot(ux, uz); if (ul < 0.05) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; }
  const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux, turn = (x * 7.3 + z * 11.7 + y * 3.1) % 6.283;
  const at = (a: number, q: number, h: number, k: number) => { const s = Math.sin(a), e = Math.cos(a), ox = ux * e + vx * s, oy = uy * e + vy * s, oz = uz * e + vz * s; return g.vert(x + ox * q * R + nx * h * R, y + oy * q * R + ny * h * R, z + oz * q * R + nz * h * R, nx + ox * k, ny + oy * k, nz + oz * k, 0, 0); };
  g.m({ c, r: 0.85, f: 32 });
  g.only(1, () => {
    const ring = (n: number, q: number, h: number, w: number, t0: number) => { for (let j = 0; j < n; j++) { const a = turn + t0 + (j / n) * 6.283, p0 = at(a, 0.1, h * 0.3, 0), p1 = at(a - w, q * 0.8, h, 0.5), p2 = at(a, q, h * 0.75, 0.6), p3 = at(a + w, q * 0.8, h, 0.5); g.tri(p0, p1, p2); g.tri(p0, p2, p3); } };
    ring(ros ? 6 : 5, 1, ros ? 0.35 : 0.2, 0.52, 0); if (ros) { g.m({ c: shade(c, 0.82), r: 0.85, f: 32 }); ring(4, 0.58, 0.62, 0.7, 0.5); } else { g.m({ c: 0xffcf3a, r: 0.8, f: 32 }); const q = [0, 1, 2, 3].map((k) => at(turn + k * 1.571, 0.28, 0.24, 0.3)); g.tri(q[0]!, q[1]!, q[2]!); g.tri(q[0]!, q[2]!, q[3]!); }
  });
  g.only(6, () => { const q = [0, 1, 2, 3].map((k) => at(turn + k * 1.571, 1.15, 0.1, 0.3)); g.tri(q[0]!, q[1]!, q[2]!); g.tri(q[0]!, q[2]!, q[3]!); });
}

export interface Rect { a: number; b: number; y0: number; y1: number }
const KLANG = [[0x456f3b, 0x3a6034, 0x528045], [0x6c9849, 0x5b8743, 0x7ba753], [0x507e40, 0x5f8f49, 0x457238], [0xa8462f, 0xbf5a33, 0x8c3b2d, 0x71863f]];
/** Klätterväxt på en vägg (x längs väggen, y upp, +z ut). Rankorna växer från marken vid x och går runt allt i `no`. slag: 0 murgröna, 1 blåregn, 2 klätterros, 3 vildvin */
export function climb(g: Geo, F: Leaf, r: Rng, o: { x: number; len: number; h: number; no: Rect[]; slag: number; n?: number; w?: number }): void {
  const cols = KLANG[o.slag]!, ST = 0.22, hit = (x: number, y: number, m: number) => o.no.some((q) => x > q.a - m && x < q.b + m && y > q.y0 - m && y < q.y1 + m), W = o.w ?? 3.4;
  interface V { x: number; y: number; a: number; n: number; k: number } const Q: V[] = []; const N0 = o.n ?? 5; for (let i = 0; i < N0; i++) Q.push({ x: o.x + r.range(-0.28, 0.28), y: 0, a: r.range(-0.5, 0.5), n: Math.round((o.h / ST) * r.range(0.6, 1.05)), k: 1 });
  let made = 0; while (Q.length && made < 26) {
    const v = Q.shift()!, P: number[][] = [[v.x, v.y, 0.04]]; made++;
    for (let i = 0; i < v.n; i++) {
      v.a = v.a * 0.88 + r.range(-0.42, 0.42); const side = (v.x - o.x) / W; if (Math.abs(side) > 1) v.a -= side * 0.5; let ok = false;
      for (const d of [0, 0.7, -0.7, 1.3, -1.3, 1.75, -1.75]) { const a = v.a + d, x = v.x + Math.sin(a) * ST, y = v.y + Math.cos(a) * ST; if (x < 0.12 || x > o.len - 0.12 || y > o.h || y < 0 || hit(x, y, 0.16)) continue; v.x = x; v.y = y; v.a = a; ok = true; break; }
      if (!ok) break; P.push([v.x, v.y, 0.04]); const t = i / v.n, R = (0.36 - 0.2 * t) * v.k;
      for (let k = 0; k < 2; k++) { const a = r.range(0, 6.283), q = R * Math.sqrt(r.next()), x = v.x + Math.sin(a) * q, y = v.y + Math.cos(a) * q; if (y < 0.05 || x < 0.02 || x > o.len - 0.02 || hit(x, y, 0.03)) continue; card(g, F, r, x, y, 0.05 + (R - q) * 0.4 + r.range(0, 0.07), 0, 0.15, 1, v.x, v.y, -0.3, 0.3, r.range(0.12, 0.18), r.pick(cols), r.range(0.8, 1.08)); }
      if (o.slag === 1 && v.y > 1.5 && r.chance(0.34) && !hit(v.x, v.y - 0.3, 0.06)) for (let k = 0; k < 2; k++) card(g, F, r, v.x + r.range(-0.1, 0.1), v.y - 0.2 - k * 0.12, 0.2, 0, 0, 2.4, v.x, v.y, -0.3, 0.3, 0.12 - k * 0.03, r.pick([0x9a7ce0, 0xb79cf2, 0x8467d2]), 1.05);
      if (o.slag === 2 && v.y > 0.5 && r.chance(0.3)) { const x = v.x + r.range(-0.16, 0.16), y = v.y + r.range(-0.12, 0.12); if (!hit(x, y, 0.05)) bloom(g, x, y, 0.19, r.range(0.065, 0.09), r.pick([0xe8567f, 0xf0a8bc, 0xfff2ea, 0xe8567f]), r.range(-0.3, 0.3), r.range(-0.1, 0.5), 1, true); }
      if (v.y > 0.8 && r.chance(0.11) && Q.length + made < 26) Q.push({ x: v.x, y: v.y, a: r.chance(0.5) ? 1.2 : -1.2, n: Math.round(r.range(6, 16)), k: 0.8 });
    }
    if (P.length > 3) {
      g.m({ c: 0x5a4632, l: 'bark', r: 1 }); if (v.k === 1) g.only(1, () => { g.tube(P.slice(0, Math.min(P.length, 14)), 0.022, 4, false, 0.01); });
      g.m({ c: shade(cols[0]!, 0.92), l: 'forest', r: 1 }); g.only(4, () => { for (let i = 0; i + 4 < P.length; i += 4) { const A = P[i]!, B = P[i + 4]!, w = 0.3 * v.k * (1 - (0.45 * i) / P.length); if (B[1]! - A[1]! > 0.25) g.quad([A[0]! - w, A[1]!, 0.05], [A[0]! + w, A[1]!, 0.05], [B[0]! + w, B[1]!, 0.05], [B[0]! - w, B[1]!, 0.05]); } });
    }
  }
}
