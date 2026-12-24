/** Alla spelets material. Världsmaterialet täcker nästan allt; glas, fönster, skyltar och löv har egna. */
import * as THREE from 'three';
import { G, GLSL_COMMON, GLSL_LIGHT, GLSL_VERT_PARS, type Uniforms } from './glsl.ts';

const uni = (extra: Uniforms = {}): Uniforms => ({ ...(G as Uniforms), ...extra });

// ------------------------------------------------------------------ värld

const WORLD_VERT = /* glsl */ `
${GLSL_VERT_PARS}
attribute vec4 aCol; attribute vec4 aMat;
varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying vec4 vC; flat varying vec4 vM;
uniform float uTime;
void main(){
  vec3 objectNormal=normal; vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
    mm=modelMatrix*instanceMatrix;
  #endif
  vec4 w=mm*vec4(transformed,1.);
  int fl=int(aMat.w+.5);
  if((fl&4)!=0){ float ph=w.x*.35+w.z*.27; w.xz+=vec2(sin(uTime*1.7+ph),cos(uTime*1.3+ph*1.3))*.05*clamp(uv.y,0.,2.); }
  vP=w.xyz; vN=normalize(mat3(mm)*objectNormal); vUv=uv; vC=aCol; vM=aMat;
  #ifdef USE_INSTANCING_COLOR
    vC.rgb*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const WORLD_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
uniform sampler2DArray uAlb, uNrm; uniform float uTile[40];
uniform sampler2D uRefl; uniform mat4 uReflM;
uniform vec4 uTint; uniform float uGhost, uHit; uniform vec3 uPaint; uniform vec4 uCarA, uCarB;
varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying vec4 vC; flat varying vec4 vM;
void main(){
  if(vP.y<uClipY) discard;
  int lay=int(vM.x+.5), fl=int(vM.w+.5);
  float em=vM.y/255.; em=em*em*10.;
  float ro=vM.z/255.; bool paint=(fl&64)!=0;
  if((fl&128)!=0){ int k=int(vM.z/8.+.5); em*=k==0?uCarA.x:k==1?uCarA.y:k==2?uCarA.z:k==3?uCarA.w:k==4?uCarB.x:k==5?uCarB.y:uCarB.w; ro=.25; }
  vec2 uv=vUv*uTile[lay];
  vec4 ta=texture(uAlb,vec3(uv,float(lay))), tn=texture(uNrm,vec3(uv,float(lay)));
  if(lay==28&&ta.a<.45) discard;
  #ifdef CUTOUT
    if(lay==29&&ta.a<.4) discard;
  #endif
  vec3 Ng=normalize(vN);
  if(!gl_FrontFacing) Ng=-Ng;
  vec3 N=Ng;
  vec2 nt=(tn.xy*2.-1.);
  bool ground=(fl&8)!=0;
  vec3 V=normalize(cameraPosition-vP);
  float dist=distance(cameraPosition,vP);
  float up=smoothstep(.6,.95,Ng.y);
  // Väta
  vec3 vpp=(vP+Ng*.85-uVolMin)*uVolInv;
  float exposed=smoothstep(.25,.6,texture(uVolN,vpp).a);
  float wet=((fl&32)!=0||em>.05)?0.:uWet*exposed*mix(.55,1.,up);
  float pud=0.;
  if(ground&&up>.5){ float pn=texture(uNoise,vP.xz*.031).r*.7+texture(uNoise,vP.xz*.009+.4).g*.5; pud=smoothstep(.66-.16*uWet,.78-.12*uWet,pn+(.5-ta.a)*.22)*wet; }
  float ndet=mix(1.,.35,pud)*(1.-smoothstep(45.,140.,dist)*.8);
  {
    vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 d1=dFdx(uv), d2=dFdy(uv);
    vec3 p2=cross(dp2,Ng), p1=cross(Ng,dp1); vec3 T=p2*d1.x+p1*d2.x, B=p2*d1.y+p1*d2.y; float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
    N=normalize(T*im*nt.x*ndet+B*im*nt.y*ndet+Ng*max(.35,sqrt(max(1.-dot(nt,nt),0.))));
  }
  if(pud>.01){ float t=uTime*1.; vec2 rp=vec2(0.);
    if(uRain>.05&&dist<38.){ for(int i=0;i<2;i++){ vec2 c=vP.xz*(1.6+float(i)*.9)+float(i)*3.7; vec2 id=floor(c); float h=hash12(id); float tt=fract(t*1.1+h); vec2 q=fract(c)-.5-(vec2(hash12(id+3.),hash12(id+7.))-.5)*.5; float r=length(q); float wv=sin((r-tt*.5)*46.)*smoothstep(.09,.0,abs(r-tt*.5))*(1.-tt); rp+=q/max(r,.01)*wv; } }
    N=normalize(mix(N,vec3(rp.x*.18*uRain,1.,rp.y*.18*uRain),pud*.9)); }
  vec3 a=toLin(vC.rgb*uTint.rgb*(paint?uPaint:vec3(1.)))*ta.rgb*1.25; if(uCarB.z>0.){ float sn=texture(uNoise,vP.xz*.9+vP.y*.7).r; float bk=sat(uCarB.z*1.6-.5+sn*.5); a=mix(a,vec3(.018,.016,.015),bk); if(paint&&bk>.5) ro=.9; }
  float mv=texture(uNoise,vP.xz*.017+vP.y*vec2(.021,.013)).r, mv2=texture(uNoise,vP.xz*.0047+.21).g;
  a*=.80+.28*mv+.14*mv2;
  float rr=clamp(ro*tn.b*1.25,.04,1.);
  float metal=(fl&16)!=0?1.:0.;
  a*=mix(1.,.52,wet*smoothstep(.35,.85,ro)*(1.-metal));
  rr=mix(rr,mix(.42,.30,up),wet*.75); rr=mix(rr,.05,pud);
  float ao=vC.a*mix(1.,tn.a,.55);
  Surf s; s.a=a; s.n=N; s.ng=Ng; s.r=rr; s.m=metal; s.ao=ao; s.sss=0.; s.rim=.35; s.spec=1.; if(paint&&uCarB.z<.4){ s.spec=1.5; s.rim=.6; }
  float g=(fl&1)!=0?uNight:1.; if((fl&2)!=0){ float k=floor(uTime*9.+vP.x*3.1+vP.z*1.7); g*=.72+.28*step(.22,hash12(vec2(k,3.)))*(.9+.1*sin(uTime*60.)); }
  s.e=toLin(vC.rgb)*em*g;
  if(em>.05) s.a*=.35;
  float skyv; vec3 c=shade(s,vP,V,skyv);
  if(ground&&uReflOn>.5&&uPass<.5&&up>.5&&vP.y<.6&&vP.y>-.4){
    vec4 q=uReflM*vec4(vP,1.); vec2 ruv=q.xy/q.w; float rl=clamp(rr*6.5,0.,5.);
    ruv+=(N.xz-Ng.xz)*mix(.05,.12,rr)/(1.+dist*.04);
    vec3 rc=textureLod(uRefl,ruv,rl).rgb; float nv=sat(dot(N,V));
    float f=mix(.05,.95,pow(1.-nv,3.2)); f*=mix(.35*wet,1.,pud);
    c=mix(c,rc,sat(f));
  }
  if(uHit>.0) c=mix(c,vec3(2.2,.25,.2),uHit*.55);
  if(uGhost>.5){ float k=.55+.25*sin(uTime*5.); float ed=pow(1.-sat(dot(Ng,V)),1.5); gl_FragColor=vec4(uTint.rgb*(1.1+ed*1.6)*k*1.2,.34+.4*ed); return; }
  c=fogged(c,vP,cameraPosition);
  gl_FragColor=vec4(max(c,0.),1.);
}`;

