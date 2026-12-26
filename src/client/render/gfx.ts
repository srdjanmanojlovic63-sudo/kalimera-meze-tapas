/** Renderarens nav: kamera, ljus, speglingar, skuggor, post och kvalitetsnivåer. */
import * as THREE from 'three';
import type { MapData } from '../../shared/world/types.ts';
import { Takt } from './takt.ts';
import { G, INNE, MAX_DL, makeNoiseTexture } from './glsl.ts';
import { LampSkugga } from './lampskugga.ts';
import { buildTextures } from './textures.ts';
import { buildModelTextures } from '../models/pack.ts';
import { buildSew } from '../char/sewtex.ts';
import { WorldView } from './world.ts';
import { LightVolume } from './lightvol.ts';
import { clamp, damp, lerp, smooth } from '../../shared/math.ts';
import { ShadowPass } from './shadow.ts';
import { PostFX } from './post.ts';
import { GRADE, setEnvironment } from './env.ts';
import { Fixtures } from './fixtures.ts';
import { Byten } from './byten.ts';
import { glassMaterial } from './materials.ts';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export interface DynLight { x: number; y: number; z: number; r: number; c: [number, number, number]; dir?: [number, number, number]; cos?: number; pri?: number; /** hur mycket den syns i dis, rök och regn: 1 = som vanligt */ dis?: number; /** lampa i ett hus: sakens id. Ljuset stannar vid husets väggar och golv */ hus?: number; /** lyser bara neråt */ ned?: boolean; /** strålkastare som når långt: avtar långsammare */ lang?: boolean }
interface QSet { shadow: number; dist: number; msaa: number; ao: boolean; vol: boolean; refl: number; grass: number; tex: number; lod: number; low: number; scale: number }
export const QUALITY: Record<Quality, QSet> = {
  low: { shadow: 2048, dist: 0.7, msaa: 0, ao: false, vol: false, refl: 0, grass: 16, tex: 256, lod: 45, low: 1, scale: 0.8 },
  medium: { shadow: 3072, dist: 0.85, msaa: 2, ao: true, vol: true, refl: 0.35, grass: 26, tex: 512, lod: 65, low: 0, scale: 0.9 },
  high: { shadow: 4096, dist: 1, msaa: 4, ao: true, vol: true, refl: 0.5, grass: 44, tex: 512, lod: 85, low: 0, scale: 1 },
  ultra: { shadow: 6144, dist: 1.15, msaa: 4, ao: true, vol: true, refl: 0.66, grass: 56, tex: 1024, lod: 120, low: 0, scale: 1 },
};

