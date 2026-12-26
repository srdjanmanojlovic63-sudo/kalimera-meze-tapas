/** En levande figur i världen: utseende + skelett + animation + det den håller i. */
import * as THREE from 'three';
import type { Look } from '../../shared/data/look.ts';
import { hasModel, holdOf, itemMesh } from '../models/items.ts';
import { isar, medLack } from '../../shared/data/delar.ts';
import { lins } from '../models/vapendelar.ts';
import { atelje, type Svar } from './atelje.ts';
import { B } from './body.ts';
import { harSyns } from './bygg.ts';
import { Figure, type FigOpt, type Part } from './figure.ts';
import { pose0, Rig, type Pose } from './rig.ts';
import { CAST } from '../render/shadow.ts';

export interface CharMats { world: THREE.Material; depth: THREE.Material }
/** Det figuren har på sig utanpå kläderna. */
export interface Bar { mask?: boolean; vest?: 0 | 1 | 2; bag?: boolean }
/** Vilka delar syns med den utrustningen? */
function syns(L: Look, g: Bar): Record<Part, boolean> { const m = !!g.mask, v = g.vest ?? 0; return { crown: !m, hood: m && harSyns(L), mask: m, vest1: v === 1, vest2: v === 2, bag: !!g.bag && !v, bagv: !!g.bag && !!v }; }
const delar = (S: Record<Part, boolean>): Part[] => (Object.keys(S) as Part[]).filter((k) => S[k]);
export class Character {
  group = new THREE.Group(); fig: Figure; rig: Rig; pose: Pose = pose0(); private main: THREE.SkinnedMesh; private parts = new Map<Part, THREE.SkinnedMesh>(); private item: THREE.Mesh; private left: THREE.Mesh; private k = ''; private vill: Bar = {}; private hamtar = false; private slut = false; scale: number; private sph: THREE.Sphere;
  /** Låter ateljén sy figuren i bakgrunden. Finns ingen ateljé sys den på plats. spara = figuren byter snart utrustning, så ateljén håller den redo. */
  static async skapa(L: Look, mats: CharMats, o: FigOpt = {}, g: Bar = {}, spara = false): Promise<Character> { const jag = {}; let sv: Svar | undefined; if (atelje.pa) try { sv = await atelje.ny(jag, L, o, delar(syns(L, g)), !!g.mask, spara); } catch (e) { console.warn('figuren sys på sidan', e); } return new Character(L, mats, o, g, sv, jag); }
  constructor(public L: Look, private mats: CharMats, public o: FigOpt = {}, g: Bar = {}, sv?: Svar, private jag: object = {}) {
    this.fig = new Figure(L, o, sv); this.rig = new Rig(this.fig.b); this.scale = this.fig.b.scale; this.sph = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5); this.main = this.skin(this.fig.main); this.item = new THREE.Mesh(undefined, mats.world); this.left = new THREE.Mesh(undefined, mats.world); for (const m of [this.item, this.left]) { m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false; m.userData.depth = mats.depth; m.userData.reach = 2; this.group.add(m); } if (sv) for (const [k, q] of this.fig.ta(sv, true)) this.parts.set(k, this.skin(q)); this.gear(g); this.group.scale.setScalar(this.scale);
  }
  /** Ett lager av figuren, plus en enklare skuggkastare för de yttre kaskaderna. */
  private skin(g: THREE.BufferGeometry): THREE.SkinnedMesh { const m = this.fig.mesh(g, this.mats.depth), s = this.fig.mesh(g.userData.far as THREE.BufferGeometry); s.material = this.mats.depth; s.layers.mask = CAST[1] | CAST[2]; s.matrixAutoUpdate = false; s.boundingSphere = m.boundingSphere = this.sph; m.userData.reach = 1; m.userData.lv = [g, g.userData.far]; m.add(s); if (this.lv) m.geometry = g.userData.far as THREE.BufferGeometry; this.group.add(m); return m; }
  private lv = 0;
  /** 0 = alla detaljer, 1 = på håll. */
  level(l: 0 | 1): void { if (l === this.lv) return; this.lv = l; for (const m of [this.main, ...this.parts.values()]) m.geometry = (m.userData.lv as THREE.BufferGeometry[])[l]!; }
  /** Slår på och av delar. De sys första gången de behövs; kommer de från ateljén syns det gamla tills allt är klart. */
  gear(g: Bar): void {
    this.vill = g; const S = syns(this.L, g), nya = delar(S).filter((k) => !this.parts.has(k)), F = this.fig; if (nya.length || (S.mask && !F.kanMaskas)) { if (F.bygge) for (const k of nya) this.parts.set(k, this.skin(F.part(k))); else { if (!this.hamtar) void this.hamta(nya, S.mask); return; } }
    F.masked(S.mask); for (const [k, m] of this.parts) m.visible = S[k];
  }
  private async hamta(nya: Part[], mask: boolean): Promise<void> {
    this.hamtar = true; const F = this.fig; let sv: Svar | null = null; try { sv = await atelje.mer(this.jag, this.L, this.o, F.har, nya, mask); } catch (e) { console.warn('delarna sys på sidan', e); } this.hamtar = false; if (this.slut) { sv?.bild.close(); return; }
    if (sv) for (const [k, q] of F.ta(sv)) this.parts.set(k, this.skin(q)); else F.sy(); this.gear(this.vill);
  }
  /** Byter föremål i handen. Vapen kan ha delar: "rifle#rdl". lyser = lampan är tänd, om det sitter någon på vapnet. Bärarens lackering läggs på här. */
  hold(k: string, lyser = false): void { k = medLack(k, this.L.lack); if (k === this.k && lyser === this.lyser) return; const byt = k !== this.k; this.k = k; this.lyser = lyser; this.pose.k = k; if (byt) { const [a, m] = isar(k); this.lin = m ? lins(a, m) : null; } const on = !!k && hasModel(k); this.item.visible = on; if (on) this.item.geometry = itemMesh(k, lyser && this.lin?.[2] === 0); }
  get held(): string { return this.k; }
  hideItem(h: boolean): void { this.item.visible = !h && !!this.k && hasModel(this.k); }
  /** Räknar ut och skriver posen. */
  animate(): void { this.rig.update(this.pose); this.rig.write(this.fig.bones); this.group.rotation.y = this.rig.yaw + Math.PI; const p = this.pose; const off = p.hands || p.cuffs || p.seat === 1 || p.seat === 3 || p.st || p.emote || p.phone || p.swim || p.climb > 0; if (this.k) { this.item.visible = !off && hasModel(this.k); const h = holdOf(this.k); if ((p.act === 'work' || p.act === 'kneel') && h.t !== 'long' && this.k !== 'can' && this.k !== 'wire') this.item.visible = false; } this.item.matrix.copy(this.rig.wm); this.item.matrixWorldNeedsUpdate = true; }
  private lyser = false; private lin: [number, number, 0 | 1] | null = null;
  /** Linsen på vapnets lampa eller laser. Ger 0 om inget sitter där, 1 för lampa och 2 för laser. d = åt vilket håll vapnet pekar. */
  /** Lyser lampan eller lasern på vapnet? */
  get tand(): boolean { return !!this.lin && (this.lin[2] === 1 || this.lyser); }
  lins(o: THREE.Vector3, d: THREE.Vector3): 0 | 1 | 2 { const q = this.lin; if (!q) return 0; o.set(0, q[0], q[1]).applyMatrix4(this.rig.wm).applyMatrix4(this.group.matrixWorld); d.set(0, 0, 1).transformDirection(this.rig.wm).transformDirection(this.group.matrixWorld); return q[2] ? 2 : 1; }
  /** Syns saken i handen just nu? */
  get synlig(): boolean { return this.item.visible; }
  /** Punkt i världen: mynningen på vapnet. */
  muzzle(o: THREE.Vector3): THREE.Vector3 { const m = holdOf(this.k).mz ?? [0.05, 0.2]; return o.set(0, m[0], m[1]).applyMatrix4(this.rig.wm).applyMatrix4(this.group.matrixWorld); }
  headPos(o: THREE.Vector3): THREE.Vector3 { return o.copy(this.rig.at(B.head)).applyMatrix4(this.group.matrixWorld); }
  bonePos(i: number, o: THREE.Vector3): THREE.Vector3 { return o.copy(this.rig.at(i)).applyMatrix4(this.group.matrixWorld); }
  dispose(): void { this.slut = true; this.fig.dispose(); for (const m of [this.main, ...this.parts.values()]) for (const g of m.userData.lv as THREE.BufferGeometry[]) g.dispose(); }
}
