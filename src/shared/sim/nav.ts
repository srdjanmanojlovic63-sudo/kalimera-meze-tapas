/** Vägfinning: vägnätet för långa sträckor och ett rutnät på en meter för resten. */
import { dist2, fwdX, fwdZ, segDist, wrapAngle, yawTo } from '../math.ts';
import { F_MOVE, type Shape } from '../world/collide.ts';
import { OWN_DOOR, OWN_LOS, OWN_PANE } from '../world/solid.ts';
import { WATER_Y } from '../world/map.ts';
import type { MapData } from '../world/types.ts';
import { DEPLOY } from '../data/build.ts';
import type { World } from './world.ts';

export function nearestNode(m: MapData, x: number, z: number): number { let b = 0, d = 1e9; for (const n of m.nav) { const q = dist2(n.x, n.z, x, z); if (q < d) { d = q; b = n.id; } } return b; }
/** Avstånd till närmaste körbanekant, negativt inne på vägen. */
export function roadEdge(m: MapData, x: number, z: number): number { let b = 1e9; for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) { const p = r.pts[i]!, q = r.pts[i + 1]!, d = segDist(x, z, p.x, p.z, q.x, q.z).d - r.w / 2; if (d < b) b = d; } return b; }
/** A* på vägnätet. Returnerar nod-id. */
export function roadPath(m: MapData, a: number, b: number): number[] {
  const N = m.nav.length, g = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N); g[a] = 0; const open = [a]; const T = m.nav[b]!;
  while (open.length) { let k = 0, bf = 1e9; for (let i = 0; i < open.length; i++) { const n = m.nav[open[i]!]!; const f = g[n.id]! + dist2(n.x, n.z, T.x, T.z); if (f < bf) { bf = f; k = i; } } const c = open.splice(k, 1)[0]!; if (c === b) break; if (done[c]) continue; done[c] = 1; const n = m.nav[c]!; for (const l of n.links) { const o = m.nav[l]!; const q = g[c]! + dist2(n.x, n.z, o.x, o.z); if (q < g[l]!) { g[l] = q; from[l] = c; open.push(l); } } }
  if (a !== b && from[b] === -1) return []; const out = [b]; let c = b; while (c !== a) { c = from[c]!; out.push(c); } return out.reverse();
}

