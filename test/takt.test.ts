import { describe, expect, it } from 'vitest';
import { Takt } from '../src/client/render/takt.ts';

/** Spelar upp `sek` sekunder på en låtsasdator. ms(k, t) = hur lång tid en bild tar vid skalan k. */
function kor(ms: (k: number, t: number) => number, sek: number, k = 1): { k: number; snitt: number; byten: number; tid: number } {
  const T = new Takt(); let t = 0, byten = 0, s = 0, n = 0; while (t < sek) { const d = ms(k, t) / 1000, q = T.steg(d, k); if (q !== k) byten++; k = q; t += d; if (t > sek * 0.7) { s += d * 1000; n++; } } return { k, snitt: s / n, byten, tid: t };
}
/** 60 Hz-skärm: bilden väntar på nästa skärmuppdatering. */
const hz60 = (ms: number) => Math.ceil(ms / 16.67) * 16.67;

describe('skärpan följer datorn', () => {
  it('sänks tills ett svagt grafikkort hinner med', () => { const r = kor((k) => 11 + 17 * k * k, 60); expect(r.k).toBeLessThan(0.9); expect(r.k).toBeGreaterThan(0.6); expect(r.snitt).toBeLessThan(23); });
  it('går upp till full skärpa igen efter ett hack på en 60 Hz-skärm', () => { const r = kor((_, t) => (t < 2 ? 60 : 16.67), 60); expect(r.k).toBe(1); });
  it('lämnar skärpan i fred när det inte är grafikkortet som bromsar', () => { const r = kor(() => 33.3, 40); expect(r.k).toBe(1); });
  it('ligger kvar lågt på en dator som knappt orkar', () => { const r = kor((k) => 60 + 700 * k * k, 60); expect(r.k).toBeLessThan(0.7); });
  it('pendlar inte när full skärpa precis inte går', () => { const r = kor((k) => hz60(6 + 11.5 * k * k), 300); expect(r.snitt).toBeLessThan(18.5); expect(r.byten).toBeLessThan(30); });
  it('rör ingenting på en snabb dator', () => { const r = kor(() => 6.9, 30); expect(r.k).toBe(1); expect(r.byten).toBe(0); });
});
