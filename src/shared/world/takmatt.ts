/** Mått på trapporna upp till taken. Ligger för sig så att både krockarna, modellerna och kartan kan använda dem. */
/** Första avsatsen, höjden per våning, hela längden och djupet ut från väggen. */
export const AVSATS = 3.9, VANING = 3.15, TRAPP_L = 6.2, TRAPP_D = 1.92;
/** Höjden på varje avsats i en trappa som är h hög. Den sista är taket. */
export function avsatser(h: number): number[] { const ut: number[] = []; for (let y = AVSATS; y < h - 0.8; y += VANING) ut.push(y); ut.push(h); return ut; }

/** En lina att åka på. Vajern går från a till b (alltid neråt) och hänger ner mitt på. u = riktningen, L = längden sedd uppifrån. */
export interface Lina { id: number; ax: number; ay: number; az: number; bx: number; by: number; bz: number; L: number; ux: number; uz: number; hang: number }
export const linY = (l: Lina, s: number): number => { const t = Math.min(1, Math.max(0, s / l.L)); return l.ay + (l.by - l.ay) * t - Math.sin(t * Math.PI) * l.hang; };
/** Man hänger så här långt under vajern (fötterna), kliver på så här långt från första stolpen och av så här långt från den sista. */
export const LIN_FOT = 2.36, LIN_PA = 0.95, LIN_AV = 1.15;
/** Handtagets höjd över fötterna. Trissan rullar på vajern ovanför och remmen binder ihop dem. */
export const LIN_GREPP = 2.03;
