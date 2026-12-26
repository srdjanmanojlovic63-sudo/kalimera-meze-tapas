/** Fordon: mopeden, plus det som gör en bil levande: hjul som snurrar, kaross som gungar, lampor och blåljus. Vanliga karosser finns i kaross.ts. */
import * as THREE from 'three';
import { CARS } from '../../shared/data/cars.ts';
import { clamp } from '../../shared/math.ts';
import { Rng } from '../../shared/rng.ts';
import { FL_PAINT, Geo, reindex } from '../render/geo.ts';
import { CAST } from '../render/shadow.ts';
import { depthMaterial, glassMaterial, signMaterial, worldMaterial } from '../render/materials.ts';
import { buildWheel } from './hjul.ts';
import { buildCar, lampor, lodGeo, specOf, type Built } from './kaross.ts';
import { buildMoped, STYR } from './moped.ts';
import { atl, Decals, PLATES, plateRect, type P3 } from './plat.ts';

// ------------------------------------------------------------------ levande bil

const cache = new Map<string, Built>(), wheels = new Map<string, { g: Geo; lv: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry] }>(), plates = new Map<string, THREE.BufferGeometry>();
/** Hjulens plats: [x, z]. */
export function axles(k: string): [number, number][] { const D = CARS[k]!, z = k === 'moped' ? 0.70 : (specOf(k)?.wb ?? D.wb) / 2, x = k === 'moped' ? 0 : D.hw * 0.955 - 0.10; return D.two ? [[0, -z], [0, z * 0.86]] : [[-x, -z], [x, -z], [-x, z], [x, z]]; }
export function carGeo(k: string): Built {
  let b = cache.get(k); if (b) return b; b = k === 'moped' ? buildMoped() : buildCar(k); cache.set(k, b); if (b.styr) { const n = b.styr.build(); b.slv = [n, reindex(n, b.styr.mid)]; } const w = wheelGeo(k).g, M = new THREE.Matrix4(), near = b.body.build(), mid = reindex(near, b.body.mid); b.body.mask = 4; for (const [x, z] of axles(k)) b.body.add(w, M.makeRotationY(x < 0 ? Math.PI : 0).setPosition(x, CARS[k]!.wr, z)); b.lv = [near, mid, b.body.pick(b.body.far)]; return b;
}
/** Kopierar in en riktig bil i g med fast lack: vrak, projektbilar och annat som aldrig körs. rust 0–1, wheels = vilka hjul som sitter kvar. */
export function carInto(g: Geo, k: string, paint: number, o: { rust?: number; wheels?: number[]; glass?: boolean; seed?: number; fine?: boolean; /** egen lack per punkt: [färg, råhet 0–255] */ lack?: (x: number, y: number, z: number) => [number, number] } = {}): void {
  const b = carGeo(k), B0 = b.body, R = new Rng(o.seed ?? 1), rust = o.rust ?? 0, ph = [R.range(0, 9), R.range(0, 9), R.range(0, 9)], P = [(paint >> 16) & 255, (paint >> 8) & 255, paint & 255], keep = g.rt, was = g.mask;
  const put = (src: Geo, ix: number[], M: THREE.Matrix4 | null) => {
    const T = M ? g.M.clone().multiply(M) : g.M, N = new THREE.Matrix3().getNormalMatrix(T), v = new THREE.Vector3(), n = new THREE.Vector3(), at = new Map<number, number>();
    const V = (i: number): number => {
      let q = at.get(i); if (q !== undefined) return q; const x = src.pos[i * 3]!, y = src.pos[i * 3 + 1]!, z = src.pos[i * 3 + 2]!; v.set(x, y, z).applyMatrix4(T); n.set(src.nor[i * 4]!, src.nor[i * 4 + 1]!, src.nor[i * 4 + 2]!).applyMatrix3(N).normalize(); q = g.vert(0, 0, 0, 0, 1, 0, src.uv[i * 2]!, src.uv[i * 2 + 1]!); at.set(i, q);
      g.pos[q * 3] = v.x; g.pos[q * 3 + 1] = v.y; g.pos[q * 3 + 2] = v.z; for (let j = 0; j < 3; j++) g.nor[q * 4 + j] = Math.round(n.getComponent(j) * 127); for (let j = 0; j < 4; j++) { g.col[q * 4 + j] = src.col[i * 4 + j]!; g.mat[q * 4 + j] = src.mat[i * 4 + j]!; }
      const f = src.mat[i * 4 + 3]!; if (f & 128) { g.mat[q * 4 + 1] = 0; g.mat[q * 4 + 2] = 64; } else if (f & FL_PAINT) { const L = o.lack?.(x, y, z); for (let j = 0; j < 3; j++) g.col[q * 4 + j] = Math.round((src.col[i * 4 + j]! * (L ? (L[0] >> (16 - j * 8)) & 255 : P[j]!)) / 255); if (L) g.mat[q * 4 + 2] = L[1]; }
      if (rust > 0 && !(f & 128)) { const w = Math.sin(x * 3.1 + ph[0]! + Math.sin(z * 2.3 + ph[1]!) * 1.4) + Math.sin(z * 2.7 + y * 3.9 + ph[2]!) + (0.75 - y) * 0.9, t = clamp((w - 1.5 + rust * 2.4) * 0.8, 0, 1) * 0.9; for (const [j, c] of [[0, 112], [1, 62], [2, 38]] as const) g.col[q * 4 + j] = Math.round(g.col[q * 4 + j]! * (1 - t) + c * t); g.mat[q * 4 + 2] = Math.round(g.mat[q * 4 + 2]! * (1 - t) + 235 * t); }
      g.mat[q * 4 + 3] = f & ~(FL_PAINT | 128); return q;
    };
    for (let i = 0; i < ix.length; i += 3) g.tri(V(ix[i]!), V(ix[i + 1]!), V(ix[i + 2]!));
  };
  g.rt = was & 1; put(B0, o.fine ? B0.idx.slice(0, B0.idx.length) : B0.mid, null); if (b.styr) put(b.styr, o.fine ? b.styr.idx.slice(0, b.styr.idx.length) : b.styr.mid, null); if (g.lod) { g.rt = was & 6; put(B0, B0.far, null); }
  const W = wheelGeo(k).g; g.rt = was & 1; axles(k).forEach(([x, z], i) => { if (!o.wheels || o.wheels.includes(i)) put(W, W.mid, new THREE.Matrix4().makeRotationY(x < 0 ? Math.PI : 0).setPosition(x, CARS[k]!.wr, z)); });
  g.rt = keep; if (o.glass !== false && b.glass) { g.mask = was & 3; g.m({ c: 0x12191e, r: 0.06, f: 32 }); g.geom(b.glass); g.mask = was; }
}
export function wheelGeo(k: string): { g: Geo; lv: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry] } { let b = wheels.get(k); if (!b) { const g = buildWheel(k); wheels.set(k, (b = { g, lv: g.levels() })); } return b; }
export interface CarMats { body: THREE.ShaderMaterial; glass: THREE.ShaderMaterial; decal: THREE.ShaderMaterial; depth: THREE.ShaderMaterial }
let MATS: CarMats | null = null;
export function carMats(): CarMats { if (!MATS) { const glass = glassMaterial(); (glass.uniforms.uTint!.value as THREE.Vector4).set(0.13, 0.17, 0.20, 0.42); MATS = { body: worldMaterial(), glass, decal: signMaterial(atl().tex), depth: depthMaterial() }; } return MATS; }

