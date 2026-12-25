/** Träd, buskar, sten, gräs. Lövverk byggs av kort med mjuka normaler så att kronorna ljussätts som fluffiga volymer. */
import * as THREE from 'three';
import { Geo, shade } from './geo.ts';
import { Rng } from '../../shared/rng.ts';
import { lerp } from '../../shared/math.ts';

/** Lövatlas 4×2 (rutor om 512): 0 lövkluster, 1 grangren, 2 grästuva, 3 bark (solid), 4 tallbarr, 5 hängande björkkvistar, 6 lind (tät), 7 ormbunke. Grenar har fästet överst i rutan. r = ljushet, g = ao, a = mask */
export function leafTexture(): THREE.CanvasTexture {
  const H = 512, cv = document.createElement('canvas'); cv.width = H * 4; cv.height = H * 2; const c = cv.getContext('2d')!; const r = new Rng(77);
  const rgb = (v: number, g: number) => `rgb(${Math.round(Math.max(20, Math.min(255, v)))},${Math.round(Math.max(20, Math.min(255, g)))},128)`;
  const rita = (i: number, f: () => void) => { c.save(); c.beginPath(); c.rect((i % 4) * H, i < 4 ? 0 : H, H, H); c.clip(); c.translate((i % 4) * H, i < 4 ? 0 : H); c.lineCap = 'round'; f(); c.restore(); };
  const strek = (x0: number, y0: number, x1: number, y1: number, w: number, v: number, g: number) => { c.strokeStyle = rgb(v, g); c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  /** Ett blad från fästet (x,y) åt vinkeln a (0 = uppåt). b = var bladet är bredast, 0,3 = lind, 0,45 = vanligt */
  const leaf = (x: number, y: number, a: number, l: number, w: number, v: number, b = 0.45) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = rgb(v, v + 30); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(w * (1.5 - b), -l * b * 0.3, w, -l * (b + 0.25), 0, -l); c.bezierCurveTo(-w, -l * (b + 0.25), -w * (1.5 - b), -l * b * 0.3, 0, 0); c.fill(); c.fillStyle = rgb(v - 22, v + 12); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w * (1.5 - b), -l * b * 0.3, -w, -l * (b + 0.25), 0, -l); c.closePath(); c.fill(); c.strokeStyle = rgb(v + 40, v + 20); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l * 0.9); c.stroke(); c.restore(); };
  /** Lövklunga av många små tofsar. Varje tofs är ljus i mitten och mörk i kanten, så att formen syns även på håll. Konturen är ojämn. */
  const klunga = (n: number, per: number, R0: number, bl: [number, number], bb: [number, number], b: number) => {
    const f1 = r.range(0, 6.283), f2 = r.range(0, 6.283), rand = (a: number) => 1 + 0.13 * Math.sin(a * 3 + f1) + 0.10 * Math.sin(a * 5 + f2), T: { x: number; y: number; v: number; q: number }[] = [];
    for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + r.range(-0.2, 0.2); T.push({ x: Math.cos(a) * q * R0 * rand(a), y: Math.sin(a) * q * R0 * rand(a), v: r.range(-22, 22), q }); }
    T.sort((p, q) => q.q - p.q + r.range(-0.35, 0.35)); for (const t of T) strek(H / 2, H / 2, H / 2 + t.x, H / 2 + t.y, 5, 48, 80);
    for (const t of T) for (let i = 0; i < per; i++) { const u = 1 - i / per, d = Math.sqrt(u) * 50, a = i * 2.39996 + t.q * 9; leaf(H / 2 + t.x + Math.cos(a) * d, H / 2 + t.y + Math.sin(a) * d, a + Math.PI / 2 + r.range(-0.7, 0.7), r.range(bl[0], bl[1]) * (0.7 + 0.3 * u), r.range(bb[0], bb[1]) * (0.7 + 0.3 * u), 58 + (1 - u) * 122 + t.v + r.range(-14, 16), b); }
  };
  rita(0, () => klunga(17, 22, 158, [28, 44], [8, 12], 0.42));
  // Grangren uppifrån: sidokvistar med barr, tätast vid fästet, ljusa skott längst ut
  rita(1, () => {
    const W = [[0, 0.10], [0.05, 0.34], [0.15, 0.84], [0.30, 1], [0.48, 0.80], [0.68, 0.47], [0.86, 0.2], [1, 0.05]] as const, wd = (t: number) => { for (let i = 1; i < W.length; i++) if (t <= W[i]![0]) return lerp(W[i - 1]![1], W[i]![1], (t - W[i - 1]![0]) / (W[i]![0] - W[i - 1]![0])) * 236; return 8; };
    const kv: { x: number; y: number; a: number; l: number; t: number }[] = []; for (let i = 0; i < 25; i++) for (const s of [-1, 1]) { const t = (i + (s > 0 ? 0.5 : 0) + r.range(-0.15, 0.15)) / 25, a = lerp(0.42, 0.92, t) + r.range(-0.07, 0.07); kv.push({ x: H / 2, y: 8 + t * 486, a: s * (Math.PI / 2 - a), l: Math.min(250, (wd(Math.max(0, t)) / Math.cos(a)) * r.range(0.86, 1.06)), t }); }
    const barr = (x: number, y: number, a: number, l: number, v0: number, v1: number, n: number) => { for (let i = 0; i <= n; i++) { const q = i / n, px = x + Math.sin(a) * l * q, py = y + Math.cos(a) * l * q, m = lerp(17, 10, q); for (const d of [-1, 1]) { const b = a + d * lerp(0.95, 0.5, q) + r.range(-0.12, 0.12), v = lerp(v0, v1, q) + r.range(-18, 18); strek(px, py, px + Math.sin(b) * m, py + Math.cos(b) * m, 3.3, v, 90 + q * 130); } } };
    for (const k of kv) { c.strokeStyle = rgb(56, 70); c.lineWidth = 17; c.beginPath(); c.moveTo(k.x, k.y); c.lineTo(k.x + Math.sin(k.a) * k.l * 0.84, k.y + Math.cos(k.a) * k.l * 0.84); c.stroke(); }
    strek(H / 2, 0, H / 2, 480, 13, 52, 70);
    for (const k of kv) { for (const q of [0.4, 0.66]) if (k.l > 90) barr(k.x + Math.sin(k.a) * k.l * q, k.y + Math.cos(k.a) * k.l * q, k.a - Math.sign(k.a) * 0.55, k.l * 0.24, 84, 150, 5); barr(k.x, k.y, k.a, k.l, 72, 192, Math.max(4, Math.round(k.l / 8.5))); }
    barr(H / 2, 300, 0, 200, 110, 200, 22);
  });
  rita(2, () => { for (let i = 0; i < 74; i++) { const u = r.range(-1, 1), x = H * (0.5 + u * 0.30), l = H * lerp(0.92, 0.36, Math.abs(u) ** 1.7) * r.range(0.66, 1), b = u * l * 0.34 + r.range(-0.2, 0.2) * l * 0.5; /* solfjäder: högst i mitten, spretar utåt */ const g = c.createLinearGradient(0, H, 0, H - l); g.addColorStop(0, 'rgb(50,40,128)'); g.addColorStop(1, `rgb(${Math.round(r.range(150, 225))},255,128)`); c.fillStyle = g; c.beginPath(); c.moveTo(x - 7, H); c.quadraticCurveTo(x - 4, H - l * 0.5, x + b, H - l); c.quadraticCurveTo(x + 5, H - l * 0.5, x + 7, H); c.fill(); } });
  c.fillStyle = 'rgb(128,200,128)'; c.fillRect(H * 3, 0, H, H);
  // Strånas färg: mörk rot nertill, ljus topp. Från vänster till höger allt ljusare toppar.
  for (let i = 0; i < 100; i++) { const g = c.createLinearGradient(0, H - 6, 0, 6); g.addColorStop(0, 'rgb(50,40,128)'); g.addColorStop(1, `rgb(${Math.round(135 + i * 1.05)},255,128)`); c.fillStyle = g; c.fillRect(H * 3 + 400 + i, 0, 1.5, H); }
  // Tallbarr: långa barr i solfjädrar från kvistspetsarna
  rita(4, () => {
    // Årsskott med långa barr åt alla håll. De bakre är mörka, de främre ljusa.
    const skott = (x: number, y: number, a: number, l: number, v: number) => { const n = Math.round(l / 2.6); for (let i = 0; i < n; i++) { const q = r.next(), px = x + Math.cos(a) * l * q, py = y + Math.sin(a) * l * q, s = r.next() < 0.5 ? 1 : -1, b = a + s * lerp(1.25, 0.25, q ** 1.5) * r.range(0.75, 1.2), m = r.range(44, 72); strek(px, py, px + Math.cos(b) * m, py + Math.sin(b) * m, 3.4, v + q * 46 + r.range(-26, 30), 90 + q * 130); } strek(x, y, x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.7, 6, 80, 90); };
    c.fillStyle = rgb(46, 60); c.beginPath(); c.arc(H / 2, H / 2, 74, 0, 7); c.fill();
    for (const [n, l0, l1, v, o] of [[11, 120, 176, 52, 0.2], [9, 84, 140, 84, 0.55], [6, 40, 92, 116, 0]] as const) for (let i = 0; i < n; i++) { const a = o + (i / n) * 6.283 + r.range(-0.24, 0.24); skott(H / 2 + Math.cos(a) * 16, H / 2 + Math.sin(a) * 16, a, r.range(l0, l1), v); }
  });
  // Björk: tunna kvistar som hänger rakt ner, små spetsiga blad
  rita(5, () => {
    // En båge ut från mitten upptill, därifrån hänger kvistar av olika längd. Tätast och längst i mitten.
    const Bl: [number, number, number, number, number, number][] = []; for (let i = 0; i < 15; i++) { const u = (i - 7) / 7, x0 = H / 2 + u * 168 + r.range(-10, 10), y0 = 14 + u * u * 96 + r.range(0, 26), l = (H * 0.86 - y0) * (0.42 + 0.58 * Math.cos(u * 1.35)) * r.range(0.72, 1.08), sw = u * 26 + r.range(-20, 20); strek(H / 2 + u * 60, 6, x0, y0, 4, 64, 90); let px = x0, py = y0; const n = Math.max(3, Math.round(l / 24)); for (let k = 1; k <= n; k++) { const t = k / n, x = x0 + sw * t * t + Math.sin(t * 6 + i) * 5, y = y0 + l * t; strek(px, py, x, y, 2.6, 70, 100); px = x; py = y; const s = k & 1 ? 1 : -1; Bl.push([x, y, Math.PI - s * r.range(0.3, 1.2), r.range(42, 60) * (1 - t * 0.2), r.range(13, 18), t]); if (t < 0.5) Bl.push([x, y - 8, Math.PI + s * r.range(0.4, 1.3), r.range(38, 54), r.range(12, 17), t * 0.5]); } Bl.push([px, py, Math.PI + r.range(-0.2, 0.2), 48, 14, 1]); }
    Bl.sort(() => r.next() - 0.5); Bl.forEach((q, i) => leaf(q[0], q[1], q[2], q[3], q[4], 58 + (i / Bl.length) * 92 + q[5] * 42 + r.range(-20, 22), 0.34));
  });
  rita(6, () => klunga(19, 20, 166, [30, 44], [12, 17], 0.28));
  // Ormbunksblad: parvisa, tandade flikar med luft emellan, mörka vid nerven och ljusast i spetsen
  rita(7, () => { const N = 18; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const t = (i + (s > 0 ? 0.35 : 0)) / N, w = 232 * Math.min(1, 0.40 + t * 3) * (1 - t) ** 0.8 + 14, y = 40 + t * 440, a = 0.10 + t * 0.62, dx = s * Math.cos(a), dy = Math.sin(a), A = Math.atan2(dx, -dy), n = Math.max(3, Math.round(w / 13)), v = r.range(-12, 12), b = 11 * (1 - t * 0.45); for (let k = 0; k < n; k++) { const q = (k + 0.4) / n, m = b * (1.25 - q * 0.75) + 4; for (const d of [-1, 1]) leaf(H / 2 + dx * w * q, y + dy * w * q, A + d * 0.82, m * 1.35, m * 0.42, 66 + q * 70 + v); } leaf(H / 2, y, A, w * 1.05, b * 0.62, 96 + v, 0.3); } strek(H / 2, 0, H / 2, 470, 8, 70, 110); });
  // Blöd ut färgen under alfakanten så att mipnivåerna inte får mörka halos
  const im = c.getImageData(0, 0, H * 4, H * 2), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]! < 8) { d[i] = 120; d[i + 1] = 160; d[i + 2] = 128; } c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
