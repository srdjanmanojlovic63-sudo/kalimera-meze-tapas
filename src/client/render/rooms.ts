/** Rummens klädsel: målad eller panelad nederdel, lister, undertak, takljus och golvdetaljer. Möblerna står i props_in.ts och props_rum.ts. */
import { Geo, shade, FL_NOWET, type Layer } from './geo.ts';
import type { Opening, Shell, ShellKind } from '../../shared/world/types.ts';

interface Look {
  /** Hur hög nederdelen är, hur den ser ut och dess färg. */
  h: number; kind: 'paint' | 'panel' | 'board' | 'tile' | 'quilt'; c: number;
  rail: number; gold?: boolean; skirt: number;
  /** Ytan ovanför och listen mot taket. */
  up?: Layer; crown?: number;
  /** Lysande linjer runt rummet: färg, höjd, styrka. */
  line?: [number, number, number][];
  ceil?: 'grid' | 'coffer';
}
const LOOK: Partial<Record<ShellKind, Look>> = {
  polis: { h: 1.15, kind: 'paint', c: 0x2b4766, rail: 0xdfe6ea, skirt: 0x1a222b, up: 'flat', ceil: 'grid' },
  narlivs: { h: 1.05, kind: 'tile', c: 0x2f8a63, rail: 0xf0ecdf, skirt: 0x23302a, up: 'flat', ceil: 'grid' },
  mack: { h: 1.05, kind: 'tile', c: 0xb93a28, rail: 0xf0ecdf, skirt: 0x2a2224, up: 'flat', ceil: 'grid' },
  bank: { h: 1.3, kind: 'panel', c: 0x5e3826, rail: 0xc9a24a, gold: true, skirt: 0x3a2218, crown: 0xefe6d0, ceil: 'coffer' },
  guld: { h: 1.05, kind: 'panel', c: 0x1d3b3a, rail: 0xc9a24a, gold: true, skirt: 0x142120, crown: 0x22383a, line: [[0xffcf8a, 3.62, 2.2]] },
  klubb: { h: 1.15, kind: 'quilt', c: 0x3b1640, rail: 0x120f17, skirt: 0x0c0a10, line: [[0xff2fa0, 1.24, 5.5], [0x4a5cff, 3.7, 5]] },
  handel: { h: 1.05, kind: 'board', c: 0x5f8a7c, rail: 0x7a5236, skirt: 0x4f3524 },
  lager: { h: 1.6, kind: 'paint', c: 0x4d6472, rail: 0xe0a92c, skirt: 0x23292e },
  gomstalle: { h: 1.3, kind: 'paint', c: 0x2f4144, rail: 0x1d2628, skirt: 0x1d2628 },
};
export const lookOf = (s: Shell): Look | undefined => LOOK[s.kind];
/** Ytan på väggen ovanför nederdelen. */
export const upper = (s: Shell, d: Layer): Layer => LOOK[s.kind]?.up ?? d;

