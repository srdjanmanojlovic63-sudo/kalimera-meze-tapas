/** Stackmoln: varje moln byggs en gång av hundratals bollar och sparas som form (lutning, veck, täckning). Solen ljussätter dem sedan i varje bild. */
import * as THREE from 'three';
import { Rng } from '../../shared/rng.ts';
import { G, GLSL_COMMON, GLSL_LIGHT, type Uniforms } from './glsl.ts';

const COLS = 4, ROWS = 2, BAS = 0.17;

/** Suddar ett fält med lådfilter i flera varv, ungefär som en gaussisk oskärpa. Utanför kanten är det tomt. */
function sudda(a: Float32Array, W: number, H: number, r: number, n = 3): Float32Array {
  let s = a; const ut = new Float32Array(a.length), t = new Float32Array(a.length), sum = new Float32Array(W), k = 1 / (2 * r + 1);
  for (let q = 0; q < n; q++) {
    for (let y = 0; y < H; y++) { const o = y * W; let v = 0; for (let i = 0; i <= r; i++) v += s[o + i]!; for (let x = 0; x < W; x++) { t[o + x] = v * k; if (x + r + 1 < W) v += s[o + x + r + 1]!; if (x >= r) v -= s[o + x - r]!; } }
    sum.fill(0); for (let i = 0; i <= r; i++) for (let x = 0, o = i * W; x < W; x++) sum[x]! += t[o + x]!;
    for (let y = 0; y < H; y++) { const o = y * W, a1 = (y + r + 1) * W, b1 = (y - r) * W; for (let x = 0; x < W; x++) ut[o + x] = sum[x]! * k; if (y + r + 1 < H) for (let x = 0; x < W; x++) sum[x]! += t[a1 + x]!; if (y >= r) for (let x = 0; x < W; x++) sum[x]! -= t[b1 + x]!; }
    s = ut;
  }
  return s;
}

