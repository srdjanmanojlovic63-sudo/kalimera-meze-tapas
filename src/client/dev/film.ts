/** Utvecklingsvy: filmar spelet. Världen, bilden och ljudet följer filmens egen klocka, hur lång tid varje bildruta än tar att rita. Manuset ligger i tools/film/. */
import { isar } from '../../shared/data/delar.ts';
import * as THREE from 'three';
import { clamp, damp, fwdX, fwdZ, smooth, wrapAngle, yawTo } from '../../shared/math.ts';
import { CARS } from '../../shared/data/cars.ts';
import { DEFAULT_LOOK, randomLook, sanitizeLook, type Look } from '../../shared/data/look.ts';
import { PROTO, type Hello, type ToClient, type ToServer } from '../../shared/net/proto.ts';
import { Room, type Cl } from '../../shared/net/room.ts';
import * as BASE from '../../shared/sim/base.ts';
import * as ECON from '../../shared/sim/econ.ts';
import { mk } from '../../shared/sim/inv.ts';
import { newMove, noInput, B_AIM, B_CROUCH, B_FIRE, B_JUMP, B_SPRINT, type Input } from '../../shared/sim/move.ts';
import { carSpeed } from '../../shared/sim/drive.ts';
import { COP, CRIME, S_BAG, S_MASK, S_VEST, type Actor, type Car, type Team } from '../../shared/sim/types.ts';
import { command, startUse } from '../../shared/sim/uses.ts';
import type { World } from '../../shared/sim/world.ts';
import { getMap, groundHeight, WATER_Y } from '../../shared/world/map.ts';
import { BAR, BEAT, STEMS, TAIL, type Stem } from '../audio/music.ts';
import { itemMesh } from '../models/items.ts';
import { Character } from '../char/character.ts';
import { loadFonts } from '../fonts.ts';
import { Game } from '../game/game.ts';
import { Input2 } from '../game/input.ts';
import type { Link } from '../game/link.ts';
import { loadSettings } from '../game/settings.ts';
import { Sfx } from '../game/sfx.ts';
import { Gfx, type Quality } from '../render/gfx.ts';
import { buildIcons } from '../ui/icons3d.ts';
import { Ingame } from '../ui/ingame.ts';
import { Portraits } from '../ui/portrait.ts';
import { mapImage } from '../ui/mapview.ts';
import css from '../ui/style.css';

const riktig = performance.now.bind(performance), FPS = 30, DT = 1 / FPS;
let T = 0, filmar = false; performance.now = () => (filmar ? T : riktig());

/** Spelvärlden körs på sidan i stället för i en tråd, ett steg per bildruta. */
class Inre implements Link {
  on: (m: ToClient) => void = () => {}; lost: (why: string) => void = () => {}; readonly local = true; room: Room; private cl: Cl; private ko: ToClient[] = []; private pa = false;
  constructor(h: Hello) { this.room = new Room('FILM', { mode: 'sandbox', days: 9, target: 9999, size: 8, bots: false, ...h.opt, solo: true }, h.save); const c = this.room.join({ send: (m) => { const k = structuredClone(m); if (this.pa) this.on(k); else this.ko.push(k); } }, h); if (typeof c === 'string') throw new Error(c); this.cl = c; }
  get w(): World { return this.room.w; }
  get me(): Actor { return this.cl.a; }
  send(m: ToServer): void { this.room.msg(this.cl, m); }
  tick(): void { if (!this.pa) { this.pa = true; for (const m of this.ko) this.on(m); this.ko = []; } this.room.tick(); }
  close(): void { /* inget att stänga */ }
}

