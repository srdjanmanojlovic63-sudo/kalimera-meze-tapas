/** Alla fordon: modell, strålkastare, blåljus, damm, däckrök och eld. */
import * as THREE from 'three';
import { clamp, fwdX, fwdZ } from '../../shared/math.ts';
import { CARS } from '../../shared/data/cars.ts';
import { groundKindAt, WATER_Y } from '../../shared/world/map.ts';
import { CF } from '../../shared/net/proto.ts';
import { CarMesh, carLights } from '../models/vehicles.ts';
import { FLAME, PUFF, type FX } from '../render/fx.ts';
import type { DynLight, Gfx } from '../render/gfx.ts';
import type { RCar, Sync } from './sync.ts';

export class CarView { m: CarMesh | null = null; d = 0; t = 0; skid = 0; slip = 0; vf = 0; key = ''; dust = 0; tx = 0; tz = 0; constructor(public c: RCar) {} }
const E = new THREE.Euler(0, 0, 0, 'YXZ');
export class Cars {
  list = new Map<number, CarView>(); private t = 0;
  constructor(private g: Gfx, private s: Sync, private fx: FX) {}
  add(c: RCar): void { this.list.set(c.id, new CarView(c)); }
  remove(id: number): void { const v = this.list.get(id); if (!v) return; v.m?.dispose(); this.list.delete(id); }
  get(id: number): CarView | undefined { return this.list.get(id); }
  update(dt: number, own: number): void {
    this.t += dt; const cp = this.g.cam.position; let built = 0;
    for (const v of this.list.values()) {
      const c = v.c, i = c.info; if (!i) continue; v.d = Math.hypot(c.x - cp.x, c.z - cp.z); const key = i.k + i.col; if (v.m && v.key !== key) { v.m.dispose(); v.m = null; } if (!v.m) { if (v.d > 220 || (built && v.d > 25)) continue; built++; v.key = key; v.m = new CarMesh(i.k, i.col, c.id); v.m.group.rotation.order = 'YXZ'; this.g.scene.add(v.m.group); }
      const m = v.m, fx = fwdX(c.yaw), fz = fwdZ(c.yaw), vf = c.vx * fx + c.vz * fz, vs = c.vx * -fz + c.vz * fx; v.vf = vf; v.slip = vs; const eng = (c.fl & CF.engine) !== 0; m.group.position.set(c.x, c.y, c.z); E.set(c.pitch, c.yaw, c.roll); m.group.quaternion.setFromEuler(E); m.group.visible = v.d < 240; const ld = this.g.world.lodDist; m.level(v.d < ld * 0.26 ? 0 : v.d < ld * 0.75 ? 1 : 2);
      m.update(dt, { v: vf, steer: c.steer, yr: -c.yr, lights: (c.fl & CF.lights) !== 0, brake: (c.fl & CF.brake) !== 0 && vf > -0.5, siren: (c.fl & CF.siren) !== 0, burn: c.hp <= 0 ? 1 : c.hp < 40 ? 0.35 : 0, taxi: i.seats.some((q) => q) ? false : true, flat: (c.fl & CF.flat) !== 0, air: (c.fl & CF.air) !== 0, on: eng }); m.group.updateMatrixWorld(true); this.effects(v, dt, own === c.id);
    }
  }
  private effects(v: CarView, dt: number, own: boolean): void {
    const c = v.c, D = CARS[c.info!.k]!, sp = Math.hypot(c.vx, c.vz); if (v.d > 110) return; const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), air = (c.fl & CF.air) !== 0; const at = (l: number, w: number): [number, number] => [c.x + fx * l - fz * w, c.z + fz * l + fx * w]; v.dust -= dt;
    if (sp > 3 && !air && v.dust <= 0) { v.dust = 0.05 + v.d * 0.0012; const k = groundKindAt(this.s.m, c.x, c.z); const hard = k === 'asphalt' || k === 'walk' || k === 'cobble' || k === 'concrete'; const [x, z] = at(-D.hl * 0.62, (Math.random() < 0.5 ? -1 : 1) * D.hw * 0.8);
      if (!hard) { const a = clamp(sp / 22, 0.1, 0.7) * (1 - this.s.W.wet * 0.7), col: [number, number, number] = k === 'grass' || k === 'forest' ? [0.36, 0.34, 0.22] : k === 'sand' ? [0.76, 0.68, 0.5] : [0.56, 0.47, 0.36]; this.fx.p(PUFF, x, c.y + 0.15, z, c.vx * 0.18, 0.6 + Math.random() * 0.6, c.vz * 0.18, 0.9 + Math.random() * 0.8, 0.35, 1.3 + sp * 0.05, col, a * 0.5, { dr: 1.4, vr: Math.random() - 0.5 }); if (Math.random() < 0.3) this.fx.p(6, x, c.y + 0.1, z, c.vx * 0.2 + Math.random() - 0.5, 1.5 + Math.random() * 2, c.vz * 0.2 + Math.random() - 0.5, 0.5, 0.035, 0.03, [0.3, 0.25, 0.17], 1, { g: 9 }); }
      else if (this.s.W.wet > 0.4 && sp > 6) this.fx.p(PUFF, x, c.y + 0.15, z, c.vx * 0.3, 0.7, c.vz * 0.3, 0.5, 0.2, 1.0, [0.75, 0.8, 0.86], 0.16 * this.s.W.wet, { dr: 2 });
      if (hard && Math.abs(v.slip) > 2.6) { for (const w of [-1, 1]) { const [sx, sz] = at(-D.hl * 0.6, w * D.hw * 0.8); this.fx.p(PUFF, sx, c.y + 0.12, sz, c.vx * 0.12, 0.5, c.vz * 0.12, 1.1, 0.3, 1.5, [0.82, 0.82, 0.84], 0.3, { dr: 1.6, vr: Math.random() - 0.5 }); const L = Math.hypot(sx - v.tx, sz - v.tz); if (w > 0) { if (L > 0.5) { if (L < 2.4) this.fx.decal(7, (sx + v.tx) / 2, c.y + 0.004, (sz + v.tz) / 2, 0, 1, 0, 0.2, 0, L * 1.3, Math.atan2(v.tx - sx, v.tz - sz)); v.tx = sx; v.tz = sz; } } } v.skid = 0.2; }
    }
    v.skid = Math.max(0, v.skid - dt); v.t -= dt; if (v.t <= 0) { v.t = 0.09; if (c.y < WATER_Y - 0.2) { if (sp > 1) this.fx.splash(c.x, WATER_Y, c.z, 0.8); } else if ((c.fl & CF.burn) !== 0) { const [x, z] = at(D.hl * 0.68, 0); for (let i = 0; i < 2; i++) this.fx.p(FLAME, x + (Math.random() - 0.5) * 0.9, c.y + D.h * 0.62, z + (Math.random() - 0.5) * 0.7, 0, 1.4, 0, 0.6, 0.5, 1.1, [1.3, 1, 0.8], 1, { em: 1 }); this.fx.p(PUFF, x, c.y + D.h, z, 0.3, 2.2, 0.2, 2.6, 0.5, 2.6, [0.08, 0.075, 0.07], 0.7, { vr: 0.4 }); } else if (c.hp < 45 && c.hp > 0) { const [x, z] = at(D.hl * 0.72, 0); this.fx.p(PUFF, x, c.y + D.h * 0.6, z, c.vx * 0.3, 1.3, c.vz * 0.3, 1.5, 0.25, 1.2, c.hp < 25 ? [0.2, 0.19, 0.18] : [0.75, 0.75, 0.76], 0.35, { vr: 0.5 }); } else if (c.hp <= 0) { if (Math.random() < 0.35) this.fx.p(PUFF, c.x, c.y + D.h * 0.7, c.z, 0.2, 1.5, 0.1, 3, 0.4, 2, [0.13, 0.125, 0.12], 0.45, { vr: 0.3 }); } else if ((c.fl & CF.engine) !== 0 && sp < 7 && Math.random() < 0.3) { const [x, z] = at(-D.hl - 0.05, D.hw * 0.5); this.fx.p(PUFF, x, c.y + 0.3, z, -fx * 0.6, 0.25, -fz * 0.6, 0.9, 0.06, 0.36, [0.7, 0.7, 0.72], 0.18, { dr: 1.5 }); } }
    void own;
  }
  lights(out: DynLight[]): void {
    for (const v of this.list.values()) { const c = v.c; if (!v.m || v.d > 130 || !c.info) continue; const D = CARS[c.info.k]!, fx = fwdX(c.yaw), fz = fwdZ(c.yaw);
      if (c.fl & CF.lights && c.hp > 0) { const L = carLights(c.info.k).head; const y = c.y + (L[0]?.[1] ?? 0.7), p = Math.sin(c.pitch) - 0.075; out.push({ x: c.x + fx * (D.hl + 0.15), y, z: c.z + fz * (D.hl + 0.15), r: 34, c: [5.4, 4.9, 3.9], dir: [fx, p, fz], cos: 0.86, pri: v.d < 30 ? 1.2 : 0.4 }); if (c.fl & CF.brake || v.d < 26) out.push({ x: c.x - fx * (D.hl + 0.3), y: c.y + 0.8, z: c.z - fz * (D.hl + 0.3), r: 4.5, c: c.fl & CF.brake ? [2.4, 0.12, 0.06] : [0.8, 0.04, 0.02] }); }
      if (c.fl & CF.siren) { const f = this.t * 2.1, ph = f - Math.floor(f), a = ph < 0.1 || (ph > 0.18 && ph < 0.28) ? 1 : 0, q = (ph + 0.5) % 1, b = q < 0.1 || (q > 0.18 && q < 0.28) ? 1 : 0; const k = a || b; if (k) { const w = a ? -0.55 : 0.55; out.push({ x: c.x - fz * w, y: c.y + D.h + 0.45, z: c.z + fx * w, r: 24, c: [0.5, 1.9, 9], pri: 2 }); } }
      if (c.fl & CF.burn) out.push({ x: c.x + fx * D.hl * 0.6, y: c.y + D.h + 0.4, z: c.z + fz * D.hl * 0.6, r: 12, c: [6 + Math.sin(this.t * 17) * 1.4, 2.6, 0.7], pri: 1 }); }
  }
}