/** Klädernas upplösning följer texturerna i övrigt. */
const sewK = (tex: number) => (tex >= 1024 ? 1 : tex >= 512 ? 0.75 : 0.5);
export class Gfx {
  r: THREE.WebGLRenderer; cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.08, 1100); scene: THREE.Scene; world: WorldView; vol: LightVolume; shadow: ShadowPass; post: PostFX; fix!: Fixtures; byten!: Byten; glass = glassMaterial();
  /** hur långt ljuset når från varje lampa i husen */ lampor = new LampSkugga(); lights: DynLight[] = []; q: QSet = QUALITY.high; quality: Quality = 'high'; hour = 12; rain = 0; wet = 0; cloud = 0.3; time = 0;
  scale = 1; dynamic = true; /** menyns lilla scen ritas i full skärpa även på låg grafik, om datorn hinner */ private full = false; menyOk = true; private takt = new Takt(); private rRT: THREE.WebGLRenderTarget | null = null; private rCam = new THREE.PerspectiveCamera(); private cssW = 1; private cssH = 1; private tq = 0;
  /** Objekt som döljs i speglingen (t.ex. HUD-hjälpare). */
  noReflect: THREE.Object3D[] = [];
  /** Satt när kameran är nere i en tunnel: bara de här sakerna ritas, i mörker och utan väder. */
  under: Set<THREE.Object3D> | null = null; private tomt: THREE.Data3DTexture | null = null;

  constructor(public canvas: HTMLCanvasElement, public m: MapData, quality: Quality = 'high') {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: false });
    this.r.autoClear = false; this.r.info.autoReset = false; this.r.setPixelRatio(1); this.quality = quality; this.q = QUALITY[quality];
    this.world = new WorldView(m); this.scene = this.world.scene; this.vol = new LightVolume(m, this.r); this.shadow = new ShadowPass(this.r); this.post = new PostFX(this.r);
    this.r.setClearColor(0, 1);
  }
  async build(progress: (t: string, p: number) => void): Promise<void> {
    const tick = () => new Promise<void>((r) => setTimeout(r, 0));
    const ark = buildSew(sewK(this.q.tex)); /* sys i bakgrunden medan staden byggs */ G.uNoise.value = makeNoiseTexture(); progress('Målar texturer', 0.1); await tick(); this.tq = this.q.tex; buildTextures(this.r, this.q.tex); progress('Hämtar modeller', 0.18); await buildModelTextures(this.r, this.q.tex >= 512 ? 1024 : 512);
    progress('Bygger Norrhamn', 0.22); await tick(); this.world.build(); progress('Hänger dörrar', 0.55); await tick();
    this.fix = new Fixtures(this.m, { world: this.world.mat.world, glass: this.glass, depth: this.world.mat.depth }); this.scene.add(this.fix.group); const w = this.world.mat; this.byten = new Byten(this.m, { world: w.world, glass: this.glass, depth: w.depth, sig: w.sig }, this.world.signs); this.scene.add(this.byten.group);
    progress('Tänder gatlyktorna', 0.6); await tick(); this.vol.bake(); this.apply(this.quality); progress('Syr kläder', 0.95); await ark; progress('Klart', 1);
  }
  apply(q: Quality): void {
    this.quality = q; const s = (this.q = QUALITY[q]); if (this.tq && this.tq !== s.tex) { this.tq = s.tex; buildTextures(this.r, s.tex); void buildSew(sewK(s.tex)); void buildModelTextures(this.r, s.tex >= 512 ? 1024 : 512); }
    this.shadow.setDistance(s.dist); this.shadow.setSize(s.shadow); this.post.opt = { ao: s.ao, vol: s.vol, bloom: true, msaa: this.full ? Math.max(2, s.msaa) : s.msaa, sharpen: true }; this.world.grass.setRadius(s.grass); this.world.lodDist = s.lod; this.world.finSkugga = s.lod >= 85; this.world.spegelR = s.lod >= 85 ? 220 : 130; this.world.nara = s.low ? 0.14 : s.lod < 85 ? 0.22 : 0.26; this.shadow.glest = s.low > 0; G.uLow.value = s.low; this.scale = Math.min(this.scale, 1); this.resize(this.cssW, this.cssH);
  }
  meny(p: boolean): void { p = p && this.menyOk; if (this.full === p) return; this.full = p; this.post.opt.msaa = p ? Math.max(2, this.q.msaa) : this.q.msaa; if (this.cssW > 1) this.fit(); }
  resize(w: number, h: number, dpr = Math.min(window.devicePixelRatio || 1, 2)): void {
    this.cssW = w; this.cssH = h; const k = dpr; this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k); this.r.setViewport(0, 0, this.canvas.width, this.canvas.height); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.fit();
  }
  private fit(): void {
    const k = this.scale * (this.full ? 1 : this.q.scale), w = Math.round(this.canvas.width * k), h = Math.round(this.canvas.height * k); this.post.setSize(w, h);
    if (this.q.refl) { const rw = Math.round(w * this.q.refl), rh = Math.round(h * this.q.refl); if (!this.rRT || this.rRT.width !== rw || this.rRT.height !== rh) { this.rRT?.dispose(); this.rRT = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); G.uRefl.value = this.rRT.texture; } }
    else { this.rRT?.dispose(); this.rRT = null; }
  }
  /** Bygger grafikprogrammen för material som inte har synts än, så att bilden inte stannar första gången. true = ritas i många exemplar. */
  varma(l: [THREE.Material, boolean][]): void {
    const s = new THREE.Scene(), g = new THREE.BoxGeometry(), vit = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); for (const [m, inst] of l) { for (const u of Object.values((m as THREE.ShaderMaterial).uniforms ?? {})) if ((u.value as THREE.CanvasTexture | null)?.isCanvasTexture) this.r.initTexture(u.value as THREE.Texture); if (!inst) s.add(new THREE.Mesh(g, m)); else for (const c of [vit, null]) { const o = new THREE.InstancedMesh(g, m, 1); o.instanceColor = c; s.add(o); } }
    const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.post.hdr); this.r.compile(s, this.cam); this.r.setRenderTarget(old);
  }
  /** Startar bygget av alla grafikprogram på en gång, så att drivrutinen kan göra dem samtidigt i stället för ett i taget. */
  async kompilera(): Promise<void> {
    if (!this.r.extensions.has('KHR_parallel_shader_compile')) return; /* då finns inget att vinna */
    const sk = new Map<string, [THREE.Material, boolean]>(); this.scene.traverse((o) => { const d = o.userData.depth as THREE.Material | undefined, i = !!(o as THREE.InstancedMesh).isInstancedMesh; if (d && !(o as THREE.SkinnedMesh).isSkinnedMesh) sk.set(d.uuid + i, [d, i]); }); this.varma([...sk.values()]);
    const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.post.hdr); const k = this.r.compileAsync(this.scene, this.cam); this.r.setRenderTarget(old); await k;
  }
  /** Skickar stadens alla modeller till grafikkortet under laddningen, så att det inte hackar när man vänder sig om. Bara en triangel av varje ritas. */
  skicka(): void {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=vec4(position*1e-6-vec3(2.,2.,0.),1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }', depthTest: false, depthWrite: false }), G2 = new Set<THREE.BufferGeometry>(), rt = new THREE.WebGLRenderTarget(4, 4);
    this.scene.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && !(q as THREE.SkinnedMesh).isSkinnedMesh && !(q.geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry && q.geometry.getAttribute('position') && q.geometry.drawRange.count === Infinity) G2.add(q.geometry); });
    for (const g of G2) { g.setDrawRange(0, 3); const o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o); } const old = this.r.getRenderTarget(); this.r.setRenderTarget(rt); this.r.render(s, this.cam); this.r.setRenderTarget(old); for (const g of G2) g.setDrawRange(0, Infinity); rt.dispose(); m.dispose();
  }
  private pickLights(): void {
    const p = this.cam.position; const l = this.lights.map((x) => ({ x, k: (x.pri ?? 0) * 100 + (x.c[0] + x.c[1] + x.c[2]) * x.r / (1 + Math.max(0, Math.hypot(x.x - p.x, x.y - p.y, x.z - p.z) - x.r * 0.5) ** 1.5) })).sort((a, b) => b.k - a.k).slice(0, MAX_DL);
    G.uDLn.value = l.length; l.forEach(({ x }, i) => { const hem = x.hus !== undefined && (!x.dir || x.ned), R = hem ? x.r / INNE : x.r, k = x.hus === undefined ? -1 : this.lampor.lager(x.hus, x.x, x.y, x.z, R, !!x.ned), p = k === -2 ? 0 : 1; G.uDLp.value[i]!.set(x.x, x.y, x.z, k < 0 ? x.r : R); G.uDLs.value[i] = k < 0 ? (x.lang ? -2 : -1) : k + (hem ? (this.lampor.ute(k) ? 300 : x.ned ? 200 : 100) : 0); G.uDLc.value[i]!.set(x.c[0] * p, x.c[1] * p, x.c[2] * p, 1 - (x.dis ?? 1)); if (x.dir) { const n = Math.hypot(...x.dir) || 1; G.uDLd.value[i]!.set(x.dir[0] / n, x.dir[1] / n, x.dir[2] / n, x.cos ?? 0.85); } else G.uDLd.value[i]!.set(0, 0, 0, -2); });
  }
  private reflect(): void {
    const c = this.cam, f = c.getWorldDirection(new THREE.Vector3()); /* havet syns bara om blicken når söderut */ const hav = c.position.z > 120 && f.z > -Math.sin(Math.min(1.5, Math.atan(Math.tan((c.fov * Math.PI) / 360) * Math.hypot(1, c.aspect)))) * 1.02, on = !!this.rRT && (G.uWet.value > 0.02 || hav); G.uReflOn.value = on ? 1 : 0; if (!on || this.cam.position.y < 0.05) { G.uReflOn.value = 0; return; }
    const v = this.rCam; const up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion);
    v.position.set(c.position.x, -c.position.y, c.position.z); v.up.set(up.x, -up.y, up.z); const t = new THREE.Vector3(c.position.x + f.x, -(c.position.y + f.y), c.position.z + f.z); v.lookAt(t); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrixInverse.copy(c.projectionMatrixInverse); v.updateMatrixWorld(true); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    G.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    G.uPass.value = 1; G.uClipY.value = 0.03; const hide = [this.world.water, this.world.rain, ...this.world.grass.meshes, ...this.world.terrain, ...this.noReflect].filter((o) => o.visible); for (const o of hide) o.visible = false; this.world.detail(1);
    const old = G.uRefl.value; G.uRefl.value = null; const ro = G.uReflOn.value; G.uReflOn.value = 0; this.r.setRenderTarget(this.rRT); this.r.clear(true, true, false); this.r.render(this.scene, v); G.uRefl.value = old; G.uReflOn.value = ro;
    for (const o of hide) o.visible = true; this.world.detail(0); G.uPass.value = 0; G.uClipY.value = -9999;
  }
  /** Under jord finns varken sol, himmel eller stadens lampor. Bara det egna ljuset och ett svagt, varmt mörker med damm i luften. */
  private morker(): () => void {
    if (!this.tomt) { const t = new THREE.Data3DTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, 1); t.needsUpdate = true; this.tomt = t; } const n = G.uVolN.value, a = G.uVolA.value, mi = G.uVolMin.value.clone(), iv = G.uVolInv.value.clone(), p = this.cam.position; G.uVolN.value = G.uVolA.value = this.tomt; G.uVolMin.value.set(p.x - 200, p.y - 200, p.z - 200); G.uVolInv.value.setScalar(1 / 400);
    G.uSunCol.value.set(0, 0, 0); G.uSky.value.set(0.026, 0.034, 0.05); G.uHor.value.set(0.026, 0.031, 0.043); G.uGnd.value.set(0.024, 0.023, 0.027); G.uZen.value.set(0.02, 0.015, 0.012); G.uHaze.value.set(0.03, 0.022, 0.016); G.uFogCol.value.set(0.007, 0.0085, 0.012); G.uFogSun.value.set(0, 0, 0); G.uFog.value.set(0.02, 0.0001, 0, 0); G.uHal.value.w = 0; G.uNight.value = 1; G.uWet.value = G.uRain.value = G.uCloud.value = G.uMoln.value = G.uAurora.value = 0; G.uShOn.value = 0; G.uReflOn.value = 0; GRADE.exposure.value = 1.15; GRADE.sat.value = 1; GRADE.tint.value.set(1.03, 1, 0.96);
    const gomda = this.scene.children.filter((o) => o.visible && !this.under!.has(o)); for (const o of gomda) o.visible = false; return () => { for (const o of gomda) o.visible = true; G.uShOn.value = 1; G.uVolN.value = n; G.uVolA.value = a; G.uVolMin.value.copy(mi); G.uVolInv.value.copy(iv); };
  }
  /** Ögat vänjer sig: i ett upplyst rum på natten sänks exponeringen till dagens nivå, annars fräts lampljuset ut. I ett släckt hus höjs den, så att man ser vad man gör. -1 = ställ in direkt. */
  oga = -1; ogaPa = true; private morkt = 0;
  private vanj(dt: number): void {
    const p = this.cam.position, v = this.vol, L = v.sample(p.x, p.y, p.z, G.uNight.value) / 3, H = v.skyAt(p.x, p.y, p.z), k = this.ogaPa ? smooth(0.18, 1, L) * (1 - clamp(H * 2.2 - 0.2, 0, 1)) : 0, m = this.ogaPa ? (1 - smooth(0.05, 0.32, H)) * (1 - smooth(0.06, 0.3, L)) : 0, d = Math.min(dt, 0.1); this.morkt = this.oga < 0 || Math.abs(m - this.morkt) < 0.002 ? m : damp(this.morkt, m, m > this.morkt ? 1.6 : 3.5, d); this.oga = this.oga < 0 || Math.abs(k - this.oga) < 0.002 ? k : damp(this.oga, k, 2.4, d);
    if (this.morkt > 0) GRADE.exposure.value *= 1 + this.morkt * (0.6 + 0.6 * G.uNight.value);
    if (this.oga <= 0) return; const e = GRADE.exposure, s = GRADE.sat; e.value = lerp(e.value, Math.min(e.value, 0.88), this.oga); s.value = lerp(s.value, Math.min(s.value, 1.06), this.oga);
  }
  render(dt: number): void {
    this.time += dt; G.uTime.value = this.time; setEnvironment(this.hour, this.rain, this.wet, this.cloud); this.vanj(dt); this.cam.updateMatrixWorld(true); G.uCamP.value.copy(this.cam.position); this.cam.getWorldDirection(G.uCamF.value); this.lampor.steg(dt); this.pickLights(); this.world.rain.visible = this.rain > 0.02;
    this.r.info.reset(); this.world.update(this.cam.position); this.byten.update(dt, this.cam.position, this.world.lodDist); this.world.critters.update(dt, this.cam.position, this.hour); this.scene.updateMatrixWorld(); const upp = this.under ? this.morker() : null; if (!upp) { this.shadow.render(this.scene, this.cam); this.reflect(); }
    this.r.setRenderTarget(this.post.hdr); this.r.clear(true, true, false); G.uMs.value = this.post.opt.msaa > 0 ? 1 : 0; this.r.render(this.scene, this.cam); G.uMs.value = 0; this.post.render(this.cam); upp?.();
    if (this.dynamic && dt > 0) { const k = this.takt.steg(dt, this.scale); if (k !== this.scale) { this.scale = k; this.fit(); } }
  }
}
