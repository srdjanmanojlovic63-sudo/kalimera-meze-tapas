/** Gemensamma GLSL-block: ljusmodell, skuggor, dimma, brus. Allt i världen ljussätts av samma kod → enhetlig stil. */
import * as THREE from 'three';

export const MAX_DL = 14, /** en huslampas räckvidd inne i rummet, som andel av hur långt den når ut genom fönstren på natten */ INNE = 0.6, /** punkter per sida i kartan över en lampas rum */ LS_N = 64;

const u = <T>(value: T) => ({ value });

/** Globala uniforms – delas (samma objektreferens) av alla material. */
export const G = {
  uTime: u(0),
  uNight: u(0),          // 0 dag → 1 gatubelysning tänd
  uWet: u(0),
  /** Blöta fläckar där något läcker: mitten (x, z), radie och hur blött (0–1). */
  uPol: u([new THREE.Vector4(), new THREE.Vector4()]),
  uRain: u(0),
  uPass: u(0),           // 0 huvudbild, 1 spegling
  uClipY: u(-9999),
  /** En öppen lucka: mitten (x, z), golvets höjd och halva sidan, samt vridningen (cos, sin). Golv och mark skärs bort där. */
  uHal: u(new THREE.Vector4(0, 0, 0, 0)), uHalV: u(new THREE.Vector2(1, 0)),
  uLow: u(0),
  uSunDir: u(new THREE.Vector3(0.4, 0.8, 0.3)),
  uSunCol: u(new THREE.Vector3(3, 2.8, 2.4)),
  uSky: u(new THREE.Vector3(0.4, 0.6, 0.9)),
  uHor: u(new THREE.Vector3(0.6, 0.7, 0.8)),
  uGnd: u(new THREE.Vector3(0.25, 0.22, 0.2)),
  uZen: u(new THREE.Vector3(0.2, 0.4, 0.8)),
  uHaze: u(new THREE.Vector3(0.7, 0.8, 0.9)),
  uFogCol: u(new THREE.Vector3(0.6, 0.7, 0.8)),
  uFogSun: u(new THREE.Vector3(1, 0.8, 0.6)),
  uFog: u(new THREE.Vector4(0.002, 0.03, 0, 0.6)),
  uCloud: u(0.3),
  uMoln: u(0.3),         // hur mycket moln det är på himlen, dag som natt
  uVolN: u<THREE.Texture | null>(null),
  uVolA: u<THREE.Texture | null>(null),
  uVolMin: u(new THREE.Vector3()),
  uVolInv: u(new THREE.Vector3(1, 1, 1)),
  uShadow: u<THREE.Texture | null>(null),
  uShM: u([new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]),
  uShS: u(new THREE.Vector4(12, 34, 90, 220)),
  uShT: u(new THREE.Vector4(0.01, 0.03, 0.08, 0.2)),
  uShPx: u(1 / 4096),
  uShOn: u(1),
  uCamF: u(new THREE.Vector3(0, 0, -1)), // huvudkamerans framåtriktning (för kaskadval)
  uCamP: u(new THREE.Vector3()),
  /** Punkten kameran tittar på (spelaren) och hur brett det ska vara fritt dit. 0 = av. Grenar i vägen tonas bort. */
  uFigP: u(new THREE.Vector4(0, 0, 0, 0)),
  uRefl: u<THREE.Texture | null>(null),
  uReflM: u(new THREE.Matrix4()),
  uReflOn: u(0),
  uNoise: u<THREE.Texture | null>(null),
  uAlb: u<THREE.Texture | null>(null),
  uNrm: u<THREE.Texture | null>(null),
  uMdl: u<THREE.Texture | null>(null),   // färdiga modellers färg, glöd i alfa
  uMdn: u<THREE.Texture | null>(null),   // deras normal (xy), råhet (z) och metall (w)
  uSew: u<THREE.Texture | null>(null),   // plaggens veck, sömmar och fickor: lutning (xy), dal/rygg (z), tråd (w)
  uTile: u<number[]>([]),
  /** 1 medan bilden ritas med flera prov per punkt: hårstrån tonas då ut i stället för att klippas. */
  uMs: u(0),
  uDLn: u(0),
  uDLp: u(Array.from({ length: MAX_DL }, () => new THREE.Vector4())),
  uDLc: u(Array.from({ length: MAX_DL }, () => new THREE.Vector4())),
  uDLd: u(Array.from({ length: MAX_DL }, () => new THREE.Vector4())),
  uDLs: u<number[]>(new Array(MAX_DL).fill(-1)),  // lagret i uLampS, -1 = ljuset går genom allt, -2 = samma men det räcker längre (vapenlampa). +100 = lampa i ett hus, +200 = taklampa
  uLampS: u<THREE.Texture | null>(null),   // lampornas rum: hur långt ljuset når åt varje håll
  uAurora: u(0),
};
export type Uniforms = Record<string, { value: unknown }>;