/** Rutans nedre vänstra hörn i texturen och storlek. */
const ruta = (i: number): [number, number] => [(i % 4) * 0.25, i < 4 ? 0.5 : 0]; const RW = 0.248, RH = 0.496;
/** Mitten av den hela rutan: stjälkar, kronblad och kärnor. */
const SOLID: [number, number] = [0.875, 0.75];

export class Leaf {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  /** Kort med egen normalriktning. Alfa i färgen: 0 = löv, 0,3 = liten växt, 1 = bark. */
  card(cx: number, cy: number, cz: number, ax: THREE.Vector3, ay: THREE.Vector3, tile: number, n: (x: number, y: number, z: number) => THREE.Vector3, c: number, k = 1, a = 0) {
    const b = this.pos.length / 3, [u0, v0] = ruta(tile); const C = [((c >> 16) & 255) * k, ((c >> 8) & 255) * k, (c & 255) * k];
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const x = cx + ax.x * s + ay.x * t, y = cy + ax.y * s + ay.y * t, z = cz + ax.z * s + ay.z * t; const N = n(x, y, z); this.pos.push(x, y, z); this.nor.push(N.x, N.y, N.z); this.uv.push(u0 + (s * 0.5 + 0.5) * RW + 0.001, v0 + (t * 0.5 + 0.5) * RH + 0.002); this.col.push(Math.min(255, C[0]!), Math.min(255, C[1]!), Math.min(255, C[2]!), a); }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  /** Kupat kort: mitten sticker ut längs f, så att lövklungan får djup och inte ser ut som en platt skiva. */
  kupa(x: number, y: number, z: number, ax: THREE.Vector3, ay: THREE.Vector3, f: THREE.Vector3, tile: number, n: (x: number, y: number, z: number) => THREE.Vector3, c: number, k: number, a = 0): void {
    const [u0, v0] = ruta(tile), V = (s: number, t: number, o: number, kk: number) => { const X = x + ax.x * s + ay.x * t + f.x * o, Y = y + ax.y * s + ay.y * t + f.y * o, Z = z + ax.z * s + ay.z * t + f.z * o; return this.v(X, Y, Z, n(X, Y, Z), u0 + (s * 0.5 + 0.5) * RW + 0.001, v0 + (t * 0.5 + 0.5) * RH + 0.002, c, kk, a); };
    const h = ax.length() * 0.42, m = V(0, 0, h * 0.55, k * 0.94), q = [V(-1, -1, -h, k), V(1, -1, -h, k * 1.04), V(1, 1, -h, k * 1.04), V(-1, 1, -h, k)]; for (let i = 0; i < 4; i++) this.idx.push(m, q[i]!, q[(i + 1) % 4]!);
  }
  /** Ett hörn med fri färg och uv. */
  v(x: number, y: number, z: number, n: THREE.Vector3, u: number, w: number, c: number, k: number, a: number): number { this.pos.push(x, y, z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, w); this.col.push(Math.min(255, ((c >> 16) & 255) * k), Math.min(255, ((c >> 8) & 255) * k), Math.min(255, (c & 255) * k), a); return this.pos.length / 3 - 1; }
  /** Böjd gren: rader från fästet till spetsen, varje rad är punkter tvärs över. Får hela rutan `tile`. */
  net(P: number[][][], tile: number, n: (x: number, y: number, z: number, i: number, j: number) => THREE.Vector3, c: number, k: (i: number, j: number) => number, a = 0, vs?: number[]): void {
    const [u0, v0] = ruta(tile), I: number[][] = []; P.forEach((row, i) => { const t = vs ? vs[i]! : i / (P.length - 1); I.push(row.map((p, j) => this.v(p[0]!, p[1]!, p[2]!, n(p[0]!, p[1]!, p[2]!, i, j), u0 + (j / (row.length - 1)) * RW + 0.001, v0 + (1 - t) * RH + 0.002, c, k(i, j), a))); });
    for (let i = 0; i + 1 < I.length; i++) for (let j = 0; j + 1 < I[i]!.length; j++) { const A = I[i]![j]!, B = I[i]![j + 1]!, C = I[i + 1]![j + 1]!, D = I[i + 1]![j]!; if (((P[0]!.length - 1) / 2) > j) this.idx.push(A, D, C, A, C, B); else this.idx.push(A, D, B, B, D, C); }
  }
  /** Stam eller gren: punkter [x, y, z, radie]. uv i meter (runt om och längs med), så att barken får rätt skala. a: 255 bark, 200 näver. */
  ror(P: number[][], seg: number, c: (y: number) => number, a = 255): void {
    const n = P.length, V = P.map((p) => new THREE.Vector3(p[0], p[1], p[2])), R0 = P[0]![3]!, t = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), up = new THREE.Vector3(0.13, 0, 1).normalize(), N = new THREE.Vector3(); let l = 0, prev: number[] = [];
    for (let i = 0; i < n; i++) {
      const A = V[Math.max(0, i - 1)]!, B = V[Math.min(n - 1, i + 1)]!, L = A.distanceTo(B); t.subVectors(B, A).divideScalar(L); if (Math.abs(up.dot(t)) > 0.97) up.set(1, 0, 0.1).normalize(); x.copy(up).addScaledVector(t, -up.dot(t)).normalize(); y.crossVectors(t, x); up.copy(x); if (i) l += V[i]!.distanceTo(V[i - 1]!);
      const R = P[i]![3]!, sl = (P[Math.max(0, i - 1)]![3]! - P[Math.min(n - 1, i + 1)]![3]!) / L, cc = c(V[i]!.y), row: number[] = []; for (let k = 0; k <= seg; k++) { const q = (k / seg) * 6.28318, co = Math.cos(q), s = Math.sin(q); N.set(x.x * co + y.x * s, x.y * co + y.y * s, x.z * co + y.z * s); const px = V[i]!.x + N.x * R, py = V[i]!.y + N.y * R, pz = V[i]!.z + N.z * R; N.addScaledVector(t, sl).normalize(); row.push(this.v(px, py, pz, N, (k / seg) * Math.max(1, Math.round(R0 * 6.283)), l, cc, 1, a)); }
      if (i) for (let k = 0; k < seg; k++) this.idx.push(prev[k]!, prev[k + 1]!, row[k + 1]!, prev[k]!, row[k + 1]!, row[k]!); prev = row;
    }
  }
  build(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.col.map(Math.round)), 4, true)); g.setIndex(this.idx); g.computeBoundingSphere(); return g; }
}

