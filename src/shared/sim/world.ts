/** Världen: allt tillstånd och huvudloopen. Körs på servern, eller i en arbetstråd när man spelar själv. */
import { DELAR, passar } from '../data/delar.ts';
import { nice } from '../text.ts';
import { nyaLarm, tystnad, type LarmS } from './larm.ts';
import { Transports } from './transport.ts';
import { clamp, damp, dist2, fwdX, fwdZ, kr, wrapAngle } from '../math.ts';
import { Rng } from '../rng.ts';
import { getMap, groundHeight, groundKindAt, WATER_Y } from '../world/map.ts';
import { buildSolid, OWN_DOOR, type Solid } from '../world/solid.ts';
import { F_MOVE, F_SIGHT, type CollisionWorld, type LosForm, type Shape } from '../world/collide.ts';
import type { MapData } from '../world/types.ts';
import { beskriv, DEFAULT_LOOK, randomLook, type Look } from '../data/look.ts';
import { DEMAND, GUNS, ITEMS, RECIPES, COP_CRAFT } from '../data/items.ts';
import { DEPLOY } from '../data/build.ts';
import { SITTER } from '../data/emotes.ts';
import { egenSits, sitsar, urEgetId } from '../world/sitsar.ts';
import { CARS, carCol } from '../data/cars.ts';
import { bodyH, eyeH, LINA, MOD0, newMove, R, STAND, STEP, stepMove, TICK, B_AIM, B_CROUCH, B_DRON, B_FIRE, B_JUMP, B_RELOAD, B_SPRINT, noInput, type Input, type MoveMod } from './move.ts';
import { carCircles, carShape, carSpeed, seatPos, stepCar } from './drive.ts';
import { BELT, CIV, COP, CRIME, DEAD, DOWN, GUARD, INV, JAIL, OK, S_BAG, S_MASK, S_VEST, type Actor, type ActorKind, type Alarm, type Base, type Call, type Car, type Cont, type ContK, type DepS, type Dron, type DoorS, type Ev, type Extract, type Fire, type HeistS, type MatchState, type PieceS, type Slot, type Smoke, type Team, type Thrown, type Tone, type VillageS } from './types.ts';
import { count, give, hasBag, heavy, heldK, hotOf, mk, nItems, pay, take } from './inv.ts';
import { stepWeapon, stepThrown, stepFires } from './combat.ts';
import { stepAct } from './uses.ts';
import { honk, stepBase, type Net } from './base.ts';
import { stepEcon } from './econ.ts';
import { addEv, stepPolice } from './police.ts';
import { gangKoll, gangLas, stepTunnlar } from './tunnel.ts';
import { flygSteg, laddaDronare, slappDron, stepDronar, stepPilot } from './dronare.ts';
import { FOLK, initNpcs, stepNpc } from './npc.ts';
import { stepBot } from './bot.ts';
import { stepTraffic, type AutoDrive } from './traffic.ts';
import { roadEdge, WalkGrid } from './nav.ts';
import { nyKund, stepKunder, type KundS } from './kund.ts';
import { signals } from './signals.ts';

export const DAY_LEN = 720;
export const JAIL_T = 45, DOWN_T = 30, RESPAWN_T = 10;
/** Så länge ligger en påkörd soptunna kvar innan den reser sig igen (när ingen ser på). */
const LIGGER = 150;
export interface NodeS { left: number; t: number }
/** Knapparna som får en sittande att resa sig. */
const UPP = B_JUMP | B_AIM | B_FIRE | B_RELOAD, NN = { x: 0, z: 0 };
/** Poäng för att komma undan efter en riktig jakt. */
const AWAY = 4;
export interface WorldOpts { seed?: number; mode?: 'match' | 'sandbox'; days?: number; target?: number }

/** Det polisen tar vid ett gripande. Lagliga verktyg och material får man behålla. */
const illegal = (k: string): boolean => (ITEMS[k]?.hot ?? 0) > 0 || !!GUNS[k] || ITEMS[k]?.cat === 'ammo' || ['mask', 'pickset', 'drill', 'charge', 'knife', 'jam', 'evid', 'cuffs', 'ram', 'vest1', 'vest2'].includes(k);
export class World {
  m: MapData; sol: Solid; col: CollisionWorld; rng: Rng;
  t = 0; tick = 0; time = 0.09 * DAY_LEN; day = 1; hour = 8; rain = 0; rainW = 0; rainT = 150; wet = 0; cloud = 0.25; night = false;
  private nid = 100;
  actors = new Map<number, Actor>(); cars = new Map<number, Car>(); conts = new Map<number, Cont>(); pieces = new Map<number, PieceS>(); deps = new Map<number, DepS>();
  shp = new Map<number, Shape[]>(); thrown: Thrown[] = []; fires: Fire[] = []; smokes: Smoke[] = []; dron = new Map<number, Dron>();
  doors: DoorS[]; panes: Float64Array; trees = new Map<number, NodeS>(); rocks = new Map<number, NodeS>(); scraps = new Map<number, NodeS>();
  trans!: Transports; heists: HeistS[]; villages: VillageS[]; bases: Base[] = []; ext: Extract[]; calls: Call[] = []; callT = 45; alarms = new Map<number, Alarm>(); larm: LarmS[] = []; atms = new Map<number, number>();
  coins = 0; rate = 1000; rateH: number[] = []; budget = 600; jam: { x: number; z: number; t: number }[] = []; van: { car: number; t: number; st: number } = { car: 0, t: 260, st: 0 };
  tipT = 0; baseDirty = false; stabDirty = false;
  match: MatchState; ev: Ev[] = []; sig: Ev[] = []; auto: AutoDrive[] = []; grid = new WalkGrid(this); evStock = 0; washRest = 0; sellRest = 0; /** kunderna vid säljluckorna */ kund: KundS = nyKund(); /** förgrodda frön som är kvar */ groddar = 4; robbed = new Map<number, number>(); private told = new Map<string, number>(); later: { t: number; f: () => void }[] = []; dirty = new Set<string>(); feed: { t: number; a: string; b: string; how: string }[] = [];
  onCmd: ((a: Actor, c: string, v: unknown[]) => void) | null = null;
  /** Lösa saker som ligger omkull: nummer i kartans rekvisita → när de får resas igen. */ valt = new Map<number, number>();
  /** Elnäten som finns just nu */ nets = new Map<number, Net>();
  /** Senaste markeringarna på kartan, så att även bottar kan höra dem. */ pings: { tm: number; k: string; x: number; y: number; z: number; r: number; t: number; a: number }[] = [];
  /** Bottarnas skicklighet: 0 lugn, 1 normal, 2 tuff. */ skill = 1; onChat: ((a: Actor, txt: string) => void) | null = null; /** felsökning av bottar */ botLog: ((a: Actor, s: string) => void) | null = null; actorIn: ((a: Actor) => void) | null = null;

  constructor(o: WorldOpts = {}) {
    this.m = getMap(); this.sol = buildSolid(this.m); this.col = this.sol.col; this.rng = new Rng(o.seed ?? 7);
    this.match = { mode: o.mode ?? 'match', days: o.days ?? 3, target: o.target ?? 150, pts: [0, 0, 0], over: 0, overT: 0, washed: 0, seized: 0, arrests: 0, started: 0 };
    this.doors = this.m.doors.map((d) => ({ open: false, lock: d.lock !== 'none' && d.lock !== 'staff', hp: d.look === 'vault' ? 2000 : d.look === 'steel' || d.look === 'bars' ? 500 : 160, t: 0, amt: 0 })); this.panes = new Float64Array(this.m.panes.length);
    this.larm = nyaLarm(this.m); this.heists = this.m.heists.map(() => ({ st: 0, cool: 0, amt: 0, by: 0 })); this.ext = this.m.extracts.map(() => ({ st: 'idle', t: 0, by: 0, sum: 0 })); this.trans = new Transports(this.m, this.col);
    this.col.onLos = (i, c) => this.falla(i, c.vx, 0, c.vz, this.cars.get(c.id) ?? null);
    this.villages = this.m.villages.map((v) => ({ rep: 0, dem: Object.fromEntries(Object.keys(DEMAND[v.key]!).map((k) => [k, 1])), warn: 0, order: null, /* de första beställningarna kommer när man har hunnit bygga och så */ orderT: 170 + this.rng.next() * 260, stock: {}, sold: 0 }));
    for (const c of this.m.cars) { const [x, z] = this.fitCar(c.k, c.x, c.z, c.yaw); this.addCar(c.k, x, z, c.yaw, c.c ?? carCol(c.k, this.rng), !!c.lock); }
    for (const l of this.m.loot) { const c = this.addCont('loot', l.x, l.y, l.z, l.r, 10, CIV); c.lk = l.k; c.t = 0; if (l.nb) c.nb = true; this.fillLoot(c); }
    for (let i = 0; i < 60; i++) this.stepRate(); initNpcs(this);
  }
  id(): number { return this.nid++; }
  setNext(n: number): void { this.nid = Math.max(this.nid, n); }

