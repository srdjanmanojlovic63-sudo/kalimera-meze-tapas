/** Sakerna i huset som rör sig på egen hand: skördearmen i taket och dörröppnaren. Ledernas vinklar räknas ut baklänges från det som handen ska nå. */
import * as THREE from 'three';
import { clamp, damp, dampAngle } from '../../shared/math.ts';
import { F_MOVE } from '../../shared/world/collide.ts';
import type { CollisionWorld } from '../../shared/world/collide.ts';
import type { DepInfo } from '../../shared/net/proto.ts';
import { plantPos } from '../../shared/sim/uses.ts';
import { depGeo } from '../models/deps.ts';
import { ARM, LANK } from '../models/hem_ror.ts';

type Mk = (geo: THREE.BufferGeometry) => THREE.Mesh;
/** Två lika långa länkar (L) som ska nå punkten (x, z). Svarar med vinklarna kring y för den första och den andra. sida = åt vilket håll armbågen pekar. */
export function leder(x: number, z: number, L: number, sida: number): [number, number] { const r = clamp(Math.sqrt(x * x + z * z), 0.02, L * 2 - 0.002), b = Math.acos(clamp(r / (2 * L), -1, 1)) * sida, a = Math.atan2(-z, x); return [a + b, a - b]; }

const vrid = (geo: string, mk: Mk, on = true, v = 0): THREE.Mesh => mk(depGeo(geo, on, v));
export class Arm {
  readonly g = new THREE.Group(); private a = new THREE.Group(); private b = new THREE.Group(); private hand = new THREE.Group(); private ror: THREE.Mesh[] = []; private sax: THREE.Object3D[] = []; private la: THREE.Mesh; private lb: THREE.Mesh; private lt: THREE.Mesh;
  private v1 = 0; private v2 = 0; private ut = 0; private mal = 0; private t = 0; private sida = 1; private vila = 0; private klipp = 0; private on = true; /** sant medan handen är nere vid plantan */ nere = false; /** hur fort lederna rör sig, för ljudet */ fart = 0; /** nya modeller sedan detaljnivån sattes senast */ bytt = false;
  constructor(public d: DepInfo, mk: Mk, private col: CollisionWorld) {
    this.la = vrid('skorda', mk); this.lb = vrid('skordb', mk); this.lt = vrid('skordt', mk); this.a.position.y = ARM.y; this.b.position.x = ARM.L; this.a.add(this.la, this.b); this.b.add(this.lb); for (let i = 0; i < 4; i++) { const m = vrid('skordr', mk, true, i); m.position.x = ARM.L; this.ror.push(m); this.b.add(m); } this.hand.position.x = ARM.L; this.hand.add(this.lt); this.b.add(this.hand); for (const s of [-1, 1]) { const h = new THREE.Group(), m = vrid('skordsax', mk); h.position.set(s * 0.012, -0.088, 0); if (s < 0) m.rotation.y = Math.PI; h.add(m); this.hand.add(h); this.sax.push(h); } this.g.add(this.a); this.satt(d);
  }
  /** Ny plats: vila åt det håll där det finns plats för armbågen. */
  satt(d: DepInfo): void { this.d = d; this.g.position.set(d.x, d.y, d.z); let b = -1; for (let i = 0; i < 8; i++) { const w = -d.yaw - (i * Math.PI) / 4, q = this.fritt(d.x, d.z, d.x + Math.cos(w) * ARM.L * 1.12, d.z - Math.sin(w) * ARM.L * 1.12) ? 9 - i * 0.1 : 0; if (q > b) { b = q; this.vila = w; } } const [p, q] = [this.vila, this.vila + 2.9]; if (!this.t) { this.v1 = p; this.v2 = q; } }
  private fritt(x: number, z: number, X: number, Z: number): boolean { const y = this.d.y - 0.5; return this.col.los(x, y, z, X, y, Z, F_MOVE); }
  /** plant = plantan den är på väg till (saknummer · 4 + plats + 1), 0 = ingen. */
  update(dt: number, deps: Map<number, DepInfo>): void {
    const d = this.d, on = d.p > 0; this.t += dt; if (on !== this.on) { this.on = on; for (const [m, k] of [[this.la, 'skorda'], [this.lb, 'skordb'], [this.lt, 'skordt']] as const) { const q = depGeo(k, on); m.geometry = q; m.userData.lv = q.userData.lv; } this.bytt = true; } if (!on) { this.fart = damp(this.fart, 0, 8, dt); this.nere = false; return; }
    const v = d.v ?? 0, P = v ? deps.get(Math.floor((v - 1) / 4)) : undefined; let w1 = this.vila, w2 = this.vila + 2.9, ned = 0, redo = true;
    if (P) { const i = (v - 1) % 4, [x, z] = plantPos(P, i), X = x - d.x, Z = z - d.z; if (v !== this.mal) { this.mal = v; this.sida = 1; for (const s of [1, -1]) { const [a] = leder(X, Z, ARM.L, s), ex = d.x + Math.cos(a) * ARM.L, ez = d.z - Math.sin(a) * ARM.L; if (this.fritt(d.x, d.z, ex, ez) && this.fritt(ex, ez, x, z)) { this.sida = s; if (Math.abs(((a - this.v1 + Math.PI * 9) % (Math.PI * 2)) - Math.PI) < 1.7) break; } } this.klipp = 0; } [w1, w2] = leder(X, Z, ARM.L, this.sida); const p = P.pl?.[i], h = P.y + 0.375 + (p && p.gr >= 0.98 ? 0.62 : 0.06); ned = clamp(d.y + ARM.y + ARM.ner - ARM.spets - h, 0, ARM.ut); redo = Math.abs(Math.sin((w1 - this.v1) / 2)) + Math.abs(Math.sin((w2 - this.v2) / 2)) < 0.045; if (redo && this.ut > ned - 0.05) this.klipp += dt; } else this.mal = 0;
    /* först upp, sedan åt sidan och till sist ner */ const o1 = this.v1, o2 = this.v2, u = this.ut, lyft = this.ut > 0.12 && !redo; this.ut = damp(this.ut, redo ? ned : 0, lyft ? 11 : 6.5, dt); if (!lyft) { this.v1 = dampAngle(this.v1, w1, 5.2, dt); this.v2 = dampAngle(this.v2, w2, 5.2, dt); } this.nere = this.klipp > 0 && this.ut > 0.1;
    const q = (Math.abs(this.v1 - o1) + Math.abs(this.v2 - o2) + Math.abs(this.ut - u) * 1.6) / Math.max(dt, 1e-3); this.fart = damp(this.fart, Math.min(1.6, q), 9, dt); this.a.rotation.y = this.v1; this.b.rotation.y = this.v2 - this.v1; for (let i = 0; i < 4; i++) this.ror[i]!.position.y = (-this.ut * (i + 1)) / 4; this.hand.position.y = ARM.ner - this.ut; const s = this.nere ? 0.1 + 0.42 * Math.abs(Math.sin(this.klipp * 9)) : 0.34; this.sax[0]!.rotation.z = -s; this.sax[1]!.rotation.z = s;
  }
}

