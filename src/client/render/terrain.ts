import { BARE, half } from '../../shared/world/exterior.ts';
import * as THREE from 'three';
import type { MapData } from '../../shared/world/types.ts';
import { GROUNDS } from '../../shared/world/types.ts';
import { groundHeight, groundKindAt } from '../../shared/world/map.ts';
import { hash2, noise2 } from '../../shared/rng.ts';
import { BERG_GLSL, G, GLSL_COMMON, GLSL_LIGHT, type Uniforms } from './glsl.ts';
import { L } from './geo.ts';
import { fernGeometry, bladeGeometry, flowerGeometry, grassGeometry, risGeometry } from './nature.ts';

const LOOK: Record<string, [number, number, number]> = { // färg, lager, råhet
  grass: [0x546d40, L.grass, 1], forest: [0x6c6a46, L.forest, 1], dirt: [0x94775a, L.dirt, 1], gravel: [0x8e8475, L.gravel, 1], sand: [0xcfb88e, L.sand, 1], rock: [0x9f9a92, L.rock, 1],
  asphalt: [0x5f6165, L.asphalt, 0.9], walk: [0xa9a59c, L.paving, 0.85], cobble: [0xa49a8c, L.cobble, 0.8], field: [0x9c8452, L.field, 1], concrete: [0x87888a, L.concrete, 0.88],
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
      uniform sampler2DArray uAlb,uNrm; uniform float uTile[44]; uniform sampler2D uGround; uniform vec3 uGC[11]; uniform float uGL[11]; uniform float uGR[11];
      varying vec3 vP; varying vec3 vN;
      ${BERG_GLSL}
      void main(){
        if(vP.y<uClipY||ihal(vP)) discard;
        vec3 Ng=normalize(vN), V=normalize(cameraPosition-vP); float dist=distance(cameraPosition,vP);
        vec2 dx=dFdx(vP.xz), dy=dFdy(vP.xz);
        vec2 jit=(texture(uNoise,vP.xz*.071).rg-.5)*2.2+(texture(uNoise,vP.xz*.31).gb-.5)*.7;
        vec2 g=vP.xz+jit+299.5, i=floor(g), f=fract(g); 
        vec3 A=vec3(0.); vec2 nn=vec2(0.); float R=0.,H=0.,W=0.,B=0.,F=0.; float wetable=0.;
        int prev=-1; vec4 pa=vec4(0.), pn=vec4(0.);
        for(int q=0;q<4;q++){ vec2 o=vec2(float(q&1),float(q>>1)); float w=(q==0?(1.-f.x)*(1.-f.y):q==1?f.x*(1.-f.y):q==2?(1.-f.x)*f.y:f.x*f.y); if(w<.004) continue;
          int k=int(texelFetch(uGround,ivec2(clamp(i+o,0.,599.)),0).r*255.+.5); if(k==5){ B+=w*.42; W+=w*.42; continue; } /* berget ritas en gång för sig, här nedanför */ if(k!=prev){ float la=uGL[k]; float tl=uTile[int(la+.5)]; pa=textureGrad(uAlb,vec3(vP.xz*tl,la),dx*tl,dy*tl); pn=textureGrad(uNrm,vec3(vP.xz*tl,la),dx*tl,dy*tl); prev=k; }
          w*=.06+pow(pa.a,3.)*1.6; A+=uGC[k]*pa.rgb*w; nn+=(pn.xy*2.-1.)*w*(k==6?.5:1.); R+=uGR[k]*pn.b*w; H+=pa.a*w; wetable+=((k==6||k==7||k==8||k==10)?1.:k<2?.2:.45)*w; W+=w; if(k==1) F+=w; }
        B/=max(W,1e-4); { float r=max(W*(1.-B),1e-4); A/=r; nn/=r; R/=r; H/=r; wetable/=r; F/=r; }
        // Mossa i mattor på skogsmarken
        if(F>.02){ float q=texture(uNoise,vP.xz*.037+.3).r+(texture(uNoise,vP.xz*.29).g-.5)*.42, m=smoothstep(.47,.60,q)*F; if(m>.01){ float tl=uTile[41]; vec4 c=textureGrad(uAlb,vec3(vP.xz*tl,41.),dx*tl,dy*tl), nm=textureGrad(uNrm,vec3(vP.xz*tl,41.),dx*tl,dy*tl); float m1=smoothstep(.26,.60,m*.8+c.a*.4*m); A*=1.-.14*smoothstep(.0,.3,m)*(1.-m1); A=mix(A,mix(c.rgb,vec3(.62),.45)*mix(vec3(.030,.064,.022),vec3(.062,.092,.029),texture(uNoise,vP.xz*.021).g)*(.70+.62*texture(uNoise,vP.xz*.83).r)*1.25,m1); nn=mix(nn,(nm.xy*2.-1.)*.9,m1); H=mix(H,.35+c.a*.4,m1); R=mix(R,.8,m1); } }
        // Berg i dagen och i branterna, med mossa och jord i skrevorna
        float cl=max(smoothstep(.80,.66,Ng.y+(texture(uNoise,vP.xz*.05).r-.5)*.16),smoothstep(.30,.62,B+(texture(uNoise,vP.xz*.23).g-.5)*.35)); vec3 Nr=Ng;
        if(cl>.01){ vec3 ra; float rh; berg(vP,Ng,dFdx(vP),dFdy(vP),.0,ra,Nr,rh); cl=smoothstep(.0,1.,clamp(cl*1.6-.6+rh*.6,0.,1.)); A=mix(A,ra,cl); R=mix(R,1.,cl); H=mix(H,rh,cl); wetable=mix(wetable,.45,cl); nn*=1.-cl; }
        float exposed=smoothstep(.25,.6,texture(uVolN,(vP+Ng*.85-uVolMin)*uVolInv).a); float up=smoothstep(.7,.96,Ng.y);
        float wet=uWet*exposed*up; float pnz=texture(uNoise,vP.xz*.031).r*.7+texture(uNoise,vP.xz*.009+.4).g*.5; float pud=smoothstep(.68-.14*uWet,.80-.12*uWet,pnz+(.5-H)*.22)*wet*wetable*smoothstep(.93,.985,Ng.y);
        float nd=(1.-smoothstep(40.,130.,dist)*.8)*mix(1.,.3,pud); vec3 N=normalize(mix(Ng+vec3(nn.x,0.,-nn.y)*nd*.95,Nr,cl*nd));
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

/** Markens höjd precis som den ritas: samma trianglar som i terrainMeshes. För det som målas på marken. */
export function markY(m: MapData, x: number, z: number): number {
  const N = m.n - 1, fx = Math.min(N - 0.001, Math.max(0, (x + m.half) / m.step)), fz = Math.min(N - 0.001, Math.max(0, (z + m.half) / m.step)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * m.n + i, a = m.heights[k]!, b = m.heights[k + 1]!, c = m.heights[k + m.n]!, d = m.heights[k + m.n + 1]!;
  if ((i + j) & 1) return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  return v > u ? a + (c - a) * v + (d - c) * u : a + (b - a) * u + (d - b) * v;
}

/** Grästuvor som följer kameran. */
export const GRASS_COL = (() => { const f = (s: number) => { const v = ((LOOK.grass![0] >> s) & 255) / 255; return v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878); }; return new THREE.Vector3(f(16), f(8), f(0)); })();
export class GrassField {
  /** Golv, vatten och trampad jord från det som står på marken, i ett grovt rutnät. */
  private bare = new Map<number, { x: number; z: number; c: number; n: number; hx: number; hz: number }[]>();
  meshes: THREE.InstancedMesh[] = []; private cx = 1e9; private cz = 1e9; radius = 44; private step = 0.82; /** sant där något är byggt på marken, så att gräset inte växer genom golvet */ cut: ((x: number, y: number, z: number) => boolean) | null = null;
  /** mat = strå och blommor, lov = ormbunkar och ris, djup = deras skugga */
  constructor(private m: MapData, mat: THREE.Material, scene: THREE.Object3D, lov: THREE.Material, djup: THREE.Material) {
    for (const p of m.props) { const h = half(BARE, p); if (!h) continue; const q = { x: p.x, z: p.z, c: Math.cos(p.r), n: Math.sin(p.r), hx: h[0], hz: h[1] }, R = Math.hypot(h[0], h[1]); for (let i = Math.floor((p.x - R) / 8); i <= Math.floor((p.x + R) / 8); i++) for (let k = Math.floor((p.z - R) / 8); k <= Math.floor((p.z + R) / 8); k++) { const id = i * 4096 + k, L = this.bare.get(id); if (L) L.push(q); else this.bare.set(id, [q]); } }
    for (let v = 0; v < 4; v++) { const im = new THREE.InstancedMesh(v < 2 ? grassGeometry(v) : flowerGeometry(v - 2), mat, v < 2 ? 9000 : 900); im.count = 0; this.meshes.push(im); }
    for (const [g, n] of [[fernGeometry(), 700], [risGeometry(), 1500]] as const) { const im = new THREE.InstancedMesh(g, lov, n); im.count = 0; im.userData.depth = djup; im.userData.reach = 1; this.meshes.push(im); }
    /* 6 och 7: tuvor av riktiga strån, närmast kameran */ for (let v = 0; v < 2; v++) { const im = new THREE.InstancedMesh(bladeGeometry(v), mat, 1600); im.count = 0; this.meshes.push(im); }
    for (const im of this.meshes) { im.frustumCulled = false; im.setColorAt(0, new THREE.Color(1, 1, 1)); /* färgen finns från början, så att shadern inte byggs om när första strået ställs ut */ scene.add(im); }
  }
  private isBare(x: number, z: number): boolean { for (const q of this.bare.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) ?? []) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.n) < q.hx && Math.abs(dx * q.n + dz * q.c) < q.hz) return true; } return false; }
  setRadius(r: number) { this.radius = r; this.cx = 1e9; for (const m of this.meshes) m.visible = r > 0; }
  /** Något byggdes eller revs: rita om vid nästa bildruta. */
  refresh(): void { this.cx = 1e9; }
  /** sant när gräset har ställts om sedan någon frågade sist */ ny = false;
  update(x: number, z: number): void {
    if (this.radius <= 0 || Math.hypot(x - this.cx, z - this.cz) < 5) return; this.cx = x; this.cz = z; this.ny = true; const m = this.m, S = this.step, R = this.radius, n = [0, 0, 0, 0, 0, 0, 0, 0], near = m.shells.filter((q) => Math.hypot(q.x - x, q.z - z) < R + Math.hypot(q.w, q.d) / 2), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(), E = M.elements;
    /** Ställer ut en växt. Den skjuvas längs marken, så att den står med hela foten i backen även i en slänt. */
    const put = (v: number, X: number, Y: number, Z: number, r: number, a: number, h: number, lx: number, lz: number) => { M.compose(p.set(X, Y, Z), q.setFromEuler(e.set(0, r, 0)), s.set(a, h, a)); E[1] = lx * E[0]! + lz * E[2]!; E[9] = lx * E[8]! + lz * E[10]!; const im = this.meshes[v]!; im.setMatrixAt(n[v]!, M); im.setColorAt(n[v]!, col); n[v]!++; };
    for (let k = Math.floor((z - R) / S); k <= (z + R) / S; k++) for (let i = Math.floor((x - R) / S); i <= (x + R) / S; i++) {
      const r1 = hash2(i, k, 1), r2 = hash2(i, k, 2), px = (i + r1) * S, pz = (k + r2) * S, d = Math.sqrt((px - x) ** 2 + (pz - z) ** 2); if (d > R) continue; const g = groundKindAt(m, px, pz), r3 = hash2(i, k, 3), skog = g === 'forest';
      if (!(g === 'grass' ? r3 < 0.9 : skog ? true : g === 'field' ? r3 < 0.5 : false)) continue;
      // I skogen: ormbunkar och blåbärsris i fläckar, annars glest gräs
      let v = r3 < 0.45 ? 0 : 1; if (skog) { const f = noise2(px * 0.085, pz * 0.085, 55), b = noise2(px * 0.07, pz * 0.07, 91); v = f > 0.22 && r3 < 0.30 ? 4 : b > -0.05 && r3 < 0.16 + b * 0.5 ? 5 : r3 > 0.80 ? 0 : -1; if (v < 0 || (v > 3 && d > R * 0.8)) continue; }
      if (v < 2 && d < 13 + r1 * 5 && n[v + 6]! < 1600) v += 6; if (n[v]! >= this.meshes[v]!.instanceMatrix.count) continue;
      const y = groundHeight(m, px, pz); if (y < -0.3 || near.some((q) => { const c = Math.cos(q.yaw), w = Math.sin(q.yaw), dx = px - q.x, dz = pz - q.z; return Math.abs(dx * c - dz * w) < q.w / 2 + 0.2 && Math.abs(dx * w + dz * c) < q.d / 2 + 0.2; }) || this.isBare(px, pz) || this.cut?.(px, y, pz)) continue;
      const lx = (groundHeight(m, px + 0.6, pz) - y) / 0.6, lz = (groundHeight(m, px, pz + 0.6) - y) / 0.6; if (lx * lx + lz * lz > 1.2) continue; const kant = 1 - Math.max(0, d - R * 0.72) / (R * 0.28), t = hash2(Math.floor(px / 9), Math.floor(pz / 9), 7);
      if (v === 4 || v === 5) { const u = (v === 4 ? 0.72 + r1 * 0.62 : 0.80 + r2 * 0.70) * (1 - Math.max(0, d - R * 0.66) / (R * 0.14)); col.setRGB(0.92 + t * 0.2, 0.94 + r1 * 0.12, 0.86 + t * 0.2); put(v, px, y - 0.02, pz, r2 * 6.28, u, u * (0.85 + r1 * 0.3), lx, lz); continue; }
      const sc = (0.7 + r1 * 0.7) * kant * (g === 'field' ? 1.3 : 1); if (g === 'field') col.setRGB(2.3, 1.35, 1.0); else if (skog) col.setRGB(1.05 + t * 0.2, 0.92 + r1 * 0.1, 0.95); else col.setRGB(0.90 + t * 0.22, 0.93 + r3 * 0.14, 0.88 + t * 0.12); put(v, px, y - 0.02, pz, r2 * 6.28, sc, sc * (0.7 + r2 * 0.6), lx, lz);
      if (v > 5 && d < 10 && n[13 - v]! < 1600) { const o = r1 * 6.28 + 1, X = px + Math.cos(o) * 0.42, Z = pz + Math.sin(o) * 0.42; if (!this.isBare(X, Z)) put(13 - v, X, y - 0.02 + lx * (X - px) + lz * (Z - pz), Z, r3 * 9, sc * 0.86, sc * (0.55 + r3 * 0.4), lx, lz); }
      // Blommor växer i fläckar: en sort per fläck
      if (g !== 'grass' || d > R * 0.8) continue; const f1 = hash2(Math.floor(px / 7 + r1 * 0.5), Math.floor(pz / 7 + r2 * 0.5), 21); if (f1 > 0.34 || hash2(i, k, 9) > 0.30) continue; const kind = f1 < 0.09 ? 3 : 2; if (n[kind]! >= 900) continue; const fs = sc / Math.max(0.5, 0.7 + r1 * 0.7) * (0.8 + r3 * 0.45);
      if (kind === 3) col.set(hash2(i, k, 12) < 0.75 ? 0x7a5ad0 : 0xe07ab4); else col.set(f1 < 0.19 ? 0xffffff : f1 < 0.27 ? 0xffd83a : 0x4a78e8); put(kind, px, y - 0.02, pz, r2 * 6.28, fs, fs, lx, lz);
    }
    this.meshes.forEach((im, v) => { im.count = n[v]!; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  }
}
