/** Sätter ihop hela den statiska världen till en scen. */
import * as THREE from 'three';
import { linY } from '../../shared/world/takmatt.ts';
import type { MapData, Prop } from '../../shared/world/types.ts';
import { CHUNK, CityBuilder, type Chunk } from './city.ts';
import { SignAtlas } from './signs.ts';
import { egna } from './byten.ts';
import { Critters, HERDS } from './critters.ts';
import { OUTSIDE } from './props_all.ts';
import { IN } from './props_in.ts';
import { reindex, type Geo } from './geo.ts';
import { LosGeo } from './losgeo.ts';
import { LOSA } from '../../shared/data/losa.ts';
import { CAST } from './shadow.ts';
import { Rng, hash2 } from '../../shared/rng.ts';
import { groundHeight } from '../../shared/world/map.ts';
import { worldMaterial, windowMaterial, signMaterial, foliageMaterial, depthMaterial } from './materials.ts';
import { bushGeometry, leafTexture } from './nature.ts';
import { huggStubbe } from './props_skog.ts';
import { Stenar, blockForm, brytForm, klippForm } from './sten.ts';
import { skuggform, treeGeometry } from './trad.ts';
import { terrainMeshes, GrassField, GRASS_COL } from './terrain.ts';
import { butterflyMesh } from './fjaril.ts';
import { cloudMesh } from './moln.ts';
import { skyMesh, waterMesh, rainMesh, beamMesh } from './sky.ts';

/** Bara de trianglar som är stora nog att synas i den yttersta skuggkaskaden (en bildpunkt där är 15–30 cm). */
function stora(g: Geo, ix: number[]): number[] {
  const P = g.pos, o: number[] = []; for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i]! * 3, b = ix[i + 1]! * 3, c = ix[i + 2]! * 3, ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z > 0.09) o.push(ix[i]!, ix[i + 1]!, ix[i + 2]!);
  } return o;
}
/** En ruta av staden i tre detaljnivåer, plus egna skuggkastare. */
interface Tile { x: number; z: number; r: number; /** avstånd till kameran */ d: number; lv: THREE.Mesh[]; sh: THREE.Mesh[]; at: number; fol?: THREE.Mesh; /** inredning: ritas bara nära lokalen */ rum?: Chunk['rum']; /** skyltar, rutor och galler som följer med inredningen */ ut?: THREE.Mesh[] }
export interface TreeInst { near: THREE.InstancedMesh; far: THREE.InstancedMesh; i: number; m: THREE.Matrix4; /** enkel form i yttersta skuggkaskaden */ sk: THREE.InstancedMesh; si: number; k: number }
const NATURE = new Set(['tree_city', 'bush', 'boulder', 'klippa']);

export class WorldView {
  scene = new THREE.Scene();
  reflOnly: THREE.Object3D[] = [];
  signs = new SignAtlas();
  mat = { world: worldMaterial({ cutout: false }), cut: worldMaterial({ cutout: true }), win: windowMaterial(), sig: null as unknown as THREE.ShaderMaterial, fol: null as unknown as THREE.ShaderMaterial, depth: depthMaterial(), fdepth: null as unknown as THREE.ShaderMaterial };
  sky = skyMesh(); water = waterMesh(); rain = rainMesh(); grass!: GrassField; terrain: THREE.Mesh[] = [];
  trees = new Map<number, TreeInst>(); private stenar!: Stenar;
  private cells: { x: number; z: number; d: number; near: THREE.InstancedMesh[]; far: THREE.InstancedMesh[] }[] = [];
  private tiles: Tile[] = [];
  /** Det som går att köra omkull. */ los = new LosGeo();
  critters!: Critters; chimneys: CityBuilder['chimneys'] = []; brunnar: CityBuilder['brunnar'] = [];
  stats = { verts: 0, chunks: 0, tri: [0, 0, 0] };

  constructor(public m: MapData) { this.scene.matrixWorldAutoUpdate = true; }

