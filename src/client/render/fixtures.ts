/** Dörrar, portar och glasrutor – allt som rör sig eller går sönder i de fasta husen. */
import * as THREE from 'three';
import type { DoorDef, MapData } from '../../shared/world/types.ts';
import { Geo, shade } from './geo.ts';

/** Dörrblad med gångjärn i origo, bredd längs +x, höjd +y, framsida +z. */
export function doorGeometry(d: Pick<DoorDef, 'w' | 'h' | 'look' | 'lock'>, tint = 0x8a4a34): THREE.BufferGeometry {
  const g = new Geo(), w = d.w, h = d.h, T = 0.06;
  const frame = (c: number, t = T) => { g.m({ c, l: 'metal', r: 0.5 }); g.box(0.1, h, t, 0.008, { x: 0.05 }); g.box(0.1, h, t, 0.008, { x: w - 0.05 }); g.box(w - 0.2, 0.1, t, 0.008, { x: w / 2, y: h - 0.1 }); g.box(w - 0.2, 0.16, t, 0.008, { x: w / 2 }); };
  const handle = (z = 1) => { g.m({ c: 0xc8ced2, l: 'metal', m: true, r: 0.25 }); for (const s of [1, -1]) { g.box(0.13, 0.025, 0.025, 0.008, { x: w - 0.15, y: 1.02, z: s * (T / 2 + 0.045) * z }); g.cyl(0.025, 0.025, 0.05, 8, { x: w - 0.1, y: 1.03, z: s * T * 0.5 * z, rx: s > 0 ? Math.PI / 2 : -Math.PI / 2 }); } };
  switch (d.look) {
    case 'glass': frame(d.lock === 'police' ? 0x2456b8 : 0x33393d); g.m({ c: 0xb8e0e8, l: 'mesh', r: 0.1 }); handle(1.3); g.m({ c: 0xc8ced2, l: 'metal', m: true, r: 0.3 }); for (const s of [1, -1]) g.cyl(0.018, 0.018, 0.7, 7, { x: w - 0.17, y: 0.75, z: s * 0.075 }); break;
    case 'steel': { const c = d.lock === 'police' ? 0x39536e : 0x5d676c; g.m({ c, l: 'metal', r: 0.5 }); g.box(w, h, T, 0.01, { x: w / 2 }); g.m({ c: shade(c, 0.82), l: 'metal', r: 0.45 }); for (const s of [1, -1]) for (const y of [0.15, h * 0.55]) g.box(w - 0.24, h * 0.36, 0.012, 0.005, { x: w / 2, y, z: s * (T / 2 + 0.004) }); if (d.lock === 'police' || d.lock === 'cell') { g.m({ c: 0x14181b, r: 0.1 }); for (const s of [1, -1]) g.box(0.3, 0.16, 0.01, 0, { x: w / 2, y: 1.55, z: s * (T / 2 + 0.012) }); } g.m({ c: 0x23282b, l: 'metal' }); for (const y of [0.25, h - 0.35]) g.box(0.06, 0.14, 0.1, 0.01, { x: 0.02, y }); handle(); break; }
    case 'vault': { g.m({ c: 0x8c979d, l: 'metal', m: true, r: 0.32 }); g.box(w, h, 0.34, 0.03, { x: w / 2 }); g.m({ c: 0xa9b3b8, l: 'metal', m: true, r: 0.28 }); g.push().t(w / 2, h * 0.52, 0.17).rx(Math.PI / 2); g.cyl(0.62, 0.58, 0.07, 28); g.pop(); g.m({ c: 0xc9a24a, l: 'metal', m: true, r: 0.25 }); g.push().t(w / 2, h * 0.52, 0.3).rx(Math.PI / 2); g.tube(Array.from({ length: 18 }, (_, i) => [Math.cos((i / 18) * 6.283) * 0.3, 0, Math.sin((i / 18) * 6.283) * 0.3]), 0.025, 6, true); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.tube([[0, 0, 0], [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]], 0.02, 5); } g.cyl(0.06, 0.05, 0.1, 12, { y: -0.03 }); g.pop(); g.m({ c: 0x6b757b, l: 'metal', m: true, r: 0.35 }); for (let i = 0; i < 5; i++) { g.cyl(0.05, 0.05, 0.12, 10, { x: w - 0.03, y: 0.35 + i * ((h - 0.7) / 4), rz: -Math.PI / 2 }); } g.m({ c: 0x23282b, r: 0.4 }); g.box(0.2, 0.28, 0.05, 0.01, { x: w - 0.28, y: 1.25, z: 0.19 }); g.m({ c: 0xff4030, e: 3 }); g.box(0.14, 0.06, 0.01, 0, { x: w - 0.28, y: 1.43, z: 0.216 }); break; }
    case 'bars': { g.m({ c: 0x7d888e, l: 'metal', r: 0.4 }); for (let x = 0.03; x <= w; x += 0.115) g.cyl(0.018, 0.018, h, 7, { x }); for (const y of [0, h * 0.42, h * 0.52, h - 0.06]) g.box(w, 0.06, 0.04, 0.005, { x: w / 2, y }); g.box(0.16, 0.2, 0.09, 0.01, { x: w - 0.1, y: h * 0.42 + 0.02 }); break; }
    case 'garage': { const n = Math.round(h / 0.42); /* tät skiva bakom lamellerna, annars lyser solen igenom skarvarna */ g.m({ c: shade(tint, 0.5), l: 'metal', r: 0.7 }); g.box(w, h, 0.03, 0, { x: w / 2 }); for (let i = 0; i < n; i++) { g.m({ c: i % 4 === 3 ? shade(tint, 0.8) : tint, l: 'corr', r: 0.55 }); g.box(w, h / n - 0.015, 0.07, 0.012, { x: w / 2, y: (i * h) / n }); } g.m({ c: 0x14181b, r: 0.1 }); for (let i = 0; i < 3; i++) for (const s of [1, -1]) g.box(w * 0.2, 0.22, 0.01, 0, { x: w * (0.22 + i * 0.28), y: h * 0.62, z: s * 0.04 }); g.m({ c: 0x23282b, l: 'rubber' }); g.box(w, 0.05, 0.09, 0, { x: w / 2 }); break; }
    default: { g.m({ c: tint, l: 'grain', r: 0.6 }); g.box(w, h, T, 0.01, { x: w / 2 }); g.m({ c: shade(tint, 0.8), l: 'grain', r: 0.6 }); for (const s of [1, -1]) { for (const [y, hh] of [[0.14, 0.78], [1.18, h - 1.36]] as const) for (const x of [w * 0.29, w * 0.71]) g.box(w * 0.32, hh, 0.014, 0.006, { x, y, z: s * (T / 2 + 0.003) }); } handle(); }
  }
  return g.build();
}
/** Glasdelen av en glasdörr. */
export function doorGlass(d: Pick<DoorDef, 'w' | 'h'>): THREE.BufferGeometry { const g = new THREE.PlaneGeometry(d.w - 0.2, d.h - 0.26); g.translate(d.w / 2, d.h / 2 + 0.03, 0); return g; }

