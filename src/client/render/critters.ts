/** Djuren i Norrhamn: duvor och måsar som lyfter när någon kommer, höns, änder, får och kor.
 *  De finns bara i bilden – servern vet inget om dem – och räknas bara ut när de är nära kameran. */
import * as THREE from 'three';
import type { MapData } from '../../shared/world/types.ts';
import { groundHeight, WATER_Y } from '../../shared/world/map.ts';
import { clamp, damp, dampAngle } from '../../shared/math.ts';
import { hash2 } from '../../shared/rng.ts';
import { Geo } from './geo.ts';
import { far, farBen, farHuvud, ko, koBen, koHuvud } from '../models/djur.ts';
import { type Drakt, and, flygande, hona, honsben, staende, vinge } from '../models/faglar.ts';

const TAU = Math.PI * 2, rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ---------- Modeller (nosen mot +z) ----------
const GULL: Drakt = { b: 0xf4f4f0, w: 0xa2aeb9, t: 0x2a2e33, h: 0xf8f8f4, k: 0xecb12e, l: 0xe0893c, s: 0x23272b }, DOVE: Drakt = { b: 0x858f9d, w: 0x9aa5b1, t: 0x4a525c, h: 0x4c636d, k: 0x3a3a3a, l: 0xcf6a54, s: 0x59626d, ring: 0x5d8a72 }, DOVE2: Drakt = { b: 0xe6e0d6, w: 0xd4cabc, t: 0x9a8a7a, h: 0xe4dacb, k: 0x4a3f3a, l: 0xcf6a54, s: 0xb09c86, ring: 0xc9b59c };
type Draw = (g: Geo) => void;
interface Kind { body: Draw; fly?: Draw; wl?: Draw; wr?: Draw; head?: [Draw, number, number]; leg?: [Draw, [number, number, number][]]; /** gång, flykt, radie där de blir skrämda */ v: number; run: number; fear: number; s: [number, number]; night?: boolean; snd?: string }
const bird = (c: Drakt, s: number, snd?: string, night = false): Kind => ({ body: (g) => staende(g, c), fly: (g) => flygande(g, c), wl: (g) => vinge(g, c, 1), wr: (g) => vinge(g, c, -1), v: 0.35, run: 7.5, fear: 2.6, s: [s * 0.94, s * 1.08], snd, night });
const four = (x: number, y: number, z0: number, z1: number): [number, number, number][] => [[-x, y, z0], [x, y, z1], [x, y, z0], [-x, y, z1]];
const KINDS: Record<string, Kind> = {
  gull: bird(GULL, 1.35, 'bird3', true), dove: bird(DOVE, 0.95), dove2: bird(DOVE2, 0.95),
  hen: { body: (g) => hona(g, 0xf0e9dc, 0xddd2bf), leg: [honsben(0xe0a23c), [[-0.05, 0.2, 0], [0.05, 0.2, 0]]], v: 0.4, run: 2.7, fear: 2.4, s: [0.95, 1.1], snd: 'cluck' }, hen2: { body: (g) => hona(g, 0x935432, 0x6e3c26), leg: [honsben(0xe0a23c), [[-0.05, 0.2, 0], [0.05, 0.2, 0]]], v: 0.4, run: 2.7, fear: 2.4, s: [0.95, 1.1], snd: 'cluck' },
  duck: { body: (g) => and(g, true), v: 0.28, run: 1, fear: 3.4, s: [1, 1.12], night: true, snd: 'quack' }, duck2: { body: (g) => and(g, false), v: 0.28, run: 1, fear: 3.4, s: [0.92, 1.02], night: true, snd: 'quack' },
  sheep: { body: (g) => far(g, 0xf3ecdc), head: [(g) => farHuvud(g, 0xf3ecdc, 0x4b4039), 0.84, 0.4], leg: [farBen(0x453b34, 0xe6decc), four(0.15, 0.47, 0.27, -0.29)], v: 0.45, run: 3, fear: 3.2, s: [0.92, 1.06], night: true, snd: 'baa' }, sheep2: { body: (g) => far(g, 0x5a4d43), head: [(g) => farHuvud(g, 0x5a4d43, 0x302823), 0.84, 0.4], leg: [farBen(0x302823, 0x4c4139), four(0.15, 0.47, 0.27, -0.29)], v: 0.45, run: 3, fear: 3.2, s: [0.92, 1], night: true, snd: 'baa' },
  cow: { body: (g) => ko(g, 0x6f3d29, 0xf0e8da, 3.1, 0.42), head: [(g) => koHuvud(g, 0x6f3d29, 0xf0e8da, 3.1, 0.42, 1), 1.18, 0.82], leg: [koBen(0x6f3d29, 0xeae0d0, 0.42), four(0.2, 0.8, 0.52, -0.56)], v: 0.4, run: 1.5, fear: 1.7, s: [0.96, 1.05], night: true, snd: 'moo' }, cow2: { body: (g) => ko(g, 0x33302f, 0xf1ebe0, 7.7, 0.55), head: [(g) => koHuvud(g, 0x33302f, 0xf1ebe0, 7.7, 0.55, 0.9), 1.18, 0.82], leg: [koBen(0x33302f, 0xece4d6, 0.55), four(0.2, 0.8, 0.52, -0.56)], v: 0.4, run: 1.5, fear: 1.7, s: [0.96, 1.05], night: true, snd: 'moo' },
};
/** Sort på kartan → vilka djur som blandas. */
const MIX: Record<string, string[]> = { pigeons: ['dove', 'dove', 'dove2', 'dove', 'dove'], gulls: ['gull'], hens: ['hen', 'hen2'], ducks: ['duck', 'duck2'], sheep: ['sheep', 'sheep', 'sheep2', 'sheep'], cows: ['cow', 'cow', 'cow2'] };
export const HERDS = new Set(Object.keys(MIX));
/** Måsar som alltid cirklar: x, z, höjd, antal, radie. */
const SKY: [number, number, number, number, number][] = [[-96, 214, 15, 5, 17], [58, 214, 21, 4, 22], [-216, 128, 14, 4, 18], [176, 236, 20, 3, 14]];

