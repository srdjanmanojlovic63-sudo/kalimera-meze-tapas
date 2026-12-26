/** Alla spelets material. Världsmaterialet täcker nästan allt; glas, fönster, skyltar och löv har egna. */
import * as THREE from 'three';
import { BERG_GLSL, JORD_GLSL, G, GLSL_COMMON, GLSL_LIGHT, GLSL_VERT_PARS, type Uniforms } from './glsl.ts';
import { L } from './geo.ts';
import { LACK_GLSL, LACK_LAGER } from './lack.ts';
import { MARK_GLSL } from './mark.ts';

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
uniform sampler2DArray uAlb, uNrm, uMdl, uMdn; uniform float uTile[44];
uniform sampler2D uRefl; uniform mat4 uReflM;
uniform vec4 uTint, uPol[2]; uniform float uGhost, uHit, uEj; uniform vec3 uPaint; uniform vec4 uCarA, uCarB;
varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying vec4 vC; flat varying vec4 vM;
${BERG_GLSL}
${JORD_GLSL}
${MARK_GLSL}
${LACK_GLSL}
/* Eld på ett stående ark: q.x 0–1 tvärs, q.y 0 vid veden och 1 överst. Fyra tydliga färgband som slickar uppåt. a = 0 utanför lågan */
vec4 eld(vec2 q,float fas){
  float t=uTime+fas*7.3, k=abs(q.x*2.-1.), y=q.y, sv=(texture(uNoise,vec2(fas*3.7,y*.21-t*.19)).g-.5)*.55*y, x=q.x+sv;
  float n=texture(uNoise,vec2(x*.36+fas*2.1,y*.17-t*.24)).r*.6+texture(uNoise,vec2(x*.83-fas*1.7,y*.40-t*.46)).g*.4;
  float f=n*2.5+.55*(1.-k*k)-y*1.42-1.02-.5*smoothstep(.8,1.,k);
  vec3 c=mix(vec3(1.3,.09,.01),vec3(2.7,.44,.02),smoothstep(.06,.12,f)); c=mix(c,vec3(3.7,1.2,.06),smoothstep(.27,.34,f)); c=mix(c,vec3(4.6,2.7,.42),smoothstep(.56,.66,f));
  return vec4(c,step(.0,f)); }
