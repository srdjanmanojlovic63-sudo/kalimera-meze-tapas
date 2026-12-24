import { BARE, half } from '../../shared/world/exterior.ts';
import * as THREE from 'three';
import type { MapData } from '../../shared/world/types.ts';
import { GROUNDS } from '../../shared/world/types.ts';
import { groundHeight, groundKindAt } from '../../shared/world/map.ts';
import { hash2 } from '../../shared/rng.ts';
import { G, GLSL_COMMON, GLSL_LIGHT, type Uniforms } from './glsl.ts';
import { L } from './geo.ts';
import { flowerGeometry, grassGeometry } from './nature.ts';

const LOOK: Record<string, [number, number, number]> = { // färg, lager, råhet
  grass: [0x546d40, L.grass, 1], forest: [0x6c6a46, L.forest, 1], dirt: [0x94775a, L.dirt, 1], gravel: [0xa39a8c, L.gravel, 1], sand: [0xd8c298, L.sand, 1], rock: [0x9f9a92, L.rock, 1],
  asphalt: [0x6c7076, L.asphalt, 0.9], walk: [0xa9a59c, L.paving, 0.85], cobble: [0xa49a8c, L.cobble, 0.8], field: [0x9c8452, L.field, 1], concrete: [0x87888a, L.concrete, 0.88],
};

