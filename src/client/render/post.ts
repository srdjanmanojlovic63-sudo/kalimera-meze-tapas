/** Efterbehandling: SSAO, volymetriskt ljus, bloom, tonmappning, färggradering. */
import * as THREE from 'three';
import { G, GLSL_COMMON, GLSL_LIGHT, type Uniforms } from './glsl.ts';
import { GRADE } from './env.ts';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const fs = (uniforms: Uniforms, src: string, extra: Partial<THREE.ShaderMaterialParameters> = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + src, depthTest: false, depthWrite: false, ...extra });
const u = <T>(value: T) => ({ value });

export class PostFX {
  hdr!: THREE.WebGLRenderTarget; private ao!: THREE.WebGLRenderTarget; private ao2!: THREE.WebGLRenderTarget; private vol!: THREE.WebGLRenderTarget; private vol2!: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = []; private ldr!: THREE.WebGLRenderTarget; private dofT!: THREE.WebGLRenderTarget; private dofP!: THREE.WebGLRenderTarget;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  w = 0; h = 0; opt = { ao: true, vol: true, bloom: true, msaa: 4, sharpen: true };
  /** Skärpedjup: avstånd i skarpt läge, marginal bakom det och oskärpans storlek (andel av bildhöjden). r = 0 stänger av. */
  dof = { focus: 3, range: 0.6, r: 0 };
  /** Speleffekter */
  fx = { uHurt: u(0), uDown: u(0), uFlash: u(0), uVig: u(0.2), uScope: u(0), uChroma: u(0.0), uFade: u(0), uFadeCol: u(new THREE.Vector3(0, 0, 0)), uFlashbang: u(0), /** drönarens värmebild (0/1) och brus när signalen är svag (0–1) */ uVarm: u(0), uBrus: u(0) };
  private uInv = u(new THREE.Matrix4()); private uProj = u(new THREE.Vector4()); private uCam = u(new THREE.Vector3()); private uRes = u(new THREE.Vector2());
  private mAO; private mBlur; private mVol; private mVolB; private mDown; private mUp; private mComp; private mFin; private mDof; private mDofP; private mDofB; private uF = u(new THREE.Vector4());

