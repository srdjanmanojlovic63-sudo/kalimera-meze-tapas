/** Rörelse till fots. Exakt samma kod körs på servern och i klientens prediktion. */
import { clamp, damp, fwdX, fwdZ } from '../math.ts';
import { F_BRANT, F_MJUK, F_MOVE, toLocal, type CollisionWorld, type Shape } from '../world/collide.ts';
import { GANG_B, SCHAKT, type Gang } from '../world/gang.ts';
import { WATER_Y } from '../world/map.ts';
import { LIN_AV, LIN_FOT, LIN_PA, linY, type Lina } from '../world/takmatt.ts';

export const TICK = 1 / 30;
export const B_JUMP = 1, B_CROUCH = 2, B_SPRINT = 4, B_AIM = 8, B_FIRE = 16, B_USE = 32, B_RELOAD = 64, B_WALK = 128, B_LAMP = 256, B_ALT = 512, B_HORN = 1024, /** knapparna gäller drönaren man flyger */ B_DRON = 2048;

export interface Input { s: number; mx: number; mz: number; yaw: number; pitch: number; ay: number; ap: number; b: number; /** renderad servertid för lag-kompensation */ rt: number }
export const noInput = (): Input => ({ s: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ay: 0, ap: 0, b: 0, rt: 0 });

export interface MoveState {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  gr: boolean; cr: number; st: number; sw: boolean; sp: boolean;
  /** Klättring över kant: återstående tid och mål */
  mt: number; tx: number; ty: number; tz: number;
  jl: boolean; // hoppknapp nere förra steget
  land: number; // hårdaste landningen sedan sist (för fallskada)
  /** Stege: 0 fri, 1 på stegen, 2 kom ner i hålet med W nere (då betyder W nedåt tills man släpper), −1 nyss avkliven (W räknas inte förrän man släpper eller vänder sig bort), 10 och uppåt = hänger i lina nummer lad − 9 */
  lad: number;
  /** Nere i en grävd gång: numret på gången, annars 0. I gången betyder lad = 2 att man är på väg ner genom schaktet. */
  tn: number;
}
export const newMove = (x: number, y: number, z: number): MoveState => ({ x, y, z, vx: 0, vy: 0, vz: 0, gr: true, cr: 0, st: 1, sw: false, sp: false, mt: 0, tx: 0, ty: 0, tz: 0, jl: false, land: 0, lad: 0, tn: 0 });

export interface MoveMod { speed: number; down: boolean; frozen: boolean; noSprint: boolean; own: number; /** sitter: kroppen flyttar sig inte alls */ sit?: boolean; /** kan klättra på stegar */ lad?: boolean; /** tunnelluckor som är reglade för en: 1 den första, 2 den andra */ las?: number }
export const MOD0: MoveMod = { speed: 1, down: false, frozen: false, noSprint: false, own: 0 };

export const R = 0.32, STEP = 0.5, STAND = 1.8, CROUCH = 1.2, GRAV = 17, JUMP = 5.9;
export const eyeH = (cr: number, down = false) => (down ? 0.45 : 1.62 - 0.55 * cr);
export const bodyH = (cr: number, down = false) => (down ? 0.6 : STAND - (STAND - CROUCH) * cr);
const n = { x: 0, z: 0 };