  // ---------- Händelser ----------
  emit(e: Ev): void { (e.e[0] === '_' ? this.sig : this.ev).push(e); if (e.e === 'ping' && e.tm) { this.pings.push({ tm: e.tm, k: String(e.k), x: e.x!, y: e.y ?? 0, z: e.z!, r: e.r ?? 0, t: this.t, a: (e.a as number) ?? 0 }); if (this.pings.length > 24) this.pings.shift(); } }
  toast(a: Actor | number, txt: string, tone: Tone = 'info'): void { this.ev.push({ e: 'msg', to: typeof a === 'number' ? a : a.id, txt, tone }); }
  private sagt = new Map<string, number>();
  /** Ett lagmeddelande som inte upprepas inom gap sekunder. */
  saga(k: string, gap: number, tm: number, txt: string, tone: Tone = 'info'): void { if ((this.sagt.get(k) ?? -1e9) > this.t - gap) return; this.sagt.set(k, this.t); this.team(tm, txt, tone); }
  team(tm: number, txt: string, tone: Tone = 'info', from?: string): void { this.ev.push({ e: 'msg', tm, txt, tone, from }); }
  snd(k: string, x: number, y: number, z: number, r = 30, v = 1, not?: number): void { this.ev.push({ e: 'snd', k, x, y, z, r, v, not }); }
  fx(k: string, x: number, y: number, z: number, r = 70, q?: Record<string, unknown>): void { this.ev.push({ e: 'fx', k, x, y, z, r, ...q }); }
  mark(k: string, id: number): void { this.dirty.add(k + id); }

  // ---------- Aktörer ----------
  addActor(kind: ActorKind, team: Team, name: string, look: Look, x: number, y: number, z: number, yaw: number): Actor {
    const a: Actor = { id: this.id(), kind, team, name, look, bot: kind !== 'pl', slot: 0, key: '', mv: newMove(x, y, z), yaw, pitch: 0, ay: yaw, ap: 0, b: 0, pb: 0, hp: 100, arm: 0, st: OK, stT: 0, stun: 0, flash: 0, bleed: 0, hurtT: 99, inv: Array.from({ length: INV }, () => null), sel: -1, cool: 0, rel: 0, spread: 0, swing: 0, swingK: '', draw: 0, ads: 0, q: [], seq: 0, idle: 0, hist: [], act: null, car: 0, seat: 0, wanted: 0, wantT: 0, seenT: 99, hunt: 0, mask: false, hands: false, cuffs: 0, craft: [], open: 0, bed: 0, stats: { down: 0, deaths: 0, arr: 0, earn: 0, seized: 0, built: 0, heist: 0 }, emote: 0, emT: 0, sits: null, maskT: -9, nyk: null, vard: [], lamp: false, lastHit: 0, lastHitT: -99, noise: 0, protect: 0, fx: 0, npc: null, ai: null, gone: false, speedM: 1, food: 0 };
    this.actors.set(a.id, a); this.mark('A', a.id); return a;
  }
  addPlayer(team: Team, name: string, look: Look | null, bot: boolean): Actor {
    let slot = 0; const used = [...this.actors.values()].filter((a) => a.kind === 'pl' && a.team === team).map((a) => a.slot); while (used.includes(slot)) slot++;
    const s = (team === COP ? this.m.spawns.police : this.m.spawns.crime)[slot % 4]!; const a = this.addActor('pl', team, name, look ?? randomLook(this.rng.int(1, 1e6)), s.x, s.y, s.z, s.yaw); a.bot = bot; a.slot = slot; this.kit(a, true); return a;
  }
  removeActor(a: Actor): void { if (a.dr) slappDron(this, a); if (a.car) this.leaveCar(a); this.actors.delete(a.id); this.mark('A', a.id); }
  /** Startutrustning vid första start och vid återkomst. */
  kit(a: Actor, first = false): void {
    a.inv.fill(null); const I = a.inv;
    if (a.team === COP) { I[0] = mk('pistol', 1, 15); I[1] = mk('taser', 1, 1); I[2] = mk('baton'); I[3] = mk('cuffs'); I[4] = mk('bandage', 2); I[6] = mk('a9', 45); I[7] = mk('atz', 4); I[S_VEST] = mk('vest1', 1, 50); a.arm = 50; a.sel = 0; if (first) I[8] = mk('energy', 1); }
    else { I[0] = mk('rock'); I[1] = mk('plan'); I[2] = mk('bandage', 1); a.arm = 0; a.sel = 0; if (first) { I[1] = mk('axe'); I[2] = mk('plan'); I[3] = mk('hammer'); I[4] = mk('knife'); I[5] = mk('bandage', 2); I[6] = mk('wood', 500); I[7] = mk('stone', 200); I[8] = mk('metal', 150); I[9] = mk('cloth', 60); I[10] = mk('dirty', 2500); I[11] = mk('seed', 4, undefined, 'GSXHTX'); I[12] = mk('mask'); } }
  }
  players(team?: Team): Actor[] { const o: Actor[] = []; for (const a of this.actors.values()) if (a.kind === 'pl' && (team === undefined || a.team === team)) o.push(a); return o; }
  eye(a: Actor): { x: number; y: number; z: number } { if (a.car) { const c = this.cars.get(a.car); if (c) { const p = seatPos(c, a.seat); p.y += 0.62; return p; } } return { x: a.mv.x, y: a.mv.y + eyeH(a.mv.cr, a.st === DOWN), z: a.mv.z }; }
  smokeBetween(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean { for (const s of this.smokes) { if (s.t < 0.8) continue; const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1; const t = clamp(((s.x - ax) * dx + (s.y + 1.2 - ay) * dy + (s.z - az) * dz) / L, 0, 1); if (Math.hypot(ax + dx * t - s.x, ay + dy * t - s.y - 1.2, az + dz * t - s.z) < 3.4) return true; } return false; }
  /** Fri sikt från ögat till någon annans huvud eller mage. */
  sees(a: Actor, b: Actor, max = 150): boolean {
    const e = this.eye(a), bx = b.mv.x, bz = b.mv.z; if (Math.abs(e.x - bx) > max || Math.abs(e.z - bz) > max) return false; const d = Math.hypot(e.x - bx, e.z - bz); if (d > max) return false; const ig = a.car || b.car;
    const h = bodyH(b.mv.cr, b.st === DOWN), y = b.car ? this.eye(b).y : b.mv.y + h - 0.15; if (this.smokes.length && this.smokeBetween(e.x, e.y, e.z, bx, y, bz)) return false; const vis = (Y: number) => this.col.los(e.x, e.y, e.z, bx, Y, bz, F_SIGHT, ig); return vis(y) || (!b.car && vis(b.mv.y + h * 0.5));
  }
  /** Ser a åt det hållet? (synfält) */
  facing(a: Actor, x: number, z: number, cos = 0.4): boolean { const dx = x - a.mv.x, dz = z - a.mv.z, l = Math.hypot(dx, dz) || 1; return (fwdX(a.yaw) * dx + fwdZ(a.yaw) * dz) / l > cos; }
  look(a: Actor): Look { return a.look ?? DEFAULT_LOOK; }

  // ---------- Bilar ----------
  /** Närmaste lediga plats för en parkerad bil, så att den inte står i en vägg eller på en bänk. */
  private fitCar(k: string, x: number, z: number, yaw: number): [number, number] {
    const d = CARS[k]!, cs = carCircles(k), fx = fwdX(yaw), fz = fwdZ(yaw), edge = Math.min(1.5, roadEdge(this.m, x, z));
    const free = (X: number, Z: number) => { const y = groundHeight(this.m, X, Z); if (y < 0 || roadEdge(this.m, X, Z) < edge || this.col.overlapBox(X, Z, y + 0.3, y + d.h * 0.9, d.hw + 0.3, d.hl + 0.35, yaw, F_MOVE)) return false; for (const c of this.cars.values()) if (dist2(c.x, c.z, X, Z) < 8) for (const o of cs) for (const q of carCircles(c.k)) if (Math.hypot(X + fx * o - c.x - fwdX(c.yaw) * q, Z + fz * o - c.z - fwdZ(c.yaw) * q) < d.hw + CARS[c.k]!.hw + 0.35) return false; return true; };
    if (free(x, z)) return [x, z]; for (let r = 0.4; r < 9; r += 0.4) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (free(X, Z)) return [X, Z]; } return [x, z];
  }
  addCar(k: string, x: number, z: number, yaw: number, col: number, lock = false, y?: number): Car {
    const d = CARS[k]!; const c: Car = { id: this.id(), k, col, x, y: y ?? this.col.ground(x, z, 0.4, 60).y, z, yaw, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, yr: 0, steer: 0, gr: true, hp: d.hp, seats: d.seats.map(() => 0), lock, siren: false, lights: false, team: d.cop ? COP : CIV, cont: 0, home: { x, z, yaw }, q: [], seq: 0, idle: 0, own: 0, flat: false, t: 0, hit: 0, engine: false, horn: false, thr: 0, hist: [], burn: 0 };
    if (y === undefined) c.y = groundHeight(this.m, x, z) + 0.02; this.cars.set(c.id, c); if (d.trunk) { const t = this.addCont('trunk', x, c.y, z, yaw, d.trunk, c.team); t.ref = c.id; c.cont = t.id; } this.mark('V', c.id); return c;
  }
  removeCar(c: Car): void { for (const s of c.seats) { const a = this.actors.get(s); if (a) this.leaveCar(a); } if (c.cont) this.dropCont(c.cont); this.cars.delete(c.id); this.mark('V', c.id); }
  enterCar(a: Actor, c: Car, seat: number): boolean { if (c.seats[seat] || c.hp <= 0) { const f = c.seats.indexOf(0); if (f < 0 || c.hp <= 0) return false; seat = f; } c.seats[seat] = a.id; a.car = c.id; a.seat = seat; a.act = null; a.open = 0; a.rel = 0; c.t = this.t; if (seat === 0) { c.engine = true; c.own = a.id; c.lights = this.night || c.lights; } this.snd('cardoor', c.x, c.y, c.z, 22); this.mark('V', c.id); return true; }
  leaveCar(a: Actor): void {
    const c = this.cars.get(a.car); a.car = 0; if (!c) return; const s = a.seat; if (c.seats[s] === a.id) c.seats[s] = 0; if (s === 0) { c.engine = false; c.horn = false; c.thr = 0; c.steer = 0; } this.mark('V', c.id); const d = CARS[c.k]!; const sx = (d.seats[s]?.[0] ?? -0.4) < 0 || d.two ? -1 : 1; const fx = fwdX(c.yaw), fz = fwdZ(c.yaw);
    const tries: [number, number][] = [[sx * (d.hw + 0.5), 0], [-sx * (d.hw + 0.5), 0], [sx * (d.hw + 0.5), 1.4], [0, d.hl + 0.6], [0, -d.hl - 0.6]]; let done = false;
    for (const [l, b] of tries) { const x = c.x - fz * l - fx * b, z = c.z + fx * l - fz * b; const g = this.col.ground(x, z, 0.25, c.y + 0.9, c.id); if (this.col.ceiling(x, z, 0.28, g.y + 0.5) < g.y + 1.7 || this.col.overlapBox(x, z, g.y + 0.5, g.y + 1.7, 0.25, 0.25, 0, 1)) continue; a.mv = newMove(x, g.y, z); done = true; break; }
    if (!done) a.mv = newMove(c.x, c.y + d.h + 0.1, c.z); a.mv.vx = c.vx * 0.4; a.mv.vz = c.vz * 0.4; const v = Math.abs(carSpeed(c)); if (v > 9) this.hurt(a, (v - 9) * 4, null, 'fall'); a.protect = 0; this.snd('cardoor', c.x, c.y, c.z, 22);
  }
  hurtCar(c: Car, dmg: number, by: Actor | null): void { if (c.hp <= 0) return; if (by && by.team === COP && c.k === 'armored') return; c.hp -= dmg; c.hit = this.t; this.mark('V', c.id); if (c.hp <= 0) { c.hp = 0; c.burn = 6; c.engine = false; this.fx('smokebig', c.x, c.y + 1, c.z, 120, { id: c.id }); } }

