/** Dörrar, portar och glasrutor – allt som rör sig eller går sönder i de fasta husen. */
import * as THREE from 'three';
import type { DoorDef, MapData } from '../../shared/world/types.ts';
import { Geo, shade } from './geo.ts';

const HP = Math.PI / 2, TAU = Math.PI * 2;
/** Valvdörren: trappat stålblad med rund låsplatta, ratt och gångjärn utåt (+z) och låskolvar runt om på insidan. */
function valvdorr(g: Geo, w: number, h: number): void {
  const krom = (c: number, r = 0.3) => g.m({ c, l: 'metal', m: true, r }), stal = (c: number, r = 0.4) => g.m({ c, l: 'metal', r }), massing = (c = 0xc99b45, r = 0.26) => g.m({ c, l: 'metal', m: true, r }), cx = w / 2, cy = h * 0.52, R = Math.min(w, h * 0.86) / 2 - 0.13;
  /* bladet i tre steg, det innersta minst så att det går in i karmen */
  stal(0x6d7a83); g.box(w - 0.03, h - 0.02, 0.1, 0.025, { x: cx, y: 0.01, z: 0.09 }); krom(0x9aa6ad, 0.34); g.box(w - 0.13, h - 0.12, 0.12, 0.02, { x: cx, y: 0.06, z: -0.02 }); stal(0x59666f); g.box(w - 0.3, h - 0.28, 0.1, 0.02, { x: cx, y: 0.14, z: -0.12 });
  /* utsidan: ram, låsplatta med bultring */
  stal(0x84919a, 0.36); for (const y of [0.09, h - 0.21]) g.box(w - 0.24, 0.12, 0.03, 0.01, { x: cx, y, z: 0.15 }); for (const x of [0.16, w - 0.16]) g.box(0.12, h - 0.4, 0.03, 0.01, { x, y: 0.2, z: 0.15 });
  g.push().t(cx, cy, 0.14).rx(HP); krom(0x8b979e, 0.32); g.lathe([[R, 0], [R, 0.045], [R - 0.03, 0.07], [R - 0.17, 0.07], [R - 0.2, 0.045], [0.001, 0.045]], 44, { hard: true }); krom(0xc9d2d6, 0.24); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.cyl(0.036, 0.03, 0.028, 6, { x: Math.cos(a) * (R - 0.1), y: 0.07, z: Math.sin(a) * (R - 0.1), flat: true }); }
  massing(); g.tube(Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * TAU) * (R - 0.24), 0.05, Math.sin((i / 40) * TAU) * (R - 0.24)]), 0.014, 6, true); krom(0xaeb9bf, 0.28); g.lathe([[R * 0.52, 0.045], [R * 0.52, 0.085], [R * 0.49, 0.1], [0.001, 0.1]], 32, { hard: true });
  /* ratten */ const r = R * 0.43; massing(0xd2a24a, 0.22); g.push().t(0, 0.21, 0); g.tube(Array.from({ length: 28 }, (_, i) => [Math.cos((i / 28) * TAU) * r, 0, Math.sin((i / 28) * TAU) * r]), 0.024, 8, true); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26, c = Math.cos(a), s = Math.sin(a); g.tube([[c * 0.05, -0.01, s * 0.05], [c * r, 0, s * r]], 0.017, 6); g.tube([[c * r, 0, s * r], [c * (r + 0.1), 0, s * (r + 0.1)]], 0.02, 7); g.sphere(0.028, 8, { x: c * (r + 0.115), z: s * (r + 0.115) }); } g.pop(); krom(0xd5dcdf, 0.2); g.cyl(0.075, 0.06, 0.16, 16, { y: 0.09 }); massing(); g.sphere(0.05, 12, { y: 0.255 }); g.pop();
  /* kodlås */ g.m({ c: 0x1b2024, r: 0.4 }); g.box(0.2, 0.3, 0.05, 0.012, { x: w - 0.17, y: cy + R * 0.42, z: 0.18 }); g.m({ c: 0xff4030, e: 3 }); g.box(0.14, 0.05, 0.006, 0, { x: w - 0.17, y: cy + R * 0.42 + 0.22, z: 0.207 }); for (let i = 0; i < 9; i++) { g.m({ c: 0xcdd5d9, r: 0.4 }); g.box(0.034, 0.034, 0.008, 0, { x: w - 0.217 + (i % 3) * 0.047, y: cy + R * 0.42 + 0.045 + Math.floor(i / 3) * 0.05, z: 0.207 }); }
  /* gångjärn */ for (const y of [h * 0.13, h * 0.7]) { stal(0x4a565e, 0.42); g.box(0.62, 0.2, 0.05, 0.015, { x: 0.32, y: y + 0.1, z: 0.175 }); krom(0xa3afb6, 0.28); g.cyl(0.085, 0.085, 0.4, 16, { x: -0.01, y, z: 0.13 }); massing(); for (const k of [0, 0.4]) g.cyl(0.05, 0.05, 0.03, 12, { x: -0.01, y: y + k - (k ? 0 : 0.03), z: 0.13 }); for (const x of [0.2, 0.36, 0.52]) g.cyl(0.02, 0.016, 0.014, 6, { x, y: y + 0.2, z: 0.2, rx: HP, flat: true }); }
  /* låskolvar i framkanten */ for (let i = 0; i < 6; i++) { krom(0xdde3e6, 0.18); g.cyl(0.05, 0.046, 0.14, 14, { x: w - 0.06, y: h * 0.1 + (i * h * 0.8) / 5, z: -0.02, rz: -HP }); } 
  /* insidan: mekanik i mässing och krom */ g.push().t(cx, cy, -0.172).rx(-HP); krom(0x9aa6ad, 0.3); g.lathe([[R * 0.95, 0], [R * 0.95, 0.02], [0.001, 0.02]], 36, { hard: true }); massing(); g.lathe([[R * 0.3, 0.02], [R * 0.3, 0.07], [R * 0.24, 0.085], [0.001, 0.085]], 24, { hard: true }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39, c = Math.cos(a), s = Math.sin(a); krom(0xd5dcdf, 0.2); g.tube([[c * R * 0.26, 0.05, s * R * 0.26], [c * R * 0.92, 0.05, s * R * 0.92]], 0.026, 8); massing(0xb98a3c, 0.32); g.push().t(c * R * 0.66, 0.02, s * R * 0.66).ry(-a); g.box(0.1, 0.07, 0.12, 0.012); g.pop(); } krom(0xc9d2d6); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.cyl(0.016, 0.013, 0.014, 6, { x: Math.cos(a) * R * 0.2, y: 0.085, z: Math.sin(a) * R * 0.2, flat: true }); } g.pop();
}
/** Dörrblad med gångjärn i origo, bredd längs +x, höjd +y, framsida +z. */
export function doorGeometry(d: Pick<DoorDef, 'w' | 'h' | 'look' | 'lock'>, tint = 0x8a4a34): THREE.BufferGeometry {
  const g = new Geo(), w = d.w, h = d.h, T = 0.06;
  const frame = (c: number, t = T) => { g.m({ c, l: 'metal', r: 0.5 }); g.box(0.1, h, t, 0.008, { x: 0.05 }); g.box(0.1, h, t, 0.008, { x: w - 0.05 }); g.box(w - 0.2, 0.1, t, 0.008, { x: w / 2, y: h - 0.1 }); g.box(w - 0.2, 0.16, t, 0.008, { x: w / 2 }); };
  const handle = (z = 1) => { g.m({ c: 0xc8ced2, l: 'metal', m: true, r: 0.25 }); for (const s of [1, -1]) { g.box(0.13, 0.025, 0.025, 0.008, { x: w - 0.15, y: 1.02, z: s * (T / 2 + 0.045) * z }); g.cyl(0.025, 0.025, 0.05, 8, { x: w - 0.1, y: 1.03, z: s * T * 0.5 * z, rx: s > 0 ? Math.PI / 2 : -Math.PI / 2 }); } };
  switch (d.look) {
    case 'glass': frame(d.lock === 'police' ? 0x2456b8 : 0x33393d); g.m({ c: 0xb8e0e8, l: 'mesh', r: 0.1 }); handle(1.3); g.m({ c: 0xc8ced2, l: 'metal', m: true, r: 0.3 }); for (const s of [1, -1]) g.cyl(0.018, 0.018, 0.7, 7, { x: w - 0.17, y: 0.75, z: s * 0.075 }); break;
    case 'steel': { const c = d.lock === 'police' ? 0x39536e : 0x5d676c; g.m({ c, l: 'metal', r: 0.5 }); g.box(w, h, T, 0.01, { x: w / 2 }); g.m({ c: shade(c, 0.82), l: 'metal', r: 0.45 }); for (const s of [1, -1]) for (const y of [0.15, h * 0.55]) g.box(w - 0.24, h * 0.36, 0.012, 0.005, { x: w / 2, y, z: s * (T / 2 + 0.004) }); if (d.lock === 'police' || d.lock === 'cell') { g.m({ c: 0x14181b, r: 0.1 }); for (const s of [1, -1]) g.box(0.3, 0.16, 0.01, 0, { x: w / 2, y: 1.55, z: s * (T / 2 + 0.012) }); } g.m({ c: 0x23282b, l: 'metal' }); for (const y of [0.25, h - 0.35]) g.box(0.06, 0.14, 0.1, 0.01, { x: 0.02, y }); handle(); break; }
    case 'vault': valvdorr(g, w, h); break;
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