// ---------- Stegar ----------
/** Så långt framför stegens mitt står den som klättrar, och farterna upp, ner och när man låter sig glida. */
export const HALL = 0.46, UPP_V = 2.6, NER_V = 3.2, GLID_V = 5.6;
/** Närmaste stege inom r meter, med platsen i stegens egna mått: bakom stegen är plus, framför är minus. */
export function narStege(col: CollisionWorld, x: number, y: number, z: number, r: number): { s: Shape; lx: number; lz: number } | null {
  let b: { s: Shape; lx: number; lz: number } | null = null, bd = r; for (const s of col.stegar) { if (Math.abs(s.x - x) > r || Math.abs(s.z - z) > r || y < s.y0 - 0.6 || y > s.y1 + 0.4) continue; const d = Math.sqrt((s.x - x) * (s.x - x) + (s.z - z) * (s.z - z)); if (d < bd) { const [lx, lz] = toLocal(s, x, z); bd = d; b = { s, lx, lz }; } } return b;
}
/** Var kliver man av högst upp? Bakåt ut på golvet, annars rakt fram (ett tak), annars åt sidan. Aldrig genom en vägg. (x, z) = den som klättrar. */
export function avkliv(col: CollisionWorld, s: Shape, X: number, Z: number, own: number): { x: number; y: number; z: number; las: number } | null {
  for (const [lx, lz, las] of [[0, -HALL - 0.95, -1], [0, 1 - HALL, 0], [0.92, -HALL, 0], [-0.92, -HALL, 0]] as const) {
    const x = s.x + lx * s.c + lz * s.s, z = s.z - lx * s.s + lz * s.c, g = col.ground(x, z, 0.16, s.y1 + 0.3, own).y; if (Math.abs(g - s.y1) > 0.15 || col.ceiling(x, z, 0.24, g + 0.05, own) < g + 1.25) continue;
    const q = { x, z }; if (col.pushOut(q, R * 0.9, g + STEP, g + 1.25, n, own)) continue; const dx = x - X, dz = z - Z, d = Math.sqrt(dx * dx + dz * dz); if (col.raycast(X, s.y1 + 0.9, Z, dx / d, 0, dz / d, d + 0.2, F_MOVE, own)) continue; return { x, y: g + 0.01, z, las };
  } return null;
}
function kliv(m: MoveState, col: CollisionWorld, s: Shape, own: number): boolean { const q = avkliv(col, s, m.x, m.z, own); if (!q) return false; m.mt = 0.24 + (s.y1 - m.y) * 0.34; m.tx = q.x; m.ty = q.y; m.tz = q.z; m.lad = q.las; return true; }
/** Ett steg på stegen. Falskt = man släppte taget, och då gäller vanlig rörelse igen. */
function klattra(m: MoveState, i: Input, col: CollisionWorld, mod: MoveMod, dt: number, mz: number, fresh: boolean): boolean {
  const q = narStege(col, m.x, m.y, m.z, 1.6); if (!q || mod.down || mod.frozen) { m.lad = 0; return false; } const { s } = q, dot = fwdX(i.yaw) * s.s + fwdZ(i.yaw) * s.c; m.st = clamp(m.st + dt / 11, 0, 1); m.sp = false; m.cr = damp(m.cr, 0, 14, dt); m.land = 0;
  if (fresh) { m.vx = -s.s * 2.4; m.vz = -s.c * 2.4; m.vy = 1.2; m.gr = false; m.lad = -1; return true; }
  if (m.lad === 2 && mz <= 0.3) m.lad = 1; if (mz > 0.3 && m.lad === 1 && dot < -0.2) { m.lad = 0; m.gr = false; m.vy = 0; return false; }
  let v = mz > 0.3 ? (m.lad === 2 || i.pitch < -0.55 ? -UPP_V : UPP_V) : mz < -0.3 ? -NER_V : 0; if (i.b & B_CROUCH) v = -GLID_V;
  const tx = clamp(q.lx, -0.06, 0.06); m.x = damp(m.x, s.x + tx * s.c - HALL * s.s, 10, dt); m.z = damp(m.z, s.z - tx * s.s - HALL * s.c, 10, dt); const H = bodyH(m.cr); col.pushOut(m, R * 0.95, m.y + STEP, m.y + H, n, mod.own); let y = m.y + v * dt; m.vx = m.vz = 0; m.gr = false;
  if (v > 0) { const c = col.ceiling(m.x, m.z, R * 0.8, m.y + 0.9, mod.own); y = Math.max(m.y, Math.min(y, c - H)); if (y > s.y1 - 0.55) { if (kliv(m, col, s, mod.own)) return true; y = Math.max(m.y, Math.min(y, s.y1 - 0.5)); } }
  else if (v < 0) { const g = col.ground(m.x, m.z, R * 0.72, m.y + STEP, mod.own).y; if (y <= g) { m.y = g; m.vy = 0; m.gr = true; m.lad = mz > 0.3 ? -1 : 0; return true; } if (y < s.y0 - 0.1) { m.lad = 0; m.y = y; m.vy = v * 0.5; return true; } }
  m.vy = (y - m.y) / dt; m.y = y; return true;
}
/** Tar man tag i en stege nu? Från golvet genom att gå mot den, i luften genom att falla in i den. */
function greppa(m: MoveState, i: Input, col: CollisionWorld, mz: number): void {
  const q = narStege(col, m.x, m.y, m.z, 1.5); if (!q) return; const { s, lx, lz } = q; if (Math.abs(lx) > 0.56 || lz > 0.12) return;
  if (m.gr) { if (mz > 0.3 && lz > -0.8 && Math.abs(lx) < 0.5 && m.y < s.y1 - 0.4 && m.y > s.y0 - 0.5 && fwdX(i.yaw) * s.s + fwdZ(i.yaw) * s.c > 0.6) m.lad = 1; return; }
  if (m.vy > -0.4 || m.vx * m.vx + m.vz * m.vz > (s.y1 - s.y0 > 3.05 ? 46 : 25) || /* de höga stegarna får man tag i även om man springer */ m.y > s.y1 + 0.05 || m.y < s.y0 + 0.3 || lz < (m.y > s.y1 - 0.9 ? -1.1 : -0.75)) return; m.lad = mz > 0.3 && m.y > s.y1 - 0.6 ? 2 : 1; m.vy = 0;
}

