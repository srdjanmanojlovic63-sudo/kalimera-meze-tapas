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
  armored: C('Värdetransport', 1.12, 3.05, 2.75, 22, 4, 12, 2600, [[-0.5, 1.1, -1.7], [0.5, 1.1, -1.7]], 0, { wr: 0.42 }),
};
export const CAR_COLS = [0x2b2f36, 0xc9ccd0, 0x8a1f26, 0x1f3b63, 0xe8e4d8, 0x4c5a4a, 0xb8742c, 0x5a3b6e, 0x2f7a7a, 0xd8b23a];