export function terrainMeshes(m: MapData): THREE.Mesh[] {
  const gt = new THREE.DataTexture(new Uint8Array(m.ground), m.gn, m.gn, THREE.RedFormat, THREE.UnsignedByteType); gt.magFilter = gt.minFilter = THREE.NearestFilter; gt.unpackAlignment = 1; gt.needsUpdate = true;
  const lin = (c: number) => { const f = (s: number) => { const v = ((c >> s) & 255) / 255; return v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878); }; return new THREE.Vector3(f(16), f(8), f(0)); };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...(G as Uniforms), uGround: { value: gt }, uGC: { value: GROUNDS.map((k) => lin(LOOK[k]![0])) }, uGL: { value: GROUNDS.map((k) => LOOK[k]![1]) }, uGR: { value: GROUNDS.map((k) => LOOK[k]![2]) } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform sampler2DArray uAlb,uNrm; uniform float uTile[40]; uniform sampler2D uGround; uniform vec3 uGC[11]; uniform float uGL[11]; uniform float uGR[11];
      varying vec3 vP; varying vec3 vN;
      void main(){
        if(vP.y<uClipY) discard;
        vec3 Ng=normalize(vN), V=normalize(cameraPosition-vP); float dist=distance(cameraPosition,vP);
        vec2 dx=dFdx(vP.xz), dy=dFdy(vP.xz);
        vec2 jit=(texture(uNoise,vP.xz*.071).rg-.5)*2.2+(texture(uNoise,vP.xz*.31).gb-.5)*.7;
        vec2 g=vP.xz+jit+299.5, i=floor(g), f=fract(g); 
        vec3 A=vec3(0.); vec2 nn=vec2(0.); float R=0.,H=0.,W=0.; float wetable=0.;
        int prev=-1; vec4 pa=vec4(0.), pn=vec4(0.);
        for(int q=0;q<4;q++){ vec2 o=vec2(float(q&1),float(q>>1)); float w=(q==0?(1.-f.x)*(1.-f.y):q==1?f.x*(1.-f.y):q==2?(1.-f.x)*f.y:f.x*f.y); if(w<.004) continue;
          int k=int(texelFetch(uGround,ivec2(clamp(i+o,0.,599.)),0).r*255.+.5); if(k!=prev){ float la=uGL[k]; float tl=uTile[int(la+.5)]; pa=textureGrad(uAlb,vec3(vP.xz*tl,la),dx*tl,dy*tl); pn=textureGrad(uNrm,vec3(vP.xz*tl,la),dx*tl,dy*tl); prev=k; }
          w*=.06+pow(pa.a,3.)*1.6; A+=uGC[k]*pa.rgb*w; nn+=(pn.xy*2.-1.)*w; R+=uGR[k]*pn.b*w; H+=pa.a*w; wetable+=((k==6||k==7||k==8||k==10)?1.:k<2?.2:.45)*w; W+=w; }
        A/=W; nn/=W; R/=W; H/=W; wetable/=W;
        // Branter: berg i triplanar projektion
        float cl=smoothstep(.80,.66,Ng.y+(texture(uNoise,vP.xz*.05).r-.5)*.16);
        if(cl>.01){ float tl=uTile[18]*.7; vec2 cu=abs(Ng.x)>abs(Ng.z)?vP.zy:vP.xy; vec2 cdx=dFdx(cu),cdy=dFdy(cu); vec4 ra=textureGrad(uAlb,vec3(cu*tl,18.),cdx*tl,cdy*tl), rn=textureGrad(uNrm,vec3(cu*tl,18.),cdx*tl,cdy*tl); A=mix(A,uGC[5]*ra.rgb*vec3(.9,.92,.98),cl); nn=mix(nn,(rn.xy*2.-1.)*1.2,cl); R=mix(R,1.,cl); }
        float exposed=smoothstep(.25,.6,texture(uVolN,(vP+Ng*.85-uVolMin)*uVolInv).a); float up=smoothstep(.7,.96,Ng.y);
        float wet=uWet*exposed*up; float pnz=texture(uNoise,vP.xz*.031).r*.7+texture(uNoise,vP.xz*.009+.4).g*.5; float pud=smoothstep(.68-.14*uWet,.80-.12*uWet,pnz+(.5-H)*.22)*wet*wetable*smoothstep(.93,.985,Ng.y);
        float nd=(1.-smoothstep(40.,130.,dist)*.8)*mix(1.,.3,pud); vec3 N=normalize(Ng+vec3(nn.x,0.,-nn.y)*nd*.95);
        A=grassTone(A*1.25,vP.xz);
        float ro=clamp(R*1.25*.95,.05,1.); A*=mix(1.,.55,wet*wetable); ro=mix(ro,.35,wet*.7*wetable); ro=mix(ro,.05,pud);
        Surf s; s.a=A; s.n=N; s.ng=Ng; s.r=ro; s.m=0.; s.ao=mix(1.,.45+.7*H,.55); s.e=vec3(0.); s.sss=.12; s.rim=.12; s.spec=1.; float sk; vec3 c=shade(s,vP,V,sk);
        if(uReflOn>.5&&uPass<.5&&vP.y<.4&&vP.y>-.4&&pud+wet>.05&&wetable>.8){ vec4 q=texture(uNoise,vP.xz); (void(q)); }
        c=fogged(c,vP,cameraPosition); gl_FragColor=vec4(max(c,0.),1.);
      }`.replace('{ vec4 q=texture(uNoise,vP.xz); (void(q)); }', '{ c*=1.; }'),
  });
  const out: THREE.Mesh[] = [], C = 30, N = m.n - 1;
  const h = (i: number, j: number) => m.heights[Math.min(N, Math.max(0, j)) * m.n + Math.min(N, Math.max(0, i))]!;
  for (let cj = 0; cj < N; cj += C) for (let ci = 0; ci < N; ci += C) {
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) { const a = ci + i, b = cj + j; const nx = h(a - 1, b) - h(a + 1, b), nz = h(a, b - 1) - h(a, b + 1), l = Math.hypot(nx, 4, nz); pos.push(a * 2 - 300, h(a, b), b * 2 - 300); nor.push(nx / l, 4 / l, nz / l); }
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const x = (ci + i) * 2 - 300, z = (cj + j) * 2 - 300; if (x >= -131 && x + 2 <= 131 && z >= 9 && z + 2 <= 206) continue; const k = j * (C + 1) + i; if (h(ci + i, cj + j) < -5.5 && h(ci + i + 1, cj + j + 1) < -5.5) continue; if ((i + j) & 1) idx.push(k, k + C + 1, k + 1, k + 1, k + C + 1, k + C + 2); else idx.push(k, k + C + 1, k + C + 2, k, k + C + 2, k + 1); }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); g.computeBoundingSphere();
    const me = new THREE.Mesh(g, mat); me.matrixAutoUpdate = false; out.push(me);
  }
  return out;
}

/** Grästuvor som följer kameran. */
export const GRASS_COL = (() => { const f = (s: number) => { const v = ((LOOK.grass![0] >> s) & 255) / 255; return v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878); }; return new THREE.Vector3(f(16), f(8), f(0)); })();
export class GrassField {
  /** Golv, vatten och trampad jord från det som står på marken, i ett grovt rutnät. */
  private bare = new Map<number, { x: number; z: number; c: number; n: number; hx: number; hz: number }[]>();
  meshes: THREE.InstancedMesh[] = []; private cx = 1e9; private cz = 1e9; radius = 44; private step = 0.82; /** sant där något är byggt på marken, så att gräset inte växer genom golvet */ cut: ((x: number, y: number, z: number) => boolean) | null = null;
  constructor(private m: MapData, mat: THREE.Material, scene: THREE.Object3D) {
    for (const p of m.props) { const h = half(BARE, p); if (!h) continue; const q = { x: p.x, z: p.z, c: Math.cos(p.r), n: Math.sin(p.r), hx: h[0], hz: h[1] }, R = Math.hypot(h[0], h[1]); for (let i = Math.floor((p.x - R) / 8); i <= Math.floor((p.x + R) / 8); i++) for (let k = Math.floor((p.z - R) / 8); k <= Math.floor((p.z + R) / 8); k++) { const id = i * 4096 + k, L = this.bare.get(id); if (L) L.push(q); else this.bare.set(id, [q]); } }
    for (let v = 0; v < 4; v++) { const im = new THREE.InstancedMesh(v < 2 ? grassGeometry(v) : flowerGeometry(v - 2), mat, v < 2 ? 9000 : 900); im.frustumCulled = false; im.count = 0; this.meshes.push(im); scene.add(im); }
  }
  private isBare(x: number, z: number): boolean { for (const q of this.bare.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) ?? []) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.n) < q.hx && Math.abs(dx * q.n + dz * q.c) < q.hz) return true; } return false; }
  setRadius(r: number) { this.radius = r; this.cx = 1e9; for (const m of this.meshes) m.visible = r > 0; }
  /** Något byggdes eller revs: rita om vid nästa bildruta. */
  refresh(): void { this.cx = 1e9; }
  update(x: number, z: number): void {
    if (this.radius <= 0 || Math.hypot(x - this.cx, z - this.cz) < 6) return; this.cx = x; this.cz = z; const S = this.step, R = this.radius, n = [0, 0, 0, 0], near = this.m.shells.filter((q) => Math.hypot(q.x - x, q.z - z) < R + Math.hypot(q.w, q.d) / 2), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    for (let k = Math.floor((z - R) / S); k <= (z + R) / S; k++) for (let i = Math.floor((x - R) / S); i <= (x + R) / S; i++) {
      const r1 = hash2(i, k, 1), r2 = hash2(i, k, 2), px = (i + r1) * S, pz = (k + r2) * S, d = Math.hypot(px - x, pz - z); if (d > R) continue; const g = groundKindAt(this.m, px, pz); const r3 = hash2(i, k, 3); if (!(g === 'grass' ? r3 < 0.9 : g === 'forest' ? r3 < 0.3 : g === 'field' ? r3 < 0.5 : false)) continue;
      const y = groundHeight(this.m, px, pz); if (y < 0 && y > -0.02) { /* park */ } if (y < -0.3 || near.some((q) => { const c = Math.cos(q.yaw), w = Math.sin(q.yaw), dx = px - q.x, dz = pz - q.z; return Math.abs(dx * c - dz * w) < q.w / 2 + 0.2 && Math.abs(dx * w + dz * c) < q.d / 2 + 0.2; }) || this.isBare(px, pz) || this.cut?.(px, y, pz)) continue; const v = r3 < 0.45 ? 0 : 1; if (n[v]! >= 9000) continue; const sc = (0.7 + r1 * 0.7) * (1 - Math.max(0, d - R * 0.72) / (R * 0.28)) * (g === 'field' ? 1.3 : 1); p.set(px, y - 0.02, pz); e.set(0, r2 * 6.28, 0); q.setFromEuler(e); s.set(sc, sc * (0.7 + r2 * 0.6), sc); M.compose(p, q, s); const im = this.meshes[v]!; im.setMatrixAt(n[v]!, M); const t = hash2(Math.floor(px / 9), Math.floor(pz / 9), 7); if (g === 'field') col.setRGB(2.3, 1.35, 1.0); else if (g === 'forest') col.setRGB(1.05 + t * 0.2, 0.92 + r3 * 0.1, 0.95); else col.setRGB(0.90 + t * 0.22, 0.93 + r3 * 0.14, 0.88 + t * 0.12); im.setColorAt(n[v]!, col); n[v]!++;
      // Blommor växer i fläckar: en sort per fläck
      if (g !== 'grass' || d > R * 0.8) continue; const f1 = hash2(Math.floor(px / 7 + r1 * 0.5), Math.floor(pz / 7 + r2 * 0.5), 21); if (f1 > 0.34 || hash2(i, k, 9) > 0.30) continue; const kind = f1 < 0.09 ? 3 : 2; if (n[kind]! >= 900) continue; const fs = sc / Math.max(0.5, 0.7 + r1 * 0.7) * (0.8 + r3 * 0.45); s.set(fs, fs, fs); M.compose(p, q, s); const fm = this.meshes[kind]!; fm.setMatrixAt(n[kind]!, M);
      if (kind === 3) col.set(hash2(i, k, 12) < 0.75 ? 0x7a5ad0 : 0xe07ab4); else col.set(f1 < 0.19 ? 0xffffff : f1 < 0.27 ? 0xffd83a : 0x4a78e8); fm.setColorAt(n[kind]!, col); n[kind]!++;
    }
    this.meshes.forEach((im, v) => { im.count = n[v]!; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  }
}
