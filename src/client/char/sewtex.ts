/** Lägger sömnadsarken (sew.ts) i en textur på grafikkortet. */
import * as THREE from 'three';
import { G } from '../render/glsl.ts';
import { atelje } from './atelje.ts';
import { sewPixels } from './sew.ts';

let tex: THREE.DataArrayTexture | null = null, storlek = 0;
/** k = upplösning: 1 ger 1024 bildpunkter runt ett plagg. Ateljén målar i bakgrunden; det gamla arket används tills det nya är klart. */
export async function buildSew(k: number, aniso = 4): Promise<void> {
  if (storlek === k) return; storlek = k; const { data, S, n } = (await atelje.ark(k)) ?? sewPixels(k), old = tex; if (storlek !== k) return; const t = (tex = new THREE.DataArrayTexture(data as Uint8Array<ArrayBuffer>, S, S, n)); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; G.uSew.value = t; old?.dispose();
}
