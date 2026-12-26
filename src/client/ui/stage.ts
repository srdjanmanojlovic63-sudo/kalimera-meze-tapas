/** Scenen bakom menyn och karaktärsskaparen: en blöt kväll utanför Klubb Midnatt. */
import * as THREE from 'three';
import { clamp, damp, wrapAngle } from '../../shared/math.ts';
import { START_LOOK, randomLook, type Look } from '../../shared/data/look.ts';
import { Character, type CharMats } from '../char/character.ts';
import { CarMesh, carLights } from '../models/vehicles.ts';
import type { DynLight, Gfx } from '../render/gfx.ts';

export type Shot = 'menu' | 'play' | 'page' | 'body' | 'face' | 'side' | 'torso' | 'back' | 'arms' | 'legs' | 'feet' | 'hands';
/** Höjd (andel av kroppen), synlig höjd i meter, plats i bild i sidled och höjdled, figurens vridning */
const SH: Record<Shot, [number, number, number, number, number]> = {
  menu: [0.575, 2.34, 0.38, 0.0, -0.30], play: [0.55, 2.5, 0.56, 0, -0.34], page: [0.60, 2.3, 0.66, 0, -0.4], body: [0.515, 2.16, 0.20, 0.0, -0.20], face: [0.925, 0.50, 0.20, 0, -0.26], side: [0.925, 0.56, 0.20, 0, 0.95], torso: [0.735, 0.98, 0.20, 0, -0.15], back: [0.735, 1.0, 0.20, 0, Math.PI], arms: [0.66, 1.0, 0.20, 0, 1.15], legs: [0.27, 1.2, 0.20, 0, -0.35], feet: [0.055, 0.5, 0.20, -0.1, -0.8], hands: [0.47, 0.5, 0.20, 0, 0.9],
};
export interface View { cop?: boolean; mask?: boolean; bare?: boolean; nohat?: boolean; vest?: 0 | 1 | 2; bag?: boolean; hold?: string }
const POS = new THREE.Vector3(-5.35, 0, 151.4), V = new THREE.Vector3(), F = new THREE.Vector3(), R = new THREE.Vector3(), T = new THREE.Vector3();
interface Guest { C: Character; x: number; z: number; yaw: number; em: string; t: number }

export class Stage {
  on = false; shot: Shot = 'menu'; day = false; private C: Character | null = null; private look: Look = structuredClone(START_LOOK); private view: View = {}; private key = ''; private built = ''; private bygger = false; private lov: Promise<void>[] = []; private bt = 0; private quick = false; private t = 0; private turn = 0; private turnV = 0; private zoom = 0; private cp = new THREE.Vector3(); private ct = new THREE.Vector3(); private fov = 30; private init = false; private cars = new Map<string, CarMesh>(); private drive: CarMesh[] = []; private dz = 260; private di = 0; private guests: Guest[] = []; private em = ''; private emT = 6; private car = ''; private hourV = 22.6;
  constructor(private g: Gfx, private mats: CharMats) {}

  enter(): void {
    if (this.on) return; this.on = true; this.g.meny(true); this.init = false; const s = this.g.scene; if (this.C) s.add(this.C.group);
    if (!this.lov.length) { const G2: [number, number, number, string, number, boolean][] = [[-8.75, 156.55, -Math.PI / 2, 'cross', 31, false], [-8.3, 159.2, Math.PI / 2 + 0.5, '', 77, false], [-8.35, 160.4, -0.2, '', 142, false], [-8.1, 161.3, 0.3, 'wave', 58, false]]; for (const [x, z, yaw, em, seed] of G2) { const L = randomLook(seed); if (em === 'cross') Object.assign(L, { sex: 0, w: 0.5, m: 0.9, sho: 0.9, h: 0.7, hair: 0, hc: 0, beard: 4, top: 1, topC: 0, jack: 8, jackC: 0, leg: 3, legC: 0, shoe: 4, shoeC: 0, hat: 0, glass: 1, tat: [] }); this.lov.push(Character.skapa(L, this.mats, { q: 0.45, atlas: 512 }).then((C) => { C.group.position.set(x, 0.14, z); C.pose.yaw = yaw; this.guests.push({ C, x, z, yaw, em, t: Math.random() * 9 }); if (this.on) this.g.scene.add(C.group); })); } }
    for (const q of this.guests) s.add(q.C.group); for (const c of this.cars.values()) s.add(c.group); for (const c of this.drive) s.add(c.group);
  }
  leave(): void { if (!this.on) return; this.on = false; this.g.meny(false); this.C?.group.removeFromParent(); for (const q of this.guests) q.C.group.removeFromParent(); for (const c of [...this.cars.values(), ...this.drive]) c.group.removeFromParent(); this.g.lights = []; this.g.post.dof.r = 0; }

