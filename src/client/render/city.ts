/** Bygger stadens och byarnas geometri: fasader, tak, gator, skyltar och rum. Allt slås ihop i rutor för få ritanrop. */
import { clamp } from '../../shared/math.ts';
import * as THREE from 'three';
import { Geo, shade, mixc, FL_GROUND, FL_NIGHT, FL_NOWET, FL_WIND, FL_FLICK, L } from './geo.ts';
import type { Building, MapData, Shell, SignDef, WallSeg, ShopFront } from '../../shared/world/types.ts';
import { CITY, CURB, QUAY_Z, SIDEWALK, STREETS_H, STREETS_V, WATER_Y, groundHeight } from '../../shared/world/map.ts';
import { Rng } from '../../shared/rng.ts';
import type { SignAtlas } from './signs.ts';
import { dressRoom, dressWall, lookOf, upper, iValvet, valvkarm } from './rooms.ts';
import { Leaf } from './nature.ts';
import { bloom, climb, tuft, LOV, MORKT, type Rect } from './greens.ts';
import { vagar, ytterkant } from './vagar.ts';
import { MARK } from './mark.ts';

export const CHUNK = 40;
const HP = Math.PI / 2;

/** Fasadfönster (egen shader med falska rum bakom). */
/** Glöd för en neonskylt: ljusa färger dämpas så att texten går att läsa. */
const neon = (c: number, k: number): number => k * clamp(0.62 / (0.2 + ((c >> 16) & 255) / 255 * 0.3 + ((c >> 8) & 255) / 255 * 0.55 + (c & 255) / 255 * 0.15), 0.6, 1.3);
/** Vad butikerna visar i fönstret (se goods() i materials.ts). Övriga får krukväxter, vaser och paket. */
const GOODS: Record<string, number> = { KONDITORI: 1, 'CAFÉ GRAND': 1, KLÄDER: 2, KEMTVÄTT: 2, SEGELMAKARE: 2, 'BLÄCK & NÅL': 3, 'BIO SAGA': 14, KARAOKE: 4, KVARTERSKROG: 4, LOBBYBAR: 4, FISKBAR: 4, SNOOKER: 4, HAMNKROGEN: 4, JAZZ: 4, BLOMMOR: 5, BOKHANDEL: 6, SKIVOR: 15, CYKLAR: 7, 'TV & RADIO': 8, BINGO: 8, APOTEK: 9, SOLARIUM: 9, 'UR & GULD': 10, PANTBANKEN: 10, FRISÖR: 11, 'PIZZERIA ROMA': 12, KEBAB: 12, GRILL: 12, GODIS: 13, TOBAK: 13, LIVS: 13 };
const CHALK: Record<string, [string, string]> = { KONDITORI: ['PRINSESSTÅRTA', '45:-'], 'CAFÉ GRAND': ['KAFFE + BULLE', '39:-'], 'PIZZERIA ROMA': ['DAGENS PIZZA', '85:-'], KEBAB: ['KEBAB I BRÖD', '75:-'], GRILL: ['KORV MED MOS', '55:-'], BLOMMOR: ['ROSOR', '3 för 50'], BOKHANDEL: ['BOKREA', '-50 %'], KLÄDER: ['REA', '-70 %'], CYKLAR: ['VI LAGAR', 'DIN CYKEL'], FRISÖR: ['DROP-IN', '290:-'], APOTEK: ['VITAMINER', '3 för 2'], 'TV & RADIO': ['NY TV?', 'BYT IN!'], GODIS: ['LÖSGODIS', '9:90 hg'], SKIVOR: ['VINYL', 'från 60:-'], 'BIO SAGA': ['I KVÄLL', '19 & 21'], 'BLÄCK & NÅL': ['GADDNING', 'DROP-IN'], PANTBANKEN: ['VI KÖPER', 'GULD'], 'UR & GULD': ['BATTERIBYTE', '99:-'], LIVS: ['MELON', '15:-/kg'], TOBAK: ['LOTTER', '25:-'] };
export class WinGeo {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; win: number[] = []; tint: number[] = []; idx: number[] = [];
  /** a,b,c,d motsols utifrån; w,h i meter. shop: 0 bostad, 1 butiksdörr, 2 + k skyltfönster med varor av slag k. */
  add(M: THREE.Matrix4, x: number, y: number, z: number, w: number, h: number, seed: number, shop: number, tint = 0xffffff) {
    const v = new THREE.Vector3(), n = new THREE.Vector3(0, 0, 1).transformDirection(M), b = this.pos.length / 3;
    const cs: [number, number, number, number][] = [[x - w / 2, y, 0, 0], [x + w / 2, y, 1, 0], [x + w / 2, y + h, 1, 1], [x - w / 2, y + h, 0, 1]];
    for (const [px, py, u, t] of cs) {
      v.set(px, py, z).applyMatrix4(M);
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, t); this.win.push(seed, shop, w, h);
      const f = (s: number) => (((tint >> s) & 255) / 255) ** 2.2; this.tint.push(f(16), f(8), f(0));
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const A = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    A('position', this.pos, 3); A('normal', this.nor, 3); A('uv', this.uv, 2); A('aWin', this.win, 4); A('aTint', this.tint, 3); g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}
/** Skyltar och dekaler ur texturatlasen. */
export class SigGeo {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; sig: number[] = []; idx: number[] = [];
  add(M: THREE.Matrix4, w: number, h: number, r: { u0: number; v0: number; u1: number; v1: number }, glow: number, flick: number, lit: boolean, z = 0) {
    const v = new THREE.Vector3(), n = new THREE.Vector3(0, 0, 1).transformDirection(M), b = this.pos.length / 3;
    for (const [px, py, u, t] of [[-w / 2, -h / 2, r.u0, r.v0], [w / 2, -h / 2, r.u1, r.v0], [w / 2, h / 2, r.u1, r.v1], [-w / 2, h / 2, r.u0, r.v1]] as const) {
      v.set(px, py, z).applyMatrix4(M); this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, t); this.sig.push(glow, flick, lit ? 1 : 0, 0);
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const A = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    A('position', this.pos, 3); A('normal', this.nor, 3); A('uv', this.uv, 2); A('aSig', this.sig, 4); g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}
export interface Chunk { key: string; x: number; z: number; geo: Geo; win: WinGeo; sig: SigGeo; fol: Leaf; /** bara för lokalernas inredning: rutans mitt, halva mått och vridning */ rum?: { hx: number; hz: number; c: number; n: number } }

export class CityBuilder {
  /** Pipornas mynningar i världen, för röken. */
  chimneys: { x: number; y: number; z: number; s: number }[] = [];
  /** Brunnslock i gatan, där det ryker på natten. */
  brunnar: { x: number; z: number }[] = [];
  chunks = new Map<string, Chunk>();
  /** Takhöjd per 2 m-ruta: används av ljusbakning, regn och karta. */
  constructor(public m: MapData, public signs: SignAtlas) {}

  chunk(x: number, z: number): Chunk {
    const i = Math.floor(x / CHUNK), j = Math.floor(z / CHUNK), key = i + ',' + j;
    let c = this.chunks.get(key);
    if (!c) this.chunks.set(key, (c = { key, x: (i + 0.5) * CHUNK, z: (j + 0.5) * CHUNK, geo: new Geo(), win: new WinGeo(), sig: new SigGeo(), fol: new Leaf() })), c.geo.lod = true;
    return c;
  }

  /** Lokalernas inredning ligger för sig, i rutor på ungefär tio meter: den behöver bara ritas när man är i närheten. */
  rum = new Map<string, Chunk>();
  /** Rutan i den lokal som saken står i, eller null om den står utomhus. */
  rummet(x: number, y: number, z: number): Chunk | null {
    for (const s of this.m.shells) {
      const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z, lx = dx * c - dz * n, lz = dx * n + dz * c; if (Math.abs(lx) > s.w / 2 - 0.05 || Math.abs(lz) > s.d / 2 - 0.05 || y < s.y - 0.2 || y > s.y + s.h) continue;
      const nx = Math.max(1, Math.round(s.w / 11)), nz = Math.max(1, Math.round(s.d / 11)), i = Math.min(nx - 1, Math.floor((lx / s.w + 0.5) * nx)), j = Math.min(nz - 1, Math.floor((lz / s.d + 0.5) * nz)), key = `${s.id}:${i},${j}`; let k = this.rum.get(key);
      if (!k) { const mx = ((i + 0.5) / nx - 0.5) * s.w, mz = ((j + 0.5) / nz - 0.5) * s.d; this.rum.set(key, (k = { key, x: s.x + mx * c + mz * n, z: s.z - mx * n + mz * c, geo: new Geo(), win: new WinGeo(), sig: new SigGeo(), fol: new Leaf(), rum: { hx: s.w / nx / 2, hz: s.d / nz / 2, c, n } })); k.geo.lod = true; }
      return k;
    }
    return null;
  }

  build(): void {
    this.streets(); vagar(this.m, (x, z) => this.chunk(x, z).geo);
    for (const b of this.m.buildings) this.building(b);
    for (const s of this.m.shells) this.shell(s);
    for (const s of this.m.signs) this.sign(s);
  }

  // ------------------------------------------------------------------ byggnader

  private blocked(b: Building | null, x: number, y: number, z: number): boolean {
    for (const o of this.m.buildings) {
      if (o === b || o.yaw) continue;
      if (Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2 && y > o.y0 + o.lift - 0.1 && y < o.y0 + o.h) return true;
    }
    for (const s of this.m.shells) {
      const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z, lx = dx * c - dz * n, lz = dx * n + dz * c;
      if (Math.abs(lx) < s.w / 2 && Math.abs(lz) < s.d / 2 && y > s.y && y < s.y + s.h) return true;
    }
    return false;
  }

  building(b: Building): void {
    const ch = this.chunk(b.x, b.z), g = ch.geo, r = new Rng(b.seed);
    g.push().t(b.x, b.y0, b.z).ry(b.yaw);
    const sides: ['S' | 'E' | 'N' | 'W', number, number, number, number][] = [['S', -b.w / 2, b.d / 2, 0, b.w], ['E', b.w / 2, b.d / 2, HP, b.d], ['N', b.w / 2, -b.d / 2, Math.PI, b.w], ['W', -b.w / 2, -b.d / 2, -HP, b.d]];
    for (const [side, ox, oz, ry, len] of sides) {
      g.push().t(ox, 0, oz).ry(ry);
      this.facade(ch, b, side, len, r);
      g.pop();
    }
    this.roof(ch, b, r);
    g.pop();
  }

