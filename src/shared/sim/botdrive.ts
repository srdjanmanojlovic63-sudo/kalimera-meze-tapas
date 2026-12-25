/** Bottarnas körning: ut från parkeringen, höger fil på gatorna och en provkörning av flera linjer för att runda hinder. */
import { clamp, damp, dist2, fwdX, fwdZ, wrapAngle, yawTo } from '../math.ts';
import { CARS } from '../data/cars.ts';
import { F_LOS, F_MOVE, type Shape } from '../world/collide.ts';
import { WATER_Y } from '../world/map.ts';
import { OWN_LOS } from '../world/solid.ts';
import { B_HORN, B_JUMP, TICK } from './move.ts';
import { CRIME, DEAD, OK, type Actor, type Car } from './types.ts';
import { gate } from './base.ts';
import { command } from './uses.ts';
import { roadPath } from './nav.ts';
import { carCircles, carSpeed } from './drive.ts';
import { edgeW, inCity, onRoad, type Bot, type DriveOpt, type Gen } from './botcore.ts';
import type { World } from './world.ts';

type P2 = [number, number];
/** En bana med längdmått. */
class Track {
  S: number[] = [0]; V: number[] = []; len = 0; private q = { s: 0, lat: 0, dir: 0 };
  constructor(public P: P2[], /** så långt in på banan kör vi sakta */ public slow = 0) {
    const o: P2[] = [P[0]!]; for (let i = 1; i < P.length; i++) if (dist2(P[i]![0], P[i]![1], o[o.length - 1]![0], o[o.length - 1]![1]) > 0.3) o.push(P[i]!); if (o.length < 2) o.push([o[0]![0] + 0.5, o[0]![1]]); this.P = P = o;
    for (let i = 1; i < P.length; i++) this.S.push(this.S[i - 1]! + dist2(P[i]![0], P[i]![1], P[i - 1]![0], P[i - 1]![1])); this.len = this.S[P.length - 1]!;
    for (let i = 0; i < P.length; i++) { const p = P[i - 1], q = P[i]!, n = P[i + 1]; if (!p || !n) { this.V.push(99); continue; } const t = Math.abs(wrapAngle(yawTo(q[0], q[1], n[0], n[1]) - yawTo(p[0], p[1], q[0], q[1]))); this.V.push(t > 0.62 ? 6.6 : t > 0.38 ? 9 : t > 0.18 ? 14 : 99); }
  }
  /** Punkten s meter in på banan, o meter åt höger. */
  at(s: number, o: number, r: { x: number; z: number }): void { const { P, S } = this; let i = 0; while (i < P.length - 2 && S[i + 1]! < s) i++; const p = P[i]!, q = P[i + 1]!, l = S[i + 1]! - S[i]!, k = (s - S[i]!) / l, dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; r.x = p[0] + dx * k * l - dz * o; r.z = p[1] + dz * k * l + dx * o; }
  /** Var på banan är vi? Letar en bit framåt från s0. */
  proj(x: number, z: number, s0: number, ahead = 24): { s: number; lat: number; dir: number } {
    const { P, S, q } = this; let b = 1e9; for (let i = 0; i < P.length - 1; i++) { if (S[i + 1]! < s0 - 4) continue; if (S[i]! > s0 + ahead) break; const p = P[i]!, n = P[i + 1]!, l = S[i + 1]! - S[i]!, dx = (n[0] - p[0]) / l, dz = (n[1] - p[1]) / l, t = clamp((x - p[0]) * dx + (z - p[1]) * dz, 0, l), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) + Math.max(0, s0 - 1 - S[i]! - t) * 0.5; if (d < b) { b = d; q.s = S[i]! + t; q.lat = d; q.dir = Math.atan2(-dx, -dz); } } return q;
  }
  /** Högsta fart här med tanke på kommande kurvor. */
  limit(s: number, want: number): number { const { S, V } = this; for (let i = 1; i < V.length; i++) { const d = S[i]! - s; if (d < -3) continue; if (d > 80) break; if (V[i]! < 90) want = Math.min(want, Math.sqrt(V[i]! ** 2 + 14 * Math.max(0, d - 2.5))); } if (s < this.slow) want = Math.min(want, 5.5); return Math.min(want, Math.sqrt(9 + 11 * Math.max(0, this.len - s))); }
}

