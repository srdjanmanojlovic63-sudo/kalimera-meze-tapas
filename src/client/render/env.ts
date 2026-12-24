/** Dygnsrytm och väder: alla färger som ger världen sin stämning. */
import * as THREE from 'three';
import { G } from './glsl.ts';
import { G_HOUR } from './materials.ts';
import { clamp, lerp, smooth } from '../../shared/math.ts';

type C3 = [number, number, number];
interface Key { h: number; sun: C3; sky: C3; hor: C3; gnd: C3; zen: C3; haze: C3; fog: C3; fsun: C3; dens: number; night: number; exp: number; sat: number; tint: C3 }
const K: Key[] = [
  { h: 0, sun: [0.15, 0.26, 0.46], sky: [0.045, 0.085, 0.19], hor: [0.045, 0.075, 0.15], gnd: [0.028, 0.030, 0.055], zen: [0.005, 0.014, 0.050], haze: [0.045, 0.070, 0.150], fog: [0.026, 0.044, 0.100], fsun: [0.08, 0.13, 0.24], dens: 0.0034, night: 1, exp: 1.3, sat: 1.2, tint: [0.97, 0.99, 1.05] },
  { h: 4.4, sun: [0.18, 0.24, 0.40], sky: [0.10, 0.13, 0.24], hor: [0.16, 0.14, 0.24], gnd: [0.05, 0.05, 0.08], zen: [0.018, 0.03, 0.09], haze: [0.26, 0.17, 0.26], fog: [0.10, 0.09, 0.16], fsun: [0.3, 0.18, 0.2], dens: 0.0052, night: 1, exp: 1.2, sat: 1.05, tint: [1, 0.98, 1.06] },
  { h: 6.2, sun: [2.7, 1.45, 0.8], sky: [0.34, 0.36, 0.50], hor: [0.62, 0.44, 0.42], gnd: [0.20, 0.16, 0.15], zen: [0.12, 0.22, 0.48], haze: [0.95, 0.60, 0.46], fog: [0.52, 0.42, 0.44], fsun: [1.6, 0.85, 0.45], dens: 0.0046, night: 0.35, exp: 1.0, sat: 1.05, tint: [1.03, 1, 0.99] },
  { h: 8.5, sun: [2.75, 2.25, 1.62], sky: [0.40, 0.54, 0.80], hor: [0.40, 0.54, 0.72], gnd: [0.28, 0.24, 0.20], zen: [0.05, 0.22, 0.76], haze: [0.58, 0.72, 0.86], fog: [0.44, 0.58, 0.74], fsun: [1.2, 0.9, 0.6], dens: 0.0017, night: 0, exp: 0.94, sat: 1.22, tint: [1.02, 1.0, 0.98] },
  { h: 13, sun: [2.95, 2.58, 2.05], sky: [0.42, 0.58, 0.88], hor: [0.37, 0.55, 0.80], gnd: [0.31, 0.27, 0.22], zen: [0.035, 0.20, 0.78], haze: [0.48, 0.70, 0.90], fog: [0.42, 0.60, 0.80], fsun: [0.9, 0.8, 0.6], dens: 0.0014, night: 0, exp: 0.90, sat: 1.24, tint: [1.01, 1.0, 0.99] },
  { h: 17.5, sun: [3.25, 2.15, 1.2], sky: [0.38, 0.47, 0.74], hor: [0.60, 0.52, 0.50], gnd: [0.30, 0.23, 0.18], zen: [0.08, 0.22, 0.62], haze: [0.88, 0.70, 0.54], fog: [0.52, 0.52, 0.58], fsun: [1.7, 1.0, 0.45], dens: 0.0019, night: 0, exp: 0.94, sat: 1.24, tint: [1.04, 1.0, 0.95] },
  { h: 20.3, sun: [3.8, 1.5, 0.62], sky: [0.27, 0.29, 0.52], hor: [0.60, 0.35, 0.34], gnd: [0.19, 0.13, 0.14], zen: [0.05, 0.11, 0.40], haze: [1.15, 0.52, 0.28], fog: [0.42, 0.29, 0.36], fsun: [2.2, 0.9, 0.3], dens: 0.0026, night: 0.55, exp: 1.02, sat: 1.12, tint: [1.05, 0.99, 0.96] },
  { h: 21.8, sun: [0.34, 0.28, 0.46], sky: [0.095, 0.125, 0.29], hor: [0.18, 0.12, 0.24], gnd: [0.055, 0.045, 0.08], zen: [0.014, 0.030, 0.13], haze: [0.34, 0.16, 0.27], fog: [0.085, 0.075, 0.17], fsun: [0.45, 0.2, 0.25], dens: 0.0034, night: 1, exp: 1.22, sat: 1.2, tint: [0.99, 0.98, 1.04] },
  { h: 24, sun: [0.15, 0.26, 0.46], sky: [0.045, 0.085, 0.19], hor: [0.045, 0.075, 0.15], gnd: [0.028, 0.030, 0.055], zen: [0.005, 0.014, 0.050], haze: [0.045, 0.070, 0.150], fog: [0.026, 0.044, 0.100], fsun: [0.08, 0.13, 0.24], dens: 0.0034, night: 1, exp: 1.3, sat: 1.2, tint: [0.97, 0.99, 1.05] },
];
export const GRADE = { exposure: { value: 1 }, sat: { value: 1.05 }, tint: { value: new THREE.Vector3(1, 1, 1) } };
export const MOON = { dir: new THREE.Vector3(), day: true };

