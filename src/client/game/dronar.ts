/** Drönarna i luften: kropp, propellrar, kamera, sökljus och lyktor. Ritar också de varma fläckarna i värmebilden. */
import * as THREE from 'three';
import { clamp, damp, dirFrom } from '../../shared/math.ts';
import { CARS } from '../../shared/data/cars.ts';
import { CF, DF } from '../../shared/net/proto.ts';
import { WATER_Y } from '../../shared/world/map.ts';
import { dronDel, LED, NAV, PROP_R } from '../models/dronare.ts';
import { DROP, GLOW, type FX } from '../render/fx.ts';
import { G, type Uniforms } from '../render/glsl.ts';
import type { DynLight, Gfx } from '../render/gfx.ts';
import type { RDron, Sync } from './sync.ts';

interface Vy { d: RDron; g: THREE.Group; prop: THREE.Mesh[]; skiva: THREE.Mesh[]; kam: THREE.Mesh; lampa: THREE.Mesh; varv: number; lx: number; lz: number; t: number; blink: number; vind: number; ux: number; uz: number; /** så långt sökljuset når */ mal: number }
const D = { x: 0, y: 0, z: 0 }, V = new THREE.Vector3(), MAX = 64, R_LAMP = 62;
/** Snurrande blad flyter ihop till en tunn skiva. */
const skivMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSky: (G as Uniforms).uSky!, uSunCol: (G as Uniforms).uSunCol!, uK: { value: 1 } }, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vQ; uniform vec3 uSky,uSunCol; uniform float uK; void main(){ float r=length(vQ)/${PROP_R.toFixed(3)}; if(r>1.) discard; float a=.10+.13*smoothstep(.80,.95,r)*smoothstep(1.,.97,r)+.08*smoothstep(.45,.1,r); vec3 c=mix(vec3(.05),vec3(.8,.62,.10),smoothstep(.84,.90,r)); gl_FragColor=vec4(c*(uSky*.7+uSunCol*.22+.02),a*uK); }` });
/** Varma saker ritas som mjuka fläckar i ett starkt rött som bara värmebilden förstår. */
const hetMat = (genom: boolean) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !genom, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aP; attribute vec2 aS; varying vec2 vQ; varying float vS; void main(){ vQ=position.xy; vS=aS.x; vec4 v=viewMatrix*vec4(aP.xyz,1.); float l=length(v.xyz); v.xyz*=1.-min(aS.y,l*.8)/max(l,.01); v.xy+=position.xy*aP.w*(1.-min(aS.y,l*.8)/max(l,.01)); gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 vQ; varying float vS; void main(){ float r=dot(vQ,vQ); if(r>1.) discard; gl_FragColor=vec4(330.*vS*max(exp(-r*3.4)-.034,0.),0.,0.,1.); }' });
class Flackar {
  m: THREE.Mesh; private P = new Float32Array(MAX * 4); private S = new Float32Array(MAX * 2); private n = 0; private ge = new THREE.InstancedBufferGeometry();
  constructor(genom: boolean) { const g = this.ge; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(this.P, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(this.S, 2)); g.instanceCount = 0; this.m = new THREE.Mesh(g, hetMat(genom)); this.m.frustumCulled = false; this.m.renderOrder = 80; this.m.visible = false; }
  borja(): void { this.n = 0; }
  /** r = radie, s = hur varmt (0–1), fram = så många meter mot kameran den flyttas för att inte gömmas i sig själv. */
  lagg(x: number, y: number, z: number, r: number, s: number, fram = 0): void { if (this.n >= MAX) return; const i = this.n++; this.P.set([x, y, z, r], i * 4); this.S.set([s, fram], i * 2); }
  klar(): void { this.ge.instanceCount = this.n; this.m.visible = this.n > 0; this.ge.attributes.aP!.needsUpdate = true; this.ge.attributes.aS!.needsUpdate = true; }
  dispose(): void { this.ge.dispose(); (this.m.material as THREE.Material).dispose(); this.m.removeFromParent(); }
}

export class Dronar {
  list = new Map<number, Vy>(); private skiv = skivMat(); private skivG = new THREE.CircleGeometry(PROP_R, 28).rotateX(-Math.PI / 2); private inne = new Flackar(true); private ute = new Flackar(false); private eldar: [number, number, number][]; private t = 0; private egen = 0;
  constructor(private g: Gfx, private s: Sync, private fx: FX) { g.scene.add(this.inne.m, this.ute.m); this.eldar = s.m.props.filter((p) => p.t === 'campfire' || p.t === 'barrelfire').map((p) => [p.x, p.y + (p.t === 'campfire' ? 0.3 : 1), p.z]); }
  ny(d: RDron): void {
    const M = this.g.world.mat, pol = d.team === 2, g = new THREE.Group(); g.rotation.order = 'YXZ'; const me = (k: 'kropp' | 'prop' | 'kam' | 'lampa') => { const m = new THREE.Mesh(dronDel(k, pol), M.world); if (k !== 'lampa') m.userData.depth = M.depth; return m; }; g.add(me('kropp')); const kam = me('kam'), lampa = me('lampa'); kam.position.set(...LED); g.add(kam, lampa);
    const prop = NAV.map(([x, y, z]) => { const p = me('prop'); p.position.set(x, y, z); g.add(p); return p; }), skiva = NAV.map(([x, y, z]) => { const p = new THREE.Mesh(this.skivG, this.skiv); p.position.set(x, y + 0.004, z); p.renderOrder = 22; g.add(p); return p; }); this.g.scene.add(g); this.list.set(d.id, { d, g, prop, skiva, kam, lampa, varv: 1, lx: 0, lz: 0, t: d.id * 0.37, blink: 0, vind: 0, ux: 0, uz: 0, mal: 0 });
  }
  bort(id: number): void { const v = this.list.get(id); if (v) { v.g.removeFromParent(); this.list.delete(id); } }
  /** egen = den man flyger själv: då sitter man i den och ser inte skrovet. */
  update(dt: number, egen: number): void {
    this.t += dt; this.egen = egen; const cp = this.g.cam.position;
    for (const v of this.list.values()) {
      const d = v.d, mark = (d.fl & DF.mark) !== 0, fall = (d.fl & DF.faller) !== 0; v.t += dt; const L = Math.hypot(d.x - cp.x, d.y - cp.y, d.z - cp.z); v.g.visible = d.id !== egen && L < 260; v.varv = damp(v.varv, mark ? 0 : fall ? 0.25 : 1, mark ? 1.6 : 3, dt); v.g.position.set(d.x, d.y, d.z);
      /* den lutar dit den ska: framåt i fart, bakåt när den bromsar */ const ax = dt > 0 ? (d.vx - v.ux) / dt : 0, az = dt > 0 ? (d.vz - v.uz) / dt : 0; v.ux = d.vx; v.uz = d.vz; const c = Math.cos(d.yaw), s = Math.sin(d.yaw), tx = d.vx * 0.036 + clamp(ax, -20, 20) * 0.012, tz = d.vz * 0.036 + clamp(az, -20, 20) * 0.012, fram = -tx * s - tz * c, sida = tx * c - tz * s; v.lx = damp(v.lx, mark ? 0 : clamp(-fram, -0.5, 0.5), 7, dt); v.lz = damp(v.lz, mark ? 0 : clamp(-sida, -0.5, 0.5), 7, dt);
      if (fall) v.g.rotation.set(Math.sin(v.t * 7) * 1.1, d.yaw + v.t * 9, Math.cos(v.t * 5.3) * 0.9); else v.g.rotation.set(v.lx + (mark ? 0 : Math.sin(v.t * 2.3) * 0.012), d.yaw, v.lz + (mark ? 0 : Math.cos(v.t * 1.9) * 0.012)); v.kam.rotation.x = clamp(d.pitch - v.lx, -1.6, 0.7); v.lampa.visible = (d.fl & DF.lamp) !== 0;
      const nara = L < 75; for (const [i, p] of v.prop.entries()) { p.visible = nara; p.rotation.y += (i === 0 || i === 3 ? 1 : -1) * v.varv * 41 * dt; v.skiva[i]!.visible = nara && v.varv > 0.4; } if (mark || L > 220) continue;
      if (fall) { if (Math.random() < dt * 40) this.fx.puff(d.x, d.y, d.z, [0.12, 0.12, 0.12], 0.7, 1, 0.5, 0.6, 0.4, 1.3); if (Math.random() < dt * 12) this.fx.sparks(d.x, d.y, d.z, 4, 4); continue; }
      /* blinkande lyktor: polisens syns lång väg i mörker */ const n = Math.floor(v.t / 0.16) % 8; if (n !== v.blink) { v.blink = n; if (d.id !== egen && (n === 0 || n === 2 || n === 4)) { const pol = d.team === 2, rod = n === 4 || !pol; if (pol || n === 4) this.fx.p(GLOW, d.x, d.y - 0.1, d.z, d.vx, d.vy, d.vz, 0.13, (pol ? 0.34 : 0.16) + L * 0.004, 0.1, rod ? [7, 0.5, 0.3] : [0.7, 2.4, 10], 0.95, { em: 1, fin: 0.01, dr: 0 }); } }
      /* draget från propellrarna rör upp damm och vatten */ if (L < 60 && (v.vind -= dt) <= 0) { v.vind = 0.07; const G0 = this.s.col.ground(d.x, d.z, 0.3, d.y, 0).y, y = Math.max(G0, WATER_Y), h = d.y - y; if (h < 3.2) { const k = 1 - h / 3.4, a = Math.random() * 6.283, r = 0.35 + Math.random() * 0.7, X = d.x + Math.cos(a) * r, Z = d.z + Math.sin(a) * r; if (G0 < WATER_Y) this.fx.p(DROP, X, y + 0.04, Z, Math.cos(a) * 2 * k, 0.9 * k, Math.sin(a) * 2 * k, 0.35, 0.02, 0.01, [0.7, 0.8, 0.85], 0.5 * k, { g: 7 }); else this.fx.puff(X, y + 0.08, Z, [0.5, 0.47, 0.42], 0.5, 1, 0.16 * k, 0.25, 1.6 * k, 0.8); } }
    }
  }
  /** Sätter ut det varma. på = värmebilden visas. */
  varme(pa: boolean): void {
    const A = this.inne, B = this.ute; A.borja(); B.borja(); if (pa) { const p = this.g.cam.position; for (const h of this.s.heta) { A.lagg(h[0]!, h[1]!, h[2]!, 1.5, h[3]! * (0.92 + 0.08 * Math.sin(this.t * 3 + h[0]!))); }
      for (const c of this.s.cars.values()) if (c.info && c.fl & (CF.engine | CF.burn)) { const q = CARS[c.info.k]!, f = c.fl & CF.burn ? 0 : q.hl * 0.62; B.lagg(c.x - Math.sin(c.yaw) * f, c.y + q.h * 0.5, c.z - Math.cos(c.yaw) * f, c.fl & CF.burn ? 3 : 1.25, 0.85, q.hl * 0.62); }
      for (const f of this.s.fires) if (f[1] === 0) B.lagg(f[2], f[3] + 0.4, f[4], 2.2, 1, 0.6); for (const e of this.eldar) if (Math.abs(e[0] - p.x) < 140 && Math.abs(e[2] - p.z) < 140) B.lagg(e[0], e[1], e[2], 0.8, 1, 0.5); for (const a of this.s.actors.values()) if (a.info.kind === 'elk') B.lagg(a.x, a.y + 1.35, a.z, 1.3, a.st ? 0.4 : 0.9, 0.8); } A.klar(); B.klar();
  }
  /** Sökljuset, och skenet från lyktorna. */
  lights(out: DynLight[]): void { for (const v of this.list.values()) { const d = v.d; if (d.fl & DF.lamp) { const e = d.id === this.egen, c = this.g.cam; if (e) { c.getWorldDirection(V); D.x = V.x; D.y = V.y; D.z = V.z; } else dirFrom(d.yaw, d.pitch, D); const x = e ? c.position.x : d.x, y = e ? c.position.y : d.y - 0.06, z = e ? c.position.z : d.z; /* lampan ställer in sig efter avståndet: lika ljus fläck på marken var den än hänger */ const h = this.s.col.raycast(x, y, z, D.x, D.y, D.z, 60, 2), l = h ? h.t : 60; v.mal = v.mal ? v.mal + (l - v.mal) * 0.12 : l; const q = 1 - (v.mal * v.mal) / (R_LAMP * R_LAMP), k = clamp((1.15 * (1 + 0.18 * v.mal * v.mal)) / Math.max(0.3, q * q), 2.5, 130); out.push({ x: x + D.x * 0.3, y: y + D.y * 0.3, z: z + D.z * 0.3, r: R_LAMP, c: [k * 1.04, k, k * 0.9], dir: [D.x, D.y, D.z], cos: 0.945, dis: e ? 0.12 : 0.5, pri: e ? 4 : 2.5 }); } else v.mal = 0; if (v.blink === 0 && d.team === 2 && !(d.fl & (DF.mark | DF.faller)) && d.id !== this.egen) out.push({ x: d.x, y: d.y - 0.3, z: d.z, r: 7, c: [0.2, 0.7, 3], pri: 0.4 }); } }
  /** Träffar strålen en drönare? Avståndet dit, annars −1. */
  stral(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number { let b = -1; for (const v of this.list.values()) { const d = v.d, X = d.x - ox, Y = d.y - oy, Z = d.z - oz, t = X * dx + Y * dy + Z * dz; if (d.id === this.egen || t < 0.3 || t > max) continue; const q = X * X + Y * Y + Z * Z - t * t; if (q < 0.1 && (b < 0 || t < b)) b = t; } return b; }
  dispose(): void { for (const id of [...this.list.keys()]) this.bort(id); this.inne.dispose(); this.ute.dispose(); this.skiv.dispose(); this.skivG.dispose(); }
}
