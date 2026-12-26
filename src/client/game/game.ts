/** Spelet i webbläsaren: knyter ihop nätet, förutsägelsen, kameran, figurerna, effekterna och gränssnittet. */
import * as THREE from 'three';
import { clamp, damp, dirFrom, fwdX, fwdZ, smooth, wrapAngle } from '../../shared/math.ts';
import { CARS } from '../../shared/data/cars.ts';
import { GUNS, ITEMS } from '../../shared/data/items.ts';
import { DEPLOY } from '../../shared/data/build.ts';
import { F_GLASS, F_SHOT, type Shape } from '../../shared/world/collide.ts';
import { SCHAKT, type Gang } from '../../shared/world/gang.ts';
import { groundKindAt, WATER_Y } from '../../shared/world/map.ts';
import { gunSpread, MATS } from '../../shared/sim/combat.ts';
import { seatPos, type CarBody } from '../../shared/sim/drive.ts';
import { B_AIM, B_CROUCH, B_DRON, B_FIRE, B_HORN, B_JUMP, B_RELOAD, B_SPRINT, B_WALK, eyeH, LINA, type Input } from '../../shared/sim/move.ts';
import type { MeRow, Snap, ToClient, WorldRow } from '../../shared/net/proto.ts';
import { AF } from '../../shared/net/proto.ts';
import { transportGeo } from '../models/loot.ts';
import { carGeo } from '../models/vehicles.ts';
import { FX } from '../render/fx.ts';
import { G } from '../render/glsl.ts';
import { Ambient } from '../render/ambient.ts';
import type { DynLight, Gfx } from '../render/gfx.ts';
import type { Slag } from '../render/fx.ts';
import { Structures } from '../render/structures.ts';
import { Stralar } from './stralar.ts';
import { TunnelVy } from '../render/tunnel.ts';
import { Actors, type OwnState } from './actors.ts';
import { Builder } from './builder.ts';
import { GameCam, hitActor } from './camera.ts';
import { Cars } from './cars.ts';
import { Dronar } from './dronar.ts';
import type { Input2 } from './input.ts';
import type { Link } from './link.ts';
import { Losa } from './losa.ts';
import { Predict, type Shot } from './predict.ts';
import type { Settings } from './settings.ts';
import type { Sfx } from './sfx.ts';
import { Sync } from './sync.ts';
import { Things } from './things.ts';

export type Ev = Record<string, unknown>;
/** Det gränssnittet måste kunna. */
export interface GameUi { ev(e: Ev): void; frame(dt: number): void; /** 0 = spelet har musen, 1 = pekare men man kan gå, 2 = allt låst */ cursor(): 0 | 1 | 2; act(a: string): boolean; chat(m: { from: string; team: number; txt: string; all: boolean }): void; aimStart(): boolean; aimEnd(): void }
const NOUI: GameUi = { ev: () => {}, frame: () => {}, cursor: () => 0, act: () => false, chat: () => {}, aimStart: () => false, aimEnd: () => {} };
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), D = { x: 0, y: 0, z: 0 }, O = { x: 0, y: 0, z: 0 };
const newCar = (): CarBody => ({ id: 0, k: 'sedan', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, yr: 0, steer: 0, gr: true, flat: false, hp: 1, thr: 0 });
const matNo = (m: unknown): number => (typeof m === 'number' ? m : Math.max(0, MATS.indexOf(String(m) as never)));