export const GLSL_COMMON = /* glsl */ `
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DArray;
#define PI 3.14159265
uniform float uTime, uNight, uWet, uRain, uPass, uClipY, uLow, uCloud, uShPx, uShOn, uReflOn, uAurora, uMoln;
uniform vec3 uSunDir, uSunCol, uSky, uHor, uGnd, uZen, uHaze, uFogCol, uFogSun, uVolMin, uVolInv, uCamF, uCamP;
uniform vec4 uFog, uShS, uShT, uHal; uniform vec2 uHalV;
uniform sampler3D uVolN, uVolA;
uniform sampler2D uNoise;
float sat(float x){ return clamp(x,0.,1.); }
vec3 sat3(vec3 x){ return clamp(x,0.,1.); }
bool ihal(vec3 p){ if(uHal.w<=0.) return false; vec2 q=p.xz-uHal.xy; q=abs(vec2(q.x*uHalV.x-q.y*uHalV.y,q.x*uHalV.y+q.y*uHalV.x)); return max(q.x,q.y)<uHal.w&&p.y<uHal.z+.06&&p.y>uHal.z-3.2; }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 toLin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;

export const GLSL_LIGHT = /* glsl */ `
uniform highp sampler2DShadow uShadow;
uniform mat4 uShM[4];
uniform int uDLn;
uniform vec4 uDLp[${MAX_DL}], uDLc[${MAX_DL}], uDLd[${MAX_DL}]; uniform float uDLs[${MAX_DL}]; uniform sampler2DArray uLampS;
/* Lampor i spelarnas hus stannar vid väggar, golv och stängda dörrar men faller ut genom fönstren. d = från punkten mot lampan. fri = 1 där ljuset går ut ur huset. */
#define LSN ${LS_N}.
float rum(int i, vec3 d, float dl, out float fri){
  fri=0.; float k=uDLs[i], R=uDLp[i].w; if(k<-.5) return 1.; k=mod(k,100.);
  vec3 v=-d; vec2 p=v.xz/(abs(v.x)+abs(v.y)+abs(v.z)); if(v.y>0.) p=(1.-abs(p.yx))*vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);
  vec2 q=(p*.5+.5)*LSN-.5, f=fract(q); ivec2 a=clamp(ivec2(floor(q)),0,int(LSN)-1), b=min(a+1,int(LSN)-1); int n=int(k+.5);
  vec4 o=vec4(texelFetch(uLampS,ivec3(a,n),0).r,texelFetch(uLampS,ivec3(b.x,a.y,n),0).r,texelFetch(uLampS,ivec3(a.x,b.y,n),0).r,texelFetch(uLampS,ivec3(b,n),0).r), h=step(.99,o); o*=R;
  if(uDLs[i]>99.&&uDLs[i]<299.) fri=mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); // en lampa som själv sitter utomhus lyser som vanligt
  // Ett över avståndet är linjärt över en plan yta, så väggar och golv blir exakta även när ljuset stryker längs dem
  vec4 w=1./max(o,.05); float m=mix(mix(w.x,w.y,f.x),mix(w.z,w.w,f.x),f.y), n1=max(max(w.x,w.y),max(w.z,w.w)), n0=min(min(w.x,w.y),min(w.z,w.w)), b0=.045+R*.003, b1=.12+R*.005, l=1.-smoothstep(1./m+b0,1./m+b1,dl);
  // Kanten på ett fönster eller en dörr: där tonar ljuset mjukt mellan det som stoppas och det som går igenom
  float kant=smoothstep(1.8,2.6,n1/n0); if(kant>0.) l=mix(l,(1.-(m-n0)/(n1-n0)*smoothstep(1./n1+b0,1./n1+b1,dl))*(1.-smoothstep(1./n0+b0,1./n0+b1,dl)),kant);
  return l;
}
float rum(int i, vec3 d, float dl){ float f; return rum(i,d,dl,f); }
/* Husets lampor når längre på natten där ljuset faller ut ur huset (ute = 1) än inne i rummet. Räckvidd inne, och hur starkt det lyser på avståndet. */
float inne(int i){ return uDLp[i].w*(uDLs[i]>99.?${INNE}:1.); }
float avtag(int i, float d2, float ute){ float r=inne(i), a=max(1.-d2/(r*r),0.); a=a*a/(1.+d2*(uDLs[i]<-1.5?.013:.18)); if(ute>0.){ float R=uDLp[i].w, b=max(1.-d2/(R*R),0.); a=mix(a,b*b*2.6/(1.+d2*.05),ute); } return a; }
/* En taklampa lyser neråt i en bred kägla. Ljuset som faller ut genom ett fönster når ända upp till lampans höjd. */
float kagla(int i, vec3 d, float ute, float m){ vec4 l=uDLd[i]; if(l.w<-1.5) return 1.; float c=dot(-d,l.xyz); return mix(smoothstep(l.w,mix(l.w,1.,m),c),smoothstep(-.02,.14,c),ute); }

