import { describe, expect, it } from 'vitest';
import { LINA, MOD0, newMove, noInput, R, stepMove, taLina, B_SPRINT, type MoveState } from '../src/shared/sim/move.ts';
import { World } from '../src/shared/sim/world.ts';
import { takHojd } from '../src/shared/world/tak.ts';
import { takNamn } from '../src/shared/world/takvag.ts';

type P3 = [number, number, number];
const w = new World({ seed: 1 } as never), m = w.m, col = w.col, T = m.tak, mod = { ...MOD0, lad: true };
const namn = (i: number): string => takNamn(m, i), stalla = (x: number, y: number, z: number): MoveState => newMove(x, col.ground(x, z, 0.23, y + 0.5).y, z);
/** Går mot en rad punkter med samma rörelse som i spelet. Ger '' när den sista är nådd, annars var det tog slut. */
function ga(a: MoveState, pts: P3[], sek: number): string {
  let k = 0; const i = noInput(); i.mz = 1; for (let n = 0; n < sek * 30; n++) { const p = pts[k]!, dx = p[0] - a.x, dz = p[2] - a.z; if (Math.hypot(dx, dz) < (k === pts.length - 1 ? 0.3 : 0.4) && Math.abs(a.y - p[1]) < 0.6 && a.lad <= 0) { if (++k >= pts.length) return ''; continue; } if (a.lad <= 0) i.yaw = Math.atan2(-dx, -dz); stepMove(a, i, col, mod); if (a.land > 9.5) return `föll vid ${a.x.toFixed(1)},${a.y.toFixed(1)},${a.z.toFixed(1)}`; }
  return `fastnade vid ${a.x.toFixed(1)},${a.y.toFixed(1)},${a.z.toFixed(1)}`;
}

describe('taken i stan', () => {
  it('har stegar, trappor, broar och linor', () => { const n = { stege: 0, trappa: 0, bro: 0, lina: 0 }; for (const v of T.vagar) n[v.k]++; expect(n.stege).toBeGreaterThanOrEqual(12); expect(n.trappa).toBe(3); expect(n.bro).toBeGreaterThanOrEqual(8); expect(n.lina).toBe(6); });
  it('går att stå på där de ritas', () => { let n = 0; for (const t of T.tak) for (const [u, v] of [[0.3, 0.35], [-0.55, 0.2], [0.6, -0.6]] as const) { const x = t.x + u * t.hw * t.c + v * t.hd * t.n, z = t.z - u * t.hw * t.n + v * t.hd * t.c, y = takHojd(t, x, z), g = col.ground(x, z, 0.02, y + 0.3).y; if (g > y + 0.06) continue; /* något står där */ n++; expect(Math.abs(g - y), `${t.b?.id ?? t.s?.key} ${u} ${v}`).toBeLessThan(0.16); } expect(n).toBeGreaterThan(150); });
  for (const [q, v] of T.vagar.entries()) it(`${v.k} ${q}: ${namn(v.fran)} till ${namn(v.till)}`, () => {
    if (v.k === 'lina') { const a = stalla(v.a[0], v.a[1] + 0.3, v.a[2]), i = noInput(), u = { x: 0, z: 0 }; taLina(a, col, v.i - 1); let n = 0; for (; n < 900 && a.lad >= LINA; n++) { stepMove(a, i, col, mod); const p = { x: a.x, z: a.z }; if (n > 12 && a.lad >= LINA) expect(col.pushOut(p, R, a.y + 0.02, a.y + 2.2, u), `slår i vid ${a.x.toFixed(1)},${a.y.toFixed(1)},${a.z.toFixed(1)}`).toBe(false); } for (let k = 0; k < 60 && !a.gr; k++) stepMove(a, i, col, mod); expect(a.lad).toBeLessThanOrEqual(0); expect(Math.hypot(a.x - v.b[0], a.z - v.b[2])).toBeLessThan(1.4); expect(a.land).toBeLessThanOrEqual(0); return; }
    if (v.k === 'stege') { const s = m.props[v.i]!, ix = Math.sin(s.r), iz = Math.cos(s.r); const upp = stalla(...v.a); expect(ga(upp, [[v.b[0] + ix * 0.5, col.ground(v.b[0] + ix * 0.5, v.b[2] + iz * 0.5, 0.1, v.b[1] + 0.8).y, v.b[2] + iz * 0.5]], 14)).toBe(''); const ner = stalla(v.b[0] + ix, v.b[1] + 0.6, v.b[2] + iz); expect(ga(ner, [[v.a[0] - ix * 0.1, col.ground(v.a[0] - ix * 0.1, v.a[2] - iz * 0.1, 0.1, v.a[1] + 1.6).y, v.a[2] - iz * 0.1]], 14)).toBe(''); /* den som springer rakt ut över kanten får tag i stegen */ const a = stalla(v.b[0] + ix * 2.4, v.b[1] + 1.8, v.b[2] + iz * 2.4), i = noInput(); i.mz = 1; i.b = B_SPRINT; i.yaw = Math.atan2(ix, iz); let tag = false; for (let n = 0; n < 90 && !tag; n++) { stepMove(a, i, col, mod); tag = a.lad > 0; } expect(tag).toBe(true); return; }
    const pts: P3[] = v.via ? [...v.via, v.b] : [v.a, v.b]; for (const L of [pts, [...pts].reverse()]) { const p = L[0]!; expect(ga(stalla(p[0], p[1] + 0.3, p[2]), L.slice(1), 40)).toBe(''); }
  });
  it('har för branta sidor på mansardtaken för att gå uppför', () => { for (const t of T.tak) if (t.k === 'mansard') { const a = newMove(t.x + (t.hd - 0.15) * t.n + 3.3 * t.c, t.H + 0.7, t.z + (t.hd - 0.15) * t.c - 3.3 * t.n), i = noInput(); i.mz = 1; i.yaw = Math.atan2(t.n, t.c); let max = 0; for (let n = 0; n < 60; n++) { stepMove(a, i, col, mod); max = Math.max(max, a.y); } expect(max - t.H, String(t.b!.id)).toBeLessThan(1.6); } });
});