// ---------- Banan ----------
/** Väg i höger fil från bilen till målet, med utfart från parkering eller gård. */
function route(w: World, c: Car, x: number, z: number): Track {
  const team = w.actors.get(c.seats[0]!)?.team ?? 0;
  const M = w.m, N = M.nav; const pre: P2[] = [[c.x, c.z]]; let sx = c.x, sz = c.z, S = onRoad(M, sx, sz), slow = 0;
  if (S.d > S.e.w * 0.5 - 0.6) { const busy = new Set<number>(); for (const q of w.cars.values()) { if (q === c || dist2(q.x, q.z, c.x, c.z) > 45 || Math.hypot(q.vx, q.vz) > 1.5) continue; const D = CARS[q.k]!, fx = fwdX(q.yaw), fz = fwdZ(q.yaw), R = D.hw + CARS[c.k]!.hw; for (let l = -D.hl; l <= D.hl + 0.1; l += D.hl / 2) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < (R + 0.2) ** 2) busy.add(w.grid.idx(q.x + fx * l + i, q.z + fz * l + j)); } const p = w.grid.exit(c.x, c.z, busy, (X, Z) => { const o = onRoad(M, X, Z); return o.d < o.e.w * 0.5 - 1; }, team ? [...w.deps.values()].filter((d) => d.team === team && gate(d) && dist2(d.x, d.z, c.x, c.z) < 40) : []); if (p) { for (const q of p) pre.push(q); [sx, sz] = p[p.length - 1]!; S = onRoad(M, sx, sz); for (let i = 1; i < pre.length; i++) slow += dist2(pre[i]![0], pre[i]![1], pre[i - 1]![0], pre[i - 1]![1]); } }
  const T = onRoad(M, x, z); let pts: { x: number; z: number; n: number }[] = [];
  if (S.e === T.e) pts = [{ x: S.x, z: S.z, n: -1 }, { x: T.x, z: T.z, n: -1 }]; else { let bc = 1e9; const yaw = pre.length > 1 ? yawTo(pre[pre.length - 2]![0], pre[pre.length - 2]![1], sx, sz) : c.yaw; for (const u of [S.e.a, S.e.b]) for (const v of [T.e.a, T.e.b]) { const p = roadPath(M, u, v); if (!p.length) continue; let q = dist2(S.x, S.z, N[u]!.x, N[u]!.z) + dist2(T.x, T.z, N[v]!.x, N[v]!.z); for (let i = 1; i < p.length; i++) q += dist2(N[p[i]!]!.x, N[p[i]!]!.z, N[p[i - 1]!]!.x, N[p[i - 1]!]!.z); if (Math.abs(wrapAngle(yawTo(S.x, S.z, N[u]!.x, N[u]!.z) - yaw)) > 1.8) q += 14; if (q < bc) { bc = q; pts = [{ x: S.x, z: S.z, n: -1 }, ...p.map((n) => ({ x: N[n]!.x, z: N[n]!.z, n })), { x: T.x, z: T.z, n: -1 }]; } } }
  const o: P2[] = pre; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i]!, q = pts[i + 1]!, l = dist2(p.x, p.z, q.x, q.z); if (l < 0.5) continue; const dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, wd = p.n >= 0 && q.n >= 0 ? edgeW(M, p.n, q.n) : i === 0 ? S.e.w : T.e.w, off = Math.min(2.3, wd * 0.24), c1 = i === 0 ? Math.min(5, l * 0.4) : Math.min(6, l * 0.3), c2 = i === pts.length - 2 ? 0 : Math.min(6, l * 0.3); o.push([p.x + dx * c1 - dz * off, p.z + dz * c1 + dx * off], [q.x - dx * c2 - dz * off, q.z - dz * c2 + dx * off]); }
  if (!slow) while (o.length > 2 && dist2(o[1]![0], o[1]![1], c.x, c.z) < 5) o.splice(1, 1); if (o.length < 2) o.push([x, z]); return new Track(o, slow);
}

