/** Ritar taken på husen ur samma mått som man går på (se shared/world/tak.ts): fallen, taksprången, krönen, snöräckena, skorstenarna och kuporna. */
import { hash2, Rng } from '../../shared/rng.ts';
import { krans, KRANS_T, rasskydd, stuga, takLokal, takSaker, takVarld, takYta, type Fritt, type Tak } from '../../shared/world/tak.ts';
import type { WinGeo } from './city.ts';
import { shade, type Geo } from './geo.ts';

const HP = Math.PI / 2, U = Math.PI;
interface Stil { c: number; l: string; r: number; /** väggen under gaveln */ vc: number; vl: string; /** brädorna i kanten och undersidan */ list: number; under: number; tj: number; ranna: number }
export interface TakVerktyg { win: WinGeo; /** pipans mynning i världen */ rok(x: number, y: number, z: number, s: number): void; /** står ett annat hus här? */ granne(x: number, y: number, z: number): boolean; /** gavelfönster, ritat i väggens plan */ fonster(r: Rng): void }

function stil(t: Tak): Stil {
  const b = t.b; if (b) { const cot = stuga(b); return { c: b.roofTint, l: t.plat ? 'seam' : 'tiles', r: t.plat ? 0.5 : 0.85, vc: b.tint, vl: b.style === 'brick' ? 'brick' : cot && b.style !== 'church' ? 'planks' : b.style === 'ind' ? 'corr' : 'plaster', list: cot ? 0xf4f0e6 : b.trim, under: shade(b.trim, 0.8), tj: 0.16, ranna: b.style === 'church' ? 0 : cot ? 0xd8d4ca : 0x4b5257 }; }
  const s = t.s!, cot = s.style === 'falu' || s.style === 'boat' || s.style === 'villa', c = s.kind === 'lager' ? 0x66727a : cot ? 0xa04d35 : 0x4d4640; return { c, l: t.plat ? 'seam' : 'tiles', r: t.plat ? 0.5 : 0.85, vc: s.tint, vl: s.style === 'ind' || s.style === 'brick' ? 'brick' : 'planks', list: s.trim, under: shade(c, 0.6), tj: 0.15, ranna: cot ? 0xd8d4ca : 0x4b5257 };
}
/** Plan yta med hörnen motsols framifrån och egna texturlägen i meter. */
function yta(g: Geo, P: number[][], uv: (p: number[]) => [number, number]): void {
  const [a, b, c] = P as [number[], number[], number[]], ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!, vx = c[0]! - a[0]!, vy = c[1]! - a[1]!, vz = c[2]! - a[2]!; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const I = P.map((p) => g.vert(p[0]!, p[1]!, p[2]!, nx, ny, nz, ...uv(p))); for (let i = 2; i < I.length; i++) g.tri(I[0]!, I[i - 1]!, I[i]!);
}
/** Ett fall som sluttar mot +z, från takfoten vid z0 upp till z1. w = halva bredden på vänster (−1) och höger (1) sida, m = mitt i bandet. hal = urtag i takfoten där stegar kommer upp, in till väggen vid zv. */
function fall(g: Geo, z0: number, z1: number, y: (z: number) => number, w: (s: 1 | -1, z: number, m: number) => number, o: { hal?: [number, number][]; zv?: number; bryt?: number[]; ner?: number } = {}): void {
  const k = Math.sqrt(1 + ((y(z1) - y(z0)) / (z0 - z1)) ** 2), d = o.ner ?? 0, hal = o.hal ?? [], zv = o.zv ?? z0, B = [...new Set([z0, ...(hal.length ? [zv] : []), ...(o.bryt ?? []), z1])].filter((z) => z <= z0 && z >= z1).sort((a, b) => b - a); const uv = (p: number[]): [number, number] => [p[0]!, (z0 - p[2]!) * k];
  for (let i = 0; i < B.length - 1; i++) {
    const a = B[i]!, b = B[i + 1]!, m = (a + b) / 2; if (a - b < 0.001) continue; const L0 = -w(-1, a, m), R0 = w(1, a, m), L1 = -w(-1, b, m), R1 = w(1, b, m); const bit = (x0: number, x1: number, x2: number, x3: number) => { const P = [[x0, y(a) - d, a], [x1, y(a) - d, a], [x2, y(b) - d, b], [x3, y(b) - d, b]]; if (x2 - x3 < 0.01) P.pop(); if (d) P.reverse(); yta(g, P, uv); };
    if (m > zv && hal.length) { let x = L0, xo = L1; for (const [p, q] of hal) { bit(x, p, p, xo); x = xo = q; } bit(x, R0, R1, xo); } else bit(L0, R0, R1, L1);
  }
}

