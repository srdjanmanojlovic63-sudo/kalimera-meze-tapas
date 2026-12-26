/** Alla gestalter i världen som riktiga figurer: byggs när de kommer nära, animeras oftare ju närmare de är. */
import * as THREE from 'three';
import { clamp, damp, dampAngle, wrapAngle } from '../../shared/math.ts';
import { CARS } from '../../shared/data/cars.ts';
import { GUNS, MELEE } from '../../shared/data/items.ts';
import { ihop, isar, likaDelar, vapen } from '../../shared/data/delar.ts';
import { EMOTES, PRATAR, SITTER } from '../../shared/data/emotes.ts';
import { AF } from '../../shared/net/proto.ts';
import { BYTE_T } from '../../shared/sim/klad.ts';
import type { Shape } from '../../shared/world/collide.ts';
import type { Gang } from '../../shared/world/gang.ts';
import { LIN_V, narLina, narStege } from '../../shared/sim/move.ts';
import { linY, type Lina } from '../../shared/world/takmatt.ts';
import { linvagn } from '../render/props_tak.ts';
import { Geo } from '../render/geo.ts';
import type { Look } from '../../shared/data/look.ts';
import { atelje } from '../char/atelje.ts';
import { Character, type Bar } from '../char/character.ts';
import type { FigOpt } from '../char/bygg.ts';
import { ElkMesh } from '../models/loot.ts';
import type { DynLight, Gfx } from '../render/gfx.ts';
import type { Cars } from './cars.ts';
import type { RActor, Sync } from './sync.ts';

/** Det vi själva vet om vår egen figur innan servern hunnit svara. */
export interface OwnState { x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; pitch: number; ay: number; ap: number; cr: number; gr: boolean; sprint: boolean; swim: boolean; climb: boolean; lad: boolean; /** linans plats i listan när man åker, annars −1 */ lina: number; k: string; /** delarna på vapnet */ m: string; ads: number; swing: number; swingK: string; reload: number; hide: boolean; fire: boolean }
export class ActorView {
  c: Character | null = null; elk: ElkMesh | null = null; /** trissan man hänger i */ vagn: THREE.Mesh | null = null; acc = 0; ready = 0; ads = 0; climb = 0; draw = 0; thrT = -1; k = ''; fl = -1; seat = -1; vis = false; d = 0; n = 0; steer = 0; fade = 0; lastY = 0; vy = 0; foot = 0; look = 0; /** senaste stegpinnen */ pin = 0; /** beställd hos ateljén */ vantar = false; /** sekunder kvar av rörelsen när masken åker på eller av */ mt = 0; /** hur länge man har hållit på att byta om */ bt = 0; /** räknas upp för varje nytt klädbyte */ ver = 0; /** nya kläder som sys i förväg */ redo: { key: string; p: Promise<Character> } | null = null; /** lampan som lyser just nu: linsen och åt vilket håll */ lj: { x: number; y: number; z: number; dx: number; dy: number; dz: number; stark: boolean } | null = null; /** 0 = vapnet hänger, 1 = det pekar dit man siktar */ rikt = 0;
  constructor(public a: RActor) {}
}
const V = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), SC = new THREE.Vector3(), SPH = new THREE.Sphere(new THREE.Vector3(), 1.7), FR = new THREE.Frustum(); const FLIP = new THREE.Matrix4().makeRotationY(Math.PI);
/** Vad flaggorna säger att figuren har på sig utanpå kläderna. */
const bar = (fl: number): Bar => ({ mask: !!(fl & AF.mask), vest: fl & AF.vest2 ? 2 : fl & AF.vest ? 1 : 0, bag: !!(fl & AF.bag) });
/** Ryms den nya figuren i den gamlas rörelser? Bara kroppen räknas, inte kläderna. */
const sammaKropp = (a: Look, b: Look): boolean => a.sex === b.sex && a.h === b.h && a.w === b.w && a.m === b.m && a.hip === b.hip && a.sho === b.sho;
const MASK_T = 0.62;
const WORK = new Set(['open', 'pick', 'drill', 'pc', 'hgrab', 'hpick', 'hdrill', 'van', 'call', 'load', 'armory', 'harvest', 'feed', 'clone', 'seize', 'leta', 'sow', 'fuel', 'soda', 'desk', 'job', 'cut', 'carpick', 'shop', 'trade', 'klipp', 'laga']); const KNEEL = new Set(['revive', 'cuff', 'strip']);