export function worldMaterial(o: { cutout?: boolean; double?: boolean; tint?: boolean; decal?: boolean } = {}): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    uniforms: uni({ uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uGhost: { value: 0 }, uHit: { value: 0 }, uPaint: { value: new THREE.Vector3(1, 1, 1) }, uCarA: { value: new THREE.Vector4() }, uCarB: { value: new THREE.Vector4() } }),
    vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG,
    defines: o.cutout ? { CUTOUT: 1 } : {},
    side: o.double || o.cutout ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (o.decal) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  return m;
}
export function ghostMaterial(): THREE.ShaderMaterial {
  const m = worldMaterial(); m.uniforms.uGhost!.value = 1; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide;
  return m;
}

// ------------------------------------------------------------------ djup (skuggor)

export function depthMaterial(foliage = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: foliage ? uni({ uLeaf: { value: null } }) : {},
    vertexShader: /* glsl */ `
      ${GLSL_VERT_PARS}
      ${foliage ? 'attribute vec4 aCol; varying vec2 vUv; varying float vK; uniform float uTime;' : ''}
      void main(){
        vec3 transformed=position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        mat4 mm=modelMatrix;
        #ifdef USE_INSTANCING
          mm=modelMatrix*instanceMatrix;
        #endif
        vec4 w=mm*vec4(transformed,1.);
        ${foliage ? 'vUv=uv; vK=aCol.a; float ph=w.x*.21+w.z*.17; w.xz+=vec2(sin(uTime*1.1+ph),cos(uTime*.9+ph))*.03*max(position.y-1.,0.)*.2;' : ''}
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: foliage
      ? 'precision highp float; uniform sampler2D uLeaf; varying vec2 vUv; varying float vK; void main(){ if(vK<.5&&texture2D(uLeaf,vUv).a<.4) discard; gl_FragColor=vec4(1.); }'
      : 'void main(){ gl_FragColor=vec4(1.); }',
    side: foliage ? THREE.DoubleSide : THREE.FrontSide,
    colorWrite: false,
  });
}

// ------------------------------------------------------------------ glas (riktiga rutor)

export function glassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uni({ uTint: { value: new THREE.Vector4(0.7, 0.9, 0.95, 0.12) } }),
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vP; varying vec3 vN; varying vec2 vUv;
      void main(){ mat4 mm=modelMatrix;
        #ifdef USE_INSTANCING
          mm=modelMatrix*instanceMatrix;
        #endif
        vec4 w=mm*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(mm)*normal); vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform vec4 uTint; varying vec3 vP; varying vec3 vN; varying vec2 vUv;
      void main(){
        if(vP.y<uClipY) discard;
        vec3 N=normalize(vN), V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N;
        float fr=.05+.9*pow(1.-sat(dot(N,V)),4.);
        vec3 R=reflect(-V,N); vec3 vr=(vP+R*3.-uVolMin)*uVolInv; float sv=texture(uVolN,(vP+N*.8-uVolMin)*uVolInv).a;
        vec3 c=skyCol(R)*mix(.1,1.,sv)+(texture(uVolA,vr).rgb+texture(uVolN,vr).rgb*uNight)*1.2;
        vec3 H=normalize(uSunDir+V); c+=uSunCol*pow(sat(dot(N,H)),220.)*3.;
        float st=smoothstep(.02,.0,abs(fract((vUv.x+vUv.y)*.7)-.5)-.06)*.05;
        float a=sat(uTint.a+fr*.7+st);
        c=mix(toLin(uTint.rgb)*.25*(ambientAt(N)+.2),c,sat(fr+st*2.));
        gl_FragColor=vec4(fogged(c,vP,cameraPosition),a);
      }`,
  });
}

