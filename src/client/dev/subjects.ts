/** Motiv till studion. */
import * as THREE from 'three';
import { DEFAULT_LOOK, randomLook, type Look } from '../../shared/data/look.ts';
import { Body, B } from '../char/body.ts';
import { Head } from '../char/head.ts';
import { CG, C_SKIN } from '../char/cg.ts';
import { Atlas, paintHead } from '../char/ink.ts';
import { charMaterial } from '../char/charmat.ts';
import { makeSkeleton } from '../char/skeleton.ts';
import { Figure, type Part } from '../char/figure.ts';

export interface StudioCtx { r: THREE.WebGLRenderer; scene: THREE.Scene; holder: THREE.Group; wm: THREE.ShaderMaterial; dm: THREE.ShaderMaterial; THREE: typeof THREE }
type Kind = (c: StudioCtx, o: any) => void | Promise<void>;
const lookOf = (o: any): Look => ({ ...DEFAULT_LOOK, ...(o.seed ? randomLook(o.seed, o.plain) : {}), ...(o.look ?? {}) });
export const KINDS: Record<string, Kind> = {
  /** Hela figurer på rad. o.list = [{seed,look,cop,parts}] */
  fig(c, o) {
    const list: any[] = o.list ?? [o]; list.forEach((e, i) => { const t0 = performance.now(); const F = new Figure(lookOf(e), { cop: e.cop, q: e.q ?? o.q ?? 1 }); const G2 = new THREE.Group(); const parts: Part[] = e.parts ?? ['crown']; const add = (g: THREE.BufferGeometry) => { const m = F.mesh(g, c.dm); m.frustumCulled = false; G2.add(m); }; add(F.main); for (const p of parts) add(F.part(p)); G2.add(F.root); console.log('figur', F.verts, 'hörn', Math.round(performance.now() - t0), 'ms'); G2.position.x = (i - (list.length - 1) / 2) * (o.gap ?? 0.95); G2.rotation.y = e.ry ?? o.ry ?? 0; c.holder.add(G2); });
  },
  head(c, o) {
    const L: Look = { ...DEFAULT_LOOK, ...(o.seed ? randomLook(o.seed) : {}), ...(o.look ?? {}) }; const t0 = performance.now(); const b = new Body(L), H = new Head(b), g = new CG(), at = new Atlas(1024), R = at.alloc(512, 512); H.build(g, R, o.q ?? 1); paintHead(at, R, L, H);
    // Kropp i hudton
    const P: [number, number, number] = [0, 0, 0]; g.m('flat', 0.55, C_SKIN); const col = (A: { c: number }) => { A.c = H.skin; };
    if (o.body !== false) { const nu = 48, nv = 40; g.grid(nu, nv, true, (i, j, q) => { b.torsoPt((j / (nv - 1)) * 2, (i / nu) * Math.PI * 2, 0, q); }, (_i, _j, p, _n, A) => { col(A); b.wTorso(p, A.w); }, { nrm: (p, n) => { b.grad(p, n); } }); for (const s of [1, -1]) { g.grid(24, 40, true, (i, j, q) => { b.armPt(-0.12 + 1.12 * (j / 39), (i / 24) * Math.PI * 2, 0, q); q[0] *= s; }, (_i, j, p, _n, A) => { col(A); b.wArm(s, -0.12 + 1.12 * (j / 39), p, A.w); }, { flip: s < 0, nrm: (p, n) => { b.grad(p, n); } }); g.grid(28, 44, true, (i, j, q) => { b.legPt(b.H[1] + 0.02 - (b.H[1] + 0.02 - 0.09) * (j / 43), (i / 28) * Math.PI * 2, 0, q); q[0] *= s; }, (_i, _j, p, _n, A) => { col(A); b.wLeg(s, p[1], p, A.w); }, { flip: s > 0, nrm: (p, n) => { b.grad(p, n); } }); } }
    console.log('figur', g.n, 'hörn', g.idx.length / 3, 'trianglar', Math.round(performance.now() - t0), 'ms'); const { root, bones, skel } = makeSkeleton(b); const me = new THREE.SkinnedMesh(g.build(), charMaterial(at.tex)); me.add(root); me.bind(skel, new THREE.Matrix4()); me.frustumCulled = false; me.userData.depth = c.dm; if (o.jaw) { bones[B.jaw]!.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), o.jaw); bones[B.jaw]!.updateMatrix(); } if (o.lid) for (const k of [B.lidL, B.lidR]) { bones[k]!.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), o.lid); bones[k]!.updateMatrix(); } me.rotation.y = o.ry ?? 0; c.holder.add(me);
  },
};
