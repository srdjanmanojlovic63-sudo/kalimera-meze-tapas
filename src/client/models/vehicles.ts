/** Fordon: mopeden, plus det som gör en bil levande: hjul som snurrar, kaross som gungar, lampor och blåljus. Vanliga karosser finns i kaross.ts. */
import * as THREE from 'three';
import { CARS } from '../../shared/data/cars.ts';
import { clamp, lerp, smooth } from '../../shared/math.ts';
import { Rng } from '../../shared/rng.ts';
import { FL_PAINT, Geo, LAMP, reindex } from '../render/geo.ts';
import { CAST } from '../render/shadow.ts';
import { depthMaterial, glassMaterial, signMaterial, worldMaterial } from '../render/materials.ts';
import { buildWheel } from './hjul.ts';
import { buildCar, lampor, lodGeo, specOf, type Built } from './kaross.ts';
import { atl, CHROME, Decals, HP, PAINT, PLAST, PLATES, plateRect, surf, type P3, type S2 } from './plat.ts';

function buildMoped(): Built {
  const g = lodGeo(); const P = PAINT; g.m(P); // fotplatta och ram
  g.box(0.34, 0.09, 0.50, 0.03, { y: 0.24, z: -0.06 }); g.m({ c: 0x23262b, l: 'rubber' }); g.box(0.30, 0.012, 0.44, 0.005, { y: 0.33, z: -0.06 });
  g.m(P); surf(g, (a, t) => { const w = lerp(0.19, 0.155, t) * (0.9 + 0.1 * Math.sin(t * Math.PI)); return [a * w, lerp(0.28, 0.90, t), -0.34 - 0.10 * t - 0.055 * (1 - a * a)]; }, -1, 1, 10, 0, 1, 8, { c: [0, 0.5, 0.4] }); g.m(PLAST); surf(g, (a, t) => { const w = lerp(0.185, 0.15, t); return [a * w, lerp(0.28, 0.90, t), -0.325 - 0.10 * t - 0.03 * (1 - a * a)]; }, -1, 1, 6, 0, 1, 5, { c: [0, 0.5, 0.4], inw: true });
  g.m(P); surf(g, (a, t) => { const an = a * Math.PI, w = lerp(0.165, 0.12, t) * (1 + 0.08 * Math.sin(t * 3)), z = lerp(0.14, 0.80, t), h = lerp(0.23, 0.13, t), y = lerp(0.46, 0.63, t); return [Math.sin(an) * w, y + Math.cos(an) * h, z]; }, -1, 1, 18, 0, 1, 10, { c: [0, 0.5, 0.4] }); g.quad([-0.15, 0.24, 0.142], [-0.15, 0.66, 0.142], [0.15, 0.66, 0.142], [0.15, 0.24, 0.142]);
  g.m({ c: 0x1b1d20, l: 'leather', r: 0.65 }); surf(g, (a, t) => { const an = a * HP * 1.15, w = lerp(0.14, 0.125, t); return [Math.sin(an) * w, 0.655 + Math.cos(an) * 0.10 + 0.05 * smooth(0.45, 0.62, t), lerp(0.06, 0.76, t)]; }, -1, 1, 12, 0, 1, 12, { c: [0, 0.4, 0.4] }); g.sphere(0.13, 12, { y: 0.69, z: 0.755, sy: 0.75, sz: 0.4 }); g.sphere(0.13, 12, { y: 0.665, z: 0.065, sy: 0.72, sz: 0.4 });
  g.m(CHROME); g.tube([[-0.12, 0.66, 0.78], [-0.13, 0.76, 0.93], [0.13, 0.76, 0.93], [0.12, 0.66, 0.78]], 0.012, 6); g.box(0.24, 0.015, 0.22, 0.005, { y: 0.755, z: 0.84 }); g.m({ c: 0x2a2d32, r: 0.5 }); g.box(0.36, 0.28, 0.32, 0.05, { y: 0.77, z: 0.86 }); g.m({ c: 0xff1e14, e: 7, lamp: LAMP.tail }); g.box(0.16, 0.05, 0.03, 0.012, { y: 0.60, z: 0.80 });
  g.m({ c: 0x8d949b, m: true, r: 0.35 }); for (const s of [-1, 1]) g.tube([[s * 0.055, 0.28, -0.66], [s * 0.055, 0.62, -0.50]], 0.02, 6); g.tube([[0, 0.6, -0.50], [0, 0.98, -0.40]], 0.024, 6); g.m(PLAST); g.tube([[-0.32, 1.00, -0.33], [-0.16, 1.02, -0.40], [0.16, 1.02, -0.40], [0.32, 1.00, -0.33]], 0.013, 6); for (const s of [-1, 1]) { g.tube([[s * 0.24, 1.012, -0.365], [s * 0.35, 0.995, -0.315]], 0.021, 8); g.tube([[s * 0.2, 1.02, -0.38], [s * 0.27, 1.17, -0.40]], 0.006, 4); g.m({ c: 0xaebccb, m: true, r: 0.05 }); g.sphere(0.055, 10, { x: s * 0.28, y: 1.2, z: -0.40, sz: 0.25 }); g.m(PLAST); }
  g.m(P); g.sphere(0.115, 14, { y: 0.99, z: -0.44, sx: 1.15, sy: 0.9 }); g.m({ c: 0xfff1d6, e: 9, lamp: LAMP.head }); g.sphere(0.08, 12, { y: 0.985, z: -0.535, sz: 0.45 }); g.m(P); surf(g, (a, t) => { const an = lerp(-0.5, 2.0, t), r = 0.325; return [a * 0.075, 0.28 + Math.sin(an + 0.55) * r + 0.012 * (1 - a * a), -0.70 - Math.cos(an + 0.55) * r]; }, -1, 1, 4, 0, 1, 12, { c: [0, 0.28, -0.7] });
  g.m({ c: 0x3a3e44, m: true, r: 0.45 }); g.box(0.12, 0.17, 0.42, 0.04, { x: 0.10, y: 0.24, z: 0.42 }); g.m(CHROME); g.tube([[0.13, 0.30, 0.30], [0.16, 0.24, 0.52], [0.17, 0.29, 0.88]], 0.034, 8);
  const RR: S2 = (x, y) => [x, y, 0.83]; return { body: g, glass: null, decal: null, plate: [{ S: RR, q: [[-0.11, 0.44], [0.11, 0.44], [0.11, 0.52], [-0.11, 0.52]] }] };
}
// ------------------------------------------------------------------ levande bil

