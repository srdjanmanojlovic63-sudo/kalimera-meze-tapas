/**
 * Vapendelarnas modeller: sikten, mynningar, magasin, lampor, lasrar och grepp, och var på varje vapen de sitter.
 * Samma rymd som vapnen i items.ts: +z framåt (mynningen), +y upp, +x åt vänster.
 */
import { delarna, slackt, vapen, type DelDef, type Plats } from '../../shared/data/delar.ts';
import type { Geo } from '../render/geo.ts';
import type { Hold } from './items.ts';

const HP = Math.PI / 2, TAU = Math.PI * 2;
const SV = 0x17181c, KO = 0x262a31, GR = 0x4a515c, ST = 0xaeb6c0, OR = 0xf2792b, YE = 0xf2c431, MA = 0xc99a48;

/** Sidoprofil: x blir framåt, y upp, djupet blir bredd. */
export const S = (g: Geo, f: () => void): void => { g.push().ry(-HP); f(); g.pop(); };
/** En stång längs z från z0 till z1. */
export const rod = (g: Geo, x: number, y: number, z0: number, z1: number, r0: number, r1 = r0, seg = 12, o: Record<string, unknown> = {}): void => { g.push().t(x, y, z0).rx(HP); g.cyl(r0, r1, z1 - z0, seg, o); g.pop(); };
/** En svarvad form längs z: par av radie och z. */
const svarv = (g: Geo, x: number, y: number, z: number, P: [number, number][], seg = 18, a0?: number, a1?: number): void => { g.push().t(x, y, z).rx(HP); g.lathe(P, seg, a0 === undefined ? { hard: true } : { hard: true, a0, a1 }); g.pop(); };
/** En mörk slits som följer rundningen, a = mitten i varv från x-axeln, b = halva bredden. */
const slits = (g: Geo, r: number, z0: number, z1: number, a: number, b: number): void => svarv(g, 0, 0, 0, [[r * 1.006, z0], [r * 1.006, z1]], 6, a - b, a + b);
/** Små klackar runt en ring, som lettring. */
const lettra = (g: Geo, x: number, y: number, z: number, r: number, L: number, n: number, w = 0.0022): void => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.push().t(x + Math.cos(a) * r, y + Math.sin(a) * r, z).rz(a); g.box(0.0014, w, L, 0, { c: true }); g.pop(); } };
/** Mörkt hål i den ände som skruvas på pipan. */
const bakhal = (g: Geo, r: number): void => { g.m({ c: 0x08090a, r: 0.9 }); rod(g, 0, 0, 0.0030, 0.0040, r, r, 14); };
/** En skruvskalle på sidan, s = ±1. */
const skruvS = (g: Geo, s: number, x: number, y: number, z: number, r = 0.0046, h = 0.005): void => { g.push().t(s * x, y, z).rz(-s * HP); g.cyl(r, r * 0.92, h, 9); g.pop(); };

