/** Skogens egna saker: vindfällen och stubbar med mossa, tickor och svampar. Origo på marken, stocken ligger längs z. */
import type * as THREE from 'three';
import { Geo, shade } from './geo.ts';
import { TAU, kurva, yta } from './form.ts';
import { ormbunke } from './nature.ts';
import type { PropFn } from './props_out.ts';
import { Rng } from '../../shared/rng.ts';
import { lerp } from '../../shared/math.ts';

const BARK = 0xb39678, VED = 0xcda56c, MOSSA = 0x62733a;
/** Svamp: vit fot och välvd hatt. röd = flugsvamp med vita prickar, annars brun. */
const svamp = (g: Geo, x: number, y: number, z: number, h: number, rod: boolean, r: Rng): void => {
  g.push().t(x, y, z).rz(r.range(-0.14, 0.14)).rx(r.range(-0.14, 0.14)); g.m({ c: 0xf0e8d6, l: 'flat', r: 0.8 }); g.lathe([[h * 0.2, -0.02], [h * 0.12, h * 0.18], [h * 0.1, h * 0.86]], 8); g.m({ c: 0xe6dac2, r: 0.9 }); g.lathe([[0.001, h * 0.8], [h * 0.5, h * 0.78]], 10);
  g.m({ c: rod ? 0xc93a24 : 0x9a6236, l: 'flat', r: rod ? 0.35 : 0.6 }); g.lathe([[h * 0.5, h * 0.77], [h * 0.52, h * 0.84], [h * 0.42, h * 1.0], [h * 0.22, h * 1.11], [0.001, h * 1.14]], 12);
  if (rod) g.only(1, () => { g.m({ c: 0xfaf4e6, l: 'flat', r: 0.8 }); for (let i = 0; i < 8; i++) { const a = i * 2.4, q = i === 0 ? 0.1 : 0.2 + (i % 3) * 0.13; g.sphere(h * 0.05, 5, { x: Math.cos(a) * q * h, y: h * (1.13 - q * q * 1.1), z: Math.sin(a) * q * h, sy: 0.55 }); } }); g.pop();
};
/** Ticka: halvrund hylla på barken, ljus kant och undersida, brunt i ringar mot stammen. a = åt vilket håll den sticker ut (vinkel kring y, 0 = +z). */
const ticka = (g: Geo, x: number, y: number, z: number, a: number, s: number): void => {
  const P = (b: number, k: number, h: number) => [Math.sin(b) * k * s * 1.12, h * s, Math.cos(b) * k * s * 0.92 - s * 0.12], V = (u: number) => (u - 0.5) * 3.5; g.push().t(x, y, z).ry(a); g.m({ c: 0xffffff, l: 'flat', r: 0.8 });
  yta(g, 10, 5, (u, v) => P(V(u), 1 - v, 0.10 + 0.52 * v ** 0.75 + 0.05 * Math.sin(v * 15)), { col: (_u, v) => [0xf3e6ca, 0xd79a50, 0xa9632f, 0x7f4a2a, 0x64402c, 0x5a3c2c][Math.round(v * 5)]! }); yta(g, 10, 2, (u, v) => P(V(u), v, 0.10 - 0.26 * (1 - v)), { col: (_u, v) => (v > 0.9 ? 0xf3e6ca : 0xd8c8a4), ao: (_u, v) => 0.55 + 0.45 * v }); g.pop();
};