// ------------------------------------------------------------------ fasadfönster med falska rum

export function windowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uni({ uHour: G_HOUR }),
    vertexShader: /* glsl */ `
      attribute vec4 aWin; attribute vec3 aTint;
      varying vec3 vP; varying vec3 vN; varying vec2 vUv; flat varying vec4 vW; flat varying vec3 vT;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vUv=uv; vW=aWin; vT=aTint; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform float uHour;
      varying vec3 vP; varying vec3 vN; varying vec2 vUv; flat varying vec4 vW; flat varying vec3 vT;
      float hs(float n){ return fract(sin(vW.x*91.7+n*37.3)*43758.5453); }
      vec3 pal(float t){ return t<.2?vec3(.62,.50,.36):t<.4?vec3(.42,.52,.50):t<.6?vec3(.66,.56,.48):t<.8?vec3(.50,.44,.56):vec3(.58,.60,.50); }
      void main(){
        if(vP.y<uClipY) discard;
        vec3 N=normalize(vN), T=normalize(cross(vec3(0.,1.,0.),N));
        vec3 I=normalize(vP-cameraPosition);
        vec3 d=vec3(dot(I,T),I.y,-dot(I,N)); d+=vec3(1e-4);
        vec2 ws=vW.zw; vec2 q=(vUv-.5)*ws;
        bool shop=vW.y>.5;
        float hw=ws.x*.5+(shop?.15:.55+hs(1.)*.5), fl=ws.y*.5+(shop?.25:.95), ce=ws.y*.5+(shop?.35:.5), dep=shop?3.2:3.+hs(2.)*1.4;
        vec3 o=vec3(q,0.), inv=1./d;
        vec3 tm=max((vec3(-hw,-fl,0.)-o)*inv,(vec3(hw,ce,dep)-o)*inv); float t=min(min(tm.x,tm.y),tm.z);
        vec3 h=o+d*t;
        // Belysning
        float late=smoothstep(22.,26.,uHour<12.?uHour+24.:uHour)*(1.-smoothstep(29.,31.,uHour<12.?uHour+24.:uHour));
        float litf=mix(.62,.14,late)*uNight+.05;
        float on=shop?mix(.25,1.,uNight)*(hs(9.)>.86?.05:1.):step(hs(3.),litf);
        float warm=hs(4.);
        vec3 lc=warm<.62?vec3(1.,.72,.40):warm<.82?vec3(1.,.86,.66):warm<.93?vec3(.62,.80,1.):vec3(1.,.45,.62);
        if(shop) lc=mix(vec3(1.,.88,.70),vT,.38);
        float tv=(!shop&&warm>.82&&warm<.93)?.7+.3*sin(uTime*7.+vW.x*50.)*sin(uTime*2.3+vW.x):1.;
        vec3 wall=pal(hs(5.)); vec3 c;
        vec3 lp=vec3((hs(6.)-.5)*hw,ce-.45,dep*.45); float ld=distance(h,lp);
        if(t==tm.z){ c=wall; 
          if(shop){ vec2 g=vec2(h.x*2.4,h.y*2.6+20.); vec2 id=floor(g), f=fract(g); float r1=fract(sin(dot(id,vec2(12.9,78.2))+vW.x*9.)*43758.5); float bx=step(.10,f.x)*step(f.x,.9)*step(f.y,.35+.5*r1); vec3 pc=mix(vec3(.9,.35,.25),vec3(.3,.6,.8),r1); pc=mix(pc,vT,.35); c=mix(wall*.55,pc*.8,bx); c*=.6+.5*step(.06,f.y); }
          else { vec2 pq=vec2(h.x-(hs(7.)-.5)*hw,h.y-.15); float fr1=step(max(abs(pq.x)-.42,abs(pq.y)-.3),0.), fr2=step(max(abs(pq.x)-.36,abs(pq.y)-.24),0.); c=mix(c,vec3(.12,.1,.09),fr1); c=mix(c,mix(vec3(.75,.35,.25),vec3(.25,.45,.6),hs(8.)),fr2); 
            float sh=step(h.y,-fl+1.1)*step(abs(h.x+hw*.45),.55); c=mix(c,vec3(.34,.22,.14)*(.7+.5*step(.5,fract(h.y*3.))),sh); }
          c*=.92; }
        else if(t==tm.x){ c=wall*.72; }
        else if(h.y>0.){ c=vec3(.86,.83,.78)*.9; }
        else { c=vec3(.42,.28,.18)*(.85+.3*step(.5,fract(h.z*2.5))); }
        float il=(shop?2.6:2.2)/(1.+ld*ld*.42);
        vec3 room=c*(lc*il*on*tv+ambientAt(N)*.10);
        if(!shop){ float gl=exp(-dot((h.xy-lp.xy)*vec2(1.,1.),(h.xy-lp.xy))*3.)*step(dep-.1,h.z); room+=lc*gl*on*1.2; }
        else { // skyltföremål nära glaset
          float zt=.55/max(d.z,.05); vec3 k=o+d*zt; vec2 g=vec2(k.x*1.5+vW.x*3.,k.y); float id=floor(g.x); float r1=fract(sin(id*17.3+vW.x*7.)*43758.5); float hgt=-fl+.45+r1*.95; float bx=step(abs(fract(g.x)-.5),.16+.16*r1)*step(k.y,hgt)*step(abs(k.x),hw); vec3 pc=mix(vT,vec3(.95,.92,.85),step(.55,r1)); room=mix(room,pc*(lc*1.35*on+ambientAt(N)*.15)*(.55+.45*smoothstep(-fl,hgt,k.y)),bx*.92); }
        // Gardiner / persienn
        if(!shop){ float cw=ws.x*(.10+.22*hs(10.)); float e=ws.x*.5-abs(q.x); float cu=step(e,cw); vec3 cc=mix(vec3(.92,.88,.80),pal(hs(11.))*1.3,step(.5,hs(12.))); float fold=.75+.25*sin(q.x*46.+hs(13.)*6.); vec3 cs=cc*fold*(lc*on*.62*tv+ambientAt(N)*.35*sat(.3+N.y)+uSunCol*.05); room=mix(room,cs,cu);
          if(hs(14.)>.80){ float bl=.72+.28*step(.3,fract(q.y*16.)); room=mix(room,cc*bl*(lc*on*.7+ambientAt(N)*.3),step(-ws.y*.5+ws.y*hs(15.)*.7,q.y)); } }
        // Glasytan
        vec3 V=-I; vec3 R=reflect(I,N); float nv=sat(dot(N,V)); float fr=.06+.94*pow(1.-nv,4.5);
        vec3 vr=(vP+R*3.4-uVolMin)*uVolInv; float sv=texture(uVolN,(vP+N*.9-uVolMin)*uVolInv).a;
        vec3 rf=skyCol(normalize(R+vec3(0.,.04,0.)))*mix(.25,1.,sv)+(texture(uVolA,vr).rgb+texture(uVolN,vr).rgb*uNight)*1.5;
        float sh=shadowAt(vP,N); vec3 H=normalize(uSunDir+V); rf+=uSunCol*sh*pow(sat(dot(N,H)),160.)*2.;
        vec3 col=mix(room,rf,sat(fr*(shop?.75:1.)));
        float edge=smoothstep(.0,.05,min(min(vUv.x,1.-vUv.x)*ws.x,min(vUv.y,1.-vUv.y)*ws.y)); col*=.45+.55*edge;
        gl_FragColor=vec4(max(fogged(col,vP,cameraPosition),0.),1.);
      }`,
  });
}
export const G_HOUR = { value: 12 };

