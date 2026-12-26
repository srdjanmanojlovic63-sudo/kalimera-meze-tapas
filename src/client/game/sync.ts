/** Klientens kopia av världen: tar emot paket, håller en egen kollisionsvärld och glättar allas rörelser. */
import { clamp, lerp, lerpAngle } from '../../shared/math.ts';
import { isar } from '../../shared/data/delar.ts';
import { CollisionWorld, type Shape } from '../../shared/world/collide.ts';
import { getMap } from '../../shared/world/map.ts';
import { buildSolid, type Solid } from '../../shared/world/solid.ts';
import type { MapData } from '../../shared/world/types.ts';
import { depShapes, pieceShapes, type Dep, type Piece } from '../../shared/sim/building.ts';
import { carShape, type CarBody } from '../../shared/sim/drive.ts';
import type { ActorInfo, ActorRow, CarInfo, CarRow, ContInfo, DepInfo, DronRow, EcoInfo, Hint, MeRow, PieceInfo, ScoreRow, SlotRow, Snap, TeamRow, WorldRow } from '../../shared/net/proto.ts';
import { CF } from '../../shared/net/proto.ts';

export interface Sam<R> { t: number; r: R }
/** En gestalt som den ska ritas just nu. */
export class RActor {
  s: Sam<ActorRow>[] = []; x = 0; y = 0; z = 0; yaw = 0; ay = 0; ap = 0; vx = 0; vz = 0; cr = 0; fl = 0; st = 0; k = ''; /** vapnets delar */ m = ''; private km = ''; act = ''; em = 0; car = 0; seat = 0; mood = 0; on = false; born = 0; swing = -1; swingK = ''; reload = -1; relD = 1; thr = -1; hit = 0;
  constructor(public id: number, public info: ActorInfo) {}
  /** Det som hålls i handen, med vapnets delar efter staketet. */
  sak(q: string): void { if (q === this.km) return; this.km = q; const [k, m] = isar(q); this.k = k; this.m = m ?? ''; }
}
export class RCar {
  s: Sam<CarRow>[] = []; x = 0; y = 0; z = 0; yaw = 0; pitch = 0; roll = 0; vx = 0; vz = 0; steer = 0; fl = 0; hp = 100; on = false; yr = 0; shape: Shape | null = null; info: CarInfo | null = null;
  constructor(public id: number) {}
}
/** En drönare: i luften, på väg ner eller stående på marken. */
export class RDron {
  s: Sam<DronRow>[] = []; x = 0; y = 0; z = 0; yaw = 0; pitch = 0; vx = 0; vy = 0; vz = 0; fl = 0;
  constructor(public id: number, public team: number) {}
}
export type Heist = { st: number; amt: number; n?: number };

export class Sync {
  m: MapData; sol: Solid; col: CollisionWorld; me: MeRow | null = null; id = 0; team = 0; T = 0; prevT = 0; paused = false; ready = false; private off = 0; private first = true; delay = 0.06; private step = 1 / 30;
  actors = new Map<number, RActor>(); cars = new Map<number, RCar>(); infos = new Map<number, ActorInfo>(); cinfo = new Map<number, CarInfo>(); pieces = new Map<number, PieceInfo>(); deps = new Map<number, DepInfo>(); conts = new Map<number, ContInfo>(); private ps = new Map<number, Shape[]>(); private ds = new Map<number, Shape[]>();
  doors: { open: boolean; lock: boolean }[]; panes: boolean[]; nodes = new Set<number>(); scraps = new Set<number>(); heists: (Heist | null)[] = []; thrown: [number, string, number, number, number][] = []; fires: [number, number, number, number, number, number][] = []; dron = new Map<number, RDron>(); /** varma saker som värmebilden visar: x, y, z och styrka */ heta: number[][] = [];
  W: WorldRow = { t: 0, day: 1, hour: 12, rain: 0, wet: 0, cloud: 0.3, pts: [0, 0], over: 0, days: 3, target: 150, mode: 'match', left: 0 }; inv: SlotRow[] = []; craft: { q: [number, number, number][]; wb: number } = { q: [], wb: 0 }; cont: Snap['cont'] = 0; hint: Hint | 0 = 0; mates: TeamRow[] = []; eco: EcoInfo | null = null; score: ScoreRow[] = [];
  /** Anropas när något i världen byts ut. */
  onPiece: (p: PieceInfo | null, id: number, old?: PieceInfo) => void = () => {}; onDep: (d: DepInfo | null, id: number, old?: DepInfo) => void = () => {}; onCont: (c: ContInfo | null, id: number) => void = () => {}; onDoor: (i: number, open: boolean, first: boolean) => void = () => {}; onPane: (i: number, broken: boolean) => void = () => {}; onNode: (kind: 't' | 'r' | 'k', id: number, gone: boolean) => void = () => {}; onHeist: (id: number, h: Heist | null, first: boolean) => void = () => {}; /** något löst på gatan har körts omkull eller rests igen */ onLos: (i: number, nere: boolean, first: boolean) => void = () => {}; onEv: (e: Record<string, unknown>) => void = () => {}; onSnap: (o: Snap) => void = () => {}; onActor: (a: RActor, gone: boolean) => void = () => {}; /** samma person i andra kläder */ onLook: (a: RActor) => void = () => {}; onCar: (c: RCar, gone: boolean) => void = () => {}; onDron: (d: RDron, gone: boolean) => void = () => {};