// ---------- Provkörning ----------
interface Field { S: Shape[]; tight: Set<Shape>; C: { x: number; z: number; vx: number; vz: number; fx: number; fz: number; L: number; r: number; tight: boolean }[]; M: { x: number; z: number; vx: number; vz: number }[]; deck: boolean }
const tmp: Shape[] = [], tp = { x: 0, z: 0 };
interface Out { hit: number; d: number; t: number; x: number; z: number; yaw: number; v: number; s: number; lat: number; err: number }
class Pilot {
  F!: Field; cs: number[]; D; n = 0;
  constructor(private w: World, private c: Car, private a: Actor) { this.D = CARS[c.k]!; this.cs = carCircles(c.k); }
  /** Samlar allt som bilen kan krocka med i närheten. */
  sense(R: number, skip = 0, /** farten när man har bråttom: då räknas inte sådant som ger vika */ genom = 0): void {
    const { w, c, D, cs } = this, col = w.col; const deck = c.y - col.height(c.x, c.z) > 0.6; const S: Shape[] = [], tight = new Set<Shape>(); for (const s of col.query(c.x - R, c.z - R, c.x + R, c.z + R, tmp)) { if (!(s.f & F_MOVE) || s.own === c.id || w.cars.has(s.own)) continue; if (genom && s.f & F_LOS) { const q = col.losa.get(s.own - OWN_LOS)!; if (q.m <= 0.06 && genom > q.v + 1.5) continue; } const nx = clamp(s.x, c.x - R, c.x + R), nz = clamp(s.z, c.z - R, c.z + R), y = deck ? c.y : col.height(nx, nz); if (s.y1 + Math.abs(s.slope) < Math.min(y, c.y) + 0.3) continue; S.push(s); } this.F = { S, tight, C: [], M: [], deck };
    const fx = fwdX(c.yaw), fz = fwdZ(c.yaw); for (const s of S) for (const o of cs) if (col.overlapXZ(s, c.x + fx * o, c.z + fz * o, D.hw + 0.26)) { tight.add(s); break; }
    for (const q of w.cars.values()) { if (q === c || q.id === skip || dist2(q.x, q.z, c.x, c.z) > R + 12 || Math.abs(q.y - c.y) > 3) continue; const d = CARS[q.k]!, qx = fwdX(q.yaw), qz = fwdZ(q.yaw), L = d.hl - d.hw; let near = false; for (const o of cs) for (const e of [-L, 0, L]) if (Math.hypot(c.x + fx * o - q.x - qx * e, c.z + fz * o - q.z - qz * e) < D.hw + d.hw + 0.32) near = true; this.F.C.push({ x: q.x, z: q.z, vx: q.vx, vz: q.vz, fx: qx, fz: qz, L, r: d.hw, tight: near }); }
    for (const q of w.actors.values()) if (!q.gone && !q.car && q !== this.a && q.st !== DEAD && q.id !== skip && dist2(q.mv.x, q.mv.z, c.x, c.z) < R) this.F.M.push({ x: q.mv.x, z: q.mv.z, vx: q.mv.vx, vz: q.mv.vz });
  }
  /** 0 fritt, 1 fast hinder, 2 bil, 3 människa */
  bump(x: number, z: number, yaw: number, t: number): number {
    const { w, c, D, F, cs } = this, fx = fwdX(yaw), fz = fwdZ(yaw), y = F.deck ? c.y : w.col.height(x, z), lo = y + 0.42, hi = y + D.h * 0.85;
    for (const o of cs) { const px = x + fx * o, pz = z + fz * o; for (const s of F.S) { const dx = s.x - px, dz = s.z - pz, R = s.r + D.hw + 0.2; if (dx * dx + dz * dz > R * R) continue; const top = w.col.topAt(s, px, pz), bot = s.th > 0 ? top - s.th : s.y0; if (top <= lo || bot >= hi) continue; if (w.col.overlapXZ(s, px, pz, D.hw + (F.tight.has(s) ? -0.03 : 0.18))) return 1; } for (const q of F.C) { const X = q.x + q.vx * t, Z = q.z + q.vz * t; if (Math.abs(X - px) > 7 || Math.abs(Z - pz) > 7) continue; const l = clamp((px - X) * q.fx + (pz - Z) * q.fz, -q.L, q.L), R = D.hw + q.r + (q.tight ? -0.02 : 0.22); const ex = px - X - q.fx * l, ez = pz - Z - q.fz * l; if (ex * ex + ez * ez < R * R) return 2; } for (const q of F.M) { const ex = q.x + q.vx * t - px, ez = q.z + q.vz * t - pz; if (ex * ex + ez * ez < (D.hw + 0.65) ** 2) return 3; } } return 0;
  }
  /** Kör framåt i tanken. o = sidoläge på banan, eller fast styrutslag om k är satt. */
  roll(T: Track, f: { x: number; z: number; yaw: number; v: number; st: number; s: number }, vt: number, o: number, k: number | null, n: number, r: Out): Out {
    const { D, w } = this, dt = 0.12; let { x, z, yaw, v, st, s } = f, d = 0; r.hit = 0; r.t = n * dt; void w; this.n++;
    for (let i = 1; i <= n; i++) {
      const mx = 0.62 / (1 + v * v * 0.0042); let want: number; if (k === null) { const L = 3.2 + Math.abs(v) * 0.45; s = T.proj(x, z, s, 14).s; T.at(s + L, o, tp); const a = wrapAngle(yawTo(x, z, tp.x, tp.z) - yaw); want = clamp(-Math.atan((2 * D.wb * Math.sin(a)) / L) * (Math.abs(a) > 1.57 ? 3 : 1), -mx, mx); } else want = k * mx;
      st = damp(st, want, 7, dt); v += clamp(vt - v, -13 * dt, (v < -0.3 ? 15 : D.acc) * 0.85 * dt); const lim = (D.grip * 1.1) / Math.max(2, Math.abs(v)); yaw -= clamp((v * Math.tan(st)) / D.wb, -lim, lim) * dt; x += fwdX(yaw) * v * dt; z += fwdZ(yaw) * v * dt; d += Math.abs(v) * dt; const h = this.bump(x, z, yaw, i * dt); if (h) { r.hit = h; r.t = i * dt; break; }
    }
    const e = T.proj(x, z, f.s, 40); r.s = e.s; r.lat = e.lat; r.err = Math.abs(wrapAngle(yaw - e.dir)); r.x = x; r.z = z; r.yaw = yaw; r.v = v; r.d = d; return r;
  }
}
interface Move { dir: number; k: number; len: number }
interface Node { x: number; z: number; yaw: number; g: number; f: number; dir: number; k: number; up: Node | null }
/** Räknar ut en fickmanöver: korta bågar framåt och bakåt tills bilen står rätt på banan med fri väg. */
function* wriggle(pl: Pilot, T: Track, c: Car, s0: number, look: number, max = 900): Generator<void, Move[] | null, void> {
  const D = CARS[c.k]!, step = 0.9, open: Node[] = [{ x: c.x, z: c.z, yaw: c.yaw, g: 0, f: 0, dir: 0, k: 0, up: null }], done = new Set<number>(), o = mk(); let n = 0;
  const key = (q: Node) => (Math.round((q.x - c.x) * 2) + 90) * 200 * 24 + (Math.round((q.z - c.z) * 2) + 90) * 24 + (((Math.round(q.yaw / 0.2618) % 24) + 24) % 24);
  while (open.length && n < max) {
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i]!.f < open[b]!.f) b = i; const q = open[b]!; open[b] = open[open.length - 1]!; open.pop(); const K = key(q); if (done.has(K)) continue; done.add(K); if (++n % 110 === 0) yield;
    const e = T.proj(q.x, q.z, s0, look), es = e.s, lat = e.lat, err = Math.abs(wrapAngle(q.yaw - e.dir)); T.at(es + 4, 0, tp); const ahead = Math.abs(wrapAngle(yawTo(q.x, q.z, tp.x, tp.z) - q.yaw)); if (q.up && q.dir > 0 && lat < 1.7 && err < 0.85 && ahead < 1.1) { const h = pl.roll(T, { x: q.x, z: q.z, yaw: q.yaw, v: 2, st: -q.k * 0.3, s: es }, 5, 0, null, 11, o); if (!h.hit || h.d > 6) { const l: Move[] = []; for (let p: Node | null = q; p?.up; p = p.up) { const m = l[l.length - 1]; if (m && m.dir === p.dir && m.k === p.k) m.len += step; else l.push({ dir: p.dir, k: p.k, len: step }); } return l.reverse(); } }
    if (Math.abs(q.x - c.x) > 14 || Math.abs(q.z - c.z) > 14) continue;
    for (const dir of [1, -1]) for (const k of [0, -0.95, 0.95]) { const w = (Math.tan(k * 0.6) / D.wb) * dir; let { x, z, yaw } = q, hit = 0; for (let i = 0; i < 3 && !hit; i++) { yaw -= (w * step) / 3; x += (fwdX(yaw) * dir * step) / 3; z += (fwdZ(yaw) * dir * step) / 3; if (i) hit = pl.bump(x, z, yaw, 0); } if (hit) continue; const m: Node = { x, z, yaw, g: q.g + step * (dir < 0 ? 1.35 : 1) + (q.dir && q.dir !== dir ? 1.3 : 0) + (q.k !== k ? 0.12 : 0), f: 0, dir, k, up: q }; if (done.has(key(m))) continue; const p = T.proj(x, z, s0, look); m.f = m.g + Math.max(0, p.lat - 0.8) * 1.1 + Math.abs(wrapAngle(yaw - p.dir)) * D.wb * 0.9 - Math.min(6, p.s - s0) * 0.3; open.push(m); }
  } return null;
}
const mk = (): Out => ({ hit: 0, d: 0, t: 0, x: 0, z: 0, yaw: 0, v: 0, s: 0, lat: 0, err: 0 });
const O1 = mk(), OFFS = [0, 1.3, -1.6, 2.4, -3, -4.4, -5.8, 3.6];

