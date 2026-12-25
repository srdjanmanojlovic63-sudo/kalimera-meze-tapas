import * as THREE from 'three';
import { G, GLSL_COMMON, GLSL_LIGHT, type Uniforms } from './glsl.ts';

export function skyMesh(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...(G as Uniforms) }, side: THREE.BackSide, depthWrite: false, depthTest: true,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww*vec4(1.,1.,.99999,1.); }',
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      varying vec3 vD;
      float fbm(vec2 p){ return texture(uNoise,p).r*.55+texture(uNoise,p*2.13+.17).g*.28+texture(uNoise,p*4.7+.41).b*.17; }
      void main(){
        vec3 d=normalize(vD); float y=d.y; vec3 c=skyCol(vec3(d.x,max(y,0.),d.z));
        bool day=uSunCol.r>uSunCol.b*1.05||uNight<.5; float s=max(dot(d,uSunDir),0.);
        // Stjärnor
        float nk=smoothstep(.6,1.,uNight)*(1.-uRain);
        if(nk>.01&&y>0.){ vec3 q=d*160.; vec3 id=floor(q); vec3 f=fract(q)-.5; float h=hash12(id.xy+id.z*17.3); float st=step(.985,h)*smoothstep(.42,.0,length(f))*(.5+.5*sin(uTime*(1.+h*3.)+h*90.)); c+=vec3(.75,.85,1.)*st*nk*smoothstep(.02,.25,y)*1.5;
          float mw=fbm(vec2(d.x*.5+d.z*.35,d.z*.5-d.x*.2)*.8); c+=vec3(.10,.09,.20)*smoothstep(.5,.8,mw)*nk*y*.5; }
        // Sol / måne
        if(!day){ float r=length(cross(d,uSunDir)); float m=smoothstep(.034,.031,r)*step(0.,dot(d,uSunDir)); vec3 u=normalize(cross(uSunDir,vec3(0.,1.,0.))); vec2 mp=vec2(dot(d,u),dot(d,cross(u,uSunDir)))*22.; float cr=fbm(mp*.12+.3); c+=vec3(1.5,1.6,1.8)*m*(.55+.7*cr)*nk; c+=vec3(.16,.22,.38)*pow(s,60.)*nk+vec3(.05,.07,.13)*pow(s,9.)*nk; }
        else c+=vec3(18.,13.,8.)*smoothstep(.99945,.9997,s)*uFog.w*min(uSunCol.r,1.);
        // Höga slöjmoln i stråk, och ett grått täcke när det regnar (stackmolnen ligger i moln.ts)
        if(y>.012){ vec2 p=d.xz/(y+.20); p=vec2(p.x*.82+p.y*.57,p.y*.82-p.x*.57); vec2 v=p*vec2(.030,.012)+uTime*.00035; v+=(textureLod(uNoise,p*.021,1.).rg-.5)*.05; float n=texture(uNoise,v).r*.5+texture(uNoise,v*vec2(3.1,1.7)+.31).g*.32+texture(uNoise,v*vec2(9.,2.6)+.7).b*.18;
          float a=smoothstep(.50,.80,n)*(.18+.45*uMoln)*smoothstep(.02,.22,y); vec3 lit=uSunCol*.26+uSky*.66+uFogSun*pow(s,6.)*.6; c=mix(c,lit,a*(1.-uRain));
          if(uRain>.01||uMoln>.6){ float t=sat(max(uRain*1.5,(uMoln-.6)*2.)); vec2 g=p*.045+uTime*.0011; float m=textureLod(uNoise,g,1.5).r*.6+textureLod(uNoise,g*2.4+.2,1.).g*.4; vec3 gr=mix(uFogCol*.62+uSky*.30,uSky*.72+uHor*.42,smoothstep(.30,.70,m)); c=mix(c,gr,t*smoothstep(.02,.16,y)*(.80+.18*smoothstep(.62,.35,m))); } }
        // Norrsken: ridåer i norr
        if(uAurora>.01&&y>.05){ vec3 au=vec3(0.); for(int i=0;i<14;i++){ float hgt=1.+float(i)*.085+hash12(gl_FragCoord.xy+float(i))*.08; vec2 p=d.xz*hgt/(y+.12); float w=texture(uNoise,p*.021+vec2(uTime*.0016,0.)).r; float band=exp(-pow((w-.5)*24.,2.)); float ray=texture(uNoise,vec2(p.x*.11+p.y*.03+uTime*.004,.3)).g; band*=.35+1.1*ray; float hh=float(i)/14.; au+=mix(vec3(.06,.95,.48),vec3(.52,.16,.85),hh*1.05)*band*exp(-hh*1.5); } c+=au*.115*uAurora*smoothstep(.05,.24,y)*smoothstep(.65,-.55,d.z)*1.25; }
        // Stadens ljusglöd mot horisonten
        c+=vec3(.42,.20,.26)*uNight*exp(-abs(y)*9.)*.16;
        if(y<0.) c=mix(c,uFogCol,smoothstep(0.,-.12,y));
        gl_FragColor=vec4(max(c,0.),1.);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat); m.frustumCulled = false; m.renderOrder = 50; return m;
}

