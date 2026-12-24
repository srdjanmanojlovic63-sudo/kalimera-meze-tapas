/**
 * Färdiga 3D-modeller med egna texturer. De ligger i pack/*.mdl (gjorda med tools/modell.mjs) och bäddas in i spelet.
 * Alla texturer samlas i två texturlager som världsmaterialet läser, så en modell kan läggas direkt i vilken Geo som helst.
 */
import * as THREE from 'three';
import data from 'models:pack';
import { G } from '../render/glsl.ts';

/** Materiallager från och med det här numret betyder färdig modell. */
export const MDL = 64;
export interface Mdl { n: string; nv: number; pos: Float32Array; nor: Int8Array; uv: Float32Array; ix: [Uint16Array, Uint16Array, Uint16Array]; lo: number[]; hi: number[]; lay: number; ro: number }
interface Head { n: string; nv: number; ni: [number, number, number]; lo: number[]; hi: number[]; s: number; ro: number; g: number; a: number; m: number; np: number }
interface Tile { x: number; y: number; l: number; s: number; np: number; a: Uint8Array; m: Uint8Array }

const M = new Map<string, Mdl>(), tiles: Tile[] = []; let layers = 0, ready: Promise<void> | null = null, size = 0, held: THREE.WebGLArrayRenderTarget[] = [];
export const mdl = (n: string): Mdl | undefined => M.get(n);
export const mdlNames = (): string[] => [...M.keys()];

const inflate = async (d: Uint8Array): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([d as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
/** Packar upp alla former. Måste vara klart innan världen byggs. */
export function loadModels(): Promise<void> { return (ready ??= unpack().catch((e) => { console.error('modeller', e); })); }
async function unpack(): Promise<void> {
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength), list: { h: Head; g: Uint8Array; a: Uint8Array; m: Uint8Array }[] = [];
  for (let p = 0; p + 4 <= data.length;) { const n = dv.getUint32(p, true), hl = dv.getUint32(p + 4, true), h = JSON.parse(new TextDecoder().decode(data.subarray(p + 8, p + 8 + hl))) as Head; let q = p + 8 + hl; const cut = (k: number) => data.subarray(q, (q += k)); list.push({ h, g: cut(h.g), a: cut(h.a), m: cut(h.m) }); p += 4 + n; }
  // Störst först: en 1024-bild fyller ett lager, fyra 512 eller sexton 256 delar på ett
  list.sort((a, b) => b.h.s - a.h.s || (a.h.n < b.h.n ? -1 : 1)); let cur = 1024, slot = 0;
  const raw = await Promise.all(list.map((q) => inflate(q.g)));
  list.forEach(({ h, a, m }, k) => {
    if (h.s !== cur) { const per = (1024 / cur) ** 2; if (slot % per) slot += per - (slot % per); slot = (slot / per) * (1024 / h.s) ** 2; cur = h.s; } const row = 1024 / cur, per = row * row, l = Math.floor(slot / per), i = slot % per, t: Tile = { x: (i % row) / row, y: Math.floor(i / row) / row, l, s: 1 / row, np: h.np, a, m }; slot++; tiles.push(t); layers = Math.max(layers, l + 1);
    const b = raw[k]!; let o = 0; const plane = (n: number): Uint16Array => { const v = new Uint16Array(n); let p = 0; for (let j = 0; j < n; j++) { const z = b[o + j]! | (b[o + n + j]! << 8); p = (p + ((z >>> 1) ^ -(z & 1))) & 0xffff; v[j] = p; } o += n * 2; return v; };
    const pos = new Float32Array(h.nv * 3), nor = new Int8Array(h.nv * 3), uv = new Float32Array(h.nv * 2); for (let c = 0; c < 3; c++) { const v = plane(h.nv), s = (h.hi[c]! - h.lo[c]!) / 65535; for (let j = 0; j < h.nv; j++) pos[j * 3 + c] = h.lo[c]! + v[j]! * s; } for (let c = 0; c < 3; c++) { const v = plane(h.nv); for (let j = 0; j < h.nv; j++) nor[j * 3 + c] = v[j]!; }
    const eps = 0.5 / 1024; for (let c = 0; c < 2; c++) { const v = plane(h.nv), at = c ? t.y : t.x; for (let j = 0; j < h.nv; j++) uv[j * 2 + c] = at + Math.min(t.s - eps, Math.max(eps, (v[j]! / 65535) * t.s)); }
    M.set(h.n, { n: h.n, nv: h.nv, pos, nor, uv, ix: [plane(h.ni[0]), plane(h.ni[1]), plane(h.ni[2])], lo: h.lo, hi: h.hi, lay: MDL + l, ro: h.ro });
  });
}

/** Målar modellernas bilder till texturlagren. px = lagrets storlek (1024 på hög, 512 på låg grafik). */
export async function buildModelTextures(r: THREE.WebGLRenderer, px: number): Promise<void> {
  await loadModels(); if (!layers || size === px) return; size = px;
  const make = (s: number) => { const rt = new THREE.WebGLArrayRenderTarget(s, s, layers, { depthBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, generateMipmaps: false }), t = rt.texture; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy()); t.colorSpace = THREE.NoColorSpace; return rt; };
  const A = make(px), B = make(px / 2), mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uT: { value: null }, uS: { value: null }, uNp: { value: 0 }, uMode: { value: 0 }, uBox: { value: new THREE.Vector4() } },
    vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; uniform vec4 uBox; void main(){ vUv=uv; gl_Position=vec4((uBox.xy+uv*uBox.zw)*2.-1.,0.,1.); }',
    fragmentShader: 'precision highp float; uniform sampler2D uT,uS; uniform float uNp; uniform int uMode; in vec2 vUv; out vec4 o; float g(float k){ return textureLod(uS,vec2(vUv.x,(k+clamp(vUv.y,.002,.998))/uNp),0.).r; } void main(){ o=uMode==0?vec4(texture(uT,vUv).rgb,uNp>4.5?g(4.):0.):uNp>.5?vec4(g(0.),g(1.),g(2.),g(3.)):vec4(.5,.5,1.,0.); }' });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; const sc = new THREE.Scene(), cam = new THREE.Camera(); sc.add(quad); const img = (d: Uint8Array) => createImageBitmap(new Blob([d as BlobPart], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const tex = (bm: ImageBitmap, mip: boolean) => { const t = new THREE.Texture(bm); t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; }, U = mat.uniforms;
  for (const [i, t] of tiles.entries()) {
    const [a, m] = await Promise.all([img(t.a), t.np ? img(t.m) : null]), ta = tex(a, true), tm = m && tex(m, false), old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; U.uT!.value = ta; U.uS!.value = tm; U.uNp!.value = t.np; U.uBox!.value.set(t.x, t.y, t.s, t.s);
    for (const [mode, rt] of [A, B].entries()) { U.uMode!.value = mode; rt.texture.generateMipmaps = i === tiles.length - 1; r.setRenderTarget(rt, t.l); r.render(sc, cam); }
    r.setRenderTarget(old); r.autoClear = ac; ta.dispose(); tm?.dispose(); a.close(); m?.close();
  }
  const old = held; held = [A, B]; G.uMdl.value = A.texture; G.uMdn.value = B.texture; for (const t of old) t.dispose(); quad.geometry.dispose(); mat.dispose();
}