  constructor() { this.m = getMap(); this.sol = buildSolid(this.m); this.col = this.sol.col; this.doors = this.m.doors.map((d) => ({ open: false, lock: d.lock !== 'none' })); this.panes = this.m.panes.map(() => false); }

  /** Serverns klocka just nu, som vi uppskattar den. */
  now(): number { return this.paused ? this.T : performance.now() / 1000 + this.off; }
  /** Tiden vi ritar andra spelare i. */
  rt(): number { return Math.min(this.now() - this.delay, this.T + 0.12); }

  apply(o: Snap): void {
    const now = performance.now() / 1000, d = o.T - now; if (this.first || Math.abs(d - this.off) > 0.6) this.off = d; else this.off += (d - this.off) * (d > this.off ? 0.12 : 0.015); if (o.T === this.T && !this.first) this.paused = true; else { if (this.paused) this.off = d; this.paused = false; this.prevT = this.T; this.T = o.T; if (this.prevT) this.step = lerp(this.step, clamp(this.T - this.prevT, 0.01, 0.2), 0.1); }
    this.me = o.me; const first = this.first; this.first = false;
    for (const [k, id, v] of o.d ?? []) this.ent(k, id, v, first);
    for (const r of o.A ?? []) { let a = this.actors.get(r[0]); if (!a) { const inf = this.infos.get(r[0]); if (!inf) continue; a = new RActor(r[0], inf); a.born = this.T; this.actors.set(r[0], a); a.s.push({ t: this.T, r }); this.put(a, r, r, 0); this.onActor(a, false); continue; } push(a.s, this.T, r, this.step); }
    for (const id of o.xA ?? []) { const a = this.actors.get(id); if (a) { this.actors.delete(id); this.onActor(a, true); } }
    for (const r of o.V ?? []) { let c = this.cars.get(r[0]); if (!c) { c = new RCar(r[0]); c.info = this.cinfo.get(r[0]) ?? null; if (!c.info) continue; this.cars.set(r[0], c); c.s.push({ t: this.T, r }); this.putCar(c, r, r, 0); this.onCar(c, false); continue; } push(c.s, this.T, r, this.step); }
    for (const id of o.xV ?? []) { const c = this.cars.get(id); if (c) { this.cars.delete(id); this.onCar(c, true); } }
    if (o.O) this.thrown = o.O; if (o.F) this.fires = o.F; if (o.N) this.flyg(o.N); if (o.H) this.heta = o.H; if (o.W) this.W = o.W; if (o.inv) this.inv = o.inv; if (o.craft) this.craft = o.craft; if (o.cont !== undefined) this.cont = o.cont; if (o.hint !== undefined) this.hint = o.hint; if (o.team) this.mates = o.team; if (o.eco) this.eco = o.eco; if (o.score) this.score = o.score;
    this.ready = true; this.onSnap(o); for (const e of o.e ?? []) this.onEv(e);
  }

