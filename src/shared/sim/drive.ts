/** Bilfysik (arkad med vikt). Samma kod på servern och i förarens prediktion. */
import { clamp, damp, fwdX, fwdZ } from '../math.ts';
import { CARS } from '../data/cars.ts';
import { losBroms } from '../data/losa.ts';
import { boxShape, F_LOS, F_MOVE, F_SHOT, SK_CYL, satOverlap, type CollisionWorld, type Shape } from '../world/collide.ts';
import { WATER_Y } from '../world/map.ts';
import { OWN_LOS } from '../world/solid.ts';
import { B_JUMP } from './move.ts';

export interface CarBody { id: number; k: string; x: number; y: number; z: number; yaw: number; pitch: number; roll: number; vx: number; vy: number; vz: number; yr: number; steer: number; gr: boolean; flat: boolean; hp: number; thr: number }
export interface CarImpact { v: number; x: number; z: number }
const n = { x: 0, z: 0 }, pt = { x: 0, z: 0 };

/** Cirklar längs bilen som används mot väggar och andra bilar. */
export function carCircles(k: string): number[] { const c = CARS[k]!; const r = c.hw, L = c.hl - r; return c.two ? [-L * 0.8, L * 0.8] : L > r * 1.7 ? [-L, 0, L] : [-L, 0, L]; }
export function carShape(c: CarBody): Shape { const d = CARS[c.k]!; return boxShape(c.x, c.z, c.y + 0.18, c.y + d.h, d.hw, d.hl, c.yaw, F_MOVE | F_SHOT, 'metal', c.id); }
export const carSpeed = (c: CarBody) => c.vx * fwdX(c.yaw) + c.vz * fwdZ(c.yaw);

const nara: Shape[] = [], losa: Shape[] = [];
/** Lösa saker som bilen kan nå under steget. */
function losaNara(col: CollisionWorld, c: CarBody, r: number): Shape[] { losa.length = 0; if (!col.losa.size) return losa; for (const s of col.query(c.x - r, c.z - r, c.x + r, c.z + r, nara)) if (s.f & F_LOS) losa.push(s); return losa; }
/** Nuddar bilens kaross formen? Hela lådan räknas, även hörnen som cirklarna mot väggar lämnar utanför. */
function nuddar(c: CarBody, s: Shape, hw: number, hl: number): boolean {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); if (s.k !== SK_CYL) return satOverlap(c.x, c.z, hw, hl, cs, sn, s);
  const dx = s.x - c.x, dz = s.z - c.z, qx = Math.max(Math.abs(dx * cs - dz * sn) - hw, 0), qz = Math.max(Math.abs(dx * sn + dz * cs) - hl, 0); return qx * qx + qz * qz < s.hx * s.hx;
}