void main(){
  if(vP.y<uClipY||(uEj<.5&&ihal(vP))) discard;
  int lay=int(vM.x+.5), fl=int(vM.w+.5);
  float em=vM.y/255.; em=em*em*10.;
  float ro=vM.z/255.; bool paint=(fl&64)!=0;
  if((fl&128)!=0){ int k=int(vM.z/8.+.5); em*=k==0?uCarA.x:k==1?uCarA.y:k==2?uCarA.z:k==3?uCarA.w:k==4?uCarB.x:k==5?uCarB.y:uCarB.w; ro=.25; }
  if(lay==${L.hud}){ vec4 e=eld(vUv,ro); if(e.a<.5) discard; gl_FragColor=vec4(fogged(e.rgb*em*.25,vP,cameraPosition),1.); return; } // rörlig eld
  bool lak=lay==${LACK_LAGER}; vec3 lA=vec3(0.), lM=vec3(0.), lE=vec3(0.); float lH=0., lw=max(length(dFdx(vUv)),length(dFdy(vUv)));
  bool mdl=lay>=64; float metal=(fl&16)!=0?1.:0.; vec2 uv=vUv; vec4 ta,tn;
  if(mdl){ // färdig modell: egen bild i stället för världens lager
    vec3 q=vec3(vUv,float(lay-64)); ta=texture(uMdl,q); vec4 mr=texture(uMdn,q); em*=ta.a; ta=vec4(toLin(ta.rgb)*.8,1.); tn=vec4(mr.x,1.-mr.y,mr.z*.8,1.); metal=mr.w;
  } else if(lay==${L.mark}){ uv=vP.xz; mark(vP,normalize(vN),int(vM.z/25.5+.5),dFdx(vP),dFdy(vP),ta,tn); ro=1.; } // stadens mark
  else if(lak){ lack(int(vM.z/10.+.5),vUv,lw,lA,lM,lE,lH); ta=vec4(1.); tn=vec4(.5,.5,.8,1.); ro=lM.x; metal=lM.y; } // lackerat vapen
  else { uv*=uTile[lay]; ta=texture(uAlb,vec3(uv,float(lay))); tn=texture(uNrm,vec3(uv,float(lay))); }
  if((lay==28||lay==39)&&ta.a<.45) discard;
  #ifdef CUTOUT
    if(lay==29&&ta.a<.4) discard;
  #endif
  vec3 Ng=normalize(vN);
  if(!gl_FrontFacing&&(fl&4)==0) Ng=-Ng; // flaggor och strån lyses lika från båda håll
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
  float pud=0., pol=0.;
  if(uPol[0].w+uPol[1].w>0.&&(fl&32)==0&&em<.05){ float q=texture(uNoise,vP.xz*.11).r*.6-.3; for(int i=0;i<2;i++) if(uPol[i].w>0.) pol=max(pol,uPol[i].w*smoothstep(1.,.7,distance(vP.xz,uPol[i].xy)/uPol[i].z+q)); pol*=exposed; wet=max(wet,pol*mix(.5,1.,up)); }
  if(ground&&up>.5){ float pw=max(uWet,pol), pn=texture(uNoise,vP.xz*.031).r*.7+texture(uNoise,vP.xz*.009+.4).g*.5+pol*.12; pud=smoothstep(.66-.16*pw,.78-.12*pw,pn+(.5-ta.a)*(lay==${L.mark}?.42:.22))*wet; }
  float ndet=mix(1.,.35,pud)*(1.-smoothstep(45.,140.,dist)*.8); vec3 dP1=dFdx(vP), dP2=dFdy(vP);
  {
    vec2 d1=dFdx(uv), d2=dFdy(uv);
    vec3 p2=cross(dP2,Ng), p1=cross(Ng,dP1); vec3 T=p2*d1.x+p1*d2.x, B=p2*d1.y+p1*d2.y; float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
    N=normalize(T*im*nt.x*ndet+B*im*nt.y*ndet+Ng*max(.35,sqrt(max(1.-dot(nt,nt),0.))));
  }
  { float hx=dFdx(lH), hy=dFdy(lH); if(lak){ vec3 r1=cross(dP2,Ng), r2=cross(Ng,dP1); float dt=dot(dP1,r1); N=normalize(abs(dt)*Ng-sign(dt)*.0011*ndet*(hx*r1+hy*r2)); } } // mönstrets relief
  if(pud>.01){ float t=uTime*1.; vec2 rp=vec2(0.);
    float rg=max(uRain,pol*pol); if(rg>.05&&dist<38.){ for(int i=0;i<2;i++){ vec2 c=vP.xz*(1.6+float(i)*.9)+float(i)*3.7; vec2 id=floor(c); float h=hash12(id); float tt=fract(t*1.1+h); vec2 q=fract(c)-.5-(vec2(hash12(id+3.),hash12(id+7.))-.5)*.5; float r=length(q); float wv=sin((r-tt*.5)*46.)*smoothstep(.09,.0,abs(r-tt*.5))*(1.-tt); rp+=q/max(r,.01)*wv; } }
    N=normalize(mix(N,vec3(rp.x*.18*rg,1.,rp.y*.18*rg),pud*.9)); }
  bool water=(fl&40)==40; float foam=0.;
  if(water){ float t=uTime;
    if(Ng.y>.6){ vec2 q=vP.xz, w=(texture(uNoise,q*.31+vec2(t*.031,-t*.022)).rg-.5)+(texture(uNoise,q*.83+vec2(-t*.07,t*.055)).gb-.5)*.6; N=normalize(vec3(w.x*.34,1.,w.y*.34)); // yta: krusningar och ljusnät
      float d=texture(uNoise,q*.42+vec2(t*.026,t*.017)+w*.05).r-texture(uNoise,q*.37-vec2(t*.021,-t*.029)).g; foam=smoothstep(.06,.0,abs(d))*.55*smoothstep(.12,.55,vC.g)*(1.-smoothstep(18.,60.,dist)); }
    else { float k=texture(uNoise,vec2(vUv.x*1.3+floor(vP.x*3.)*.13+floor(vP.z*3.)*.29,vUv.y*.42-t*.85)).r; if(k<.44) discard; foam=smoothstep(.5,.72,k); } } // stråle: bryts upp och rinner
  vec3 a=toLin(vC.rgb*uTint.rgb*(paint?uPaint:vec3(1.)))*ta.rgb*1.25; if(lak) a=lA*toLin(vC.rgb*uTint.rgb); if(water) a=mix(a,vec3(.62,.84,.88),foam*.7); if(uCarB.z>0.){ float sn=texture(uNoise,vP.xz*.9+vP.y*.7).r; float bk=sat(uCarB.z*1.6-.5+sn*.5); a=mix(a,vec3(.018,.016,.015),bk); if(paint&&bk>.5) ro=.9; }
  float mv=texture(uNoise,vP.xz*.017+vP.y*vec2(.021,.013)).r, mv2=texture(uNoise,vP.xz*.0047+.21).g;
  if(lay==40){ /* sten: samma berg som i marken. Råhetskanalen är mängden mossa */ float bh; vec3 bn,ba; if(ro>.99) jord(vP,Ng,dP1,dP2,ba,bn,bh); /* packad jord */ else berg(vP,Ng,dP1,dP2,ro-.5,ba,bn,bh); a=toLin(vC.rgb)*ba*1.25; N=normalize(mix(Ng,bn,ndet)); tn=vec4(.5,.5,.8,clamp(.45+.7*bh,0.,1.)); ro=1.; }
  else a*=.80+.28*mv+.14*mv2;
  float rr=clamp(ro*tn.b*1.25,.04,1.);
  a*=mix(1.,.52,wet*smoothstep(.35,.85,ro)*(1.-metal));
  rr=mix(rr,mix(.42,.30,up),wet*.75); rr=mix(rr,.05,pud);
  float ao=vC.a*mix(1.,tn.a,.55);
  Surf s; s.a=a; s.n=N; s.ng=Ng; s.r=rr; s.m=metal; s.ao=ao; s.sss=lay==39?.45:0.; s.rim=.35; s.spec=1.; if(paint&&uCarB.z<.4){ s.spec=1.5; s.rim=.6; }
  if(lay==${L.fabric}&&(fl&4)!=0){ gTyg=1.; s.sss=.2; if(dot(Ng,uSunDir)<0.){ s.ng=-Ng; s.n=-N; s.a*=.55+.3*s.a; } } // lakan och flaggor: solen lyser igenom från baksidan
  float g=(fl&1)!=0?uNight:1.; if((fl&2)!=0){ float k=floor(uTime*9.+vP.x*3.1+vP.z*1.7); g*=.72+.28*step(.22,hash12(vec2(k,3.)))*(.9+.1*sin(uTime*60.)); }
  s.e=lak?lE:(mdl?a*1.6:toLin(vC.rgb))*em*g;
  if(em>.05&&!water){ s.a*=.35; if((fl&1)!=0&&ro<.12) s.a=mix(vec3(.012,.02,.027),s.a,uNight); } // glasrutor: mörka på dagen, tända på natten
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
    uniforms: uni({ uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uGhost: { value: 0 }, uHit: { value: 0 }, /* 1 = skärs inte bort av en öppen lucka */ uEj: { value: 0 }, uPaint: { value: new THREE.Vector3(1, 1, 1) }, uCarA: { value: new THREE.Vector4() }, uCarB: { value: new THREE.Vector4() } }),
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
      ${foliage ? 'attribute vec4 aCol; varying vec2 vUv; varying float vK; uniform float uTime;' : 'attribute vec4 aMat;'}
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
        ${foliage ? '' : `if(abs(aMat.x-${L.hud}.)<.5) gl_Position=vec4(2.,2.,2.,1.); // eld kastar ingen skugga`}
      }`,
    fragmentShader: foliage
      ? 'precision highp float; uniform sampler2D uLeaf; varying vec2 vUv; varying float vK; void main(){ /* hål som är mindre än en skuggpunkt fylls igen, annars blir de till enstaka rutor av ljus */ float w=max(fwidth(vUv.x)*2048.,fwidth(vUv.y)*1024.); if(vK<.5&&texture2D(uLeaf,vUv).a<.42-.055*clamp(log2(max(w,1.)),0.,4.)) discard; gl_FragColor=vec4(1.); }'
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
      float r1(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2))+vW.x*9.)*43758.5453); }
      vec3 hue(float t){ return clamp(abs(fract(t+vec3(0.,.67,.33))*6.-3.)-1.,0.,1.); }
      vec3 pas(float t){ return mix(vec3(.93),hue(t),.42)*.95; }
      float sq(float x){ return x*x; }
      float bx(vec2 p,vec2 b){ vec2 q=abs(p)-b; return max(q.x,q.y); }
      float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*sat(dot(q,e)/dot(e,e))); }
      float rnd(float x,float w){ return .52+.52*sqrt(max(0.,1.-x*x/(w*w))); }
      #define PUT(D,C) { float m_=1.-smoothstep(-aa,aa,D); o.rgb=mix(o.rgb,C,m_); o.a=max(o.a,m_); }
      #define LIT(D,C,E) { float m_=1.-smoothstep(-aa,aa,D); o.rgb=mix(o.rgb,C,m_); o.a=max(o.a,m_); em=max(em*(1.-m_),m_*(E)); }
      /* Varorna i skyltfönstret. p är meter från fönsterbrädan, top fönstrets överkant */
      vec4 goods(int k,vec2 p,float top,float aa,out float em){
        vec4 o=vec4(0.); em=0.;
        if(k==1){ float w=.56,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,1.)),q=r1(vec2(i,2.)); float y=p.y-.04-.22*step(.5,q); vec3 wh=vec3(.95,.93,.9);
          PUT(bx(vec2(x,p.y),vec2(.016,.12+.22*step(.5,q))),wh*.8) PUT(bx(vec2(x,y-.13),vec2(.2,.012)),wh*rnd(x,.21))
          float n=1.+floor(r*2.99); for(float t=0.;t<n;t++){ float cw=.15-.042*t, cy=.145+t*.115; vec3 cc=pas(q+t*.17); PUT(bx(vec2(x,y-cy-.055),vec2(cw,.055)),cc*rnd(x,cw)) float dr=.028+.016*sin(x*70.+t*2.); PUT(bx(vec2(x,y-cy-.11+dr*.5),vec2(cw,dr*.5)),vec3(1.,.97,.94)*rnd(x,cw)) }
          PUT(length(vec2(x,y-.165-n*.115))-.024,vec3(.86,.1,.14)) }
        else if(k==2){ float w=1.02,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,3.)),q=r1(vec2(i,4.)),z=r1(vec2(i,6.)); if(z>.5) x=-x; float y=p.y+.1,T=floor(r*5.999); x-=.018*sin(y*4.2); float ax=abs(x), fo=1.+.06*sin(x*58.+y*11.)+.05*sin(y*41.+x*23.);
          /* 0 skinnjacka, 1 trenchcoat, 2 klänning, 3 stickad tröja, 4 kavaj och slips, 5 huvtröja och shorts */
          vec3 sk=vec3(.9,.86,.81), c1=T<1.?(q<.5?vec3(.16,.15,.17):vec3(.55,.13,.11)):T<2.?vec3(.76,.60,.40):T<3.?(q<.5?vec3(.13,.55,.50):vec3(.86,.38,.50)):T<4.?vec3(.90,.64,.16):T<5.?vec3(.14,.20,.38):vec3(.32,.50,.27), ci=T<1.?vec3(.93,.90,.84):T<2.?vec3(.22,.24,.30):vec3(.95,.94,.90), c2=T<1.?vec3(.19,.30,.50):T<2.?vec3(.12,.13,.17):T<4.?vec3(.30,.32,.38):T<5.?vec3(.13,.18,.34):vec3(.62,.52,.36);
          #define SID(X,W) (.46+.62*sqrt(max(0.,1.-sq((X)/(W)+.3)/1.69)))
          PUT(length(vec2(x,(y-.02)*7.))-.2,vec3(.42)) PUT(bx(vec2(x,y-.3),vec2(.011,.3)),vec3(.62))
          float lb=smoothstep(.12,.72,y), lx=ax-mix(.1,.086,lb), lw=mix(.05,.084,lb); bool bar=T==2.||(T>4.5&&y<.44);
          if(y>.1&&y<.78) PUT(abs(lx)-(bar?lw*.72:lw),(bar?sk:c2*fo)*SID(lx*sign(x),lw)*(.8+.25*lb)) if(T>4.5&&y<.47&&y>.43) PUT(abs(lx)-lw*1.12,c2*.7)
          PUT(max(length(vec2(lx*.85,(y-.09)*1.25))-.062,.052-y),(T<1.||T>4.5?vec3(.93):vec3(.15,.10,.08))*SID(lx,.09)) PUT(bx(vec2(lx,y-.052),vec2(.064,.01)),vec3(.8))
          float sh=y>1.27?mix(.206,.05,smoothstep(1.26,1.40,y)):y>.95?mix(.140,.206,smoothstep(.95,1.23,y)):mix(.176,.140,smoothstep(.70,.95,y)), hem=T==1.?.38:T==2.?.42:T==3.?.72:.68; if(y<.72) sh=T==2.?mix(.29,.176,smoothstep(.42,.74,y)):mix(.236,.176,smoothstep(.38,.72,y)); if(T!=2.) sh+=.012;
          vec3 ty=c1*(T==2.&&y<.86?.84+.18*sin(x*(74.-60.*(y-.42))):fo); if(T==3.) ty=mix(ty,vec3(.93,.89,.80),step(.62,fract(y*8.5)))*(.93+.07*sin(y*420.)); if(y>hem&&y<1.4) PUT(ax-sh,ty*SID(x,sh)*(.72+.3*smoothstep(hem,1.25,y)))
          if(T<2.||T==4.){ float op=T<1.?.05+.02*sat(y-1.):max(0.,(y-1.)*.24); if(y>max(hem,T<1.?0.:1.)&&y<1.385) { PUT(ax-op,ci*(.7+.3*SID(x,.1))) PUT(abs(ax-op-.012)-.012,c1*1.25*SID(x,.2)) } if(T==4.&&y<1.35) PUT(max(ax-.011-.02*sat((1.3-y)*1.6),1.02-y),vec3(.72,.14,.12)) if(T>.5&&y<1.) for(float n=0.;n<3.;n++) PUT(length(vec2(x-.03,y-.95+n*.09))-.008,c1*.45) }
          if(T==1.) PUT(max(ax-sh,abs(y-.90)-.02),c1*.68) if(T==2.) PUT(max(ax-sh,abs(y-.92)-.016),vec3(.95,.9,.8)) if(T>4.5){ PUT(abs(ax-.026)-.004+step(1.32,y)+step(y,1.12),vec3(.95)) PUT(max(abs(length(vec2(x,(y-.84)*1.5))-.12)-.004,y-.9),c1*.6) }
          vec2 am=vec2(ax,y); bool bj=x>0.&&q>.3; vec2 a0=vec2(.192,1.27),a1=bj?vec2(.345,1.07):vec2(.262,1.04),a2=bj?vec2(.185,.93):vec2(.238,.80); float hud=T==2.?step(y,1.16):0.; PUT(seg(am,a1,a2)-.036,mix(c1*fo,sk,hud)*SID(x-sign(x)*.25,.12)*.92) PUT(seg(am,a0,a1)-.045,mix(c1*fo,sk,hud)*SID(x-sign(x)*.22,.12)) PUT(length((am-a2-vec2(0.,-.02))*vec2(1.2,.9))-.03,sk*.9)
          if(T==2.){ PUT(seg(vec2(x,y),vec2(-.236,.80),vec2(-.25,.66))-.005,vec3(.35,.2,.12)) PUT(bx(vec2(x+.25,y-.6),vec2(.072,.055))-.01,vec3(.55,.30,.16)*fo) }
          PUT(bx(vec2(x,y-1.40),vec2(.036,.06)),sk*.72) if(T==1.||T==4.) PUT(max(abs(x)-.07,abs(y-1.375-.3*ax)-.016),c1*1.1) if(T>4.5) PUT(length(vec2(x*.8,(y-1.385)*1.7))-.075,c1*.8) if(T==3.) PUT(bx(vec2(x,y-1.385),vec2(.056,.026)),c1*.85)
          PUT(length(vec2(x*(1.24+1.1*sat(1.53-y)),y-1.555))-.108,sk*SID(x,.1)*(.88+.14*smoothstep(1.46,1.62,y)))
          if(T<1.) PUT(bx(vec2(ax-.042,y-1.565),vec2(.034,.019))-.004,vec3(.05)) if(T==1.){ PUT(bx(vec2(x,y-1.612-.25*x*x),vec2(.155,.009)),c1*.55) PUT(bx(vec2(x,y-1.665),vec2(.088-.12*sat(y-1.64),.048)),c1*.62*SID(x,.1)) PUT(bx(vec2(x,y-1.632),vec2(.089,.012)),vec3(.12)) } if(T==3.){ PUT(max(length(vec2(x*1.16,y-1.56))-.121,1.595-y),vec3(.62,.16,.14)*(.9+.12*sin(x*210.))*SID(x,.11)) PUT(length(vec2(x,y-1.695))-.03,vec3(.95)) } }
        else if(k==3){ float w=.6,i=floor(p.x/w),x=p.x-(i+.5)*w,row=step(1.02,p.y),r=r1(vec2(i,5.+row)); float y=p.y-mix(.56,1.44,row)-.06*(r-.5); PUT(max(abs(abs(x)-.12)-.004,.3-y),vec3(.1)) PUT(bx(vec2(x,y),vec2(.215,.29)),vec3(.09,.08,.08)) PUT(bx(vec2(x,y),vec2(.185,.26)),vec3(.95,.92,.84))
          vec2 u=vec2(x,y)*7.; vec3 ink=r<.5?vec3(.74,.08,.1):vec3(.08,.1,.14); float D=9.;
          if(r<.22){ vec2 h=vec2(abs(u.x),u.y+.15); D=h.y+h.x>1.?length(h-vec2(.3,.7))-.42:min(length(h-vec2(0.,1.)),length(h-.5*max(h.x+h.y,0.)))*sign(h.x-h.y)*.8; }
          else if(r<.44){ float an=atan(u.x,u.y),se=1.2566; an=mod(an+se*.5,se)-se*.5; D=length(u)*cos(an)-.42-.0*an; D=max(D,length(u)-1.); D=min(D,length(u)*(1.+1.1*abs(an))-.95); }
          else if(r<.62){ D=max(length(u)-.85,.68-length(u-vec2(.35,.12))); }
          else if(r<.82){ D=min(length(vec2(u.x,u.y-.18)*vec2(1.,1.08))-.66,bx(u+vec2(0.,.55),vec2(.34,.3))); D=max(D,.17-length(vec2(abs(u.x)-.26,u.y-.12))); if(u.y<-.5) D=max(D,.05-abs(fract(u.x*4.)-.5)*.25); }
          else { D=min(min(abs(u.x)-.08,abs(length(u-vec2(0.,.78))-.2)-.07),max(abs(length(u-vec2(0.,.05))-.72)-.09,u.y+.05)); D=max(D,abs(u.y)-1.); D=min(D,bx(u-vec2(0.,.42),vec2(.36,.07))); }
          PUT(D/7.,ink) }
        else if(k==4){ for(float s=0.;s<2.;s++){ float w=.15,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,7.+s)),y=p.y-s*.52; PUT(bx(vec2(p.x,y+.012),vec2(9.,.012)),vec3(.32,.22,.14)) if(r>.12){ float bh=.19+.07*r, nw=y>bh+.03?.014:mix(.043,.014,smoothstep(bh-.02,bh+.03,y)); vec3 gc=r<.4?vec3(.5,.24,.05):r<.65?vec3(.06,.32,.14):r<.85?vec3(.72,.78,.78):vec3(.55,.06,.1); if(y>0.&&y<bh+.12) PUT(abs(x)-nw,gc*(.5+1.1*exp(-sq((x+.016)*60.))+.25*r)) if(y>.06&&y<.14) PUT(abs(x)-.041,vec3(.92,.88,.76)*rnd(x,.05)) } }
          { float w=1.15,i=floor(p.x/w),x=p.x-(i+.5)*w,y=p.y-(top-.62); PUT(max(abs(x)-.007,-y),vec3(.05)) if(y<.02&&y>-.17){ float sw=mix(.17,.05,smoothstep(-.17,.02,y)); LIT(abs(x)-sw,mix(vT,vec3(1.,.8,.5),.45)*(1.2+1.2*smoothstep(.0,-.17,y)),1.6) } } }
        else if(k==5){ for(float s=1.;s>=0.;s--){ float w=.4,sx=p.x+s*.2,i=floor(sx/w),x=sx-(i+.5)*w,r=r1(vec2(i,9.+s)),y=p.y-s*.34; if(s>.5) PUT(bx(vec2(p.x,p.y-.16),vec2(9.,.16)),vec3(.36,.26,.17)*(.8+.2*step(.5,fract(p.y*8.)))) vec3 fc=hue(r*.35+.82+step(.8,r)*.25); 
            for(float j=0.;j<11.;j++){ float a=j*2.4+r*6.,ra=.028*sqrt(j+.5)*1.75; vec2 q=vec2(x-cos(a)*ra,y-.37-sin(a)*ra*.95); PUT(length(q-vec2(.0,-.035))-.045,vec3(.1,.34,.12)) PUT(length(q)*(1.+.22*sin(atan(q.y,q.x)*5.))-.043,mix(fc,vec3(1.),.35*r1(vec2(j,i)))*(.75+.5*smoothstep(-.03,.03,q.y))) PUT(length(q)-.012,vec3(1.,.85,.35)) }
            if(y>0.&&y<.24){ float bw=mix(.085,.125,y/.24); PUT(abs(x)-bw,vec3(.62,.67,.7)*rnd(x,bw)*(1.-.3*step(abs(y-.19),.008))) } } }
        else if(k==6||k==15){ for(float s=2.;s>=0.;s--){ float w=.31,i=floor(p.x/w+s*.5),x=p.x-(i+.5-s*.5)*w,r=r1(vec2(i,11.+s)),q=r1(vec2(i,14.+s)),y=p.y-s*.42; PUT(bx(vec2(p.x,p.y-s*.21),vec2(9.,s*.21)),vec3(.4,.28,.18)*(.75+.12*s)) bool bk=k==6; vec2 b=bk?vec2(.115,.165):vec2(.14,.14); vec3 c1=mix(hue(r)*.7+.1,vec3(.93,.88,.78),step(.72,q)), c2=mix(vec3(.96,.9,.78),hue(r+.45)*.7,step(.6,q)); PUT(bx(vec2(x,y-b.y),b),c1*(.8+.35*(y/(b.y*2.)))) 
            if(bk){ PUT(bx(vec2(x,y-b.y*1.55),vec2(.075,.014)),c2) PUT(bx(vec2(x,y-b.y*1.32),vec2(.05,.01)),c2) PUT(length(vec2(x,y-b.y*.7))-.045,c2) } else { PUT(length(vec2(x,y-b.y))-.105,c2) PUT(length(vec2(x,y-b.y))-.07,c1*.6) PUT(length(vec2(x,y-b.y))-.03,c2) } } }
        else if(k==14){ float w=1.02,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,51.)),q=r1(vec2(i,52.)),y=p.y-1.12; vec2 u=vec2(x/.38,y/.56); PUT(bx(vec2(x,y),vec2(.43,.61)),vec3(.62,.46,.18)*rnd(abs(x)-.41,.1)) vec3 a=mix(hue(r)*.8,vec3(.05,.06,.12),smoothstep(-.9,.9,u.y)), b=mix(vec3(1.,.82,.5),hue(r+.5),.35); LIT(bx(vec2(x,y),vec2(.38,.56)),a,.75)
          LIT(max(length(vec2(x-(q-.5)*.3,y-.12))-.19,bx(vec2(x,y),vec2(.38,.56))),b,1.1) 
          if(q<.34){ float hh=.02+.1*r1(vec2(floor((x+.4)*11.),i))-.16; PUT(max(y-hh,bx(vec2(x,y),vec2(.38,.56))),vec3(.03,.03,.07)) } 
          else if(q<.67){ PUT(min(length(vec2(x-.04,y-.05))-.06,max(abs(x-.04)-.05-.12*sat(-y*2.),max(y-.0,-y-.34))),vec3(.03,.03,.06)) } 
          else { PUT(min(bx(vec2(x,y+.12),vec2(.2,.045)),min(bx(vec2(x+.02,y+.06),vec2(.11,.04)),min(length(vec2(x-.12,y+.17))-.045,length(vec2(x+.12,y+.17))-.045))),vec3(.03,.03,.06)) }
          PUT(bx(vec2(x,y+.36),vec2(.27,.045)),vec3(1.,.95,.85)) for(float j=0.;j<3.;j++) PUT(bx(vec2(x,y+.44+j*.035),vec2(.2-.03*j,.009)),vec3(.8)) }
        else if(k==7){ float w=1.72,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,17.)),y=p.y-.36; vec3 fc=hue(r)*.8+.05; vec2 a=vec2(-.5,0.),b=vec2(.5,0.),h=vec2(.33,.58),t=vec2(-.16,.52),m=vec2(-.06,-.02); for(float s=-1.;s<2.;s+=2.){ vec2 q=vec2(x-s*.5,y); float l=length(q); PUT(max(abs(sin(atan(q.y,q.x)*9.))*l-.006,l-.32),vec3(.7)) PUT(abs(l-.325)-.018,vec3(.06)) PUT(l-.03,vec3(.6)) }
          PUT(seg(vec2(x,y),a,t)-.013,fc) PUT(seg(vec2(x,y),a,m)-.013,fc) PUT(seg(vec2(x,y),m,t+vec2(-.02,.1))-.015,fc) PUT(seg(vec2(x,y),m,h)-.017,fc) PUT(seg(vec2(x,y),t,h)-.017,fc) PUT(seg(vec2(x,y),b,h+vec2(-.05,.13))-.015,fc) PUT(seg(vec2(x,y),h+vec2(-.05,.15),h+vec2(.08,.17))-.014,vec3(.08)) PUT(seg(vec2(x,y),t+vec2(-.12,.12),t+vec2(.07,.13))-.026,vec3(.1,.07,.05)) PUT(length(vec2(x,y)-m)-.06,vec3(.45)) }
        else if(k==8){ for(float s=0.;s<2.;s++){ float w=.98,i=floor(p.x/w+s*.5),x=p.x-(i+.5-s*.5)*w,r=r1(vec2(i,19.+s)),y=p.y-.32-s*.82; PUT(bx(vec2(x,y+.3),vec2(.05,.05)),vec3(.1)) PUT(bx(vec2(x,y),vec2(.4,.27)),vec3(.05,.055,.065)) vec2 u=vec2(x/.375,y/.245); float tt=floor(uTime*.35+r*9.),z=r1(vec2(tt,i)); vec3 sc=z<.3?mix(vec3(.1,.3,.75),vec3(.95,.65,.3),smoothstep(-.4,.5,u.y))*(1.-.7*step(u.y+.35+.16*sin(u.x*5.+uTime*.6),0.)):z<.6?mix(vec3(.12,.5,.2),vec3(.9),step(length(u-vec2(sin(uTime*1.3)*.6,cos(uTime*1.9)*.4)),.1)+step(abs(u.x),.012)):vec3(.85,.2,.22)*step(-.45,u.y)+vec3(.93)*step(u.y,-.45)*step(.35,fract(u.x*7.))+vec3(.15,.12,.1)*step(length(u*vec2(1.5,1.)-vec2(-.5,.1)),.42)*6.*step(-.45,u.y); LIT(bx(vec2(x,y),vec2(.375,.245)),sc*(.85+.15*sin(y*420.)),1.5) } }
        else if(k==9){ for(float s=0.;s<4.;s++){ float w=.17,i=floor(p.x/w+s*.5),x=p.x-(i+.5-s*.5)*w,g=floor(i/6.+s*.08),lx=p.x-(g+.5)*w*6.,r=r1(vec2(i,21.+s)),y=p.y-s*.15; if(abs(lx)<.46-s*.1){ vec3 c1=mix(vec3(.95),hue(r)*.5+.45,step(.6,r)); PUT(bx(vec2(x,y-.07),vec2(.078,.07)),c1*(.82+.2*step(.0,x))) PUT(min(bx(vec2(x,y-.075),vec2(.011,.034)),bx(vec2(x,y-.075),vec2(.034,.011))),vec3(.06,.6,.3)) } }
          { float w=1.02,i=floor(p.x/w),x=p.x-(i+1.)*w; x=abs(p.x-(floor(p.x/w+.5))*w); float y=p.y; if(y<.36&&y>0.) PUT(x-.075,vec3(.1,.45,.36)*rnd(x,.08)*(.8+.6*exp(-sq((x-.03)*50.)))) if(y>=.36&&y<.45) PUT(x-.035,vec3(.9,.86,.7)) } }
        else if(k==10){ for(float s=1.;s>=0.;s--){ float w=.42,sx=p.x+s*.21,i=floor(sx/w),x=sx-(i+.5)*w,r=r1(vec2(i,23.+s)),y=p.y-s*.3; if(s>.5) PUT(bx(vec2(p.x,p.y-.15),vec2(9.,.15)),vec3(.12,.1,.16)) float bw=y<.05?.12:y<.22?mix(.15,.055,smoothstep(.1,.22,y)):.05; if(y>0.&&y<.3) PUT(abs(x)-bw,mix(vec3(.1,.1,.17),vec3(.3,.05,.09),step(.5,r))*rnd(x,bw)*1.3) vec3 gd=r<.7?vec3(1.,.74,.25):vec3(.9,.95,1.); float nk=length(vec2(x,(y-.2)*.8)); LIT(max(abs(nk-.075-.03*r)-.007,y-.2),gd*(1.2+1.4*pow(sat(sin(x*160.+uTime*.7+i)),8.)),.5) LIT(length(vec2(x,y-.105+.035*r))-.016,mix(gd,hue(r*3.),.5)*2.,.8) } }
        else if(k==11){ float w=.62,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,25.)),q=r1(vec2(i,26.)),y=p.y-.34-.12*q; vec3 sk=vec3(.9,.85,.8),hc=r<.3?vec3(.09,.06,.05):r<.55?vec3(.35,.17,.07):r<.8?vec3(.85,.62,.3):hue(q)*.7; PUT(bx(vec2(x,p.y-.08-.06*q),vec2(.1,.08+.06*q)),vec3(.16)) PUT(length(vec2(x*1.1,y-.12))-.17-.05*q,hc*.7) PUT(bx(vec2(x,y+.08),vec2(.045,.1)),sk*.82) PUT(length(vec2(x*1.25,y-.1))-.13,sk*rnd(x,.11)) PUT(max(length(vec2(x*1.12,y-.13))-.155,.145-y+.055*cos(x*13.+q*3.)),hc*(.85+.2*sin(x*120.+q*9.))) PUT(length(vec2(abs(x)-.045,y-.1))-.011,vec3(.2,.17,.16)) PUT(max(abs(length(vec2(x,y-.07))-.035)-.006,y-.05),vec3(.72,.3,.28)) }
        else if(k==12){ float w=.62,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,27.)),n=4.+floor(r*7.); for(float s=0.;s<11.;s++) if(s<n){ float ox=(r1(vec2(i,30.+s))-.5)*.03; PUT(bx(vec2(x-ox,p.y-.025-s*.052),vec2(.2,.0235)),vec3(.9,.82,.68)*(.84+.16*step(.004,abs(p.y-.025-s*.052)))) PUT(bx(vec2(x-ox,p.y-.025-s*.052),vec2(.055,.012)),vec3(.8,.14,.1)) }
          { float w2=1.24,j=floor(p.x/w2),xx=p.x-(j+.5)*w2,y=p.y-(top-.72); PUT(max(abs(abs(xx)-.3)-.004,.3-y),vec3(.1)) PUT(bx(vec2(xx,y),vec2(.42,.31)),vec3(.36,.22,.12)) PUT(bx(vec2(xx,y),vec2(.39,.28)),vec3(.07,.09,.08)) float ln=floor((y+.24)/.085); if(abs(y)<.24&&xx>-.33&&xx<-.33+.4+.2*r1(vec2(ln,j))) PUT(abs(fract((y+.24)/.085)-.5)*.085-.011+.03*step(.55,fract(xx*26.+ln*.4)),vec3(.95,.93,.85)) PUT(bx(vec2(xx-.31,(fract((y+.24)/.085)-.5)*.085),vec2(.035,.011))+step(.24,abs(y)),vec3(1.,.78,.3)) } }
        else if(k==13){ for(float s=1.;s>=0.;s--){ float w=.27,sx=p.x+s*.135,i=floor(sx/w),x=sx-(i+.5)*w,r=r1(vec2(i,41.+s)),y=p.y-s*.3; if(s>.5) PUT(bx(vec2(p.x,p.y-.15),vec2(9.,.15)),vec3(.9,.86,.8)*(.78+.1*step(.5,fract(p.x*3.)))) if(y>0.&&y<.2){ vec2 g=vec2(x*34.+.5*mod(floor(y*30.),2.),y*30.),id=floor(g); vec3 cc=hue(r+.22*r1(id+i)); PUT(abs(x)-.108,cc*(.45+.75*smoothstep(.55,.1,length(fract(g)-.5)))*rnd(x,.12)) } if(y>=.2&&y<.235) PUT(abs(x)-.108,vec3(.8,.88,.92)*rnd(x,.11)) if(y>=.235&&y<.275) PUT(abs(x)-.09,vec3(.8,.2,.25)*rnd(x,.1)) PUT(abs(x+.075)-.008+step(.2,y)+step(y,.01),vec3(1.)) } }
        else { float w=.66,i=floor(p.x/w),x=p.x-(i+.5)*w,r=r1(vec2(i,43.)),q=r1(vec2(i,44.)); 
          if(r<.45){ for(float j=0.;j<7.;j++){ float a=(j-3.)*.36; vec2 e=vec2(sin(a),cos(a))*(.3+.13*r1(vec2(j,i))); float t=sat(dot(vec2(x,p.y-.16),e)/dot(e,e)); PUT(length(vec2(x,p.y-.16)-e*t)-.045*sin(3.14*min(t+.12,1.)),mix(vec3(.08,.3,.12),vec3(.25,.55,.2),r1(vec2(j,i+3.)))*(.7+.5*t)) } if(p.y>0.&&p.y<.18){ float bw=mix(.075,.11,p.y/.18); PUT(abs(x)-bw,mix(vec3(.75,.35,.2),vec3(.9),step(.25,r))*rnd(x,bw)) } }
          else if(r<.78){ float y=p.y/(.34+.2*q), vw=y<1.?mix(.05,.13,sin(3.14*sat(y*.86+.06)))*(y>.84?mix(1.,.6,(y-.84)/.16):1.):0.; if(y>0.&&y<1.) PUT(abs(x)-vw,mix(vT,pas(q),.55)*rnd(x,vw)*(.9+.2*step(.5,fract(y*5.)))) }
          else { float n=2.+floor(q*2.); for(float j=0.;j<3.;j++) if(j<n){ float bw=.17-.035*j; vec3 cc=hue(q+j*.31)*.6+.2; PUT(bx(vec2(x,p.y-.08-j*.16),vec2(bw,.078)),cc) PUT(bx(vec2(x,p.y-.08-j*.16),vec2(.018,.078)),vec3(1.,.9,.6)) } } }
        return o;
      }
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
          int kd=int(vW.y+.5)-2; if(kd>=0){ float dist=length(vP-cameraPosition), aa=.0009*dist+.0012; vec3 dag=ambientAt(N)*.3+uSunCol*shadowAt(vP,N)*.1; 
            for(int L=1;L>=0;L--){ float zt=(L==0?.42:1.15)/max(d.z,.05); vec3 k=o+d*zt; vec2 p=vec2(k.x+vW.x*3.+float(L)*7.3,k.y+ws.y*.5-.03); if(abs(k.x)>hw) continue; float em; vec4 g=goods(kd,p,ws.y,aa,em); float dk=L==0?1.:.62; vec3 il2=lc*1.25*on+dag*(L==0?1.:.35); vec3 pl=mix(vec3(.33,.24,.17),vT*.5,.3)*(.7+.3*step(.02,abs(p.y+.02))); if(p.y<0.){ g=vec4(pl,1.); em=0.; }
              room=mix(room,g.rgb*mix(il2*dk,vec3(em*mix(.35,1.,uNight)*(on+.25)),step(.01,em)),g.a); } } }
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

/** grass: markens färg (linjär). Då tar tuvorna exakt samma ton som marken under och växer ihop med den. */
export function foliageMaterial(leaf: THREE.Texture, grass?: THREE.Vector3): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: uni({ uLeaf: { value: leaf }, uGrass: { value: grass ?? new THREE.Vector3() } }), side: THREE.DoubleSide, alphaToCoverage: true, defines: grass ? { LEAF: 1, GRASS: 1 } : { LEAF: 1 },
    vertexShader: /* glsl */ `
      attribute vec4 aCol;
      varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying vec4 vC; varying float vS; varying float vG;
      uniform float uTime; uniform sampler2D uNoise;
      void main(){ mat4 mm=modelMatrix;
        #ifdef USE_INSTANCING
          mm=modelMatrix*instanceMatrix;
        #endif
        vec4 w=mm*vec4(position,1.); float ph=w.x*.21+w.z*.17; float k=max(position.y-1.,0.); vG=0.;
        #ifdef GRASS
          /* vindbyar som rullar fram över fältet */
          vec2 wp=mm[3].xz; float gu=textureLod(uNoise,wp*.012-vec2(uTime*.030,uTime*.018),0.).r; gu=smoothstep(.42,.78,gu); vG=gu; float hh=max(position.y,0.); w.xz+=vec2(.9,.55)*hh*(gu*.42+.05*sin(uTime*2.3+ph*4.)*(.4+gu));
        #else
        float sm=step(.2,aCol.a)*step(aCol.a,.5); /* små växter i lådor och rabatter darrar bara lite */ w.xz+=vec2(sin(uTime*1.1+ph),cos(uTime*.9+ph))*.03*k*.2*(1.-sm); if(aCol.a<.5) w.xyz+=.035*(1.-.72*sm)*vec3(sin(uTime*3.1+position.x*5.+ph),cos(uTime*2.7+position.z*5.),sin(uTime*2.3+position.y*4.));
        #endif
        vP=w.xyz; vN=normalize(mat3(mm)*normal); vUv=uv; vC=aCol; vS=position.y;
        #ifdef GRASS
          /* alfa: 0 strå, 0,2 blomstjälk, 0,8 blommans mitt, 1 kronblad */
          if(vC.a<.5) vC.rgb=vec3(1.);
          #ifdef USE_INSTANCING_COLOR
            if(vC.a<.1||vC.a>.9) vC.rgb*=instanceColor;
          #endif
        #else
        #ifdef USE_INSTANCING_COLOR
          vC.rgb*=aCol.a>.5?vec3(dot(instanceColor,vec3(.3333))):instanceColor; /* kronan får egen ton, stammen bara ljusare eller mörkare */
        #endif
        #endif
        gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform sampler2D uLeaf; uniform sampler2DArray uAlb,uNrm; uniform float uMs; uniform vec4 uFigP; uniform vec3 uGrass; varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying vec4 vC; varying float vS; varying float vG;
      void main(){
        if(vP.y<uClipY) discard;
        bool bark=vC.a>.5; vec4 t=texture(uLeaf,vUv);
        float lod=distance(cameraPosition,vP), cut=mix(.42,.22,smoothstep(20.,90.,lod)), al=1., fw=fwidth(t.a);
        /* mjuka bladkanter när bilden har flera prov per bildpunkt, annars hård kant */
        if(!bark){ if(uMs>.5){ al=clamp((t.a-cut)/max(fw,.02)+.5,0.,1.); if(al<.08) discard; } else if(t.a<cut) discard; }
        vec3 q1=dFdx(vP),q2=dFdy(vP); vec2 e1=dFdx(vUv),e2=dFdy(vUv);
        /* grenar mellan kameran och spelaren tonas bort */
        #ifdef GRASS
          float f=lod<1.5&&uPass<.5?smoothstep(.35,1.5,lod):1.;
        #else
          float f=1.; if(uPass<.5&&(vC.a<.2||bark)){ f=smoothstep(1.8,3.,lod);
            /* fri sikt till spelaren: ett ovalt hål runt hela kroppen, i allt som är närmare kameran */
            if(uFigP.w>0.){ vec3 F=uFigP.xyz-cameraPosition, r=vP-cameraPosition; float L=max(length(F.xz),.3); vec2 ax=F.xz/L; float t=dot(r.xz,ax); vec3 p=r*(L/max(t,.2)); vec2 e=vec2(dot(p.xz,vec2(-ax.y,ax.x)),p.y-F.y)/(uFigP.w*vec2(1.,1.3)); f=min(f,max(smoothstep(.80,1.2,length(e)),smoothstep(-.12,.16,t-L))); }
            if(bark) f=min(1.,f+.35); }
        #endif
        /* med flera prov per bildpunkt räcker proverna till fyra nivåer, så att mönstret knappt syns */
        if(f<1.){ float g=ign(gl_FragCoord.xy); if(uMs>.5){ al*=min(1.,floor(f*4.+g)*.25); if(al<.08) discard; } else if(g>f) discard; }
        vec3 N=normalize(vN), V=normalize(cameraPosition-vP);
        Surf s; s.a=toLin(vC.rgb); 
        if(bark){ if(dot(N,V)<0.) N=-N; s.sss=0.;
          #ifndef GRASS
            if(vC.a<.9){ /* näver: vit med tunna mörka tvärstreck i grupper och svarta sår, flest nertill */
              float n0=texture(uNoise,vUv*vec2(.5,.35)+.7).g, n1=texture(uNoise,vec2(vUv.x*.62,vUv.y*6.5)).r, n2=texture(uNoise,vec2(vUv.x*.75,vUv.y*.95)+.31).g, k=smoothstep(.40,.75,dot(vC.rgb,vec3(.4))), ned=smoothstep(2.6,.2,vS);
              s.a*=.84+.34*n0; s.a=mix(s.a,s.a*.16,smoothstep(.60,.66,n1)*smoothstep(.40,.56,n0+ned*.10)*k); s.a=mix(s.a,vec3(.024,.020,.018),smoothstep(.66-.10*ned,.72-.10*ned,n2)*k*.92); }
            else { vec3 q=vec3(vUv*vec2(1.,.6),25.); vec4 ta=texture(uAlb,q), tn=texture(uNrm,q); s.a*=ta.rgb*1.35*(.8+.4*texture(uNoise,vUv*.27).g);
              vec3 T=cross(q2,N)*e1.x+cross(N,q1)*e2.x, B=cross(q2,N)*e1.y+cross(N,q1)*e2.y; float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec2 nt=(tn.xy*2.-1.)*1.25; N=normalize((T*nt.x+B*nt.y)*im+N); }
          #endif
        }
        else { s.a*=.62+.6*t.r; s.sss=.85;
          #ifndef GRASS
            if(vC.a<.2) s.a*=mix(1.,.70,sat(-V.y*1.4))*(1.+.45*smoothstep(6.,2.4,lod)); /* kronan är mörkare underifrån, men inte så mörk att man inget ser när man själv står i den */
          #endif
        }
        #ifdef GRASS
          float hg=sat(vS/.52), rot=smoothstep(.0,.42,hg); /* längst ner har strået markens egen färg, så att tuvan växer upp ur marken utan kant */ if(!bark) s.a=grassTone(uGrass*vec3(.83,.87,.75),vP.xz)*mix(vec3(1.),vC.rgb,rot)*mix(1.,mix(.80,1.26,hg)*(.86+.28*t.r),rot)*mix(vec3(1.),vec3(1.08,1.04,.88),hg*.8)*(1.+vG*hg*.28); else { s.a=toLin(vC.rgb); N=normalize(vec3(0.,1.,0.)+normalize(vN)*.4); } s.sss=.28;
        #else
          float mv=texture(uNoise,vP.xz*.013).r; s.a*=.72+.5*mv;
        #endif
        s.a=mix(s.a,s.a*.7,uWet*.5);
        s.n=N; s.ng=N; s.r=mix(.85,.5,uWet*.6); s.m=0.; s.ao=bark?.8:(.55+.45*t.g); s.e=vec3(0.); s.rim=.5; s.spec=.4;
        #ifdef GRASS
          if(!bark) s.ao=mix(.92,s.ao,rot);
        #endif
        float sk; vec3 c=shade(s,vP,V,sk);
        #ifdef GRASS
          float tr=pow(sat(dot(-V,uSunDir)*.5+.5),3.)*shadowAt(vP,N); c+=s.a*uSunCol*tr*hg*.26*vec3(1.05,1.,.6);
        #else
          if(!bark){ float tr=pow(sat(dot(-V,uSunDir)*.5+.5),3.)*shadowAt(vP,N); c+=s.a*uSunCol*tr*(vC.a<.2?.38:.26)*vec3(1.02,1.,.58); }
        #endif
        c=fogged(c,vP,cameraPosition);
        gl_FragColor=vec4(max(c,0.),al);
      }`,
  });
}
