/** Lampor i spelarnas hus: ljuset stannar vid väggar, golv och stängda dörrar men går ut genom fönster och öppna dörrar. */
import { describe, expect, it } from 'vitest';
import { LampSkugga } from '../src/client/render/lampskugga.ts';
import { LS_N } from '../src/client/render/glsl.ts';
import { boxShape, F_SIGHT, type Shape } from '../src/shared/world/collide.ts';

const R = 12, LAMPA = [0, 2.4, 0] as const; interface Inre { L: { id: number; mal: Uint8Array; nu: Float32Array; r: number }[] }
/** Rummet: 6 × 6 m med tak på 2,8 m, ett fönster åt öster (y 0,9–2) och en dörr åt söder. */
const rum = (dorr: boolean): Shape[] => { const b = (x: number, z: number, y0: number, y1: number, hx: number, hz: number) => boxShape(x, z, y0, y1, hx, hz, 0, F_SIGHT, 'wood', 1); return [b(0, 0, -0.2, 0, 3, 3), b(0, 0, 2.8, 3, 3, 3), b(-3, 0, 0, 2.8, 0.1, 3), b(0, -3, 0, 2.8, 3, 0.1), b(3, 0, 0, 0.9, 0.1, 3), b(3, 0, 2, 2.8, 0.1, 3), b(3, -1.8, 0.9, 2, 0.1, 1.2), b(3, 1.8, 0.9, 2, 0.1, 1.2), b(-1.8, 3, 0, 2.8, 1.2, 0.1), b(1.8, 3, 0, 2.8, 1.2, 0.1), b(0, 3, 2.2, 2.8, 0.6, 0.1), ...(dorr ? [b(0, 3, 0, 2.2, 0.6, 0.05)] : [])]; };
const lampa = (former: () => Shape[]): LampSkugga => { const S = new LampSkugga(); S.former = former; S.col = { rayShape: () => -1 } as never; return S; };
const kor = (S: LampSkugga, n = 40, ned = true, p: readonly [number, number, number] = LAMPA): number => { let i = -2; for (let k = 0; k < n; k++) { i = S.lager(1, p[0], p[1], p[2], R, ned); S.steg(1 / 30); } return i; };
/** Avståndet i en riktning, läst på samma sätt som bildens beräkning gör. */
const langd = (S: LampSkugga, mot: readonly [number, number, number], fran: readonly [number, number, number] = LAMPA): number => { const q = (S as unknown as Inre).L[0]!, x = mot[0] - fran[0], y = mot[1] - fran[1], z = mot[2] - fran[2], s = Math.abs(x) + Math.abs(y) + Math.abs(z); let u = x / s, v = z / s; if (y > 0) { const a = (1 - Math.abs(v)) * (u < 0 ? -1 : 1), b = (1 - Math.abs(u)) * (v < 0 ? -1 : 1); u = a; v = b; } const i = Math.min(LS_N - 1, Math.floor((u * 0.5 + 0.5) * LS_N)), j = Math.min(LS_N - 1, Math.floor((v * 0.5 + 0.5) * LS_N)); return (q.nu[j * LS_N + i]! / 255) * q.r; };
const avst = (a: readonly number[], b: readonly number[] = LAMPA): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

describe('lampljus i hus', () => {
  it('stannar vid golv och väggar', () => {
    const S = lampa(() => rum(true)); expect(kor(S)).toBe(0); for (const p of [[0.5, 0, 0.4], [-2, 0, 1.5], [-2.9, 1.2, 0.3], [0.7, 1, -2.9], [0, 1.1, 2.95]] as [number, number, number][]) expect(Math.abs(langd(S, p) - avst(p))).toBeLessThan(0.25);
  });
  it('går ut genom fönstret men inte genom bröstningen under det', () => {
    const S = lampa(() => rum(true)); kor(S); expect(langd(S, [3, 1.5, 0])).toBeCloseTo(R, 1); expect(langd(S, [3, 0.5, 0])).toBeLessThan(4.2);
  });
  it('rinner ut mjukt när dörren öppnas och försvinner när den stängs', () => {
    let stangd = true; const S = lampa(() => rum(stangd)); kor(S); const p = [0, 1, 3] as const, fore = langd(S, p); expect(fore).toBeLessThan(3.6); stangd = false; S.andrat(0, 3); const v: number[] = []; for (let k = 0; k < 40; k++) { kor(S, 1); v.push(langd(S, p)); } for (let k = 1; k < v.length; k++) expect(v[k]!).toBeGreaterThanOrEqual(v[k - 1]! - 1e-6); expect(v.some((q) => q > fore + 0.5 && q < R - 0.5)).toBe(true); expect(v.at(-1)!).toBeGreaterThan(R - 0.3); stangd = true; S.andrat(0, 3); kor(S); expect(Math.abs(langd(S, p) - fore)).toBeLessThan(0.1);
  });
  it('en lampa på utsidan räknas som utomhus, en i rummet gör det inte', () => {
    const S = lampa(() => rum(true)); expect(S.ute(kor(S))).toBe(false); const U = lampa(() => rum(true)); expect(U.ute(kor(U, 40, false, [3.45, 1.8, 0]))).toBe(true);
  });
  it('fler lampor än det finns plats för: de som syns får platserna', () => {
    const S = lampa(() => rum(true)); const fraga = (a: number, b: number) => { const o: number[] = []; for (let i = a; i < b; i++) o.push(S.lager(100 + i, i * 0.01, 2.4, 0, R, true)); return o; }; for (let k = 0; k < 80; k++) { fraga(0, 14); S.steg(1 / 30); } expect(new Set(fraga(0, 14)).size).toBe(14); for (let k = 0; k < 80; k++) { fraga(14, 28); S.steg(1 / 30); } const n = fraga(14, 28); expect(Math.min(...n)).toBeGreaterThanOrEqual(0); expect(new Set(n).size).toBe(14);
  });
});