  private ent(k: string, id: number, v: unknown, first: boolean): void {
    const C = this.col; switch (k) {
      case 'A': if (v) { const i = v as ActorInfo, old = this.infos.get(id); this.infos.set(id, i); const a = this.actors.get(id); if (a) { const re = JSON.stringify(old?.look) !== JSON.stringify(i.look); a.info = i; if (re) this.onLook(a); } } else this.infos.delete(id); break;
      case 'V': if (v) { this.cinfo.set(id, v as CarInfo); const c = this.cars.get(id); if (c) c.info = v as CarInfo; } else this.cinfo.delete(id); break;
      case 'P': { const old = this.pieces.get(id), p = v as PieceInfo | null; const same = old && p && old.g === p.g && old.x === p.x && old.y === p.y && old.z === p.z && old.yaw === p.yaw && old.h === p.h; if (!same) { for (const s of this.ps.get(id) ?? []) C.remove(s); this.ps.delete(id); if (p) this.ps.set(id, pieceShapes(p as unknown as Piece).map((s) => C.add(s))); } if (p) this.pieces.set(id, p); else this.pieces.delete(id); this.onPiece(p, id, old); break; }
      case 'D': { const old = this.deps.get(id), q = v as DepInfo | null; if (!old || !q || old.on !== q.on || old.x !== q.x || old.z !== q.z) { for (const s of this.ds.get(id) ?? []) C.remove(s); this.ds.delete(id); if (q) this.ds.set(id, depShapes(q as unknown as Dep).map((s) => C.add(s))); } if (q) this.deps.set(id, q); else this.deps.delete(id); this.onDep(q, id, old); break; }
      case 'C': if (v) this.conts.set(id, v as ContInfo); else this.conts.delete(id); this.onCont(v as ContInfo | null, id); break;
      case 'd': { const [o, l] = (v as [number, number] | null) ?? [0, 0], q = this.doors[id]; if (!q) break; if (q.open !== !!o) { q.open = !!o; const s = this.sol.doors[id]!; if (o) C.remove(s); else C.add(s); this.onDoor(id, !!o, first); } q.lock = !!l; break; }
      case 'g': if (this.panes[id] !== !!v) { this.panes[id] = !!v; const s = this.sol.panes[id]!; if (v) C.remove(s); else C.add(s); this.onPane(id, !!v); } break;
      case 't': case 'r': { const gone = !!v; if (this.nodes.has(id) !== gone) { const s = (k === 't' ? this.sol.trees : this.sol.rocks).get(id); if (s) { if (gone) C.remove(s); else C.add(s); } if (gone) this.nodes.add(id); else this.nodes.delete(id); this.onNode(k, id, gone); } break; }
      case 'k': if (v) this.scraps.add(id); else this.scraps.delete(id); this.onNode('k', id, !!v); break;
      case 'l': { const q = C.losa.get(id), nere = !!v; if (!q) break; for (const s of q.s) if (nere) C.remove(s); else if (!C.shapes.has(s.id)) C.add(s); this.onLos(id, nere, first); break; }
      case 'h': this.heists[id] = v as Heist | null; this.onHeist(id, v as Heist | null, first); break;
    }
  }

  private put(a: RActor, p: ActorRow, q: ActorRow, t: number): void {
    const far = Math.abs(q[1] - p[1]) + Math.abs(q[3] - p[3]) > 6; if (far) p = q; a.x = lerp(p[1], q[1], t); a.y = lerp(p[2], q[2], t); a.z = lerp(p[3], q[3], t); a.yaw = lerpAngle(p[4], q[4], t); a.ay = lerpAngle(p[5], q[5], t); a.ap = lerp(p[6], q[6], t); a.vx = lerp(p[7], q[7], t); a.vz = lerp(p[8], q[8], t); a.cr = lerp(p[12], q[12], t);
    a.fl = p[9]; a.st = p[10]; a.sak(p[11]); a.act = p[13]; a.em = p[14]; a.car = p[15]; a.seat = p[16]; a.mood = p[17]; a.on = true;
  }
  private putCar(c: RCar, p: CarRow, q: CarRow, t: number): void { const oy = c.yaw; if (Math.abs(q[1] - p[1]) + Math.abs(q[3] - p[3]) > 9) p = q; c.x = lerp(p[1], q[1], t); c.y = lerp(p[2], q[2], t); c.z = lerp(p[3], q[3], t); c.yaw = lerpAngle(p[4], q[4], t); c.pitch = lerp(p[5], q[5], t); c.roll = lerp(p[6], q[6], t); c.vx = lerp(p[7], q[7], t); c.vz = lerp(p[8], q[8], t); c.steer = lerp(p[9], q[9], t); c.fl = p[10]; c.hp = p[11]; void oy; c.on = true; }

