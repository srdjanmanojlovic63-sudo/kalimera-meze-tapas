/** Bottarnas kropp och sinnen: blick, gång, bilkörning, handgrepp, fickor och strid. Allt går genom samma regler som för spelare. */
import { clamp, dist2, fwdX, fwdZ, segDist, wrapAngle, yawTo } from '../math.ts';
import { GUNS, ITEMS, MELEE } from '../data/items.ts';
import { CARS } from '../data/cars.ts';
import { DEPLOY } from '../data/build.ts';
import { F_MOVE, F_SIGHT } from '../world/collide.ts';
import { OWN_DOOR } from '../world/solid.ts';
import { WATER_Y } from '../world/map.ts';
import type { MapData } from '../world/types.ts';
import { B_AIM, B_CROUCH, B_FIRE, B_HORN, B_JUMP, B_RELOAD, B_SPRINT, bodyH, noInput, TICK, type Input } from './move.ts';
import { BELT, COP, CRIME, DEAD, DOWN, JAIL, MAIN, OK, S_BAG, S_MASK, S_VEST, type Actor, type Car, type DepS } from './types.ts';
import { addTo, count, moveSlot } from './inv.ts';
import { command, startUse, store } from './uses.ts';
import { toggleDoor } from './base.ts';
import { BUILT, FREE, nearestNode, roadPath, steerCar } from './nav.ts';
import { carSpeed } from './drive.ts';
import type { World } from './world.ts';

/** En uppgift är en generator: varje yield är ett steg i världen. Sant = lyckades. */
export type Gen = Generator<void, boolean, void>;
export interface Order { k: string; by: number; x: number; z: number; t: number; arg?: string }
export interface Want { n: string; pr: number; g: () => Gen }
export interface WalkOpt { run?: boolean; t?: number; tick?: () => void; stop?: () => boolean; breach?: boolean; y?: number }
export interface DriveOpt { fast?: boolean; t?: number; stop?: () => boolean; goal?: () => [number, number] | null; chase?: () => Actor | null }

// ---------- Gemensamt minne för laget ----------
export interface Site { x: number; z: number; y: number; q: number; own: number }
export interface Mind { claims: Map<string, { by: number; t: number }>; site: Site | null; siteT: number; known: Set<number>; been: Map<number, number>; said: Map<string, number>; heist: number; tips: Map<string, number> }
const minds = new WeakMap<World, [Mind, Mind, Mind]>(), pathTick = new WeakMap<World, number>();
const newMind = (): Mind => ({ claims: new Map(), site: null, siteT: 0, known: new Set(), been: new Map(), said: new Map(), heist: -999, tips: new Map() });
export function mind(w: World, team: number): Mind { let m = minds.get(w); if (!m) minds.set(w, (m = [newMind(), newMind(), newMind()])); return m[team as 0 | 1 | 2]; }
export const inCity = (x: number, z: number) => x > -133 && x < 133 && z > 6;

// ---------- Vägnätets kanter ----------
interface RoadEdge { a: number; b: number; w: number }
const edgeCache = new WeakMap<MapData, RoadEdge[]>();
function roadEdges(m: MapData): RoadEdge[] {
  let e = edgeCache.get(m); if (e) return e; e = [];
  for (const n of m.nav) for (const l of n.links) if (l > n.id) { const o = m.nav[l]!, x = (n.x + o.x) / 2, z = (n.z + o.z) / 2; let w = 6, bd = 9; for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) { const p = r.pts[i]!, q = r.pts[i + 1]!, d = segDist(x, z, p.x, p.z, q.x, q.z).d; if (d < bd) { bd = d; w = r.w; } } e.push({ a: n.id, b: l, w }); }
  edgeCache.set(m, e); return e;
}
interface OnRoad { e: RoadEdge; t: number; d: number; x: number; z: number }
export function onRoad(m: MapData, x: number, z: number): OnRoad { let b!: OnRoad, bd = 1e9; for (const e of roadEdges(m)) { const p = m.nav[e.a]!, q = m.nav[e.b]!, s = segDist(x, z, p.x, p.z, q.x, q.z); if (s.d < bd) { bd = s.d; b = { e, t: s.t, d: s.d, x: p.x + (q.x - p.x) * s.t, z: p.z + (q.z - p.z) * s.t }; } } return b; }
const edgeW = (m: MapData, a: number, b: number) => roadEdges(m).find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))?.w ?? 6;

const D3 = { x: 0, y: 0, z: 0 };
const SKILL = { react: [0.95, 0.55, 0.28], noise: [0.052, 0.03, 0.017], lag: [0.24, 0.15, 0.08], turn: [4.2, 6.5, 9.5], see: [62, 82, 104] };

export class Bot {
  i: Input = noInput(); task: Gen | null = null; name = ''; pr = 0; since = 0; born: number;
  /** motståndaren vi har ögonen på */ foe = 0; vis = false; first = 0; seen = -99; fx = 0; fy = 0; fz = 0; foes = 0;
  order: Order | null = null; bad = new Map<string, number>(); mem: Record<string, number> = {};
  private ly: number; private lp = 0; private lr = 0; private wx = 0; private wz = 0; private wr = false; private nx = 0; private ny = 0; private tired = false; private shotT = 0; private burst = 0; private sayT = -99; private strafe = 1; private strafeT = 0; private path: [number, number][] | null = null; private pi = 0;
  constructor(public w: World, public a: Actor) { this.ly = a.yaw; this.born = w.t; }
  get skill(): number { return this.w.skill; }
  get m() { return this.a.mv; }
  get mind(): Mind { return mind(this.w, this.a.team); }
  dist(x: number, z: number): number { return dist2(this.a.mv.x, this.a.mv.z, x, z); }
  rnd(a = 0, b = 1): number { return a + (b - a) * this.w.rng.next(); }
  trace(s: string): void { this.w.botLog?.(this.a, s); }