  build(progress?: (t: string) => void): void {
    progress?.('Bygger staden');
    const cb = new CityBuilder(this.m, this.signs); cb.build(); this.chimneys = cb.chimneys; this.brunnar = cb.brunnar;
    const byten = egna(this.m); for (const [i, p] of this.m.props.entries()) if (!NATURE.has(p.t) && !HERDS.has(p.t) && !byten.has(p.id)) this.prop(cb, p, i);
    this.wires(cb); this.linor(cb);
    this.mat.sig = signMaterial(this.signs.tex);
    const leaf = leafTexture(); this.mat.fol = foliageMaterial(leaf); this.mat.fdepth = depthMaterial(true); this.mat.fdepth.uniforms.uLeaf!.value = leaf;
    for (const c of cb.chunks.values()) this.addChunk(c); for (const c of cb.rum.values()) this.addChunk(c);
    progress?.('Planterar skogen');
    this.nature();
    this.terrain = terrainMeshes(this.m); for (const t of this.terrain) { this.scene.add(t); }
    this.grass = new GrassField(this.m, foliageMaterial(leaf, GRASS_COL), this.scene, this.mat.fol, this.mat.fdepth);
    this.critters = new Critters(this.m, this.scene, this.mat.world, this.mat.depth);
    this.scene.add(this.sky, cloudMesh(), this.water, this.rain, butterflyMesh(this.m)); const fyr = this.m.props.find((p) => p.t === 'lighthouse'); if (fyr) this.scene.add(beamMesh(fyr.x, fyr.y + 18.05, fyr.z));
  }