struct Surf { vec3 a; vec3 n; vec3 ng; float r; float m; float ao; vec3 e; float sss; float rim; float spec; };

/* Hud (1) och hår (.6): skuggan tas en bit närmare solen och suddas mer, så att ansiktet inte skuggar sig självt i klumpar. Sätts av figurernas material. */
float gSk=0.;
float gTyg=0.; // 1 = tunt tyg som vajar: skuggas inte av sina egna veck
/* Hur mycket av platsens bakade lampor som når ytan (1 = allt). Menyns figur får mindre av skyltens sken, så att strålkastarna får forma ansiktet. */
float gLk=1.;
float shadowAt(vec3 P, vec3 N){
  if(uShOn<.5) return 1.;
  float vz = dot(P-uCamP,uCamF);
  // Dithrad övergång mellan kaskader döljer skarvarna
#ifdef VTX
  float dz = vz;
#else
  float dz = vz*(1.+(ign(gl_FragCoord.xy)-.5)*.12);
#endif
  int i = dz<uShS.x?0:dz<uShS.y?1:dz<uShS.z?2:3;
  if(vz>uShS.w) return 1.;
  float tx = i==0?uShT.x:i==1?uShT.y:i==2?uShT.z:uShT.w;
  float sl = 1.-sat(dot(N,uSunDir));
  vec4 q = uShM[i]*vec4(P+N*tx*(1.1+2.2*sl)+uSunDir*(tx*.6+gSk*.070+gTyg*.07),1.);
  if(q.x<.003||q.x>.997||q.y<.003||q.y>.997||q.z>1.) return 1.;
  vec2 uv = q.xy*.5+vec2(float(i&1),float(i>>1))*.5;
  float s=0.;
  if(uLow>.5||uPass>.5){ s=texture(uShadow,vec3(uv,q.z)); }
  else if(gSk>.9){ for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++) s+=float((3-abs(x))*(3-abs(y)))*texture(uShadow,vec3(uv+vec2(x,y)*uShPx*2.,q.z)); s/=81.; }
  /* tältformade vikter: solfläckar genom löven blir runda i stället för fyrkantiga */
  else { for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) s+=float((2-abs(x))*(2-abs(y)))*texture(uShadow,vec3(uv+vec2(x,y)*uShPx*(1.4+gSk*1.1+.7*sl*sl),q.z)); s/=16.; }
  return mix(s,1.,smoothstep(uShS.w*.85,uShS.w,vz));
}
float cloudShadow(vec3 P){
  vec2 p=(P.xz+uSunDir.xz/max(uSunDir.y,.2)*60.)*.0016+uTime*.0011;
  float n=texture(uNoise,p).r*.65+texture(uNoise,p*2.7+.3).g*.35;
  return mix(1.,smoothstep(.3,.62,n)*.75+.25,uCloud);
}
vec3 skyCol(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(uHaze,uHor,smoothstep(0.,.16,y)); c=mix(c,uZen,smoothstep(.08,.75,y));
  float s=max(dot(d,uSunDir),0.); c+=uFogSun*(pow(s,8.)*.25+pow(s,90.)*.8)*uFog.w;
  return c;
}
vec3 ambientAt(vec3 n){
  float h=n.y*.5+.5;
  return mix(mix(uGnd,uHor,smoothstep(0.,.52,h)),uSky,smoothstep(.45,1.,h));
}
float D_ggx(float nh,float a){ float a2=a*a, d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d+1e-5); }

