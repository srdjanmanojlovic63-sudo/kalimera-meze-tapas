/** Liten fotostudio: riktiga bilder av figurer till skaparens val och de sparade platserna. En bild i taget så att inget hackar. */
import * as THREE from 'three';
import type { Look } from '../../shared/data/look.ts';
import { atelje } from '../char/atelje.ts';
import { Character, type CharMats } from '../char/character.ts';
import { G } from '../render/glsl.ts';

export type Crop = 'head' | 'face' | 'neck' | 'bust' | 'body' | 'legs' | 'feet' | 'hand';
export interface Ask { L: Look; cop?: boolean; mask?: boolean; vest?: 0 | 1 | 2; crop: Crop; ry?: number; w: number; h: number }
/** Höjd på mitten (andel av kroppen), synlig höjd i meter och vridning */
const CR: Record<Crop, [number, number, number]> = { head: [0.925, 0.46, 0.42], face: [0.915, 0.30, 0.18], neck: [0.80, 0.34, 0.16], bust: [0.79, 0.78, 0.40], body: [0.505, 1.98, 0.34], legs: [0.27, 1.08, 0.45], feet: [0.05, 0.36, 0.85], hand: [0.47, 0.34, 0.6] };
interface Jobb { key: string; a: Ask; cb: ((c: HTMLCanvasElement) => void)[]; C?: Character }
const AT = new THREE.Vector3(0, 500, 0);
const TONE = 'varying vec2 vU; uniform sampler2D t; void main(){ vec4 q=texture2D(t,vU); float a=q.a; vec3 c=q.rgb/max(a,1e-3); float m=max(max(c.r,c.g),c.b); c*=(1.-exp(-m*1.05))/max(m,1e-4)*1.03; c=pow(max(c,0.),vec3(1./2.12)); gl_FragColor=vec4(c*a,a); }';