  // ---------- Behållare ----------
  addCont(k: ContK, x: number, y: number, z: number, yaw: number, n: number, team: number): Cont { const c: Cont = { id: this.id(), k, x, y, z, yaw, s: Array.from({ length: n }, () => null), t: 0, team: team as Team }; this.conts.set(c.id, c); if (k !== 'trunk') this.mark('C', c.id); return c; }
  dropCont(id: number): void { if (!this.conts.delete(id)) return; this.mark('C', id); for (const a of this.actors.values()) if (a.open === id) a.open = 0; }
  /** Lägger en väska på marken med innehållet. */
  dropBag(items: Slot[], x: number, y: number, z: number, team: number, ev = false): Cont | null {
    const l = items.filter((s): s is NonNullable<Slot> => !!s); if (!l.length) return null; const gg = this.col.gangVid(x, y + 0.5, z), g = gg ? { y: gg.golv(gg.langs(x, z)) } : this.col.ground(x, z, 0.2, y + 0.6); for (const c of this.conts.values()) if (c.k === 'bag' && !c.ev === !ev && Math.hypot(c.x - x, c.z - z) < 1.1 && Math.abs(c.y - g.y) < 0.6 && nItems(c.s) + l.length <= c.s.length) { for (const i of l) { const f = c.s.indexOf(null); c.s[f] = i; } c.t = this.t + 300; this.mark('C', c.id); return c; }
    const c = this.addCont('bag', x, Math.max(g.y, WATER_Y), z, this.rng.next() * 6.28, Math.max(12, l.length), team); l.forEach((i, k) => (c.s[k] = i)); c.t = this.t + 300; c.ev = ev; if (gg) c.nb = true; return c;
  }
  giveOrDrop(a: Actor, k: string, n: number, d?: number, m?: string): void { const left = give(a, k, n, d, m); this.emit({ e: 'got', to: a.id, k, n: n - left }); if (left > 0) { this.dropBag([mk(k, left, d, m)], a.mv.x + fwdX(a.yaw) * 0.6, a.mv.y, a.mv.z + fwdZ(a.yaw) * 0.6, a.team); this.toast(a, 'Fullt! Resten ligger på marken.', 'bad'); } }
  fillLoot(c: Cont): void {
    const r = this.rng, s = c.s; s.fill(null); let i = 0; const p = (k: string, a: number, b: number, ch = 1, d?: number, m?: string) => { if (i < s.length && r.chance(ch)) s[i++] = mk(k, r.int(a, b), d, m); };
    switch (c.lk) {
      case 'trash': p('cloth', 8, 25, 0.8); p('metal', 20, 60, 0.7); p('tech', 1, 3, 0.35); p('energy', 1, 1, 0.25); p('dirty', 50, 300, 0.3); p('potato', 3, 10, 0.3); p('bandage', 1, 1, 0.2); break;
      case 'tool': p('metal', 60, 160); p('fuel', 8, 20, 0.6); p('axe', 1, 1, 0.15); p('pick', 1, 1, 0.2); p('hammer', 1, 1, 0.15); p('tech', 2, 5, 0.5); p('pickset', 1, 1, 0.35); p('powder', 20, 60, 0.4); break;
      case 'weapon': p('a9', 10, 30, 0.7); p('a12', 4, 10, 0.4); p('a357', 4, 12, 0.3); p('powder', 30, 80, 0.6); this.slumpdel(0.5, (k) => p(k, 1, 1)); p('pistol', 1, 1, 0.3, 6, this.pahittad('pistol')); p('revolver', 1, 1, 0.1, 4, this.pahittad('revolver')); p('shotgun', 1, 1, 0.12, 2, this.pahittad('shotgun')); p('vest1', 1, 1, 0.25, 50); p('smoke', 1, 1, 0.3); p('a556', 10, 25, 0.2); break;
      case 'tech': p('tech', 4, 12); p('gpu', 1, 1, 0.3); p('usb', 1, 1, 0.3); p('wire', 1, 1, 0.15); p('metal', 30, 80, 0.6); p('lamp', 1, 2, 0.3); this.slumpdel(0.16, (k) => p(k, 1, 1), ['laser', 'vlampa', 'rodpunkt']); break;
      default: p('wood', 80, 220, 0.7); p('metal', 40, 120, 0.7); p('cloth', 15, 40, 0.6); p('tech', 2, 6, 0.5); p('soil', 3, 8, 0.4); p('seed', 1, 2, 0.35, undefined, this.gene()); p('bandage', 1, 2, 0.3); p('dirty', 100, 700, 0.35);
    }
  }
  /** En lös vapendel, för det mesta en enkel. */
  private slumpdel(ch: number, f: (k: string) => void, l = ['rodpunkt', 'rodpunkt', 'vlampa', 'vlampa', 'grepp', 'grepp', 'broms', 'choke', 'magplus', 'laser', 'dampare', 'kikare']): void { if (this.rng.chance(ch)) f(this.rng.pick(l)); }
  /** Vapen man hittar har ibland redan en del på sig. */
  private pahittad(k: string): string | undefined { return this.rng.chance(0.35) ? this.rng.pick(Object.values(DELAR).filter((d) => passar(k, d.k) && d.k !== 'dampare')).c : undefined; }
  gene(bad = 0.42): string { let o = ''; for (let i = 0; i < 6; i++) o += this.rng.next() < bad ? this.rng.pick(['X', 'T']) : this.rng.pick(['G', 'S', 'H', 'D']); return o; }

