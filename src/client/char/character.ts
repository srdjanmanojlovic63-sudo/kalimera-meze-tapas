/** En levande figur i världen: utseende + skelett + animation + det den håller i. */
import * as THREE from 'three';
import type { Look } from '../../shared/data/look.ts';
import { hasModel, holdOf, itemMesh } from '../models/items.ts';
import { B } from './body.ts';
import { Figure, type FigOpt, type Part } from './figure.ts';
import { pose0, Rig, type Pose } from './rig.ts';
import { CAST } from '../render/shadow.ts';

export interface CharMats { world: THREE.Material; depth: THREE.Material }
export class Character {
  group = new THREE.Group(); fig: Figure; rig: Rig; pose: Pose = pose0(); private main: THREE.SkinnedMesh; private parts = new Map<Part, THREE.SkinnedMesh>(); private item: THREE.Mesh; private left: THREE.Mesh; private k = ''; private show: Record<Part, boolean> = { crown: true, hood: false, mask: false, vest1: false, vest2: false, bag: false, bagv: false }; scale: number; private sph: THREE.Sphere;
  constructor(public L: Look, private mats: CharMats, public o: FigOpt = {}) {
    this.fig = new Figure(L, o); this.rig = new Rig(this.fig.b); this.scale = this.fig.b.scale; this.sph = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5); this.main = this.skin(this.fig.main); this.item = new THREE.Mesh(undefined, mats.world); this.left = new THREE.Mesh(undefined, mats.world); for (const m of [this.item, this.left]) { m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false; m.userData.depth = mats.depth; m.userData.reach = 2; this.group.add(m); } this.gear({}); this.group.scale.setScalar(this.scale);
  }
  /** Ett lager av figuren, plus en enklare skuggkastare för de yttre kaskaderna. */
  private skin(g: THREE.BufferGeometry): THREE.SkinnedMesh { const m = this.fig.mesh(g, this.mats.depth), s = this.fig.mesh(g.userData.far as THREE.BufferGeometry); s.material = this.mats.depth; s.layers.mask = CAST[1] | CAST[2]; s.matrixAutoUpdate = false; s.boundingSphere = m.boundingSphere = this.sph; m.userData.reach = 1; m.userData.lv = [g, g.userData.far]; m.add(s); if (this.lv) m.geometry = g.userData.far as THREE.BufferGeometry; this.group.add(m); return m; }
  private lv = 0;
  /** 0 = alla detaljer, 1 = på håll. */
  level(l: 0 | 1): void { if (l === this.lv) return; this.lv = l; for (const m of [this.main, ...this.parts.values()]) m.geometry = (m.userData.lv as THREE.BufferGeometry[])[l]!; }
  /** Slår på och av delar. Byggs första gången de behövs. */
  gear(g: { mask?: boolean; vest?: 0 | 1 | 2; bag?: boolean }): void {
    const S = this.show; S.mask = !!g.mask; this.fig.masked(S.mask); S.hood = S.mask && this.fig.maskKeepsHair; S.crown = !S.mask; S.vest1 = g.vest === 1; S.vest2 = g.vest === 2; S.bag = !!g.bag && !g.vest; S.bagv = !!g.bag && !!g.vest; for (const k of Object.keys(S) as Part[]) { let m = this.parts.get(k); if (S[k] && !m) { m = this.skin(this.fig.part(k)); this.parts.set(k, m); } if (m) m.visible = S[k]; }
  }
  /** Byter föremål i handen. */
  hold(k: string): void { if (k === this.k) return; this.k = k; this.pose.k = k; const on = !!k && hasModel(k); this.item.visible = on; if (on) this.item.geometry = itemMesh(k); }
  get held(): string { return this.k; }
  hideItem(h: boolean): void { this.item.visible = !h && !!this.k && hasModel(this.k); }
  /** Räknar ut och skriver posen. */
  animate(): void { this.rig.update(this.pose); this.rig.write(this.fig.bones); this.group.rotation.y = this.rig.yaw + Math.PI; const p = this.pose; const off = p.hands || p.cuffs || p.seat === 1 || p.seat === 3 || p.st || p.emote || p.phone || p.swim || p.climb > 0; if (this.k) { this.item.visible = !off && hasModel(this.k); const h = holdOf(this.k); if ((p.act === 'work' || p.act === 'kneel') && h.t !== 'long' && this.k !== 'can' && this.k !== 'wire') this.item.visible = false; } this.item.matrix.copy(this.rig.wm); this.item.matrixWorldNeedsUpdate = true; }
  /** Punkt i världen: mynningen på vapnet. */
  muzzle(o: THREE.Vector3): THREE.Vector3 { const m = holdOf(this.k).mz ?? [0.05, 0.2]; return o.set(0, m[0], m[1]).applyMatrix4(this.rig.wm).applyMatrix4(this.group.matrixWorld); }
  headPos(o: THREE.Vector3): THREE.Vector3 { return o.copy(this.rig.at(B.head)).applyMatrix4(this.group.matrixWorld); }
  bonePos(i: number, o: THREE.Vector3): THREE.Vector3 { return o.copy(this.rig.at(i)).applyMatrix4(this.group.matrixWorld); }
  dispose(): void { this.fig.dispose(); for (const m of [this.main, ...this.parts.values()]) for (const g of m.userData.lv as THREE.BufferGeometry[]) g.dispose(); }
}
