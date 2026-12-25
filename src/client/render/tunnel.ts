/** Flykttunnelns insida: jordväggar, stöttor, spång, lyktor och schakt med stegar. Allt räknas ur gångens egna mått och syns bara för den som är där nere. */
import * as THREE from 'three';
import { SCHAKT, type Gang } from '../../shared/world/gang.ts';
import { hash2, noise3, Rng } from '../../shared/rng.ts';
import { clamp, damp, smooth } from '../../shared/math.ts';
import { Geo, mixc, shade } from './geo.ts';
import { brada, bradaz, cirkel, HP, kurva, tra, yta } from './form.ts';
import { kropp, rund } from './sten.ts';
import type { DynLight } from './gfx.ts';

/** Synliga mått: halva bredden, höjden och takets rundning. Lite utanför det man krockar med, så att jorden får vara ojämn. */
const W = 0.985, H = 2.17, KR = 0.42;
const TRA = 0x8d6844, MORK = 0x64472f, JARN = 0x33383e;
/** Lyktans plats på stolpen och hur långt den lyser. */
const LYX = 0.735, LYY = 1.66, LYR = 5.6;

/** Tvärsnittet från höger golvkant, upp över taket och ner till vänster. */
const SNITT: [number, number, number, number][] = (() => {
  const L: [number, number, number, number][] = []; for (let i = 0; i <= 13; i++) L.push([W, ((H - KR) * i) / 13, 1, 0]); for (let i = 1; i <= 6; i++) { const a = (i / 6) * HP; L.push([W - KR + Math.cos(a) * KR, H - KR + Math.sin(a) * KR, Math.cos(a), Math.sin(a)]); }
  for (const x of [SCHAKT - 0.005, 0.41, 0.275, 0.14, 0]) L.push([x, H, 0, 1]); const n = L.length; for (let i = n - 2; i >= 0; i--) { const q = L[i]!; L.push([-q[0], q[1], -q[2], q[3]]); } return L;
})();
/** Mjukt brus mellan 0 och 1. */
const bru = (x: number, y: number, z: number): number => noise3(x, y, z) * 0.5 + 0.5;
/** Spår av hackan: plana hugg i olika lutning, sida vid sida. a och b i meter längs ytan, s = huggens storlek. */
const hugg = (a: number, b: number, q: number, s: number, djup: number): number => {
  const i0 = Math.floor(a / s), j0 = Math.floor(b / s), Q = Math.round(q * 10); let d0 = 9, o = 0; for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const h = hash2(i, j, Q), k = hash2(i, j, Q + 7), dx = a / s - i - 0.5 - (h - 0.5) * 0.8, dy = b / s - j - 0.5 - (k - 0.5) * 0.8, d = dx * dx + dy * dy; if (d < d0) { d0 = d; o = (hash2(i, j, Q + 3) - 0.5) * djup + (dx * (k - 0.5) + dy * (h - 0.5)) * djup * 2.2; } } return o;
};
/** Så mycket jorden buktar ut på en plats i tvärsnittet. l = hur långt upp längs väggen, räknat från golvet. */
const bukt = (x: number, y: number, z: number, q: number): number => { const l = y < H - KR ? y : H - KR + Math.atan2(y - H + KR, Math.max(0.001, Math.abs(x) - W + KR)) * 0.45 + Math.max(0, W - KR - Math.abs(x)); return bru(x * 1.1 + q, y * 1.1, z * 1.1) * 0.14 + 0.005 + hugg((x < 0 ? -l - 3 : l + 3), z, q, 0.34, 0.1); };
/** Jordens lager: mull överst, sand och lera i mitten, blöt grus längst ner. y räknas från golvet. */
const lager = (x: number, y: number, z: number, q: number): number => {
  const n = bru(x * 0.7 + q, y * 0.4, z * 0.7), m = bru(x * 5, y * 5, z * 5 + q), h = y + (n - 0.5) * 0.75; let c = mixc(0x5d4a3c, 0x77604c, smooth(0.35, 0.95, h)); c = mixc(c, 0x8f7f6b, smooth(1.02, 1.08, h) * smooth(1.34, 1.28, h) * 0.85); c = mixc(c, 0x3f322b, smooth(1.5, 1.7, h)); c = mixc(c, 0x55524d, smooth(0.42, 0.2, h) * 0.85); return shade(c, 0.8 + 0.4 * m);
};
/** Packad jord ritas av skuggaren (JORD_GLSL). Råheten 1 skiljer den från berg. */
const jordM = (g: Geo) => g.m({ c: 0x6d4d33, l: 'berg', r: 1 });
/** Stenar som sticker ut ur jorden, i två finheter. Formerna huggs en gång och läggs sedan ut många gånger. */
const FORM: Geo[] = [], SM = new THREE.Matrix4(), SQ = new THREE.Quaternion(), SE = new THREE.Euler(), SP = new THREE.Vector3(), SS = new THREE.Vector3();
const sten = (g: Geo, r: Rng, x: number, y: number, z: number, s: number): void => {
  if (!FORM.length) for (let i = 0; i < 8; i++) { const q = new Rng(60 + i * 3), G = new Geo(); kropp(G, [0, 0, 0], rund(q, [q.range(0.95, 1.2), q.range(0.72, 0.95), q.range(0.85, 1.1)], 11), i < 4 ? 3 : 1, 12, 0xffffff, 0.04); FORM.push(G); }
  g.add(FORM[(s > 0.075 ? 0 : 4) + r.int(0, 3)]!, SM.compose(SP.set(x, y, z), SQ.setFromEuler(SE.set(r.range(-0.7, 0.7), r.range(0, 6.28), r.range(-0.5, 0.5))), SS.setScalar(s)), shade(mixc(0xfffaf0, 0xd9ccb6, r.next()), r.range(0.72, 1)));
};