/** Lövklunga: kort på en boll, ljusare upptill. kupa = kupade kort (dubbelt så många trianglar, men djup på nära håll). */
export function blob(L: Leaf, r: Rng, cx: number, cy: number, cz: number, R: number, n: number, size: number, cols: number[], center: THREE.Vector3, tile = 0, kupa = false, a = 0): void {
  const V = () => new THREE.Vector3(r.gauss(), r.gauss(), r.gauss()), N = (x: number, y: number, z: number) => new THREE.Vector3(x - cx, (y - cy) * 1.1 + R * 0.25, z - cz).normalize().lerp(new THREE.Vector3(x - center.x, y - center.y + 0.5, z - center.z).normalize(), 0.5).normalize();
  for (let i = 0; i < n; i++) {
    const d = V().normalize(), q = R * (0.62 + 0.38 * Math.sqrt(r.next())), px = cx + d.x * q, py = cy + d.y * q * 0.82, pz = cz + d.z * q, s = size * r.range(0.8, 1.25), u = V().normalize(), f = d.clone().addScaledVector(V(), 0.55).normalize(), ax = new THREE.Vector3().crossVectors(u, f).normalize(), ay = new THREE.Vector3().crossVectors(f, ax);
    ax.multiplyScalar(s); ay.multiplyScalar(s); const dark = 0.62 + 0.38 * Math.min(1, Math.max(0, (d.y + 0.7) / 1.4)), c = r.pick(cols); if (kupa) L.kupa(px, py, pz, ax, ay, f, tile, N, c, dark, a); else L.card(px, py, pz, ax, ay, tile, N, c, dark, a);
  }
}

