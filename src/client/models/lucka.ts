/** Luckan ner till flykttunneln: karm, lock på gångjärn och schaktet under. Locket och karmen är skilda delar i spelet så att det går att öppna.
 *  v: 0 = brädlucka på ett golv, 1 = ute, täckt av mossa och löv, 2 = ute och upptäckt av polisen. Gångjärnen sitter på +z och stegen på −z. */
import { noise3, Rng } from '../../shared/rng.ts';
import { smooth } from '../../shared/math.ts';
import { cirkel, HP, kurva, siffror, tra, yta } from '../render/form.ts';
import { mixc, shade, type Geo } from '../render/geo.ts';
import type { Fn } from './deps.ts';

/** Öppningens halva bredd, och höjden på gångjärnen. */
export const HALVA = 0.53, GANGJARN = 0.045;
const TRA = 0x9a6e46, MORK = 0x5d4230, JARN = 0x353b41;
const LOV = [0x9c6a2b, 0xb7842f, 0x7f4f25, 0x8f7a35, 0x66702e, 0xa5512a];

/** Några löv som ligger platt på y = f(x, z). */
const lov = (g: Geo, r: Rng, n: number, R: number, f: (x: number, z: number) => number, fri = 0): void => {
  for (let i = 0; i < n; i++) { const a = r.range(0, 6.283), s = fri + (R - fri) * Math.sqrt(r.next()), x = Math.cos(a) * s, z = Math.sin(a) * s, w = r.range(0.022, 0.042), l = w * r.range(1.4, 2), t = r.range(0, 6.283); g.m({ c: shade(LOV[r.int(0, LOV.length - 1)]!, r.range(0.75, 1.15)), l: 'fabric', r: 0.75, uv: 3 }); g.push().t(x, f(x, z) + 0.008 + r.range(0, 0.012), z).ry(t).rx(r.range(-0.35, 0.35)).rz(r.range(-0.3, 0.3)); g.quad([0, 0, l], [w * 0.55, 0.006, l * 0.2], [0, 0, -l], [-w * 0.55, 0.006, l * 0.2]); g.pop(); }
};
/** Kvistar och ett par tallkottar. */
const kvistar = (g: Geo, r: Rng, n: number, R: number, f: (x: number, z: number) => number): void => { for (let i = 0; i < n; i++) { const a = r.range(0, 6.283), x = Math.cos(a) * R * r.range(0.2, 0.8), z = Math.sin(a) * R * r.range(0.2, 0.8), l = r.range(0.14, 0.3), t = r.range(0, 6.283); g.m({ c: shade(0x5b4634, r.range(0.8, 1.2)), l: 'bark', r: 0.9 }); g.tube(kurva([[x - Math.cos(t) * l, f(x, z) + 0.012, z - Math.sin(t) * l], [x, f(x, z) + 0.03, z], [x + Math.cos(t + 0.3) * l, f(x, z) + 0.014, z + Math.sin(t + 0.3) * l]], 2), r.range(0.005, 0.01), 5, false, 0.003); } };
/** Grässtrån i en liten tuva. */
const tuva = (g: Geo, r: Rng, x: number, y: number, z: number, n: number, h: number): void => { for (let i = 0; i < n; i++) { const a = r.range(0, 6.283), l = h * r.range(0.6, 1.15), b = 0.0055, ux = Math.cos(a), uz = Math.sin(a), q = r.range(0.25, 0.7) * l, X = x + ux * r.range(0, 0.035), Z = z + uz * r.range(0, 0.035); g.m({ c: shade(mixc(0x6f8a3c, 0xa39a4c, r.next()), r.range(0.8, 1.15)), l: 'flat', r: 0.8 }); g.triP([X - uz * b, y, Z + ux * b], [X + uz * b, y, Z - ux * b], [X + ux * q, y + l, Z + uz * q]); g.triP([X + uz * b, y, Z - ux * b], [X - uz * b, y, Z + ux * b], [X + ux * q, y + l, Z + uz * q]); } };

