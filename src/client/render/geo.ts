/**
 * Geometribyggare. All spelgrafik (hus, prylar, vapen, bilar) modelleras i kod med den här.
 * Varje hörn bär position, normal, uv i meter, färg (sRGB) + AO, och material (lager, glöd, råhet, flaggor).
 */
import * as THREE from 'three';
import { mdl } from '../models/pack.ts';

/** Texturlager i den procedurella texturarrayen. Ordningen måste matcha textures.ts. */
export const LAYERS = [
  'flat', 'plaster', 'brick', 'concrete', 'asphalt', 'paving', 'cobble', 'planks', 'grain', 'metal', 'corr', 'tiles', 'seam', 'grass', 'forest', 'dirt',
  'gravel', 'sand', 'rock', 'field', 'fabric', 'ceramic', 'checker', 'marble', 'carpet', 'bark', 'rust', 'parquet', 'paint', 'mesh', 'leather', 'rubber',
  'denim', 'knit', 'rib', 'hair', 'scale', 'hud', 'krull', 'blad', 'berg', 'mossa', 'pals',
] as const; // högst 44: uTile i shadrarna
/** Lager utan egen bild: shadern sätter ihop dem av de andra (se mark.ts). */
export const EGNA = ['mark'] as const;
export type Layer = (typeof LAYERS)[number] | (typeof EGNA)[number];
export const L: Record<Layer, number> = Object.fromEntries([...LAYERS, ...EGNA].map((n, i) => [n, i])) as Record<Layer, number>;

export const FL_NIGHT = 1;   // glöden följer gatubelysningen
export const FL_FLICK = 2;   // flimrar
export const FL_WIND = 4;    // vajar i vinden
export const FL_GROUND = 8;  // mark: blir blöt och speglar
export const FL_METAL = 16;
export const FL_NOWET = 32;
export const FL_PAINT = 64;  // billack: färgen kommer från bilen
export const FL_WATER = FL_GROUND | FL_NOWET; // vatten: ytor krusar sig, strålar rinner
export const FL_LAMP = 128;  // billampa: råhetskanalen anger vilken (LAMP * 8)
export const LAMP = { head: 0, tail: 1, blueA: 2, blueB: 3, back: 4, sign: 5, dash: 6 } as const;