export function bushGeometry(v: number): THREE.BufferGeometry {
  const r = new Rng(900 + v), L = new Leaf(), c = new THREE.Vector3(0, 0.3, 0), cols = v ? [0x55803f, 0x4a733a, 0x659048] : [0x5d8342, 0x50763c, 0x6d924b], n0 = L.pos.length / 3;
  L.ror([[0, 0.02, 0, 0.26], [0.02, 0.3, 0, 0.32], [0, 0.54, 0.01, 0.2], [0, 0.64, 0, 0.03]], 7, () => 0x2f4d30, 77); for (let i = n0; i < L.pos.length / 3; i++) { L.uv[i * 2] = SOLID[0]; L.uv[i * 2 + 1] = SOLID[1]; }
  for (let i = 0; i < 6; i++) { const a = i * (Math.PI * 0.4) + v, q = i ? 0.38 : 0; blob(L, r, Math.sin(a) * q, i ? 0.34 + r.range(-0.06, 0.12) : 0.58, Math.cos(a) * q, i ? 0.38 : 0.42, 8, 0.26, cols, c, v ? 0 : 6, true, 77); }
  /* ett jämnt skal innanför, så att kärnan aldrig syns från någon sida */ for (let i = 0; i < 22; i++) { const h = -0.25 + 1.2 * ((i + 0.5) / 22), a = i * 2.39996 + v, w = Math.sqrt(Math.max(0, 1 - h * h)); blob(L, r, Math.sin(a) * w * 0.4, 0.32 + h * 0.34, Math.cos(a) * w * 0.4, 0.04, 1, 0.25, cols.map((q) => shade(q, 0.86)), c, v ? 0 : 6, true, 77); }
  return L.build();
}

