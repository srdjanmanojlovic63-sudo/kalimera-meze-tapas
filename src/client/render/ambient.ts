/** Rök, eld, ånga, vattenstänk, pollen och eldflugor – sådant som alltid rör sig i staden och byarna.
 *  Bara för ögat: allt räknas ut hos spelaren, och bara det som är nära kameran. */
import type * as THREE from 'three';
import type { MapData, Prop } from '../../shared/world/types.ts';
import { groundHeight, groundKindAt } from '../../shared/world/map.ts';
import { hash2 } from '../../shared/rng.ts';
import { DROP, FLAME, GLOW, PUFF, SPARK, type FX } from './fx.ts';

const TAU = Math.PI * 2, rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** Samma vind som träden: mest österut, med lugna byar. */
const wind = (t: number): [number, number] => { const g = 0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.53 + 1); return [g, 0.35 * g * Math.sin(t * 0.09)]; };

interface Src { x: number; y: number; z: number; far: number; rate: number; acc: number; on(h: number, rain: number): boolean; f(s: Src, w: [number, number]): void }

export class Ambient {
  private L: Src[] = []; private t = 0; private near: Src[] = []; private pick = 0; private dust = 0; private fly = 0;
  constructor(private m: MapData, chimneys: readonly { x: number; y: number; z: number; s: number }[], brunnar: readonly { x: number; z: number }[], private fx: FX) {
    const day = () => true, add = (x: number, y: number, z: number, far: number, rate: number, f: Src['f'], on: Src['on'] = day) => this.L.push({ x, y, z, far, rate, acc: Math.random(), on, f });
    chimneys.forEach((c, i) => { const q = hash2(i, 41), h0 = 5 + q * 2; if (hash2(i, 43) > (c.s < 0.7 ? 0.85 : 0.3)) return; add(c.x, c.y, c.z, 170, c.s < 0.7 ? 1.9 : 2.2, (s, w) => this.smoke(s, w, c.s < 0.7 ? 1 : 1.25, [0.74, 0.75, 0.77], 0.62), (h) => h < 1 + q * 1.5 || (h > h0 && h < h0 + 4) || h > 15.5 + q * 2); });
    /* ånga ur vart tredje brunnslock på kvällen och natten */ brunnar.forEach((c, i) => { if (i % 3 === 0) add(c.x, 0.05, c.z, 80, 2.6, (s, w) => this.steam(s, w, 0.24, 0.26, 1.15), (h) => h > 18.5 || h < 7.5); });
    for (const p of m.props) {
      if (p.t === 'campfire') add(p.x, p.y + 0.12, p.z, 90, 13, (s, w) => this.fire(s, w, 0.24, 1)); else if (p.t === 'barrelfire') add(p.x, p.y + 0.78, p.z, 90, 10, (s, w) => this.fire(s, w, 0.13, 0.8));
      else if (p.t === 'smokehouse') { const a = at(p, 0.45, -0.3); add(a[0], p.y + 3.5, a[1], 190, 3, (s, w) => this.smoke(s, w, 1.55, [0.70, 0.70, 0.71], 0.85)); }
      else if (p.t === 'sauna') { const a = at(p, -0.7, -0.5); add(a[0], p.y + 3.95, a[1], 160, 2, (s, w) => this.smoke(s, w, 1, [0.72, 0.72, 0.74], 0.66), (h) => h > 13 || h < 1); }
      else if (p.t === 'hottub') { const a = at(p, 1.38, 0); add(a[0], p.y + 2.78, a[1], 110, 1.4, (s, w) => this.smoke(s, w, 0.7, [0.72, 0.72, 0.74], 0.55)); add(p.x, p.y + 0.86, p.z, 45, 3.4, (s, w) => this.steam(s, w, 0.7, 0.24)); }
      else if (p.t === 'grill') add(p.x, p.y + 1.12, p.z, 60, 1.7, (s, w) => this.smoke(s, w, 0.42, [0.7, 0.7, 0.71], 0.3), (h) => h > 11 && h < 22);
      else if (p.t === 'fountain') add(p.x, p.y, p.z, 42, 34, (s) => { const k = p.s ?? 1, a = Math.floor(Math.random() * 8) * (TAU / 8), lo = Math.random() < 0.5, b = a + (lo ? 0.4 : 0), r = (lo ? 1.5 : 0.75) * k, v = rnd(0.9, 1.2) * k, y = s.y + (lo ? 1.72 : 2.46) * k; this.fx.p(DROP, s.x + Math.sin(b) * r, y, s.z + Math.cos(b) * r, Math.sin(b) * v + rnd(-0.15, 0.15), rnd(0.5, 1.3), Math.cos(b) * v + rnd(-0.15, 0.15), lo ? 0.58 : 0.5, rnd(0.018, 0.04), 0.015, [0.78, 0.9, 0.97], 0.75, { g: 7 }); });
    }
  }
  private smoke(s: { x: number; y: number; z: number }, w: [number, number], k: number, c: [number, number, number], a: number): void { const g = rnd(0.88, 1.06); this.fx.p(PUFF, s.x + rnd(-0.05, 0.05), s.y, s.z + rnd(-0.05, 0.05), w[0] * 0.75 + rnd(-0.12, 0.12), rnd(0.8, 1.15), w[1] * 0.75 + rnd(-0.12, 0.12), rnd(5, 8), 0.34 * k, rnd(1.9, 3) * k, [c[0] * g, c[1] * g, c[2] * g], a, { vr: rnd(-0.2, 0.2), dr: 0.05, fin: 0.12, g: 0.03 }); }
  private steam(s: Src, w: [number, number], r: number, a: number, k = 0.7): void { const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; this.fx.p(PUFF, s.x + Math.sin(q) * d, s.y, s.z + Math.cos(q) * d, w[0] * 0.3 + rnd(-0.08, 0.08), rnd(0.35, 0.7) * k, w[1] * 0.3 + rnd(-0.08, 0.08), rnd(1.8, 3.4), 0.35 * k, rnd(1.1, 1.9) * k, [0.86, 0.88, 0.9], a, { vr: rnd(-0.25, 0.25), fin: 0.3 }); }
  /** Själva elden ritas av modellen. Här kommer flikarna som sliter sig loss, gnistorna och röken. */
  private fire(s: Src, w: [number, number], r: number, k: number): void {
    const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d, q = Math.random();
    if (q < 0.34) this.fx.p(FLAME, x, s.y + rnd(0.45, 0.75) * k, z, w[0] * 0.2, rnd(0.8, 1.5) * k, w[1] * 0.2, rnd(0.25, 0.5), rnd(0.2, 0.36) * k, rnd(0.3, 0.5) * k, [1, 1, 1], 1, { em: 1, rot: rnd(-0.14, 0.14) });
    else if (q < 0.8) this.fx.p(SPARK, x, s.y + 0.5 * k, z, w[0] * 0.5 + rnd(-0.4, 0.4), rnd(1.4, 3.2), w[1] * 0.5 + rnd(-0.4, 0.4), rnd(0.6, 1.5), 0.02, 0.008, [6, 2.4, 0.5], 1, { len: 0.05, em: 1, dr: 0.7, g: -0.3 }); else this.smoke({ ...s, y: s.y + 1.1 * k }, w, 0.62 * k, [0.21, 0.21, 0.22], 0.3);
  }

