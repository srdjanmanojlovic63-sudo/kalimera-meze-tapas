/** Små hjälpare för text som både servern och skärmen använder. */
/** NORRHAMNS SPARBANK → Norrhamns Sparbank. Namn som redan har små bokstäver lämnas i fred. */
export const nice = (s: string): string => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s|&\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(It)\b/g, 'IT') : s);
/** Sekunder som minuter och sekunder: 95 → 1:35. */
export const minut = (t: number): string => { const s = Math.max(0, Math.ceil(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