/** Klär ena sidan av en vägg. x längs väggen, z = väggytan, dir = åt vilket håll rummet ligger. */
export function dressWall(g: Geo, s: Shell, Ln: number, H: number, z: number, dir: 1 | -1, ops: Opening[]): void {
  const R = LOOK[s.kind]; if (!R) return; const keep = g.mask, W = FL_NOWET, hide = dir > 0 ? 'n' : 's'; g.mask = 3;
  /** Kör f för varje bit av bandet y0–y1 som inte täcks av dörrar och fönster. */
  const run = (y0: number, y1: number, f: (x: number, w: number, y: number, h: number) => void) => {
    const seg = (a: number, b: number, p: number, q: number) => { if (b - a > 0.05 && q - p > 0.03) f((a + b) / 2, b - a, p, q - p); }; let x = 0;
    for (const o of ops) { const a = o.a - 0.05, b = o.b + 0.05; seg(x, a, y0, y1); if (o.y0 > y0) seg(a, b, y0, Math.min(y1, o.y0 - 0.06)); if (o.y1 < y1) seg(a, b, Math.max(y0, o.y1 + 0.1), y1); x = b; } seg(x, Ln, y0, y1);
  };
  const bar = (y: number, h: number, out: number, skip = '') => run(y, y + h, (x, w, q, k) => { if (k > h * 0.6) g.box(w, k, out, 0, { x, y: q, z: z + (dir * out) / 2, skip: hide + 'ew' + skip }); });
  // Nederdelen
  const lay: Layer = R.kind === 'panel' ? 'grain' : R.kind === 'board' ? 'planks' : R.kind === 'tile' ? 'ceramic' : R.kind === 'quilt' ? 'leather' : 'flat';
  g.m({ c: R.c, l: lay, r: R.kind === 'tile' ? 0.5 : R.kind === 'panel' ? 0.5 : R.kind === 'quilt' ? 0.55 : 0.62, f: W }); bar(0.02, R.h, 0.022, 'b');
  if (R.kind === 'panel') { // infattade speglar
    g.m({ c: shade(R.c, 1.1), l: 'grain', r: 0.42, f: W }); g.mask = 1;
    run(0.24, R.h - 0.1, (x, w, y, h) => { if (h < 0.3 || w < 0.4) return; const n = Math.max(1, Math.round(w / 0.95)), pw = w / n; for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + 0.5) * pw, zz = z + dir * 0.034, a = pw - 0.2; for (const q of [y, y + h - 0.05]) g.box(a, 0.05, 0.026, 0.008, { x: cx, y: q, z: zz, skip: hide }); for (const q of [-1, 1]) g.box(0.05, h - 0.1, 0.026, 0.008, { x: cx + q * (a / 2 - 0.025), y: y + 0.05, z: zz, skip: hide + 'tb' }); } });
    g.mask = 3;
  } else if (R.kind === 'quilt') { // stoppade kuddar
    g.m({ c: shade(R.c, 1.06), l: 'leather', r: 0.5, f: W }); run(0.2, R.h - 0.02, (x, w, y, h) => { if (h < 0.3) return; const n = Math.max(1, Math.round(w / 0.62)), pw = w / n; for (let i = 0; i < n; i++) g.box(pw - 0.03, h, 0.09, 0.035, { x: x - w / 2 + (i + 0.5) * pw, y, z: z + dir * 0.05, skip: hide }); });
  }
  // Lister
  g.m({ c: R.skirt, l: 'grain', r: 0.6, f: W }); bar(0.02, 0.15, 0.04, 'b');
  g.m({ c: R.rail, l: R.gold ? 'metal' : 'flat', m: R.gold, r: R.gold ? 0.32 : 0.55, f: W }); bar(R.h + 0.02, s.kind === 'lager' ? 0.12 : 0.055, 0.05);
  if (R.crown !== undefined) { g.m({ c: R.crown, l: 'plaster', r: 0.8, f: W }); bar(H - 0.2, 0.2, 0.07, 't'); bar(H - 0.1, 0.1, 0.15, 't'); if (R.gold) { g.m({ c: 0xc9a24a, l: 'metal', m: true, r: 0.32, f: W }); bar(H - 0.235, 0.035, 0.085, ''); } }
  for (const [c, y, e] of R.line ?? []) { if (y > H - 0.15) continue; g.m({ c: 0x17171c, l: 'metal', r: 0.5, f: W }); bar(y - 0.05, 0.1, 0.035); g.m({ c, e }); bar(y - 0.018, 0.036, 0.055, 'tb'); }
  g.mask = keep;
}

/** Avstånd till närmaste vägg inne i huset. */
function clear(s: Shell, x: number, z: number): number {
  let d = 9; for (const w of s.walls) { const ex = w.x1 - w.x0, ez = w.z1 - w.z0, t = Math.max(0, Math.min(1, ((x - w.x0) * ex + (z - w.z0) * ez) / (ex * ex + ez * ez))); d = Math.min(d, Math.hypot(x - w.x0 - ex * t, z - w.z0 - ez * t)); } return d;
}