type P2 = [number, number]; type P3 = [number, number, number];
/** En figur eller förare som följer manuset. */
export class Roll {
  mx = 0; mz = 0; yaw: number; pitch = 0; b = 0; vag: P2[] = []; fart = 0.5; sikte: P3 | null = null; vand: number | null = null; hand = false; mal = 0; bromsa = false; stanna = 0; slapp = 1.6; private seq = 1;
  constructor(private w: World, public a: Actor) { this.yaw = a.yaw; }
  get x(): number { return this.a.mv.x; } get y(): number { return this.a.mv.y; } get z(): number { return this.a.mv.z; }
  /** Går längs punkterna. fart 0–1, över 1 = spring. */
  ga(v: P2[], fart = 0.5): this { this.vag = v.slice(); this.fart = fart; return this; }
  /** Det som hålls i handen. Vapen kan ha delar: "rifle#rdl". */
  hall(sak: string, n = 1, d?: number): this { const [k, m] = isar(sak), I = this.a.inv; let i = I.findIndex((q, j) => j < 6 && q?.k === k && q.m === m); if (i < 0) { i = Math.max(0, I.findIndex((q, j) => j < 6 && !q)); I[i] = mk(k, n, d, m); } this.a.sel = i; this.w.mark('A', this.a.id); return this; }
  tom(): this { this.a.sel = -1; return this; }
  se(x: number, y: number, z: number): this { this.sikte = [x, y, z]; return this; }
  mot(x: number, z: number): this { this.vand = yawTo(this.x, this.z, x, z); return this; }
  knapp(b: number, pa = true): this { this.b = pa ? this.b | b : this.b & ~b; return this; }
  gest(n: number, sek = 6): this { this.a.emote = n; this.a.emT = sek; return this; }
  plats(x: number, z: number, yaw?: number, y?: number): this { this.a.mv = newMove(x, y ?? this.w.col.ground(x, z, 0.3, (y ?? groundHeight(this.w.m, x, z)) + 1.2).y, z); if (yaw !== undefined) { this.yaw = this.a.yaw = yaw; this.vand = yaw; } this.a.hist = []; return this; }
  bil(c: Car, plats = 0): this { this.w.enterCar(this.a, c, plats); return this; }
  tick(): void {
    const a = this.a, i: Input = noInput(); i.s = ++this.seq + a.seq * 0; if (i.s <= a.seq) i.s = this.seq = a.seq + 1; i.rt = this.w.t; let mx = this.mx, mz = this.mz, b = this.b;
    if (a.car && a.seat === 0) { const c = this.w.cars.get(a.car)!; if (this.vag.length) [mx, mz, b] = this.kor(c, b); i.yaw = c.yaw; i.ay = c.yaw; }
    else {
      if (this.vag.length) { const [x, z] = this.vag[0]!, dx = x - a.mv.x, dz = z - a.mv.z, d = Math.hypot(dx, dz); if (d < 0.35 + this.fart * 0.25) { this.vag.shift(); } if (this.vag.length) { const y = yawTo(0, 0, dx, dz); if (!this.sikte) this.vand = y; const r = wrapAngle(y - this.yaw), f = Math.min(1, this.fart); mz = Math.cos(r) * f; mx = -Math.sin(r) * f; if (this.fart > 1) b |= B_SPRINT; } }
      let mal = this.vand ?? this.yaw; if (this.sikte) { const e = this.w.eye(a), dx = this.sikte[0] - e.x, dy = this.sikte[1] - e.y, dz = this.sikte[2] - e.z; mal = yawTo(0, 0, dx, dz); this.pitch = damp(this.pitch, Math.atan2(dy, Math.hypot(dx, dz)), 10, DT); } else this.pitch = damp(this.pitch, 0, 6, DT);
      this.yaw = wrapAngle(this.yaw + clamp(wrapAngle(mal - this.yaw), -7 * DT, 7 * DT)); i.yaw = i.ay = this.yaw; i.pitch = i.ap = this.pitch;
    }
    i.mx = mx; i.mz = mz; i.b = b; a.q.push(i);
  }
  /** Styr bilen mot en punkt en bit fram på vägen. */
  private kor(c: Car, b: number): [number, number, number] {
    const v = this.vag, sp = carSpeed(c), ser = clamp(4.5 + Math.abs(sp) * 0.42, 5, 17); while (v.length > 1) { const [x, z] = v[0]!, [x1, z1] = v[1]!; const ex = x1 - x, ez = z1 - z, L = ex * ex + ez * ez || 1, t = ((c.x - x) * ex + (c.z - z) * ez) / L; if (t > 1 || Math.hypot(v[1]![0] - c.x, v[1]![1] - c.z) < 3) v.shift(); else break; }
    let kvar = ser, px = c.x, pz = c.z, tx = v[v.length - 1]![0], tz = v[v.length - 1]![1]; if (v.length > 1) { const [x, z] = v[0]!, [x1, z1] = v[1]!, ex = x1 - x, ez = z1 - z, L = ex * ex + ez * ez || 1, t = clamp(((c.x - x) * ex + (c.z - z) * ez) / L, 0, 1); px = x + ex * t; pz = z + ez * t; } for (let k = v.length > 1 ? 1 : 0; k < v.length; k++) { const [x, z] = v[k]!, d = Math.hypot(x - px, z - pz); if (d >= kvar) { tx = px + ((x - px) / d) * kvar; tz = pz + ((z - pz) / d) * kvar; break; } kvar -= d; px = x; pz = z; tx = x; tz = z; }
    const fel = wrapAngle(yawTo(c.x, c.z, tx, tz) - c.yaw), slut = Math.hypot(v[v.length - 1]![0] - c.x, v[v.length - 1]![1] - c.z), D = CARS[c.k]!; let vill = this.mal || D.top; if (this.stanna) vill = Math.min(vill, Math.sqrt(2 * 8 * Math.max(0, slut - this.stanna))); const mz = clamp((vill - sp) * 0.5, -1, 1); if (this.hand) b |= B_JUMP; if (this.stanna && slut < this.stanna + 0.6) return [0, sp > 0.4 ? -1 : 0, b]; return [clamp(-fel * this.slapp * (1 + Math.abs(sp) * 0.02), -1, 1), mz, b];
  }
}