/** hour 0–24, rain 0–1, wet 0–1, cloud 0–1 */
export function setEnvironment(hour: number, rain: number, wet: number, cloud: number): void {
  const h = ((hour % 24) + 24) % 24; let i = 0; while (i < K.length - 2 && K[i + 1]!.h <= h) i++;
  const a = K[i]!, b = K[i + 1]!, t = clamp((h - a.h) / (b.h - a.h), 0, 1);
  const c = (k: 'sun' | 'sky' | 'hor' | 'gnd' | 'zen' | 'haze' | 'fog' | 'fsun' | 'tint'): C3 => [0, 1, 2].map((q) => lerp(a[k][q]!, b[k][q]!, t)) as C3; const n = (k: 'dens' | 'night' | 'exp' | 'sat') => lerp(a[k], b[k], t);
  const day = h > 5.3 && h < 21.3; const ov = Math.max(rain, cloud * 0.75); // mulenhet
  // Nordisk sol: låg båge i söder. Natten har månen.
  const p = day ? (h - 5.3) / 16 : (((h + 24 - 21.3) % 24) / 8) * 0.8 + 0.1; const az = lerp(1.9, -1.9, p), el = day ? Math.sin(p * Math.PI) * 0.72 + 0.10 : Math.sin(p * Math.PI) * 0.55 + 0.35;
  const d = G.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * 0.75 + (day ? 0 : -0.55)).normalize(); void d; MOON.day = day;
  const grey = (v: C3, k: number, l = 1): C3 => { const m = (v[0] * 0.3 + v[1] * 0.55 + v[2] * 0.15) * l; return [lerp(v[0], m * 0.96, k), lerp(v[1], m, k), lerp(v[2], m * 1.09, k)]; };
  // Släck solen när den byter till måne
  const swap = day ? smooth(0, 0.05, p) * smooth(1, 0.95, p) : smooth(0.1, 0.18, p) * smooth(0.9, 0.82, p); const sk = swap * (1 - ov * 0.86);
  const s = c('sun'); G.uSunCol.value.set(s[0] * sk, s[1] * sk, s[2] * sk);
  G.uSky.value.set(...grey(c('sky'), ov * 0.75, 0.95)); G.uHor.value.set(...grey(c('hor'), ov * 0.75, 0.95)); G.uGnd.value.set(...grey(c('gnd'), ov * 0.5)); G.uZen.value.set(...grey(c('zen'), ov * 0.9, 1.25)); G.uHaze.value.set(...grey(c('haze'), ov * 0.85, 0.85)); G.uFogCol.value.set(...grey(c('fog'), ov * 0.7, 0.95)); const fs = c('fsun'); G.uFogSun.value.set(fs[0] * (1 - ov), fs[1] * (1 - ov), fs[2] * (1 - ov));
  G.uFog.value.set(n('dens') * (1 + rain * 1.5), 0.022, 0, 1 - ov * 0.8);
  const nk = Math.max(n('night'), ov > 0.6 ? (ov - 0.6) * 0.9 : 0); G.uNight.value = nk; G.uWet.value = wet; G.uRain.value = rain; G.uCloud.value = day ? clamp(0.35 + cloud * 0.5 - rain * 0.4, 0, 0.8) : 0; G_HOUR.value = h;
  G.uAurora.value = !day ? clamp(1 - ov * 1.6, 0, 1) * smooth(0.12, 0.25, p) * smooth(0.95, 0.8, p) : 0;
  GRADE.exposure.value = n('exp') * (1 + ov * 0.08); GRADE.sat.value = n('sat') * (1 - ov * 0.08); GRADE.tint.value.set(...c('tint'));
}