  private prop(cb: CityBuilder, p: Prop, i: number): void {
    const f = OUTSIDE[p.t] ?? IN[p.t]; if (!f) { console.warn('prop saknas', p.t); return; }
    const rum = cb.rummet(p.x, p.y, p.z), ch = rum ?? cb.chunk(p.x, p.z), g = ch.geo, n0 = g.n, los = p.t in LOSA; if (los) this.los.borja(ch, p); g.mask = OUTSIDE[p.t] && !rum ? 7 : 3; /* inredning syns inte på långt håll */ g.push().t(p.x, p.y, p.z).ry(p.r);
    f(g, p, { sig: ch.sig, win: ch.win, signs: this.signs, r: new Rng(Math.floor(p.v * 1e6) + p.id), fol: ch.fol, del: los ? this.los.del : undefined }); g.pop(); g.mask = 7; if (los) this.los.klar(i);
    // Kontaktskugga nederst
    if (p.t !== 'ac' && p.t !== 'graffiti') for (let i = n0; i < g.n; i++) { if (g.nor[i * 4 + 1]! > 90 || g.mat[i * 4 + 1]! > 10) continue; const t = Math.min(1, Math.max(0, (g.pos[i * 3 + 1]! - p.y) / 0.45)); g.col[i * 4 + 3] = Math.round(g.col[i * 4 + 3]! * (1 - 0.42 * (1 - t) * (1 - t))); }
  }
  private wires(cb: CityBuilder): void { for (const w of this.m.wires) { const g = cb.chunk((w.ax + w.bx) / 2, (w.az + w.bz) / 2).geo; g.m({ c: 0x15181a, l: 'rubber', f: 32 }); const P: number[][] = []; const L = Math.hypot(w.bx - w.ax, w.bz - w.az); for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([w.ax + (w.bx - w.ax) * t, w.ay + (w.by - w.ay) * t - Math.sin(t * Math.PI) * L * 0.028, w.az + (w.bz - w.az) * t]); } g.tube(P, 0.018, 3); } }

  /** Linorna mellan taken, med orange kulor så att de syns nerifrån. */
  private linor(cb: CityBuilder): void { for (const l of this.m.tak.linor) { const n = Math.max(8, Math.round(l.L / 2.5)), P = (s: number) => [l.ax + l.ux * s, linY(l, s), l.az + l.uz * s]; for (let i = 0; i < n; i++) { const a = (i / n) * l.L, b = ((i + 1) / n) * l.L, g = cb.chunk(l.ax + l.ux * a, l.az + l.uz * a).geo; g.dropMid = g.dropFar = 0; g.m({ c: 0x8d979c, l: 'flat', r: 0.4 }); g.tube([P(a), P(b)], 0.017, 4); const o = (q: number[]) => [q[0]!, q[1]! + 0.23, q[2]!]; g.tube([o(P(a)), o(P(b))], 0.008, 3); g.dropMid = 0.1; g.dropFar = 0.3; } for (let s = 7; s < l.L - 5; s += 7.5) { const [x, y, z] = P(s) as [number, number, number], g = cb.chunk(x, z).geo; g.m({ c: 0xf07a22, l: 'flat', r: 0.5 }); g.sphere(0.12, 10, { x, y: y + 0.23, z }); } /* kulorna sitter på en egen lina ovanför, så att trissan kommer förbi */ } }

  private addChunk(c: Chunk): void {
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.matrixAutoUpdate = false; me.updateMatrixWorld(true); this.scene.add(me); this.stats.verts += g.getAttribute('position').count; this.stats.chunks++; return me; }, G: (THREE.BufferGeometry | null)[] = [null, null, null, null], ut: THREE.Mesh[] = [];
    if (c.geo.n) { // dela på maskat (nät/galler) och solitt så att det solida kan ritas snabbt
      const mat = c.geo.mat, cs: number[] = [], split = (ix: number[], keep: boolean) => { const o: number[] = []; for (let i = 0; i < ix.length; i += 3) { if (mat[ix[i]! * 4]! === 29) { if (keep) cs.push(ix[i]!, ix[i + 1]!, ix[i + 2]!); } else o.push(ix[i]!, ix[i + 1]!, ix[i + 2]!); } return o; };
      c.geo.idx = split(c.geo.idx, true); c.geo.mid = split(c.geo.mid, false); c.geo.far = split(c.geo.far, false); const g = c.geo.levels(); G[0] = g[0]; g.forEach((q, i) => (this.stats.tri[i]! += q.index!.count / 3));
      const sh = (q: THREE.BufferGeometry, l: number) => { const me = add(q, this.mat.depth); me.layers.mask = l; return me; }; // skuggkastare som bara skuggkamerorna ser
      const b = g[0].boundingBox!; if (c.rum) this.tiles.push({ x: c.x, z: c.z, r: 0, rum: c.rum, ut: [], lv: [add(g[0], this.mat.world), add(g[1], this.mat.world)], sh: [sh(g[1], CAST[0] | CAST[1])], at: -1, d: 0 }); else this.tiles.push({ x: c.x, z: c.z, r: Math.max(CHUNK / 2, b.max.x - c.x, c.x - b.min.x, b.max.z - c.z, c.z - b.min.z), lv: g.map((q) => add(q, this.mat.world)), sh: [sh(g[0], CAST[0]), sh(g[1], CAST[1]), sh(g[2], CAST[2]), sh(reindex(g[0], stora(c.geo, c.geo.far)), CAST[3])], at: -1, d: 0 });
      if (c.fol.idx.length) { const me = add((G[2] = c.fol.build()), this.mat.fol); me.userData.depth = this.mat.fdepth; me.userData.reach = 2; this.tiles[this.tiles.length - 1]!.fol = me; }
      if (cs.length) ut.push(add(reindex(g[0], cs), this.mat.cut));
    }
    if (c.win.pos.length) ut.push(add((G[3] = c.win.build()), this.mat.win));
    if (c.sig.pos.length) { const me = add((G[1] = c.sig.build()), this.mat.sig); me.renderOrder = 20; ut.push(me); }
    if (c.rum && c.geo.n) this.tiles[this.tiles.length - 1]!.ut = ut;
    this.los.byggt(c, G);
  }

  private nature(): void {
    type It = { id: number; x: number; y: number; z: number; s: number; r: number; k: number };
    const list: It[] = this.m.trees.map((t) => ({ ...t })); for (const p of this.m.props) if (p.t === 'tree_city') list.push({ id: p.id, x: p.x, y: p.y, z: p.z, s: p.s, r: p.v * 6.28, k: 3 });
    const by = new Map<string, It[]>(); for (const t of list) { const key = Math.floor(t.x / 60) + ',' + Math.floor(t.z / 60); (by.get(key) ?? by.set(key, []).get(key)!).push(t); }
    const gs = new Map<string, THREE.BufferGeometry>(); const geo = (k: number, v: number, l: number) => { const q = `${k}${v}${l}`; let g = gs.get(q); if (!g) gs.set(q, (g = treeGeometry(k, v, l))); return g; };
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    // Yttersta skuggkaskaden: en enda enkel form per trädsort för hela kartan
    const skugga = [0, 1, 2, 3].map((k) => { const me = new THREE.InstancedMesh(skuggform(k), this.mat.depth, list.filter((t) => t.k === k).length); me.count = 0; me.layers.mask = CAST[3]; me.frustumCulled = false; me.matrixAutoUpdate = false; this.scene.add(me); return me; });
    for (const [key, arr] of by) {
      const [ci, cj] = key.split(',').map(Number) as [number, number]; const cell = { x: (ci + 0.5) * 60, z: (cj + 0.5) * 60, d: 0, near: [] as THREE.InstancedMesh[], far: [] as THREE.InstancedMesh[] };
      for (let k = 0; k < 4; k++) { const a = arr.filter((t) => t.k === k); if (!a.length) continue; const v = Math.floor(hash2(ci, cj, 5) * 3); const im = [0, 1].map((l) => { const me = new THREE.InstancedMesh(geo(k, v, l), this.mat.fol, a.length); me.userData.depth = this.mat.fdepth; me.userData.reach = 3; return me; }) as unknown as [THREE.InstancedMesh, THREE.InstancedMesh];
        a.forEach((t, i) => { e.set((hash2(t.id, 1) - 0.5) * 0.09, t.r, (hash2(t.id, 2) - 0.5) * 0.09); q.setFromEuler(e); p.set(t.x, t.y, t.z); s.set(t.s, t.s * (0.92 + hash2(t.id, 3) * 0.18), t.s); M.compose(p, q, s); const w = hash2(t.id, 4); col.setRGB(0.88 + w * 0.2, 0.91 + hash2(t.id, 6) * 0.16, 0.84 + w * 0.18); for (const me of im) { me.setMatrixAt(i, M); me.setColorAt(i, col); } const sk = skugga[k]!; sk.setMatrixAt(sk.count, M); this.trees.set(t.id, { near: im[0], far: im[1], i, sk, si: sk.count++, k, m: M.clone() }); });
        for (const me of im) { me.computeBoundingSphere(); me.matrixAutoUpdate = false; this.scene.add(me); } cell.near.push(im[0]); cell.far.push(im[1]); }
      this.cells.push(cell);
    }
    // Buskar
    const cells = new Map<string, Prop[]>(); for (const x of this.m.props) if (x.t === 'bush') { const k = `${Math.floor(x.x / 100)},${Math.floor(x.z / 100)},${x.id % 2}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(x); }
    const bg = [bushGeometry(0), bushGeometry(1)]; for (const [k, a] of cells) { const me = new THREE.InstancedMesh(bg[Number(k.split(',')[2])]!, this.mat.fol, a.length); a.forEach((t, i) => { q.setFromEuler(e.set(0, t.v * 6.28, 0)); M.compose(p.set(t.x, t.y - 0.05, t.z), q, s.set(t.s, t.s * 1.1, t.s)); me.setMatrixAt(i, M); }); me.computeBoundingSphere(); me.userData.depth = this.mat.fdepth; me.matrixAutoUpdate = false; this.scene.add(me); }
    // Sten, malm, block och klippor
    const st = (this.stenar = new Stenar(this.scene, this.mat.world, this.mat.depth)), at = (id: number, x: number, y: number, z: number, r: number, k: number, lut = 0) => ({ id, x, z, M: new THREE.Matrix4().compose(p.set(x, y, z), q.setFromEuler(e.set(lut, r, 0, 'YXZ')), s.setScalar(k)) }); e.order = 'XYZ';
    /** Lösa stenar lutar som marken under dem, så att de ligger an runt om även i en slänt. */
    const H = (x: number, z: number) => groundHeight(this.m, x, z), upp = new THREE.Vector3(0, 1, 0), nm = new THREE.Vector3(), q2 = new THREE.Quaternion(), ligg = (id: number, x: number, y: number, z: number, r: number, k: number) => { const d = 0.8 * k; nm.set(H(x - d, z) - H(x + d, z), 2 * d, H(x, z - d) - H(x, z + d)).normalize(); q.setFromUnitVectors(upp, nm).multiply(q2.setFromAxisAngle(upp, r)); return { id, x, z, M: new THREE.Matrix4().compose(p.set(x, y - 0.06 * (1 - nm.y) * 10 * k, z), q, s.setScalar(k)) }; };
    for (let v = 0; v < 3; v++) { st.sort((n) => blockForm(v, n), this.m.props.filter((t) => t.t === 'boulder' && t.id % 3 === v).map((t) => ligg(t.id, t.x, t.y - 0.05, t.z, t.v * 6.28, t.s)), 0.55); st.sort((n) => klippForm(v, n), this.m.props.filter((t) => t.t === 'klippa' && t.id % 3 === v).map((t) => at(t.id, t.x, t.y, t.z, t.r, t.s, t.h ?? 0)), 1, true); }
    for (let v = 0; v < 2; v++) for (const metal of [false, true]) st.sort((n) => brytForm(metal, v, n), this.m.rocks.filter((t) => (t.k === 'metal') === metal && t.id % 2 === v).map((t) => ligg(t.id, t.x, t.y - 0.1, t.z, t.r, t.s)), 0.6);
  }

  /** Visar/döljer ett träd eller en sten (när spelaren huggit ner den). */
  setNode(id: number, on: boolean): void { const Z = new THREE.Matrix4().makeScale(0, 0, 0); const t = this.trees.get(id); if (t) { for (const [me, i] of [[t.near, t.i], [t.far, t.i], [t.sk, t.si]] as const) { me.setMatrixAt(i, on ? t.m : Z); me.instanceMatrix.needsUpdate = true; } if (on) this.kapade.delete(id); else if (t.k < 3) this.kapade.add(id); this.grass.ny = true; return; } this.stenar.set(id, on); }
  /** Stubbarna efter fällda träd. De göms där någon har byggt. */
  private kapade = new Set<number>(); private stubbar: THREE.InstancedMesh[] = [];
  private visaStubbar(): void {
    this.grass.ny = false; if (!this.stubbar.length) this.stubbar = [0, 1, 2].map((k) => { const me = new THREE.InstancedMesh(huggStubbe(k), this.mat.world, 64); me.count = 0; me.frustumCulled = false; me.matrixAutoUpdate = false; me.userData.depth = this.mat.depth; me.userData.reach = 2; this.scene.add(me); return me; });
    const n = [0, 0, 0], M = new THREE.Matrix4(), E = M.elements, H = (x: number, z: number) => groundHeight(this.m, x, z); for (const id of this.kapade) { const t = this.trees.get(id)!, e = t.m.elements, x = e[12]!, z = e[14]!, y = H(x, z), s = Math.sqrt(e[0]! ** 2 + e[2]! ** 2), a = id * 1.7; if (n[t.k]! >= 64 || this.grass.cut?.(x, y, z)) continue; M.makeRotationY(a).scale(new THREE.Vector3(s, s, s)); const lx = (H(x + 0.5, z) - H(x - 0.5, z)), lz = (H(x, z + 0.5) - H(x, z - 0.5)); E[1] = lx * E[0]! + lz * E[2]!; E[9] = lx * E[8]! + lz * E[10]!; E[12] = x; E[13] = y; E[14] = z; this.stubbar[t.k]!.setMatrixAt(n[t.k]!++, M); }
    this.stubbar.forEach((me, k) => { me.count = n[k]!; me.visible = n[k]! > 0; me.instanceMatrix.needsUpdate = true; });
  }

  lodDist = 85; /** hur stor del av detaljavståndet som ritas med allra minsta delarna */ nara = 0.26;
  update(cam: THREE.Vector3): void {
    for (const c of this.cells) { c.d = Math.hypot(Math.max(0, Math.abs(cam.x - c.x) - 30), Math.max(0, Math.abs(cam.z - c.z) - 30)); }
    const a = this.lodDist * this.nara, b = this.lodDist; for (const t of this.tiles) {
      if (t.rum) { const { hx, hz, c, n } = t.rum, dx = cam.x - t.x, dz = cam.z - t.z, d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - hx), Math.max(0, Math.abs(dx * n + dz * c) - hz)), k = t.at, na = (t.d = d, this.lodDist * 0.1), nb = this.lodDist * 0.65; t.at = d < (k === 0 ? na * 1.2 : na) ? 0 : d < (k >= 0 && k < 2 ? nb * 1.06 : nb) ? 1 : 3; t.sh[0]!.visible = d < 14; continue; }
      const d = Math.hypot(Math.max(0, Math.abs(cam.x - t.x) - t.r), Math.max(0, Math.abs(cam.z - t.z) - t.r)), k = t.at; t.d = d; t.at = d < (k === 0 ? a * 1.12 : a) ? 0 : d < (k >= 0 && k < 2 ? b * 1.06 : b) ? 1 : 2;
    }
    this.detail(0); this.grass.update(cam.x, cam.z); if (this.grass.ny && (this.kapade.size || this.stubbar.length)) this.visaStubbar(); this.stenar.update(cam.x, cam.z, this.lodDist);
  }
  /** Så långt bort speglas hus och träd. */ spegelR = 220;
  /** Väljer detaljnivå för varje ruta. drop = hur många steg enklare än vanligt (speglingen, som inte heller når lika långt). */
  detail(drop: number): void {
    const R = drop ? this.spegelR : 1e9; for (const c of this.cells) { const near = c.d < this.lodDist / (1 + drop), on = c.d < R; for (const m of c.near) m.visible = on && near; for (const m of c.far) m.visible = on && !near; }
    for (const t of this.tiles) {
    if (t.rum) { const k = Math.min(1, t.at + drop), on = t.at < 3; for (let i = 0; i < 2; i++) t.lv[i]!.visible = on && i === k; if (t.fol) t.fol.visible = on; for (const m of t.ut!) m.visible = on; continue; }
    const k = t.d > R ? 9 : Math.min(2, t.at + drop); for (let i = 0; i < 3; i++) t.lv[i]!.visible = i === k; if (t.fol) t.fol.visible = k < 2; const fin = t.at === 0 && this.finSkugga; t.sh[0]!.visible = fin; t.sh[1]!.layers.mask = fin ? CAST[1] : CAST[0] | CAST[1]; } }
  /** Småsaker kastar skugga närmast spelaren (hög och ultra). */ finSkugga = true;
}