// ---------- Delarna, var och en vid sitt fäste ----------
/** Höjden från foten till mitten av glaset. */
export const PRICK_Y = 0.0375, KIK_Y = 0.034;
/** Rödpunktssikte. Står på y = 0 och skytten tittar längs +z. */
export function prick(g: Geo, s = 1): void {
  g.push().sc(s, s, s); g.m({ c: SV, r: 0.5 }); g.box(0.030, 0.010, 0.058, 0.0024); g.m({ c: ST, m: true, r: 0.3 }); for (const z of [-0.017, 0.017]) skruvS(g, 1, 0.0148, 0.0050, z);
  g.m({ c: KO, r: 0.42 }); S(g, () => g.extrude([[-0.029, 0.009], [0.027, 0.009], [0.028, 0.018], [0.018, 0.0235], [-0.022, 0.0235], [-0.029, 0.0195]], 0.032, 0.003));
  g.m({ c: SV, r: 0.4 }); for (const q of [1, -1]) { g.push().t(q * 0.0184, 0, 0); S(g, () => g.extrude([[-0.0100, 0.0180], [0.0200, 0.0180], [0.0215, 0.0290], [0.0130, 0.0560], [0.0010, 0.0585], [-0.0045, 0.0560], [-0.0060, 0.0340]], 0.0048, 0.0014)); g.pop(); } S(g, () => g.extrude([[-0.0045, 0.0535], [0.0140, 0.0525], [0.0128, 0.0580], [0.0010, 0.0600], [-0.0040, 0.0585]], 0.0400, 0.0016));
  g.m({ c: OR, r: 0.5 }); g.box(0.0020, 0.0055, 0.0085, 0.0006, { c: true, x: 0.0166, y: 0.0162, z: -0.018 }); g.box(0.0020, 0.0055, 0.0085, 0.0006, { c: true, x: 0.0166, y: 0.0162, z: -0.007 }); g.m({ c: GR, m: true, r: 0.35 }); skruvS(g, -1, 0.0155, 0.0160, -0.012, 0.0064, 0.0036);
  /* två blänk i glaset, så att man ser att det finns där */ g.m({ c: 0xbfe6ff, r: 0.1, e: 0.7 }); for (const [x, w] of [[-0.0105, 0.0026], [-0.0060, 0.0011]] as const) { const y0 = 0.0285, y1 = 0.0490, k = 0.0085; for (const f of [1, -1]) { const a = [x, y0, 0.004], b = [x + w, y0, 0.004], c = [x + w + k, y1, 0.004], d = [x + k, y1, 0.004]; if (f > 0) g.quad(a as never, b as never, c as never, d as never); else g.quad(b as never, a as never, d as never, c as never); } }
  g.m({ c: 0xff2418, e: 8 }); g.sphere(0.0019, 7, { y: PRICK_Y, z: 0.004 }); g.pop();
}
/** Kikarsikte med två ringar. */
export function kik(g: Geo, s = 1): void {
  const y = KIK_Y; g.push().sc(s, s, s);
  for (const z of [-0.030, 0.032]) { g.m({ c: SV, r: 0.5 }); g.box(0.026, 0.010, 0.017, 0.002, { z }); g.box(0.013, 0.016, 0.013, 0.002, { y: 0.008, z }); rod(g, 0, y, z - 0.0070, z + 0.0070, 0.0160, 0.0160, 18, { bev: 0.0016 }); g.m({ c: ST, m: true, r: 0.3 }); skruvS(g, 1, 0.0128, 0.0052, z); for (const q of [1, -1]) skruvS(g, q, 0.0140, y, z, 0.0026, 0.0034); }
  g.m({ c: KO, r: 0.34 }); svarv(g, 0, y, 0, [[0.0120, -0.100], [0.0176, -0.100], [0.0186, -0.096], [0.0186, -0.072], [0.0150, -0.066], [0.0126, -0.060], [0.0126, 0.046], [0.0150, 0.058], [0.0208, 0.078], [0.0222, 0.084], [0.0222, 0.112], [0.0212, 0.115], [0.0190, 0.115]], 20); g.m({ c: SV, l: 'rubber', r: 0.8 }); svarv(g, 0, y, 0, [[0.0150, -0.108], [0.0194, -0.107], [0.0198, -0.096], [0.0186, -0.094]], 18);
  g.m({ c: SV, r: 0.5 }); rod(g, 0, y, -0.0660, -0.0520, 0.0158, 0.0158, 12, { flat: true, bev: 0.001 }); g.m({ c: OR, r: 0.5 }); rod(g, 0, y, 0.0875, 0.0905, 0.0226, 0.0226, 20);
  g.m({ c: SV, r: 0.42 }); g.cyl(0.0092, 0.0088, 0.0130, 12, { y: y + 0.0100, z: 0.001 }); g.push().t(-0.0100, y, 0.001).rz(HP); g.cyl(0.0088, 0.0084, 0.0110, 12); g.pop(); g.m({ c: GR, m: true, r: 0.35 }); g.cyl(0.0100, 0.0096, 0.0050, 14, { y: y + 0.0195, z: 0.001, flat: true }); g.push().t(-0.0185, y, 0.001).rz(HP); g.cyl(0.0094, 0.0090, 0.0044, 14, { flat: true }); g.pop();
  g.m({ c: 0x6a4ad0, r: 0.04, e: 0.35 }); rod(g, 0, y, 0.1090, 0.1120, 0.0192, 0.0192, 18); g.m({ c: 0x2f9ab8, r: 0.04, e: 0.3 }); rod(g, 0, y, -0.0985, -0.0970, 0.0150, 0.0150, 16); g.pop();
}
/** Ljuddämpare: L lång från z = 0. */
export function damp(g: Geo, r: number, L: number): void {
  g.m({ c: 0x23272e, r: 0.46 }); svarv(g, 0, 0, 0, [[r * 0.6, 0], [r * 0.96, 0], [r, 0.0020], [r, 0.0150], [r * 0.90, 0.0165], [r * 0.90, 0.0205], [r, 0.0220], [r, L - 0.0190], [r * 0.93, L - 0.0175], [r * 0.93, L - 0.0145], [r, L - 0.0130], [r, L - 0.0025], [r * 0.95, L], [r * 0.50, L]]); g.m({ c: GR, m: true, r: 0.36 }); lettra(g, 0, 0, 0.0085, r, 0.0110, 18); g.m({ c: 0x0d0e11, r: 0.8 }); for (let i = 0; i < 4; i++) rod(g, 0, 0, L * (0.36 + i * 0.12), L * (0.36 + i * 0.12) + 0.0024, r * 1.006, r * 1.006, 18); g.m({ c: OR, r: 0.5 }); rod(g, 0, 0, 0.0170, 0.0200, r * 0.925, r * 0.925, 18, { cap: 'none' }); bakhal(g, r * 0.90);
  g.m({ c: ST, m: true, r: 0.3 }); svarv(g, 0, 0, 0, [[r * 0.60, L], [r * 0.60, L + 0.0008], [r * 0.40, L + 0.0008]], 14); g.m({ c: 0x040405, r: 0.9 }); rod(g, 0, 0, L - 0.001, L + 0.0004, r * 0.42, r * 0.42, 12);
}
export const BROMS_L = 0.052, CHOKE_L = 0.036;
/** Mynningsbroms med slitsar åt sidorna och uppåt. */
export function brom(g: Geo, r: number): void {
  const L = BROMS_L; g.m({ c: 0x868e98, m: true, r: 0.28 }); svarv(g, 0, 0, 0, [[r * 0.6, 0], [r * 0.86, 0], [r * 0.90, 0.0050], [r * 0.90, 0.0086], [r, 0.0100], [r, L - 0.0060], [r * 0.82, L], [r * 0.52, L]]); g.m({ c: 0x08090a, r: 0.9 }); for (const z of [0.0150, 0.0265, 0.0380]) for (const a of [0, HP, Math.PI]) slits(g, r, z - 0.0032, z + 0.0032, a, 0.52); rod(g, 0, 0, L - 0.001, L + 0.0005, r * 0.50, r * 0.50, 12); g.m({ c: OR, r: 0.5 }); rod(g, 0, 0, 0.0056, 0.0080, r * 0.955, r * 0.955, 18, { cap: 'none' }); bakhal(g, r * 0.84);
}
/** Choke: en lettrad ring med tänder i änden. */
export function chok(g: Geo, r: number): void {
  const L = CHOKE_L; g.m({ c: 0x59616c, m: true, r: 0.32 }); svarv(g, 0, 0, 0, [[r * 0.7, 0], [r * 1.08, 0], [r * 1.14, 0.0025], [r * 1.14, 0.0190], [r * 1.02, 0.0215], [r * 1.02, 0.0245], [r * 1.10, 0.0268], [r * 0.80, 0.0268]], 16); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; g.push().t(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, L - 0.0060).rz(a); g.box(r * 0.28, r * 0.62, 0.0130, r * 0.05, { c: true }); g.pop(); } g.m({ c: 0x30353d, r: 0.5 }); lettra(g, 0, 0, 0.0108, r * 1.14, 0.0130, 14); g.m({ c: 0x08090a, r: 0.9 }); rod(g, 0, 0, 0.0260, L - 0.0040, r * 0.80, r * 0.80, 12); g.m({ c: OR, r: 0.5 }); rod(g, 0, 0, 0.0218, 0.0242, r * 1.06, r * 1.06, 16, { cap: 'none' }); bakhal(g, r * 1.05);
}
/** Hur långt under fästet lampans och laserns lins sitter, och hur långt fram. */
export const LAMP_L: [number, number] = [-0.0225, 0.050], LASER_L: [number, number] = [-0.0135, 0.029];
/** Vapenlampa som hänger under fästet. */
export function lampan(g: Geo, on = false): void {
  const y = LAMP_L[0]; g.m({ c: SV, r: 0.5 }); g.box(0.021, 0.012, 0.032, 0.002, { y: -0.012 }); g.m({ c: ST, m: true, r: 0.3 }); skruvS(g, 1, 0.0104, -0.0052, 0); g.m({ c: KO, r: 0.4 }); svarv(g, 0, y, 0, [[0.0060, -0.0400], [0.0112, -0.0400], [0.0120, -0.0380], [0.0120, 0.0160], [0.0172, 0.0270], [0.0180, 0.0300], [0.0180, 0.0470], [0.0170, 0.0490], [0.0148, 0.0490], [0.0148, 0.0460]]); g.m({ c: GR, m: true, r: 0.36 }); lettra(g, 0, y, -0.0170, 0.0120, 0.0240, 14); lettra(g, 0, y, 0.0385, 0.0180, 0.0090, 16); g.m({ c: OR, r: 0.6 }); rod(g, 0, y, -0.0450, -0.0395, 0.0078, 0.0086, 10);
  if (on) g.m({ c: 0xfff3d6, e: 10 }); else g.m({ c: 0xdfe8ec, r: 0.06, e: 0.25 }); rod(g, 0, y, 0.0450, 0.0468, 0.0149, 0.0149, 16);
}
/** Lasersikte som hänger under fästet. */
export function lasern(g: Geo, tand = true): void {
  const y = LASER_L[0]; g.m({ c: KO, r: 0.45 }); S(g, () => g.extrude([[-0.0250, 0], [0.0190, 0], [0.0250, -0.0060], [0.0250, -0.0225], [0.0210, -0.0262], [-0.0210, -0.0262], [-0.0250, -0.0220]], 0.0270, 0.0030)); g.m({ c: SV, r: 0.5 }); for (let i = 0; i < 3; i++) for (const s of [1, -1]) g.box(0.0014, 0.0130, 0.0035, 0.0004, { c: true, x: s * 0.0136, y: -0.0125, z: -0.0175 + i * 0.0062 }); g.m({ c: YE, r: 0.5 }); S(g, () => g.extrude([[0.0045, -0.0175], [0.0170, -0.0175], [0.01075, -0.0068]], 0.0284, 0.0003)); g.m({ c: SV, r: 0.5 }); for (const s of [1, -1]) { g.box(0.0004, 0.0044, 0.0013, 0, { c: true, x: s * 0.01435, y: -0.0126, z: 0.01075 }); g.box(0.0004, 0.0012, 0.0013, 0, { c: true, x: s * 0.01435, y: -0.0160, z: 0.01075 }); }
  g.m({ c: ST, m: true, r: 0.28 }); svarv(g, 0, y, 0.0245, [[0.0084, 0], [0.0080, 0.0035], [0.0058, 0.0040]], 14); g.m(tand ? { c: 0xff2a1e, e: 7 } : { c: 0x5a1512, r: 0.2 }); rod(g, 0, y, 0.0255, 0.0276, 0.0056, 0.0056, 12); g.m({ c: OR, r: 0.6 }); g.box(0.0120, 0.0080, 0.0030, 0.0008, { c: true, y: -0.0130, z: -0.0262 });
}
/** Främre grepp med fingerspår. */
export function greppet(g: Geo): void {
  g.m({ c: SV, r: 0.5 }); g.box(0.027, 0.011, 0.038, 0.0024, { y: -0.011 }); g.m({ c: ST, m: true, r: 0.3 }); skruvS(g, 1, 0.0134, -0.0056, 0.009); skruvS(g, 1, 0.0134, -0.0056, -0.009); g.m({ c: 0x202329, l: 'rubber', r: 0.7 }); S(g, () => g.extrude([[-0.0150, -0.0090], [0.0150, -0.0090], [0.0172, -0.0170], [0.0140, -0.0270], [0.0170, -0.0370], [0.0138, -0.0470], [0.0168, -0.0570], [0.0140, -0.0670], [0.0160, -0.0780], [0.0130, -0.0860], [-0.0100, -0.0860], [-0.0142, -0.0790], [-0.0165, -0.0420]], 0.0275, 0.0075)); g.m({ c: OR, r: 0.6 }); g.box(0.0215, 0.0040, 0.0230, 0.0015, { y: -0.0890, z: 0.001 });
}
/** Orange botten på alla stora magasin. */
const botten = (g: Geo, w: number, y: number, z: number, d: number, a: number): void => { g.m({ c: OR, r: 0.5 }); g.push().t(0, y, z).rx(a); g.box(w, 0.0100, d, 0.0028, { c: true }); g.pop(); };
/** Det som magasinet blir längre med. */
function magasin(g: Geo, k: string): void {
  if (k === 'pistol') { g.m({ c: KO, m: true, r: 0.42 }); g.push().t(0, -0.0905, -0.0302).rx(0.26); g.box(0.0245, 0.046, 0.0430, 0.0030, { c: true }); g.m({ c: 0x0d0e11, r: 0.6 }); for (const s of [1, -1]) for (let i = 0; i < 3; i++) g.box(0.0010, 0.0052, 0.0052, 0, { c: true, x: s * 0.0124, y: 0.0120 - i * 0.0120, z: 0.0080 }); g.m({ c: MA, m: true, r: 0.3 }); for (const s of [1, -1]) for (let i = 0; i < 3; i++) g.box(0.0012, 0.0034, 0.0034, 0, { c: true, x: s * 0.0124, y: 0.0120 - i * 0.0120, z: 0.0080 }); g.pop(); botten(g, 0.0320, -0.1165, -0.0372, 0.0540, 0.26); }
  else if (k === 'smg') { g.m({ c: 0x262a30, m: true, r: 0.45 }); S(g, () => g.extrude([[0.1222, -0.1420], [0.1135, -0.2440], [0.1535, -0.2490], [0.1622, -0.1460]], 0.0220, 0.0030)); g.m({ c: 0x3a4048, m: true, r: 0.4 }); for (let i = 0; i < 5; i++) g.box(0.0236, 0.0040, 0.0300, 0.0008, { c: true, y: -0.1640 - i * 0.0170, z: 0.1392 - i * 0.0015 }); botten(g, 0.0300, -0.2510, 0.1332, 0.0480, 0.09); }
  else if (k === 'pump') { g.m({ c: 0x363b45, m: true, r: 0.34 }); rod(g, 0, 0.038, 0.5700, 0.6560, 0.0142, 0.0142, 16); g.m({ c: OR, r: 0.5 }); rod(g, 0, 0.038, 0.6560, 0.6680, 0.0152, 0.0130, 16, { bev: 0.002 }); g.m({ c: SV, r: 0.5 }); g.box(0.0230, 0.0600, 0.0150, 0.0040, { c: true, y: 0.0530, z: 0.6060 }); g.m({ c: ST, m: true, r: 0.3 }); skruvS(g, 1, 0.0110, 0.0540, 0.6060); }
  else if (k === 'rifle') { g.m({ c: 0x23262c, r: 0.5 }); S(g, () => g.extrude([[0.1200, -0.1270], [0.1662, -0.1130], [0.1930, -0.1780], [0.2140, -0.2260], [0.1660, -0.2460], [0.1420, -0.1900]], 0.0240, 0.0040)); g.m({ c: 0x343942, r: 0.5 }); for (let i = 0; i < 3; i++) g.box(0.0256, 0.0042, 0.0420, 0.001, { c: true, y: -0.1560 - i * 0.0230, z: 0.1580 + i * 0.0098, rx: -0.38 }); botten(g, 0.0310, -0.2395, 0.1915, 0.0580, -0.40); }
  else if (k === 'hunter') { g.m({ c: 0x23262d, m: true, r: 0.42 }); S(g, () => g.extrude([[0.0790, -0.0040], [0.1290, -0.0020], [0.1330, -0.0590], [0.0800, -0.0640]], 0.0215, 0.0030)); g.m({ c: 0x3a4048, m: true, r: 0.4 }); for (let i = 0; i < 2; i++) g.box(0.0230, 0.0036, 0.0440, 0.0008, { c: true, y: -0.0260 - i * 0.0180, z: 0.1050 }); botten(g, 0.0300, -0.0650, 0.1070, 0.0590, -0.08); }
}

