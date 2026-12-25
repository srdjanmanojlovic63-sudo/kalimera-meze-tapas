/** Träd, buskar, sten, gräs. Lövverk byggs av kort med mjuka normaler så att kronorna ljussätts som fluffiga volymer. */
import * as THREE from 'three';
import { Geo, mixc } from './geo.ts';
import { Rng } from '../../shared/rng.ts';
import { lerp } from '../../shared/math.ts';

/** Lövatlas 2×2: 0 lövkluster, 1 barrkvist, 2 grästuva, 3 bark (solid). r = ljushet, g = ao, a = mask */
export function leafTexture(): THREE.CanvasTexture {
  const S = 1024, H = S / 2, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!; const r = new Rng(77);
  const leaf = (x: number, y: number, a: number, l: number, w: number, v: number) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `rgb(${v},${Math.min(255, v + 30)},128)`; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w, -l * 0.45, 0, -l); c.quadraticCurveTo(-w, -l * 0.45, 0, 0); c.fill(); c.strokeStyle = `rgba(${Math.min(255, v + 45)},${v},128,.8)`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l * 0.92); c.stroke(); c.restore(); };
  // 0: löv
  for (let i = 0; i < 170; i++) { const q = Math.sqrt(r.next()) * H * 0.4, a = r.range(0, 6.283), x = H / 2 + Math.cos(a) * q, y = H / 2 + Math.sin(a) * q; leaf(x, y, a + Math.PI / 2 + r.range(-0.9, 0.9), r.range(34, 62), r.range(13, 22), Math.round(70 + (i / 170) * 120 + r.range(-20, 20))); }
  // 1: barr – en kvist som pekar nedåt/utåt
  c.save(); c.translate(H, 0); for (let k = 0; k < 7; k++) { const bx = H / 2, by = 30 + k * 62, L = (1 - k / 9) * H * 0.44; for (const s of [-1, 1]) for (let t = 0; t < 1; t += 0.028) { const x = bx + s * t * L, y = by + t * t * 40 + t * 26; const l = r.range(24, 42) * (1 - t * 0.45); for (const d of [-1, 1]) { c.strokeStyle = `rgb(${Math.round(70 + t * 90 + r.range(-20, 25))},${Math.round(120 + t * 100)},128)`; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * l * 0.5, y + d * l * 0.62 + 5); c.stroke(); } } } c.strokeStyle = 'rgb(60,100,128)'; c.lineWidth = 7; c.beginPath(); c.moveTo(H / 2, 0); c.lineTo(H / 2, H * 0.94); c.stroke(); c.restore();
  // 2: gräs
  c.save(); c.translate(0, H); for (let i = 0; i < 74; i++) { const u = r.range(-1, 1), x = H * (0.5 + u * 0.30), l = H * lerp(0.92, 0.36, Math.abs(u) ** 1.7) * r.range(0.66, 1), b = u * l * 0.34 + r.range(-0.2, 0.2) * l * 0.5; /* solfjäder: högst i mitten, spretar utåt */ const g = c.createLinearGradient(0, H, 0, H - l); g.addColorStop(0, 'rgb(50,40,128)'); g.addColorStop(1, `rgb(${Math.round(r.range(150, 225))},255,128)`); c.fillStyle = g; c.beginPath(); c.moveTo(x - 7, H); c.quadraticCurveTo(x - 4, H - l * 0.5, x + b, H - l); c.quadraticCurveTo(x + 5, H - l * 0.5, x + 7, H); c.fill(); } c.restore();
  // 3: solid
  c.fillStyle = 'rgb(128,200,128)'; c.fillRect(H, H, H, H);
  // Blöd ut färgen under alfakanten så att mipnivåerna inte får mörka halos
  const im = c.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]! < 8) { d[i] = 120; d[i + 1] = 160; d[i + 2] = 128; } c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const TILE_UV: [number, number][] = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]];

