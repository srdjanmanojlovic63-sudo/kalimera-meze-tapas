/** Spelarnas hus i 3D: byggdelar och inredning som instanser, plus allt som rör sig (dörrar, fläktar, neon, plantor, kablar). */
import * as THREE from 'three';
import { APO3, DEPLOY, type PieceKind } from '../../shared/data/build.ts';
import { isRoof, krok } from '../../shared/sim/building.ts';
import type { DepInfo, PieceInfo } from '../../shared/net/proto.ts';
import type { CollisionWorld, Shape } from '../../shared/world/collide.ts';
import { F_SIGHT } from '../../shared/world/collide.ts';
import { clamp, damp } from '../../shared/math.ts';
import { hash2 } from '../../shared/rng.ts';
import { pieceGeo } from '../models/build.ts';
import { depGeo, grenGeo, plantGeo, plantStage } from '../models/deps.ts';
import { GANGJARN, HALVA } from '../models/lucka.ts';
import { ROR } from '../models/hem_extra.ts';
import { Geo } from './geo.ts';
import { G } from './glsl.ts';
import { signMaterial, worldMaterial } from './materials.ts';
import { Instancer } from './instanser.ts';
import { kablar } from './kablar.ts';
import { Arm, Oppnare, type Blad } from './robot.ts';
import { RorVy } from './rorpost.ts';
import type { DynLight, Gfx } from './gfx.ts';
import { plantPos } from '../../shared/sim/uses.ts';
import { NEON_LIGHT, posterAtlas, posterGeo, neonTexture } from './posters.ts';
/** Ljusfärgen: neon lyser i skyltens egen färg. */
const glow = (d: DepInfo): number => (d.k === 'neon' ? NEON_LIGHT[(d.v ?? d.id) % 5]! : DEPLOY[d.k]!.light!.c);

/** Eldstadens öppning, dit ljuset från elden flyttas (m framför kaminens mitt). */
const ELD_X = -0.13, ELD_Z = 0.46;
/** Elden fladdrar. */
const fladder = (t: number, id: number): number => 0.86 + 0.09 * Math.sin(t * 11.3 + id) * Math.sin(t * 5.1 + id * 2.3) + 0.07 * Math.sin(t * 23.7 + id * 1.7);

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), COL = new THREE.Color();
/** Så högt ovanför sin plats (m) en ny byggdel börjar. */
const FALL = 0.55;
const mat = (x: number, y: number, z: number, ry: number, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0): THREE.Matrix4 => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz));

interface Mover { k: string; g: THREE.Group; o: number; want: number; d: DepInfo; /** detaljnivå */ n?: number; spin?: THREE.Object3D; hinge?: THREE.Object3D; /** högra grindbladet */ blad?: THREE.Object3D; /** fälls upp i stället för att svänga */ lucka?: boolean; /** tunnelns schakt, syns bara när luckan står öppen */ ner?: THREE.Object3D; arm?: Arm; opp?: Oppnare }
export class Structures {
  inst: Instancer; group = new THREE.Group(); private mov = new Map<number, Mover>(); private deps = new Map<number, DepInfo>(); private pieces = new Map<number, PieceInfo>(); private wires: THREE.Mesh | null = null; private wireT = -1; private volT = -1; private time = 0; private lodT = 0; private dbl: THREE.ShaderMaterial; private post = new THREE.Group(); private pmat: THREE.ShaderMaterial | null = null; private region: { x0: number; z0: number; x1: number; z1: number } | null = null; /** rörposten */ readonly ror: RorVy; /** det som avgör hur kablar och rör går, per sak */ private drag = new Map<number, string>();
  constructor(private g: Gfx, private wm: THREE.Material, private dm: THREE.Material, private col: CollisionWorld) { this.inst = new Instancer(dm); this.dbl = worldMaterial({ double: true }); this.ror = new RorVy(g.glass, wm, dm); this.group.add(this.inst.group, this.post, this.ror.group); g.scene.add(this.group); g.lampor.col = col; g.lampor.former = (x0, z0, x1, z1) => col.query(x0, z0, x1, z1, []).filter((q) => q.own > 0 && !!(q.f & F_SIGHT) && this.stoppar(q.own)); }
  /** Stoppar saken lampljus? Husdelar, stängda dörrar, fönsterluckor, plank och murar gör det. Möbler gör det inte, för deras former är grövre än modellerna. */
  private stoppar(id: number): boolean { if (this.pieces.has(id)) return true; const k = this.deps.get(id)?.k ?? '', f = DEPLOY[k]; return !!f && (f.use === 'door' || !!f.link || k === 'shut' || (k === 'saljlucka' && !this.deps.get(id)!.on)); }