  /** Visar ett utseende. quick = grövre figur medan ett reglage dras. */
  set(look: Look, view: View = {}, quick = false): void { this.look = look; this.view = view; this.quick = quick; this.key = JSON.stringify([look, view.cop, view.bare, view.nohat]); this.gear(); }
  private gear(): void { const v = this.view; this.C?.gear({ mask: v.mask, vest: v.vest ?? 0, bag: v.bag }); this.C?.hold(v.hold ?? ''); }
  /** Allt som syns från början är sytt. */
  async klar(): Promise<void> { await Promise.all([...this.lov, this.built ? null : this.build()]); }
  /** Syr figuren på nytt i bakgrunden. Den gamla syns tills den nya är klar. */
  private async build(): Promise<void> {
    const nyckel = this.key + (this.quick ? 'q' : ''), v = this.view, L = structuredClone(this.look); if (v.bare) { L.top = 0; L.jack = 0; L.leg = 4; L.glove = 0; L.uni = 4; } if (v.nohat) { L.hat = 0; L.uhat = 0; }
    this.bygger = true; let C: Character; try { C = await Character.skapa(L, this.mats, { cop: v.cop && !v.bare, q: this.quick ? 0.55 : 1, atlas: this.quick ? 512 : 1024 }, { mask: v.mask, vest: v.vest ?? 0, bag: v.bag }, !this.quick); } catch (e) { console.error('figur', e); this.built = nyckel; return; } finally { this.bygger = false; }
    const o = this.C; C.pose.yaw = o ? o.pose.yaw : this.yaw(); C.pose.emote = o?.pose.emote ?? ''; C.pose.dt = 1 / 30; this.C = C; this.gear(); for (let i = 0; i < 14; i++) C.animate(); C.group.position.copy(POS); if (this.on) this.g.scene.add(C.group); if (o) { o.group.removeFromParent(); o.dispose(); } this.built = nyckel; this.bt = this.t;
  }
  rotate(dx: number): void { this.turn -= dx * 0.0085; this.turnV = clamp(-dx * 0.25, -6, 6); }
  wheel(d: number): void { this.zoom = clamp(this.zoom - d * 0.12, -0.35, 0.55); }
  to(s: Shot, keep = false): void { if (this.shot !== s) { this.zoom = 0; if (!keep) { this.turn = wrapAngle(this.turn); this.turn = 0; } } this.shot = s; }
  /** Vrider åt ett håll: −1 visar vänster sida, 1 höger. */
  face(a: number): void { this.turn = 0; const b = SH[this.shot][4]; if (a) this.turn = this.shot === 'back' ? 0 : -b + Math.abs(b) * a; }
  play(e: string): void { this.em = e; this.emT = 3; }
  private yaw(): number { return 0.1 + SH[this.shot][4] + this.turn; }
  private carOf(k: string): CarMesh { let c = this.cars.get(k); if (!c) { c = new CarMesh(k, k === 'sport' ? 0x15171c : 0xffffff, 4); this.cars.set(k, c); if (this.on) this.g.scene.add(c.group); } return c; }