export class Leaf {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  /** Kort med egen normalriktning. Alfa i färgen: 0 = löv, 0,3 = liten växt, 1 = bark. */
  card(cx: number, cy: number, cz: number, ax: THREE.Vector3, ay: THREE.Vector3, tile: number, n: (x: number, y: number, z: number) => THREE.Vector3, c: number, k = 1, a = 0) {
    const b = this.pos.length / 3, [u0, v0] = TILE_UV[tile]!; const C = [((c >> 16) & 255) * k, ((c >> 8) & 255) * k, (c & 255) * k];
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const x = cx + ax.x * s + ay.x * t, y = cy + ax.y * s + ay.y * t, z = cz + ax.z * s + ay.z * t; const N = n(x, y, z); this.pos.push(x, y, z); this.nor.push(N.x, N.y, N.z); this.uv.push(u0 + (s * 0.5 + 0.5) * 0.496 + 0.002, v0 + (t * 0.5 + 0.5) * 0.496 + 0.002); this.col.push(Math.min(255, C[0]!), Math.min(255, C[1]!), Math.min(255, C[2]!), a); }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  /** Bark. Med c1 går färgen från c vid marken till c1 vid höjden y1. */
  bark(g: Geo, c0: number, c1 = c0, y1 = 1) { const b = this.pos.length / 3; for (let i = 0; i < g.n; i++) { this.pos.push(g.pos[i * 3]!, g.pos[i * 3 + 1]!, g.pos[i * 3 + 2]!); this.nor.push(g.nor[i * 4]! / 127, g.nor[i * 4 + 1]! / 127, g.nor[i * 4 + 2]! / 127); this.uv.push(0.75, 0.25); const y = g.pos[i * 3 + 1]! / y1, c = c1 === c0 ? c0 : mixc(c0, c1, Math.min(1, Math.max(0, y * 1.5 - 0.35))); this.col.push((c >> 16) & 255, (c >> 8) & 255, c & 255, 255); } for (const i of g.idx) this.idx.push(b + i); }
  build(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.col.map(Math.round)), 4, true)); g.setIndex(this.idx); g.computeBoundingSphere(); return g; }
}

function blob(L: Leaf, r: Rng, cx: number, cy: number, cz: number, R: number, n: number, size: number, cols: number[], center: THREE.Vector3) {
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(r.gauss(), r.gauss(), r.gauss()).normalize(), q = R * (0.62 + 0.38 * Math.sqrt(r.next())); const p = new THREE.Vector3(cx + d.x * q, cy + d.y * q * 0.82, cz + d.z * q);
    const s = size * r.range(0.8, 1.25); let up = new THREE.Vector3(r.gauss(), r.gauss(), r.gauss()).normalize(); const f = d.clone().add(new THREE.Vector3(r.gauss(), r.gauss(), r.gauss()).multiplyScalar(0.55)).normalize(); const ax = new THREE.Vector3().crossVectors(up, f).normalize(); up = new THREE.Vector3().crossVectors(f, ax);
    const dark = 0.62 + 0.38 * Math.min(1, Math.max(0, (d.y + 0.7) / 1.4)) ;
    L.card(p.x, p.y, p.z, ax.multiplyScalar(s), up.multiplyScalar(s), 0, (x, y, z) => new THREE.Vector3(x - cx, (y - cy) * 1.1 + R * 0.25, z - cz).normalize().lerp(new THREE.Vector3(x - center.x, y - center.y + 0.5, z - center.z).normalize(), 0.5).normalize(), r.pick(cols), dark);
  }
}

