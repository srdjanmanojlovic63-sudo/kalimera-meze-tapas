/** Fjärilar som fladdrar kring blommorna på dagen. All rörelse räknas i skuggaren: ett enda ritanrop och inget arbete per bild. */
import * as THREE from 'three';
import { Rng } from '../../shared/rng.ts';
import type { MapData } from '../../shared/world/types.ts';
import { G, GLSL_COMMON, GLSL_LIGHT, type Uniforms } from './glsl.ts';

/** Hur många fjärilar varje sorts blomsterplats lockar. */
const LOCKAR: Record<string, number> = { flowerbed: 3, blom: 2, rosearch: 3, planter: 0.3, veggies: 2, beehives: 2, maypole: 4, pond: 3 };
const FARG: [number, number, number][] = [[1, 0.98, 0.92], [1, 0.86, 0.22], [0.98, 0.42, 0.12], [0.35, 0.56, 1], [1, 0.6, 0.2]];

export function butterflyMesh(m: MapData): THREE.Mesh {
  const r = new Rng(777), H: number[] = [], C: number[] = [];
  const plats = (x: number, y: number, z: number, n: number, s: number) => { for (let i = 0; i < n; i++) { H.push(x + r.range(-s, s), y, z + r.range(-s, s), r.next()); C.push(...r.pick(FARG)); } };
  for (const p of m.props) { const k = LOCKAR[p.t]; if (k) plats(p.x, p.y + 0.25, p.z, Math.floor(k) + (r.chance(k % 1) ? 1 : 0), Math.min(2.5, (p.w ?? 2) / 2)); }
  for (const v of m.villages) plats(v.x, v.y + 0.35, v.z, 9, 22);
  // vingarna: (utåt från kroppen, 0, framåt), och hur långt ut på vingen punkten ligger
  const P: number[] = [], U: number[] = [], I: number[] = [];
  for (const s of [-1, 1]) for (const W of [[[0.03, 0.1], [0.62, 0.72], [1, 0.5], [0.6, -0.04]], [[0.03, -0.04], [0.62, -0.06], [0.7, -0.52], [0.24, -0.62]]]) { const b = P.length / 3; for (const [x, z] of W) { P.push(s * x!, 0, z!); U.push(Math.hypot(x!, z!), z!); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  { const b = P.length / 3; for (const [x, z] of [[-0.045, 0.3], [0.045, 0.3], [0.045, -0.36], [-0.045, -0.36]]) { P.push(x!, 0.02, z!); U.push(9, 0); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(H), 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); g.instanceCount = H.length / 4;
  const mat = new THREE.ShaderMaterial({ uniforms: { ...(G as Uniforms) }, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aH; attribute vec3 aC; uniform float uTime,uNight,uRain; varying vec3 vP,vN,vC; varying vec2 vQ;
      vec3 bana(float t,float s){ return vec3(sin(t*.53+s*6.)*1.4+sin(t*1.37+s*11.)*.45,.30+.26*sin(t*.91+s*17.)+.07*sin(t*3.1+s*5.),cos(t*.47+s*9.)*1.4+sin(t*1.13+s*3.)*.45); }
      void main(){
        float s=aH.w, t=uTime*(.8+s*.4)+s*100.; vec3 a=bana(t,s), b=bana(t+.05,s), c=aH.xyz+a; vec3 f=normalize(vec3(b.x-a.x,.0001,b.z-a.z)), h=vec3(-f.z,0.,f.x);
        float lugn=smoothstep(.55,.9,sin(t*.37+s*30.)), v=mix(sin(uTime*(12.+s*5.)+s*40.)*.95+.28,.75+.35*sin(uTime*1.6+s*9.),lugn), x=abs(position.x), d=distance(c,cameraPosition);
        float on=(1.-smoothstep(.12,.35,uNight))*(1.-smoothstep(.05,.2,uRain))*(1.-smoothstep(34.,42.,d))*(.075+.03*fract(s*7.3));
        vec3 q=h*sign(position.x)*x*cos(v)+vec3(0.,x*sin(v)+position.y,0.)+f*position.z; vN=normalize(vec3(0.,cos(v),0.)-h*sign(position.x)*sin(v)); vC=aC; vQ=uv; vP=c+q*on;
        gl_Position=on<.001?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      varying vec3 vP,vN,vC; varying vec2 vQ;
      void main(){
        if(vP.y<uClipY) discard; float k=vQ.x>5.?1.:smoothstep(.74,.82,vQ.x); vec3 a=mix(toLin(vC),vec3(.02,.016,.014),k); a=mix(a,vec3(.8),k*(1.-smoothstep(.02,.05,abs(vQ.x-.92)))*step(.5,fract(vQ.y*5.))*step(vQ.x,5.)); a=mix(a,vec3(.03,.02,.02),(1.-smoothstep(.05,.075,distance(vQ,vec2(.62,.28))))*step(vQ.x,5.));
        vec3 V=normalize(cameraPosition-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; Surf s; s.a=a; s.n=N; s.ng=N; s.r=.7; s.m=0.; s.ao=1.; s.e=vec3(0.); s.sss=.6; s.rim=.2; s.spec=.3; float sk; vec3 c=shade(s,vP,V,sk); gl_FragColor=vec4(max(fogged(c,vP,cameraPosition),0.),1.); }` });
  const me = new THREE.Mesh(g, mat); me.frustumCulled = false; return me;
}
