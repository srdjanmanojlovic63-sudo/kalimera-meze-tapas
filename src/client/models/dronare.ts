/** Drönaren och dess handkontroll. Nosen pekar mot −z som på bilarna, mått i meter, origo mitt i kroppen och medarna 20 cm under. */
import type * as THREE from 'three';
import { Geo } from '../render/geo.ts';
import { HP, krom, loft, rrect, vid } from '../render/form.ts';

/** Propellrarnas nav: två fram och två bak. */
export const NAV: [number, number, number][] = [[-0.225, 0.058, -0.2], [0.225, 0.058, -0.2], [-0.225, 0.07, 0.2], [0.225, 0.07, 0.2]];
/** Kamerans led under nosen, och strålkastarna bredvid den. */
export const LED: [number, number, number] = [0, -0.072, -0.118];
export const PROP_R = 0.15;
/** Skalet längs z: halva bredden, undersidan och ovansidan. */
const SNITT: [number, number, number, number][] = [[-0.182, 0.03, -0.012, 0.014], [-0.17, 0.05, -0.024, 0.03], [-0.13, 0.07, -0.034, 0.05], [-0.05, 0.08, -0.04, 0.064], [0.05, 0.078, -0.04, 0.067], [0.12, 0.066, -0.036, 0.058], [0.165, 0.05, -0.026, 0.042], [0.182, 0.03, -0.012, 0.022]];
const snitt = (z: number): [number, number, number, number] => { let i = 0; while (i < SNITT.length - 2 && SNITT[i + 1]![0] < z) i++; const a = SNITT[i]!, b = SNITT[i + 1]!, k = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a.map((v, j) => v + (b[j]! - v) * k) as [number, number, number, number]; };
const BOKST: Record<string, string> = { P: '111101111100100', O: '111101101101111', L: '100100100100111', I: '010010010010010', S: '111100111001111' };
/** Text av små plattor, läst uppifrån och bakifrån. Mitten i (x, z), höjden h på marken. */
function skriv(g: Geo, t: string, x: number, y: number, z: number, h: number): void { const p = h / 5, st = p * 3.75; let X = x - ((t.length - 1) * st) / 2; for (const c of t) { const m = BOKST[c]!; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) { if (m[r * 3 + k] !== '1' || (k && m[r * 3 + k - 1] === '1')) continue; let n = 1; while (k + n < 3 && m[r * 3 + k + n] === '1') n++; g.box(p * n, 0.0018, p * 1.02, 0, { x: X + (k + n / 2 - 1.5) * p, y, z: z + (r - 2) * p }); } X += st; } }

