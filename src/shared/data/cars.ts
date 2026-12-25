/** Fordonsdata: mått, köregenskaper, platser och bagage. */
export interface CarDef { n: string; hw: number; hl: number; h: number; wb: number; top: number; acc: number; grip: number; hp: number; seats: [number, number, number][]; trunk: number; wr: number; ram: number; cop?: boolean; two?: boolean }
const FR: [number, number, number][] = [[-0.37, 0.34, -0.12], [0.37, 0.34, -0.12]], RE: [number, number, number][] = [[-0.38, 0.38, 0.78], [0.38, 0.38, 0.78]], LO: [number, number, number][] = [[-0.38, 0.17, 0.12], [0.38, 0.17, 0.12]];
const C = (n: string, hw: number, hl: number, h: number, top: number, acc: number, grip: number, hp: number, seats: [number, number, number][], trunk: number, o: Partial<CarDef> = {}): CarDef => ({ n, hw, hl, h, wb: hl * 1.18, top, acc, grip, hp, seats, trunk, wr: 0.33, ram: 1, ...o });
/** Sätena anges som x (höger +), höjd och z (bakåt +) från bilens mitt vid marken. */
export const CARS: Record<string, CarDef> = {
  hatch: C('Halvkombi', 0.86, 1.98, 1.46, 29, 6.2, 15, 420, [...FR, ...RE], 12), sedan: C('Sedan', 0.9, 2.34, 1.42, 33, 7, 15, 480, [...FR, ...RE], 18), taxi: C('Taxi', 0.9, 2.34, 1.42, 33, 7, 15, 480, [...FR, ...RE], 18), wagon: C('Kombi', 0.91, 2.42, 1.5, 32, 6.8, 15, 520, [...FR, ...RE], 24),
  sport: C('Sportbil', 0.94, 2.2, 1.2, 46, 12, 19, 400, LO, 6), van: C('Skåpbil', 0.98, 2.55, 2.15, 27, 5, 13, 700, [[-0.42, 0.85, -1.15], [0.42, 0.85, -1.15], [-0.45, 0.7, 0.4], [0.45, 0.7, 0.4]], 36, { wr: 0.35 }), pickup: C('Pickup', 0.96, 2.62, 1.82, 31, 7.2, 14, 720, [[-0.4, 0.7, -0.35], [0.4, 0.7, -0.35], [-0.5, 1.1, 1.5], [0.5, 1.1, 1.5]], 24, { wr: 0.4 }),
  epa: C('EPA-traktor', 0.88, 2.28, 1.5, 18, 5.5, 12, 640, [...FR, [-0.4, 0.95, 1.35], [0.4, 0.95, 1.35]], 18), moped: C('Moped', 0.34, 0.95, 1.1, 21, 7.5, 13, 160, [[0, 0.72, 0.1], [0, 0.78, 0.55]], 3, { two: true, wr: 0.28 }),
  police: C('Polisbil', 0.92, 2.42, 1.5, 40, 9.2, 18, 750, [...FR, ...RE], 24, { cop: true }), policevan: C('Piket', 1, 2.6, 2.35, 33, 7, 15, 1100, [[-0.45, 0.85, -1.2], [0.45, 0.85, -1.2], [-0.5, 0.75, 0.3], [0.5, 0.75, 0.3]], 48, { cop: true, wr: 0.36 }),
  armored: C('Värdetransport', 1.12, 3.05, 2.75, 22, 4, 12, 2600, [[-0.48, 1.06, -1.22], [0.48, 1.06, -1.22]], 0, { wr: 0.42 }),
};
/** Lackfärger. En bil bär numret, inte själva färgen. */
export const CAR_COLS = [0x2b2f36, 0xc9ccd0, 0xb3262e, 0x24508c, 0xeee6d2, 0x5d7a52, 0xd9772b, 0x6d4590, 0x2a9088, 0xe6bb35, 0x7fb2d6, 0x6e1f33, 0x9fd0b4, 0x8b5a3a];
/** Färger som passar biltypen: sportbilar är granna, skåpbilar ljusa och EPA-traktorer rostiga. */
const PASSAR: Record<string, readonly number[]> = { sport: [2, 6, 7, 8, 9, 0], van: [1, 4, 4, 3, 10, 6], pickup: [2, 5, 13, 3, 1, 10], epa: [2, 13, 10, 12, 6], moped: [2, 8, 9, 12, 3] };
export function carCol(k: string, r: { int(a: number, b: number): number }): number { const p = PASSAR[k]; return p ? p[r.int(0, p.length - 1)]! : r.int(0, CAR_COLS.length - 1); }