/** Jorden runt om: väggar, tak och golv i hela gångens längd, med hål i taket där schakten går upp. */
function jorden(G: Gang): Geo {
  const g = new Geo(), q = (G.id % 97) * 1.7, r = new Rng(G.id * 13 + 5), n = Math.max(4, Math.round((G.L - 1.2) / 0.135)), Z = [-0.57, -0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42, SCHAKT]; for (let i = 1; i < n; i++) Z.push(0.6 + ((G.L - 1.2) * i) / n); Z.push(G.L - SCHAKT, G.L - 0.42, G.L - 0.28, G.L - 0.14, G.L, G.L + 0.14, G.L + 0.28, G.L + 0.42, G.L + 0.57); const m = SNITT.length - 1;
  jordM(g); const P = (i: number, j: number): number[] => { const z = Z[i]!, [x, y, nx, ny] = SNITT[j]!, b = bukt(x, y, z, q) * (y < 0.01 ? 0.6 : 1); return [x + nx * b, G.golv(z) + y + ny * b, z]; };
  yta(g, Z.length - 1, m, (u, v) => P(Math.round(u * (Z.length - 1)), Math.round(v * m)), { hal: (i, j) => (Z[i]! < SCHAKT - 0.01 || Z[i + 1]! > G.L - SCHAKT + 0.01) && Math.abs(SNITT[j]![0] + SNITT[j + 1]![0]) < 2 * SCHAKT - 0.02 && SNITT[j]![1] > 1.9, col: (u, v) => { const i = Math.round(u * (Z.length - 1)), j = Math.round(v * m), s = SNITT[j]!; return lager(s[0], s[1], Z[i]!, q); }, ao: (u, v) => { const i = Math.round(u * (Z.length - 1)), s = SNITT[Math.round(v * m)]!, b = bukt(s[0], s[1], Z[i]!, q); return clamp(0.62 + 0.38 * smooth(0, 0.5, s[1]) - 1.9 * Math.max(0, b - 0.08) - 0.16 * smooth(1.7, 2.1, s[1]), 0.25, 1); } });
  // golvet: trampat i mitten, lös jord längs väggarna
  const X = [-W - 0.12, -0.86, -0.7, -0.45, -0.15, 0.15, 0.45, 0.7, 0.86, W + 0.12]; jordM(g); yta(g, Z.length - 1, X.length - 1, (u, v) => { const z = Z[Math.round(u * (Z.length - 1))]!, x = X[Math.round(v * (X.length - 1))]!, a = Math.abs(x); return [x, G.golv(z) - 0.02 + 0.03 * bru(x * 4, 0, z * 4) + smooth(0.6, 1, a) * (0.07 + 0.11 * bru(x * 2, 3, z * 2.2)), z]; }, { col: (u, v) => { const z = Z[Math.round(u * (Z.length - 1))]!, a = Math.abs(X[Math.round(v * (X.length - 1))]!); return shade(mixc(0x46372b, 0x6b5442, smooth(0.35, 0.9, a)), 0.85 + 0.3 * bru(a * 5, 7, z * 5)); }, ao: (_u, v) => 1 - 0.4 * smooth(0.7, 1.05, Math.abs(X[Math.round(v * (X.length - 1))]!)) });
  // kortsidorna vid sidan av brädväggen
  for (const s of [0, 1]) for (const k of [-1, 1]) { jordM(g); g.push().t(0, G.golv(s ? G.L : 0), s ? G.L + 0.56 : -0.56).ry(s ? Math.PI : 0); yta(g, 5, 16, (u, v) => { const x = k * (0.52 + 0.6 * (k > 0 ? u : 1 - u)), y = v * 2.4 - 0.05; return [x, y, 0.02 - 0.5 * bru(x * 2 + q, y * 2, s * 9) * 0.2 - hugg(x, y, q + 5 + s, 0.34, 0.08)]; }, { col: (u, v) => lager(u, v * 2.3, s * 9, q), ao: (_u, v) => 0.6 + 0.4 * smooth(0, 0.4, v) }); g.pop(); }
  // stenar i väggarna och rötter som hänger ner
  for (let i = 0; i < G.L * 9; i++) { const z = r.range(0.7, G.L - 0.7), k = r.chance(0.5) ? 1 : -1, grus = i > G.L * 1.6, y = grus ? 0.24 + (r.next() - r.next()) * 0.24 + (bru(k * W * 0.7 + q, 0.1, z * 0.7) - 0.5) * -0.6 : r.range(0.05, 1.9) * r.range(0.6, 1), s = grus ? r.range(0.014, 0.042) : r.range(0.045, 0.085) * (r.chance(0.2) ? 1.8 : 1); if (y < 0.03) continue; const j = Math.min(18, Math.round((y / (H - KR)) * 13)), [x, , nx] = SNITT[j]!; sten(g, r, k * (x + nx * bukt(k * x, y, z, q) - s * (grus ? 0.55 : 0.3)), G.golv(z) + y, z, s); }
  for (let i = 0; i < G.L * 0.9; i++) { const z = r.range(0.8, G.L - 0.8), x = r.range(-0.8, 0.8), y = G.golv(z) + H + 0.08, l = r.range(0.12, 0.42); g.m({ c: shade(mixc(0x7d5a3a, 0xa98a63, r.next()), r.range(0.7, 1)), l: 'grain', r: 0.9 }); const a = r.range(0, 6.28), K = kurva([[x, y + 0.05, z], [x + Math.sin(a) * l * 0.35, y - l * 0.45, z + Math.cos(a) * l * 0.35], [x + Math.sin(a + 1.2) * l * 0.5, y - l, z + Math.cos(a + 1.2) * l * 0.5]], 3); g.tube(K, r.range(0.006, 0.013), 5, false, 0.002); if (r.chance(0.5)) g.tube(kurva([K[3]!, [K[3]![0]! + r.range(-0.1, 0.1), K[3]![1]! - l * 0.3, K[3]![2]! + r.range(-0.1, 0.1)], [K[3]![0]! + r.range(-0.16, 0.16), K[3]![1]! - l * 0.42, K[3]![2]! + r.range(-0.16, 0.16)]], 2), 0.005, 4, false, 0.0015); }
  return g;
}
/** Jordväggen längst in, där man hackar. Den gröps ur i mitten. */
function fronten(q: number): Geo {
  const g = new Geo(), R = 1.62, dj = (a: number, s: number): number => { const x = Math.cos(a) * s * R, y = Math.sin(a) * s * R; return 0.2 * (1 - smooth(0, 0.62, s)) + 0.26 * (bru(x * 1.6 + q, y * 1.6, q) - 0.5) + hugg(x, y, q, 0.3, 0.19); };
  jordM(g); yta(g, 72, 22, (u, v) => { const a = u * Math.PI * 2, s = v ** 0.8; return [Math.cos(a) * s * R, Math.sin(a) * s * R, dj(a, s)]; }, { wrap: true, col: (u, v) => { const a = u * Math.PI * 2, s = v ** 0.8, x = Math.cos(a) * s * R, y = Math.sin(a) * s * R; return shade(mixc(0x614b3b, 0x86694f, bru(x * 1.1, y * 2.4 + q, 1)), 0.8 + 0.4 * bru(x * 6, y * 6, q)); }, ao: (u, v) => clamp(1 - 2.1 * Math.max(0, dj(u * Math.PI * 2, v ** 0.8) - 0.06), 0.45, 1) });
  const r = new Rng(31 + q); for (let i = 0; i < 60; i++) { const a = r.range(0, 6.28), s = Math.sqrt(r.next()) * 0.72; sten(g, r, Math.cos(a) * s * R, Math.sin(a) * s * R, dj(a, s) - 0.005, i < 14 ? r.range(0.07, 0.15) : r.range(0.02, 0.05)); } return g;
}
/** Högen med lös jord framför väggen. */
function hogen(): Geo {
  const g = new Geo(), r = new Rng(77); jordM(g); yta(g, 30, 10, (u, v) => { const a = u * Math.PI * 2, s = 1 - v, n = bru(Math.cos(a) * 2 * s, Math.sin(a) * 2 * s, 5); return [Math.cos(-a) * s * (0.92 + 0.12 * n), 0.25 * (1 - s * s) ** 1.2 * (0.7 + 0.6 * n) - 0.03, Math.sin(-a) * s * (0.42 + 0.16 * n)]; }, { wrap: true, col: (u, v) => shade(mixc(0x50392a, 0x7a5a3e, bru(u * 9, v * 5, 2)), 0.85 + 0.3 * bru(u * 20, v * 9, 4)) });
  for (let i = 0; i < 26; i++) { const a = r.range(0, 6.28), s = Math.sqrt(r.next()) * 1.05, k = r.range(0.018, 0.06); g.m({ c: shade(0x6b4d35, r.range(0.7, 1.2)), l: 'berg', r: 1 }); g.push().t(Math.cos(a) * s * 0.95, Math.max(0.01, 0.22 * (1 - s * s)) + k * 0.3, Math.sin(a) * s * 0.5).ry(a * 3); g.sphere(k, 6, { sx: r.range(0.8, 1.3), sy: 0.75, sz: r.range(0.8, 1.2) }); g.pop(); } for (let i = 0; i < 5; i++) sten(g, r, r.range(-0.7, 0.7), 0.05, r.range(-0.6, 0.1), r.range(0.05, 0.1)); return g;
}
/** En ram av två stolpar och en bjälke. */
function ramen(v: number): Geo {
  const g = new Geo(), r = new Rng(9 + v * 7); for (const s of [-1, 1]) { tra(g, r, v === 1 ? MORK : TRA, 0.05); g.push().t(s * 0.9, 0, r.range(-0.015, 0.015)).rz(s * r.range(0, 0.012)); g.box(0.145, 2.02, 0.145, 0.018); g.pop(); brada(g, r, MORK, 0.3, 0.05, 0.22, s * 0.88, 0.02, 0, { bev: 0.012 }); g.push().t(s * 0.79, 1.93, 0).rz(s * 0.785); tra(g, r, TRA); g.box(0.07, 0.3, 0.08, 0.01, { c: true }); g.pop(); g.m({ c: JARN, m: true, r: 0.5 }); for (const y of [0.012, 0.055]) g.cyl(0.009, 0.009, 0.012, 6, { x: s * (0.86 + y), y: 1.955 + y, z: 0.0725, rx: HP }); }
  brada(g, r, v === 2 ? MORK : TRA, 1.99, 0.145, 0.16, 0, 2.075, 0, { bev: 0.018, rz: r.range(-0.008, 0.008) }); for (const s of [-1, 1]) brada(g, r, TRA, 0.13, 0.035, 0.1, s * 0.62, 2.164, 0.01, { rz: s * 0.1 }); return g;
}
/** Spång, takbrädor och ibland väggbrädor mellan två ramar. */
function facket(G: Gang, a: number, b: number, k: number): Geo {
  const g = new Geo(), r = new Rng(G.id * 5 + k * 31), lut = Math.atan2(G.golv(b) - G.golv(a), b - a), L = b - a, mitt = (a + b) / 2, y = (z: number) => G.golv(z); const langs = (w: number, h: number, x: number, Y: number, l = L, c = TRA) => { g.push().t(x, y(mitt) + Y, mitt).rx(-lut); bradaz(g, r, c, w, h, l, 0, 0, 0, { bev: 0.006 }); g.pop(); };
  for (const x of [-0.31, 0.31]) langs(0.08, 0.04, x, 0.015, L + 0.02, MORK); const n = Math.max(2, Math.round(L / 0.205)); for (let i = 0; i < n; i++) { if (r.chance(0.05)) continue; const z = a + (L * (i + 0.5)) / n; brada(g, r, shade(TRA, r.range(0.72, 1.02)), r.range(0.84, 1), 0.028, L / n - r.range(0.03, 0.06), r.range(-0.03, 0.03), y(z) + 0.05, z, { rx: -lut + r.range(-0.012, 0.012), ry: r.range(-0.035, 0.035), bev: 0.006 }); }
  const tat = r.chance(0.55); for (const x of tat ? [-0.66, -0.34, -0.02, 0.3, 0.62] : r.chance(0.6) ? [-0.45, 0.35] : [0.05]) langs(r.range(0.2, 0.29), 0.03, x + r.range(-0.03, 0.03), 2.168, L + r.range(0.02, 0.18), shade(TRA, r.range(0.75, 1.05)));
  for (const s of [-1, 1]) if (r.chance(0.42)) { const m = r.int(2, 5); for (let i = 0; i < m; i++) langs(0.03, r.range(0.16, 0.22), s * 0.95, 0.3 + i * r.range(0.3, 0.36), L + r.range(0.02, 0.12), shade(MORK, r.range(0.85, 1.25))); } return g;
}
/** Fotogenlykta som hänger på en spik i stolpen eller står på marken. Origo mitt i glaset. */
function lyktan(spik: boolean): Geo {
  const g = new Geo(), T = 0x8e3a26; g.m({ c: T, l: 'metal', r: 0.42 }); g.cyl(0.062, 0.05, 0.05, 14, { y: -0.115 }); g.cyl(0.05, 0.03, 0.022, 12, { y: -0.066 }); g.m({ c: 0xffd08a, e: 7, r: 0.3 }); g.lathe([[0.026, -0.046], [0.045, -0.02], [0.047, 0.012], [0.032, 0.05], [0.026, 0.062]], 12); g.m({ c: T, l: 'metal', r: 0.42 }); g.lathe([[0.03, 0.058], [0.046, 0.064], [0.05, 0.074], [0.03, 0.098], [0.02, 0.116], [0.001, 0.122]], 14); g.m({ c: JARN, m: true, r: 0.45 }); for (let i = 0; i < 4; i++) { const a = i * HP + 0.4; g.tube([[Math.sin(a) * 0.05, -0.062, Math.cos(a) * 0.05], [Math.sin(a) * 0.057, 0, Math.cos(a) * 0.057], [Math.sin(a) * 0.05, 0.066, Math.cos(a) * 0.05]], 0.003, 4); } for (const s of [-1, 1]) g.tube([[s * 0.058, -0.09, 0], [s * 0.072, 0.02, 0], [s * 0.05, 0.08, 0]], 0.0055, 5);
  g.tube(kurva([[-0.06, 0.02, 0], [-0.052, 0.12, 0], [0, 0.17, 0], [0.052, 0.12, 0], [0.06, 0.02, 0]], 4), 0.003, 4); if (!spik) return g; g.m({ c: JARN, m: true, r: 0.5 }); g.push().t(0, 0.168, 0).rz(HP); g.cyl(0.005, 0.005, 0.12, 6, { y: -0.1 }); g.pop(); return g;
}
/** Schaktet upp till luckan: brädväggar, krage runt hålet i taket och stegen mot kortsidan (−z). h = från golvet till luckan. */
function schaktet(h: number, seed: number): Geo {
  const g = new Geo(), r = new Rng(seed), S = SCHAKT + 0.015, y0 = H - 0.12, vagg = (rot: number, y: number, dj: number) => { g.push().ry(rot); const n = 7, w = (2 * S + 0.06) / n; for (let i = 0; i < n; i++) { tra(g, r, shade(MORK, r.range(0.95, 1.35)), 0.08); const H2 = h - y - 0.015; g.ca = 255; g.box(w - 0.007, H2, 0.03, 0.005, { x: -S - 0.03 + w * (i + 0.5), y, z: -dj - 0.015 + r.range(-0.004, 0.004), skip: 'n' }); } g.pop(); };
  vagg(0, 0, S + 0.005); for (const a of [HP, Math.PI, -HP]) vagg(a, y0, S); /* tvärslåar */ for (let y = h - 0.35; y > y0 + 0.25; y -= 0.95) for (const a of [HP, Math.PI, -HP]) { g.push().ry(a); brada(g, r, TRA, 2 * S, 0.09, 0.04, 0, y, -S + 0.02); g.pop(); }
  for (const s of [-1, 1]) bradaz(g, r, TRA, 0.12, 0.14, 1.3, s * (S + 0.055), y0 + 0.03, 0.04, { bev: 0.014 }); brada(g, r, TRA, 1.9, 0.14, 0.12, 0, y0 + 0.03, S + 0.055, { bev: 0.014 });
  // stegen
  const z = -0.46; for (const s of [-1, 1]) { tra(g, r, TRA, 0.05); g.box(0.045, h - 0.06, 0.07, 0.01, { x: s * 0.245, y: 0, z: z - 0.02 }); g.m({ c: JARN, m: true, r: 0.5 }); for (let y = 0.6; y < h - 0.2; y += 1.2) g.box(0.03, 0.05, 0.07, 0.004, { x: s * 0.245, y, z: z - 0.07 }); } for (let y = 0.15; y < h - 0.12; y += 0.3) { tra(g, r, shade(TRA, 1.12), 0.05); g.push().t(0, y, z + 0.005).rz(HP); g.cyl(0.019, 0.019, 0.52, 9, { y: -0.26 }); g.pop(); }
  return g;
}
/** Luckans undersida, stängd. Gångjärnen sitter på +z. */
function locket(): Geo { const g = new Geo(), r = new Rng(5); for (let i = 0; i < 6; i++) { tra(g, r, shade(TRA, r.range(0.8, 1.05)), 0.05); const w = 1.06 / 6; g.push().t(-0.53 + w * (i + 0.5), 0.02, 0).rx(HP); g.box(w - 0.006, 1.06, 0.035, 0.005, { c: true }); g.pop(); } for (const z of [-0.33, 0.33]) brada(g, r, MORK, 1, 0.045, 0.11, 0, -0.02, z); brada(g, r, MORK, 0.9, 0.04, 0.09, 0, -0.018, 0, { ry: 0.63 }); g.m({ c: JARN, m: true, r: 0.45 }); for (const s of [-1, 1]) g.box(0.05, 0.008, 0.5, 0.002, { x: s * 0.36, y: -0.052, z: 0.26 }); g.push().t(0, -0.06, -0.36).rx(HP); g.tube(cirkel(0.05, 14), 0.008, 6, true); g.pop(); g.box(0.12, 0.012, 0.06, 0.003, { y: -0.05, z: -0.36 }); return g; }
/** Hink med jord och en spade lutad mot väggen. */
function redskap(): Geo {
  const g = new Geo(), r = new Rng(3); g.push().t(-0.74, 0.02, 0); g.m({ c: 0x8d979c, l: 'metal', m: true, r: 0.45 }); g.lathe([[0.098, 0], [0.135, 0.25], [0.142, 0.255], [0.142, 0.262], [0.13, 0.262], [0.126, 0.2]], 18); g.m({ c: 0x553e2d, l: 'dirt', r: 0.95 }); g.lathe([[0.128, 0.215], [0.07, 0.262], [0.001, 0.285]], 14); g.m({ c: JARN, m: true, r: 0.5 }); g.tube(kurva([[-0.14, 0.235, 0], [-0.13, 0.2, 0.09], [0, 0.17, 0.155], [0.13, 0.2, 0.09], [0.14, 0.235, 0]], 4), 0.004, 5); g.pop();
  g.push().t(0.86, 0.03, 0.12).rz(-0.1).rx(-0.05); tra(g, r, 0xb08d62, 0.03); g.cyl(0.016, 0.018, 1.05, 9, { y: 0.24 }); g.m({ c: 0x59646c, m: true, r: 0.4 }); g.push().t(0, 0.02, 0); g.box(0.2, 0.27, 0.012, 0.004); g.pop(); g.cyl(0.021, 0.024, 0.16, 9, { y: 0.24 }); tra(g, r, 0xb08d62, 0.03); g.push().t(0, 1.3, 0).rz(HP); g.cyl(0.013, 0.013, 0.13, 8, { y: -0.065 }); g.pop(); g.pop(); return g;
}

