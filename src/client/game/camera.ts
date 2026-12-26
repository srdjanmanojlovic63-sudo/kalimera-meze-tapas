/** Kameran: över axeln till fots, bakom bilen i bil, genom siktet med studsare. Räknar också ut var man faktiskt siktar. */
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp, wrapAngle } from '../../shared/math.ts';
import { CARS } from '../../shared/data/cars.ts';
import type { GunDef } from '../../shared/data/items.ts';
import { F_GLASS, F_SHOT, F_SIGHT, type CollisionWorld, type Shape } from '../../shared/world/collide.ts';
import { OWN_ROCK, OWN_TREE } from '../../shared/world/solid.ts';
import { bodyH } from '../../shared/sim/move.ts';
import type { CarBody } from '../../shared/sim/drive.ts';
import type { RActor, Sync } from './sync.ts';

export interface CamIn { x: number; y: number; z: number; eye: number; cr: number; ads: number; gun: GunDef | null; k: string; car: CarBody | null; seat: number; carSpeed: number; st: number; sprint: boolean; moving: number; ex: number; ey: number; ez: number; /** nere i en tunnel */ under?: boolean; /** genom drönarens kamera, som sitter här */ dron?: { x: number; y: number; z: number } | null }
const noTree = (s: Shape) => !(s.own >= OWN_TREE && s.own < OWN_ROCK);
const noGlass = (s: Shape) => !(s.f & F_GLASS);
export class GameCam {
  yaw = 0; pitch = 0; side = 1; private sideS = 1; private dist = 2.6; private fov = 66; private idle = 9; private shY = 0; private shP = 0; shake = 0; private t = 0; private px = 0; private py = 0; private pz = 0; private first = true; baseFov = 66; private crS = 0; private bob = 0; private iBil = 0; private inT = 0; scope = 0; near = 0; /** 0–1: nere i en tunnel ligger kameran lägre och mer mitt i gången */ private trang = 0;
  /** Vad vi siktar på */ ax = 0; ay = 0; az = 0; aimYaw = 0; aimPitch = 0; hitActor = 0; hitDist = 200; /** hörn i vägen mellan pipan och målet */ blocked = false; bx = 0; by = 0; bz = 0; fwd = new THREE.Vector3(); private rec = 0; private recY = 0; /** drönarens kamera: tittar längre ner men inte rakt upp, och kan zooma */ flyger = false; zoom = 1; private zoomS = 1;
  constructor(private cam: THREE.PerspectiveCamera, private col: CollisionWorld, private s: Sync) {}
  look(dx: number, dy: number): void { if (dx || dy) this.idle = 0; this.yaw = wrapAngle(this.yaw - dx); this.pitch = this.flyger ? clamp(this.pitch - dy, -1.5, 0.7) : clamp(this.pitch - dy, -1.35, 1.35); }
  /** Rekyl: knuffar upp siktet, delar av den kommer tillbaka av sig själv. */
  kick(v: number, h: number): void { this.pitch = clamp(this.pitch + v, -1.35, 1.35); this.yaw = wrapAngle(this.yaw + h); this.rec += v * 0.62; this.recY += h * 0.5; this.shake = Math.max(this.shake, Math.min(0.5, v * 5)); }
  snap(): void { this.first = true; }