const cache = new Map<string, Built>(), wheels = new Map<string, { g: Geo; lv: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry] }>(), plates = new Map<string, THREE.BufferGeometry>();
/** Hjulens plats: [x, z]. */
function axles(k: string): [number, number][] { const D = CARS[k]!, z = k === 'moped' ? 0.70 : (specOf(k)?.wb ?? D.wb) / 2, x = k === 'moped' ? 0 : D.hw * 0.955 - 0.10; return D.two ? [[0, -z], [0, z * 0.86]] : [[-x, -z], [x, -z], [-x, z], [x, z]]; }
export function carGeo(k: string): Built {
  let b = cache.get(k); if (b) return b; b = k === 'moped' ? buildMoped() : buildCar(k); cache.set(k, b); const w = wheelGeo(k).g, M = new THREE.Matrix4(), near = b.body.build(), mid = reindex(near, b.body.mid); b.body.mask = 4; for (const [x, z] of axles(k)) b.body.add(w, M.makeRotationY(x < 0 ? Math.PI : 0).setPosition(x, CARS[k]!.wr, z)); b.lv = [near, mid, b.body.pick(b.body.far)]; return b;
}
/** Kopierar in en riktig bil i g med fast lack: vrak, projektbilar och annat som aldrig körs. rust 0–1, wheels = vilka hjul som sitter kvar. */
export function carInto(g: Geo, k: string, paint: number, o: { rust?: number; wheels?: number[]; glass?: boolean; seed?: number; fine?: boolean } = {}): void {
  const b = carGeo(k), B0 = b.body, R = new Rng(o.seed ?? 1), rust = o.rust ?? 0, ph = [R.range(0, 9), R.range(0, 9), R.range(0, 9)], P = [(paint >> 16) & 255, (paint >> 8) & 255, paint & 255], keep = g.rt, was = g.mask;
  const put = (src: Geo, ix: number[], M: THREE.Matrix4 | null) => {
    const T = M ? g.M.clone().multiply(M) : g.M, N = new THREE.Matrix3().getNormalMatrix(T), v = new THREE.Vector3(), n = new THREE.Vector3(), at = new Map<number, number>();
    const V = (i: number): number => {
      let q = at.get(i); if (q !== undefined) return q; const x = src.pos[i * 3]!, y = src.pos[i * 3 + 1]!, z = src.pos[i * 3 + 2]!; v.set(x, y, z).applyMatrix4(T); n.set(src.nor[i * 4]!, src.nor[i * 4 + 1]!, src.nor[i * 4 + 2]!).applyMatrix3(N).normalize(); q = g.vert(0, 0, 0, 0, 1, 0, src.uv[i * 2]!, src.uv[i * 2 + 1]!); at.set(i, q);
      g.pos[q * 3] = v.x; g.pos[q * 3 + 1] = v.y; g.pos[q * 3 + 2] = v.z; for (let j = 0; j < 3; j++) g.nor[q * 4 + j] = Math.round(n.getComponent(j) * 127); for (let j = 0; j < 4; j++) { g.col[q * 4 + j] = src.col[i * 4 + j]!; g.mat[q * 4 + j] = src.mat[i * 4 + j]!; }
      const f = src.mat[i * 4 + 3]!; if (f & 128) { g.mat[q * 4 + 1] = 0; g.mat[q * 4 + 2] = 64; } else if (f & FL_PAINT) { for (let j = 0; j < 3; j++) g.col[q * 4 + j] = Math.round((src.col[i * 4 + j]! * P[j]!) / 255); }
      if (rust > 0 && !(f & 128)) { const w = Math.sin(x * 3.1 + ph[0]! + Math.sin(z * 2.3 + ph[1]!) * 1.4) + Math.sin(z * 2.7 + y * 3.9 + ph[2]!) + (0.75 - y) * 0.9, t = clamp((w - 1.5 + rust * 2.4) * 0.8, 0, 1) * 0.9; for (const [j, c] of [[0, 112], [1, 62], [2, 38]] as const) g.col[q * 4 + j] = Math.round(g.col[q * 4 + j]! * (1 - t) + c * t); g.mat[q * 4 + 2] = Math.round(g.mat[q * 4 + 2]! * (1 - t) + 235 * t); }
      g.mat[q * 4 + 3] = f & ~(FL_PAINT | 128); return q;
    };
    for (let i = 0; i < ix.length; i += 3) g.tri(V(ix[i]!), V(ix[i + 1]!), V(ix[i + 2]!));
  };
  g.rt = was & 1; put(B0, o.fine ? B0.idx.slice(0, B0.idx.length) : B0.mid, null); if (g.lod) { g.rt = was & 6; put(B0, B0.far, null); }
  const W = wheelGeo(k).g; g.rt = was & 1; axles(k).forEach(([x, z], i) => { if (!o.wheels || o.wheels.includes(i)) put(W, W.mid, new THREE.Matrix4().makeRotationY(x < 0 ? Math.PI : 0).setPosition(x, CARS[k]!.wr, z)); });
  g.rt = keep; if (o.glass !== false && b.glass) { g.mask = was & 3; g.m({ c: 0x12191e, r: 0.06, f: 32 }); g.geom(b.glass); g.mask = was; }
}
export function wheelGeo(k: string): { g: Geo; lv: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry] } { let b = wheels.get(k); if (!b) { const g = buildWheel(k); wheels.set(k, (b = { g, lv: g.levels() })); } return b; }
export interface CarMats { body: THREE.ShaderMaterial; glass: THREE.ShaderMaterial; decal: THREE.ShaderMaterial; depth: THREE.ShaderMaterial }
let MATS: CarMats | null = null;
export function carMats(): CarMats { if (!MATS) { const glass = glassMaterial(); (glass.uniforms.uTint!.value as THREE.Vector4).set(0.13, 0.17, 0.20, 0.42); MATS = { body: worldMaterial(), glass, decal: signMaterial(atl().tex), depth: depthMaterial() }; } return MATS; }

