/** Sätter ihop en hel figur av kropp, ansikte, hår, kläder och utrustning utifrån ett utseende. */
import * as THREE from 'three';
import { lerp, smooth } from '../../shared/math.ts';
import type { Look } from '../../shared/data/look.ts';
import { Body } from './body.ts';
import { CG } from './cg.ts';
import { charMaterial } from './charmat.ts';
import { Skal, Tailor, type Surf } from './cloth.ts';
import { buildBag, buildVest, Gear, hatRim } from './gear.ts';
import { Hair } from './hair.ts';
import { buildHands, buildWrist } from './hand.ts';
import { Head, type Region } from './head.ts';
import { Atlas, paintHead, tat } from './ink.ts';
import { makeSkeleton } from './skeleton.ts';
import { Wardrobe } from './wear.ts';

export interface FigOpt { cop?: boolean; q?: number; atlas?: number }
/** hood = håret som det syns ihop med en mask som inte täcker det (utan skägg). */
export type Part = 'crown' | 'hood' | 'mask' | 'vest1' | 'vest2' | 'bag' | /** väskan när en väst sitter under */ 'bagv';
/** Hur mycket jackan bygger utåt: västar och väskor måste ligga utanpå. */
const BULK = [0, 0.024, 0.014, 0.040, 0.014, 0.013, 0.018, 0.038, 0.012];
/** Kragens höjd över halslinningen, per jacka. */
const KRAGE = [0, 0.042, 0.030, 0.062, 0.050, 0.030, 0.034, 0.062, 0.024];