  /** En husfasad. Lokalt: x längs väggen från vänster sett utifrån, y upp, +z utåt. */
  private facade(ch: Chunk, b: Building, side: ShopFront['side'], len: number, r: Rng): void {
    const g = ch.geo, M0 = g.M.clone();
    const wallMat = b.style === 'brick' || (b.style === 'ind' && b.tint === 0x7f9a9c) ? 'brick' : b.style === 'falu' || b.style === 'boat' || b.style === 'barn' || b.style === 'villa' ? 'planks' : b.style === 'ind' ? 'corr' : b.style === 'modern' ? 'concrete' : 'plaster';
    const wall = () => g.m({ c: b.tint, l: wallMat, r: b.style === 'modern' ? 0.6 : 0.9 });
    const trim = () => g.m({ c: b.trim, l: 'plaster', r: 0.75 });
    const V = new THREE.Vector3();
    const world = (x: number, y: number, z: number) => V.set(x, y, z).applyMatrix4(M0);
    const blocked = (x: number, y: number) => { const p = world(x, y, 0.7); return this.blocked(b, p.x, p.y, p.z); };
    // Skyltar på den här fasaden: balkonger och fönster får inte skymma eller skymmas av dem
    const Mi = M0.clone().invert(), boards: { a: number; b: number; y0: number; y1: number }[] = [];
    for (const s of this.m.signs) { V.set(s.x, s.y, s.z).applyMatrix4(Mi); if (V.z < -0.4 || V.z > 2.6 || V.x < -1 || V.x > len + 1) continue; const w = s.st === 'blade' ? 0.35 : s.w / 2; boards.push({ a: V.x - w, b: V.x + w, y0: V.y - s.h / 2, y1: V.y + s.h / 2 }); }
    const signed = (cx: number, w: number, y0: number, y1: number, tol: number) => boards.some((q) => Math.min(q.b, cx + w / 2) - Math.max(q.a, cx - w / 2) > tol && Math.min(q.y1, y1) - Math.max(q.y0, y0) > tol);
    /** Lister och takfot ritas bara där fasaden är fri: ett grannhus eller en lokal kan stå dikt an, och då skulle de sticka in genom väggen. */
    const list = (y: number, e: number, rita: (w: number, x: number) => void) => { const n = Math.ceil(len / 0.5), ok = (x: number) => { const p = world(x, y, 0.2); return !this.blocked(b, p.x, p.y, p.z); }; let a = NaN; for (let i = 0; i <= n; i++) { const fri = i < n && ok(((i + 0.5) * len) / n); if (fri && Number.isNaN(a)) a = i === 0 ? (ok(-e) ? -e : 0) : (i * len) / n; if (!fri && !Number.isNaN(a)) { const z = i === n ? (ok(len + e) ? len + e : len) : (i * len) / n; rita(z - a, (a + z) / 2); a = NaN; } } };
    const ground = b.lift === 0;
    const rows: { y: number; h: number; k: number }[] = [];
    if (ground) rows.push({ y: 0, h: b.floors === 1 ? b.h : b.gh, k: 0 });
    const base = ground ? b.gh : b.lift;
    const nUp = ground ? b.floors - 1 : b.floors;
    for (let i = 0; i < nUp; i++) rows.push({ y: base + i * b.fh, h: b.fh, k: i + 1 });

    // Butiker mäts från väster/norr → räkna om till vänster-höger utifrån
    const shops = b.shops.filter((s) => s.side === side).map((s) => (side === 'E' || side === 'N' ? { ...s, a: len - s.b, b: len - s.a } : s)).sort((p, q) => p.a - q.a);

    const strip = (x0: number, x1: number, y0: number, y1: number) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) g.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], x0, y0, x1, y1, y0 < 0.05 ? 0.72 : 1, 1); };
    const revealC = shade(b.tint, 0.78);
    /** Vägg med hål i [x0,x1]×[y0,y1]; hålens smygar byggs inåt. */
    const holed = (x0: number, x1: number, y0: number, y1: number, holes: { a: number; b: number; y0: number; y1: number; dep: number }[]) => {
      wall();
      for (const h of holes) busy.push({ a: h.a - 0.12, b: h.b + 0.12, y0: h.y0 - 0.2, y1: h.y1 + 0.2 });
      const hs = holes.slice().sort((p, q) => p.a - q.a);
      let x = x0;
      for (const h of hs) {
        strip(x, h.a, y0, y1); strip(h.a, h.b, y0, h.y0); strip(h.a, h.b, h.y1, y1);
        x = h.b;
      }
      strip(x, x1, y0, y1);
      g.m({ c: revealC, l: wallMat === 'planks' ? 'grain' : 'plaster' });
      for (const h of hs) {
        const d = -h.dep;
        g.quad([h.a, h.y0, 0], [h.a, h.y0, d], [h.a, h.y1, d], [h.a, h.y1, 0]); g.quad([h.b, h.y0, d], [h.b, h.y0, 0], [h.b, h.y1, 0], [h.b, h.y1, d]);
        g.quad([h.a, h.y1, d], [h.b, h.y1, d], [h.b, h.y1, 0], [h.a, h.y1, 0], 0, 0, undefined, undefined, 0.6, 0.6); g.quad([h.a, h.y0, 0], [h.b, h.y0, 0], [h.b, h.y0, d], [h.a, h.y0, d]);
      }
    };

    const cottage = b.style === 'falu' || b.style === 'villa' || b.style === 'boat' || b.style === 'barn', busy: Rect[] = [...boards, ...shops.map((s) => ({ a: s.a - 0.2, b: s.b + 0.2, y0: 0, y1: b.gh + 0.3 }))];
    for (const row of rows) {
      const { y, h } = row;
      if (row.k === 0) {
        // --- Bottenvåning
        const holes: { a: number; b: number; y0: number; y1: number; dep: number }[] = [];
        const deco: (() => void)[] = [];
        for (const s of shops) this.shop(ch, b, s, h, holes, deco, r);
        const free: [number, number][] = []; let x = 0;
        for (const s of shops) { if (s.a - x > 1.6) free.push([x, s.a]); x = s.b; }
        if (len - x > 1.6) free.push([x, len]);
        if (b.style === 'church') { for (let i = 0; i < 3; i++) { const cx = len * (0.22 + i * 0.28); if (len > 10) { holes.push({ a: cx - 0.55, b: cx + 0.55, y0: 1.8, y1: 4.8, dep: 0.4 }); deco.push(() => { ch.win.add(g.M, cx, 1.8, -0.34, 1.1, 3, r.next() * 90, 0); trim(); g.box(1.5, 0.12, 0.2, 0.02, { x: cx, y: 1.68, z: 0.06 }); g.cyl(0.62, 0.62, 0.12, 16, { x: cx, y: 4.8, z: 0.06, rx: HP, a0: HP, a1: HP * 3, cap: 'none' }); }); } } }
        else if (b.style === 'barn' || b.style === 'boat') {
          if (side === (b.ridge === 'z' ? 'S' : 'E') || (side === 'N' && b.style === 'boat')) {
            const w = Math.min(len * 0.55, 3.6), dh = Math.min(h - 0.4, 3);
            deco.push(() => { const door = b.style === 'boat' ? shade(b.tint, 0.62) : 0x4a3a2e; g.m({ c: door, l: 'planks' }); g.box(w, dh, 0.08, 0.01, { x: len / 2, y: 0.05, z: 0.04 }); trim(); for (const sx of [-1, 1]) { g.box(0.12, dh, 0.05, 0.01, { x: len / 2 + sx * (w / 2 - 0.02), y: 0.05, z: 0.1 }); } g.box(w + 0.2, 0.14, 0.06, 0.01, { x: len / 2, y: dh + 0.02, z: 0.1 }); g.box(0.1, dh - 0.1, 0.04, 0, { x: len / 2, y: 0.1, z: 0.09 }); for (const sx of [-1, 1]) g.box(0.1, Math.hypot(w / 2, dh) * 0.9, 0.03, 0, { x: len / 2 + (sx * w) / 4, y: 0.24, z: 0.09, rz: sx * Math.atan2(w / 2, dh) }); });
          }
        } else if (b.style === 'ind' && !shops.length) {
          for (let cx = 2; cx < len - 1.4; cx += 3.6) { const wy = h - 1.7; if (wy < 1.6) break; if (blocked(cx, wy)) continue; holes.push({ a: cx - 0.9, b: cx + 0.9, y0: wy, y1: wy + 1, dep: 0.12 }); deco.push(() => { ch.win.add(g.M, cx, wy, -0.1, 1.8, 1, r.next() * 90, 0); g.m({ c: 0x2f3438, l: 'metal', r: 0.5 }); g.box(0.05, 1, 0.05, 0, { x: cx, y: wy, z: -0.07 }); g.box(1.8, 0.05, 0.05, 0, { x: cx, y: wy + 0.5, z: -0.07 }); }); }
          if (len > 5 && !blocked(len / 2, 1)) deco.push(() => this.steelDoor(g, len / 2 + 1.2, 0));
        } else for (const [a, e] of free) {
          const L0 = e - a; if (blocked((a + e) / 2, 1.5)) continue;
          const hasDoor = L0 > 3 && !cottage ? true : cottage && side === 'S';
          const pitch = cottage ? 2.5 : 2.7, n = Math.max(1, Math.floor((L0 - 0.8) / pitch)), dI = hasDoor ? Math.floor(n / 2) : -1;
          for (let i = 0; i < n; i++) {
            const cx = a + ((i + 0.5) * L0) / n; if (blocked(cx, 1.5)) continue;
            if (i === dI) {
              const dw = cottage ? 1.05 : 1.5, dh = cottage ? 2.12 : 2.5; holes.push({ a: cx - dw / 2, b: cx + dw / 2, y0: 0, y1: dh, dep: 0.22 });
              deco.push(() => this.frontDoor(ch, b, cx, dw, dh, cottage, r));
            } else {
              const ww = cottage ? 1.05 : 1.25, wh = cottage ? 1.25 : 1.6, wy = cottage ? 0.95 : 1.15; holes.push({ a: cx - ww / 2, b: cx + ww / 2, y0: wy, y1: wy + wh, dep: 0.16 });
              deco.push(() => this.window(ch, b, cx, wy, ww, wh, r, cottage, true));
            }
          }
        }
        holed(0, len, 0, h, holes);
        for (const f of deco) f();
        // Sockel
        if (b.style !== 'ind') { g.m({ c: cottage ? 0x8d8b86 : shade(b.tint, 0.5), l: cottage ? 'rock' : 'concrete', r: 0.85 }); const ph = cottage ? 0.38 : 0.55; let px = 0; const cut = holes.filter((q) => q.y0 < ph).sort((p, q) => p.a - q.a); for (const q of [...cut, { a: len, b: len }]) { if (q.a - px > 0.05) g.box(q.a - px, ph, 0.1, 0.02, { x: (px + q.a) / 2, z: 0.03, skip: 'bn' }); px = q.b; } }
        if (nUp > 0 && b.style !== 'ind') { trim(); list(h - 0.1, 0.05, (w, x) => { g.box(w, 0.3, 0.2, 0.03, { x, y: h - 0.32, z: 0.05, skip: 'n' }); g.box(w + 0.1, 0.1, 0.32, 0.02, { x, y: h - 0.02, z: 0.05, skip: 'n' }); }); }
      } else {
        // --- Övriga våningar
        const modern = b.style === 'modern', funkis = b.style === 'funkis';
        const holes: { a: number; b: number; y0: number; y1: number; dep: number }[] = [];
        const deco: (() => void)[] = [];
        if (modern) {
          const wy = y + 0.75, wh = h - 1.05, n = Math.max(1, Math.round((len - 0.8) / 2.6)), pw = (len - 0.8) / n;
          for (let i = 0; i < n; i++) {
            const cx = 0.4 + (i + 0.5) * pw; if (blocked(cx, wy + 0.5) || signed(cx, pw - 0.32, wy, wy + wh, 0.45)) continue;
            holes.push({ a: cx - pw / 2 + 0.16, b: cx + pw / 2 - 0.16, y0: wy, y1: wy + wh, dep: 0.24 });
            deco.push(() => { ch.win.add(g.M, cx, wy, -0.22, pw - 0.32, wh, r.next() * 90, 0); g.m({ c: 0x23292f, l: 'metal', r: 0.4, m: true }); g.box(0.07, wh, 0.09, 0, { x: cx + pw * 0.12, y: wy, z: -0.17, skip: 'nbt' }); g.box(pw - 0.32, 0.07, 0.09, 0, { x: cx, y: wy + wh * 0.72, z: -0.17, skip: 'new' }); });
          }
          deco.push(() => { g.m({ c: shade(b.tint, 1.18), l: 'concrete', r: 0.6 }); list(y + h - 0.1, 0.04, (w, x) => g.box(w, 0.34, 0.16, 0.02, { x, y: y + h - 0.24, z: 0.05, skip: 'n' })); });
        } else {
          const pitch = cottage ? 2.4 : funkis ? 3.1 : 2.55, n = Math.max(1, Math.floor((len - 0.9) / pitch)), pw = len / n;
          for (let i = 0; i < n; i++) {
            const cx = (i + 0.5) * pw; const ww = funkis ? 1.75 : cottage ? 1.0 : 1.12, wh = funkis ? 1.35 : cottage ? 1.2 : 1.72, wy = y + (funkis ? 0.95 : cottage ? 0.85 : 0.72);
            if (blocked(cx, wy + 0.5) || signed(cx, ww, wy, wy + wh, 0.3)) continue;
            const balc = !cottage && row.k >= 1 && row.k <= nUp && (funkis ? i % 2 === 1 : b.style === 'plaster' && n >= 4 && (i === 1 || i === n - 2) && row.k < nUp) && !blocked(cx, wy - 0.4) && !signed(cx, funkis ? 2.7 : 2, y - 0.45, y + 1.15, 0);
            const h0 = balc ? y + 0.12 : wy; holes.push({ a: cx - ww / 2, b: cx + ww / 2, y0: h0, y1: wy + wh, dep: 0.16 });
            deco.push(() => { this.window(ch, b, cx, h0, ww, wy + wh - h0, r, cottage, false, row.k === 1 && b.style === 'plaster'); if (balc) busy.push({ a: cx - 1.5, b: cx + 1.5, y0: y - 0.5, y1: y + 1.2 }); if (balc) this.balcony(g, ch.fol, b, cx, y, funkis ? 2.7 : 2, funkis, r); });
          }
        }
        holed(0, len, y, y + h, holes);
        for (const f of deco) f();
      }
    }
    // Hörn, stuprör, takfot
    const H = b.h;
    // Klätterväxter där väggen är fri från dörrar och skyltfönster
    if (ground && b.style !== 'modern' && b.style !== 'funkis' && b.style !== 'church' && b.style !== 'barn') {
      const q = new Rng(b.seed * 5 + 'SENW'.indexOf(side) * 97 + 11), free = (x: number) => !blocked(x, 1) && !busy.some((h) => h.y0 < 1.4 && x > h.a - 0.25 && x < h.b + 0.25);
      if (q.chance(cottage ? 0.42 : 0.4)) { const X: number[] = []; for (let x = 0.4; x < len - 1.1; x += 0.35) if (free(x)) X.push(x); const e = X.filter((x) => x < 1.4 || x > len - 2.2), x = e.length ? q.pick(e) : X.length ? q.pick(X) : -1; if (x > 0) climb(g, ch.fol, q, { x, len, no: busy, h: cottage ? H - 0.15 : Math.min(H - 0.9, q.range(5.5, 11.5)), slag: cottage ? q.pick([2, 2, 1, 0]) : q.pick([0, 0, 1, 3]), n: cottage ? 3 : 6, w: cottage ? 2 : 3.2 }); }
    }
    if (cottage) { trim(); for (const x of [0.07, len - 0.07]) g.box(0.17, H, 0.05, 0.01, { x, z: 0.03, skip: 'bn' }); if (b.style !== 'boat') { g.m({ c: shade(b.tint, 0.94), l: 'planks' }); } }
    else if (b.style === 'plaster') { trim(); for (const x of [0.2, len - 0.2]) for (let y = (ground ? b.gh : b.lift) + 0.1, i = 0; y < H - 0.6; y += 0.62, i++) g.box(i % 2 ? 0.4 : 0.56, 0.52, 0.07, 0.02, { x: x < 1 ? (i % 2 ? 0.2 : 0.28) : len - (i % 2 ? 0.2 : 0.28), y, z: 0.03, skip: 'nb' }); }
    else if (b.style === 'brick' && b.floors > 1) { g.m({ c: shade(b.tint, 0.8), l: 'brick' }); for (const x of [0.25, len - 0.25]) g.box(0.5, H, 0.12, 0.01, { x, z: 0.04, skip: 'bn' }); list(H - 0.8, 0, (w, x) => g.box(w, 0.22, 0.14, 0.02, { x, y: H - 0.9, z: 0.05, skip: 'n' })); }
    if (!blocked(len - 0.5, 2.2) && b.style !== 'church' && b.style !== 'modern') { g.m({ c: cottage ? 0xd8d4ca : shade(b.trim, 0.55), l: 'metal', r: 0.5 }); g.cyl(0.055, 0.055, H - 0.15, 6, { x: len - (cottage ? 0.32 : 0.72), y: 0.05, z: 0.12, cap: 'none' }); for (let y = 1.4; y < H; y += 2.6) g.cyl(0.075, 0.075, 0.09, 6, { x: len - (cottage ? 0.32 : 0.72), y, z: 0.12 }); }
    const flat = b.roof === 'flat' || b.roof === 'saw';
    if (!cottage && b.style !== 'church') { trim(); if (flat) { g.m({ c: b.style === 'modern' ? shade(b.tint, 1.15) : b.trim, l: 'concrete', r: 0.7 }); list(H + 0.3, 0.08, (w, x) => g.box(w, 0.18, 0.42, 0.03, { x, y: H + (b.style === 'ind' ? 0.25 : 0.62), z: -0.08 })); wall(); strip(0, len, H, H + (b.style === 'ind' ? 0.27 : 0.64)); } else { list(H - 0.25, 0.3, (w, x) => { g.box(w - 0.3, 0.16, 0.3, 0.03, { x, y: H - 0.42, z: 0.1, skip: 'n' }); g.box(w, 0.2, 0.52, 0.04, { x, y: H - 0.2, z: 0.16, skip: 'n' }); for (let k = Math.ceil((x - w / 2 + 0.3) / 0.62); k * 0.62 + 0.3 < x + w / 2 - 0.3; k++) g.box(0.13, 0.17, 0.2, 0.01, { x: k * 0.62 + 0.3, y: H - 0.38, z: 0.24, skip: 'nt' }); }); } }
  }

  private steelDoor(g: Geo, x: number, z: number) {
    g.m({ c: 0x4d5a62, l: 'metal', r: 0.55 }); g.box(1, 2.15, 0.07, 0.015, { x, y: 0.02, z: z + 0.03 }); g.m({ c: 0x2c3236, l: 'metal', r: 0.5 }); g.box(1.16, 0.09, 0.12, 0.01, { x, y: 2.17, z: z + 0.04 }); for (const s of [-1, 1]) g.box(0.09, 2.2, 0.12, 0.01, { x: x + s * 0.54, z: z + 0.04 }); g.m({ c: 0xc9ced2, l: 'metal', m: true, r: 0.3 }); g.box(0.16, 0.035, 0.05, 0.01, { x: x + 0.36, y: 1.05, z: z + 0.09 });
  }

  private frontDoor(ch: Chunk, b: Building, cx: number, w: number, h: number, cottage: boolean, r: Rng) {
    const g = ch.geo; const c = r.pick([0x2f5d50, 0x5b2f33, 0x2f435d, 0x6a4a2a, 0x7a3b2a, 0x35465a, 0x3d4a35]);
    g.m({ c, l: 'grain', r: 0.55 }); g.box(w, h, 0.07, 0.01, { x: cx, z: -0.16 });
    const n = w > 1.2 ? 2 : 1; for (let i = 0; i < n; i++) { const px = cx + (n === 2 ? (i - 0.5) * w * 0.5 : 0), pw = (w / n) * 0.7; g.m({ c: shade(c, 0.8), l: 'grain', r: 0.6 }); g.box(pw, h * 0.3, 0.04, 0.02, { x: px, y: h * 0.08, z: -0.11 }); ch.win.add(g.M, px, h * 0.45, -0.118, pw, h * 0.42, r.next() * 90, 0); g.m({ c: shade(c, 1.12), l: 'grain' }); g.box(pw + 0.06, 0.05, 0.05, 0, { x: px, y: h * 0.66, z: -0.1 }); }
    g.m({ c: b.trim, l: 'plaster', r: 0.75 }); for (const s of [-1, 1]) g.box(0.15, h + 0.06, 0.08, 0.015, { x: cx + s * (w / 2 + 0.07), z: 0.03, skip: 'bn' }); g.box(w + 0.5, 0.18, cottage ? 0.1 : 0.2, 0.02, { x: cx, y: h, z: 0.05, skip: 'n' });
    if (!cottage) { g.box(w + 0.7, 0.07, 0.34, 0.02, { x: cx, y: h + 0.2, z: 0.08, skip: 'n' }); }
    g.m({ c: 0xd9b45a, l: 'metal', m: true, r: 0.3 }); g.box(0.05, 0.26, 0.06, 0.01, { x: cx + (n === 2 ? 0.07 : w * 0.38), y: h * 0.42, z: -0.09 });
    g.m({ c: 0x8d8b86, l: 'concrete' }); g.box(w + 0.7, 0.13, 0.75, 0.02, { x: cx, z: 0.36, skip: 'b' });
    if (cottage) { // förstukvist
      g.m({ c: b.trim, l: 'grain' }); for (const s of [-1, 1]) g.box(0.1, 2.3, 0.1, 0.01, { x: cx + s * 0.8, z: 0.95 }); g.m({ c: b.roofTint, l: 'tiles' });
      g.quad([cx - 1.05, 2.25, 1.15], [cx, 2.8, 1.15], [cx, 2.8, 0], [cx - 1.05, 2.25, 0]); g.quad([cx, 2.8, 1.15], [cx + 1.05, 2.25, 1.15], [cx + 1.05, 2.25, 0], [cx, 2.8, 0]); g.m({ c: b.trim, l: 'planks' }); g.triP([cx - 0.9, 2.3, 1.05], [cx + 0.9, 2.3, 1.05], [cx, 2.76, 1.05]);
    }
    g.m({ c: 0xffd9a0, e: 4, f: FL_NIGHT }); g.sphere(0.09, 8, { x: cx + w / 2 + 0.34, y: h * 0.82, z: 0.16 }); g.m({ c: 0x2b2f33, l: 'metal', r: 0.5 }); g.box(0.1, 0.08, 0.16, 0.01, { x: cx + w / 2 + 0.34, y: h * 0.86, z: 0.09 });
  }

  /** Ett fönster med karm, spröjs, bänk och ibland fönsterluckor/blomlåda. */
  private window(ch: Chunk, b: Building, cx: number, y: number, w: number, h: number, r: Rng, cottage: boolean, ground: boolean, fancy = false) {
    const g = ch.geo; ch.win.add(g.M, cx, y, -0.13, w, h, r.next() * 90, 0);
    const fc = b.style === 'brick' ? 0xe9e4d8 : b.style === 'funkis' ? 0x6a5846 : 0xf7f4ec;
    g.m({ c: fc, l: 'grain', r: 0.6 });
    const t = 0.07, z = -0.09; g.box(w, t, 0.08, 0, { x: cx, y, z, skip: 'nbew' }); g.box(w, t, 0.08, 0, { x: cx, y: y + h - t, z, skip: 'ntew' }); for (const s of [-1, 1]) g.box(t, h, 0.08, 0, { x: cx + s * (w / 2 - t / 2), y, z, skip: 'nbt' });
    g.box(0.05, h, 0.06, 0, { x: cx, y, z, skip: 'nbt' }); if (b.style !== 'funkis') { g.box(w, 0.05, 0.06, 0, { x: cx, y: y + h * (cottage ? 0.5 : 0.68), z, skip: 'new' }); if (cottage && h > 1) g.box(w, 0.035, 0.05, 0, { x: cx, y: y + h * 0.25, z, skip: 'new' }); }
    g.m({ c: b.trim, l: 'plaster', r: 0.75 });
    if (b.style !== 'funkis') { for (const s of [-1, 1]) g.box(0.13, h + 0.08, 0.07, 0.01, { x: cx + s * (w / 2 + 0.06), y: y - 0.04, z: 0.03, skip: 'nb' }); g.box(w + 0.38, 0.16, 0.1, 0.015, { x: cx, y: y + h, z: 0.04, skip: 'n' }); }
    g.box(w + 0.34, 0.08, 0.2, 0.015, { x: cx, y: y - 0.08, z: 0.07, skip: 'n' });
    if (fancy) { g.box(w + 0.6, 0.09, 0.26, 0.02, { x: cx, y: y + h + 0.2, z: 0.08, skip: 'n' }); g.triP([cx - w / 2 - 0.22, y + h + 0.29, 0.1], [cx + w / 2 + 0.22, y + h + 0.29, 0.1], [cx, y + h + 0.58, 0.1]); }
    if (cottage && b.style === 'villa' && r.chance(0.6)) { g.m({ c: shade(b.tint, 0.55), l: 'planks' }); for (const s of [-1, 1]) g.box(0.42, h, 0.05, 0.01, { x: cx + s * (w / 2 + 0.34), y, z: 0.04, skip: 'n' }); }
    if (!ground && r.chance(cottage ? 0.2 : 0.16)) { g.m({ c: 0x6b4a32, l: 'grain' }); g.box(w * 0.9, 0.2, 0.22, 0.02, { x: cx, y: y - 0.02, z: 0.16 }); tuft(g, ch.fol, r, { x: cx, y: y + 0.2, z: 0.18, rx: w * 0.44, ry: 0.13, rz: 0.13, s: 0.1 }); const bc = r.pick([0xe0484f, 0xf2b63c, 0xe86fa8, 0xffffff, 0x9a6fe0]); for (let i = 0; i < 7; i++) { const a = r.range(-0.3, 1); bloom(g, cx + ((i + 0.5) / 7 - 0.5) * w * 0.84, y + 0.24 + Math.max(0, 0.1 * (1 - a)), 0.2 + 0.1 * a, 0.045, i % 3 ? bc : 0xfff2d8, r.range(-0.3, 0.3), 1 - a * 0.6, 0.35 + a); } }
    if (!ground && !cottage && r.chance(0.06)) { g.m({ c: 0xd8dcdc, l: 'metal', r: 0.55 }); g.box(0.8, 0.55, 0.36, 0.03, { x: cx, y: y - 0.72, z: 0.24 }); g.m({ c: 0x33393d, l: 'mesh', r: 0.6 }); g.cyl(0.2, 0.2, 0.03, 12, { x: cx - 0.12, y: y - 0.44, z: 0.42, rx: HP }); }
  }

  private balcony(g: Geo, F: Leaf, b: Building, cx: number, y: number, w: number, solid: boolean, r: Rng) {
    g.m({ c: solid ? 0xcfcac0 : b.trim, l: 'concrete', r: 0.8 }); g.box(w, 0.14, 1.05, 0.02, { x: cx, y: y - 0.06, z: 0.5, skip: 'n' });
    if (solid) { g.m({ c: r.pick([0x4d7f8c, 0xb5583f, 0xc99a3c, 0x6f8f6a]), l: 'corr', r: 0.6 }); g.box(w, 0.88, 0.05, 0, { x: cx, y: y + 0.16, z: 1 }); for (const s of [-1, 1]) g.box(0.05, 0.88, 0.95, 0, { x: cx + s * (w / 2 - 0.03), y: y + 0.16, z: 0.5 }); g.m({ c: 0x4b4f52, l: 'metal', r: 0.5 }); g.box(w + 0.06, 0.05, 0.08, 0.01, { x: cx, y: y + 1.05, z: 1 }); }
    else { g.m({ c: 0x23262a, l: 'metal', r: 0.5 }); g.box(w, 0.05, 0.05, 0, { x: cx, y: y + 1, z: 0.98 }); g.box(w, 0.04, 0.04, 0, { x: cx, y: y + 0.14, z: 0.98 }); const n = Math.round(w / 0.14); for (let i = 0; i <= n; i++) g.box(0.022, 0.88, 0.022, 0, { x: cx - w / 2 + (i * w) / n, y: y + 0.14, z: 0.98, skip: 'bt' }); for (const s of [-1, 1]) { g.box(0.04, 0.04, 0.95, 0, { x: cx + s * (w / 2), y: y + 1, z: 0.5 }); for (let i = 0; i < 5; i++) g.box(0.022, 0.88, 0.022, 0, { x: cx + s * (w / 2), y: y + 0.14, z: 0.15 + i * 0.18, skip: 'bt' }); } g.m({ c: b.trim, l: 'plaster' }); for (const s of [-1, 1]) g.box(0.13, 0.34, 0.6, 0.02, { x: cx + s * w * 0.34, y: y - 0.4, z: 0.28, skip: 'n' }); }
    if (r.chance(0.5)) { tuft(g, F, r, { x: cx + w * 0.32, y: y + 0.56, z: 0.7, rx: 0.2, ry: 0.24, s: 0.12, c: r.chance(0.5) ? LOV : MORKT }); g.m({ c: 0xb5633f, l: 'ceramic' }); g.cyl(0.13, 0.17, 0.28, 8, { x: cx + w * 0.32, y: y + 0.08, z: 0.7 }); }
    if (r.chance(0.2)) { g.m({ c: r.pick([0x8a5fae, 0xd8543f, 0xe8e2d2, 0x3f7fae]), l: 'fabric', f: FL_WIND }); g.box(0.7, 0.8, 0.02, 0, { x: cx - w * 0.2, y: y + 0.22, z: 1.03 }); }
  }

  /** Butiksfront: skyltfönster, dörr, markis, skylt. */
  private shop(ch: Chunk, b: Building, s: ShopFront, h: number, holes: { a: number; b: number; y0: number; y1: number; dep: number }[], deco: (() => void)[], r: Rng) {
    const g = ch.geo, w = s.b - s.a, cx = (s.a + s.b) / 2;
    if (s.kind === 'gate') {
      holes.push({ a: s.a, b: s.b, y0: 0, y1: 4, dep: 0.3 });
      deco.push(() => { g.m({ c: 0x4e6a72, l: 'corr', r: 0.6 }); g.box(w, 4, 0.06, 0, { x: cx, z: -0.26 }); g.m({ c: 0xe0b02c, l: 'metal' }); for (const q of [s.a, s.b]) g.box(0.2, 1.2, 0.2, 0.02, { x: q, z: 0.1 }); g.m({ c: 0x343a3e, l: 'metal' }); g.box(w + 0.3, 0.3, 0.25, 0.02, { x: cx, y: 4, z: 0.05 }); });
      return;
    }
    const fc = r.pick([0x1f2c33, 0x3a1f22, 0x24352c, 0x2a2438, 0x4a3420, 0x16202a, 0x5a2430]);
    const top = Math.min(h - 0.95, 2.95), base = 0.5;
    const doorW = 1.15, doorLeft = r.chance(0.5), dx = w < 5 ? (doorLeft ? s.a + 0.75 : s.b - 0.75) : cx + r.range(-0.3, 0.3);
    const parts: [number, number, boolean][] = [];
    if (dx - doorW / 2 - s.a > 0.7) parts.push([s.a + 0.16, dx - doorW / 2 - 0.12, false]); parts.push([dx - doorW / 2, dx + doorW / 2, true]); if (s.b - dx - doorW / 2 > 0.7) parts.push([dx + doorW / 2 + 0.12, s.b - 0.16, false]);
    for (const [a, e, dr] of parts) holes.push({ a, b: e, y0: dr ? 0 : base, y1: top, dep: dr ? 0.5 : 0.18 });
    const seed = r.next() * 90;
    deco.push(() => {
      // Snickerier runt fönstren
      for (const [a, e, dr] of parts) {
        const m = (a + e) / 2, ww = e - a;
        if (dr) {
          g.m({ c: fc, l: 'grain', r: 0.5 }); g.box(ww, 0.35, 0.06, 0.01, { x: m, z: -0.45 }); for (const q of [-1, 1]) g.box(0.12, top, 0.07, 0.01, { x: m + q * (ww / 2 - 0.06), z: -0.45 }); g.box(ww, 0.14, 0.07, 0.01, { x: m, y: top - 0.6, z: -0.45 }); ch.win.add(g.M, m, 0.35, -0.46, ww - 0.2, top - 0.35, seed + 3, 1, s.c);
          g.m({ c: 0xd9b45a, l: 'metal', m: true, r: 0.3 }); g.box(0.05, 0.7, 0.06, 0.01, { x: m + ww * 0.32, y: 0.9, z: -0.39 }); g.m({ c: 0x50545a, l: 'rubber' }); g.box(ww - 0.1, 0.02, 0.8, 0, { x: m, y: 0, z: 0.1, skip: 'b' });
        } else {
          ch.win.add(g.M, m, base, -0.15, ww, top - base, seed + m, 2 + (GOODS[s.name] ?? 0), s.c); g.m({ c: fc, l: 'grain', r: 0.5 }); const n = Math.max(1, Math.round(ww / 1.7)); for (let i = 0; i <= n; i++) g.box(0.08, top - base, 0.09, 0, { x: a + (i * ww) / n, y: base, z: -0.1, skip: 'bt' }); g.box(ww, 0.09, 0.12, 0, { x: m, y: base, z: -0.08 }); g.box(ww, 0.08, 0.1, 0, { x: m, y: top - 0.55, z: -0.1 });
          g.m({ c: shade(fc, 1.08), l: 'grain', r: 0.55 }); g.box(ww + 0.06, base, 0.1, 0.02, { x: m, z: 0.03, skip: 'n' }); const k = Math.max(1, Math.round(ww / 1)); g.m({ c: shade(fc, 0.75), l: 'grain' }); for (let i = 0; i < k; i++) g.box(ww / k - 0.2, base - 0.18, 0.03, 0.01, { x: a + ((i + 0.5) * ww) / k, y: 0.1, z: 0.085, skip: 'n' });
        }
      }
      g.m({ c: fc, l: 'grain', r: 0.5 }); for (const q of [s.a + 0.03, s.b - 0.03]) g.box(0.24, top + 0.5, 0.14, 0.02, { x: q, z: 0.05, skip: 'nb' });
      g.box(w + 0.2, 0.62, 0.16, 0.03, { x: cx, y: top, z: 0.06, skip: 'n' }); g.box(w + 0.36, 0.09, 0.3, 0.02, { x: cx, y: top + 0.62, z: 0.08, skip: 'n' });
      // Skylt på bandet
      const glow = ['bar', 'pizza', 'tattoo', 'cinema', 'hotel', 'pawn'].includes(s.kind) || r.chance(0.35);
      if (s.name) { const sh = 0.5, sw = Math.min(w - 0.5, s.name.length * 0.36 + 0.3); const a = this.signs.get({ txt: s.name, st: glow ? 'neon' : 'plate', w: sw, h: sh, c: glow ? s.c : 0xf4e8cc, c2: 0 }); g.push().t(cx, top + 0.31, 0.155); ch.sig.add(g.M, sw, sh, a, glow ? neon(s.c, 2.9) : 0.6, 0, !glow); g.pop(); }
      // Markis
      if (r.chance(0.62) && s.kind !== 'hotel' && s.kind !== 'cinema') {
        const c1 = r.pick([0xb9382f, 0x2f6f5a, 0x28527a, 0xd08a2c, 0x7a2f4a, 0x3a3f45]), c2 = 0xf1ead8, dep = r.range(1.0, 1.35), yT = top - 0.05, yB = yT - 0.55, n = Math.max(3, Math.round(w / 0.42)), sw = (w - 0.1) / n;
        for (let i = 0; i < n; i++) { const x0 = s.a + 0.05 + i * sw, x1 = x0 + sw; g.m({ c: i % 2 ? c2 : c1, l: 'fabric', r: 0.95, f: FL_NOWET }); g.quad([x0, yB, dep], [x1, yB, dep], [x1, yT, 0.14], [x0, yT, 0.14]); g.quad([x1, yB, dep], [x0, yB, dep], [x0, yT, 0.14], [x1, yT, 0.14], 0, 0, undefined, undefined, 0.6, 0.6); g.quad([x0, yB - 0.2, dep + 0.01], [x1, yB - 0.2, dep + 0.01], [x1, yB, dep], [x0, yB, dep]); g.quad([x1, yB - 0.2, dep], [x0, yB - 0.2, dep], [x0, yB, dep - 0.01], [x1, yB, dep - 0.01], 0, 0, undefined, undefined, 0.6, 0.6); }
      }
      if (s.kind === 'hotel' || s.kind === 'cinema') { g.m({ c: 0x20242a, l: 'metal', r: 0.4 }); g.box(w, 0.34, 2, 0.04, { x: cx, y: top + 0.75, z: 1 }); g.m({ c: 0xffe3a8, e: 5, f: FL_NIGHT }); const k = Math.round(w / 0.5); for (let i = 0; i < k; i++) { const x = s.a + ((i + 0.5) * w) / k; g.sphere(0.055, 6, { x, y: top + 0.74, z: 1.96, flat: true }); g.sphere(0.055, 6, { x, y: top + 0.74, z: 1, flat: true }); } }
      // Lampor över skylten
      if (!glow) for (let i = 0; i < Math.max(2, Math.round(w / 2)); i++) { const x = s.a + ((i + 0.5) * w) / Math.max(2, Math.round(w / 2)); g.m({ c: 0x23272b, l: 'metal', r: 0.5 }); g.tube([[x, top + 0.72, 0.1], [x, top + 0.9, 0.25], [x, top + 0.84, 0.42]], 0.016, 5); g.cyl(0.09, 0.03, 0.1, 8, { x, y: top + 0.72, z: 0.44, cap: 'top' }); g.m({ c: 0xffe0b0, e: 5, f: FL_NIGHT }); g.sphere(0.045, 6, { x, y: top + 0.74, z: 0.44, flat: true }); }
      if (r.chance(0.4)) { const px = s.a + (doorLeft ? w * 0.75 : w * 0.25); g.m({ c: 0x3a2c22, l: 'grain' }); g.box(0.55, 0.9, 0.05, 0.01, { x: px, y: 0.05, z: 0.95, rx: -0.18 }); g.m({ c: 0x1d2a26, r: 0.95 }); g.box(0.46, 0.7, 0.02, 0, { x: px, y: 0.15, z: 0.985, rx: -0.18 }); g.push().t(px, 0.15, 0.985).rx(-0.18).t(0, 0.35, 0.014); ch.sig.add(g.M, 0.42, 0.64, this.chalk(s), 0.12, 0, true); g.pop(); }
    });
  }

  /** Krittexten på butikens gatupratare. */
  private chalk(s: ShopFront) {
    const [a, b] = CHALK[s.name] ?? (s.kind === 'bar' ? ['HAPPY HOUR', '16–19'] : ['ÖPPET', 'KOM IN!']);
    return this.signs.draw('krita' + a + b, 200, 305, (x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; const line = (t: string, y: number, px: number, c: string) => { x.font = `${px}px "Permanent Marker"`; const k = Math.min(1, (w - 16) / x.measureText(t).width); x.font = `${px * k}px "Permanent Marker"`; x.fillStyle = c; x.fillText(t, w / 2, y); }; line(a!, 62, 46, '#f6f2e4'); line(b!, 236, 62, '#ffd86a'); x.strokeStyle = '#f6f2e4'; x.lineWidth = 3; x.beginPath(); x.moveTo(22, 100); for (let i = 0; i <= 26; i++) x.lineTo(22 + i * 6, 100 + Math.sin(i * 1.3) * 3); x.stroke();
      x.strokeStyle = '#ff9d8a'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); if (s.kind === 'bar') { x.moveTo(68, 122); x.lineTo(100, 156); x.lineTo(132, 122); x.closePath(); x.moveTo(100, 156); x.lineTo(100, 188); x.moveTo(80, 190); x.lineTo(120, 190); } else { x.moveTo(100, 188); x.bezierCurveTo(50, 150, 74, 112, 100, 138); x.bezierCurveTo(126, 112, 150, 150, 100, 188); } x.stroke(); });
  }

  // ------------------------------------------------------------------ tak

  private roof(ch: Chunk, b: Building, r: Rng): void {
    const g = ch.geo, H = b.h; let hw = b.w / 2, hd = b.d / 2;
    const cottage = b.style === 'falu' || b.style === 'villa' || b.style === 'boat' || b.style === 'barn' || b.style === 'church';
    const tl = b.style === 'church' || b.style === 'ind' || (b.style === 'plaster' && b.roofTint === 0x33383f) || b.roofTint === 0x5f8f7f ? 'seam' : 'tiles';
    const tile = () => g.m({ c: b.roofTint, l: tl, r: tl === 'seam' ? 0.5 : 0.85 });
    const wallM = () => g.m({ c: b.tint, l: b.style === 'brick' ? 'brick' : cottage && b.style !== 'church' ? 'planks' : b.style === 'ind' ? 'corr' : 'plaster' });
    if (b.roof === 'flat') {
      const y = H + (b.style === 'ind' ? 0.05 : 0.1); g.m({ c: 0x55585c, l: 'gravel', r: 0.95 }); g.quad([-hw, y, hd], [hw, y, hd], [hw, y, -hd], [-hw, y, -hd]);
      const ph = b.style === 'ind' ? 0.22 : 0.54; g.m({ c: shade(b.tint, 0.85), l: 'concrete' }); g.quad([hw - 0.28, y, hd - 0.28], [-hw + 0.28, y, hd - 0.28], [-hw + 0.28, y + ph, hd - 0.28], [hw - 0.28, y + ph, hd - 0.28]); g.quad([-hw + 0.28, y, -hd + 0.28], [hw - 0.28, y, -hd + 0.28], [hw - 0.28, y + ph, -hd + 0.28], [-hw + 0.28, y + ph, -hd + 0.28]); g.quad([hw - 0.28, y, -hd + 0.28], [hw - 0.28, y, hd - 0.28], [hw - 0.28, y + ph, hd - 0.28], [hw - 0.28, y + ph, -hd + 0.28]); g.quad([-hw + 0.28, y, hd - 0.28], [-hw + 0.28, y, -hd + 0.28], [-hw + 0.28, y + ph, -hd + 0.28], [-hw + 0.28, y + ph, hd - 0.28]);
      if (b.w * b.d > 60) {
        const n = Math.min(5, Math.floor((b.w * b.d) / 60));
        for (let i = 0; i < n; i++) { const x = r.range(-hw + 1.6, hw - 1.6), z = r.range(-hd + 1.6, hd - 1.6); const k = r.int(0, 3); g.push().t(x, y, z).ry(r.pick([0, HP]));
          if (k === 0) { g.m({ c: 0xb9bfc2, l: 'metal', r: 0.5 }); g.box(1.7, 1, 1.1, 0.04); g.m({ c: 0x30363a, l: 'metal' }); g.cyl(0.4, 0.4, 0.08, 14, { x: -0.35, y: 1 }); g.cyl(0.4, 0.4, 0.08, 14, { x: 0.5, y: 1 }); }
          else if (k === 1) { g.m({ c: 0x9aa2a6, l: 'seam', r: 0.45 }); g.cyl(0.2, 0.2, 1.2, 10); g.cyl(0.34, 0.1, 0.24, 10, { y: 1.2 }); }
          else if (k === 2) { g.m({ c: 0x8c9296, l: 'corr' }); g.box(2.2, 2.1, 2, 0.03); g.m({ c: 0x4d5a62, l: 'metal' }); g.box(0.8, 1.8, 0.05, 0.01, { z: 1.02 }); }
          else { g.m({ c: 0xdfe3e4, l: 'metal', r: 0.4 }); g.cyl(0.06, 0.06, 1.1, 6); g.push().t(0, 1.1, 0.1).rx(-0.7).sphere(0.5, 12, { sy: 0.35 }).pop(); }
          g.pop(); }
      }
      if (b.floors >= 7) { g.m({ c: 0x55606a, l: 'metal' }); g.cyl(0.05, 0.03, 6, 6, { x: hw - 2, y, z: -hd + 2 }); g.m({ c: 0xff2a20, e: 7 }); g.sphere(0.12, 8, { x: hw - 2, y: y + 6, z: -hd + 2 }); g.m({ c: 0x6d5a48, l: 'planks' }); g.push().t(-hw + 3, y, -hd + 3); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) g.box(0.14, 1.8, 0.14, 0, { x, z }); g.cyl(1.4, 1.4, 2.2, 14, { y: 1.8 }); g.m({ c: 0x4a4e52, l: 'seam' }); g.cyl(1.55, 0.05, 0.9, 14, { y: 4, cap: 'none' }); g.pop(); }
      return;
    }
    if (b.roof === 'saw') {
      const n = 4, sw = b.w / n; for (let i = 0; i < n; i++) { const x0 = -hw + i * sw, x1 = x0 + sw; tile(); g.quad([x0, H, hd], [x1, H + 2, hd], [x1, H + 2, -hd], [x0, H, -hd]); wallM(); g.triP([x0, H, hd], [x1, H, hd], [x1, H + 2, hd]); g.triP([x1, H, -hd], [x0, H, -hd], [x1, H + 2, -hd]); g.m({ c: 0x2c3438, l: 'metal' }); g.quad([x1, H, hd], [x1, H, -hd], [x1, H + 2, -hd], [x1, H + 2, hd]); g.push().t(x1, 0, 0).ry(HP); for (let k = 0; k < 4; k++) ch.win.add(g.M, ((k - 1.5) * b.d) / 4, H + 0.3, 0.02, b.d / 4 - 0.4, 1.4, r.next() * 90, 0); g.pop(); }
      return;
    }
    const zr = b.ridge === 'z'; if (zr) { g.push().ry(HP); [hw, hd] = [hd, hw]; } // räkna alltid som om nocken går längs x
    const ov = cottage ? 0.45 : 0.3;
    if (b.roof === 'gable') {
      const rise = hd * (b.style === 'church' ? 1.25 : b.style === 'boat' ? 0.95 : cottage ? 0.85 : 0.72), t = 0.16, ey = H - (rise / hd) * ov;
      tile(); const X = hw + ov, Z = hd + ov, sl = Math.hypot(Z, H + rise - ey);
      g.quad([-X, ey, Z], [X, ey, Z], [X, H + rise, 0], [-X, H + rise, 0], -X, 0, X, sl, 1, 1); g.quad([X, ey, -Z], [-X, ey, -Z], [-X, H + rise, 0], [X, H + rise, 0], -X, 0, X, sl);
      g.m({ c: shade(b.trim, 0.8), l: 'planks', r: 0.8 }); g.quad([X, ey - t, Z], [-X, ey - t, Z], [-X, H + rise - t, 0], [X, H + rise - t, 0], 0, 0, undefined, undefined, 0.5, 0.5); g.quad([-X, ey - t, -Z], [X, ey - t, -Z], [X, H + rise - t, 0], [-X, H + rise - t, 0], 0, 0, undefined, undefined, 0.5, 0.5);
      g.m({ c: cottage ? 0xf4f0e6 : b.trim, l: 'grain', r: 0.7 }); for (const s of [1, -1]) for (const q of [1, -1]) { const x = s * X; const a = [x, ey - t, q * Z], c = [x, H + rise - t, 0], d = [x, H + rise + 0.03, 0], e = [x, ey + 0.03, q * Z]; if (s * q > 0) g.quad(a, c, d, e); else g.quad(c, a, e, d); } for (const q of [1, -1]) { const A = [-X * q, ey - t, q * Z], B = [X * q, ey - t, q * Z], C = [X * q, ey + 0.02, q * Z], D = [-X * q, ey + 0.02, q * Z]; g.quad(A, B, C, D); }
      for (const s of [1, -1]) { wallM(); g.triP([s * hw, H, s * hd], [s * hw, H, -s * hd], [s * hw, H + rise - 0.02, 0]); if (rise > 2.2 && !this.blocked(b, b.x + (zr ? 0 : s * (hw + 0.6)), b.y0 + H + 1, b.z + (zr ? -s * (hw + 0.6) : 0))) { g.push().t(s * hw, 0, 0).ry(s * HP); this.window(ch, b, 0, H + 0.35, 0.9, 1.1, r, cottage, true); g.pop(); } }
      tile(); g.cyl(0.11, 0.11, X * 2, 8, { x: -X, y: H + rise, rz: -HP });
      if (b.style !== 'church' && b.style !== 'barn' && b.style !== 'boat' && b.style !== 'ind') this.chimney(g, r.range(-hw * 0.4, hw * 0.4), H + rise - 0.6, hd * 0.12, r, cottage);
      if (cottage && b.style !== 'church') { g.m({ c: 0xd8d4ca, l: 'metal', r: 0.5 }); for (const q of [1, -1]) g.cyl(0.07, 0.07, X * 2, 6, { x: -X, y: ey - 0.04, z: q * (Z + 0.06), rz: -HP, a0: HP, a1: HP * 3 }); }
      if (!cottage) this.dormers(ch, b, hw, hd, H, rise / hd, r, 0.28);
    } else if (b.roof === 'hip') {
      const rise = Math.min(hw, hd) * 0.62, X = hw + ov, Z = hd + ov, ey = H - 0.02, rx = Math.max(0, X - Z); tile(); const sl = Math.hypot(Z, rise);
      const R0 = [-rx, H + rise, 0], R1 = [rx, H + rise, 0]; g.quad([-X, ey, Z], [X, ey, Z], R1, R0, 0, 0, X * 2, sl); g.quad([X, ey, -Z], [-X, ey, -Z], R0, R1, 0, 0, X * 2, sl); g.push(); g.triP([X, ey, Z], [X, ey, -Z], R1); g.triP([-X, ey, -Z], [-X, ey, Z], R0); g.pop(); g.cyl(0.1, 0.1, rx * 2 + 0.01, 8, { x: -rx, y: H + rise, rz: -HP }); this.chimney(g, rx * 0.4, H + rise - 0.9, -0.6, r, false); this.chimney(g, -rx * 0.6, H + rise - 0.9, 0.6, r, false);
    } else { // mansard
      const inn = 1.15, ht = 2.5, X = hw + ov * 0.6, Z = hd + ov * 0.6, y1 = H + ht, X1 = hw - inn, Z1 = hd - inn, y2 = y1 + Z1 * 0.36; tile();
      const s1 = Math.hypot(ht, inn + ov * 0.6); g.quad([-X, H, Z], [X, H, Z], [X1, y1, Z1], [-X1, y1, Z1], 0, 0, X * 2, s1); g.quad([X, H, -Z], [-X, H, -Z], [-X1, y1, -Z1], [X1, y1, -Z1], 0, 0, X * 2, s1); g.quad([X, H, Z], [X, H, -Z], [X1, y1, -Z1], [X1, y1, Z1], 0, 0, Z * 2, s1); g.quad([-X, H, -Z], [-X, H, Z], [-X1, y1, Z1], [-X1, y1, -Z1], 0, 0, Z * 2, s1);
      g.m({ c: shade(b.roofTint, 0.86), l: 'seam', r: 0.55 }); const rx = Math.max(0.2, X1 - Z1); const R0 = [-rx, y2, 0], R1 = [rx, y2, 0], s2 = Math.hypot(Z1, y2 - y1); g.quad([-X1, y1, Z1], [X1, y1, Z1], R1, R0, 0, 0, X1 * 2, s2); g.quad([X1, y1, -Z1], [-X1, y1, -Z1], R0, R1, 0, 0, X1 * 2, s2); g.triP([X1, y1, Z1], [X1, y1, -Z1], R1); g.triP([-X1, y1, -Z1], [-X1, y1, Z1], R0);
      g.m({ c: b.trim, l: 'plaster' }); g.box(X1 * 2 + 0.24, 0.14, 0.2, 0.02, { y: y1 - 0.07, z: Z1 }); g.box(X1 * 2 + 0.24, 0.14, 0.2, 0.02, { y: y1 - 0.07, z: -Z1 }); g.box(0.2, 0.14, Z1 * 2 + 0.24, 0.02, { y: y1 - 0.07, x: X1 }); g.box(0.2, 0.14, Z1 * 2 + 0.24, 0.02, { y: y1 - 0.07, x: -X1 });
      // Takkupor
      for (const [ry, len, dep] of [[0, X * 2, hd], [Math.PI, X * 2, hd], [HP, Z * 2, hw], [-HP, Z * 2, hw]] as const) {
        const n = Math.floor((len - 1.4) / 2.7); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.7; g.push().ry(ry).t(x, H + 0.45, dep - 0.32); const p = new THREE.Vector3(0, 0.6, 0.9).applyMatrix4(g.M); if (!this.blocked(b, p.x, p.y, p.z)) { g.m({ c: b.trim, l: 'plaster' }); g.box(1.3, 1.62, 1.2, 0.02, { z: -0.5, skip: 'bnt' }); g.m({ c: shade(b.roofTint, 0.9), l: 'seam' }); g.quad([-0.85, 1.5, 0.28], [0, 2.02, 0.28], [0, 2.02, -1.4], [-0.85, 1.5, -1.4]); g.quad([0, 2.02, 0.28], [0.85, 1.5, 0.28], [0.85, 1.5, -1.4], [0, 2.02, -1.4]); g.m({ c: b.trim, l: 'plaster' }); g.triP([-0.72, 1.52, 0.2], [0.72, 1.52, 0.2], [0, 1.97, 0.2]); ch.win.add(g.M, 0, 0.2, 0.112, 0.86, 1.2, r.next() * 90, 0); g.m({ c: 0xf7f4ec, l: 'grain' }); g.box(0.05, 1.2, 0.04, 0, { y: 0.2, z: 0.13 }); g.box(0.9, 0.05, 0.04, 0, { y: 0.95, z: 0.13 }); g.box(1.06, 0.08, 0.14, 0.01, { y: 0.12, z: 0.16 }); } g.pop(); }
      }
      this.chimney(g, rx * 0.5 + 0.4, y2 - 0.9, 0.5, r, false); this.chimney(g, -rx * 0.7 - 0.4, y2 - 0.9, -0.5, r, false);
      if (r.chance(0.6)) { g.m({ c: 0x55606a, l: 'metal' }); g.cyl(0.03, 0.02, 2.6, 5, { x: 0.3, y: y2 - 0.1 }); for (let i = 0; i < 4; i++) g.cyl(0.012, 0.012, 1.2 - i * 0.2, 4, { x: 0.3 - (1.2 - i * 0.2) / 2, y: y2 + 1.4 + i * 0.28, rz: -HP }); }
    }
    if (zr) g.pop();
  }
  private dormers(ch: Chunk, b: Building, hw: number, hd: number, H: number, k: number, r: Rng, at: number) {
    const g = ch.geo; if (b.floors < 2) return; for (const ry of [0, Math.PI]) { const n = Math.floor((hw * 2 - 2) / 3.6); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 3.6; const z = hd * (1 - at), y = H + hd * at * k; g.push().ry(ry).t(x, y, z); g.m({ c: b.trim, l: 'plaster' }); g.box(1.2, 1.35, 1.6, 0.02, { z: -0.7, y: -0.1, skip: 'bnt' }); g.m({ c: b.roofTint, l: 'seam' }); g.quad([-0.8, 1.22, 0.24], [0.8, 1.22, 0.24], [0.8, 1.62, -1.9], [-0.8, 1.62, -1.9]); ch.win.add(g.M, 0, 0.12, 0.112, 0.86, 0.95, r.next() * 90, 0); g.m({ c: 0xf7f4ec, l: 'grain' }); g.box(0.05, 0.95, 0.04, 0, { y: 0.12, z: 0.13 }); g.box(1.06, 0.08, 0.14, 0.01, { y: 0.04, z: 0.16 }); g.box(1.7, 0.12, 0.12, 0.01, { y: 1.14, z: 0.2 }); g.pop(); } }
  }
  private chimney(g: Geo, x: number, y: number, z: number, r: Rng, small: boolean) {
    const w = small ? 0.62 : 0.8, e = g.M.elements, Y = y + 2.2; this.chimneys.push({ x: e[0]! * x + e[4]! * Y + e[8]! * z + e[12]!, y: e[1]! * x + e[5]! * Y + e[9]! * z + e[13]!, z: e[2]! * x + e[6]! * Y + e[10]! * z + e[14]!, s: w }); g.m({ c: small ? 0xe8e2d4 : 0x7d4336, l: small ? 'plaster' : 'brick' }); g.box(w, 1.75, w * 0.8, 0.02, { x, y, z, skip: 'b' }); g.m({ c: 0x4a4d50, l: 'concrete' }); g.box(w + 0.16, 0.12, w * 0.8 + 0.16, 0.02, { x, y: y + 1.72, z }); g.m({ c: 0x9a5a40, l: 'ceramic' }); for (const s of small ? [0] : [-0.2, 0.2]) g.cyl(0.11, 0.09, 0.35, 8, { x: x + s, y: y + 1.82, z }); void r;
  }

  // ------------------------------------------------------------------ öppna hus med interiör

  shell(s: Shell): void {
    const ch = this.chunk(s.x, s.z), g = ch.geo;
    g.push().t(s.x, s.y, s.z).ry(s.yaw);
    const ext = s.style === 'brick' ? 'brick' : s.style === 'falu' || s.style === 'boat' || s.style === 'villa' ? 'planks' : s.style === 'modern' ? 'concrete' : s.style === 'ind' ? (s.kind === 'lager' ? 'brick' : 'corr') : 'plaster';
    const inn = s.kind === 'handel' ? 'planks' : s.kind === 'klubb' || s.kind === 'lager' || s.kind === 'gomstalle' ? 'brick' : s.kind === 'skrot' ? 'corr' : upper(s, 'plaster');
    const cx = { wall: ext, inn } as const;
    for (const w of s.walls) this.wall(g, s, w, cx.wall as never, cx.inn as never);
    // Klätterväxter på butikernas blinda väggar, aldrig på framsidan
    for (const [i, w] of s.walls.entries()) { const Ln = Math.hypot(w.x1 - w.x0, w.z1 - w.z0), nx = (w.z1 - w.z0) / Ln, nz = -(w.x1 - w.x0) / Ln; if (!w.ext || Ln < 5 || nz > 0.9 || s.style === 'modern' || s.kind === 'skrot') continue; const q = new Rng(s.id * 13 + i * 7 + 3), no = w.op.map((o) => ({ a: Ln - o.b - 0.15, b: Ln - o.a + 0.15, y0: o.y0 - 0.2, y1: o.y1 + 0.25 }));
      g.push().t(w.x1, 0, w.z1).ry(Math.atan2(-(w.z0 - w.z1), w.x0 - w.x1)).t(0, 0, w.t / 2);
      for (let x = q.range(1, 3); x < Ln - 1; x += q.range(3.5, 7)) { const p = new THREE.Vector3(x, 1, 0.7).applyMatrix4(g.M); if (this.blocked(null, p.x, p.y, p.z) || no.some((h) => h.y0 < 1.4 && x > h.a - 0.3 && x < h.b + 0.3) || !q.chance(0.6)) continue; climb(g, ch.fol, q, { x, len: Ln, no, h: s.h - 0.1, slag: q.pick([0, 0, 3, 1]), n: 4, w: 2.4 }); }
      g.pop(); }
    // Golv, tak
    const fl = { tiles: 'ceramic', wood: 'parquet', concrete: 'concrete', marble: 'marble', carpet: 'carpet', checker: 'checker' }[s.floorMat] as 'ceramic';
    const fc = { tiles: 0xb9bfc2, wood: 0xa8764a, concrete: 0x86837e, marble: 0xe6ddcc, carpet: 0x5a2f3a, checker: 0xe8e4da }[s.floorMat];
    const hw = s.w / 2, hd = s.d / 2; g.m({ c: s.kind === 'polis' ? 0x8a959e : fc, l: fl, uv: s.kind === 'polis' ? 1 / 3 : 1, r: s.floorMat === 'marble' ? 0.3 : s.floorMat === 'checker' || s.floorMat === 'tiles' ? 0.45 : 0.8, f: FL_NOWET }); g.sheet([-hw, 0.02, hd], [hw, 0.02, hd], [-hw, 0.02, -hd]);
    const grid = lookOf(s)?.ceil === 'grid'; g.m({ c: s.kind === 'klubb' ? 0x17131c : s.kind === 'lager' || s.kind === 'gomstalle' ? 0x5a4c40 : grid ? 0xd6dce0 : shade(s.inTint, 1.06), l: s.kind === 'lager' || s.kind === 'gomstalle' ? 'planks' : grid ? 'concrete' : 'plaster', uv: grid ? 10 / 3 : 1, f: FL_NOWET }); g.sheet([-hw, s.h, -hd], [hw, s.h, -hd], [-hw, s.h, hd], 0.85); if (!s.roofed) { /* bjälklaget ovanför: syns aldrig, men utan det lyser solen in genom fönstren en trappa upp */ g.m({ c: 0x2a2826, f: FL_NOWET }); g.sheet([-hw, s.h + 0.05, hd], [hw, s.h + 0.05, hd], [-hw, s.h + 0.05, -hd]); }
    // Takbalkar / list
    if (s.kind === 'lager' || s.kind === 'gomstalle' || s.kind === 'klubb') { g.m({ c: s.kind === 'klubb' ? 0x1d1a22 : 0x3f4448, l: 'metal', r: 0.6 }); for (let x = -hw + 2; x < hw - 1; x += 4) g.box(0.2, 0.34, s.d - 0.4, 0.01, { x, y: s.h - 0.36 }); }
    else if (s.kind === 'handel') { g.m({ c: 0x8a5f3c, l: 'grain' }); for (let x = -hw + 1; x < hw; x += 2) g.box(0.18, 0.22, s.d - 0.4, 0.01, { x, y: s.h - 0.22 }); }
    // Lampor i taket
    const lit = dressRoom(g, s, s.lights.map((l) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = l.x - s.x, dz = l.z - s.z; return { x: dx * c - dz * n, z: dx * n + dz * c, c: l.c }; }));
    if (!lit) for (const l of s.lights) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = l.x - s.x, dz = l.z - s.z, lx = dx * c - dz * n, lz = dx * n + dz * c;
      if (s.kind === 'lager' || s.kind === 'gomstalle' || s.kind === 'handel' || s.kind === 'skrot') { g.m({ c: 0x2f3a36, l: 'metal', r: 0.5 }); g.cyl(0.012, 0.012, 0.6, 4, { x: lx, y: s.h - 0.6, z: lz, cap: 'none' }); g.cyl(0.32, 0.08, 0.22, 14, { x: lx, y: s.h - 0.82, z: lz, cap: 'top' }); g.m({ c: l.c, e: 6 }); g.sphere(0.1, 8, { x: lx, y: s.h - 0.8, z: lz }); }
      else if (s.kind === 'klubb') { g.m({ c: 0x101014, l: 'metal' }); g.box(0.3, 0.3, 0.3, 0.03, { x: lx, y: s.h - 0.7, z: lz }); g.m({ c: l.c, e: 8 }); g.cyl(0.12, 0.12, 0.04, 10, { x: lx, y: s.h - 0.73, z: lz }); }
      else if (s.kind === 'bank') { if (iValvet(s, lx, lz)) continue; g.m({ c: 0xc9a24a, l: 'metal', m: true, r: 0.3 }); g.cyl(0.02, 0.02, 1, 5, { x: lx, y: s.h - 1, z: lz }); g.cyl(0.55, 0.55, 0.06, 16, { x: lx, y: s.h - 1.1, z: lz }); g.m({ c: l.c, e: 5 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.sphere(0.07, 6, { x: lx + Math.sin(a) * 0.5, y: s.h - 0.98, z: lz + Math.cos(a) * 0.5 }); } }
      else { g.m({ c: 0xd9dee0, l: 'metal' }); g.box(1.5, 0.08, 0.34, 0.01, { x: lx, y: s.h - 0.09, z: lz }); g.m({ c: l.c, e: 5.5 }); g.box(1.4, 0.02, 0.24, 0, { x: lx, y: s.h - 0.105, z: lz }); } }
    if (s.roofed) this.shellRoof(ch, s);
    g.pop();
  }

  private wall(g: Geo, s: Shell, w: WallSeg, ext: 'plaster', inn: 'plaster'): void {
    const Ln = Math.hypot(w.x1 - w.x0, w.z1 - w.z0), ry = Math.atan2(-(w.z1 - w.z0), w.x1 - w.x0);
    // Lokalt: x längs väggen, utsidan mot +z... väggarna går N→E→S→W så utsidan ligger åt -z lokalt → spegla
    g.push().t(w.x0, 0, w.z0).ry(ry);
    const t = w.t / 2, H = w.h; // yttervägg: utsida vid z=-t, insida vid z=+t
    const ops = w.op.slice().sort((a, b) => a.a - b.a);
    const face = (z: number, dir: 1 | -1, col: number, lay: typeof ext, y1: number, f = 0) => {
      g.m({ c: col, l: lay, r: 0.88, f });
      const q = (x0: number, x1: number, y0: number, yy: number) => { if (x1 - x0 < 0.01 || yy - y0 < 0.01) return; /* skuggan mot golvet beror bara på höjden, annars syns en ljusare remsa ovanför dörrar och fönster */ const A = (y: number) => 0.7 + 0.3 * (y / y1); if (dir > 0) g.quad([x0, y0, z], [x1, y0, z], [x1, yy, z], [x0, yy, z], x0, y0, x1, yy, A(y0), A(yy)); else g.quad([x1, y0, z], [x0, y0, z], [x0, yy, z], [x1, yy, z], x1, y0, x0, yy, A(y0), A(yy)); };
      /* utsidan går hela vägen ut till hörnet, annars syns en springa rakt in i huset när man ser hörnet snett */ const ut = w.ext && dir < 0 ? t : 0; let x = -ut; for (const o of ops) { q(x, o.a, 0, y1); q(o.a, o.b, 0, o.y0); q(o.a, o.b, o.y1, y1); x = o.b; } q(x, Ln + ut, 0, y1);
    };
    /** List runt huset, utanpå väggen: varje vägg tar hörnet där den börjar och stöter mot nästa där den slutar. */
    const list = (h: number, d: number, bev: number, y: number, ut: number, skip?: string) => { const a = -t - ut - d / 2, b = Ln + t + ut - d / 2; g.box(b - a, h, d, bev, { x: (a + b) / 2, y, z: -t - ut, skip }); };
    const top = s.roofed || !w.ext ? H : H;
    if (w.ext) { face(-t, -1, s.tint, ext, top); face(t, 1, s.inTint, inn, H, FL_NOWET); /* murkrön: stänger springan under gaveln, annars lyser solen in som ett streck på golvet */ if (s.roofed) { g.m({ c: s.tint, l: ext }); g.quad([-t, H, t], [Ln + t, H, t], [Ln + t, H, -t], [-t, H, -t]); } }
    else { face(-t, -1, w.tint ?? s.inTint, inn, H, FL_NOWET); face(t, 1, w.tint ?? s.inTint, inn, H, FL_NOWET); g.m({ c: shade(s.inTint, 0.8), l: 'plaster' }); g.quad([0, H, t], [Ln, H, t], [Ln, H, -t], [0, H, -t]); g.quad([Ln, 0, t], [Ln, 0, -t], [Ln, H, -t], [Ln, H, t]); g.quad([0, 0, -t], [0, 0, t], [0, H, t], [0, H, -t]); }
    // Smygar + karmar
    for (const o of ops) {
      const { a, b, y0, y1 } = o, mx = (a + b) / 2, ww = b - a; g.m({ c: shade(s.inTint, 0.85), l: 'plaster', f: FL_NOWET });
      g.quad([a, y0, -t], [a, y0, t], [a, y1, t], [a, y1, -t].map((v) => v)); g.quad([b, y0, t], [b, y0, -t], [b, y1, -t], [b, y1, t]); g.quad([a, y1, t], [b, y1, t], [b, y1, -t], [a, y1, -t]); if (y0 > 0.01) g.quad([a, y0, -t], [b, y0, -t], [b, y0, t], [a, y0, t]);
      const fc = o.k === 'shop' ? 0x23282c : o.k === 'garage' ? 0x3c4246 : s.trim;
      const mp = new THREE.Vector3(mx, 0, 0).applyMatrix4(g.M); if (o.k === 'door' && this.m.doors.some((d) => d.look === 'vault' && Math.hypot(d.x - mp.x, d.z - mp.z) < 0.4)) { valvkarm(g, a, b, y1, t); continue; }
      if (o.k !== 'gap') { g.m({ c: fc, l: o.k === 'shop' ? 'metal' : 'grain', r: 0.55, uv: 3 }); const d = w.t + 0.08; for (const sx of [a, b]) g.box(0.1, y1 - y0 + 0.05, d, 0.012, { x: sx, y: y0, z: 0 }); g.box(ww + 0.2, 0.1, d + 0.02, 0.012, { x: mx, y: y1, z: 0 }); if (y0 > 0.05) g.box(ww + 0.24, 0.07, d + 0.12, 0.012, { x: mx, y: y0 - 0.05, z: 0 });
        if (o.k === 'win' || o.k === 'shop') { const n = Math.max(1, Math.round(ww / (o.k === 'shop' ? 1.9 : 1.2))); for (let i = 1; i < n; i++) g.box(0.06, y1 - y0, 0.07, 0, { x: a + (i * ww) / n, y: y0 }); if (o.k === 'win') g.box(ww, 0.05, 0.06, 0, { x: mx, y: y0 + (y1 - y0) * 0.6 }); } }
      if (o.k === 'garage' && w.ext) { g.m({ c: 0xe0b02c, l: 'metal', r: 0.6 }); for (const sx of [a - 0.2, b + 0.2]) g.box(0.16, 1.1, 0.16, 0.02, { x: sx, z: -t - 0.12 }); }
    }
    if (w.ext) {
      // Sockel utvändigt, golvlist invändigt
      g.m({ c: shade(s.tint, 0.5), l: 'concrete' }); let px = -t - 0.07; const cut = ops.filter((o) => o.y0 < 0.4); for (const o of [...cut, { a: Ln + t - 0.01, b: Ln }]) { if (o.a - px > 0.06) g.box(o.a - px, 0.45, 0.08, 0.015, { x: (px + o.a) / 2, z: -t - 0.03, skip: 'bs' }); px = o.b; }
      if (!s.roofed) { g.m({ c: s.trim, l: 'plaster' }); list(0.3, 0.2, 0.03, H - 0.3, 0.05); list(0.1, 0.34, 0.02, H - 0.03, 0.05); }
      if (s.kind === 'polis') { g.m({ c: 0x2456b8, l: 'metal', r: 0.4 }); list(0.4, 0.06, 0.01, 3.35, 0.04, 's'); }
      if (s.kind === 'falu' as never || s.style === 'falu' || s.style === 'boat' || s.style === 'villa') { g.m({ c: s.trim, l: 'grain' }); for (const x of [0.04 - t, Ln + t - 0.1]) g.box(0.2, H, 0.06, 0.01, { x, z: -t - 0.03, skip: 'bs' }); }
      if (s.kind === 'mack') { g.m({ c: 0xd8432f, l: 'metal', r: 0.4 }); list(0.6, 0.35, 0.03, H - 0.35, 0.1); g.m({ c: 0xffffff, l: 'metal' }); list(0.08, 0.36, 0.01, H - 0.42, 0.1); }
    }
    dressWall(g, s, Ln, H, t, 1, ops); if (!w.ext) dressWall(g, s, Ln, H, -t, -1, ops);
    g.pop();
  }

  private shellRoof(ch: Chunk, s: Shell): void {
    const g = ch.geo, H = s.h + 0.02, hw = s.w / 2 + 0.15, hd = s.d / 2 + 0.15;
    if (s.style === 'modern' || s.kind === 'skrot') { g.m({ c: 0x55585c, l: 'gravel', r: 0.95 }); g.quad([-hw, H + 0.12, hd], [hw, H + 0.12, hd], [hw, H + 0.12, -hd], [-hw, H + 0.12, -hd]); g.m({ c: shade(s.trim, 0.9), l: 'metal' }); for (const q of [1, -1]) { g.box(hw * 2 + 0.1, 0.36, 0.2, 0.02, { y: H - 0.06, z: q * hd }); g.box(0.2, 0.36, hd * 2 + 0.1, 0.02, { y: H - 0.06, x: q * hw }); } g.m({ c: 0xb9bfc2, l: 'metal', r: 0.5 }); g.box(1.7, 1, 1.1, 0.04, { x: hw * 0.4, y: H + 0.12, z: -hd * 0.3 }); g.cyl(0.14, 0.14, 0.9, 8, { x: -hw * 0.5, y: H + 0.12, z: -hd * 0.4 }); return; }
    const cottage = s.style === 'falu' || s.style === 'boat' || s.style === 'villa'; const ov = 0.5, rise = hd * (s.kind === 'lager' ? 0.42 : cottage ? 0.8 : 0.5), X = hw + ov, Z = hd + ov, ey = H - (rise / hd) * ov, sl = Math.hypot(Z, H + rise - ey), rc = s.kind === 'lager' ? 0x4a4f55 : cottage ? 0xa04d35 : 0x4d4640, ly = s.kind === 'lager' || s.kind === 'gomstalle' ? 'corr' : 'tiles';
    g.m({ c: rc, l: ly }); g.quad([-X, ey, Z], [X, ey, Z], [X, H + rise, 0], [-X, H + rise, 0], -X, 0, X, sl); g.quad([X, ey, -Z], [-X, ey, -Z], [-X, H + rise, 0], [X, H + rise, 0], -X, 0, X, sl); g.cyl(0.12, 0.12, X * 2, 8, { x: -X, y: H + rise, rz: -HP });
    g.m({ c: shade(rc, 0.6), l: 'planks' }); g.quad([X, ey - 0.15, Z], [-X, ey - 0.15, Z], [-X, H + rise - 0.15, 0], [X, H + rise - 0.15, 0]); g.quad([-X, ey - 0.15, -Z], [X, ey - 0.15, -Z], [X, H + rise - 0.15, 0], [-X, H + rise - 0.15, 0]);
    g.m({ c: s.trim, l: 'grain' }); for (const a of [1, -1]) for (const q of [1, -1]) { const x = a * X; const A = [x, ey - 0.15, q * Z], C = [x, H + rise - 0.15, 0], D = [x, H + rise + 0.03, 0], E = [x, ey + 0.03, q * Z]; if (a * q > 0) g.quad(A, C, D, E); else g.quad(C, A, E, D); } for (const q of [1, -1]) g.quad([-X * q, ey - 0.15, q * Z], [X * q, ey - 0.15, q * Z], [X * q, ey + 0.02, q * Z], [-X * q, ey + 0.02, q * Z]);
    g.m({ c: s.tint, l: s.style === 'ind' || s.style === 'brick' ? 'brick' : 'planks' }); /* går 6 cm ner utanpå muren så att det aldrig blir någon springa */ for (const a of [1, -1]) { const x = a * (hw + 0.012), y = H - 0.06, z = hd * (1 + 0.06 / rise); g.triP([x, y, a * z], [x, y, -a * z], [x, H + rise - 0.02, 0]); }
    if (s.kind === 'lager') { g.m({ c: 0x9aa2a6, l: 'metal', r: 0.5 }); for (const x of [-9, 0, 9]) { g.cyl(0.35, 0.35, 0.9, 10, { x, y: H + rise - 0.3 }); g.cyl(0.55, 0.2, 0.35, 10, { x, y: H + rise + 0.6 }); } }
    if (cottage) this.chimney(g, hw * 0.45, H + rise - 0.7, 0.4, new Rng(s.id), true);
  }

  // ------------------------------------------------------------------ skyltar

  sign(s: SignDef): void {
    const ch = this.chunk(s.x, s.z), g = ch.geo;
    const at = this.signs.get({ txt: s.txt, st: s.st, w: s.w, h: s.h, c: s.c, c2: s.c2 });
    g.push().t(s.x, s.y, s.z).ry(s.yaw);
    if (s.st === 'blade') { // sticker ut från fasaden; två sidor
      g.m({ c: 0x181b20, l: 'metal', r: 0.45 }); g.box(s.w, s.h, 0.22, 0.04, { c: true }); g.m({ c: s.c, e: 5, f: FL_NIGHT }); for (const q of [-1, 1]) { g.box(0.05, s.h - 0.1, 0.24, 0, { c: true, x: q * (s.w / 2 - 0.05) }); } for (const q of [-1, 1]) g.box(s.w - 0.1, 0.05, 0.24, 0, { c: true, y: q * (s.h / 2 - 0.05) });
      ch.sig.add(g.M, s.w - 0.2, s.h - 0.2, at, neon(s.c, 3.4), s.flick ? 1 : 0, false, 0.13); g.push().ry(Math.PI); ch.sig.add(g.M, s.w - 0.2, s.h - 0.2, at, neon(s.c, 3.4), s.flick ? 1 : 0, false, 0.13); g.pop();
      g.m({ c: 0x2b2f33, l: 'metal' }); for (const y of [-s.h * 0.3, s.h * 0.3]) g.box(0.5, 0.06, 0.06, 0, { x: -s.w / 2 - 0.2, y, c: true });
    } else if (s.st === 'box') { g.m({ c: 0x22262b, l: 'metal', r: 0.5 }); g.box(s.w + 0.12, s.h + 0.12, 0.2, 0.03, { c: true, z: -0.02 }); ch.sig.add(g.M, s.w, s.h, at, 2.4, 0, false, 0.09); }
    else if (s.st === 'neon' || s.st === 'script' || s.st === 'mono') { if (s.y > 8) { g.m({ c: 0x23272c, l: 'metal', r: 0.5 }); for (const x of [-s.w * 0.4, 0, s.w * 0.4]) { g.box(0.07, s.h + 0.9, 0.07, 0, { x, y: -s.h / 2 - 0.9, z: -0.1 }); } g.box(s.w, 0.06, 0.06, 0, { y: -s.h / 2, z: -0.1 }); g.box(s.w, 0.06, 0.06, 0, { y: s.h / 2, z: -0.1 }); } ch.sig.add(g.M, s.w, s.h, at, neon(s.c, 3.7), s.flick ? 1 : 0, false, 0.03); }
    else { if (s.st === 'plate') { g.m({ c: s.c2 === 0x111111 ? 0x2a2e33 : s.c2, l: 'grain', r: 0.6 }); g.box(s.w, s.h, 0.06, 0.015, { c: true }); if (s.leg) { g.m({ c: 0xf4ecd8, l: 'grain', r: 0.6 }); for (const q of [-1, 1]) { g.box(s.w + 0.1, 0.07, 0.1, 0.01, { c: true, y: (q * s.h) / 2 }); g.box(0.07, s.h, 0.1, 0.01, { c: true, x: (q * s.w) / 2 }); g.box(0.08, s.leg, 0.08, 0, { x: q * s.w * 0.36, y: -s.h / 2 - s.leg }); } } } ch.sig.add(g.M, s.w * 0.96, s.h * 0.92, at, 0.35, 0, true, 0.045); }
    g.pop();
  }

  // ------------------------------------------------------------------ gator, trottoarer, kaj

  private streets(): void {
    const put = (x0: number, z0: number, x1: number, z1: number, y: number, set: (g: Geo) => void) => { // delar upp i rutor per chunk
      for (let a = Math.floor(x0 / CHUNK) * CHUNK; a < x1; a += CHUNK) for (let b = Math.floor(z0 / CHUNK) * CHUNK; b < z1; b += CHUNK) {
        const X0 = Math.max(x0, a), X1 = Math.min(x1, a + CHUNK), Z0 = Math.max(z0, b), Z1 = Math.min(z1, b + CHUNK); if (X1 - X0 < 0.01 || Z1 - Z0 < 0.01) continue;
        const g = this.chunk(X0 + 0.1, Z0 + 0.1).geo; set(g); g.quad([X0, y, Z1], [X1, y, Z1], [X1, y, Z0], [X0, y, Z0], X0, -Z1, X1, -Z0);
      }
    };
    const yta = (r: number) => (g: Geo) => g.m({ c: 0xffffff, l: 'mark', r, f: FL_GROUND }), asph = yta(MARK.gata);
    // Gatornas asfalt: hela rutnätet minus kvarteren
    const xs = STREETS_V.map((s) => [s.x - s.w / 2, s.x + s.w / 2] as const), zs = STREETS_H.map((s) => [s.z - s.w / 2, s.z + s.w / 2] as const);
    for (const [a, b] of xs) put(a, 9, b, QUAY_Z - 0.6, 0, asph);
    zs.forEach(([c, d], k) => { for (let i = 0; i < 4; i++) put(xs[i]![1], c, xs[i + 1]![0], k === zs.length - 1 ? QUAY_Z - 0.6 : d, 0, asph); });
    put(CITY.x0, 9, xs[0]![0], QUAY_Z - 0.6, 0, asph); put(xs[4]![1], 9, CITY.x1, QUAY_Z - 0.6, 0, asph);
    // Kvarter
    this.m.blocks.forEach((b, i) => {
      const S = SIDEWALK, y = CURB; const walk = yta(MARK.trottoar);
      put(b.x0 + 0.18, b.z0 + 0.18, b.x1 - 0.18, b.z0 + S, y, walk); put(b.x0 + 0.18, b.z1 - S, b.x1 - 0.18, b.z1 - 0.18, y, walk); put(b.x0 + 0.18, b.z0 + S, b.x0 + S, b.z1 - S, y, walk); put(b.x1 - S, b.z0 + S, b.x1 - 0.18, b.z1 - S, y, walk);
      const inner = (g: Geo) => i === 2 || i === 1 ? g.m({ c: 0x6f9448, l: 'grass', r: 0.95 }) : i === 6 ? yta(MARK.torg)(g) : i === 8 || i === 9 || i === 5 ? yta(MARK.gard)(g) : i === 3 ? g.m({ c: 0x8d7f6c, l: 'dirt', r: 0.95, f: FL_GROUND }) : yta(MARK.plan)(g);
      put(b.x0 + S, b.z0 + S, b.x1 - S, b.z1 - S, y - 0.004, inner);
      // Kantsten med fas
      const E: [number, number, number, number, number][] = [[b.x0, b.z1, 0, b.x1 - b.x0, 0], [b.x1, b.z1, HP, b.z1 - b.z0, 0], [b.x1, b.z0, Math.PI, b.x1 - b.x0, 0], [b.x0, b.z0, -HP, b.z1 - b.z0, 0]];
      for (const [ox, oz, ry, len] of E) for (let q = 0; q < len; q += 12) { const l1 = Math.min(12, len - q); const c = Math.cos(ry), s = Math.sin(ry), g = this.chunk(ox + (q + 3) * c, oz - (q + 3) * s).geo; g.push().t(ox, 0, oz).ry(ry); yta(MARK.kant)(g); g.quad([q, 0, 0], [q + l1, 0, 0], [q + l1, y - 0.03, 0], [q, y - 0.03, 0], q, 0, q + l1, 0.1, 0.65, 1); g.quad([q, y - 0.03, 0], [q + l1, y - 0.03, 0], [q + l1, y, -0.04], [q, y, -0.04]); g.quad([q, y, -0.04], [q + l1, y, -0.04], [q + l1, y, -0.2], [q, y, -0.2]); g.pop(); }
    });
    this.parkPaths();
    this.markings(xs, zs);
    // Kaj
    for (let x = -132; x < 132; x += 12) {
      const g = this.chunk(x + 6, 201).geo; g.m({ c: 0xb2aba0, l: 'concrete', r: 0.8, f: FL_GROUND }); g.box(12, 0.12, 0.62, 0.03, { x: x + 6, y: 0, z: QUAY_Z - 0.3, skip: 'b' });
      g.m({ c: 0x857f76, l: 'rock', r: 0.9 }); g.quad([x, -5, QUAY_Z], [x + 12, -5, QUAY_Z], [x + 12, 0, QUAY_Z], [x, 0, QUAY_Z], x, 0, x + 12, 5, 0.35, 1);
      g.m({ c: 0x1c1d1f, l: 'rubber', r: 0.9 }); for (const o of [3, 9]) { g.push().t(x + o, -0.75, QUAY_Z + 0.14); const ring: number[][] = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; ring.push([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0]); } g.tube(ring, 0.15, 7, true); g.pop(); }
    }
    for (const sx of [-1, 1]) { const g = this.chunk(sx * 131, 180).geo; g.m({ c: 0x857f76, l: 'rock', r: 0.9 }); const x = sx * 131.4; for (let z = 160; z < 202; z += 6) { const A = [x, -5, z], B = [x, -5, z + 6], C = [x, 0.05, z + 6], D = [x, 0.05, z]; if (sx > 0) g.quad(B, A, D, C); else g.quad(A, B, C, D); } }
  }

  private parkPaths(): void {
    // Grusgångar i Stadsparken
    const P: [number, number][][] = [[[10, 24], [22, 34], [32, 44], [42, 54], [54, 64]], [[54, 24], [42, 34], [32, 44], [22, 54], [10, 64]], [[10, 44], [22, 44], [32, 44], [42, 44], [54, 44]]];
    const strip = (pts: [number, number][], w: number, c: number, lay: 'gravel' | 'paving', y: number) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!; const L0 = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L0 * w / 2, nz = (bx - ax) / L0 * w / 2; const g = this.chunk((ax + bx) / 2, (az + bz) / 2).geo; g.m({ c, l: lay, r: 0.95, f: FL_GROUND }); g.quad([ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz]); } };
    for (const p of P) strip(p, 2.6, 0xc2ab86, 'gravel', CURB + 0.004);
    const g = this.chunk(32, 44).geo; g.m({ c: 0xc2ab86, l: 'gravel', r: 0.95, f: FL_GROUND }); g.cyl(7, 7, 0.006, 28, { x: 32, y: CURB + 0.002, z: 44, cap: 'top' });
    const h = this.chunk(-32, 48).geo; h.m({ c: 0x9d978c, l: 'paving', r: 0.9, f: FL_GROUND }); h.quad([-33.4, CURB + 0.004, 65], [-30.6, CURB + 0.004, 65], [-30.6, CURB + 0.004, 33], [-33.4, CURB + 0.004, 33], 0, 0, 2.8, 32); h.quad([-43, CURB + 0.005, 41], [-21, CURB + 0.005, 41], [-21, CURB + 0.005, 38.6], [-43, CURB + 0.005, 38.6], 0, 0, 22, 2.4);
  }

  private markings(xs: (readonly [number, number])[], zs: (readonly [number, number])[]): void {
    const Y = 0.008; const line = (x: number, z: number, w: number, d: number, c = 0xe9e6dc) => { const g = this.chunk(x, z).geo; g.m({ c, l: 'paint', r: 0.75, f: FL_GROUND, uv: 1 }); g.quad([x - w / 2, Y, z + d / 2], [x + w / 2, Y, z + d / 2], [x + w / 2, Y, z - d / 2], [x - w / 2, Y, z - d / 2], x, z, x + w, z + d); };
    STREETS_V.forEach((s, i) => { for (let j = 0; j < 3; j++) { const z0 = zs[j]![1] + 4.4, z1 = zs[j + 1]![0] - 4.4; const c = i === 2 ? 0xf0c04a : 0xe9e6dc; if (i === 2) { line(s.x - 0.12, (z0 + z1) / 2, 0.11, z1 - z0, c); line(s.x + 0.12, (z0 + z1) / 2, 0.11, z1 - z0, c); for (const q of [-3.4, 3.4]) for (let z = z0; z < z1 - 1; z += 5) line(s.x + q, z + 1, 0.11, 2); } else for (let z = z0; z < z1 - 1; z += 4.5) line(s.x, z + 1, 0.12, 2, c);
      if (i > 0 && i < 4) for (const [z, k] of [[z0 - 1.9, 1], [z1 + 1.9, -1]] as const) { for (let x = xs[i]![0] + 0.5; x < xs[i]![1] - 0.3; x += 0.95) line(x + 0.2, z, 0.5, 2.4); line(k > 0 ? (xs[i]![0] + s.x) / 2 : (xs[i]![1] + s.x) / 2, z + k * 1.9, s.w / 2 - 0.5, 0.34); } } });
    STREETS_H.forEach((s, j) => { for (let i = 0; i < 4; i++) { const x0 = xs[i]![1] + 4.4, x1 = xs[i + 1]![0] - 4.4; for (let x = x0; x < x1 - 1; x += 4.5) line(x + 1, s.z, 2, 0.12); if (j < 3) for (const [x, k] of [[x0 - 1.9, 1], [x1 + 1.9, -1]] as const) { for (let z = zs[j]![0] + 0.5; z < zs[j]![1] - 0.3; z += 0.95) line(x, z + 0.2, 2.4, 0.5); line(x + k * 1.9, k > 0 ? (zs[j]![1] + s.z) / 2 : (zs[j]![0] + s.z) / 2, 0.34, s.w / 2 - 0.5); } } });
    ytterkant(this.m, line);
    // Brunnslock
    const lock = this.signs.draw('brunnslock', 192, 192, (c) => { const T = Math.PI * 2, C = 96, ring = (q: number, w: number, k: string) => { c.beginPath(); c.arc(C, C, q, 0, T); c.lineWidth = w; c.strokeStyle = k; c.stroke(); }; c.beginPath(); c.arc(C, C, 94, 0, T); c.fillStyle = '#3b4044'; c.fill(); ring(91, 5, '#6d7478'); ring(62, 4, '#646b6f'); c.fillStyle = '#5b6266'; for (let q = 0; q < 5; q++) for (let k = 0; k < 6 + q * 6; k++) { if (q < 2) continue; const a = (k / (6 + q * 6)) * T, d = 12 + q * 11; c.beginPath(); c.arc(C + Math.sin(a) * d, C + Math.cos(a) * d, 3.2, 0, T); c.fill(); }
      c.fillStyle = '#8b9296'; c.font = '700 19px "Barlow Condensed"'; c.textAlign = 'center'; c.textBaseline = 'middle'; const t = 'NORRHAMN · VATTEN & AVLOPP · 1924 · '; for (let k = 0; k < t.length; k++) { c.save(); c.translate(C, C); c.rotate((k / t.length) * T); c.fillText(t[k]!, 0, -76); c.restore(); }
      c.strokeStyle = '#8b9296'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(C, C - 19, 5, 0, T); c.moveTo(C, C - 14); c.lineTo(C, C + 20); c.moveTo(C - 10, C - 6); c.lineTo(C + 10, C - 6); c.moveTo(C - 19, C + 6); c.quadraticCurveTo(C - 14, C + 21, C, C + 21); c.quadraticCurveTo(C + 14, C + 21, C + 19, C + 6); c.stroke(); c.fillStyle = '#15181a'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(C + s * 47, C, 4, 7, 0, 0, T); c.fill(); } });
    const r = new Rng(5); for (let i = 0; i < 34; i++) { const v = r.chance(0.5); const x = v ? r.pick(STREETS_V).x + r.pick([-2.2, 2.2]) : r.range(-120, 120), z = v ? r.range(20, 190) : r.pick(STREETS_H).z + r.pick([-2.2, 2.2]); const ch = this.chunk(x, z), g = ch.geo; this.brunnar.push({ x, z }); g.m({ c: 0x4a4f53, l: 'metal', r: 0.55, m: true, f: FL_GROUND | 16 }); g.cyl(0.45, 0.45, 0.012, 20, { x, y: 0.002, z, cap: 'top' }); g.push().t(x, 0.016, z).ry(i * 1.7).rx(-Math.PI / 2); ch.sig.add(g.M, 0.84, 0.84, lock, 0, 0, true); g.pop(); }
    // Parkeringsrutor
    for (let z = 86; z < 101; z += 4.5) line(-73, z, 5.4, 0.12); for (let z = 86.5; z < 124; z += 3.2) for (const x of [97, 113]) { const g = this.chunk(x, z).geo; g.m({ c: 0xe9e6dc, l: 'paint', f: FL_NOWET }); g.quad([x - 2.4, CURB + 0.01, z + 0.05], [x + 2.4, CURB + 0.01, z + 0.05], [x + 2.4, CURB + 0.01, z - 0.05], [x - 2.4, CURB + 0.01, z - 0.05]); }
  }
}
export { mixc, WATER_Y, groundHeight, FL_FLICK, L };