/** Ängsblommor. 0 prästkrage/blåklint (kronblad runt en mitt), 1 lupin (spira). Alfa: 1 kronblad (egen färg), 0,2 stjälk (markens färg). */
export function flowerGeometry(v: number): THREE.BufferGeometry {
  const r = new Rng(640 + v), L = new Leaf(); const V = (x: number, y: number, z: number, c: number, a: number, nx = 0, ny = 1, nz = 0) => { L.pos.push(x, y, z); L.nor.push(nx, ny, nz); L.uv.push(...SOLID); L.col.push((c >> 16) & 255, (c >> 8) & 255, c & 255, a); return L.pos.length / 3 - 1; };
  const stem = (x: number, z: number, h: number, bx: number, bz: number) => { for (const [dx, dz] of [[0.006, 0], [0, 0.006]] as const) { const a = V(x - dx, 0, z - dz, 0x88a060, 51), b = V(x + dx, 0, z + dz, 0x88a060, 51), c = V(x + bx, h, z + bz, 0x88a060, 51); L.idx.push(a, b, c); } };
  for (let i = 0; i < (v ? 3 : 6); i++) {
    const x = r.range(-0.36, 0.36), z = r.range(-0.36, 0.36), h = v ? r.range(0.42, 0.66) : r.range(0.24, 0.46), bx = r.range(-0.06, 0.06), bz = r.range(-0.06, 0.06); stem(x, z, h, bx, bz); const cx = x + bx, cz = z + bz;
    if (v) for (let k = 0; k < 7; k++) { const t = k / 6, y = h * (0.52 + 0.5 * t), R = 0.062 * (1 - t * 0.78); for (let j = 0; j < 4; j++) { const a = (j / 4) * 6.283 + k * 0.8, px = lerp(x, cx, y / h), pz = lerp(z, cz, y / h), s = Math.sin(a), c = Math.cos(a); const A = V(px + s * R, y + 0.012, pz + c * R, 0xffffff, 255, s * 0.6, 0.6, c * 0.6), B = V(px + c * R * 0.45, y + 0.030, pz - s * R * 0.45, 0xe4dcee, 255, s * 0.6, 0.7, c * 0.6), C = V(px - c * R * 0.45, y - 0.018, pz + s * R * 0.45, 0xc4b4d4, 255, s * 0.6, 0.4, c * 0.6); L.idx.push(A, B, C); } }
    else { const R = r.range(0.042, 0.058), tx = r.range(-0.35, 0.35), tz = r.range(-0.35, 0.35), n = 7; const at = (q: number, a: number, up: number): [number, number, number] => { const X = Math.sin(a) * q, Z = Math.cos(a) * q; return [cx + X, h + up - X * tx - Z * tz, cz + Z]; }; for (let j = 0; j < n; j++) { const a = (j / n) * 6.283, w = 0.36; const p0 = V(...at(R * 0.2, a, 0.004), 0xd8d8d8, 255), p1 = V(...at(R, a - w, 0.010), 0xffffff, 255), p2 = V(...at(R * 1.12, a, 0.004), 0xffffff, 255), p3 = V(...at(R, a + w, 0.010), 0xffffff, 255); L.idx.push(p0, p1, p2, p0, p2, p3); } const m = V(...at(0, 0, 0.020), 0xffc93a, 200); const ring: number[] = []; for (let j = 0; j < 6; j++) ring.push(V(...at(R * 0.34, (j / 6) * 6.283, 0.010), 0xf0a020, 200)); for (let j = 0; j < 6; j++) L.idx.push(m, ring[j]!, ring[(j + 1) % 6]!); }
  }
  return L.build();
}