interface Beast { k: string; K: Kind; x: number; y: number; z: number; yaw: number; tilt: number; roll: number; hd: number; st: 0 | 1 | 2; t: number; act: number; tx: number; tz: number; sp: number; ph: number; s: number; vx: number; vy: number; vz: number; oa: number; or: number; oh: number; od: number; dl: number }
interface Flock { x: number; z: number; y: number; r: number; fix: boolean; sky: boolean; L: Beast[]; alarm: number; ax: number; az: number; on: boolean; snd: number }
interface Set3 { cap: number; body: THREE.InstancedMesh; fly?: THREE.InstancedMesh; wl?: THREE.InstancedMesh; wr?: THREE.InstancedMesh; head?: THREE.InstancedMesh; leg?: THREE.InstancedMesh }
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3();

/** Bygger en del. Alla djur har enklare varianter på håll; hos fåglarna faller bara det allra minsta bort. */
function del(d: Draw, stor: boolean): [THREE.BufferGeometry, THREE.BufferGeometry[]] { const g = new Geo(); g.lod = true; if (!stor) { g.dropMid = 0.012; g.dropFar = 0.03; } d(g); const lv = g.levels(); return [lv[0], lv]; }
/** Ett stilla djur till ateljén: kroppens delar på plats. bete = huvudets vinkel. */
export function djurGrupp(k: string, mat: THREE.Material, depth: THREE.Material, bete = 0, steg = 0, niva = 0, flyg?: number): THREE.Group { const K = KINDS[k]!, G = new THREE.Group(), lagg = (d: Draw | undefined, f: (m: THREE.Matrix4) => void) => { if (!d) return; const [g, lv] = del(d, !!K.head), me = new THREE.Mesh(lv[niva] ?? g, mat); me.userData.depth = depth; me.matrixAutoUpdate = false; f(me.matrix); G.add(me); }; if (flyg !== undefined) { lagg(K.fly, () => undefined); lagg(K.wl, (m) => m.makeRotationZ(flyg).setPosition(0.045, 0.03, 0.02)); lagg(K.wr, (m) => m.makeRotationZ(-flyg).setPosition(-0.045, 0.03, 0.02)); return G; } lagg(K.body, () => undefined); if (K.head) lagg(K.head[0], (m) => huvud(m, K.head!, bete)); K.leg?.[1].forEach(([x, y, z], j) => lagg(K.leg![0], (m) => { m.makeRotationX(Math.sin(steg + (j % 4 < 2 ? j * Math.PI : j * Math.PI + 1.4)) * (steg ? 0.48 : 0)).setPosition(x, y, z); })); return G; }
/** Huvudets läge: när djuret betar sänks och sträcks halsen så att mulen når gräset. */
function huvud(m: THREE.Matrix4, h: [Draw, number, number], a: number): void { const q = clamp(a / 1.1, 0, 1), ko = h[1] > 1; m.makeRotationX(a).setPosition(0, h[1] - q * (ko ? 0.2 : 0.17), h[2] + q * (ko ? 0.1 : 0.06)); }