export class Actors {
  list = new Map<number, ActorView>(); private queue: ActorView[] = []; private t = 0; onStep: (v: ActorView, run: boolean) => void = () => {}; /** en fot på nästa stegpinne */ onPinne: (x: number, y: number, z: number, own: boolean, metal: boolean) => void = () => {}; budget = 1;
  constructor(private g: Gfx, private s: Sync, private cars: Cars) {}
  add(a: RActor): void { this.list.set(a.id, new ActorView(a)); }
  remove(id: number): void { const v = this.list.get(id); if (!v) return; this.list.delete(id); this.drop(v); }
  /** Trissan följer vajern rakt ovanför den som hänger i den. */
  private vagnG: THREE.BufferGeometry | null = null;
  private vagn(v: ActorView, l: Lina | null, x: number, z: number): void {
    if (!l) { if (v.vagn) { v.vagn.removeFromParent(); v.vagn = null; } return; } if (!v.vagn) { if (!this.vagnG) { const g = new Geo(); linvagn(g); this.vagnG = g.build(); } v.vagn = new THREE.Mesh(this.vagnG, this.g.world.mat.world); v.vagn.userData.depth = this.g.world.mat.depth; this.g.scene.add(v.vagn); }
    const s = clamp((x - l.ax) * l.ux + (z - l.az) * l.uz, 0.4, l.L - 0.4), lut = Math.atan2(linY(l, s - 0.2) - linY(l, s + 0.2), 0.4); if (v.c) v.c.pose.linL = lut; v.vagn.position.set(l.ax + l.ux * s, linY(l, s), l.az + l.uz * s); v.vagn.rotation.set(lut, Math.atan2(l.ux, l.uz), 0, 'YXZ');
  }
  /** Underlaget runt den figur som just nu animeras: fötterna ställer sig på det. */
  private mx = 0; private my = 0; private mz = 0;
  private mark = (dx: number, dz: number, o: [number, number, number]): void => {
    const c = this.s.col, x = this.mx + dx, z = this.mz + dz, g = c.ground(x, z, 0.04, this.my + 0.45), f = g.s; o[0] = g.y - this.my; o[1] = o[2] = 0;
    if (!f) { const e = 0.15; o[1] = (c.height(x + e, z) - c.height(x - e, z)) / (2 * e); o[2] = (c.height(x, z + e) - c.height(x, z - e)) / (2 * e); } else if (f.slope && Math.abs((x - f.x) * f.s + (z - f.z) * f.c) < f.hz) { const k = f.slope / f.hz; o[1] = k * f.s; o[2] = k * f.c; }
  };
  private drop(v: ActorView): void { this.kasta(v); this.vagn(v, null, 0, 0); if (v.c) { v.c.group.removeFromParent(); v.c.dispose(); v.c = null; } if (v.elk) { v.elk.group.removeFromParent(); v.elk = null; } }
  /** Ställer ut en älg direkt, eller ger måtten på figuren som ska sys. */
  private opt(v: ActorView): FigOpt | null { const a = v.a, w = this.g.world.mat, i = a.info; if (i.kind === 'elk') { v.elk = new ElkMesh(w.world, w.depth); this.g.scene.add(v.elk.group); return null; } const pl = i.kind === 'pl'; return { cop: pl && i.team === 2 || i.kind === 'desk', q: a.id === this.s.id ? 1 : pl ? 0.8 : 0.42, atlas: pl ? 1024 : 512 }; }
  private ut(v: ActorView, c: Character): void { v.c = c; v.fl = -1; v.k = '\u0000'; c.pose.yaw = v.a.yaw; this.g.scene.add(c.group); }
  private build(v: ActorView): void { const o = this.opt(v), w = this.g.world.mat; if (o) this.ut(v, new Character(v.a.info.look, { world: w.world, depth: w.depth }, o, bar(v.a.fl))); }
  /** Beställer figuren hos ateljén. Den ställs ut när den är klar, om någon fortfarande står där. */
  private async be(v: ActorView): Promise<void> { const o = this.opt(v), w = this.g.world.mat, n = v.ver; if (!o) return; v.vantar = true; const c = await Character.skapa(v.a.info.look, { world: w.world, depth: w.depth }, o, bar(v.a.fl), v.a.info.kind === 'pl'); v.vantar = false; if (this.list.get(v.a.id) === v && !v.c) { this.ut(v, c); if (n !== v.ver) this.look(v.a.id); } else c.dispose(); }
  // ---------- Nya kläder ----------
  private sy(v: ActorView, L: Look): Promise<Character> { const o = this.opt(v)!, w = this.g.world.mat, m = { world: w.world, depth: w.depth }, g = bar(v.a.fl); return this.tradar ? Character.skapa(L, m, o, g, v.a.info.kind === 'pl') : Promise.resolve(new Character(L, m, o, g)); }
  private kasta(v: ActorView): void { const r = v.redo; v.redo = null; if (r) void r.p.then((c) => c.dispose()); }
  /** Syr de nya kläderna redan när man valt dem, så att bytet sker på sekunden. */
  forbered(id: number, L: Look): void { const v = this.list.get(id), key = JSON.stringify(L); if (!v?.c || v.redo?.key === key) return; this.kasta(v); v.redo = { key, p: this.sy(v, L) }; }
  /** Samma person i andra kläder. Den gamla figuren står kvar tills den nya är klar, och rörelsen fortsätter där den var. */
  look(id: number): void {
    const v = this.list.get(id); if (!v) return; const n = ++v.ver; if (!v.c) return; const key = JSON.stringify(v.a.info.look); if (v.redo && v.redo.key !== key) this.kasta(v); const p = v.redo?.p ?? this.sy(v, v.a.info.look); v.redo = null;
    void p.then((c) => { const g = v.c; if (this.list.get(id) !== v || v.ver !== n || !g) { c.dispose(); return; } const P = c.pose = g.pose, d = P.dt; if (sammaKropp(g.L, c.L)) { c.rig = g.rig; c.rig.b = c.fig.b; } c.hold(v.k); c.gear(bar(v.a.fl)); P.dt = 0; c.animate(); P.dt = d; c.group.position.copy(g.group.position); c.group.quaternion.copy(g.group.quaternion); c.group.visible = g.group.visible; this.g.scene.add(c.group); c.group.updateMatrixWorld(true); v.c = c; g.group.removeFromParent(); g.dispose(); this.onByt(v); });
  }
  onByt: (v: ActorView) => void = () => {};
  /** Bygger allt i närheten på en gång (under laddskärmen). */
  async warm(cam: THREE.Vector3, r: number, tick: (n: number, of: number) => Promise<void>): Promise<void> { const l = [...this.list.values()].filter((v) => !v.c && !v.elk && Math.hypot(v.a.x - cam.x, v.a.z - cam.z) < r).sort((p, q) => +(q.a.id === this.s.id) - +(p.a.id === this.s.id)); let i = 0; if (this.tradar) await Promise.all(l.map((v) => this.be(v).then(() => tick(++i, l.length)))); else for (const v of l) { this.build(v); await tick(++i, l.length); } }
  /** Syr ateljén? Testskript som kör bild för bild syr på plats i stället, så att ingen saknas på bilden. */
  private get tradar(): boolean { return atelje.pa && !this.direkt; } direkt = false;
  get(id: number): ActorView | undefined { return this.list.get(id); }
  shoot(id: number, gun: string, m?: string): void { const v = this.list.get(id); if (!v) return; v.ready = 2.6; const g = vapen(gun, m); v.c?.rig.shoot(g ? clamp(g.kick * 22, 0.4, 1.9) : 1); }

