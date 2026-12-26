/**
 * Norrhamn med omnejd. Hela kartan byggs deterministiskt från ett frö så att server och klient
 * alltid har exakt samma värld utan att skicka den över nätet.
 *
 * Koordinater: x österut, z söderut, y uppåt. Staden ligger i mitten mot havet i söder.
 */
import { Rng, fbm2, noise2, hash2 } from '../rng.ts';
import { furnish } from './interior.ts';
import { dress } from './exterior.ts';
import { takvag } from './takvag.ts';
import { clamp, dist2, lerp, segDist, smooth, yawTo, TAU } from '../math.ts';
import { KLADPRIS } from '../data/items.ts';
import {
  GROUNDS, type Building, type BuildingStyle, type CarSpot, type Clearing, type DoorDef, type ExtractPoint, type GroundKind, type HeistPoint,
  type LightDef, type LockKind, type LootSpot, type MapData, type NpcSpot, type Opening, type OpeningKind, type Pane, type Prop, type RoadPath, type RockDef,
  type RoofKind, type ScrapDef, type Shell, type ShellKind, type ShopFront, type SignDef, type TreeDef, type Village, type WallSeg, type Wire,
} from './types.ts';

export const WATER_Y = -1.5;
export const CURB = 0.14;
export const CITY = { x0: -131, x1: 131, z0: 6, z1: 202 };
export const QUAY_Z = 202;
const HP = Math.PI / 2;

/** Gatunät: mittlinjer och bredd. */
export const STREETS_V = [{ x: -125, w: 9 }, { x: -62, w: 10 }, { x: 0, w: 14 }, { x: 62, w: 10 }, { x: 125, w: 9 }];
export const STREETS_H = [{ z: 14, w: 10 }, { z: 74, w: 10 }, { z: 134, w: 10 }, { z: 194, w: 12 }];
export const SIDEWALK = 2.6;

export const PALETTE = {
  plaster: [0xe3b779, 0xd98e6a, 0xe8d3a8, 0xc9d2c0, 0xb9c8cf, 0xd8a5a0, 0xcf9a52, 0xe6c7b4, 0x9fb4a8],
  brick: [0x8f4436, 0x7a3b30, 0xa05a40, 0x6d3a34, 0x94584a],
  modern: [0x8b97a3, 0x6f7c88, 0xb4bcc2, 0x59656f],
  funkis: [0xd9cbb0, 0xc7b79a, 0xbcc6c4, 0xd6b9a0],
  falu: [0x8e2f24, 0x96352a, 0x862a21, 0xa03c2c],
  villa: [0xe9e4d6, 0xd9c07a, 0xa8b9a6, 0xb7c6d0, 0xe2d1b5],
  roofRed: [0xa04d35, 0x8f4430, 0xb05a3e],
  roofDark: [0x3b4048, 0x454a52, 0x33383f, 0x4d4640],
};

export function blockRects(): { x0: number; z0: number; x1: number; z1: number }[] {
  const out = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const a = STREETS_V[i]!, b = STREETS_V[i + 1]!, c = STREETS_H[j]!, d = STREETS_H[j + 1]!;
    out.push({ x0: a.x + a.w / 2, x1: b.x - b.w / 2, z0: c.z + c.w / 2, z1: d.z - d.w / 2 });
  }
  return out;
}

const coast = (x: number) => {
  if (x > -139 && x < 139) return QUAY_Z;
  const n = noise2(x * 0.021, 3.7, 5) * 12 + noise2(x * 0.06, 9.1, 6) * 4;
  return x < 0 ? lerp(178, 132, smooth(-139, -215, x)) + n : lerp(182, 128, smooth(139, 260, x)) + n;
};

export class MapBuilder {
  rng: Rng;
  id = 1;
  m: MapData;
  private blocks = blockRects();

  constructor(public seed = 20261224) {
    this.rng = new Rng(seed);
    const half = 300, step = 2, n = (half * 2) / step + 1;
    this.m = {
      seed, half, step, n, heights: new Float32Array(n * n), ground: new Uint8Array(0), gn: 0,
      roads: [], nav: [], buildings: [], shells: [], panes: [], doors: [], props: [], lights: [], signs: [], trees: [], rocks: [], scraps: [],
      villages: [], extracts: [], clearings: [], loot: [], cars: [], peds: [], npcs: [], wires: [], poles: [], heists: [],
      spawns: { police: [], crime: [] }, cells: [],
      hq: { armory: P0(), evidence: P0(), board: P0(), garage: { ...P0(), yaw: 0 } },
      hideout: { x: 0, y: 0, z: 0, stash: P0(), bed: P0(), bench: P0() }, dealer: P0(), klad: [], blocks: this.blocks, tak: { tak: [], vagar: [], linor: [], fritt: [] },
    };
  }

  build(): MapData {
    this.defineRoads();
    this.defineSites();
    this.terrain();
    this.city();
    this.villages();
    this.countryside();
    this.nature();
    this.groundTypes();
    this.navGraph();
    furnish(this.m); let id = 980000; this.m.tak = takvag(this.m, (p) => { this.m.props.push({ s: 1, v: hash2(id, 77), ...p, id: id++ }); return this.m.props.length - 1; });
    dress(this.m, { height: (x, z) => this.H(x, z), water: WATER_Y, streets: [...STREETS_V.map((q) => ({ x: q.x, z: (CITY.z0 + CITY.z1) / 2, hx: q.w / 2, hz: (CITY.z1 - CITY.z0) / 2 })), ...STREETS_H.map((q) => ({ x: 0, z: q.z, hx: 131, hz: q.w / 2 }))] });
    return this.m;
  }

  // ------------------------------------------------------------------ hjälpare

  H(x: number, z: number): number { return groundHeight(this.m, x, z); }

  prop(t: string, x: number, z: number, r = 0, o: Partial<Prop> = {}): Prop {
    const p: Prop = { id: this.id++, t, x, y: o.y ?? this.H(x, z), z, r, s: o.s ?? 1, v: o.v ?? this.rng.next(), ...o };
    this.m.props.push(p);
    return p;
  }
  light(x: number, y: number, z: number, c: number, i: number, r: number, k: LightDef['k'] = 'street') { this.m.lights.push({ x, y, z, c, i, r, k }); }
  sign(x: number, y: number, z: number, yaw: number, w: number, h: number, txt: string, st: SignDef['st'], c: number, c2 = 0x111111, flick = false) {
    this.m.signs.push({ x, y, z, yaw, w, h, txt, st, c, c2, flick });
    if (st !== 'plate' && st !== 'flat') {
      const o = st === 'blade' ? 0 : 1.1;
      this.light(x + Math.sin(yaw) * o, y, z + Math.cos(yaw) * o, c, 0.55 + w * 0.12, 6.5 + w * 0.8, 'neon');
    }
  }
  bld(x: number, z: number, w: number, d: number, floors: number, style: BuildingStyle, o: Partial<Building> = {}): Building {
    const r = this.rng;
    const fh = o.fh ?? (style === 'modern' ? 3.5 : style === 'falu' || style === 'villa' || style === 'boat' ? 2.7 : 3.15);
    const gh = o.gh ?? (style === 'falu' || style === 'villa' || style === 'boat' || style === 'church' || style === 'barn' ? 2.8 : 3.9);
    const pal = style === 'brick' || style === 'ind' ? PALETTE.brick : style === 'modern' ? PALETTE.modern : style === 'funkis' ? PALETTE.funkis
      : style === 'falu' || style === 'boat' || style === 'barn' ? PALETTE.falu : style === 'villa' ? PALETTE.villa : style === 'church' ? [0xf0ece0] : PALETTE.plaster;
    const lift = o.lift ?? 0;
    const roof: RoofKind = o.roof ?? (style === 'modern' || style === 'funkis' || style === 'ind' ? 'flat' : style === 'plaster' ? r.pick(['mansard', 'gable', 'hip', 'mansard'] as const) : 'gable');
    const b: Building = {
      id: this.id++, x, z, w, d, yaw: 0, y0: o.y0 ?? this.H(x, z), lift, floors, fh, gh,
      h: lift > 0 ? lift + floors * fh : gh + (floors - 1) * fh,
      style, roof, ridge: o.ridge ?? (w >= d ? 'x' : 'z'), tint: r.pick(pal), trim: style === 'brick' || style === 'ind' ? 0x3a3f45 : 0xf3efe6,
      roofTint: r.pick(style === 'falu' || style === 'boat' || style === 'barn' || (style === 'plaster' && r.chance(0.35)) ? PALETTE.roofRed : PALETTE.roofDark),
      seed: r.int(1, 1e6), shops: [], ...o,
    };
    if (o.h !== undefined) b.h = o.h;
    this.m.buildings.push(b);
    return b;
  }

  // ------------------------------------------------------------------ vägar & platser

  private defineRoads(): void {
    const R = (kind: RoadPath['kind'], w: number, ...p: [number, number][]) => {
      this.m.roads.push({ kind, w, pts: catmull(p, 3).map(([x, z]) => ({ x, y: 0, z })) });
    };
    R('asphalt', 8, [0, 9], [0, -14], [-6, -42], [-10, -72]);
    R('asphalt', 7, [-10, -72], [-48, -90], [-104, -104], [-150, -118], [-196, -112], [-226, -76], [-236, -20], [-228, 40], [-206, 82], [-168, 86], [-130, 74]);
    R('asphalt', 7, [-10, -72], [8, -108], [34, -146], [56, -182], [66, -214], [48, -240], [2, -250], [-46, -248]);
    R('asphalt', 7, [-10, -72], [40, -84], [104, -92], [160, -84], [206, -64], [230, -20], [218, 34], [176, 66], [130, 74]);
    R('dirt', 5, [66, -205], [120, -212], [168, -206], [206, -190]);
    R('dirt', 5, [214, -168], [229, -130], [221, -92], [211.5, -58.5]);
    R('dirt', 4.5, [-46, -248], [-96, -226], [-140, -180], [-155, -140], [-158, -120.5]);
    R('dirt', 4.5, [-104, -104], [-112, -58], [-150, -24], [-196, -8], [-233, -4]);
    R('dirt', 4.5, [104, -92], [118, -50], [146, -18], [186, 2], [224, 14]);
  }

  private defineSites(): void {
    const c = this.m.clearings;
    for (const [x, z, r] of [[-86, -52, 15], [-152, -196, 15], [-58, -186, 15], [118, -160, 15], [84, -34, 14], [-190, 28, 15], [160, -46, 14], [-252, -168, 14], [12, -196, 14], [150, -128, 14], [-140, -66, 14], [186, 104, 13]] as const)
      c.push({ x, z, y: 0, r });
  }

  // ------------------------------------------------------------------ terräng

  private baseHeight(x: number, z: number): number {
    let h = 5 + fbm2(x * 0.0062 + 3.1, z * 0.0062 - 1.7, 4, 11) * 13 + fbm2(x * 0.021, z * 0.021, 3, 23) * 2.6;
    const e = Math.max(Math.abs(x), -z);
    h += smooth(248, 300, e) * (30 + noise2(x * 0.02, z * 0.02, 31) * 14);
    // Kust
    const dc = coast(x) - z;
    const shore = dc < 0 ? lerp(-1.4, -7, smooth(0, 30, -dc)) : lerp(-1.4, 1.6, smooth(0, 16, dc));
    h = lerp(shore, Math.max(h, 0.6), smooth(12, 74, dc));
    // Stad
    const dx = Math.max(CITY.x0 - x, 0, x - CITY.x1), dz = Math.max(CITY.z0 - z, 0, z - CITY.z1);
    const d = Math.hypot(dx, dz);
    if (z < CITY.z1) h = lerp(0, h, smooth(3, 52, d));
    return h;
  }

  private terrain(): void {
    const { n, step, half, heights } = this.m;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) heights[j * n + i] = this.baseHeight(i * step - half, j * step - half);