export class Critters {
  /** Det som skrämmer dem just nu: människor och bilar i rörelse. Fylls på av spelet. */
  threats: { x: number; z: number; v: number }[] = [];
  onSound: (k: string, x: number, y: number, z: number, v: number) => void = () => {};
  private flocks: Flock[] = []; private sets = new Map<string, Set3>(); private n = new Map<string, [number, number, number]>(); private nara = new Map<string, number>(); private t = 0;
  constructor(private m: MapData, scene: THREE.Object3D, mat: THREE.Material, depth: THREE.Material) {
    const cap: Record<string, number> = {}; const add = (x: number, z: number, y: number, r: number, mix: string[], n: number, seed: number, sky = 0) => {
      const f: Flock = { x, z, y, r, fix: Math.abs(groundHeight(m, x, z) - y) > 0.3 || y < -0.5, sky: sky > 0, L: [], alarm: 0, ax: 0, az: 0, on: false, snd: rnd(3, 14) };
      for (let i = 0; i < n; i++) { const k = mix[i % mix.length]!, K = KINDS[k]!, a = hash2(seed, i, 1) * TAU, q = Math.sqrt(hash2(seed, i, 2)) * r; cap[k] = (cap[k] ?? 0) + 1; const b: Beast = { k, K, x: x + Math.sin(a) * q, y, z: z + Math.cos(a) * q, yaw: hash2(seed, i, 3) * TAU, tilt: 0, roll: 0, hd: 0, st: sky ? 1 : 0, t: hash2(seed, i, 4) * 6, act: 0, tx: x, tz: z, sp: sky ? 6 : 0, ph: hash2(seed, i, 5) * 9, s: K.s[0] + (K.s[1] - K.s[0]) * hash2(seed, i, 6), vx: 0, vy: 0, vz: 0, oa: a, or: sky ? r * (0.6 + hash2(seed, i, 7) * 0.7) : 9, oh: sky ? sky + hash2(seed, i, 8) * 7 : 8, od: hash2(seed, i, 9) < 0.5 ? -1 : 1, dl: 0 }; if (!f.fix) b.y = groundHeight(m, b.x, b.z); if (sky) b.y = y + b.oh; f.L.push(b); } this.flocks.push(f);
    };
    for (const p of m.props) { const mix = MIX[p.t]; if (mix) add(p.x, p.z, p.y + (p.t === 'ducks' ? 0.09 : 0), p.d ?? 1.3, mix, p.w ?? 4, p.id); } SKY.forEach(([x, z, h, n, r], i) => add(x, z, WATER_Y, r, ['gull'], n, 7000 + i, h));
    for (const [k, c] of Object.entries(cap)) { const K = KINDS[k]!, mk = (d: Draw | undefined, q = 1) => { if (!d) return undefined; const [G, lv] = del(d, !!K.head); const me = new THREE.InstancedMesh(G, mat, c * q); me.userData.lv = lv; me.count = 0; me.frustumCulled = false; me.matrixAutoUpdate = false; me.userData.depth = depth; me.userData.reach = 2; scene.add(me); return me; }; this.sets.set(k, { cap: c, body: mk(K.body)!, fly: mk(K.fly), wl: mk(K.wl), wr: mk(K.wr), head: mk(K.head?.[0]), leg: mk(K.leg?.[0], K.leg?.[1].length) }); }
  }
  /** Ett skott eller en smäll: alla fåglar i närheten lyfter. */
  scare(x: number, z: number, r: number): void { for (const f of this.flocks) if (Math.hypot(f.x - x, f.z - z) < r + f.r && !f.alarm) { f.alarm = 1e-6; f.ax = x; f.az = z; for (const b of f.L) b.dl = Math.random() * 0.35; } }
  private danger(b: Beast): { x: number; z: number; v: number } | null { let o = null, best = 0; for (const t of this.threats) { const d = Math.hypot(t.x - b.x, t.z - b.z), R = b.K.fear + t.v * 0.75; if (d < R && R - d > best) { best = R - d; o = t; } } return o; }
  private floor(f: Flock, x: number, z: number): number { return f.fix ? f.y : groundHeight(this.m, x, z); }

