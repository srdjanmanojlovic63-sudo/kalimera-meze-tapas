/** Vägfinning: vägnätet för långa sträckor och ett rutnät på en meter för resten. */
import { dist2, fwdX, fwdZ, wrapAngle, yawTo } from '../math.ts';
import { F_MOVE, type Shape } from '../world/collide.ts';
import { OWN_DOOR, OWN_PANE } from '../world/solid.ts';
import { WATER_Y } from '../world/map.ts';
import type { MapData } from '../world/types.ts';
import { DEPLOY } from '../data/build.ts';
import type { World } from './world.ts';

export function nearestNode(m: MapData, x: number, z: number): number { let b = 0, d = 1e9; for (const n of m.nav) { const q = dist2(n.x, n.z, x, z); if (q < d) { d = q; b = n.id; } } return b; }
/** A* på vägnätet. Returnerar nod-id. */
export function roadPath(m: MapData, a: number, b: number): number[] {
  const N = m.nav.length, g = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N); g[a] = 0; const open = [a]; const T = m.nav[b]!;
  while (open.length) { let k = 0, bf = 1e9; for (let i = 0; i < open.length; i++) { const n = m.nav[open[i]!]!; const f = g[n.id]! + dist2(n.x, n.z, T.x, T.z); if (f < bf) { bf = f; k = i; } } const c = open.splice(k, 1)[0]!; if (c === b) break; if (done[c]) continue; done[c] = 1; const n = m.nav[c]!; for (const l of n.links) { const o = m.nav[l]!; const q = g[c]! + dist2(n.x, n.z, o.x, o.z); if (q < g[l]!) { g[l] = q; from[l] = c; open.push(l); } } }
  if (a !== b && from[b] === -1) return []; const out = [b]; let c = b; while (c !== a) { c = from[c]!; out.push(c); } return out.reverse();
}

