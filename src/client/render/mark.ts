/**
 * Stadens mark: gatornas asfalt, trottoarer, torget, gårdar och kantstenar. Ytorna är bara platta rutor,
 * allt mönster räknas ut i världens koordinater i shadern. Därför upprepas inget, varje sten har sin egen ton
 * och kanterna är skarpa på alla avstånd. Stenarna själva hämtas ur texturlagren (gatsten, plattor, asfalt, betong).
 */
import { SIDEWALK, STREETS_H, STREETS_V } from '../../shared/world/map.ts';

/** Sort av mark. Skickas i råhetskanalen (r: MARK.torg) när lagret är 'mark'. */
export const MARK = { gata: 0, trottoar: 0.1, torg: 0.2, plan: 0.3, gard: 0.4, kant: 0.5 } as const;
/** Torgets mitt (fontänen) och stjärnan utanför banken. */
export const TORG = { x: 32, z: 112.5, sx: 32, sz: 98.9 };

const f = (v: number): string => (Number.isInteger(v) ? v + '.' : String(v));
const lista = (S: { c: number; w: number }[]): string => `const vec2 ${'%'}[${S.length}]=vec2[${S.length}](${S.map((s) => `vec2(${f(s.c)},${f(s.w / 2)})`).join(',')});`;

export const MARK_GLSL = /* glsl */ `
${lista(STREETS_V.map((s) => ({ c: s.x, w: s.w }))).replace('%', 'GV')}
${lista(STREETS_H.map((s) => ({ c: s.z, w: s.w }))).replace('%', 'GH')}
/* en linje med halva bredden w, utjämnad efter bildpunktens storlek fw (meter) */
float mL(float d,float w,float fw){ return smoothstep(w+fw,w-fw*.5,d)*min(1.,2.4*w/(fw+1e-4)); }
/* varje sten sin egen ton: röd granit, blågrå, mörk, ljus eller vanlig grå. På håll bara medelfärgen */
vec3 mT(vec2 id,float k){ float a=hash12(id), b=hash12(id+17.3); vec3 c=a<.17?vec3(1.22,.90,.79):a<.36?vec3(.80,.92,1.08):a<.47?vec3(.60,.62,.68):a<.58?vec3(1.26,1.21,1.12):vec3(1.,.98,.95); return mix(vec3(.985,.945,.94),c*(.86+.28*b),k); }
const vec4 PLAN=vec4(.5,.5,.68,1.); /* slät yta: på håll jämnas reliefen ändå ut, och då sparas en uppslagning */
/* gatsten. q = meter längs och tvärs raderna, s = meter per bild (9 stenar breda, 10 rader) */
void mK(vec2 q,vec2 dx,vec2 dy,float s,vec2 o,out vec3 al,out vec2 n,out float h,out float r,out vec2 id,out float k){
  float pp=max(length(dx),length(dy))/s*9.5; vec4 t=textureGrad(uAlb,vec3(q/s,6.),dx/s,dy/s), m=pp<2.?textureGrad(uNrm,vec3(q/s,6.),dx/s,dy/s):PLAN; vec2 p=q/s*vec2(9.,10.); p.x+=mod(floor(p.y),2.)*.5; id=floor(p); k=smoothstep(.95,.3,pp);
  al=t.rgb*mT(id+o,k); n=m.xy*2.-1.; h=t.a; r=m.b; }
/* huggna hällar i egna mått sz, varannan rad förskjuten med off */
void mH(vec2 q,vec2 sz,float off,vec2 dx,vec2 dy,float fw,vec2 o,out vec3 al,out vec2 n,out float h,out float r){
  vec2 p=q/sz; p.x+=off*mod(floor(p.y),2.); vec2 id=floor(p)+o, e0=(fract(p)-.5)*sz, e=sz*.5-abs(e0); float ed=min(e.x,e.y), j=mL(ed,.008,fw), h1=hash12(id+3.1), h2=hash12(id+9.); vec2 g=q*.83+vec2(h1,h2)*7.;
  vec4 t=textureGrad(uAlb,vec3(g,4.),dx*.83,dy*.83), m=fw<.06?textureGrad(uNrm,vec3(g,4.),dx*.83,dy*.83):PLAN;
  al=vec3(.8)*(1.+(t.r/.68-1.)*1.2)*mix(vec3(1.),h1<.24?vec3(1.12,.96,.88):vec3(.92,.98,1.06),step(h1,.24)+step(.8,h1))*(.88+.24*h2); al=mix(al,vec3(.25,.235,.21),j);
  float b=smoothstep(.028,.0,ed)*(1.-smoothstep(.008,.03,fw)); n=(m.xy*2.-1.)*.55+(e.x<e.y?vec2(sign(e0.x),0.):vec2(0.,sign(e0.y)))*b*.42; h=.62-.5*j; r=.64; }
/* närmaste gata åt vardera hållet: avstånd till kanten (minus = på gatan), läge tvärs gatan, halva bredden, nummer */
void mG(vec2 p,out vec4 v,out vec4 g){ v=g=vec4(1e3,0.,5.,0.); for(int i=0;i<${STREETS_V.length};i++){ float s=p.x-GV[i].x,d=abs(s)-GV[i].y; if(d<v.x) v=vec4(d,s,GV[i].y,float(i)); } for(int i=0;i<${STREETS_H.length};i++){ float s=p.y-GH[i].x,d=abs(s)-GH[i].y; if(d<g.x) g=vec4(d,s,GH[i].y,float(i)); } }

void mGata(vec2 p,vec2 dx,vec2 dy,float fw,out vec3 al,out vec2 n,out float h,out float r){
  /* två avtryck av asfalten som byts av i stora fläckar */
  const mat2 M=mat2(.7986,.6018,-.6018,.7986); vec2 qb=M*p*.2+.37, bx=M*dx*.2, by=M*dy*.2; vec3 nq=texture(uNoise,p*.0157+.3).rgb; float n1=nq.r, n2=nq.g, n3=texture(uNoise,p*.071+.6).b, w=smoothstep(.45,.55,nq.b); bool nr=fw<.14;
  vec4 t=vec4(0.), m=vec4(0.); if(w<.99){ t=textureGrad(uAlb,vec3(p*.2,4.),dx*.2,dy*.2)*(1.-w); m=(nr?textureGrad(uNrm,vec3(p*.2,4.),dx*.2,dy*.2):PLAN)*(1.-w); m.xy-=.5*(1.-w); }
  if(w>.01){ t+=textureGrad(uAlb,vec3(qb,4.),bx,by)*w; vec4 b=nr?textureGrad(uNrm,vec3(qb,4.),bx,by):PLAN; m+=vec4((b.xy-.5)*M,b.zw)*w; }
  n=m.xy*1.05; h=t.a; r=nr?m.b:.76; al=t.rgb*vec3(.118,.123,.133)*(.78+.46*n1)*mix(vec3(1.05,1.,.94),vec3(.95,1.,1.08),n2);
  /* stenkrosset syns på nära håll */ float kn=smoothstep(.016,.004,fw); if(kn>0.){ vec2 o=vec2(n3,n1)*1.9; float a=texture(uNoise,(M*p)*5.9+o).b, b=texture(uNoise,(p*M)*10.9-o.yx).b; al*=1.+kn*((a-.5)*.7+smoothstep(.56,.68,b)*.55-smoothstep(.44,.32,b)*.28); }
  vec4 v,g; mG(p,v,g); bool V=v.x<0., H=g.x<0., ux=(v.w<.5&&v.y<0.)||(v.w>${f(STREETS_V.length - 1.5)}&&v.y>0.), uz=(g.w<.5&&g.y<0.)||(g.w>${f(STREETS_H.length - 1.5)}&&g.y>0.);
  float ka=V&&H?(ux||uz?9.:length(vec2(v.x,g.x))):V?(ux?9.:-v.x):H?(uz?9.:-g.x):9.; vec2 eu=V?vec2(0.,1.):vec2(1.,0.), ev=V?vec2(-sign(v.y),0.):vec2(0.,-sign(g.y)); float s=V?p.y:p.x;
  if(V!=H){
    float l=V?v.y:g.y, hw=V?v.z:g.z, kc=V?g.x:v.x, la=abs(l), lc=hw<6.5?hw*.5:la<3.5?1.75:5.2, gn=V?v.w:g.w+20.;
    /* hjulspår: mörkare, slätare och lite nedslitna, så att vattnet samlas där */
    float e=abs(la-lc)-.76, sp=exp(-e*e*13.)*smoothstep(.3,5.,kc); al*=1.-sp*(.13+.22*n3); r*=1.-.2*sp; h-=.17*sp;
    /* oljedropp mitt i filen, mest där man väntar på grönt */
    e=(la-lc)/.26; float o=exp(-e*e)*smoothstep(.40,.72,texture(uNoise,vec2(l*.45,s*.055)).r)*(.3+.7*exp(-kc*.13)); al*=1.-.46*o; r*=1.-.18*o;
    /* lagningar: nyare asfalt med tjärad skarv, och smala schakt längs gatan */
    float ci=floor(s/17.); vec2 hs=vec2(ci,gn*3.+1.); float q=hash12(hs);
    if(q<.66){ vec2 c=vec2((hash12(hs+3.1)-.5)*2.*(hw-1.8),(ci+.5+(hash12(hs+5.7)-.5)*.3)*17.), b=q<.17?vec2(.27,5.6):vec2(.45+1.1*hash12(hs+8.3),.7+2.7*hash12(hs+1.9)), d=abs(vec2(l,s)-c)-b; float sd=max(d.x,d.y), i=smoothstep(fw,-fw,sd), j=mL(abs(sd),.024,fw), to=hash12(hs+6.6); al*=mix(1.,to<.72?.66+.12*to:1.2,i); n*=1.-.4*i; h=mix(h,.52,i*.6); al*=1.-.58*j; n*=1.-.8*j; r=mix(r,.5,j); }
    /* svarta bromsspår */
    float c3=floor(s/31.); vec2 hk=vec2(c3,gn*5.+7.); if(hash12(hk)<.36){ float L=4.5+7.*hash12(hk+4.4), u=(s-(c3+.15+.35*hash12(hk+2.2))*31.)/L, m=hash12(hk+7.7)>.5?1.:-1.; if(u>0.&&u<1.){ if(hash12(hk+3.3)>.5) u=1.-u; float a=abs(abs(l-m*(hw<6.5?hw*.5:1.75)-(hash12(hk+9.1)-.5)*1.7*u*u)-.74); m=mL(a,.08,fw)*smoothstep(0.,.3,u)*smoothstep(1.,.94,u)*(.5+.6*n3)*smoothstep(-.2,2.,kc); al*=1.-.55*m; r*=1.-.12*m; } }
    /* dagvattenbrunn med galler i rännan */
    if(ka<.5){ float cb=floor(s/26.), a=abs(s-(cb+.3+.4*hash12(vec2(cb,gn*7.)))*26.); if(a<.27&&ka<.44){ float sl=smoothstep(.30,.42,abs(fract(s/.062)-.5))*step(a,.225)*step(.05,ka)*step(ka,.39)*(1.-smoothstep(.015,.05,fw)); al=mix(vec3(.052,.054,.058),vec3(.004),sl); n=vec2(0.); r=.45; h=.3; return; } }
  }
  else { /* korsningar och kajkant: lagningar åt slumpvis håll och bågar från bilar som svängt */ vec2 cc=p/7.5, ci=floor(cc); float q=hash12(ci+11.); vec2 c=(fract(cc)-.5-(vec2(hash12(ci+3.),hash12(ci+8.))-.5)*.4)*7.5; if(q<.42){ vec2 d=abs(c)-vec2(.4+1.3*hash12(ci+5.),.4+1.5*hash12(ci+6.)); float sd=max(d.x,d.y), i=smoothstep(fw,-fw,sd), j=mL(abs(sd),.024,fw); al*=mix(1.,q<.30?.72:1.2,i); h=mix(h,.52,i*.6); al*=1.-.58*j; n*=1.-.8*j; r=mix(r,.5,j); }
    if(V&&H){ vec2 a=vec2(abs(v.x)+${f(2)},abs(g.x)+${f(2)}); for(int i=0;i<2;i++){ float R=length(a)-(i==0?4.4:8.1), e=abs(abs(R)-.75), m=mL(e,.07,fw)*smoothstep(.54,.80,texture(uNoise,vec2(atan(a.y,a.x)*.35,float(i)*.3+v.w*.17+g.w*.29)).r)*smoothstep(.3,2.2,abs(v.y))*smoothstep(.3,2.2,abs(g.y)); al*=1.-.34*m; r*=1.-.1*m; } } }
  /* rännsten: tre rader smågatsten mot kantstenen, och grus och damm bredvid */
  if(ka<1.3){ float d=smoothstep(1.2,.25,ka)*(.3+.9*n3); al=mix(al,al*vec3(.70,.66,.58),d*.75); h-=.14*d;
    if(ka<.27){ vec2 q=vec2(s,ka), qx=vec2(dot(dx,eu),dot(dx,ev)), qy=vec2(dot(dy,eu),dot(dy,ev)); if(V&&H){ vec2 a=normalize(vec2(-v.x,-g.x)); q.x=atan(a.y,a.x)*.2; ev=vec2(-sign(v.y),-sign(g.y))*a; eu=vec2(-ev.y,ev.x); qx=vec2(dot(dx,eu),dot(dx,ev)); qy=vec2(dot(dy,eu),dot(dy,ev)); }
      vec2 id; float k; mK(q,qx,qy,.9,vec2(7.),al,n,h,r,id,k); al*=vec3(.175,.170,.162)*(.75+.35*n1); n=n.x*eu+n.y*ev; h=h*.5; }
    al*=1.-.6*mL(abs(ka-.275),.012,fw); }
}

void mTrott(vec2 p,vec2 dx,vec2 dy,float fw,out vec3 al,out vec2 n,out float h,out float r){
  vec4 v,g; mG(p,v,g); bool V=v.x<g.x; float ka=min(v.x,g.x), s=V?p.y:p.x; vec3 mm=texture(uNoise,p*.063).rgb; float m1=mm.r, m2=mm.b; vec2 eu=V?vec2(0.,1.):vec2(1.,0.), ev=V?vec2(sign(v.y),0.):vec2(0.,sign(g.y)), qx=vec2(dot(dx,eu),dot(dx,ev)), qy=vec2(dot(dy,eu),dot(dy,ev)), id; float k;
  if(ka<.42){ mK(vec2(s,ka-.18),qx,qy,1.2,vec2(3.),al,n,h,r,id,k); al*=vec3(.205,.198,.186); }
  else { vec2 q=vec2(s,ka-.42), u=q/2.18; vec4 t=textureGrad(uAlb,vec3(u,5.),qx/2.18,qy/2.18), m=fw<.12?textureGrad(uNrm,vec3(u,5.),qx/2.18,qy/2.18):PLAN; vec2 c=u*4.; c.x+=mod(floor(c.y),2.)*.5; id=floor(c)+(V?0.:300.); float a=hash12(id), b=hash12(id+4.7); k=smoothstep(.9,.3,max(length(qx),length(qy))*1.9);
    vec3 to=(a<.10?vec3(.74,.77,.84):a<.20?vec3(1.10,1.,.88):a<.26?vec3(1.22,1.20,1.16):vec3(1.))*(.87+.26*b); al=t.rgb*mix(vec3(1.),to,k)*vec3(.250,.236,.212); n=m.xy*2.-1.; h=t.a; r=m.b;
    /* gamla tuggummin */ if(fw<.02){ vec2 cc=p/.46, ci=floor(cc); float hh=hash12(ci+.7); if(hh<.13){ float d=length((fract(cc)-.5-(vec2(hash12(ci+3.),hash12(ci+8.))-.5)*.7)*.46); al*=1.-.42*smoothstep(.013+hh*.07+fw,.010+hh*.07,d); } } }
  n=n.x*eu+n.y*ev; al*=1.-.55*mL(abs(v.x-g.x)*.707,.007,fw)*step(max(v.x,g.x),${f(SIDEWALK)});
  /* smuts mot väggen och i fläckar */ al*=(.86+.26*m1)*(1.-.20*smoothstep(1.8,2.6,ka)*(.4+m2)); al=mix(al,al*vec3(.72,.68,.60),smoothstep(.62,.76,m2)*.55);
}

/* kompassrosens fält kring fontänen. r och vinkel i, färg ut. fw jämnar ut på håll */
vec3 mRos(float r,float th,float fw,vec3 bas){
  float a=mod(th+PI*.25,PI*.5)-PI*.25, b=mod(th,PI*.5)-PI*.25, w=fw*1.4+.002, la=r*sin(a), lb=r*sin(b), ha=2.05*(9.62-r)/4.4, hb=1.30*(8.40-r)/3.2; vec3 c=bas;
  c=mix(c,mix(vec3(.330,.150,.115),vec3(.215,.092,.075),smoothstep(-w,w,lb)),smoothstep(-w,w,hb-abs(lb)));
  return mix(c,mix(vec3(.340,.325,.295),vec3(.070,.082,.110),smoothstep(-w,w,la)),smoothstep(-w,w,ha-abs(la))); }

void mTorg(vec2 p,vec2 dx,vec2 dy,float fw,out vec3 al,out vec2 n,out float h,out float r){
  vec2 c=p-vec2(${f(TORG.x)},${f(TORG.z)}), e=p-vec2(${f(TORG.sx)},${f(TORG.sz)}), id; vec3 mm=texture(uNoise,p*.037+.2).rgb; float R=length(c), k, m1=mm.r, m2=mm.b; const vec3 GRA=vec3(.205,.195,.180), MOR=vec3(.088,.092,.108), LJU=vec3(.330,.312,.280);
  bool st=length(e)<2.62; if(st){ c=e; R=length(e); }
  vec2 er=c/max(R,.01), et=vec2(-er.y,er.x); vec2 px=vec2(dot(dx,et)/max(R,.05),dot(dx,er)), py=vec2(dot(dy,et)/max(R,.05),dot(dy,er)); float th=atan(c.y,c.x), ac=abs(c.x), az=abs(c.y); bool rad=true; vec2 eu=et, ev=er;
  if(st){
    if(R>2.35){ const float Rm=2.4351; mK(vec2(th*Rm,R-2.35),px*vec2(Rm,1.),py*vec2(Rm,1.),.9,vec2(41.),al,n,h,r,id,k); al*=MOR; }
    else if(R>2.05){ mH(vec2(th*2.2,R-2.05),vec2(.6912,.3),.5,px*vec2(2.2,1.),py*vec2(2.2,1.),fw,vec2(5.),al,n,h,r); al*=LJU; }
    else { /* stjärnan: mosaik av slipade hällar */ float a=mod(th+PI*.25,PI*.5)-PI*.25, b=mod(th,PI*.5)-PI*.25; vec2 A=R*vec2(cos(a),abs(sin(a))), B=R*vec2(cos(b),abs(sin(b))); float da=(.40*(1.98-A.x)/1.58-A.y)*.969, db=(.34*(1.42-B.x)/1.08-B.y)*.954, w=fw*.8+.001;
      mH(e,vec2(.62,.41),.5,dx,dy,fw,vec2(11.),al,n,h,r); al*=GRA*1.15; vec3 sp=vec3(.8)*(.82+.36*texture(uNoise,p*1.9).r); al=mix(al,sp*mix(vec3(.46,.17,.12),vec3(.25,.085,.065),smoothstep(-w,w,sin(b))),smoothstep(-w,w,db)); float m=smoothstep(-w,w,da); al=mix(al,sp*mix(vec3(.44,.42,.38),vec3(.052,.062,.088),smoothstep(-w,w,sin(a))),m);
      float j=max(mL(abs(da),.007,fw),max(mL(abs(db),.007,fw)*(1.-m),mL(min(A.y,m>.5?9.:B.y),.005,fw)*max(m,smoothstep(-w,w,db)))); al*=1.-.62*j; float i=max(m,smoothstep(-w,w,db)); n*=1.-i; h=mix(h,.6,i)-.3*j; r=mix(r,.36,i);
      float g=smoothstep(.24+w,.24-w,R); al=mix(al,vec3(.27,.165,.05)*(.7+.5*texture(uNoise,p*3.1).r)*(1.-.35*mL(abs(R-.15),.008,fw)),g); al*=1.-.6*mL(abs(R-.24),.008,fw); r=mix(r,.3,g); eu=vec2(1.,0.); ev=vec2(0.,1.); } }
  else if(R<10.5){
    if(R<4.32){ const float Rm=4.0107; mK(vec2(th*Rm,R-3.6),px*vec2(Rm,1.),py*vec2(Rm,1.),.9,vec2(0.),al,n,h,r,id,k); al*=MOR; }
    else if(R<5.22){ mH(vec2(th*4.77,R-4.32),vec2(.8325,.9),0.,px*vec2(4.77,1.),py*vec2(4.77,1.),fw,vec2(21.),al,n,h,r); al*=LJU; }
    else if(R<9.54){ bool y=R>7.38; float Rm=y?8.5944:6.3025, r0=y?7.38:5.22; mK(vec2(th*Rm,R-r0),px*vec2(Rm,1.),py*vec2(Rm,1.),1.8,vec2(y?90.:0.),al,n,h,r,id,k); /* färgen väljs per sten, så att uddarna får kullerstenens egna kanter */ vec2 sc=vec2((id.x+.5-.5*mod(id.y,2.))*.2/Rm,r0+(id.y+.5)*.18); vec2 q=mix(vec2(th,R),sc,step(.5,k)); al*=mRos(q.y,q.x,k>.5?0.:fw,GRA); }
    else if(R<9.72){ const float Rm=9.5970; mK(vec2(th*Rm,R-9.54),px*vec2(Rm,1.),py*vec2(Rm,1.),.9,vec2(33.),al,n,h,r,id,k); al*=MOR; }
    else if(R<10.32){ mH(vec2(th*10.02,R-9.72),vec2(.87441,.6),0.,px*vec2(10.02,1.),py*vec2(10.02,1.),fw,vec2(57.),al,n,h,r); al*=LJU; }
    else { const float Rm=10.4565; mK(vec2(th*Rm,R-10.32),px*vec2(Rm,1.),py*vec2(Rm,1.),.9,vec2(71.),al,n,h,r,id,k); al*=MOR; } }
  else {
    float ram=min(min(p.x-9.6,54.4-p.x),min(p.y-81.6,126.4-p.y)); bool g1=ac<1.53&&c.y<0., g2=az<1.53;
    if(g1||g2){ /* hällar från banken och gatorna in till fontänen */ float a=g1?c.x:c.y, b=g1?c.y:c.x; eu=g1?vec2(1.,0.):vec2(0.,1.); ev=g1?vec2(0.,1.):vec2(1.,0.); vec2 qx=vec2(dot(dx,eu),dot(dx,ev)), qy=vec2(dot(dy,eu),dot(dy,ev));
      if(abs(a)<1.35){ mH(vec2(a+1.35,b),vec2(.9,.62),.5,qx,qy,fw,vec2(g1?120.:160.),al,n,h,r); al*=LJU*.92; } else { mK(vec2(b,abs(a)-1.35),qx.yx*vec2(1.,sign(a)),qy.yx*vec2(1.,sign(a)),.9,vec2(83.),al,n,h,r,id,k); al*=MOR; n=vec2(n.y*sign(a),n.x); } }
    else if(ram<.36){ bool y=min(p.y-81.6,126.4-p.y)>ram+.0001; eu=y?vec2(0.,1.):vec2(1.,0.); ev=y?vec2(p.x<32.?1.:-1.,0.):vec2(0.,p.y<104.?1.:-1.); mK(vec2(y?p.y:p.x,ram),vec2(dot(dx,eu),dot(dx,ev)),vec2(dot(dy,eu),dot(dy,ev)),.9,vec2(19.),al,n,h,r,id,k); al*=MOR*1.25; }
    else { /* smågatsten satt i bågar */ const float W=1.7, B=1.25; float co=floor(c.x/W+.5), x=clamp((c.x-co*W)/B,-.72,.72), a=asin(x), ca=cos(a), sa=x; vec2 q=vec2(a*B+co*3.1,c.y-B*(1.-ca)); eu=vec2(ca,sa); ev=vec2(-sa,ca);
      mK(q,vec2(dx.x/ca,dx.y-dx.x*sa/ca),vec2(dy.x/ca,dy.y-dy.x*sa/ca),1.08,vec2(co*57.,0.),al,n,h,r,id,k); float b=mod(id.y,9.); al*=GRA*mix(1.02,b<2.?1.24:b<3.?.80:1.,smoothstep(.10,.03,fw)*.8+.2); al*=1.-.4*mL(abs(abs(c.x-co*W)-W*.5),.012,fw); } }
  n=n.x*eu+n.y*ev;
  /* mossa och jord i fogarna, slitet ljust där folk går */
  float f=smoothstep(.40,.12,h); al=mix(al,vec3(.040,.060,.022),f*smoothstep(.54,.74,m1)*.5); al*=.84+.30*m2; al=mix(al,al*vec3(.80,.75,.66),smoothstep(.58,.74,m1)*.4);
}

void mPlan(vec2 p,vec2 dx,vec2 dy,float fw,out vec3 al,out vec2 n,out float h,out float r){
  /* gjutna plattor, två meter breda */
  vec4 t=texture(uAlb,vec3(p*.25,3.)), m=texture(uNrm,vec3(p*.25,3.)); vec2 id=floor(p*.5); vec3 mm=texture(uNoise,p*.041+.2).rgb; float a=hash12(id), b=hash12(id+6.1), m1=mm.r, m2=mm.b, m3=fw<.1?texture(uNoise,p*1.3).b:.5; n=m.xy*2.-1.; h=t.a; r=m.b;
  al=t.rgb*vec3(.158,.155,.149)*(.88+.22*b)*(a<.09?.74:a<.16?1.2:1.); al*=.80+.42*m1;
  /* sprickor hämtade ur asfaltens lager, bara i vissa plattor */ if(a>.72){ vec4 s=textureGrad(uAlb,vec3(p*.31+b,4.),dx*.31,dy*.31); al*=mix(1.,.62,smoothstep(.62,.50,s.r)); }
  /* oljefläckar */ vec2 cc=p/5.3, ci=floor(cc); float hh=hash12(ci+2.7); if(hh<.42){ float d=length((fract(cc)-.5-(vec2(hash12(ci+3.),hash12(ci+8.))-.5)*.55)*5.3)+(m3-.5)*.35; al*=1.-.5*smoothstep(.30+hh*1.3,.06,d); r*=1.-.25*smoothstep(.4+hh,.1,d); }
  /* ogräs i fogarna */ vec2 f=fract(p*.5)*2.; f=min(f,2.-f); float e=min(f.x,f.y), w=smoothstep(.52,.70,m2)*smoothstep(.35,.6,m1); al=mix(al,mix(vec3(.050,.082,.020),vec3(.105,.130,.040),m3),smoothstep(.09*w+fw,.02*w,e+(1.-m3)*.05)*w); al*=1.-.22*smoothstep(.22,.0,e)*(.4+m2);
}

void mGard(vec2 p,vec2 dx,vec2 dy,float fw,out vec3 al,out vec2 n,out float h,out float r){
  vec2 id; vec3 mm=texture(uNoise,p*.041+.4).rgb; float k, m1=mm.r, m2=mm.b, m3=fw<.1?texture(uNoise,p*1.1).b:.5; mK(p,dx,dy,1.8,vec2(9.),al,n,h,r,id,k); al*=vec3(.172,.166,.156)*(.78+.42*m1);
  float f=smoothstep(.46,.10,h), g=smoothstep(.46,.66,m2+(m1-.5)*.5); al=mix(al,mix(vec3(.040,.062,.018),vec3(.085,.110,.034),m3),f*g*.9); /* rännil av jord */ al=mix(al,vec3(.105,.085,.062)*(.7+.6*m3),smoothstep(.62,.74,m1)*(.35+.65*f)*.75);
}

/* huggen kantsten av granit, en dryg meter per sten */
void mKant(vec3 P,vec3 N,vec3 d1,vec3 d2,float fw,out vec3 al,out float h,out float r){
  vec4 v,g; mG(P.xz,v,g); bool V=abs(v.x)<abs(g.x); float s=V?P.z:P.x, c=s/1.13+hash12(vec2(V?v.w:g.w+9.,V?sign(v.y):sign(g.y)))*3., i=floor(c), e=(.5-abs(fract(c)-.5))*1.13, a=hash12(vec2(i,V?v.w:g.w+7.)), b=hash12(vec2(i,3.)), sp=texture(uNoise,vec2(s*.31+a*3.,a)).r; vec2 q=vec2(s+a*5.,P.y+(V?P.x:P.z)), qx=V?vec2(d1.z,d1.y+d1.x):vec2(d1.x,d1.y+d1.z), qy=V?vec2(d2.z,d2.y+d2.x):vec2(d2.x,d2.y+d2.z); float fl=textureGrad(uAlb,vec3(q*.9,4.),qx*.9,qy*.9).r/.67-1.;
  al=vec3(.8)*vec3(.262,.250,.232)*(a<.2?vec3(1.10,.93,.86):a<.4?vec3(.88,.96,1.06):vec3(1.))*(.82+.34*b)*(.86+.28*sp)*(1.+fl*1.5); al*=1.-.62*mL(e,.008,fw); al*=1.-.35*smoothstep(.09,.0,P.y)*step(N.y,.5); h=.6; r=.62; }

void mark(vec3 P,vec3 N,int k,vec3 d1,vec3 d2,out vec4 ta,out vec4 tn){
  vec2 p=P.xz, dx=d1.xz, dy=d2.xz, n=vec2(0.); vec3 al; float h, r, fw=max(length(dx),length(dy));
  if(k==0) mGata(p,dx,dy,fw,al,n,h,r); else if(k==1) mTrott(p,dx,dy,fw,al,n,h,r); else if(k==2) mTorg(p,dx,dy,fw,al,n,h,r); else if(k==3) mPlan(p,dx,dy,fw,al,n,h,r); else if(k==4) mGard(p,dx,dy,fw,al,n,h,r); else mKant(P,N,d1,d2,max(fw,max(length(d1),length(d2))),al,h,r);
  ta=vec4(al,sat(h)); tn=vec4(n*.5+.5,sat(r),sat(.45+.7*h)); }
`;