/** Gräsets ton på en plats: samma för marken och för tuvorna. */
vec3 grassTone(vec3 a, vec2 p){ float m1=texture(uNoise,p*.017).r, m2=texture(uNoise,p*.0041+.21).g, m3=texture(uNoise,p*.0013+.6).b; a*=.72+.34*m1+.26*m2; return mix(a,a*vec3(1.13,1.01,.80),smoothstep(.45,.75,m3)*.55); }

/** Stylized men fysiskt förankrad ljussättning. */
// Hur kulört ett ljus är: 0 = vanlig varm lampa, 1 = neon
float kulor(vec3 c){ float a=max(c.r,max(c.g,c.b)); return smoothstep(.62,.93,1.-min(c.r,min(c.g,c.b))/max(a,1e-4)); }
vec3 shade(Surf s, vec3 P, vec3 V, out float skyv){
  vec3 L=uSunDir;
  float nl=dot(s.n,L), gl=dot(s.ng,L);
  // Ytor som solen bara stryker längs får inget solljus: där blir skuggans kant till strimmor
  float sh = gl>-.30 ? shadowAt(P,s.ng)*(s.sss>.01?smoothstep(-.30,-.02,gl):smoothstep(0.,.11,gl)) : 0.;
  if(uCloud>.01) sh*=cloudShadow(P);
  // Mjuk toon-ramp: bred, ren ljuszon och tydlig skuggkant
  float w=.10+.35*s.sss;
  float lit=smoothstep(-w*.5,.34+w,nl);
  lit=mix(lit,lit*lit*(3.-2.*lit),.5);
  float direct=lit*sh;
  vec3 vp=(P+s.ng*.85-uVolMin)*uVolInv;
  vec4 va=texture(uVolA,vp), vn=texture(uVolN,vp);
  if(any(lessThan(vp,vec3(0.)))||any(greaterThan(vp,vec3(1.)))){ va=vec4(0.); vn=vec4(0.,0.,0.,1.); }
  skyv=vn.a;
  vec3 lampL=(va.rgb+vn.rgb*uNight)*gLk;
  // Riktningskänsla för de bakade lamporna: jämför ljuset framför och bakom normalen
  vec3 vp2=(P+s.n*2.1-uVolMin)*uVolInv;
  vec3 l2=(texture(uVolA,vp2).rgb+texture(uVolN,vp2).rgb*uNight)*gLk;
  lampL=mix(lampL,l2,.45)*(.62+.38*sat(s.n.y*.5+.75));
  // Hud i neonljus: behåll hudtonen i stället för att bli knallröd
  #ifdef LEAF
  float hk=0.;
  #else
  float hk=.6*smoothstep(.3,.5,s.sss); lampL=mix(lampL,vec3(dot(lampL,vec3(.36,.44,.20))),hk*mix(.3,1.,kulor(lampL)));
  #endif
  vec3 amb=ambientAt(s.n)*mix(.1,1.,skyv)*s.ao;
  // Lyft skuggor mot kallt, ljus mot varmt
  vec3 dif=amb+uSunCol*direct, lam=lampL*s.ao;
  // Varm terminator (ger hudton och målad känsla)
  float term=smoothstep(-.25,.12,nl)*(1.-smoothstep(.12,.55,nl))*sh;
  dif+=uSunCol*term*(gSk>.9?vec3(.21,.080,.045):gSk>.1?vec3(.115,.085,.055):vec3(.34,.10,.04))*(.25+s.sss*1.3); // hår får ingen blodröd skuggkant
  vec3 F0=mix(vec3(.045),s.a,s.m);
  float nv0=dot(s.n,V), nv=sat(nv0);
  // Kantljus som bara får plats på en bråkdel av en bildpunkt blir prickar: tona bort det där
  float thin=1.;
  #ifndef VTX
  thin=(1.-smoothstep(.16,.42,fwidth(nv0)))*smoothstep(-.04,.09,nv0);
  #endif
  float a=max(s.r*s.r,.02);
  vec3 spec=vec3(0.);
  { vec3 H=normalize(L+V); float nh=sat(dot(s.n,H)); float f=pow(1.-sat(dot(V,H)),5.);
    spec+=uSunCol*sh*sat(nl*4.)*min(D_ggx(nh,a)*.25,6.)*(F0+(1.-F0)*f); }
  // På natten når skenet från fönster och öppna dörrar längre ut på gräset än det gör inne i rummet
  float ute=uNight*smoothstep(.3,.6,skyv);
  for(int i=0;i<uDLn;i++){
    vec4 lc=uDLc[i];
    vec3 d=uDLp[i].xyz-P; float d2=dot(d,d), r=ute>.01?uDLp[i].w:inne(i);
    if(d2>r*r) continue;
    float dl=sqrt(d2); d/=dl;
    float att=avtag(i,d2,0.)*kagla(i,d,0.,.45); if(att<.002&&(ute<.01||uDLs[i]<99.)) continue;
    if(uDLs[i]>-.5){
      // Punkten flyttas en bit ut från ytan, så att en vägg som ljuset stryker längs inte skuggar sig själv
      vec3 e=d*dl-s.ng*.12; float el=length(e), fri, vis=rum(i,e/el,el,fri); if(s.sss<.01) vis*=smoothstep(-.2,-.01,dot(s.ng,d));
      if(vis<.002) continue; if(fri*ute>0.) att=avtag(i,d2,fri*ute)*kagla(i,d,fri*ute,.45); att*=vis; if(att<.002) continue;
    }
    float n0=dot(s.n,d);
    lam+=mix(lc.rgb,vec3(dot(lc.rgb,vec3(.36,.44,.20))),hk*.7*mix(.3,1.,kulor(lc.rgb)))*(1.-hk*.3)*att*sat((n0+.28)/1.28);
    vec3 H=normalize(d+V); float nh=sat(dot(s.n,H)); float f=pow(1.-sat(dot(V,H)),5.);
    spec+=lc.rgb*att*sat(n0*3.)*min(D_ggx(nh,a)*.22,5.)*(F0+(1.-F0)*f);
  }
  // Under en stark lampa får ansiktet färg i stället för att bränna ut till vitt
  if(hk>0.){ float q=dot(lam,vec3(.36,.44,.20))-.8; if(q>0.) lam*=mix(1.,(.8+q/(1.+q*.8))/(.8+q),hk/.6); }
  dif+=lam;
  float fr=pow(1.-nv,4.)*mix(.35,1.,thin);
  vec3 R=reflect(-V,s.n);
  vec3 F=F0+(max(vec3(1.-s.r),F0)-F0)*fr;
  // Omgivningsspegling: himmel + bakade lampor i speglingsriktningen
  vec3 vr=(P+R*2.6-uVolMin)*uVolInv;
  vec3 env=mix(ambientAt(R),skyCol(R),1.-s.r)*mix(.08,1.,skyv)+(texture(uVolA,vr).rgb+texture(uVolN,vr).rgb*uNight)*.8*gLk;
  vec3 c=s.a*(1.-s.m*.85)*dif + (spec+env*F*(1.-s.r*.65))*s.spec*mix(.4,1.,s.ao);
  // Rim: separerar figurer från bakgrunden
  float rim=pow(1.-nv,3.)*sat(s.n.y*.6+.6)*thin;
  c+=(uHor*.55*skyv+lampL*.8+uSunCol*.10*sh)*rim*s.rim*(.25+s.a);
  return c+s.e;
}
vec3 fogged(vec3 c, vec3 P, vec3 cam){
  vec3 d=P-cam; float l=length(d); vec3 v=d/max(l,1e-4);
  float k=uFog.y, fy=k*d.y;
  float in1=abs(fy)>1e-3?(1.-exp(-fy))/fy:1.;
  float f=1.-exp(-uFog.x*exp(-k*max(cam.y-uFog.z,0.))*l*in1);
  vec3 fc=mix(uFogCol,uFogSun,pow(max(dot(v,uSunDir),0.),5.)*uFog.w*.7);
  return mix(c,fc,sat(f));
}
`;

/** Vertexhuvud som klarar vanliga, instansierade och skinnade nät. */
export const GLSL_VERT_PARS = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
`;

