/**
 * Geometribyggare. All spelgrafik (hus, prylar, vapen, bilar) modelleras i kod med den här.
 * Varje hörn bär position, normal, uv i meter, färg (sRGB) + AO, och material (lager, glöd, råhet, flaggor).
 */
import * as THREE from 'three';

/** Texturlager i den procedurella texturarrayen. Ordningen måste matcha textures.ts. */
export const LAYERS = [
  'flat', 'plaster', 'brick', 'concrete', 'asphalt', 'paving', 'cobble', 'planks', 'grain', 'metal', 'corr', 'tiles', 'seam', 'grass', 'forest', 'dirt',
  'gravel', 'sand', 'rock', 'field', 'fabric', 'ceramic', 'checker', 'marble', 'carpet', 'bark', 'rust', 'parquet', 'paint', 'mesh', 'leather', 'rubber',
  'denim', 'knit', 'rib', 'hair', 'scale',
] as const;
export type Layer = (typeof LAYERS)[number];
export const L: Record<Layer, number> = Object.fromEntries(LAYERS.map((n, i) => [n, i])) as Record<Layer, number>;

export const FL_NIGHT = 1;   // glöden följer gatubelysningen
export const FL_FLICK = 2;   // flimrar
export const FL_WIND = 4;    // vajar i vinden
export const FL_GROUND = 8;  // mark: blir blöt och speglar
export const FL_METAL = 16;
export const FL_NOWET = 32;
export const FL_PAINT = 64;  // billack: färgen kommer från bilen
export const FL_LAMP = 128;  // billampa: råhetskanalen anger vilken (LAMP * 8)
export const LAMP = { head: 0, tail: 1, blueA: 2, blueB: 3, back: 4, sign: 5, dash: 6 } as const;

export interface MatOpt { c?: number; l?: Layer; e?: number; r?: number; f?: number; m?: boolean; uv?: number; lamp?: number }

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();

export class Geo {
  private cap = 4096;
  n = 0;
  pos = new Float32Array(this.cap * 3);
  nor = new Int8Array(this.cap * 4);
  uv = new Float32Array(this.cap * 2);
  col = new Uint8Array(this.cap * 4);
  mat = new Uint8Array(this.cap * 4);
  idx: number[] = [];
  private stack: THREE.Matrix4[] = [];
  M = new THREE.Matrix4();
  private nm = new THREE.Matrix3();
  private flip = false;

  cr = 200; cg = 200; cb = 200; ca = 255;
  lay = 0; em = 0; ro = 200; fl = 0;
  uvs = 1;

  private grow() {
    this.cap *= 2;
    const g = <T extends Float32Array | Int8Array | Uint8Array>(a: T, k: number): T => { const b = new (a.constructor as new (n: number) => T)(this.cap * k); b.set(a as never); return b; };
    this.pos = g(this.pos, 3); this.nor = g(this.nor, 4); this.uv = g(this.uv, 2); this.col = g(this.col, 4); this.mat = g(this.mat, 4);
  }

  /** Sätter aktuellt material. Utelämnade fält återställs till standard, så varje anrop är fristående. */
  m(o: MatOpt): this {
    if (o.c !== undefined) { this.cr = (o.c >> 16) & 255; this.cg = (o.c >> 8) & 255; this.cb = o.c & 255; }
    this.lay = L[o.l ?? 'flat'];
    this.em = Math.round(Math.min(1, (o.e ?? 0) / 10) ** 0.5 * 255);
    this.ro = Math.round((o.r ?? 0.8) * 255);
    this.fl = (o.f ?? 0) | (o.m ? FL_METAL : 0);
    if (o.lamp !== undefined) { this.fl |= FL_LAMP; this.ro = o.lamp * 8; }
    this.uvs = o.uv ?? 1;
    return this;
  }
  ao(a: number): this { this.ca = Math.round(Math.max(0, Math.min(1, a)) * 255); return this; }

