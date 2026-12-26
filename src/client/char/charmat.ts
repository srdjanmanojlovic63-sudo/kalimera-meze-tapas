/** Material för figurer: hud med ljusspridning, hår med strimglans, ögon, tyg med veck. Delar ljusmodell med världen. */
import * as THREE from 'three';
import { G, GLSL_COMMON, GLSL_LIGHT, GLSL_VERT_PARS, type Uniforms } from '../render/glsl.ts';

const VERT = /* glsl */ `
${GLSL_VERT_PARS}
attribute vec4 aUv, aCol, aMat, aNor, aSew;
varying vec3 vP; varying vec3 vN; varying vec4 vUv; varying vec4 vC; flat varying vec4 vM; varying float vF; varying vec2 vS; flat varying vec2 vL;
void main(){
  vec3 objectNormal=normal; vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w=modelMatrix*vec4(transformed,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); vUv=aUv; vC=aCol; vM=aMat; vF=max(aNor.w,0.); vS=aSew.xy/vec2(32768.,65535.); vL=aSew.zw;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHT}
uniform sampler2DArray uAlb,uNrm,uSew; uniform float uTile[44]; uniform sampler2D uAtlas; uniform float uHit,uGhost,uWetK,uMs,uLampK,uHet;
varying vec3 vP; varying vec3 vN; varying vec4 vUv; varying vec4 vC; flat varying vec4 vM; varying float vF; varying vec2 vS; flat varying vec2 vL;
// Hårets kanter: slingor som delar sig i strån, stubb som punkter, bryn och fransar
float sk1(float d){ return clamp(d/max(fwidth(d),1e-4)+.5,0.,1.); }
float haralfa(vec2 uv, float n, int m){
  float t=vS.y;
  if(m==1){ float e=1.-abs(vS.x*2.-1.), n2=clamp((texture(uAlb,vec3(uv.x*.83+.31,uv.y*.05,35.)).a-.30)*2.5,0.,1.); return sk1(e-n*mix(.08,.70,t*t))*sk1((1.-t)*4.6-n2)*sk1(t*16.+.30-n2); }
  if(m==2){ // korta strån, slumpvis utlagda; på håll bara en mjuk ton
    float d=vS.x; vec2 p=vUv.xy*vec2(880.,400.), b=floor(p-.5); float w=max(fwidth(p.x),fwidth(p.y)), a=0.;
    for(int k=0;k<4;k++){ vec2 i=b+vec2(k&1,k>>1); float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453), g=fract(h*57.31); a=max(a,step(fract(h*91.7),d)*sk1(.68*sqrt(max(0.,1.-t*(.70+.55*g)))-length(p-i-vec2(h,g)))); }
    return mix(a,clamp(1.02-t*.85+(ign(gl_FragCoord.xy)-.5)*.24*step(.02,t),0.,1.)*d,smoothstep(.45,1.1,w)); }
  if(m==5) return sk1(n-mix(.10,.62,t));
  if(m==3){ float e=1.-abs(vS.x*2.-1.); return clamp(min(e*1.5,min(t*7.,(1.-t)*4.))*1.5-n*.75,0.,.94); }
  float x=vS.x*30., c=abs(fract(x)-.5), w=.50*(1.-t*.94), fw=fwidth(x); return mix(clamp((w-c)/max(fw,1e-4)+.5,0.,1.),2.*w,smoothstep(.35,.9,fw));
}
void main(){
  if(vP.y<uClipY) discard;
  int fl=int(vM.w+.5), lay=(fl&1)!=0?37:int(vM.x+.5); float em=vM.y/255.; em=em*em*10.; float ro=vM.z/255.;
  bool skin=(fl&1)!=0, hair=(fl&2)!=0, eye=(fl&4)!=0, cloth=(fl&8)!=0, metal=(fl&16)!=0, lash=(fl&64)!=0;
  vec2 uv=vUv.xy*uTile[lay]*(cloth?(lay==20?3.6:lay==32?1.7:lay==33?2.1:lay==34?1.5:lay==30?6.5:1.6):1.); vec4 ta=texture(uAlb,vec3(uv,float(lay))), tn=texture(uNrm,vec3(uv,float(lay)));
  vec3 Ng=normalize(vN), V=normalize(cameraPosition-vP); if(!gl_FrontFacing&&dot(Ng,V)<-.24) Ng=-Ng; vec3 N=Ng; // baksidor precis i konturen behåller sin normal, annars blir kanten prickig
  vec3 a=toLin(vC.rgb)*ta.rgb*(skin?.86:1.25); float aA=0.;
  if(vUv.z>0.){ vec4 t=texture(uAtlas,vUv.zw); if(t.a>.004){ a=mix(a,toLin(clamp(t.rgb/t.a,0.,1.))*mix(1.,ta.r*1.25,.7)*(skin?.75:1.),t.a); aA=t.a; } }
  vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 d1=dFdx(vUv.xy), d2=dFdy(vUv.xy); vec3 p2=cross(dp2,Ng), p1=cross(Ng,dp1); vec3 T=p2*d1.x+p1*d2.x, B=p2*d1.y+p1*d2.y; float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); T*=im; B*=im;
  vec2 nt=(tn.xy*2.-1.)*(skin?.35:lay==33?.7:lay==20||lay==30?.30:cloth?.42:.85);
  vec3 sn=vec3(0.); float cv=1.; vec2 s1=dFdx(vS), s2=dFdy(vS);
  if(vL.x>.5){ // sömnadsarket: veck, sömmar, fickor och tråd
    vec4 sw=textureGrad(uSew,vec3(vS,vL.x-1.),s1,s2); vec2 sl=(sw.xy*255.-128.)/127.*1.3*vF; vec3 Ts=p2*s1.x+p1*s2.x, Bs=p2*s1.y+p1*s2.y; sn=Ts*inversesqrt(max(dot(Ts,Ts),1e-16))*sl.x+Bs*inversesqrt(max(dot(Bs,Bs),1e-16))*sl.y; cv=mix(1.,sw.z*2.,vF);
    float hi=max(cv-1.,0.); a*=cv<1.?mix(.40,1.,cv):1.+hi*(lay==32?1.1:.45); if(lay==30) a=mix(a,a*1.7+.02,min(hi*1.2,.8));
    vec3 tc=vL.y<.5?a*1.5+.012:vL.y<1.5?vec3(.66,.31,.065):vL.y<2.5?vec3(.78,.76,.70):vec3(.02); a=mix(a,tc*mix(.55,1.,min(cv,1.)),sw.w*min(vF,1.)); }
  else if(vF>.01){ vec2 e=vec2(.007,0.); 
    #define FH(q) (textureLod(uNoise,(q)*vec2(.55,1.7)+.13,4.).r*.65+textureLod(uNoise,mat2(.86,.5,-.5,.86)*(q)*vec2(.8,2.3)+.37,3.6).g*.45)
    float h0=FH(vUv.xy); vec2 g=vec2(FH(vUv.xy+e.xy)-h0,FH(vUv.xy+e.yx)-h0)/e.x; nt-=clamp(g*.055,-.55,.55)*vF; a*=mix(1.,.84+.32*h0,vF*.8); }
  float al=1.; int hm=vL.x<.5?int(vL.y+.5):0; bool luden=hair&&(hm==2||hm==5||hm==6); if(hm>0&&hm<6&&(hair||lash)){ al=haralfa(uv,clamp((ta.a-.30)*2.5,0.,1.),hm); if(uMs<.5){ if(al<.5) discard; al=1.; } else if(al<.06) discard; }
  if(!eye) N=normalize(T*nt.x+B*nt.y+Ng*max(.4,sqrt(max(1.-dot(nt,nt),0.)))-sn);
  Surf s; s.ng=Ng; s.n=N; s.m=metal?1.:0.; s.r=clamp(ro*mix(1.,tn.b*1.25,skin||eye?0.:1.),.05,1.); s.ao=vC.a*mix(1.,tn.a,cloth?.5:.15)*mix(.45,1.,min(cv,1.)); s.sss=skin?(1.-aA*.8)*mix(.38,1.,smoothstep(.12,.55,vC.g)):hair?.35:cloth?.12:0.; s.rim=skin?.55:.6; s.spec=skin?.75:hair?.35:cloth?.55:1.; s.e=toLin(vC.rgb)*em;
  s.r=mix(s.r,s.r*.55,uWetK); a*=mix(1.,skin?.94:.68,uWetK*(metal||eye?0.:1.));
  if(eye){ float r=length(vUv.xy); float an=atan(vUv.y,vUv.x); float st=texture(uNoise,vec2(an*1.27,r*.35)).r; float fw=max(length(dFdx(vUv.xy)),length(dFdy(vUv.xy))), ly=smoothstep(.02,.17,fw), sk0=.02+fw*.75; /* ly: ögat är så litet i bilden att pupillen och kanten flyter ihop med färgen */ float ir=1.-smoothstep(.575-sk0,.575+sk0,r); float pu=1.-smoothstep(.25-sk0,.25+sk0,r);
    vec3 ic=toLin(vC.rgb)*(.55+.95*st)*(.55+1.05*smoothstep(-.45,.45,-vUv.y+.1)); ic=mix(ic,ic*1.9,smoothstep(.45,.27,r)*.55); ic*=1.-.72*smoothstep(.42,.58,r); vec3 sc=vec3(.80,.77,.74)*(1.-.30*smoothstep(.55,1.,r)); sc=mix(sc,vec3(.72,.42,.36),smoothstep(.75,1.05,r)*.5); a=mix(sc,ic,ir); a=mix(a,vec3(.006),pu*ir); a*=mix(vec3(1.),mix(vec3(.64),vec3(.40),ir),ly); float sh=smoothstep(.62,.12,vUv.y); a*=mix(.42,1.,sh)*vC.a; s.r=.09; s.sss=.6; s.ao=mix(.7,1.,sh); s.rim=0.; s.spec=.9; }
  if(lash){ s.spec=.2; s.rim=.1; } if(hm==3){ s.spec=.12; s.rim=.10; s.sss=0.; s.r=.9; } // brynen ska aldrig blänka ljusare än huden
  if(hair&&!gl_FrontFacing) s.ao=s.ao*.60+.16; // insidan av hängande hår
  gLk=uLampK; gSk=skin||eye||lash?1.:hair?.6:0.; s.a=a; float sk; vec3 c=shade(s,vP,V,sk);
  vec3 vp=(vP+Ng*.85-uVolMin)*uVolInv; vec3 lamp=(texture(uVolA,vp).rgb+texture(uVolN,vp).rgb*uNight)*gLk; if(any(lessThan(vp,vec3(0.)))||any(greaterThan(vp,vec3(1.)))) lamp=vec3(0.);
  float nv=sat(dot(N,V));
  if(hair){ // Kajiya-Kay: två förskjutna strimmor längs hårstråna
    vec3 tg=luden?normalize(Ng*1.15+B*.35+T*(ta.r-.5)*.5):normalize(B+Ng*(ta.r-.5)*.5); // stubb och krull står rakt ut
    vec3 H1=normalize(uSunDir+V), H2=normalize(vec3(0.,1.,0.)+V*.9); float a1=sqrt(max(0.,1.-pow(dot(tg,H1),2.))), a2=sqrt(max(0.,1.-pow(dot(tg,H2),2.))); float sh=shadowAt(vP,Ng); vec3 hc2=mix(a*2.2,vec3(.5),.25)*(hm==3?.22:1.);
    c+=(uSunCol*sh*pow(a1,48.)*.30*step(0.,dot(Ng,uSunDir)+.2)+(uSky*sk+lamp*1.1)*pow(a2,26.)*.55)*hc2*vC.a;
    for(int i=0;i<uDLn;i++){ vec3 d=uDLp[i].xyz-vP; float dd=length(d); if(dd>uDLp[i].w) continue; vec3 H3=normalize(d/dd+V); float a3=sqrt(max(0.,1.-pow(dot(tg,H3),2.))); float at=1.-dd*dd/(uDLp[i].w*uDLp[i].w); c+=uDLc[i].rgb*at*at/(1.+dd*dd*.18)*pow(a3,40.)*.3*hc2*sat(dot(Ng,d/dd)+.3); } }
  if(cloth&&!metal){ c+=a*(ambientAt(N)*sk+lamp*.7)*pow(1.-nv,2.2)*.55*(ro>.6?1.:0.); }
  if(eye){ float i1=1.-smoothstep(.085,.125,length((vUv.xy-vec2(-.17,.20))*vec2(1.,1.1))), i2=1.-smoothstep(.04,.07,length(vUv.xy-vec2(.20,-.21))); float lum=dot(ambientAt(V),vec3(.4))*sk*1.5+dot(lamp,vec3(.4))+dot(uSunCol,vec3(.1)); c+=vec3(1.,.98,.95)*(i1*.95+i2*.35)*(lum+.05); }
  if(uHet>0.) c=vec3((skin||eye||lash?330.:hair?150.:luden?170.:185.+60.*nv)*uHet,0.,0.); /* i värmebilden: huden är varmast */
  if(uHit>.001) c=mix(c,vec3(2.4,.25,.2),uHit*.5);
  if(uGhost>.001){ if(ign(gl_FragCoord.xy)<uGhost) discard; }
  gl_FragColor=vec4(max(fogged(c,vP,cameraPosition),0.),al);
}`;
export function charMaterial(atlas: THREE.Texture): THREE.ShaderMaterial { return new THREE.ShaderMaterial({ uniforms: { ...(G as Uniforms), uAtlas: { value: atlas }, uHit: { value: 0 }, uGhost: { value: 0 }, uWetK: { value: 0 }, uLampK: { value: 1 }, uHet: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, alphaToCoverage: true }); }
