/** Ateljéns arbetstråd: syr figurer, målar sömnadsark och räknar fram ljud vid sidan av spelet, så att bilden aldrig stannar upp. */
import { recept } from '../audio/synth.ts';
import { Bygge } from './bygg.ts';
import { buffertar } from './cg.ts';
import { sewPixels } from './sew.ts';
import type { Best, Svar } from './atelje.ts';

const T = self as unknown as { onmessage: ((e: { data: Best }) => void) | null; postMessage(m: unknown, t?: Transferable[]): void; fonts?: FontFaceSet };
/** De senaste figurerna sparas en stund, ifall de ska ha på sig något mer. */
const spar = new Map<number, Bygge>(), PLATS = 6; let klar: Promise<unknown> = Promise.resolve();
async function gor(m: Best): Promise<void> {
  if (m.t === 'typsnitt') { klar = Promise.all(m.F.map(async ([n, w, d]) => { try { const f = new FontFace(n, d as unknown as BufferSource, { weight: w }); await f.load(); T.fonts?.add(f); } catch (e) { console.warn('typsnitt', n, e); } })); return; }
  if (m.t === 'ark') { const { data, S, n } = sewPixels(m.k), d = data as Uint8Array<ArrayBuffer>; T.postMessage({ nr: m.nr, ark: { data: d, S, n } }, [d.buffer]); return; }
  if (m.t === 'ljud') { const l = m.k.map((k) => [k, recept(k)!(m.sr).d as Float32Array<ArrayBuffer>] as const); T.postMessage({ nr: m.nr, ljud: l }, l.map(([, d]) => d.buffer)); return; }
  await klar; let B = spar.get(m.fig); if (!B) { B = new Bygge(m.L, m.o); for (const k of m.har) B.part(k); /* samma ordning som förut ger samma plats i bilden */ }
  const main = m.ny ? B.slapp() : undefined, delar = m.delar.map((k) => [k, B.part(k)] as const), mask = m.mask ? B.intryckt() : undefined, bild = await createImageBitmap(B.at.cv, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
  spar.delete(m.fig); if (m.spara) { spar.set(m.fig, B); if (spar.size > PLATS) spar.delete(spar.keys().next().value!); }
  const v: Svar = { main, delar: delar as unknown as Svar['delar'], mask, bild }; T.postMessage({ nr: m.nr, fig: v }, [...(main ? buffertar(main) : []), ...delar.flatMap(([, f]) => buffertar(f)), ...(mask ? [mask[1].buffer] : []), bild]);
}
T.onmessage = (e) => { const m = e.data; gor(m).catch((er) => { if ('nr' in m) T.postMessage({ nr: m.nr, fel: String((er as Error)?.stack ?? er) }); }); };