/** Allt som syns av ett fordon. Uppdateras med hastighet, styrning och lampor. */
export class CarMesh {
  group = new THREE.Group(); inner = new THREE.Group(); wheels: THREE.Mesh[] = []; private bm: THREE.Mesh; private fine: THREE.Object3D[] = []; private lv = 0; paint = new THREE.Vector3(1, 1, 1); A = new THREE.Vector4(); B = new THREE.Vector4(); private spin = 0; private vPrev = 0; private bob = 0; private bobV = 0; private lean = 0; private leanV = 0; private t = Math.random() * 9; stretch = 0;
  constructor(public k: string, col: number, id = 0) {
    const M = carMats(), b = carGeo(k), D = CARS[k]!, bodyCol = k === 'police' || k === 'policevan' ? 0xf1f3f4 : k === 'taxi' ? 0xf2b51d : k === 'armored' ? 0x2f5d50 : col; this.paint.set(((bodyCol >> 16) & 255) / 255, ((bodyCol >> 8) & 255) / 255, (bodyCol & 255) / 255); this.group.add(this.inner);
    const hook = (m: THREE.Mesh) => { m.onBeforeRender = () => { const u = M.body.uniforms; (u.uPaint!.value as THREE.Vector3).copy(this.paint); (u.uCarA!.value as THREE.Vector4).copy(this.A); (u.uCarB!.value as THREE.Vector4).copy(this.B); M.body.uniformsNeedUpdate = true; }; m.userData.depth = M.depth; m.userData.reach = 2; return m; };
    this.inner.add((this.bm = hook(new THREE.Mesh(b.lv![0], M.body)))); const sf = new THREE.Mesh(b.lv![2], M.depth); sf.layers.mask = CAST[2] | CAST[3]; this.inner.add(sf); /* enkel skugga på håll */ if (b.glass) { const g = new THREE.Mesh(b.glass, M.glass); g.renderOrder = 6; this.inner.add(g); } if (b.decal) { const d = new THREE.Mesh(b.decal, M.decal); d.renderOrder = 4; this.inner.add(d); }
    const pk = k + (id % PLATES); let pg = plates.get(pk); if (!pg) { const d = new Decals(); for (const p of b.plate) d.on(p.S, p.q, plateRect(id % PLATES), { nx: 4, ny: 1, off: p.off ?? 0.045 }); pg = d.geom()!; plates.set(pk, pg); } const pm = new THREE.Mesh(pg, M.decal); pm.renderOrder = 4; this.inner.add(pm); this.fine.push(pm);
    const wg = wheelGeo(k).lv[0]; for (const [px, pz] of axles(k)) { const w = hook(new THREE.Mesh(wg, M.body)); w.position.set(px, D.wr, pz); w.rotation.order = 'YXZ'; w.userData.left = px < 0; this.group.add(w); this.wheels.push(w); }
  }
  /** v = fart framåt, vs = fart i sidled, steer = styrvinkel (höger +). */
  update(dt: number, s: { v: number; steer: number; yr: number; lights: boolean; brake: boolean; siren: boolean; burn?: number; taxi?: boolean; flat?: boolean; air?: boolean; on?: boolean }): void {
    this.t += dt; const D = CARS[this.k]!; this.spin -= (s.v * dt) / D.wr; const ax = clamp((s.v - this.vPrev) / Math.max(dt, 1e-3), -14, 14); this.vPrev = s.v; const ay = clamp(s.v * s.yr, -14, 14), soft = this.k === 'sport' ? 0.5 : D.h > 2 ? 1.3 : 1;
    this.bobV += ((ax * 0.0042 * soft - this.bob) * 90 - this.bobV * 11) * dt; this.bob += this.bobV * dt; this.leanV += ((ay * 0.0052 * soft - this.lean) * 80 - this.leanV * 9) * dt; this.lean += this.leanV * dt; this.bob = clamp(this.bob, -0.09, 0.09); this.lean = clamp(this.lean, -0.1, 0.1);
    if (D.two) { this.inner.rotation.set(0, 0, clamp(ay * 0.055, -0.6, 0.6)); } else { this.inner.rotation.set(this.bob, 0, -this.lean); this.inner.position.y = s.on && Math.abs(s.v) < 0.5 ? Math.sin(this.t * 55) * 0.0012 : Math.sin(this.t * 9 + this.spin) * Math.min(1, Math.abs(s.v) / 20) * 0.004; }
    for (let i = 0; i < this.wheels.length; i++) { const w = this.wheels[i]!; const l = w.userData.left as boolean, front = D.two ? i === 0 : i < 2; w.rotation.set(l ? -this.spin : this.spin, (l ? Math.PI : 0) - (front ? s.steer : 0), 0); w.position.y = D.wr - (s.flat && i % 2 === 0 ? 0.07 : 0); if (D.two) w.rotation.z = this.inner.rotation.z; }
    const [ba, bb] = this.blink(); this.A.set(s.lights ? 1 : 0.05, s.brake ? 1.5 : s.lights ? 0.45 : 0.04, s.siren ? Math.max(0.03, ba) : 0.015, s.siren ? Math.max(0.03, bb) : 0.015); this.B.set(s.v < -0.4 ? 1 : 0, s.taxi === false ? 0.05 : 1, s.burn ?? 0, s.on ? 1 : 0.02);
  }
  /** Blåljusens blink just nu: vänster och höger. Samma takt styr lampan och ljuset den kastar. */
  blink(): [number, number] { const on = (p: number) => { const q = (this.t * 2.1 + p) % 1; return q < 0.10 || (q > 0.18 && q < 0.28) ? 1 : 0; }; return [on(0), on(0.5)]; }
  /** 0 nära, 1 mellan, 2 långt bort. */
  level(l: number): void { if (l === this.lv) return; this.lv = l; this.bm.geometry = carGeo(this.k).lv![l]!; for (const w of this.wheels) { w.visible = l < 2; w.geometry = wheelGeo(this.k).lv[Math.min(1, l)]!; } for (const o of this.fine) o.visible = l < 2; }
  dispose(): void { this.group.removeFromParent(); }
}
/** Ljuspunkter i bilens koordinater (för strålkastare och blåljus). */
export function carLights(k: string): { head: P3[]; tail: P3[]; blue: P3[] } { const o = LYS.get(k); if (o) return o; const D = CARS[k]!, l = lampor(k), q = specOf(k), par = (p: P3): P3[] => [[-p[0], p[1], p[2]], p]; const r = k === 'moped' ? { head: [[0, 0.98, -0.56]] as P3[], tail: [[0, 0.62, 0.82]] as P3[], blue: [] } : { head: par(l?.head ?? [D.hw * 0.72, 1.1, -D.hl - 0.02]), tail: par(l?.tail ?? [D.hw * 0.8, 1.05, D.hl]), blue: D.cop ? par([0.35, (q?.roof ?? 1.5) + 0.12, -0.2]) : [] }; LYS.set(k, r); return r; }
const LYS = new Map<string, { head: P3[]; tail: P3[]; blue: P3[] }>();