  update(dt: number, cam: THREE.Vector3, hour: number): void {
    dt = Math.min(dt, 0.1); this.t += dt; const night = hour > 22 || hour < 4.6; for (const k of this.sets.keys()) { const q = this.n.get(k); if (q) q[0] = q[1] = q[2] = 0; else this.n.set(k, [0, 0, 0]); }
    for (const f of this.flocks) {
      const d = Math.hypot(f.x - cam.x, f.z - cam.z) - f.r, on = d < (f.sky ? 190 : 120) && dt > 0; if (!on) { if (f.on) { f.on = false; f.alarm = 0; if (!f.sky) for (const b of f.L) if (b.st) this.home(f, b); } if (dt > 0 || d >= 120) continue; } f.on = true;
      if (f.alarm) { f.alarm += dt; if (f.alarm > 3) f.alarm = 0; } if ((f.snd -= dt) <= 0) { f.snd = rnd(7, 22); const b = f.L[Math.floor(Math.random() * f.L.length)]!; if (b.K.snd && d < 45 && !(night && !b.K.night)) this.onSound(b.K.snd, b.x, b.y + 0.4, b.z, 0.5); }
      for (const b of f.L) { if (night && !b.K.night) continue; if (b.K.fly) this.stepBird(f, b, dt); else this.stepWalker(f, b, dt); this.draw(b, d > 60); }
      for (const b of f.L) { const q = Math.hypot(b.x - cam.x, b.y - cam.y, b.z - cam.z); if (q < (this.nara.get(b.k) ?? 1e9)) this.nara.set(b.k, q); }
    }
    for (const [k, s] of this.sets) { const [a, c, l] = this.n.get(k)!, q = (this.nara.get(k) ?? 1e9) * (KINDS[k]!.head ? 1 : 2.4), L = q < 26 ? 0 : q < 60 ? 1 : 2; const put = (me: THREE.InstancedMesh | undefined, n: number) => { if (!me) return; const lv = me.userData.lv as THREE.BufferGeometry[] | undefined; if (lv && me.geometry !== lv[L]) me.geometry = lv[L]!; me.count = n; me.visible = n > 0; if (n) { me.instanceMatrix.clearUpdateRanges(); me.instanceMatrix.addUpdateRange(0, n * 16); me.instanceMatrix.needsUpdate = true; } }; put(s.body, a); put(s.head, a); put(s.leg, l); put(s.fly, c); put(s.wl, c); put(s.wr, c); } this.nara.clear();
  }
  private home(f: Flock, b: Beast): void { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * f.r; b.x = f.x + Math.sin(a) * q; b.z = f.z + Math.cos(a) * q; b.y = this.floor(f, b.x, b.z); b.st = 0; b.t = rnd(0, 3); b.act = 0; b.roll = 0; b.vx = b.vy = b.vz = 0; }
  private spot(f: Flock, b: Beast): void { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * f.r; b.tx = f.x + Math.sin(a) * q; b.tz = f.z + Math.cos(a) * q; }