/** Färsk stubbe där ett träd har fällts: ljus snittyta med årsringar, fällskär, uppfläkt kant i mitten och spån runt om. k = 0 gran, 1 tall, 2 björk. */
export function huggStubbe(k: number): THREE.BufferGeometry {
  const g = new Geo(), r = new Rng(300 + k), r0 = [0.21, 0.25, 0.15][k]!, bark = [0x8c6d59, 0x8f7a64, 0xefe9de][k]!, H = 0.3, f = k * 1.9, Rr = (a: number, y: number) => r0 * (1 + 0.75 * Math.exp(-Math.max(0, y + 0.1) * 3.4)) * (1 + 0.035 * Math.sin(a * 5 + f) + 0.02 * Math.sin(a * 11 - f)), top = (x: number) => (x > r0 * 0.12 ? H - (x - r0 * 0.12) * 0.62 : H + 0.012);
  g.m({ c: bark, l: 'bark', r: 1 }); yta(g, 22, 5, (u, v) => { const a = -u * TAU, y = -0.35 + (H + 0.35) * v, q = Rr(a, Math.max(0, y)), x = Math.cos(a) * q; return [x, v === 1 ? top(x) : Math.min(y, top(x) - 0.012), Math.sin(a) * q]; }, { wrap: true, ao: (_u, v) => 0.6 + 0.4 * v, col: (u, v) => (k === 2 && Math.sin(u * 19 + f) * Math.sin(v * 23 + u * 40) > 0.45 ? 0x3a3430 : bark) });
  g.m({ c: 0xe2bd84, l: 'flat', r: 0.9 }); yta(g, 24, 9, (u, v) => { const a = -u * TAU, q = Rr(a, H) * (1 - v), x = Math.cos(a) * q; return [x, top(x) + 0.004, Math.sin(a) * q]; }, { wrap: true, col: (_u, v) => { const i = Math.round(v * 9); return i === 0 ? shade(bark, 0.7) : i === 9 ? 0xb98a56 : i % 2 ? 0xecc991 : 0xd0a468; } });
  /* den sista strimman ved som höll när trädet gick */ for (let i = 0; i < 9; i++) { const z = (i / 8 - 0.5) * r0 * 1.75; g.m({ c: shade(0xf0d3a0, r.range(0.86, 1.06)), l: 'grain', r: 0.9 }); g.cyl(0.02, 0.005, r.range(0.04, 0.13), 4, { x: r0 * 0.12 + r.range(-0.012, 0.012), y: H - 0.012, z, rz: r.range(-0.3, 0.2), rx: r.range(-0.16, 0.16), flat: true }); }
  for (let i = 0; i < 15; i++) { const a = i * 2.4 + r.range(-0.3, 0.3), q = r0 + r.range(0.18, 0.52); g.m({ c: shade(0xe8c890, r.range(0.8, 1.08)), l: 'grain', r: 0.9 }); g.box(r.range(0.03, 0.06), 0.012, r.range(0.05, 0.11), 0.003, { x: Math.cos(a) * q, y: 0.008, z: Math.sin(a) * q, ry: r.range(0, 6), rx: r.range(-0.25, 0.25), rz: r.range(-0.2, 0.2) }); }
  return g.build();
}