/** Mosstäcket över luckan. Det tunnas ut mot kanterna så att det flyter ihop med marken. */
const tacke = (x: number, z: number): number => { const d = Math.max(Math.abs(x), Math.abs(z)) * 0.55 + Math.sqrt(x * x + z * z) * 0.45, n = noise3(x * 3.1 + 4, 1.7, z * 3.1), m = noise3(x * 8 + 9, 5.1, z * 8); return 0.074 + 0.022 * n + 0.012 * m - 0.125 * smooth(0.58, 0.75, d + 0.05 * n); };
const mossa = (g: Geo): void => { const N = 20, R = 0.76; g.m({ c: 0x4a5a2c, l: 'mossa', r: 0.95, uv: 1.6 }); yta(g, N, N, (u, v) => { const x = (v * 2 - 1) * R, z = (u * 2 - 1) * R, k = 1 - 0.06 * (noise3(x * 2, 9, z * 2) + 1) * smooth(0.62, 0.76, Math.max(Math.abs(x), Math.abs(z))); return [x * k, tacke(x, z), z * k]; }, { col: (u, v) => { const x = (v * 2 - 1) * R, z = (u * 2 - 1) * R, n = noise3(x * 2.6, 3, z * 2.6) * 0.5 + 0.5; return shade(mixc(0x44552a, 0x6a5a38, smooth(0.35, 0.75, n)), 0.82 + 0.3 * (noise3(x * 7, 8, z * 7) * 0.5 + 0.5)); }, both: true }); };