/** Mjuk bana genom punkterna. t går från 0 till 1. */
export function bana(P: P3[], t: number): P3 { const n = P.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i; const p = (k: number) => P[clamp(k, 0, n)]!; const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return [0, 1, 2].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * u + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * u * u + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * u * u * u)) as P3; }

async function main(): Promise<void> {
  const q = new URLSearchParams(location.search), W = window as unknown as Record<string, unknown>; const cv = document.createElement('canvas'); cv.id = 'c'; document.body.appendChild(cv); const sty = document.createElement('style'); sty.textContent = css; document.head.appendChild(sty); const uiEl = document.createElement('div'); uiEl.id = 'ui'; document.body.appendChild(uiEl); await loadFonts();
  const bw = Number(q.get('w') ?? 1280), bh = Number(q.get('h') ?? 720); const g = new Gfx(cv, getMap(), (q.get('q') as Quality) ?? 'high'); g.dynamic = false; await g.build(() => {}); const set = loadSettings(); set.music = 0; set.master = 1; const inp = new Input2(cv); inp.on = true;
  const link = new Inre({ t: 'hello', v: PROTO, name: 'Kamera', look: DEFAULT_LOOK, team: 1, tok: 'film', opt: { mode: 'sandbox', days: 9, target: 9999, size: 8, bots: false, seed: Number(q.get('seed') ?? 7), solo: true }, save: W.__save ?? undefined }), w = link.w;
  // Ljuden läggs på en tidslinje medan scenen spelas in. Först när den är klar räknas ljudspåret fram, i ett svep.
  const sek = Number(q.get('sek') ?? 6) + 1.2, sr = 48000, ljud = new OfflineAudioContext(2, Math.ceil(sek * sr), sr); let lt = 0; Object.defineProperty(ljud, 'state', { get: () => 'running' }); Object.defineProperty(ljud, 'currentTime', { get: () => lt });
  const vp = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value')!, satt = new WeakMap<AudioParam, number>(); Object.defineProperty(AudioParam.prototype, 'value', { configurable: true, get(this: AudioParam) { return satt.get(this) ?? vp.get!.call(this); }, set(this: AudioParam, v: number) { if (satt.has(this)) this.setValueAtTime(v, lt); else vp.set!.call(this, v); satt.set(this, v); } }); AudioNode.prototype.disconnect = () => {};
  (window as unknown as { AudioContext: unknown }).AudioContext = function () { return ljud; }; const sfx = new Sfx(set);
  const game = new Game(g, link, inp, sfx, set); W.game = game; W.gfx = g; W.THREE = THREE; const sla = window.setInterval(() => link.tick(), 33); await game.begin(() => {}); clearInterval(sla); g.resize(bw, bh, 1); cv.style.width = '100vw'; cv.style.height = '100vh'; let ui: Ingame | null = null;
  if (q.get('hud') === '1') { await buildIcons(g.r); mapImage(); ui = new Ingame(game, { por: new Portraits(g.r, { world: g.world.mat.world, depth: g.world.mat.depth }), quality: () => {}, volume: () => {}, hud: () => {}, auto: 'Hög', leave: () => {}, again: () => {}, save: () => {} }); ui.headless = true; game.ui = ui; uiEl.appendChild(ui.root); W.ui = ui; }

  const roller: Roll[] = [], efter: { t: number; f: () => void }[] = []; let kam: ((c: THREE.PerspectiveCamera, t: number) => void) | null = null, gomd = true, yaw = 0, n = 0, over: ((c: CanvasRenderingContext2D, t: number) => void) | null = null, fore: ((t: number) => void) | null = null; const duk = document.createElement('canvas'); duk.width = bw; duk.height = bh; const cx = duk.getContext('2d')!;
  Object.defineProperty(game.own, 'hide', { get: () => gomd, set: () => {} }); game.onCam = (c) => { if (!kam) return false; kam(c, F.t); c.updateMatrixWorld(true); const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); yaw = e.y; return true; };
  const rita0 = g.render.bind(g); g.render = (dt) => { fore?.(F.t); rita0(dt); };
  const ljudbild = sfx.frame.bind(sfx); sfx.frame = (dt, l, gg) => ljudbild(dt, kam ? { ...l, yaw } : l, gg);
  /** Sådant spelet gör "om en stund" ska ske i filmens tid. */
  const vanta = window.setTimeout.bind(window), iFilm = (f: () => void) => { const o = window.setTimeout; (window as unknown as { setTimeout: unknown }).setTimeout = (h: () => void, ms = 0) => { efter.push({ t: T + ms, f: h }); return 0; }; try { f(); } finally { window.setTimeout = o; } };
  let fro = 12345; const slump = () => { fro = (fro * 1664525 + 1013904223) | 0; return (fro >>> 0) / 4294967296; };
  const F = {
    THREE, w, game, g, me: link.me, room: link.room, cv, t: 0, ui, base: BASE, econ: ECON, command, Character, mk, sfx, look: randomLook, lookAv: (l: Partial<Look>) => sanitizeLook({ ...DEFAULT_LOOK, ...l }), startUse, WATER_Y, CRIME, COP, S_BAG, S_MASK, S_VEST, B: { AIM: B_AIM, CROUCH: B_CROUCH, FIRE: B_FIRE, JUMP: B_JUMP, SPRINT: B_SPRINT }, clamp, damp, smooth, wrapAngle, yawTo, fwdX, fwdZ, bana, mark: (x: number, z: number) => groundHeight(w.m, x, z), golv: (x: number, z: number, y = 50) => w.col.ground(x, z, 0.3, y).y,
    /** en lös sak i bild: påsar på en disk, sedelbuntar */ vara: (k: string, x: number, y: number, z: number, ry = 0) => { const m = new THREE.Mesh(itemMesh(k), g.world.mat.world); m.userData.depth = g.world.mat.depth; m.position.set(x, y, z); m.rotation.y = ry; g.scene.add(m); return m; },
    /** Ny figur i manuset. */
    roll(team: Team, namn: string, look: Partial<Look> | number, x: number, z: number, y0?: number): Roll { const L = typeof look === 'number' ? randomLook(look) : sanitizeLook({ ...DEFAULT_LOOK, ...look }); const a = w.addPlayer(team, namn, L, false); a.key = 'film' + a.id; a.inv.fill(null); a.sel = -1; const r = new Roll(w, a); r.plats(x, z, y0); roller.push(r); return r; },
    bil(k: string, x: number, z: number, vrid: number, farg = 0): Car { const c = w.addCar(k, x, z, vrid, farg); return c; },
    kamera(f: (c: THREE.PerspectiveCamera, t: number) => void): void { kam = f; }, over(f: typeof over): void { over = f; }, /** Sista chansen att ändra något innan bilden ritas, till exempel lägga till filmljus i g.lights. */ fore(f: typeof fore): void { fore = f; }, visaMig(p: boolean): void { gomd = !p; },
    /** Ställer kameran: plats, riktpunkt, bildvinkel, lutning. */
    rikta(c: THREE.PerspectiveCamera, p: P3, t: P3, fov = 50, lut = 0): void { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...t); if (lut) c.rotateZ(lut); c.rotation.order = 'YXZ'; c.rotation.setFromQuaternion(c.quaternion, 'YXZ'); if (Math.abs(c.fov - fov) > 1e-3) { c.fov = fov; c.updateProjectionMatrix(); } const m = link.me.mv; m.x = p[0]; m.z = p[2]; m.y = groundHeight(w.m, p[0], p[2]); m.vx = m.vy = m.vz = 0; link.me.hist = []; },
    /** Liten oro i handen som håller kameran. */
    hand(t: number, k: number): P3 { return [k * (Math.sin(t * 1.7) + 0.5 * Math.sin(t * 3.1 + 1)), k * (Math.sin(t * 2.3 + 2) + 0.4 * Math.sin(t * 4.7)), k * Math.sin(t * 1.3 + 4)]; },
    tid(h: number): void { w.time = (((h - 6 + 24) % 24) / 24) * 720; const f = h >= 6 && h < 21 ? ((h - 6) / 15) * 0.625 : 0.625 + ((((h - 21 + 24) % 24) / 9) * 0.375); w.time = f * 720; w.hour = h; }, vader(regn: number, vat: number, moln: number): void { w.rainW = regn; w.rain = regn; w.rainT = 1e6; w.wet = vat; w.cloud = moln; g.rain = regn; g.wet = vat; g.cloud = moln; },
    /** Kör världen utan att rita, till exempel för att figurer ska hinna på plats. */
    spola(s: number, varje?: () => void): void { const N = Math.round(s * FPS); for (let i = 0; i < N; i++) { for (const r of roller) r.tick(); varje?.(); link.tick(); T += 1000 * DT; } },
  };
  W.F = F; W.vanta = vanta;
  /** Kör en bildruta: värld, figurer, ljud och bild. */
  const ruta = (scen: { varje?: (n: number, t: number) => void }, rita: boolean): void => { iFilm(() => { T += 1000 * DT; for (let i = efter.length - 1; i >= 0; i--) if (efter[i]!.t <= T) { const e = efter.splice(i, 1)[0]!; e.f(); } scen.varje?.(n, F.t); for (const r of roller) r.tick(); link.tick(); if (!rita) { const o = g.render; g.render = () => { fore?.(F.t); }; try { game.frame(DT); } finally { g.render = o; } } else game.frame(DT); }); };
  /** Filmar en scen. Varje bildruta lämnas till spara(nummer, bild). */
  W.filma = async (namn: string, rutor: number, bara?: number[]): Promise<string> => {
    const S = (W.SCENER as Record<string, { start: (f: typeof F) => void | Promise<void>; varje?: (n: number, t: number) => void; inled?: number }>)[namn]!; const spara = W.spara as (n: number, d: string) => Promise<void>; Math.random = slump; await S.start(F); filmar = true; T = riktig(); sfx.start(); await sfx.warm(); const roster = sfx as unknown as { voices: number };
    const inled = S.inled ?? 12; n = -inled; F.t = -inled * DT; for (; n < 0; n++) { F.t = n * DT; roster.voices = 99; /* bara slingor under inledningen */ ruta(S, n >= -3); } /* världen och ljuset hinner sätta sig */ (game as unknown as { fade: number }).fade = 0;
    const t0 = riktig(); for (n = 0; n < rutor; n++) { F.t = lt = n * DT; roster.voices = 0; const rita = !bara || bara.includes(n); ruta(S, rita); if (rita) { cx.globalAlpha = 1; cx.drawImage(cv, 0, 0, bw, bh); over?.(cx, F.t); await spara(n, duk.toDataURL('image/jpeg', 0.95)); } }
    const b = await ljud.startRendering(); W.wav = wav(b); return `${rutor} rutor på ${Math.round((riktig() - t0) / 100) / 10} s`;
  };
  /** Filmens musik: varje slinga får sin egen styrka över tiden, [slinga, [[takt, styrka], …]]. engang lägger till enstaka ljud (svep, smällar) ovanpå. */
  W.musik = async (takter: number, spar: [string, P2[]][], engang?: (c: OfflineAudioContext, ut: AudioNode, takt: number, slag: number) => void): Promise<void> => { const len = takter * BAR + 3, c = new OfflineAudioContext(2, Math.ceil(len * sr), sr), ut = c.createDynamicsCompressor(); ut.threshold.value = -10; ut.ratio.value = 4; ut.connect(c.destination); const LEN = BAR * 8; for (const [k, P] of spar) { const s = STEMS[k] as Stem, o = new OfflineAudioContext(2, Math.ceil((LEN + TAIL) * sr), sr), gn = o.createGain(); gn.connect(o.destination); s(o, gn); const b = await o.startRendering(), v = c.createGain(); v.gain.setValueAtTime(P[0]![1], 0); for (const [t, x] of P) v.gain.linearRampToValueAtTime(x, Math.max(0.001, t * BAR)); v.connect(ut); for (let i = 0; i * LEN < takter * BAR; i++) { const src = c.createBufferSource(); src.buffer = b; src.connect(v); src.start(i * LEN); } } engang?.(c, ut, BAR, BEAT); W.wav = wav(await c.startRendering()); };
  W.ready = true;
}
/** 16-bitars wav som text. */
function wav(b: AudioBuffer): string { const n = b.length, L = b.getChannelData(0), R = b.getChannelData(b.numberOfChannels > 1 ? 1 : 0), d = new DataView(new ArrayBuffer(44 + n * 4)); const s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) d.setUint8(o + i, t.charCodeAt(i)); }; s(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, b.sampleRate, true); d.setUint32(28, b.sampleRate * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) { d.setInt16(44 + i * 4, clamp(L[i]!, -1, 1) * 32767, true); d.setInt16(46 + i * 4, clamp(R[i]!, -1, 1) * 32767, true); } const u = new Uint8Array(d.buffer); let o = ''; for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(o); }
main().catch((e) => { (window as unknown as Record<string, unknown>).fail = String(e?.stack ?? e); console.error(e); });