  push(): this { this.stack.push(this.M.clone()); return this; }
  pop(): this { this.M = this.stack.pop()!; this.upd(); return this; }
  private upd() { this.nm.getNormalMatrix(this.M); this.flip = this.M.determinant() < 0; }
  t(x: number, y: number, z: number): this { this.M.multiply(new THREE.Matrix4().makeTranslation(x, y, z)); this.upd(); return this; }
  ry(a: number): this { this.M.multiply(new THREE.Matrix4().makeRotationY(a)); this.upd(); return this; }
  rx(a: number): this { this.M.multiply(new THREE.Matrix4().makeRotationX(a)); this.upd(); return this; }
  rz(a: number): this { this.M.multiply(new THREE.Matrix4().makeRotationZ(a)); this.upd(); return this; }
  sc(x: number, y = x, z = x): this { this.M.multiply(new THREE.Matrix4().makeScale(x, y, z)); this.upd(); return this; }
  /** Kör f i ett lokalt koordinatsystem. */
  at(x: number, y: number, z: number, ry: number, f: (g: Geo) => void): this { this.push().t(x, y, z); if (ry) this.ry(ry); f(this); return this.pop(); }

  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number {
    if (this.n >= this.cap) this.grow();
    const i = this.n++;
    _v.set(x, y, z).applyMatrix4(this.M);
    _n.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
    this.pos[i * 3] = _v.x; this.pos[i * 3 + 1] = _v.y; this.pos[i * 3 + 2] = _v.z;
    this.nor[i * 4] = Math.round(_n.x * 127); this.nor[i * 4 + 1] = Math.round(_n.y * 127); this.nor[i * 4 + 2] = Math.round(_n.z * 127);
    this.uv[i * 2] = u * this.uvs; this.uv[i * 2 + 1] = v * this.uvs;
    this.col[i * 4] = this.cr; this.col[i * 4 + 1] = this.cg; this.col[i * 4 + 2] = this.cb; this.col[i * 4 + 3] = this.ca;
    this.mat[i * 4] = this.lay; this.mat[i * 4 + 1] = this.em; this.mat[i * 4 + 2] = this.ro; this.mat[i * 4 + 3] = this.fl;
    return i;
  }
  tri(a: number, b: number, c: number) { if (this.flip) this.idx.push(a, c, b); else this.idx.push(a, b, c); }

