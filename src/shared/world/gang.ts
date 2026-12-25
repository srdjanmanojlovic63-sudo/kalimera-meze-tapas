/** Grävda gångar under marken. En gång går rakt mellan två luckor och är öppen så långt man har grävt från varje håll.
 *  Golv, väggar och tak räknas ur luckornas läge och markens höjd, så att servern och spelarens dator får precis samma gång. */
import { clamp } from '../math.ts';

/** Halva bredden, höjden och så djupt under luckan golvet minst ligger. */
export const GANG_B = 0.95, GANG_H = 2.15, GANG_DJUP = 2.7;
/** Från golvet till markytan ovanför: tak plus ett lager jord. */
const TACKE = 2.95;
/** Schaktets halva bredd. Stegen sitter på väggen längst ut. */
export const SCHAKT = 0.55;
/** Så långt är gropen under en ny lucka grävd från början. */
export const GROP = 1.7;
/** Så nära och så långt ifrån varandra får två luckor ligga. */
export const GANG_MIN = 6, GANG_MAX = 45;

export interface GangHit { t: number; nx: number; ny: number; nz: number; /** det är jorden längst in, där man gräver */ front: boolean }
type Hojd = (x: number, z: number) => number;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

export class Gang {
  readonly L: number; /** riktningen från första luckan till den andra */ readonly ux: number; readonly uz: number;
  readonly ax: number; readonly ay: number; readonly az: number; readonly bx: number; readonly by: number; readonly bz: number;
  /** Grävda meter från varje lucka. */ da = 0; db = 0;
  private g: number[] = []; private st: number;
  constructor(public id: number, a: [number, number, number], b: [number, number, number], h: Hojd) {
    [this.ax, this.ay, this.az] = a.map(r3) as [number, number, number]; [this.bx, this.by, this.bz] = b.map(r3) as [number, number, number]; const dx = this.bx - this.ax, dz = this.bz - this.az; this.L = Math.sqrt(dx * dx + dz * dz) || 1; this.ux = dx / this.L; this.uz = dz / this.L;
    const n = Math.max(2, Math.ceil(this.L / 1.5)); this.st = this.L / n; for (let i = 0; i <= n; i++) { const s = i * this.st; let y = this.ay + (this.by - this.ay) * (i / n) - GANG_DJUP; for (const u of [-GANG_B, 0, GANG_B]) y = Math.min(y, h(this.px(s, u), this.pz(s, u)) - TACKE); this.g.push(y); }
    /* aldrig brantare än att det går att springa */ const max = this.st * 0.5; for (let i = 1; i <= n; i++) this.g[i] = Math.min(this.g[i]!, this.g[i - 1]! + max); for (let i = n - 1; i >= 0; i--) this.g[i] = Math.min(this.g[i]!, this.g[i + 1]! + max);
  }
  px(s: number, u: number): number { return this.ax + this.ux * s - this.uz * u; }
  pz(s: number, u: number): number { return this.az + this.uz * s + this.ux * u; }
  /** Läget längs gången, 0 vid första luckan, och åt sidan. */
  langs(x: number, z: number): number { return (x - this.ax) * this.ux + (z - this.az) * this.uz; }
  sida(x: number, z: number): number { return (z - this.az) * this.ux - (x - this.ax) * this.uz; }
  golv(s: number): number { const q = clamp(s / this.st, 0, this.g.length - 1), i = Math.min(this.g.length - 2, Math.floor(q)), f = q - i; return this.g[i]! + (this.g[i + 1]! - this.g[i]!) * f; }
  get klar(): boolean { return this.da + this.db >= this.L - 0.01; }
  /** Den öppna biten på den sida där s ligger. */
  oppen(s: number): [number, number] { return this.klar ? [-SCHAKT, this.L + SCHAKT] : s < (this.da + this.L - this.db) / 2 ? [-SCHAKT, this.da] : [this.L - this.db, this.L + SCHAKT]; }
  /** Höjden på luckan i den ände som ligger närmast. */
  lucka(s: number): number { return s < this.L / 2 ? this.ay : this.by; }
  /** Avståndet till närmaste schakts mitt. */
  schakt(s: number): number { return s < this.L / 2 ? Math.abs(s) : Math.abs(s - this.L); }
  tak(s: number, u: number): number { return this.schakt(s) < SCHAKT && Math.abs(u) < SCHAKT ? this.lucka(s) : this.golv(s) + GANG_H; }
  /** Ligger punkten nere i gången? */
  inne(x: number, y: number, z: number): boolean { const s = this.langs(x, z); if (s < -SCHAKT - 0.05 || s > this.L + SCHAKT + 0.05) return false; const u = this.sida(x, z); return Math.abs(u) < GANG_B + 0.05 && y > this.golv(s) - 0.3 && y < this.tak(s, u); }
  /** Stråle inifrån gången. Träffar alltid något om max räcker till. */
  strale(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): GangHit | null {
    const s0 = this.langs(ox, oz), u0 = this.sida(ox, oz), ds = dx * this.ux + dz * this.uz, du = dz * this.ux - dx * this.uz, [lo, hi] = this.oppen(s0); let t = max, k = 0;
    if (Math.abs(du) > 1e-6) { const q = ((du > 0 ? GANG_B : -GANG_B) - u0) / du; if (q < t) { t = Math.max(0, q); k = 1; } } if (Math.abs(ds) > 1e-6) { const q = ((ds > 0 ? hi : lo) - s0) / ds; if (q < t) { t = Math.max(0, q); k = 2; } }
    const ut = (q: number) => { const s = s0 + ds * q, y = oy + dy * q; return y < this.golv(s) ? 3 : y > this.tak(s, u0 + du * q) ? 4 : 0; };
    for (let a = 0; a < t; ) { let b = Math.min(t, a + 0.25); const e = ut(b); if (!e) { a = b; continue; } for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (ut(m)) b = m; else a = m; } t = a; k = e; break; }
    if (!k) return null; const f = k === 2 && !this.klar && (ds > 0 ? hi < this.L : lo > 0); return k === 1 ? { t, nx: du > 0 ? this.uz : -this.uz, ny: 0, nz: du > 0 ? -this.ux : this.ux, front: false } : k === 2 ? { t, nx: ds > 0 ? -this.ux : this.ux, ny: 0, nz: ds > 0 ? -this.uz : this.uz, front: f } : { t, nx: 0, ny: k === 3 ? 1 : -1, nz: 0, front: false };
  }
}
