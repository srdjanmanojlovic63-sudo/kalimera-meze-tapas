/** Rörelse till fots. Exakt samma kod körs på servern och i klientens prediktion. */
import { clamp, damp, fwdX, fwdZ } from '../math.ts';
import type { CollisionWorld } from '../world/collide.ts';
import { WATER_Y } from '../world/map.ts';

export const TICK = 1 / 30;
export const B_JUMP = 1, B_CROUCH = 2, B_SPRINT = 4, B_AIM = 8, B_FIRE = 16, B_USE = 32, B_RELOAD = 64, B_WALK = 128, B_LAMP = 256, B_ALT = 512, B_HORN = 1024;

export interface Input { s: number; mx: number; mz: number; yaw: number; pitch: number; ay: number; ap: number; b: number; /** renderad servertid för lag-kompensation */ rt: number }
export const noInput = (): Input => ({ s: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ay: 0, ap: 0, b: 0, rt: 0 });

export interface MoveState {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  gr: boolean; cr: number; st: number; sw: boolean; sp: boolean;
  /** Klättring över kant: återstående tid och mål */
  mt: number; tx: number; ty: number; tz: number;
  jl: boolean; // hoppknapp nere förra steget
  land: number; // hårdaste landningen sedan sist (för fallskada)
}
export const newMove = (x: number, y: number, z: number): MoveState => ({ x, y, z, vx: 0, vy: 0, vz: 0, gr: true, cr: 0, st: 1, sw: false, sp: false, mt: 0, tx: 0, ty: 0, tz: 0, jl: false, land: 0 });

export interface MoveMod { speed: number; down: boolean; frozen: boolean; noSprint: boolean; own: number; /** sitter: kroppen flyttar sig inte alls */ sit?: boolean }
export const MOD0: MoveMod = { speed: 1, down: false, frozen: false, noSprint: false, own: 0 };

export const R = 0.32, STEP = 0.5, STAND = 1.8, CROUCH = 1.2, GRAV = 17, JUMP = 5.9;
export const eyeH = (cr: number, down = false) => (down ? 0.45 : 1.62 - 0.55 * cr);
export const bodyH = (cr: number, down = false) => (down ? 0.6 : STAND - (STAND - CROUCH) * cr);
const n = { x: 0, z: 0 };