export interface MatOpt { c?: number; l?: Layer; e?: number; r?: number; f?: number; m?: boolean; uv?: number; /** flyttar texturen, så att två likadana brädor får olika ådring */ uo?: number; vo?: number; lamp?: number }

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
  /** Detaljnivåer. Med lod = true fylls även mid (utan fasade kanter och smått) och far (bara det som syns på håll). */
  lod = false;
  /** Delar som ser mindre ut än så här (meter) försvinner i mellan- och fjärrnivån. */
  dropMid = 0.1;
  dropFar = 0.3;
  /** Vilka nivåer som får innehåll: 1 nära, 2 mellan, 4 långt bort. */
  mask = 7;
  rt = 7;
  mid: number[] = [];
  far: number[] = [];
  private stack: THREE.Matrix4[] = [];
  M = new THREE.Matrix4();
  private nm = new THREE.Matrix3();
  private flip = false;

  cr = 200; cg = 200; cb = 200; ca = 255;
  lay = 0; em = 0; ro = 200; fl = 0;
  uvs = 1; uo = 0; vo = 0;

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
    this.uvs = o.uv ?? 1; this.uo = o.uo ?? 0; this.vo = o.vo ?? 0;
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
    this.uv[i * 2] = u * this.uvs + this.uo; this.uv[i * 2 + 1] = v * this.uvs + this.vo;
    this.col[i * 4] = this.cr; this.col[i * 4 + 1] = this.cg; this.col[i * 4 + 2] = this.cb; this.col[i * 4 + 3] = this.ca;
    this.mat[i * 4] = this.lay; this.mat[i * 4 + 1] = this.em; this.mat[i * 4 + 2] = this.ro; this.mat[i * 4 + 3] = this.fl;
    return i;
  }
  tri(a: number, b: number, c: number) {
    if (this.flip) { const t = b; b = c; c = t; }
    if (!this.lod) { this.idx.push(a, b, c); return; }
    const r = this.rt & this.mask;
    if (r & 1) this.idx.push(a, b, c);
    if (r & 2) this.mid.push(a, b, c);
    if (r & 4) this.far.push(a, b, c);
  }
  /** Nivåerna för en del med måtten w × h × d, efter hur stor den ser ut. */
  level(w: number, h: number, d: number): number {
    if (!this.lod || this.fl & FL_LAMP || this.em > 40) return 7; // det som lyser syns på långt håll
    const e = this.M.elements, a = w * Math.hypot(e[0]!, e[1]!, e[2]!), b = h * Math.hypot(e[4]!, e[5]!, e[6]!), c = d * Math.hypot(e[8]!, e[9]!, e[10]!);
    const hi = Math.max(a, b, c), lo = Math.min(a, b, c), k = Math.sqrt(hi * (a + b + c - hi - lo));
    return k < this.dropMid ? 1 : k < this.dropFar ? 3 : 7;
  }
  /** Kör f så att det bara hamnar i vissa nivåer. */
  only(bits: number, f: () => void): this { const o = this.rt; this.rt = o & bits; if (this.rt & this.mask) f(); this.rt = o; return this; }

  /** Stor yta a→b, a→d i rutor om högst s meter, så att ingen triangel blir så stor att den klipps fel intill kameran. */
  sheet(a: number[], b: number[], d: number[], ao = 1, s = 6): this {
    const u = [0, 1, 2].map((k) => b[k]! - a[k]!), v = [0, 1, 2].map((k) => d[k]! - a[k]!), U = Math.hypot(...u), V = Math.hypot(...v), n = Math.max(1, Math.ceil(U / s)), m = Math.max(1, Math.ceil(V / s)); const P = (i: number, j: number): number[] => [0, 1, 2].map((k) => a[k]! + (u[k]! * i) / n + (v[k]! * j) / m);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) this.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), (U * i) / n, (V * j) / m, (U * (i + 1)) / n, (V * (j + 1)) / m, ao, ao); return this;
  }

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
    const sk = o.skip ?? '', rt = this.rt;
    if (this.lod) {
      const l = rt & this.level(w, h, d);
      if (b > 0.0005 && l & this.mask & 6) { // raka kanter på håll
        this.rt = l & 6;
        if (!sk.includes('s')) this.quad([-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z], -x, y0);
        if (!sk.includes('n')) this.quad([x, y0, -z], [-x, y0, -z], [-x, y1, -z], [x, y1, -z], -x, y0);
        if (!sk.includes('e')) this.quad([x, y0, z], [x, y0, -z], [x, y1, -z], [x, y1, z], -z, y0);
        if (!sk.includes('w')) this.quad([-x, y0, -z], [-x, y0, z], [-x, y1, z], [-x, y1, -z], -z, y0);
        if (!sk.includes('t')) this.quad([-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z], -x, -z);
        if (!sk.includes('b')) this.quad([-x, y0, -z], [x, y0, -z], [x, y0, z], [-x, y0, z], -x, -z);
        this.rt = l & 1;
      } else this.rt = l;
    }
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
    this.rt = rt;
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
    const rt = this.rt, dm = Math.max(r0, r1) * 2; this.rt = rt & this.level(dm, h, dm);
    this.lathe(prof, seg, { flat: o.flat, a0: o.a0, a1: o.a1, hard: true });
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2;
    const disc = (r: number, y: number, up: number) => {
      if (r < 1e-4) return;
      const c = this.vert(0, y, 0, 0, up, 0, 0, 0), half = this.lod && seg >= 8, R = this.rt;
      let p = -1, e = -1;
      for (let i = 0; i <= seg; i++) {
        const a = a0 + ((a1 - a0) * i) / seg, x = Math.sin(a) * r, z = Math.cos(a) * r;
        const q = this.vert(x, y, z, 0, up, 0, x, z);
        if (half) this.rt = R & 1;
        if (p >= 0) { if (up > 0) this.tri(c, p, q); else this.tri(c, q, p); }
        if (half && (i % 2 === 0 || i === seg)) { this.rt = R & 6; if (e >= 0) { if (up > 0) this.tri(c, e, q); else this.tri(c, q, e); } e = q; }
        p = q;
      }
      this.rt = R;
    };
    if (cap === 'both' || cap === 'top') disc(prof[prof.length - 1]![0], h, 1);
    if (cap === 'both' || cap === 'bot') disc(prof[0]![0], 0, -1);
    this.rt = rt;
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
    // På håll räcker varannan kant, och på runda kroppar varannan ring
    const R = this.rt, half = this.lod && seg >= 8 && !o.flat, rows = half && !o.hard && p.length >= 5, up: number[][] = [], dn: number[][] = [];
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
        let pi = -1, pj = -1, ei = -1, ej = -1; const lo: number[] = [], hi: number[] = [];
        for (let i = 0; i <= seg; i++) {
          const a = a0 + ((a1 - a0) * i) / seg, s = Math.sin(a), c = Math.cos(a);
          const q = this.vert(s * A[0], A[1], c * A[0], s * nA[0], nA[1], c * nA[0], a * rm, v), w = this.vert(s * B[0], B[1], c * B[0], s * nB[0], nB[1], c * nB[0], a * rm, v + l);
          if (half) this.rt = R & 1;
          if (pi >= 0) { this.tri(pi, q, w); this.tri(pi, w, pj); }
          if (half && (i % 2 === 0 || i === seg)) { if (rows) { lo.push(q); hi.push(w); } else { this.rt = R & 6; if (ei >= 0) { this.tri(ei, q, w); this.tri(ei, w, ej); } ei = q; ej = w; } }
          pi = q; pj = w;
        }
        this.rt = R; if (rows) { dn.push(lo); up.push(hi); }
      }
      v += l;
    }
    if (rows) { this.rt = R & 6; for (let k = 0; k < dn.length; k += 2) { const a = dn[k]!, b = up[Math.min(up.length - 1, k + 1)]!; for (let i = 1; i < a.length; i++) { this.tri(a[i - 1]!, a[i]!, b[i]!); this.tri(a[i - 1]!, b[i]!, b[i - 1]!); } } this.rt = R; }
    return this;
  }
  sphere(r: number, seg = 14, o: { x?: number; y?: number; z?: number; sx?: number; sy?: number; sz?: number; half?: boolean; flat?: boolean } = {}): this {
    this.push().t(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    if (o.sx || o.sy || o.sz) this.sc(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    const p: [number, number][] = []; const n = Math.max(4, Math.round(seg * 0.55));
    for (let i = o.half ? Math.floor(n / 2) : 0; i <= n; i++) { const a = -Math.PI / 2 + (Math.PI * i) / n; p.push([Math.max(1e-5, Math.cos(a) * r), Math.sin(a) * r]); }
    const rt = this.rt; this.rt = rt & this.level(r * 2, r * 2, r * 2); this.lathe(p, seg, { flat: o.flat }); this.rt = rt;
    return this.pop();
  }

  /** Rör längs en bana. */
  tube(path: number[][], r: number, seg = 6, closed = false, r1 = r): this {
    const P = path.map((p) => new THREE.Vector3(p[0], p[1], p[2])), n = P.length;
    let up = new THREE.Vector3(0, 1, 0), t0: THREE.Vector3 | null = null;
    const rings: number[][] = []; let v = 0;
    for (let i = 0; i < n; i++) {
      const a = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)]!, b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
      const t = b.clone().sub(a).normalize();
      /* i en tvär sväng vrids tvärsnittet med banan, annars snor sig röret ett halvt varv */
      if (Math.abs(t.dot(up)) > 0.95) { const c = t0 ? t0.dot(t) : -1; if (t0 && c > -0.98) { const k = new THREE.Vector3().crossVectors(t0, t); up = up.clone().multiplyScalar(c).add(new THREE.Vector3().crossVectors(k, up)).addScaledVector(k, k.dot(up) / (1 + c)); } else up = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); }
      t0 = t;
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
    const m = closed ? n : n - 1, rt = this.rt, half = this.lod && seg >= 6; let len = 0; for (let i = 0; i < m; i++) len += P[i]!.distanceTo(P[(i + 1) % n]!);
    const lv = rt & this.level(r * 2, len, r * 2), run = (st: number, sk: number) => { for (let i = 0; i < m; i += st) { const A = rings[i]!, B = rings[i + st >= m && !closed ? n - 1 : (i + st) % n]!; for (let k = 0; k < seg; k += sk) { const q = Math.min(seg, k + sk); this.tri(A[k]!, A[q]!, B[q]!); this.tri(A[k]!, B[q]!, B[k]!); } } };
    if (half) { this.rt = lv & 1; run(1, 1); this.rt = lv & 6; run(!closed && n >= 7 ? 2 : 1, 2); } else { this.rt = lv; run(1, 1); }
    this.rt = rt;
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
    const base = this.n, rt = this.rt; if (this.lod) { if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox!; this.rt = rt & this.level(q.max.x - q.min.x, q.max.y - q.min.y, q.max.z - q.min.z); }
    for (let i = 0; i < p.count; i++) this.vert(p.getX(i), p.getY(i), p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i), (t ? t.getX(i) : p.getX(i)) * uvScale, (t ? t.getY(i) : p.getY(i)) * uvScale);
    if (ng.index) for (let i = 0; i < ng.index.count; i += 3) this.tri(base + ng.index.getX(i), base + ng.index.getX(i + 1), base + ng.index.getX(i + 2));
    else for (let i = 0; i < p.count; i += 3) this.tri(base + i, base + i + 1, base + i + 2);
    this.rt = rt;
    return this;
  }

  /** Lägger in en färdig modell (se models/pack.ts). Ger falskt om den saknas, så att anroparen kan rita sin egen i stället.
   *  c = färgton, r = gånger modellens råhet, e = hur starkt det som glöder lyser, ao = mörkning. */
  model(n: string, o: { c?: number; r?: number; e?: number; f?: number } = {}): boolean {
    const d = mdl(n); if (!d) return false; const base = this.n, c = o.c ?? 0xffffff, ro = Math.round(Math.min(1, d.ro * (o.r ?? 1)) * 255), em = Math.round(Math.min(1, (o.e ?? 0.6) / 10) ** 0.5 * 255); while (this.n + d.nv > this.cap) this.grow();
    for (let i = 0; i < d.nv; i++) {
      const k = base + i; _v.set(d.pos[i * 3]!, d.pos[i * 3 + 1]!, d.pos[i * 3 + 2]!).applyMatrix4(this.M); _n.set(d.nor[i * 3]!, d.nor[i * 3 + 1]!, d.nor[i * 3 + 2]!).applyMatrix3(this.nm).normalize();
      this.pos[k * 3] = _v.x; this.pos[k * 3 + 1] = _v.y; this.pos[k * 3 + 2] = _v.z; this.nor[k * 4] = Math.round(_n.x * 127); this.nor[k * 4 + 1] = Math.round(_n.y * 127); this.nor[k * 4 + 2] = Math.round(_n.z * 127); this.uv[k * 2] = d.uv[i * 2]!; this.uv[k * 2 + 1] = d.uv[i * 2 + 1]!;
      this.col[k * 4] = (c >> 16) & 255; this.col[k * 4 + 1] = (c >> 8) & 255; this.col[k * 4 + 2] = c & 255; this.col[k * 4 + 3] = this.ca; this.mat[k * 4] = d.lay; this.mat[k * 4 + 1] = em; this.mat[k * 4 + 2] = ro; this.mat[k * 4 + 3] = o.f ?? 0;
    }
    this.n += d.nv; const put = (to: number[], ix: Uint16Array) => { for (let i = 0; i < ix.length; i += 3) to.push(base + ix[i]!, base + ix[this.flip ? i + 2 : i + 1]!, base + ix[this.flip ? i + 1 : i + 2]!); };
    if (!this.lod) put(this.idx, d.ix[0]); else { const r = this.rt & this.mask; if (r & 1) put(this.idx, d.ix[0]); if (r & 2) put(this.mid, d.ix[1]); if (r & 4) put(this.far, d.ix[2]); }
    return true;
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
    const put = (to: number[], ix: number[]) => { for (let i = 0; i < ix.length; i += 3) { const a = base + ix[i]!, b = base + ix[i + 1]!, c = base + ix[i + 2]!; if (flip) to.push(a, c, b); else to.push(a, b, c); } };
    if (!this.lod) put(this.idx, o.idx); else { const r = this.rt & this.mask; if (r & 1) put(this.idx, o.idx); if (r & 2) put(this.mid, o.lod ? o.mid : o.idx); if (r & 4) put(this.far, o.lod ? o.far : o.idx); }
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
  /** En egen geometri med bara de hörn som trianglarna i ix använder. */
  pick(ix: number[]): THREE.BufferGeometry {
    const at = new Map<number, number>(), o = new Geo(); while (o.cap < ix.length && o.cap < this.n) o.grow();
    for (const i of ix) { let k = at.get(i); if (k === undefined) { at.set(i, (k = o.n++)); for (let j = 0; j < 3; j++) o.pos[k * 3 + j] = this.pos[i * 3 + j]!; for (let j = 0; j < 4; j++) { o.nor[k * 4 + j] = this.nor[i * 4 + j]!; o.col[k * 4 + j] = this.col[i * 4 + j]!; o.mat[k * 4 + j] = this.mat[i * 4 + j]!; } o.uv[k * 2] = this.uv[i * 2]!; o.uv[k * 2 + 1] = this.uv[i * 2 + 1]!; } o.idx.push(k); }
    return o.build();
  }
  /** Tre geometrier med samma hörn men olika många trianglar: nära, mellan och långt bort. */
  levels(): [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry] { const g = this.build(); return [g, reindex(g, this.mid), reindex(g, this.far)]; }
}
/** Samma hörn, andra trianglar. */
export function reindex(g: THREE.BufferGeometry, ix: number[]): THREE.BufferGeometry { const q = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.getAttribute(k)); q.setIndex(g.getAttribute('position').count > 65535 ? new THREE.BufferAttribute(new Uint32Array(ix), 1) : new THREE.BufferAttribute(new Uint16Array(ix), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q; }

export function shade(c: number, k: number): number {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}
export function mixc(a: number, b: number, t: number): number {
  const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
}