  constructor(private r: THREE.WebGLRenderer) {
    this.scene.add(this.quad); this.quad.frustumCulled = false;
    const near = u(0.08), far = u(1200); void near; void far;
    this.mAO = fs({ uDepth: u(null), uNoise: G.uNoise, uP: this.uProj, uRes: this.uRes }, /* glsl */ `
      uniform sampler2D uDepth,uNoise; uniform vec4 uP; uniform vec2 uRes;
      float lin(float d){ return uP.w/(d*2.-1.+uP.z); }
      // Läs alltid mitt i en djuppunkt: på gränsen mellan två blir släta väggar randiga
      vec3 vpos(vec2 uv){ vec2 S=vec2(textureSize(uDepth,0)); uv=(floor(uv*S+.02)+.5)/S; float z=lin(texture2D(uDepth,uv).r); return vec3((uv*2.-1.)*uP.xy*z,-z); }
      void main(){
        vec3 p=vpos(vUv); float z=-p.z; if(z>160.){ gl_FragColor=vec4(1.,z/400.,0.,1.); return; }
        vec2 px=1./uRes; vec3 r=vpos(vUv+vec2(px.x,0.)),l=vpos(vUv-vec2(px.x,0.)),t=vpos(vUv+vec2(0.,px.y)),b=vpos(vUv-vec2(0.,px.y));
        vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b; vec3 n=normalize(cross(dx,dy));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; float o=0.,w=0.;
        for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; float an=a+float(i)*2.39996; float R=(i%2==0)?.55:1.7; vec2 q=vec2(cos(an),sin(an))*sqrt(f)*R/(z*uP.xy); q=clamp(q,-.18,.18); vec3 s=vpos(vUv+q*.5); vec3 v=s-p; float d=length(v); float c=dot(n,v)/max(d,.001); float fa=smoothstep(R*1.4,R*.3,d); o+=max(c-.09-z*.0006,0.)*fa; w+=1.; }
        float ao=1.-clamp(o/w*1.95,0.,.85); gl_FragColor=vec4(ao,min(z/400.,1.),0.,1.);
      }`);
    this.mBlur = fs({ uT: u(null), uD: u(new THREE.Vector2()) }, 'uniform sampler2D uT; uniform vec2 uD; void main(){ vec2 c=texture2D(uT,vUv).rg; float s=c.r,w=1.; for(int i=1;i<=3;i++){ for(int k=-1;k<=1;k+=2){ vec2 t=texture2D(uT,vUv+uD*float(i*k)*1.3).rg; float q=exp(-abs(t.g-c.g)*400.*3./(c.g*400.*.05+.4))*(1.-float(i)*.18); s+=t.r*q; w+=q; } } gl_FragColor=vec4(s/w,c.g,0.,1.); }');
    // Volymljus: strålmarschera genom ljusvolymen – dis runt lampor, neon och solstrålar
    this.mVol = fs({ ...(G as Uniforms), uDepth: u(null), uP: this.uProj, uInv: this.uInv, uCam: this.uCam }, /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform sampler2D uDepth; uniform vec4 uP; uniform mat4 uInv; uniform vec3 uCam;
      void main(){
        float z=uP.w/(texture2D(uDepth,vUv).r*2.-1.+uP.z); vec3 vd=vec3((vUv*2.-1.)*uP.xy,-1.); vec3 rd=(uInv*vec4(vd,0.)).xyz; float len=min(z,95.); float jit=ign(gl_FragCoord.xy);
        vec3 acc=vec3(0.); const int N=22; float prev=0.; float mu=dot(normalize(rd),uSunDir); float ph=.18+1.6*pow(max(mu,0.),7.);
        for(int i=0;i<N;i++){ float f=(float(i)+jit)/float(N); float t=len*f*f; float dt=max(t-prev,0.); prev=t; vec3 p=uCam+rd*t; vec3 vp=(p-uVolMin)*uVolInv; if(any(lessThan(vp,vec3(0.)))||any(greaterThan(vp,vec3(1.)))) continue;
          vec4 n=texture(uVolN,vp); vec3 l=texture(uVolA,vp).rgb+n.rgb*uNight; float h=exp(-max(p.y,0.)*.055); float nz=.55+.9*texture(uNoise,p.xz*.018+vec2(uTime*.006,p.y*.02)).r; float dens=(.0016+uFog.x*.30+uRain*.0014)*h*nz;
          float lm=max(l.r,max(l.g,l.b)); vec3 s=l*(.10+.46*smoothstep(.4,2.6,lm))/(1.+lm*.28); if(uSunCol.r+uSunCol.b>.2) s+=uSunCol*ph*.30*smoothstep(.1,.5,n.a)*(p.y<40.?shadowAt(p,uSunDir):1.);
          float ute=uNight*smoothstep(.3,.6,n.a); for(int k=0;k<uDLn;k++){ if(uDLd[k].w<-1.5) continue; vec3 d=uDLp[k].xyz-p; float d2=dot(d,d), r=ute>.01?uDLp[k].w:inne(k); if(d2>r*r) continue; float dl=sqrt(d2), fri=0., vis; d/=dl; vis=rum(k,d,dl,fri); fri*=ute; r=inne(k); float at=max(1.-d2/(r*r),0.); at=mix(at*at/(1.+d2*.12),avtag(k,d2,fri),fri)*kagla(k,d,fri,.6); s+=uDLc[k].rgb*(1.-uDLc[k].w)*at*.8*vis; }
          acc+=s*dens*dt; }
        gl_FragColor=vec4(acc,1.);
      }`);
    this.mVolB = fs({ uT: u(null), uD: u(new THREE.Vector2()) }, 'uniform sampler2D uT; uniform vec2 uD; void main(){ vec3 s=vec3(0.); float w=0.; for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++){ s+=texture2D(uT,vUv+(vec2(float(x),float(y))+.5)*uD).rgb; w+=1.; } gl_FragColor=vec4(s/w,1.); }');
    this.mDown = fs({ uT: u(null), uD: u(new THREE.Vector2()), uFirst: u(0) }, `uniform sampler2D uT; uniform vec2 uD; uniform float uFirst; vec3 S(float x,float y){ return min(texture2D(uT,vUv+vec2(x,y)*uD).rgb,vec3(24.)); }
      void main(){ vec3 a=S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.), b=S(-2.,-2.)+S(2.,-2.)+S(-2.,2.)+S(2.,2.), c=S(-2.,0.)+S(2.,0.)+S(0.,-2.)+S(0.,2.), d=S(0.,0.); vec3 r=a*.125+b*.03125+c*.0625+d*.125; if(uFirst>.5){ float l=max(r.r,max(r.g,r.b)); r*=smoothstep(.85,2.4,l)*.9+.03; r/=1.+l*.05; } gl_FragColor=vec4(r,1.); }`);
    this.mUp = fs({ uT: u(null), uB: u(null), uD: u(new THREE.Vector2()), uK: u(0.7) }, 'uniform sampler2D uT,uB; uniform vec2 uD; uniform float uK; vec3 S(float x,float y){ return texture2D(uT,vUv+vec2(x,y)*uD).rgb; } void main(){ vec3 r=(S(0.,0.)*4.+(S(-1.,0.)+S(1.,0.)+S(0.,-1.)+S(0.,1.))*2.+S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))/16.; gl_FragColor=vec4(texture2D(uB,vUv).rgb+r*uK,1.); }');
    // Bakgrundsoskärpa i tre steg: 1) halv storlek där figurens kant skalas bort, 2) bokeh, 3) utjämning
    this.mDofP = fs({ uT: u(null), uDepth: u(null), uP: this.uProj, uF: this.uF, uD: u(new THREE.Vector2()) }, /* glsl */ `
      uniform sampler2D uT,uDepth; uniform vec4 uP,uF; uniform vec2 uD; float coc(vec2 q){ float z=uP.w/(texture2D(uDepth,q).r*2.-1.+uP.z); return smoothstep(0.,1.,(z-uF.x-uF.y)/(uF.x*1.3+1.5)); }
      vec3 L(vec2 q){ vec3 t=texture2D(uT,q).rgb; float m=max(t.r,max(t.g,t.b)); return t*(m>1.6?(1.6+(m-1.6)*.18)/m:1.); } // skyltar i oskärpa ska inte flyta ut till en vit klump
      void main(){ float m=1.,w=0.; vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vUv+vec2(i==0||i==2?-.5:.5,i<2?-.5:.5)*uD; float c=coc(o); m=min(m,c); s+=L(o)*(c+.002); w+=c+.002; }
        m=min(m,min(min(coc(vUv+vec2(2.,0.)*uD),coc(vUv-vec2(2.,0.)*uD)),min(coc(vUv+vec2(0.,2.)*uD),coc(vUv-vec2(0.,2.)*uD)))); gl_FragColor=vec4(s/w,m); }`);
    this.mDof = fs({ uT: u(null), uF: this.uF }, /* glsl */ `
      uniform sampler2D uT; uniform vec4 uF;
      void main(){ vec4 p=texture2D(uT,vUv); float c0=p.a, w=c0*.5+.02; vec3 s=p.rgb*w; float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
        for(int i=0;i<44;i++){ float f=sqrt((float(i)+.5)/44.), a=a0+float(i)*2.39996; vec4 t=texture2D(uT,vUv+vec2(cos(a)*uF.w,sin(a))*f*uF.z*max(c0,.35)); float k=t.a*smoothstep(f-.25,f,t.a+.12)*(1.+.12*max(t.r,max(t.g,t.b))); s+=t.rgb*k; w+=k; } gl_FragColor=vec4(s/w,c0); }`);
    this.mDofB = fs({ uT: u(null), uD: u(new THREE.Vector2()) }, 'uniform sampler2D uT; uniform vec2 uD; void main(){ vec4 s=texture2D(uT,vUv)*4.; for(int i=0;i<4;i++){ vec2 a=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.); vec2 b=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); s+=texture2D(uT,vUv+a*uD)*2.+texture2D(uT,vUv+b*uD); } gl_FragColor=s/16.; }');
    this.mComp = fs({ uDof: u(null), uDepth: u(null), uP: this.uProj, uInv: this.uInv, uF: this.uF, uT: u(null), uAO: u(null), uVol: u(null), uBloom: u(null), uOn: u(new THREE.Vector3(1, 1, 1)), uTime: G.uTime, uExp: GRADE.exposure, uSat: GRADE.sat, uTint: GRADE.tint, uNight: G.uNight, ...this.fx, uAsp: u(1) }, /* glsl */ `
      uniform sampler2D uT,uAO,uVol,uBloom,uDof,uDepth; uniform vec4 uP,uF; uniform vec3 uOn,uTint,uFadeCol; uniform float uTime,uExp,uSat,uHurt,uDown,uFlash,uVig,uAsp,uNight,uFade,uFlashbang,uScope,uChroma,uVarm,uBrus; uniform mat4 uInv;
      float slump(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      // ---- Värmebilden: världen är kall och lila, det som är varmt skrivs som ett orimligt starkt rött och lyser gult och vitt ----
      vec3 farg(float t){ return t<.2?mix(vec3(.016,.012,.075),vec3(.20,.05,.40),t/.2):t<.45?mix(vec3(.20,.05,.40),vec3(.76,.12,.42),(t-.2)/.25):t<.68?mix(vec3(.76,.12,.42),vec3(1.,.46,.10),(t-.45)/.23):t<.88?mix(vec3(1.,.46,.10),vec3(1.,.86,.34),(t-.68)/.2):mix(vec3(1.,.86,.34),vec3(1.,1.,.94),min((t-.88)/.12,1.)); }
      vec3 plats(vec2 p){ vec2 S=vec2(textureSize(uDepth,0)); p=(floor(p*S+.02)+.5)/S; float z=uP.w/(texture2D(uDepth,p).r*2.-1.+uP.z); return vec3((p*2.-1.)*uP.xy*z,-z); }
      float het(vec3 h){ return max(h.r-3.*max(h.g,h.b),0.); }
      vec3 varme(vec2 uv,vec3 h){
        vec2 px=1./vec2(textureSize(uDepth,0)); vec3 p=plats(uv); float z=-p.z, t=.045+.03*uv.y;
        if(z<900.){ vec3 r=plats(uv+vec2(px.x,0.)),l=plats(uv-vec2(px.x,0.)),o=plats(uv+vec2(0.,px.y)),n=plats(uv-vec2(0.,px.y)); vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(o.z-p.z)<abs(p.z-n.z)?o-p:p-n; vec3 N=normalize(mat3(uInv)*cross(dx,dy)); float L=dot(h,vec3(.3,.59,.11))*uExp;
          t=.150+.055*N.y+.045*dot(N,vec3(.62,0.,.78))+.16*min(L/(.35+L),1.)*(1.-.45*uNight); if(uOn.x>.5) t*=.45+.55*texture2D(uAO,uv).r; t=mix(t,.075,smoothstep(30.,230.,z)); }
        float q=het(h)/300.; t=mix(t,.50+.50*min(q,1.),smoothstep(.05,.32,q)); if(uOn.z>.5){ float g=het(texture2D(uBloom,uv).rgb); t+=.30*g/(g+6.)*(1.-smoothstep(.05,.4,q)); }
        t+=(slump(gl_FragCoord.xy+fract(uTime*7.3)*311.)-.5)*.022+(slump(vec2(gl_FragCoord.x,7.))-.5)*.010; return farg(clamp(t,0.,1.)); }
      vec3 film(vec3 x){ // mjuk filmkurva som behåller mättnad i högdagrar
        x=max(x,0.); vec3 a=x*(x*2.35+.06), b=x*(x*2.18+.62)+.14; return clamp(a/b,0.,1.); }
      void main(){
        vec2 q=vUv-.5; float r2=dot(q*vec2(uAsp,1.),q*vec2(uAsp,1.)); vec2 uv=vUv; float br=uBrus*uBrus, rad=floor(vUv.y*110.), tik=floor(fract(uTime*.05)*480.); if(uBrus>.04) uv.x+=(slump(vec2(rad,tik))-.5)*.10*br*step(1.-.55*uBrus,slump(vec2(floor(vUv.y*17.),tik+9.)));
        float ca=uChroma+uHurt*.004+uDown*.003; vec3 c=texture2D(uT,uv).rgb; if(ca>.0002){ vec2 o=q*r2*ca*6.; c.r=texture2D(uT,uv+o).r; c.b=texture2D(uT,uv-o).b; }
        vec3 h0=c; if(uF.z>0.){ float z=uP.w/(texture2D(uDepth,uv).r*2.-1.+uP.z); c=mix(c,texture2D(uDof,uv).rgb,smoothstep(.03,.30,smoothstep(0.,1.,(z-uF.x-uF.y)/(uF.x*1.3+1.5)))); }
        if(uOn.x>.5){ float ao=texture2D(uAO,uv).r; float l=max(c.r,max(c.g,c.b)); ao=mix(ao,1.,smoothstep(.9,3.5,l)); c*=mix(vec3(ao),vec3(1.),vec3(.10,.05,.0)*(1.-ao)); }
        if(uOn.y>.5) c+=texture2D(uVol,uv).rgb;
        if(uOn.z>.5) c+=texture2D(uBloom,uv).rgb*mix(.045,.085,uNight);
        c*=uExp*uTint; 
        c=film(c*.98);
        float L=dot(c,vec3(.26,.62,.12)); 
        c=mix(vec3(L),c,uSat*(1.-uDown*.85)*(1.-uHurt*.25));
        // Delad toning: kalla skuggor, varma högdagrar
        c+=mix(vec3(-.006,.002,.018),vec3(.016,.006,-.012),smoothstep(.12,.72,L))*(.6+.6*uNight);
        c=mix(c,c*c*(3.-2.*c),.34);
        c=pow(clamp(c,0.,1.),vec3(1./2.2)); if(uVarm>.5) c=varme(uv,h0);
        if(uBrus>0.){ float s=slump(gl_FragCoord.xy*.5+vec2(tik*3.1,tik*7.7)), bnd=smoothstep(.10,.0,abs(fract(vUv.y+uTime*.31)-.5)); c*=1.-.032*step(.5,fract(gl_FragCoord.y*.25)); c=mix(c,vec3(.12+.75*s),clamp(br*(.72+.5*bnd),0.,.94)); }
        float vg=smoothstep(.45,2.5,r2*2.); c*=1.-vg*uVig*mix(.5,1.,uNight);
        c=mix(c,vec3(.55,.015,.02)*(.35+.65*vg)+c*.45,clamp(uHurt*smoothstep(.05,.62,r2+uHurt*.12),0.,1.)*.85);
        c=mix(c,vec3(1.),clamp(uFlash+uFlashbang,0.,1.)); c=mix(c,uFadeCol,uFade);
        if(uScope>.5){ /* insidan av kikaren: mörkare mot kanten och en svag ring av metall */ float d=length(q*vec2(uAsp,1.)), inn=smoothstep(.444,.436,d); c*=inn*(1.-.72*pow(smoothstep(.27,.44,d),1.6)); c+=vec3(.055,.062,.070)*smoothstep(.0045,.0,abs(d-.4515))+vec3(.016,.018,.021)*smoothstep(.49,.452,d)*(1.-inn); }
        gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));
      }`);
    this.mFin = fs({ uT: u(null), uD: u(new THREE.Vector2()), uTime: G.uTime, uSh: u(0.35), uGr: u(0.012) }, /* glsl */ `
      uniform sampler2D uT; uniform vec2 uD; uniform float uTime,uSh,uGr;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      #define LU(p) texture2D(uT,p).a
      void main(){ // Kantutjämning som följer kanten till dess ändar (FXAA 3), sedan skärpa på släta ytor
        vec4 m=texture2D(uT,vUv); float M=m.a, n=LU(vUv-vec2(0.,uD.y)), s=LU(vUv+vec2(0.,uD.y)), w=LU(vUv-vec2(uD.x,0.)), e=LU(vUv+vec2(uD.x,0.)); vec3 c=m.rgb;
        float mx=max(M,max(max(n,s),max(w,e))), rg=mx-min(M,min(min(n,s),min(w,e)));
        if(rg>max(.045,mx*.14)){
          float nw=LU(vUv-uD), se=LU(vUv+uD), ne=LU(vUv+vec2(uD.x,-uD.y)), sw=LU(vUv+vec2(-uD.x,uD.y));
          bool hz=abs(nw+sw-2.*w)+2.*abs(n+s-2.*M)+abs(ne+se-2.*e)>=abs(sw+se-2.*s)+2.*abs(w+e-2.*M)+abs(nw+ne-2.*n);
          float sb=clamp(abs(((n+s+w+e)*2.+nw+ne+sw+se)/12.-M)/rg,0.,1.); if(!hz){ n=w; s=e; }
          float gn=abs(n-M), gs=abs(s-M), len=hz?uD.y:uD.x, avg=.5*(M+(gn>=gs?n:s)), gr=max(gn,gs)*.25; if(gn>=gs) len=-len;
          vec2 q=vUv+(hz?vec2(0.,len*.5):vec2(len*.5,0.)), o=hz?vec2(uD.x,0.):vec2(0.,uD.y), a=q-o, b=q+o; float la=LU(a)-avg, lb=LU(b)-avg; bool da=abs(la)>=gr, db=abs(lb)>=gr;
          for(int i=0;i<5;i++){ if(da&&db) break; float k=i<1?1.5:i<3?2.:i<4?4.:8.; if(!da){ a-=o*k; la=LU(a)-avg; da=abs(la)>=gr; } if(!db){ b+=o*k; lb=LU(b)-avg; db=abs(lb)>=gr; } }
          float A=hz?vUv.x-a.x:vUv.y-a.y, B=hz?b.x-vUv.x:b.y-vUv.y; bool ok=((A<B?la:lb)<0.)!=(M-avg<0.);
          float f=ok?.5-min(A,B)/(A+B):0.; sb=(3.-2.*sb)*sb*sb; f=max(f,sb*sb*.5); c=texture2D(uT,vUv+(hz?vec2(0.,len*f):vec2(len*f,0.))).rgb; }
        else if(uSh>0.){ vec3 z=texture2D(uT,vUv+vec2(0.,uD.y)).rgb+texture2D(uT,vUv-vec2(0.,uD.y)).rgb+texture2D(uT,vUv+vec2(uD.x,0.)).rgb+texture2D(uT,vUv-vec2(uD.x,0.)).rgb; c=clamp(c+(c*4.-z)*uSh*.25,0.,1.); }
        c+=(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*uGr; gl_FragColor=vec4(c,1.); }`);
  }

  setSize(w: number, h: number): void {
    w = Math.max(64, Math.floor(w)); h = Math.max(64, Math.floor(h)); if (w === this.w && h === this.h && this.hdr.samples === this.opt.msaa) return; this.w = w; this.h = h; this.uRes.value.set(w, h);
    for (const t of [this.hdr, this.ao, this.ao2, this.vol, this.vol2, this.ldr, this.dofT, this.dofP, ...this.mips, ...this.ups]) t?.dispose();
    const mk = (a: number, b: number, type: THREE.TextureDataType = THREE.HalfFloatType, o: Partial<THREE.RenderTargetOptions> = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.floor(a)), Math.max(1, Math.floor(b)), { type, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
    this.hdr = mk(w, h, THREE.HalfFloatType, { depthBuffer: true, depthTexture: d, samples: this.opt.msaa });
    this.ao = mk(w / 2, h / 2); this.ao2 = mk(w / 2, h / 2); this.vol = mk(w / 4, h / 4); this.vol2 = mk(w / 4, h / 4); this.ldr = mk(w, h, THREE.UnsignedByteType); this.dofT = mk(w / 2, h / 2); this.dofP = mk(w / 2, h / 2);
    this.mips = []; this.ups = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6 && a > 6 && b > 6; i++) { this.mips.push(mk(a, b)); this.ups.push(mk(a, b)); a /= 2; b /= 2; }
  }

  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null): void { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }

  render(cam: THREE.PerspectiveCamera, target: THREE.WebGLRenderTarget | null = null): void {
    const r = this.r, oa = r.autoClear; r.autoClear = false; const e = cam.projectionMatrix.elements; // z_lin = P32/(ndc+P22)
    this.uProj.value.set(1 / e[0]!, 1 / e[5]!, e[10]!, e[14]!); this.uInv.value.copy(cam.matrixWorld); this.uCam.value.copy(cam.position); const depth = this.hdr.depthTexture;
    // lin(d) = P32/(ndc*1 + P22) där ndc=2d-1; tecknen gör z positivt framåt
    if (this.opt.ao) { this.mAO.uniforms.uDepth!.value = depth; this.pass(this.mAO, this.ao); this.mBlur.uniforms.uT!.value = this.ao.texture; (this.mBlur.uniforms.uD!.value as THREE.Vector2).set(2 / this.w, 0); this.pass(this.mBlur, this.ao2); this.mBlur.uniforms.uT!.value = this.ao2.texture; (this.mBlur.uniforms.uD!.value as THREE.Vector2).set(0, 2 / this.h); this.pass(this.mBlur, this.ao); }
    if (this.opt.vol) { this.mVol.uniforms.uDepth!.value = depth; this.pass(this.mVol, this.vol); this.mVolB.uniforms.uT!.value = this.vol.texture; (this.mVolB.uniforms.uD!.value as THREE.Vector2).set(4 / this.w, 4 / this.h); this.pass(this.mVolB, this.vol2); }
    const D = this.dof; this.uF.value.set(D.focus, D.range, D.r, this.h / this.w); if (D.r > 0) { const P = this.mDofP.uniforms; P.uT!.value = this.hdr.texture; P.uDepth!.value = depth; (P.uD!.value as THREE.Vector2).set(1 / this.w, 1 / this.h); this.pass(this.mDofP, this.dofP); this.mDof.uniforms.uT!.value = this.dofP.texture; this.pass(this.mDof, this.dofT); this.mDofB.uniforms.uT!.value = this.dofT.texture; (this.mDofB.uniforms.uD!.value as THREE.Vector2).set(2 / this.w, 2 / this.h); this.pass(this.mDofB, this.dofP); }
    if (this.opt.bloom) {
      let src = this.hdr.texture, w = this.w, h = this.h; this.mips.forEach((m, i) => { this.mDown.uniforms.uT!.value = src; this.mDown.uniforms.uFirst!.value = i ? 0 : 1; (this.mDown.uniforms.uD!.value as THREE.Vector2).set(1 / w, 1 / h); this.pass(this.mDown, m); src = m.texture; w = m.width; h = m.height; });
      let up = this.mips[this.mips.length - 1]!; for (let i = this.mips.length - 2; i >= 0; i--) { this.mUp.uniforms.uT!.value = up.texture; this.mUp.uniforms.uB!.value = this.mips[i]!.texture; (this.mUp.uniforms.uD!.value as THREE.Vector2).set(1 / up.width, 1 / up.height); this.mUp.uniforms.uK!.value = 0.86; this.pass(this.mUp, this.ups[i]!); up = this.ups[i]!; }
      this.mComp.uniforms.uBloom!.value = up.texture;
    }
    const cu = this.mComp.uniforms; cu.uT!.value = this.hdr.texture; cu.uAO!.value = this.ao.texture; cu.uVol!.value = this.vol2.texture; cu.uDof!.value = this.dofP.texture; cu.uDepth!.value = depth; (cu.uOn!.value as THREE.Vector3).set(+this.opt.ao, +this.opt.vol, +this.opt.bloom); cu.uAsp!.value = this.w / this.h; this.pass(this.mComp, this.ldr);
    this.mFin.uniforms.uT!.value = this.ldr.texture; (this.mFin.uniforms.uD!.value as THREE.Vector2).set(1 / this.w, 1 / this.h); this.mFin.uniforms.uSh!.value = this.opt.sharpen ? 0.35 : 0; this.pass(this.mFin, target);
    r.autoClear = oa;
  }
}