  // ---------- Skada ----------
  hurt(v: Actor, dmg: number, by: Actor | null, how: string, o: { head?: boolean; dx?: number; dz?: number; raw?: boolean } = {}): void {
    if (v.st === DEAD || v.st === JAIL || v.gone || dmg <= 0 || v.protect > 0 || this.match.over) return; if (by && by !== v && by.team === v.team && by.kind === 'pl') return; if (v.kind === 'buyer' || v.kind === 'dealer' || v.kind === 'desk') return;
    if (!o.raw && v.arm > 0) { const ab = Math.min(v.arm, dmg * 0.55); v.arm -= ab; dmg -= ab; const q = v.inv[S_VEST]; if (q) { q.d = Math.round(v.arm); if (v.arm <= 0) v.inv[S_VEST] = null; } }
    v.hp -= dmg; v.hurtT = 0; if (by) { v.lastHit = by.id; v.lastHitT = this.t; } this.emit({ e: 'hurt', to: v.id, d: Math.round(dmg), dx: o.dx ?? 0, dz: o.dz ?? 0, how }); if (v.act && dmg > 6) { v.act = null; } if (v.dr && dmg > 3) slappDron(this, v);
    if (by && by !== v) this.emit({ e: 'hit', to: by.id, d: Math.round(dmg), h: !!o.head, k: v.hp <= 0, v: v.id }); if (v.npc && by) this.emit({ e: '_npchurt', v: v.id, by: by.id });
    if (v.hp > 0) return;
    if (v.st === DOWN) { this.kill(v, by, how); return; }
    if (v.kind === 'pl') { v.hp = 40; v.st = DOWN; v.stT = DOWN_T; v.act = null; v.open = 0; v.rel = 0; v.stun = 0; v.hands = false; if (v.car) this.leaveCar(v); this.snd('down', v.mv.x, v.mv.y, v.mv.z, 40); if (by && by !== v) { by.stats.down++; this.emit({ e: 'feed', a: by.name, at: by.team, b: v.name, bt: v.team, how, k: 'down' }); if (by.team === COP && v.wanted === 0 && !this.armed(v) && v.team === CRIME) this.score(COP, -5, 'Sköt en obeväpnad utan misstanke'); } else this.emit({ e: 'feed', a: '', at: 0, b: v.name, bt: v.team, how, k: 'down' }); }
    else this.kill(v, by, how);
  }
  kill(v: Actor, by: Actor | null, how: string): void {
    if (v.car) this.leaveCar(v); v.st = DEAD; v.stT = v.kind === 'pl' ? RESPAWN_T : 60; v.hp = 0; v.act = null; v.open = 0; v.stats.deaths++; const p = v.mv;
    this.emit({ e: 'feed', a: by && by !== v ? by.name : '', at: by?.team ?? 0, b: v.name, bt: v.team, how, k: 'dead' }); this.snd('die', p.x, p.y, p.z, 30);
    if (v.kind === 'pl') { const items: Slot[] = []; v.inv.forEach((s, i) => { if (!s) return; if (v.team === COP) { if (ITEMS[s.k]?.cat === 'goods' || s.k === 'dirty' || s.k === 'evid' || (i !== S_VEST && ['rifle', 'pump', 'smg', 'hunter', 'charge', 'drone'].includes(s.k))) items.push(s); } else if (s.k !== 'rock') items.push(s); v.inv[i] = null; }); this.dropBag(items, p.x, p.y, p.z, v.team); v.craft = []; if (by && by.team === COP && v.team === CRIME) { v.wanted = 0; } }
    else if (v.team === CIV && by && by.kind === 'pl') { if (by.team === COP) this.score(COP, -10, 'Civil skadad'); else this.crime(by, 3, 'mord'); this.dropBag([mk('dirty', this.rng.int(60, 400))], p.x, p.y, p.z, CIV); }
    else if (v.team === GUARD && by && by.team === CRIME) { this.crime(by, 2, 'väpnat överfall'); this.dropBag([mk('a9', this.rng.int(8, 20)), this.rng.chance(0.4) ? mk('pistol', 1, 5) : null, this.rng.chance(0.4) ? mk('bandage', 1) : null], p.x, p.y, p.z, CIV); }
  }
  armed(a: Actor): boolean { if (a.sits) return false; const k = heldK(a); return !!GUNS[k] && k !== 'taser'; }
  /** En siffra till karriären hos den som gjorde något. Bottar har ingen karriär. */
  stat(a: Actor | null | undefined, k: string, n = 1): void { if (a && a.kind === 'pl' && !a.bot && n > 0 && !this.match.over) this.emit({ e: 'stat', to: a.id, k, n: Math.round(n * 100) / 100 }); }
  /** Samma sak för alla i laget: det de gör tillsammans. */
  statLag(t: 1 | 2, k: string, n = 1): void { for (const p of this.players(t)) this.stat(p, k, n); }
  /** Räknas högst en gång per sak och tid, så att ingen kan stå och göra samma sak om och om igen. */
  statEn(a: Actor, k: string, id: string | number, sek: number): void { if (!a.bot && this.once(`s${a.id}${k}${id}`, sek)) this.stat(a, k); }
  private samlat = new Map<string, number>();
  /** Det som växer lite i taget, som meter och bevis. Skickas i hela tal en gång i sekunden. */
  matt(a: Actor | null | undefined, k: string, n: number): void { if (!a || a.bot || a.kind !== 'pl' || n <= 0) return; const id = a.id + '|' + k; this.samlat.set(id, (this.samlat.get(id) ?? 0) + n); }
  mattLag(t: 1 | 2, k: string, n: number): void { for (const p of this.players(t)) this.matt(p, k, n); }
  private skickaMatt(): void { for (const [q, v] of this.samlat) { const n = Math.floor(v); if (n < 1) continue; const [id, k] = q.split('|'), a = this.actors.get(+id!); if (a) { this.stat(a, k!, n); this.samlat.set(q, v - n); } else this.samlat.delete(q); } }
  score(t: 1 | 2, n: number, why: string): void { this.match.pts[t] = Math.max(0, this.match.pts[t] + n); if (Math.abs(n) >= 1) this.emit({ e: 'pts', tm: t, n, why }); }
  /** Någon begick ett brott. Blir efterlyst om någon såg det utan mask. */
  /** Sant första gången, sedan tyst i t sekunder. Håller radion läsbar. */
  private once(k: string, t: number): boolean { if ((this.told.get(k) ?? -1) > this.t) return false; this.told.set(k, this.t + t); return true; }
  crime(a: Actor, lvl: number, what: string, nara = 1): void {
    if (a.team !== CRIME) return; const tyst = tystnad(this, a.mv.x, a.mv.z); let seen = false, cop = false; for (const b of this.actors.values()) { if (b === a || b.st !== OK || b.gone || b.team === CRIME || (tyst && b.team !== COP)) continue; if (b.kind === 'buyer' || b.kind === 'dealer') continue; if (dist2(a.mv.x, a.mv.z, b.mv.x, b.mv.z) < (b.team === COP ? 70 : FOLK.has(b.key) ? 12 : 32) * nara && this.sees(b, a, 70)) { seen = true; if (b.team === COP && b.kind === 'pl') cop = true; } }
    if (!seen) return; /* masken gör att vittnen inte vet vem det var, bara en polis på plats kan peka ut en */ const lv = a.mask && !cop ? Math.max(0, lvl - 3) : lvl; if (lv > 0) { const was = a.wanted; a.wanted = Math.min(5, Math.max(a.wanted, lv) + (a.wanted >= lv && was < 5 ? 0.5 : 0)); a.wantT = 70 + 40 * a.wanted; a.seenT = 0; if (Math.floor(a.wanted) > Math.floor(was)) { this.toast(a, `Efterlyst för ${what}`, 'bad'); if (this.once('w' + a.id + what, 30)) this.team(COP, `Efterlyst: ${a.name}, ${what}. ${beskriv(a.look)}.`, 'cop'); } } else if (a.mask && this.once('m' + a.id + what, 40)) this.team(COP, `Maskerad person: ${what} vid ${this.place(a.mv.x, a.mv.z)}. ${beskriv(a.look)}.`, 'cop');
  }
  /** Närmaste platsnamn i ord. */
  place(x: number, z: number): string {
    let b = 'okänd plats', d = 60; for (const s of this.m.shells) { const q = dist2(x, z, s.x, s.z); if (q < d && q < 26) { d = q; b = nice(s.name); } } if (d < 26) return b; for (const v of this.m.villages) if (dist2(x, z, v.x, v.z) < v.r + 25) return v.name; for (const e of this.m.extracts) if (dist2(x, z, e.x, e.z) < 35) return e.name;
    if (x > -131 && x < 131 && z > 6) return z > 172 ? 'hamnen' : z < 74 ? (x < -62 ? 'Norra infarten' : x > 62 ? 'industriområdet' : 'Norrmalm') : x < 0 ? 'Västra centrum' : 'Östra centrum'; return z < -120 ? 'norra skogen' : x < -60 ? 'västra skogen' : x > 60 ? 'östra skogen' : 'skogen norr om stan';
  }

