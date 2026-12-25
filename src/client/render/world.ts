/** Sätter ihop hela den statiska världen till en scen. */
import * as THREE from 'three';
import type { MapData, Prop } from '../../shared/world/types.ts';
import { CHUNK, CityBuilder, type Chunk } from './city.ts';
import { SignAtlas } from './signs.ts';
import { Critters, HERDS } from './critters.ts';
import { OUTSIDE } from './props_all.ts';
import { IN } from './props_in.ts';
import { reindex } from './geo.ts';
import { CAST } from './shadow.ts';
import { Rng, hash2 } from '../../shared/rng.ts';
import { worldMaterial, windowMaterial, signMaterial, foliageMaterial, depthMaterial } from './materials.ts';
import { bushGeometry, leafTexture, rockGeometry, treeGeometry } from './nature.ts';
import { terrainMeshes, GrassField, GRASS_COL } from './terrain.ts';
import { butterflyMesh } from './fjaril.ts';
import { cloudMesh } from './moln.ts';
import { skyMesh, waterMesh, rainMesh, beamMesh } from './sky.ts';

/** En ruta av staden i tre detaljnivåer, plus egna skuggkastare. */
interface Tile { x: number; z: number; r: number; lv: THREE.Mesh[]; sh: THREE.Mesh[]; at: number; fol?: THREE.Mesh }
export interface TreeInst { near: THREE.InstancedMesh; far: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }
const NATURE = new Set(['tree_city', 'bush', 'boulder']);

export class WorldView {
  scene = new THREE.Scene();
  /** Objekt som kastar skugga, med eget djupmaterial. */
  casters: THREE.Mesh[] = [];
  reflOnly: THREE.Object3D[] = [];
  signs = new SignAtlas();
  mat = { world: worldMaterial({ cutout: false }), cut: worldMaterial({ cutout: true }), win: windowMaterial(), sig: null as unknown as THREE.ShaderMaterial, fol: null as unknown as THREE.ShaderMaterial, depth: depthMaterial(), fdepth: null as unknown as THREE.ShaderMaterial };
  sky = skyMesh(); water = waterMesh(); rain = rainMesh(); grass!: GrassField; terrain: THREE.Mesh[] = [];
  trees = new Map<number, TreeInst>(); rocks = new Map<number, { mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }>();
  private cells: { x: number; z: number; near: THREE.InstancedMesh[]; far: THREE.InstancedMesh[] }[] = [];
  private tiles: Tile[] = [];
  critters!: Critters; chimneys: CityBuilder['chimneys'] = []; brunnar: CityBuilder['brunnar'] = [];
  stats = { verts: 0, chunks: 0, tri: [0, 0, 0] };

  constructor(public m: MapData) { this.scene.matrixWorldAutoUpdate = true; }

  build(progress?: (t: string) => void): void {
    progress?.('Bygger staden');
    const cb = new CityBuilder(this.m, this.signs); cb.build(); this.chimneys = cb.chimneys; this.brunnar = cb.brunnar;
    for (const p of this.m.props) if (!NATURE.has(p.t) && !HERDS.has(p.t)) this.prop(cb, p);
    this.wires(cb);
    this.mat.sig = signMaterial(this.signs.tex);
    const leaf = leafTexture(); this.mat.fol = foliageMaterial(leaf); this.mat.fdepth = depthMaterial(true); this.mat.fdepth.uniforms.uLeaf!.value = leaf;
    for (const c of cb.chunks.values()) this.addChunk(c);
    progress?.('Planterar skogen');
    this.nature();
    this.terrain = terrainMeshes(this.m); for (const t of this.terrain) { this.scene.add(t); }
    this.grass = new GrassField(this.m, foliageMaterial(leaf, GRASS_COL), this.scene);
    this.critters = new Critters(this.m, this.scene, this.mat.world, this.mat.depth);
    this.scene.add(this.sky, cloudMesh(), this.water, this.rain, butterflyMesh(this.m)); const fyr = this.m.props.find((p) => p.t === 'lighthouse'); if (fyr) this.scene.add(beamMesh(fyr.x, fyr.y + 18.05, fyr.z));
  }