/** Karmen runt hålet. Ute sticker bara lite av den upp. */
function karm(g: Geo, r: Rng, v: number): void {
  const H = v ? 0.03 : 0.045, y0 = -0.24, W = 0.095, c = v ? shade(MORK, 0.9) : mixc(TRA, MORK, 0.55); for (let i = 0; i < 4; i++) { g.push().ry(i * HP); const l = i % 2 ? 2 * HALVA : 2 * (HALVA + W); tra(g, r, shade(c, r.range(0.9, 1.1)), 0.06); g.push().rz(HP); g.box(H - y0, l, W, 0.01, { x: (H + y0) / 2, y: -l / 2, z: HALVA + W / 2 }); g.pop(); g.pop(); }
  /* skruvade vinklar i hörnen */ g.only(3, () => { g.m({ c: JARN, m: true, r: 0.5 }); if (!v) for (const s of [-1, 1]) for (const q of [-1, 1]) { g.box(0.075, 0.004, 0.075, 0.001, { x: s * (HALVA + W / 2), y: H, z: q * (HALVA + W / 2) }); } });
  if (v === 1) { lov(g, r, 26, 1.1, () => 0.004, 0.78); kvistar(g, r, 3, 1.1, () => 0.0); }
  if (v === 2) { /* mossan ligger bortriven runt om, och polisen har satt ut en skylt */
    for (const [x, z, a, l] of [[-0.78, 0.1, 0.1, 0.62], [0.2, 0.8, 1.5, 0.5], [0.76, -0.32, -0.2, 0.44]] as const) { g.m({ c: shade(0x4c5c2e, r.range(0.85, 1.1)), l: 'mossa', r: 0.95, uv: 1.6 }); g.push().t(x, 0.035, z).ry(a); g.sphere(0.1, 14, { sx: 1.1, sy: 0.62, sz: l / 0.2 }); g.pop(); g.m({ c: 0x4f3b2a, l: 'dirt', r: 0.95 }); g.push().t(x, 0.012, z).ry(a); g.sphere(0.11, 12, { sx: 1.25, sy: 0.24, sz: l / 0.19 }); g.pop(); } lov(g, r, 30, 1.05, () => 0.004, 0.6); kvistar(g, r, 4, 1.1, () => 0.0); for (let i = 0; i < 5; i++) tuva(g, r, r.range(0.7, 0.95) * (r.chance(0.5) ? 1 : -1), 0, r.range(-0.9, 0.9), 7, 0.11);
    g.push().t(0.74, 0.005, -0.74).ry(2.5); for (const s of [-1, 1]) { g.push().t(0, 0.09, s * 0.036).rx(s * -0.36); g.m({ c: 0xf0bd22, r: 0.5 }); g.box(0.13, 0.19, 0.005, 0.002, { c: true }); g.m({ c: 0x15181b, r: 0.6 }); if (s > 0) siffror(g, '1', 0.1, 0, 0.005, 0.0045); else siffror(g, '1', 0.1, 0, 0.005, -0.0045, Math.PI); g.pop(); } g.pop(); }
}
/** Locket. Origo mitt i öppningen vid golvet, så att det ligger rätt när det är stängt. */
function lock(g: Geo, r: Rng, v: number): void {
  const W = HALVA * 2 - 0.02, n = 6, w = W / n; for (let i = 0; i < n; i++) { tra(g, r, shade(v ? mixc(TRA, 0x6a6a58, 0.45) : TRA, r.range(0.84, 1.12)), 0.05); g.push().t(-W / 2 + w * (i + 0.5), 0.022, 0).rx(HP); g.box(w - 0.006, W, 0.034 + r.range(0, 0.004), 0.006, { c: true }); g.pop(); }
  for (const z of [-0.34, 0.34]) { tra(g, r, shade(MORK, 1.05), 0.05); g.push().t(0, -0.016, z).rz(HP); g.box(0.042, 0.98, 0.1, 0.008, { c: true }); g.pop(); } tra(g, r, MORK, 0.05); g.push().t(0, -0.014, 0).ry(-0.83).rz(HP); g.box(0.038, 0.86, 0.085, 0.008, { c: true }); g.pop();
  /* gångjärn med långa beslag, ring och hasp */ for (const s of [-1, 1]) { const x = s * 0.33; g.m({ c: JARN, m: true, r: 0.5 }); g.box(0.05, 0.006, 0.58, 0.003, { x, y: 0.04, z: 0.23 }); g.push().t(x, 0.043, -0.08).sc(1, 0.12, 1); g.sphere(0.045, 10); g.pop(); g.push().t(x, GANGJARN, HALVA).rz(HP); g.cyl(0.015, 0.015, 0.11, 8, { y: -0.055 }); g.pop(); g.only(3, () => { g.m({ c: 0x8c96a0, m: true, r: 0.35 }); for (const z of [0, 0.18, 0.38]) g.sphere(0.011, 6, { x, y: 0.047, z, sy: 0.5 }); }); }
  g.m({ c: JARN, m: true, r: 0.5 }); g.box(0.14, 0.005, 0.11, 0.002, { y: 0.04, z: -0.37 }); g.m({ c: 0x69737c, m: true, r: 0.32 }); g.push().t(0, 0.053, -0.375).rx(0.1); g.tube(cirkel(0.046, 16), 0.0075, 6, true); g.pop(); g.push().t(0, 0.052, -0.33).rz(HP); g.cyl(0.011, 0.011, 0.05, 8, { y: -0.025 }); g.pop();
  /* regeln på undersidan */ g.m({ c: JARN, m: true, r: 0.45 }); g.box(0.045, 0.012, 0.26, 0.003, { x: 0.2, y: -0.012, z: -0.36 }); g.push().t(0.2, -0.018, -0.38).rx(HP); g.cyl(0.011, 0.011, 0.26, 8, { y: -0.13 }); g.pop();
  if (v === 1) { mossa(g); lov(g, r, 40, 0.68, tacke); kvistar(g, r, 6, 0.62, tacke); for (let i = 0; i < 7; i++) { const x = r.range(-0.55, 0.55), z = r.range(-0.55, 0.55); tuva(g, r, x, tacke(x, z) - 0.01, z, 8, 0.12); } for (let i = 0; i < 3; i++) { const x = r.range(-0.4, 0.4), z = r.range(-0.4, 0.4); g.m({ c: shade(0x6b4a30, r.range(0.8, 1.1)), l: 'bark', r: 0.9 }); g.push().t(x, tacke(x, z) + 0.018, z).ry(r.range(0, 6)).rx(HP); g.sphere(0.022, 8, { sy: 1.7 }); g.pop(); } }
  if (v === 2) { g.m({ c: 0x4a3828, l: 'dirt', r: 0.95 }); for (const [x, z, s] of [[-0.3, -0.12, 0.1], [0.18, 0.3, 0.13], [0.36, -0.2, 0.08]] as const) { g.push().t(x, 0.036, z).sc(1, 0.12, 1); g.sphere(s, 10); g.pop(); } lov(g, r, 9, 0.5, () => 0.04); }
}
/** Det man ser ner i när luckan står öppen: brädväggar, stegen och en strimma lyktsken längst ner. */
function schakt(g: Geo, r: Rng): void {
  const D = 2.75, S = HALVA, n = 6, w = (2 * S) / n; for (let k = 0; k < 4; k++) { g.push().ry(k * HP); for (let i = 0; i < n; i++) { const c = shade(MORK, r.range(0.8, 1.2)); /* mörkare ju längre ner, och varmt sken över golvet */ for (const [y0, y1, q] of [[-0.95, -0.03, 0.8], [-1.9, -0.95, 0.42], [-D, -1.9, 0.3]] as const) { tra(g, r, shade(c, q), 0.05); g.ca = 255; const x = -S + w * i, z = -S; g.quad([x + 0.003, y0, z], [x + w - 0.003, y0, z], [x + w - 0.003, y1, z], [x + 0.003, y1, z], 0, 0, w, y1 - y0); } } g.pop(); }
  g.m({ c: 0x8a5a30, l: 'dirt', r: 0.95, e: 0.5 }); g.quad([-S, -D, S], [S, -D, S], [S, -D, -S], [-S, -D, -S], 0, 0, 1, 1);
  for (const s of [-1, 1]) { tra(g, r, TRA, 0.05); g.box(0.045, D - 0.06, 0.06, 0.01, { x: s * 0.235, y: -D, z: -0.485 }); } for (let y = -D + 0.15; y < -0.1; y += 0.3) { tra(g, r, shade(TRA, 1.1), 0.05); g.push().t(0, y, -0.462).rz(HP); g.cyl(0.018, 0.018, 0.5, 9, { y: -0.25 }); g.pop(); }
}

export const LUCKA: Record<string, Fn> = {
  tunnel(g, { r, v }) { karm(g, r, v); lock(g, r, v); },
  tunnelkarm(g, { r, v }) { karm(g, r, v); }, tunnellock(g, { r, v }) { lock(g, r, v); }, tunnelschakt(g, { r }) { schakt(g, r); },
  /** Bilden i väskan: öppen, med stegen på väg ner i mörkret. */
  tunnelikon(g, { r }) { karm(g, r, 0); g.push().t(0, GANGJARN, HALVA).rx(1.35).t(0, -GANGJARN, -HALVA); lock(g, r, 0); g.pop(); g.m({ c: 0x120c08, r: 1 }); g.box(HALVA * 2, 0.01, HALVA * 2, 0, { y: -0.2 }); for (const s of [-1, 1]) { tra(g, r, shade(TRA, 1.1), 0.05); g.box(0.055, 0.62, 0.07, 0.01, { x: s * 0.22, y: -0.18, z: -0.44 }); } for (const y of [0.02, 0.28]) { tra(g, r, shade(TRA, 1.2), 0.05); g.push().t(0, y, -0.44).rz(HP); g.cyl(0.024, 0.024, 0.46, 9, { y: -0.23 }); g.pop(); } },
};
