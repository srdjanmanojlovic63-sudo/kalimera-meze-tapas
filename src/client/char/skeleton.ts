/** Skelettet. I bindposen är alla ben orienterade som modellrymden, vilket gör poserna lätta att räkna på. */
import * as THREE from 'three';
import { NB, PARENT, type Body } from './body.ts';

export function makeSkeleton(b: Body): { root: THREE.Bone; bones: THREE.Bone[]; skel: THREE.Skeleton } {
  const bones = Array.from({ length: NB }, () => { const o = new THREE.Bone(); o.matrixAutoUpdate = false; return o; }); const inv: THREE.Matrix4[] = [];
  for (let i = 0; i < NB; i++) { const p = PARENT[i]!, J = b.J[i]!; const q = p < 0 ? [0, 0, 0] : b.J[p]!; bones[i]!.position.set(J[0]! - q[0]!, J[1]! - q[1]!, J[2]! - q[2]!); bones[i]!.updateMatrix(); if (p >= 0) bones[p]!.add(bones[i]!); inv.push(new THREE.Matrix4().makeTranslation(-J[0]!, -J[1]!, -J[2]!)); }
  return { root: bones[0]!, bones, skel: new THREE.Skeleton(bones, inv) };
}