  private stepBird(f: Flock, b: Beast, dt: number): void {
    b.ph += dt; if (b.st === 0) {
      const o = this.danger(b); if (o && !f.alarm) { f.alarm = 1e-6; f.ax = o.x; f.az = o.z; for (const q of f.L) q.dl = q === b ? 0 : 0.05 + Math.random() * 0.45; } if (f.alarm && f.alarm > b.dl) { b.st = 1; b.t = rnd(8, 16); const dx = b.x - f.ax, dz = b.z - f.az, l = Math.hypot(dx, dz) || 1; b.vx = (dx / l) * 2.4 + rnd(-1, 1); b.vz = (dz / l) * 2.4 + rnd(-1, 1); b.vy = rnd(2.6, 4); b.oa = Math.atan2(dx, dz); b.or = rnd(7, 15); b.oh = rnd(6, 11); b.sp = rnd(6.4, 8.6); b.od = Math.random() < 0.5 ? -1 : 1; if (b.dl < 0.12) this.onSound('flutter', b.x, b.y + 0.4, b.z, 0.7); return; }
      b.t -= dt; b.roll = 0; if (b.act === 1) { const dx = b.tx - b.x, dz = b.tz - b.z, l = Math.hypot(dx, dz); if (l < 0.08 || b.t < -5) { b.act = 0; b.t = rnd(0.4, 2); } else { b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 8, dt); b.x += Math.sin(b.yaw) * b.K.v * dt; b.z += Math.cos(b.yaw) * b.K.v * dt; b.y = this.floor(f, b.x, b.z); b.tilt = Math.sin(b.ph * 14) * 0.06; } } else if (b.act === 2) { b.tilt = Math.max(0, Math.sin(b.ph * 9)) * 0.85; if (b.t < 0) { b.act = 0; b.t = rnd(0.5, 2.4); } } else { b.tilt = damp(b.tilt, 0, 10, dt); if (b.t < 0) { const q = Math.random(); if (q < 0.42) { b.act = 2; b.t = rnd(0.7, 2.2); } else if (q < 0.8) { b.act = 1; b.t = 0; this.spot(f, b); } else { b.yaw += rnd(-1.2, 1.2); b.t = rnd(0.6, 2.6); } } } return;
    }
    let tx: number, ty: number, tz: number, v = b.sp; if (b.st === 1) { b.oa += ((b.od * v) / b.or) * dt; tx = f.x + Math.sin(b.oa) * b.or; tz = f.z + Math.cos(b.oa) * b.or; ty = f.y + b.oh + Math.sin(b.ph * 0.6) * 1.3; if (!f.sky && (b.t -= dt) < 0) { if (this.threats.some((q) => Math.hypot(q.x - f.x, q.z - f.z) < f.r + 7)) b.t = 3; else { b.st = 2; this.spot(f, b); } } } else { tx = b.tx; tz = b.tz; ty = this.floor(f, tx, tz); const l = Math.hypot(tx - b.x, ty - b.y, tz - b.z); v = clamp(l * 1.25, 0.8, b.sp); if (l < 0.14) { b.st = 0; b.x = tx; b.y = ty; b.z = tz; b.t = rnd(0.5, 2); b.act = 0; b.tilt = 0; b.roll = 0; return; } if (f.alarm) { b.st = 1; b.t = rnd(5, 9); } }
    const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, l = Math.hypot(dx, dy, dz) || 1, a = Math.min(1, dt * (b.st === 2 ? 3.4 : 1.9)); b.vx += ((dx / l) * v - b.vx) * a; b.vy += ((dy / l) * v - b.vy) * a; b.vz += ((dz / l) * v - b.vz) * a; b.x += b.vx * dt; b.y = Math.max(b.y + b.vy * dt, f.y - 0.1); b.z += b.vz * dt; const h = Math.hypot(b.vx, b.vz), y0 = b.yaw; if (h > 0.3) b.yaw = dampAngle(b.yaw, Math.atan2(b.vx, b.vz), 7, dt); let w = b.yaw - y0; while (w > Math.PI) w -= TAU; while (w < -Math.PI) w += TAU; b.roll = damp(b.roll, clamp((-w / Math.max(dt, 1e-3)) * 0.42, -0.8, 0.8), 5, dt); b.tilt = damp(b.tilt, clamp(-Math.atan2(b.vy, Math.max(1, h)) * 0.7, -0.7, 0.5), 6, dt);
  }
  private stepWalker(f: Flock, b: Beast, dt: number): void {
    const o = this.danger(b), duck = b.k.startsWith('duck'), big = !!b.K.head; let v = 0; b.t -= dt; if ((o || (f.alarm && !duck && f.alarm > b.dl)) && b.act !== 3) { b.act = 3; b.t = rnd(0.9, 2); const ax = o ? o.x : f.ax, az = o ? o.z : f.az, a = Math.atan2(b.x - ax, b.z - az) + rnd(-0.6, 0.6); b.tx = b.x + Math.sin(a) * 5; b.tz = b.z + Math.cos(a) * 5; const q = Math.hypot(b.tx - f.x, b.tz - f.z), R = f.r * 1.25; if (q > R) { b.tx = f.x + ((b.tx - f.x) / q) * R; b.tz = f.z + ((b.tz - f.z) / q) * R; } if (b.K.snd && !big && Math.random() < 0.5) this.onSound(b.K.snd, b.x, b.y + 0.3, b.z, 0.7); }
    if (b.act === 1 || b.act === 3) { const dx = b.tx - b.x, dz = b.tz - b.z, l = Math.hypot(dx, dz); v = b.act === 3 ? b.K.run : b.K.v; if (l < (big ? 0.4 : 0.1) || b.t < (b.act === 3 ? 0 : -14)) { b.act = 0; b.t = rnd(0.5, 3); v = 0; } else { const ny = dampAngle(b.yaw, Math.atan2(dx, dz), b.act === 3 ? 7 : big ? 1.6 : 4, dt); b.yaw = ny; } } else if (b.t < 0) { const q = Math.random(); if (q < (big ? 0.75 : 0.5) && !duck) { b.act = 2; b.t = big ? rnd(6, 16) : rnd(0.8, 2.6); } else if (q < 0.9 || duck) { b.act = 1; b.t = 0; this.spot(f, b); } else { b.act = 0; b.t = rnd(1, 4); } }
    b.sp = damp(b.sp, v, big ? 4 : 9, dt); if (b.sp > 0.01) { let nx = b.x + Math.sin(b.yaw) * b.sp * dt, nz = b.z + Math.cos(b.yaw) * b.sp * dt; if (big) for (const q of f.L) if (q !== b) { const dx = nx - q.x, dz = nz - q.z, l = Math.hypot(dx, dz), R = b.k.startsWith('cow') ? 1.7 : 0.95; if (l < R && l > 0.01) { nx += (dx / l) * (R - l) * 0.5; nz += (dz / l) * (R - l) * 0.5; } } b.x = nx; b.z = nz; b.y = this.floor(f, nx, nz); } b.ph += dt * (big ? 1 : 1.4) + b.sp * dt * (big ? (b.k.startsWith('cow') ? 4.4 : 7) : 13);
    if (duck) { b.y = f.y + Math.sin(this.t * 1.7 + b.s * 90) * 0.012; b.tilt = 0; b.roll = Math.sin(this.t * 1.3 + b.s * 70) * 0.03; } else if (!big) b.tilt = b.act === 2 ? damp(b.tilt, 0.35 + Math.max(0, Math.sin(b.ph * 6)) * 0.55, 18, dt) : damp(b.tilt, Math.sin(b.ph) * 0.05 * Math.min(1, b.sp), 10, dt); else b.hd = damp(b.hd, b.act === 2 ? 1.1 + Math.sin(this.t * 2.2 + b.ph) * 0.05 : b.act === 3 ? -0.15 : 0.05, 2.6, dt);
  }
  private draw(b: Beast, far: boolean): void {
    const s = this.sets.get(b.k)!, n = this.n.get(b.k)!; E.set(b.tilt, b.yaw, b.roll); Q.setFromEuler(E); P.set(b.x, b.y, b.z); S.setScalar(b.s); M.compose(P, Q, S);
    if (b.st) { const i = n[1]++, dove = b.k !== 'gull', up = b.vy > 0.6 || b.st === 2 || dove, gl = !up && Math.sin(this.t * 0.45 + b.ph * 0.13) < 0.72, f = this.t * (dove ? 34 : up ? 19 : 11) + b.s * 200, a = gl ? 0.1 + Math.sin(this.t * 1.4 + b.s * 90) * 0.06 : Math.sin(f) * (dove ? 0.95 : 0.7) + 0.12; s.fly!.setMatrixAt(i, M); M3.multiplyMatrices(M, M2.makeRotationZ(a).setPosition(0.045, 0.03, 0.02)); s.wl!.setMatrixAt(i, M3); M3.multiplyMatrices(M, M2.makeRotationZ(-a).setPosition(-0.045, 0.03, 0.02)); s.wr!.setMatrixAt(i, M3); return; }
    const i = n[0]++; if (b.K.head) { const bob = Math.abs(Math.sin(b.ph)) * 0.02 * Math.min(1, b.sp * 2); M.multiply(M2.makeTranslation(0, bob, 0)); } s.body.setMatrixAt(i, M); if (b.K.head) { huvud(M2, b.K.head, b.hd); M3.multiplyMatrices(M, M2); s.head!.setMatrixAt(i, M3); } if (b.K.leg && !(far && !b.K.head)) b.K.leg[1].forEach(([x, y, z], j) => { const w = Math.min(1, b.sp * 2.2), a = Math.sin(b.ph + (j % 4 < 2 ? j * Math.PI : j * Math.PI + 1.4)) * 0.48 * w; M3.multiplyMatrices(M, M2.makeRotationX(a - b.tilt * (b.K.head ? 0 : 1)).setPosition(x, y, z)); s.leg!.setMatrixAt(n[2]++, M3); });
  }
}