export function ritaTak(g: Geo, t: Tak, fritt: readonly Fritt[], v: TakVerktyg): void {
  const b = t.b, st = stil(t), r = new Rng((b?.seed ?? t.s!.id) * 7 + 5), tak = (k = 1) => g.m({ c: k === 1 ? st.c : shade(st.c, k), l: st.l as never, r: st.r }), F = fritt.map((f) => { const [x, z] = takLokal(t, f.x, f.z); return { x, z, b: f.b }; }).filter((f) => f.b > 0);
  g.push().t(t.x, 0, t.z).ry(t.yaw);
  /** Urtagen i takfoten på sidan q, i sidans egna mått där x går åt höger sett utifrån. */
  const hal = (hd: number, vand: (f: { x: number; z: number }) => [number, number]): [number, number][] => { const L = F.map((f) => { const [x, z] = vand(f); return { x, z, b: f.b }; }).filter((f) => Math.abs(f.z - hd) < 0.3 && f.b < 0.6).map((f): [number, number] => [f.x - f.b, f.x + f.b]).sort((a, c) => a[0] - c[0]), ut: [number, number][] = []; for (const h of L) { const o = ut[ut.length - 1]; if (o && h[0] <= o[1] + 0.05) o[1] = Math.max(o[1], h[1]); else ut.push(h); } return ut; };
  /** Hängränna och bräda längs takfoten vid z, i bitar mellan urtagen. */
  const fot = (X: number, z: number, ey: number, H: [number, number][]) => { let a = -X; for (const [p, q] of [...H, [X, X] as [number, number]]) { const L = p - a, m = (a + p) / 2; if (L > 0.05) { g.m({ c: st.list, l: 'grain', r: 0.7 }); g.quad([a, ey - st.tj, z], [p, ey - st.tj, z], [p, ey + 0.02, z], [a, ey + 0.02, z]); if (st.ranna) { g.m({ c: st.ranna, l: 'flat', r: 0.45 }); g.cyl(0.07, 0.07, L, 6, { x: a, y: ey - 0.05, z: z + 0.065, rz: -HP, a0: HP, a1: HP * 3 }); } void m; } a = q; } };
  if (t.k === 'platt') platt(g, t, fritt, r);
  else if (t.k === 'sag') { const sw = t.hw / 2, H = t.H, hd = t.hd; for (let i = 0; i < 4; i++) { const x0 = -t.hw + i * sw, x1 = x0 + sw; tak(); g.quad([x0, H, hd], [x1, H + 2, hd], [x1, H + 2, -hd], [x0, H, -hd]); g.m({ c: st.vc, l: st.vl as never }); g.triP([x0, H, hd], [x1, H, hd], [x1, H + 2, hd]); g.triP([x1, H, -hd], [x0, H, -hd], [x1, H + 2, -hd]); g.m({ c: 0x2c3438, l: 'metal' }); g.quad([x1, H, hd], [x1, H, -hd], [x1, H + 2, -hd], [x1, H + 2, hd]); g.box(0.16, 0.08, hd * 2 + 0.1, 0.01, { x: x1, y: H + 1.97 }); g.push().t(x1, 0, 0).ry(HP); for (let k = 0; k < 4; k++) v.win.add(g.M, ((k - 1.5) * hd) / 2, H + 0.3, 0.02, hd / 2 - 0.4, 1.4, r.next() * 90, 0); g.pop(); } }
  else if (t.k === 'sadel') {
    const { X, Z, hw, hd, H, topp } = t, ey = H - t.lut * (Z - hd), y = (z: number) => H + t.lut * (hd - z), ute = hw + 0.015;
    for (const q of [1, -1] as const) {
      g.push(); if (q < 0) g.ry(U); const ho = hal(hd, (f) => [q * f.x, q * f.z]); /* stegar på gaveln tar en bit av taksprånget där */ const sid = ([1, -1] as const).map((s) => F.filter((f) => q * f.z > -0.6 && Math.abs(q * f.x - s * hw) < 0.3 && f.b < 0.6).map((f): [number, number] => [q * f.z - f.b, q * f.z + f.b])); const inne = (s: 1 | -1, z: number) => sid[s > 0 ? 0 : 1]!.some(([a, c]) => z > a && z < c), W = (s: 1 | -1, _: number, m: number) => (inne(s, m) ? ute : X), bryt = sid.flat(2).filter((z) => z > 0 && z < Z);
      tak(); fall(g, Z, 0, y, W, { hal: ho, zv: hd + 0.015, bryt }); g.m({ c: st.under, l: 'planks', r: 0.8 }); fall(g, Z, 0, y, W, { hal: ho, zv: hd + 0.015, bryt, ner: st.tj }); fot(X, Z, ey, ho);
      g.m({ c: st.list, l: 'grain', r: 0.7 }); const K = [Z, ...bryt.sort((a, c) => c - a), 0]; for (const s of [1, -1] as const) for (let i = 0; i < K.length - 1; i++) { const a = K[i]!, c = K[i + 1]!; if (a - c < 0.01) continue; const x = s * W(s, a, (a + c) / 2); if (Math.abs(x) < X - 0.01) continue; const A = [x, y(a) - st.tj, a], C = [x, y(c) - st.tj, c], D = [x, y(c) + 0.03, c], E = [x, y(a) + 0.03, a]; if (s > 0) g.quad(A, C, D, E); else g.quad(C, A, E, D); }
      g.pop();
    }
    const ty = topp - H; for (const s of [1, -1]) { g.m({ c: st.vc, l: st.vl as never }); /* kanten ligger en bit in i takets tjocklek, annars lyser väggen igenom vid takfoten */ if (t.s) { /* går ner utanpå muren så att det aldrig blir någon springa */ const x = s * (hw + 0.012), y0 = H - 0.06; g.triP([x, y0, s * hd], [x, y0, -s * hd], [x, topp - 0.06, 0]); continue; } const zk = hd - 0.06 / t.lut; g.triP([s * hw, H, s * zk], [s * hw, H, -s * zk], [s * hw, topp - 0.06, 0]); const [nx, nz] = takVarld(t, s * (hw + 0.6), 0); if (ty > 2.2 && !v.granne(nx, H + 1, nz) && !F.some((f) => Math.abs(f.x - s * hw) < 0.3 && Math.abs(f.z) < 1.2)) { g.push().t(s * (hw + 0.15), H + 0.35, 0).ry(s * HP); v.fonster(r); g.pop(); } }
    tak(0.94); g.cyl(t.s ? 0.12 : 0.11, t.s ? 0.12 : 0.11, X * 2, 8, { x: -X, y: topp, rz: -HP });
    if (t.s?.kind === 'lager') { g.m({ c: 0x9aa2a6, l: 'metal', r: 0.5 }); for (const x of [-9, 0, 9]) { if (F.some((f) => Math.abs(f.x - x) < 1.2 && Math.abs(f.z) < 1)) continue; g.cyl(0.35, 0.35, 0.9, 10, { x, y: topp - 0.3 }); g.cyl(0.55, 0.2, 0.35, 10, { x, y: topp + 0.6 }); } }
  } else if (t.k === 'valm') valm(g, t.X, t.Z, t.rx, (z) => t.y + t.lut * (t.Z - z), (x) => t.y + t.lut * (t.X - x), t.topp, tak, (q) => hal(t.hd, (f) => [q * f.x, q * f.z]), t.hd + 0.015, (X, z, H, ry) => { g.push().ry(ry); fot(X, z, t.y, H); g.pop(); });
  else {
    const { H, X, Z, X1, Z1, y1 } = t; tak(); const s1 = Math.hypot(2.5, X - X1); for (const [ry, a, c, d, e] of [[0, X, Z, X1, Z1], [U, X, Z, X1, Z1], [HP, Z, X, Z1, X1], [-HP, Z, X, Z1, X1]] as const) { g.push().ry(ry); yta(g, [[-a, H, c], [a, H, c], [d, y1, e], [-d, y1, e]], (p) => [p[0]!, ((p[1]! - H) / 2.5) * s1]); g.pop(); }
    const plat = () => g.m({ c: shade(b!.roofTint, 0.86), l: 'seam', r: 0.55 }); valm(g, X1, Z1, t.rx, (z) => y1 + 0.36 * (Z1 - z), (x) => y1 + t.lut2 * (X1 - x), t.topp, plat, () => [], Z1, null);
    g.m({ c: b!.trim, l: 'plaster' }); for (const q of [1, -1]) { g.box(X1 * 2 + 0.24, 0.14, 0.2, 0.02, { y: y1 - 0.07, z: q * Z1 }); g.box(0.2, 0.14, Z1 * 2 + 0.24, 0.02, { y: y1 - 0.07, x: q * X1 }); }
  }
  // Snöräcken: tre rör på konsoler, med öppningar vid stegar och broar
  for (const s of rasskydd(t, fritt)) { g.push().t(s.x, s.y, s.z).ry(s.ry); g.m({ c: 0x3a4146, l: 'flat', r: 0.5 }); for (const y of [0.18, 0.36, 0.54]) g.cyl(0.019, 0.019, s.L * 2, 5, { x: -s.L, y, rz: -HP, cap: 'both' }); const n = Math.max(2, Math.round((s.L * 2) / 1.35) + 1); for (let i = 0; i < n; i++) { const x = -s.L + 0.06 + ((s.L * 2 - 0.12) * i) / (n - 1); g.box(0.012, 0.64, 0.05, 0, { x, y: -0.06, z: -0.02 }); g.tube([[x, 0.46, -0.03], [x, 0.03 + s.lut * 0.42, -0.42]], 0.013, 4); } g.pop(); }
  for (const s of takSaker(t, fritt)) { if (s.k === 'skorsten') { const w = s.w; { const [x, z] = takVarld(t, s.x, s.z); v.rok(x, s.y + 2.2, z, w); } skorsten(g, s.x, s.y, s.z, w, w < 0.7, takYta(t, s.x, s.z)); } else { g.push().t(s.x, s.y, s.z).ry(s.ry); (s.k === 'kupa' ? kupa : mkupa)(g, t, v.win, r); g.pop(); } }
  if (t.k === 'mansard' && r.chance(0.6)) { const x = 0.3, y2 = t.topp; if (!F.some((f) => Math.abs(f.x - x) < 1 && Math.abs(f.z) < 1)) { g.m({ c: 0x55606a, l: 'metal' }); g.cyl(0.03, 0.02, 2.6, 5, { x, y: y2 - 0.1 }); for (let i = 0; i < 4; i++) g.cyl(0.012, 0.012, 1.2 - i * 0.2, 4, { x: x - (1.2 - i * 0.2) / 2, y: y2 + 1.4 + i * 0.28, rz: -HP }); } }
  g.pop();
}

