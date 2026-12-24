/** Båten, tåget och planet som hämtar varorna. Samma mått på servern och hos spelaren. */
import { boxShape, F_SOLID, type CollisionWorld, type Shape } from '../world/collide.ts';
import { groundHeight, WATER_Y } from '../world/map.ts';
import type { ExtractPoint, MapData } from '../world/types.ts';

export const OWN_TRANSPORT = 1_400_000;
export interface TPos { x: number; y: number; z: number; yaw: number }
export const RUNWAY = -0.4 - Math.PI / 2;
/** Platsen där transporten står medan den lastas. Fronten pekar längs (sin yaw, cos yaw). */
export function transportSpot(m: MapData, q: ExtractPoint): TPos {
  if (q.kind === 'boat') return { x: q.x + 4.6, y: WATER_Y, z: q.z - 1.5, yaw: 0 };
  if (q.kind === 'train') return { x: q.x, y: 3.4, z: -268, yaw: Math.PI / 2 };
  const x = q.x + Math.sin(RUNWAY) * 5.5, z = q.z + Math.cos(RUNWAY) * 5.5; return { x, y: groundHeight(m, x, z) + 0.02, z, yaw: RUNWAY };
}
export function transportShapes(m: MapData, q: ExtractPoint): Shape[] {
  const p = transportSpot(m, q), s = Math.sin(p.yaw), c = Math.cos(p.yaw), own = OWN_TRANSPORT + q.id; const at = (lz: number, y0: number, y1: number, hx: number, hz: number) => boxShape(p.x + s * lz, p.z + c * lz, p.y + y0, p.y + y1, hx, hz, p.yaw, F_SOLID, 'metal', own);
  if (q.kind === 'boat') return [at(-0.6, -0.4, 0.34, 1.3, 3.9)];
  if (q.kind === 'train') return [at(21, 0, 3.9, 1.45, 6), at(7, 0.3, 3.77, 1.48, 5.5), at(-6.5, 0.3, 3.77, 1.48, 5.5), at(-20, 0.3, 4, 1.3, 5.5)];
  return [at(-0.4, 0.4, 2.3, 0.7, 3.2), at(0.5, 2.48, 2.7, 5.2, 0.75)];
}
export class Transports {
  private on = new Map<number, Shape[]>();
  constructor(private m: MapData, private col: CollisionWorld) {}
  /** Ställer dit eller tar bort transporten ur kollisionsvärlden. */
  set(i: number, here: boolean): void { const o = this.on.get(i); if (here && !o) this.on.set(i, transportShapes(this.m, this.m.extracts[i]!).map((s) => this.col.add(s))); else if (!here && o) { for (const s of o) this.col.remove(s); this.on.delete(i); } }
}