export class TunnelVy {
  group = new THREE.Group(); G: Gang | null = null; private rot = new THREE.Group(); private front: { grupp: THREE.Group; relief: THREE.Object3D; s: number; mal: number; /** lyktan som flyttas med på marken */ lampa: THREE.Object3D; ls: number }[] = []; private ram: { s: number; m: THREE.Object3D; lykta: THREE.Object3D | null; x: number; tand: number }[] = []; private fack: { a: number; b: number; m: THREE.Object3D }[] = []; private lock: { h: THREE.Group; o: number; ljus: THREE.MeshBasicMaterial; himmel: THREE.Mesh; y: number }[] = []; private eget: THREE.BufferGeometry[] = []; private delat: Record<string, THREE.BufferGeometry> = {}; private t = 0;
  /** En ny ram har just kommit upp. */ onRam: (x: number, y: number, z: number) => void = () => {};
  constructor(private mat: THREE.Material) { this.group.visible = false; this.group.add(this.rot); }
  private del(k: string, f: () => Geo): THREE.BufferGeometry { return (this.delat[k] ??= f().build()); }
  private nat(g: THREE.BufferGeometry, p: THREE.Object3D = this.rot, x = 0, y = 0, z = 0, ry = 0): THREE.Mesh { const m = new THREE.Mesh(g, this.mat); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; }
  private bygg(G: Gang): void {
    this.tom(); this.G = G; this.group.position.set(G.ax, 0, G.az); this.group.rotation.y = Math.atan2(G.ux, G.uz); const egen = (g: Geo): THREE.BufferGeometry => { const b = g.build(); this.eget.push(b); return b; }; this.nat(egen(jorden(G)));
    const n = Math.max(1, Math.round((G.L - 1.28) / 1.85)), st = (G.L - 1.28) / n; for (let i = 0; i <= n; i++) { const s = 0.64 + i * st, m = this.nat(this.del('ram' + (i % 3), () => ramen(i % 3)), this.rot, 0, G.golv(s), s, i % 2 ? Math.PI : 0), x = (i >> 1) % 2 ? -1 : 1, l = i % 2 === 0 || i === n ? this.nat(this.del('lykta', () => lyktan(true)), m, (i % 2 ? -1 : 1) * x * LYX, LYY, 0, (i % 2 ? -1 : 1) * x > 0 ? 0 : Math.PI) : null; this.ram.push({ s, m, lykta: l, x: x * LYX, tand: 0 }); if (i) this.fack.push({ a: s - st, b: s, m: this.nat(egen(facket(G, s - st, s, i))) }); }
    for (const e of [0, 1]) {
      const s = e ? G.L : 0, y = G.golv(s), h = (e ? G.by : G.ay) - y, ry = e ? Math.PI : 0; this.nat(egen(schaktet(h, G.id + e * 3)), this.rot, 0, y, s, ry); const p = new THREE.Group(); p.position.set(0, y + h, s); p.rotation.y = ry; this.rot.add(p); const hj = new THREE.Group(); hj.position.set(0, 0.02, 0.53); this.nat(this.del('lock', locket), hj, 0, 0, -0.53); p.add(hj);
      const ljus = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), himmel = new THREE.Mesh(this.kupa(), ljus); p.add(himmel); /* dagern sipprar in runt kanten på en stängd lucka */ for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(this.plan(), ljus); k.scale.set(0.8, 1, 0.006); k.rotation.order = 'YXZ'; k.rotation.set(HP, i * HP, 0); k.position.set(Math.sin(i * HP) * 0.536, 0.004, Math.cos(i * HP) * 0.536); p.add(k); } this.lock.push({ h: hj, o: 0, ljus, himmel, y: y + h });
      const fr = new THREE.Group(); fr.rotation.y = e ? Math.PI : 0; const rel = this.nat(this.del('front' + e, () => fronten(3 + e * 8)), fr, 0, 1.08, 0); this.nat(this.del('hog', hogen), fr, 0, 0, -0.26); this.rot.add(fr); const m = e ? G.L - G.db : G.da; this.front.push({ grupp: fr, relief: rel, s: m, mal: m, lampa: this.nat(this.del('golvlykta', () => lyktan(false)), this.rot, 0, 0, 0, 0.6 + e), ls: -9 });
    }
    this.nat(this.del('redskap', redskap), this.rot, 0, G.golv(1.5), 1.45); this.stall(true); this.rot.updateMatrixWorld(true);
  }
  private platta: THREE.BufferGeometry | null = null;
  private plan(): THREE.BufferGeometry { if (!this.platta) { this.platta = new THREE.PlaneGeometry(1.35, 1.35); this.platta.rotateX(HP); } return this.platta; }
  private kupan: THREE.BufferGeometry | null = null;
  private kupa(): THREE.BufferGeometry { return (this.kupan ??= new THREE.SphereGeometry(3, 14, 7, 0, Math.PI * 2, 0, HP)); }
  private tom(): void { this.rot.clear(); for (const g of this.eget) g.dispose(); for (const l of this.lock) l.ljus.dispose(); this.eget.length = this.front.length = this.ram.length = this.fack.length = this.lock.length = 0; this.G = null; }
  /** Flyttar jordväggen och visar det som hunnit byggas bakom den. */
  private stall(genast = false): void {
    const G = this.G!, [a, b] = this.front, klar = G.klar; if (!a || !b) return; a.grupp.visible = b.grupp.visible = !klar; a.grupp.position.set(0, G.golv(a.s), a.s + 0.02); b.grupp.position.set(0, G.golv(b.s), b.s - 0.02); [a, b].forEach((f, i) => { const m = i ? Math.min(G.L - 0.95, f.s + 1.15) : Math.max(0.95, f.s - 1.15); if (f.ls < 0 || Math.abs(f.ls - m) > 1.5) f.ls = m; f.lampa.visible = !klar; f.lampa.position.set(i ? -0.6 : 0.6, G.golv(f.ls) + 0.155, f.ls); }); const fri = (s: number, m: number) => klar || s < a.s - m || s > b.s + m;
    for (const r of this.ram) { const v = r.s < 0.7 || r.s > G.L - 0.7 || fri(r.s, 0.45); if (v && !r.m.visible && !genast) { const c = Math.cos(this.group.rotation.y), n = Math.sin(this.group.rotation.y); this.onRam(G.ax + r.s * n, G.golv(r.s) + 1, G.az + r.s * c); } r.m.visible = v; } for (const f of this.fack) f.m.visible = fri(f.a, 0.3) && fri(f.b, 0.3) && (klar || (f.a < a.s) === (f.b < a.s));
  }
  /** on = luckorna i båda ändar, himmel = ljuset utanför var och en. */
  update(dt: number, G: Gang | null, on: readonly [boolean, boolean], himmel: readonly [number[], number[]]): void {
    this.group.visible = !!G; if (!G) return; this.t += dt; if (this.G !== G) this.bygg(G); const [a, b] = this.front as [(typeof this.front)[0], (typeof this.front)[0]];
    [a, b].forEach((f, i) => { const m = i ? G.L - G.db : G.da; if (Math.abs(m - f.mal) > 0.01) { f.mal = m; f.relief.rotation.z += 1.1 + (m % 1); } f.s = Math.abs(f.s - f.mal) < 0.004 ? f.mal : damp(f.s, f.mal, 16, dt); }); this.stall();
    this.lock.forEach((l, i) => { l.o = damp(l.o, on[i] ? 1 : 0, on[i] ? 9 : 6, dt); l.h.rotation.x = l.o * 1.62; l.himmel.visible = l.o > 0.02; const h = himmel[i]!; l.ljus.color.setRGB(h[0]!, h[1]!, h[2]!); });
  }
  /** De närmaste lyktorna och skenet genom öppna luckor. */
  lights(cam: THREE.Vector3, out: DynLight[], himmel: readonly [number[], number[]]): void {
    const G = this.G; if (!G) return; const c = Math.cos(this.group.rotation.y), n = Math.sin(this.group.rotation.y), L: [number, DynLight][] = []; for (const r of this.ram) { if (!r.lykta || !r.m.visible) continue; const z = r.s, x = r.x * 0.86, X = G.ax + x * c + z * n, Z = G.az - x * n + z * c, y = G.golv(z) + LYY + 0.02, d = Math.hypot(X - cam.x, Z - cam.z), f = 1 + 0.05 * Math.sin(this.t * 9.1 + z * 7) + 0.04 * Math.sin(this.t * 14.7 + z * 3) + 0.03 * Math.sin(this.t * 23.3 + z); if (d < 24) L.push([d, { x: X, y, z: Z, r: LYR, c: [2.7 * f, 1.9 * f, 1.08 * f], dir: [0, -1, 0], cos: -1 }]); } for (const p of this.front) { if (!p.lampa.visible) continue; const { x, y, z } = p.lampa.position, X = G.ax + x * 0.8 * c + z * n, Z = G.az - x * 0.8 * n + z * c, d = Math.hypot(X - cam.x, Z - cam.z), f = 1 + 0.05 * Math.sin(this.t * 10.3 + z) + 0.04 * Math.sin(this.t * 17.1); if (d < 24) L.push([d - 1, { x: X, y: y + 0.12, z: Z, r: 4.6, c: [2.2 * f, 1.5 * f, 0.84 * f], dir: [0, -1, 0], cos: -1 }]); /* den upplysta jordväggen kastar tillbaka lite varmt ljus på den som gräver */ const q = p.s + (p === this.front[0] ? 0.3 : -0.3), qx = G.ax + q * n, qz = G.az + q * c; if (Math.hypot(qx - cam.x, qz - cam.z) < 9) L.push([d - 0.9, { x: qx, y: G.golv(q) + 1.2, z: qz, r: 3.2, c: [1.5, 0.98, 0.54], dir: [0, -1, 0], cos: -2 }]); } L.sort((p, q) => p[0] - q[0]); for (const [, l] of L.slice(0, 8)) out.push(l);
    this.lock.forEach((l, i) => { const s = i ? G.L : 0, h = himmel[i]!, k = 0.35 + 5.5 * l.o; if (Math.max(h[0]!, h[1]!, h[2]!) * k > 0.05) out.push({ x: G.ax + s * n, y: l.y + 0.25, z: G.az + s * c, r: 8.5, c: [h[0]! * k, h[1]! * k, h[2]! * k], dir: [0, -1, 0], cos: 0.55 }); });
  }
  dispose(): void { this.tom(); for (const g of Object.values(this.delat)) g.dispose(); this.platta?.dispose(); this.kupan?.dispose(); this.group.removeFromParent(); }
}