  // ---------- Början och slutet av varje steg ----------
  begin(): void { this.i = noInput(); this.lr = 0; this.wx = this.wz = 0; this.wr = false; }
  end(): Input {
    const { a, i } = this; i.s = a.seq + 1; i.rt = this.w.t; if (!this.lr && (this.wx || this.wz)) { this.ly = Math.atan2(-this.wx, -this.wz); this.lp = -0.04; this.lr = 7.5; }
    if (a.car && !this.lr) { const c = this.car(); if (c) { this.ly = c.yaw; this.lp = 0; this.lr = 6; } }
    const m = (this.lr || 4) * TICK, k = 0.36; const yaw = wrapAngle(a.yaw + clamp(wrapAngle(this.ly - a.yaw) * k, -m, m)), ap = clamp(a.ap + clamp((this.lp - a.ap) * k, -m, m), -1.4, 1.4); i.yaw = i.ay = yaw; i.pitch = i.ap = ap;
    if (!a.car && (this.wx || this.wz)) { const l = Math.hypot(this.wx, this.wz), x = this.wx / l, z = this.wz / l, fx = fwdX(yaw), fz = fwdZ(yaw), s = Math.min(1, l); i.mz = (x * fx + z * fz) * s; i.mx = (-x * fz + z * fx) * s; const st = a.mv.st; if (st < 0.06) this.tired = true; else if (st > 0.42) this.tired = false; if (this.wr && !this.tired && i.mz > 0.3) i.b |= B_SPRINT; }
    return i;
  }
  /** Vill gå åt det hållet i världen. */
  go(dx: number, dz: number, run = false): void { this.wx = dx; this.wz = dz; this.wr = run; }
  look(yaw: number, pitch: number, rate = 7): void { this.ly = yaw; this.lp = pitch; this.lr = rate; }
  lookAt(x: number, y: number, z: number, rate = 7): void { const e = this.w.eye(this.a); this.look(yawTo(e.x, e.z, x, z), Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)), rate); }
  /** Hur många radianer blicken har kvar till punkten. */
  off(x: number, z: number): number { return Math.abs(wrapAngle(yawTo(this.a.mv.x, this.a.mv.z, x, z) - this.a.yaw)); }
  say(txt: string, gap = 25, tone: 'info' | 'bad' | 'good' | 'crime' | 'cop' | 'money' = 'info'): void { const { w, a } = this; if (w.t - this.sayT < 2.5 || !w.players(a.team).some((p) => !p.bot)) return; const M = this.mind.said; if ((M.get(txt) ?? -99) > w.t - gap) return; M.set(txt, w.t); this.sayT = w.t; w.team(a.team, txt, tone, a.name.replace(/\*$/, '')); }
  /** Tar en uppgift för laget så att två bottar inte gör samma sak. */
  claim(k: string, s = 20): boolean { const c = this.mind.claims, o = c.get(k); if (o && o.by !== this.a.id && o.t > this.w.t && this.w.actors.has(o.by)) return false; c.set(k, { by: this.a.id, t: this.w.t + s }); return true; }
  drop(k: string): void { const o = this.mind.claims.get(k); if (o?.by === this.a.id) this.mind.claims.delete(k); }
  /** Glöm något som inte gick en stund. */
  shun(k: string, s = 60): void { this.bad.set(k, this.w.t + s); }
  shunned(k: string): boolean { return (this.bad.get(k) ?? 0) > this.w.t; }
  start(n: string, pr: number, g: Gen): void { if (this.task) this.quit(); this.task = g; this.name = n; this.pr = pr; this.since = this.w.t; this.path = null; this.trace('→ ' + n); }
  quit(): void { const t = this.task; this.task = null; this.pr = 0; this.name = ''; try { t?.return(false); } catch { /* färdig */ } if (this.a.open) command(this.w, this.a, 'close', []); if (this.a.act && this.a.act.k !== 'heal') this.a.act = null; }
  *wait(s: number, f?: () => void): Gen { const t = this.w.t + s; while (this.w.t < t) { f?.(); yield; } return true; }
  /** Står still och ser sig omkring. */
  *idle(s: number): Gen { let y = this.a.yaw, t = 0; const e = this.w.t + s; while (this.w.t < e) { if (this.w.t > t) { t = this.w.t + this.rnd(1.2, 3); y = this.a.yaw + this.rnd(-1.4, 1.4); } this.look(y, 0, 2); yield; } return true; }

  // ---------- Syn ----------
  /** Ser boten den här personen just nu? */
  sees(b: Actor, max = SKILL.see[this.skill]!): boolean {
    const { w, a } = this, d = this.dist(b.mv.x, b.mv.z); if (b.gone || b.st === DEAD || b.st === JAIL) return false; const quiet = (w.night && !b.lamp && !b.car ? 0.62 : 1) * (b.mv.cr > 0.5 ? 0.65 : 1) * (a.flash > 0.4 ? 0 : 1); if (d > max * quiet) return false;
    const heard = b.noise > d * 1.25; if (d > 3.5 && !heard && !w.facing(a, b.mv.x, b.mv.z, a.car ? -0.2 : 0.12)) return false; return w.sees(a, b, max);
  }
  spot(b: Actor): void { const { w } = this; if (this.foe !== b.id || !this.vis) this.first = Math.max(w.t - (w.t - this.seen < 2.5 && this.foe === b.id ? 0.4 : 0), this.first); if (this.foe !== b.id) this.first = w.t; this.foe = b.id; this.vis = true; this.seen = w.t; this.fx = b.mv.x; this.fy = b.mv.y; this.fz = b.mv.z; }
  target(): Actor | null { const b = this.foe ? this.w.actors.get(this.foe) : null; return b && !b.gone && b.st !== DEAD && b.st !== JAIL ? b : null; }

  // ---------- Fickor ----------
  n(k: string): number { return count(this.a.inv, k); }
  /** Har saken i handen. Flyttar fram den till bältet om det behövs. */
  hold(k: string): boolean {
    const { w, a } = this; let i = a.inv.findIndex((s, j) => j < BELT && s?.k === k); if (i < 0) { const j = a.inv.findIndex((s, q) => q >= BELT && s?.k === k); if (j < 0) return false; i = this.freeBelt(k); if (!moveSlot(a.inv, j, a.inv, i, 0, () => true, () => true)) return false; }
    if (a.sel !== i) { command(w, a, 'sel', [i]); return false; } return a.draw <= 0;
  }
  private freeBelt(k: string): number { const I = this.a.inv; for (let i = 0; i < BELT; i++) if (!I[i]) return i; const keep = (q: string) => (GUNS[q] ? 9 : q === 'cuffs' ? 8 : q === 'bandage' || q === 'medkit' ? 7 : q === 'axe' || q === 'pick' ? 5 : q === 'plan' || q === 'hammer' ? 5 : DEPLOY[q] ? 1 : ITEMS[q]?.cat === 'tool' ? 4 : 2); let b = 0, bv = 99; for (let i = 0; i < BELT; i++) { const v = keep(I[i]!.k); if (v < bv && I[i]!.k !== k) { bv = v; b = i; } } return b; }
  mask(on: boolean): void { const { a, w } = this, I = a.inv; if (on === (I[S_MASK]?.k === 'mask')) return; if (on) { const j = I.findIndex((s, q) => q < MAIN && s?.k === 'mask'); if (j >= 0) command(w, a, 'mv', [0, j, 0, S_MASK, 0]); } else { const j = I.findIndex((s, q) => q >= BELT && q < MAIN && !s); if (j >= 0) command(w, a, 'mv', [0, S_MASK, 0, j, 0]); } }
  /** Tar på sig väst och väska som ligger i fickan. */
  dress(): void { const { a, w } = this, I = a.inv; for (let j = 0; j < MAIN; j++) { const k = I[j]?.k; if (k === 'bag' && !I[S_BAG]) command(w, a, 'mv', [0, j, 0, S_BAG, 0]); else if ((k === 'vest1' || k === 'vest2') && (!I[S_VEST] || (I[j]!.d ?? 50) > (I[S_VEST]!.d ?? 0) + 15)) command(w, a, 'mv', [0, j, 0, S_VEST, 0]); } }
  /** Ur fickorna till det öppna förrådet. */
  put(k: string, n = 1e9): number { const { a, w } = this, S = store(w, a); if (!S || !S.ok(0, k)) return 0; let m = 0; for (let i = 0; i < a.inv.length && m < n; i++) { const q = a.inv[i]; if (!q || q.k !== k || i === S_VEST || i === S_MASK || i === S_BAG) continue; const t = Math.min(q.n, n - m), left = addTo(S.s, q.k, t, q.d, q.m), g = t - left; q.n -= g; m += g; if (q.n <= 0) a.inv[i] = null; if (left) break; } if (m) w.mark(S.d ? 'D' : 'C', S.id); return m; }
  /** Ur det öppna förrådet till fickorna. */
  grab(k: string, n = 1e9): number { const { a, w } = this, S = store(w, a); if (!S) return 0; let m = 0; for (let i = 0; i < S.s.length && m < n; i++) { const q = S.s[i]; if (!q || (k && q.k !== k)) continue; const t = Math.min(q.n, n - m), room = [...a.inv.keys()].filter((j) => (j >= BELT && j < MAIN) || (j > S_BAG && a.inv[S_BAG]?.k === 'bag')), left = addTo(a.inv, q.k, t, q.d, q.m, room), g = t - left; q.n -= g; m += g; if (q.n <= 0) S.s[i] = null; if (left) break; } if (m) w.mark(S.d ? 'D' : 'C', S.id); return m; }
  room(): number { let n = 0; for (let j = BELT; j < MAIN; j++) if (!this.a.inv[j]) n++; return n; }

  // ---------- Gå ----------
  private mayPath(): boolean { if (pathTick.get(this.w) === this.w.tick) return false; pathTick.set(this.w, this.w.tick); return true; }
  /** Nästa delmål på en lång promenad: längs gatorna i stan, annars rakt fram. */
  private leg(x: number, z: number): [number, number] {
    const { w } = this, m = this.m, M = w.m, d = this.dist(x, z); const mx = (m.x + x) / 2, mz = (m.z + z) / 2;
    if (inCity(m.x, m.z) || inCity(x, z) || inCity(mx, mz)) { const p = roadPath(M, nearestNode(M, m.x, m.z), nearestNode(M, x, z)); let b = 0; p.forEach((n, i) => { const q = M.nav[n]!; if (dist2(q.x, q.z, m.x, m.z) < 62) b = i; }); if (b === 0 && p.length > 1 && dist2(M.nav[p[0]!]!.x, M.nav[p[0]!]!.z, m.x, m.z) < 14) b = 1; const q = M.nav[p[b] ?? 0]!; if (p.length && dist2(q.x, q.z, m.x, m.z) > 9) return [q.x, q.z]; }
    const t = Math.min(1, 55 / d); return w.grid.spot(m.x + (x - m.x) * t, m.z + (z - m.z) * t, 8) ?? [x, z];
  }
  *walk(x: number, z: number, r = 0.7, o: WalkOpt = {}): Gen {
    const { w, a } = this, m = this.m; const end = w.t + (o.t ?? 14 + this.dist(x, z) * 0.5); let fails = 0, stuck = 0, ck = w.t + 0.8, cx = m.x, cz = m.z, side = 0, sideT = 0; this.path = null;
    while (w.t < end && a.st === OK) {
      if (a.car) { yield* this.alight(); continue; } const d = dist2(a.mv.x, a.mv.z, x, z); if (d <= r && (o.y === undefined || Math.abs(a.mv.y - o.y) < 1.7)) return true; if (o.stop?.()) return false;
      if (!this.path) {
        if (!this.mayPath()) { o.tick?.(); yield; continue; } const far = d > 75, [tx, tz] = far ? this.leg(x, z) : [x, z]; const p = w.grid.path(a.mv.x, a.mv.z, tx, tz, far ? 6000 : 9000, 2, a.team === COP, !!o.breach);
        if (!p?.length || !w.grid.full) { if (++fails > 3) return this.dist(x, z) <= r + 0.6; if (!p?.length) { const an = this.rnd(0, 6.28), e = w.t + 0.5; while (w.t < e) { this.go(Math.cos(an), Math.sin(an)); o.tick?.(); yield; } continue; } } this.path = p; this.pi = 0;
      }
      const q = this.path[this.pi]!, dq = dist2(a.mv.x, a.mv.z, q[0], q[1]); if (dq < (this.pi === this.path.length - 1 ? Math.min(0.35, r) : 0.55)) { if (++this.pi >= this.path.length) this.path = null; if (this.path) continue; o.tick?.(); yield; continue; }
      if (w.t > ck) { const mv = dist2(a.mv.x, a.mv.z, cx, cz); cx = a.mv.x; cz = a.mv.z; ck = w.t + 0.8; if (mv < 0.45 && a.stun <= 0) { stuck++; if (stuck % 2) this.i.b |= B_JUMP; if (stuck >= 2) { side = w.rng.sign(); sideT = w.t + 0.55; } if (stuck % 3 === 0) { this.path = null; w.grid.dirty(a.mv.x, a.mv.z, 2); if (stuck >= 9) return false; continue; } } else stuck = Math.max(0, stuck - 1); }
      let dx = q[0] - a.mv.x, dz = q[1] - a.mv.z; if (w.t < sideT) { const t = dx; dx += -dz * side * 1.4; dz += t * side * 1.4; } this.go(dx / dq, dz / dq, o.run ?? d > 5); this.doors(dx, dz); o.tick?.(); yield;
    }
    return false;
  }
  /** Öppnar dörrar vi går mot. */
  doors(dx = 0, dz = 0): void {
    const { w, a } = this; if ((w.tick + a.id) % 4) return; const X = a.mv.x, Z = a.mv.z, toward = (x: number, z: number) => (x - X) * dx + (z - Z) * dz > -0.3;
    w.m.doors.forEach((q, i) => { if (Math.abs(q.x - X) > 1.9 || Math.abs(q.z - Z) > 1.9) return; const d = w.doors[i]!; if (d.open || q.lock === 'cell' || q.lock === 'vault' || (d.lock && a.team !== COP) || !toward(q.x, q.z)) return; w.setDoor(i, true); });
    for (const d of w.deps.values()) if (d.team === a.team && !d.on && DEPLOY[d.k]!.use === 'door' && Math.abs(d.x - X) < 1.9 && Math.abs(d.z - Z) < 1.9 && toward(d.x, d.z)) toggleDoor(w, d, true);
  }
  /** Fri ruta nära något, med fri väg mellan händerna och målet. */
  stand(x: number, y: number, z: number, r = 1.9, own = 0, fx = 0, fz = 0): [number, number] | null {
    const { w, a } = this, G = w.grid; let b: [number, number] | null = null, bs = 1e9; const R = Math.ceil(r);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const cx = Math.floor(x) + i + 0.5, cz = Math.floor(z) + j + 0.5, d = dist2(cx, cz, x, z); if (d > r || d < 0.3) continue; const k = G.idx(cx, cz); if (k < 0 || G.cell(k) !== FREE) continue; const h = G.h[k]!; if (Math.abs(h + 1 - y) > 2) continue;
      const ey = h + 1.35, l = Math.hypot(x - cx, y - ey, z - cz), hit = w.col.raycast(cx, ey, cz, (x - cx) / l, (y - ey) / l, (z - cz) / l, l, F_MOVE, own); if (hit && hit.t < l - 0.8) continue; const front = fx || fz ? ((cx - x) * fx + (cz - z) * fz) / d : 1; const s = Math.abs(d - 1.15) + dist2(cx, cz, a.mv.x, a.mv.z) * 0.04 + (1 - front) * 0.6; if (s < bs) { bs = s; b = [cx, cz]; }
    }
    return b;
  }
  /** Går fram, vänder sig mot saken och gör handgreppet klart. */
  *use(k: string, id: number, x: number, y: number, z: number, r = 1.9, o: { own?: number; fx?: number; fz?: number; tick?: () => void; t?: number; breach?: boolean } = {}): Gen {
    const { w, a } = this; const e0 = w.eye(a); const near = Math.hypot(e0.x - x, e0.z - z) < r && !a.car; let free = near; if (near) { const l = Math.hypot(x - e0.x, y - e0.y, z - e0.z), h = w.col.raycast(e0.x, e0.y, e0.z, (x - e0.x) / l, (y - e0.y) / l, (z - e0.z) / l, l, F_MOVE, o.own ?? 0); free = !h || h.t > l - 0.8; }
    if (!free) { const s = this.stand(x, y, z, r, o.own ?? 0, o.fx ?? 0, o.fz ?? 0); if (!(yield* this.walk(s?.[0] ?? x, s?.[1] ?? z, s ? 0.45 : r * 0.8, { tick: o.tick, t: o.t, breach: o.breach }))) return false; }
    const t = w.t + 1.5; while (w.t < t) { this.lookAt(x, y, z, 8); if (this.off(x, z) < 0.25) break; yield; } if (!startUse(w, a, k, id, true)) return false; if (!a.act) { yield; return true; }
    const dur = a.act.dur; let last = 0; while (a.act && a.act.k === k) { last = a.act.t; this.lookAt(x, y, z); yield; } return last > dur - 0.1;
  }
  *open(d: DepS): Gen { const f = DEPLOY[d.k]!; return yield* this.use('open', d.id, d.x, d.y + Math.min(1.1, f.h * 0.6), d.z, 2, { own: d.id, fx: Math.sin(d.yaw), fz: Math.cos(d.yaw) }); }

  // ---------- Bil ----------
  car(): Car | undefined { return this.a.car ? this.w.cars.get(this.a.car) : undefined; }
  *alight(): Gen { const { w, a } = this; const t = w.t + 6; while (a.car) { const c = this.car(); if (!c || a.seat !== 0 || Math.hypot(c.vx, c.vz) < 1.6 || w.t > t) { if (c && a.seat === 0 && c.siren) command(w, a, 'siren', []); command(w, a, 'exit', []); yield; continue; } this.i.mz = carSpeed(c) > 0 ? -1 : 0.6; this.i.b |= B_JUMP; yield; } return true; }
  usable(c: Car): boolean { const cop = this.a.team === COP; return c.hp > CARS[c.k]!.hp * 0.22 && c.burn <= 0 && !c.flat && c.k !== 'armored' && !CARS[c.k]!.two && c.y > WATER_Y + 0.4 && (cop ? !c.lock || c.team === COP : !c.lock && c.team !== COP) && Math.hypot(c.vx, c.vz) < 2 && !this.shunned('car' + c.id); }
  /** Närmaste bil som går att ta. */
  findCar(max = 45): Car | null { let b: Car | null = null, bd = max; for (const c of this.w.cars.values()) { if (c.seats[0] || c.ev || !this.usable(c)) continue; const d = this.dist(c.x, c.z) - (c.team === this.a.team ? 12 : 0) + (c.k === 'epa' ? 10 : 0); if (d < bd && (this.mind.claims.get('car' + c.id)?.t ?? 0) < this.w.t) { bd = d; b = c; } } return b; }
  *board(c: Car, seat = 0): Gen {
    const { w, a } = this, D = CARS[c.k]!; if (a.car === c.id) return true; this.claim('car' + c.id, 25);
    for (let q = 0; q < 2; q++) { const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), s = (seat === 1 ? -1 : 1) * (q ? -1 : 1), p: [number, number] = [c.x + fz * (D.hw + 0.7) * s, c.z - fx * (D.hw + 0.7) * s]; if (!(yield* this.walk(p[0], p[1], 0.8, { t: 6 + this.dist(p[0], p[1]) * 0.45, stop: () => Math.hypot(c.vx, c.vz) > 5 || (seat === 0 && !!c.seats[0] && c.seats[0] !== a.id) })) && this.dist(c.x, c.z) > 3) continue; if (c.hp <= 0 || Math.hypot(c.vx, c.vz) > 4 || this.dist(c.x, c.z) > D.hl + 2) continue; const st = c.seats[seat] ? c.seats.indexOf(0) : seat; if (st < 0) return false; if (w.enterCar(a, c, st)) { yield; return true; } }
    this.shun('car' + c.id, 90); return false;
  }
  /** Körbana i höger fil från bilen till målet. */
  private route(c: Car, x: number, z: number): [number, number][] {
    const M = this.w.m, N = M.nav, S = onRoad(M, c.x, c.z), T = onRoad(M, x, z); let pts: { x: number; z: number; n: number }[] = [];
    if (S.e === T.e) pts = [{ x: S.x, z: S.z, n: -1 }, { x: T.x, z: T.z, n: -1 }]; else { let bc = 1e9; for (const u of [S.e.a, S.e.b]) for (const v of [T.e.a, T.e.b]) { const p = roadPath(M, u, v); if (!p.length) continue; let q = dist2(S.x, S.z, N[u]!.x, N[u]!.z) + dist2(T.x, T.z, N[v]!.x, N[v]!.z); for (let i = 1; i < p.length; i++) q += dist2(N[p[i]!]!.x, N[p[i]!]!.z, N[p[i - 1]!]!.x, N[p[i - 1]!]!.z); if (Math.abs(wrapAngle(yawTo(S.x, S.z, N[u]!.x, N[u]!.z) - c.yaw)) > 1.8) q += 14; if (q < bc) { bc = q; pts = [{ x: S.x, z: S.z, n: -1 }, ...p.map((n) => ({ x: N[n]!.x, z: N[n]!.z, n })), { x: T.x, z: T.z, n: -1 }]; } } }
    const o: [number, number][] = []; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i]!, q = pts[i + 1]!, l = dist2(p.x, p.z, q.x, q.z); if (l < 0.5) continue; const dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, w = p.n >= 0 && q.n >= 0 ? edgeW(M, p.n, q.n) : i === 0 ? S.e.w : T.e.w, off = Math.min(2.3, w * 0.24), c1 = i === 0 ? 0 : Math.min(6, l * 0.3), c2 = i === pts.length - 2 ? 0 : Math.min(6, l * 0.3); o.push([p.x + dx * c1 - dz * off, p.z + dz * c1 + dx * off], [q.x - dx * c2 - dz * off, q.z - dz * c2 + dx * off]); }
    return o.length ? o : [[c.x, c.z], [x, z]];
  }
  *drive(x: number, z: number, r = 9, o: DriveOpt = {}): Gen {
    const { w, a } = this; let c = this.car(); if (!c || a.seat !== 0) return false; let P = this.route(c, x, z), i = 0, lat = 0, slow = 0, back = 0, tries = 0, re = 0, end = w.t + (o.t ?? 25 + dist2(c.x, c.z, x, z) / 4), side = 1;
    for (;;) {
      c = this.car(); if (!c || c.hp <= 0 || a.seat !== 0 || a.st !== OK) return false; if (w.t > end || tries > 5 || c.y < WATER_Y + 0.25) { yield* this.alight(); return false; } if (o.stop?.()) return true; if (w.night && !c.lights) command(w, a, 'lights', []);
      const g = o.goal?.(); if (g && w.t > re && dist2(g[0], g[1], x, z) > 9) { x = g[0]; z = g[1]; P = this.route(c, x, z); i = 0; re = w.t + 1.2; end = Math.max(end, w.t + 20); }
      const v = carSpeed(c), sp = Math.abs(v), top = CARS[c.k]!.top; if (back > 0) { back -= TICK; this.i.mz = -0.85; this.i.mx = side; if (back <= 0) lat = 0; yield; continue; }
      let tx: number, tz: number, want: number; const ch = o.chase?.(); const cd = ch ? dist2(ch.mv.x, ch.mv.z, c.x, c.z) : 0;
      if (ch && cd < 75 && w.col.los(c.x, c.y + 0.9, c.z, ch.mv.x, ch.mv.y + 0.9, ch.mv.z, F_MOVE, ch.car || c.id)) { tx = ch.mv.x + ch.mv.vx * 0.55; tz = ch.mv.z + ch.mv.vz * 0.55; const tv = Math.hypot(ch.mv.vx, ch.mv.vz); want = ch.car ? Math.min(top, tv + 3 + cd * 0.35) : Math.min(20, cd * 0.9); re = Math.min(re, w.t); x = ch.mv.x + 99; end = w.t + 20; }
      else {
        if (ch && x > 400) { x = ch.mv.x; z = ch.mv.z; P = this.route(c, x, z); i = 0; }
        const near = dist2(c.x, c.z, x, z); let s = 0, rest = 0; for (;;) { const p = P[i]!, q = P[i + 1]; if (!q) break; const l = dist2(p[0], p[1], q[0], q[1]) || 0.01; s = ((c.x - p[0]) * (q[0] - p[0]) + (c.z - p[1]) * (q[1] - p[1])) / l; if (s > l - 1 && i < P.length - 2) { i++; continue; } rest = l - s; break; } let ahead = Math.max(0, rest); for (let j = i + 1; j < P.length - 1; j++) ahead += dist2(P[j]![0], P[j]![1], P[j + 1]![0], P[j + 1]![1]);
        if (near < r || ahead < 2.5) { if (sp < 1.4) return true; this.i.mz = v > 0 ? -1 : 0.7; yield; continue; }
        // Siktpunkt längs banan och högsta fart före kurvor
        const out = !inCity(c.x, c.z); want = Math.min(top * 0.92, o.fast ? (out ? 25 : 18) : out ? 17 : 12); let L = 4.5 + sp * 0.5, j = i, at = Math.max(0, s); tx = P[P.length - 1]![0]; tz = P[P.length - 1]![1]; let far = -at, set = false; for (; j < P.length - 1; j++) { const p = P[j]!, q = P[j + 1]!, l = dist2(p[0], p[1], q[0], q[1]) || 0.01; if (!set && at + L <= l) { tx = p[0] + ((q[0] - p[0]) * (at + L)) / l; tz = p[1] + ((q[1] - p[1]) * (at + L)) / l; set = true; } else if (!set) { L -= l - at; at = 0; } far += l; const n = P[j + 2]; if (n) { const turn = Math.abs(wrapAngle(yawTo(q[0], q[1], n[0], n[1]) - yawTo(p[0], p[1], q[0], q[1]))); if (turn > 0.18) { const vt = turn > 0.62 ? 6.4 : turn > 0.38 ? 9 : 14; want = Math.min(want, Math.sqrt(vt * vt + 13 * Math.max(0, far - 2))); } } if (far > 70) break; } want = Math.min(want, Math.sqrt(9 + 11 * ahead));
      }
      // Hinder: byt sida om det går, bromsa annars
      const dl = dist2(c.x, c.z, tx, tz) || 1, ux = (tx - c.x) / dl, uz = (tz - c.z) / dl, reach = CARS[c.k]!.hl + 3 + sp * 0.95; const obs: [number, number, number, boolean][] = []; for (const q of w.cars.values()) { if (q === c || (ch && q.id === ch.car)) continue; const f = (q.x - c.x) * ux + (q.z - c.z) * uz; if (f < 0.5 || f > reach + 2.5) continue; const vf = q.vx * ux + q.vz * uz; if (vf > sp - 0.5 && vf > 4) continue; obs.push([f - CARS[q.k]!.hl * 0.7, -(q.x - c.x) * uz + (q.z - c.z) * ux, 0.95 + Math.abs(Math.sin(q.yaw - c.yaw)) * 1.3, false]); } for (const q of w.actors.values()) { if (q.gone || q.car || q === a || q.st === DEAD || (ch && q === ch)) continue; const f = (q.mv.x - c.x) * ux + (q.mv.z - c.z) * uz; if (f > 0.5 && f < reach) obs.push([f, -(q.mv.x - c.x) * uz + (q.mv.z - c.z) * ux, 0.45, true]); }
      let pick = 0, hitF = 1e9, man = false; if (obs.length) { const free = (l: number) => { let m = 1e9; for (const [f, s, hw, p] of obs) { const at = l * Math.min(1, f / Math.max(6, dl)); if (Math.abs(s - at) < hw + CARS[c!.k]!.hw + 0.25 && f < m) { m = f; man = p; } } return m; }; hitF = -1; for (const l of [lat, 0, -2.7, 1.8, -4.4]) { const f = free(l); if (f > hitF + 3) { hitF = f; pick = l; } if (f > 1e8) break; } free(pick); }
      lat += clamp(pick - lat, -5 * TICK, 5 * TICK); if (Math.abs(lat) > 0.05) { tx += -uz * lat; tz += ux * lat; } if (hitF < 1e8) { want = Math.min(want, Math.max(0, (hitF - 2.2) * (man ? 0.9 : 1.1))); if (man && hitF < 9 && w.tick % 40 < 8) this.i.b |= B_HORN; }
      const st = steerCar(c, tx, tz, want); this.i.mx = st.mx; this.i.mz = want < 0.5 ? (v > 0.5 ? -1 : 0) : st.mz; if (want > 1.5 && sp < 0.6) { slow += TICK; if (slow > 1.3) { slow = 0; tries++; back = 1.1 + tries * 0.25; side = wrapAngle(yawTo(c.x, c.z, tx, tz) - c.yaw) > 0 ? 1 : -1; if (tries % 2 === 0) side = -side; } } else if (want <= 1.5) { slow += TICK * 0.35; if (slow > 4) { slow = 0; tries++; back = 1.4; side = w.rng.sign(); } } else { slow = Math.max(0, slow - TICK); if (sp > 6) tries = Math.max(0, tries - TICK * 0.15); }
      yield;
    }
  }
  /** Tar sig dit på bästa sätt: bil om det är långt, annars till fots. */
  *travel(x: number, z: number, r = 2, o: { fast?: boolean; siren?: boolean; tick?: () => void; stop?: () => boolean; walk?: boolean; park?: number } = {}): Gen {
    const { w, a } = this;
    for (let q = 0; q < 3; q++) {
      const d = this.dist(x, z), R = onRoad(w.m, x, z), foot = dist2(R.x, R.z, x, z); let c = this.car();
      if (!o.walk && a.seat === 0 && c && d > 28 + foot * 0.5) { if (o.siren && !c.siren) command(w, a, 'siren', []); yield* this.drive(R.x, R.z, o.park ?? 7, { fast: o.fast, stop: o.stop }); if (o.stop?.()) return false; if (a.car) yield* this.alight(); continue; }
      if (!o.walk && !a.car && d > 95 && d > foot * 1.4) { c = this.findCar(d > 200 ? 70 : 42) ?? undefined; if (c && (yield* this.board(c))) continue; }
      if (yield* this.walk(x, z, r, { tick: o.tick, stop: o.stop })) return true; if (o.stop?.() || a.st !== OK) return false;
    }
    return this.dist(x, z) < r + 1;
  }

  // ---------- Strid ----------
  /** Bästa skjutvapnet för avståndet, om det finns skott. */
  gun(d: number, taser = false): string { const I = this.a.inv; let b = '', bs = -1; for (let i = 0; i < I.length; i++) { const s = I[i]; const g = s && GUNS[s.k]; if (!g || (s.k === 'taser') !== taser) continue; const am = (s.d ?? 0) + count(I, g.ammo); if (am <= 0) continue; const fall = g.min + (1 - g.min) * clamp(1 - (d - g.r0) / (g.r1 - g.r0), 0, 1), acc = clamp((0.5 / Math.max(1, d) + 0.004) / (g.ads + 0.008), 0.12, 1); const v = g.dmg * g.pellets * fall * acc * Math.min(6, g.rpm / 60) * ((s.d ?? 0) > 0 ? 1 : 0.55); if (v > bs) { bs = v; b = s.k; } } return b; }
  /** Siktar och skjuter på målet detta steg. Rör inte benen. */
  shoot(b: Actor, o: { taser?: boolean; hold?: boolean } = {}): void {
    const { w, a, i } = this, s = this.skill, d = Math.max(0.6, this.dist(b.mv.x, b.mv.z)); const k = this.gun(d, o.taser), g = GUNS[k]; if (!g) { this.melee(b); return; }
    const h = b.hist, lag = w.t - SKILL.lag[s]!; let X = b.mv.x, Y = b.mv.y, Z = b.mv.z; for (let q = h.length - 5; q >= 0; q -= 5) if (h[q]! <= lag) { X = h[q + 1]!; Y = h[q + 2]!; Z = h[q + 3]!; break; } if (b.car) { const e = w.eye(b); X = e.x; Y = e.y - 0.25; Z = e.z; } else Y += b.st === DOWN ? 0.3 : bodyH(b.mv.cr) * (s === 2 && d < 26 ? 0.8 : 0.66);
    const on = w.t - this.first, sig = SKILL.noise[s]! * (1 + 1.3 * Math.exp(-on / 0.9)) * (1 + Math.min(1.2, Math.hypot(b.mv.vx, b.mv.vz) / 8)) * (a.hurtT < 0.5 ? 1.35 : 1), e = Math.exp(-TICK / 0.35), n = Math.sqrt(1 - e * e); this.nx = this.nx * e + sig * n * w.rng.gauss(); this.ny = this.ny * e + sig * 0.7 * n * w.rng.gauss(); const ey = w.eye(a), yw = yawTo(ey.x, ey.z, X, Z), pt = Math.atan2(Y - ey.y, Math.hypot(X - ey.x, Z - ey.z)); this.look(yw + this.nx, pt + this.ny, SKILL.turn[s]!);
    if (!this.hold(k)) return; const it = a.inv[a.sel]; if (!it || a.rel > 0) return; if ((it.d ?? 0) <= 0) { i.b |= B_RELOAD; return; } if (d > 7 && !a.car) i.b |= B_AIM; if (o.hold || on < SKILL.react[s]! || !this.vis || Math.abs(wrapAngle(yw - a.ay)) > 0.07 + 0.35 / d) { this.burst = 0; return; } if (o.taser && d > 9.6) return;
    if (this.mate(b, d)) return; if (g.auto) { if (this.burst > 0) { this.burst -= TICK; i.b |= B_FIRE; if (this.burst <= 0) this.shotT = w.t + this.rnd(0.18, 0.55 - s * 0.12) + d * 0.006; } else if (w.t > this.shotT) this.burst = d < 9 ? this.rnd(0.35, 0.7) : this.rnd(0.12, 0.36); } else if (w.t > this.shotT && !(a.b & B_FIRE)) { i.b |= B_FIRE; this.shotT = w.t + (60 / g.rpm) * this.rnd(1.1, 2.1 - s * 0.35) + (d > 22 ? this.rnd(0.05, 0.25) : 0); }
  }
  /** Står en lagkamrat eller civil i skottlinjen? */
  private mate(b: Actor, d: number): boolean { const { w, a } = this, yx = fwdX(a.ay), yz = fwdZ(a.ay); for (const q of w.actors.values()) { if (q === a || q === b || q.gone || q.st !== OK || (q.kind === 'pl' ? q.team !== a.team : a.team !== COP)) continue; const dx = q.mv.x - a.mv.x, dz = q.mv.z - a.mv.z, f = dx * yx + dz * yz; if (f > 0.4 && f < d - 0.5 && Math.abs(dx * yz - dz * yx) < 0.42) return true; } return false; }
  melee(b: Actor): void { const { a, i } = this, k = a.team === COP ? 'baton' : (['bat', 'axe', 'knife', 'pick', 'hammer', 'rock'].find((q) => this.n(q)) ?? ''); this.lookAt(b.mv.x, b.mv.y + 1.2, b.mv.z, 9); if (k && !this.hold(k)) return; const m = MELEE[k] ?? MELEE['']!; if (this.dist(b.mv.x, b.mv.z) < m.reach + 0.1 && this.off(b.mv.x, b.mv.z) < 0.5) i.b |= B_FIRE; }
  reload(): void { const it = this.a.inv[this.a.sel], g = it && GUNS[it.k]; if (g && (it.d ?? 0) < g.mag && count(this.a.inv, g.ammo) > 0 && this.a.rel <= 0) this.i.b |= B_RELOAD; }
  /** Sidsteg i strid, med lagom avstånd för vapnet. */
  dance(b: Actor, ideal: number): void { const { w, a } = this, d = this.dist(b.mv.x, b.mv.z) || 1; if (w.t > this.strafeT) { this.strafeT = w.t + this.rnd(0.5, 1.5); this.strafe = w.rng.sign() * (w.rng.chance(0.2) ? 0 : 1); } const ux = (b.mv.x - a.mv.x) / d, uz = (b.mv.z - a.mv.z) / d, f = d > ideal + 3 ? 1 : d < ideal - 3 ? -0.8 : 0; this.go(ux * f - uz * this.strafe * 0.8, uz * f + ux * this.strafe * 0.8, false); if (this.skill === 2 && d > 14 && this.strafe === 0) this.i.b |= B_CROUCH; }
  /** Närmaste plats där fienden inte kan se oss. */
  cover(x: number, y: number, z: number, max = 12): [number, number] | null { const { w, a } = this, G = w.grid; let b: [number, number] | null = null, bs = 1e9; for (let q = 0; q < 22; q++) { const an = (q / 11) * Math.PI + (q > 10 ? 0.28 : 0), r = q < 11 ? 4.5 : max * 0.85, X = a.mv.x + Math.cos(an) * r, Z = a.mv.z + Math.sin(an) * r, k = G.idx(X, Z); if (k < 0 || G.cell(k) !== FREE) continue; const h = G.h[k]!; if (Math.abs(h - a.mv.y) > 2 || w.col.los(x, y + 1.6, z, X, h + 1.2, Z, F_SIGHT)) continue; const s = r - dist2(X, Z, x, z) * 0.25; if (s < bs) { bs = s; b = [X, Z]; } } return b; }
  /** Lägger om sår. */
  *heal(to = 80): Gen { const { w, a } = this; while (a.hp < to && a.st === OK) { const k = a.hp < 45 && this.n('medkit') ? 'medkit' : this.n('bandage') ? 'bandage' : this.n('medkit') ? 'medkit' : ''; if (!k) return false; const t = w.t + 3; while (!this.hold(k) && w.t < t) yield; this.i.b |= B_FIRE; yield; yield; if (a.act?.k !== 'heal') { if (w.t > t) return false; continue; } while (a.act?.k === 'heal') yield; } return true; }
  /** Slår på något tills det går sönder: dörr eller vägg. */
  *smash(x: number, y: number, z: number, gone: () => boolean, max = 45, tick?: () => boolean): Gen { const { w, a } = this, end = w.t + max; while (w.t < end && a.st === OK && !gone()) { if (tick?.()) return false; const k = this.n('ram') ? 'ram' : this.n('pump') && this.n('a12') ? 'pump' : this.n('axe') ? 'axe' : a.team === COP ? 'baton' : 'rock'; this.lookAt(x, y, z, 8); const ok = this.hold(k); if (this.dist(x, z) > 1.75) this.go(x - a.mv.x, z - a.mv.z); else if (ok && this.off(x, z) < 0.3) { if (GUNS[k]) { if ((a.inv[a.sel]?.d ?? 0) <= 0) this.i.b |= B_RELOAD; else if (!(a.b & B_FIRE)) this.i.b |= B_FIRE; } else this.i.b |= B_FIRE; } yield; } return gone(); }
}
export { BUILT, D3, OWN_DOOR };