/** Ett moln i en ruta på W × H punkter (y uppåt): r,g = lutning, b = veck, a = täckning. */
function moln(r: Rng, W: number, H: number, bred: number, hog: number, ut: Uint8Array, stride: number, off: number): void {
  const N = W * H, z = new Float32Array(N).fill(-1e4), nx = new Float32Array(N), ny = new Float32Array(N), bas = H * BAS;
  const boll = (cx: number, cy: number, cz: number, R: number) => {
    const x0 = Math.max(2, Math.floor(cx - R)), x1 = Math.min(W - 3, Math.ceil(cx + R)), y0 = Math.max(2, Math.floor(cy - R)), y1 = Math.min(H - 3, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / R, d = 1 - dx * dx - dy * dy; if (d <= 0) continue; const h = cz + Math.sqrt(d) * R, i = y * W + x; if (h > z[i]!) { z[i] = h; nx[i] = dx; ny[i] = dy; } }
  };
  const nt = r.int(2, 4), torn = Array.from({ length: nt }, (_, i) => { const m = (i + 0.5) / nt - 0.5; return { x: W * (0.5 + (m * 0.95 + r.range(-0.08, 0.08)) * bred), h: H * hog * (1 - Math.abs(m) * r.range(0.5, 1.1)), w: W * bred * r.range(0.13, 0.2) }; });
  const hojd = (x: number) => { let h = 0; for (const t of torn) h = Math.max(h, t.h * Math.exp(-(((x - t.x) / t.w) ** 2))); const k = Math.abs(x / W - 0.5) / (bred * 0.5); return Math.max(h, H * hog * 0.42 * Math.max(0, 1 - k * k)); };
  const gren = (cx: number, cy: number, cz: number, R: number, niva: number) => {
    boll(cx, cy, cz, R); if (niva === 2 || R < 2.5) return; const n = niva === 0 ? 10 : 7;
    for (let i = 0; i < n; i++) { const a = (i + r.next()) / n * Math.PI * 2, f = Math.sqrt(r.range(0.15, 1)), k = niva === 0 ? 0.74 : 0.8; gren(cx + Math.cos(a) * f * R * k, cy + Math.sin(a) * f * R * k, cz + Math.sqrt(1 - f * f) * R * k, R * (niva === 0 ? r.range(0.42, 0.62) : r.range(0.3, 0.5)), niva + 1); }
  };
  for (let i = 0; i < 20; i++) { const x = W * (0.5 + (i / 19 - 0.5) * bred * 0.92 + r.range(-0.02, 0.02)), h = hojd(x), R = Math.min(h * 0.55, H * r.range(0.13, 0.2)); if (R < 5) continue; gren(x, bas + Math.max(R * 0.4, h - R * 1.25), r.range(-0.2, 0.3) * R, R, 0); if (h > R * 2.2) gren(x + r.range(-1, 1) * R, bas + h * 0.4, R * 0.35, R * 1.05, 0); }
  // undersidan är platt och lite trasig
  const yta = new Float32Array(N), djup = new Float32Array(N); let mi = 1e9; for (let i = 0; i < N; i++) if (z[i]! > -1e3 && z[i]! < mi) mi = z[i]!;
  const vag = Array.from({ length: 5 }, () => [r.range(0.02, 0.16), r.range(0, 6.28), r.range(0.3, 1)] as const);
  const kantlinje = new Float32Array(W); for (let x = 0; x < W; x++) { let b = bas; for (const [f, p, a] of vag) b += Math.sin(x * f * (512 / W) + p) * a * (H / 256) * 1.6; kantlinje[x] = b; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (z[i]! < -1e3) continue; yta[i] = Math.min(1, Math.max(0, (y - kantlinje[x]!) / (H * 0.07))); djup[i] = z[i]! - mi; }
  const mjuk = sudda(yta, W, H, Math.round(H * 0.045)), kant = sudda(yta, W, H, 1, 2), dj = sudda(djup, W, H, Math.round(H * 0.05), 2), ma = sudda(yta, W, H, Math.round(H * 0.05), 2), fin = sudda(djup, W, H, Math.round(H * 0.012), 2), sr = Math.max(1, Math.round(H / 170)), sx = sudda(nx, W, H, sr, 2), sy = sudda(ny, W, H, sr, 2), k = H * 0.34;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (mjuk[i]! < 0.002) { const o = off + (y * stride + x) * 4; ut[o] = ut[o + 1] = 128; ut[o + 2] = 200; continue; } const X0 = Math.max(0, x - 1), X1 = Math.min(W - 1, x + 1), Y0 = Math.max(0, y - 1), Y1 = Math.min(H - 1, y + 1), gx = (mjuk[y * W + X0]! - mjuk[y * W + X1]!) * 0.5 * k, g0 = (mjuk[Y0 * W + x]! - mjuk[Y1 * W + x]!) * 0.5 * k, gy = g0 < 0 ? g0 * 0.4 : g0, gl = Math.sqrt(gx * gx + gy * gy + 1);
    const inne = Math.min(1, kant[i]! * 1.5), a = gx / gl + sx[i]! * 0.78 * inne, b = gy / gl + sy[i]! * 0.78 * inne, l = Math.max(1, Math.sqrt(a * a + b * b) / 0.97), veck = yta[i]! > 0.02 ? Math.min(1, Math.max(0, 0.78 - (dj[i]! / Math.max(ma[i]!, 0.05) - fin[i]! / Math.max(kant[i]!, 0.3)) / (H * 0.16))) : 0.8;
    const o = off + (y * stride + x) * 4; ut[o] = Math.round((a / l * 0.5 + 0.5) * 255); ut[o + 1] = Math.round((b / l * 0.5 + 0.5) * 255); ut[o + 2] = Math.round(veck * 255); ut[o + 3] = Math.round(Math.min(1, Math.max(0, kant[i]! * 1.25 - 0.12)) * 255);
  }
}