// ---------- Var delarna sitter ----------
/** s: sikte (höjd, z, storlek, skena längd), p: mynning (y, z, radie, dämparens längd, avstånd mellan två pipor), u: under pipan (y, z), h: främre grepp (y, z). */
interface Fast { s?: [number, number, number, number]; p?: [number, number, number, number, number?]; u?: [number, number]; h?: [number, number] }
const FAST: Record<string, Fast> = {
  pistol: { s: [0.0872, -0.010, 0.80, 0], p: [0.071, 0.1385, 0.0152, 0.122], u: [0.0400, 0.088] }, revolver: { s: [0.0945, 0.030, 0.84, 0.064], p: [0.076, 0.1700, 0.0140, 0], u: [0.0500, 0.120] }, smg: { s: [0.0880, 0.074, 1, 0.078], p: [0.068, 0.3280, 0.0172, 0.150], u: [0.0530, 0.262], h: [0.0530, 0.250] }, shotgun: { s: [0.0830, 0.108, 0.96, 0.072], p: [0.066, 0.4180, 0.0138, 0, 0.0135], u: [0.0530, 0.332] },
  pump: { s: [0.0895, 0.082, 1, 0.084], p: [0.070, 0.6370, 0.0136, 0], u: [0.0252, 0.500], h: [0.0140, 0.334] }, rifle: { s: [0.0972, 0.052, 1, 0], p: [0.066, 0.5150, 0.0190, 0.168], u: [0.0355, 0.350], h: [0.0330, 0.262] }, hunter: { p: [0.062, 0.7560, 0.0186, 0.192], u: [0.0530, 0.468] },
};
const SKENA = 0.006;
/** En kort skena att klämma siktet på, för vapen som inte har någon. */
const skena = (g: Geo, y: number, z: number, L: number): void => { g.m({ c: SV, r: 0.5 }); g.box(0.0180, SKENA - 0.0016, L, 0.001, { y, z }); const n = Math.round(L / 0.0105); for (let i = 0; i < n; i++) g.box(0.0180, 0.0026, 0.0062, 0.0006, { y: y + SKENA - 0.0026, z: z + (i - (n - 1) / 2) * 0.0105 }); };
/** Karbinen har fällbara järnsikten när inget annat sitter på skenan. */
function jarn(g: Geo): void { g.m({ c: SV, r: 0.5 }); g.box(0.0190, 0.0090, 0.0200, 0.0015, { y: 0.0972, z: -0.032 }); g.tube([[0.0085, 0.1150, -0.032], [0.0060, 0.1210, -0.032], [0, 0.1235, -0.032], [-0.0060, 0.1210, -0.032], [-0.0085, 0.1150, -0.032], [-0.0060, 0.1090, -0.032], [0, 0.1065, -0.032], [0.0060, 0.1090, -0.032]], 0.0022, 5, true); for (const s of [1, -1]) g.box(0.0030, 0.0080, 0.0060, 0.0008, { x: s * 0.0068, y: 0.1050, z: -0.032 }); g.box(0.0180, 0.0100, 0.0180, 0.0015, { y: 0.0950, z: 0.352 }); for (const s of [1, -1]) g.box(0.0032, 0.0220, 0.0120, 0.0010, { x: s * 0.0085, y: 0.1020, z: 0.352, rz: -s * 0.14 }); g.box(0.0026, 0.0130, 0.0026, 0.0004, { y: 0.1030, z: 0.352 }); g.m({ c: 0x7aff6a, e: 2 }); g.sphere(0.0017, 6, { y: 0.1155, z: 0.3515 }); }
const har = (L: DelDef[], k: string): boolean => L.some((d) => d.k === k);
/** Mynningens förlängning med det som sitter på pipan. */
const langd = (L: DelDef[], F: Fast): number => (har(L, 'dampare') ? F.p![3] : har(L, 'broms') ? BROMS_L : har(L, 'choke') ? CHOKE_L : 0);