/** k: 0 gran, 1 tall, 2 björk, 3 stadslind. lod: 0 nära, 1 långt bort. */
export function treeGeometry(k: number, variant: number, lod: number): THREE.BufferGeometry {
  const r = new Rng(k * 100 + variant * 7 + 3), L = new Leaf(), g = new Geo(); const seg = lod ? 5 : 8;
  if (k === 0) {
    const H = r.range(9.5, 12.5); g.cyl(0.24, 0.03, H, seg, { cap: 'none', y: -0.3 }); L.bark(g, 0x6a4a36);
    const layers = lod ? 8 : 17, per = lod ? 6 : 11;
    for (let i = 0; i < layers; i++) { const t = i / (layers - 1), y = 1 + t * (H - 1.5), R = (1 - t) ** 0.85 * 2.7 + 0.28; const n = Math.max(4, Math.round(per * (0.55 + 0.45 * (1 - t)))); for (let j = 0; j < n; j++) { const a = (j / n) * 6.283 + i * 1.3 + r.range(-0.2, 0.2), dr = -0.34 - 0.22 * (1 - t) + r.range(-0.08, 0.08); const out = new THREE.Vector3(Math.sin(a) * Math.cos(dr), Math.sin(dr), Math.cos(a) * Math.cos(dr)); const side = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)); const l = R * r.range(0.88, 1.15), w = l * (lod ? 0.95 : 0.85); L.card(out.x * l * 0.5, y + out.y * l * 0.5, out.z * l * 0.5, side.clone().multiplyScalar(w * 0.62), out.clone().multiplyScalar(-l * 0.52), 1, (x, yy, z) => new THREE.Vector3(x * 1.3, (yy - y) * 0.6 + R * 0.62, z * 1.3).normalize(), r.pick([0x3f6148, 0x375a46, 0x486a4a, 0x315344]), 0.72 + 0.4 * t); } }
  } else if (k === 1) {
    const H = r.range(10, 13); const P: number[][] = []; const bx = r.range(-0.5, 0.5), bz = r.range(-0.5, 0.5); for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([bx * t * t, -0.3 + t * H, bz * t * t]); } g.tube(P, 0.26, seg, false, 0.08); const lo = new Geo(); for (let i = 0; i < 5; i++) { const y = H * r.range(0.55, 0.92), a = r.range(0, 6.28), l = r.range(0.9, 1.9); lo.tube([[bx * (y / H) ** 2, y, bz * (y / H) ** 2], [bx + Math.sin(a) * l, y + l * 0.35, bz + Math.cos(a) * l]], 0.06, 4, false, 0.02); } L.bark(g, 0x64544a, 0xb07148, H * 0.72); L.bark(lo, 0xb07448);
    const c = new THREE.Vector3(bx, H * 0.86, bz); const nb = lod ? 5 : 9; for (let i = 0; i < nb; i++) { const a = (i / nb) * 6.283 * 1.6, q = i === 0 ? 0 : r.range(0.8, 1.9); blob(L, r, bx + Math.sin(a) * q, H * r.range(0.72, 1.02), bz + Math.cos(a) * q, r.range(0.75, 1.15), lod ? 7 : 15, lod ? 0.75 : 0.5, [0x4d7048, 0x426545, 0x587850], c); }
  } else if (k === 2) {
    const H = r.range(8, 10.5); const P: number[][] = []; const bx = r.range(-0.6, 0.6), bz = r.range(-0.6, 0.6); for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([bx * t * t, -0.3 + t * H * 0.94, bz * t * t]); } g.tube(P, 0.17, seg, false, 0.03); L.bark(g, 0xe6e0d4); if (!lod) { const m = new Geo(); for (let i = 0; i < 11; i++) { const y = r.range(0.3, H * 0.6), a = r.range(0, 6.28); m.push().t(bx * (y / H) ** 2, y, bz * (y / H) ** 2).ry(a).box(0.12, 0.05, 0.02, 0, { z: 0.168 - (0.13 * y) / H }).pop(); } L.bark(m, 0x2c2826); }
    const c = new THREE.Vector3(bx * 0.6, H * 0.66, bz * 0.6); const nb = lod ? 6 : 12; for (let i = 0; i < nb; i++) { const t = r.range(0.36, 1), a = i * 2.4, q = (1 - Math.abs(t - 0.55) * 1.4) * r.range(0.5, 1.5); blob(L, r, bx * t * t + Math.sin(a) * q, H * t, bz * t * t + Math.cos(a) * q, r.range(0.7, 1.15), lod ? 7 : 14, lod ? 0.72 : 0.46, [0x879e4c, 0x788f48, 0x97a552, 0x6d8642], c); }
  } else {
    const H = 6.4; g.tube([[0, -0.2, 0], [0.04, 1.2, 0], [0, 2.4, 0.05], [0.05, 4.4, 0]], 0.19, seg, false, 0.09); for (const [a, l] of [[0.4, 1.4], [2.5, 1.3], [4.4, 1.5]] as const) g.tube([[0, 2.2, 0], [Math.sin(a) * l * 0.6, 3.1, Math.cos(a) * l * 0.6], [Math.sin(a) * l, 4, Math.cos(a) * l]], 0.1, 5, false, 0.04); L.bark(g, 0x6d5646);
    const c = new THREE.Vector3(0, 4.3, 0); const pts: [number, number, number, number][] = [[0, 5.3, 0, 1.4], [1.15, 4.4, 0.2, 1.25], [-1.05, 4.5, 0.5, 1.2], [0.2, 4.3, 1.2, 1.25], [-0.2, 4.2, -1.2, 1.25], [0.9, 3.5, -0.8, 0.95], [-0.9, 3.5, -0.5, 0.95], [0.1, 6.2, 0.2, 1]]; for (const [x, y, z, R] of pts) blob(L, r, x, y, z, R, lod ? 9 : 22, lod ? 0.8 : 0.5, variant % 3 === 2 ? [0xc88a3a, 0xd89a44, 0xb8742f] : [0x668a48, 0x5a7e43, 0x749650], c); void H;
  }
  return L.build();
}

