/** En figur på grafikkortet: skelett, material, textur och alla delar. Sys på plats eller tas emot färdig från ateljén. */
import * as THREE from 'three';
import type { Look } from '../../shared/data/look.ts';
import type { Svar } from './atelje.ts';
import { Body } from './body.ts';
import { Bygge, harSyns, type FigOpt, type Part } from './bygg.ts';
import { geoAv } from './cg.ts';
import { charMaterial } from './charmat.ts';
import { makeSkeleton } from './skeleton.ts';
export type { FigOpt, Part } from './bygg.ts';

/** Den ritade bilden som textur. Bilder från ateljén är redan färdigblandade med sin genomskinlighet och släpps när de ligger på grafikkortet. */
export function bildtextur(b: HTMLCanvasElement | ImageBitmap): THREE.Texture { const t = new THREE.Texture(b as HTMLCanvasElement); t.flipY = false; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { const q = t.image as unknown; if (typeof ImageBitmap !== 'undefined' && q instanceof ImageBitmap) q.close(); }; return t; }

export class Figure {
  b: Body; mat: THREE.ShaderMaterial; tex: THREE.Texture; main: THREE.BufferGeometry; root: THREE.Bone; bones: THREE.Bone[]; skel: THREE.Skeleton; verts = 0;
  /** Bygget, om figuren syddes här på sidan. Annars gör ateljén delarna. */ bygge: Bygge | null = null; /** delar som finns, i den ordning de syddes */ har: Part[] = [];
  private face: [number, Float32Array, Float32Array] | null = null; private under = false;
  constructor(public L: Look, public o: FigOpt = {}, sv?: Svar) {
    let bild: HTMLCanvasElement | ImageBitmap; if (sv) { this.b = new Body(L); this.main = geoAv(sv.main!); this.verts = sv.main!.n; bild = sv.bild; } else { const k = (this.bygge = new Bygge(L, o)); this.b = k.b; this.main = geoAv(k.main); this.verts = k.main.n; bild = k.at.cv; }
    const S = makeSkeleton(this.b); this.root = S.root; this.bones = S.bones; this.skel = S.skel; this.tex = bildtextur(bild); this.mat = charMaterial(this.tex);
  }
  /** Syr en lös del på plats: hår och hatt, mask, väst eller väska. */
  part(k: Part): THREE.BufferGeometry { const f = this.bygge!.part(k); this.har.push(k); this.verts += f.n; this.tex.needsUpdate = true; return geoAv(f); }
  /** Ateljén svarar inte längre: ta över bygget här på sidan. */
  sy(): void { const k = (this.bygge = new Bygge(this.L, this.o)); for (const p of this.har) k.part(p); this.tex.dispose(); this.tex = bildtextur(k.at.cv); this.mat.uniforms.uAtlas!.value = this.tex; }
  /** Tar emot delar från ateljén. */
  ta(sv: Svar, forsta = false): [Part, THREE.BufferGeometry][] { if (!forsta) { this.tex.image = sv.bild; this.tex.needsUpdate = true; } if (sv.mask) this.tryck(sv.mask); return sv.delar.map(([k, f]) => { this.har.push(k); this.verts += f.n; return [k, geoAv(f)]; }); }
  private tryck([a, p]: [number, Float32Array]): void { this.face ??= [a, ((this.main.getAttribute('position') as THREE.BufferAttribute).array as Float32Array).slice(a * 3, a * 3 + p.length), p]; }
  get kanMaskas(): boolean { return !!this.face || !!this.bygge; }
  /** Behålls håret synligt när masken är på? */
  get maskKeepsHair(): boolean { return harSyns(this.L); }
  /** Trycker in ansiktet under masken så att inget sticker ut. */
  masked(on: boolean): void { if (on === this.under) return; this.under = on; if (!this.face) this.tryck(this.bygge!.intryckt()); const [a, ut, inn] = this.face!, at = this.main.getAttribute('position') as THREE.BufferAttribute; (at.array as Float32Array).set(on ? inn : ut, a * 3); at.addUpdateRange(a * 3, ut.length); at.needsUpdate = true; }
  mesh(geo: THREE.BufferGeometry, depth?: THREE.Material): THREE.SkinnedMesh { const m = new THREE.SkinnedMesh(geo, this.mat); m.bindMode = THREE.DetachedBindMode; m.bind(this.skel, I4); m.userData.depth = depth; return m; }
  dispose(): void { this.main.dispose(); this.mat.dispose(); this.tex.dispose(); this.skel.dispose(); }
}
const I4 = new THREE.Matrix4();
