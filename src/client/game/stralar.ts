/** Laserstrålarna, ljuskäglorna och bländskenet från det som sitter på vapnen. Allt ritas i ett enda anrop. */
import * as THREE from 'three';
import { clamp, damp, dirFrom } from '../../shared/math.ts';
import { COP } from '../../shared/sim/types.ts';
import { AF } from '../../shared/net/proto.ts';
import { F_GLASS, F_SHOT, type Shape } from '../../shared/world/collide.ts';
import { G, type Uniforms } from '../render/glsl.ts';
import type { Actors, ActorView, OwnState } from './actors.ts';
import { hitActor, type GameCam } from './camera.ts';
import type { Sync } from './sync.ts';

const MAX = 64, STEG = 10, RACK = 90;
/** Vad en rad i listan är: smal stråle, ljuskägla, prick eller bländsken. */
const STRALE = 0, KAGLA = 1, PRICK = 2, BLANK = 3;
const O = new THREE.Vector3(), F = new THREE.Vector3(), D = { x: 0, y: 0, z: 0 };
const ejGlas = (s: Shape): boolean => !(s.f & F_GLASS);
/** Laserns färg visar vilket lag den hör till. */
const ROD = [1, 0.035, 0.02] as const, BLA = [0.03, 0.42, 1] as const;