export function bushGeometry(v: number): THREE.BufferGeometry { const r = new Rng(900 + v), L = new Leaf(); const c = new THREE.Vector3(0, 0.3, 0); for (let i = 0; i < 4; i++) { const a = i * 1.7; blob(L, r, Math.sin(a) * 0.35 * (i ? 1 : 0), 0.42 + r.range(-0.08, 0.18), Math.cos(a) * 0.35 * (i ? 1 : 0), 0.46, 13, 0.34, [0x5a7e42, 0x4d703e, 0x6a8a4a], c); } return L.build(); }

/** Ängsblommor. 0 prästkrage/blåklint (kronblad runt en mitt), 1 lupin (spira). Alfa: 1 kronblad (egen färg), 0,2 stjälk (markens färg). */
export function flowerGeometry(v: number): THREE.BufferGeometry {
  const r = new Rng(640 + v), L = new Leaf(); const V = (x: number, y: number, z: number, c: number, a: number, nx = 0, ny = 1, nz = 0) => { L.pos.push(x, y, z); L.nor.push(nx, ny, nz); L.uv.push(0.75, 0.25); L.col.push((c >> 16) & 255, (c >> 8) & 255, c & 255, a); return L.pos.length / 3 - 1; };
  const stem = (x: number, z: number, h: number, bx: number, bz: number) => { for (const [dx, dz] of [[0.006, 0], [0, 0.006]] as const) { const a = V(x - dx, 0, z - dz, 0x88a060, 51), b = V(x + dx, 0, z + dz, 0x88a060, 51), c = V(x + bx, h, z + bz, 0x88a060, 51); L.idx.push(a, b, c); } };
  for (let i = 0; i < (v ? 3 : 6); i++) {
    const x = r.range(-0.36, 0.36), z = r.range(-0.36, 0.36), h = v ? r.range(0.42, 0.66) : r.range(0.24, 0.46), bx = r.range(-0.06, 0.06), bz = r.range(-0.06, 0.06); stem(x, z, h, bx, bz); const cx = x + bx, cz = z + bz;
    if (v) for (let k = 0; k < 7; k++) { const t = k / 6, y = h * (0.52 + 0.5 * t), R = 0.062 * (1 - t * 0.78); for (let j = 0; j < 4; j++) { const a = (j / 4) * 6.283 + k * 0.8, px = lerp(x, cx, y / h), pz = lerp(z, cz, y / h), s = Math.sin(a), c = Math.cos(a); const A = V(px + s * R, y + 0.012, pz + c * R, 0xffffff, 255, s * 0.6, 0.6, c * 0.6), B = V(px + c * R * 0.45, y + 0.030, pz - s * R * 0.45, 0xe4dcee, 255, s * 0.6, 0.7, c * 0.6), C = V(px - c * R * 0.45, y - 0.018, pz + s * R * 0.45, 0xc4b4d4, 255, s * 0.6, 0.4, c * 0.6); L.idx.push(A, B, C); } }
    else { const R = r.range(0.042, 0.058), tx = r.range(-0.35, 0.35), tz = r.range(-0.35, 0.35), n = 7; const at = (q: number, a: number, up: number): [number, number, number] => { const X = Math.sin(a) * q, Z = Math.cos(a) * q; return [cx + X, h + up - X * tx - Z * tz, cz + Z]; }; for (let j = 0; j < n; j++) { const a = (j / n) * 6.283, w = 0.36; const p0 = V(...at(R * 0.2, a, 0.004), 0xd8d8d8, 255), p1 = V(...at(R, a - w, 0.010), 0xffffff, 255), p2 = V(...at(R * 1.12, a, 0.004), 0xffffff, 255), p3 = V(...at(R, a + w, 0.010), 0xffffff, 255); L.idx.push(p0, p1, p2, p0, p2, p3); } const m = V(...at(0, 0, 0.020), 0xffc93a, 200); const ring: number[] = []; for (let j = 0; j < 6; j++) ring.push(V(...at(R * 0.34, (j / 6) * 6.283, 0.010), 0xf0a020, 200)); for (let j = 0; j < 6; j++) L.idx.push(m, ring[j]!, ring[(j + 1) % 6]!); }
  }
  return L.build();
}