export class Portraits {
  private q: Jobb[] = []; private sys = new Map<string, Jobb>(); private klara: Jobb[] = []; private done = new Map<string, HTMLCanvasElement>(); private hdr: THREE.WebGLRenderTarget | null = null; private ldr: THREE.WebGLRenderTarget | null = null; private sc = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(16, 1, 0.5, 40); private qs = new THREE.Scene(); private qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private qm: THREE.ShaderMaterial;
  constructor(private r: THREE.WebGLRenderer, private mats: CharMats) { this.qm = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: TONE, depthTest: false, depthWrite: false, blending: THREE.NoBlending }); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.qm); m.frustumCulled = false; this.qs.add(m); }
  /** Beställer en bild. Samma nyckel återanvänds. */
  ask(key: string, a: Ask, cb: (c: HTMLCanvasElement) => void): void { const d = this.done.get(key); if (d) { cb(d); return; } const j = this.sys.get(key) ?? this.q.find((q) => q.key === key); if (j) j.cb.push(cb); else this.q.push({ key, a, cb: [cb] }); }
  /** Kastar beställningar som inte längre behövs. */
  clear(): void { this.q = []; for (const j of this.sys.values()) j.cb = []; }
  get busy(): boolean { return this.q.length + this.sys.size > 0; }
  /** En gång per bild: beställ figurer av ateljén och fota högst en av dem som blivit klara. Halva ateljén hålls ledig så att figuren i mitten går före. */
  tick(): void {
    while (this.q.length && this.sys.size < (atelje.plats / 2 || 1)) { const j = this.q.shift()!, a = j.a; this.sys.set(j.key, j); void Character.skapa(a.L, this.mats, { cop: a.cop, q: a.crop === 'body' ? 0.5 : 0.62, atlas: a.crop === 'body' ? 512 : 1024 }, { mask: a.mask, vest: a.vest ?? 0 }).then((C) => { j.C = C; this.klara.push(j); }, (e) => { console.error('porträtt', e); this.sys.delete(j.key); }); }
    const j = this.klara.shift(); if (!j) return; if (!j.cb.length) { this.sys.delete(j.key); j.C!.dispose(); return; }
    void this.shoot(j.a, j.C!).then((c) => { this.sys.delete(j.key); this.done.set(j.key, c); if (this.done.size > 400) this.done.delete(this.done.keys().next().value!); for (const f of j.cb) f(c); });
  }
  private async shoot(a: Ask, C: Character): Promise<HTMLCanvasElement> {
    const r = this.r, ss = 2, W = a.w * ss, H = a.h * ss; if (!this.hdr || this.hdr.width !== W || this.hdr.height !== H) { this.hdr?.dispose(); this.ldr?.dispose(); this.hdr = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, minFilter: THREE.LinearFilter }); this.ldr = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, depthBuffer: false }); }
    const P = C.pose; P.yaw = 0; P.dt = 1 / 30; for (let i = 0; i < 24; i++) C.animate(); C.group.position.copy(AT); this.sc.add(C.group); C.group.updateMatrixWorld(true);
    const [cy, vis, ry0] = CR[a.crop], ry = a.ry ?? ry0, Hh = C.fig.b.scale * 1.84, cam = this.cam; const T = new THREE.Vector3(AT.x, AT.y + Hh * cy, AT.z); if (a.crop === 'head' || a.crop === 'face' || a.crop === 'bust' || a.crop === 'neck') { C.headPos(T); T.y += a.crop === 'neck' ? -0.155 : a.crop === 'bust' ? -0.19 : a.crop === 'head' ? 0.075 : 0.055; }
    const d = (vis * (a.crop === 'body' ? C.fig.b.scale : 1)) / 2 / Math.tan((cam.fov * Math.PI) / 360); cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(T.x + Math.sin(ry) * d, T.y + d * 0.05, T.z - Math.cos(ry) * d); cam.lookAt(T); cam.updateMatrixWorld(true);
    // Studioljus: mjukt snett från vänster sett från kameran, kall kant bakifrån
    const keep: [{ value: unknown }, unknown][] = []; const S = (k: { value: unknown }, v: unknown) => { keep.push([k, k.value]); k.value = v; }; const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    S(G.uShOn, 0); S(G.uNight, 0); S(G.uWet, 0); S(G.uRain, 0); S(G.uPass, 0); S(G.uClipY, -9999); S(G.uCloud, 0); S(G.uSunDir, v(Math.sin(ry - 0.75), 0.62, -Math.cos(ry - 0.75)).normalize()); S(G.uSunCol, v(2.75, 2.57, 2.34)); S(G.uSky, v(0.74, 0.86, 1.03)); S(G.uHor, v(0.55, 0.60, 0.70)); S(G.uGnd, v(0.41, 0.34, 0.30)); S(G.uFog, new THREE.Vector4(0, 0.03, 0, 0)); S(G.uCamP, cam.position.clone()); S(G.uDLn, 2);
    const dl = [G.uDLp, G.uDLc, G.uDLd].map((q) => q.value.slice(0, 2).map((w) => w.clone())); const put = (i: number, p: THREE.Vector3, rad: number, c: [number, number, number]) => { G.uDLp.value[i]!.set(p.x, p.y, p.z, rad); G.uDLc.value[i]!.set(c[0], c[1], c[2], 0); G.uDLd.value[i]!.set(0, 0, 0, -2); }; const R = v(Math.cos(ry), 0, Math.sin(ry)), B = v(-Math.sin(ry), 0, Math.cos(ry)); put(0, T.clone().addScaledVector(R, 0.9).addScaledVector(B, 0.7).add(v(0, 0.5, 0)), 4, [1.1, 2.6, 4.2]); put(1, T.clone().addScaledVector(R, -1.0).addScaledVector(B, 0.6).add(v(0, 0.3, 0)), 4, [3.6, 1.5, 0.7]);
    const old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), ac = r.autoClear; r.setClearColor(0, 0); r.autoClear = false; r.setRenderTarget(this.hdr); r.clear(true, true, false); r.render(this.sc, cam); this.qm.uniforms.t!.value = this.hdr.texture; r.setRenderTarget(this.ldr); r.clear(true, false, false); r.render(this.qs, this.qc); const px = new Uint8Array(W * H * 4), hamtad = r.readRenderTargetPixelsAsync(this.ldr!, 0, 0, W, H, px);
    r.setRenderTarget(old); r.setClearColor(cc, ca); r.autoClear = ac; for (const [k, q] of keep) k.value = q; [G.uDLp, G.uDLc, G.uDLd].forEach((q, i) => dl[i]!.forEach((w, j) => q.value[j]!.copy(w))); this.sc.remove(C.group); C.dispose(); await hamtad;
    const c1 = document.createElement('canvas'); c1.width = W; c1.height = H; const x1 = c1.getContext('2d')!, im = x1.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 0; i < im.data.length; i += 4) { const al = im.data[i + 3]!; if (al && al < 255) for (let j = 0; j < 3; j++) im.data[i + j] = Math.min(255, (im.data[i + j]! * 255) / al); } x1.putImageData(im, 0, 0); const c2 = document.createElement('canvas'); c2.width = a.w; c2.height = a.h; const x2 = c2.getContext('2d')!; x2.imageSmoothingQuality = 'high'; x2.drawImage(c1, 0, 0, a.w, a.h); return c2;
  }
}