export function* driveTo(b: Bot, x: number, z: number, r: number, o: DriveOpt): Gen {
  const { w, a } = b; let c = b.car(); if (!c || a.seat !== 0) return false; const car = c, D = CARS[c.k]!, pl = new Pilot(w, c, a); let T = route(w, c, x, z), s = 0, off = 0, mode = 0, hold = 0, mx = 0, want = 0, block = 0, tries = 0, re = 0, end = w.t + (o.t ?? 35 + dist2(c.x, c.z, x, z) / 3.4), jam = 0, plan: Move[] | null = null, odo = 0, think = 0, man = false, mark = w.t + 8, mpx = c.x, mpz = c.z, lost = false;
  const quit = function* (): Gen { b.shun('car' + car.id, 75); yield* b.alight(); return false; };
  for (;;) {
    c = b.car(); if (!c || c.hp <= 0 || a.seat !== 0 || a.st !== OK) return false; if (w.t > end || tries > 6 || c.y < WATER_Y + 0.25) return yield* quit(); if (o.stop?.()) return true; if (w.night && !c.lights && !D.two) command(w, a, 'lights', []); if (a.team === CRIME && w.tick % 20 === 0) for (const d of w.deps.values()) if (d.team === CRIME && !d.on && gate(d) && dist2(d.x, d.z, c.x, c.z) < 12) { b.i.b |= B_HORN; break; }
    const v = carSpeed(c), sp = Math.abs(v), ch = o.chase?.() ?? null, cd = ch ? dist2(ch.mv.x, ch.mv.z, c.x, c.z) : 0; const g = o.goal?.(); if (g && !ch && w.t > re && dist2(g[0], g[1], x, z) > 9) { x = g[0]; z = g[1]; T = route(w, c, x, z); s = 0; re = w.t + 1.2; end = Math.max(end, w.t + 25); }
    if (w.t > mark) { if (dist2(c.x, c.z, mpx, mpz) < 2.2 && mode !== 2 && w.t > jam) { tries += 1; mode = mode ? 0 : 1; hold = w.t + 1.2; mx = w.rng.sign() * w.rng.next(); jam = w.t; if (tries >= 2) { T = route(w, c, x, z); s = 0; } } mark = w.t + 5; mpx = c.x; mpz = c.z; }
    if ((w.tick + a.id) % 3 === 0) {
      const sight = ch && cd < 75 && w.col.los(c.x, c.y + 0.9, c.z, ch.mv.x, ch.mv.y + 0.9, ch.mv.z, F_MOVE, ch.car || c.id); if (ch) { if (sight) { T = new Track([[c.x, c.z], [ch.mv.x + ch.mv.vx * 0.55, ch.mv.z + ch.mv.vz * 0.55]]); s = 0; lost = false; end = w.t + 25; } else if (!lost || (w.t > re && dist2(ch.mv.x, ch.mv.z, x, z) > 14)) { const q = g ?? [ch.mv.x, ch.mv.z]; x = q[0]; z = q[1]; T = route(w, c, x, z); s = 0; lost = true; re = w.t + 1.5; end = Math.max(end, w.t + 20); } }
      let pj = T.proj(c.x, c.z, s, s < T.slow ? 7 : 24); if (!sight && pj.lat > 5.5 && w.t > re) { T = route(w, c, x, z); re = w.t + 2; pj = T.proj(c.x, c.z, 0, 7); } s = pj.s; const left = T.len - s; if (!sight && (dist2(c.x, c.z, x, z) < r || left < 2.5)) { if (sp < 1.4) return true; b.i.mz = v > 0 ? -1 : 0.7; mx = 0; want = 0; yield; continue; }
      const out = !inCity(c.x, c.z); let top = Math.min(D.top * 0.94, o.fast ? (out ? 25 : 18.5) : out ? 17 : 12.5); if (sight) top = ch!.car ? Math.min(D.top, Math.hypot(ch!.mv.vx, ch!.mv.vz) + 3 + cd * 0.35) : Math.min(20, cd * 0.9); else top = T.limit(s, top);
      pl.sense(9 + Math.min(26, sp * 1.5), sight ? ch!.car || ch!.id : 0, (o.fast || ch) && !D.two ? sp : 0); const f = { x: c.x, z: c.z, yaw: c.yaw, v, st: c.steer, s }, n = 12; const back = wrapAngle(yawTo(c.x, c.z, ...aimAt(T, s + 4)) - c.yaw); man = false;
      if (w.t >= hold) {
        // Framåt längs banan, med så litet sidosteg som möjligt
        let bc = 1e9, bo = 0, bh = 0, bd = 99; for (const q of OFFS) { const e = pl.roll(T, f, Math.max(3, top), q, null, n, O1); const cost = Math.abs(q) * 0.5 + Math.abs(q - off) * 0.25 - (e.s - s) * 0.5 + e.err * 1.2 + (e.hit ? 9 + (1 - e.t / (n * 0.12)) * 16 + (e.hit === 3 ? 3 : 0) : 0); if (cost < bc) { bc = cost; bo = q; bh = e.hit; bd = e.d; } if (!e.hit && q === 0 && e.err < 0.9) break; }
        want = top; if (bh) { want = Math.min(top, Math.sqrt(Math.max(0, (bd - (bh === 3 ? 2 : 1)) * 13))); man = bh === 3; } off = bo; mode = 0; const tight = sp < 3.2 && ((bh && bd < 3.4) || Math.abs(back) > 1.75);
        block = bh && bd < 3.4 && sp < 2 ? block + 3 * TICK : Math.max(0, block - TICK);
        if (tight && w.t > think && (block > (bh === 1 ? 0.15 : 0.9) || Math.abs(back) > 1.75)) { pl.sense(17, 0); { const g = wriggle(pl, T, c, s, s < T.slow ? 9 : 16); let q = g.next(); while (!q.done) { b.i.b |= B_JUMP; b.i.mz = 0; yield; if (!b.car() || a.seat !== 0) return false; q = g.next(); } plan = q.value; } think = w.t + (plan ? 0.5 : 2.5); b.trace(plan ? `fickmanöver ${plan.map((m) => (m.dir > 0 ? '+' : '-') + m.len.toFixed(0)).join('')}` : 'hittar ingen manöver'); block = 0; odo = 0; if (plan) { mode = 2; hold = w.t + 14; } else { tries += 0.5; mode = 1; mx = b.rnd(-1, 1); hold = w.t + 0.9; } }
      } else if (mode === 1) { const e = pl.roll(T, f, -4, 0, mx, 3, O1); if (e.hit && e.d < 0.9) { hold = w.t; if (sp < 0.5) tries += 0.12; } }
    }
    if (mode === 2 && plan && w.t < hold) {
      const m = plan[0]!; odo += (m.dir * v > 0 ? sp : 0) * TICK; const next = plan[1], left = m.len - odo - (next && next.dir !== m.dir ? sp * sp * 0.035 : 0); b.i.mx = m.k; const t = m.dir * Math.min(2.7, 1.1 + left * 1.3), set = Math.abs(c.steer - m.k * 0.6) < 0.16 || sp > 0.8;
      b.i.mz = !set && odo < 0.1 ? 0 : m.dir * v < -0.4 ? m.dir : Math.abs(v) < Math.abs(t) ? m.dir * 0.75 : m.dir * -0.1; if (!set && odo < 0.1) b.i.b |= B_JUMP; if (sp < 0.12 && set) { jam = jam || w.t; if (w.t - jam > 1) { jam = 0; plan = null; hold = w.t; tries += 0.5; think = 0; } } else jam = 0;
      if (left <= 0.05 && plan) { plan.shift(); odo = 0; if (!plan.length) { plan = null; hold = w.t; } }
    } else if (mode === 1 && w.t < hold) { b.i.mx = mx; b.i.mz = clamp((-4 - v) * 0.5, -1, 1); }
    else {
      T.at(s + 3.2 + sp * 0.45, off, tp); const L = Math.max(3, dist2(tp.x, tp.z, c.x, c.z)), an = wrapAngle(yawTo(c.x, c.z, tp.x, tp.z) - c.yaw), lim = 0.62 / (1 + sp * sp * 0.0042); b.i.mx = Math.abs(an) > 1.57 ? -Math.sign(an) : clamp(-Math.atan((2 * D.wb * Math.sin(an)) / L) / lim, -1, 1); const d = want - v; b.i.mz = want < 0.4 ? (v > 0.4 ? -1 : 0) : d > 0 ? Math.min(1, 0.25 + d * 0.3) : d < -4 ? -1 : d < -1.2 ? -0.5 : 0; if (want < 0.4 && sp < 0.6) b.i.b |= B_JUMP;
      if (man && sp > 1 && w.tick % 40 < 8) b.i.b |= B_HORN;
      if (want > 1 && sp < 0.45) { jam = jam || w.t; if (w.t - jam > 1.1) { jam = 0; tries += 0.7; mode = 1; hold = w.t + 1.1; mx = an > 0 ? 1 : -1; if (tries % 2 > 1) mx = -mx; } } else { jam = 0; if (sp > 6) tries = Math.max(0, tries - TICK * 0.12); }
    }
    yield;
  }
}
function aimAt(T: Track, s: number): P2 { T.at(s, 0, tp); return [tp.x, tp.z]; }
