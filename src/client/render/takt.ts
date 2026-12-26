/** Skärpan följer datorn. Den sänks när bilderna tar för lång tid och provas uppåt igen när det har flutit en stund. Blir det segt direkt efter ett försök dröjer nästa längre.
 *  Hjälper det inte att sänka (då är det inte grafikkortet som bromsar) får bilden tillbaka sin skärpa. */
const LAGST = 0.55;
export class Takt {
  private ft = 16; private med = 16; private bra = 0; private prov = 0; private vila = 4; private f0 = 0; private k0 = 1; private botten = 0; private las = 0; private lasT = 40;
  /** @returns skalan för nästa bild */
  steg(dt: number, k: number): number {
    const ms = Math.min(dt, 0.1) * 1000; this.ft += (ms - this.ft) * 0.04; this.med += (ms - this.med) * 0.06; this.las -= dt; this.bra = this.ft < 18.4 ? this.bra + dt : 0;
    if (this.prov > 0 && (this.prov -= dt) <= 0) this.vila = Math.max(4, this.vila * 0.5);
    if (this.f0) { this.f0 = this.bra > 3 ? 0 : k > LAGST ? Math.max(this.f0, this.med) : this.f0; if (this.f0 && k <= LAGST && (this.botten += dt) > 1.5) { const s = this.med > this.f0 * 0.92 && this.med < 92; /* över en tiondel går det inte att mäta */ this.f0 = this.botten = 0; if (s) { this.las = this.lasT; this.lasT = Math.min(300, this.lasT * 2); this.bra = this.prov = 0; this.ft = 17; return this.k0; } } }
    if (this.ft > 22 && k > LAGST && this.las <= 0) { if (!this.f0) { this.f0 = this.med; this.k0 = k; this.botten = 0; } if (this.prov > 0) { this.vila = Math.min(150, this.vila * 3); this.prov = 0; } this.ft = 17; this.bra = 0; return Math.max(LAGST, k - 0.06); }
    if (k < 1 && this.bra > (this.ft < 12.5 ? 0.6 : this.vila)) { this.bra = 0; this.prov = 6; return Math.min(1, k + 0.05); }
    return k;
  }
}