  // ---------- Dörrar ----------
  setDoor(i: number, open: boolean): void { const d = this.doors[i]!; if (d.open === open) return; const s = this.sol.doors[i]!; if (open) this.col.remove(s); else { for (const a of this.actors.values()) if (!a.gone && !a.car && this.col.overlapXZ(s, a.mv.x, a.mv.z, 0.34) && Math.abs(a.mv.y - s.y0) < 2) { d.t = this.t + 1.5; return; } this.col.add(s); } d.open = open; if (LOCKED.has(this.m.doors[i]!.lock)) this.grid.dirty(s.x, s.z, 2); d.t = this.t + (this.m.doors[i]!.look === 'vault' ? 1e9 : this.m.doors[i]!.look === 'garage' ? 14 : 5); const q = this.m.doors[i]!; this.snd(q.look === 'glass' ? 'doorglass' : q.look === 'garage' ? 'garage' : q.look === 'vault' ? 'vault' : q.look === 'wood' ? 'doorwood' : 'doorsteel', q.x, q.y + 1, q.z, 26); this.mark('d', i); }
  breakPane(i: number): void { if (this.panes[i]) return; this.panes[i] = this.t + 240; this.col.remove(this.sol.panes[i]!); const p = this.m.panes[i]!; this.fx('glass', p.x, (p.y0 + p.y1) / 2, p.z, 60, { hw: p.hw, hh: (p.y1 - p.y0) / 2, yaw: p.yaw }); this.snd('glass', p.x, p.y0 + 1, p.z, 60); this.mark('g', i); }