export function waterMesh(): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1400, 700, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, -1.5, 450);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...(G as Uniforms) },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform sampler2D uRefl; uniform mat4 uReflM; varying vec3 vP;
      vec2 wv(vec2 p,float t){ vec2 a=texture(uNoise,p*.035+vec2(t*.011,t*.006)).rg-.5, b=texture(uNoise,p*.09-vec2(t*.013,-t*.017)).gb-.5, c=texture(uNoise,p*.31+vec2(-t*.03,t*.022)).rb-.5; return a*1.1+b*.8+c*.45; }
      void main(){
        if(vP.y<uClipY) discard;
        vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec2 w=wv(vP.xz,uTime*1.2); float k=mix(.32,.07,smoothstep(20.,260.,dist)); vec3 N=normalize(vec3(w.x*k,1.,w.y*k));
        float nv=sat(dot(N,V)); float fr=.03+.97*pow(1.-nv,4.6); vec3 R=reflect(-V,N); R.y=abs(R.y);
        vec3 sk=skyCol(R); vec3 lamp=vec3(0.); for(int i=1;i<=5;i++){ vec3 q=vP+R*float(i*i)*1.5+vec3(0.,1.,0.); vec3 vp=(q-uVolMin)*uVolInv; if(any(lessThan(vp,vec3(0.)))||any(greaterThan(vp,vec3(1.)))) break; lamp+=(texture(uVolA,vp).rgb+texture(uVolN,vp).rgb*uNight)*.75; }
        vec3 rf=sk+lamp;
        if(uReflOn>.5&&uPass<.5){ vec4 q=uReflM*vec4(vP.x,0.,vP.z,1.); vec2 uv=q.xy/q.w+N.xz*.35/(1.+dist*.02); vec3 r2=textureLod(uRefl,uv,1.5).rgb; rf=mix(rf,r2,.8*smoothstep(260.,120.,dist)); }
        vec3 deep=mix(vec3(.010,.045,.060),vec3(.02,.10,.12),sat(uSunCol.g*.3))*(uSky*2.2+.15); float sh=shadowAt(vP,vec3(0.,1.,0.)); vec3 H=normalize(uSunDir+V); vec3 gl=uSunCol*sh*pow(sat(dot(N,H)),240.)*5.;
        float crest=smoothstep(.30,.62,w.x+w.y+.25); deep+=uSky*crest*.10; vec3 c=mix(deep,rf,fr)+gl;
        float edge=0.; if(abs(vP.x)<131.&&vP.z<208.) edge=smoothstep(203.4,202.,vP.z+w.x*1.2); c=mix(c,(uSky+uSunCol*.25*sh+lamp*.3)*.8,edge*.5);
        gl_FragColor=vec4(max(fogged(c,vP,cameraPosition),0.),1.);
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}