    const acc = new Float32Array(n * n), wgt = new Float32Array(n * n);
    const stamp = (x: number, z: number, y: number, r0: number, r1: number) => {
      const i0 = Math.max(0, Math.floor((x - r1 + half) / step)), i1 = Math.min(n - 1, Math.ceil((x + r1 + half) / step));
      const j0 = Math.max(0, Math.floor((z - r1 + half) / step)), j1 = Math.min(n - 1, Math.ceil((z + r1 + half) / step));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i * step - half - x, j * step - half - z);
        if (d > r1) continue;
        const w = 1 - smooth(r0, r1, d);
        const k = j * n + i;
        const ww = w * w * (d < r0 ? 4 : 1);
        acc[k]! += y * ww; wgt[k]! += ww;
        if (w > maxw[k]!) maxw[k] = w;
      }
    };
    const maxw = new Float32Array(n * n);
    const bh = (x: number, z: number) => sampleGrid(heights, n, step, half, x, z);

    // Byar och platser får platt mark på sin naturliga höjd
    const flat = (x: number, z: number, r: number, soft: number, minY = 0.9) => {
      let s = 0, c = 0;
      for (let a = 0; a < 12; a++) { s += bh(x + Math.cos(a) * r * 0.5, z + Math.sin(a) * r * 0.5); c++; }
      const y = Math.max(s / c, minY);
      return { x, z, r, soft, y };
    };
    const flats: { x: number; z: number; r: number; soft: number; y: number }[] = [];
    const V = this.m.villages;
    const addV = (key: string, name: string, x: number, z: number, r: number, blurb: string) => {
      const f = flat(x, z, r, 16); flats.push(f);
      V.push({ id: V.length, key, name, x, z, y: f.y, r, shell: 0, buyer: { x, z, yaw: 0 }, blurb });
    };
    addV('bjorkby', 'Björkby', -172, -114, 33, 'Bönder och pensionärer. Älskar hembränt, betalar hyfsat för weed.');
    addV('tallmo', 'Tallmo', 60, -196, 32, 'Gruv- och skogsby. Bäst betalt för weed, vill inte höra talas om krypto.');
    addV('ostervik', 'Östervik', 208, -62, 31, 'Pendlare och IT-folk. Bäst kurs på krypto, köper stöldgods.');
    addV('strandnas', 'Strandnäs', -212, 84, 31, 'Fiskeläge med smugglarrötter. Köper allt, frågar inget.');
    for (const c of this.m.clearings) { const f = flat(c.x, c.z, c.r, 10); c.y = f.y; flats.push(f); }
    flats.push(flat(206, -182, 24, 18)); // flygfält
    flats.push(flat(232, -196, 16, 14));
    flats.push(flat(180, -172, 16, 14));
    flats.push(flat(150, 52, 14, 10, 0.4)); // gömstället

    // Vägar: höjdprofil = utjämnad terräng, dragen mot platt mark nära byar
    for (const r of this.m.roads) {
      const ys = r.pts.map((p) => {
        let y = Math.max(bh(p.x, p.z), p.z > 0 && Math.abs(p.x) < 135 ? 0 : 0.5);
        for (const f of flats) { const d = dist2(p.x, p.z, f.x, f.z); y = lerp(f.y, y, smooth(f.r * 0.8, f.r + 26, d)); }
        const dx = Math.max(CITY.x0 - p.x, 0, p.x - CITY.x1), dz = Math.max(CITY.z0 - p.z, 0);
        return lerp(0, y, smooth(0, 26, Math.hypot(dx, dz)));
      });
      for (let it = 0; it < 26; it++) for (let i = 1; i < ys.length - 1; i++) ys[i] = (ys[i - 1]! + ys[i]! * 2 + ys[i + 1]!) / 4;
      r.pts.forEach((p, i) => { p.y = ys[i]!; });
    }
    // Skarva ihop vägar där de möts
    const ends = this.m.roads.flatMap((r) => [r.pts[0]!, r.pts[r.pts.length - 1]!]);
    for (const r of this.m.roads) for (const e of [0, r.pts.length - 1]) {
      const p = r.pts[e]!;
      let best: { y: number } | null = null, bd = 9;
      for (const q of this.m.roads) {
        if (q === r) continue;
        for (const o of q.pts) { const d = dist2(o.x, o.z, p.x, p.z); if (d < bd) { bd = d; best = o; } }
      }
      if (best && r.kind === 'dirt') {
        const dy = best.y - p.y;
        for (let k = 0; k < 14; k++) { const o = r.pts[e === 0 ? k : e - k]; if (o) o.y += dy * (1 - k / 14); }
      }
    }
    void ends;
    for (const f of flats) stamp(f.x, f.z, f.y, f.r, f.r + f.soft);
    for (const r of this.m.roads) for (const p of r.pts) stamp(p.x, p.z, p.y - 0.06, r.w * 0.5 + 1.6, r.w * 0.5 + 10);
    for (let k = 0; k < n * n; k++) if (wgt[k]! > 0) heights[k] = lerp(heights[k]!, acc[k]! / wgt[k]!, maxw[k]!);
    // Järnväg i norr: en platt remsa
    const ry = 3.4;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * step - half, z = j * step - half, d = Math.abs(z + 268);
      if (x > -290 && x < 290) { const w = 1 - smooth(5, 15, d); if (w > 0) heights[j * n + i] = lerp(heights[j * n + i]!, ry, w); }
    }
    // Stadens kant: marken möter gatan utan steg, även där tomter och vägar har höjt den
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * step - half, z = j * step - half, d = Math.hypot(Math.max(CITY.x0 - x, 0, x - CITY.x1), Math.max(CITY.z0 - z, 0)), k = j * n + i;
      if (d < 8 && z < CITY.z1 && heights[k]! > 0) heights[k] = heights[k]! * smooth(1.5, 8, d);
    }
    this.m.extracts.push(
      { id: 0, key: 'boat', name: 'Smugglarbåten', x: 93.7, y: 0.12, z: 243, r: 5, kind: 'boat', yaw: 0 },
      { id: 1, key: 'train', name: 'Godståget', x: -70, y: ry, z: -261, r: 6, kind: 'train', yaw: 0 },
      { id: 2, key: 'plane', name: 'Skogsflyget', x: 206, y: this.H(206, -182), z: -182, r: 7, kind: 'plane', yaw: -0.4 },
    );
  }

  // ------------------------------------------------------------------ öppna hus (skal)

  private shell(kind: ShellKind, key: string, name: string, x: number, z: number, yaw: number, w: number, d: number, h: number, o: {
    N?: Opening[]; E?: Opening[]; S?: Opening[]; W?: Opening[]; inner?: WallSeg[]; doors?: [number, number, number, number, number, DoorDef['look'], LockKind][];
    style?: BuildingStyle; tint?: number; trim?: number; inTint?: number; floor?: Shell['floorMat']; roofed?: boolean; lights?: [number, number, number, number][]; y?: number;
  }): { s: Shell; at: (lx: number, lz: number) => [number, number]; P: (t: string, lx: number, lz: number, r?: number, o?: Partial<Prop>) => Prop; yaw: number } {
    const hw = w / 2, hd = d / 2, t = 0.3;
    const walls: WallSeg[] = [
      { x0: -hw, z0: -hd, x1: hw, z1: -hd, h, t, op: o.N ?? [], ext: true },
      { x0: hw, z0: -hd, x1: hw, z1: hd, h, t, op: o.E ?? [], ext: true },
      { x0: hw, z0: hd, x1: -hw, z1: hd, h, t, op: (o.S ?? []).map((q) => ({ ...q, a: w - q.b, b: w - q.a })), ext: true },
      { x0: -hw, z0: hd, x1: -hw, z1: -hd, h, t, op: (o.W ?? []).map((q) => ({ ...q, a: d - q.b, b: d - q.a })), ext: true },
      ...(o.inner ?? []),
    ];
    const y = o.y ?? this.H(x, z);
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    const s: Shell = {
      id: this.id++, key, kind, name, x, z, y, yaw, w, d, h, walls, style: o.style ?? 'plaster', tint: o.tint ?? 0xd9b27c, trim: o.trim ?? 0xf0ebe0,
      inTint: o.inTint ?? 0xd8d2c4, floorMat: o.floor ?? 'tiles', roofed: o.roofed ?? false,
      lights: (o.lights ?? []).map(([lx, lz, col, i]) => { const [X, Z] = at(lx, lz); return { x: X, z: Z, c: col, i }; }),
    };
    this.m.shells.push(s);
    for (const l of s.lights) this.light(l.x, y + h - 0.7, l.z, l.c, l.i, Math.max(w, d) * 0.62 + 2, 'always');
    // Glasrutor
    for (const wl of walls) {
      const L = Math.hypot(wl.x1 - wl.x0, wl.z1 - wl.z0), ux = (wl.x1 - wl.x0) / L, uz = (wl.z1 - wl.z0) / L;
      const wy = Math.atan2(-uz, ux);
      for (const q of wl.op) if (q.k === 'win' || q.k === 'shop') {
        const m = (q.a + q.b) / 2;
        const [X, Z] = at(wl.x0 + ux * m, wl.z0 + uz * m);
        this.m.panes.push({ id: this.m.panes.length, x: X, z: Z, y0: y + q.y0, y1: y + q.y1, hw: (q.b - q.a) / 2, yaw: yaw + wy, shell: s.id });
      }
    }
    for (const [lx, lz, ly, dw, dh, look, lock] of o.doors ?? []) {
      const [X, Z] = at(lx, lz);
      this.m.doors.push({ id: this.m.doors.length, x: X, y, z: Z, yaw: yaw + ly, w: dw, h: dh, look, lock, shell: s.id });
    }
    const P = (pt: string, lx: number, lz: number, r = 0, po: Partial<Prop> = {}) => { const [X, Z] = at(lx, lz); return this.prop(pt, X, Z, yaw + r, { y: y + (po.y ?? 0), ...po, ...(po.y !== undefined ? { y: y + po.y } : {}) }); };
    return { s, at, P, yaw };
  }
  private heist(sh: { s: Shell; at: (x: number, z: number) => [number, number] }, k: HeistPoint['k'], lx: number, lz: number, r = 1.6, key = '') {
    const [x, z] = sh.at(lx, lz);
    this.m.heists.push({ id: this.m.heists.length, key: key || `${sh.s.key}-${k}${this.m.heists.length}`, shell: sh.s.id, k, x, y: sh.s.y, z, r });
  }
  private npc(sh: { s: Shell; at: (x: number, z: number) => [number, number] }, k: NpcSpot['k'], lx: number, lz: number, yaw: number) {
    const [x, z] = sh.at(lx, lz);
    this.m.npcs.push({ x, y: sh.s.y, z, yaw: sh.s.yaw + yaw, k, shell: sh.s.id, key: sh.s.key });
  }

  // ------------------------------------------------------------------ staden

  private city(): void {
    const r = this.rng;
    // --- r0c0 Macken
    {
      const sh = this.shell('mack', 'mack', 'TANKA 24', -93.75, 60.4, Math.PI, 14, 9, 4, {
        S: [o(2.6, 3.8, 0.7, 2.9, 'shop'), o(6.2, 1.8, 0, 2.5, 'door'), o(10.2, 4.8, 0.7, 2.9, 'shop')],
        N: [o(11.6, 1.2, 0, 2.3, 'door')],
        inner: [w(-7, -1.6, 7, -1.6, 4, [o(11.75, 1.2, 0, 2.3, 'door')])],
        doors: [[-0.8, 4.5, 0, 1.8, 2.5, 'glass', 'none'], [4.6, -4.5, 0, 1.2, 2.3, 'steel', 'locked'], [4.75, -1.6, 0, 1.2, 2.3, 'wood', 'staff']],
        style: 'modern', tint: 0xe8e4da, trim: 0xd8432f, inTint: 0xe6e2d6, floor: 'checker', roofed: true,
        lights: [[-3, 1.5, 0xfff0d8, 0.8], [3.5, 1.5, 0xfff0d8, 0.8], [0, -3.2, 0xffd9a0, 0.5]],
      });
      sh.P('counter', -4.6, 1.4, HP, { w: 3.4, txt: 'mack' }); sh.P('cashreg', -4.5, 1.1, -HP, { y: 1.02 });
      sh.P('shelf', 1.6, 1.4, 0, { w: 3 }); sh.P('shelf', 1.6, -0.2, 0, { w: 3 }); sh.P('fridge', 6.4, 1.6, -HP, { w: 3 }); sh.P('coffee', -6.5, 3.6, HP);
      sh.P('safe', -5.8, -3.6, 0); sh.P('crate', 1.5, -3.6, 0.2); sh.P('crate', 2.6, -3.7, -0.1); sh.P('box', 6, -2.6, 0.3);
      this.npc(sh, 'clerk', -5.7, 1.4, -HP); this.heist(sh, 'register', -4.5, 1.2); this.heist(sh, 'safe', -5.6, -2.8);
      this.sign(-93.75, 3.85, 55.5, Math.PI, 7, 1.1, 'TANKA 24', 'box', 0xff4a2e, 0xffffff);
      // Pumptak
      this.prop('canopy', -93.75, 40, 0, { w: 20, d: 10, h: 5.2 });
      for (const px of [-100, -87.5]) for (const pz of [38, 42.4]) this.prop('pump', px, pz, 0);
      for (const px of [-99, -88.5]) this.light(px, 4.7, 40, 0xeaf4ff, 1.35, 11, 'always');
      this.prop('totem', -115, 24.5, HP, { txt: 'TANKA' }); this.light(-115, 5, 25.5, 0xff5a3a, 0.9, 9, 'neon');
      this.bld(-76, 33, 9, 17, 1, 'ind', { h: 4.6, roof: 'flat', tint: 0xb9c4cc, name: 'Biltvätt', y0: CURB });
      this.sign(-80.6, 3.6, 33, -HP, 5, 1, 'BILTVÄTT', 'box', 0x3fb8ff, 0xffffff);
      this.prop('dumpster', -111, 62, 0); this.prop('dumpster', -108.6, 62.2, 0.1); this.prop('pallet', -82, 63.4, 0.2); this.prop('tires', -72.5, 62, 0); this.prop('tires', -74.3, 62.9, 0.7);
      this.prop('fence', -93.75, 66, 0, { w: 46, h: 2 }); this.prop('vending', -101.9, 55.3, Math.PI); this.prop('airpump', -84.9, 53, 0);
      this.m.loot.push({ x: -111, y: CURB, z: 60.6, r: 0, k: 'trash' }, { x: -72, y: CURB, z: 45, r: 0.4, k: 'tool' });
      this.m.cars.push({ x: -100, z: 34.6, yaw: HP, k: 'sedan' }, { x: -73.5, z: 52, yaw: 0, k: 'van' });
      this.billboard(-116, 48, HP, 'NATTRABATT', 0xffb020);
    }
    // --- r0c1 Bostadskvarter runt en gård
    {
      this.bld(-47.2, 27.1, 14.4, 11, 4, 'plaster', { shops: [S('N', 1.5, 7, 'cafe', 'CAFÉ GRAND', 0xffc46b), S('N', 8.2, 13, 'shop', 'KEMTVÄTT', 0x7fe0ff)] });
      this.bld(-33, 27.1, 14, 11, 5, 'plaster', { shops: [S('N', 1, 6.6, 'shop', 'BINGO', 0xff4fa0), S('N', 7.6, 13, 'shop', 'TOBAK', 0x57ff9a)] });
      this.bld(-15.8, 27.1, 12.4, 11, 4, 'brick', { shops: [S('E', 1.2, 9.6, 'shop', 'BLOMMOR', 0xff7fb0), S('N', 2, 10, 'shop', 'GRILL', 0xff8a3c)] });
      this.bld(-48.9, 44.8, 11, 24, 4, 'funkis', { roof: 'flat' });
      this.bld(-15.1, 51.8, 11, 29, 5, 'plaster', { shops: [S('E', 2, 9, 'shop', 'CYKLAR', 0x7fd0ff), S('E', 11, 18, 'shop', 'SKIVOR', 0xc77bff), S('E', 20, 27, 'shop', 'KEBAB', 0xffa53c)] });
      this.prop('swing', -31, 47, 0.3); this.prop('sandbox', -26, 52, 0); this.prop('bench', -36, 50, HP); this.prop('bench', -31, 41, 0); this.prop('dumpster', -41, 36, HP); this.prop('dumpster', -41, 38.4, HP);
      this.prop('laundry', -36.5, 57.5, 0.2); this.prop('bikerack', -23, 38, HP); this.prop('bush', -38, 44); this.prop('bush', -24, 57); this.prop('tree_city', -29, 58, 0); this.prop('tree_city', -36, 43.6, 0, { s: 0.85 });
      this.prop('wall', -32, 65.6, 0, { w: 20, h: 1.2 }); this.prop('lamp_park', -29, 49.5); this.prop('hoop', -40, 62, -HP); this.prop('ac', -42.9, 41.2, HP, { y: 3 }); this.prop('ac', -21.2, 45, -HP, { y: 5.4 });
      this.m.loot.push({ x: -41, y: CURB, z: 39.9, r: 0, k: 'trash' }, { x: -22, y: CURB, z: 63.5, r: 0, k: 'crate' });
      this.m.cars.push({ x: -27.5, z: 62.2, yaw: HP, k: 'hatch' });
    }
    // --- r0c2 Stadsparken
    {
      const cx = 32, cz = 44;
      this.prop('pavilion', cx, cz, 0); this.light(cx, 3.4, cz, 0xffc27a, 1.3, 10, 'street');
      this.prop('statue', 47.5, 28.5, -0.6); this.prop('fountain', 18, 28, 0, { s: 0.7 });
      this.kiosk(15.5, 60, HP * 0.5, 'KORV', 0xffb13a);
      for (const [x, z] of [[13, 24], [24, 23.5], [38, 23.8], [53, 36], [52, 49], [50, 62], [38, 64], [25, 62.5], [12, 50], [12.5, 38], [24, 35], [41, 53], [43, 36], [22, 53]] as const) this.prop('tree_city', x + r.range(-1, 1), z + r.range(-1, 1), 0, { s: r.range(0.85, 1.25) });
      for (const [x, z, a] of [[26, 41, HP], [38, 47, -HP], [32, 37.5, 0], [30, 51, Math.PI], [19, 33, 0.4]] as const) this.prop('bench', x, z, a);
      for (const [x, z] of [[22, 44], [42, 44], [32, 32], [32, 56], [14, 30], [50, 56]] as const) this.prop('lamp_park', x, z);
      for (let i = 0; i < 16; i++) this.prop('bush', r.chance(0.5) ? r.pick([11.2, 53]) + r.range(-0.6, 0.6) : r.range(12, 52), r.chance(0.5) ? r.pick([22.6, 65.2]) + r.range(-0.4, 0.4) : r.range(24, 64), 0, { s: r.range(0.7, 1.2) });
      this.m.loot.push({ x: 40, y: CURB, z: 60, r: 0.5, k: 'trash' });
    }
    // --- r0c3 Ställverket och Skroten
    {
      this.prop('fence', 80, 22.4, 0, { w: 20, h: 2.4 }); this.prop('fence', 70.2, 37, HP, { w: 29, h: 2.4 }); this.prop('fence', 90, 37, HP, { w: 29, h: 2.4 }); this.prop('fence', 75, 51.6, 0, { w: 9, h: 2.4 }); this.prop('fence', 87.5, 51.6, 0, { w: 5, h: 2.4 });
      for (const [x, z] of [[76, 29], [84, 29], [76, 38], [84, 38]] as const) this.prop('transformer', x, z, 0);
      for (const z of [25.5, 33.5, 42.5]) this.prop('gantry', 80, z, 0, { w: 16 });
      this.bld(76, 47.4, 7, 5, 1, 'ind', { h: 3.2, roof: 'flat', tint: 0x9aa3a5, y0: CURB, name: 'Ställverk' });
      this.sign(80, 2, 22.2, Math.PI, 2.2, 0.8, 'LIVSFARA', 'plate', 0xffd23a); this.light(80, 5, 37, 0xbfe0ff, 0.8, 13, 'street');
      // Skroten
      this.prop('corr', 104.5, 22.4, 0, { w: 27, h: 2.6 }); this.prop('corr', 117.6, 44, HP, { w: 43, h: 2.6 }); this.prop('corr', 91.5, 33, HP, { w: 21, h: 2.6 }); this.prop('corr', 91.5, 60, HP, { w: 12, h: 2.6 });
      const sh = this.shell('skrot', 'skrot', 'Rostigs Skrot', 110.8, 61.2, Math.PI, 10, 7, 3.4, {
        S: [o(2.2, 2.6, 0.9, 2.3, 'win'), o(6.4, 1.5, 0, 2.3, 'door')], doors: [[1.4, 3.5, 0, 1.5, 2.3, 'steel', 'none']],
        style: 'ind', tint: 0x7c8a86, trim: 0x3c4245, inTint: 0x9b9484, floor: 'concrete', roofed: true, lights: [[0, 0.5, 0xffdcb2, 0.8]],
      });
      sh.P('counter', 0, -0.6, 0, { w: 5 }); sh.P('gunrack', -1.5, -3.2, 0); sh.P('crate', 4, -2.4, 0.2); sh.P('crate', 4.1, -2.5, 0.5, { y: 1 }); sh.P('box', -4.2, 1.8, 0.1); sh.P('toolrack', 2, -3.25, 0);
      this.npc(sh, 'dealer', 0, -1.9, Math.PI);
      const [dx, dz] = sh.at(0, 0.7); this.m.dealer = { x: dx, y: sh.s.y, z: dz };
      this.sign(110.8, 3.1, 57.55, Math.PI, 4.2, 0.9, 'ROSTIGS SKROT', 'flat', 0xffb84a);
      for (const [x, z, a, n] of [[96, 27, 0.2, 3], [101.5, 26.5, -0.1, 2], [107, 27.2, 0.1, 3], [113.5, 30, 1.4, 2], [114, 38, 1.6, 3], [96, 36, 1.5, 2], [103, 37.5, 0.4, 1], [114, 47, 1.5, 2], [95.4, 57, 0.1, 2]] as const) this.prop('wrecks', x, z, a, { h: n });
      this.prop('magnetcrane', 105, 45, 0.6); this.prop('tires', 99, 63, 0); this.prop('tires', 97, 62, 1); this.prop('scrapheap', 107.5, 33.8, 0); this.prop('scrapheap', 99, 47.5, 1.2);
      this.light(100, 6, 52, 0xffa552, 1.1, 14, 'street'); this.prop('lamp', 100, 53.5, 0, { v: 0.1 });
      this.m.scraps.push(...[[107.5, 36.6], [101.4, 47.8], [98.8, 41], [111, 43], [93.6, 50]].map(([x, z]) => ({ id: this.id++, x: x!, y: CURB, z: z!, r: r.range(0, 6) })));
      this.m.loot.push({ x: 116, y: CURB, z: 54, r: -HP, k: 'tool' }, { x: 93.4, y: CURB, z: 30, r: HP, k: 'tool' }, { x: 87, y: CURB, z: 48.6, r: 0, k: 'tech' });
    }
    this.policeBlock();
    // --- r1c1 Storgatan väst
    {
      const live = this.shell('narlivs', 'narlivs', 'NÄRLIVS', -15.6, 87.6, HP, 12, 12, 3.9, {
        S: [o(2.7, 3.8, 0.55, 2.9, 'shop'), o(6, 1.7, 0, 2.5, 'door'), o(9.3, 3.8, 0.55, 2.9, 'shop')], N: [o(9.4, 1.2, 0, 2.3, 'door')],
        inner: [w(-6, -2.3, 6, -2.3, 3.9, [o(9.3, 1.2, 0, 2.3, 'door')])],
        doors: [[0, 6, 0, 1.7, 2.5, 'glass', 'none'], [3.4, -6, 0, 1.2, 2.3, 'steel', 'locked'], [3.3, -2.3, 0, 1.2, 2.3, 'wood', 'staff']],
        tint: 0xe0c08a, inTint: 0xe9e4d4, floor: 'checker', lights: [[-2.5, 2, 0xf4fbff, 0.82], [2.8, 2, 0xf4fbff, 0.82], [0, -4.2, 0xffd9a0, 0.5]],
      });
      live.P('counter', -4.1, 2.6, HP, { w: 3.6 }); live.P('cashreg', -4, 2.2, -HP, { y: 1.02 });
      live.P('shelf', 1.4, 3.4, 0, { w: 4 }); live.P('shelf', 1.4, 0.9, 0, { w: 4 }); live.P('fridge', 5.5, 1.6, -HP, { w: 5 }); live.P('candy', -4.4, -1.1, 0.2);
      live.P('safe', -5, -5.2, 0); live.P('crate', -1.5, -5, 0); live.P('box', -0.2, -5.1, 0.3); live.P('box', -0.1, -5, 0.1, { y: 0.55 }); live.P('crate', 5, -4.6, 0.1);
      this.npc(live, 'clerk', -5.2, 2.6, -HP); this.heist(live, 'register', -4, 2.3); this.heist(live, 'safe', -4.8, -4.4);
      this.bld(-15.6, 87.6, 12, 12, 3, 'plaster', { lift: 3.9, tint: 0xe0c08a, roof: 'mansard' });
      this.sign(-9.35, 3.4, 87.6, HP, 6.4, 0.95, 'NÄRLIVS', 'box', 0x35d07f, 0xffffff); this.sign(-8.7, 5.6, 92.6, 0, 1.1, 2.6, '24H', 'blade', 0x3dffa2);
      this.bld(-15.6, 98.1, 12, 9, 4, 'brick', { shops: [S('E', 0.8, 8.2, 'tattoo', 'BLÄCK & NÅL', 0xff3355)] });
      this.sign(-8.6, 6.4, 96, 0, 1.4, 4.4, 'TATUERING', 'blade', 0xff2d6f, 0x111111, true);
      this.bld(-15.6, 110.9, 12, 9.8, 4, 'plaster', { shops: [S('E', 0.8, 5, 'pizza', 'PIZZERIA ROMA', 0xff5a3c), S('E', 5.4, 9.2, 'bar', 'KARAOKE', 0xc86bff)] });
      this.bld(-15.6, 121.1, 12, 10.6, 5, 'plaster', { shops: [S('E', 0.8, 5.2, 'pawn', 'PANTBANKEN', 0xffd24a), S('E', 5.8, 10, 'barber', 'FRISÖR', 0x6fd8ff), S('S', 2, 10, 'shop', 'APOTEK', 0x4dff88)] });
      this.bld(-48.9, 92.3, 11, 21.4, 4, 'funkis', { roof: 'flat', shops: [S('W', 2, 9, 'shop', 'LIVS', 0xff9a4a), S('W', 12, 19, 'shop', 'TV & RADIO', 0x62b6ff)] });
      this.bld(-48.9, 116.2, 11, 20.4, 5, 'plaster', { shops: [S('W', 2, 9, 'bar', 'KVARTERSKROG', 0xffb060), S('S', 1.5, 9.5, 'shop', 'SOLARIUM', 0xff7bd5)] });
      // Gränden
      for (const [x, z, a] of [[-24.3, 84.5, HP], [-24.3, 87, HP], [-41, 99, -HP], [-41, 113, -HP], [-24.2, 118, HP]] as const) this.prop('dumpster', x, z, a);
      this.prop('trashbags', -25, 89.6); this.prop('trashbags', -40.6, 101.4); this.prop('trashbags', -24.6, 115.6); this.prop('pallet', -39.8, 117.5, 0.4); this.prop('crate', -26, 100, 0.3); this.prop('crate', -26.4, 100.9, 1, { s: 0.8 });
      this.prop('hoop', -33, 125, Math.PI); this.prop('couch', -36, 95, 0.8); this.prop('barrelfire', -34, 97.6); this.light(-34, 1.6, 97.6, 0xff7a2a, 1.4, 8, 'always'); this.prop('ac', -43.1, 97.6, HP, { y: 5.6 }); this.prop('ac', -21.3, 107.6, -HP, { y: 6.4 });
      this.prop('ac', -21.3, 99.5, -HP, { y: 3.2 }); this.prop('ac', -21.3, 119.5, -HP, { y: 4.6 }); this.prop('ac', -43.1, 108.8, HP, { y: 3.4 });
      this.light(-23, 3.6, 104.3, 0xff9f5a, 0.9, 9, 'street'); this.prop('walllamp', -21.5, 102.4, -HP, { y: 3.4 }); this.light(-42, 3.6, 104.4, 0x7fd8ff, 0.8, 9, 'street'); this.prop('walllamp', -43.3, 103.4, HP, { y: 3.4 });
      this.prop('graffiti', -21.55, 90, -HP, { y: 1.5, w: 5, h: 2.2 }); this.prop('graffiti', -43.35, 93.4, HP, { y: 1.5, w: 6, h: 2.4 }); this.prop('graffiti', -43.35, 119, HP, { y: 1.5, w: 5, h: 2.2 });
      this.m.loot.push({ x: -24.2, y: CURB, z: 82.6, r: HP, k: 'trash' }, { x: -41.2, y: CURB, z: 111, r: -HP, k: 'trash' }, { x: -24, y: CURB, z: 121, r: HP, k: 'crate' }, { x: -33, y: CURB, z: 121.8, r: 0, k: 'tool' });
      this.m.cars.push({ x: -31.5, z: 106.6, yaw: 0, k: 'hatch' });
    }
    // --- r1c2 Stortorget och banken
    {
      const b = this.shell('bank', 'bank', 'NORRHAMNS SPARBANK', 32, 88.6, 0, 22, 14, 5.2, {
        S: [o(3.2, 2.6, 1, 3.6, 'win'), o(7, 2.6, 1, 3.6, 'win'), o(11, 2.4, 0, 2.9, 'door'), o(15, 2.6, 1, 3.6, 'win'), o(18.8, 2.6, 1, 3.6, 'win')],
        N: [o(19.4, 1.2, 0, 2.3, 'door')],
        inner: [w(-11, -1.4, 11, -1.4, 5.2, [o(5.2, 2.2, 0, 2.7, 'door'), o(12.6, 1.2, 0, 2.3, 'door'), o(18.6, 1.2, 0, 2.3, 'door')]), w(-2, -7, -2, -1.4, 5.2, []), w(4.4, -7, 4.4, -1.4, 5.2, [])],
        doors: [[0, 7, 0, 2.4, 2.9, 'glass', 'none'], [8.4, -7, 0, 1.2, 2.3, 'steel', 'locked'], [-5.8, -1.4, 0, 2.2, 2.7, 'vault', 'vault'], [1.6, -1.4, 0, 1.2, 2.3, 'wood', 'staff'], [7.6, -1.4, 0, 1.2, 2.3, 'steel', 'staff']],
        tint: 0xc9b48e, inTint: 0xcfc3a8, floor: 'marble', lights: [[-6, 2.6, 0xffe2b0, 1.15], [6, 2.6, 0xffe2b0, 1.15], [-6.4, -4.2, 0xdff0ff, 0.8], [1.2, -4.2, 0xffe2b0, 0.7], [7.6, -4.2, 0xffe2b0, 0.7]],
      });
      b.P('teller', -4.5, 1.2, 0, { w: 9 }); b.P('teller', 5.4, 1.2, 0, { w: 6 }); for (const x of [-8, -3.4, 3.4, 8]) b.P('column', x, 4.3, 0, { h: 5.2 });
      b.P('desk', 1.2, -4.8, 0); b.P('desk', 7.6, -5, 0); b.P('plant', -10.2, 6, 0); b.P('plant', 10.2, 6, 0); b.P('ropes', -2, 3.6, 0); b.P('atm', 9.9, 1.4, -HP); b.P('atm', 9.9, 2.8, -HP); b.P('safe', 10, -6.2, 0);
      b.P('goldrack', -10.36, -4.4, HP); b.P('goldrack', -6.4, -6.36, 0); b.P('deposit', -2.18, -4.1, -HP, { w: 3.6, h: 2.6 }); b.P('cashtrolley', -6.4, -3.4, 0.3); b.P('valvhylla', -10.42, -5.98, HP, { w: 1.2 });
      this.npc(b, 'clerk', -5.5, 0.3, 0); this.npc(b, 'clerk', 4.8, 0.3, 0); this.npc(b, 'guard', 9.4, 4.8, HP * 0.7);
      this.heist(b, 'register', -5.25, 1.03); this.heist(b, 'register', 4.65, 1.03); this.heist(b, 'vault', -6.4, -4.2, 2.4); this.heist(b, 'goldrack', -9, -4.4); this.heist(b, 'goldrack', -6.4, -5.6); this.heist(b, 'safe', 9.6, -5.3);
      this.bld(32, 88.6, 22, 14, 2, 'plaster', { lift: 5.2, tint: 0xc9b48e, roof: 'hip', roofTint: 0x5f8f7f, seed: 77 });
      this.sign(32, 4.6, 95.95, 0, 10, 0.8, 'NORRHAMNS SPARBANK', 'plate', 0xe8c46a); this.sign(32, 12.6, 95.9, 0, 3.6, 1.5, 'BANK', 'neon', 0xffd052);
      this.bld(14.6, 88, 10, 12.8, 4, 'plaster', { shops: [S('S', 1, 9, 'cafe', 'KONDITORI', 0xffb6d2), S('W', 2, 11, 'shop', 'BOKHANDEL', 0x9fe0ff)] });
      this.bld(49.2, 88, 10.4, 12.8, 5, 'plaster', { shops: [S('S', 1, 9.4, 'shop', 'KLÄDER', 0xff6fcf), S('E', 2, 11, 'shop', 'UR & GULD', 0xffd76a)] }); this.m.klad.push({ x: 49.2, y: CURB, z: 94.5, t: 1, n: 'Klädbutiken', pris: KLADPRIS, v: 1 });
      this.prop('fountain', 32, 112.5, 0, { s: 1.15 }); this.light(32, 1.4, 112.5, 0x6fd8ff, 1.1, 9, 'neon');
      for (const [x, z, a] of [[25, 107, 0.7], [39, 107, -0.7], [25, 118, 2.4], [39, 118, -2.4]] as const) this.prop('bench', x, z, a);
      for (const [x, z] of [[14, 102], [50, 102], [14, 122.5], [50, 122.5], [32, 124]] as const) { this.prop('tree_city', x, z, 0, { s: 0.8 }); this.prop('treebox', x, z); }
      for (const [x, z] of [[21, 104], [43, 104], [21, 121], [43, 121]] as const) this.prop('lamp_park', x, z);
      for (const [x, z] of [[14, 97.6], [17.5, 98.6], [12.8, 100]] as const) this.prop('cafetable', x, z, r.range(0, 3));
      this.kiosk(48, 113, -HP, 'MUNKAR', 0xff7ab8); this.prop('foodtruck', 14.5, 113.5, 0.15); this.light(16.5, 2.4, 113.5, 0xffcf7a, 1.2, 8, 'street');
      this.prop('stringlights', 32, 112, 0, { w: 30, d: 20, h: 5.2 });
      this.m.loot.push({ x: 49.6, y: CURB, z: 125.4, r: 0, k: 'trash' });
    }
    // --- r1c3 Guldsmeden, hotellet, bion och parkeringsdäcket
    {
      this.bld(77.6, 88.4, 16, 13.6, 8, 'modern', { roof: 'flat', fh: 3.2, tint: 0x55636f, shops: [S('W', 2, 11.6, 'hotel', 'HOTELL NORR', 0xff3d7f), S('N', 2, 14, 'shop', 'LOBBYBAR', 0x5fd0ff)] });
      this.sign(68.9, 17, 92, 0, 2, 11, 'HOTELL', 'blade', 0xff2f74); this.sign(77.6, 27.6, 95.4, 0, 9, 2, 'HOTELL NORR', 'neon', 0xff4a86); this.sign(77.6, 27.6, 81.4, Math.PI, 9, 2, 'HOTELL NORR', 'neon', 0xff4a86);
      const g = this.shell('guld', 'guld', 'GULDSMEDEN', 75.3, 101.6, -HP, 11, 11.4, 3.9, {
        S: [o(2.5, 3.4, 0.6, 3, 'shop'), o(5.5, 1.6, 0, 2.5, 'door'), o(8.5, 3.4, 0.6, 3, 'shop')], N: [o(8.6, 1.2, 0, 2.3, 'door')],
        inner: [w(-5.5, -2.3, 5.5, -2.3, 3.9, [o(8.6, 1.2, 0, 2.3, 'door')])],
        doors: [[0, 5.7, 0, 1.6, 2.5, 'glass', 'none'], [3.1, -5.7, 0, 1.2, 2.3, 'steel', 'locked'], [3.1, -2.3, 0, 1.2, 2.3, 'steel', 'staff']],
        style: 'plaster', tint: 0x9fb4a8, inTint: 0x46505a, floor: 'carpet', lights: [[-2.6, 2, 0xfff2d0, 1.25], [2.6, 2, 0xfff2d0, 1.25], [0, -4.2, 0xffe2b0, 0.6]],
      });
      for (const [x, z, a] of [[-4.6, 3, HP], [-4.6, 0.6, HP], [4.6, 3, -HP], [4.6, 0.6, -HP], [0, 1.6, 0]] as const) { g.P('display', x, z, a); this.heist(g, 'display', x * 0.86, z, 1.5); }
      g.P('counter', 0, -0.7, 0, { w: 3, txt: 'fin' }); g.P('safe', -4.4, -5, 0); g.P('desk', -0.8, -4.6, 0); g.P('plant', 4.8, 5, 0);
      this.npc(g, 'clerk', 0, -1.6, 0); this.heist(g, 'safe', -4.2, -4.2);
      this.bld(75.3, 101.6, 11.4, 11, 3, 'plaster', { lift: 3.9, tint: 0x9fb4a8, roof: 'mansard' });
      this.sign(69.3, 3.45, 101.6, -HP, 6, 0.85, 'GULDSMEDEN', 'plate', 0xffd77a); this.sign(68.6, 6.6, 104.6, 0, 1.5, 2.2, 'GULD', 'blade', 0xffc840);
      this.bld(78.8, 117.5, 18.4, 17.6, 2, 'funkis', { roof: 'flat', gh: 5, fh: 4.4, tint: 0xb85a4a, shops: [S('W', 1.4, 16, 'cinema', 'BIO SAGA', 0xffe06a), S('S', 2, 9, 'shop', 'GODIS', 0xff7bd5)] });
      this.sign(68.7, 9.9, 117.5, 0, 2, 7.4, 'BIO', 'blade', 0xffd23c); this.sign(68.9, 5.15, 117.5, -HP, 12, 1.6, 'IKVÄLL: RAZZIA', 'box', 0xfff2cc, 0x201510); this.sign(78.8, 10.6, 126.6, 0, 7, 1.8, 'SAGA', 'script', 0xff5a4a);
      this.prop('parkdeck', 105, 104, 0, { w: 24, d: 40, h: 3.3 });
      for (const z of [90, 100, 110, 120]) this.light(105, 2.9, z, 0xd8f0ff, 0.75, 9, 'always');
      this.light(97, 7.5, 95, 0xffc27a, 0.9, 12, 'street'); this.light(113, 7.5, 113, 0xffc27a, 0.9, 12, 'street');
      this.sign(92.6, 4.4, 104, -HP, 3.4, 1.4, 'P-HUS', 'box', 0x3f8bff, 0xffffff);
      this.m.loot.push({ x: 115.8, y: CURB, z: 86, r: -HP, k: 'crate' }, { x: 94.5, y: CURB + 3.3, z: 122, r: 0, k: 'tool' }, { x: 88.8, y: CURB, z: 97, r: HP, k: 'trash' });
      this.m.cars.push({ x: 110.5, z: 98, yaw: HP, k: 'sport', lock: true }, { x: 99.5, z: 108, yaw: -HP, k: 'sedan' }, { x: 110.5, z: 115, yaw: HP, k: 'wagon' });
      for (const [x, z, a] of [[90.4, 85, 0], [90.4, 106, 0], [90.4, 122, 0]] as const) this.prop('dumpster', x - 1.2, z, HP + a);
    }
    this.harbour();
    this.streetFurniture();
  }

  private kiosk(x: number, z: number, yaw: number, txt: string, c: number) {
    this.prop('kiosk', x, z, yaw, { txt, c });
    this.sign(x + Math.sin(yaw) * 1.45, this.H(x, z) + 2.75, z + Math.cos(yaw) * 1.45, yaw, 2.4, 0.7, txt, 'neon', c);
    this.light(x + Math.sin(yaw) * 1.6, 2, z + Math.cos(yaw) * 1.6, 0xffe2b0, 1, 6, 'street');
  }
  private billboard(x: number, z: number, yaw: number, txt: string, c: number) {
    this.prop('billboard', x, z, yaw, { txt, c }); this.light(x + Math.sin(yaw) * 2, 6.4, z + Math.cos(yaw) * 2, 0xffffff, 0.9, 9, 'neon');
  }

  private policeBlock(): void {
    const r = this.rng;
    const p = this.shell('polis', 'polis', 'POLISHUSET', -102.9, 100, HP, 24, 30, 4.2, {
      S: [o(3, 3.6, 0.8, 3.2, 'win'), o(7.6, 3.6, 0.8, 3.2, 'win'), o(12, 3, 0, 2.8, 'door'), o(16.4, 3.6, 0.8, 3.2, 'win'), o(21, 3.6, 0.8, 3.2, 'win')],
      E: [o(24, 5, 1, 2.8, 'win'), o(15, 4, 1.2, 2.6, 'win')], W: [o(24, 5, 1, 2.8, 'win')], N: [o(12, 1.6, 0, 2.4, 'door')],
      inner: [
        w(-12, 5, 12, 5, 4.2, [o(12, 2.4, 0, 2.6, 'gap')]),
        w(-1.7, 5, -1.7, -15, 4.2, [o(4.5, 1.5, 0, 2.4, 'door'), o(14, 1.5, 0, 2.4, 'door')]),
        w(1.7, 5, 1.7, -15, 4.2, [o(4.5, 1.5, 0, 2.4, 'gap'), o(11.6, 1.3, 0, 2.4, 'bars'), o(17, 1.3, 0, 2.4, 'bars')]),
        w(-12, -4, -1.7, -4, 4.2, []), w(1.7, -4, 12, -4, 4.2, []), w(1.7, -9.4, 12, -9.4, 4.2, []),
      ],
      doors: [[0, 15, 0, 3, 2.8, 'glass', 'none'], [0, -15, 0, 1.6, 2.4, 'steel', 'police'], [-1.7, 0.5, HP, 1.5, 2.4, 'steel', 'police'], [-1.7, -9, HP, 1.5, 2.4, 'vault', 'police'], [1.7, -6.6, HP, 1.3, 2.4, 'bars', 'cell'], [1.7, -12, HP, 1.3, 2.4, 'bars', 'cell']],
      style: 'modern', tint: 0x6d7f92, trim: 0xe8edf2, inTint: 0xaab6bf, floor: 'tiles',
      lights: [[-6, 10, 0xe4f0ff, 0.85], [6, 10, 0xe4f0ff, 0.85], [0, 0, 0xe4f0ff, 0.6], [0, -10, 0xe4f0ff, 0.6], [-7, 0.5, 0xe4f0ff, 0.8], [-7, -9.5, 0xffe6c0, 0.8], [7, 0.5, 0xfff0dc, 0.8], [7, -6.8, 0xcfe4ff, 0.6], [7, -12.2, 0xcfe4ff, 0.6]],
    });
    p.P('reception', 0, 8, 0, { w: 5 }); p.P('waitbench', -9, 13.6, Math.PI, { w: 4 }); p.P('waitbench', 9, 13.6, Math.PI, { w: 4 }); p.P('plant', -11, 6.2); p.P('plant', 11, 6.2); p.P('flag', -3.6, 6.4, 0);
    p.P('gunrack', -11.6, 2.6, HP); p.P('gunrack', -11.6, -0.6, HP); p.P('lockers', -6, -3.6, 0, { w: 6 }); p.P('gunbench', -6.4, 0.8, 0); p.P('shieldrack', -3.6, 4.5, Math.PI);
    p.P('evshelf', -11.4, -7, HP, { w: 4 }); p.P('evshelf', -11.4, -12, HP, { w: 4 }); p.P('evshelf', -7, -14.4, 0, { w: 5 }); p.P('counter', -4.4, -6.2, 0, { w: 3, txt: 'slät' }); p.P('evcrate', -6, -10, 0.3);
    p.P('caseboard', 11.7, 0.5, -HP); p.P('table', 6, 0.6, 0, { w: 3.6 }); p.P('chair', 4.8, 1.55, Math.PI + 0.2); p.P('chair', 7, 1.6, Math.PI - 0.25); p.P('desk', 4.2, -2.9, 0); p.P('coffee', 11.4, 4.3, -HP);
    p.P('bunk', 11.2, -5.4, -HP); p.P('bunk', 11.2, -13.6, -HP); p.P('toilet', 10.8, -8.6, -HP); p.P('toilet', 10.8, -10.4, -HP);
    this.npc(p, 'desk', 0, 7, 0);
    this.bld(-102.9, 100, 30, 24, 3, 'modern', { lift: 4.2, tint: 0x6d7f92, roof: 'flat', fh: 3.5, seed: 9 });
    const A = (lx: number, lz: number) => { const [x, z] = p.at(lx, lz); return { x, y: p.s.y, z }; };
    this.m.hq.armory = A(-10.4, 1); this.m.hq.evidence = A(-7, -11); this.m.hq.board = A(10.4, 0.5); this.m.klad.push({ ...A(-6, -3.3), t: 2, n: 'Skåpen', pris: 0, v: 2.6 });
    this.m.heists.push({ id: this.m.heists.length, key: 'polis-evidence', shell: p.s.id, k: 'evidence', ...A(-7, -12.6), r: 2 });
    this.m.cells = [A(8, -6.8), A(8, -12.2)];
    for (const [lx, lz] of [[-3, 11.5], [3, 11.5], [-7, 9.5], [7, 9.5]] as const) this.m.spawns.police.push({ ...A(lx, lz), yaw: p.yaw + Math.PI });
    this.sign(-87.55, 4.5, 100, HP, 8.6, 1.35, 'POLIS', 'box', 0x2f6bff, 0xffffff); this.sign(-87.4, 13.2, 100, HP, 6, 2, 'POLIS', 'neon', 0x4f8dff);
    this.prop('antenna', -108, 100, 0, { y: 14.7 + CURB }); this.light(-108, 24, 100, 0xff2020, 1.2, 8, 'red');
    // Plan framför + garage
    for (const z of [92, 97, 103, 108]) this.prop('bollard', -85.6, z);
    this.prop('flagpole', -84.5, 95, 0); this.prop('flagpole', -84.5, 105, 0);
    this.m.hq.garage = { x: -77.5, y: CURB, z: 112, yaw: Math.PI };
    this.m.cars.push({ x: -73, z: 92.85, yaw: -HP, k: 'police' }, { x: -73, z: 95.75, yaw: -HP, k: 'police' }, { x: -73, z: 106.45, yaw: -HP, k: 'policevan' });
    this.bld(-110, 120.6, 15.6, 11.4, 1, 'modern', { h: 4.4, tint: 0x5d6d7e, y0: CURB, name: 'Polisgarage' });
    this.sign(-102, 3.6, 120.6, HP, 4.4, 0.9, 'GARAGE', 'plate', 0xdfe9f2);
    this.prop('fence', -94, 126.2, 0, { w: 16, h: 2.4 }); this.prop('barrier', -90, 117, 0.1, { w: 3 }); this.prop('barrier', -93.6, 117.3, -0.1, { w: 3 }); this.prop('cone', -88, 114); this.prop('cone', -87, 115.4); this.prop('dumpster', -99, 124.6, Math.PI);
    this.bld(-111, 84.4, 13.6, 5.6, 1, 'modern', { h: 3.6, tint: 0x7c8896, y0: CURB, name: 'Arrest-intag' });
    this.light(-80, 6, 90, 0xdcebff, 1.1, 15, 'street'); this.light(-80, 6, 112, 0xdcebff, 1.1, 15, 'street'); this.prop('lamp', -83.5, 86.5, 0); this.prop('lamp', -83.5, 115.5, 0);
    for (let i = 0; i < 5; i++) this.prop('bush', -86 + r.range(-0.4, 0.4), 82.6 + i * 1.1, 0, { s: 0.8 });
    this.m.loot.push({ x: -96, y: CURB, z: 124.6, r: 0, k: 'tool' });
  }

  private harbour(): void {
    const r = this.rng;
    // --- r2c0 Fiskhamnen
    this.bld(-104.4, 151, 24, 15, 1, 'ind', { h: 6, roof: 'saw', tint: 0x7f9a9c, name: 'Fiskhall', y0: CURB, shops: [S('S', 3, 9, 'gate', '', 0), S('S', 13, 20, 'gate', '', 0)] });
    this.sign(-104.4, 5, 158.8, 0, 9, 1.4, 'FISKHALLEN', 'flat', 0xeaf6f8);
    for (let i = 0; i < 5; i++) this.bld(-113.5 + i * 7.6, 180, 6.4, 8.4, 1, 'boat', { y0: CURB, ridge: 'z', roof: 'gable', gh: 3.2, h: 3.2 });
    this.bld(-76.5, 150, 11, 13, 2, 'brick', { shops: [S('E', 2, 11, 'bar', 'FISKBAR', 0x59d6ff)] });
    this.prop('netrack', -92, 168, 0.1); this.prop('netrack', -100, 168.6, -0.1); this.prop('netrack', -84, 168.2, 0); for (const [x, z] of [[-110, 163], [-108.6, 163.4], [-109.4, 162], [-88, 162.6], [-86.8, 162.8]] as const) this.prop('fishbox', x, z, r.range(0, 1)); this.prop('fishbox', -109.3, 162.9, 0.4, { y: CURB + 0.42 });
    this.prop('barrel', -96, 161.6); this.prop('barrel', -95.2, 162); this.prop('smallcrane', -79, 171, 0); this.light(-90, 6, 166, 0xffb870, 1.1, 15, 'street'); this.prop('lamp', -91.5, 164.4, 0); this.light(-108, 6, 172, 0xffb870, 0.9, 13, 'street'); this.prop('lamp', -109.5, 171, 0); this.prop('buoys', -72.6, 164, 0.3);
    this.m.loot.push({ x: -112, y: CURB, z: 165, r: 0.2, k: 'crate' }, { x: -73, y: CURB, z: 160, r: HP, k: 'trash' });
    this.m.cars.push({ x: -82, z: 178, yaw: 0, k: 'pickup' });
    // --- r2c1 Klubb Midnatt
    {
      const k = this.shell('klubb', 'klubb', 'KLUBB MIDNATT', -19.6, 158, HP, 16, 20, 5, {
        S: [o(8, 2.2, 0, 2.7, 'door')], N: [o(13.6, 1.3, 0, 2.3, 'door')],
        inner: [w(-8, -5, 8, -5, 5, [o(2.6, 1.4, 0, 2.4, 'gap'), o(12.4, 1.3, 0, 2.3, 'door')]), w(-1.6, -10, -1.6, -5, 5, [])],
        doors: [[0, 10, 0, 2.2, 2.7, 'steel', 'none'], [5.6, -10, 0, 1.3, 2.3, 'steel', 'locked'], [4.4, -5, 0, 1.3, 2.3, 'steel', 'staff']],
        style: 'brick', tint: 0x5b3140, inTint: 0x2b2238, floor: 'concrete',
        lights: [[-3, 4, 0xff2fa0, 1.5], [3, 1, 0x4a5cff, 1.6], [-4, -1.5, 0x9a3cff, 1.4], [6, 6, 0xffa040, 0.8], [3, -7.4, 0xffc07a, 0.8], [-5, -7.4, 0xff4060, 0.7]],
      });
      k.P('barcounter', 5.6, 3.4, -HP, { w: 8 }); k.P('barshelf', 7.6, 3.4, -HP, { w: 7 }); k.P('djbooth', -3, -3.7, 0); k.P('dancefloor', -2.6, 1.2, 0, { w: 7, d: 6 }); for (const z of [-2.6, 0, 2.6, 5.2]) k.P('booth', -7, z, HP);
      k.P('speaker', -7.2, -4.3, 0.3); k.P('speaker', 0.8, -4.3, -0.3); k.P('safe', 0, -9.3, 0); k.P('desk', 3, -8.4, 0); k.P('couch', 6.8, -7.4, -HP); k.P('pool', -5, -7.6, HP); k.P('discoball', -2.6, 1.2, 0, { y: 4 });
      this.npc(k, 'bartender', 6.7, 3.4, HP); this.npc(k, 'guard', 1.6, 8.4, 0.2); this.npc(k, 'guard', 3, -6.6, Math.PI); this.npc(k, 'dancer', -3.6, 1, 0.5); this.npc(k, 'dancer', -1.4, 2.2, 2); this.npc(k, 'dancer', -2.4, -0.4, 4);
      this.heist(k, 'register', 5.4, 3.4, 1.8); this.heist(k, 'safe', 0, -8.5, 1.7);
      this.bld(-19.6, 158, 20, 16, 2, 'brick', { lift: 5, tint: 0x5b3140, roof: 'gable', ridge: 'x', roofTint: 0x33383f });
      this.sign(-9.2, 4.3, 158, HP, 7.6, 1.8, 'MIDNATT', 'mono', 0xff2fa8); this.sign(-8.6, 8.4, 164.6, 0, 1.5, 4.4, 'KLUBB', 'blade', 0x8a4bff); this.prop('ropes', -8.35, 160.1, 0); this.prop('ropes', -8.35, 155.9, 0);
    }
    this.bld(-19.6, 145.8, 20, 8, 3, 'brick', { shops: [S('E', 1, 7, 'bar', 'SNOOKER', 0x5bff8f)] });
    this.bld(-22, 176.6, 24.8, 16.6, 3, 'plaster', { shops: [S('S', 2, 12, 'bar', 'HAMNKROGEN', 0xffa24a), S('S', 14, 23, 'shop', 'REDERI', 0x7fc8ff), S('E', 2, 14, 'bar', 'JAZZ', 0xffd166)] });
    this.bld(-47, 150.6, 14.6, 18, 3, 'brick', { roof: 'gable' }); this.bld(-47, 174.4, 14.6, 21.8, 4, 'brick', { roof: 'gable', shops: [S('S', 2, 12, 'shop', 'SEGELMAKARE', 0xffe2a0)] });
    for (const [x, z, a] of [[-38.7, 151.6, HP], [-37.4, 166.6, 0], [-32.8, 156, HP]] as const) this.prop('dumpster', x, z, a); this.prop('trashbags', -31.6, 158.6); this.prop('barrel', -38.5, 158.4); this.prop('barrel', -38.7, 159.4); this.prop('pallet', -38.4, 162, 0.2);
    this.prop('walllamp', -39.5, 160.5, HP, { y: 3.6 }); this.light(-38.2, 3.6, 160.5, 0xff8a4a, 1, 10, 'street'); this.prop('graffiti', -39.62, 154, HP, { y: 1.5, w: 6, h: 2.4 }); this.prop('graffiti', -29.75, 162.5, -HP, { y: 1.5, w: 4.4, h: 2 }); this.prop('ac', -39.5, 178, HP, { y: 3.4 });
    this.m.loot.push({ x: -38.6, y: CURB, z: 153.7, r: 0, k: 'trash' }, { x: -31.4, y: CURB, z: 151, r: -HP, k: 'crate' });
    this.m.cars.push({ x: -34.6, z: 181.6, yaw: 0, k: 'van' });
    // --- r2c2 Hamnlagret
    {
      const l = this.shell('lager', 'lager', 'HAMNLAGRET', 32, 157, 0, 32, 22, 7, {
        S: [o(5, 5, 0, 4, 'garage'), o(14, 1.4, 0, 2.4, 'door'), o(20, 5, 0, 4, 'garage'), o(27.6, 5, 0, 4, 'garage')],
        N: [o(4, 3, 4.4, 5.8, 'win'), o(12, 3, 4.4, 5.8, 'win'), o(20, 3, 4.4, 5.8, 'win'), o(28, 1.4, 0, 2.4, 'door')], E: [o(6, 3, 4.4, 5.8, 'win'), o(16, 3, 4.4, 5.8, 'win')], W: [o(16, 3, 4.4, 5.8, 'win')],
        inner: [w(8, -11, 8, -4.5, 3.2, []), w(8, -4.5, 16, -4.5, 3.2, [o(1.6, 1.3, 0, 2.3, 'door')])],
        doors: [[-2, 11, 0, 1.4, 2.4, 'steel', 'locked'], [12, -11, 0, 1.4, 2.4, 'steel', 'locked'], [9.6, -4.5, 0, 1.3, 2.3, 'steel', 'staff'], [-11, 11, 0, 5, 4, 'garage', 'none'], [4, 11, 0, 5, 4, 'garage', 'locked'], [11.6, 11, 0, 5, 4, 'garage', 'locked']],
        style: 'ind', tint: 0x8a4a38, trim: 0x2f3438, inTint: 0x9c8f80, floor: 'concrete', roofed: true,
        lights: [[-10, 3, 0xffd9a8, 1.5], [2, 3, 0xffd9a8, 1.5], [11, 3, 0xffd9a8, 1.3], [-8, -6, 0xffd9a8, 1.2], [12, -7.6, 0xdff0ff, 0.8]],
      });
      for (const [x, z, h] of [[-13, -3, 3], [-13, 1.4, 2], [-8, -3, 3], [-8, 1.4, 3], [-3, -3, 2], [-3, 1.4, 3], [2, -3.4, 3]] as const) l.P('rack', x, z, 0, { w: 3.6, h });
      l.P('mezz', -4, -9, 0, { w: 22, d: 4, h: 3.2 }); l.P('stairs', 8.4 - 1.6, -5.2, Math.PI, { w: 1.4, d: 4.4, h: 3.2 }); l.P('desk', 13.4, -9.4, 0); l.P('safe', 15, -6, -HP); l.P('forklift', 7, 4, 0.7);
      for (const [x, z, a] of [[14, 0, 0.2], [14.4, 2, 0], [13.6, 1, 0.1], [-14.6, 8, 0.1], [5, -1, 0.3]] as const) l.P('crate', x, z, a); l.P('crate', 14, 1, 0.4, { y: 1 }); l.P('pallet', 9, 8, 0.1); l.P('crate', -10, -9.4, 0.2, { y: 3.2 }); l.P('techcrate', 13, 5, 0.1); l.P('techcrate', 11.4, 5.4, -0.2); l.P('techcrate', -12.8, -9.6, 0, { y: 3.2 });
      this.npc(l, 'guard', 0, 6, Math.PI); this.npc(l, 'guard', 10.5, 1.5, 0.5); this.npc(l, 'guard', -10, -8.8, 0);
      this.heist(l, 'crates', 12.4, 4.6, 2.2); this.heist(l, 'crates', -11.5, -9.2, 2); this.heist(l, 'safe', 14.2, -6.4);
      this.sign(32, 5.75, 168.25, 0, 11, 1.3, 'HAMNLAGRET 3', 'flat', 0xf3e6c8); this.sign(48.3, 5, 157, HP, 6, 1.2, 'NORRFRAKT', 'flat', 0xd6e8f6);
      for (const x of [21, 36, 43.6]) this.light(x, 5.2, 169.6, 0xffc88a, 1, 11, 'street');
      this.prop('truck', 21, 176, Math.PI, { c: 0x2f7fd0 }); this.prop('pallet', 29, 172, 0.2); this.prop('pallet', 29.2, 172.1, 0.5, { y: CURB + 0.16 }); this.prop('barrier', 41, 179, 0, { w: 3 }); this.prop('barrier', 45, 179.2, 0.1, { w: 3 }); this.prop('container', 13.2, 158, HP, { c: 0xc8502f }); this.prop('container', 13.2, 164.6, HP, { c: 0x3c7a58 }); this.prop('dumpster', 51.6, 150, -HP);
      this.m.loot.push({ x: 51.6, y: CURB, z: 160, r: -HP, k: 'crate' }, { x: 13, y: CURB, z: 151.6, r: 0, k: 'tool' });
      this.m.cars.push({ x: 35.6, z: 176.5, yaw: 0, k: 'van' });
    }
    // --- r2c3 Containerhamnen
    {
      const cols = [0xc8502f, 0x2f6fb0, 0x3c7a58, 0xd8a13a, 0x8a3b46, 0x55606a, 0xe2e2da, 0x5a8fae];
      const put = (x: number, z: number, yaw: number, n: number) => { for (let i = 0; i < n; i++) this.prop('container', x + (i ? r.range(-0.12, 0.12) : 0), z, yaw + (i ? r.range(-0.03, 0.03) : 0), { y: CURB + i * 2.6, c: r.pick(cols) }); };
      for (const [x, z, n] of [[74, 146, 3], [74, 149, 2], [80.6, 146, 2], [74, 158, 1], [80.6, 158, 3], [80.6, 161, 2], [74, 170, 2], [74, 173, 3], [82, 172, 1], [90.6, 146, 3], [97.2, 146, 2], [97.2, 149, 1], [92, 158, 2], [98.6, 158, 3], [98.6, 161, 1], [92, 171, 3], [92, 174, 2], [107, 146, 2], [113.6, 146, 3], [113.6, 158, 2], [107, 170, 3], [113.6, 173, 2]] as const) put(x, z, 0, n);
      put(105.6, 160, HP, 2); put(86.4, 166, HP, 1); put(108, 153, HP, 1); put(103, 179.6, 0.15, 1);
      this.prop('gantrycrane', 75.5, 194, 0); this.light(75.5, 13, 194, 0xffe2b0, 1.8, 24, 'street'); this.light(75.5, 13.6, 202, 0xffe2b0, 1.3, 17, 'street'); this.m.loot.push({ x: 84.1, y: 7.4, z: 190.2, r: -HP, k: 'tech' }); this.light(85, 9, 153, 0xffb870, 1.3, 18, 'street'); this.light(103, 9, 166, 0xffb870, 1.3, 18, 'street'); this.prop('mast', 86.4, 153.4, 0); this.prop('mast', 103, 166.6, 0);
      this.bld(114, 182, 6.4, 5, 2, 'ind', { gh: 3.3, fh: 2.8, tint: 0xd8d4c8, roof: 'flat', y0: CURB, name: 'Hamnkontor' }); this.sign(114, 3.02, 184.64, 0, 4.4, 0.72, 'HAMNKONTOR', 'plate', 0x222a30, 0xe9e4d6);
      for (const [x, z] of [[84, 153], [100, 154], [110, 164], [88, 178]] as const) this.prop('barrel', x, z);
      this.m.loot.push({ x: 89.4, y: CURB, z: 150.6, r: 0, k: 'crate' }, { x: 78, y: CURB, z: 164.6, r: 0.4, k: 'weapon' }, { x: 111, y: CURB, z: 177, r: 0, k: 'tech' }, { x: 104, y: CURB, z: 174.6, r: 1, k: 'crate' });
    }
    // --- Kaj, pirar och båtar
    for (let x = -126; x <= 126; x += 9) if (Math.abs(x - 93.7) > 4 && Math.abs(x + 93.7) > 4) this.prop('bitt', x, 201.2);
    for (let x = -117; x <= 120; x += 26) { this.prop('lamp', x, 199.8, Math.PI); this.light(x, 5.4, 198.2, 0xffb469, 1.15, 13); }
    this.prop('pier', -93.7, 222, 0, { w: 5, d: 40, y: 0 }); this.prop('pier', 93.7, 226, 0, { w: 6, d: 48, y: 0 }); this.prop('pier', -100, 238, HP, { w: 4, d: 14, y: 0 });
    for (const z of [212, 230]) { this.prop('lamp_park', -91.6, z, 0, { y: 0.1 }); this.light(-91.6, 3.2, z, 0xffc27a, 0.8, 9); } for (const z of [214, 236]) { this.prop('lamp_park', 96.3, z, 0, { y: 0.1 }); this.light(96.3, 3.2, z, 0xffc27a, 0.8, 9); }
    this.prop('fishboat', -99.5, 215, 0, { y: WATER_Y, c: 0x3a6f9c }); this.prop('fishboat', -88.5, 226, Math.PI, { y: WATER_Y, c: 0xb8432f }); this.prop('rowboat', -88.3, 209, 0.1, { y: WATER_Y }); this.prop('ferry', 20, 205.9, HP, { y: WATER_Y });
    this.prop('freighter', 62, 207.3, HP, { y: WATER_Y }); this.m.loot.push({ x: 72.5, y: WATER_Y + 2.15, z: 209.8, r: 0, k: 'weapon' });
    this.light(11, 2.4, 205.9, 0xffdca8, 0.62, 9, 'street'); this.light(24, 2.4, 202.8, 0xffdca8, 0.55, 9, 'street'); this.light(31, 5.6, 205.9, 0xffe6bc, 0.6, 12, 'street'); this.light(13, 5, 205.9, 0xffdca8, 0.45, 9, 'street');
    this.m.loot.push({ x: 13, y: WATER_Y + 1.62, z: 208, r: -HP, k: 'crate' }, { x: 18.5, y: WATER_Y + 4.25, z: 205.9, r: 0, k: 'tool' });
    this.m.cars.push({ x: 50, z: 190.6, yaw: HP, k: 'sedan' }, { x: -52, z: 190.6, yaw: HP, k: 'wagon' });
  }

  /** Lyktstolpar, bänkar, papperskorgar, parkerade bilar längs trottoarerna. */
  private streetFurniture(): void {
    const r = this.rng;
    const lampAt = (x: number, z: number, yaw: number) => { this.prop('lamp', x, z, yaw, { y: CURB }); this.light(x + Math.sin(yaw) * 1.5, 5.5, z + Math.cos(yaw) * 1.5, 0xffb469, 1.25, 14); };
    const kinds = ['trashcan', 'hydrant', 'bench', 'newsbox', 'bikerack', 'planter', 'cabinet', 'trashcan', 'planter', 'parkmeter'];
    for (const b of this.blocks) {
      const sides: [number, number, number, number, number][] = [ // x0,z0,x1,z1, yaw ut mot gatan
        [b.x0 + 0.55, b.z0 + 6, b.x0 + 0.55, b.z1 - 6, -HP], [b.x1 - 0.55, b.z0 + 6, b.x1 - 0.55, b.z1 - 6, HP], [b.x0 + 6, b.z0 + 0.55, b.x1 - 6, b.z0 + 0.55, Math.PI], [b.x0 + 6, b.z1 - 0.55, b.x1 - 6, b.z1 - 0.55, 0],
      ];
      sides.forEach(([x0, z0, x1, z1, yaw], si) => {
        const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
        const nLamp = 3;
        for (let i = 0; i < nLamp; i++) { const t = ((i + (si % 2 ? 0.5 : 0.05)) / nLamp) * L; if (t < L) lampAt(x0 + ux * t, z0 + uz * t, yaw); }
        for (let t = 2.6; t < L; t += r.range(3.4, 7)) {
          const li = ((t / L) * nLamp - (si % 2 ? 0.5 : 0.05)) % 1;
          if (Math.abs(li) < 0.08 || Math.abs(li) > 0.92) continue;
          if (r.chance(0.38)) continue;
          const k = r.pick(kinds);
          if (this.m.doors.some((d) => Math.hypot(d.x - x0 - ux * t, d.z - z0 - uz * t) < 2.9 + d.w * 0.3)) continue; // håll dörrarna fria
          this.prop(k, x0 + ux * t, z0 + uz * t, yaw + (k === 'bench' ? Math.PI : 0), { y: CURB });
        }
      });
    }
    // Trafikljus i korsningarna
    for (const v of STREETS_V.slice(1, 4)) for (const h of STREETS_H.slice(0, 3)) {
      this.prop('traffic', v.x + v.w / 2 + 0.7, h.z + h.w / 2 + 0.7, Math.PI, { y: CURB }); this.prop('traffic', v.x - v.w / 2 - 0.7, h.z - h.w / 2 - 0.7, 0, { y: CURB });
    }
    // Busshållplatser
    this.prop('busstop', 9.1, 118, HP, { y: CURB }); this.prop('busstop', -9.1, 45, -HP, { y: CURB }); this.prop('busstop', -66, 122, HP, { y: CURB });
    this.light(9.4, 2.4, 118, 0xe6f4ff, 0.8, 6, 'always'); this.light(-9.4, 2.4, 45, 0xe6f4ff, 0.8, 6, 'always');
    // Parkerade bilar
    const spots: CarSpot[] = [
      { x: -55.6, z: 40, yaw: 0, k: 'sedan' }, { x: -55.6, z: 118, yaw: 0, k: 'hatch' }, { x: 55.6, z: 58, yaw: Math.PI, k: 'wagon' }, { x: 68.4, z: 60, yaw: 0, k: 'sedan' },
      { x: 5.9, z: 104, yaw: 0, k: 'taxi' }, { x: -5.9, z: 118, yaw: Math.PI, k: 'sport', lock: true }, { x: 5.9, z: 156, yaw: 0, k: 'sedan' }, { x: -30, z: 80.2, yaw: HP, k: 'hatch' }, { x: 55.6, z: 152, yaw: 0, k: 'moped' }, { x: -8.2, z: 153, yaw: 1.35, k: 'moped' }, { x: 40, z: 128, yaw: HP, k: 'wagon' },
    ];
    this.m.cars.push(...spots);
    // Vägspärrar/konor vid ett vägarbete
    for (const [x, z] of [[58, 160], [58.4, 163], [60, 165], [58.2, 157]] as const) this.prop('cone', x, z, 0, { y: 0 }); this.prop('barrier', 60, 155, 0, { w: 2.4, y: 0 }); this.prop('roadwork', 60, 160.5, 0, { y: 0 }); this.light(60, 1.2, 155, 0xff9a1e, 0.8, 6, 'always');
    this.billboard(-128.6, 30, -HP, 'VÄLKOMMEN TILL NORRHAMN', 0x4fc3ff); this.billboard(128.8, 100, HP, 'LAG & ORDNING?', 0xff5a5a);
    // Ankarplatser för fotgängare: ett varv runt varje kvarter
    for (const b of this.blocks) { const k = 1.5; this.m.peds.push({ pts: [{ x: b.x0 + k, z: b.z0 + k }, { x: b.x1 - k, z: b.z0 + k }, { x: b.x1 - k, z: b.z1 - k }, { x: b.x0 + k, z: b.z1 - k }] }); }
  }

  // ------------------------------------------------------------------ byar

  /** Knuffar undan ett hus (halva måtten hw×hd) tills det står fritt från vägar och andra hus. */
  private clear(x: number, z: number, hw: number, hd: number, yaw: number, pad = 1.7, air = 0.95): [number, number] {
    const c = Math.cos(yaw), s = Math.sin(yaw), R = Math.hypot(hw, hd); for (let it = 0; it < 80; it++) {
      let worst = 0.02, dx = 0, dz = 0; for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, -0.5, 0, 0.5, 1]) { const X = x + u * hw * c + v * hd * s, Z = z - u * hw * s + v * hd * c; for (const r of this.m.roads) for (let i = 0; i < r.pts.length - 1; i++) { const p = r.pts[i]!, q = r.pts[i + 1]!; if (Math.abs(p.x - X) > 24 || Math.abs(p.z - Z) > 24) continue; const g = segDist(X, Z, p.x, p.z, q.x, q.z), def = r.w / 2 + pad - g.d; if (def > worst) { const rx = p.x + (q.x - p.x) * g.t, rz = p.z + (q.z - p.z) * g.t, l = Math.hypot(x - rx, z - rz) || 1; worst = def; dx = (x - rx) / l; dz = (z - rz) / l; } } }
      for (const b of this.m.buildings) { const d = dist2(x, z, b.x, b.z), m = (R + Math.hypot(b.w, b.d) / 2) * air; if (d < m && m - d > worst) { worst = m - d; dx = (x - b.x) / (d || 1); dz = (z - b.z) / (d || 1); } } if (worst <= 0.02) break; const k = Math.min(0.5, worst + 0.05); x += dx * k; z += dz * k;
    } return [x, z];
  }

  private villages(): void {
    const r = this.rng; const first = this.m.props.length;
    const house = (x: number, z: number, yaw: number, style: BuildingStyle, w0 = 9, d0 = 6.6, floors = 1, o0: Partial<Building> = {}) => { const [X, Z] = this.clear(x, z, w0 / 2 + 0.4, d0 / 2 + 0.4, yaw, 1.7, style === 'boat' ? 0.7 : 0.95); return this.bld(X, Z, w0, d0, floors, style, { yaw, y0: this.H(X, Z), ...o0 }); };
    const store = (v: Village, x: number, z: number, yaw: number, style: BuildingStyle, tint: number, name: string, c: number, board: number) => {
      [x, z] = this.clear(x, z, 5, 4.6, yaw, 2.4);
      const sh = this.shell('handel', 'handel-' + v.key, name, x, z, yaw, 9, 7, 3.1, {
        S: [o(2.1, 2.4, 0.8, 2.2, 'win'), o(5, 1.5, 0, 2.25, 'door'), o(7.6, 1.6, 0.8, 2.2, 'win')], N: [o(7.6, 1.2, 0, 2.2, 'door')], doors: [[0.5, 3.5, 0, 1.5, 2.25, 'wood', 'none'], [3.1, -3.5, 0, 1.2, 2.2, 'wood', 'none']],
        style, tint, trim: 0xf4f0e6, inTint: 0xc9a878, floor: 'wood', roofed: true, lights: [[0, 0.4, 0xffe0bc, 0.86]],
      });
      sh.P('counter', -1.2, -1, 0, { w: 4.6 }); sh.P('shelf', -1.4, -3.1, 0, { w: 4.4, txt: 'trä' }); sh.P('barrel', 3.8, 2.6); sh.P('crate', 3.7, 1.4, 0.2); sh.P('box', -4, 2.6, 0.2); sh.P('scale', -2.4, -1, 0, { y: 1.02 });
      v.shell = sh.s.id; const [bx, bz] = sh.at(-1.2, 0.3); v.buyer = { x: bx, z: bz, yaw: yaw + Math.PI };
      this.npc(sh, 'buyer', -1.2, -2, 0);
      const f = sh.at(0.5, 4); this.sign(f[0], sh.s.y + 3.38, f[1], yaw, 5.4, 0.74, name, 'plate', c, board); this.m.signs[this.m.signs.length - 1]!.leg = 0.3; /* står på takfoten */
      const q = sh.at(0.5, 5); this.light(q[0], sh.s.y + 2.4, q[1], 0xffc27a, 1.1, 9);
      return sh;
    };
    const lamp = (x: number, z: number, yaw = 0) => { [x, z] = this.clear(x, z, 0.2, 0.2, 0, 0.9); const y = this.H(x, z); this.prop('lamp_village', x, z, yaw); this.light(x, y + 3.9, z, 0xffbe78, 1.05, 12); };
    const [bj, ta, os, st] = this.m.villages as [Village, Village, Village, Village];
    // Björkby: röda stugor runt en midsommarstång
    {
      const { x, z } = bj;
      store(bj, x - 2, z - 15, 0, 'falu', 0x8e2f24, 'BJÖRKBY LANTHANDEL', 0xf4e6c0, 0x2f5d3a);
      house(x - 20, z - 12, 0.5, 'falu'); house(x + 15, z - 17, -0.3, 'falu', 8, 6.4); house(x + 25, z + 13, -1.2, 'falu', 9, 6.6); house(x - 24, z + 14, 1.1, 'villa', 9.6, 7, 2); house(x + 2, z + 22, Math.PI, 'falu', 10, 7); house(x - 10, z + 24.5, 2.9, 'barn', 13, 9, 1, { gh: 4.4, h: 4.4 });
      this.prop('maypole', x + 7, z + 11.5); this.prop('well', x - 8, z + 10); this.prop('flagpole', x + 14, z - 7, 0); this.prop('bench', x + 3, z + 13.5, 0.4); this.prop('tractor', x - 17, z + 18, 0.6); this.prop('hay', x - 21, z + 23, 0.2); this.prop('hay', x - 19, z + 24.6, 1.1); this.prop('mailboxes', x + 11, z - 4.6, 0); for (let i = 0; i < 4; i++) this.prop('woodpile', x + r.range(-26, 26), z + r.pick([-24, 27]) + r.range(-1, 1), r.range(0, 3));
      lamp(x + 8, z - 5.4); lamp(x - 12, z + 5.8); this.m.cars.push({ x: x + 8, z: z - 12, yaw: 0.3, k: 'epa' }, { x: x - 14, z: z - 7, yaw: 1.4 - Math.PI, k: 'pickup' }); this.m.loot.push({ x: x - 20.4, y: bj.y, z: z + 25.5, r: -HP, k: 'tool' }, { x: x + 19, y: bj.y, z: z - 12, r: 1, k: 'crate' });
    }
    // Tallmo: kyrka, timmer
    {
      const { x, z } = ta;
      store(ta, x - 14, z + 2, HP, 'falu', 0x7a4a2a, 'TALLMO JAKT & FISKE', 0xffe2a0, 0x3a2c20);
      const [kx, kz] = this.clear(x + 21, z - 0.8, 4.9, 11.6, 0); this.bld(kx, kz + 2.8, 9, 17, 1, 'church', { y0: this.H(kx, kz + 2.8), gh: 6, h: 6, ridge: 'z', roof: 'gable', roofTint: 0x33383f }); this.prop('steeple', kx, kz - 8.6, 0); this.light(kx, this.H(kx, kz - 8.6) + 2.6, kz - 12, 0xffc88a, 0.9, 9); this.light(kx, this.H(kx, kz - 8.6) + 17.6, kz - 8.6, 0xffc88a, 0.7, 7);
      house(x - 13, z - 15, 1.2, 'falu', 9, 6.6); house(x + 14, z + 21, Math.PI - 0.2, 'falu', 9, 6.6); house(x - 14, z + 20, 1.9, 'falu', 8, 6.4); house(x + 14, z - 22, -0.4, 'villa', 9, 7, 2); house(x - 26, z + 9, HP, 'barn', 12, 8, 1, { gh: 4, h: 4 });
      for (const [dx, dz, a] of [[-24, -4, 0.1], [-25, -9, 0.15], [25, 20, 1.4]] as const) this.prop('logs', x + dx, z + dz, a); this.prop('graves', x + 27, z + 5, 0); this.prop('bench', x + 13, z + 3, -HP); this.prop('well', x + 11, z + 12);
      lamp(x - 6.4, z - 8); lamp(x + 10, z + 7); this.m.cars.push({ x: x - 9, z: z + 13.5, yaw: 0.3 + Math.PI, k: 'pickup' }); this.m.loot.push({ x: x - 23, y: ta.y, z: z + 17, r: 0, k: 'tool' }, { x: x + 18, y: ta.y, z: z - 16, r: 1, k: 'weapon' });
    }
    // Östervik: villor och ett datahallsskjul
    {
      const { x, z } = os;
      store(os, x - 12, z + 13, HP + 0.3, 'villa', 0xb7c6d0, 'ÖSTERVIK IT & RADIO', 0xbfe8ff, 0x1f4668);
      house(x + 17, z - 16, -0.5, 'villa', 10, 7.4, 2); house(x - 17, z - 15, 0.6, 'villa', 10, 7.4, 2); house(x + 21, z + 13, -1.3, 'villa', 10, 7.4, 2); house(x - 24, z + 4, 1.5, 'villa', 9, 7, 1); house(x - 1, z + 24, Math.PI, 'villa', 10, 7.4, 2);
      const [dx, dz] = this.clear(x - 2, z - 27, 6.4, 4.2, 0); this.bld(dx, dz, 12, 7, 1, 'modern', { y0: this.H(dx, dz), h: 3.6, tint: 0xb4bcc2, roof: 'flat', name: 'Datahall' }); this.prop('ac', dx + 4, dz + 3.8, 0, { y: this.H(dx, dz) + 1.2 }); this.prop('dish', dx - 5, dz, 0.4, { y: this.H(dx, dz) + 3.6 }); this.prop('trampoline', x + 12, z + 19); this.prop('bench', x - 6, z + 6, 1.8); this.prop('flagpole', x + 10, z - 10);
      lamp(x - 7, z - 8.6); lamp(x + 12, z + 4); this.m.cars.push({ x: x + 13, z: z - 9.6, yaw: Math.PI - 0.6, k: 'wagon' }, { x: x - 13.5, z: z + 21, yaw: 0.3 + Math.PI, k: 'hatch' }); this.m.loot.push({ x: x - 4.5, y: os.y, z: z - 20, r: 0, k: 'tech' }, { x: x + 26, y: os.y, z: z + 6, r: 1, k: 'crate' });
    }
    // Strandnäs: sjöbodar och brygga
    {
      const { x, z } = st;
      store(st, x + 3, z - 14, 0, 'boat', 0xa03c2c, 'STRANDNÄS BÅT & BETE', 0xf6f0dc, 0x1b6570);
      house(x - 16, z - 11, 0.4, 'falu', 8, 6.4); house(x + 19, z - 12, -0.5, 'villa', 9, 7, 1); house(x - 24, z + 4, 1.3, 'falu', 8, 6.2); house(x + 21, z + 12, -1.9, 'falu', 8, 6.4);
      const cz = coast(x) - 3; for (let i = 0; i < 4; i++) house(x - 15 + i * 8, Math.min(cz - 7, z + 24), 0, 'boat', 6, 7.4, 1, { ridge: 'z' });
      this.prop('pier', x + 13, cz + 14, 0, { w: 3.6, d: 30, y: -0.1 }); this.prop('fishboat', x + 18.6, cz + 18, 0.05, { y: WATER_Y, c: 0x2f7f6f }); this.prop('rowboat', x + 9.4, cz + 11, 0.2, { y: WATER_Y }); this.prop('netrack', x - 8, z + 7, 0.3); this.prop('fishbox', x - 3, z + 11, 0.2); this.prop('fishbox', x - 2, z + 11.6, 0.8); this.prop('buoys', x + 11, z + 10, 0);
      lamp(x - 4, z - 6); lamp(x + 10, z + 7); this.m.cars.push({ x: x + 11, z: z - 11, yaw: 0.2 + Math.PI, k: 'van' }, { x: x - 10, z: z + 11, yaw: 2, k: 'epa' }); this.m.loot.push({ x: x + 14, y: st.y, z: z + 14, r: 0, k: 'crate' }, { x: x - 20, y: st.y, z: z + 10, r: 1, k: 'tool' });
    }
    const big: Record<string, number> = { trampoline: 2.2, tractor: 2, hay: 1.2, woodpile: 1.4, logs: 2.6, well: 1.2, mailboxes: 0.8, flagpole: 0.3, bench: 0.9, netrack: 1.6, fishbox: 0.6, buoys: 0.8, maypole: 1, graves: 3 };
    for (const p of this.m.props.slice(first)) { const R = big[p.t]; if (!R) continue; const [x, z] = this.clear(p.x, p.z, R, R, 0, 0.7); if (x !== p.x || z !== p.z) { p.x = x; p.z = z; p.y = this.H(x, z); } }
  }

  // ------------------------------------------------------------------ landsbygd

  private countryside(): void {
    const r = this.rng;
    // Gömstället – de kriminellas start
    {
      const gx = 150, gz = 52;
      const g = this.shell('gomstalle', 'gomstalle', 'Gamla verkstan', gx, gz, 0, 13, 10, 4, {
        S: [o(4, 4.2, 0, 3.2, 'garage'), o(9.6, 1.3, 0, 2.3, 'door')], E: [o(5, 2, 1.1, 2.3, 'win')], N: [o(3, 2.2, 1.4, 2.5, 'win'), o(10.4, 1.2, 0, 2.3, 'door')],
        doors: [[-2.5, 5, 0, 4.2, 3.2, 'garage', 'none'], [3.1, 5, 0, 1.3, 2.3, 'steel', 'none'], [3.9, -5, 0, 1.2, 2.3, 'steel', 'none']], style: 'brick', tint: 0x7a4a3c, trim: 0x3a3f45, inTint: 0x8c8274, floor: 'concrete', roofed: true, lights: [[-2, 0.5, 0xffdcb2, 1.0], [4, -2, 0xffd6a6, 0.66]],
      });
      g.P('bed', 5.4, -3.6, HP); g.P('carlift', -3, 0.5, 0); g.P('toolrack', -6.2, -1, HP); g.P('tires', -5.6, -4.2, 0); g.P('couch', 5.1, 1.5, 0); g.P('tv', 5.1, 4.55, Math.PI); g.P('barrel', -5.9, 3.7); g.P('barrel', -5.2, 4.2);
      const A = (lx: number, lz: number) => { const [x, z] = g.at(lx, lz); return { x, y: g.s.y, z }; };
      this.m.hideout = { x: gx, y: g.s.y, z: gz, bed: A(4.2, -3), stash: A(1.4, -3.9), bench: A(-1.5, -3.9) }; this.m.klad.push({ ...A(2.68, -4.4), t: 1, n: 'Garderoben', pris: 0, v: 0.5 });
      for (const [lx, lz] of [[2, 0], [0.6, 2], [3.4, 2.6], [1, -2]] as const) this.m.spawns.crime.push({ ...A(lx, lz), yaw: Math.PI });
      this.m.cars.push({ x: gx - 9.5, z: gz + 4, yaw: 0.1, k: 'van' }, { x: gx + 9.4, z: gz + 6, yaw: -0.5, k: 'moped' });
      this.sign(gx - 2.5, g.s.y + 3.44, gz + 5.2, 0, 4, 0.44, 'BILVERKSTAD', 'flat', 0xe4d2ac); this.prop('wrecks', gx + 11, gz - 5, 0.4, { h: 1 }); this.prop('tires', gx + 8.4, gz + 1.6); this.prop('lamp_village', gx - 7.6, gz + 8); this.light(gx - 7.6, g.s.y + 3.9, gz + 8, 0xffb060, 0.9, 11);
      this.m.scraps.push({ id: this.id++, x: gx + 12, y: this.H(gx + 12, gz), z: gz, r: 0 });
    }
    // Flygfältet
    {
      const y = this.H(206, -182); this.prop('runway', 206, -182, -0.4 - HP, { w: 10, d: 62, y: y + 0.02 }); this.bld(186, -166, 13, 10, 1, 'ind', { y0: this.H(186, -166), h: 5, roof: 'gable', tint: 0x8d9a98, yaw: 0.6, name: 'Hangar' });
      this.prop('windsock', 196, -170); this.prop('barrel', 194, -164); this.prop('barrel', 194.8, -164.6); this.m.loot.push({ x: 192, y: this.H(192, -162), z: -162, r: 0.6, k: 'weapon' }, { x: 180, y: this.H(180, -174), z: -174, r: 2, k: 'tool' });
      for (let i = -2; i <= 2; i++) { const a = -0.4 - HP; for (const sd of [-1, 1]) { const lx = sd * 5.6, lz = i * 13; const px = 206 + lx * Math.cos(a) + lz * Math.sin(a), pz = -182 - lx * Math.sin(a) + lz * Math.cos(a); this.prop('rwlight', px, pz); if (i % 2 === 0) this.light(px, this.H(px, pz) + 0.5, pz, 0x59c8ff, 0.35, 5, 'always'); } }
    }
    // Järnvägen
    this.prop('rails', 0, -268, HP, { d: 580, y: 3.4 }); this.prop('tunnel', -284, -268, HP, { y: 3.4 }); this.prop('tunnel', 284, -268, -HP, { y: 3.4 });
    this.prop('lamp_village', -60, -257); this.light(-60, this.H(-60, -257) + 3.9, -257, 0xffbe78, 1, 12); this.m.loot.push({ x: -52, y: 3.4, z: -262, r: 0.3, k: 'tech' }, { x: -84, y: 3.4, z: -260.5, r: 0.1, k: 'crate' });
    // Kraftledning från ställverket längs vägarna till byarna
    const line = (pts: [number, number][]) => {
      let prev: { x: number; y: number; z: number } | null = null;
      for (const [x, z] of pts) {
        const y = this.H(x, z); const p = { x, y, z }; this.m.poles.push(p); this.prop('pole', x, z, 0, { y });
        if (prev) for (const o0 of [-0.7, 0.7]) this.m.wires.push({ ax: prev.x + o0, ay: prev.y + 8.1, az: prev.z, bx: x + o0, by: y + 8.1, bz: z });
        prev = p;
      }
    };
    line([[80, 20.4], [68, -8], [58, -34], [44, -58], [34, -76], [38, -108], [56, -138], [74, -166], [84, -188]]);
    line([[44, -58], [84, -76], [126, -80], [166, -72], [188, -42], [204, -34]]);
    line([[34, -76], [-22, -86], [-62, -106], [-104, -118], [-142, -132]]);
    line([[-104, -118], [-126, -80], [-158, -46], [-198, -24], [-222, 12], [-214, 52]]);
    line([[188, -42], [206, 4], [192, 38], [166, 46]]);
    // Vägkantsskrot
    for (let i = 0; i < 16; i++) { const road = r.pick(this.m.roads), p = r.pick(road.pts), a = r.range(0, TAU), x = p.x + Math.cos(a) * (road.w / 2 + 4.5), z = p.z + Math.sin(a) * (road.w / 2 + 4.5); if (z < 4 && this.roadDist(x, z) > 3.4 && !this.nearVillage(x, z, 0)) this.m.scraps.push({ id: this.id++, x, y: this.H(x, z), z, r: r.range(0, 6) }); }
    // Åkrar, höbalar
    for (const [x, z] of [[-214, -146], [-130, -140], [-222, -40], [176, -96]] as const) for (let i = 0; i < 4; i++) { const px = x + r.range(-13, 13), pz = z + r.range(-9, 9); if (this.roadDist(px, pz) > 4) this.prop('hay', px, pz, r.range(0, 3)); }
    this.prop('radiotower', -34, -132, 0); this.light(-34, this.H(-34, -132) + 30, -132, 0xff2020, 1.4, 10, 'red'); this.prop('lighthouse', 176, 236, 0, { y: WATER_Y + 0.6 }); this.light(176, 17.4, 236, 0xfff0c0, 1.6, 18, 'always'); this.light(169.7, 2.6, 239.6, 0xffc88a, 0.8, 8); this.light(171.8, 1.4, 230.6, 0xffc88a, 0.5, 7); this.m.loot.push({ x: 170.2, y: WATER_Y + 1.62, z: 233.6, r: 0.4, k: 'weapon', nb: true });
    for (const [x, z, s] of [[176, 238, 1.6], [168, 244, 1], [-150, 236, 1.4], [-160, 244, 0.9], [240, 210, 2], [-246, 214, 2]] as const) this.prop('skerry', x, z, r.range(0, 6), { s, y: WATER_Y - 0.4 });
  }

  roadDist(x: number, z: number): number {
    let d = 1e9;
    for (const r of this.m.roads) for (let i = 0; i < r.pts.length - 1; i += 1) { const a = r.pts[i]!, b = r.pts[i + 1]!; if (Math.abs(a.x - x) > 40 || Math.abs(a.z - z) > 40) continue; const s = segDist(x, z, a.x, a.z, b.x, b.z).d - r.w / 2; if (s < d) d = s; }
    return d;
  }
  nearVillage(x: number, z: number, pad: number): boolean { return this.m.villages.some((v) => dist2(x, z, v.x, v.z) < v.r + pad); }

  // ------------------------------------------------------------------ natur

  private nature(): void {
    const r = new Rng(this.seed + 99);
    const m = this.m;
    const free = (x: number, z: number, pad: number) => {
      if (x > CITY.x0 - 6 && x < CITY.x1 + 6 && z > CITY.z0 - 6) return false;
      if (z > coast(x) - 9) return false;
      if (Math.abs(z + 268) < 7) return false;
      if (this.roadDist(x, z) < 2.6 + pad) return false;
      for (const c of m.clearings) if (dist2(x, z, c.x, c.z) < c.r - 1 + pad) return false;
      if (dist2(x, z, 206, -182) < 34 || dist2(x, z, 186, -166) < 14 || dist2(x, z, 150, 52) < 17) return false;
      for (const p of m.poles) if (dist2(x, z, p.x, p.z) < 2.6) return false;
      for (const b of m.buildings) if (b.z < 6 || Math.abs(b.x) > 132) if (dist2(x, z, b.x, b.z) < Math.hypot(b.w, b.d) / 2 + 1.6 + pad) return false;
      for (const s of m.shells) if (dist2(x, z, s.x, s.z) < Math.hypot(s.w, s.d) / 2 + 1.5 + pad) return false;
      if (dist2(x, z, -34, -132) < 6) return false;
      return true;
    };
    const S0 = 5.4;
    for (let gz = -294; gz < 250; gz += S0) for (let gx = -294; gx < 294; gx += S0) {
      const x = gx + r.range(-2.3, 2.3), z = gz + r.range(-2.3, 2.3);
      const inV = this.nearVillage(x, z, 4);
      const dens = fbm2(x * 0.012, z * 0.012, 3, 41) * 0.75 + 0.36 + smooth(220, 270, Math.max(Math.abs(x), -z)) * 0.5;
      const roll = r.next();
      if (roll > (inV ? 0.1 : dens)) continue;
      if (!free(x, z, inV ? 1.5 : 0.8)) continue;
      const y = this.H(x, z);
      if (y < -0.2) continue;
      const birch = noise2(x * 0.018, z * 0.018, 77) > 0.22;
      const k = inV ? (r.chance(0.6) ? 2 : 1) : birch ? (r.chance(0.72) ? 2 : 0) : r.chance(0.6) ? 0 : 1;
      m.trees.push({ id: this.id++, x, y: y - 0.12, z, s: r.range(0.78, 1.32), k: k as 0 | 1 | 2, r: r.range(0, TAU) });
    }
    let tries = 0;
    while (m.rocks.length < 84 && tries++ < 4000) {
      const x = r.range(-270, 270), z = r.range(-255, 120);
      if (!free(x, z, 1.5) || this.nearVillage(x, z, 2) || m.rocks.some((q) => dist2(q.x, q.z, x, z) < 13)) continue;
      m.rocks.push({ id: this.id++, x, y: this.H(x, z), z, s: r.range(0.85, 1.35), k: m.rocks.length % 3 === 0 ? 'metal' : 'stone', r: r.range(0, TAU) });
    }
    m.trees = m.trees.filter((t) => !m.rocks.some((q) => dist2(q.x, q.z, t.x, t.z) < 2.2));
    // Lite buskar och stenblock för siluett och skydd
    for (let i = 0; i < 260; i++) { const x = r.range(-280, 280), z = r.range(-256, 150); if (free(x, z, 1)) this.prop(r.chance(0.55) ? 'bush' : 'boulder', x, z, r.range(0, 6), { s: r.range(0.6, 1.5) }); }
    this.wild(free);
  }

  /** Klippor i branterna, vindfällen och stubbar. Egen slump och egna id, så att allt annat på kartan ligger stilla. */
  private wild(free: (x: number, z: number, pad: number) => boolean): void {
    const m = this.m, r = new Rng(this.seed + 4242), H = (x: number, z: number) => this.H(x, z), S = 2; let id = 970000;
    const put = (t: string, x: number, z: number, yaw: number, o: Partial<Prop>) => { m.props.push({ id: id++, t, x, y: H(x, z), z, r: yaw, s: 1, v: r.next(), ...o }); };
    const luta = (x: number, z: number) => { const a = (H(x + S, z) - H(x - S, z)) / (2 * S), b = (H(x, z + S) - H(x, z - S)) / (2 * S); return [a, b, Math.sqrt(a * a + b * b)] as const; };
    const K: [number, number, number][] = [], nara = (x: number, z: number, R: number) => K.some((q) => dist2(q[0], q[1], x, z) < R * q[2]);
    for (let gz = -292; gz < 200; gz += 5) for (let gx = -292; gx < 294; gx += 5) {
      const x = gx + r.range(-2, 2), z = gz + r.range(-2, 2), k = r.next(), [a, b, l] = luta(x, z), s = r.range(0.72, 1.3) * (l > 1.7 ? 1.25 : 1); if (l < 0.92 || l > 6 || k > 0.75 || H(x, z) < 0.6 || !free(x, z, 3 * s) || nara(x, z, 6.2)) continue;
      put('klippa', x, z, Math.atan2(-a, -b) + r.range(-0.22, 0.22), { s, h: clamp((Math.atan(l) - 0.88) * 0.8, -0.12, 0.42) }); K.push([x, z, s]);
    }
    // Nedrasade block vid foten av branterna
    let ras = 0; for (let i = 0; i < 9000 && ras < 90; i++) {
      const x = r.range(-288, 288), z = r.range(-280, 170), [a, b, l] = luta(x, z), s = r.range(0.32, 0.95); if (l > 0.75 || l < 0.04 || H(x, z) < 0.5) continue; const u = Math.max(...[3.5, 6, 9].map((q) => luta(x + (a / l) * q, z + (b / l) * q)[2])); if (u < 0.9 || !free(x, z, 1.5) || this.nearVillage(x, z, 2) || nara(x, z, 3.4) || m.trees.some((t) => dist2(t.x, t.z, x, z) < 1.7) || m.rocks.some((q) => dist2(q.x, q.z, x, z) < 3.2)) continue;
      put('boulder', x, z, 0, { s }); ras++;
    }
    // I branterna: inga träd på lodräta väggar, och övriga sjunker lite så att hela stamfoten når ner i marken
    m.trees = m.trees.filter((t) => { if (nara(t.x, t.z, 2.4)) return false; const l = luta(t.x, t.z)[2]; if (l > 1.55) return false; t.y -= Math.max(0, l - 0.2) * 0.36 * t.s; return true; });
    const T = new Map<string, { x: number; z: number }[]>(), key = (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`; for (const q of [...m.trees, ...m.rocks, ...m.props.filter((p) => p.t === 'boulder' || p.t === 'bush' || p.t === 'hay')]) { const k = key(q.x, q.z); (T.get(k) ?? T.set(k, []).get(k)!).push(q); }
    const tomt = (x: number, z: number, R: number) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of T.get(key(x + i * 8, z + j * 8)) ?? []) if (dist2(q.x, q.z, x, z) < R) return false; return true; };
    const F: [number, number][] = []; let n = 0; for (let i = 0; i < 6000 && n < 46; i++) {
      const x = r.range(-275, 275), z = r.range(-250, 150), L = r.range(3.6, 6.2), stubbe = n % 3 === 2, [a, b, l] = luta(x, z); if (fbm2(x * 0.012, z * 0.012, 3, 41) < 0.05 || l > 0.32 || H(x, z) < 0.6 || !free(x, z, 3) || this.nearVillage(x, z, 4) || nara(x, z, 6) || F.some((q) => dist2(q[0], q[1], x, z) < 26)) continue;
      const yaw = l > 0.06 ? Math.atan2(b, -a) : r.range(0, TAU), sx = Math.sin(yaw), sz = Math.cos(yaw); let ok = true; for (let q = -1; q <= 1; q += 0.5) if (!tomt(x + sx * q * L * 0.5, z + sz * q * L * 0.5, 1.5)) ok = false; if (!ok) continue;
      if (stubbe) put('stubbe', x, z, yaw, { s: r.range(0.85, 1.2) }); else put('stock', x, z, yaw, { w: L, y: (H(x - sx * L * 0.4, z - sz * L * 0.4) + H(x + sx * L * 0.4, z + sz * L * 0.4)) / 2 }); F.push([x, z]); n++;
    }
  }

  /** Marktyp per kvadratmeter – styr textur, fotsteg och var man får bygga. */
  private groundTypes(): void {
    const m = this.m, half = m.half, n = half * 2;
    m.gn = n;
    m.ground = new Uint8Array(n * n);
    const G = (k: GroundKind) => GROUNDS.indexOf(k);
    const g = m.ground;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i - half + 0.5, z = j - half + 0.5;
      const y = this.H(x, z);
      let k = G('grass');
      const f = fbm2(x * 0.012, z * 0.012, 3, 41);
      if (f > 0.04) k = G('forest');
      const slope = Math.abs(this.H(x + 1.5, z) - this.H(x - 1.5, z)) + Math.abs(this.H(x, z + 1.5) - this.H(x, z - 1.5));
      if (slope > 2.6) k = G('rock');
      if (y < 0.35 && coast(x) - z < 20 + noise2(x * 0.09, z * 0.09, 17) * 5) k = G('sand'); /* sand bara vid vattnet: marken runt stan är också låg, men där är det gräs med en grusad vägren */
      else { const u = Math.max(CITY.x0 - x, CITY.z0 - z, x - CITY.x1); if (u > 0 && u < 1.1 + noise2(x * 0.31, z * 0.31, 19) * 0.7) k = G('gravel'); }
      if (Math.abs(z + 268) < 5) k = G('gravel');
      g[j * n + i] = k;
    }
    const disc = (cx: number, cz: number, r: number, k: GroundKind, noise = 0) => {
      for (let z = Math.floor(cz - r - 3); z <= cz + r + 3; z++) for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) {
        if (x < -half || z < -half || x >= half || z >= half) continue;
        if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) < r + noise * noise2(x * 0.22, z * 0.22, 3)) g[(z + half) * n + x + half] = G(k);
      }
    };
    for (const [x, z] of [[-214, -146], [-130, -140], [-222, -40], [176, -96]] as const) for (let dz = -13; dz <= 13; dz++) for (let dx = -18; dx <= 18; dx++) { const i = (z + dz + half) * n + x + dx + half; if (g[i] === G('grass') || g[i] === G('forest')) g[i] = G('field'); }
    for (const v of m.villages) disc(v.x, v.z, 10, 'gravel', 4);
    for (const c of m.clearings) disc(c.x, c.z, c.r - 1, 'grass', 2);
    disc(150, 52, 13, 'gravel', 3); disc(186, -166, 10, 'gravel', 3);
    for (const r of m.roads) for (const p of r.pts) disc(p.x, p.z, r.w / 2 + (r.kind === 'dirt' ? 0.9 : 1.7), r.kind === 'dirt' ? 'dirt' : 'gravel', 0.8);
    for (const r of m.roads) if (r.kind === 'asphalt') for (const p of r.pts) disc(p.x, p.z, r.w / 2 + 0.8, 'asphalt');
    for (let z = CITY.z0; z < QUAY_Z; z++) for (let x = CITY.x0; x < CITY.x1; x++) {
      let k: GroundKind = 'asphalt';
      for (let b = 0; b < 12; b++) {
        const q = this.blocks[b]!;
        if (x + 0.5 > q.x0 && x + 0.5 < q.x1 && z + 0.5 > q.z0 && z + 0.5 < q.z1) {
          const inner = x + 0.5 > q.x0 + SIDEWALK && x + 0.5 < q.x1 - SIDEWALK && z + 0.5 > q.z0 + SIDEWALK && z + 0.5 < q.z1 - SIDEWALK;
          k = !inner ? 'walk' : b === 2 ? 'grass' : b === 6 ? 'cobble' : b === 1 ? 'grass' : 'concrete';
        }
      }
      g[(z + half) * n + x + half] = G(k);
    }
  }

  /** Vägnät för bottar och kartritning. */
  private navGraph(): void {
    const N = this.m.nav;
    const node = (x: number, z: number) => { for (const q of N) if (dist2(q.x, q.z, x, z) < 2.5) return q.id; N.push({ id: N.length, x, z, links: [] }); return N.length - 1; };
    const link = (a: number, b: number) => { if (a !== b && !N[a]!.links.includes(b)) { N[a]!.links.push(b); N[b]!.links.push(a); } };
    for (let j = 0; j < STREETS_H.length; j++) for (let i = 0; i < STREETS_V.length; i++) {
      const a = node(STREETS_V[i]!.x, STREETS_H[j]!.z);
      if (i > 0) link(a, node(STREETS_V[i - 1]!.x, STREETS_H[j]!.z));
      if (j > 0) link(a, node(STREETS_V[i]!.x, STREETS_H[j - 1]!.z));
    }
    for (const r of this.m.roads) {
      let prev = -1;
      for (let i = 0; i < r.pts.length; i += 4) { const p = r.pts[i]!; const a = node(p.x, p.z); if (prev >= 0) link(prev, a); prev = a; }
      const e = r.pts[r.pts.length - 1]!; link(prev, node(e.x, e.z));
    }
    // Koppla ihop vägändar med närmaste nod
    for (const r of this.m.roads) for (const e of [r.pts[0]!, r.pts[r.pts.length - 1]!]) {
      const a = node(e.x, e.z);
      let best = -1, bd = 16;
      for (const q of N) if (q.id !== a && !N[a]!.links.includes(q.id)) { const d = dist2(q.x, q.z, e.x, e.z); if (d < bd) { bd = d; best = q.id; } }
      if (best >= 0) link(a, best);
    }
  }
}

const P0 = () => ({ x: 0, y: 0, z: 0 });
/** Öppning: mittpunkt och bredd längs väggen. */
const o = (mid: number, width: number, y0: number, y1: number, k: OpeningKind): Opening => ({ a: mid - width / 2, b: mid + width / 2, y0, y1, k });
const w = (x0: number, z0: number, x1: number, z1: number, h: number, op: Opening[]): WallSeg => ({ x0, z0, x1, z1, h, t: 0.2, op, ext: false });
const S = (side: ShopFront['side'], a: number, b: number, kind: string, name: string, c: number): ShopFront => ({ side, a, b, kind, name, c });

function catmull(p: [number, number][], step: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
    const n = Math.max(2, Math.round(dist2(b[0], b[1], c[0], c[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (u: 0 | 1) => 0.5 * (2 * b[u] + (-a[u] + c[u]) * t + (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * t2 + (-a[u] + 3 * b[u] - 3 * c[u] + d[u]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]!);
  return out;
}

function sampleGrid(h: Float32Array, n: number, step: number, half: number, x: number, z: number): number {
  const fx = clamp((x + half) / step, 0, n - 1.001), fz = clamp((z + half) / step, 0, n - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * n + i;
  const a = h[k]!, b = h[k + 1]!, c = h[k + n]!, d = h[k + n + 1]!;
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const BL = blockRects();
/** Markhöjd inklusive trottoarkanter och kaj. */
export function groundHeight(m: MapData, x: number, z: number): number {
  if (x > CITY.x0 && x < CITY.x1 && z > CITY.z0) {
    if (z >= QUAY_Z) return -6;
    if (z > 12) for (let i = 0; i < BL.length; i++) { const b = BL[i]!; if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return CURB; }
    if (z > 9) return 0;
  }
  return sampleGrid(m.heights, m.n, m.step, m.half, x, z);
}
export function groundKindAt(m: MapData, x: number, z: number): GroundKind {
  const i = Math.floor(x + m.half), j = Math.floor(z + m.half);
  if (i < 0 || j < 0 || i >= m.gn || j >= m.gn) return 'rock';
  return GROUNDS[m.ground[j * m.gn + i]!]!;
}

let cached: MapData | null = null;
export function getMap(): MapData { return (cached ??= new MapBuilder().build()); }
export { coast, hash2, yawTo };
export type { RockDef, TreeDef, ScrapDef, Pane, Clearing, ExtractPoint, Wire, LootSpot };