/** Ritar delarna i koden m på vapnet k. on = lampan lyser. */
export function ritaDelar(g: Geo, k: string, m: string | undefined, on = false): void {
  const F = FAST[k]; if (!F) return; const L = vapen(k, m)?.delar ?? delarna(m); if (k === 'rifle' && !L.some((d) => d.p === 'sikte')) jarn(g);
  for (const d of L) {
    if (d.p === 'sikte' && F.s) { const [y, z, s, sk] = F.s; if (sk) skena(g, y, z, sk); g.push().t(0, y + (sk ? SKENA : 0), z); if (d.k === 'kikare') kik(g, k === 'revolver' ? 0.84 : 1); else prick(g, s); g.pop(); }
    else if (d.p === 'pipa' && F.p) { const [y, z, r, l, w] = F.p; if (k === 'pistol') { g.m({ c: ST, m: true, r: 0.3 }); rod(g, 0, y, 0.132, z + 0.002, 0.0086, 0.0086, 12); } for (const x of w ? [w, -w] : [0]) { g.push().t(x, y, z); if (d.k === 'dampare') damp(g, r, l); else if (d.k === 'broms') brom(g, k === 'pistol' ? 0.0125 : k === 'revolver' ? 0.0150 : k === 'hunter' ? 0.0128 : k === 'smg' ? 0.0128 : 0.0158); else chok(g, r); g.pop(); } }
    else if (d.p === 'mag') magasin(g, k); else if (d.p === 'under') { const q = d.k === 'grepp' ? F.h : F.u; if (!q) continue; g.push().t(0, q[0], q[1]); if (d.k === 'vlampa') lampan(g, on); else if (d.k === 'laser') lasern(g, !slackt(m)); else greppet(g); g.pop(); }
  }
}
/** Greppet om vapnet med delarna på: siktlinjen höjs, mynningen flyttar fram och vänster hand tar det främre greppet. */
export function holdDelar(H: Hold, k: string, m: string | undefined): Hold {
  const F = FAST[k], L = vapen(k, m)?.delar ?? []; if (!F) return H; const o: Hold = { ...H }; if (k === 'rifle') o.sy = 0.1150; const s = L.find((d) => d.p === 'sikte'); if (s && F.s) o.sy = F.s[0] + (F.s[3] ? SKENA : 0) + (s.k === 'kikare' ? KIK_Y * (k === 'revolver' ? 0.84 : 1) : PRICK_Y * F.s[2]); if (F.p && L.some((d) => d.p === 'pipa')) o.mz = [F.p[0], F.p[1] + langd(L, F)]; if (har(L, 'grepp') && F.h) { o.l = [0, F.h[0] - 0.047, F.h[1]]; o.la = [-0.1, 0.10, 0.99]; o.lb = [0, 0.99, -0.1]; } return o;
}
/** Magasinets mitt på varje vapen (y, z). */
const MAGP: Record<string, [number, number]> = { pistol: [-0.062, -0.022], smg: [-0.120, 0.134], pump: [0.038, 0.560], rifle: [-0.110, 0.140], hunter: [0.012, 0.104] };
/** Fästpunkterna (y, z) som vapenrutan drar sina linjer till. */
export function fasten(k: string, m?: string): Record<Plats, [number, number]> { const F = FAST[k], L = vapen(k, m)?.delar ?? [], n: [number, number] = [0, 0], g = har(L, 'grepp') && F?.h ? F.h : F?.u; return { sikte: F?.s ? [F.s[0] + (L.some((d) => d.p === 'sikte') ? 0.030 : 0), F.s[1]] : n, pipa: F?.p ? [F.p[0], F.p[1] + langd(L, F) * 0.5] : n, mag: MAGP[k] ?? n, under: g ? [g[0] - (L.some((d) => d.p === 'under') ? 0.012 : 0), g[1]] : n }; }
/** Linsen på lampan (0) eller lasern (1) som sitter på vapnet: y och z i vapnets rymd. */
export function lins(k: string, m: string | undefined): [number, number, 0 | 1] | null { const F = FAST[k], q = vapen(k, m); if (!F?.u || !q || !(q.laser || q.lampa)) return null; const o = q.laser ? LASER_L : LAMP_L; return [F.u[0] + o[0], F.u[1] + o[1] + 0.001, q.laser ? 1 : 0]; }

