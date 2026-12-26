/** Allt som gör att man kan röra sig uppe på taken: brandstegar, trappor på gårdarna, bryggor och linor. Gult betyder genomgående att man kan klättra eller gå där.
 *  Måtten är desamma som krockarna (shared/data/props.ts). */
import { avsatser, LIN_FOT, LIN_GREPP, LIN_PA, TRAPP_D, TRAPP_L } from '../../shared/world/takmatt.ts';
import { Geo, shade, FL_NIGHT, FL_NOWET } from './geo.ts';
import { gummi, HP, skruv, steg, sladd } from './form.ts';
import { text, wood, type PropFn } from './props_out.ts';

const STAL = 0x39434a, STAL2 = 0x566068, GUL = 0xf0b02e, GALV = 0x8b959b;
const stal = (g: Geo, c = STAL) => g.m({ c, l: 'flat', r: 0.48 });
/** Lampa i bur på väggen. */
const burlampa = (g: Geo, x: number, y: number, z: number, ry = 0): void => { g.push().t(x, y, z); if (ry) g.ry(ry); stal(g, 0x2c3438); g.box(0.17, 0.26, 0.05, 0.015, { c: true, z: 0.025 }); g.m({ c: 0xffd9a0, e: 7, f: FL_NIGHT, r: 0.3 }); g.sphere(0.075, 8, { z: 0.09, sy: 1.35 }); stal(g, 0x2c3438); g.only(1, () => { for (const a of [-1, 0, 1]) g.tube([[a * 0.07, 0.12, 0.04], [a * 0.075, 0.1, 0.16], [a * 0.075, -0.1, 0.16], [a * 0.07, -0.12, 0.04]], 0.008, 4); }); g.box(0.24, 0.02, 0.2, 0.006, { y: 0.14, z: 0.09, rx: 0.18 }); g.pop(); };
/** Gallerdurk från x0 till x1 och z0 till z1 med ytan på y: ram, bärjärn och täta stänger nära, en hel platta på håll. */
function durk(g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, tvars = false): void {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; stal(g, STAL2); g.only(1, () => { const L = tvars ? d : w, n = Math.round(L / 0.085); for (let i = 0; i < n; i++) { const q = (tvars ? z0 : x0) + ((i + 0.5) * L) / n; if (tvars) g.box(w, 0.035, 0.026, 0, { x: cx, y: y - 0.035, z: q, skip: 'b' }); else g.box(0.026, 0.035, d, 0, { x: q, y: y - 0.035, z: cz, skip: 'b' }); } const M = tvars ? w : d, k = Math.max(2, Math.round(M / 0.4)); for (let i = 1; i < k; i++) { const q = (tvars ? x0 : z0) + (i * M) / k; if (tvars) g.box(0.012, 0.028, d, 0, { x: q, y: y - 0.036, z: cz }); else g.box(w, 0.028, 0.012, 0, { x: cx, y: y - 0.036, z: q }); } });
  g.only(6, () => { stal(g, shade(STAL2, 0.72)); g.box(w, 0.035, d, 0, { x: cx, y: y - 0.035, z: cz }); }); stal(g); for (const s of [1, -1]) { g.box(w, 0.09, 0.04, 0.004, { x: cx, y: y - 0.085, z: cz + s * (d / 2 - 0.02) }); g.box(0.04, 0.09, d, 0.004, { x: cx + s * (w / 2 - 0.02), y: y - 0.085, z: cz }); }
}
/** Räcke från a till b: gul handledare, två följare och stolpar. */
function racke(g: Geo, a: number[], b: number[], o: { h?: number; n?: number; c?: number } = {}): void {
  const h = o.h ?? 1.05, L = Math.sqrt((b[0]! - a[0]!) ** 2 + (b[2]! - a[2]!) ** 2), n = o.n ?? Math.max(1, Math.round(L / 1.35)), up = (p: number[], y: number) => [p[0]!, p[1]! + y, p[2]!]; g.m({ c: o.c ?? GUL, l: 'flat', r: 0.42 }); g.tube([up(a, h), up(b, h)], 0.026, 6); stal(g); g.tube([up(a, h * 0.66), up(b, h * 0.66)], 0.016, 4); g.tube([up(a, h * 0.33), up(b, h * 0.33)], 0.016, 4); for (const p of steg(a, b, n)) g.cyl(0.022, 0.022, h, 5, { x: p[0], y: p[1], z: p[2], cap: 'none' });
}
/** Bil- och mopeddäck på rad runt en stolpe. */
const dack = (g: Geo, y: number, R = 0.3, r = 0.1): void => { gummi(g, 0x1d2022); g.tube(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return [Math.sin(a) * R, y, Math.cos(a) * R]; }), r, 7, true); };