/** Bankvalvets mått i bankens egna koordinater (väggarnas insidor) och takhöjden där inne. */
const VALV = { x0: -10.85, x1: -2.1, z0: -6.85, z1: -1.5, h: 3.3, dorr: [-6.9, -4.7, 2.7] } as const;
export const iValvet = (s: Shell, x: number, z: number): boolean => s.kind === 'bank' && x < -2 && z < -1.4;
/** Tjock stålkarm runt en valvdörr, med bultar och en ljusare inre fals. t = väggens halva tjocklek. */
export function valvkarm(g: Geo, a: number, b: number, h: number, t: number): void {
  const W = FL_NOWET, B = 0.3, D = t * 2 + 0.34, HP = Math.PI / 2, m = g.mask; g.mask = 3; g.m({ c: 0x55626b, l: 'metal', r: 0.38, f: W }); for (const x of [a - B / 2, b + B / 2]) g.box(B, h + B, D, 0.03, { x, skip: 'b' }); g.box(b - a, B, D, 0.03, { x: (a + b) / 2, y: h }); g.m({ c: 0xa3afb6, l: 'metal', m: true, r: 0.3, f: W }); for (const x of [a - 0.03, b + 0.03]) g.box(0.075, h, D + 0.05, 0.012, { x, skip: 'b' }); g.box(b - a + 0.14, 0.075, D + 0.05, 0.012, { x: (a + b) / 2, y: h - 0.005 }); g.m({ c: 0x7f8c94, l: 'metal', r: 0.36, f: W }); for (const x of [a + 0.007, b - 0.007]) g.box(0.014, h, D, 0, { x, skip: 'b' }); g.box(b - a, 0.014, D, 0, { x: (a + b) / 2, y: h - 0.014 });
  g.mask = 1; g.m({ c: 0xb4bfc5, l: 'metal', m: true, r: 0.28, f: W }); for (const s of [1, -1]) { const bult = (x: number, y: number) => g.cyl(0.036, 0.03, 0.03, 6, { x, y, z: s * D / 2, rx: s * HP, flat: true }); for (let y = 0.25; y < h + 0.05; y += (h - 0.1) / 6) { bult(a - B / 2 - 0.035, y); bult(b + B / 2 + 0.035, y); } for (let i = 0; i <= 5; i++) bult(a + (i / 5) * (b - a), h + B / 2 + 0.03); } g.mask = m;
}
/** Klär valvet i stål: nitade plåtar, lysrör, sänkt tak och mörkt golv. */
function valvrum(g: Geo): void {
  const W = FL_NOWET, HP = Math.PI / 2, { x0, x1, z0, z1, h: H } = VALV, U = 0.075, stal = (c: number, r = 0.36) => g.m({ c, l: 'metal', r, f: W }), krom = (c: number, r = 0.3) => g.m({ c, l: 'metal', m: true, r, f: W });
  const vagg = (x: number, z: number, ry: number, L: number, hal?: readonly [number, number, number]) => {
    g.push().t(x, 0, z).ry(ry); const n = Math.round(L / 1.25), a = L / n, i2 = (q: number) => !!hal && q > hal[0] - 0.3 && q < hal[1] + 0.3;
    /* plåtarna, en i taget så att varje får sin egen ton */
    const bit = (p: number, q: number, y0: number, y1: number, k: number) => { if (q - p < 0.02 || y1 - y0 < 0.02) return; stal(shade(0x84919a, 0.94 + ((k * 7) % 5) * 0.022)); g.quad([p, y0, U], [q, y0, U], [q, y1, U], [p, y1, U], p, y0, q, y1, 0.8, 1); };
    for (let i = 0; i < n; i++) { const p = i * a, q = p + a; if (hal && q > hal[0] && p < hal[1]) { bit(p, Math.min(q, hal[0]), 0, H, i); bit(Math.max(p, hal[1]), q, 0, H, i); bit(Math.max(p, hal[0]), Math.min(q, hal[1]), hal[2], H, i); } else bit(p, q, 0, H, i); }
    const band = (y: number, h: number, ut: number) => { for (const [p, q] of hal && y < hal[2] ? [[0, hal[0]], [hal[1], L]] : [[0, L]]) g.box(q! - p!, h, ut, 0.008, { x: (p! + q!) / 2, y, z: U + ut / 2, skip: 'n' }); };
    /* spant med nitar */
    for (let i = 0; i <= n; i++) { const q = Math.max(0.06, Math.min(L - 0.06, i * a)); if (i2(q)) continue; stal(0x5d6a73, 0.4); g.box(0.12, H, 0.05, 0.01, { x: q, z: U + 0.025, skip: 'ntb' }); const m = g.mask; g.mask = 1; krom(0xaab5bb); for (let y = 0.3; y < H - 0.2; y += 0.34) g.cyl(0.017, 0.012, 0.012, 8, { x: q, y, z: U + 0.05, rx: HP }); g.mask = m; }
    stal(0x2f393f, 0.45); band(0, 0.16, 0.06); stal(0x46525a, 0.4); band(1.18, 0.07, 0.065); band(H - 0.16, 0.16, 0.12); g.m({ c: 0xdff3ff, e: 4.2 }); band(H - 0.2, 0.035, 0.1); g.pop();
  };
  const [d0, d1, dh] = VALV.dorr; vagg(x0, z0, 0, x1 - x0); vagg(x0, z1, HP, z1 - z0); vagg(x1, z1, Math.PI, x1 - x0, [x1 - d1, x1 - d0, dh]); vagg(x1, z0, -HP, z1 - z0);
  /* taket: plåtkassetter med infällda lysrör */
  const nx = 6, nz = 3, bx = (x1 - x0) / nx, bz = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const cx = x0 + (i + 0.5) * bx, cz = z0 + (k + 0.5) * bz, p = cx - bx / 2, q = cx + bx / 2, u = cz - bz / 2, v = cz + bz / 2; stal(shade(0x7b8890, 0.93 + ((i * 3 + k * 5) % 4) * 0.03), 0.45); g.quad([p, H, u], [q, H, u], [q, H, v], [p, H, v]); if (k !== 1 && i % 2 === 0) continue; if (k === 1 && i % 2) continue; krom(0xb9c4ca, 0.35); g.box(bx - 0.22, 0.045, 0.42, 0.01, { x: cx, y: H - 0.045, z: cz, skip: 't' }); g.m({ c: 0xe6f6ff, e: 5 }); g.quad([cx - bx / 2 + 0.17, H - 0.048, cz - 0.15], [cx + bx / 2 - 0.17, H - 0.048, cz - 0.15], [cx + bx / 2 - 0.17, H - 0.048, cz + 0.15], [cx - bx / 2 + 0.17, H - 0.048, cz + 0.15]); }
  stal(0x4c5961, 0.42); for (let i = 1; i < nx; i++) g.box(0.1, 0.09, z1 - z0, 0.01, { x: x0 + i * bx, y: H - 0.09, z: (z0 + z1) / 2, skip: 'tns' }); for (let k = 1; k < nz; k++) g.box(x1 - x0, 0.08, 0.1, 0.01, { x: (x0 + x1) / 2, y: H - 0.08, z: z0 + k * bz, skip: 'tew' });
  /* golvet: mörka plåtar med fogar, mässingslist och varningsränder innanför dörren */
  const y = 0.028, fx = 7, fz = 4, ax = (x1 - x0) / fx, az = (z1 - z0) / fz, lap = (a: number, b: number, c: number, d: number, yy: number) => g.quad([a, yy, d], [c, yy, d], [c, yy, b], [a, yy, b], a, -d, c, -b); stal(0x222a2f, 0.5); lap(x0, z0, x1, z1, y - 0.004); for (let i = 0; i < fx; i++) for (let k = 0; k < fz; k++) { stal(shade(0x4a565e, 0.92 + ((i * 5 + k * 3) % 4) * 0.045), 0.34); lap(x0 + i * ax + 0.012, z0 + k * az + 0.012, x0 + (i + 1) * ax - 0.012, z0 + (k + 1) * az - 0.012, y); }
  g.m({ c: 0x17191b, r: 0.6, f: W }); lap(d0 + 0.05, z1 - 0.72, d1 - 0.05, z1 - 0.38, y + 0.004); g.m({ c: 0xf0b428, r: 0.55, f: W }); for (let i = 0; i < 7; i++) { const q = d0 + 0.12 + i * 0.3; g.quad([q, y + 0.007, z1 - 0.38], [q + 0.15, y + 0.007, z1 - 0.38], [q + 0.29, y + 0.007, z1 - 0.72], [q + 0.14, y + 0.007, z1 - 0.72]); }
}

