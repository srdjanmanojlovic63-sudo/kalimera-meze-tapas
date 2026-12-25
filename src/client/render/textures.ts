/** Procedurella, handmålade materialtexturer. Genereras på grafikkortet till två texturarrayer vid start. */
import * as THREE from 'three';
import { LAYERS } from './geo.ts';
import { G } from './glsl.ts';

/** Meter per texturupprepning för varje lager. */
const TILE: Record<string, number> = {
  flat: 4, plaster: 4, brick: 2, concrete: 4, asphalt: 5, paving: 2.4, cobble: 1.8, planks: 1.6, grain: 1.5, metal: 2, corr: 1.6, tiles: 1.8, seam: 2, grass: 4, forest: 5, dirt: 4,
  gravel: 1.3, sand: 4, rock: 5, field: 4, fabric: 0.5, ceramic: 1.2, checker: 1.6, marble: 3, carpet: 2, bark: 1, rust: 2, parquet: 1.6, paint: 3, mesh: 0.4, leather: 0.6, rubber: 0.8, denim: 0.16, knit: 0.12, rib: 0.1, hair: 0.12, scale: 0.4, hud: 0.07, krull: 0.1, blad: 1, berg: 6, mossa: 1.6, pals: 0.5,
};

const FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec2 vUv; out vec4 o;
uniform int uL; uniform float uMode; uniform float uPx;
#define PI 3.14159265
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p,vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); 
  float a=h1(mod(i,per)),b=h1(mod(i+vec2(1,0),per)),c=h1(mod(i+vec2(0,1),per)),d=h1(mod(i+vec2(1,1),per)); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fb(vec2 uv,float f,int n){ float s=0.,a=.5,t=0.; for(int i=0;i<n;i++){ s+=a*vn(uv*f+float(i)*7.,vec2(f)); t+=a; a*=.5; f*=2.; } return s/t; }
float fb2(vec2 uv,vec2 f,int n){ float s=0.,a=.5,t=0.; for(int i=0;i<n;i++){ s+=a*vn(uv*f+float(i)*3.,f); t+=a; a*=.5; f*=2.; } return s/t; }
// worley: x=F1, y=F2, z=cell-id
vec3 wo(vec2 uv,float f,float j){ vec2 p=uv*f,i=floor(p),fr=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,vec2(f)); vec2 r=g+.5+(h2(c+3.1)-.5)*j-fr; float d=dot(r,r); if(d<a){b=a;a=d;id=h1(c+9.7);} else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b),id); }
float rbox(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
// Barr och kvistar: korta streck åt slumpvisa håll
float ndl(vec2 uv,float f,float L,float w){ vec2 p=uv*f,i=floor(p),fr=fract(p); float m=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,vec2(f)); float an=h1(c+5.3)*PI; vec2 d=vec2(cos(an),sin(an)); vec2 q=fr-g-h2(c+1.7); float t=clamp(dot(q,d),-L,L); float e=length(q-d*t); m=max(m,smoothstep(w,w*.35,e)*(.45+.55*h1(c+8.1))); } return m; }
// Penseldrag: lång, riktad brusstruktur
float strokes(vec2 uv,float f,float an){ vec2 w=vec2(fb(uv,4.,3),fb(uv+.37,4.,3))-.5; return fb2(uv+w*.12,vec2(f,f*an),3); }

// Huggna plan: varje cell är en sned, lätt skålad fasett och den lägsta vinner, så att åsarna emellan blir skarpa som i bruten sten. x=höjd, y=avstånd till nästa fasett, z=cell-id
vec3 hugg(vec2 uv,float f,float s){ vec2 p=uv*f,i=floor(p),fr=fract(p); float a=9.,b=9.,id=0.; vec2 ga=vec2(0.),gb=vec2(0.); for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,vec2(f)); vec2 r=fr-g-h2(c+3.1), l=(h2(c+11.3)-.5)*s; float v=h1(c+5.9)*.42+dot(r,l)+dot(r,r)*.5; if(v<a){b=a;gb=ga;a=v;ga=l+r;id=h1(c+9.7);} else if(v<b){ b=v; gb=l+r; } } return vec3(a,(b-a)/max(length(gb-ga),.12),id); }