/** Fyra fall som möts i en nock med halva längden rx. */
function valm(g: Geo, X: number, Z: number, rx: number, y: (z: number) => number, yx: (x: number) => number, topp: number, mat: (k?: number) => Geo, hal: (q: 1 | -1) => [number, number][], zv: number, fot: ((X: number, z: number, H: [number, number][], ry: number) => void) | null): void {
  for (const q of [1, -1] as const) { const H = hal(q); g.push(); if (q < 0) g.ry(U); mat(); fall(g, Z, 0, y, (_, z) => rx + ((X - rx) * z) / Z, { hal: H, zv }); g.pop(); fot?.(X, Z, H, q > 0 ? 0 : U); g.push().ry(q * HP); mat(); fall(g, X, rx, yx, (_, x) => (Z * (x - rx)) / (X - rx)); g.pop(); fot?.(Z, X, [], q * HP); }
  mat(0.94); g.cyl(0.1, 0.1, rx * 2 + 0.01, 8, { x: -rx, y: topp, rz: -HP }); for (const a of [1, -1]) for (const c of [1, -1]) g.tube([[a * rx, topp, 0], [a * X, y(Z), c * Z]], 0.075, 6);
}

/** Platt tak: takpapp i våder, eller grus på industrihusen, och ett murat krön med plåt på. */
function platt(g: Geo, t: Tak, fritt: readonly Fritt[], r: Rng): void {
  const { hw, hd, y } = t, b = t.b, ind = b?.style === 'ind', papp = 0x4d5054, h = KRANS_T; void r;
  if (ind || t.s) { g.m({ c: 0x55585c, l: 'gravel', r: 0.95 }); g.quad([-hw, y, hd], [hw, y, hd], [hw, y, -hd], [-hw, y, -hd]); }
  else { /* våderna går tvärs över den korta ledden, och ingen har åldrats riktigt likadant */ const lx = hw < hd, A = lx ? hd : hw, B = lx ? hw : hd, n = Math.max(1, Math.round((A * 2) / 1.05)), w = (A * 2) / n; for (let i = 0; i < n; i++) { const a = -A + i * w, k = 0.9 + hash2(i, b!.seed % 997, 3) * 0.2; g.m({ c: shade(papp, k), l: 'sand', r: 0.93, uo: hash2(i, 7) * 3, vo: hash2(i, 9) * 3 }); if (lx) g.quad([-B, y, a + w], [B, y, a + w], [B, y, a], [-B, y, a]); else g.quad([a, y, B], [a + w, y, B], [a + w, y, -B], [a, y, -B]); g.m({ c: shade(papp, 0.66), l: 'flat', r: 0.9 }); if (lx) g.box(B * 2, 0.012, 0.05, 0, { y, z: a }); else g.box(0.05, 0.012, B * 2, 0, { x: a, y }); } }
  if (t.s) { g.m({ c: shade(t.s.trim, 0.9), l: 'metal' }); for (const q of [1, -1]) { g.box(hw * 2 + 0.4, 0.42, 0.2, 0.02, { y: t.H - 0.04, z: q * (hd + 0.1) }); g.box(0.2, 0.42, hd * 2 + 0.4, 0.02, { y: t.H - 0.04, x: q * (hw + 0.1) }); } return; }
  const vagg = b!.style === 'brick' ? 'brick' : ind ? 'corr' : b!.style === 'modern' ? 'concrete' : 'plaster', topp = y + t.krans, plat = b!.style === 'modern' ? 0x5b6469 : ind ? 0x5d666b : 0x343b40;
  for (const [x, z, L, lx] of krans(t, fritt)) {
    const ut = Math.sign(lx ? z : x), ry = lx ? (ut > 0 ? 0 : U) : ut * HP, w = L + (lx ? 0 : 0.001); g.push().t(x, 0, z).ry(ry); g.m({ c: b!.tint, l: vagg, r: 0.85 }); g.quad([-w, t.H, h / 2], [w, t.H, h / 2], [w, topp, h / 2], [-w, topp, h / 2], -w, t.H, w, topp);
    /* insidan: papp en bit upp och puts ovanför */ g.m({ c: shade(papp, 0.86), l: 'asphalt', r: 0.93 }); const u = Math.min(t.krans, 0.26); g.quad([w, y, -h / 2 - 0.012], [-w, y, -h / 2 - 0.012], [-w, y + u, -h / 2 - 0.012], [w, y + u, -h / 2 - 0.012]); g.m({ c: shade(b!.tint, 0.8), l: vagg, r: 0.9 }); if (t.krans > u) g.quad([w, y + u, -h / 2], [-w, y + u, -h / 2], [-w, topp, -h / 2], [w, topp, -h / 2]);
    for (const s of [1, -1]) if (s > 0) g.quad([w, y, h / 2], [w, y, -h / 2], [w, topp, -h / 2], [w, topp, h / 2]); else g.quad([-w, y, -h / 2], [-w, y, h / 2], [-w, topp, h / 2], [-w, topp, -h / 2]);
    g.m({ c: plat, l: 'flat', r: 0.42 }); g.box(w * 2 + 0.02, 0.05, h + 0.13, 0.012, { y: topp }); g.box(w * 2 + 0.02, 0.09, 0.02, 0, { y: topp - 0.07, z: h / 2 + 0.055 }); for (let q = -L + 1; q < L - 0.4; q += 2) g.box(0.05, 0.02, h + 0.15, 0, { x: q, y: topp + 0.045 }); g.pop();
  }
}