/** Tak och golv: undertak med infällda lampor, kassettak, bårder och målade linjer. Ger sant om takljuset redan är ritat. */
export function dressRoom(g: Geo, s: Shell, lamps: { x: number; z: number; c: number }[]): boolean {
  const R = LOOK[s.kind]; if (!R) return false; const keep = g.mask, W = FL_NOWET, hw = s.w / 2, hd = s.d / 2, H = s.h; g.mask = 3; let done = false;
  if (R.ceil === 'grid') {
    done = true; const put = (x: number, z: number, c: number, turn: boolean) => { const a = turn ? 0.6 : 1.2, b = turn ? 1.2 : 0.6; g.m({ c: 0xb8c0c5, l: 'metal', r: 0.5, f: W }); g.box(a + 0.08, 0.035, b + 0.08, 0, { x, y: H - 0.035, z, skip: 't' }); g.m({ c, e: 3.4 }); g.quad([x - a / 2, H - 0.038, z - b / 2], [x + a / 2, H - 0.038, z - b / 2], [x + a / 2, H - 0.038, z + b / 2], [x - a / 2, H - 0.038, z + b / 2]); g.m({ c: 0xc9d0d4, l: 'metal', r: 0.4, f: W }); g.box(turn ? 0.03 : a, 0.012, turn ? b : 0.03, 0, { x, y: H - 0.05, z, skip: 't' }); };
    for (const l of lamps) {
      const sq = ([[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]] as const).filter(([x, z]) => clear(s, l.x + x, l.z + z) > 1); if (sq.length === 4) { for (const [x, z] of sq) put(l.x + x, l.z + z, l.c, false); continue; }
      let n = 0; for (const [x, z] of [[0, -2.4], [0, 2.4], [-2.4, 0], [2.4, 0], [0, 0]] as const) if ((n < 2 || (!x && !z)) && clear(s, l.x + x, l.z + z) > 0.85) { put(l.x + x, l.z + z, l.c, z !== 0); n++; }
    }
  } else if (R.ceil === 'coffer') {
    const nx = Math.round(s.w / 2.75), nz = Math.round(s.d / 2.75); for (const [k, c, w, h] of [[0, R.crown ?? 0xffffff, 0.34, 0.26], [1, 0xc9a24a, 0.12, 0.3]] as const) { g.m(k ? { c, l: 'metal', m: true, r: 0.32, f: W } : { c, l: 'plaster', r: 0.8, f: W }); for (let i = 1; i < nx; i++) g.box(w, h, s.d - 0.3, 0, { x: -hw + (i * s.w) / nx, y: H - h, skip: 'tns' }); for (let i = 1; i < nz; i++) g.box(s.w - 0.3, h - 0.004, w, 0, { z: -hd + (i * s.d) / nz, y: H - h + 0.004, skip: 'tew' }); }
  }
  // Golv
  const y = 0.026, band = (x0: number, z0: number, x1: number, z1: number, w: number) => { const q = (a: number, b: number, c: number, d: number) => g.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], a, -d, c, -b); q(x0, z0, x1, z0 + w); q(x0, z1 - w, x1, z1); q(x0, z0 + w, x0 + w, z1 - w); q(x1 - w, z0 + w, x1, z1 - w); };
  if (s.kind === 'polis') { g.m({ c: 0x34485c, l: 'ceramic', uv: 1 / 3, r: 0.5, f: W }); band(-hw + 0.15, 5.15, hw - 0.15, hd - 0.15, 0.6); }
  if (s.kind === 'bank') { valvrum(g); g.m({ c: 0x3f5a4c, l: 'marble', r: 0.3, f: W }); band(-hw + 0.15, -1.25, hw - 0.15, hd - 0.15, 0.5); }
  if (s.kind === 'lager') { // gula gångar och en lastzon
    g.m({ c: 0xe0a92c, l: 'flat', r: 0.7, f: W }); band(-hw + 1.2, -hd + 1.2, hw - 1.2, hd - 1.2, 0.12); for (let i = 0; i < 7; i++) { const x = -hw + 4 + i * 1.1; g.quad([x, y, hd - 1.6], [x + 0.5, y, hd - 1.6], [x + 1.5, y, hd - 3.4], [x + 1, y, hd - 3.4]); }
  }
  if (s.kind === 'gomstalle') { g.m({ c: 0xd9a32c, l: 'flat', r: 0.75, f: W }); band(-5.35, -2.6, -0.65, 4.6, 0.09); }
  g.mask = keep; return done;
}