export function grassGeometry(v: number): THREE.BufferGeometry { const r = new Rng(500 + v), L = new Leaf(); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + r.range(-0.2, 0.2), w = r.range(0.34, 0.5), h = r.range(0.2, 0.34); L.card(r.range(-0.2, 0.2), h - 0.02, r.range(-0.2, 0.2), new THREE.Vector3(Math.cos(a) * w, 0, Math.sin(a) * w), new THREE.Vector3(r.range(-0.05, 0.05), h, r.range(-0.05, 0.05)), 2, () => new THREE.Vector3(0, 1, 0), r.pick([0x6b8049, 0x607844, 0x78864f]), 1); } return L.build(); }

/** Grästuva av riktiga strån, för gräset närmast kameran: böjda, smala och vridna åt olika håll. Färgen hämtas ur stråremsan i ruta 3. */
export function bladeGeometry(v: number): THREE.BufferGeometry {
  const r = new Rng(520 + v), L = new Leaf(), n = 26; for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 0.4) / n), a = i * 2.4 + r.range(-0.3, 0.3), x = Math.cos(a) * q * 0.21, z = Math.sin(a) * q * 0.21, b = a + r.range(-0.8, 0.8), ca = Math.cos(b), sa = Math.sin(b), h = lerp(0.52, 0.27, q ** 1.4) * r.range(0.74, 1.12), ut = h * lerp(0.10, 0.52, q) * r.range(0.6, 1.3), w = r.range(0.0085, 0.0145), u = 0.75 + (404 + r.range(4, 90)) / 2048, vr = r.range(-0.5, 0.5);
    const rad = (t: number, k: number) => { const X = x + ca * ut * t ** 1.9, Y = h * (t - 0.18 * t * t * (ut / h)), Z = z + sa * ut * t ** 1.9, W = w * k; return [-1, 1].map((s) => { const N = new THREE.Vector3(ca * 0.30 - sa * s * 0.34, 1, sa * 0.30 + ca * s * 0.34).normalize(); return L.v(X - sa * s * W + ca * vr * s * W, Y, Z + ca * s * W + sa * vr * s * W, N, u, 0.51 + t * 0.47, 0xffffff, 1, 0); }); };
    const A = rad(0, 1), B = rad(0.56, 0.86), T = rad(1, 0)[0]!; L.idx.push(A[0]!, A[1]!, B[1]!, A[0]!, B[1]!, B[0]!, B[0]!, B[1]!, T);
  }
  return L.build();
}