const G = 580, O = 290; // rutnät 580×580, världen −290..290
export const FREE = 1, WALL = 2, DOOR = 3, POL = 4, BUILT = 5, LAS = 6, GOMD = 7;
/** Gångbarhet per ruta och per kant mellan rutor: 0 okänd, 1 fri, 2 vägg, 3 dörr, 4 polisens dörr, 5 spelarbygge som går att slå sönder, 6 de kriminellas låsta dörr, 7 deras lönndörr */
const hard = (c: number) => c === WALL || c === BUILT;
export class WalkGrid {
  c = new Uint8Array(G * G); private ex = new Uint8Array(G * G); private ez = new Uint8Array(G * G); h = new Float32Array(G * G); private g = new Float32Array(G * G); private from = new Int32Array(G * G); private st = new Uint32Array(G * G); private cl = new Uint32Array(G * G); private stamp = 0; private heap: number[] = []; private hf: number[] = [];
  constructor(private w: World) {}
  idx(x: number, z: number): number { const i = Math.floor(x + O), j = Math.floor(z + O); return i < 0 || j < 0 || i >= G || j >= G ? -1 : j * G + i; }
  /** Glöm rutor kring en ändring i världen. */
  dirty(x: number, z: number, r = 4): void { r += 1; for (let j = Math.floor(z - r + O); j <= z + r + O; j++) for (let i = Math.floor(x - r + O); i <= x + r + O; i++) if (i >= 0 && j >= 0 && i < G && j < G) { const k = j * G + i; this.c[k] = this.ex[k] = this.ez[k] = 0; } }
  private tmp: Shape[] = [];
  /** Får en kropp med fötterna på höjden y plats i punkten? */
  private test(l: Shape[], x: number, z: number, y: number): number {
    const col = this.w.col; let door = 0, built = false;
    for (const q of l) { const top = col.topAt(q, x, z), bot = q.th > 0 ? top - q.th : q.y0; if (top <= y + 0.5 || bot >= y + 1.7 || !col.overlapXZ(q, x, z, 0.3)) continue; if (q.own >= OWN_DOOR && q.own < OWN_PANE) { const d = this.w.m.doors[q.own - OWN_DOOR]!; if (d.lock === 'none' || d.lock === 'staff') { door ||= DOOR; continue; } if (d.lock === 'police') { door = POL; continue; } } if (q.own > 0 && q.own < 1e6) { const d = this.w.deps.get(q.own); if (d && DEPLOY[d.k]!.use === 'door' && !(DEPLOY[d.k]!.link && q.hx < 0.2)) { if (d.k === 'lonn') door = GOMD; else door ||= LAS; continue; } built = true; continue; } return WALL; }
    return built ? BUILT : door || FREE;
  }
  private near(x: number, z: number): Shape[] { const col = this.w.col; return col.query(x - 0.5, z - 0.5, x + 0.5, z + 0.5, this.tmp).filter((q) => q.f & F_MOVE && !col.dynamic.includes(q)); }
  cell(k: number): number {
    const s = this.c[k]!; if (s) return s; const x = (k % G) - O + 0.5, z = Math.floor(k / G) - O + 0.5, col = this.w.col; const t = col.height(x, z), sea = t < WATER_Y; let y = t; const l = this.near(x, z), /* bryggor ligger högt över botten */ hi = sea ? WATER_Y + 2.6 : t + 2.4, lo = sea ? WATER_Y + 2.2 : t + 1.0;
    for (const q of l) { const top = col.topAt(q, x, z); if (top > y && top < hi && col.overlapXZ(q, x, z, 0.08) && (q.own < 1e6 || q.own >= OWN_LOS)) { if (top <= lo || (q.own > 0 && q.own < 1e6)) y = Math.max(y, top); } }
    this.h[k] = y; return (this.c[k] = y < WATER_Y + 0.5 ? WALL : this.test(l, x, z, y));
  }
  /** Kanten mellan rutan och nästa åt +x eller +z. Tunna väggar kan ligga precis mellan två fria rutor. */
  private edge(k: number, dz: boolean): number {
    const A = dz ? this.ez : this.ex; const s = A[k]!; if (s) return s; const o = k + (dz ? G : 1); if (this.cell(k) === WALL || this.cell(o) === WALL) return (A[k] = WALL);
    const x = (k % G) - O + (dz ? 0.5 : 1), z = Math.floor(k / G) - O + (dz ? 1 : 0.5); return (A[k] = this.test(this.near(x, z), x, z, Math.max(this.h[k]!, this.h[o]!)));
  }
  /** Går det att ta sig mellan två grannrutor? */
  pass(k: number, dx: number, dz: number): number {
    if (!dz) return this.edge(dx > 0 ? k : k - 1, false); if (!dx) return this.edge(dz > 0 ? k : k - G, true); const kx = k + dx, kz = k + dz * G;
    return this.edge(dx > 0 ? k : k - 1, false) === FREE && this.edge(dz > 0 ? k : k - G, true) === FREE && this.edge(dz > 0 ? kx : kx - G, true) === FREE && this.edge(dx > 0 ? kz : kz - 1, false) === FREE ? FREE : WALL;
  }
  free(x: number, z: number): boolean { const k = this.idx(x, z); return k >= 0 && !hard(this.cell(k)); }
  /** Närmaste fria ruta. */
  snap(x: number, z: number, r = 4): number { const k = this.idx(x, z); if (k >= 0 && !hard(this.cell(k))) return k; let b = -1, bd = 1e9; const R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = this.idx(x + i, z + j); if (q < 0 || i * i + j * j >= bd || hard(this.cell(q))) continue; bd = i * i + j * j; b = q; } return b; }
  /** Närmaste fria punkt i världen. */
  spot(x: number, z: number, r = 4): [number, number] | null { const k = this.snap(x, z, r); return k < 0 ? null : k === this.idx(x, z) ? [x, z] : [(k % G) - O + 0.5, Math.floor(k / G) - O + 0.5]; }
  private push(k: number, f: number): void { const h = this.heap, v = this.hf; let i = h.length; h.push(k); v.push(f); while (i > 0) { const p = (i - 1) >> 1; if (v[p]! <= f) break; h[i] = h[p]!; v[i] = v[p]!; i = p; } h[i] = k; v[i] = f; }
  private pop(): number { const h = this.heap, v = this.hf, r = h[0]!; const k = h.pop()!, f = v.pop()!; const n = h.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && v[c + 1]! < v[c]!) c++; if (v[c]! >= f) break; h[i] = h[c]!; v[i] = v[c]!; i = c; } h[i] = k; v[i] = f; } return r; }
  /** Sant om senaste vägen nådde ända fram. */
  full = false;
  /** A* med girig heuristik. cop = får gå genom polisens dörrar. breach = räkna med att slå sig igenom spelarbyggen. */
  path(ax: number, az: number, bx: number, bz: number, max = 16000, doorCost = 2, cop = false, breach = false): [number, number][] | null {
    const no = (c: number) => c === WALL || (cop ? !breach && c >= BUILT : c === POL || (c === BUILT && !breach)), cost = (c: number) => (c < DOOR ? 0 : cop && c === LAS ? 14 : c === BUILT || (cop && c === GOMD) ? 26 : doorCost); this.full = false; const a = this.snap(ax, az), b = this.snap(bx, bz); if (a < 0 || b < 0) return null; if (a === b) { this.full = true; return [[bx, bz]]; } const st = ++this.stamp; this.heap.length = 0; this.hf.length = 0; const tx = b % G, tz = Math.floor(b / G); const H = (k: number) => { const dx = Math.abs((k % G) - tx), dz = Math.abs(Math.floor(k / G) - tz); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * 1.25; };
    this.g[a] = 0; this.st[a] = st; this.from[a] = -1; this.push(a, H(a)); let n = 0, best = a, bh = H(a), ok = false; const cl = this.cl;
    while (this.heap.length) { const k = this.pop(); if (k === b) { ok = true; best = b; break; } if (cl[k] === st) continue; cl[k] = st; if (++n > max) break; const hk = H(k); if (hk < bh) { bh = hk; best = k; } const x = k % G, z = Math.floor(k / G), hy = this.h[k]!, gk = this.g[k]!;
      for (let d = 0; d < 8; d++) { const dx = DX[d]!, dz = DZ[d]!, X = x + dx, Z = z + dz; if (X < 1 || Z < 1 || X >= G - 1 || Z >= G - 1) continue; const q = Z * G + X; if (cl[q] === st) continue; const s = this.cell(q); if (no(s)) continue; const dh = this.h[q]! - hy; if (dh > 0.62 || dh < -2.2) continue; const e = this.pass(k, dx, dz); if (no(e)) continue; const c = gk + (dx && dz ? 1.414 : 1) + Math.abs(dh) * 1.5 + Math.max(cost(s), cost(e)); if (this.st[q] !== st || c < this.g[q]!) { this.st[q] = st; this.g[q] = c; this.from[q] = k; this.push(q, c + H(q)); } } }
    this.full = ok; if (!ok && bh > 26) return null; const cells: number[] = []; for (let k = best; k >= 0; k = this.from[k]!) { cells.push(k); if (k === a) break; } cells.reverse(); return this.smooth(cells, ok ? [bx, bz] : null);
  }
  private wide(k: number): boolean { const y = this.cell(k) === FREE ? this.h[k]! : 1e9; if (y > 1e8) return false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = k + j * G + i; if (q < 0 || q >= G * G || this.cell(q) !== FREE || Math.abs(this.h[q]! - y) > 0.55) return false; } return true; }
  /** Bilbar väg från en parkering ut till närmaste gata. busy = rutor där andra bilar står, gates = egna grindar som öppnas på vägen. */
  exit(x: number, z: number, busy: Set<number>, road: (x: number, z: number) => boolean, gates: { x: number; z: number }[] = [], max = 5000): [number, number][] | null {
    const a = this.idx(x, z); if (a < 0) return null; const st = ++this.stamp; this.heap.length = 0; this.hf.length = 0; this.g[a] = 0; this.st[a] = st; this.from[a] = -1; this.push(a, 0); let n = 0;
    while (this.heap.length) { const k = this.pop(); if (this.cl[k] === st) continue; this.cl[k] = st; if (++n > max) return null; const i = k % G, j = Math.floor(k / G); if (n > 1 && road(i - O + 0.5, j - O + 0.5)) { const l: number[] = []; for (let q = k; q >= 0; q = this.from[q]!) { l.push(q); if (q === a) break; } l.reverse(); const o: [number, number][] = []; for (let q = 3; q < l.length + 2; q += 3) { const m = l[Math.min(q, l.length - 1)]!; o.push([(m % G) - O + 0.5, Math.floor(m / G) - O + 0.5]); } return o.length ? o : [[i - O + 0.5, j - O + 0.5]]; }
      for (let d = 0; d < 8; d++) { const X = i + DX[d]!, Z = j + DZ[d]!; if (X < 2 || Z < 2 || X >= G - 2 || Z >= G - 2) continue; const q = Z * G + X; if (this.cl[q] === st) continue; const far = Math.abs(X - (a % G)) + Math.abs(Z - Math.floor(a / G)) > 3, s = this.cell(q); let gd = 9; for (const e of gates) gd = Math.min(gd, Math.hypot(X - O + 0.5 - e.x, Z - O + 0.5 - e.z)); /* mitt i grinden är det trångt men tillåtet */ if (s === WALL || (gd < 3 ? s === BUILT : far && !this.wide(q))) continue; const c = this.g[k]! + (DX[d] && DZ[d] ? 1.414 : 1) * (busy.has(q) ? 9 : gd < 3 ? 1 + gd * 1.5 : this.wide(q) ? 1 : 3); if (this.st[q] !== st || c < this.g[q]!) { this.st[q] = st; this.g[q] = c; this.from[q] = k; this.push(q, c); } } } return null;
  }
  private step(p: number, q: number): boolean { if (p === q) return true; const dx = (q % G) - (p % G), dz = Math.floor(q / G) - Math.floor(p / G); return Math.abs(dx) <= 1 && Math.abs(dz) <= 1 && this.pass(p, dx, dz) === FREE; }
  private clear(a: number, b: number): boolean { const ax = (a % G) + 0.5, az = Math.floor(a / G) + 0.5, bx = (b % G) + 0.5, bz = Math.floor(b / G) + 0.5; const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2.5); let ph = this.h[a]!, pk = a; for (let i = 1; i <= n; i++) { const t = i / n; const X = ax + (bx - ax) * t, Z = az + (bz - az) * t; const k = Math.floor(Z) * G + Math.floor(X); if (this.cell(k) !== FREE || Math.abs(this.h[k]! - ph) > 0.55 || !this.step(pk, k)) return false; ph = this.h[k]!; pk = k; for (const [ox, oz] of OFF) if (!this.step(k, Math.floor(Z + oz) * G + Math.floor(X + ox))) return false; } return true; }
  private smooth(c: number[], end: [number, number] | null): [number, number][] { const o: [number, number][] = []; let i = 0; while (i < c.length - 1) { let j = Math.min(c.length - 1, i + 28); while (j > i + 1 && !this.clear(c[i]!, c[j]!)) j = j - i > 8 ? j - 4 : j - 1; const k = c[j]!; o.push([(k % G) - O + 0.5, Math.floor(k / G) - O + 0.5]); i = j; } if (end) { if (o.length) o[o.length - 1] = end; else o.push(end); } return o; }
}
const OFF = [[0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]] as const;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];

/** Styr en bil mot en punkt. Returnerar styrning och gas. */
export function steerCar(c: { x: number; z: number; yaw: number; vx: number; vz: number }, tx: number, tz: number, want: number): { mx: number; mz: number; b: number } {
  const a = wrapAngle(yawTo(c.x, c.z, tx, tz) - c.yaw), v = c.vx * fwdX(c.yaw) + c.vz * fwdZ(c.yaw); const mx = Math.max(-1, Math.min(1, -a * 2.4)); const lim = want * Math.max(0.28, 1 - Math.abs(a) * 0.9); const d = lim - v; if (Math.abs(a) > 2.2 && v < 3) return { mx: -mx, mz: -0.7, b: 0 }; return { mx, mz: d > 0 ? Math.min(1, 0.25 + d * 0.3) : d < -2 ? -0.8 : 0, b: 0 };
}