/** Kroppen: skal, armar, motorer, medar, antenner och lyktor. */
export function dronKropp(g: Geo, polis: boolean): void {
  const skal = polis ? 0xe9eef3 : 0x2c3038, band = polis ? 0x1d55b4 : 0xf2792b, MORK = 0x1c1f24, KOL = 0x24282e;
  g.m({ c: MORK, r: 0.6 }); loft(g, SNITT.map(([z, w, y0]) => vid(rrect(w * 2 + 0.008, y0, 0.006, 0.004, 2, Math.min(0.02, w * 0.4)), z * 1.014)), '01');
  g.m({ c: skal, r: 0.34 }); loft(g, SNITT.map(([z, w, , y1]) => vid(rrect(w * 2, 0.002, y1, Math.min(0.034, w * 0.7, y1 * 0.8), 4, 0.002), z)), '01');
  /* rutorna längs sidorna */ const n = 8, za = -0.128, zb = 0.128; for (let i = 0; i < n; i++) { const a = za + ((zb - za) * i) / n, b = za + ((zb - za) * (i + 1)) / n; g.m({ c: polis ? (i % 2 ? 0xf6c927 : band) : i % 2 ? 0x15171b : band, r: 0.4 }); loft(g, [a, b].map((z) => { const [, w, , y1] = snitt(z); return vid(rrect(w * 2 + 0.0045, 0.009, Math.min(0.03, y1 * 0.6), 0.001, 1, 0.001), z); }), ''); }
  /* batteriet på ryggen */ g.m({ c: band, r: 0.4 }); g.box(0.096, 0.016, 0.15, 0.007, { y: 0.058, z: 0.012 }); g.m({ c: polis ? 0xffffff : 0x15171b, r: 0.6 }); if (polis) skriv(g, 'POLIS', 0, 0.0735, -0.018, 0.0215); else for (const s of [-1, 1]) g.box(0.012, 0.0018, 0.07, 0, { x: s * 0.012, y: 0.0735, z: -0.012, ry: s * 0.6 }); g.m({ c: 0x5aff8a, e: 2.6 }); for (let i = 0; i < 4; i++) g.box(0.007, 0.002, 0.004, 0, { x: -0.018 + i * 0.012, y: 0.0735, z: 0.066 });
  g.m({ c: MORK, r: 0.5 }); g.cyl(0.02, 0.018, 0.012, 14, { y: 0.056, z: -0.098, bev: 0.003 }); /* gps */ g.m({ c: 0x101215, r: 0.5 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(0.002, 0.004, 0.016, 0, { x: s * 0.0725, y: 0.036, z: 0.028 + i * 0.022 }); /* luftintag */
  for (const [x, y, z] of NAV) { const sx = Math.sign(x), sz = Math.sign(z), bak = z > 0;
    g.m({ c: KOL, l: 'metal', r: 0.45 }); g.tube([[sx * 0.055, 0.014, sz * 0.085], [sx * 0.12, 0.024, sz * 0.13], [x - sx * 0.012, y - 0.03, z - sz * 0.008]], 0.0145, 8, false, 0.0105); g.m({ c: band, r: 0.4 }); g.push().t(sx * 0.098, 0.0205, sz * 0.1155).ry(Math.atan2(sx * 0.065, sz * 0.045)).rx(HP); g.cyl(0.0156, 0.0152, 0.016, 10, { cap: 'none', y: -0.008 }); g.pop();
    g.m({ c: MORK, r: 0.5 }); g.cyl(0.022, 0.026, 0.036, 16, { x, y: y - 0.05, z, bev: 0.004 }); g.m({ c: 0x9aa2a8, m: true, r: 0.3 }); g.cyl(0.0225, 0.0225, 0.008, 16, { x, y: y - 0.014, z, bev: 0.002 }); g.m({ c: bak ? (polis ? 0x2a6cff : 0xff2a1c) : polis ? 0xf4f8ff : 0xff2a1c, e: bak || polis ? 4 : 2, r: 0.2 }); g.cyl(0.013, 0.008, 0.012, 12, { x, y: y - 0.062, z, cap: 'bot' }); }
  for (const s of [-1, 1]) { g.m({ c: KOL, r: 0.5 }); for (const z of [-0.055, 0.07]) g.tube([[s * 0.056, -0.03, z], [s * 0.086, -0.085, z], [s * 0.112, -0.19, z + (z < 0 ? -0.012 : 0.012)]], 0.0062, 6); g.tube([[s * 0.112, -0.178, -0.15], [s * 0.112, -0.191, -0.128], [s * 0.112, -0.191, 0.128], [s * 0.112, -0.178, 0.15]], 0.0068, 6); for (const z of [-0.15, 0.15]) g.sphere(0.0068, 7, { x: s * 0.112, y: -0.178, z }); g.m({ c: band, l: 'rubber', r: 0.6 }); for (const z of [-0.088, 0.088]) g.cyl(0.0098, 0.0098, 0.034, 8, { x: s * 0.112, y: -0.191, z: z - 0.017, rx: HP }); }
  g.m({ c: MORK, r: 0.5 }); for (const s of [-1, 1]) { g.push().t(s * 0.03, 0.03, 0.165).rx(0.5).rz(-s * 0.22); g.cyl(0.0042, 0.003, 0.085, 7); g.m({ c: band, r: 0.4 }); g.cyl(0.0052, 0.0046, 0.014, 7, { y: 0.08 }); g.pop(); g.m({ c: MORK, r: 0.5 }); }
  /* upphängningen för kameran och två små strålkastare */ g.box(0.05, 0.02, 0.05, 0.006, { y: -0.052, z: LED[2] + 0.018 }); for (const s of [-1, 1]) { g.box(0.007, 0.052, 0.026, 0.003, { x: s * 0.043, y: LED[1] - 0.022, z: LED[2] }); g.push().t(s * 0.052, -0.016, -0.146).rx(-HP); krom(g); g.cyl(0.0148, 0.0125, 0.022, 14, { bev: 0.002 }); g.m({ c: 0xdfe8ee, e: 0.4, r: 0.1 }); g.cyl(0.0118, 0.0118, 0.003, 14, { y: 0.021 }); g.pop(); g.m({ c: MORK, r: 0.5 }); }
}
/** Kamerakulan, egen del så att den kan luta. Origo i leden. */
export function dronKam(g: Geo): void { g.m({ c: 0x23272d, r: 0.32 }); g.sphere(0.036, 20, {}); g.m({ c: 0x9aa2a8, m: true, r: 0.3 }); for (const s of [-1, 1]) g.cyl(0.012, 0.012, 0.006, 12, { x: s * 0.0335, rz: -s * HP }); g.push().rx(-HP); g.m({ c: 0x101215, r: 0.3 }); g.cyl(0.0205, 0.0195, 0.012, 18, { y: 0.026, bev: 0.002 }); g.m({ c: 0x16304a, r: 0.03, e: 0.12 }); g.cyl(0.0155, 0.0155, 0.0015, 18, { y: 0.0375 }); g.m({ c: 0xb04ad0, r: 0.05, e: 0.5 }); g.cyl(0.0056, 0.0056, 0.004, 12, { x: 0.0215, y: 0.027, z: -0.016 }); g.m({ c: 0xff3020, e: 3 }); g.cyl(0.0026, 0.0026, 0.004, 8, { x: -0.022, y: 0.026, z: -0.014 }); g.pop(); }
/** Skenet i strålkastarna när de är tända. */
export function dronLampa(g: Geo): void { g.m({ c: 0xfff6e2, e: 9, r: 0.1 }); for (const s of [-1, 1]) g.push().t(s * 0.052, -0.016, -0.146).rx(-HP).cyl(0.012, 0.012, 0.0032, 14, { y: 0.0215 }).pop(); }
/** En propeller: två vridna blad med färgade spetsar. */
export function dronProp(g: Geo, polis: boolean): void {
  for (const a of [0, Math.PI]) { g.push().ry(a); const N = 6, S: number[][][] = []; for (let i = 0; i <= N; i++) { const u = i / N, x = 0.012 + u * (PROP_R - 0.014), w = 0.011 + 0.011 * Math.sin(Math.min(1, u * 1.35 + 0.16) * 2.4), v = 0.62 - 0.46 * u, t = 0.0016 * (1.2 - u), c = Math.cos(v), s = Math.sin(v); S.push([[-w, -t], [w * 0.6, -t], [w, 0], [w * 0.6, t], [-w, t]].map(([p, q]) => [x, p! * s + q! * c + 0.001, p! * c - q! * s])); }
    g.m({ c: 0x22262b, r: 0.4 }); loft(g, S.slice(0, N), '01'); g.m({ c: polis ? 0xf6c927 : 0xf2792b, r: 0.4 }); loft(g, S.slice(N - 1), '01'); g.pop(); }
  g.m({ c: 0x9aa2a8, m: true, r: 0.3 }); g.cyl(0.0125, 0.0095, 0.014, 12, { y: -0.004, bev: 0.002 });
}
/** Hela drönaren i ett stycke, för handen, ryggsäcken och marken. */
export function dronHel(g: Geo, polis: boolean): void { dronKropp(g, polis); g.push().t(...LED); dronKam(g); g.pop(); NAV.forEach(([x, y, z], i) => { g.push().t(x, y, z).ry(0.5 + i * 0.8); dronProp(g, polis); g.pop(); }); }

/** Handkontrollen: två spakar, en skärm och två antenner. Origo i höger handtag, kontrollen sträcker sig åt vänster (+x). */
export function kontroll(g: Geo): void {
  const X = 0.118; g.push().t(X, 0, 0.012); g.m({ c: 0x2a2e35, r: 0.5 });
  loft(g, ([[-0.125, 0.045, -0.014, 0.012, -0.012], [-0.112, 0.082, -0.019, 0.017, -0.006], [-0.07, 0.096, -0.017, 0.018, 0.002], [0, 0.09, -0.015, 0.018, 0.004], [0.07, 0.096, -0.017, 0.018, 0.002], [0.112, 0.082, -0.019, 0.017, -0.006], [0.125, 0.045, -0.014, 0.012, -0.012]] as const).map(([x, d, y0, y1, z]) => rrect(d, y0, y1, 0.011, 3).map(([p, q]) => [x, q!, z - p!])), '01');
  g.m({ c: 0xf2792b, r: 0.45 }); g.box(0.12, 0.003, 0.012, 0.001, { y: 0.0175, z: 0.036 }); for (const s of [-1, 1]) { g.m({ c: 0x101215, r: 0.6 }); g.cyl(0.021, 0.021, 0.004, 18, { x: s * 0.072, y: 0.016, z: 0.004, bev: 0.001 }); g.m({ c: 0x9aa2a8, m: true, r: 0.3 }); g.cyl(0.0034, 0.0034, 0.018, 8, { x: s * 0.072, y: 0.019, z: 0.004 }); g.m({ c: 0x16181c, l: 'rubber', r: 0.6 }); g.cyl(0.0105, 0.009, 0.006, 14, { x: s * 0.072, y: 0.036, z: 0.004, bev: 0.002 }); g.m({ c: 0x23272d, r: 0.5 }); g.push().t(s * 0.055, 0.004, 0.05).rx(0.5).rz(-s * 0.12); g.box(0.026, 0.1, 0.009, 0.003, {}); g.m({ c: 0xf2792b, r: 0.45 }); g.box(0.0265, 0.006, 0.0095, 0.002, { y: 0.09 }); g.pop(); }
  g.m({ c: 0x5aff8a, e: 2.4 }); g.box(0.006, 0.002, 0.004, 0, { x: -0.02, y: 0.018, z: 0.022 }); g.m({ c: 0xff3a2a, e: 2 }); g.box(0.006, 0.002, 0.004, 0, { x: 0.02, y: 0.018, z: 0.022 });
  /* skärmen lutar mot den som flyger: himmel, skog och mark i några streck */ g.push().t(0, 0.022, 0.026).rx(0.62); g.m({ c: 0x16181c, r: 0.4 }); g.box(0.15, 0.094, 0.009, 0.004, {}); const F: [number, number, number, number][] = [[0.0, 0.034, 0x2f4a38, 1.1], [0.034, 0.012, 0x3f6a4a, 1.3], [0.046, 0.034, 0x9ac4e0, 1.7]]; for (const [y, h, c, e] of F) { g.m({ c, e }); g.box(0.136, h, 0.001, 0, { y: y + 0.007, z: -0.0049 }); } g.m({ c: 0xf6f3ee, e: 2.2 }); for (const [x, y, w, h] of [[0, 0.046, 0.02, 0.0012], [0, 0.036, 0.0012, 0.02], [-0.05, 0.078, 0.02, 0.003], [0.05, 0.078, 0.014, 0.003], [-0.05, 0.014, 0.024, 0.003]]) g.box(w!, h!, 0.001, 0, { x: x!, y: y!, z: -0.0056 }); g.m({ c: 0xff3a2a, e: 3 }); g.box(0.004, 0.004, 0.001, 0, { x: 0.036, y: 0.0775, z: -0.0056 }); g.pop(); g.pop();
}
const minne = new Map<string, THREE.BufferGeometry>();
/** Färdiga delar, delade mellan alla drönare. */
export function dronDel(k: 'kropp' | 'prop' | 'kam' | 'lampa', polis: boolean): THREE.BufferGeometry { const n = k + (k === 'kropp' || k === 'prop' ? +polis : ''); let b = minne.get(n); if (!b) { const g = new Geo(); if (k === 'kropp') dronKropp(g, polis); else if (k === 'prop') dronProp(g, polis); else if (k === 'kam') dronKam(g); else dronLampa(g); b = g.build(); minne.set(n, b); } return b; }
