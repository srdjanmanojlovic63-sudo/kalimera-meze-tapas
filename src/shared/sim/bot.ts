import { noInput, type Input } from './move.ts';
import type { Actor } from './types.ts';
import type { World } from './world.ts';
export function stepBot(w: World, a: Actor, dt: number): Input { void w; void dt; const i = noInput(); i.yaw = a.yaw; i.ay = a.yaw; return i; }