function skorsten(g: Geo, x: number, y: number, z: number, w: number, liten: boolean, mark: number): void {
  const d = w * 0.8; g.m({ c: liten ? 0xe8e2d4 : 0x7d4336, l: liten ? 'plaster' : 'brick' }); g.box(w, 1.75, d, 0.02, { x, y, z, skip: 'b' }); /* plåten nertill */ g.m({ c: 0x3a4146, l: 'flat', r: 0.45 }); g.box(w + 0.05, Math.max(0.2, mark - y + 0.3), d + 0.05, 0.01, { x, y, z, skip: 'b' });
  g.m({ c: shade(liten ? 0xe8e2d4 : 0x7d4336, 0.82), l: liten ? 'plaster' : 'brick' }); g.box(w + 0.08, 0.12, d + 0.08, 0.015, { x, y: y + 1.52, z }); g.m({ c: 0x4a4d50, l: 'concrete' }); g.box(w + 0.16, 0.12, d + 0.16, 0.02, { x, y: y + 1.72, z }); for (const s of liten ? [0] : [-0.2, 0.2]) { g.m({ c: 0x9a5a40, l: 'ceramic' }); g.cyl(0.11, 0.09, 0.35, 8, { x: x + s, y: y + 1.82, z }); g.m({ c: 0x14110f, l: 'flat', r: 0.9 }); g.cyl(0.07, 0.07, 0.01, 8, { x: x + s, y: y + 2.165, z }); }
}
/** Kupa med snedtak på sadeltak. */
function kupa(g: Geo, t: Tak, win: WinGeo, r: Rng): void {
  const b = t.b!, plat = () => g.m({ c: b.roofTint, l: 'seam', r: 0.5 }); g.m({ c: b.trim, l: 'plaster' }); g.box(1.2, 1.35, 1.6, 0.02, { z: -0.7, y: -0.1, skip: 'bnt' }); plat(); g.quad([-0.8, 1.22, 0.24], [0.8, 1.22, 0.24], [0.8, 1.62, -1.9], [-0.8, 1.62, -1.9]); for (const s of [1, -1]) { const A = [s * 0.8, 1.12, 0.24], B = [s * 0.8, 1.52, -1.9], C = [s * 0.8, 1.62, -1.9], D = [s * 0.8, 1.22, 0.24]; if (s > 0) g.quad(A, B, C, D); else g.quad(B, A, D, C); }
  win.add(g.M, 0, 0.12, 0.112, 0.86, 0.95, r.next() * 90, 0); g.m({ c: 0xf7f4ec, l: 'grain' }); g.box(0.05, 0.95, 0.04, 0, { y: 0.12, z: 0.13 }); g.box(1.06, 0.08, 0.14, 0.01, { y: 0.04, z: 0.16 }); g.box(1.7, 0.12, 0.12, 0.01, { y: 1.12, z: 0.2 }); g.m({ c: 0x3a4146, l: 'flat', r: 0.45 }); g.box(1.36, 0.02, 0.4, 0, { y: -0.02, z: 0.26, rx: Math.atan(t.lut) });
}
/** Kupa med eget sadeltak på mansardtak. */
function mkupa(g: Geo, t: Tak, win: WinGeo, r: Rng): void {
  const b = t.b!; g.m({ c: b.trim, l: 'plaster' }); g.box(1.3, 1.62, 1.2, 0.02, { z: -0.5, skip: 'bnt' }); g.m({ c: shade(b.roofTint, 0.9), l: 'seam' }); g.quad([-0.85, 1.5, 0.28], [0, 2.02, 0.28], [0, 2.02, -1.4], [-0.85, 1.5, -1.4]); g.quad([0, 2.02, 0.28], [0.85, 1.5, 0.28], [0.85, 1.5, -1.4], [0, 2.02, -1.4]);
  g.m({ c: b.trim, l: 'plaster' }); g.triP([-0.72, 1.52, 0.2], [0.72, 1.52, 0.2], [0, 1.97, 0.2]); win.add(g.M, 0, 0.2, 0.112, 0.86, 1.2, r.next() * 90, 0); g.m({ c: 0xf7f4ec, l: 'grain' }); g.box(0.05, 1.2, 0.04, 0, { y: 0.2, z: 0.13 }); g.box(0.9, 0.05, 0.04, 0, { y: 0.95, z: 0.13 }); g.box(1.06, 0.08, 0.14, 0.01, { y: 0.12, z: 0.16 });
}