const G = 580, O = 290; // rutnät 580×580, världen −290..290
/** Gångbarhet: 0 okänd, 1 fri, 2 blockerad, 3 dörr (spelarbygge) */
export class WalkGrid {
  c = new Uint8Array(G * G); h = new Float32Array(G * G); private g = new Float32Array(G * G); private from = new Int32Array(G * G); private st = new Uint32Array(G * G); private stamp = 0; private heap: number[] = []; private hf: number[] = [];
  constructor(private w: World) {}
  idx(x: number, z: number): number { const i = Math.floor(x + O), j = Math.floor(z + O); return i < 0 || j < 0 || i >= G || j >= G ? -1 : j * G + i; }
  /** Glöm rutor kring en ändring i världen. */
  dirty(x: number, z: number, r = 4): void { for (let j = Math.floor(z - r + O); j <= z + r + O; j++) for (let i = Math.floor(x - r + O); i <= x + r + O; i++) if (i >= 0 && j >= 0 && i < G && j < G) this.c[j * G + i] = 0; }
  private tmp: Shape[] = [];
  cell(k: number): number {
    const s = this.c[k]!; if (s) return s; const x = (k % G) - O + 0.5, z = Math.floor(k / G) - O + 0.5, col = this.w.col; const t = col.height(x, z); let y = t, blocked = false, door = false; const R = 0.3; const l = col.query(x - 0.5, z - 0.5, x + 0.5, z + 0.5, this.tmp).filter((q) => q.f & F_MOVE && !col.dynamic.includes(q));
    for (const q of l) { const top = col.topAt(q, x, z); if (top > y && top <= t + 2.4 && top - t < 2.4 && col.overlapXZ(q, x, z, 0.08) && (q.own === 0 || q.own < 1e6)) { if (top <= t + 1.0 || q.own > 0) y = Math.max(y, top); } }
    for (const q of l) { const top = col.topAt(q, x, z), bot = q.th > 0 ? top - q.th : q.y0; if (top <= y + 0.5 || bot >= y + 1.7 || !col.overlapXZ(q, x, z, R)) continue; if (q.own >= OWN_DOOR && q.own < OWN_PANE) { const d = this.w.m.doors[q.own - OWN_DOOR]!; if (d.lock === 'none' || d.lock === 'staff' || d.lock === 'police') { door = true; continue; } } if (q.own > 0 && q.own < 1e6) { const d = this.w.deps.get(q.own); if (d && DEPLOY[d.k]!.use === 'door') { door = true; continue; } } blocked = true; break; }
    if (y < WATER_Y + 0.5) blocked = true; this.h[k] = y; return (this.c[k] = blocked ? 2 : door ? 3 : 1);
  }
  free(x: number, z: number): boolean { const k = this.idx(x, z); return k >= 0 && this.cell(k) !== 2; }
  /** Närmaste fria ruta. */
  snap(x: number, z: number, r = 4): number { const k = this.idx(x, z); if (k >= 0 && this.cell(k) !== 2) return k; let b = -1, bd = 1e9; const R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = this.idx(x + i, z + j); if (q < 0 || i * i + j * j >= bd || this.cell(q) === 2) continue; bd = i * i + j * j; b = q; } return b; }
  private push(k: number, f: number): void { const h = this.heap, v = this.hf; let i = h.length; h.push(k); v.push(f); while (i > 0) { const p = (i - 1) >> 1; if (v[p]! <= f) break; h[i] = h[p]!; v[i] = v[p]!; i = p; } h[i] = k; v[i] = f; }
  private pop(): number { const h = this.heap, v = this.hf, r = h[0]!; const k = h.pop()!, f = v.pop()!; const n = h.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && v[c + 1]! < v[c]!) c++; if (v[c]! >= f) break; h[i] = h[c]!; v[i] = v[c]!; i = c; } h[i] = k; v[i] = f; } return r; }
  /** A* med girig heuristik. avoid = lägg extra kostnad på dörrar man inte får öppna. */
  path(ax: number, az: number, bx: number, bz: number, max = 16000, doorCost = 2): [number, number][] | null {
    const a = this.snap(ax, az), b = this.snap(bx, bz); if (a < 0 || b < 0) return null; if (a === b) return [[bx, bz]]; const st = ++this.stamp; this.heap.length = 0; this.hf.length = 0; const tx = b % G, tz = Math.floor(b / G); const H = (k: number) => { const dx = Math.abs((k % G) - tx), dz = Math.abs(Math.floor(k / G) - tz); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * 1.25; };
    this.g[a] = 0; this.st[a] = st; this.from[a] = -1; this.push(a, H(a)); let n = 0, best = a, bh = H(a), ok = false; const closed = this.closed; closed.clear();
    while (this.heap.length) { const k = this.pop(); if (k === b) { ok = true; best = b; break; } if (closed.has(k)) continue; closed.add(k); if (++n > max) break; const hk = H(k); if (hk < bh) { bh = hk; best = k; } const x = k % G, z = Math.floor(k / G), hy = this.h[k]!, gk = this.g[k]!;
      for (let d = 0; d < 8; d++) { const dx = DX[d]!, dz = DZ[d]!, X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= G || Z >= G) continue; const q = Z * G + X; const s = this.cell(q); if (s === 2 || closed.has(q)) continue; const dh = this.h[q]! - hy; if (dh > 0.62 || dh < -2.2) continue; if (dx && dz && (this.cell(z * G + X) === 2 || this.cell(Z * G + x) === 2)) continue; const c = gk + (dx && dz ? 1.414 : 1) + Math.abs(dh) * 1.5 + (s === 3 ? doorCost : 0); if (this.st[q] !== st || c < this.g[q]!) { this.st[q] = st; this.g[q] = c; this.from[q] = k; this.push(q, c + H(q)); } } }
    if (!ok && bh > 26) return null; const cells: number[] = []; for (let k = best; k >= 0; k = this.from[k]!) { cells.push(k); if (k === a) break; } cells.reverse(); return this.smooth(cells, ok ? [bx, bz] : null);
  }
  private closed = new Set<number>();
  private clear(a: number, b: number): boolean { const ax = (a % G) + 0.5, az = Math.floor(a / G) + 0.5, bx = (b % G) + 0.5, bz = Math.floor(b / G) + 0.5; const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2.5); let ph = this.h[a]!; for (let i = 1; i <= n; i++) { const t = i / n; const X = ax + (bx - ax) * t, Z = az + (bz - az) * t; const k = Math.floor(Z) * G + Math.floor(X); if (this.cell(k) !== 1 || Math.abs(this.h[k]! - ph) > 0.55) return false; ph = this.h[k]!; for (const [ox, oz] of [[0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]] as const) if (this.cell(Math.floor(Z + oz) * G + Math.floor(X + ox)) === 2) return false; } return true; }
  private smooth(c: number[], end: [number, number] | null): [number, number][] { const o: [number, number][] = []; let i = 0; while (i < c.length - 1) { let j = Math.min(c.length - 1, i + 28); while (j > i + 1 && !this.clear(c[i]!, c[j]!)) j = j - i > 8 ? j - 4 : j - 1; const k = c[j]!; o.push([(k % G) - O + 0.5, Math.floor(k / G) - O + 0.5]); i = j; } if (end) { if (o.length) o[o.length - 1] = end; else o.push(end); } return o; }
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];

/** Styr en bil mot en punkt. Returnerar styrning och gas. */
export function steerCar(c: { x: number; z: number; yaw: number; vx: number; vz: number }, tx: number, tz: number, want: number): { mx: number; mz: number; b: number } {
  const a = wrapAngle(yawTo(c.x, c.z, tx, tz) - c.yaw), v = c.vx * fwdX(c.yaw) + c.vz * fwdZ(c.yaw); const mx = Math.max(-1, Math.min(1, -a * 2.4)); const lim = want * Math.max(0.28, 1 - Math.abs(a) * 0.9); const d = lim - v; if (Math.abs(a) > 2.2 && v < 3) return { mx: -mx, mz: -0.7, b: 0 }; return { mx, mz: d > 0 ? Math.min(1, 0.25 + d * 0.3) : d < -2 ? -0.8 : 0, b: 0 };
}