/** Regn: linjer runt kameran som bara syns under öppen himmel. */
export function rainMesh(n = 5200): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) o[i] = Math.random(); g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({ uniforms: { ...(G as Uniforms) }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `precision highp sampler3D; attribute vec4 aO; uniform float uTime,uRain,uNight; uniform sampler3D uVolN,uVolA; uniform vec3 uVolMin,uVolInv; varying float vA; varying vec3 vC; varying float vT;
      void main(){ vec3 B=vec3(26.,16.,26.); float sp=15.+aO.w*7.; vec3 p=aO.xyz*B; p.y-=uTime*sp; p.x+=uTime*1.6; p=mod(p-cameraPosition,B)-B*.5; vec3 w=cameraPosition+p; w.y+=2.; vec3 vp=(w-uVolMin)*uVolInv; vec4 vn=texture(uVolN,vp); vec3 up=normalize(vec3(-.09,1.,0.)); vec3 v=normalize(w-cameraPosition); vec3 sd=normalize(cross(up,v)); w+=sd*position.x*.0055*(1.+length(p)*.05)+up*position.y*(.42+.3*aO.w); vA=smoothstep(.3,.62,vn.a)*step(aO.w,uRain*1.02)*smoothstep(13.,9.,length(p.xz))*smoothstep(.7,2.4,length(p.xz)); vC=(texture(uVolA,vp).rgb+vn.rgb*uNight)*.55; vT=position.y; gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: 'precision highp float; uniform vec3 uSky; varying float vA; varying vec3 vC; varying float vT; void main(){ gl_FragColor=vec4((uSky*.55+vC)*vA*.42*(1.-vT)*vT*4.,1.); }' });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 60; return m;
}

/** Fyrens ljus: två strålar som sveper runt på natten och ett bländsken när de pekar mot kameran. */
export function beamMesh(x: number, y: number, z: number): THREE.Mesh {
  const P: number[] = [], I: number[] = [], N = 14; // position = (stråle 0/1 eller 2 för skenet, längs, tvärs)
  for (let b = 0; b < 2; b++) for (let i = 0; i <= N; i++) { const k = P.length / 3; P.push(b, i / N, -1, b, i / N, 1); if (i < N) I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  const k = P.length / 3; P.push(2, -1, -1, 2, -1, 1, 2, 1, 1, 2, 1, -1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ uniforms: { ...(G as Uniforms), uO: { value: new THREE.Vector3(x, y, z) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `uniform float uTime,uNight,uRain; uniform vec3 uO; varying vec3 vB; varying float vK;
      void main(){ float a=uTime*.45+(position.x<1.5?position.x*3.14159:0.); vec3 d=vec3(sin(a),-.02,cos(a)), c=normalize(cameraPosition-uO), p; vB=position;
        if(position.x<1.5){ float l=.6+position.y*position.y*190.; vec3 q=uO+d*l, v=normalize(cameraPosition-q); float al=abs(dot(d,v)); vec3 s=cross(d,v); s/=max(length(s),.02); p=q+s*position.z*(.32+l*.062); vK=(.45+1.5*pow(max(dot(d,c),0.),6.))*(1.-smoothstep(.985,.999,al))*(1.+uRain*.8); }
        else { float f=pow(abs(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(c.x,0.,c.z)))),90.); float r=.8+f*7.5; p=uO+c*2.2+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.y+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.z)*r; vK=.35+f*2.2; }
        gl_Position=uNight<.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */ `precision highp float; uniform float uNight; varying vec3 vB; varying float vK;
      void main(){ float k; if(vB.x<1.5){ float s=1.-vB.z*vB.z; k=s*s*pow(1.-vB.y,1.7)*.30; } else { float r=length(vB.yz); k=max(0.,1.-r); k=k*k*k*.9+max(0.,1.-abs(vB.z)*9.)*pow(max(0.,1.-abs(vB.y)),3.)*.5; }
        gl_FragColor=vec4(vec3(1.,.90,.68)*k*vK*uNight,1.); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 58; return m;
}