  update(dt: number, own: OwnState | null): void {
    this.t += dt; const cam = this.g.cam, cp = cam.position; FR.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, M2.copy(cam.matrixWorld).invert())); this.queue.length = 0; const me = this.s.actors.get(this.s.id);
    for (const v of this.list.values()) {
      const a = v.a, o = own && a.id === this.s.id ? own : null; const x = o ? o.x : a.x, y = o ? o.y : a.y, z = o ? o.z : a.z; v.d = Math.hypot(x - cp.x, y - cp.y, z - cp.z); const pl = a.info.kind === 'pl';
      if (!v.c && !v.elk) { if (!v.vantar && v.d < (pl ? 190 : 115)) this.queue.push(v); continue; } if (!pl && v.d > 210) { this.drop(v); continue; } v.acc += dt; v.n++;
      const dy = y - v.lastY; v.vy = damp(v.vy, dt > 0 ? clamp(dy / dt, -30, 30) : 0, 20, dt); v.lastY = y; SPH.center.set(x, y + 1, z); v.vis = v.d < 190 && (v.d < 4 || FR.intersectsSphere(SPH));
      if (v.elk) { const g = v.elk.group; g.visible = v.vis; g.position.set(x, y, z); g.rotation.y = a.yaw + Math.PI; if (v.vis) v.elk.update(v.acc, Math.hypot(a.vx, a.vz), a.st === 2); v.acc = 0; continue; }
      this.one(v, dt, o, x, y, z, me);
    }
    if (this.queue.length) { this.queue.sort((p, q) => p.d - q.d); const bg = this.tradar; for (const v of this.queue.slice(0, bg ? Math.max(0, atelje.plats - atelje.ute) : this.budget)) if (bg) void this.be(v); else this.build(v); }
  }

  /** Stegen i ett tunnelschakt. Den finns inte bland husets stegar, så den räknas ur gången, eller ur luckan när man ser det uppifrån. */
  private schakt(x: number, y: number, z: number): { s: Pick<Shape, 'y0' | 'y1' | 's' | 'c' | 'mat'> } | null {
    if (this.under) for (const g of this.s.col.gangar) { const s = g.langs(x, z), k = s < g.L / 2 ? 0 : g.L; if (g.schakt(s) > 0.9 || Math.abs(g.sida(x, z)) > 0.9 || y < g.golv(k) - 0.4 || y > g.lucka(s) + 0.4) continue; const e = k ? 1 : -1; return { s: { y0: g.golv(k), y1: g.lucka(s), s: g.ux * e, c: g.uz * e, mat: 'wood' } }; }
    for (const d of this.s.deps.values()) if (d.k === 'tunnel' && Math.abs(d.x - x) < 0.8 && Math.abs(d.z - z) < 0.8 && y > d.y - 3.2 && y < d.y + 0.3) return { s: { y0: d.y - 2.7, y1: d.y, s: -Math.sin(d.yaw), c: -Math.cos(d.yaw), mat: 'wood' } }; return null;
  }

  private one(v: ActorView, dt: number, o: OwnState | null, x: number, y: number, z: number, me: RActor | undefined): void {
    const a = v.a, c = v.c!, P = c.pose, fl = a.fl, k = o ? o.k : a.k; const pl = a.info.kind === 'pl';
    if (fl !== v.fl) { const m = v.fl >= 0 && !a.car && !a.st && !!((fl ^ v.fl) & AF.mask); v.fl = fl; if (m && a.act !== 'klad') v.mt = MASK_T; else { v.mt = 0; c.gear(bar(fl)); } } if (v.mt > 0) { const q = v.mt; v.mt = Math.max(0, q - dt); if (q > MASK_T / 2 && v.mt <= MASK_T / 2) c.gear(bar(fl)); } /* masken byts när händerna är halvvägs */ P.mask = v.mt > 0 ? (fl & AF.mask ? 1 : -1) * (1 - v.mt / MASK_T) : 0; v.bt = a.act === 'klad' ? Math.min(BYTE_T, v.bt + dt) : 0; P.byt = v.bt > 0 ? Math.max(0.001, v.bt / BYTE_T) : 0;
    const lin = a.st || a.car ? null : o ? this.s.col.linor[o.lina] ?? null : fl & AF.lina ? narLina(this.s.col, x, y, z) : null; if (lin || v.vagn) this.vagn(v, lin, x, z); const sits = a.em === SITTER, st = (o ? o.lad : !!(fl & AF.stege)) && !a.st ? narStege(this.s.col, x, y, z, 1.7) ?? this.schakt(x, y, z) : null; const kk = a.st || sits || st || lin ? '' : a.act === 'dron' ? 'kontroll' : k; const kd = ihop(kk, o ? o.m : a.m); if (kd !== v.k) { /* nya delar på samma vapen: bara ett kort ryck */ const [f, fm] = isar(v.k); v.draw = f === kk ? (likaDelar(fm, isar(kd)[1]) ? v.draw : Math.max(v.draw, 0.4)) : GUNS[kk] ? 1 : 0.6; v.k = kd; } c.hold(kd, !!(fl & AF.lamp)); v.draw = Math.max(0, v.draw - dt * (GUNS[kk] ? 1 / Math.max(0.2, GUNS[kk]!.draw) : 4)); v.ready = Math.max(0, v.ready - dt); /* med tänd laser eller vapenlampa hålls vapnet uppe */ if (c.tand) v.ready = Math.max(v.ready, 0.1); const aim = o ? o.ads > 0.05 : !!(fl & AF.aim); if (aim || (o ? o.fire : !!(fl & AF.fire))) v.ready = 1.6; v.ads = o ? o.ads : damp(v.ads, aim && !!GUNS[kk] ? 1 : 0, 12, dt); const cl = o ? o.climb : !!(fl & AF.climb); v.climb = cl ? Math.min(1, v.climb + dt * 2.6) : 0; if (a.thr >= 0) { a.thr += dt / 0.8; if (a.thr >= 1) a.thr = -1; } if (a.swing >= 0) { a.swing += dt / ((MELEE[a.swingK] ?? MELEE['']!).rate * 0.95); if (a.swing >= 1) a.swing = -1; } if (a.reload >= 0) { a.reload += dt / a.relD; if (a.reload >= 1 || (!o && a.reload > 0.3 && !(fl & AF.rel))) a.reload = -1; }
    const car = a.car ? this.cars.get(a.car) : undefined; c.group.visible = v.vis && !(o && o.hide); if (!v.vis && v.d > 8) { c.group.position.set(x, y, z); if (v.acc > 0.5) v.acc = 0.5; return; } const every = o || v.d < 26 ? 1 : v.d < 55 ? 2 : v.d < 95 ? 4 : 7; const go = (v.n + a.id) % every === 0; c.level(!o && v.d > this.g.world.lodDist * 0.26 ? 1 : 0);
    if (car && car.m) { // sitter i bil
      const D = CARS[car.c.info!.k]!, s = D.seats[a.seat] ?? D.seats[0]!; if (go) { P.dt = v.acc; v.acc = 0; P.seat = D.two ? (a.seat === 0 ? 3 : 4) : a.seat === 0 ? 1 : 2; P.recl = car.c.info!.k === 'sport' ? 0.26 : 0; P.yaw = 0; P.pitch = 0; P.vx = P.vy = P.vz = 0; P.gr = true; P.cr = 0; P.sprint = P.swim = false; P.climb = 0; P.stege = P.lina = -1; v.steer = damp(v.steer, car.c.steer * 1.9, 14, P.dt); P.steer = v.steer; P.st = a.st === 2 ? 2 : 0; P.hands = !!(fl & AF.hands); P.stun = !!(fl & AF.stun); P.emote = ''; P.act = ''; P.swing = -1; P.reload = a.reload; P.draw = v.draw; P.thr = -1; const ly = wrapAngle((o ? o.ay : a.ay) - car.c.yaw); P.lookX = clamp(ly, -1.1, 1.1); P.lookY = clamp(o ? o.ap : a.ap, -0.5, 0.5); P.ready = a.seat > 0 && v.ready > 0; P.ads = 0; c.animate(); }
      car.m.inner.updateWorldMatrix(true, false); M.copy(car.m.inner.matrixWorld).multiply(M2.makeTranslation(s[0], s[1], s[2])).multiply(FLIP); M.decompose(c.group.position, c.group.quaternion, SC); v.seat = a.car; c.group.updateMatrixWorld(true); this.mat(v, a); return;
    }
    if (v.seat >= 0) { v.seat = -1; c.group.rotation.set(0, c.group.rotation.y, 0); }
    c.group.position.set(x, y, z); if (!go) return; const D = (P.dt = Math.min(v.acc, 0.3)); v.acc = 0; const vx = o ? o.vx : a.vx, vz = o ? o.vz : a.vz, sp = Math.hypot(vx, vz); P.seat = 0; P.recl = 0; P.steer = 0; P.vx = vx; P.vz = vz; P.vy = o ? o.vy : v.vy; const gun = !!GUNS[kk]; const facing = pl && !sits ? (gun || v.ready > 0 ? (o ? o.ay : a.ay) : o ? o.yaw : a.yaw) : a.yaw; P.yaw = facing; P.pitch = sits ? 0 : pl || a.info.kind === 'guard' ? (o ? (gun ? o.ap : o.pitch * 0.7) : a.ap) : 0; P.gr = o ? o.gr : !(fl & AF.air); P.cr = sits ? 0 : o ? o.cr : a.cr; P.sprint = o ? o.sprint : !!(fl & AF.sprint) || (!pl && sp > 4); P.swim = o ? o.swim : !!(fl & AF.swim); P.climb = v.climb;
    P.ads = v.ads; P.ready = (gun || !!MELEE[kk] || kk === '') && v.ready > 0; P.swing = o ? o.swing : a.swing; P.swingK = o ? o.swingK : a.swingK; P.reload = o ? o.reload : a.reload; P.draw = v.draw; P.thr = a.thr; P.st = a.st === 1 ? 1 : a.st === 2 ? 2 : 0; P.stun = !!(fl & AF.stun); P.hands = !!(fl & AF.hands); P.cuffs = false; P.act = a.act === 'klad' || a.act === 'dron' ? '' : a.act === 'heal' ? 'heal' : KNEEL.has(a.act) ? 'kneel' : a.act && (WORK.has(a.act) || pl) ? 'work' : ''; P.emote = a.em === SITTER ? 'bank' : a.em ? EMOTES[a.em]?.[0] ?? '' : '';
    // Civila tittar på dig och pratar när du är nära
    if (st) { /* vänd mot stegen, vart man än tittar */ const n = Math.floor((y - st.s.y0) / 0.3 + 0.5); if (n !== v.pin) { v.pin = n; if (v.d < 30) this.onPinne(x, y, z, !!o, st.s.mat !== 'wood'); } P.yaw = Math.atan2(-st.s.s, -st.s.c); P.gr = true; P.stege = Math.max(0, y - st.s.y0); P.stegH = st.s.y1 - st.s.y0; P.vx = P.vz = 0; } else P.stege = -1; if (lin) { P.yaw = Math.atan2(-lin.ux, -lin.uz); P.gr = true; P.sprint = false; P.lina = clamp(sp / LIN_V, 0, 1); P.vx = P.vz = 0; } else P.lina = -1; P.lookX = P.lookY = 0; if (st || lin) { P.lookX = clamp(wrapAngle((o ? o.ay : a.ay) - P.yaw), -1.2, 1.2); P.pitch = clamp(o ? o.pitch : a.ap, -0.7, 0.8); } if (pl && sits) { P.lookX = clamp(wrapAngle((o ? o.ay : a.ay) - a.yaw), -1.2, 1.2); P.lookY = clamp(o ? o.ap : a.ap, -0.5, 0.5); } P.talk = false; P.phone = false; if (!pl && me && a.st === 0) { const mx = o ? 0 : (this.own?.x ?? me.x) - x, mz = o ? 0 : (this.own?.z ?? me.z) - z, d = Math.hypot(mx, mz); if (d < 6 && d > 0.3 && sp < 2) { const ly = wrapAngle(Math.atan2(-mx, -mz) - a.yaw); v.look = damp(v.look, Math.abs(ly) < 1.5 ? clamp(ly, -1, 1) : 0, 5, D); } else v.look = damp(v.look, 0, 3, D); P.lookX = v.look; if (d < 3.4 && a.info.kind !== 'ped' && a.info.kind !== 'dancer') P.talk = Math.sin(this.t * 0.9 + a.id) > -0.2; if (a.info.kind === 'ped' && a.id % 6 === 1 && sp < 1.8 && a.mood === 0 && a.em !== PRATAR) P.phone = true; if (a.em === PRATAR || (a.em === SITTER && a.id % 3)) P.talk = Math.sin(this.t * 0.7 + (a.id & 1) * Math.PI) > (a.em === PRATAR ? 0.05 : 0.6); /* den ena pratar medan den andra lyssnar */ }
    P.mark = v.d < 42 && P.gr && !this.under ? this.mark : null; this.mx = x; this.my = y; this.mz = z;
    const ph0 = c.rig.stepPhase; c.animate(); c.group.updateMatrixWorld(true); if (P.gr && !P.st && sp > 0.8 && v.d < 38) { const q0 = Math.floor(ph0 * 2), q1 = Math.floor(c.rig.stepPhase * 2); if (q0 !== q1) this.onStep(v, sp > 3.2); } this.mat(v, a);
  }
  own: OwnState | null = null; /** gången kameran är nere i */ under: Gang | null = null; /** drönarens värmebild är på: alla lyser */ varm = false;
  private mat(v: ActorView, a: RActor): void { const u = v.c!.fig.mat.uniforms; u.uHit!.value = a.hit; v.fade = damp(v.fade, a.fl & AF.safe && a.st === 0 ? 0.32 + 0.12 * Math.sin(this.t * 7) : 0, 8, 0.03); u.uGhost!.value = v.fade < 0.02 ? 0 : v.fade; u.uWetK!.value = this.s.W.wet * 0.8; u.uHet!.value = this.varm ? (a.st === 2 ? 0.42 : 1) : 0; }

  /** Ficklampor och vapenlampor. Var de sitter räknas ut i stralar.ts. */
  lights(out: DynLight[], bara?: Set<number> | null): void { for (const v of this.list.values()) { const q = v.lj; if (!q || v.d > 90 || (bara && !bara.has(v.a.id))) continue; const o = v.a.id === this.s.id; out.push({ x: q.x, y: q.y, z: q.z, r: q.stark ? 48 : 26, lang: q.stark, c: q.stark ? [4.3, 4.1, 3.7] : [3.4, 3.2, 2.7], dir: [q.dx, q.dy, q.dz], cos: q.stark ? 0.922 : 0.9, pri: o ? 3 : q.stark ? 2 : 1 }); } }
  /** Mynningen på någons vapen, eller en rimlig punkt om figuren inte finns. */
  muzzle(id: number, o: THREE.Vector3): boolean { const v = this.list.get(id); if (!v?.c || !v.vis || !v.c.held) return false; v.c.muzzle(o); return Number.isFinite(o.x) && o.distanceTo(V.set(v.c.group.position.x, v.c.group.position.y + 1, v.c.group.position.z)) < 3; }
}
export { dampAngle };