export class Game {
  s = new Sync(); p = new Predict(this.s); cam: GameCam; fx: FX; cars: Cars; actors: Actors; st: Structures; things: Things; losa: Losa; dronar: Dronar; build: Builder; ui: GameUi = NOUI; amb: Ambient; stralar: Stralar; tv: TunnelVy; /** gången kameran är nere i */ under: Gang | null = null; ready = false; over = ''; t = 0; room = ''; opt: { mode: string } | null = null;
  own: OwnState = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ay: 0, ap: 0, cr: 0, gr: true, sprint: false, swim: false, climb: false, lad: false, lina: -1, k: '', m: '', ads: 0, swing: -1, swingK: '', reload: -1, hide: false, fire: false }; carB: CarBody | null = null; private carO = newCar(); private crouch = false; private aimT = false; private spr = false; private blockFire = false; private lights: DynLight[] = []; private doorA = new Map<number, { t: number; want: number }>(); private pend: Shot[] = []; private hurtV = 0; private flashV = 0; private fade = 1; private hourV = -1; private lastHp = 100; ping = 0; private pingT = 0; private dead = false; private healPrev = -1; private healT = 0; hitMark = 0; hitKind = 0; private useHeld = false; private shotN = 0; private drunkT = 0; /** man ser genom drönarens kamera: då minns vi hur kroppen stod, var linsen är, om värmebilden är på och hur bra signalen är */ flyger = false; private kropp = { yaw: 0, pitch: 0 }; dronP = { x: 0, y: 0, z: 0 }; varm = false; sig = 1; pend2: { c: string; a: unknown[]; t: number }[] = []; frames = 0; private yawAim = 0; private pitchAim = 0; onLost: (why: string) => void = () => {}; onSaved: (d: unknown) => void = () => {}; private slow = 0;
  constructor(public g: Gfx, public link: Link, public inp: Input2, public sfx: Sfx, public set: Settings) {
    const s = this.s, w = g.world; this.cam = new GameCam(g.cam, s.col, s); this.cam.baseFov = set.fov; this.fx = new FX(g, s.col); this.fx.blood = set.blood; this.amb = new Ambient(w.m, w.chimneys, w.brunnar, this.fx); w.critters.onSound = (k, x, y, z, v) => this.sfx.play(k, { x, y, z }, v); this.cars = new Cars(g, s, this.fx); this.actors = new Actors(g, s, this.cars); this.stralar = new Stralar(this.fx.group, s, this.actors); this.st = new Structures(g, w.mat.world, w.mat.depth, s.col); this.things = new Things(g, s, this.fx); this.losa = new Losa(g, s, this.fx, sfx); this.dronar = new Dronar(g, s, this.fx); this.build = new Builder(g, s, (c, ...a) => this.cmd(c, ...a)); this.tv = new TunnelVy(w.mat.world); g.scene.add(this.tv.group); this.tv.onRam = (x, y, z) => { sfx.play('place_wood', { x, y, z }, 0.7); this.fx.smula(x, y + 1, z, 16); }; if (!link.local) s.delay = 0.13;
    s.onActor = (a, gone) => { if (gone) this.actors.remove(a.id); else this.actors.add(a); }; s.onLook = (a) => this.actors.look(a.id); s.onCar = (c, gone) => { if (gone) this.cars.remove(c.id); else this.cars.add(c); }; const gr = w.grass, near: Shape[] = []; gr.cut = (x, y, z) => { if (!s.pieces.size && !s.deps.size) return false; near.length = 0; for (const q of s.col.query(x - 0.4, z - 0.4, x + 0.4, z + 0.4, near)) if (q.own > 0 && q.own < 1e6 && q.y0 < y + 0.8 && q.y1 > y - 0.3 && s.col.overlapXZ(q, x, z, 0.38)) return true; return false; }; gr.refresh(); s.onPiece = (p, id, old) => { this.st.piece(p, id); if (!p || !old) gr.refresh(); if (!p) this.fx.wipe(id); }; s.onDep = (d, id, old) => { this.st.dep(d, id); if (!d || !old) gr.refresh(); if (!d) this.fx.wipe(id); }; s.onCont = (c, id) => this.things.cont(c, id); s.onNode = (k, id, gone) => { if (k === 'k') this.things.scrap(id, !gone); else g.world.setNode(id, !gone); }; s.onPane = (i, br) => { const m = g.fix.panes[i]; if (m) m.visible = !br; };
    s.onDron = (d, gone) => { if (gone) this.dronar.bort(d.id); else this.dronar.ny(d); }; this.p.onStot = (v) => { this.cam.shake = Math.max(this.cam.shake, clamp(v / 16, 0.12, 0.6)); };
    s.onLos = (i, nere, first) => this.losa.rad(i, nere, first); s.col.onLos = (i, c, f) => { this.p.tapp(f); this.losa.egen(i, c); this.cam.shake = Math.max(this.cam.shake, clamp(0.1 + (1 - f) * 3.2, 0, 0.6) * clamp(Math.hypot(c.vx, c.vz) / 14, 0.2, 1)); };
    s.onHeist = (i, h, first) => g.byten.set(i, h?.st ?? 0, h?.amt ?? 0, h?.n ?? 0, first);
    s.onDoor = (i, open, first) => { if (first) { g.fix.pose(i, open ? 1 : 0); this.doorA.delete(i); } else { const q = this.doorA.get(i); if (q) q.want = open ? 1 : 0; else this.doorA.set(i, { t: open ? 0 : 1, want: open ? 1 : 0 }); } }; s.onEv = (e) => this.ev(e); s.onSnap = (o) => this.snap(o);
    const p = this.p; p.onShot = (q) => { this.pend.push(q); const g2 = q.g; const c = this.cam; const cr = 1 - this.own.cr * 0.25; c.kick(g2.rv * cr, (Math.random() - 0.5) * 2 * g2.rh * cr); this.slow = 0; }; p.onDry = () => this.sfx.play('dry', undefined, 0.8); p.onReload = (k, d) => { const g2 = GUNS[k]!; this.sfx.reload(k, d, !!g2.shell); }; p.onSwing = () => { this.sfx.play('whoosh', undefined, 0.7); }; p.onThrow = () => { this.sfx.play('whoosh', undefined, 0.6); const a = s.actors.get(s.id); if (a) a.thr = 0; };
    p.onCrash = (h) => { this.cam.shake = Math.max(this.cam.shake, clamp(h.v / 14, 0.15, 1)); this.fx.sparks(h.x, this.own.y + 0.6, h.z, Math.min(30, h.v * 2), 5); }; p.onLand = (v) => { this.sfx.land(this.ground(this.own.x, this.own.z), v); if (v > 5) this.cam.shake = Math.max(this.cam.shake, clamp((v - 4) / 12, 0, 0.8)); };
    this.actors.onPinne = (x, y, z, own, metal) => this.sfx.play(metal ? 'pinne_stal' : 'pinne_tra', own ? undefined : { x, y, z }, own ? 0.5 : 0.8, 22);
    this.actors.onStep = (v, run) => { const a = v.a, me = a.id === s.id, x = me ? this.own.x : a.x, y = me ? this.own.y : a.y, z = me ? this.own.z : a.z; const m = this.floorMat(x, y, z); this.sfx.step(m, x, y, z, run, me, me ? this.own.cr : a.cr); if (y < 0.06 && this.s.W.wet > 0.45 && Math.random() < 0.5) this.fx.splash(x, y, z, 0.22); }; this.fx.onLand = (k, x, y, z) => this.sfx.play(k === 'shell' ? 'shell' : k === 'shot' ? 'shellp' : 'debris', { x, y, z }, k === 'shell' || k === 'shot' ? 0.35 : 0.2);
    link.on = (m) => this.msg(m); link.lost = (w2) => { this.over = w2; this.onLost(w2); };
  }
  cmd(c: string, ...a: unknown[]): void { this.link.send({ t: 'c', c, a }); }
  debug(c: string, ...a: unknown[]): void { this.link.send({ t: 'debug', c, a }); }
  private msg(m: ToClient): void { switch (m.t) { case 'welcome': this.s.id = m.id; this.s.team = m.team; this.room = m.room; this.opt = m.opt; break; case 's': this.s.apply(m); break; case 'err': this.over = m.txt; this.onLost(m.txt); break; case 'chat': this.ui.chat(m); break; case 'pong': this.ping = Math.round(performance.now() - m.n); break; case 'saved': this.onSaved(m.data); break; default: break; } }
  ground(x: number, z: number): string { return groundKindAt(this.s.m, x, z); }
  /** Materialet under fötterna. */
  floorMat(x: number, y: number, z: number): string { const T = this.s.col.gangVid(x, y + 0.3, z); if (T) return Math.abs(T.sida(x, z)) < 0.48 && T.schakt(T.langs(x, z)) > 0.6 ? 'wood' : 'dirt'; const g = this.s.col.ground(x, z, 0.15, y + 0.4, 0); if (g.s) return g.s.mat; if (y < WATER_Y + 0.8) return 'water'; const k = this.ground(x, z); return k === 'grass' || k === 'forest' ? 'grass' : k === 'dirt' || k === 'gravel' ? 'dirt' : k === 'sand' ? 'sand' : 'stone'; }
  get me(): MeRow | null { return this.s.me; }
  get W(): WorldRow { return this.s.W; }
  private snap(o: Snap): void {
    const me = o.me; this.p.ack(me); if (o.eco) this.things.eco(o.eco); if (o.F) this.fx.sync(o.F); if (me.hp < this.lastHp - 0.5 && me.st < 2) { this.hurtV = Math.min(1, this.hurtV + (this.lastHp - me.hp) / 45); } this.lastHp = me.hp; if (!this.ready && this.s.ready) { this.cam.yaw = this.s.actors.get(this.s.id)?.yaw ?? 0; }
  }
  /** Väntar in första bilden av världen och bygger figurerna runt spelaren. */
  async begin(tick: (n: number, of: number) => void): Promise<void> { while (!this.s.ready && !this.over) await new Promise((r) => setTimeout(r, 15)); if (this.over) return; const m = this.p.mv; let last = performance.now(); this.g.varma([...this.st.forbered(), [this.build.material, false]]); const fordon = this.fordon(); /* sidan har ledigt medan ateljén syr */ await this.actors.warm(V.set(m.x, m.y, m.z).clone(), 70, async (n, of) => { tick(n, of); if (performance.now() - last > 40) { await new Promise((r) => setTimeout(r, 0)); last = performance.now(); } }); await fordon; this.st.update(1); this.ready = true; this.fade = 1; }
  /** Bygger alla sorters fordon i förväg, så att det inte hackar första gången de kommer körande. */
  private async fordon(): Promise<void> { for (const f of [...Object.keys(CARS).map((k) => () => carGeo(k)), ...(['boat', 'train', 'plane'] as const).map((k) => () => transportGeo(k))]) { f(); await new Promise((r) => setTimeout(r, 0)); } }

  // ---------- Händelser från servern ----------
  private ev(e: Ev): void {
    const n = (k: string) => Number(e[k]) || 0, x = n('x'), y = n('y'), z = n('z'); switch (e.e) {
      case 'snd': { const q = this.dronP; /* det som händer den egna drönaren hörs i kontrollen */ if (this.flyger && String(e.k).startsWith('dron_') && Math.hypot(x - q.x, y - q.y, z - q.z) < 2.5) this.sfx.play(String(e.k), undefined, 0.5); else this.sfx.play(String(e.k), { x, y, z }, n('v') || 1, n('r')); return; }
      case 'shot': { const h = e.h as number[]; const gun = String(e.g), id = n('a'), q = n('q') as Slag, vem = this.s.actors.get(id); if (!this.actors.muzzle(id, V)) V.set(x, y - 0.12, z); const mx = V.x, my = V.y, mz = V.z; let dx = 0, dy = 0, dz = 0; for (let i = 0; i + 3 < h.length; i += 4) { const X = h[i]!, Y = h[i + 1]!, Z = h[i + 2]!, m = h[i + 3]!; const L = Math.hypot(X - mx, Y - my, Z - mz) || 1; dx = (X - mx) / L; dy = (Y - my) / L; dz = (Z - mz) / L; this.fx.tracer(mx, my, mz, X, Y, Z, gun, q); if (m >= 0) this.fx.impact(mx, my, mz, X, Y, Z, m, gun); this.whiz(mx, my, mz, X, Y, Z); } this.fx.muzzle(mx, my, mz, dx, dy, dz, gun, q); if (gun !== 'taser') this.g.world.critters.scare(mx, mz, q === 1 ? 14 : 45); this.actors.shoot(id, gun, vem?.k === gun ? vem.m : ''); this.sfx.shot(gun, mx, my, mz, false, q); if (vem && Math.hypot(vem.x - this.own.x, vem.z - this.own.z) < 40) this.fx.ejectShell(mx - dx * 0.35, my, mz - dz * 0.35, -dz, dx, gun); return; }
      case 'anim': { const a = this.s.actors.get(n('a')); if (!a) return; if (a.id === this.s.id && (e.k === 'swing' || e.k === 'throw')) return; if (e.k === 'swing') { a.swing = 0; a.swingK = a.k in ITEMS && !GUNS[a.k] ? a.k : ''; } else if (e.k === 'reload') { a.reload = 0; a.relD = n('d') || 1.5; } else if (e.k === 'throw') a.thr = 0; const v = this.actors.get(a.id); if (v) v.ready = 1.6; return; }
      case 'fx': this.fxEv(String(e.k), x, y, z, e); return; case 'valt': this.losa.ev(e); return;
      case 'spawn': this.cam.yaw = n('yaw'); this.cam.pitch = -0.05; this.cam.snap(); this.fade = 1; this.crouch = false; this.dead = false; this.hurtV = 0; break;
      case 'hurt': { this.hurtV = Math.min(1, this.hurtV + n('d') / 60); this.cam.shake = Math.max(this.cam.shake, Math.min(0.7, n('d') / 40)); this.sfx.play('hurt', undefined, 0.8); const a = this.s.actors.get(this.s.id); if (a) a.hit = 1; break; }
      case 'hit': { this.hitMark = 1; this.hitKind = e.k ? 2 : e.h ? 1 : 0; const a = this.s.actors.get(n('v')); if (a) a.hit = 1; this.sfx.play(e.k ? 'hitkill' : e.h ? 'hithead' : 'hitmark', undefined, 0.6); break; }
      case 'flashed': this.flashV = 1; this.sfx.play('tinnitus', undefined, 1); break; case 'drunk': this.drunkT = 40; break;
      default: break;
    }
    this.ui.ev(e);
  }
  /** Så länge till (s) varnar kameran för skott mot den egna drönaren. */ nara = 0;
  private whiz(ax: number, ay: number, az: number, bx: number, by: number, bz: number): void { const c = this.g.cam.position, dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz || 1, t = clamp(((c.x - ax) * dx + (c.y - ay) * dy + (c.z - az) * dz) / L2, 0, 1); if (t < 0.02 || t > 0.99) return; const X = ax + dx * t, Y = ay + dy * t, Z = az + dz * t; const n = Math.hypot(X - c.x, Y - c.y, Z - c.z); if (n < 3) this.sfx.play('whiz', { x: X, y: Y, z: Z }, 0.7, 12); if (n < 5 && this.flyger) this.nara = 2.6; }
  private fxEv(k: string, x: number, y: number, z: number, e: Ev): void {
    const f = this.fx, n = (q: string) => Number(e[q]) || 0; const near = Math.hypot(x - this.own.x, z - this.own.z);
    switch (k) {
      case 'glass': f.glass(x, y, z, n('hw') || 0.6, n('hh') || 0.8, n('yaw')); break; case 'sparks': f.sparks(x, y, z, 22, 6); f.light(x, y, z, 5, [6, 3.4, 1.2], 0.15); break; case 'chips': f.chips(x, y, z, matNo(e.m), n('dx'), n('dz')); break; case 'boom': f.boom(x, y, z, n('s') || 1); this.g.world.critters.scare(x, z, 90); this.cam.shake = Math.max(this.cam.shake, clamp(1.4 - near / 40, 0, 1)); break; case 'flash': f.flash(x, y, z); break; case 'dust': f.puff(x, y, z, [0.62, 0.57, 0.5], 1.6, 9, 0.4, 0.5, 1.1, 1.4); break;
      case 'break': f.broke(String(e.k2 ?? e.pk ?? 'wall'), matNo(e.m), x, y, z, n('yaw')); break; case 'upgrade': f.upgrade(x, y, z); break; case 'water': f.vattna(x, y, z); break; case 'leaves': f.leaves(x, y, z, 26, 0.6); break; case 'jord': f.jord(x, y, z, n('dx'), n('dz')); if (near < 3) this.cam.shake = Math.max(this.cam.shake, 0.18); break; case 'blood': f.bleed(x, y, z, n('dx'), n('dz')); break; case 'treefall': f.treefall(n('id'), n('yaw')); break; case 'smokebig': f.puff(x, y, z, [0.22, 0.21, 0.2], 2.6, 14, 0.7, 1.4, 1.4, 2.6); break; default: break;
    }
  }

  // ---------- Knappar ----------
  private actions(dt: number): void {
    const i = this.inp, me = this.s.me!, cur = this.ui.cursor(); for (const q of this.pend2) q.t -= dt; while (this.pend2.length && this.pend2[0]!.t <= 0) { const q = this.pend2.shift()!; this.cmd(q.c, ...q.a); } if (this.flyger) { this.flygKnappar(cur); return; } if (i.tap('use') && cur < 2 && !this.ui.act('use')) { if (me.car) this.cmd('exit'); else if (this.s.hint && cur === 0) { this.cmd('use', this.s.hint.k, this.s.hint.id); this.useHeld = this.s.hint.dur > 0; if (!this.useHeld) this.sfx.ui('tick'); } } if (this.useHeld && !i.is('use')) { this.useHeld = false; this.cmd('unuse'); }
    for (const a of ['inv', 'map', 'build', 'emote', 'order', 'chat', 'score'] as const) if (i.tap(a)) this.ui.act(a); if (cur === 2) return; for (let j = 0; j < 6; j++) if (i.tap(('s' + (j + 1)) as 's1')) this.select(j); if (cur) return;
    if (i.wheel) { const d = i.wheel > 0 ? 1 : -1; if (!this.ui.act(d > 0 ? 'wheel+' : 'wheel-')) { let s = this.p.sel; for (let k = 0; k < 6; k++) { s = (s + d + 6) % 6; if (this.s.inv[s]) break; } this.select(s); } }
    if (i.tap('crouch') && !this.set.crouchHold) this.crouch = !this.crouch; if (this.set.crouchHold) this.crouch = i.is('crouch'); if (i.tap('jump') && this.crouch) this.crouch = false; if (i.tap('shoulder')) this.cam.side = -this.cam.side; if (i.tap('lamp')) { this.cmd('lights'); this.sfx.play('switch', undefined, 0.5); } if (i.tap('laser') && !me.car && (this.p.v?.laser || this.p.v?.slackt)) { this.cmd('laser'); this.sfx.play('switch', undefined, 0.5); } if (i.tap('siren') && me.car) this.cmd('siren'); if (i.tap('hands') && !me.car) this.cmd('hands'); if (i.tap('mask')) this.cmd('mask'); if (i.tap('drop') && !me.car && this.p.slot()) this.cmd('drop', this.p.sel, 0); if (i.tap('ping')) { const c = this.cam; this.cmd('ping', c.ax, c.ay, c.az); this.sfx.ui('ping'); } if (i.tap('heal')) this.quickHeal(); if (me.car) for (let j = 0; j < 4; j++) if (i.tap(('s' + (j + 1)) as 's1') && j !== me.seat) this.cmd('seat', j);
    const b = this.build; if (i.tap('rotate') && b.mode) b.rotate(i.is('sprint') ? -1 : 1); if (i.tap('aim')) { if (b.mode === 'wire' || b.mode === 'ror') b.alt(); else if ((b.mode === 'piece' || b.mode === 'hammer') && this.ui.aimStart()) { /* hjulet visas */ } else if (this.set.aimToggle) this.aimT = !this.aimT; } if (!i.is('aim')) this.ui.aimEnd(); if (!me.car && b.mode && !me.act) { if (i.tap('fire')) this.blockFire = b.fire(false); else if (i.is('fire') && b.mode !== 'hammer') b.fire(true); } if (!i.is('fire')) this.blockFire = false;
  }
  /** Knapparna medan man flyger drönaren. Väskan, bygget och gesterna får vänta: händerna är upptagna. */
  private flygKnappar(cur: number): void {
    const i = this.inp, c = this.cam; for (const a of ['map', 'order', 'chat', 'score'] as const) if (i.tap(a)) this.ui.act(a); if (cur) return; if (i.tap('use')) { this.cmd('dron'); this.sfx.ui('tick'); } if (i.tap('lamp')) { this.cmd('lights'); this.sfx.play('switch', undefined, 0.5); } if (i.tap('aim')) { this.varm = !this.varm; this.sfx.ui('slot'); }
    if (i.tap('fire') || i.tap('ping')) { this.cmd('ping', c.ax, c.ay, c.az); this.sfx.ui('ping'); } if (i.wheel) c.zoom = clamp(c.zoom * (i.wheel < 0 ? 1.25 : 0.8), 1, 4);
  }
  /** Byter mellan de egna ögonen och drönarens kamera. */
  private bytOgon(): void {
    const ny = !!this.p.dron; if (ny === this.flyger) return; this.flyger = ny; const c = this.cam, K = this.kropp; c.flyger = ny; c.zoom = 1; if (ny) { K.yaw = this.p.kyaw = c.yaw; K.pitch = c.pitch; c.pitch = -0.3; this.varm = false; this.sig = 1; } else { c.yaw = K.yaw; c.pitch = K.pitch; } this.useHeld = this.aimT = false; c.snap(); this.fade = Math.max(this.fade, 0.75); this.sfx.ui('open');
  }
  select(j: number): void { if (this.s.me?.car && this.s.me.seat === 0) return; if (j === this.p.sel) return; this.p.select(j); this.cmd('sel', j); this.aimT = false; this.sfx.ui('slot'); }
  /** Tar en sak ur ryggsäcken i handen. Är bältet fullt får det man behöver minst lämna plats, och det kommer tillbaka när saken är utställd. */
  hand(i: number): void { const inv = this.s.inv, q = inv[i]; if (!q) return; if (i < 6) { this.select(i); return; } const RANG = ['rock', 'knife', 'bat', 'energy', 'bandage', 'medkit', 'pick', 'axe', 'can', 'wire', 'rortang']; let j = [0, 1, 2, 3, 4, 5].find((k) => !inv[k]) ?? -1; if (j < 0) { for (const k of RANG) if ((j = inv.findIndex((r, n) => n < 6 && !!r && r[0] === k)) >= 0) break; if (j < 0) j = this.p.sel >= 0 ? this.p.sel : 5; } const o = inv[j]; this.lan = o ? { j, k: o[0], ny: q[0], t: 0.5 } : null; this.cmd('mv', 0, i, 0, j, 0); this.p.select(j); this.cmd('sel', j); this.aimT = false; this.sfx.ui('slot'); }
  /** Lägger tillbaka det som fick lämna plats på bältet. */
  private lanat(dt: number): void { const L = this.lan; if (!L || (L.t -= dt) > 0) return; const inv = this.s.inv, q = inv[L.j]; if (q && q[0] === L.ny) return; this.lan = null; if (q) return; const i = inv.findIndex((r, n) => n >= 6 && !!r && r[0] === L.k); if (i >= 0) this.cmd('mv', 0, i, 0, L.j, 0); }
  private lan: { j: number; k: string; ny: string; t: number } | null = null;
  private quickHeal(): void { const inv = this.s.inv, me = this.s.me!; if (me.hp >= 99 || me.act) return; let j = inv.findIndex((q, i) => i < 6 && !!q && (q[0] === 'bandage' || q[0] === 'medkit')); if (j < 0) { const f = inv.findIndex((q, i) => i >= 6 && !!q && (q[0] === 'medkit' || q[0] === 'bandage')); if (f < 0) { this.ui.ev({ e: 'msg', txt: 'Du har inget förband', tone: 'bad' }); return; } let e = inv.findIndex((q, i) => i < 6 && !q); if (e < 0) e = 5; this.cmd('mv', 0, f, 0, e, 0); j = e; } this.healPrev = this.p.sel; this.healT = 0.45; this.p.select(j); this.cmd('sel', j); }

  private make = (): Input => {
    const i = this.inp, me = this.s.me!, cur = this.ui.cursor(), c = this.cam; const mv = cur < 2; let b = 0, mx = 0, mz = 0; if (mv) { mx = (i.is('right') ? 1 : 0) - (i.is('left') ? 1 : 0); mz = (i.is('fwd') ? 1 : 0) - (i.is('back') ? 1 : 0); } if (this.flyger) { if (mv) { if (i.is('jump')) b |= B_JUMP; if (i.is('crouch')) b |= B_CROUCH; if (i.is('sprint')) b |= B_SPRINT; } if (this.varm) b |= B_AIM; const l = Math.hypot(mx, mz) || 1; return { s: 0, mx: l > 1 ? mx / l : mx, mz: l > 1 ? mz / l : mz, yaw: c.yaw, pitch: c.pitch, ay: this.kropp.yaw, ap: -0.2, b: b | B_DRON, rt: Math.round(this.s.rt() * 1000) / 1000 }; }
    const car = !!me.car && me.seat === 0; if (this.drunkT > 0 && mz) mx += Math.sin(this.t * 1.3) * 0.35;
    if (mv && i.is('jump')) b |= B_JUMP; if (this.crouch && !me.car) b |= B_CROUCH; const aim = cur === 0 && !this.build.mode && (this.set.aimToggle ? this.aimT : i.is('aim')); if (aim) b |= B_AIM; const spr = this.set.sprintToggle ? this.spr : i.is('sprint'); if (this.set.sprintToggle) { if (i.is('sprint') && !this.spr) this.spr = true; if (mz <= 0) this.spr = false; } if (mv && spr && mz > 0 && !aim) { b |= B_SPRINT; if (this.crouch && !car) { this.crouch = false; } } if (car && i.is('horn')) b |= B_HORN; void B_WALK;
    if (cur === 0) { if (i.is('fire') && !this.blockFire && !(this.build.mode && this.build.mode !== 'hammer')) b |= B_FIRE; if (i.is('reload') && !this.build.mode) b |= B_RELOAD; } if (this.healT > 0) { if (this.healT < 0.2) b |= B_FIRE; } const l = Math.hypot(mx, mz); if (l > 1 && !car) { mx /= l; mz /= l; }
    return { s: 0, mx, mz, yaw: c.yaw, pitch: c.pitch, ay: wrapAngle(c.aimYaw + wrapAngle(c.yaw - this.yawAim)), ap: clamp(c.aimPitch + c.pitch - this.pitchAim, -1.5, 1.5), b, rt: Math.round(this.s.rt() * 1000) / 1000 };
  };
  private sendI = (i: Input): void => { const r = (n: number) => Math.round(n * 1e4) / 1e4; this.link.send({ t: 'i', i: [[i.s, i.mx, i.mz, r(i.yaw), r(i.pitch), r(i.ay), r(i.ap), i.b, i.rt]] }); };

  // ---------- En bildruta ----------
  frame(dt: number): void {
    if (!this.ready || !this.s.me) return; dt = Math.min(dt, 0.1); this.t += dt; this.frames++; const s = this.s, me = s.me!, i = this.inp, p = this.p, c = this.cam, set = this.set; const cur = this.ui.cursor(), g2 = p.v; this.bytOgon(); const flyg = this.flyger, K = this.kropp;
    if (cur === 0 && !s.paused) { const z = Math.tan((this.g.cam.fov * Math.PI) / 360) / Math.tan((set.fov * Math.PI) / 360); const q = 0.0021 * set.sens * (flyg ? z : p.ads > 0.4 ? z * set.ads : 1); c.look(i.dx * q, i.dy * q * (set.invert ? -1 : 1)); } if (!s.paused) this.actions(dt); this.lanat(dt); if (this.healT > 0) { this.healT -= dt; } else if (this.healPrev >= 0 && !me.act && this.healT > -9) { this.healT -= dt; if (this.healT < -0.6) { const h = this.healPrev; this.healPrev = -1; this.healT = 0; this.p.select(h); this.cmd('sel', h); } }
    if (!s.paused) p.update(dt, this.make, this.sendI); this.carB = p.car ? p.carPos(this.carO) : null; if (!this.carB && me.car) { const r = s.cars.get(me.car); if (r?.info) { const o = this.carO; o.id = r.id; o.k = r.info.k; o.x = r.x; o.y = r.y; o.z = r.z; o.yaw = r.yaw; o.pitch = r.pitch; o.roll = r.roll; o.vx = r.vx; o.vz = r.vz; o.steer = r.steer; } } s.interpolate(dt, p.car ? this.carB : null); if (me.car && !this.carB) { const r = s.cars.get(me.car); if (r?.info) { const o = this.carO; o.x = r.x; o.y = r.y; o.z = r.z; o.yaw = r.yaw; o.pitch = r.pitch; o.roll = r.roll; this.carB = o; } }
    const o = this.own, m = p.mv; const cr = p.pos(O); o.cr = me.car ? 0 : cr; if (this.carB) { o.x = this.carB.x; o.y = this.carB.y; o.z = this.carB.z; } else { o.x = O.x; o.y = O.y; o.z = O.z; } o.vx = m.vx; o.vy = m.vy; o.vz = m.vz; o.yaw = c.yaw; o.pitch = c.pitch; o.ay = p.last.ay; o.ap = p.last.ap; o.gr = m.gr; o.sprint = m.sp; o.swim = m.sw; o.climb = m.mt > 0; const lad = m.lad > 0 && m.lad < LINA && !me.car; o.lina = m.lad >= LINA && !me.car ? m.lad - LINA : -1; /* på stegen betyder huka att man glider ner, så läget nollställs när man tar tag och släpper */ if (lad !== o.lad) this.crouch = false; o.lad = lad; o.k = me.st || (s.actors.get(s.id)?.fl ?? 0) & AF.hands ? '' : p.k; o.m = o.k ? p.m : ''; o.ads = p.ads; o.swing = p.swing; o.swingK = p.swingK; if (flyg) { o.yaw = o.ay = K.yaw; o.pitch = o.ap = -0.28; o.k = 'kontroll'; o.swing = -1; o.sprint = false; if (p.dron) p.dronPos(this.dronP); } o.reload = p.rel > 0 && g2 ? 1 - p.rel / p.relD : -1; o.fire = (p.last.b & B_FIRE) !== 0;
    const T = m.tn && !me.car ? p.gang : null, Ts = T ? T.langs(o.x, o.z) : 0, nere = T && (o.y + 1.75 < T.lucka(Ts) || T.schakt(Ts) > SCHAKT) ? T : null; if (nere !== this.under) this.byt(nere, Ts);
    const eye = flyg ? this.dronP : this.eye(), sp = this.carB ? Math.hypot(this.carB.vx, this.carB.vz) : Math.hypot(m.vx, m.vz); c.baseFov = set.fov; c.update(dt, { x: o.x, y: o.y, z: o.z, eye: 0, cr, ads: p.ads, gun: g2 && !this.build.mode ? g2 : null, car: this.carB, seat: me.seat, carSpeed: sp, st: me.st, sprint: (o.sprint && sp > 4) || (o.lina >= 0 && sp > 5), moving: o.lina >= 0 ? 0 : sp, ex: eye.x, ey: eye.y, ez: eye.z, under: !!nere, dron: flyg ? this.dronP : null }); if (set.shake < 1) c.shake *= set.shake; this.yawAim = c.yaw; this.pitchAim = c.pitch; o.hide = !flyg && (c.scope > 0.5 || (!this.carB && c.near < 0.42)); const egen = this.onCam(this.g.cam); if (egen) o.hide = false; this.fri(egen || flyg || c.scope > 0.5 || !!nere);
    const L = Math.hypot(c.ax - eye.x, c.ay - eye.y, c.az - eye.z) || 1; this.build.update(dt, p.k, p.sel, !flyg && !me.car && me.st === 0 && cur < 2 && !me.act && !o.lad && o.lina < 0 && !m.tn, eye.x, eye.y, eye.z, (c.ax - eye.x) / L, (c.ay - eye.y) / L, (c.az - eye.z) / L);
    this.actors.own = o; this.cars.update(dt, me.car); this.losa.update(dt, me.car || me.st || m.tn ? null : o); this.actors.under = nere; this.actors.varm = flyg && this.varm; this.actors.update(dt, o); this.stralar.update(dt, o, c, this.g.cam.position); if (this.pend.length) { for (const q of this.pend) this.fireFx(q); this.pend.length = 0; } this.doors(dt); this.st.update(dt); for (const q of this.st.ljud) this.sfx.play(q.k, q, q.v, 9); this.things.update(dt); this.dronar.update(dt, flyg ? me.dr?.id ?? 0 : 0); this.dronar.varme(flyg && this.varm); this.animals(); this.amb.update(dt, this.g.cam.position, this.g.hour, this.g.rain); this.amb.skorstenar(this.st.rokar.values(), dt, this.g.cam.position); this.fx.update(dt, this.g.cam.position); this.scene(dt); this.ui.frame(dt); this.hitMark = Math.max(0, this.hitMark - dt * 4); i.end(); if (!this.link.local && (this.pingT -= dt) <= 0) { this.pingT = 2; this.link.send({ t: 'ping', n: performance.now() }); }
  }
  /** Kameran byter mellan världen ovanför och gången under jorden. Man tittar alltid framåt i gången när man kommer ner. */
  private byt(T: Gang | null, s: number): void { if (T && !this.under) { const k = s < T.L / 2 ? 1 : -1; this.cam.yaw = Math.atan2(-T.ux * k, -T.uz * k); this.cam.pitch = -0.06; this.smulT = 3; } this.under = T; this.cam.snap(); this.fade = Math.max(this.fade, 0.62); }
  private smulT = 0; private inne = new Set<number>(); private ritas = new Set<THREE.Object3D>(); private ute: [number[], number[]] = [[0, 0, 0], [0, 0, 0]];
  /** Allt som ska synas nere i gången: den själv, folk och saker i den och skenet från luckorna. */
  private gangen(dt: number): void {
    const T = this.under, g = this.g, R = this.ritas; if (!T) { g.under = null; this.tv.update(dt, null, [false, false], this.ute); return; } const dag = smooth(5, 7.5, g.hour) * (1 - smooth(19, 21.3, g.hour)), on: [boolean, boolean] = [false, false];
    for (const e of [0, 1] as const) { const x = e ? T.bx : T.ax, z = e ? T.bz : T.az, u = this.ute[e]!; let inom = true; for (const d of this.s.deps.values()) if (d.k === 'tunnel' && Math.abs(d.x - x) < 0.05 && Math.abs(d.z - z) < 0.05) { on[e] = d.on; inom = !d.v; } const k = inom ? 0.35 + 0.35 * dag : 1; u[0] = inom ? 0.42 * k : 0.6 * dag + 0.012; u[1] = inom ? 0.31 * k : 0.74 * dag + 0.02; u[2] = inom ? 0.19 * k : 0.98 * dag + 0.045; }
    this.tv.update(dt, T, on, this.ute); this.inne.clear(); R.clear(); R.add(this.tv.group); R.add(this.fx.group); R.add(this.things.group); for (const a of this.s.actors.values()) { const v = this.actors.get(a.id); if (!v?.c || (a.id !== this.s.id && !T.inne(a.x, a.y + 0.3, a.z))) continue; this.inne.add(a.id); R.add(v.c.group); } g.under = R;
    if ((this.smulT -= dt) <= 0) { this.smulT = 2.5 + Math.random() * 6; const s = clamp(T.langs(this.own.x, this.own.z) + (Math.random() - 0.5) * 10, 0.8, T.L - 0.8), [lo, hi] = T.oppen(s), u = (Math.random() - 0.5) * 1.5; if (s > lo && s < hi) this.fx.smula(T.px(s, u), T.golv(s) + 2.1, T.pz(s, u), 5 + Math.floor(Math.random() * 9)); }
  }
  /** Berättar för djuren vilka som är i närheten. */
  private animals(): void {
    const T = this.g.world.critters.threats, p = this.g.cam.position; T.length = 0; if (!this.s.me?.car && this.s.me?.st !== 2 && !this.p.mv.tn) T.push({ x: this.own.x, z: this.own.z, v: Math.hypot(this.own.vx, this.own.vz) * (1 - 0.6 * this.own.cr) }); for (const a of this.s.actors.values()) if (a.id !== this.s.id && a.st !== 2 && a.info?.kind !== 'seller' && Math.abs(a.x - p.x) < 130 && Math.abs(a.z - p.z) < 130) T.push({ x: a.x, z: a.z, v: Math.min(5, Math.hypot(a.vx, a.vz)) });
    for (const d of this.s.dron.values()) if (d.y - this.s.col.height(d.x, d.z) < 9 && Math.abs(d.x - p.x) < 90 && Math.abs(d.z - p.z) < 90) T.push({ x: d.x, z: d.z, v: 5 });
    for (const c of this.s.cars.values()) { const v = Math.hypot(c.vx, c.vz); if (v > 0.8 && Math.abs(c.x - p.x) < 140 && Math.abs(c.z - p.z) < 140) T.push({ x: c.x, z: c.z, v: 3 + Math.min(9, v) }); }
  }
  /** Övervakningskamera eller annan vy i stället för spelarens. */
  onCam: (c: THREE.PerspectiveCamera) => boolean = () => false;
  /** Grenar mellan kameran och spelaren (eller bilen) tonas bort, hela vägen in mot siktet. */
  private fri(av: boolean): void {
    const W = G.uFigP.value, o = this.own, q = this.carB, C = this.g.cam.position; if (av) { W.w = 0; return; } if (q) { W.set(q.x, q.y + 0.9, q.z, 2.4); return; }
    /* halvvägs åt sidan mot siktet */ const rx = Math.cos(this.cam.yaw), rz = -Math.sin(this.cam.yaw), h = ((C.x - o.x) * rx + (C.z - o.z) * rz) / 2; W.set(o.x + rx * h, o.y + 0.95 - 0.3 * o.cr, o.z + rz * h, 1.15);
  }
  eye(): { x: number; y: number; z: number } { const o = this.own, me = this.s.me!; if (this.carB) { const q = seatPos(this.carB, me.seat); q.y += 0.62; return q; } return { x: o.x, y: o.y + eyeH(o.cr, me.st === 1), z: o.z }; }
  /** Spridningen just nu, i radianer. */
  spread(): number { const g = this.p.v; if (!g) return 0; const m = this.p.mv; return gunSpread(g, this.p.ads, Math.hypot(m.vx, m.vz), m.cr, !m.gr && !this.s.me?.car, this.p.spread); }

  private fireFx(q: Shot): void {
    const s = this.s, id = s.id, e = this.eye(), own = s.me!.car, sl: Slag = q.g.tyst ? 1 : q.g.broms ? 2 : 0; this.actors.shoot(id, q.k, this.p.m); if (this.own.hide || !this.actors.muzzle(id, V)) { dirFrom(q.ay, q.ap, D); V.set(e.x + D.x * 0.7 + Math.cos(q.ay) * 0.12, e.y + D.y * 0.7 - 0.14, e.z + D.z * 0.7 - Math.sin(q.ay) * 0.12); } const mx = V.x, my = V.y, mz = V.z; this.shotN++; const g = q.g; const spd = Math.max(0, this.spread() - g.kick); let fx = 0, fy = 0, fz = 0;
    for (let i = 0; i < g.pellets; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spd; dirFrom(q.ay + Math.cos(a) * r, q.ap + Math.sin(a) * r, D); if (!i) { fx = D.x; fy = D.y; fz = D.z; } const h = s.col.raycast(e.x, e.y, e.z, D.x, D.y, D.z, g.r1 * 1.4, F_SHOT, own); let t = h ? h.t : g.r1 * 1.4, m = h ? (h.shape ? MATS.indexOf(h.shape.mat) : h.gang ? 4 : -2) : -1; for (const a2 of s.actors.values()) { if (a2.id === id || a2.st === 2) continue; const k = hitActor(a2, e.x, e.y, e.z, D.x, D.y, D.z, t); if (k >= 0) { t = k; m = 6; } } const td = this.dronar.stral(e.x, e.y, e.z, D.x, D.y, D.z, t); if (td >= 0) { t = td; m = 2; } const X = e.x + D.x * t, Y = e.y + D.y * t, Z = e.z + D.z * t; if (m === -2) { const k = this.ground(X, Z); m = k === 'grass' || k === 'forest' ? 5 : k === 'sand' ? 9 : k === 'dirt' || k === 'gravel' ? 4 : 0; } this.fx.tracer(mx, my, mz, X, Y, Z, q.k, sl); if (m >= 0) this.fx.impact(mx, my, mz, X, Y, Z, m, q.k, m !== 3 && !(h?.shape && h.shape.f & F_GLASS)); }
    this.fx.muzzle(mx, my, mz, fx, fy, fz, q.k, sl); if (q.k !== 'taser') this.g.world.critters.scare(mx, mz, sl === 1 ? 14 : 45); this.fx.ejectShell(mx - fx * 0.35, my, mz - fz * 0.35, -fz, fx, q.k); this.sfx.shot(q.k, mx, my, mz, true, sl);
  }
  private doors(dt: number): void { for (const [i, d] of this.doorA) { d.t = damp(d.t, d.want, 7, dt); if (Math.abs(d.t - d.want) < 0.004) { d.t = d.want; this.doorA.delete(i); } this.g.fix.pose(i, d.t); } }

  /** Ljus, väder, tid och skärmeffekter. */
  private scene(dt: number): void {
    const g = this.g, W = this.s.W, me = this.s.me!, f = g.post.fx; if (this.hourV < 0) { this.hourV = W.hour; g.rain = W.rain; g.wet = W.wet; g.cloud = W.cloud; } let dh = W.hour - this.hourV; if (dh < -12) dh += 24; if (dh > 12) dh -= 24; if (Math.abs(dh) > 1.5) this.hourV = W.hour; else this.hourV += (this.s.paused ? 0 : dt * (24 / 720)) + dh * Math.min(1, dt * 1.5); this.hourV = (this.hourV + 24) % 24; g.hour = this.hourV; g.rain = damp(g.rain, W.rain, 0.6, dt); g.wet = damp(g.wet, W.wet, 0.6, dt); g.cloud = damp(g.cloud, W.cloud, 0.5, dt);
    const l = this.lights; l.length = 0; this.gangen(dt); if (this.under) { this.tv.lights(g.cam.position, l, this.ute); this.actors.lights(l, this.inne); } else { this.actors.lights(l); this.cars.lights(l); this.st.lights(g.cam.position, l); this.things.lights(l); this.dronar.lights(l); } this.fx.lights(l); g.lights = l; this.cam.shake = Math.max(this.cam.shake, this.fx.shake); this.fx.shake = Math.max(0, this.fx.shake - dt * 3);
    this.hurtV = Math.max(0, this.hurtV - dt * 1.5); const low = me.st === 0 && me.hp < 35 ? (1 - me.hp / 35) * (0.32 + 0.1 * Math.sin(this.t * 5)) : 0; f.uHurt.value = Math.max(this.hurtV * 0.8, low); f.uDown.value = damp(f.uDown.value as number, me.st === 1 ? 0.8 : me.st === 2 ? 1 : 0, 4, dt); this.flashV = me.flash > 0 ? Math.max(this.flashV, Math.min(1, me.flash / 1.6)) : Math.max(0, this.flashV - dt * 0.7); f.uFlashbang.value = this.flashV; this.fade = Math.max(0, this.fade - dt * 1.4); f.uFade.value = this.fade; f.uScope.value = this.cam.scope > 0.5 ? 1 : 0; this.drunkT = Math.max(0, this.drunkT - dt); f.uChroma.value = damp(f.uChroma.value as number, me.stun > 0 ? 0.02 : this.drunkT > 0 ? 0.006 + 0.004 * Math.sin(this.t * 2) : 0, 5, dt); f.uVig.value = 0.2 + 0.18 * this.p.ads; if (this.flyger) { this.sig = damp(this.sig, me.dr?.sig ?? 1, 5, dt); f.uVig.value = 0.34; } f.uVarm.value = this.flyger && this.varm ? 1 : 0; f.uBrus.value = this.flyger ? 0.03 + 0.97 * smooth(0.42, 0.06, this.sig) : 0;
    const cp = g.cam.position; /* öronen är kvar i kroppen när man flyger: man hör den som smyger sig på */ const ow = this.own; this.sfx.frame(dt, this.flyger ? { x: ow.x, y: ow.y + 1.6, z: ow.z, yaw: this.kropp.yaw } : { x: cp.x, y: cp.y, z: cp.z, yaw: this.cam.yaw }, this); g.render(dt); if (me.st === 2 && !this.dead) this.dead = true;
  }
  /** Skärmposition för en punkt i världen. z < 0 = bakom kameran. */
  project(x: number, y: number, z: number, o: { x: number; y: number; z: number }): void { V2.set(x, y, z).applyMatrix4(this.g.cam.matrixWorldInverse); const d = -V2.z; V2.applyMatrix4(this.g.cam.projectionMatrix); o.x = V2.x * 0.5 + 0.5; o.y = 0.5 - V2.y * 0.5; o.z = d; }
  dispose(): void {
    this.link.close(); const g = this.g; g.world.grass.cut = null; g.world.grass.refresh(); this.build.dispose(); for (const id of [...this.actors.list.keys()]) this.actors.remove(id); for (const id of [...this.cars.list.keys()]) this.cars.remove(id); this.st.group.removeFromParent(); this.tv.dispose(); g.under = null; G.uHal.value.w = 0; this.things.dispose(); this.losa.dispose(); this.dronar.dispose(); this.stralar.dispose(); this.fx.dispose(); for (const id of this.s.nodes) g.world.setNode(id, true); this.s.doors.forEach((_, i) => g.fix.pose(i, 0)); g.byten.ny(); g.fix.panes.forEach((p) => { p.visible = true; }); g.lights = []; G.uFigP.value.w = 0; const f = g.post.fx; f.uHurt.value = f.uDown.value = f.uFlash.value = f.uScope.value = f.uChroma.value = f.uFade.value = f.uFlashbang.value = f.uVarm.value = f.uBrus.value = 0; this.ready = false;
  }
}
void DEPLOY; void CARS; void fwdX; void fwdZ;