export function stepMove(m: MoveState, i: Input, col: CollisionWorld, mod: MoveMod = MOD0, dt = TICK): void {
  if (mod.sit) { m.vx = m.vy = m.vz = 0; m.gr = true; m.sp = false; m.mt = 0; m.jl = (i.b & B_JUMP) !== 0; return; }
  if (m.mt > 0) { // klättrar
    const k = Math.min(1, dt / m.mt); m.mt = Math.max(0, m.mt - dt); const up = m.ty - m.y;
    if (up > 0.04) { m.y += up * Math.min(1, k * 1.9); m.x += (m.tx - m.x) * k * 0.25; m.z += (m.tz - m.z) * k * 0.25; } else { m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; m.y = m.ty; }
    m.vx = m.vy = m.vz = 0; if (m.mt === 0) { m.x = m.tx; m.y = m.ty; m.z = m.tz; m.gr = true; } return;
  }
  const jump = (i.b & B_JUMP) !== 0, fresh = jump && !m.jl; m.jl = jump;
  let mx = clamp(i.mx, -1, 1), mz = clamp(i.mz, -1, 1); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } if (mod.frozen) mx = mz = 0;
  // Huk: res dig bara om det finns plats
  let want = (i.b & B_CROUCH) !== 0 && !m.sw ? 1 : 0; if (mod.down) want = 1;
  if (want === 0 && m.cr > 0.01 && col.ceiling(m.x, m.z, R * 0.8, m.y + 0.9, mod.own) < m.y + STAND) want = 1;
  m.cr = Math.abs(want - m.cr) < 0.01 ? want : damp(m.cr, want, 14, dt);
  const moving = Math.hypot(mx, mz) > 0.1, fwd = mz > 0.3;
  const sprint = (i.b & B_SPRINT) !== 0 && fwd && moving && !mod.noSprint && !mod.down && want === 0 && !(i.b & B_AIM) && m.st > 0.02 && !m.sw && (m.sp || m.st > 0.18);
  m.sp = sprint; m.st = clamp(m.st + (sprint ? -dt / 14 : dt / (moving ? 11 : 6)), 0, 1);
  let sp = mod.down ? 0.75 : sprint ? 6.5 : want ? 2.1 : i.b & B_AIM ? 2.7 : i.b & B_WALK ? 2 : 4.3; if (mz < -0.1) sp *= 0.8; sp *= mod.speed;
  const water = WATER_Y - 1.15; const fx = fwdX(i.yaw), fz = fwdZ(i.yaw); let wx = (fx * mz - fz * mx) * sp, wz = (fz * mz + fx * mx) * sp;
  if (m.sw) { wx *= 0.55; wz *= 0.55; }
  const acc = m.gr || m.sw ? (moving ? 13 : 11) : 2.2; m.vx = damp(m.vx, wx, acc, dt); m.vz = damp(m.vz, wz, acc, dt);
  // Hopp eller klättra över kant
  if (fresh && !mod.down && !mod.frozen) {
    const reach = m.sw ? 3.4 : 1.75; const px = m.x + fx * 0.75, pz = m.z + fz * 0.75; const g = col.ground(px, pz, 0.16, m.y + reach, mod.own); const h = g.y - m.y;
    if (h > (m.sw ? 0.6 : 0.95) && (mz > 0.1 || m.sw) && col.ceiling(px, pz, 0.24, g.y + 0.05, mod.own) > g.y + 1.25 && col.ceiling(m.x, m.z, 0.2, m.y + 1.2, mod.own) > g.y + 0.9) { m.mt = m.sw ? 0.7 : 0.28 + h * 0.18; m.tx = px; m.ty = g.y + 0.01; m.tz = pz; return; }
    if (m.gr && m.cr < 0.6) { m.vy = JUMP; m.gr = false; m.st = Math.max(0, m.st - 0.05); }
  }
  // Horisontell rörelse med glidning längs väggar
  const v = Math.hypot(m.vx, m.vz), steps = Math.max(1, Math.ceil((v * dt) / 0.22)), sd = dt / steps, H = bodyH(m.cr, mod.down);
  for (let k = 0; k < steps; k++) { m.x += m.vx * sd; m.z += m.vz * sd; if (col.pushOut(m, R, m.y + STEP, m.y + H, n, mod.own)) { const nl = Math.hypot(n.x, n.z); if (nl > 0.01) { const nx = n.x / nl, nz = n.z / nl, d = m.vx * nx + m.vz * nz; if (d < 0) { m.vx -= nx * d; m.vz -= nz * d; } } } }
  m.x = clamp(m.x, -296, 296); m.z = clamp(m.z, -292, 290);
  // Vertikalt
  const was = m.gr; const g = col.ground(m.x, m.z, R * 0.72, m.y + STEP + 0.05, mod.own);
  if (m.sw || (g.y < water && m.y < water + 0.25)) {
    m.sw = g.y < water - 0.05; if (m.sw) { m.y = damp(m.y, water, 5, dt); m.vy = 0; m.gr = false; m.land = 0; return; }
  }
  m.vy -= GRAV * dt; m.y += m.vy * dt; m.gr = false;
  if (m.vy > 0) { const c = col.ceiling(m.x, m.z, R * 0.8, m.y + 0.9, mod.own); if (m.y + H > c) { m.y = c - H; m.vy = 0; } }
  const snap = was && m.vy <= 0 ? 0.42 : 0.001;
  if (m.y <= g.y + snap && m.vy <= 0.01) { if (!was && m.vy < -9) m.land = Math.max(m.land, -m.vy); m.y = g.y; m.vy = 0; m.gr = true; }
  // Branta sluttningar: glid
  if (m.gr && !g.s) { const e = 0.5, hx = (col.height(m.x - e, m.z) - col.height(m.x + e, m.z)) / (2 * e), hz = (col.height(m.x, m.z - e) - col.height(m.x, m.z + e)) / (2 * e), s = Math.hypot(hx, hz); if (s > 1.15) { m.vx += (hx / s) * 26 * dt; m.vz += (hz / s) * 26 * dt; } }
}