  update(dt: number, i: CamIn): void {
    this.t += dt; this.idle += dt; const c = this.cam; if (this.rec > 0) { const r = Math.min(this.rec, (0.02 + this.rec * 5) * dt); this.rec -= r; this.pitch -= r; } if (this.recY) { const r = this.recY * Math.min(1, dt * 5); this.recY -= r; this.yaw = wrapAngle(this.yaw - r); }
    this.sideS = damp(this.sideS, this.side, 9, dt); this.crS = damp(this.crS, i.cr, 12, dt); this.trang = this.first ? +!!i.under : damp(this.trang, +!!i.under, 8, dt); this.shake = Math.max(0, this.shake - dt * 2.4); const scoped = i.k === 'hunter' && i.ads > 0.82 && !i.car; this.scope = damp(this.scope, scoped ? 1 : 0, 18, dt); if (scoped) this.scope = Math.max(this.scope, 0.9);
    const drv = i.car && i.seat === 0; if (drv && this.idle > 0.9 && i.carSpeed > 2) { const back = false; void back; this.yaw = dampAngle(this.yaw, i.car!.yaw, clamp(i.carSpeed * 0.16, 0.4, 3.2), dt); this.pitch = damp(this.pitch, -0.13, 1.6, dt); }
    if (i.car && this.iBil !== i.car.id) this.inT = 0.9; this.iBil = i.car?.id ?? 0; /* kameran lägger sig bakom bilen när man har satt sig, om man inte rör musen */
    if (i.car && this.inT > 0) { this.inT -= dt; if (this.idle < 0.12 && this.inT < 0.6) this.inT = 0; else { this.yaw = dampAngle(this.yaw, i.car.yaw, 7, dt); this.pitch = damp(this.pitch, -0.15, 7, dt); } }
    const sx = Math.sin(this.t * 41) * this.shake * this.shake * 0.05, sy = Math.sin(this.t * 53 + 1) * this.shake * this.shake * 0.05; const yaw = this.yaw + sx, pitch = clamp(this.pitch + sy, i.dron ? -1.52 : -1.45, 1.45); const cp = Math.cos(pitch), fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp, rx = Math.cos(yaw), rz = -Math.sin(yaw); this.fwd.set(fx, fy, fz);
    let X = 0, Y = 0, Z = 0, own = 0; let fov = this.baseFov; const r = 0.17;
    if (i.dron) { /* genom linsen under nosen */ X = i.dron.x + fx * 0.05; Y = i.dron.y - 0.07; Z = i.dron.z + fz * 0.05; this.zoomS = this.first ? this.zoom : damp(this.zoomS, this.zoom, 12, dt); fov = (Math.atan(Math.tan(0.66) / this.zoomS) * 360) / Math.PI; this.dist = 1; } else if (i.car) { // bakom bilen
      const D = CARS[i.car.k]!; own = i.car.id; const px = i.car.x, py = i.car.y + D.h * 0.78 + 0.35, pz = i.car.z; const want = i.seat > 0 && i.ads > 0.2 ? D.hl * 0.9 + 1.2 : D.hl * 2 + 2.5 + clamp(i.carSpeed * 0.03, 0, 1.3); const h = this.col.raycast(px, py, pz, -fx, -fy, -fz, want + 0.3, F_SIGHT, own, noTree); const lim = h ? Math.max(1.2, h.t - 0.3) : want; this.dist = lim < this.dist ? damp(this.dist, lim, 30, dt) : damp(this.dist, lim, 5, dt); if (this.first) this.dist = lim; X = px - fx * this.dist; Y = py - fy * this.dist + 0.25; Z = pz - fz * this.dist; fov += clamp(i.carSpeed * 0.42, 0, 16) - (i.seat > 0 ? i.ads * 14 : 0);
    } else {
      const down = i.st === 1 || i.st === 2; if (this.first) { this.px = i.x; this.py = i.y; this.pz = i.z; } this.px = i.x; this.pz = i.z; this.py = Math.abs(i.y - this.py) > 1.2 ? i.y : damp(this.py, i.y, 22, dt); const eye = down ? 0.55 : 1.62 - 0.55 * this.crS; const px = this.px, py = this.py + eye + (down ? 0.35 : 0.1), pz = this.pz;
      if (scoped) { X = i.ex; Y = i.ey; Z = i.ez; fov = 13.5; this.dist = 0.4; } else {
        const long = lerp(down ? 3.4 : i.sprint ? 2.95 : 2.65, i.gun && i.gun.two ? 1.18 : 1.3, i.ads), sd = this.sideS * lerp(down ? 0 : 0.56, 0.47, i.ads) * (1 - 0.34 * this.trang), up = lerp(0.16, 0.07, i.ads) - 0.27 * this.trang * (1 - this.crS); // först ut åt sidan, sedan bakåt
        const s1 = Math.sign(sd) || 1; let S = Math.abs(sd); const hs = this.col.raycast(px, py, pz, rx * s1, 0, rz * s1, S + r, F_SIGHT, 0, noTree); if (hs) S = Math.max(0, hs.t - r); const qx = px + rx * s1 * S, qy = py + up, qz = pz + rz * s1 * S; let lim = long; for (const [u, v] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] as const) { const h = this.col.raycast(qx + rx * u, qy + v, qz + rz * u, -fx, -fy, -fz, long + 0.25, F_SIGHT, 0, noTree); if (h) lim = Math.min(lim, Math.max(0.12, h.t - 0.2)); }
        this.dist = lim < this.dist ? damp(this.dist, lim, 34, dt) : damp(this.dist, lim, i.ads > 0.1 ? 14 : 6, dt); if (this.first || this.dist > lim + 0.35) this.dist = lim; X = qx - fx * this.dist; Y = qy - fy * this.dist; Z = qz - fz * this.dist; const g = this.col.height(X, Z) + 0.18; if (!i.under && Y < g && this.py > g - 3) Y = g; if (i.gun) fov = lerp(fov, i.gun.fov, i.ads); if (i.sprint) fov += 4.5; this.bob = i.moving; }
    }
    this.near = this.dist; this.fov = scoped || i.dron ? fov : damp(this.fov, fov, 14, dt); if (this.first) this.fov = fov; this.first = false; c.position.set(X, Y, Z); c.up.set(0, 1, 0); c.rotation.set(pitch, yaw, 0, 'YXZ'); if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(true); this.aim(i, X, Y, Z, own);
  }

  /** Hittar det vi pekar på och vart pipan måste riktas för att träffa dit. */
  private aim(i: CamIn, X: number, Y: number, Z: number, own: number): void {
    const f = this.fwd; const t0 = Math.max(0, (i.ex - X) * f.x + (i.ey - Y) * f.y + (i.ez - Z) * f.z) + 0.1; const ox = X + f.x * t0, oy = Y + f.y * t0, oz = Z + f.z * t0; const max = 230; const h = this.col.raycast(ox, oy, oz, f.x, f.y, f.z, max, F_SHOT, own, noGlass); let d = h ? h.t : max; this.hitActor = 0; for (const a of this.s.actors.values()) { if (a.id === this.s.id || a.st === 2 || (own && a.car === own)) continue; const q = hitActor(a, ox, oy, oz, f.x, f.y, f.z, d, 0.07); if (q >= 0) { d = q; this.hitActor = a.id; } }
    this.hitDist = d; const dd = Math.max(d, 1.2); this.ax = ox + f.x * dd; this.ay = oy + f.y * dd; this.az = oz + f.z * dd; const dx = this.ax - i.ex, dy = this.ay - i.ey, dz = this.az - i.ez, L = Math.hypot(dx, dy, dz) || 1; this.aimYaw = Math.atan2(-dx, -dz); this.aimPitch = Math.asin(clamp(dy / L, -1, 1));
    this.blocked = false; if (i.gun && L > 1.6) { const b = this.col.raycast(i.ex, i.ey, i.ez, dx / L, dy / L, dz / L, L - 0.35, F_SHOT, own, noGlass); if (b && b.t < L - 0.8) { this.blocked = true; this.bx = b.x; this.by = b.y; this.bz = b.z; } }
  }
}
/** Stråle mot en stående kropp (cylinder med huvud). Returnerar avståndet eller −1. */
export function hitActor(a: RActor, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, pad = 0): number {
  const X = a.x - ox, Z = a.z - oz; const hl = dx * dx + dz * dz; if (hl < 1e-6) return -1; const t = (X * dx + Z * dz) / hl; if (t < 0 || t > max) return -1; const ex = ox + dx * t - a.x, ez = oz + dz * t - a.z, r = (a.info.kind === 'elk' ? 0.7 : 0.3) + pad; const q = ex * ex + ez * ez; if (q > r * r) return -1; const h = a.car ? 1 : a.info.kind === 'elk' ? 2.3 : bodyH(a.cr, a.st === 1); const tt = Math.max(0, t - Math.sqrt((r * r - q) / hl)); const y = oy + dy * tt; const y0 = a.y + (a.car ? 0.3 : 0); return y > y0 - pad && y < y0 + h + pad ? tt : -1;
}