export interface DoorView { group: THREE.Group; def: DoorDef; open: number; target: number }

export class Fixtures {
  doors: DoorView[] = []; panes: THREE.Mesh[] = []; group = new THREE.Group();
  constructor(m: MapData, mat: { world: THREE.Material; glass: THREE.Material; depth: THREE.Material }) {
    const cache = new Map<string, THREE.BufferGeometry>();
    for (const d of m.doors) {
      const tint = d.look === 'garage' ? (d.lock === 'police' ? 0x2456b8 : 0x8b5a3c) : [0x8a4a34, 0x3f5f4a, 0x7a5a3c, 0x46586a][d.id % 4]!; const key = [d.w, d.h, d.look, d.lock, tint].join(); let g = cache.get(key); if (!g) cache.set(key, (g = doorGeometry(d, tint)));
      const me = new THREE.Mesh(g, mat.world); me.userData.depth = mat.depth; const gr = new THREE.Group(); const hinge = new THREE.Group(); hinge.position.x = -d.w / 2; hinge.add(me); if (d.look === 'glass') { const gl = new THREE.Mesh(doorGlass(d), mat.glass); gl.renderOrder = 10; hinge.add(gl); } gr.add(hinge); gr.position.set(d.x, d.y, d.z); gr.rotation.y = d.yaw; this.group.add(gr); this.doors.push({ group: gr, def: d, open: 0, target: 0 });
    }
    for (const p of m.panes) { const g = new THREE.PlaneGeometry(p.hw * 2, p.y1 - p.y0); const me = new THREE.Mesh(g, mat.glass); me.position.set(p.x, (p.y0 + p.y1) / 2, p.z); me.rotation.y = p.yaw; me.renderOrder = 10; this.group.add(me); this.panes.push(me); }
  }
  /** t = 0 stängd … ±1 öppen */
  pose(i: number, t: number): void { const v = this.doors[i]; if (!v) return; const h = v.group.children[0]!; if (v.def.look === 'garage') { h.position.y = t * (v.def.h - 0.25); h.scale.y = 1 - Math.abs(t) * 0.86; } else h.rotation.y = -t * (v.def.look === 'vault' ? 1.9 : 1.75); v.open = t; }
}