function karta(W: number): THREE.DataTexture {
  const H = W / 2, S = W * COLS, D = new Uint8Array(S * H * ROWS * 4), r = new Rng(4711); const FORM = [[0.82, 0.62], [0.7, 0.74], [0.86, 0.4], [0.6, 0.6], [0.84, 0.52], [0.52, 0.42], [0.88, 0.3], [0.76, 0.68]];
  FORM.forEach(([b, h], i) => moln(r, W, H, b!, h!, D, S, ((i >> 2) * H * S + (i & 3) * W) * 4));
  const t = new THREE.DataTexture(D, S, H * ROWS, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}

/** Molnen står i ringar runt staden med platt undersida på samma höjd. De längst bort ritas först. */
export function cloudMesh(storlek = 384): THREE.Mesh {
  const r = new Rng(88), n = 46, L = Array.from({ length: n }, (_, i) => { const f = (i + 0.5) / n, R = 560 + 3100 * Math.pow(f, 1.25); return { a: (i * 2.39996 + r.range(-0.25, 0.25)) % (Math.PI * 2), R, y: 235 + r.range(-22, 40) + R * 0.012, k: r.int(0, 7), w: (r.range(270, 470) * (1 + R / 2600)), f: r.chance(0.5) ? 1 : -1, s: r.next() }; }).sort((a, b) => b.R - a.R);
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4); L.forEach((c, i) => { A.set([c.a, c.R, c.y, c.k], i * 4); B.set([c.w, c.w * r.range(0.44, 0.56), c.f, c.s], i * 4); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({ uniforms: { ...(G as Uniforms), uMap: { value: karta(storlek) } }, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec4 aA,aB; uniform float uTime,uMoln,uRain; varying vec2 vU; varying vec3 vR,vF,vP; varying vec4 vK;
      void main(){ float a=aA.x+uTime*.00075*(1.+.25*aB.w); vec3 c=vec3(sin(a)*aA.y,aA.z,cos(a)*aA.y), f=vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z); f=normalize(f); vec3 h=vec3(f.z,0.,-f.x);
        vec3 p=c+h*position.x*aB.x+vec3(0.,(position.y-${BAS.toFixed(2)})*aB.y,0.); vP=p; vR=h*aB.z; vF=f; float k=floor(aA.w+.5); vU=vec2(position.x*aB.z+.5,position.y); vK=vec4(mod(k,4.),floor(k/4.),smoothstep(900.,3700.,aA.y),smoothstep(aB.w-.06,aB.w+.01,.40+uMoln*.75)*(1.-.25*uRain));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_Position.z=gl_Position.w*.99998; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_LIGHT}
      uniform sampler2D uMap; varying vec2 vU; varying vec3 vR,vF,vP; varying vec4 vK;
      void main(){
        vec2 u=vU+(texture(uNoise,vU*vec2(1.3,.7)+vK.xy*.37+uTime*.0006).rg-.5)*vec2(.010,.018); u=clamp(u,.004,.996); vec2 q=(u+vK.xy)/vec2(${COLS}.,${ROWS}.); vec4 t=texture(uMap,q); float a=t.a*vK.w; if(a<.004) discard; a=mix(a,t.a*(.85+.15*vK.w),uRain);
        vec3 d=normalize(vP-cameraPosition); a*=smoothstep(.006,.05,d.y); vec2 m=t.rg*2.-1.; vec3 N=vR*m.x+vec3(0.,1.,0.)*m.y+vF*sqrt(max(.04,1.-dot(m,m)));
        float upp=smoothstep(.12,.62,u.y), l=smoothstep(-.42,.80,dot(N,uSunDir)); l=mix(l,smoothstep(.30,.66,l),.5)*mix(.42,1.,upp)*mix(.35,1.,smoothstep(.25,.85,t.b))*(1.-.75*uRain);
        float s=max(dot(d,uSunDir),0.), tunn=1.-textureLod(uMap,q,4.).a; a=mix(a,1.-pow(1.-a,5.),smoothstep(.997,.9992,s)); vec3 sky=skyCol(vec3(d.x,max(d.y,.02),d.z));
        vec3 lj=uSunCol*.335+uSky*.62, mo=(uSky*.60+uHor*.34+uFogCol*.12)*mix(.66,1.12,t.b)*mix(.78,1.12,sat(N.y*.55+.5))*mix(.88,1.05,upp); vec3 c=mix(mo,lj,l);
        c+=uFogSun*uFog.w*(pow(s,5.)*.22+pow(s,14.)*tunn*tunn*2.2); c+=vec3(.42,.17,.25)*uNight*(1.-upp)*.11*(1.-vK.z*.5); c*=1.-.34*uRain;
        c=mix(c,sky,vK.z*.62+.06); gl_FragColor=vec4(max(c,0.),a);
      }` });
  const me = new THREE.Mesh(g, mat); me.frustumCulled = false; me.renderOrder = -100; return me;
}
