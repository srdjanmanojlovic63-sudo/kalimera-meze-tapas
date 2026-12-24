/** Utvecklingsvy: renderar stillbilder av världen för granskning. */
import * as THREE from 'three';
import { getMap, groundHeight } from '../../shared/world/map.ts';
import { Gfx, type Quality, type DynLight } from '../render/gfx.ts';
import { loadFonts } from '../fonts.ts';

interface Shot { p: [number, number, number]; t: [number, number, number]; hour?: number; rain?: number; wet?: number; cloud?: number; fov?: number; w?: number; h?: number; n?: number; lights?: DynLight[]; time?: number; g?: number }
async function main(): Promise<void> {
  const q = new URLSearchParams(location.search); const cv = document.createElement('canvas'); document.body.appendChild(cv); await loadFonts();
  const t0 = performance.now(); const m = getMap(); const g = new Gfx(cv, m, (q.get('q') as Quality) ?? 'high'); g.dynamic = false; const log: string[] = []; await g.build((t, p) => { log.push(`${Math.round(performance.now() - t0)} ms ${t} ${p}`); });
  const w = window as unknown as Record<string, unknown>; w.gfx = g; w.THREE = THREE; w.log = log;
  w.shot = (s: Shot): string => { g.resize(s.w ?? 1280, s.h ?? 720, 1); g.cam.fov = s.fov ?? 62; g.cam.updateProjectionMatrix(); const gy = (x: number, z: number) => (s.g ? groundHeight(m, x, z) : 0); g.cam.position.set(s.p[0], s.p[1] + gy(s.p[0], s.p[2]), s.p[2]); g.cam.up.set(0, 1, 0); g.cam.lookAt(s.t[0], s.t[1] + gy(s.t[0], s.t[2]), s.t[2]); g.hour = s.hour ?? 13; g.rain = s.rain ?? 0; g.wet = s.wet ?? s.rain ?? 0; g.cloud = s.cloud ?? 0.3; g.lights = s.lights ?? []; if (s.time !== undefined) g.time = s.time; for (let i = 0; i < (s.n ?? 2); i++) g.render(0.033); return cv.toDataURL('image/jpeg', 0.93); };
  w.ready = true;
}
main().catch((e) => { (window as unknown as Record<string, unknown>).fail = String(e?.stack ?? e); console.error(e); });