/** mx = styrning höger, mz = gas. grip = underlagets fäste. */
export function stepCar(c: CarBody, mx: number, mz: number, b: number, col: CollisionWorld, dt: number, grip = 1): CarImpact | null {
  const d = CARS[c.k]!; const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), rx = -fz, rz = fx; let vf = c.vx * fx + c.vz * fz, vs = c.vx * rx + c.vz * rz; const hand = (b & B_JUMP) !== 0; const dead = c.hp <= 0 || c.y < WATER_Y + 0.2; if (dead) mz = 0;
  c.thr = mz; const sp = Math.abs(vf); const dmg = c.flat ? 0.45 : 1; const top = d.top * dmg * (grip < 0.85 ? 0.82 : 1);
  if (c.gr) {
    if (mz > 0.05) vf += vf < -0.5 ? 18 * mz * dt : d.acc * mz * dt * Math.max(0, 1 - (sp / top) ** 2) * (0.75 + 0.25 * grip); else if (mz < -0.05) vf += vf > 0.6 ? 17 * mz * dt * Math.min(1, grip + 0.15) : d.acc * 0.75 * mz * dt * Math.max(0, 1 - sp / 9);
    if (hand) vf -= Math.sign(vf) * Math.min(sp, 9 * dt); vf -= vf * (0.035 + (Math.abs(mz) < 0.05 ? 0.28 : 0)) * dt; if (Math.abs(mz) < 0.05 && sp < 0.35) vf = damp(vf, 0, 8, dt); if (sp > top) vf = damp(vf, Math.sign(vf) * top, 1.6, dt);
    const maxS = 0.62 / (1 + sp * sp * 0.0042); c.steer = damp(c.steer, clamp(mx, -1, 1) * maxS, Math.abs(mx) > 0.05 ? 7 : 10, dt);
    const lat = d.grip * grip * dmg * (hand ? 0.55 : 1); let want = (vf * Math.tan(c.steer)) / d.wb; const lim = lat / Math.max(2, sp); want = clamp(want, -lim * 1.15, lim * 1.15) * (hand && sp > 5 ? 1.35 : 1); c.yr = damp(c.yr, -want, hand ? 5 : 9, dt);
    const slip = lat * (hand ? 0.5 : 1) * dt; vs -= clamp(vs, -slip, slip);
  } else c.yr = damp(c.yr, 0, 0.4, dt);
  c.yaw += c.yr * dt; c.vx = fx * vf + rx * vs; c.vz = fz * vf + rz * vs;
  if (c.gr) { const q = c.yr * dt * (hand ? 0.3 : 0.93), cq = Math.cos(q), sq = Math.sin(q), x = c.vx; c.vx = x * cq + c.vz * sq; c.vz = -x * sq + c.vz * cq; } // hastigheten följer med i svängen
  let hit: CarImpact | null = null; const v = Math.hypot(c.vx, c.vz), steps = Math.max(1, Math.ceil((v * dt) / 0.35)), sd = dt / steps; const cs = carCircles(c.k);
  const los = v > 0.03 ? losaNara(col, c, d.hl + 0.8 + v * dt) : null;
  for (let k = 0; k < steps; k++) {
    c.x += c.vx * sd; c.z += c.vz * sd; const ax = fwdX(c.yaw), az = fwdZ(c.yaw);
    if (los?.length) for (const s of los) { // sådant som ger vika flyger iväg innan det hinner bli en vägg
      if (!col.shapes.has(s.id) || s.y1 < c.y + 0.06 || s.y0 > c.y + d.h * 0.85) continue; const i = s.own - OWN_LOS, q = col.losa.get(i)!; if (c.vx * c.vx + c.vz * c.vz < q.v * q.v || !nuddar(c, s, d.hw * 0.98, d.hl * 0.99)) continue;
      const f = losBroms(q.m, d.two); for (const e of q.s) col.remove(e); col.onLos?.(i, c, f); c.vx *= f; c.vz *= f;
    }
    for (const o of cs) {
      pt.x = c.x + ax * o; pt.z = c.z + az * o; const px = pt.x, pz = pt.z; if (!col.pushOut(pt, d.hw * 0.96, c.y + 0.42, c.y + d.h * 0.85, n, c.id)) continue;
      const ddx = pt.x - px, ddz = pt.z - pz; c.x += ddx; c.z += ddz; const nl = Math.hypot(ddx, ddz); if (nl < 1e-5) continue; const nx = ddx / nl, nz = ddz / nl; const vn = c.vx * nx + c.vz * nz; if (vn < 0) { if (!hit || -vn > hit.v) hit = { v: -vn, x: pt.x - nx * d.hw, z: pt.z - nz * d.hw }; c.vx -= nx * vn * 1.18; c.vz -= nz * vn * 1.18; const fr = 0.985; c.vx *= fr; c.vz *= fr; const arm = o * (ax * nz - az * nx); c.yr += clamp(-arm * -vn * 0.05, -1.6, 1.6); }
    }
  }
  c.x = clamp(c.x, -295, 295); c.z = clamp(c.z, -291, 289);
  // Mark under fyra hjul
  const ax = fwdX(c.yaw), az = fwdZ(c.yaw), L = d.wb / 2, W = d.hw * 0.8; const h = (l: number, w: number) => col.ground(c.x + ax * l - az * w, c.z + az * l + ax * w, 0.12, c.y + 0.75, c.id).y;
  const fl = h(L, -W), fr = h(L, W), bl = h(-L, -W), br = h(-L, W); const g = Math.max((fl + fr + bl + br) / 4, Math.max(fl, fr, bl, br) - 0.42);
  c.vy -= 17 * dt; const ny = c.y + c.vy * dt;
  if (ny <= g + 0.02) { if (c.vy < -8 && !hit) hit = { v: -c.vy * 0.5, x: c.x, z: c.z }; c.y = g > c.y ? damp(c.y, g, 22, dt) : Math.max(g, ny); if (g - c.y > 0.3) c.y = g - 0.3; c.vy = c.gr ? Math.max(c.vy, Math.min(0, (g - c.y) / dt)) : 0; if (c.vy > 0) c.vy = 0; c.gr = true; } else { c.y = ny; c.gr = ny - g < 0.12; }
  if (c.y < WATER_Y - 0.6) { c.y = WATER_Y - 0.6; c.vy = 0; c.vx *= 0.9; c.vz *= 0.9; c.hp = Math.min(c.hp, 0); }
  const tp = Math.atan2((fl + fr - bl - br) / 2, d.wb), tr = Math.atan2((fr + br - fl - bl) / 2, W * 2); c.pitch = damp(c.pitch, c.gr ? tp : c.pitch, 10, dt); c.roll = damp(c.roll, c.gr ? tr : c.roll, 10, dt);
  return hit;
}
/** Sätets världsposition. */
export function seatPos(c: CarBody, seat: number, o = { x: 0, y: 0, z: 0 }): { x: number; y: number; z: number } { const s = CARS[c.k]!.seats[seat] ?? [0, 0.5, 0]; const fx = fwdX(c.yaw), fz = fwdZ(c.yaw); o.x = c.x - fz * s[0] - fx * s[2]; o.z = c.z + fx * s[0] - fz * s[2]; o.y = c.y + s[1]; return o; }