// ---------- Linor mellan taken ----------
/** lad = LINA + numret i listan. Toppfarten är som en moped i stan. */
export const LINA = 10, LIN_V = 12.5;
/** Ett steg hängande i linan. Hoppa = släpp taget. Falskt = vanlig rörelse gäller igen. */
function akLina(m: MoveState, col: CollisionWorld, mod: MoveMod, dt: number, fresh: boolean): boolean {
  const l = col.linor[m.lad - LINA]; if (!l || mod.down || mod.frozen || fresh) { m.lad = 0; m.gr = false; return false; }
  let s = (m.x - l.ax) * l.ux + (m.z - l.az) * l.uz, v = m.vx * l.ux + m.vz * l.uz; const fel = m.y - linY(l, s) + LIN_FOT; /* så långt från sin plats under vajern: det som är kvar av klivet upp */ const slut = l.L - LIN_AV, mal = Math.min(LIN_V, Math.sqrt(Math.max(0, slut - s)) * 3.4 + 1.2); v = v < mal ? Math.min(mal, v + 7.5 * dt) : damp(v, mal, 9, dt); s = s < LIN_PA - 0.02 ? Math.min(LIN_PA, s + Math.max(v, 5.5) * dt) : s + v * dt;
  const y = linY(l, s) - LIN_FOT, u = damp((m.z - l.az) * l.ux - (m.x - l.ax) * l.uz, 0, 9, dt), Y = y + damp(fel, 0, 9, dt); m.x = l.ax + l.ux * s - l.uz * u; m.z = l.az + l.uz * s + l.ux * u; m.vy = (Y - m.y) / dt; m.y = Y; m.vx = l.ux * v; m.vz = l.uz * v; m.gr = m.sp = m.sw = false; m.land = 0; m.mt = 0; m.cr = damp(m.cr, 0, 14, dt); m.st = clamp(m.st + dt / 9, 0, 1);
  if (s >= slut - 0.06) { m.lad = 0; m.vy = 0; } return true;
}
/** Linan som den som är här hänger i. */
export function narLina(col: CollisionWorld, x: number, y: number, z: number): Lina | null { let b: Lina | null = null, bd = 1.5; for (const l of col.linor) { const s = (x - l.ax) * l.ux + (z - l.az) * l.uz; if (s < -2.5 || s > l.L + 1) continue; const d = Math.abs((z - l.az) * l.ux - (x - l.ax) * l.uz) + Math.abs(linY(l, s) - LIN_FOT - y) * 0.6; if (d < bd) { bd = d; b = l; } } return b; }
/** Börjar åka. */
export function taLina(m: MoveState, col: CollisionWorld, i: number): void { const l = col.linor[i]; if (!l) return; m.lad = LINA + i; m.vx = l.ux * 1.5; m.vz = l.uz * 1.5; m.vy = 0; m.gr = m.sp = false; m.mt = 0; }

