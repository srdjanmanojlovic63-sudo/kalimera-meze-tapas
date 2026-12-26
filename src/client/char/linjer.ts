/** Huvudbonadernas nederkanter: grader runt huvudet (0 fram, + åt vänster) till grader upp. */
import { lerp, sat } from '../../shared/math.ts';

export const tab = (T: [number, number][]) => (a: number): number => { a = Math.abs(((a + 540) % 360) - 180); let i = 0; while (i < T.length - 2 && T[i + 1]![0] < a) i++; const [a0, p0] = T[i]!, [a1, p1] = T[i + 1]!; const t = sat((a - a0) / (a1 - a0)); return lerp(p0, p1, t * t * (3 - 2 * t)); };
/** Mössans nederkant: grader runt → grader upp. */
export const HL = tab([[0, 21], [40, 18], [70, 7], [95, 0], [130, -12], [180, -18]]);
export const CAPL = tab([[0, 20], [45, 17], [80, 11], [110, 6], [150, 0], [180, -2]]), BANDL = tab([[0, 23], [50, 18], [90, 6], [140, -8], [180, -14]]), BATL = tab([[0, 27], [60, 20], [90, 14], [140, 8], [180, 8]]), SKARML = tab([[0, 19], [60, 15], [100, 7], [180, -4]]), HJALML = tab([[0, 22], [48, 18], [66, 2], [84, -20], [118, -22], [140, -14], [180, -16]]);
/** Baskerns läderkant. */
export const BASKL = tab([[0, 25], [45, 19], [90, 11], [140, 4], [180, 1]]);