  /** Material och bilder som annars hade gjorts först när någon bygger något. */
  forbered(): [THREE.Material, boolean][] { this.pmat ??= signMaterial(posterAtlas()); return [[this.wm, true], [this.dbl, true], [this.dbl, false], [this.dm, true], [this.g.glass, true], [this.pmat, false]]; }
  piece(p: PieceInfo | null, id: number): void {
    const o = this.pieces.get(id); if (!o !== !p && this.deps.size) this.wireT = 0.15; this.touch((p ?? o)?.x, (p ?? o)?.z); if (!p) { this.pieces.delete(id); this.nya.delete('P' + id); this.inst.del('P' + id); return; } this.pieces.set(id, p);
    const h = p.hp / 100, v = 0.94 + 0.1 * hash2(p.id, 3); const rm = isRoof(p.k as PieceKind) ? this.spira(p) : 0; this.landa('P' + id, !o, (dy) => this.inst.set('P' + id, `${p.k}${p.g}.${rm}`, () => pieceGeo(p.k as PieceKind, p.g, rm), this.wm, mat(p.x, p.y + dy, p.z, p.yaw, 1, p.k === 'ramp' ? p.h ?? 1 : 1, 1), COL.setRGB(v * (0.5 + 0.5 * h), v * (0.42 + 0.58 * h), v * (0.4 + 0.6 * h))));
  }
  /** Hörnet där trekantstak möts får en spira. Ett tak bär den, och bara om det har grannar på båda sidor. */
  private spiror = new Map<string, number>();
  private spira(p: PieceInfo): number {
    const m = p.h ?? 0; if (p.k !== 'rooftri') return m; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), nk = [p.x + 2 * APO3 * s, p.y, p.z + 2 * APO3 * c].map((v) => Math.round(v * 2)).join(), a = this.spiror.get(nk), q = a === undefined ? undefined : this.pieces.get(a); const egen = q && q.id !== p.id && !((q.h ?? 0) & 3); if (m & 3) { if (a === p.id) this.spiror.delete(nk); return m; } if (egen) return m; this.spiror.set(nk, p.id); return m | 16;
  }
  private nya = new Map<string, { t: number; satt: (dy: number) => void }>(); private igang = false;
  /** Det som just byggts faller sista biten på plats i stället för att bara dyka upp. */
  private landa(id: string, ny: boolean, satt: (dy: number) => void): void { let n = this.nya.get(id); if (n) n.satt = satt; else if (ny && this.igang) this.nya.set(id, (n = { t: 0, satt })); satt(n ? FALL * (1 - n.t * n.t) : 0); }
  dep(d: DepInfo | null, id: number): void {
    const old = this.deps.get(id), drag = d ? [d.x.toFixed(2), d.y.toFixed(2), d.z.toFixed(2), d.yaw.toFixed(2), d.p > 0.3, d.cn, '', d.rr].join() : ''; if (this.drag.get(id) !== drag) { this.wireT = 0.15; if (d) this.drag.set(id, drag); else this.drag.delete(id); } if (!old || !d || (DEPLOY[d.k]!.light && (old.p > 0.3) !== (d.p > 0.3))) this.touch((d ?? old)?.x, (d ?? old)?.z, (d ?? old)?.k === 'flood' ? 14 : 5); if (!d) { this.deps.delete(id); this.clear(id); return; } this.deps.set(id, d);
    if (old && old.on !== d.on && this.stoppar(id)) this.g.lampor.andrat(d.x, d.z); const f = DEPLOY[d.k]!; const pw = !f.pw || f.pw > 0 ? d.on : d.p > 0.3; let v = 0, on = pw; const k = d.k;
    if (f.use === 'door' && k !== 'shut') { this.mover(d); return; } if (k === 'tunnel') { this.tunnel(d); return; }
    if (k === 'rig') { v = Math.min(4, d.n?.gpu ?? 0); on = d.p > 0.3; } else if (k === 'tank') v = Math.round(Math.min(1, (d.wtr ?? 0) / 400) * 5) / 5; else if (k === 'battery') v = Math.round((d.chg ?? 0) * 5) / 5; else if (k === 'rug' || k === 'sofa') v = d.v ?? id % 5; else if (k === 'plank' || k === 'mur') v = id % 3; else if (k === 'shut') { on = d.on; } else if (k === 'gen' || k === 'kamin') on = d.p > 0.3; else if (k === 'sensor') { on = d.p > 0.3; v = d.v ?? 0; } else if (k === 'panik' || k === 'saljlucka') v = d.v ?? 0; else if (k === 'dorrm') v = (this.pieces.get(d.pid ?? -1)?.k === 'garage' ? 1 : 0) + (d.v ? 2 : 0);
    if (!f.el && f.use !== 'door' && !f.light) on = true;
    this.landa('D' + id, !old, (dy) => this.inst.set('D' + id, `${k}|${on}|${v}`, () => depGeo(k, on, v), this.wm, mat(d.x, d.y + dy * (f.at === 'ceil' || f.at === 'wall' || f.at === 'karm' ? 0 : 0.6), d.z, d.yaw), COL.setScalar(0.55 + 0.45 * Math.min(1, d.hp / 100))));
    if (k === 'pane') this.inst.set(`D${id}g`, 'ruta', () => new THREE.PlaneGeometry(1.2, 1.0), this.g.glass, mat(d.x, d.y + 0.54, d.z, d.yaw)); else if (k === 'panorama') this.inst.set(`D${id}g`, 'storruta', () => new THREE.PlaneGeometry(2.36, 2.36), this.g.glass, mat(d.x, d.y + 1.25, d.z, d.yaw));
    if (k === 'kamin') { const c = Math.cos(d.yaw), n = Math.sin(d.yaw); this.inst.set(`D${id}g`, 'kaminruta', () => new THREE.PlaneGeometry(0.37, 0.31), this.g.glass, mat(d.x - 0.13 * c + 0.156 * n, d.y + 0.488, d.z + 0.13 * n + 0.156 * c, d.yaw)); const r = this.rokar.get(id); if (r) { r.on = d.p > 0.3; r.gras = !!d.v; } }
    if (k === 'vapen') d.sk?.forEach((q, i) => { const [x, y, z] = krok(d, i), u = (i % 2) * 0.016; this.inst.set(`D${id}v${i}`, 'vs:' + q, () => depGeo('vs:' + q), this.wm, mat(x + Math.sin(d.yaw) * u, y, z + Math.cos(d.yaw) * u, d.yaw)); });
    if (k === 'fan' || k === 'disco' || k === 'saljlucka') this.mover(d); else if (k === 'skord' || k === 'dorrm') this.robot(d); else if (k === 'neon') this.neon(d); else if (k === 'poster') this.poster(d);
    if (d.pl) d.pl.forEach((p, i) => { const q = `D${id}p${i}`; if (!p) { this.inst.del(q); return; } const st = plantStage(p.gr), sn = (p.g.charCodeAt(0) + p.g.charCodeAt(3)) % 4; const [x, z] = plantPos(d, i); const s = (0.88 + 0.24 * p.gr) * (0.93 + 0.14 * hash2(id, i)); const dry = p.w < 0.25 ? 0.72 : 1; this.inst.set(q, `pl${st}${sn}`, () => plantGeo(st, sn), this.dbl, mat(x, d.y + 0.375, z, hash2(id, i, 2) * 6.28, s, s * (p.w < 0.15 ? 0.86 : 1), s), COL.setRGB(dry * (p.w < 0.25 ? 1.25 : 1), dry, dry * 0.9)); });
    if (k === 'dryer') { const b = (d.n?.bud ?? 0) + (d.n?.weed ?? 0), n = Math.min(24, Math.ceil(b / 2)), c = Math.cos(d.yaw), s = Math.sin(d.yaw); for (let i = 0; i < 24; i++) { const q = `D${id}b${i}`; if (i >= n) { this.inst.del(q); continue; } const lx = -0.65 + (i % 6) * 0.26, lz = i % 12 < 6 ? 0.17 : -0.17, y = i < 12 ? 1.6 : 1.0; const dried = i < (d.n?.weed ?? 0) / 2; const slag = (i * 7) % 3; this.inst.set(q, `budd${slag}`, () => grenGeo(slag), this.dbl, mat(d.x + lx * c + lz * s, d.y + y, d.z - lx * s + lz * c, d.yaw + i * 2.1, 0.94 + 0.12 * hash2(id, i), 1, 1, 0, 0), dried ? COL.setRGB(1.12, 0.92, 0.66) : COL.setRGB(0.92, 1.12, 0.86)); } }
    if (k === 'packer') { const n = Math.min(8, d.n?.pack ?? 0); void n; }
  }
  private clear(id: number): void { const q = 'D' + id; this.nya.delete(q); this.inst.del(q); this.inst.del(q + 'g'); for (let i = 0; i < 4; i++) this.inst.del(`${q}p${i}`); for (let i = 0; i < 24; i++) this.inst.del(`${q}b${i}`); for (let i = 0; i < 6; i++) this.inst.del(`${q}v${i}`); for (let i = 0; i < (this.rorN.get(id) ?? 0); i++) this.inst.del(`${q}r${i}`); this.rorN.delete(id); this.rokar.delete(id); const m = this.mov.get(id); if (m) { this.group.remove(m.g); m.g.traverse((o) => { const me = o as THREE.Mesh; if (me.userData.own) { me.geometry.dispose(); ((me.material as THREE.ShaderMaterial).uniforms.uTex?.value as THREE.Texture | undefined)?.dispose(); (me.material as THREE.Material).dispose(); } }); this.mov.delete(id); } }
  private mover(d: DepInfo): Mover {
    let m = this.mov.get(d.id); if (!m) {
      const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; const mesh = (geo: THREE.BufferGeometry, x = 0) => { const me = new THREE.Mesh(geo, this.wm); me.userData.depth = this.dm; me.userData.lv = geo.userData.lv; me.position.x = x; return me; }; m = { k: d.k, g, o: d.on ? 1 : 0, want: 0, d };
      if (d.k === 'gdoor') { const h = mesh(depGeo('gdoor')); g.add(h); m.hinge = h; } else if (d.k === 'saljlucka') { const h = mesh(depGeo('jalusi')); h.position.z = 0.128; g.add(h); m.hinge = h; } else if (DEPLOY[d.k]!.link) { g.add(mesh(depGeo(d.k + 'p'))); for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.x = s * 1.76; h.add(mesh(depGeo(d.k + (s < 0 ? 'a' : 'b')))); g.add(h); if (s < 0) m.hinge = h; else m.blad = h; } } else if (d.k === 'fan') { const s = mesh(depGeo('fanblade')); s.position.set(0, 0.94, 0.06); g.add(s); m.spin = s; } else if (d.k === 'disco') { const s = mesh(depGeo('ball')); s.position.y = -0.38; g.add(s); m.spin = s; } else if (DEPLOY[d.k]!.at === 'lucka') { /* gångjärnen sitter vid stegen, i överkant */ const h = new THREE.Group(), q = mesh(depGeo(d.k)); h.position.set(0, 0.1, 0.54); q.position.set(0, -0.1, -0.54); h.add(q); g.add(h); m.hinge = h; m.lucka = true; } else { const h = new THREE.Group(); h.position.x = -0.53; h.add(mesh(depGeo(d.k), 0.53)); g.add(h); m.hinge = h; }
      this.group.add(g); this.mov.set(d.id, m);
    } m.d = d; m.want = d.on ? 1 : 0; return m;
  }
  /** Skördearmen och dörröppnaren rör sina leder själva. */
  private robot(d: DepInfo): void {
    let m = this.mov.get(d.id); if (m) { const o = m.d; m.d = d; if (o.x !== d.x || o.y !== d.y || o.z !== d.z || o.yaw !== d.yaw) { m.arm?.satt(d); m.opp?.satt(d); } else { if (m.arm) m.arm.d = d; if (m.opp) m.opp.d = d; } return; } const mk = (geo: THREE.BufferGeometry) => { const q = new THREE.Mesh(geo, this.wm); q.userData.depth = this.dm; q.userData.lv = geo.userData.lv; return q; };
    const arm = d.k === 'skord' ? new Arm(d, mk, this.col) : undefined, opp = arm ? undefined : new Oppnare(d, mk, this.pieces.get(d.pid ?? -1)?.k === 'garage'), g = (arm ?? opp!).g; m = { k: d.k, g, o: 0, want: 0, d, arm, opp }; this.group.add(g); this.mov.set(d.id, m);
  }
  /** Dörrbladet i samma karm som öppnaren. */
  private blad(pid: number | undefined): Blad | null { if (pid === undefined) return null; for (const m of this.mov.values()) if (m.d.pid === pid && m.hinge && DEPLOY[m.d.k]!.use === 'door') return { x: m.d.x, y: m.d.y, z: m.d.z, yaw: m.d.yaw, o: m.o, port: m.k === 'gdoor' }; return null; }
  /** Det som hördes i den här bilden: kapslar som far iväg och kommer fram, och saxen när den klipper. */
  readonly ljud: { k: string; x: number; y: number; z: number; v: number }[] = [];
  /** Tunnelluckan. Marken under den skärs bort medan den står öppen, så att man ser ner i schaktet. */
  private ej: THREE.ShaderMaterial | null = null;
  private tunnel(d: DepInfo): void {
    const v = d.v ?? 0; let m = this.mov.get(d.id); if (m && (m.d.v ?? 0) === v) { m.d = d; m.want = d.on ? 1 : 0; return; } const o = m?.o ?? (d.on ? 1 : 0); if (m) this.group.remove(m.g); if (!this.ej) { this.ej = worldMaterial(); this.ej.uniforms.uEj!.value = 1; }
    const g = new THREE.Group(), del = (k: string) => { const geo = depGeo(k, true, v), me = new THREE.Mesh(geo, this.ej!); me.userData.lv = geo.userData.lv; if (k !== 'tunnelschakt') me.userData.depth = this.dm; return me; }; g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; const h = new THREE.Group(), l = del('tunnellock'), ner = del('tunnelschakt'); h.position.set(0, GANGJARN, HALVA); l.position.set(0, -GANGJARN, -HALVA); h.add(l); ner.visible = false; g.add(del('tunnelkarm'), h, ner); m = { k: 'tunnel', g, o, want: d.on ? 1 : 0, d, hinge: h, lucka: true, ner }; this.group.add(g); this.mov.set(d.id, m);
  }
  private neon(d: DepInfo): void { const m = this.mov.get(d.id); if (m && m.d.txt === d.txt && m.d.on === d.on && (m.d.p > 0.3) === (d.p > 0.3)) { m.d = d; return; } if (m) { const s = this.inst; void s; this.group.remove(m.g); this.mov.delete(d.id); } const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; const tex = neonTexture(d.txt || 'RAZZIA', (d.v ?? d.id) % 5); const geo = new THREE.PlaneGeometry(1.52, 0.5); const n = geo.getAttribute('position').count; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = d.p > 0.3 ? 6 : 0.12; a[i * 4 + 1] = d.hp < 50 ? 0.7 : 0; } geo.setAttribute('aSig', new THREE.BufferAttribute(a, 4)); const me = new THREE.Mesh(geo, signMaterial(tex)); me.position.z = 0.012; me.renderOrder = 21; me.userData.own = true; g.add(me); this.group.add(g); this.mov.set(d.id, { k: 'neon', g, o: 0, want: 0, d }); }
  private poster(d: DepInfo): void { if (this.mov.has(d.id)) return; if (!this.pmat) this.pmat = signMaterial(posterAtlas()); const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; const me = new THREE.Mesh(posterGeo((d.v ?? 0) % 8), this.pmat); me.position.z = 0.004; me.renderOrder = 21; g.add(me); this.group.add(g); this.mov.set(d.id, { k: 'poster', g, o: 0, want: 0, d }); }

  // ---------- Kablar ----------
  private buildWires(): void { if (this.wires) { this.group.remove(this.wires); this.wires.geometry.dispose(); this.wires = null; } const g = kablar(this.deps, [...this.pieces.values()], this.col); if (g) { this.wires = new THREE.Mesh(g.build(), this.wm); this.wires.userData.depth = this.dm; this.wires.userData.reach = 2; this.group.add(this.wires); } this.ror.bygg(this.deps, [...this.pieces.values()], this.col); }

  // ---------- Skorstenar ----------
  /** Toppen på varje kamins skorsten, där röken kommer ut. gras = det brinner gräs, och då blir röken grön. */
  readonly rokar = new Map<number, { x: number; y: number; z: number; on: boolean; gras: boolean; acc: number }>(); private rorN = new Map<number, number>();
  /** Röret går rakt upp genom allt som är byggt ovanför kaminen och slutar en bit över det översta taket. */
  private skorsten(d: DepInfo): void {
    const q = `D${d.id}r`, c = Math.cos(d.yaw), n = Math.sin(d.yaw), x = d.x + ROR.x * c + ROR.z * n, z = d.z - ROR.x * n + ROR.z * c, y0 = d.y + ROR.y, L: { u: number; o: number; s: Shape }[] = []; let top = y0 + 1.25, i = 0; const satt = (k: string, m: THREE.Matrix4) => this.inst.set(q + i++, k, () => depGeo(k), this.wm, m);
    for (const s of this.col.query(x - 0.1, z - 0.1, x + 0.1, z + 0.1, [])) { if (!this.pieces.has(s.own) || !this.col.overlapXZ(s, x, z, 0.02)) continue; const o = this.col.topAt(s, x, z), u = s.th > 0 ? o - s.th : s.y0; if (o > y0 + 0.3 && o - u < 1.2) { L.push({ u, o, s }); top = Math.max(top, o + 0.85); } }
    const m = Math.max(1, Math.round(top - y0)), h = (top - y0) / m; for (let j = 0; j < m; j++) satt('kaminror', mat(x, y0 + j * h, z, d.yaw, 1, h, 1)); satt('kaminhatt', mat(x, top, z, d.yaw));
    for (const { u, o, s } of L) { const a = s.slope ? Math.atan(s.slope / s.hz) : 0, r = a ? Math.atan2(s.s, s.c) : d.yaw; satt('kaminkrage', a ? mat(x, o + 0.1, z, r, 1.3, 2, 1.3, -a) : mat(x, o + 0.002, z, r)); if (!a) satt('kaminkrage', mat(x, u - 0.002, z, r, 1, 1, 1, Math.PI)); }
    for (let j = i; j < (this.rorN.get(d.id) ?? 0); j++) this.inst.del(q + j); this.rorN.set(d.id, i); this.rokar.set(d.id, { x, y: top + 0.12, z, on: d.p > 0.3, gras: !!d.v, acc: this.rokar.get(d.id)?.acc ?? 0 });
  }

  // ---------- Ljus ----------
  private touch(x?: number, z?: number, R = 5): void { if (x === undefined || z === undefined) return; this.g.lampor.andrat(x, z); const r = this.region; if (!r) this.region = { x0: x - R, z0: z - R, x1: x + R, z1: z + R }; else { r.x0 = Math.min(r.x0, x - R); r.z0 = Math.min(r.z0, z - R); r.x1 = Math.max(r.x1, x + R); r.z1 = Math.max(r.z1, z + R); } this.volT = 0.35; }
  private bakeRegion(): void {
    const r = this.region; if (!r) return; this.region = null; const ps = [...this.pieces.values()].filter((p) => p.x > r.x0 - 8 && p.x < r.x1 + 8 && p.z > r.z0 - 8 && p.z < r.z1 + 8), ds = [...this.deps.values()].filter((d) => d.p > 0.3 && DEPLOY[d.k]!.light && d.x > r.x0 - 14 && d.x < r.x1 + 14 && d.z > r.z0 - 14 && d.z < r.z1 + 14);
    const lamps = ds.map((d) => { const l = DEPLOY[d.k]!.light!, ce = DEPLOY[d.k]!.at === 'ceil'; if (d.k === 'kamin') { const [x, z] = this.eldstad(d); return { x, y: d.y + 0.55, z, c: glow(d), i: l.i * 0.5, r: l.r + 2, k: 'player' as const }; } if (d.k === 'flood') return { x: d.x + Math.sin(d.yaw) * 4, y: d.y + 2.1, z: d.z + Math.cos(d.yaw) * 4, c: glow(d), i: 1.7, r: 13, k: 'player' as const }; const ut = DEPLOY[d.k]!.at === 'wall' ? 0.5 : d.k === 'saljlucka' ? 0.8 : 0; return { x: d.x + Math.sin(d.yaw) * ut, y: d.y + (ce ? -0.5 : l.y ?? 0.4), z: d.z + Math.cos(d.yaw) * ut, c: glow(d), /* det här ljuset lyser lika starkt dag som natt, så i ett öppet hus hålls det nere */ i: l.i * 0.75 * (1 - 0.5 * clamp(this.g.vol.skyAt(d.x, d.y - 0.6, d.z) * 1.7 - 0.12, 0, 1)), r: l.r + 2, k: 'player' as const }; });
    let y0 = 1e9, y1 = -1e9; for (const p of ps) { y0 = Math.min(y0, p.y - 1); y1 = Math.max(y1, p.y + 4); } for (const l of lamps) { y0 = Math.min(y0, l.y - 4); y1 = Math.max(y1, l.y + 3); } if (y0 > y1) { y0 = 0; y1 = 8; } this.g.vol.region(r.x0, r.z0, r.x1, r.z1, y0, y1, ps.length > 0, (x, y, z, X, Y, Z) => this.col.los(x, y, z, X, Y, Z, F_SIGHT), lamps);
  }
  private eldstad(d: DepInfo): [number, number] { const c = Math.cos(d.yaw), n = Math.sin(d.yaw); return [d.x + ELD_X * c + ELD_Z * n, d.z - ELD_X * n + ELD_Z * c]; }
  /** Lampor nära kameran som riktiga ljuskällor. */
  lights(cam: THREE.Vector3, out: DynLight[]): void {
    for (const d of this.deps.values()) { const f = DEPLOY[d.k]!; if (!f.light || d.p <= 0.3 || Math.abs(d.x - cam.x) > 45 || Math.abs(d.z - cam.z) > 45) continue; const l = f.light, ce = f.at === 'ceil', kiosk = d.k === 'saljlucka', ut = kiosk ? 0.415 : f.at === 'wall' ? 0.35 : 0; /* i ett öppet hus mitt på dagen dränker solen lampan */ const dag = 1 - 0.78 * (1 - G.uNight.value) * clamp(this.g.vol.skyAt(d.x, d.y - 0.6, d.z) * 1.7 - 0.12, 0, 1), lc = glow(d), q = (s: number) => (((lc >> s) & 255) / 255) ** 2.2 * l.i * 2.4 * dag;
      if (d.k === 'kamin') { const [x, z] = this.eldstad(d), k = fladder(this.time, d.id); out.push({ hus: d.id, x: x + 0.03 * Math.sin(this.time * 7.7), y: d.y + 0.5 + 0.03 * Math.sin(this.time * 9.1), z, r: l.r, c: [q(16) * k, q(8) * k, q(0) * k] }); continue; }
      if (d.k === 'disco') { for (let i = 0; i < 3; i++) { const a = this.time * 1.4 + i * 2.1, c = [[4, 0.4, 2.4], [0.4, 2.6, 4], [3.4, 2.4, 0.3]][i]!; out.push({ hus: d.id, x: d.x, y: d.y - 0.4, z: d.z, r: 8, c: c as [number, number, number], dir: [Math.cos(a), -0.75, Math.sin(a)], cos: 0.88 }); } continue; }
      if (d.k === 'flood') { const sx = Math.sin(d.yaw), sz = Math.cos(d.yaw); out.push({ hus: d.id, x: d.x + sx * 0.3, y: d.y + 2.6, z: d.z + sz * 0.3, r: l.r, c: [q(16) * d.p * 2.2, q(8) * d.p * 2.2, q(0) * d.p * 2.2], dir: [sx * 0.9, -0.42, sz * 0.9], cos: 0.52 }); continue; }
      out.push({ hus: d.id, ned: ce, x: d.x + Math.sin(d.yaw) * ut, y: d.y + (ce ? -0.42 : l.y ?? 0.4), z: d.z + Math.cos(d.yaw) * ut, r: l.r, c: [q(16) * d.p, q(8) * d.p, q(0) * d.p], ...(ce ? { dir: [0, -1, 0] as [number, number, number], cos: 0.25 } : kiosk ? { dir: [Math.sin(d.yaw) * 0.42, -0.9, Math.cos(d.yaw) * 0.42] as [number, number, number], cos: 0.08 } : {}) }); }
  }
  update(dt: number): void {
    this.time += dt; this.ljud.length = 0; if (this.wireT > 0 && (this.wireT -= dt) <= 0) { this.wireT = -1; this.buildWires(); for (const d of this.deps.values()) if (d.k === 'kamin') this.skorsten(d); } if (this.volT > 0 && (this.volT -= dt) <= 0) { this.volT = -1; this.bakeRegion(); }
    for (const m of this.mov.values()) { if (m.hinge) { const o = m.o; m.o = damp(m.o, m.want, m.blad ? 3.2 : m.k === 'gdoor' ? 4 : m.k === 'saljlucka' ? 5 : m.k === 'lonn' ? 5 : m.lucka ? 6 : 9, dt); if (Math.abs(m.o - o) < 1e-5 && m.o !== o) m.o = m.want; if (m.k === 'gdoor') { m.hinge.position.y = m.o * 2.3; m.hinge.scale.y = 1 - m.o * 0.9; } else if (m.k === 'saljlucka') { m.hinge.position.y = 0.032 + m.o * 1.03; m.hinge.scale.y = 1 - m.o * 0.94; } else if (m.blad) { m.hinge.rotation.y = m.o * 1.62; m.blad.rotation.y = -m.o * 1.62; } else if (m.lucka) m.hinge.rotation.x = m.o * 1.62; else m.hinge.rotation.y = -m.o * 1.75; } if (m.spin) { if (m.k === 'fan') m.spin.rotation.z += dt * 22 * m.d.p; else m.spin.rotation.y += dt * 0.8 * (m.d.p > 0.3 ? 1 : 0); } if (m.arm) { const o = m.arm.nere; m.arm.update(dt, this.deps); if (!o && m.arm.nere) this.ljud.push({ k: 'klipp', x: m.d.x, y: m.d.y - 1.4, z: m.d.z, v: 0.7 }); } else if (m.opp) m.opp.update(this.blad(m.d.pid)); }
    const kam = this.g.cam.position; this.ror.update(dt, this.deps, kam.x, kam.z, this.g.world.lodDist); for (const { k, p } of this.ror.hor) if ((p[0] - kam.x) ** 2 + (p[1] - kam.y) ** 2 + (p[2] - kam.z) ** 2 < 150) this.ljud.push({ k: k === 'in' ? 'svisch' : 'plopp', x: p[0], y: p[1], z: p[2], v: 0.42 });
    let hq = 1e9; G.uHal.value.w = 0; const cp = this.g.cam.position; for (const m of this.mov.values()) { if (!m.ner) continue; m.ner.visible = m.o > 0.015; if (!m.ner.visible) continue; const q = m.g.position, a = (q.x - cp.x) ** 2 + (q.z - cp.z) ** 2; if (a < hq) { hq = a; G.uHal.value.set(q.x, q.z, q.y, HALVA); G.uHalV.value.set(Math.cos(m.d.yaw), Math.sin(m.d.yaw)); } }
    this.igang = true; for (const [id, n] of this.nya) { n.t += dt / 0.15; if (n.t >= 1) this.nya.delete(id); n.satt(FALL * Math.max(0, 1 - n.t * n.t)); }
    this.inst.bygg(5); this.inst.flush(); if ((this.lodT -= dt) <= 0) { this.lodT = 0.2; const p = this.g.cam.position, k = this.g.world.lodDist / 65; this.inst.lod(p.x, p.y, p.z, k); this.ror.lod(p.x, p.y, p.z, k); for (const m of this.mov.values()) { const q = m.g.position, d = Math.sqrt((q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2) / k, a = m.n ?? 0, n = d < (a > 0 ? 15 : 17) ? 0 : d < (a > 1 ? 46 : 50) ? 1 : 2; if (n !== a || m.arm?.bytt) { if (m.arm) m.arm.bytt = false; m.n = n; m.g.traverse((o) => { const lv = o.userData.lv as THREE.BufferGeometry[] | undefined; if (lv) (o as THREE.Mesh).geometry = lv[n]!; }); } } }
  }
  depMesh(id: number): DepInfo | undefined { return this.deps.get(id); }
}