// ---------- Lösa delar, så som de ligger i ryggsäcken ----------
/** Ett magasin med patroner i toppen. */
function losMag(g: Geo): void { g.m({ c: 0x262a31, m: true, r: 0.44 }); S(g, () => g.extrude([[-0.0200, 0.0900], [0.0240, 0.0960], [0.0270, 0.0400], [0.0420, -0.0350], [0.0640, -0.0860], [0.0180, -0.1060], [-0.0060, -0.0480], [-0.0190, 0.0300]], 0.0270, 0.0045)); g.m({ c: 0x3a4049, m: true, r: 0.4 }); [0.0050, 0.0101, 0.0153, 0.0233].forEach((z, i) => g.box(0.0286, 0.0044, 0.0400, 0.001, { c: true, y: 0.0300 - i * 0.0280, z, rx: 0.06 + i * 0.08 })); g.m({ c: MA, m: true, r: 0.28 }); for (let i = 0; i < 2; i++) rod(g, i ? 0.0050 : -0.0050, 0.0975 + i * 0.0050, -0.0170, 0.0110, 0.0052, 0.0052, 10); g.m({ c: 0xb06a3a, m: true, r: 0.32 }); for (let i = 0; i < 2; i++) rod(g, i ? 0.0050 : -0.0050, 0.0975 + i * 0.0050, 0.0108, 0.0260, 0.0044, 0.0010, 10); botten(g, 0.0350, -0.1000, 0.0420, 0.0600, -0.41); }
const upp = (g: Geo, y: number, f: () => void): void => { g.push().t(0, y, 0); f(); g.pop(); };
export const LOSA: Record<string, (g: Geo) => void> = {
  rodpunkt(g) { prick(g, 1.35); }, kikare(g) { kik(g, 1.25); }, dampare(g) { upp(g, 0.022, () => { g.t(0, 0, -0.085); damp(g, 0.0205, 0.170); }); }, broms(g) { upp(g, 0.022, () => { g.t(0, 0, -0.036).sc(1.4, 1.4, 1.4); brom(g, 0.0158); }); }, choke(g) { upp(g, 0.024, () => { g.t(0, 0, -0.026).sc(1.5, 1.5, 1.5); chok(g, 0.0146); }); }, magplus(g) { upp(g, 0.105, () => losMag(g)); }, vlampa(g) { upp(g, 0.056, () => { g.sc(1.35, 1.35, 1.35); lampan(g, true); }); }, laser(g) { upp(g, 0.040, () => { g.sc(1.5, 1.5, 1.5); lasern(g); }); }, grepp(g) { upp(g, 0.110, () => { g.sc(1.2, 1.2, 1.2); greppet(g); }); },
};