  frame(dt: number): void {
    const g = this.g; this.t += dt; const want = this.key + (this.quick ? 'q' : ''); if (this.built !== want && !this.bygger && (!this.quick || this.t - this.bt > 0.05)) void this.build(); if (!this.C) return; const cr = SH[this.shot], menu = this.shot === 'menu' || this.shot === 'play' || this.shot === 'page';
    this.hourV = this.day ? 13 : 22.6; g.hour = this.hourV; g.rain = this.day ? 0 : 0.22; g.wet = this.day ? 0 : 1; g.cloud = this.day ? 0.3 : 0.65;
    // Figuren
    this.turn += this.turnV * dt; this.turnV = damp(this.turnV, 0, 5, dt); const C = this.C!; const P = C.pose; P.dt = dt; const y = this.yaw(); P.yaw += clamp(wrapAngle(y - P.yaw), -dt * 9, dt * 9); this.emT -= dt; if (this.emT <= 0) { if (this.em) { this.em = ''; this.emT = 7 + Math.random() * 6; } else if (menu) { const A = this.view.cop ? ['cross', 'salute', 'cross'] : ['cross', 'flex', 'cross']; this.em = A[Math.floor(Math.random() * A.length)]!; this.emT = this.em === 'cross' ? 9 : 2.6; } else this.emT = 1; } P.emote = this.em && (menu || this.emT < 3.1) ? this.em : menu ? (this.view.cop ? (this.view.vest ? 'vest' : '') : this.look.leg === 6 ? '' : 'cool') : ''; const cp = this.g.cam.position, mot = menu && this.init ? clamp(wrapAngle(Math.atan2(POS.x - cp.x, POS.z - cp.z) - P.yaw), -0.75, 0.75) : 0; P.lookX = Math.sin(this.t * 0.31) * (menu ? 0.10 : 0.18) + mot * 0.85; P.lookY = Math.sin(this.t * 0.23) * 0.05 + (menu ? 0.11 : 0); /* i menyn möter figuren kamerans blick */ C.animate(); C.group.position.copy(POS); C.group.updateMatrixWorld(true);
    for (const q of this.guests) { q.t += dt; q.C.pose.dt = dt; q.C.pose.yaw = q.yaw; q.C.pose.talk = !q.em && Math.sin(q.t * 0.7 + q.x * 9) > 0; q.C.pose.emote = q.em === 'cross' ? 'cross' : Math.sin(q.t * 0.4 + q.z) > 0.93 ? 'laugh' : ''; q.C.animate(); }
    // Bilarna
    const cop = !!this.view.cop, ck = cop ? 'police' : 'sport'; this.car = ck; for (const [k, c] of this.cars) c.group.visible = k === ck && menu; const M = this.carOf(ck); M.group.visible = menu; M.group.position.set(-1.9, 0, 156.6); M.group.rotation.y = 0.62; M.update(dt, { v: 0, steer: 0.28, yr: 0, lights: true, brake: false, siren: cop, on: true });
    if (!this.drive.length) for (const [k, c] of [['taxi', 0xf2b51d], ['wagon', 0x1f3b63], ['van', 0xe8e4d8]] as const) { const m = new CarMesh(k, c, 7); this.drive.push(m); if (this.on) g.scene.add(m.group); } this.dz -= dt * 13; if (this.dz < 118) { this.dz = 330 + Math.random() * 60; this.di = (this.di + 1) % this.drive.length; } this.drive.forEach((m, i) => { m.group.visible = i === this.di && this.dz < 238; if (m.group.visible) { m.group.position.set(2.1, 0, this.dz); m.group.rotation.y = 0; m.update(dt, { v: 13, steer: 0, yr: 0, lights: true, brake: false, siren: false, on: true }); } });
    this.lights(cop, menu, dt); this.camera(dt, cr);
  }
  private lights(cop: boolean, menu: boolean, _dt: number): void {
    const o: DynLight[] = [], cam = this.g.cam; F.subVectors(POS, cam.position).setY(0).normalize(); R.set(-F.z, 0, F.x); const at = (f: number, r: number, y: number, rad: number, c: [number, number, number], aim = false) => { const l: DynLight = { x: POS.x + F.x * f + R.x * r, y, z: POS.z + F.z * f + R.z * r, r: rad, c, pri: 3 }; if (aim) { const d = V.set(POS.x - l.x, 1.2 - y, POS.z - l.z).normalize(); l.dir = [d.x, d.y, d.z]; l.cos = 0.35; } o.push(l); }; // aim: kantljus som bara träffar figuren, inte folket bakom
    this.C!.fig.mat.uniforms.uLampK!.value = menu && !this.day ? 0.25 : 1; // skyltens sken får inte släta ut ansiktet: strålkastarna formar det
    if (!this.day) { if (menu) { at(-1.1, -2.2, 2.7, 6.5, [4.6, 3.7, 2.9]); at(-1.7, 1.5, 1.35, 4.5, [0.42, 0.30, 0.52]); at(1.15, 1.25, 1.95, 4.2, [5.2, 0.8, 3.2], true); at(1.2, -1.25, 2.0, 4.2, cop ? [0.5, 1.9, 6.4] : [0.5, 2.6, 4.8], true); } else { at(-1.7, -1.7, 2.45, 6.5, [1.45, 1.26, 1.08]); at(-1.6, 1.3, 1.2, 4.5, [0.3, 0.27, 0.3]); at(1.15, 1.25, 1.95, 4.2, [3.4, 0.5, 2.1], true); at(1.2, -1.25, 2.0, 4.2, cop ? [0.4, 1.3, 4.6] : [0.3, 1.7, 3.2], true); } }
    else if (!menu) { at(-1.9, -1.4, 2.2, 8.5, [2.5, 2.4, 2.2]); at(-1.8, 1.5, 1.5, 7.5, [1.25, 1.3, 1.4]); } // solen står bakom figuren, så fyll på framifrån
    if (menu) { const [a, b] = this.cars.get(this.car)?.blink() ?? [0, 0]; if (cop && (a || b)) o.push({ x: -1.9 + (a ? -0.5 : 0.5), y: 2, z: 156.6, r: 22, c: [0.5, 1.9, 9], pri: 3 }); if (!this.day) { const M = this.cars.get(this.car); if (M) for (const [hx, hy, hz] of carLights(this.car).head) { V.set(hx, hy, hz).applyMatrix4(M.group.matrixWorld); o.push({ x: V.x, y: V.y, z: V.z, r: 16, c: [2.6, 2.4, 1.9], dir: [-Math.sin(0.62), -0.09, -Math.cos(0.62)], cos: 0.88, pri: 2 }); } } }
    if (!this.day && this.dz < 238) o.push({ x: 2.1, y: 0.7, z: this.dz - 2.4, r: 34, c: [5, 4.6, 3.7], dir: [0, -0.07, -1], cos: 0.86, pri: 1.5 }); this.g.lights = o;
  }
  private camera(dt: number, [cy, vis, nx, ny]: [number, number, number, number, number]): void {
    const g = this.g, cam = g.cam, menu = this.shot === 'menu' || this.shot === 'play' || this.shot === 'page', fov = menu ? 34 : 24, C = this.C!, H = C.fig.b.scale * 1.84, asp = cam.aspect; if (cy > 0.9) { C.headPos(T); T.y += 0.06; T.x = POS.x + (T.x - POS.x) * 0.5; T.z = POS.z + (T.z - POS.z) * 0.5; } else T.set(POS.x, H * cy, POS.z); const v = vis * (1 - this.zoom), d = v / 2 / Math.tan((fov * Math.PI) / 360); const nx2 = asp > 1.5 ? nx : nx * 0.8;
    const yw = Math.PI - 0.12 + Math.sin(this.t * 0.11) * 0.012, el = menu ? 0.012 : 0.03; F.set(-Math.sin(yw) * Math.cos(el), -Math.sin(el), -Math.cos(yw) * Math.cos(el)); R.set(-F.z, 0, F.x).normalize(); V.copy(T).addScaledVector(F, -d).addScaledVector(R, -nx2 * (v / 2) * asp); V.y -= ny * v * 0.5; V.y = Math.max(0.18, V.y); T.copy(V).addScaledVector(F, d); T.y += 0;
    if (!this.init) { this.init = true; this.cp.copy(V); this.ct.copy(T); this.fov = fov; } const k = 5.2; for (const a of ['x', 'y', 'z'] as const) { this.cp[a] = damp(this.cp[a], V[a], k, dt); this.ct[a] = damp(this.ct[a], T[a], k, dt); } this.fov = damp(this.fov, fov, k, dt); const D = g.post.dof; D.focus = this.cp.distanceTo(V.set(POS.x, this.cp.y, POS.z)); D.range = menu ? 0.7 : 0.45; D.r = g.quality === 'low' ? 0 : damp(D.r, menu ? 0.007 : cy > 0.7 && vis < 1.3 ? 0.021 : 0.013, 5, dt); cam.position.copy(this.cp); cam.up.set(0, 1, 0); cam.lookAt(this.ct); if (Math.abs(cam.fov - this.fov) > 0.01 || cam.near !== 0.08) { cam.fov = this.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true);
  }
}
