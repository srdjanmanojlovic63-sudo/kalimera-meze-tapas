/** Vattenstrålen ur en avkörd brandpost. Varje droppe kastas upp och faller som i verkligheten, och mönstret följer med vattnet: därför ser det ut att rinna. */
import * as THREE from 'three';
import { G, GLSL_COMMON, GLSL_LIGHT, type Uniforms } from './glsl.ts';

/** x, y, z = mynningen, kraft 0–1, ålder och kvar i sekunder, frö = så att två strålar inte ser likadana ut. */
export interface StralVy { x: number; y: number; z: number; kraft: number; alder: number; kvar: number; fro: number }
const MAX = 6, VARV = 30, STEG = 28, SKIKT = 4;

const VERT = /* glsl */ `
#define VTX
${GLSL_COMMON}
${GLSL_LIGHT}
attribute vec3 aT; attribute vec4 iP; attribute vec3 iA; // aT: runt om, hur långt på vägen, skikt inifrån och ut
varying vec3 vW, vNr, vL; varying vec4 vQ; varying float vA, vY;
float br(vec2 p){ return textureLod(uNoise,p,4.6).r; } // bara de stora vågorna
void main(){
  float lag=aT.z, V=9.4*sqrt(iP.w), t=aT.y*2.5*V/9.8, s=uTime-t, a=aT.x*6.2831853;
  // Trycket varierar runt om och med tiden, men en droppe behåller farten den fick när den lämnade röret
  float n1=br(vec2(aT.x+lag*.31+iA.z,s*.37)), n2=br(vec2(aT.x*2.+iA.z*3.,s*.61+lag*.23));
  float vr=mix(.10,1.15,lag*sqrt(lag))*sqrt(iP.w)*(.40+1.2*n1)+.3*(n2-.5)*lag, vy=V*(1.-.15*lag)*(1.+(n2-.5)*mix(.14,.42,lag));
  float r=.05+.035*lag+vr*t*(1.+.10*t); vec3 d=vec3(sin(a),0.,cos(a)); vec3 w=iP.xyz+d*r+vec3(.07*t*t,vy*t-4.9*t*t,.04*t*t);
  vNr=d*(vy-9.8*t)-vec3(0.,vr,0.); vW=w; vY=w.y-iP.y; vQ=vec4(aT.x,s,aT.y,lag); vA=min(iA.x-t,iA.y+t*.6);
  vec3 vp=(w-uVolMin)*uVolInv; vec4 va=texture(uVolA,vp), vn=texture(uVolN,vp); if(any(lessThan(vp,vec3(0.)))||any(greaterThan(vp,vec3(1.)))){ va=vec4(0.); vn=vec4(0.,0.,0.,1.); }
  vL=va.rgb+vn.rgb*uNight+ambientAt(vec3(0.,.7,0.))*mix(.2,1.,vn.a)+uSunCol*.42*shadowAt(w,uSunDir)*smoothstep(.15,.5,vn.a);
  for(int i=0;i<uDLn;i++){ vec3 q=uDLp[i].xyz-w; float d2=dot(q,q), R=inne(i); if(d2>R*R) continue; float dl=sqrt(d2), at=1.-d2/(R*R); at=at*at/(1.+d2*.18); if(uDLd[i].w>-1.5) at*=smoothstep(uDLd[i].w,mix(uDLd[i].w,1.,.45),dot(-q/dl,uDLd[i].xyz)); vL+=uDLc[i].rgb*(1.-uDLc[i].w)*at*.8*rum(i,q/dl,dl); }
  vL*=mix(1.,.74,uNight); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
varying vec3 vW, vNr, vL; varying vec4 vQ; varying float vA, vY;
void main(){
  if(vW.y<uClipY||vA<0.) discard; float u=vQ.x, s=vQ.y, p=vQ.z, lag=vQ.w;
  float fall=smoothstep(.34,.72,p), n=texture(uNoise,vec2(u*3.+lag*.4,s*.8)).r*.58+texture(uNoise,vec2(u*8.+.3,s*1.9+lag)).g*.42, f=texture(uNoise,vec2(u*17.+.1,s*4.3)).b;
  n=mix(n,texture(uNoise,vec2(u*11.+lag*.7,s*2.6)).r*.5+texture(uNoise,vec2(u*23.+.6,s*5.2+lag)).g*.5,fall*.62); // på väg ner: regn i stället för slöja
  // Tätt vid röret, bryts upp i slöjor och till sist i droppar
  float th=mix(mix(.08,.36,lag),mix(.47,.545,lag),smoothstep(.06,.62,p)), d=smoothstep(th,th+.20,n+(f-.5)*.26); if(d<.01) discard;
  vec3 V=normalize(cameraPosition-vW); float e=abs(dot(normalize(vNr+1e-4),V)), dist=distance(cameraPosition,vW);
  float sk=smoothstep(.44,.74,n+(f-.5)*.35+.16*(1.-smoothstep(.0,.3,p))), a=d*mix(.80,.62,p)*mix(.50,1.,sk)*smoothstep(.0,.62,e)*smoothstep(0.,.25,vA)*smoothstep(.35,1.1,dist)*mix(1.,smoothstep(-.14,.42,vY),fall); // och stänker ut mot marken
  vec3 c=mix(vec3(.36,.60,.74),vec3(.90,.97,1.),sk)*vL;
  c+=uSunCol*.30*pow(sat(dot(-V,uSunDir)),5.)*(.4+.6*sk)*smoothstep(.0,.2,vL.g); // solen lyser igenom när man ser den bakom vattnet
  if(a<.004) discard; c=fogged(c,vW,cameraPosition); gl_FragColor=vec4(max(c,0.)*a,a);
}`;

export class Stralar {
  mesh: THREE.Mesh; private ge = new THREE.InstancedBufferGeometry(); private aP = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); private aA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  constructor() {
    const T: number[] = [], I: number[] = []; for (let k = 0; k < SKIKT; k++) { const b = T.length / 3; for (let i = 0; i <= VARV; i++) for (let j = 0; j <= STEG; j++) T.push(i / VARV, j / STEG, k / (SKIKT - 1)); for (let i = 0; i < VARV; i++) for (let j = 0; j < STEG; j++) { const a = b + i * (STEG + 1) + j, c = a + STEG + 1; I.push(a, c, c + 1, a, c + 1, a + 1); } }
    const g = this.ge; g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('position', g.getAttribute('aT')); g.setIndex(I); for (const a of [this.aP, this.aA]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.aP); g.setAttribute('iA', this.aA); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ uniforms: { ...(G as Uniforms) }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 58;
  }
  satt(L: StralVy[]): void {
    const n = Math.min(MAX, L.length); this.ge.instanceCount = n; this.mesh.visible = n > 0; if (!n) return; const P = this.aP.array as Float32Array, A = this.aA.array as Float32Array;
    for (let i = 0; i < n; i++) { const q = L[i]!; P.set([q.x, q.y, q.z, q.kraft], i * 4); A.set([q.alder, q.kvar, q.fro], i * 3); } this.aP.needsUpdate = this.aA.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.ge.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