  private prop(cb: CityBuilder, p: Prop): void {
    const f = OUTSIDE[p.t] ?? IN[p.t]; if (!f) { console.warn('prop saknas', p.t); return; }
    const ch = cb.chunk(p.x, p.z), g = ch.geo, n0 = g.n; g.mask = OUTSIDE[p.t] ? 7 : 3; /* inredning syns inte på långt håll */ g.push().t(p.x, p.y, p.z).ry(p.r);
    f(g, p, { sig: ch.sig, win: ch.win, signs: this.signs, r: new Rng(Math.floor(p.v * 1e6) + p.id), fol: ch.fol }); g.pop(); g.mask = 7;
    // Kontaktskugga nederst
    if (p.t !== 'ac' && p.t !== 'graffiti') for (let i = n0; i < g.n; i++) { if (g.nor[i * 4 + 1]! > 90 || g.mat[i * 4 + 1]! > 10) continue; const t = Math.min(1, Math.max(0, (g.pos[i * 3 + 1]! - p.y) / 0.45)); g.col[i * 4 + 3] = Math.round(g.col[i * 4 + 3]! * (1 - 0.42 * (1 - t) * (1 - t))); }
  }
  private wires(cb: CityBuilder): void { for (const w of this.m.wires) { const g = cb.chunk((w.ax + w.bx) / 2, (w.az + w.bz) / 2).geo; g.m({ c: 0x15181a, l: 'rubber', f: 32 }); const P: number[][] = []; const L = Math.hypot(w.bx - w.ax, w.bz - w.az); for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([w.ax + (w.bx - w.ax) * t, w.ay + (w.by - w.ay) * t - Math.sin(t * Math.PI) * L * 0.028, w.az + (w.bz - w.az) * t]); } g.tube(P, 0.018, 3); } }

  private addChunk(c: Chunk): void {
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.matrixAutoUpdate = false; me.updateMatrixWorld(true); this.scene.add(me); this.stats.verts += g.getAttribute('position').count; this.stats.chunks++; return me; };
    if (c.geo.n) { // dela på maskat (nät/galler) och solitt så att det solida kan ritas snabbt
      const mat = c.geo.mat, cs: number[] = [], split = (ix: number[], keep: boolean) => { const o: number[] = []; for (let i = 0; i < ix.length; i += 3) { if (mat[ix[i]! * 4]! === 29) { if (keep) cs.push(ix[i]!, ix[i + 1]!, ix[i + 2]!); } else o.push(ix[i]!, ix[i + 1]!, ix[i + 2]!); } return o; };
      c.geo.idx = split(c.geo.idx, true); c.geo.mid = split(c.geo.mid, false); c.geo.far = split(c.geo.far, false); const g = c.geo.levels(); g.forEach((q, i) => (this.stats.tri[i]! += q.index!.count / 3));
      const sh = (q: THREE.BufferGeometry, l: number) => { const me = add(q, this.mat.depth); me.layers.mask = l; return me; }; // skuggkastare som bara skuggkamerorna ser
      const b = g[0].boundingBox!; this.tiles.push({ x: c.x, z: c.z, r: Math.max(CHUNK / 2, b.max.x - c.x, c.x - b.min.x, b.max.z - c.z, c.z - b.min.z), lv: g.map((q) => add(q, this.mat.world)), sh: [sh(g[0], CAST[0]), sh(g[1], CAST[1]), sh(g[2], CAST[2] | CAST[3])], at: -1 });
      if (c.fol.idx.length) { const me = add(c.fol.build(), this.mat.fol); me.userData.depth = this.mat.fdepth; me.userData.reach = 2; this.casters.push(me); this.tiles[this.tiles.length - 1]!.fol = me; }
      if (cs.length) add(reindex(g[0], cs), this.mat.cut);
    }
    if (c.win.pos.length) add(c.win.build(), this.mat.win);
    if (c.sig.pos.length) { const me = add(c.sig.build(), this.mat.sig); me.renderOrder = 20; }
  }

  private nature(): void {
    type It = { id: number; x: number; y: number; z: number; s: number; r: number; k: number };
    const list: It[] = this.m.trees.map((t) => ({ ...t })); for (const p of this.m.props) if (p.t === 'tree_city') list.push({ id: p.id, x: p.x, y: p.y, z: p.z, s: p.s, r: p.v * 6.28, k: 3 });
    const by = new Map<string, It[]>(); for (const t of list) { const key = Math.floor(t.x / 60) + ',' + Math.floor(t.z / 60); (by.get(key) ?? by.set(key, []).get(key)!).push(t); }
    const gs = new Map<string, THREE.BufferGeometry>(); const geo = (k: number, v: number, l: number) => { const q = `${k}${v}${l}`; let g = gs.get(q); if (!g) gs.set(q, (g = treeGeometry(k, v, l))); return g; };
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    for (const [key, arr] of by) {
      const [ci, cj] = key.split(',').map(Number) as [number, number]; const cell = { x: (ci + 0.5) * 60, z: (cj + 0.5) * 60, near: [] as THREE.InstancedMesh[], far: [] as THREE.InstancedMesh[] };
      for (let k = 0; k < 4; k++) { const a = arr.filter((t) => t.k === k); if (!a.length) continue; const v = Math.floor(hash2(ci, cj, 5) * 3); const im = [0, 1].map((l) => { const me = new THREE.InstancedMesh(geo(k, v, l), this.mat.fol, a.length); me.userData.depth = this.mat.fdepth; return me; }) as unknown as [THREE.InstancedMesh, THREE.InstancedMesh];
        a.forEach((t, i) => { e.set((hash2(t.id, 1) - 0.5) * 0.09, t.r, (hash2(t.id, 2) - 0.5) * 0.09); q.setFromEuler(e); p.set(t.x, t.y, t.z); s.set(t.s, t.s * (0.92 + hash2(t.id, 3) * 0.18), t.s); M.compose(p, q, s); const w = hash2(t.id, 4); col.setRGB(0.84 + w * 0.3, 0.88 + hash2(t.id, 6) * 0.2, 0.82 + w * 0.2); for (const me of im) { me.setMatrixAt(i, M); me.setColorAt(i, col); } this.trees.set(t.id, { near: im[0], far: im[1], i, m: M.clone() }); });
        for (const me of im) { me.computeBoundingSphere(); me.matrixAutoUpdate = false; this.scene.add(me); this.casters.push(me); } cell.near.push(im[0]); cell.far.push(im[1]); }
      this.cells.push(cell);
    }
    // Buskar och block
    const inst = (pr: Prop[], g: THREE.BufferGeometry, mat: THREE.Material, dep: THREE.Material, sy = 1) => { const cells = new Map<string, Prop[]>(); for (const x of pr) { const k = Math.floor(x.x / 100) + ',' + Math.floor(x.z / 100); (cells.get(k) ?? cells.set(k, []).get(k)!).push(x); } for (const a of cells.values()) { const me = new THREE.InstancedMesh(g, mat, a.length); a.forEach((t, i) => { e.set(0, t.v * 6.28, 0); q.setFromEuler(e); p.set(t.x, t.y - 0.05, t.z); s.set(t.s, t.s * sy, t.s); M.compose(p, q, s); me.setMatrixAt(i, M); }); me.computeBoundingSphere(); me.userData.depth = dep; me.matrixAutoUpdate = false; this.scene.add(me); this.casters.push(me); } };
    const bush = this.m.props.filter((x) => x.t === 'bush'), bo = this.m.props.filter((x) => x.t === 'boulder');
    for (let v = 0; v < 2; v++) { inst(bush.filter((_, i) => i % 2 === v), bushGeometry(v), this.mat.fol, this.mat.fdepth, 1.1); inst(bo.filter((_, i) => i % 2 === v), rockGeometry(false, 4 + v), this.mat.world, this.mat.depth); }
    for (const metal of [false, true]) { const a = this.m.rocks.filter((x) => (x.k === 'metal') === metal); const me = new THREE.InstancedMesh(rockGeometry(metal, metal ? 11 : 12), this.mat.world, a.length); a.forEach((t, i) => { e.set(0, t.r, 0); q.setFromEuler(e); p.set(t.x, t.y - 0.1, t.z); s.setScalar(t.s); M.compose(p, q, s); me.setMatrixAt(i, M); this.rocks.set(t.id, { mesh: me, i, m: M.clone() }); }); me.frustumCulled = false; me.userData.depth = this.mat.depth; me.matrixAutoUpdate = false; this.scene.add(me); this.casters.push(me); }
  }

  /** Visar/döljer ett träd eller en sten (när spelaren huggit ner den). */
  setNode(id: number, on: boolean): void { const Z = new THREE.Matrix4().makeScale(0, 0, 0); const t = this.trees.get(id); if (t) { for (const me of [t.near, t.far]) { me.setMatrixAt(t.i, on ? t.m : Z); me.instanceMatrix.needsUpdate = true; } return; } const r = this.rocks.get(id); if (r) { r.mesh.setMatrixAt(r.i, on ? r.m : Z); r.mesh.instanceMatrix.needsUpdate = true; } }

  lodDist = 85;
  update(cam: THREE.Vector3): void {
    for (const c of this.cells) { const near = Math.hypot(Math.max(0, Math.abs(cam.x - c.x) - 30), Math.max(0, Math.abs(cam.z - c.z) - 30)) < this.lodDist; for (const m of c.near) m.visible = near; for (const m of c.far) m.visible = !near; }
    const a = this.lodDist * 0.3, b = this.lodDist; for (const t of this.tiles) { const d = Math.hypot(Math.max(0, Math.abs(cam.x - t.x) - t.r), Math.max(0, Math.abs(cam.z - t.z) - t.r)), k = t.at; t.at = d < (k === 0 ? a * 1.12 : a) ? 0 : d < (k >= 0 && k < 2 ? b * 1.06 : b) ? 1 : 2; }
    this.detail(0); this.grass.update(cam.x, cam.z);
  }
  /** Väljer detaljnivå för varje ruta. drop = hur många steg enklare än vanligt (speglingen). */
  detail(drop: number): void { for (const t of this.tiles) { const k = Math.min(2, t.at + drop); for (let i = 0; i < 3; i++) t.lv[i]!.visible = i === k; if (t.fol) t.fol.visible = k < 2; t.sh[0]!.visible = t.at === 0; t.sh[1]!.layers.mask = t.at ? CAST[0] | CAST[1] : CAST[1]; } }
}
