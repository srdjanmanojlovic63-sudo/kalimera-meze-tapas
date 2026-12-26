/** Kaskadskuggor i en atlas. Objekt med `userData.depth` kastar skugga, i de `userData.reach` närmaste kaskaderna (annars alla fyra) eller i just dem som `userData.kask` räknar upp. */
import * as THREE from 'three';
import { G } from './glsl.ts';

/** Kameralager per kaskad: 0–11, 11–32, 32–86 och 86–210 meter bort. */
export const CAST = [2, 4, 8, 16] as const;

export class ShadowPass {
  rt!: THREE.WebGLRenderTarget; private cams = [0, 1, 2, 3].map(() => { const c = new THREE.OrthographicCamera(); return c; });
  size = 0; splits = [11, 32, 86, 210]; enabled = true; private frame = 0; /** låg kvalitet: även den andra kaskaden ritas varannan bild */ glest = false; private last = new THREE.Vector3();
  constructor(private r: THREE.WebGLRenderer) { this.cams.forEach((c, i) => (c.layers.mask = CAST[i]!)); }
  setSize(s: number): void {
    if (s === this.size) return; this.size = s; this.rt?.dispose(); this.enabled = s > 0; G.uShOn.value = s > 0 ? 1 : 0; if (!s) return;
    const d = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(s, s, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }); this.rt.scissorTest = true;
    this.r.initRenderTarget(this.rt); /* skuggkartan finns på grafikkortet redan innan första skuggan ritas: porträtten använder samma shader */
    G.uShadow.value = d; G.uShPx.value = 1 / s; this.frame = 0;
  }
  setDistance(k: number): void { this.splits = [11 * k, 32 * k, 86 * k, 210 * k]; }
  private bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera): void {
    if (!this.enabled) return;
    const sun = G.uSunDir.value, r = this.r, H = this.size / 2; if (G.uSunCol.value.lengthSq() < 1e-4) { G.uShOn.value = 0; return; } G.uShOn.value = 1;
    const moved = this.last.distanceToSquared(sun) > 1e-3; if (moved) this.last.copy(sun);
    const f = new THREE.Vector3(); cam.getWorldDirection(f); const tanV = Math.tan((cam.fov * Math.PI) / 360), tanH = tanV * cam.aspect;
    G.uShS.value.set(this.splits[0]!, this.splits[1]!, this.splits[2]!, this.splits[3]!);
    // Byt till djupmaterial
    const swap: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
    scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.depth) { m.layers.mask = (m.layers.mask & 1) | ((m.userData.kask as number | undefined) ?? ((1 << ((m.userData.reach as number | undefined) ?? 4)) - 1) << 1); swap.push([m, m.material]); m.material = m.userData.depth as THREE.Material; } });
    const oldAuto = r.autoClear; r.autoClear = false; const pm = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false;
    const up = Math.abs(sun.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 4; i++) {
      // De yttre kaskaderna uppdateras mer sällan
      const every = i === 0 ? 1 : i === 1 ? (this.glest ? 2 : 1) : i === 2 ? (this.glest ? 4 : 2) : this.glest ? 8 : 4; if (this.frame > 4 && !moved && (this.frame + i) % every !== 0) continue;
      const n = i ? this.splits[i - 1]! * 0.92 : 0.1, e = this.splits[i]! * 1.08;
      // Omslutande sfär för delkonen
      const k2 = tanV * tanV + tanH * tanH; let cz = (n + e) * 0.5 * (1 + k2), R: number; if (cz > e) { cz = e; R = e * Math.sqrt(k2); } else R = Math.sqrt((cz - n) ** 2 + n * n * k2); R = Math.ceil(R * 4) / 4;
      const c = f.clone().multiplyScalar(cz).add(cam.position); const sc = this.cams[i]!; const tex = (2 * R) / H;
      sc.up.copy(up); sc.position.set(0, 0, 0); sc.lookAt(-sun.x, -sun.y, -sun.z); sc.updateMatrixWorld(true); const q = c.clone().applyMatrix4(sc.matrixWorldInverse); q.x = Math.round(q.x / tex) * tex; q.y = Math.round(q.y / tex) * tex; q.applyMatrix4(sc.matrixWorld);
      const back = 130; sc.position.copy(q).addScaledVector(sun, back); sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = back + R + 40; sc.updateProjectionMatrix(); sc.updateMatrixWorld(true);
      G.uShM.value[i]!.copy(this.bias).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse); G.uShT.value.setComponent(i, tex);
      const x = (i & 1) * H, y = (i >> 1) * H; this.rt.viewport.set(x, y, H, H); this.rt.scissor.set(x, y, H, H); r.setRenderTarget(this.rt); r.clear(false, true, false); r.render(scene, sc);
    }
    for (const [m, mat] of swap) m.material = mat; r.autoClear = oldAuto; scene.matrixWorldAutoUpdate = pm; r.setRenderTarget(null); this.frame++;
  }
}