/** Dörrens läge: var gångjärnen sitter och hur öppen den är (0 till 1). */
export interface Blad { x: number; y: number; z: number; yaw: number; o: number; port: boolean }
export class Oppnare {
  readonly g = new THREE.Group(); private a: THREE.Mesh | null = null; private b: THREE.Mesh | null = null; private axel: THREE.Mesh | null = null; private o = 0; /** sant medan den arbetar */ gar = false;
  constructor(public d: DepInfo, mk: Mk, port: boolean) { if (port) { this.axel = vrid('dorraxel', mk); this.axel.position.z = -0.02; this.g.add(this.axel); } else { this.a = vrid('dorra', mk); this.b = vrid('dorrb', mk); this.a.position.y = -0.122; this.b.position.y = -0.122; this.g.add(this.a, this.b); } this.satt(d); }
  satt(d: DepInfo): void { this.d = d; this.g.position.set(d.x, d.y, d.z); this.g.rotation.y = d.yaw; }
  update(b: Blad | null): void {
    const o = b?.o ?? 0; this.gar = Math.abs(o - this.o) > 1e-4; this.o = o; if (this.axel) { this.axel.rotation.x = o * 21; return; } if (!this.a || !this.b) return; let x = 0.34, z = 0.12;
    if (b) { /* fästet på dörrbladets överkant, räknat i öppnarens egna mått */ const v = -b.o * 1.75, lx = -0.53 + 0.44 * Math.cos(v), lz = -0.44 * Math.sin(v), c = Math.cos(b.yaw), s = Math.sin(b.yaw), wx = b.x + lx * c + lz * s - this.d.x, wz = b.z - lx * s + lz * c - this.d.z, C = Math.cos(this.d.yaw), S = Math.sin(this.d.yaw); x = wx * C - wz * S; z = wx * S + wz * C; }
    /* av de två sätten att vika armen: det som håller armbågen ute i rummet */ const [p, q] = leder(x, z, LANK, 1), [r, t] = leder(x, z, LANK, -1), k = -Math.sin(p) > -Math.sin(r); this.a.rotation.y = k ? p : r; this.b.rotation.y = k ? q : t; const w = this.a.rotation.y; this.b.position.set(Math.cos(w) * LANK, this.b.position.y, -Math.sin(w) * LANK);
  }
}
