/**
 * Lackeringarna på vapnen. Varje mönster räknas ut i materialet, så att det är skarpt på nära håll och aldrig flimrar på långt.
 * p är meter: x bakåt från främre änden av det målade, y uppåt från mitten. Sorten skickas i råhetskanalen (se models/items.ts).
 */
export const LACK_LAGER = 44;
export const LACK_GLSL = /* glsl */ `
vec2 lvrid(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
/* droppe från origo till (l,0): smal i början och rund i änden */
float ldropp(vec2 p,float l,float r){ float t=clamp(p.x/l,0.,1.); return length(p-vec2(t*l,0.))-r*(.12+.88*sqrt(t)*(1.-.18*t)); }
void lack(int k,vec2 p,float w,out vec3 a,out vec3 m,out vec3 e,out float h){
  vec2 q=p*100.; w=w*75.+.001; /* en bildpunkt i centimeter */ float nara=1.-smoothstep(.25,.9,w);
  vec4 n1=texture(uNoise,q*.021), n2=texture(uNoise,q*.083+.37), n3=texture(uNoise,q*.31+.71); a=vec3(.5); m=vec3(.45,0.,0.); e=vec3(0.); h=0.;
  if(k==1){ /* Faluröd: stående panel med vita knutar */
    float b=1.9, i=floor(q.x/b), x=q.x-(i+.5)*b, r=hash12(vec2(i,7.)); a=vec3(.36,.040,.018)*(.78+.34*r+.5*(n2.r-.5)); float l=smoothstep(.30,.26,abs(x)); h=l*.5; a*=mix(1.,1.18,l); float s=smoothstep(.12+w,.12,abs(abs(x)-.31)); a*=1.-.75*s;
    float kn=smoothstep(1.55+w,1.55-w,q.x)+smoothstep(w,-w,abs(q.x-17.)-.75)+smoothstep(w,-w,abs(q.x-39.)-.75); a=mix(a,vec3(.80,.77,.70)*(.9+.2*n2.g),sat(kn)); h=mix(h,1.1,sat(kn)); m.x=.8; }
  else if(k==2){ /* Björknäver */
    a=mix(vec3(.80,.77,.70),vec3(.66,.52,.40),smoothstep(.54,.72,n1.g))*(.86+.3*n2.r); float d=0.; for(int s=0;s<2;s++){ vec2 g=vec2(s==0?1.15:.62,s==0?2.3:1.2), u=q/g+float(s)*7.3; u.y+=hash12(vec2(floor(u.x),1.+float(s)))*3.; vec2 i=floor(u), f=(fract(u)-.5)*g; float r=hash12(i+float(s)*31.), l=(s==0?.95:.42)*(.35+.65*r), t=(s==0?.10:.05)*(.6+.8*fract(r*7.)); if(r>.28) d=max(d,smoothstep(t+w,t-w*.5,abs(f.x+f.y*.06*(r-.5)))*smoothstep(l+.12,l-.1,abs(f.y))); }
    vec4 n4=texture(uNoise,q*vec2(.036,.095)+.61); float fl=smoothstep(.63-w*.02,.655+w*.02,n4.g+.07*(n3.r-.5)); a=mix(a,vec3(.60,.40,.26),smoothstep(.585,.64,n4.g)*.55); a=mix(a,vec3(.040,.034,.032),max(d*.92,fl)); h=-.7*max(d,fl); m.x=.78; }
  else if(k==3||k==4){ /* Kamouflage: skog och snö */
    vec2 u=q*vec2(.031,.052); float A=texture(uNoise,u+n2.rg*.012).r, B=texture(uNoise,u*1.1+.43+n2.gb*.012).g, C=texture(uNoise,u*1.5+.77+n2.rb*.01).b, x=w*.02; vec3 c0,c1,c2,c3;
    if(k==3){ c0=vec3(.105,.135,.045); c1=vec3(.030,.052,.024); c2=vec3(.120,.062,.026); c3=vec3(.300,.265,.130); } else { c0=vec3(.74,.77,.80); c1=vec3(.42,.48,.55); c2=vec3(.17,.23,.32); c3=vec3(.90,.91,.92); }
    a=c0; a=mix(a,c3,smoothstep(.57-x,.58+x,C)); a=mix(a,c1,smoothstep(.535-x,.545+x,A)); a=mix(a,c2,smoothstep(.56-x,.57+x,B)); if(k==4){ float g=abs(q.y+.6*sin(q.x*.9)-(fract(q.x*.09)-.5)*9.); a=mix(a,vec3(.06,.07,.09),smoothstep(.10+w,.06,g)*step(.56,n1.b)*nara); } a*=.9+.2*n3.r; m.x=.72; }
  else if(k==5){ /* Avspärrning: gult och svart med skavda kanter */
    float s=(q.x+q.y)/5.2, f=abs(fract(s)-.5)*5.2*.707; a=mix(vec3(.88,.55,.015),vec3(.016,.017,.020),smoothstep(-w,w,f-.92)); float sk=smoothstep(.655,.69,n2.g*.6+n3.r*.4+.10*(n1.r-.5)); a=mix(a,vec3(.30,.31,.33),sk*.85); m.x=mix(.40,.55,sk); m.y=sk*.7; h=-sk*.35; }
  else if(k==6){ /* Polkagris */
    float s=fract((q.x+q.y*1.25)/3.3), W=w*.36; a=vec3(.90,.86,.80); float r=smoothstep(.25+W,.25-W,abs(s-.32))+smoothstep(.035+W,.035-W,abs(s-.70))+smoothstep(.022+W,.022-W,abs(s-.86)); a=mix(a,vec3(.66,.014,.030),sat(r)); h=.25*sin(s*6.2832); m.x=.13; }
  else if(k==7){ /* Kolfiber */
    vec2 c=q/.46, i=floor(c), f=fract(c)-.5; bool o=mod(i.x-i.y,4.)<2.; float b=1.-4.*(o?f.y*f.y:f.x*f.x), l=1.-3.2*pow(abs(o?f.x:f.y),2.); a=vec3(.020,.022,.026)*mix(1.,(o?1.7:.75)*(.45+.75*b)*l,nara); h=b*.8*nara; m.x=.24; }
  else if(k==8){ /* Sjuttiotal: tapeten från farmors kök */
    float c=4.4; vec2 u=q/c; u.x+=.5*mod(floor(u.y),2.); vec2 f=(fract(u)-.5)*c; float r=pow(pow(abs(f.x),3.4)+pow(abs(f.y),3.4),1./3.4); a=vec3(.80,.66,.42); a=mix(a,vec3(.115,.032,.010),smoothstep(w,-w,r-2.02)); a=mix(a,vec3(.86,.20,.018),smoothstep(w,-w,r-1.66)); a=mix(a,vec3(.86,.72,.46),smoothstep(w,-w,r-1.14)); a=mix(a,vec3(.70,.34,.018),smoothstep(w,-w,r-.84)); a=mix(a,vec3(.115,.032,.010),smoothstep(w,-w,r-.40)); m.x=.42; }
  else if(k==9){ /* Kurbits */
    a=vec3(.46,.030,.014)*(.9+.24*n2.r); float T=11.; float i=floor(q.x/T), s=mod(i,2.)<1.?1.:-1.; vec2 c=vec2(q.x-(i+.5)*T,q.y*s); vec3 vit=vec3(.86,.80,.66), bla=vec3(.022,.115,.34), gul=vec3(.86,.48,.035), gro=vec3(.045,.20,.075); float d, D=9.;
    for(int z=0;z<2;z++){ float S=z==0?1.:-1.; vec2 u=vec2(c.x*S,c.y); /* svepande blad på båda sidor */ vec2 v=u-vec2(3.3,-.5); float R=length(v), an=atan(v.y,v.x); d=abs(R-1.75)-(.10+.50*smoothstep(-2.6,1.2,an)*smoothstep(2.9,1.6,an)); if(an>-2.7&&an<2.9){ a=mix(a,vit,smoothstep(w,-w,d-.13)); a=mix(a,gro,smoothstep(w,-w,d)); a=mix(a,gul,smoothstep(w,-w,abs(R-1.75)-.07)*smoothstep(-1.8,.4,an)); D=min(D,d); }
      v=lvrid(u-vec2(1.75,1.55),-.85); d=ldropp(v,2.0,.62); a=mix(a,vit,smoothstep(w,-w,d-.12)); a=mix(a,gul,smoothstep(w,-w,d)); a=mix(a,vec3(.80,.16,.02),smoothstep(w,-w,ldropp(v-vec2(.45,0.),1.3,.28))); D=min(D,d); }
    { float r=length(c-vec2(0.,-.1)), an=atan(c.y+.1,c.x)+.3927, sg=6.2832/8.; an=mod(an,sg)-sg*.5; vec2 v=vec2(cos(an),sin(an))*r; d=ldropp(v-vec2(.45,0.),1.65,.66); a=mix(a,vit,smoothstep(w,-w,d-.13)); a=mix(a,bla,smoothstep(w,-w,d)); a=mix(a,vec3(.20,.42,.66),smoothstep(w,-w,ldropp(v-vec2(.95,0.),1.0,.24))); a=mix(a,gul,smoothstep(w,-w,r-.62)); a=mix(a,vec3(.40,.03,.012),smoothstep(w,-w,r-.26)); D=min(D,d); }
    vec2 pr=vec2(mod(q.x,1.1)-.55,abs(q.y+.35*sin(q.x*.571))-3.9); d=length(pr)-.17; a=mix(a,vit,smoothstep(w,-w,d)); h=smoothstep(.12,-.12,min(D,d))*.8; m.x=.48; }
  else if(k==10){ /* Polisrutor */
    vec2 u=q/3.1; u.y+=.5; float c=mod(floor(u.x)+floor(u.y),2.); a=mix(vec3(.80,.66,.015),vec3(.010,.055,.30),c); vec2 f=abs(fract(u)-.5)*3.1; float l=smoothstep(.05,.05+w,1.55-max(f.x,f.y)); a=mix(vec3(.80,.82,.84),a,mix(1.,l,nara)); float hx=abs(sin(q.x*9.))*abs(sin(q.y*9.)); m.x=.26; h=hx*.18*nara; }
  else if(k==11){ /* Lågor: sju eldtungor som växer ihop med runda skåror */
    float d=q.x-1.5+.35*sin(q.y*1.7);
    for(int i=0;i<7;i++){ float I=float(i)-3., r=hash12(vec2(I+9.,5.)), L=(mod(float(i),2.)<1.?10.:19.)+7.*r, fa=.5+I*.16, yc=I*1.26+.4*(r-.5)+(sin(q.x*.34+fa)-sin(fa))*1.12*smoothstep(0.,7.,q.x), W=.80*pow(max(0.,1.-q.x/L),.72), di=q.x>L?length(vec2(q.x-L,q.y-yc)):(abs(q.y-yc)-W)*.92, z=sat(.5+.5*(di-d)/.62); d=mix(di,d,z)-.62*z*(1.-z); }
    float x=sat(q.x/22.); vec3 kant=mix(vec3(1.,.36,.01),vec3(.55,.008,.014),smoothstep(.0,.8,x)), mitt=mix(vec3(1.,.90,.34),vec3(1.,.42,.015),smoothstep(.05,.85,x)); float i1=smoothstep(w,-w,d); a=mix(vec3(.007,.008,.013),mix(kant,mitt,smoothstep(.04,.50,-d)),i1); h=i1*.45; m.x=.12; }
  else if(k==12){ /* Damaskus */
    float v=(texture(uNoise,q*vec2(.013,.034)).r*.62+texture(uNoise,q*vec2(.037,.090)+.3).g*.38)*15.+q.y*.42, b=abs(fract(v)-.5)*2., s=smoothstep(.40-w*.5,.54+w*.5,b); s=mix(.5,s,1.-smoothstep(.35,1.4,w)); a=mix(vec3(.085,.092,.105),vec3(.66,.68,.71),s); m=vec3(mix(.44,.19,s),1.,0.); h=s*.22; }
  else if(k==13){ /* Neon: sexkanter som tänds och släcks */
    vec2 S=vec2(1.,1.7320508), u=q/1.55; vec4 hc=floor(vec4(u,u-vec2(.5,1.))/S.xyxy)+.5, hh=vec4(u-hc.xy*S,u-(hc.zw+.5)*S); bool o=dot(hh.xy,hh.xy)<dot(hh.zw,hh.zw); vec2 c=o?hh.xy:hh.zw, id=o?hc.xy:hc.zw+.5; vec2 ac=abs(c); float d=(.5-max(dot(ac,vec2(.5,.8660254)),ac.x))*1.55; float r=hash12(id), t=uTime;
    float fz=.5+.5*sin(q.x*.115-t*.6); vec3 f=mix(mix(vec3(.01,.80,1.),vec3(.16,.13,1.),smoothstep(.12,.50,fz)),vec3(1.,.035,.58),smoothstep(.50,.88,fz)); float l=smoothstep(.085+w,.03,d)+.30*exp(-d*7.), pu=pow(sat(sin(t*(.5+r)+r*40.)),6.); a=vec3(.010,.011,.018); e=f*(l*1.55+pu*.32); h=smoothstep(.04,.13,d)*.5; m.x=.20; }
  else if(k==14){ /* Norrsken */
    float t=uTime*.11; vec3 c=mix(vec3(.004,.012,.045),vec3(.010,.050,.085),sat(.5-q.y*.09)); vec2 sg=q/.82; float sr=hash12(floor(sg)); vec2 sf=fract(sg)-.5-(vec2(fract(sr*17.),fract(sr*43.))-.5)*.6; c+=vec3(.8,.9,1.)*smoothstep(.10,.02,length(sf))*step(.72,sr)*(.35+.65*sat(sin(uTime*1.3+sr*50.)))*nara; vec3 g=vec3(0.);
    for(int i=0;i<3;i++){ float I=float(i), y=(texture(uNoise,vec2(q.x*.010+I*.31+t*.035,.13+I*.27+t*.022)).r-.5)*13.+I*1.9-3.4, d=q.y-y, r=texture(uNoise,vec2(q.x*.075+I*.5+t*.12,.41+I*.2)).g; g+=exp(-max(d,0.)*(.26+.75*r))*smoothstep(-.45,.10,d)*mix(vec3(.03,.95,.42),vec3(.50,.10,.95),sat(d*.20+I*.22-.08)); } a=c+g*.18; e=g*.62; m.x=.16; }
  else { /* Guld med graverad ranka */
    const float P=4.3, H=4.9, A=1.30, K=3.14159; float X=q.x/P, j=floor(X), ro=floor(q.y/H+.5), y=q.y-ro*H, sg=mod(ro,2.)<1.?1.:-1., s=(mod(j,2.)<1.?1.:-1.)*sg; float l=smoothstep(.16+w,.05,abs(y-sg*A*sin(X*K))/sqrt(1.+pow(A*K/P*cos(X*K),2.)));
    vec2 c=vec2((fract(X)-.56)*P,(y+s*.30)*s); float r=length(c), an=atan(c.y,-c.x), v=fract(r*1.12-an/6.2832+.10); l=max(l,smoothstep(.17+w*1.1,.06,abs(v-.5))*smoothstep(1.34,1.20,r)*smoothstep(.14,.28,r)); l=max(l,smoothstep(w,-w,r-.18)); /* snirkeln i varje våg */
    for(int i=0;i<6;i++){ float xi=j-.30+float(i)*.25, sn=sin(xi*K), ut=mod(float(i),2.)<1.?1.:-1.; float th=atan(sg*A*K/P*cos(xi*K)), si=(abs(sn)>.6?sign(sn)*sg:ut); vec2 b=lvrid(vec2(q.x-xi*P,y-sg*A*sn),-(th+si*.72)); b.y-=si*.16*b.x*b.x*.6; float d=ldropp(b,.98,.27); l=max(l,smoothstep(.075+w,.02,abs(d))); l=max(l,smoothstep(w,-w,d)*(.25+.35*smoothstep(.05+w,.0,abs(b.y)))); } /* blad som lutar åt växtens håll */
    float bak=(1.-smoothstep(.0,.4,l))*nara; l=max(l,bak*.30*smoothstep(.12,-.02,abs(fract((q.x-q.y)*3.6)-.5)-.24)*smoothstep(.40,.56,n2.g)); l*=1.-smoothstep(.4,1.3,w)*.6; a=mix(vec3(1.,.58,.135),vec3(.30,.125,.018),l*.92)*(.92+.16*n1.r); h=-l; m=vec3(mix(.15,.42,l),1.,0.); }
}
`;