/** Ormbunke: bågböjda blad i en rosett. Alfa 77 = liten växt (fladdrar inte och tonas inte bort nära kameran). */
export function ormbunke(L: Leaf, r: Rng, x: number, y: number, z: number, s: number, n = 9): void {
  const o = r.range(0, 6), T = [0, 0.4, 0.74, 1]; for (let i = 0; i < n; i++) {
    const a = o + (i / n) * 6.283 + r.range(-0.2, 0.2), l = s * r.range(0.84, 1.14), e = r.range(0.95, 1.25), ca = Math.cos(a), sa = Math.sin(a), w = l * 0.215, vrid = r.range(-0.12, 0.12), P: number[][][] = [], up: number[] = []; let d = 0.02, h = 0.02;
    T.forEach((t, j) => { const el = e - t * t * 1.55 - t * 0.25; if (j) { const q = T[j]! - T[j - 1]!, m = e - ((t + T[j - 1]!) / 2) ** 2 * 1.55 - ((t + T[j - 1]!) / 2) * 0.25; d += Math.cos(m) * l * q; h += Math.sin(m) * l * q; } up.push(el); P.push([-1, 0, 1].map((k) => { const v = k * w, f = Math.abs(k) * w * 0.22; return [x + ca * d - sa * v, y + h + f + v * vrid, z + sa * d + ca * v]; })); });
    const c = r.pick([0x54783a, 0x5f8240, 0x4c6d3a, 0x6c8442]); L.net(P, 7, (_x, _y, _z, p, q) => new THREE.Vector3(-Math.sin(up[p]!) * ca * 0.55 - sa * (q - 1) * -0.25, 0.85, -Math.sin(up[p]!) * sa * 0.55 + ca * (q - 1) * -0.25).normalize(), c, (p) => 0.50 + 0.50 * T[p]!, 77);
  }
}
export function fernGeometry(): THREE.BufferGeometry { const r = new Rng(710), L = new Leaf(); ormbunke(L, r, 0, 0, 0, 0.8); return L.build(); }

