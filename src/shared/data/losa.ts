/** Lösa saker på gatan: det som en bil kör omkull i stället för att tvärstanna mot. Samma tabell på servern och hos spelaren. */

/** Vad saken är gjord av: styr hur det låter och vad som flisar. */
export type LosMat = 'burk' | 'stal' | 'tra' | 'plast' | 'lera' | 'mjuk';
export interface Los {
  /** Hur stor del av farten bilen tappar. Mopeder tappar sex gånger så mycket. */ m: number;
  /** Lägsta fart i meter per sekund som rubbar saken. Lätta saker ger vika även när man bara puttar. */ v: number;
  k: LosMat;
  /** Halva måtten (x, z) och höjden på saker som man annars går rakt igenom. */ t?: [number, number, number];
}
/** Lätta saker ger vika så fort bilen alls rör sig. Annars skulle en bil som står emot en soptunna aldrig komma i gång. */
const LATT = 0.04;
export const LOSA: Record<string, Los> = {
  // Lätt: far iväg och märks knappt
  cone: { m: 0.004, v: LATT, k: 'plast', t: [0.2, 0.2, 0.65] }, gnome: { m: 0.004, v: LATT, k: 'lera', t: [0.14, 0.14, 0.6] }, mower: { m: 0.015, v: LATT, k: 'burk', t: [0.28, 0.34, 0.4] },
  trashbags: { m: 0.01, v: LATT, k: 'mjuk' }, fishbox: { m: 0.012, v: LATT, k: 'plast' }, pallet: { m: 0.015, v: LATT, k: 'tra' }, buoys: { m: 0.015, v: LATT, k: 'plast' }, nethill: { m: 0.03, v: LATT, k: 'mjuk' }, lounger: { m: 0.012, v: LATT, k: 'tra' }, deckchairs: { m: 0.012, v: LATT, k: 'tra' },
  trashcan: { m: 0.02, v: LATT, k: 'burk' }, barrier: { m: 0.02, v: LATT, k: 'burk' }, grill: { m: 0.02, v: LATT, k: 'burk' }, wheelbarrow: { m: 0.02, v: LATT, k: 'burk' }, scarecrow: { m: 0.015, v: LATT, k: 'tra' }, newsbox: { m: 0.03, v: LATT, k: 'burk' }, scooters: { m: 0.03, v: LATT, k: 'burk' }, lobster: { m: 0.03, v: LATT, k: 'tra' },
  tires: { m: 0.04, v: LATT, k: 'mjuk' }, barrel: { m: 0.04, v: LATT, k: 'burk' }, crate: { m: 0.04, v: LATT, k: 'tra' }, fishstack: { m: 0.04, v: LATT, k: 'plast' }, kayaks: { m: 0.05, v: 1.5, k: 'plast' }, beehives: { m: 0.05, v: 1.5, k: 'tra' },
  // Fast i marken: kräver fart
  parkmeter: { m: 0.035, v: 3, k: 'stal' }, vagvisare: { m: 0.04, v: 3, k: 'stal' }, ortsskylt: { m: 0.05, v: 3, k: 'stal' }, postbox: { m: 0.045, v: 2, k: 'burk' }, mailboxes: { m: 0.05, v: 2.5, k: 'tra' }, milkstand: { m: 0.05, v: 2, k: 'tra' }, picket: { m: 0.05, v: 2, k: 'tra' }, infoboard: { m: 0.06, v: 3, k: 'tra' }, roundpole: { m: 0.07, v: 2, k: 'tra' },
  // Tungt: går att köra omkull, men det känns
  bikerack: { m: 0.07, v: 3, k: 'stal' }, bikerow: { m: 0.09, v: 3, k: 'stal' }, hydrant: { m: 0.1, v: 5, k: 'stal' }, planter: { m: 0.1, v: 2.5, k: 'tra' }, hay: { m: 0.12, v: 1.5, k: 'mjuk' }, cabledrum: { m: 0.13, v: 2, k: 'tra' },
};
/** Så stor del av farten är kvar efter smällen. */
export const losBroms = (m: number, two?: boolean): number => 1 - Math.min(0.6, m * (two ? 6 : 1));