// ---------- Grävda gångar ----------
/** Så här långt under luckan har man fötterna när man kliver ut. Då har man redan kunnat titta sig omkring med huvudet uppe. */
const UTKLIV = 1.05;
/** Så långt kommer man om luckan är reglad: huvudet slår i. */
export const REGLAD = 1.92;
/** På stegen i schaktet. Samma känsla som på andra stegar, men väggarna är gångens egna. Falskt = man släppte taget nere på golvet. */
function schakt(m: MoveState, i: Input, g: Gang, mod: MoveMod, dt: number, mz: number): boolean {
  const s = g.langs(m.x, m.z), A = s < g.L / 2, k = A ? 0 : g.L, dot = (fwdX(i.yaw) * g.ux + fwdZ(i.yaw) * g.uz) * (A ? -1 : 1), y1 = g.lucka(s), fl = g.golv(k); m.st = clamp(m.st + dt / 11, 0, 1); m.sp = false; m.land = 0; m.vx = m.vz = 0; m.gr = false; m.cr = damp(m.cr, 0, 14, dt); m.x = damp(m.x, g.px(k, 0), 10, dt); m.z = damp(m.z, g.pz(k, 0), 10, dt);
  const v = mod.down || mod.frozen ? -GLID_V : m.lad === 2 ? -GLID_V * 0.72 : i.b & B_CROUCH ? -GLID_V : mz > 0.3 ? (dot > -0.2 ? UPP_V : -NER_V) : mz < -0.3 ? -NER_V : 0; const y = m.y + v * dt;
  if (y <= fl) { m.y = fl; m.vy = 0; m.gr = true; m.lad = mz > 0.3 && dot > 0 ? -1 : 0; return true; }
  if (v > 0 && (mod.las ?? 0) & (A ? 1 : 2) && y > y1 - REGLAD) { m.vy = 0; m.y = Math.max(m.y, y1 - REGLAD); return true; }
  if (v > 0 && y > y1 - UTKLIV) { m.tn = 0; m.lad = 0; m.mt = 0.3; m.tx = g.px(k, 0); m.ty = y1 + 0.01; m.tz = g.pz(k, 0); m.vy = 0; return true; }
  m.vy = v; m.y = y; return true;
}
/** Golvet och väggarna där nere: man följer golvet och hålls kvar inom det som är grävt. */
function gangSteg(m: MoveState, g: Gang, dt: number): void {
  m.x += m.vx * dt; m.z += m.vz * dt; let s = g.langs(m.x, m.z), u = g.sida(m.x, m.z); const [lo, hi] = g.oppen(s), W = GANG_B - R; const a = clamp(s, lo + R * 0.9, Math.max(lo + R * 0.9, hi - R)), b = clamp(u, -W, W);
  if (a !== s) { const d = m.vx * g.ux + m.vz * g.uz; m.vx -= g.ux * d; m.vz -= g.uz * d; s = a; } if (b !== u) { const d = m.vz * g.ux - m.vx * g.uz; m.vx += g.uz * d; m.vz -= g.ux * d; u = b; } m.x = g.px(s, u); m.z = g.pz(s, u); m.y = g.golv(s); m.vy = 0; m.gr = true; m.sw = false; m.land = 0;
}