// Päls: korta tofsar som ligger som takpannor med spetsen överst. x = hur långt ut mot spetsen, y = tofsens slumptal, z = avstånd från mitten
vec3 pls(vec2 uv,vec2 f,float L){ vec2 p=uv*f,i=floor(p),fr=fract(p); vec3 b=vec3(-1.,.5,1.); for(int y=-3;y<=0;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,f); vec2 r=fr-g-h2(c+2.3)*vec2(1.,.9); float t=r.y/(L*(.7+.6*h1(c+4.7))); if(t<0.||t>1.)continue; r.x-=r.y*(h1(c+7.1)-.5)*.5; float w=.60*(1.-t*t*t)*(.75+.5*h1(c+9.9)), d=abs(r.x)/max(w,.001); if(d>1.)continue; float v=t+.2*h1(c+1.3); if(v>b.x)b=vec3(v,h1(c+5.5),d); } return b; }

// Små korkskruvar tätt intill varandra (krulligt hår)
float krl(vec2 uv,float f){ vec2 p=uv*f,i=floor(p),fr=fract(p); float m=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,vec2(f)); vec2 r=fr-g-.5-(h2(c+3.1)-.5)*.8; float d=length(r); float a=atan(r.y,r.x)*(h1(c)>.5?1.:-1.); float s=.5+.5*cos(a+d*14.+h1(c+2.)*6.283); m=max(m,smoothstep(.85,.1,d)*(.30+.70*s)*(.7+.3*h1(c+5.))); } return m; }
struct M{ vec3 a; float h; float r; };
M layer(vec2 uv){
  M m; m.a=vec3(1.); m.h=.5; m.r=1.;
  float big=fb(uv,3.,4), mid=fb(uv,12.,4), fine=fb(uv,64.,3);
  if(uL==0){ m.a=vec3(.96+.06*(mid-.5)+.05*(big-.5)); m.h=.5+.03*fine; }
  else if(uL==1){ float s=strokes(uv,10.,3.2); m.a=vec3(.93+.16*(s-.5)+.16*(big-.5)); m.a*=mix(vec3(1.),vec3(1.02,1.,.96),big); float cr=smoothstep(.02,.0,abs(fb(uv+.2,6.,4)-.5)-.0)*smoothstep(.70,.82,big); m.a*=1.-cr*.10; m.h=.5+.22*(s-.5)+.12*(fine-.5)-cr*.12; }
  else if(uL==2){ vec2 g=vec2(5.,10.); vec2 p=uv*g; float row=floor(p.y); p.x+=mod(row,2.)*.5; vec2 id=mod(vec2(floor(p.x),row),g); vec2 f=fract(p)-.5; float w=(h1(id)-.5)*.04;
    float d=rbox(f*vec2(.4,.2)/.4,vec2(.5,.25)-.035+w*.3,.06); float b=smoothstep(.012,-.02,d); float r1=h1(id+4.); vec3 bc=vec3(.86+.3*(r1-.5)); bc*=mix(vec3(1.),vec3(1.12,.95,.86),step(.78,r1)); bc*=mix(vec3(1.),vec3(.74,.72,.78),step(r1,.13));
    bc*=.92+.2*(strokes(uv+r1,16.,1.6)-.5)+.1*fine; m.a=mix(vec3(.62,.60,.58)*(.9+.2*fine),bc,b); m.h=mix(.2,.62+.2*(r1-.5)+.12*(mid-.5),b)+.05*fine; m.r=mix(1.,.92,b); }
  else if(uL==3){ m.a=vec3(.92+.2*(big-.5)+.12*(strokes(uv,8.,2.)-.5)); float pit=smoothstep(.11,.04,wo(uv,22.,1.).x)*step(.72,h1(floor(uv*22.))); vec2 s=abs(fract(uv*2.)-.5); float seam=smoothstep(.492,.4985,max(s.x,s.y)); float st=fb2(uv,vec2(24.,2.),3); m.a*=1.-.14*smoothstep(.5,.8,st)*smoothstep(.4,.7,big); m.a*=1.-seam*.35-pit*.2; m.h=.55-seam*.35-pit*.25+.08*(mid-.5)+.05*fine; }
  else if(uL==4){ float g=fb(uv,140.,2); float agg=wo(uv,90.,1.).x; vec3 w=wo(uv+(vec2(mid,fb(uv+.5,12.,4))-.5)*.05,5.,1.); float ck=smoothstep(.022,.0,w.y-w.x)*smoothstep(.54,.68,big); float patchy=smoothstep(.52,.56,fb(uv+.77,3.,2)); m.a=vec3(.84+.3*(g-.5)+.16*(big-.5)-.1*patchy); m.a*=mix(vec3(1.),vec3(.98,.99,1.05),big); m.a*=1.-ck*.27; m.h=.55+.25*(.5-agg)+.1*(g-.5)-ck*.28-patchy*.05; m.r=.95; }
  else if(uL==5){ vec2 g=vec2(4.); vec2 p=uv*g; p.x+=mod(floor(p.y),2.)*.5; vec2 id=mod(floor(p),g); vec2 f=fract(p)-.5; float d=rbox(f,vec2(.485),.05); float b=smoothstep(.0,-.022,d); float r1=h1(id+2.); vec3 c=vec3(.9+.22*(r1-.5)+.14*(strokes(uv+r1,12.,1.)-.5)); float an=r1*47.,ch=0.; if(r1>.74){ vec2 dr=vec2(cos(an),sin(an)); float al=dot(f,vec2(-dr.y,dr.x)); ch=smoothstep(.017,.004,abs(dot(f,dr)+.16*sin(r1*91.)+(fb(uv+r1,14.,3)-.5)*.3))*smoothstep(.2,-.14,al); } m.a=mix(vec3(.42),c*(1.-ch*.34),b); m.h=mix(.1,.6+.14*(r1-.5)-ch*.24,b)+.05*fine; m.r=mix(1.,.9,b); }
  else if(uL==6){ vec2 g=vec2(9.,10.); vec2 p=uv*g; p.x+=mod(floor(p.y),2.)*.5; vec2 id=mod(floor(p),g); vec2 jt=(h2(id+1.)-.5)*.12; vec2 f=fract(p)-.5-jt; float d=rbox(f,vec2(.43,.42)-.05*h1(id+7.),.2); float dome=smoothstep(.02,-.3,d); float b=smoothstep(.02,-.04,d); float r1=h1(id+5.); m.a=mix(vec3(.36,.35,.33),vec3(.88+.36*(r1-.5))*mix(vec3(1.),vec3(1.06,.97,.92),step(.7,r1))*(.92+.18*mid),b); m.h=mix(.05,.35+.5*dome+.1*(r1-.5),b)+.04*fine; m.r=mix(1.,.82,b); }
  else if(uL==7){ float n=8.; float x=uv.x*n; float id=mod(floor(x),n); float f=fract(x); float r1=h1(vec2(id,3.)); float bat=smoothstep(.17,.13,abs(f-.5+.0)); float edge=smoothstep(.02,.0,min(f,1.-f)); float gr=fb2(uv+vec2(r1,r1*3.),vec2(48.,3.),4); float cut=step(.988,fract(uv.y+r1)); m.a=vec3(.9+.2*(r1-.5)+.26*(gr-.5)); m.a*=1.-.10*(1.-bat)-edge*.4-cut*.35; m.h=.38+.34*bat+.12*(gr-.5)-edge*.3-cut*.3; m.r=.95; }
  else if(uL==8){ float w=fb(uv,3.,3); float gr=fb2(uv+vec2(w*.06,0.),vec2(30.,2.),4); float ring=.5+.5*sin((uv.x*14.+w*5.)*2.*PI); m.a=vec3(.88+.22*(gr-.5)+.10*(ring-.5)); vec3 k=wo(uv,3.,1.); m.a*=1.-.35*smoothstep(.12,.03,k.x)*step(.55,k.z); m.h=.5+.2*(gr-.5)+.08*ring; m.r=.92; }
  else if(uL==9){ float sc=(smoothstep(.985,1.,fb2(uv+.1,vec2(6.,150.),2)*1.29)+smoothstep(.985,1.,fb2(uv+.6,vec2(140.,5.),2)*1.27))*smoothstep(.46,.62,mid); m.a=vec3(.95+.08*(big-.5)+.05*(mid-.5)+sc*.10); float dn=wo(uv,7.,1.).x; m.h=.5+.05*(big-.5)-.06*smoothstep(.2,.0,dn)*step(.7,h1(floor(uv*7.))); m.r=.8+.35*mid; }
  else if(uL==10){ float x=uv.x*8.; float s=.5+.5*sin(x*2.*PI); float st=fb2(uv,vec2(30.,2.),4); float ru=smoothstep(.56,.74,st*.6+big*.5); m.a=vec3(.86+.12*s+.12*(st-.5)); m.a=mix(m.a,vec3(.78,.46,.30)*(.8+.4*mid),ru*.8); m.h=.2+.6*s-.03*ru; m.r=mix(.8,1.1,ru); }
  else if(uL==11){ vec2 g=vec2(6.,5.); vec2 p=uv*g; vec2 id=mod(floor(p),g); vec2 f=fract(p); float r1=h1(id+1.); float pr=sin(f.x*PI); float lip=smoothstep(.0,.16,f.y); m.a=vec3(.86+.34*(r1-.5))*mix(vec3(1.),vec3(1.1,.94,.86),step(.7,r1))*(.92+.18*mid); m.a*=.55+.45*lip; m.a*=.78+.26*pr; m.h=.2+.42*pr+.3*(1.-f.y)*lip+.05*(r1-.5); m.r=.95; }
  else if(uL==12){ float x=uv.x*4.; float f=abs(fract(x)-.5); float rib=smoothstep(.465,.485,f); float st=fb2(uv,vec2(16.,2.),4); m.a=vec3(.92+.12*(st-.5)+.10*(big-.5)+rib*.08); m.h=.35+.55*rib+.03*st; m.r=.85+.2*(st-.5); }
  else if(uL==13){ float b=fb2(uv+(vec2(mid,big)-.5)*.1,vec2(70.,24.),3); float cl=fb(uv+.3,9.,4); m.a=vec3(.86+.42*(b-.5)+.3*(cl-.5)); m.a*=mix(vec3(1.04,1.,.80),vec3(.90,1.02,.94),cl); m.h=.4+.5*(b-.5)+.35*(cl-.5); m.r=1.; }
  else if(uL==14){ float nd=max(max(ndl(uv,37.,.62,.085),ndl(uv+.37,50.,.6,.09)),ndl(uv+.71,66.,.55,.10)); nd=.44+.26*nd+.10*(fine-.5); float mo=smoothstep(.5,.62,fb(uv+.6,5.,4)); m.a=mix(vec3(.74,.65,.54)*(.72+.6*(nd-.3)),vec3(.54,.76,.46)*(.8+.5*(mid-.4)),mo); m.h=.4+.4*(nd-.5)+.22*mo; m.r=1.; }
  else if(uL==15){ vec3 w=wo(uv,26.,1.); float pb=smoothstep(.28,.12,w.x)*step(.72,w.z); m.a=vec3(.9+.24*(big-.5)+.2*(mid-.5)+pb*.16); m.h=.45+.3*(mid-.5)+pb*.35+.05*fine; m.r=1.; }
  else if(uL==16){ vec3 w=wo(uv,20.,1.); vec3 w2=wo(uv+.4,38.,1.); float b=smoothstep(.55,.2,w.x), b2=smoothstep(.55,.2,w2.x); m.a=mix(vec3(.58),vec3(.86+.44*(w.z-.5)),b); m.a=mix(m.a,vec3(.82+.4*(w2.z-.5)),b2*(1.-b)); m.h=.15+.6*b+.25*b2*(1.-b); m.r=1.; }
  else if(uL==17){ float rp=.5+.5*sin((uv.y*10.+fb(uv,3.,3)*2.4)*2.*PI); m.a=vec3(.95+.07*(rp-.5)+.12*(big-.5)+.08*(fine-.5)); m.h=.45+.14*(rp-.5)+.1*(mid-.5); m.r=1.; }
  else if(uL==18){ vec2 q=uv+(vec2(mid,fb(uv+.4,12.,4))-.5)*.06; vec3 w=wo(q,4.,1.); vec3 w2=wo(q+.3,9.,1.); float e=smoothstep(.0,.09,w.y-w.x), e2=smoothstep(.0,.08,w2.y-w2.x); float fc=.5+.5*(w.z-.5)+.25*(w2.z-.5); m.a=vec3(.82+.34*(fc-.5)+.18*(strokes(uv,8.,1.)-.5))*(.72+.28*e)*(.86+.14*e2); float mo=smoothstep(.6,.72,fb(uv+.11,5.,4)); m.a=mix(m.a,m.a*vec3(.82,1.02,.62),mo*.7); m.h=.25+.38*fc+.18*e+.08*e2; m.r=1.; }
  else if(uL==19){ float rw=.5+.5*sin(uv.x*8.*2.*PI); m.a=vec3(.8+.24*rw+.2*(mid-.5)); m.h=.2+.55*rw+.2*(mid-.5); m.r=1.; }
  else if(uL==20){ vec2 p=uv*48.; float a=sin(p.x*2.*PI)*sin(p.y*2.*PI); m.a=vec3(.93+.09*a+.08*(mid-.5)); m.h=.5+.25*a; m.r=1.; }
  else if(uL==21){ vec2 g=vec2(6.); vec2 p=uv*g; vec2 id=mod(floor(p),g); float d=rbox(fract(p)-.5,vec2(.485),.04); float b=smoothstep(.0,-.02,d); float r1=h1(id); m.a=mix(vec3(.55),vec3(.95+.08*(r1-.5)+.05*(big-.5)),b); m.h=mix(.2,.62,b); m.r=mix(1.,.38,b); }
  else if(uL==22){ vec2 g=vec2(4.); vec2 p=uv*g; vec2 id=floor(p); float ck=mod(id.x+id.y,2.); float d=rbox(fract(p)-.5,vec2(.49),.02); float b=smoothstep(.0,-.015,d); float wr=fb(uv,6.,4); m.a=mix(vec3(.4),mix(vec3(.24,.23,.26),vec3(1.,.98,.94),ck)*(.88+.2*(wr-.5)),b); m.h=mix(.3,.6,b); m.r=mix(1.,.42+.4*wr,b); }
  else if(uL==23){ vec2 q=uv+(vec2(fb(uv,3.,5),fb(uv+.5,3.,5))-.5)*.35; float v=abs(fb(q,4.,5)-.5); float ve=smoothstep(.05,.0,v); vec2 s=abs(fract(uv*2.)-.5); float sm=smoothstep(.494,.499,max(s.x,s.y)); m.a=vec3(.96,.94,.91)*(1.-ve*.3-sm*.3+.08*(big-.5)); m.h=.5-sm*.2; m.r=.26; }
  else if(uL==24){ vec2 p=uv*4.; vec2 f=fract(p)-.5; float dm=abs(f.x)+abs(f.y); float pt=smoothstep(.03,.0,abs(dm-.38))+smoothstep(.1,.07,dm); float w=vn(uv*200.,vec2(200.)); m.a=vec3(.86+.12*(w-.5))*mix(vec3(1.),vec3(1.3,1.1,.72),pt*.7); m.h=.5+.3*(w-.5); m.r=1.; }
  else if(uL==25){ float w=fb(uv,4.,3); float r=fb2(uv+vec2(w*.12,0.),vec2(12.,3.),4); float rg=abs(r-.5)*2.; m.a=vec3(.62+.62*rg); m.h=rg; m.r=1.; }
  else if(uL==26){ float p1=smoothstep(.42,.6,fb(uv,5.,5)); m.a=mix(vec3(.95),mix(vec3(.72,.38,.2),vec3(.42,.24,.17),mid),p1); m.h=.5+.18*p1*(fine-.2); m.r=mix(.8,1.,p1); }
  else if(uL==27){ vec2 g=vec2(8.,2.); float col=floor(uv.x*g.x); float r0=h1(vec2(col,1.)); vec2 p=vec2(uv.x*g.x,uv.y*g.y+r0*g.y); vec2 id=vec2(col,mod(floor(p.y),g.y)); vec2 f=fract(p); float r1=h1(id+3.); float gr=fb2(uv+r1,vec2(60.,4.),3); float e=smoothstep(.0,.03,min(f.x,1.-f.x))*smoothstep(.0,.008,min(f.y,1.-f.y)); m.a=vec3(.86+.3*(r1-.5)+.2*(gr-.5))*mix(.5,1.,e); m.h=.3+.3*e+.06*gr; m.r=.62; }
  else if(uL==28){ float wr=fb(uv,18.,4)*.6+fb(uv,5.,3)*.5; m.a=vec3(.92+.14*(mid-.5)); m.h=smoothstep(.36,.46,wr); m.r=.9; }
  else if(uL==29){ vec2 p=uv*4.; float a=abs(fract(p.x+p.y)-.5), b=abs(fract(p.x-p.y)-.5); float d=min(a,b); m.h=smoothstep(.12,.07,d); m.a=vec3(.95); m.r=.6; }
  else if(uL==30){ vec3 w=wo(uv,26.,1.); m.a=vec3(.9+.14*(w.z-.5)+.14*(big-.5)); m.h=.35+.4*smoothstep(.0,.3,w.y-w.x); m.r=.72; }
  else if(uL==32){ vec2 p=uv*vec2(44.); float tw=fract((p.x+p.y)*.5); float a=smoothstep(.0,.35,tw)*smoothstep(1.,.65,tw); float sl=fb2(uv,vec2(90.,7.),3); m.a=vec3(.86+.26*a+.34*(sl-.5)+.12*(mid-.5)); m.h=.35+.4*a; m.r=1.; }
  else if(uL==33){ vec2 g=vec2(10.,12.); vec2 p=uv*g; float col=floor(p.x); float fx=fract(p.x); float sd=abs(fx-.5)*2.; float y=fract(p.y-sd*.55); float v=smoothstep(.0,.22,y)*smoothstep(1.,.62,y)*smoothstep(1.,.8,sd)*smoothstep(.0,.16,sd); m.a=vec3(.62+.46*v+.08*(fine-.5)); m.h=.15+.7*v; m.r=1.; }
  else if(uL==34){ float x=uv.x*12.; float s=.5+.5*cos(x*2.*PI); float st=.5+.5*sin(uv.y*60.*2.*PI); m.a=vec3(.66+.36*smoothstep(.1,.7,s)+.05*st); m.h=.15+.7*smoothstep(.0,.8,s)+.05*st; m.r=1.; }
  else if(uL==35){ float w=fb(uv,3.,3)-.5; float a=fb2(uv+vec2(w*.05,0.),vec2(34.,2.),3), b=fb2(uv+vec2(w*.05+.3,0.),vec2(9.,1.),2); m.a=vec3(.70+.42*a+.22*(b-.5)); m.h=.5*a+.5*b; m.r=.9; }
  else if(uL==36){ vec2 g=vec2(7.,8.); vec2 p=uv*g; p.x+=mod(floor(p.y),2.)*.5; vec2 f=fract(p)-vec2(.5,.0); float d=length(f*vec2(1.,.8)); float e=smoothstep(.62,.5,d); m.a=vec3(.8+.25*e); m.h=.3+.5*e*(1.-f.y); m.r=.9; }
  else if(uL==37){ vec3 w=wo(uv,44.,.95); float por=smoothstep(.26,.06,w.x)*step(.35,w.z), ry=smoothstep(.0,.30,w.y-w.x); m.a=mix(vec3(.985,.945,.925),vec3(.955,.965,.97),smoothstep(.3,.7,mid))*(1.+.05*(big-.5))*(1.-.05*por)*(.975+.025*ry); m.h=.5+.22*ry-.30*por; m.r=1.; }
  else if(uL==38){ float k=krl(uv,13.); m.a=vec3(.42+.85*k); m.h=k; m.r=1.; }
  else if(uL==39){ // tandat småblad: u tvärs över, v från fästet till spetsen. Höjden är också blankettens kant (bara i färgbilden)
    float s=abs(uv.x-.5)*2., v=uv.y*10., f=fract(v-s*.6), d=.10+.13*sin(uv.y*PI), in1=smoothstep(.03,-.03,s-(1.-d*(1.-f))); float q=v-.6-2.4*(s-1.), ve=smoothstep(.13,.02,abs(fract(q+.5)-.5))*smoothstep(1.,.7,s), mr=smoothstep(.10,.03,s);
    m.a=mix(vec3(.90,.98,.86)*(.94+.2*(mid-.5)),vec3(1.16,1.2,.98),max(ve*.55,mr*.9))*(1.-.16*smoothstep(.75,1.,s)); m.h=uMode<.5?in1*.95:.42+.32*(1.-ve)*smoothstep(.0,.25,s)-.3*mr; m.r=.95; }
  else if(uL==40){ // berg i dagen: stora brott, mindre flagor, penseldrag och sprickor som följer brotten. Reliefen (uMode 1) är bara brotten, fint brus hör hemma i färgen
    vec2 q=uv+(vec2(fb(uv,4.,3),fb(uv+.5,4.,3))-.5)*.09; vec3 w=hugg(q,3.,1.1), w2=hugg(q+.21,8.,.9); float e=smoothstep(.10,.0,w.y), e2=smoothstep(.09,.0,w2.y), s=strokes(uv,9.,2.2), fk=uMode<.5?1.:.10;
    /* sprickorna smalnar av till en spets i stället för att ta tvärt slut */ float b0=.006+.030*fb(uv+.7,9.,2), k1=smoothstep(.47,.66,fb(uv+.61,5.,3)), k2=smoothstep(.55,.72,fb(uv+.17,6.,3)), b1=b0*k1, b2=b0*1.5*k2, t1=4.8/uPx, t2=12./uPx; /* aldrig smalare än texturen klarar: då tonas sprickan ut i stället för att bli en rad prickar */ float ck=smoothstep(max(b1,t1),max(b1,t1)*.2,w.y)*min(1.,b1/t1); ck=max(ck,smoothstep(max(b2,t2),max(b2,t2)*.2,w2.y)*.75*min(1.,b2/t2));
    m.a=vec3(.86+.27*(w.z-.5)+.15*(w2.z-.5)+.24*(s-.5)+.07*(fine-.5)+e*.10+e2*.05)*mix(vec3(1.03,1.,.95),vec3(.95,.99,1.04),w.z)*(1.-ck*.58); m.h=clamp(.10+.62*w.x+.22*w2.x+(.10*(s-.5)+.04*fine)*fk-ck*.30*fk*2.,0.,1.); m.r=1.; }
  else if(uL==41){ // mossa: täta kuddar med små stjärnor
    vec3 w=wo(uv+(vec2(mid,fb(uv+.4,12.,4))-.5)*.05,7.,1.), t=wo(uv,46.,1.); float d=1.-smoothstep(.0,.75,w.x), st=smoothstep(.62,.12,t.x);
    m.a=vec3(.62+.34*d+.26*st*(.6+.8*(t.z-.5))+.10*(big-.5))*mix(vec3(.92,1.,.86),vec3(1.10,1.02,.80),t.z*.6+w.z*.4); m.h=.10+.55*d+.28*st; m.r=1.; }
  else if(uL==42){ // päls: tofsar i två storlekar, ljusa spetsar och mörka rötter
    vec3 p=pls(uv+(vec2(fb(uv,3.,3),fb(uv+.4,3.,3))-.5)*.05,vec2(13.,8.),2.1); float t=clamp(p.x,0.,1.), st=fb2(uv+p.y,vec2(60.,7.),2);
    m.a=vec3(.60+.46*t*(1.-.35*p.z*p.z)+.24*(p.y-.5)+.16*(st-.5)+.10*(big-.5)); m.h=.12+.62*t*(1.-.45*p.z*p.z)+.14*(st-.5); m.r=1.; }
  else { m.a=vec3(.92+.12*(mid-.5)); m.h=.5+.1*fine; m.r=1.; }
  return m;
}
void main(){
  M m=layer(vUv);
  if(uMode<.5){ o=vec4(clamp(m.a*.8,0.,1.),clamp(m.h,0.,1.)); return; }
  float e=1./uPx;
  float hx=layer(vUv+vec2(e,0.)).h-layer(vUv-vec2(e,0.)).h, hy=layer(vUv+vec2(0.,e)).h-layer(vUv-vec2(0.,e)).h;
  float k=uPx/512.*(uL==28||uL==29?0.:uL==39?1.4:uL==40?30.:2.6);
  vec3 n=normalize(vec3(-hx*k,-hy*k,1.));
  o=vec4(n.xy*.5+.5,clamp(m.r*.8,0.,1.),clamp(.45+.7*m.h,0.,1.));
}`;

export function buildTextures(renderer: THREE.WebGLRenderer, size: number): { alb: THREE.Texture; nrm: THREE.Texture } {
  const make = () => {
    const rt = new THREE.WebGLArrayRenderTarget(size, size, LAYERS.length, { depthBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, generateMipmaps: false });
    const t = rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.colorSpace = THREE.NoColorSpace;
    return rt;
  };
  const alb = make(), nrm = make();
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { uL: { value: 0 }, uMode: { value: 0 }, uPx: { value: size } },
    vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: FRAG,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(quad);
  const cam = new THREE.Camera();
  const prev = renderer.getRenderTarget();
  for (const [rt, mode] of [[alb, 0], [nrm, 1]] as const) {
    mat.uniforms.uMode!.value = mode;
    for (let i = 0; i < LAYERS.length; i++) {
      // Mipmaps byggs först när sista lagret är ritat
      rt.texture.generateMipmaps = i === LAYERS.length - 1;
      mat.uniforms.uL!.value = i;
      renderer.setRenderTarget(rt, i);
      renderer.render(sc, cam);
    }
  }
  renderer.setRenderTarget(prev);
  quad.geometry.dispose(); mat.dispose();
  G.uAlb.value = alb.texture; G.uNrm.value = nrm.texture;
  G.uTile.value = Array.from({ length: 44 }, (_, i) => 1 / (TILE[LAYERS[i] ?? "flat"] ?? 1));
  return { alb: alb.texture, nrm: nrm.texture };
}