/** Bakgrundsbrus: 256² RGBA, sömlöst. r,g,b = fbm med olika frön, a = vitt brus. */
/**
 * Berg och sten i världens koordinater: brottytor från tre håll, regnränder, lav och mossa där det är plant.
 * N in är ytans normal, Nr ut är normalen med brotten inräknade. mk lägger till (eller drar från) mossa.
 */
export const BERG_GLSL = /* glsl */ `
void berg(vec3 p, vec3 N, vec3 dx, vec3 dy, float mk, out vec3 a, out vec3 Nr, out float h){
  /* nära: fina flagor i den andra skalan. Långt bort: jättebrott i stället, så att mönstret inte upprepar sig över hela bergssidan */
  float ds=distance(cameraPosition,p), nr=smoothstep(56.,30.,ds), la=smoothstep(60.,130.,ds), tv=max(nr,la), t=uTile[40], u=ds<58.?t*3.1:t*.21; vec3 w=abs(N); w*=w; w*=w; w=max(w-.03,0.); w/=w.x+w.y+w.z; vec3 al=vec3(0.), nw=vec3(0.); vec2 lv=vec2(0.); h=0.;
  for(int i=0;i<3;i++){ float k=i==0?w.x:i==1?w.y:w.z; if(k<.01) continue; vec2 q=i==0?p.zy:i==1?p.xz:p.xy, qx=i==0?dx.zy:i==1?dx.xz:dx.xy, qy=i==0?dy.zy:i==1?dy.xz:dy.xy; q+=float(i)*.37;
    vec4 c=textureGrad(uAlb,vec3(q*t,40.),qx*t,qy*t), c2=textureGrad(uAlb,vec3(q*u+.3,40.),qx*u,qy*u); vec2 n=(textureGrad(uNrm,vec3(q*t,40.),qx*t,qy*t).xy*2.-1.)*(1.-.62*la)+(textureGrad(uNrm,vec3(q*u+.3,40.),qx*u,qy*u).xy*2.-1.)*(.55*nr+1.1*la);
    al+=mix(c.rgb,vec3(.68),la*.62)*(.62+.48*mix(vec3(.68),c2.rgb,tv*(1.+la*.5)))*k; h+=(mix(c.a,.45,la*.5)*.72+mix(.45,c2.a,tv)*.28)*k; nw+=(i==0?vec3(0.,n.y,n.x):i==1?vec3(n.x,0.,n.y):vec3(n.x,n.y,0.))*k; lv+=vec2(texture(uNoise,q*.53).b,texture(uNoise,q*.12+.3).g)*k; }
  Nr=normalize(N+nw); float n1=texture(uNoise,p.xz*.021+p.y*.013).r, n2=texture(uNoise,p.xz*.11+p.y*.07).g;
  a=al*vec3(.338,.318,.296)*1.2*mix(vec3(.80,.87,.98),vec3(1.12,.99,.89),smoothstep(.34,.66,n1))*(.80+.40*n2)*(.80+.34*h);
  a*=1.-.24*smoothstep(.55,.72,texture(uNoise,vec2((p.x+p.z)*.19,p.y*.018)).r)*smoothstep(.8,.45,N.y); /* regnränder i lodräta väggar */
  a=mix(a,vec3(.40,.42,.33),smoothstep(.66,.70,lv.x)*smoothstep(.55,.68,lv.y)*.34); /* lav */
  float m=smoothstep(.02,.20,Nr.y*.40+N.y*.60-.80+(n2-.5)*.85+(.5-h)*.45+(lv.x-.5)*.35+mk);
  if(m>.01){ float s=uTile[41]; vec4 c=textureGrad(uAlb,vec3(p.xz*s,41.),dx.xz*s,dy.xz*s); vec2 n=textureGrad(uNrm,vec3(p.xz*s,41.),dx.xz*s,dy.xz*s).xy*2.-1.; float m1=smoothstep(.28,.56,m*.8+c.a*.35*m); a*=1.-.42*smoothstep(.0,.3,m)*(1.-m1);
    a=mix(a,c.rgb*mix(vec3(.036,.078,.024),vec3(.072,.110,.032),n1*.7+lv.x*.3)*1.25,m1); Nr=normalize(mix(Nr,N+vec3(n.x,0.,n.y)*.8,m1)); h=mix(h,.35+c.a*.4,m1); }
}`;

