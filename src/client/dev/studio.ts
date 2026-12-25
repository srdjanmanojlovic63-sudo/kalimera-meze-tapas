/** Studio för granskning av figurer, vapen, bilar och byggdelar mot neutral bakgrund. */
import * as THREE from 'three';
import { G, makeNoiseTexture } from '../render/glsl.ts';
import { buildTextures } from '../render/textures.ts';
import { buildModelTextures } from '../models/pack.ts';
import { buildSew } from '../char/sewtex.ts';
import { ShadowPass } from '../render/shadow.ts';
import { PostFX } from '../render/post.ts';
import { setEnvironment } from '../render/env.ts';
import { depthMaterial, worldMaterial } from '../render/materials.ts';
import { Geo } from '../render/geo.ts';
import { loadFonts } from '../fonts.ts';
import { leafTexture } from '../render/nature.ts';
import { KINDS, type StudioCtx } from './subjects.ts';

interface Shot { k: string; o?: unknown; p?: [number, number, number]; t?: [number, number, number]; fov?: number; w?: number; h?: number; hour?: number; bg?: number; keep?: boolean; lights?: number; night?: boolean }
async function main(): Promise<void> {
  (window as unknown as Record<string, unknown>).lovark = () => (leafTexture().image as HTMLCanvasElement).toDataURL('image/png'); const cv = document.createElement('canvas'); document.body.appendChild(cv); await loadFonts(); const r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, stencil: false, depth: false, alpha: false }); r.autoClear = false; r.setPixelRatio(1);
  G.uNoise.value = makeNoiseTexture(); buildTextures(r, 256); await buildModelTextures(r, 1024); buildSew(1); G.uVolMin.value.set(1e6, 1e6, 1e6); const shadow = new ShadowPass(r), post = new PostFX(r); shadow.setSize(2048); shadow.setDistance(0.6); post.opt = { ao: true, vol: false, bloom: true, msaa: 4, sharpen: true };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 300), wm = worldMaterial(), dm = depthMaterial(); const g = new Geo(); g.m({ c: 0x767c88, l: 'flat', r: 0.9 }); g.box(60, 0.1, 60, 0, { y: -0.1 }); g.m({ c: 0x4a5264, l: 'flat', r: 1, f: 0 }); g.box(60, 24, 0.2, 0, { z: -9 }); const bg = new THREE.Mesh(g.build(), wm); scene.add(bg); const holder = new THREE.Group(); scene.add(holder);
  const w = window as unknown as Record<string, unknown>; const ctx: StudioCtx = { r, scene, holder, wm, dm, THREE };
  w.shot = async (s: Shot): Promise<string> => {
    if (!s.keep) { holder.clear(); await KINDS[s.k]!(ctx, s.o ?? {}); } const W = s.w ?? 900, H = s.h ?? 900; cv.width = W; cv.height = H; r.setViewport(0, 0, W, H); post.setSize(W, H); cam.aspect = W / H; cam.fov = s.fov ?? 30; cam.updateProjectionMatrix(); cam.position.set(...(s.p ?? [0.9, 1.6, 2.6])); cam.lookAt(...(s.t ?? [0, 1, 0])); cam.updateMatrixWorld(true); setEnvironment(s.hour ?? 16.2, 0, 0, 0.1); if (s.night) G.uNight.value = 1; G.uTime.value = 3;
    const L: [number, number, number, number, number, number, number][] = [[-2.6, 2.6, -1.6, 9, 1.0, 2.2, 5.0], [2.8, 2.2, -1.8, 9, 5.0, 1.4, 2.6], [1.8, 2.4, 3.4, 9, 2.2, 2.0, 1.8]]; const nl = s.lights ?? 3; G.uDLn.value = nl; L.slice(0, nl).forEach((q, i) => { G.uDLp.value[i]!.set(q[0], q[1], q[2], q[3]); G.uDLc.value[i]!.set(q[4], q[5], q[6], 0); G.uDLd.value[i]!.set(0, 0, 0, -2); }); G.uSunDir.value.set(0.55, 0.62, 0.56).normalize(); G.uSunCol.value.multiplyScalar(0.62); G.uSky.value.multiplyScalar(0.8); G.uHor.value.multiplyScalar(0.7); G.uCamP.value.copy(cam.position); cam.getWorldDirection(G.uCamF.value);
    scene.updateMatrixWorld(true); shadow.render(scene, cam); r.setRenderTarget(post.hdr); r.clear(true, true, false); G.uMs.value = post.opt.msaa > 0 ? 1 : 0; r.render(scene, cam); G.uMs.value = 0; post.render(cam); return cv.toDataURL('image/jpeg', 0.93);
  };
  w.ready = true;
}
main().catch((e) => { (window as unknown as Record<string, unknown>).fail = String(e?.stack ?? e); console.error(e); });