export const SKOG: Record<string, PropFn> = {
  /** Omkullfallet träd. Udda id: rotvältan sitter kvar i änden. w = längd */
  stock(g, p, c) {
    const L = p.w ?? 5, r = c.r, rot = p.id % 2 === 1, b = r.range(-0.14, 0.14), f = r.range(0, 6), C = (t: number) => [b * Math.sin(t * 3.14), 0.23 - t * 0.05, lerp(-L / 2, L / 2, t)], R = (t: number) => lerp(0.30, 0.19, t) * (rot ? 1 + 0.5 * Math.max(0, 1 - t * 7) : 1);
    const pa = (a: number, t: number, o = 0) => { const q = C(t), k = R(t) * (1 + 0.05 * Math.sin(a * 3 + t * 6 + f) + 0.03 * Math.sin(a * 7 - t * 11)) + o; return [q[0]! + Math.cos(a) * k, q[1]! + Math.sin(a) * k, q[2]!]; };
    g.m({ c: BARK, l: 'bark', r: 1 }); yta(g, 14, 10, (u, v) => pa(u * TAU, v), { wrap: true, ao: (u) => 0.62 + 0.38 * Math.max(0, Math.sin(u * TAU) * 0.6 + 0.5) });
    // Brutna änden: ljus ved med flisor
    const e = C(1); g.m({ c: VED, l: 'grain', r: 0.9 }); g.push().t(e[0]!, e[1]!, e[2]! - 0.01).rx(Math.PI / 2); g.lathe([[R(1) * 1.02, -0.02], [R(1) * 0.82, 0.05], [R(1) * 0.4, 0.02], [0.001, 0.06]], 12, { flat: true }); for (let i = 0; i < 7; i++) { const a = i * 0.9 + f, q = R(1) * r.range(0.5, 0.92); g.m({ c: shade(VED, r.range(0.8, 1.08)), l: 'grain', r: 0.9 }); g.cyl(0.045, 0.004, r.range(0.10, 0.26), 4, { x: Math.cos(a) * q, z: Math.sin(a) * q, flat: true }); } g.pop();
    if (!rot) { const s = C(0); g.m({ c: VED, l: 'grain', r: 0.9 }); g.push().t(s[0]!, s[1]!, s[2]! + 0.01).rx(-Math.PI / 2); g.cyl(R(0) * 1.0, R(0) * 0.98, 0.03, 14, { flat: true }); g.m({ c: shade(VED, 0.72), l: 'grain', r: 0.9 }); for (const k of [0.72, 0.42]) g.lathe([[R(0) * k, 0.031], [R(0) * (k - 0.05), 0.032]], 14); g.pop(); }
    // Mossa längs ryggen: tjockast i mitten, kanten sjunker ner i barken
    g.m({ c: MOSSA, l: 'mossa', r: 1 }); for (const [t0, t1] of [[0.05, 0.46], [0.52, 0.86]] as const) { const o = r.range(-0.35, 0.35); yta(g, 6, 12, (u, v) => { const t = lerp(t0, t1, v), s = u * 2 - 1, k = Math.sin(v * 3.14159) ** 0.6, w = (0.72 + 0.28 * Math.sin(v * 17 + f) * Math.sin(v * 7)) * k; return pa(1.5708 + o + s * 1.05 * w, t, (1 - s ** 4) * 0.034 * Math.min(1, k * 1.6) - 0.012); }, { ao: (u) => 1 - 0.35 * Math.abs(u * 2 - 1) ** 3 }); }
    // Grenstumpar
    for (let i = 0; i < 4; i++) { const t = r.range(0.25, 0.9), a = r.range(0.2, 2.9), q = pa(a, t, -0.03), l = r.range(0.16, 0.5); g.m({ c: shade(BARK, 0.9), l: 'bark', r: 1 }); g.tube([q, [q[0]! + Math.cos(a) * l, q[1]! + Math.sin(a) * l, q[2]! + l * 0.4]], 0.036, 6, false, 0.022); }
    for (let i = 0; i < 3; i++) { const t = r.range(0.2, 0.8), s = r.chance(0.5) ? 1 : -1, a = s > 0 ? r.range(-0.1, 0.5) : Math.PI - r.range(-0.1, 0.5), q = pa(a, t, 0); ticka(g, q[0]!, q[1]!, q[2]!, (s * Math.PI) / 2, r.range(0.09, 0.15)); }
    if (rot) { // rotvälta: en skiva av jord och rötter som rests när trädet föll
      const z = -L / 2, m = [0, 0.5, z - 0.02]; g.m({ c: 0x5f4a3a, l: 'dirt', r: 1 }); g.push().t(m[0]!, m[1]!, m[2]!); yta(g, 18, 6, (u, v) => { const a = u * TAU, k = Math.sin(v * 3.14159), w = 0.62 * (1 + 0.16 * Math.sin(a * 3 + f) + 0.11 * Math.sin(a * 7 + f * 2)); return [Math.cos(a) * w * k, Math.sin(a) * w * k * 0.92, -Math.cos(v * 3.14159) * -0.17 * (1 + 0.3 * Math.sin(a * 5 + v * 4))]; }, { wrap: true, ao: (_u, v) => 0.7 + 0.3 * Math.sin(v * 3.14) }); g.pop();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + r.range(-0.2, 0.2), l = r.range(0.5, 0.95), k = r.range(-0.4, 0.4), P = [[Math.cos(a) * 0.12, 0.4 + Math.sin(a) * 0.12, z + 0.12], [Math.cos(a) * 0.45, 0.48 + Math.sin(a) * 0.42, z - 0.06], [Math.cos(a + k * 0.5) * (0.45 + l * 0.35), 0.5 + Math.sin(a + k * 0.5) * (0.42 + l * 0.35), z - 0.16 - l * 0.1], [Math.cos(a + k) * (0.45 + l * 0.6), 0.5 + Math.sin(a + k) * (0.42 + l * 0.55), z - 0.1 - l * 0.32]]; g.m({ c: shade(0x6e5745, r.range(0.85, 1.12)), l: 'bark', r: 1 }); g.tube(kurva(P, 3), r.range(0.045, 0.075), 6, false, 0.01); }
    }
    const n = p.id % 3; if (n === 0) for (let i = 0; i < 4; i++) svamp(g, 0.52 + r.range(-0.12, 0.2), 0, r.range(-0.9, 0.6), r.range(0.10, 0.19), true, r); else if (n === 1) for (let i = 0; i < 6; i++) svamp(g, -0.5 + r.range(-0.2, 0.1), 0, r.range(-0.5, 0.9), r.range(0.07, 0.13), false, r);
    if (c.fol) { const M = g.M, V = (x: number, z: number) => { const e = M.elements; return [e[0]! * x + e[8]! * z + e[12]!, e[13]!, e[2]! * x + e[10]! * z + e[14]!] as const; }; for (const [x, z] of [[0.62, -L * 0.3], [-0.6, L * 0.12]] as const) { const [X, Y, Z] = V(x, z + r.range(-0.3, 0.3)); ormbunke(c.fol, r, X, Y - 0.02, Z, r.range(0.5, 0.72)); } }
  },
  /** Stubbe med rotben, snett kapad med ett brott där trädet knäcktes. */
  stubbe(g, p, c) {
    const s = p.s, r = c.r, f = r.range(0, 6), H = 0.46 * s, R0 = 0.30 * s, n = 5, Rr = (a: number, y: number) => R0 * (1 + 0.05 * Math.sin(a * 6 + f) + 0.95 * Math.exp((-y / s) * 9) * Math.max(0, 0.42 + 0.58 * Math.cos(a * n + f))), top = (x: number, z: number) => H + x * 0.10 - z * 0.06;
    g.m({ c: BARK, l: 'bark', r: 1 }); yta(g, 30, 7, (u, v) => { const a = -u * TAU, y = -0.06 + (H + 0.06) * v, k = Rr(a, Math.max(0, y)), x = Math.cos(a) * k, z = Math.sin(a) * k; return [x, v === 1 ? top(x, z) : y * (1 + 0.1 * v * Math.cos(a)), z]; }, { wrap: true, ao: (_u, v) => 0.55 + 0.45 * Math.min(1, v * 2.4) });
    // Snittytan: årsringar, bark runt om och ett par torksprickor
    g.m({ c: VED, l: 'flat', r: 0.9 }); yta(g, 26, 11, (u, v) => { const a = -u * TAU, k = Rr(a, H) * (1 - v) * 0.995, x = Math.cos(a) * k, z = Math.sin(a) * k; return [x, top(x, z) + (v < 0.05 ? 0 : 0.006), z]; }, { wrap: true, col: (u, v) => { const i = Math.round(v * 11); return i === 0 ? shade(BARK, 0.62) : i === 11 ? shade(VED, 0.66) : shade(i % 2 ? VED : 0xb98a56, 1 - 0.05 * Math.sin(u * TAU * 2 + f)); } });
    g.m({ c: 0x6b4a30, l: 'flat', r: 1 }); for (let i = 0; i < 3; i++) { const a = f + i * 2.2, l = R0 * r.range(0.5, 0.85), q = (k: number, w: number) => { const x = Math.cos(a) * k - Math.sin(a) * w, z = Math.sin(a) * k + Math.cos(a) * w; return [x, top(x, z) + 0.009, z]; }; g.triP(q(R0 * 0.08, 0), q(l, 0.013 * s), q(l, -0.013 * s)); }
    g.m({ c: MOSSA, l: 'mossa', r: 1 }); const o = r.range(0, 6); yta(g, 10, 6, (u, v) => { const q = u * 2 - 1, a = o - q * 1.15 * (0.55 + 0.45 * Math.sin(v * 3.1 + 0.4)), y = H * 0.86 * v ** 1.1, k = Rr(a, y) + (1 - q ** 4) * 0.03 * Math.sin(Math.min(1, v * 1.02) * 3.14) ** 0.4 - 0.01; return [Math.cos(a) * k, y - 0.02, Math.sin(a) * k]; }, { ao: (_u, v) => 0.7 + 0.3 * v });
    for (let i = 0; i < 3; i++) { const a = o + 2.2 + i * 0.5, y = H * (0.34 + i * 0.17); ticka(g, Math.cos(a) * Rr(a, y), y, Math.sin(a) * Rr(a, y), Math.PI / 2 - a, (0.13 - i * 0.02) * s); }
    if (p.id % 2) for (let i = 0; i < 5; i++) { const a = o + 3.6 + i * 0.32; svamp(g, Math.cos(a) * r.range(0.5, 0.72) * s, 0, Math.sin(a) * r.range(0.5, 0.72) * s, r.range(0.08, 0.17), p.id % 4 === 1, r); }
  },
};