/** Trissan som rullar på vajern, remmen och handtaget man hänger i. Vajern går längs z genom origo. */
export function linvagn(g: Geo): void {
  const b = LIN_FOT - LIN_GREPP; stal(g, 0x2c3438); for (const s of [1, -1]) { g.box(0.012, 0.13, 0.3, 0.02, { x: s * 0.036, y: -0.075 }); } g.box(0.084, 0.03, 0.16, 0.006, { y: -0.1 }); for (const z of [-0.09, 0.09]) { g.m({ c: GUL, l: 'flat', r: 0.4 }); g.push().t(-0.022, 0.034, z).rz(-HP).cyl(0.044, 0.044, 0.044, 12).pop(); stal(g, 0xb4bcc3); g.push().t(-0.05, 0.034, z).rz(-HP).cyl(0.012, 0.012, 0.1, 7).pop(); }
  g.m({ c: 0xc9502f, l: 'fabric', r: 0.8, f: FL_NOWET }); for (const s of [1, -1]) g.tube([[s * 0.015, -0.1, 0], [s * 0.1, -b * 0.62, 0], [s * 0.2, -b, 0]], 0.013, 5); stal(g, 0x2c3438); g.push().t(-0.25, -b, 0).rz(-HP).cyl(0.014, 0.014, 0.5, 8).pop(); g.m({ c: GUL, l: 'rubber', r: 0.6 }); for (const s of [1, -1]) g.push().t(s * 0.145 - 0.055, -b, 0).rz(-HP).cyl(0.02, 0.02, 0.11, 8).pop();
}