export function makeNoiseTexture(): THREE.DataTexture {
  const N = 256, d = new Uint8Array(N * N * 4);
  const rnd = (x: number, y: number, s: number) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x: number, y: number, p: number, s: number) => {
    const xi = Math.floor(x), yi = Math.floor(y); let u0 = x - xi, v0 = y - yi; u0 = u0 * u0 * (3 - 2 * u0); v0 = v0 * v0 * (3 - 2 * v0);
    const m = (a: number) => ((a % p) + p) % p;
    const a = rnd(m(xi), m(yi), s), b = rnd(m(xi + 1), m(yi), s), c = rnd(m(xi), m(yi + 1), s), e = rnd(m(xi + 1), m(yi + 1), s);
    return a + (b - a) * u0 + (c - a) * v0 + (a - b - c + e) * u0 * v0;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    for (let c = 0; c < 3; c++) {
      let s = 0, a = 0.5, f = 4 << (c === 2 ? 1 : 0), n = 0;
      for (let o = 0; o < 5; o++) { s += a * vn((x / N) * f, (y / N) * f, f, c * 31 + o * 7 + 1); n += a; a *= 0.5; f *= 2; }
      d[i + c] = Math.max(0, Math.min(255, Math.round(((s / n - 0.5) * 1.5 + 0.5) * 255)));
    }
    d[i + 3] = Math.floor(rnd(x, y, 99) * 256);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Jorden nere i flykttunneln: krummor, småsten och spår efter hackan. Räknas ut punkt för punkt så att den är skarp även på armlängds avstånd. */
export const JORD_GLSL = /* glsl */ `
float jh(vec2 q){ return texture(uNoise,q*.83).r*.46+texture(uNoise,q*2.9+.3).b*.32+texture(uNoise,q*8.3+.7).b*.22; }
void jord(vec3 p, vec3 N, vec3 dx, vec3 dy, out vec3 a, out vec3 Nr, out float h){
  vec3 w=abs(N); w*=w; w*=w; w=max(w-.03,0.); w/=w.x+w.y+w.z; a=vec3(0.); h=0.; vec3 nw=vec3(0.); float fw=max(length(dx),length(dy)), fin=smoothstep(.012,.003,fw);
  for(int i=0;i<3;i++){ float k=i==0?w.x:i==1?w.y:w.z; if(k<.01) continue; vec2 q=(i==0?p.zy:i==1?p.xz:p.xy)+float(i)*.37, n; float e=max(.004,fw), h0=jh(q); vec3 c=vec3(1.);
    n=vec2(h0-jh(q+vec2(e,0.)),h0-jh(q+vec2(0.,e)))/e*.034; float hh=h0;
    /* spår av hackan: korta fåror åt slumpvis håll, bredast där hacken gick in */
    if(i!=1) for(int s=0;s<2;s++){ vec2 g=(s==0?q:mat2(.8,.6,-.6,.8)*q+.53)/.52, id=floor(g)+float(s)*31.; float r=hash12(id+2.7); if(r<.24) continue; vec2 f=(g-floor(g)-.5-(vec2(hash12(id+5.1),hash12(id+8.9))-.5)*.24)*.52; float an=(s==0?1.15:.5)+(hash12(id+1.3)-.5)*1.5, L=.10+.09*r; vec2 u=vec2(cos(an),sin(an)), v=vec2(-u.y,u.x); float x=dot(f,u)/L, y=dot(f,v); if(abs(x)>1.) continue;
      float W=(.013+.025*smoothstep(-1.,.8,x))*(1.-smoothstep(.72,1.,x)); y+=(h0-.5)*.02; float d=clamp(1.-abs(y)/max(W,.001),0.,1.), dj=smoothstep(0.,.7,d)*smoothstep(1.,.6,abs(x)); vec2 sn=v*sign(y)*step(.03,d)*smoothstep(0.,.3,dj)*.62; if(s==1) sn=sn*mat2(.8,.6,-.6,.8); n-=sn; hh-=.3*dj; c*=1.-.20*dj; c*=1.+.20*smoothstep(1.9,1.1,abs(y)/max(W,.001))*(1.-dj)*step(.001,W)*smoothstep(1.,.8,abs(x)); }
    /* krummor och småsten som sitter fast i jorden */
    for(int s=0;s<2;s++){ float sc=s==0?19.:47.; if(s==1&&fin<.05) break; vec2 g=q*sc+float(s)*3.7, g0=floor(g); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 id=g0+vec2(x,y); float r=hash12(id+float(s)*17.); if(r<(s==0?.83:.66)) continue; vec2 o=vec2(hash12(id+3.3),hash12(id+7.1)), d=g-id-.18-.64*o; float R=(s==0?.17+.26*fract(r*37.):.18+.22*fract(r*37.)); d.x*=.75+.5*fract(r*91.); float l=length(d)/R+(h0-.5)*.9; if(l>1.25) continue; l=max(l,0.);
        float t=fract(r*53.), m=smoothstep(1.02,.86,l)*(s==0?1.:fin); vec3 st=t<.34?vec3(1.42,1.36,1.26):t<.6?vec3(.92,.98,1.05)*1.12:t<.8?vec3(1.18,.98,.82):vec3(.66,.62,.6); c=mix(c*(1.-.26*smoothstep(1.25,.98,l)*(s==0?1.:fin)),st*(.86+.2*h0),m*(s==0?.74:.42)); n=mix(n,d/R*(s==0?.72:.6)*smoothstep(.12,1.,l)+n*.25,m); hh=mix(hh,.62+.3*(1.-l*l),m); } }
    a+=c*(.52+.92*h0)*(1.+.16*(texture(uNoise,q*31.).a-.5)*fin)*k; h+=hh*k; nw+=(i==0?vec3(0.,n.y,n.x):i==1?vec3(n.x,0.,n.y):vec3(n.x,n.y,0.))*k; }
  Nr=normalize(N+nw); }`;