export class Figure {
  b: Body; H: Head; at: Atlas; mat: THREE.ShaderMaterial; main: THREE.BufferGeometry; root: THREE.Bone; bones: THREE.Bone[]; skel: THREE.Skeleton; verts = 0; private bulk = 0.006; private yta: Surf[] | Skal; /** Ytterklädernas yta, räknas ut första gången något ska läggas utanpå. */ private get skal(): Skal { return this.yta instanceof Skal ? this.yta : (this.yta = new Skal(this.b, this.yta)); }
  constructor(public L: Look, public o: FigOpt = {}) {
    const q = o.q ?? 1, cop = !!o.cop; const b = (this.b = new Body(L)), H = (this.H = new Head(b)), g = new CG(), at = (this.at = new Atlas(o.atlas ?? 1024)); const RH = at.alloc(512, 512); H.build(g, RH, q < 1 ? Math.max(0.55, q * 0.9) : q); paintHead(at, RH, L, H);
    const W = new Wardrobe(g, b, H, at, q, cop); const zone = (a: number, c = a) => L.tat.some((t) => t.z >= a && t.z <= c); const none: (Region | null)[] = [null, null]; const uni = cop && L.uni !== 4;
    if (uni) {
      const U = L.uni, short = U === 0; W.skinTorso(1.44, 1.98, null, 0.022); const RA: (Region | null)[] = [null, null]; if (short) { if (zone(8, 9)) RA[0] = at.alloc(150, 256); if (zone(10, 11)) RA[1] = at.alloc(150, 256); } W.skinArms(short ? 0.16 : 0.86, RA); W.tattoos(null, RA, none, 0, 1); W.legs(2, 0, 0.20, false, [0x1c2742, 0x1c1e25, 0x303e58][L.ublue]!); W.shoes(2, 0, 0x1a1a1e); const S = W.uniform(U, L.ublue); W.neck(S, 0.010); this.bulk = [0.008, 0.006, 0.026, 0.016][U]!;
    } else {
      const jk = L.jack, vest = jk === 7, painted = L.top === 2 || L.top === 8 || L.top === 0, short = L.top === 1 || L.top === 9; const hidden = jk > 0 && !vest;
      const v0 = painted ? (L.top === 2 ? 0.50 : b.torsoV(b.waist) - 0.05) : 1.44, v1 = 1.98; const RT = painted || zone(5, 7) ? at.alloc(painted ? 640 : 384, painted ? 320 : 96) : null; W.skinTorso(v0, v1, RT, painted ? 0 : 0.022);
      const armFrom = painted && !hidden ? -0.1 : short && !hidden ? 0.16 : 0.86; const RA: (Region | null)[] = [null, null]; if (armFrom < 0.5) { if (L.top === 8 || zone(8, 9)) RA[0] = at.alloc(150, 256); if (L.top === 8 || zone(10, 11)) RA[1] = at.alloc(150, 256); } W.skinArms(armFrom, RA, undefined, painted && !hidden && (L.top === 2 || !!L.sex));
      const boot = W.shoeTop, bare = L.leg === 4 || L.leg === 6; const RL: (Region | null)[] = [null, null]; if (bare) { if (zone(13) || zone(15)) RL[0] = at.alloc(150, 256); if (zone(14, 15)) RL[1] = at.alloc(150, 256); }
      if (painted && RT && !L.sex && L.top !== 2) W.muscles(RT, v0, v1); W.tattoos(RT, RA, RL, v0, v1); if (L.top === 8 && RT) W.mesh(RT, RA, L.topC); const sl = painted && (L.top === 2 || L.sex) ? W.singlet(L.top, L.topC, L.topP, hidden) : null;
      const tuck = ((L.leg === 3 || L.leg === 6) && L.top !== 7 && L.top !== 4 && L.top !== 6) || (jk === 8 && L.top !== 7); if (!painted && !tuck) W.tackt = W.topHem(L.top, false); const y1 = W.legs(L.leg, L.legC, boot, painted || tuck, undefined, jk > 0); if (bare) W.skinLegs(Math.min(b.crotch - (L.leg === 6 ? 0 : 0.1), y1 + 0.10), 0.10, RL); W.shoes(L.shoe, L.shoeC, undefined, !bare && boot < 0.16);
      let S = null; if (!painted) { S = W.top(L.top, L.topC, L.topP, jk > 0, tuck); if (!hidden) W.sleeves(L.top, L.topC, L.topP); } if (jk) W.jacket(jk, L.jackC); W.neck(S ?? sl, S ? 0.010 : 0.0135); this.bulk = Math.max(BULK[jk]!, painted ? 0 : [0, 0.012, 0, 0.009, 0.026, 0.013, 0.024, 0.034, 0, 0.013][L.top]!); if (cop) W.civil(S ?? sl, S ? 0.010 : 0.0135, tuck || (painted && !jk) ? b.waist - 0.030 : b.crotch + 0.026);
    }
    const Rh = zone(12) ? at.alloc(128, 128) : null; if (Rh) for (const t of L.tat) if (t.z === 12) tat(at.x, t.d, t.c, Rh.px + Rh.pw * 0.5, Rh.py + Rh.ph * 0.34, Rh.pw * 0.16, Rh.ph * 0.11, 0, t.t); buildHands(g, b, H.skin, q, Rh, L.glove); buildWrist(g, b, () => true);
    this.yta = W.T.yta; this.main = g.build(); this.verts = g.n; const S = makeSkeleton(b); this.root = S.root; this.bones = S.bones; this.skel = S.skel; at.tex.needsUpdate = true; this.mat = charMaterial(at.tex);
  }
  /** Lösa delar som kan visas och döljas: hår och hatt, mask, väst och väska. */
  part(k: Part): THREE.BufferGeometry {
    const { b, H, at, L } = this, q = this.o.q ?? 1, cop = !!this.o.cop; const g = new CG(), T = new Tailor(g, b, q); if (k === 'crown' || k === 'hood') { const gear = new Gear(g, b, H, at, q, T), uni = cop && L.uni !== 4; const hat = uni ? L.uhat : L.hat; const covers = uni ? (hat ? 1 : 0) : hat && hat !== 7 ? 1 : 0; const h = new Hair(g, H, q, covers, hatRim(hat, uni)); { const huva = !uni && !L.jack && L.top === 4, kh = uni ? 0.036 : L.jack ? KRAGE[L.jack]! : L.top === 5 || L.top === 9 ? 0.030 : huva ? 0.050 : 0.006, tj = this.bulk; h.tyg = true; h.luft = (p) => { const y = p[1] + b.hc[1], r = Math.hypot(p[0], p[2]) || 1; return smooth(b.yn + kh + 0.060, b.yn + kh, y) * (huva ? lerp(tj, 0.058, smooth(0.1, 0.7, -p[2] / r)) : tj); }; } h.build(); if (k === 'crown') h.beard(); if (uni) gear.policeHat(hat); else gear.hat(hat, L.hatC); if (k === 'crown' || L.mask !== 4) gear.glasses(L.glass); }
    else if (k === 'mask') new Gear(g, b, H, at, q, T).mask(L.mask); else if (k === 'bag' || k === 'bagv') buildBag(g, T, b, cop, this.skal, k === 'bagv'); else buildVest(g, T, b, at, k === 'vest1' ? 1 : 2, cop, this.skal, this.main); at.tex.needsUpdate = true; this.verts += g.n; return g.build();
  }
  /** Behålls håret synligt när masken är på? */
  get maskKeepsHair(): boolean { return this.L.mask === 4 || this.L.mask === 6; }
  private face: [Float32Array, Float32Array] | null = null; private under = false;
  /** Trycker in ansiktet under masken så att inget sticker ut. */
  masked(on: boolean): void { if (on === this.under) return; this.under = on; const [a, , e] = this.H.rng, at = this.main.getAttribute('position') as THREE.BufferAttribute, P = at.array as Float32Array; if (!this.face) { const s = P.slice(a * 3, e * 3); this.face = [s, this.H.squash(s, this.L.mask)]; } P.set(this.face[on ? 1 : 0], a * 3); at.addUpdateRange(a * 3, (e - a) * 3); at.needsUpdate = true; }
  mesh(geo: THREE.BufferGeometry, depth?: THREE.Material): THREE.SkinnedMesh { const m = new THREE.SkinnedMesh(geo, this.mat); m.bindMode = THREE.DetachedBindMode; m.bind(this.skel, I4); m.userData.depth = depth; return m; }
  dispose(): void { this.main.dispose(); this.mat.dispose(); this.at.tex.dispose(); this.skel.dispose(); }
}
const I4 = new THREE.Matrix4();