export function grassGeometry(v: number): THREE.BufferGeometry { const r = new Rng(500 + v), L = new Leaf(); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + r.range(-0.2, 0.2), w = r.range(0.34, 0.5), h = r.range(0.2, 0.34); L.card(r.range(-0.2, 0.2), h - 0.02, r.range(-0.2, 0.2), new THREE.Vector3(Math.cos(a) * w, 0, Math.sin(a) * w), new THREE.Vector3(r.range(-0.05, 0.05), h, r.range(-0.05, 0.05)), 2, () => new THREE.Vector3(0, 1, 0), r.pick([0x6b8049, 0x607844, 0x78864f]), 1); } return L.build(); }

/** Facetterad sten/malm. */
export function rockGeometry(metal: boolean, v: number): THREE.BufferGeometry {
  const r = new Rng(300 + v), ico = new THREE.IcosahedronGeometry(1, 2); const p = ico.getAttribute('position'); const g = new Geo(); const seen = new Map<string, number>(); const cut: THREE.Vector3[] = []; for (let i = 0; i < 9; i++) cut.push(new THREE.Vector3(r.gauss(), r.gauss() * 0.7, r.gauss()).normalize()); const off = cut.map(() => r.range(0.72, 0.96));
  for (let i = 0; i < p.count; i++) { const q = new THREE.Vector3().fromBufferAttribute(p, i); const key = q.toArray().map((x) => x.toFixed(3)).join(); let s = seen.get(key); if (s === undefined) { s = r.range(0.96, 1.05); seen.set(key, s); } q.multiplyScalar(s); cut.forEach((n, k) => { const d = q.dot(n); if (d > off[k]!) q.addScaledVector(n, off[k]! - d); }); q.set(q.x * 1.25, Math.max(-0.35, q.y * 0.95 + 0.28), q.z * 1.05); p.setXYZ(i, q.x, q.y, q.z); }
  g.m({ c: 0xa19c94, l: 'rock', r: 0.9 }); for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)], b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], c = [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)]; const up = (b[2]! - a[2]!) * (c[0]! - a[0]!) - (b[0]! - a[0]!) * (c[2]! - a[2]!); g.m({ c: up > 0.012 && !metal && r.chance(0.8) ? 0x7f8c62 : metal ? 0x8c8078 : 0xa19c94, l: 'rock', r: 0.9 }); g.triP(a, b, c); }
  if (metal) for (let i = 0; i < 9; i++) { const d = new THREE.Vector3(r.gauss(), Math.abs(r.gauss()) * 0.7, r.gauss()).normalize(); g.m({ c: r.pick([0xe08a4a, 0xf0a860, 0xc8d0d4]), l: 'metal', m: true, r: 0.25, e: 0.08 }); g.push().t(d.x * 1.02, d.y * 0.86 + 0.26, d.z * 0.9).ry(r.range(0, 6)).rx(r.range(0, 3)); g.box(r.range(0.16, 0.3), r.range(0.12, 0.22), r.range(0.14, 0.24), 0.04, { c: true }); g.pop(); }
  return g.groundAO(-0.2, 0.7, 0.5).build();
}