  /** Rök ur spelarnas egna skorstenar. Brinner det gräs blir den grön, och det syns långt. */
  skorstenar(L: Iterable<{ x: number; y: number; z: number; on: boolean; gras: boolean; acc: number }>, dt: number, cam: THREE.Vector3): void { const w = wind(this.t); for (const s of L) { if (!s.on || Math.hypot(s.x - cam.x, s.z - cam.z) > 190) continue; s.acc += Math.min(dt, 0.1) * (s.gras ? 4.2 : 2.6); while (s.acc > 1) { s.acc--; this.smoke(s, w, s.gras ? 0.95 : 0.72, s.gras ? [0.42, 0.62, 0.34] : [0.72, 0.73, 0.75], s.gras ? 0.78 : 0.6); } } }

  update(dt: number, cam: THREE.Vector3, hour: number, rain: number): void {
    dt = Math.min(dt, 0.1); this.t += dt; const w = wind(this.t); if ((this.pick -= dt) <= 0) { this.pick = 0.5; this.near = this.L.filter((s) => Math.hypot(s.x - cam.x, s.z - cam.z) < s.far && s.on(hour, rain)); }
    for (const s of this.near) { const d = Math.hypot(s.x - cam.x, s.z - cam.z); s.acc += dt * s.rate * (d > s.far * 0.6 ? 0.6 : 1); while (s.acc > 1) { s.acc--; s.f(s, w); } }
    // Pollen i solen och eldflugor i sommarnatten, bara utanför stan
    const out = Math.abs(cam.x) > 128 || cam.z < 12; if (rain > 0.1 || !out) return; const night = hour > 21.6 || hour < 3.4, sun = hour > 6 && hour < 19.5;
    if (sun) { this.dust += dt * 7; while (this.dust > 1) { this.dust--; const a = Math.random() * TAU, r = rnd(2, 15), x = cam.x + Math.sin(a) * r, z = cam.z + Math.cos(a) * r, y = groundHeight(this.m, x, z) + rnd(0.4, 3); this.fx.p(DROP, x, y, z, w[0] * 0.35 + rnd(-0.15, 0.15), rnd(-0.1, 0.12), w[1] * 0.35 + rnd(-0.15, 0.15), rnd(3, 6), 0.016, 0.016, [1.5, 1.42, 1.1], 0.5, { fin: 0.25 }); } }
    if (night) { this.fly += dt * 5; while (this.fly > 1) { this.fly--; const a = Math.random() * TAU, r = rnd(3, 24), x = cam.x + Math.sin(a) * r, z = cam.z + Math.cos(a) * r, k = groundKindAt(this.m, x, z); if (k !== 'grass' && k !== 'forest') continue; const y = groundHeight(this.m, x, z) + rnd(0.25, 1.6); if (y < 0) continue; this.fx.p(GLOW, x, y, z, rnd(-0.35, 0.35), rnd(-0.08, 0.16), rnd(-0.35, 0.35), rnd(2, 4.5), 0.13, 0.13, [2.2, 3, 0.5], 0.85, { em: 1, fin: 0.35 }); } }
  }
}
const at = (p: Prop, lx: number, lz: number): [number, number] => { const c = Math.cos(p.r), n = Math.sin(p.r); return [p.x + lx * c + lz * n, p.z - lx * n + lz * c]; };