  /** Fyrhörning a,b,c,d motsols sedd framifrån. uv anges i meter. */
  quad(a: number[], b: number[], c: number[], d: number[], u0 = 0, v0 = 0, u1?: number, v1?: number, aoB = 1, aoT = 1): this {
    const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!, vx = d[0]! - a[0]!, vy = d[1]! - a[1]!, vz = d[2]! - a[2]!;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    let l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) { // urartat hörn – använd diagonalerna
      const px = c[0]! - a[0]!, py = c[1]! - a[1]!, pz = c[2]! - a[2]!, qx = d[0]! - b[0]!, qy = d[1]! - b[1]!, qz = d[2]! - b[2]!;
      nx = py * qz - pz * qy; ny = pz * qx - px * qz; nz = px * qy - py * qx; l = Math.hypot(nx, ny, nz) || 1;
    }
    nx /= l; ny /= l; nz /= l;
    const U = u1 ?? u0 + Math.hypot(ux, uy, uz), V = v1 ?? v0 + Math.hypot(vx, vy, vz);
    const ca = this.ca;
    this.ca = Math.round(ca * aoB);
    const i = this.vert(a[0]!, a[1]!, a[2]!, nx, ny, nz, u0, v0), j = this.vert(b[0]!, b[1]!, b[2]!, nx, ny, nz, U, v0);
    this.ca = Math.round(ca * aoT);
    const k = this.vert(c[0]!, c[1]!, c[2]!, nx, ny, nz, U, V), m = this.vert(d[0]!, d[1]!, d[2]!, nx, ny, nz, u0, V);
    this.ca = ca;
    this.tri(i, j, k); this.tri(i, k, m);
    return this;
  }

  /**
   * Låda med mjukt fasade kanter. Origo mitt i botten (y=0..h) om inte center=true.
   * skip: sidor som inte behövs ('b' botten, 't' topp, 'n','s','e','w').
   */
  box(w: number, h: number, d: number, bev = 0.02, o: { x?: number; y?: number; z?: number; ry?: number; rx?: number; rz?: number; c?: boolean; skip?: string } = {}): this {
    const xf = o.x || o.y || o.z || o.ry || o.rx || o.rz;
    if (xf) { this.push().t(o.x ?? 0, o.y ?? 0, o.z ?? 0); if (o.ry) this.ry(o.ry); if (o.rx) this.rx(o.rx); if (o.rz) this.rz(o.rz); }
    const x = w / 2, z = d / 2, y0 = o.c ? -h / 2 : 0, y1 = y0 + h;
    const b = Math.min(bev, w * 0.45, h * 0.45, d * 0.45);
    const sk = o.skip ?? '';
    const xi = x - b, zi = z - b, a0 = y0 + b, a1 = y1 - b;
    if (!sk.includes('s')) this.quad([-xi, a0, z], [xi, a0, z], [xi, a1, z], [-xi, a1, z], -xi, a0);
    if (!sk.includes('n')) this.quad([xi, a0, -z], [-xi, a0, -z], [-xi, a1, -z], [xi, a1, -z], -xi, a0);
    if (!sk.includes('e')) this.quad([x, a0, zi], [x, a0, -zi], [x, a1, -zi], [x, a1, zi], -zi, a0);
    if (!sk.includes('w')) this.quad([-x, a0, -zi], [-x, a0, zi], [-x, a1, zi], [-x, a1, -zi], -zi, a0);
    if (!sk.includes('t')) this.quad([-xi, y1, zi], [xi, y1, zi], [xi, y1, -zi], [-xi, y1, -zi], -xi, -zi);
    if (!sk.includes('b')) this.quad([-xi, y0, -zi], [xi, y0, -zi], [xi, y0, zi], [-xi, y0, zi], -xi, -zi);
    if (b > 0.0005) {
      const S = !sk.includes('s'), N = !sk.includes('n'), E = !sk.includes('e'), W = !sk.includes('w'), T = !sk.includes('t'), B = !sk.includes('b');
      // Lodräta kanter
      if (S && E) this.quad([xi, a0, z], [x, a0, zi], [x, a1, zi], [xi, a1, z]);
      if (N && E) this.quad([x, a0, -zi], [xi, a0, -z], [xi, a1, -z], [x, a1, -zi]);
      if (N && W) this.quad([-xi, a0, -z], [-x, a0, -zi], [-x, a1, -zi], [-xi, a1, -z]);
      if (S && W) this.quad([-x, a0, zi], [-xi, a0, z], [-xi, a1, z], [-x, a1, zi]);
      if (T) {
        if (S) this.quad([-xi, a1, z], [xi, a1, z], [xi, y1, zi], [-xi, y1, zi]);
        if (N) this.quad([xi, a1, -z], [-xi, a1, -z], [-xi, y1, -zi], [xi, y1, -zi]);
        if (E) this.quad([x, a1, zi], [x, a1, -zi], [xi, y1, -zi], [xi, y1, zi]);
        if (W) this.quad([-x, a1, -zi], [-x, a1, zi], [-xi, y1, zi], [-xi, y1, -zi]);
        if (S && E) this.triP([xi, a1, z], [x, a1, zi], [xi, y1, zi]);
        if (N && E) this.triP([x, a1, -zi], [xi, a1, -z], [xi, y1, -zi]);
        if (N && W) this.triP([-xi, a1, -z], [-x, a1, -zi], [-xi, y1, -zi]);
        if (S && W) this.triP([-x, a1, zi], [-xi, a1, z], [-xi, y1, zi]);
      }
      if (B) {
        if (S) this.quad([-xi, y0, zi], [xi, y0, zi], [xi, a0, z], [-xi, a0, z]);
        if (N) this.quad([xi, y0, -zi], [-xi, y0, -zi], [-xi, a0, -z], [xi, a0, -z]);
        if (E) this.quad([xi, y0, zi], [xi, y0, -zi], [x, a0, -zi], [x, a0, zi]);
        if (W) this.quad([-xi, y0, -zi], [-xi, y0, zi], [-x, a0, zi], [-x, a0, -zi]);
        if (S && E) this.triP([xi, y0, zi], [x, a0, zi], [xi, a0, z]);
        if (N && E) this.triP([xi, y0, -zi], [xi, a0, -z], [x, a0, -zi]);
        if (N && W) this.triP([-xi, y0, -zi], [-x, a0, -zi], [-xi, a0, -z]);
        if (S && W) this.triP([-xi, y0, zi], [-xi, a0, z], [-x, a0, zi]);
      }
    }
    if (xf) this.pop();
    return this;
  }
  triP(a: number[], b: number[], c: number[]): this {
    const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!, vx = c[0]! - a[0]!, vy = c[1]! - a[1]!, vz = c[2]! - a[2]!;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const P = (p: number[]): [number, number] => Math.abs(ny) > 0.7 ? [p[0]!, p[2]!] : Math.abs(nx) > Math.abs(nz) ? [p[2]!, p[1]!] : [p[0]!, p[1]!];
    this.tri(this.vert(a[0]!, a[1]!, a[2]!, nx, ny, nz, ...P(a)), this.vert(b[0]!, b[1]!, b[2]!, nx, ny, nz, ...P(b)), this.vert(c[0]!, c[1]!, c[2]!, nx, ny, nz, ...P(c)));
    return this;
  }

  /** Cylinder/kon längs y, origo i botten. smooth=false ger facetterad look. */
  cyl(r0: number, r1: number, h: number, seg = 12, o: { x?: number; y?: number; z?: number; rx?: number; rz?: number; ry?: number; cap?: 'both' | 'top' | 'bot' | 'none'; flat?: boolean; a0?: number; a1?: number; bev?: number } = {}): this {
    const xf = o.x || o.y || o.z || o.ry || o.rx || o.rz;
    if (xf) { this.push().t(o.x ?? 0, o.y ?? 0, o.z ?? 0); if (o.ry) this.ry(o.ry); if (o.rx) this.rx(o.rx); if (o.rz) this.rz(o.rz); }
    const cap = o.cap ?? 'both', bev = Math.min(o.bev ?? 0, h * 0.4, r1 * 0.6 || 9, r0 * 0.6 || 9);
    const prof: [number, number][] = [];
    if (bev > 0) prof.push([r0 - bev, 0], [r0, bev], [r1, h - bev], [r1 - bev, h]); else prof.push([r0, 0], [r1, h]);
    this.lathe(prof, seg, { flat: o.flat, a0: o.a0, a1: o.a1, hard: true });
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2;
    const disc = (r: number, y: number, up: number) => {
      if (r < 1e-4) return;
      const c = this.vert(0, y, 0, 0, up, 0, 0, 0);
      let p = -1;
      for (let i = 0; i <= seg; i++) {
        const a = a0 + ((a1 - a0) * i) / seg, x = Math.sin(a) * r, z = Math.cos(a) * r;
        const q = this.vert(x, y, z, 0, up, 0, x, z);
        if (p >= 0) { if (up > 0) this.tri(c, p, q); else this.tri(c, q, p); }
        p = q;
      }
    };
    if (cap === 'both' || cap === 'top') disc(prof[prof.length - 1]![0], h, 1);
    if (cap === 'both' || cap === 'bot') disc(prof[0]![0], 0, -1);
    if (xf) this.pop();
    return this;
  }

  /** Rotationskropp av profil [(r,y)...] nerifrån och upp. */
  lathe(p: [number, number][], seg = 16, o: { flat?: boolean; a0?: number; a1?: number; hard?: boolean } = {}): this {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2;
    let v = 0;
    const rm = Math.max(...p.map((q) => q[0]));
    const nrm: [number, number][] = p.map((_, i) => {
      const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!;
      const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      return [dy / l, -dr / l];
    });
    for (let k = 0; k < p.length - 1; k++) {
      const A = p[k]!, B = p[k + 1]!;
      const dr = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dr, dy);
      if (l < 1e-6) continue;
      const fn: [number, number] = [dy / l, -dr / l];
      const nA = o.hard ? fn : nrm[k]!, nB = o.hard ? fn : nrm[k + 1]!;
      if (o.flat) {
        for (let i = 0; i < seg; i++) {
          const b0 = a0 + ((a1 - a0) * i) / seg, b1 = a0 + ((a1 - a0) * (i + 1)) / seg;
          const s0 = Math.sin(b0), c0 = Math.cos(b0), s1 = Math.sin(b1), c1 = Math.cos(b1);
          this.quad([s0 * A[0], A[1], c0 * A[0]], [s1 * A[0], A[1], c1 * A[0]], [s1 * B[0], B[1], c1 * B[0]], [s0 * B[0], B[1], c0 * B[0]], b0 * rm, v, b1 * rm, v + l);
        }
      } else {
        let pi = -1, pj = -1;
        for (let i = 0; i <= seg; i++) {
          const a = a0 + ((a1 - a0) * i) / seg, s = Math.sin(a), c = Math.cos(a);
          const q = this.vert(s * A[0], A[1], c * A[0], s * nA[0], nA[1], c * nA[0], a * rm, v), w = this.vert(s * B[0], B[1], c * B[0], s * nB[0], nB[1], c * nB[0], a * rm, v + l);
          if (pi >= 0) { this.tri(pi, q, w); this.tri(pi, w, pj); }
          pi = q; pj = w;
        }
      }
      v += l;
    }
    return this;
  }
  sphere(r: number, seg = 14, o: { x?: number; y?: number; z?: number; sx?: number; sy?: number; sz?: number; half?: boolean; flat?: boolean } = {}): this {
    this.push().t(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    if (o.sx || o.sy || o.sz) this.sc(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    const p: [number, number][] = []; const n = Math.max(4, Math.round(seg * 0.55));
    for (let i = o.half ? Math.floor(n / 2) : 0; i <= n; i++) { const a = -Math.PI / 2 + (Math.PI * i) / n; p.push([Math.max(1e-5, Math.cos(a) * r), Math.sin(a) * r]); }
    this.lathe(p, seg, { flat: o.flat });
    return this.pop();
  }

  /** Rör längs en bana. */
  tube(path: number[][], r: number, seg = 6, closed = false, r1 = r): this {
    const P = path.map((p) => new THREE.Vector3(p[0], p[1], p[2])), n = P.length;
    let up = new THREE.Vector3(0, 1, 0);
    const rings: number[][] = []; let v = 0;
    for (let i = 0; i < n; i++) {
      const a = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)]!, b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
      const t = b.clone().sub(a).normalize();
      if (Math.abs(t.dot(up)) > 0.95) up = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const x = new THREE.Vector3().crossVectors(up, t).normalize(), y = new THREE.Vector3().crossVectors(t, x);
      up = y.clone();
      if (i > 0) v += P[i]!.distanceTo(P[i - 1]!);
      const rr = r + (r1 - r) * (i / Math.max(1, n - 1));
      const ring: number[] = [];
      for (let k = 0; k <= seg; k++) {
        const q = (k / seg) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), nx = x.x * c + y.x * s, ny = x.y * c + y.y * s, nz = x.z * c + y.z * s;
        ring.push(this.vert(P[i]!.x + nx * rr, P[i]!.y + ny * rr, P[i]!.z + nz * rr, nx, ny, nz, (k / seg) * r * 6.28, v));
      }
      rings.push(ring);
    }
    const m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const A = rings[i]!, B = rings[(i + 1) % n]!; for (let k = 0; k < seg; k++) { this.tri(A[k]!, A[k + 1]!, B[k + 1]!); this.tri(A[k]!, B[k + 1]!, B[k]!); } }
    return this;
  }

  /** Extruderar en 2D-profil (x,y motsols) längs z med fasad kant. Origo i z = mitten. Perfekt för vapen och skyltar. */
  extrude(poly: number[][], depth: number, bev = 0.01, holes: number[][][] = []): this {
    const shape = new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0], p[1])));
    for (const h of holes) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
    const eg = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0001, depth - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 1, curveSegments: 6 });
    eg.translate(0, 0, -depth / 2 + bev);
    this.geom(eg);
    eg.dispose();
    return this;
  }

  /** Lägger till en vanlig three-geometri. */
  geom(g: THREE.BufferGeometry, uvScale = 1): this {
    const ng = g.index ? g : g;
    const p = ng.getAttribute('position'), nr = ng.getAttribute('normal'), t = ng.getAttribute('uv');
    const base = this.n;
    for (let i = 0; i < p.count; i++) this.vert(p.getX(i), p.getY(i), p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i), (t ? t.getX(i) : p.getX(i)) * uvScale, (t ? t.getY(i) : p.getY(i)) * uvScale);
    if (ng.index) for (let i = 0; i < ng.index.count; i += 3) this.tri(base + ng.index.getX(i), base + ng.index.getX(i + 1), base + ng.index.getX(i + 2));
    else for (let i = 0; i < p.count; i += 3) this.tri(base + i, base + i + 1, base + i + 2);
    return this;
  }

  /** Slår ihop en annan byggares innehåll med en transform. */
  add(o: Geo, m?: THREE.Matrix4, tint?: number): this {
    const base = this.n;
    while (this.n + o.n > this.cap) this.grow();
    const M = m ? this.M.clone().multiply(m) : this.M;
    _m3.getNormalMatrix(M);
    const flip = M.determinant() < 0;
    for (let i = 0; i < o.n; i++) {
      const k = base + i;
      _v.set(o.pos[i * 3]!, o.pos[i * 3 + 1]!, o.pos[i * 3 + 2]!).applyMatrix4(M);
      _n.set(o.nor[i * 4]!, o.nor[i * 4 + 1]!, o.nor[i * 4 + 2]!).applyMatrix3(_m3).normalize();
      this.pos[k * 3] = _v.x; this.pos[k * 3 + 1] = _v.y; this.pos[k * 3 + 2] = _v.z;
      this.nor[k * 4] = Math.round(_n.x * 127); this.nor[k * 4 + 1] = Math.round(_n.y * 127); this.nor[k * 4 + 2] = Math.round(_n.z * 127);
    }
    this.uv.set(o.uv.subarray(0, o.n * 2), base * 2);
    this.col.set(o.col.subarray(0, o.n * 4), base * 4);
    this.mat.set(o.mat.subarray(0, o.n * 4), base * 4);
    if (tint !== undefined) for (let i = 0; i < o.n; i++) { const k = (base + i) * 4; this.col[k] = (this.col[k]! * ((tint >> 16) & 255)) / 255; this.col[k + 1] = (this.col[k + 1]! * ((tint >> 8) & 255)) / 255; this.col[k + 2] = (this.col[k + 2]! * (tint & 255)) / 255; }
    this.n += o.n;
    for (let i = 0; i < o.idx.length; i += 3) { const a = base + o.idx[i]!, b = base + o.idx[i + 1]!, c = base + o.idx[i + 2]!; if (flip) this.idx.push(a, c, b); else this.idx.push(a, b, c); }
    return this;
  }

  /** Mörknar mjukt nära en höjd – fejkad kontaktskugga som ger tyngd. */
  groundAO(y0: number, h = 0.5, k = 0.45): this {
    for (let i = 0; i < this.n; i++) {
      if (this.nor[i * 4 + 1]! > 90) continue;
      const t = Math.min(1, Math.max(0, (this.pos[i * 3 + 1]! - y0) / h));
      this.col[i * 4 + 3] = Math.round(this.col[i * 4 + 3]! * (1 - k * (1 - t) * (1 - t)));
    }
    return this;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, this.n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, this.n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, this.n * 2), 2));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col.slice(0, this.n * 4), 4, true));
    g.setAttribute('aMat', new THREE.BufferAttribute(this.mat.slice(0, this.n * 4), 4));
    g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

export function shade(c: number, k: number): number {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}
export function mixc(a: number, b: number, t: number): number {
  const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
}
