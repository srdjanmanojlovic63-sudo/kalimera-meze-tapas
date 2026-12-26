/** Lampornas rum. För varje lampa i ett hus räknas ut hur långt ljuset når åt alla håll innan en vägg, ett golv eller en stängd dörr
    stoppar det. Då lyser inte lampan på övervåningen genom golvet, men den lyser ut genom fönstren på gräset utanför.
    Ett lager i bilden är en lampa, en punkt i lagret är en riktning (oktaeder med rakt ner i mitten) och värdet är avståndet som andel av räckvidden. */
import * as THREE from 'three';
import { G, LS_N as T } from './glsl.ts';
import type { CollisionWorld, Shape } from '../../shared/world/collide.ts';

const LAGER = 20, /** snabba lådor: mitt sedd från lampan, vridning, halva mått, botten och topp */ N = 8, TID = 1.4;
/** Riktningen för varje punkt i lagret. */
const DIR = new Float32Array(T * T * 3);
for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { let x = ((i + 0.5) / T) * 2 - 1, z = ((j + 0.5) / T) * 2 - 1; const u = 1 - Math.abs(x) - Math.abs(z); if (u < 0) { const a = (1 - Math.abs(z)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (z < 0 ? -1 : 1); x = a; z = b; } const l = Math.sqrt(x * x + u * u + z * z), n = (j * T + i) * 3; DIR[n] = x / l; DIR[n + 1] = -u / l; DIR[n + 2] = z / l; }

interface Lager { id: number; x: number; y: number; z: number; r: number; ned: boolean; /** nästa rad att räkna, T = färdig */ rad: number; /** har varit färdig någon gång */ klar: boolean; /** tonar mot de nya värdena */ rora: boolean; mal: Uint8Array; nu: Float32Array; lador: Float32Array; ovr: Shape[]; sett: number; /** lampan sitter utomhus: ljuset går fritt åt många håll */ ute: boolean }
export class LampSkugga {
  /** Väggar, golv och stängda dörrar i en ruta. Sätts av den som ritar husen. */
  former: ((x0: number, z0: number, x1: number, z1: number) => Shape[]) | null = null; col: CollisionWorld | null = null;
  private L: Lager[] = []; private bild = new Uint8Array(T * T * LAGER).fill(255); private tex: THREE.DataArrayTexture; private tick = 0; private ut = { x: 0, y: 0, z: 0 };
  constructor() {
    const t = (this.tex = new THREE.DataArrayTexture(this.bild, T, T, LAGER)); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; G.uLampS.value = t;
  }
  /** Lagret för en lampa. -2 = inte uträknat än, så lampan får vänta någon bild. */
  lager(id: number, x: number, y: number, z: number, r: number, ned: boolean): number {
    if (!this.former) return -1; let i = this.L.findIndex((q) => q.id === id);
    if (i < 0) { if (this.L.length < LAGER) { i = this.L.length; this.L.push({ id, x, y, z, r, ned, rad: 0, klar: false, rora: false, mal: new Uint8Array(T * T), nu: new Float32Array(T * T), lador: new Float32Array(0), ovr: [], sett: 0, ute: false }); } else { i = 0; for (let k = 1; k < LAGER; k++) if (this.L[k]!.sett < this.L[i]!.sett) i = k; if (this.L[i]!.sett >= this.tick - 1) return -1; Object.assign(this.L[i]!, { id, x, y, z, r, ned, rad: 0, klar: false, rora: false }); } }
    const q = this.L[i]!; q.sett = this.tick; if (Math.abs(q.x - x) + Math.abs(q.y - y) + Math.abs(q.z - z) > 0.3 || q.r !== r) { q.x = x; q.y = y; q.z = z; q.r = r; q.rad = 0; q.klar = false; } return q.klar ? i : -2;
  }
  /** Sitter lampan i det här lagret utomhus? */
  ute(i: number): boolean { return this.L[i]!.ute; }
  /** Något har byggts, rivits, öppnats eller stängts här: lamporna som når dit räknas om. */
  andrat(x: number, z: number, R = 1.6): void { for (const q of this.L) if (Math.abs(q.x - x) < q.r + R && Math.abs(q.z - z) < q.r + R) q.rad = 0; }
  private borja(q: Lager): void {
    const o: number[] = []; q.ovr = []; for (const s of this.former!(q.x - q.r, q.z - q.r, q.x + q.r, q.z + q.r)) { if (s.y0 > q.y + (q.ned ? q.r * 0.4 : q.r) || s.y1 < q.y - q.r) continue; const h = Math.hypot(s.hx, s.hz); if ((s.x - q.x) ** 2 + (s.z - q.z) ** 2 > (q.r + h) ** 2) continue; if (s.k !== 0 || s.slope || s.pts) q.ovr.push(s); else { const dx = q.x - s.x, dz = q.z - s.z; o.push(dx * s.c - dz * s.s, dx * s.s + dz * s.c, s.c, s.s, s.hx, s.hz, s.y0 - q.y, s.y1 - q.y); } }
    q.lador = Float32Array.from(o);
  }
  private rad(q: Lager, j: number): void {
    const B = q.lador, r = q.r;
    for (let i = 0; i < T; i++) {
      const n = j * T + i, dx = DIR[n * 3]!, dy = DIR[n * 3 + 1]!, dz = DIR[n * 3 + 2]!; /* en taklampa lyser inte uppåt, men kartan går en bit över lampan så att kanten aldrig syns */ if (q.ned && dy > 0.4) { q.mal[n] = 0; continue; } let t = r;
      for (let b = 0; b < B.length; b += N) {
        /* strålen in i lådans egna mått, sedan tre par plan */ const c = B[b + 2]!, s = B[b + 3]!, lx = B[b]!, lz = B[b + 1]!, hx = B[b + 4]!, hz = B[b + 5]!; let a0 = 0, a1 = t, vx = dx * c - dz * s, vz = dx * s + dz * c; if (vx > -1e-6 && vx < 1e-6) vx = 1e-6; if (vz > -1e-6 && vz < 1e-6) vz = 1e-6;
        let u = (-hx - lx) / vx, v = (hx - lx) / vx; if (u > v) { const k = u; u = v; v = k; } if (u > a0) a0 = u; if (v < a1) a1 = v; if (a0 > a1) continue;
        u = (-hz - lz) / vz; v = (hz - lz) / vz; if (u > v) { const k = u; u = v; v = k; } if (u > a0) a0 = u; if (v < a1) a1 = v; if (a0 > a1) continue;
        const vy = dy > -1e-6 && dy < 1e-6 ? 1e-6 : dy; u = B[b + 6]! / vy; v = B[b + 7]! / vy; if (u > v) { const k = u; u = v; v = k; } if (u > a0) a0 = u; if (v < a1) a1 = v; if (a0 > a1) continue; t = a0;
      }
      for (const s of q.ovr) { const d = this.col!.rayShape(s, q.x, q.y, q.z, dx, dy, dz, t, this.ut); if (d >= 0 && d < t) t = d; }
      q.mal[n] = Math.round((t / r) * 255);
    }
  }
  /** Räknar en liten stund i taget och tonar in det nya, så att ljuset rinner ut när en dörr går upp. */
  steg(dt: number): void {
    this.tick++; if (!this.former || !this.col) return; const slut = performance.now() + TID;
    for (const q of this.L) { if (q.rad >= T || q.sett < this.tick - 90) continue; if (q.rad === 0) this.borja(q); while (q.rad < T) { this.rad(q, q.rad++); if (q.rad < T && performance.now() > slut) return this.tona(dt); } let fri = 0, alla = 0; for (let n = 0; n < T * T; n++) { if (q.ned && DIR[n * 3 + 1]! > 0) continue; alla++; if (q.mal[n] === 255) fri++; } q.ute = fri > alla * 0.3; if (!q.klar) { q.klar = true; q.nu.set(q.mal); this.skriv(q); } else q.rora = true; if (performance.now() > slut) break; } this.tona(dt);
  }
  private tona(dt: number): void { const k = 1 - Math.exp(-dt * 11); for (const q of this.L) { if (!q.rora) continue; let kvar = false; for (let n = 0; n < q.nu.length; n++) { const d = q.mal[n]! - q.nu[n]!; if (d > 0.6 || d < -0.6) { q.nu[n]! += d * k; kvar = true; } else q.nu[n] = q.mal[n]!; } q.rora = kvar; this.skriv(q); } }
  private skriv(q: Lager): void { const i = this.L.indexOf(q), o = i * T * T; for (let n = 0; n < T * T; n++) this.bild[o + n] = q.nu[n]!; this.tex.addLayerUpdate(i); this.tex.needsUpdate = true; }
}