export const TAK: Record<string, PropFn> = {
  /** Origo i stegens plan vid foten, väggen på +z-sidan. h = upp till takets yta, w = 1 ger ryggskydd. */
  brandstege(g, p, c) {
    const h = p.h ?? 4, W = 0.23, topp = h + 1.05, pinne = (y: number, m: number) => { g.m({ c: m, l: 'flat', r: 0.45 }); g.push().t(-W, y, 0).rz(-HP).cyl(0.017, 0.017, W * 2, 5, { cap: 'none' }).pop(); };
    for (const s of [-1, 1]) { stal(g, STAL); g.box(0.05, h - 2.3 > 0 ? h - 2.3 : h, 0.075, 0.006, { x: s * W, y: h - 2.3 > 0 ? 2.3 : 0 }); g.m({ c: GUL, l: 'flat', r: 0.42 }); if (h > 2.3) g.box(0.054, 2.3, 0.079, 0.006, { x: s * W }); /* handledarna viker in över taket */ g.tube([[s * W, h - 0.1, 0], [s * W, topp - 0.12, 0], [s * (W + 0.05), topp, 0.12], [s * (W + 0.1), topp, 0.4], [s * (W + 0.1), topp - 0.1, 0.52], [s * (W + 0.1), h - 0.06, 0.55]], 0.024, 6); stal(g); for (let y = 0.6; y < h; y += 2.1) g.box(0.035, 0.035, 0.2, 0, { x: s * W, y, z: 0.09 }); }
    for (let y = 0.15, i = 0; y < h + 0.02; y += 0.3, i++) pinne(y, y < 2.3 || y > h - 0.5 ? GUL : GALV); void c;
    if (p.w) { /* ryggskyddet börjar över huvudhöjd */ stal(g, STAL); const R = 0.42, B = (y: number) => Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i / 8); return [Math.cos(a) * (W + 0.06 + (R - W - 0.06) * Math.sin(a)), y, -Math.sin(a) * (R + 0.3)]; }), Y: number[] = []; for (let y = 2.55; y < topp - 0.2; y += 0.95) Y.push(y); Y.push(topp - 0.1); for (const y of Y) g.tube(B(y), 0.017, 4); const a = Y[0]!, b = Y[Y.length - 1]!; for (const i of [1, 2.5, 4, 5.5, 7]) { const q = Math.PI * (i / 8), k = W + 0.06 + (R - W - 0.06) * Math.sin(q); g.box(0.045, b - a, 0.012, 0, { x: Math.cos(q) * k, y: a, z: -Math.sin(q) * (R + 0.3), ry: Math.atan2(-Math.cos(q), Math.sin(q)) }); } burlampa(g, 0.62, 2.75, 0.18, Math.PI); }
  },
  /** Stege som ligger på ett lutande tak, från takfoten mot nocken. d = hur långt in den går, h = hur mycket den stiger. */
  takstege(g, p) {
    const d = p.d ?? 4, h = p.h ?? 3, L = Math.sqrt(d * d + h * h); g.push().rx(-Math.atan2(h, d)); for (const s of [-1, 1]) { stal(g, STAL); g.box(0.045, 0.06, L, 0.005, { x: s * 0.2, y: 0.05, z: L / 2 }); g.only(3, () => { for (let z = 0.4; z < L; z += 1.6) g.box(0.03, 0.08, 0.05, 0, { x: s * 0.2, y: -0.02, z }); }); } for (let z = 0.15; z < L; z += 0.32) { g.m({ c: GUL, l: 'flat', r: 0.45 }); g.box(0.4, 0.03, 0.045, 0, { y: 0.08, z, skip: 'ew' }); } g.pop();
  },
  /** Trappa mot en vägg på en gård. Väggen ligger på z = 0. c = 1: loppen stiger mot +x. */
  brandtrappa(g, p, c) {
    const H = p.h ?? 10, s = p.c ?? 1, L = TRAPP_L / 2, a = 1.02, K = L - a, D = TRAPP_D, m = D / 2, Y = avsatser(H); let y0 = 0; const X = (x: number) => s * x; const golv = (x0: number, x1: number, z0: number, z1: number, y: number) => durk(g, Math.min(X(x0), X(x1)), Math.max(X(x0), X(x1)), z0, z1, y);
    for (const [i, y] of Y.entries()) {
      const sist = i === Y.length - 1, n = Math.max(6, Math.round((y - y0) / 0.21)), th = Math.atan2(y - y0, K * 2), l = Math.sqrt((K * 2) ** 2 + (y - y0) ** 2);
      for (const z of [m + 0.03, D - 0.03]) { stal(g); g.push().t(0, (y0 + y) / 2 - 0.1, z).rz(s * th); g.box(l + 0.1, 0.19, 0.035, 0.005, { c: true }); g.pop(); racke(g, [X(-K), y0, z], [X(K), y, z], { n: 3 }); }
      for (let k = 0; k < n; k++) { const x = -K + ((k + 0.5) * K * 2) / n, yy = y0 + ((k + 1) * (y - y0)) / n; stal(g, STAL2); g.box((K * 2) / n + 0.03, 0.035, m - 0.09, 0.004, { x: X(x), y: yy - 0.06, z: m + m / 2 }); g.only(1, () => { g.m({ c: GUL, l: 'flat', r: 0.5 }); g.box(0.03, 0.038, m - 0.09, 0, { x: X(x - K / n - 0.005), y: yy - 0.061, z: m + m / 2 }); }); }
      golv(K, L, 0.02, D, y); golv(-K, K, 0.02, m, y); golv(-L, -K, 0.02, sist ? m : D, y); racke(g, [X(L), y, 0.05], [X(L), y, D], { n: 2 }); racke(g, [X(K), y, D], [X(L), y, D], { n: 1 }); racke(g, [X(-L), y, 0.05], [X(-L), y, sist ? m : D], { n: sist ? 1 : 2 }); racke(g, [X(-L), y, sist ? m : D], [X(-K), y, sist ? m : D], { n: 1 }); racke(g, [X(-K), y, m - 0.03], [X(K), y, m - 0.03], { n: 3, c: STAL });
      stal(g); for (const x of [-L + 0.06, -K, K, L - 0.06]) { g.box(0.07, 0.12, D - 0.02, 0.006, { x, y: y - 0.2, z: D / 2 }); g.push().t(x, y - 0.2, 0.02).rx(0.86); g.box(0.045, 0.05, 1.5, 0, { z: 0.75, y: -0.02 }); g.pop(); } if (i % 2 === 0) burlampa(g, X(-L + 0.5), y + 2.35, 0); y0 = y;
    }
    stal(g); const T = Y[Y.length - 1]!; for (const x of [-L + 0.05, L - 0.05]) { g.box(0.1, T, 0.1, 0.01, { x, z: D - 0.05 }); g.m({ c: 0x8f8c86, l: 'concrete' }); g.box(0.32, 0.12, 0.32, 0.02, { x, z: D - 0.05 }); stal(g); } g.only(3, () => { for (let i = 0; i < Y.length; i++) { const b = i ? Y[i - 1]! : 0, t = Y[i]!; g.tube([[-L + 0.05, i % 2 ? t - 0.1 : b + 0.1, D - 0.05], [L - 0.05, i % 2 ? b + 0.1 : t - 0.1, D - 0.05]], 0.016, 4); } });
    /* skylten vid foten */ g.push().t(X(-L - 0.42), 1.75, 0.03); g.m({ c: 0xc0392b, l: 'flat', r: 0.4 }); g.box(0.52, 0.3, 0.02, 0.008, { c: true }); g.pop(); text(g, c, 'BRANDTRAPPA', 'flat', 0.46, 0.13, X(-L - 0.42), 1.75, 0.045, 0xffffff, 0, true);
  },
  /** Brygga längs z: börjar på y = 0 och slutar på y = h. c = räcken, txt = slag. */
  takbro(g, p, c) {
    const w = p.w ?? 1, d = p.d ?? 4, h = p.h ?? 0, L = Math.sqrt(d * d + h * h), th = Math.atan2(h, d), k = p.c ?? 0, slag = p.txt ?? 'galler', brant = h / d > 0.24 || h / d < -0.24; g.push().t(0, h / 2, 0).rx(-th);
    /** Trappsteg i stället för durk när bron lutar mycket: varje steg ligger vågrätt. */
    const stegar = () => { const n = Math.max(3, Math.round(Math.abs(h) / 0.2)); for (let i = 0; i < n; i++) { const z = -L / 2 + ((i + 0.5) * L) / n; g.push().t(0, 0, z).rx(th); stal(g, STAL2); g.box(w - 0.08, 0.035, (d / n) * 1.12, 0.004, { y: -0.015 }); g.only(3, () => { g.m({ c: GUL, l: 'flat', r: 0.5 }); g.box(w - 0.08, 0.037, 0.03, 0, { y: -0.016, z: -Math.sign(h) * (d / n) * 0.54 }); }); g.pop(); } };
    if (slag === 'plank') {
      const n = 3, b = w / n; for (let i = 0; i < n; i++) { const o = (c.r.next() - 0.5) * 0.3; wood(g, [0xa98a62, 0x9c7b55, 0xb59668][i]!); g.push().t(-w / 2 + (i + 0.5) * b, 0, o).ry((c.r.next() - 0.5) * 0.012); g.box(b - 0.02, 0.05, L + 0.5, 0.008, { y: -0.05 }); g.only(3, () => { stal(g, 0x9aa3a8); for (const q of [1, -1]) g.box(b - 0.015, 0.056, 0.05, 0, { y: -0.053, z: q * (L / 2 + 0.2) }); }); g.pop(); } wood(g, 0x7d6044); for (const q of [1, -1]) g.box(w + 0.3, 0.07, 0.12, 0.01, { y: -0.12, z: q * (L / 2 - 0.35) });
      /* rep på en sida, och tegelstenar som tyngd */ g.m({ c: 0xd9b26a, l: 'knit', r: 0.9 }); for (const q of [1, -1]) { wood(g, 0x7d6044); g.box(0.07, 1.05, 0.07, 0.01, { x: w / 2 + 0.05, y: -0.08, z: q * (L / 2 - 0.35) }); } sladd(g, 0xd9b26a, Array.from({ length: 7 }, (_, i) => [w / 2 + 0.05, 0.92 - Math.sin((i / 6) * Math.PI) * 0.22, -L / 2 + 0.35 + ((L - 0.7) * i) / 6]), 0.016, { l: 'knit', ro: 0.9 }); for (const q of [1, -1]) for (const x of [-0.22, 0.02, 0.24]) { g.m({ c: shade(0xa24a35, 0.9 + c.r.next() * 0.2), l: 'plaster', r: 0.9 }); g.box(0.21, 0.1, 0.1, 0.01, { x: x * w, y: 0, z: q * (L / 2 + 0.12), ry: (c.r.next() - 0.5) * 0.5 }); } g.pop(); return;
    }
    if (slag === 'trosk') { stal(g, 0x6b757b); g.box(w, 0.03, L, 0.005, { y: -0.03 }); g.m({ c: GUL, l: 'flat', r: 0.5 }); for (let z = -L / 2 + 0.16; z < L / 2; z += 0.24) g.box(w - 0.1, 0.014, 0.05, 0, { z, y: 0 }); stal(g); for (const s of [1, -1]) g.box(0.035, 0.13, L, 0.005, { x: s * (w / 2), y: -0.1 }); g.pop(); return; }
    const fack = slag === 'fackverk', B = fack ? 0.2 : 0.14; stal(g, fack ? 0x4a5a52 : STAL); for (const s of [1, -1]) g.box(0.05, B, L, 0.006, { x: s * (w / 2), y: -B + 0.02 }); if (brant) stegar(); else durk(g, -w / 2 + 0.03, w / 2 - 0.03, -L / 2, L / 2, 0, true); g.only(3, () => { stal(g); for (let z = -L / 2 + 0.1; z < L / 2; z += 1.2) g.box(w, 0.07, 0.05, 0, { y: -0.12, z }); });
    if (fack) { /* fackverk på båda sidor */ const n = Math.max(3, Math.round(L / 1.45)), q = L / n, Hf = 1.12; for (const s of [1, -1]) { const x = s * (w / 2 + 0.02); stal(g, 0x4a5a52); g.box(0.07, 0.09, L, 0.008, { x, y: Hf - 0.04 }); for (let i = 0; i <= n; i++) g.box(0.05, Hf, 0.05, 0, { x, z: -L / 2 + i * q * 0.999 + (i === 0 ? 0.03 : i === n ? -0.03 : 0) }); for (let i = 0; i < n; i++) { const z0 = -L / 2 + i * q, up = i % 2 === 0; g.tube([[x, up ? 0 : Hf, z0], [x, up ? Hf : 0, z0 + q]], 0.026, 5); } g.m({ c: GUL, l: 'flat', r: 0.42 }); g.box(0.075, 0.02, L, 0, { x, y: Hf + 0.045 }); skruv(g, [], 0); } }
    else for (const [bit, s] of [[1, -1], [2, 1]] as const) if (k & bit) { racke(g, [s * (w / 2), 0, -L / 2], [s * (w / 2), 0, L / 2]); stal(g); g.box(0.012, 0.1, L, 0, { x: s * (w / 2 - 0.02), y: 0.005 }); }
    /* gulsvarta ändar */ for (const e of [1, -1]) for (let i = 0; i < 5; i++) { g.m({ c: i % 2 ? 0x1b1d1f : GUL, l: 'flat', r: 0.5 }); g.box(w / 5, 0.05, 0.05, 0, { x: -w / 2 + (i + 0.5) * (w / 5), y: -0.035, z: e * (L / 2 + 0.015) }); } g.pop();
    /* ben ner mot taket i ändarna */ stal(g); for (const [z, y] of [[-d / 2 + 0.25, 0], [d / 2 - 0.25, h]] as const) for (const s of [1, -1]) g.box(0.06, 0.34, 0.06, 0, { x: s * (w / 2 - 0.05), y: y - 0.42 + (z > 0 ? -1 : 1) * 0.25 * (h / d), z });
  },
  /** Linans fäste: stolpe med arm. c = 1 är starten med trissan, 0 är slutet med däck som stötdämpare. Linan går mot +z. */
  linmast(g, p, c) {
    const h = p.h ?? 2.9, start = p.c === 1; g.m({ c: 0x8f8c86, l: 'concrete' }); g.box(0.62, 0.14, 0.62, 0.03, { y: -0.04 }); stal(g); g.box(0.36, 0.03, 0.36, 0.006, { y: 0.1 }); g.cyl(0.075, 0.065, h - 0.1, 9, { y: 0.1 }); for (let i = 0; i < 5; i++) { g.m({ c: i % 2 ? 0x1b1d1f : GUL, l: 'flat', r: 0.45 }); g.cyl(0.081, 0.081, 0.16, 9, { y: 1.72 + i * 0.16, cap: 'none' }); } stal(g); g.push().t(0, h - 0.06, 0); g.box(0.09, 0.11, 0.72, 0.012, { y: -0.05, z: 0.2 }); g.tube([[0, -0.75, 0.06], [0, -0.06, 0.5]], 0.022, 5); g.pop(); skruv(g, [], 0);
    /* staget bakåt */ g.m({ c: GALV, l: 'flat', r: 0.4 }); g.tube([[0, h - 0.1, -0.05], [0, 0.05, -1.15]], 0.012, 4); stal(g); g.box(0.16, 0.06, 0.16, 0.01, { y: -0.02, z: -1.15 }); g.push().t(0, h - 0.2, 0.52); g.m({ c: 0xc9502f, l: 'flat', r: 0.4 }); g.push().rz(HP).cyl(0.075, 0.075, 0.05, 10, { y: -0.025 }).pop(); g.pop();
    if (start) { g.push().t(0, h - 0.2, LIN_PA); linvagn(g); g.pop(); g.push().t(0, 1.46, 0.09); g.m({ c: GUL, l: 'flat', r: 0.5 }); g.box(0.44, 0.3, 0.02, 0.01, { c: true, ry: Math.PI }); g.pop(); text(g, c, 'HÅLL I DIG', 'flat', 0.4, 0.13, 0, 1.46, -0.09, 0x1b1d1f, 0, true, Math.PI); text(g, c, 'HÅLL I DIG', 'flat', 0.4, 0.13, 0, 1.46, 0.105, 0x1b1d1f, 0, true); }
    else { for (let y = 0.34, i = 0; y < 1.5; y += 0.19, i++) dack(g, y, 0.2 + (i % 2) * 0.012); g.m({ c: 0xd9b26a, l: 'knit', r: 0.9, f: FL_NOWET }); g.cyl(0.09, 0.09, 0.1, 8, { y: 1.52, cap: 'none' }); }
  },
};