/** Blåbärsris: låga kupor av småblad, rödaktiga i kanten, med några blå bär. */
export function risGeometry(): THREE.BufferGeometry {
  const r = new Rng(720), L = new Leaf(), m = new THREE.Vector3(0, -0.35, 0); for (let i = 0; i < 7; i++) {
    const a = i * 2.4, q = i ? 0.10 + 0.20 * Math.sqrt(i / 7) : 0, x = Math.cos(a) * q * 1.25, z = Math.sin(a) * q * 1.25, y = 0.20 - q * 0.30 + r.range(-0.02, 0.03), f = new THREE.Vector3(Math.cos(a) * q * 1.8, 1, Math.sin(a) * q * 1.8).normalize(), t = new THREE.Vector3(r.gauss(), 0, r.gauss()).normalize(), ax = new THREE.Vector3().crossVectors(t, f).normalize(), ay = new THREE.Vector3().crossVectors(f, ax), s = r.range(0.23, 0.31);
    L.kupa(x, y, z, ax.multiplyScalar(s), ay.multiplyScalar(s), f, i % 2 ? 0 : 6, (X, Y, Z) => new THREE.Vector3(X - m.x, Y - m.y, Z - m.z).normalize(), r.pick([0x44643a, 0x4e6e3c, 0x3c5c3a, 0x6a6a3c]), 0.92, 77);
  }
  for (let i = 0; i < 7; i++) { const a = i * 2.1 + 0.6, q = r.range(0.1, 0.36), x = Math.cos(a) * q, z = Math.sin(a) * q, y = 0.26 - q * 0.24, R = 0.014, c = 0x3a4a8a, up = new THREE.Vector3(0, 1, 0), v = [L.v(x, y + R, z, up, ...SOLID, c, 1.25, 77), ...[0, 1, 2, 3, 4].map((k) => L.v(x + Math.cos(k * 1.257) * R, y, z + Math.sin(k * 1.257) * R, new THREE.Vector3(Math.cos(k * 1.257), 0.4, Math.sin(k * 1.257)).normalize(), ...SOLID, c, 0.8, 77))]; for (let k = 0; k < 5; k++) L.idx.push(v[0]!, v[1 + ((k + 1) % 5)]!, v[1 + k]!); }
  return L.build();
}