  // ---------- Sitta ----------
  /** Sätter sig på plats id (se sitsar.ts). Man reser sig genom att gå, hoppa, sikta eller trycka E igen. */
  sitt(a: Actor, id: number): void {
    const e = urEgetId(id), d = id < 0 ? this.deps.get(e[0]) : null, s = id >= 0 ? sitsar(this.m)[id] : d ? egenSits(d, e[1]) : null; if (!s || a.car || a.sits || this.sitsTagen(s.x, s.z, s.y, a)) return;
    const m = a.mv, yaw = s.yaw ?? a.yaw; a.sits = { id, x: s.x, y: s.y, z: s.z, yaw, bx: m.x, by: m.y, bz: m.z, t: this.t, still: false }; a.mv = newMove(s.x, s.y, s.z); a.mv.st = m.st; a.mv.cr = 0.75; a.yaw = yaw; a.emote = SITTER; a.emT = 1e9; a.rel = 0; a.ads = 0; this.snd('cloth', s.x, s.y + 0.5, s.z, 9);
  }
  sitsTagen(x: number, z: number, y: number, me: Actor | null = null): boolean { for (const b of this.actors.values()) if (b !== me && !b.gone && Math.abs(b.mv.x - x) < 0.45 && Math.abs(b.mv.z - z) < 0.45 && Math.abs(b.mv.y - y) < 1) return true; return false; }
  /** Reser sig: till en ledig fläck framför sitsen, annars bredvid, annars dit man stod innan. */
  res(a: Actor): void {
    const s = a.sits; if (!s) return; a.sits = null; if (a.emote === SITTER) { a.emote = 0; a.emT = 0; } if (Math.abs(a.mv.x - s.x) > 0.5 || Math.abs(a.mv.z - s.z) > 0.5) return; /* har redan flyttats, till exempel till cellen */
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw), st = a.mv.st; let to = [s.bx, s.by, s.bz] as [number, number, number];
    for (const [f, r] of [[0.6, 0], [0.85, 0], [0.5, 0.6], [0.5, -0.6], [0, 0.8], [0, -0.8], [-0.66, 0]] as const) { const p = { x: s.x - n * f + c * r, z: s.z - c * f - n * r }, x = p.x, z = p.z; if (this.col.pushOut(p, R, s.by + STEP, s.by + STAND, NN) || !this.col.los(s.x, s.y + 0.95, s.z, x, s.by + 0.95, z, F_MOVE)) continue; const g = this.col.ground(x, z, R * 0.72, s.by + 0.3).y; if (Math.abs(g - s.by) > 0.35) continue; to = [x, g, z]; break; }
    a.mv = newMove(...to); a.mv.st = st;
  }
  /** Den som sitter bland folket utan mask är svår att känna igen, så länge polisen inte redan hade ögonen på en eller kommer riktigt nära. */
  smalter(a: Actor): boolean { return !!a.sits && a.sits.id >= 0 && !a.mask && a.st === OK && !a.act; }
  dold(a: Actor, c: Actor): boolean { return this.smalter(a) && a.seenT > 2 && dist2(a.mv.x, a.mv.z, c.mv.x, c.mv.z) > 9; }

  // ---------- Input ----------
  modOf(a: Actor): MoveMod { const st = a.st !== OK && a.st !== DOWN; return { speed: heavy(a.inv) * a.speedM * (a.food > 0 ? 1.06 : 1) * (a.act && a.act.k !== 'heal' ? 0.6 : a.act ? 0.7 : 1), down: a.st === DOWN, sit: !!a.sits, frozen: st || a.stun > 0 || a.hands || !!(a.act && FREEZE.has(a.act.k)) || a.emote > 0, noSprint: !!a.act || a.rel > 0 || count(a.inv, 'gold') > 1, own: 0, lad: !a.bot || !!a.kl, las: a.mv.tn ? gangLas(this, a) : 0 }; }
  applyInput(a: Actor, i: Input): void {
    if (a.dr) { a.seq = i.s; a.pb = a.b; a.b = i.b | 0; if (flygSteg(this, a, i)) return; }
    if (i.b & B_DRON) { /* knapparna gällde en drönare man just har tappat: kroppen står kvar */ a.seq = i.s; a.pb = a.b; a.b = 0; if (a.st === OK && !a.car) stepPilot(a.mv, a.yaw, this.col); return; }
    a.seq = i.s; a.pb = a.b; a.b = i.b | 0; a.yaw = wrapAngle(+i.yaw || 0); a.pitch = clamp(+i.pitch || 0, -1.55, 1.55); a.ay = wrapAngle(+i.ay || 0); a.ap = clamp(+i.ap || 0, -1.57, 1.57); const ror = Math.abs(i.mx) + Math.abs(i.mz) > 0.1; if (a.sits) { /* går man fram till bänken med W nere ska man inte studsa upp igen */ if (!ror && !(i.b & UPP)) a.sits.still = true; else if (a.sits.still || this.t - a.sits.t > 0.8) this.res(a); if (a.sits) a.yaw = a.sits.yaw; } else if (a.emote && (ror || i.b & ~B_CROUCH)) a.emote = 0;
    if (a.car) {
      const c = this.cars.get(a.car); if (!c) { a.car = 0; return; } if (a.seat === 0 && a.st === OK) { const gr = this.gripAt(c.x, c.z); const h = stepCar(c, a.stun > 0 ? 0 : i.mx, a.stun > 0 ? 0 : i.mz, i.b, this.col, TICK, gr); c.seq = i.s; c.idle = 0; if (c.siren && a.team === COP) this.matt(a, 'blaljus', Math.sqrt(c.vx * c.vx + c.vz * c.vz) * TICK); const hn = (i.b & 1024) !== 0; if (hn && !c.horn) honk(this, a, c.x, c.z); c.horn = hn; if (h) this.crash(c, h.v, h.x, h.z, a); this.carHits(c, a); }
      const p = seatPos(c, a.seat); a.mv.x = p.x; a.mv.y = c.y; a.mv.z = p.z; a.mv.vx = c.vx; a.mv.vz = c.vz; a.mv.vy = 0;
    } else { const lin = a.mv.lad >= LINA; stepMove(a.mv, i, this.col, a.kind === 'pl' ? this.modOf(a) : MOD0); if (lin) this.matt(a, 'lina', Math.sqrt(a.mv.vx * a.mv.vx + a.mv.vz * a.mv.vz) * TICK); if (lin && a.mv.lad < LINA) this.snd('linstopp', a.mv.x, a.mv.y + 1.6, a.mv.z, 26); if (a.mv.land > 0) { const v = a.mv.land; a.mv.land = 0; if (v > 12.5) this.hurt(a, (v - 12.5) * 11, null, 'fall', { raw: true }); this.snd('land', a.mv.x, a.mv.y, a.mv.z, 14, clamp(v / 14, 0.3, 1), a.id); } }
    const v = Math.hypot(a.mv.vx, a.mv.vz); a.noise = Math.max(a.noise, a.car ? 45 : a.mv.lad >= LINA ? 30 : a.mv.lad > 0 && a.mv.vy ? 9 : (v > 5 ? 22 : v > 2.6 ? 13 : v > 0.5 ? 4 : 0) * (a.mv.tn ? 0.35 : 1)); stepWeapon(this, a, i);
  }
  gripAt(x: number, z: number): number { const k = groundKindAt(this.m, x, z); const g = k === 'asphalt' || k === 'walk' || k === 'concrete' ? 1 : k === 'cobble' ? 0.93 : k === 'dirt' || k === 'gravel' ? 0.82 : 0.68; return g * (1 - this.wet * 0.16); }
  crash(c: Car, v: number, x: number, z: number, by: Actor | null): void { if (v < 3.5) return; if (this.t - c.hit < 0.25 && v < 8) return; c.hit = this.t; this.snd('crash', x, c.y + 0.6, z, 80, clamp(v / 18, 0.3, 1)); this.fx('sparks', x, c.y + 0.6, z, 60); this.hurtCar(c, v * v * 0.55, by); if (v > 11) for (const s of c.seats) { const a = this.actors.get(s); if (a) this.hurt(a, (v - 11) * 3.2, null, 'crash'); } }
  /** Något löst har blivit påkört eller bortsprängt: hindret är borta och alla i närheten får se det flyga. */
  falla(i: number, vx: number, vy: number, vz: number, c: Car | null): void {
    const q = this.col.losa.get(i); if (!q || this.valt.has(i)) return; const p = this.m.props[i]!, r = (n: number) => Math.round(n * 100) / 100; for (const s of q.s) this.col.remove(s); this.valt.set(i, this.t + LIGGER); this.grid.dirty(p.x, p.z, Math.max(2, (p.w ?? 1) / 2 + 1)); this.mark('l', i);
    this.emit({ e: 'valt', i, x: p.x, y: p.y, z: p.z, vx: r(vx), vy: r(vy), vz: r(vz), c: c?.id ?? 0, r: 140 }); if (!c) return; const v2 = vx * vx + vz * vz; c.t = this.t; if (v2 > 16) this.hurtCar(c, v2 * q.m * (CARS[c.k]!.two ? 1.6 : 0.8), null);
    const a = this.actors.get(c.seats[0]!); if (!a || a.team !== CRIME || v2 < 25) return; a.vard = a.vard.filter((t) => this.t - t < 12); a.vard.push(this.t); if (a.vard.length >= 3 && a.wanted < 1) { a.vard = []; this.crime(a, 1, 'vårdslös körning'); }
  }
  /** Reser det som ligger omkull, när ingen är i närheten och ser det. */
  private resLosa(): void {
    for (const [i, t] of this.valt) {
      if (this.t < t) continue; const p = this.m.props[i]!, q = this.col.losa.get(i)!; if (this.actorNear(p.x, p.z, 48) || this.upptaget(q)) { this.valt.set(i, this.t + 10); continue; }
      this.valt.delete(i); for (const s of q.s) this.col.add(s); this.grid.dirty(p.x, p.z, Math.max(2, (p.w ?? 1) / 2 + 1)); this.mark('l', i);
    }
  }
  /** Står det en bil, en byggdel eller en möbel där saken hör hemma? */
  private upptaget(q: LosForm): boolean { return q.s.some((s) => !!this.col.overlapBox(s.x, s.z, s.y0 + 0.05, s.y1, s.hx + 0.12, s.hz + 0.12, Math.atan2(s.s, s.c), F_MOVE, (o) => o.own > 0 && o.own < 1e6)); }
  /** Efter inläsning: det som spelaren har byggt över ska inte stå kvar inne i huset. */
  gomLosa(): void { if (!this.pieces.size && !this.deps.size) return; for (const [i, q] of this.col.losa) if (!this.valt.has(i) && this.upptaget(q)) { for (const s of q.s) this.col.remove(s); this.valt.set(i, this.t + LIGGER); } }
  /** Påkörda gående, dörrar och andra bilar. */
  carHits(c: Car, by: Actor): void {
    const v = Math.hypot(c.vx, c.vz); const d = CARS[c.k]!; const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    if (v > 2.2) for (const a of this.actors.values()) { if (a.car || a.gone || a.st === DEAD || a.st === JAIL || Math.abs(a.mv.y - c.y) > 1.5) continue; const dx = a.mv.x - c.x, dz = a.mv.z - c.z; if (dx * dx + dz * dz > 16) continue; const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; if (Math.abs(lx) > d.hw + 0.34 || Math.abs(lz) > d.hl + 0.4) continue; if (this.t - a.fx < 0.7) continue; a.fx = this.t; const sd = lx > 0 ? 1 : -1; a.mv.vx = c.vx * 1.05 + cs * sd * 2.2; a.mv.vz = c.vz * 1.05 - sn * sd * 2.2; a.mv.vy = Math.min(5, v * 0.28); a.mv.gr = false; if (v > 5) { this.hurt(a, (v - 4) * (v - 4) * 0.42 * (d.two ? 0.5 : 1) + 6, by, 'car', { dx: c.vx / v, dz: c.vz / v }); this.snd('thump', a.mv.x, a.mv.y + 1, a.mv.z, 35); } }
    if (v > 3) for (const o of this.cars.values()) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, R = d.hl + CARS[o.k]!.hl; if (dx * dx + dz * dz > R * R || Math.abs(o.y - c.y) > 1.6) continue; const nl = Math.hypot(dx, dz) || 1, nx = dx / nl, nz = dz / nl; const rv = (c.vx - o.vx) * nx + (c.vz - o.vz) * nz; if (rv < 1.2) continue; const near = this.col.overlapXZ(carShape(o), c.x + fwdX(c.yaw) * d.hl, c.z + fwdZ(c.yaw) * d.hl, d.hw + 0.25) || this.col.overlapXZ(carShape(o), c.x - fwdX(c.yaw) * d.hl, c.z - fwdZ(c.yaw) * d.hl, d.hw + 0.25) || this.col.overlapXZ(carShape(o), c.x, c.z, d.hw + 0.2); if (!near) continue; const j = rv * 0.62; o.vx += nx * j; o.vz += nz * j; o.yr += (this.rng.next() - 0.5) * j * 0.16 + clamp((nx * fwdZ(o.yaw) - nz * fwdX(o.yaw)) * j * 0.06, -1.5, 1.5); c.vx -= nx * j * 0.5; c.vz -= nz * j * 0.5; o.t = this.t; this.crash(o, rv * 0.8, (c.x + o.x) / 2, (c.z + o.z) / 2, by); }
    if (v > 6) for (const s of this.col.query(c.x - 3, c.z - 3, c.x + 3, c.z + 3, [])) if (s.own >= OWN_DOOR + 1e5 && s.own < OWN_DOOR + 2e5 && this.col.overlapXZ(s, c.x + fwdX(c.yaw) * d.hl, c.z + fwdZ(c.yaw) * d.hl, d.hw + 0.3)) this.breakPane(s.own - OWN_DOOR - 1e5);
  }

  // ---------- Tick ----------
  step(dt = TICK): void {
    this.t += dt; this.tick++; const S = this.tick; if (this.match.over) { this.match.overT += dt; }
    this.time += dt; if (this.time >= DAY_LEN) { this.time -= DAY_LEN; this.day++; this.emit({ e: 'day', n: this.day }); }
    const f = this.time / DAY_LEN; this.hour = f < 0.625 ? 6 + (f / 0.625) * 15 : (21 + ((f - 0.625) / 0.375) * 9) % 24; this.night = this.hour < 5.5 || this.hour > 20.5; this.weather(dt);
    const dyn = this.col.dynamic; dyn.length = 0; for (const c of this.cars.values()) dyn.push(carShape(c));
    for (const a of this.actors.values()) {
      if (a.gone) { stepNpc(this, a, dt); continue; } this.vitals(a, dt); if (a.kind !== 'pl') { stepNpc(this, a, dt); continue; }
      if (a.bot) { this.applyInput(a, stepBot(this, a, dt)); } else { let n = 0; a.idle += dt; while (a.q.length && n < 4) { const i = a.q.shift()!; this.applyInput(a, i); a.idle = 0; n++; if (a.q.length <= 1) break; } if (a.idle > 0.4) { const i = noInput(); i.s = a.seq; const q = a.dr ? this.dron.get(a.dr) : null; i.yaw = q ? q.yaw : a.yaw; i.pitch = q ? q.pitch : a.pitch; i.ay = a.ay; i.ap = a.ap; i.b = q ? a.b & (B_AIM | B_DRON) : a.b & B_CROUCH; this.applyInput(a, i); } }
      if (a.mv.tn || a.tn) gangKoll(this, a); stepAct(this, a, dt); this.stepCraft(a, dt); a.hist.push(this.t, a.mv.x, a.mv.y, a.mv.z, a.mv.cr); if (a.hist.length > 90) a.hist.splice(0, 5);
    }
    this.stepCars(dt); stepTraffic(this); stepThrown(this, dt); stepFires(this, dt); stepBase(this, dt); if (S % 6 === 0 && this.col.gangar.length) stepTunnlar(this); stepEcon(this, dt); stepPolice(this, dt); stepDronar(this, dt);
    if (S % 30 === 7) this.second(); if (this.sig.length) { const l = this.sig; this.sig = []; for (const g of l) signals(this, g); }
    if (!this.match.over && this.match.mode === 'match') { const p = this.match.pts; const w = p[1] >= this.match.target ? 1 : p[2] >= this.match.target ? 2 : this.day > this.match.days ? (p[1] >= p[2] ? 1 : 2) : 0; if (w) { this.match.over = w; this.match.overT = 0; this.emit({ e: 'over', w, p: [p[1], p[2]] }); } }
  }
  private weather(dt: number): void { this.rainT -= dt; if (this.rainT <= 0) { if (this.rainW > 0) { this.rainW = 0; this.rainT = 160 + this.rng.next() * 260; } else { this.rainW = this.rng.range(0.35, 1); this.rainT = 70 + this.rng.next() * 110; } } this.rain = damp(this.rain, this.rainW, 0.12, dt); if (this.rain < 0.01) this.rain = 0; this.wet = clamp(this.wet + (this.rain > 0.1 ? this.rain * 0.05 : -0.012) * dt, 0, 1); this.cloud = damp(this.cloud, this.rainW > 0 ? 0.95 : 0.25 + 0.3 * Math.sin(this.t * 0.004), 0.1, dt); }
  private vitals(a: Actor, dt: number): void {
    a.hurtT += dt; a.protect = Math.max(0, a.protect - dt); a.stun = Math.max(0, a.stun - dt); a.flash = Math.max(0, a.flash - dt); a.food = Math.max(0, a.food - dt); a.noise = Math.max(0, a.noise - 60 * dt); a.emT = Math.max(0, a.emT - dt); if (a.emote && a.emT <= 0) a.emote = 0; if (a.kind !== 'pl') return; const mk2 = a.inv[S_MASK]?.k === 'mask' && a.team === CRIME; if (a.mask !== mk2) { a.mask = mk2; this.mark('A', a.id); } const v = a.inv[S_VEST]; a.arm = v ? (v.d ?? (v.k === 'vest2' ? 100 : 50)) : 0;
    if (a.sits && (a.emote !== SITTER || a.st !== OK || a.stun > 0 || a.hands || a.car || (a.sits.id < 0 && !this.deps.has(urEgetId(a.sits.id)[0])))) this.res(a); if (a.st === OK && a.hurtT > 9 && a.hp < 60) a.hp = Math.min(60, a.hp + 2.2 * dt); if (a.sits && a.hurtT > 5) { a.hp = Math.min(100, a.hp + 3 * dt); a.mv.st = Math.min(1, a.mv.st + dt * 0.2); } if (a.st === DOWN) { a.stT -= dt; if (a.stT <= 0) this.kill(a, this.actors.get(a.lastHit) ?? null, 'bleed'); } else if (a.st === DEAD) { a.stT -= dt; if (a.stT <= 0 && !this.match.over) this.respawn(a); } else if (a.st === JAIL) { a.stT -= dt; if (a.stT <= 0) this.release(a, false); }
    if (a.wanted > 0) { a.seenT += dt; if (a.seenT > 6) a.wantT -= dt * (a.seenT > 25 ? 1.6 : 1) * (this.smalter(a) ? 1.8 : 1); if (a.wantT <= 0) { const got = a.team === CRIME && a.st === OK && a.wanted >= 2 && a.hunt > 3 && this.once('undan' + a.id, 120); a.wanted = 0; a.hunt = 0; if (got) { this.score(CRIME, AWAY, 'Skakade av sig polisen'); this.stat(a, 'undan'); } this.toast(a, got ? `Du skakade av dig polisen. +${AWAY} poäng` : 'Du är inte längre efterlyst', 'good'); } } else a.hunt = 0; if (a.mv.y < -7 && !a.mv.tn) { a.mv.y = 2; }
  }
  respawn(a: Actor): void {
    const base = a.team === COP ? this.m.spawns.police : this.m.spawns.crime; let s = base[a.slot % base.length]!; const bed = a.bed ? this.deps.get(a.bed) : null; if (bed && bed.team === a.team) s = { x: bed.x, y: bed.y + 0.1, z: bed.z, yaw: bed.yaw }; else a.bed = 0;
    a.mv = newMove(s.x, s.y, s.z); a.yaw = s.yaw; a.hp = bed && bed.k !== 'bed2' ? 70 : 100; a.st = OK; a.stT = 0; a.protect = 4; a.stun = 0; a.flash = 0; a.wanted = 0; a.car = 0; this.kit(a); a.hist = []; this.emit({ e: 'spawn', to: a.id, x: s.x, y: s.y, z: s.z, yaw: s.yaw }); this.mark('A', a.id);
  }
  /** Gripande. Den som inte gjort något olagligt och inte har något på sig måste släppas direkt. */
  jail(a: Actor, by: Actor): void {
    if (a.car) this.leaveCar(a); let val = 0; for (const s of a.inv) if (s) val += hotOf(s); const cause = a.wanted > 0 || a.mask || this.armed(a) || val >= 500 || this.bases.some((b) => b.state === 'raid' && dist2(b.x, b.z, a.mv.x, a.mv.z) < b.r + 14) || (by.lastHit === a.id && this.t - by.lastHitT < 40);
    if (!cause) { a.st = OK; a.stT = 0; a.hp = Math.max(60, a.hp); a.hands = false; a.stun = 0; a.act = null; a.protect = 4; this.mark('A', a.id); this.score(COP, -5, 'Felaktigt gripande'); this.toast(by, 'Fel person! Inget olagligt hittat. −5 poäng', 'bad'); this.toast(a, 'De hittade inget. Du är fri att gå.', 'good'); return; }
    const c = this.m.cells[a.slot % this.m.cells.length]!; a.inv.forEach((s, i) => { if (s && illegal(s.k)) a.inv[i] = null; }); const n = Math.min(12, Math.floor(val / 2000)); if (n > 0) this.giveOrDrop(by, 'evid', n);
    a.st = JAIL; a.stT = JAIL_T + 5 * Math.floor(a.wanted); a.hp = 60; a.act = null; a.open = 0; a.hands = false; a.stun = 0; a.wanted = 0; a.mv = newMove(c.x + (a.slot > 1 ? 0.8 : 0), c.y, c.z); a.yaw = 0; a.craft = []; this.mark('A', a.id); by.stats.arr++; this.match.arrests++; this.score(COP, 5, 'Gripande'); this.stat(by, 'grip'); this.budget += 400; this.emit({ e: 'gjort', to: by.id, k: 'grip' });
    this.emit({ e: 'feed', a: by.name, at: COP, b: a.name, bt: a.team, how: 'cuffs', k: 'arrest' }); this.emit({ e: 'spawn', to: a.id, x: a.mv.x, y: a.mv.y, z: a.mv.z, yaw: Math.PI }); this.toast(a, `Gripen av ${by.name}. ${n > 0 ? 'Allt olagligt är beslagtaget.' : ''}`, 'bad'); for (const b of this.bases) addEv(this, b, 12, 'gripanden');
  }
  release(a: Actor, broke: boolean): void { a.st = OK; a.stT = 0; a.hp = Math.max(60, a.hp); if (!broke) { a.mv = newMove(-84, 0.14, 100 + a.slot * 1.4); a.yaw = -Math.PI / 2; for (const k of ['rock', 'plan', 'bandage']) if (!count(a.inv, k)) this.giveOrDrop(a, k, 1); a.protect = 5; this.emit({ e: 'spawn', to: a.id, x: a.mv.x, y: a.mv.y, z: a.mv.z, yaw: a.yaw }); this.toast(a, 'Frisläppt. Håll dig borta från stationen.', 'info'); } else { a.wanted = 2; a.wantT = 120; this.toast(a, 'Du är ute! Spring!', 'crime'); } this.mark('A', a.id); }

  private stepCars(dt: number): void {
    for (const c of this.cars.values()) {
      const drv = this.actors.get(c.seats[0]!); if (drv && drv.idle > 0.4) c.idle += dt; if (!c.seats[0]) { const v = Math.hypot(c.vx, c.vz); if (v > 0.05 || !c.gr || this.t - c.t < 1.5 || this.t - c.hit < 1) { const h = stepCar(c, 0, 0, v > 0.4 ? 0 : 1, this.col, dt, this.gripAt(c.x, c.z)); if (h && h.v > 3) this.crash(c, h.v, h.x, h.z, null); if (v < 0.05) { c.vx = c.vz = 0; c.yr = 0; } } }
      const t = c.cont ? this.conts.get(c.cont) : null; if (t) { t.x = c.x - fwdX(c.yaw) * CARS[c.k]!.hl; t.z = c.z - fwdZ(c.yaw) * CARS[c.k]!.hl; t.y = c.y; }
      c.hist.push(this.t, c.x, c.y, c.z, c.yaw); if (c.hist.length > 90) c.hist.splice(0, 5);
      if (c.burn > 0) { c.burn -= dt; if (c.burn <= 0) { this.emit({ e: '_boomcar', id: c.id }); c.burn = -1; c.t = this.t + 60; } } else if (c.hp <= 0 && c.burn < 0 && this.t > c.t) this.resetCar(c);
      if (this.tick % 90 === c.id % 90) { const far = dist2(c.x, c.z, c.home.x, c.home.z) > 25; if ((far || c.hp < CARS[c.k]!.hp * 0.4 || c.flat) && !c.seats.some((s) => s) && this.t - c.t > 210 && !c.ev && !this.players().some((p) => dist2(p.mv.x, p.mv.z, c.x, c.z) < 45 || dist2(p.mv.x, p.mv.z, c.home.x, c.home.z) < 30) && (!t || nItems(t.s) === 0)) this.resetCar(c); if (c.y < WATER_Y - 0.4 && c.hp <= 0 && this.t - c.t > 40) this.resetCar(c); }
    }
  }
  private resetCar(c: Car): void { for (const s of c.seats) { const a = this.actors.get(s); if (a) this.leaveCar(a); } if (c.ev) { this.removeCar(c); return; } c.x = c.home.x; c.z = c.home.z; c.yaw = c.home.yaw; c.y = groundHeight(this.m, c.x, c.z) + 0.05; c.vx = c.vy = c.vz = c.yr = 0; c.hp = CARS[c.k]!.hp; c.flat = false; c.burn = 0; c.siren = false; c.lights = false; c.t = this.t; c.pitch = c.roll = 0; if (c.k === 'sport') c.lock = true; this.mark('V', c.id); }

  // ---------- Tillverkning ----------
  benchLevel(a: Actor): number { let l = 0; for (const d of this.deps.values()) if (DEPLOY[d.k]!.use === 'bench' && d.team === a.team && Math.hypot(d.x - a.mv.x, d.z - a.mv.z) < 4.5 && Math.abs(d.y - a.mv.y) < 2.5) l = Math.max(l, +d.k[2]!); const h = this.m.hideout; if (a.team === CRIME && Math.hypot(a.mv.x - h.bench.x, a.mv.z - h.bench.z) < 6) l = Math.max(l, 1); return l; }
  craft(a: Actor, r: number, n: number): void { const R = RECIPES[r]; if (!R || a.st !== OK) return; n = clamp(Math.floor(n) || 1, 1, 20); if (a.team === COP && !COP_CRAFT.has(R.out)) { this.toast(a, 'Polisen hämtar utrustning i vapenförrådet', 'bad'); return; } if (a.craft.length >= 8) { this.toast(a, 'Kön är full', 'bad'); return; } if (this.benchLevel(a) < R.wb) { this.toast(a, `Kräver arbetsbänk ${R.wb}`, 'bad'); return; } if (!pay(a.inv, R.in, n)) { this.toast(a, 'Du saknar material', 'bad'); return; } a.craft.push({ r, n, t: R.t }); }
  cancelCraft(a: Actor, i: number): void { const j = a.craft[i]; if (!j) return; a.craft.splice(i, 1); for (const [k, n] of Object.entries(RECIPES[j.r]!.in)) this.giveOrDrop(a, k, n * j.n); }
  private stepCraft(a: Actor, dt: number): void { const j = a.craft[0]; if (!j || a.st !== OK) return; const R = RECIPES[j.r]!; j.t -= dt * (1 + 0.35 * Math.max(0, this.benchLevel(a) - R.wb)); if (j.t > 0) return; const g = GUNS[R.out]; this.giveOrDrop(a, R.out, R.n, g ? 0 : R.out === 'vest1' ? 50 : R.out === 'vest2' ? 100 : R.out === 'can' ? 0 : undefined); this.snd('craft', a.mv.x, a.mv.y + 1, a.mv.z, 8); j.n--; j.t = R.t; if (j.n <= 0) a.craft.shift(); }

  // ---------- En gång per sekund ----------
  private second(): void {
    this.doors.forEach((d, i) => { if (d.open && this.t > d.t) { const q = this.m.doors[i]!; if (q.look === 'vault') return; for (const a of this.actors.values()) if (!a.gone && dist2(a.mv.x, a.mv.z, q.x, q.z) < 2.6) return; for (const c of this.cars.values()) if (dist2(c.x, c.z, q.x, q.z) < 6) return; this.setDoor(i, false); } });
    this.panes.forEach((p, i) => { if (p && this.t > p) { const q = this.m.panes[i]!; if (this.players().some((a) => dist2(a.mv.x, a.mv.z, q.x, q.z) < 18)) { this.panes[i] = this.t + 20; return; } this.panes[i] = 0; this.col.add(this.sol.panes[i]!); this.mark('g', i); } });
    const back = (m: Map<number, NodeS>, k: string, shapes: Map<number, Shape> | null) => { for (const [id, n] of m) if (n.left <= 0 && this.t > n.t) { const s = shapes?.get(id); if (s) { if (this.actorNear(s.x, s.z, 6)) { n.t = this.t + 10; continue; } let blocked = false; for (const p of this.pieces.values()) if (dist2(p.x, p.z, s.x, s.z) < 4.5) { blocked = true; break; } if (blocked) { n.t = this.t + 60; continue; } this.col.add(s); this.grid.dirty(s.x, s.z, 2); } m.delete(id); this.mark(k, id); } };
    if (this.valt.size) this.resLosa(); back(this.trees, 't', this.sol.trees); back(this.rocks, 'r', this.sol.rocks); back(this.scraps, 'k', null);
    for (const c of this.conts.values()) { if (c.k === 'loot' && c.t && this.t > c.t && !this.actorNear(c.x, c.z, 14)) { c.t = 0; this.fillLoot(c); this.mark('C', c.id); } if (c.k === 'loot' && !c.t && nItems(c.s) === 0) { c.t = this.t + 240 + this.rng.next() * 80; this.mark('C', c.id); } if (c.k === 'bag' && (nItems(c.s) === 0 || (this.t > c.t && !c.ev))) this.dropCont(c.id); }
    this.skickaMatt(); stepKunder(this); laddaDronare(this); this.jam = this.jam.filter((j) => j.t > this.t); if (this.tick % 300 < 30) this.stepRate();
  }
  actorNear(x: number, z: number, r: number): boolean { for (const a of this.actors.values()) if (a.kind === 'pl' && dist2(a.mv.x, a.mv.z, x, z) < r) return true; return false; }
  stepRate(): void { this.rate = clamp(this.rate + (1000 - this.rate) * 0.035 + this.rng.gauss() * 46, 520, 1750); this.rateH.push(Math.round(this.rate)); if (this.rateH.length > 60) this.rateH.shift(); }
  sun(): number { return clamp(Math.sin(((this.hour - 5.5) / 15.5) * Math.PI), 0, 1) * (1 - this.cloud * 0.55); }
  pay(a: Actor, n: number): boolean { if (count(a.inv, 'dirty') < n) { this.toast(a, `Du behöver ${kr(n)}`, 'bad'); return false; } take(a.inv, 'dirty', n); return true; }
  hasBag(a: Actor): boolean { return hasBag(a) && !!a.inv[S_BAG]; }
}
const LOCKED = new Set(['locked', 'vault', 'cell']);
const FREEZE = new Set(['revive', 'cuff', 'pick', 'drill', 'cut']);

export { BELT, F_SIGHT, B_SPRINT };
