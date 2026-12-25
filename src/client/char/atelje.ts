/** Ateljén: beställer figurer, sömnadsark och ljud från arbetstrådar. Går det inte att starta någon tråd syr sidan figurerna själv. */
import type { Look } from '../../shared/data/look.ts';
import source from 'worker:atelje';
import { FONTS } from '../fonts.ts';
import type { FigOpt, Part } from './bygg.ts';
import type { Falt } from './cg.ts';

/** Det sidan skickar. ny = hela figuren ska skickas, har = delar som redan finns, delar = nya som ska sys, spara = håll figuren varm för fler delar. */
export type Best = { t: 'typsnitt'; F: typeof FONTS } | { t: 'ark'; nr: number; k: number } | { t: 'ljud'; nr: number; sr: number; k: string[] } | { t: 'fig'; nr: number; fig: number; ny: boolean; L: Look; o: FigOpt; har: Part[]; delar: Part[]; mask: boolean; spara: boolean };
export interface Svar { /** kroppen, bara första gången */ main?: Falt; delar: [Part, Falt][]; mask?: [number, Float32Array<ArrayBuffer>]; bild: ImageBitmap }
export interface Ark { data: Uint8Array<ArrayBuffer>; S: number; n: number }
interface Retur { nr: number; fig?: Svar; ark?: Ark; ljud?: [string, Float32Array<ArrayBuffer>][]; fel?: string }

class Trad {
  w: Worker; kvar = new Map<number, [(r: Retur) => void, (e: Error) => void]>();
  constructor(url: string, private dog: (t: Trad) => void) {
    this.w = new Worker(url); this.w.onmessage = (e) => { const r = e.data as Retur, q = this.kvar.get(r.nr); if (!q) return; this.kvar.delete(r.nr); if (r.fel) q[1](new Error(r.fel)); else q[0](r); };
    this.w.onerror = (e) => { console.error('ateljé', e.message, e.lineno); this.dog(this); for (const q of this.kvar.values()) q[1](new Error('Ateljén stannade')); this.kvar.clear(); this.w.terminate(); };
  }
  be(m: Best & { nr: number }): Promise<Retur> { return new Promise((ok, nej) => { this.kvar.set(m.nr, [ok, nej]); this.w.postMessage(m); }); }
}

class Atelje {
  private T: Trad[] = []; private nr = 0; private fig = 0; private hos = new WeakMap<object, [Trad, number]>(); private vilar: (() => void)[] = [];
  /** Startar trådarna. n = hur många. */
  start(n = Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 2) - 2))): void {
    if (this.T.length || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return;
    try { const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' })); for (let i = 0; i < n; i++) { const t = new Trad(url, (q) => { this.T = this.T.filter((x) => x !== q); }); t.w.postMessage({ t: 'typsnitt', F: FONTS } satisfies Best); this.T.push(t); } } catch (e) { console.warn('ateljén kunde inte starta', e); }
  }
  /** Finns det någon som syr i bakgrunden? */
  get pa(): boolean { return this.T.length > 0; }
  /** Så många beställningar är det lagom att ha ute samtidigt. */
  get plats(): number { return this.T.length * 2; }
  get ute(): number { let n = 0; for (const t of this.T) n += t.kvar.size; return n; }
  /** Väntar tills allt som är beställt är klart. */
  vila(): Promise<void> { return this.ute ? new Promise((ok) => { this.vilar.push(ok); }) : Promise.resolve(); }
  private async be(t: Trad, m: Best & { nr: number }): Promise<Retur> { try { return await t.be(m); } finally { if (!this.ute && this.vilar.length) { const v = this.vilar; this.vilar = []; setTimeout(() => { for (const f of v) f(); }, 0); } } }
  private ledig(): Trad | undefined { let b: Trad | undefined; for (const t of this.T) if (!b || t.kvar.size < b.kvar.size) b = t; return b; }
  /** En ny figur med de delar som ska synas från början. agare = den som senare kan be om fler delar, spara = det är troligt att den gör det. */
  async ny(agare: object, L: Look, o: FigOpt, delar: Part[], mask: boolean, spara = false): Promise<Svar> { const t = this.ledig(); if (!t) throw new Error('Ingen ateljé'); const fig = ++this.fig; this.hos.set(agare, [t, fig]); const r = await this.be(t, { t: 'fig', nr: ++this.nr, fig, ny: true, L, o, har: [], delar, mask, spara }); return r.fig!; }
  /** Fler delar till en figur som redan finns. */
  async mer(agare: object, L: Look, o: FigOpt, har: Part[], delar: Part[], mask: boolean): Promise<Svar> { let [t, fig] = this.hos.get(agare)!; if (!this.T.includes(t)) { const q = this.ledig(); if (!q) throw new Error('Ingen ateljé'); t = q; this.hos.set(agare, [t, fig]); } const r = await this.be(t, { t: 'fig', nr: ++this.nr, fig, ny: false, L, o, har, delar, mask, spara: true }); return r.fig!; }
  /** Räknar fram ljud med samplingstakten sr. */
  async ljud(sr: number, k: string[]): Promise<[string, Float32Array<ArrayBuffer>][] | null> { const t = this.ledig(); if (!t) return null; try { return (await this.be(t, { t: 'ljud', nr: ++this.nr, sr, k })).ljud!; } catch (e) { console.error(e); return null; } }
  /** Sömnadsarken i upplösning k. */
  async ark(k: number): Promise<Ark | null> { const t = this.ledig(); if (!t) return null; try { return (await this.be(t, { t: 'ark', nr: ++this.nr, k })).ark!; } catch (e) { console.error(e); return null; } }
}
export const atelje = new Atelje();
