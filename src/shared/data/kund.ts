/** Säljluckan: vad kunderna vill ha och vad de betalar. Används av servern och av fönstret på skärmen. */
import { ITEMS } from './items.ts';

/** Varorna som får ligga i luckan, och hur många en kund brukar vilja ha. */
export const LUCKA_VAROR: Record<string, [number, number]> = { pack: [1, 3], weed: [2, 5], moon: [1, 1] };
/** De fem första platserna är varor. Den sista är kassan. */
export const LUCKA_PLATS = [0, 1, 2, 3, 4], KASSA = 5;
/** Vad en kund betalar per styck. Med gott rykte (0 till 1) blir det mer än i de flesta byar. Hembränt är dyrt för en ensam kund, så det går för lite mindre. */
export const luckPris = (k: string, rykte: number): number => Math.round((ITEMS[k]?.v ?? 0) * (k === 'moon' ? 0.85 : 1) * (1 + 0.25 * rykte));
/** Hur det går för luckan just nu. Servern skickar numret, skärmen visar texten. */
export const LUCKA_LAGE: [string, 'good' | 'bad' | ''][] = [['Stängd', ''], ['Slutsåld. Fyll på.', 'bad'], ['Öppen, väntar på kunder', 'good'], ['Kunder på väg', 'good'], ['Kunderna är rädda för polisen', 'bad'], ['Ingen väg fram till luckan', 'bad'], ['Ingen vågar komma under en razzia', 'bad']];
export const L_STANGD = 0, L_SLUT = 1, L_OPPEN = 2, L_KUNDER = 3, L_POLIS = 4, L_VAG = 5, L_RAZZIA = 6;
/** Ordet för hur känd luckan är. */
export const ryktet = (r: number): string => (r < 0.08 ? 'Okänd' : r < 0.25 ? 'Några känner till den' : r < 0.5 ? 'Det pratas om den' : r < 0.8 ? 'Väl känd' : 'Alla vet vart man går');