export function stepMove(m: MoveState, i: Input, col: CollisionWorld, mod: MoveMod = MOD0, dt = TICK): void {
  if (mod.sit) { m.vx = m.vy = m.vz = 0; m.gr = true; m.sp = false; m.mt = 0; m.jl = (i.b & B_JUMP) !== 0; return; }
  if (m.mt > 0) { // klättrar
    const k = Math.min(1, dt / m.mt); m.mt = Math.max(0, m.mt - dt); const up = m.ty - m.y;
    if (up > 0.04) { m.y += up * Math.min(1, k * 1.9); m.x += (m.tx - m.x) * k * 0.25; m.z += (m.tz - m.z) * k * 0.25; } else { m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; m.y = m.ty; }
    m.vx = m.vy = m.vz = 0; if (m.mt === 0) { m.x = m.tx; m.y = m.ty; m.z = m.tz; m.gr = true; } return;
  }
  const jump = (i.b & B_JUMP) !== 0, fresh = jump && !m.jl; m.jl = jump;
  let mx = clamp(i.mx, -1, 1), mz = clamp(i.mz, -1, 1); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } if (mod.frozen) mx = mz = 0;
  const G = m.tn ? col.gangar.find((q) => q.id === m.tn) : undefined; if (m.tn && !G) { m.vx = m.vy = m.vz = 0; return; } /* gången har inte hunnit fram än */
  if (m.lad >= LINA) { if (akLina(m, col, mod, dt, fresh)) return; }
  else if (G) {
    const s = G.langs(m.x, m.z), dot = (fwdX(i.yaw) * G.ux + fwdZ(i.yaw) * G.uz) * (s < G.L / 2 ? -1 : 1); if (m.lad < 0 && !(mz > 0.3 && dot > 0.2)) m.lad = 0; if (m.lad < 0) mz = 0;
    if (m.lad === 0 && mz > 0.3 && dot > 0.6 && !mod.down && G.schakt(s) < SCHAKT && Math.abs(G.sida(m.x, m.z)) < SCHAKT) m.lad = 1; if (m.lad > 0 && schakt(m, i, G, mod, dt, mz)) return;
  } else if (mod.lad && col.stegar.length) {
    if (m.lad < 0) { const q = mz > 0.3 ? narStege(col, m.x, m.y, m.z, 1.7) : null; if (q && fwdX(i.yaw) * q.s.s + fwdZ(i.yaw) * q.s.c > 0.2) mz = 0; else if (m.gr) m.lad = 0; /* har man släppt taget faller man ända ner */ }
    if (m.lad === 0 && !mod.down && !m.sw) greppa(m, i, col, mz); if (m.lad > 0 && klattra(m, i, col, mod, dt, mz, fresh)) return;
  } else m.lad = 0;
  // Huk: res dig bara om det finns plats
  let want = (i.b & B_CROUCH) !== 0 && !m.sw ? 1 : 0; if (mod.down) want = 1;
  if (!G && want === 0 && m.cr > 0.01 && col.ceiling(m.x, m.z, R * 0.8, m.y + 0.9, mod.own) < m.y + STAND) want = 1;
  m.cr = Math.abs(want - m.cr) < 0.01 ? want : damp(m.cr, want, 14, dt);
  const moving = Math.hypot(mx, mz) > 0.1, fwd = mz > 0.3;
  const sprint = (i.b & B_SPRINT) !== 0 && fwd && moving && !mod.noSprint && !mod.down && want === 0 && !(i.b & B_AIM) && m.st > 0.02 && !m.sw && (m.sp || m.st > 0.18);
  m.sp = sprint; m.st = clamp(m.st + (sprint ? -dt / 14 : dt / (moving ? 11 : 6)), 0, 1);
  let sp = mod.down ? 0.75 : sprint ? 6.5 : want ? 2.1 : i.b & B_AIM ? 2.7 : i.b & B_WALK ? 2 : 4.3; if (mz < -0.1) sp *= 0.8; sp *= mod.speed;
  const water = WATER_Y - 1.15; const fx = fwdX(i.yaw), fz = fwdZ(i.yaw); let wx = (fx * mz - fz * mx) * sp, wz = (fz * mz + fx * mx) * sp;
  if (m.sw) { wx *= 0.55; wz *= 0.55; }
  const acc = m.gr || m.sw ? (moving ? 13 : 11) : 2.2; m.vx = damp(m.vx, wx, acc, dt); m.vz = damp(m.vz, wz, acc, dt);
  if (G) { gangSteg(m, G, dt); return; }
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
  if (m.y <= g.y + snap && m.vy <= 0.01) { if (!was && m.vy < -9) m.land = Math.max(m.land, -m.vy * (g.s && (g.s.f & F_MJUK || g.s.mat === 'cloth' || g.s.mat === 'grass') ? 0.5 : 1)); m.y = g.y; m.vy = 0; m.gr = true; }
  // Branta tak: man kommer inte uppför dem, och står man där glider man av
  if (m.gr && g.s && g.s.f & F_BRANT) { const q = g.s, k = q.slope > 0 ? -1 : 1, dx = q.s * k, dz = q.c * k, u = m.vx * dx + m.vz * dz; if (u < 0) { m.x -= dx * u * dt; m.z -= dz * u * dt; m.vx -= dx * u; m.vz -= dz * u; } m.vx += dx * 13 * dt; m.vz += dz * 13 * dt; m.gr = false; return; }
  // Branta sluttningar: glid
  if (m.gr && !g.s) { const e = 0.5, hx = (col.height(m.x - e, m.z) - col.height(m.x + e, m.z)) / (2 * e), hz = (col.height(m.x, m.z - e) - col.height(m.x, m.z + e)) / (2 * e), s = Math.hypot(hx, hz); if (s > 1.15) { m.vx += (hx / s) * 26 * dt; m.vz += (hz / s) * 26 * dt; } }
}