// ------------------------------------------------------------------ skyltar & dekaler ur atlas

export function signMaterial(tex: THREE.Texture, additive = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uni({ uMap: { value: tex } }),
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec4 aSig; varying vec3 vP; varying vec3 vN; varying vec2 vUv; flat varying vec4 vS;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vUv=uv; vS=aSig; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform sampler2D uMap; varying vec3 vP; varying vec3 vN; varying vec2 vUv; flat varying vec4 vS; // x glöd, y flimmer, z ljussatt
      void main(){
        if(vP.y<uClipY) discard;
        vec4 t=texture(uMap,vUv); if(t.a<.01) discard;
        vec3 a=toLin(t.rgb); vec3 N=normalize(vN), V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N;
        float fl=1.; if(vS.y>.5){ float k=floor(uTime*11.); float h=hash12(vec2(k,vS.y)); float big=step(.86,hash12(vec2(floor(uTime*1.3),vS.y+4.))); fl=mix(1.,step(.4,h)*.9+.1,big); }
        vec3 c;
        if(vS.z>.5){ Surf s; s.a=a; s.n=N; s.ng=N; s.r=.55; s.m=0.; s.ao=1.; s.e=a*vS.x*mix(.25,1.,uNight); s.sss=0.; s.rim=0.; s.spec=.6; float sk; c=shade(s,vP,V,sk); }
        else c=a*vS.x*fl*mix(.45,1.,uNight);
        c=fogged(c,vP,cameraPosition);
        gl_FragColor=vec4(max(c,0.),t.a);
      }`,
  });
}

// ------------------------------------------------------------------ löv, barr och gräs

export function foliageMaterial(leaf: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uni({ uLeaf: { value: leaf } }), side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aCol;
      varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying vec4 vC; varying float vS;
      uniform float uTime;
      void main(){ mat4 mm=modelMatrix;
        #ifdef USE_INSTANCING
          mm=modelMatrix*instanceMatrix;
        #endif
        vec4 w=mm*vec4(position,1.); float ph=w.x*.21+w.z*.17; float k=max(position.y-1.,0.);
        w.xz+=vec2(sin(uTime*1.1+ph),cos(uTime*.9+ph))*.03*k*.2; if(aCol.a<.5) w.xyz+=.035*vec3(sin(uTime*3.1+position.x*5.+ph),cos(uTime*2.7+position.z*5.),sin(uTime*2.3+position.y*4.));
        vP=w.xyz; vN=normalize(mat3(mm)*normal); vUv=uv; vC=aCol; vS=position.y;
        #ifdef USE_INSTANCING_COLOR
          vC.rgb*=instanceColor;
        #endif
        gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform sampler2D uLeaf; varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying vec4 vC; varying float vS;
      void main(){
        if(vP.y<uClipY) discard;
        bool bark=vC.a>.5; vec4 t=texture(uLeaf,vUv);
        if(!bark){ float lod=distance(cameraPosition,vP); if(t.a<mix(.42,.22,smoothstep(20.,90.,lod))) discard; }
        vec3 N=normalize(vN), V=normalize(cameraPosition-vP);
        Surf s; s.a=toLin(vC.rgb); 
        if(bark){ if(dot(N,V)<0.) N=-N; float b=texture(uNoise,vec2(atan(N.x,N.z)*.9,vP.y*.35)).r; s.a*=.55+.9*b; s.sss=0.; }
        else { s.a*=.62+.6*t.r; s.sss=.85; }
        float mv=texture(uNoise,vP.xz*.013).r; s.a*=.72+.5*mv;
        s.a=mix(s.a,s.a*.7,uWet*.5);
        s.n=N; s.ng=N; s.r=mix(.85,.5,uWet*.6); s.m=0.; s.ao=bark?.8:(.55+.45*t.g); s.e=vec3(0.); s.rim=.5; s.spec=.4;
        float sk; vec3 c=shade(s,vP,V,sk);
        if(!bark){ float tr=pow(sat(dot(-V,uSunDir)*.5+.5),3.)*shadowAt(vP,N); c+=s.a*uSunCol*tr*.38*vec3(1.05,1.,.6); }
        c=fogged(c,vP,cameraPosition);
        gl_FragColor=vec4(max(c,0.),1.);
      }`,
  });
}