  /** Hela listan över drönare i närheten. Den som saknas har landat i någons händer eller kraschat. */
  private flyg(L: DronRow[]): void { const kvar = new Set(L.map((r) => r[0])); for (const [id, d] of this.dron) if (!kvar.has(id)) { this.dron.delete(id); this.onDron(d, true); } for (const r of L) { const d = this.dron.get(r[0]); if (d) { push(d.s, this.T, r, this.step); continue; } const n = new RDron(r[0], r[7]), q = { t: this.T, r }; n.s.push(q); this.dron.set(r[0], n); this.putDron(n, q, q, 0); this.onDron(n, false); } }
  private putDron(d: RDron, a: Sam<DronRow>, b: Sam<DronRow>, t: number): void { const p = a.r, q = Math.abs(b.r[1] - p[1]) + Math.abs(b.r[3] - p[3]) > 9 ? p : b.r, l = b.t - a.t; d.x = lerp(p[1], q[1], t); d.y = lerp(p[2], q[2], t); d.z = lerp(p[3], q[3], t); d.yaw = lerpAngle(p[4], q[4], t); d.pitch = lerp(p[5], q[5], t); d.fl = p[6]; if (l > 1e-3) { d.vx = (q[1] - p[1]) / l; d.vy = (q[2] - p[2]) / l; d.vz = (q[3] - p[3]) / l; } else { d.vx *= 0.9; d.vy *= 0.9; d.vz *= 0.9; } }

  /** Räknar fram alla lägen för den här bildrutan. */
  interpolate(dt: number, ownCar: CarBody | null): void {
    const t = this.rt(); for (const a of this.actors.values()) { if (!a.s.length) continue; const [p, q, k] = pick(a.s, t); this.put(a, p.r, q.r, k); if (t > this.T && a.s[a.s.length - 1]!.t === this.T) { const e = Math.min(0.12, t - this.T); a.x += a.vx * e; a.z += a.vz * e; } a.hit = Math.max(0, a.hit - dt * 5); }
    for (const d of this.dron.values()) { const [p, q, k] = pick(d.s, t); this.putDron(d, p, q, k); }
    const D = this.col.dynamic; D.length = 0; for (const c of this.cars.values()) { if (!c.s.length) continue; const [p, q, k] = pick(c.s, t); const oy = c.yaw; this.putCar(c, p.r, q.r, k); if (t > this.T && c.s[c.s.length - 1]!.t === this.T) { const e = Math.min(0.12, t - this.T); c.x += c.vx * e; c.z += c.vz * e; } if (ownCar && ownCar.id === c.id) { c.x = ownCar.x; c.y = ownCar.y; c.z = ownCar.z; c.yaw = ownCar.yaw; c.pitch = ownCar.pitch; c.roll = ownCar.roll; c.vx = ownCar.vx; c.vz = ownCar.vz; c.steer = ownCar.steer; } let dy = c.yaw - oy; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (dt > 0) c.yr = lerp(c.yr, clamp(dy / dt, -5, 5), Math.min(1, dt * 12)); if (c.info) { const s = carShape({ id: c.id, k: c.info.k, x: c.x, y: c.y, z: c.z, yaw: c.yaw } as CarBody); D.push(s); } }
  }
  flag(c: RCar, f: number): boolean { return (c.fl & f) !== 0; }
  isBurning(c: RCar): boolean { return (c.fl & CF.burn) !== 0; }
}
function push<R>(s: Sam<R>[], t: number, r: R, step: number): void { const l = s[s.length - 1]; if (l && t - l.t > step * 1.6) s.push({ t: t - step, r: l.r }); if (l && l.t === t) l.r = r; else s.push({ t, r }); while (s.length > 40) s.shift(); }
function pick<R>(s: Sam<R>[], t: number): [Sam<R>, Sam<R>, number] { while (s.length > 2 && s[1]!.t <= t) s.shift(); const a = s[0]!, b = s[1]; if (!b || t <= a.t) return [a, a, 0]; if (t >= b.t) return [b, b, 0]; return [a, b, (t - a.t) / Math.max(1e-4, b.t - a.t)]; }