export class Stralar {
  mesh: THREE.Mesh; private ge = new THREE.InstancedBufferGeometry(); private A = new Float32Array(MAX * 4); private B = new Float32Array(MAX * 4); private C = new Float32Array(MAX * 4); private at: THREE.InstancedBufferAttribute[] = []; private n = 0; private t = 0;
  constructor(parent: THREE.Object3D, private s: Sync, private actors: Actors) {
    const P: number[] = [], I: number[] = []; for (let i = 0; i <= STEG; i++) { P.push(-1, i / STEG, 0, 1, i / STEG, 0); if (i < STEG) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); } } this.ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); this.ge.setIndex(I);
    for (const [k, a] of [['iA', this.A], ['iB', this.B], ['iC', this.C]] as const) { const q = new THREE.InstancedBufferAttribute(a, 4); q.setUsage(THREE.DynamicDrawUsage); this.ge.setAttribute(k, q); this.at.push(q); } this.ge.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({ uniforms: { ...(G as Uniforms) }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `attribute vec4 iA,iB,iC; varying vec3 vB; varying vec3 vC; varying float vK; varying vec3 vW; flat varying float vS;
        void main(){ vS=iC.w; vC=iC.rgb; vK=1.; vec3 p; float dz=.0002;
          if(iC.w<1.5){ float t=position.y; vec3 d=iB.xyz-iA.xyz; float L=max(length(d),.001); d/=L; vec3 q=iA.xyz+d*L*t, v=cameraPosition-q; float Dc=length(v); v/=Dc; vec3 s=cross(d,v); float sl=length(s); s/=max(sl,.02); float w=mix(iA.w,iB.w,t); if(iC.w<.5) w=max(w,Dc*.0010); else vK=smoothstep(.05,.55,sl); p=q+s*position.x*w; vB=vec3(position.x,t,L); }
          else { vec2 q=vec2(position.x,position.y*2.-1.); vec3 v=normalize(cameraPosition-iA.xyz); p=iA.xyz+v*min(iA.w*.6,.12)+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*q.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*q.y)*iA.w; vB=vec3(q,iB.w); dz=.0012; }
          vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_Position.z-=dz*gl_Position.w; }`,
      fragmentShader: /* glsl */ `precision highp float; uniform vec4 uFog; uniform float uTime,uRain,uClipY; uniform sampler2D uNoise; varying vec3 vB; varying vec3 vC; varying float vK; varying vec3 vW; flat varying float vS;
        void main(){ if(vW.y<uClipY) discard; float k; vec3 c=vC;
          if(vS<.5){ float s=1.-abs(vB.x), m=vB.y*vB.z; float dam=texture(uNoise,vec2(m*.11-uTime*.03,vW.y*.21+uTime*.02)).r; k=s*(.30+.70*exp(-m*.16))*(.35+1.15*dam*dam+uRain*.5)*smoothstep(0.,.02,m); c+=vec3(.5)*max(max(c.r,c.g),c.b)*s*s*s*.35; }
          else if(vS<1.5){ float s=1.-vB.x*vB.x; float n=texture(uNoise,vW.xz*.09+vec2(uTime*.012,vW.y*.13)).r; k=s*s*pow(1.-vB.y,1.55)*smoothstep(0.,.02,vB.y)*vK*(.55+.9*n+uRain*.7); }
          else { float r=length(vB.xy); if(r>1.) discard; float h=pow(1.-r,3.); if(vS<2.5){ k=exp(-r*r*30.)*1.6+h*.16; c+=vec3(.6)*max(max(c.r,c.g),c.b)*exp(-r*r*60.); } else { float an=atan(vB.y,vB.x), st=pow(abs(cos(an*3.+.35)),18.)*.6+pow(abs(cos(an*5.+1.3)),30.)*.4; k=h*h*.34+exp(-r*r*190.)*2.2+exp(-r*r*34.)*.30+st*pow(1.-r,3.)*.42*vB.z+max(0.,1.-abs(vB.y)*26.)*pow(1.-abs(vB.x),2.6)*.5*vB.z; } }
          float d=distance(cameraPosition,vW); k*=exp(-uFog.x*d*.7); if(vS<1.5) k*=smoothstep(.25,1.1,d); gl_FragColor=vec4(c*k,1.); }` });
    this.mesh = new THREE.Mesh(this.ge, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 59; parent.add(this.mesh);
  }
  private rad(kind: number, ax: number, ay: number, az: number, wa: number, bx: number, by: number, bz: number, wb: number, c: readonly number[], k: number): void { if (this.n >= MAX) return; const i = this.n++ * 4; this.A[i] = ax; this.A[i + 1] = ay; this.A[i + 2] = az; this.A[i + 3] = wa; this.B[i] = bx; this.B[i + 1] = by; this.B[i + 2] = bz; this.B[i + 3] = wb; this.C[i] = c[0]! * k; this.C[i + 1] = c[1]! * k; this.C[i + 2] = c[2]! * k; this.C[i + 3] = kind; }

  /** cam = kameran som siktar, C = var ögat är just nu. */
  update(dt: number, own: OwnState | null, cam: GameCam, C: THREE.Vector3): void {
    this.t += dt; this.n = 0; const natt = G.uNight.value as number; for (const v of this.actors.list.values()) { v.lj = null; const a = v.a; if (!v.c || a.st || a.car || v.d > 140) continue; this.en(v, dt, own && a.id === this.s.id ? own : null, cam, C, natt); }
    this.ge.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const q of this.at) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; }
  }
  private en(v: ActorView, dt: number, o: OwnState | null, cam: GameCam, C: THREE.Vector3, natt: number): void {
    const a = v.a, c = v.c!, P = c.pose, lamp = !!(a.fl & AF.lamp), typ = c.synlig ? c.lins(O, F) : 0; if (!typ && !lamp) return; const ay = o ? o.ay : a.ay, ap = o ? o.ap : a.ap, x = o ? o.x : a.x, y = o ? o.y : a.y, z = o ? o.z : a.z, cr = o ? o.cr : a.cr;
    /* sänkt vapen: strålen följer pipan. Höjt vapen: den går dit skottet går */ const upp = typ && (v.ready > 0 || v.ads > 0.05) && !P.sprint && P.reload < 0 && v.draw < 0.25; v.rikt = damp(v.rikt, upp ? 1 : 0, 13, dt); dirFrom(ay, ap, D);
    if (!typ) { /* vanlig ficklampa */ const X = x + D.x * 0.45, Y = y + 1.35 - cr * 0.5 + D.y * 0.3, Z = z + D.z * 0.45; v.lj = { x: X, y: Y, z: Z, dx: D.x, dy: D.y, dz: D.z, stark: false }; this.lampa(X, Y, Z, D.x, D.y, D.z, 0.45, o, C, natt); return; }
    const ex = x, ey = y + 1.62 - 0.55 * cr, ez = z; let dx: number, dy: number, dz: number; if (o) { dx = cam.ax - O.x; dy = cam.ay - O.y; dz = cam.az - O.z; } else { dx = ex + D.x * 60 - O.x; dy = ey + D.y * 60 - O.y; dz = ez + D.z * 60 - O.z; } let L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; const r = v.rikt; dx = F.x * (1 - r) + (dx / L) * r; dy = F.y * (1 - r) + (dy / L) * r; dz = F.z * (1 - r) + (dz / L) * r; L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= L; dy /= L; dz /= L;
    if (typ === 1) { if (!lamp) return; v.lj = { x: O.x + dx * 0.04, y: O.y + dy * 0.04, z: O.z + dz * 0.04, dx, dy, dz, stark: true }; this.lampa(O.x, O.y, O.z, dx, dy, dz, 1, o, C, natt); return; }
    const S = this.s, h = S.col.raycast(O.x, O.y, O.z, dx, dy, dz, RACK, F_SHOT, 0, ejGlas); let t = h ? h.t : RACK, mal = !!h; for (const b of S.actors.values()) { if (b.id === a.id || b.st === 2 || !b.info || Math.abs(b.x - O.x) > RACK || Math.abs(b.z - O.z) > RACK) continue; const q = hitActor(b, O.x, O.y, O.z, dx, dy, dz, t); if (q >= 0) { t = q; mal = true; } }
    const fc = a.info.team === COP ? BLA : ROD, X = O.x + dx * t, Y = O.y + dy * t, Z = O.z + dz * t; this.rad(STRALE, O.x, O.y, O.z, 0.0022, X, Y, Z, 0.0026, fc, (0.55 + 1.1 * natt) * (o ? 0.8 : 1)); if (mal) { const d = Math.sqrt((X - C.x) ** 2 + (Y - C.y) ** 2 + (Z - C.z) ** 2), g = Math.min(0.2, 0.035 + d * 0.0052); this.rad(PRICK, X - dx * 0.02, Y - dy * 0.02, Z - dz * 0.02, g, 0, 0, 0, 0, fc, 5.5 + 1.2 * Math.sin(this.t * 31 + a.id)); }
    /* pekar den mot kameran glimmar linsen */ const k = o ? 0 : this.mot(O.x, O.y, O.z, dx, dy, dz, C); if (k > 0.6) this.rad(BLANK, O.x, O.y, O.z, 0.10 + 0.4 * k ** 30, 0, 0, 0, 1, fc, 1.5 + 9 * k ** 40);
  }
  /** Hur rakt mot kameran något lyser, 0–1. */
  private mot(x: number, y: number, z: number, dx: number, dy: number, dz: number, C: THREE.Vector3): number { const X = C.x - x, Y = C.y - y, Z = C.z - z, L = Math.sqrt(X * X + Y * Y + Z * Z) || 1; return Math.max(0, (X * dx + Y * dy + Z * dz) / L); }
  private lampa(x: number, y: number, z: number, dx: number, dy: number, dz: number, k: number, o: OwnState | null, C: THREE.Vector3, natt: number): void {
    const L = 5 + 6 * k; let n = L; const h = this.s.col.raycast(x, y, z, dx, dy, dz, L, F_SHOT, 0, ejGlas); if (h) n = h.t; /* käglan slutar vid väggen men tonas som om den var full längd */ const b = (o ? 0.05 : 0.10) * k * (0.06 + 0.94 * natt) * clamp(n / 2.5, 0.2, 1); this.rad(KAGLA, x, y, z, 0.02, x + dx * L, y + dy * L, z + dz * L, L * 0.4, [1, 0.93, 0.80], b);
    if (o) return; const m = this.mot(x, y, z, dx, dy, dz, C), d = Math.sqrt((x - C.x) ** 2 + (y - C.y) ** 2 + (z - C.z) ** 2); if (m > 0.15) this.rad(BLANK, x, y, z, (0.14 + 0.26 * m + 0.95 * k * m ** 34) * clamp(d / 10, 0.55, 1.7), 0, 0, 0, 1, [1, 0.95, 0.84], (0.9 + 1.5 * m + 5.5 * k * m ** 26) * (0.35 + 0.65 * natt));
  }
  dispose(): void { this.mesh.removeFromParent(); this.ge.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
