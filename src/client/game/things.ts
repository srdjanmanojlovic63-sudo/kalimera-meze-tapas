/** Lösa saker i världen: lådor och väskor, skrothögar, granater i luften och transporterna. */
import * as THREE from 'three';
import { clamp, damp } from '../../shared/math.ts';
import { itemMesh, hasModel } from '../models/items.ts';
import { lootGeo, propGeo, scrapGeo, transportGeo, PROP } from '../models/loot.ts';
import { DROP, PUFF, RING, type FX } from '../render/fx.ts';
import { Geo } from '../render/geo.ts';
import { Instancer } from '../render/instanser.ts';
import { larmOppet } from '../render/props_takliv.ts';
import type { DynLight, Gfx } from '../render/gfx.ts';
import type { ContInfo, EcoInfo } from '../../shared/net/proto.ts';
import { nyaLarm } from '../../shared/sim/larm.ts';
import { Transports, transportSpot, type TPos } from '../../shared/sim/transport.ts';
import { WATER_Y } from '../../shared/world/map.ts';
import type { Sync } from './sync.ts';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
interface Tr { mesh: THREE.Mesh | null; prop?: THREE.Mesh; st: 'gone' | 'in' | 'here' | 'out'; t: number; p: TPos; spin: number; wake: number }
export class Things {
  inst: Instancer; group = new THREE.Group(); private thrown = new Map<number, { m: THREE.Mesh; x: number; y: number; z: number; tx: number; ty: number; tz: number; seen: number; k: string }>(); private tr: Tr[]; private solid: Transports; private lar: { shell: number; x: number; y: number; z: number; yaw: number; on: boolean; t: number }[]; private t = 0; private tick = 0; onHorn: (k: string, p: TPos) => void = () => {};
  constructor(private g: Gfx, private s: Sync, private fx: FX) {
    this.inst = new Instancer(g.world.mat.depth); this.group.add(this.inst.group); g.scene.add(this.group); s.m.scraps.forEach((q) => this.scrap(q.id, true)); this.solid = new Transports(s.m, s.col); this.lar = nyaLarm(s.m).map((q) => ({ shell: q.shell, x: q.x, y: q.y, z: q.z, yaw: q.yaw, on: false, t: 0.4 })); this.tr = s.m.extracts.map((q) => ({ mesh: null, st: 'gone', t: 0, p: transportSpot(s.m, q), spin: 0, wake: 0 }));
  }
  scrap(id: number, on: boolean): void { const q = this.s.m.scraps.find((x) => x.id === id); if (!q) return; if (!on) { this.inst.del('k' + id); return; } M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E.set(0, q.r, 0)), S1); this.inst.set('k' + id, 'scrap' + (id % 2), () => scrapGeo(id % 2), this.g.world.mat.world, M); }
  cont(c: ContInfo | null, id: number): void {
    if (!c || c.k === 'dep' || c.k === 'trunk') { this.inst.del('c' + id); return; } const k = c.k === 'loot' ? c.lk ?? 'crate' : c.k === 'stash' ? 'stash' : c.k === 'evid' || c.ev ? 'evid' : 'bag'; const full = c.k === 'loot' ? c.full : true; M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E.set(0, c.yaw, 0)), S1); this.inst.set('c' + id, k + full, () => lootGeo(k, full), this.g.world.mat.world, M, C.setRGB(1, 1, 1));
  }
  /** Transporternas läge utifrån det servern berättar. */
  eco(e: EcoInfo): void {
    /* klippta larmskåp på taken */ for (const p of this.lar) { const on = e.larm.some((q) => q.shell === p.shell); if (on === p.on) continue; p.on = on; if (!on) { this.inst.del('L' + p.shell); continue; } M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.yaw, 0)), S1); this.inst.set('L' + p.shell, 'larmoppet', () => { const g = new Geo(); larmOppet(g); return g.build(); }, this.g.world.mat.world, M); }
    e.ext.forEach((x, i) => { const t = this.tr[i]!; const at = x.t; if (x.st === 'called' && at <= 13 && t.st === 'gone') { t.st = 'in'; t.t = 0; } else if (x.st === 'here' && t.st !== 'here') { if (t.st === 'gone') t.t = 0; t.st = 'here'; t.t = 0; } else if (x.st !== 'here' && t.st === 'here') { t.st = 'out'; t.t = 0; } this.solid.set(i, x.st === 'here'); });
  }
  /** Det sprakar om de avklippta kablarna då och då. */
  private gnistor(dt: number): void { const c = this.g.cam.position; for (const p of this.lar) { if (!p.on || (p.t -= dt) > 0) continue; p.t = 0.5 + Math.random() * 2.6; if (Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) > 60) continue; const n = Math.sin(p.yaw), k = Math.cos(p.yaw), x = p.x + n * 0.36 + k * 0.12, y = p.y + 0.74, z = p.z + k * 0.36 - n * 0.12; this.fx.sparks(x, y, z, 4 + Math.floor(Math.random() * 7), 2.2, n, 0.3, k, [5, 4.4, 2.6], 0.6); this.fx.light(x, y, z, 5, [2.6, 2.8, 3.6], 0.09); } }
  private transports(dt: number): void {
    const cp = this.g.cam.position; this.tr.forEach((t, i) => {
      const q = this.s.m.extracts[i]!; if (t.st === 'gone') { if (t.mesh) t.mesh.visible = false; return; } if (!t.mesh) { t.mesh = new THREE.Mesh(transportGeo(q.kind), this.g.world.mat.world); t.mesh.userData.depth = this.g.world.mat.depth; t.mesh.rotation.order = 'YXZ'; if (q.kind === 'plane') { t.prop = new THREE.Mesh(propGeo(), this.g.world.mat.world); t.prop.userData.depth = this.g.world.mat.depth; t.prop.position.set(...PROP); t.mesh.add(t.prop); } this.g.scene.add(t.mesh); } const m = t.mesh, p = t.p; m.visible = true; t.t += dt; const IN = 13, OUT = 13; let x = p.x, y = p.y, z = p.z, yaw = p.yaw, pit = 0, rol = 0, sp = 0; const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      if (t.st === 'out' && t.t > OUT) { t.st = 'gone'; m.visible = false; return; }
      if (q.kind === 'train') { const D = 216; if (t.st === 'in') { const k = clamp(t.t / IN, 0, 1), e = 1 - (1 - k) ** 2; x += fx * (e - 1) * D; z += fz * (e - 1) * D; sp = (1 - k) * 30; } else if (t.st === 'out') { const k = clamp(t.t / OUT, 0, 1); x += fx * k * k * 330; z += fz * k * k * 330; sp = k * 40; } y += sp > 1 ? Math.sin(this.t * 21) * 0.012 : 0; if (Math.abs(x) > 288) m.visible = false; }
      else if (q.kind === 'boat') { const bob = Math.sin(this.t * 1.3) * 0.05, b2 = Math.sin(this.t * 0.9 + 1) * 0.02; y += bob; rol = b2; if (t.st === 'in') { const k = clamp(t.t / IN, 0, 1), e = 1 - (1 - k) ** 2.2; z = p.z + (1 - e) * 135; x = p.x + (1 - e) * 26 + Math.sin(k * 3.14) * 5; const turn = clamp((k - 0.72) / 0.28, 0, 1); yaw = Math.PI * (1 + 0.06 * (1 - k)) + turn * turn * (3 - 2 * turn) * Math.PI; sp = (1 - k) * 17; pit = -0.10 * clamp(sp / 10, 0, 1); rol += Math.sin(turn * 3.14) * 0.16; } else if (t.st === 'out') { const k = clamp(t.t / OUT, 0, 1); z = p.z + k * k * 150; x = p.x + k * k * 20; yaw = 0.1 * k; sp = k * 22; pit = -0.11 * clamp(sp / 9, 0, 1); } if (sp > 1.5) { t.wake -= dt; if (t.wake <= 0) { t.wake = 0.05; const bx = x - Math.sin(yaw) * 4.6, bz = z - Math.cos(yaw) * 4.6; this.fx.p(RING, bx, WATER_Y + 0.05, bz, 0, 0, 0, 2.2, 1.2, 5 + sp * 0.2, [0.85, 0.93, 0.96], 0.25); this.fx.p(PUFF, bx, WATER_Y + 0.3, bz, (Math.random() - 0.5) * 2, 1.6, (Math.random() - 0.5) * 2, 0.7, 0.4, 1.8, [0.9, 0.95, 1], 0.4, { dr: 2, g: 3 }); for (let j = 0; j < 3; j++) this.fx.p(DROP, bx, WATER_Y + 0.2, bz, (Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5, 0.7, 0.07, 0.04, [0.9, 0.96, 1], 0.8, { g: 10 }); } } }
      else { if (t.st === 'in') { const k = clamp(t.t / IN, 0, 1); const e = 1 - (1 - k) ** 1.7, d = (1 - e) * 330; x -= fx * d; z -= fz * d; const h = Math.max(0, d - 32); y += h * 0.17; pit = h > 0 ? 0.05 : -0.0; rol = h > 6 ? Math.sin(this.t * 0.8) * 0.05 : 0; sp = 40 * (1 - k); } else if (t.st === 'out') { const k = clamp(t.t / OUT, 0, 1), d = k * k * 330; x += fx * d; z += fz * d; const h = Math.max(0, d - 34); y += h * 0.22; pit = -clamp(h * 0.03, 0, 0.22); sp = 45 * k; } if (y < p.y + 0.4 && sp > 4 && Math.random() < 0.5) this.fx.p(PUFF, x - fx * 2, p.y + 0.2, z - fz * 2, (Math.random() - 0.5) * 2, 0.7, (Math.random() - 0.5) * 2, 1.4, 0.5, 2.4, [0.6, 0.54, 0.44], 0.35, { dr: 1.5 }); }
      m.position.set(x, y, z); m.rotation.set(pit, yaw, rol); void cp; t.spin = sp; if (t.prop) t.prop.rotation.z -= dt * (9 + Math.min(20, sp * 1.4)); /* propellern går på tomgång medan planet väntar */
    });
  }
  /** Var en transport är just nu (för ljud och karta). */
  where(i: number): { x: number; y: number; z: number; sp: number; on: boolean } { const t = this.tr[i]!; const p = t.mesh && t.st !== 'gone' ? t.mesh.position : t.p; return { x: p.x, y: p.y, z: p.z, sp: t.spin, on: t.st !== 'gone' }; }
  lights(out: DynLight[]): void { this.tr.forEach((t, i) => { if (t.st === 'gone' || !t.mesh?.visible) return; const k = this.s.m.extracts[i]!.kind, p = t.mesh.position, a = t.mesh.rotation.y, fx = Math.sin(a), fz = Math.cos(a); const f = k === 'train' ? 27.3 : k === 'boat' ? 4.9 : 3.2; out.push({ x: p.x + fx * f, y: p.y + (k === 'train' ? 1.6 : 1.2), z: p.z + fz * f, r: 46, c: [7, 6.4, 5.2], dir: [fx, -0.08, fz], cos: 0.88, pri: 1 }); if (k !== 'train') out.push({ x: p.x, y: p.y + (k === 'boat' ? 2 : 3), z: p.z, r: 9, c: k === 'boat' ? [1.6, 1.5, 1.2] : [Math.sin(this.t * 6) > 0.6 ? 3 : 0.2, 0.2, 0.2] }); else for (const o of [7, -6.5]) out.push({ x: p.x + fx * o + fz * 2.6, y: p.y + 3.2, z: p.z + fz * o + fx * 2.6, r: 8, c: [2.6, 2.0, 1.2] }); }); }

  dispose(): void { this.group.removeFromParent(); for (const q of this.thrown.values()) q.m.removeFromParent(); for (const t of this.tr) t.mesh?.removeFromParent(); }
  update(dt: number): void {
    this.t += dt; this.tick++; for (const [id, k, x, y, z] of this.s.thrown) { let q = this.thrown.get(id); if (!q) { const m = new THREE.Mesh(itemMesh(hasModel(k) ? k : 'flash'), this.g.world.mat.world); m.userData.depth = this.g.world.mat.depth; m.scale.setScalar(1.15); this.g.scene.add(m); q = { m, x, y, z, tx: x, ty: y, tz: z, seen: 0, k }; this.thrown.set(id, q); } q.tx = x; q.ty = y; q.tz = z; q.seen = this.tick; }
    for (const [id, q] of this.thrown) { if (q.seen !== this.tick) { q.m.removeFromParent(); this.thrown.delete(id); continue; } const d = Math.hypot(q.tx - q.x, q.ty - q.y, q.tz - q.z); q.x = damp(q.x, q.tx, 28, dt); q.y = damp(q.y, q.ty, 28, dt); q.z = damp(q.z, q.tz, 28, dt); q.m.position.set(q.x, q.y + 0.05, q.z); if (d > 0.02) { q.m.rotation.x += dt * 11; q.m.rotation.z += dt * 7; } if (q.k === 'molotov' && Math.random() < 0.5) this.fx.p(7, q.x, q.y + 0.2, q.z, 0, 0.7, 0, 0.25, 0.14, 0.3, [1.2, 1, 0.8], 1, { em: 1 }); if (q.k === 'charge' && Math.sin(this.t * 14) > 0.6) this.fx.p(8, q.x, q.y + 0.12, q.z, 0, 0, 0, 0.05, 0.4, 0.4, [7, 0.4, 0.2], 1, { em: 1 }); }
    this.transports(dt); this.gnistor(dt); this.inst.flush();
  }
}