const klossar = new Map<string, THREE.BufferGeometry>();
/** Bilens skugga på 90–200 meters håll: kaross och hytt som två lådor. */
function kloss(k: string): THREE.BufferGeometry { let q = klossar.get(k); if (!q) { const D = CARS[k]!, b = carGeo(k).lv![2].boundingBox!, H = b.max.y, w = (b.max.x - b.min.x) * 0.92, hog = D.two || H > 2, g = new Geo(); g.m({ c: 0 }); g.box(w, hog ? H - 0.25 : H * 0.6 - 0.2, (b.max.z - b.min.z) * 0.96, 0, { y: 0.2, z: (b.max.z + b.min.z) / 2 }); if (!hog) g.box(w * 0.8, H * 0.42, (b.max.z - b.min.z) * 0.46, 0, { y: H * 0.56, z: 0.25 }); klossar.set(k, (q = g.build())); } return q; }

/** Allt som syns av ett fordon. Uppdateras med hastighet, styrning och lampor. */
export class CarMesh {
  group = new THREE.Group(); inner = new THREE.Group(); wheels: THREE.Mesh[] = []; private bm: THREE.Mesh; private styr: THREE.Mesh | null = null; private fine: THREE.Object3D[] = []; private lv = 0; paint = new THREE.Vector3(1, 1, 1); A = new THREE.Vector4(); B = new THREE.Vector4(); private spin = 0; private vPrev = 0; private bob = 0; private bobV = 0; private lean = 0; private leanV = 0; private t = Math.random() * 9; stretch = 0;
  constructor(public k: string, col: number, id = 0) {
    const M = carMats(), b = carGeo(k), D = CARS[k]!, bodyCol = k === 'police' || k === 'policevan' ? 0xf1f3f4 : k === 'taxi' ? 0xf2b51d : k === 'armored' ? 0x2f5d50 : col; this.paint.set(((bodyCol >> 16) & 255) / 255, ((bodyCol >> 8) & 255) / 255, (bodyCol & 255) / 255); this.group.add(this.inner);
    const hook = (m: THREE.Mesh) => { m.onBeforeRender = () => { const u = M.body.uniforms; (u.uPaint!.value as THREE.Vector3).copy(this.paint); (u.uCarA!.value as THREE.Vector4).copy(this.A); (u.uCarB!.value as THREE.Vector4).copy(this.B); M.body.uniformsNeedUpdate = true; }; m.userData.depth = M.depth; m.userData.reach = 1; return m; };
    this.inner.add((this.bm = hook(new THREE.Mesh(b.lv![0], M.body)))); if (b.slv) this.inner.add((this.styr = hook(new THREE.Mesh(b.slv[0], M.body)))); const sf = new THREE.Mesh(b.lv![2], M.depth); sf.layers.mask = CAST[1] | CAST[2]; this.inner.add(sf); const kl = new THREE.Mesh(kloss(k), M.depth); kl.layers.mask = CAST[3]; this.inner.add(kl); /* enkel skugga på håll, bara två lådor allra längst bort */ if (b.glass) { const g = new THREE.Mesh(b.glass, M.glass); g.renderOrder = 6; this.inner.add(g); } if (b.decal) { const d = new THREE.Mesh(b.decal, M.decal); d.renderOrder = 4; this.inner.add(d); }
    const pk = k + (id % PLATES); let pg = plates.get(pk); if (!pg) { const d = new Decals(); for (const p of b.plate) d.on(p.S, p.q, plateRect(id % PLATES), { nx: 4, ny: 1, off: p.off ?? 0.045 }); pg = d.geom()!; plates.set(pk, pg); } const pm = new THREE.Mesh(pg, M.decal); pm.renderOrder = 4; this.inner.add(pm); this.fine.push(pm);
    const wg = wheelGeo(k).lv[0]; for (const [px, pz] of axles(k)) { const w = hook(new THREE.Mesh(wg, M.body)); w.position.set(px, D.wr, pz); w.rotation.order = 'YXZ'; w.userData.left = px < 0; (D.two ? this.inner : this.group).add(w); this.wheels.push(w); }
  }
  /** v = fart framåt, vs = fart i sidled, steer = styrvinkel (höger +). */
  update(dt: number, s: { v: number; steer: number; yr: number; lights: boolean; brake: boolean; siren: boolean; burn?: number; taxi?: boolean; flat?: boolean; air?: boolean; on?: boolean }): void {
    this.t += dt; const D = CARS[this.k]!; this.spin -= (s.v * dt) / D.wr; const ax = clamp((s.v - this.vPrev) / Math.max(dt, 1e-3), -14, 14); this.vPrev = s.v; const ay = clamp(s.v * s.yr, -14, 14), soft = this.k === 'sport' ? 0.5 : D.h > 2 ? 1.3 : 1;
    this.bobV += ((ax * 0.0042 * soft - this.bob) * 90 - this.bobV * 11) * dt; this.bob += this.bobV * dt; this.leanV += ((ay * 0.0052 * soft - this.lean) * 80 - this.leanV * 9) * dt; this.lean += this.leanV * dt; this.bob = clamp(this.bob, -0.09, 0.09); this.lean = clamp(this.lean, -0.1, 0.1);
    if (D.two) { this.inner.rotation.set(0, 0, clamp(ay * 0.055, -0.6, 0.6)); } else { this.inner.rotation.set(this.bob, 0, -this.lean); this.inner.position.y = s.on && Math.abs(s.v) < 0.5 ? Math.sin(this.t * 55) * 0.0012 : Math.sin(this.t * 9 + this.spin) * Math.min(1, Math.abs(s.v) / 20) * 0.004; }
    for (let i = 0; i < this.wheels.length; i++) { const w = this.wheels[i]!; const l = w.userData.left as boolean, front = D.two ? i === 0 : i < 2; w.rotation.set(l ? -this.spin : this.spin, (l ? Math.PI : 0) - (front ? s.steer : 0), 0); w.position.y = D.wr - (s.flat && i % 2 === 0 ? 0.07 : 0); }
    if (this.styr) { Q0.setFromAxisAngle(A0, -clamp(s.steer, -0.7, 0.7)); this.styr.quaternion.copy(Q0); this.styr.position.copy(P0).applyQuaternion(Q0).negate().add(P0); this.wheels[0]!.quaternion.setFromAxisAngle(X0, this.spin).premultiply(Q0); }
    const [ba, bb] = this.blink(); this.A.set(s.lights ? 1 : 0.05, s.brake ? 1.5 : s.lights ? 0.45 : 0.04, s.siren ? Math.max(0.03, ba) : 0.015, s.siren ? Math.max(0.03, bb) : 0.015); this.B.set(s.v < -0.4 ? 1 : 0, s.taxi === false ? 0.05 : 1, s.burn ?? 0, s.on ? 1 : 0.02);
  }
  /** Blåljusens blink just nu: vänster och höger. Samma takt styr lampan och ljuset den kastar. */
  blink(): [number, number] { const on = (p: number) => { const q = (this.t * 2.1 + p) % 1; return q < 0.10 || (q > 0.18 && q < 0.28) ? 1 : 0; }; return [on(0), on(0.5)]; }
  /** 0 nära, 1 mellan, 2 långt bort. */
  level(l: number): void { if (l === this.lv) return; this.lv = l; const G = carGeo(this.k); this.bm.geometry = G.lv![l]!; if (this.styr) { this.styr.visible = l < 2; this.styr.geometry = G.slv![Math.min(1, l)]!; } for (const w of this.wheels) { w.visible = l < 2; w.geometry = wheelGeo(this.k).lv[Math.min(1, l)]!; } for (const o of this.fine) o.visible = l < 2; }
  dispose(): void { this.group.removeFromParent(); }
}
/** Ljuspunkter i bilens koordinater (för strålkastare och blåljus). */
export function carLights(k: string): { head: P3[]; tail: P3[]; blue: P3[] } { const o = LYS.get(k); if (o) return o; const D = CARS[k]!, l = lampor(k), q = specOf(k), par = (p: P3): P3[] => [[-p[0], p[1], p[2]], p]; const r = k === 'moped' ? { head: [[0, 0.998, -0.56]] as P3[], tail: [[0, 0.612, 0.93]] as P3[], blue: [] } : { head: par(l?.head ?? [D.hw * 0.72, 1.1, -D.hl - 0.02]), tail: par(l?.tail ?? [D.hw * 0.8, 1.05, D.hl]), blue: D.cop ? par([0.35, (q?.roof ?? 1.5) + 0.12, -0.2]) : [] }; LYS.set(k, r); return r; }
const Q0 = new THREE.Quaternion(), A0 = new THREE.Vector3(...STYR.a), P0 = new THREE.Vector3(...STYR.p), X0 = new THREE.Vector3(1, 0, 0);
const LYS = new Map<string, { head: P3[]; tail: P3[]; blue: P3[] }>();
