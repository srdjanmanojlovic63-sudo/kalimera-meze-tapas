/** Hur platserna utomhus är dukade: torghandel, park, hamnar och en egen karaktär för varje by.
 *  Ligger för sig, med egna id och egen slump, så att resten av kartan inte ändras när något flyttas. Varje sak provas mot allt som redan står på kartan
 *  och ställs på närmaste fria plats. Vinklar: 0 vänder framsidan mot +z, H mot +x, -H mot -x och U mot -z. */
import type { LootSpot, MapData, NpcSpot, Prop } from './types.ts';
import { PROP_COL } from '../data/props.ts';
import { hash2 } from '../rng.ts';
import { takHojd, type Tak } from './tak.ts';
import { avsatser, TRAPP_L } from './takmatt.ts';

const H = Math.PI / 2, U = Math.PI;
type Item = [t: string, x: number, z: number, r?: number, o?: Partial<Prop>];
interface Site { height(x: number, z: number): number; streets: { x: number; z: number; hx: number; hz: number }[]; water: number }

/** Halva måtten på det som tar mer plats än sin kollision (eller saknar kollision). */
const SIZE: Record<string, [number, number] | ((p: Prop) => [number, number])> = {
  brandtrappa: [3.9, 2.6], brandstege: [0.6, 1.3],
  stall: [1.5, 1.3], parasol: [1.15, 1.15], nethill: [1.1, 0.9], ropecoil: [0.42, 0.42], fishstack: [0.9, 0.7], chess: [2.2, 2.2], pigeons: [1.4, 1.2], gulls: [1.2, 0.8], sandcastle: [0.7, 0.7], gnome: [0.25, 0.25], mower: [0.45, 0.8], icecart: [0.95, 1], pond: [3.8, 3], bunting: (p) => [(p.w ?? 10) / 2 + 0.2, 0.3], veggies: (p) => [(p.w ?? 4) / 2, (p.d ?? 3) / 2],
  greenhouse: [1.45, 2], longtable: (p) => [(p.w ?? 5) / 2 + 0.1, 1.2], windmill: [2.2, 3], henhouse: [0.95, 1.4], lean: [1.9, 1.3], huntstand: [1.1, 1.9], sawbench: [1.3, 1.5], tent: [1.15, 1.45], swimpool: (p) => [(p.w ?? 7) / 2 + 0.6, (p.d ?? 4) / 2 + 0.6], lounger: [0.45, 1.05], grill: [0.5, 0.5], caravan: [1.4, 3.2], picnic: [1, 1], deckchairs: [1.1, 0.7], guardtower: [1.1, 1.6],
  campfire: [1.9, 1.9], reachstacker: [2, 4.4], trailerboat: [1.2, 3.4], smokehouse: [1.15, 1.15], beachhut: [1, 1.4], hottub: [1.6, 1.15], sauna: [1.65, 1.6], bush: [0.4, 0.4], hens: [0.1, 0.1], ducks: [0.1, 0.1], sheep: [0.1, 0.1], cows: [0.1, 0.1], ortsskylt: [0.9, 0.25], roundpole: (p) => [(p.w ?? 6) / 2, 0.14], picket: (p) => [(p.w ?? 6) / 2, 0.1],
};
/** Halva måtten där gräset ska vara borta (golv, vatten, trampad jord). Används av gräsritningen. */
export const BARE: Record<string, [number, number] | ((p: Prop) => [number, number])> = {
  swimpool: (p) => [(p.w ?? 7) / 2 + 0.45, (p.d ?? 4) / 2 + 0.45], greenhouse: [1.4, 1.9], veggies: (p) => [(p.w ?? 4) / 2 + 0.1, (p.d ?? 3) / 2 + 0.1], pond: [3.7, 2.8], chess: [2.2, 2.2], tent: [1, 1.3], sauna: [1.6, 1.4], smokehouse: [1.05, 1], beachhut: [0.95, 1.3], caravan: [1, 2.2], outhouse: [0.8, 0.8], henhouse: [0.9, 1.2], lean: [1.75, 1.1], windmill: [1.6, 1.6], hottub: [1.1, 1.1], dalahorse: [2.1, 1.2],
  stock: (p) => [0.34, (p.w ?? 5) / 2 + 0.1], stubbe: [0.42, 0.42], klippa: (p) => [2.6 * p.s, 1.7 * p.s], campfire: [1.1, 1.1], runestone: [0.8, 0.4], sawbench: [1.3, 1.5], beehives: (p) => [(p.w ?? 3) * 0.43, 0.4], milkstand: [0.9, 0.6], flowerbed: (p) => [(p.w ?? 3) / 2, (p.w ?? 3) / 2], stall: [1.4, 0.9], picnic: [0.9, 0.9], longtable: (p) => [(p.w ?? 5) / 2, 1], rosearch: [1, 0.5], sculpture: [0.8, 0.8], trailerboat: [0.8, 2.6], upturned: [0.8, 1.9], boatstand: [0.8, 2], lounger: [0.35, 0.95], deckchairs: [0.9, 0.5],
};
export const half = (T: typeof BARE, p: Prop): [number, number] | null => { const q = T[p.t]; return !q ? null : typeof q === 'function' ? q(p) : q; };

/** Rektangel i planet med vridning. */
class Box { c: number; n: number; r: number; constructor(public x: number, public z: number, public hx: number, public hz: number, yaw: number, public soft = 0) { this.c = Math.cos(yaw); this.n = Math.sin(yaw); this.r = Math.hypot(hx, hz); } }
function apart(a: Box, b: Box, ux: number, uz: number): boolean { return Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz) > a.hx * Math.abs(ux * a.c - uz * a.n) + a.hz * Math.abs(ux * a.n + uz * a.c) + b.hx * Math.abs(ux * b.c - uz * b.n) + b.hz * Math.abs(ux * b.n + uz * b.c); }
function hits(a: Box, b: Box): boolean { const dx = b.x - a.x, dz = b.z - a.z, R = a.r + b.r; return dx * dx + dz * dz < R * R && !apart(a, b, a.c, -a.n) && !apart(a, b, a.n, a.c) && !apart(a, b, b.c, -b.n) && !apart(a, b, b.n, b.c); }

/** Var något får stå: allt på kartan inlagt i ett grovt rutnät. */
class Yard {
  private g = new Map<number, Box[]>();
  add(b: Box): void { for (let i = Math.floor((b.x - b.r) / 8); i <= Math.floor((b.x + b.r) / 8); i++) for (let k = Math.floor((b.z - b.r) / 8); k <= Math.floor((b.z + b.r) / 8); k++) { const q = i * 4096 + k, L = this.g.get(q); if (L) L.push(b); else this.g.set(q, [b]); } }
  /** soft: 0 = allt räknas, 1 = träd och lampor får stå i vägen. */
  free(b: Box, soft = 0): boolean { for (let i = Math.floor((b.x - b.r) / 8); i <= Math.floor((b.x + b.r) / 8); i++) for (let k = Math.floor((b.z - b.r) / 8); k <= Math.floor((b.z + b.r) / 8); k++) for (const o of this.g.get(i * 4096 + k) ?? []) if (o.soft <= (soft ? 0 : 9) && hits(b, o)) return false; return true; }
}
/** Ytan en sak tar, i sitt eget rum: mitt och halva mått. */
function foot(p: Prop): [number, number, number, number] {
  const s = half(SIZE, p), k = p.t === 'bush' || p.t === 'tree_city' ? p.s : 1; if (s) return [0, 0, s[0] * k, s[1] * k]; const q = PROP_COL[p.t], L = !q ? [] : typeof q === 'function' ? q(p) : q; if (!L.length) return [0, 0, 0.3, 0.3];
  let a = 9e9, b = -9e9, c = 9e9, d = -9e9; for (const e of L) { if (e[3] > 2.4) continue; const hx = e[5], hz = e[0] === 'c' ? e[5] : e[6]; a = Math.min(a, e[1] - hx); b = Math.max(b, e[1] + hx); c = Math.min(c, e[2] - hz); d = Math.max(d, e[2] + hz); } return a > b ? [0, 0, 0.3, 0.3] : [(a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2];
}
const boxOf = (p: Prop, pad = 0): Box => { const [ox, oz, hx, hz] = foot(p), c = Math.cos(p.r), n = Math.sin(p.r); return new Box(p.x + ox * c + oz * n, p.z - ox * n + oz * c, Math.max(0.03, hx + pad), Math.max(0.03, hz + pad), p.r); };
const FLAT = new Set(['rails', 'runway', 'graffiti', 'puddle', 'walllamp', 'ac', 'treebox', 'pier', 'skerry', 'rwlight']);

/** Det som inte fick plats (syns i utvecklingsverktygen). */
export const MISS: string[] = [];

export function dress(m: MapData, S: Site): void {
  const Y = new Yard(); let id = 950000; MISS.length = 0;
  for (const s of S.streets) Y.add(new Box(s.x, s.z, s.hx, s.hz, 0));
  for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i]!, b = r.pts[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); Y.add(new Box((a.x + b.x) / 2, (a.z + b.z) / 2, L / 2 + 0.3, r.w / 2 + 0.35, Math.atan2(-dz, dx))); }
  for (const b of m.buildings) if (!b.lift) Y.add(new Box(b.x, b.z, b.w / 2 + 0.25, b.d / 2 + 0.25, b.yaw)); for (const s of m.shells) Y.add(new Box(s.x, s.z, s.w / 2 + 0.25, s.d / 2 + 0.25, s.yaw));
  for (const d of m.doors) Y.add(new Box(d.x, d.z, d.w / 2 + 0.3, 2.3, d.yaw)); for (const c of m.cars) Y.add(new Box(c.x, c.z, 1.3, 2.9, c.yaw)); for (const p of m.peds) p.pts.forEach((a, i) => { const b = p.pts[(i + 1) % p.pts.length]!, dx = b.x - a.x, dz = b.z - a.z; Y.add(new Box((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(dx, dz) / 2 + 0.4, 0.55, Math.atan2(-dz, dx))); });
  for (const p of m.props) if (!FLAT.has(p.t) && (p.id < 900000 || (p.id >= 980000 && p.y < 2)) && !(p.t === 'fishboat' || p.t === 'ferry' || p.t === 'rowboat')) { const b = boxOf(p); if (p.t.startsWith('lamp') || p.t === 'bush' || p.t === 'tree_city') b.soft = 1; Y.add(b); }
  for (const t of m.trees) Y.add(new Box(t.x, t.z, 0.45 * t.s, 0.45 * t.s, 0, 1)); for (const r of m.rocks) Y.add(new Box(r.x, r.z, r.s, r.s, 0)); for (const s of m.scraps) Y.add(new Box(s.x, s.z, 0.9, 0.9, 0)); for (const p of m.poles) Y.add(new Box(p.x, p.z, 0.4, 0.4, 0));
  for (const l of m.loot) Y.add(new Box(l.x, l.z, 0.9, 0.9, 0)); for (const n of m.npcs) Y.add(new Box(n.x, n.z, 0.7, 0.7, 0)); for (const c of m.clearings) Y.add(new Box(c.x, c.z, c.r * 0.75, c.r * 0.75, 0)); for (const s of [...m.spawns.police, ...m.spawns.crime]) Y.add(new Box(s.x, s.z, 0.9, 0.9, 0));

  const make = (t: string, x: number, z: number, r: number, o: Partial<Prop>): Prop => ({ id, t, r, s: 1, v: hash2(id, 77), ...o, x, z, y: o.y ?? S.height(x, z) });
  const push = (p: Prop): Prop => { p.id = id++; m.props.push(p); return p; };
  /** Ställer en sak så nära sin plats det går. */
  const put = (t: string, x: number, z: number, r = 0, o: Partial<Prop> = {}, pad = 0.4, reach = 5): Prop | null => {
    for (let q = 0; q <= reach; q += 0.5) { const n = q ? Math.max(6, Math.round(q * 7)) : 1; for (let i = 0; i < n; i++) { const a = (i / n) * U * 2, p = make(t, x + Math.sin(a) * q, z + Math.cos(a) * q, r, o); if (!Y.free(boxOf(p, pad))) continue; Y.add(boxOf(p)); return push(p); } }
    MISS.push(`${t} ${x.toFixed(0)},${z.toFixed(0)}`); return null;
  };
  /** Ställer exakt här och röjer undan träd som står i vägen. */
  const fell = (b: Box) => { m.trees = m.trees.filter((t) => !hits(b, new Box(t.x, t.z, 0.35 * t.s, 0.35 * t.s, 0))); };
  const nail = (t: string, x: number, z: number, r = 0, o: Partial<Prop> = {}): Prop | null => { const p = make(t, x, z, r, o), b = boxOf(p); if (!Y.free(boxOf(p, -0.16), 1)) return null; fell(b); Y.add(b); return push(p); };
  const all = (L: Item[]) => { for (const [t, x, z, r, o] of L) put(t, x, z, r, o); };
  /** Staket längs en linje. Bitar som skulle stå på en väg, i ett hus eller framför en dörr hoppas över, så grindar blir till av sig själva. */
  const fence = (t: string, pts: [number, number][], seg = 3, o: Partial<Prop> = {}) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / seg)), r = Math.atan2(az - bz, bx - ax); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; nail(t, ax + (bx - ax) * f, az + (bz - az) * f, r, { ...o, w: L / n }); } } };
  const hedge = (ax: number, az: number, bx: number, bz: number, s = 0.8) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / (0.85 * s))); for (let k = 0; k <= n; k++) { const f = k / n, p = make('bush', ax + (bx - ax) * f, az + (bz - az) * f, 0, { s: s * (0.92 + hash2(id, 5) * 0.16) }); if (Y.free(boxOf(p, -0.1))) { push(p); Y.add(boxOf(p)); } else id++; } };
  const glow = (p: Prop | null, c: number, i: number, r: number, h: number, k: 'street' | 'always' = 'street') => { if (p) m.lights.push({ x: p.x, y: p.y + h, z: p.z, c, i, r, k }); };
  /** Någon som står här och säljer. */
  const seller = (p: Prop | null, lx: number, lz: number) => { if (!p) return; const c = Math.cos(p.r), n = Math.sin(p.r); m.npcs.push({ x: p.x + lx * c + lz * n, y: p.y, z: p.z - lx * n + lz * c, yaw: p.r + U, k: 'seller', shell: -1, key: p.txt ?? p.t } satisfies NpcSpot); };

  torget(); parken(); fiskhamnen(); containerhamnen(); bjorkby(); tallmo(); ostervik(); strandnas(); vagar(); folk(); klader(); infarter(); polisgarden(); taken();

  function torget(): void {
    // Två rader stånd mot söder med ryggen mot gatan, serveringar runt fontänen
    const K: [string, number][] = [['frukt', 0xd8432f], ['blom', 0xd85a8e], ['ost', 0xe0a63a], ['fisk', 0x2f7fb0], ['honung', 0x3c8a5a], ['stick', 0x7a5aa8]];
    [18.2, 22, 25.8, 38.2, 42, 45.8].forEach((x, i) => { const p = put('stall', x, 123.2, U, { txt: K[i]![0], c: K[i]![1] }, 0.25, 3); seller(p, 0.1, -0.75); glow(p, 0xffc27a, 0.55, 6, 2.1); });
    for (const [x, z, c] of [[19.2, 109.6, 0xd8432f], [19.8, 117.2, 0xd8432f], [44.4, 108.8, 0x2f7fb0], [43.6, 116.6, 0x2f7fb0], [23, 113.2, 0xd8432f]] as const) glow(put('parasol', x, z, hash2(x, z) * 3, { c }), 0xffc890, 0.35, 5, 2.1);
    all([['flowerbed', 24.6, 101.6, 0, { w: 2.8 }], ['flowerbed', 39.4, 101.6, 0, { w: 2.8 }], ['chess', 50.4, 106.6, 0], ['infoboard', 36.4, 98.4, 0], ['phonebooth', 53.6, 119.4, -H], ['postbox', 53.8, 103.2, -H], ['townclock', 32, 119.4, 0], ['bikerow', 11.2, 106.6, H], ['adpillar', 53.4, 110.4], ['adpillar', 11, 122.6], ['pigeons', 28.4, 108.6, 0.4, { w: 9 }], ['pigeons', 36.6, 116.6, 1.4, { w: 7 }], ['scooters', 11.4, 101.6, H]]);
    seller(put('icecart', 36.6, 107.2, 0.5), 0, -1);
  }
  function parken(): void {
    const w = put('pond', 45.4, 57.4, 0.3); if (w) push(make('ducks', w.x, w.z, 0, { w: 4, d: 2, y: w.y }));
    all([['picnic', 22, 49.4, 0.5], ['picnic', 40.6, 39, 1.2], ['picnic', 24.6, 60.6, 0.1], ['sculpture', 24.4, 26.4, 0.4], ['flowerbed', 44, 32.4, 0, { w: 2.4 }], ['flowerbed', 51, 32.4, 0, { w: 2.4 }], ['flowerbed', 14.4, 34, 0, { w: 2.4 }], ['pigeons', 22.4, 30.2, 0.8, { w: 7 }], ['bikerow', 11.4, 47, H], ['infoboard', 12.4, 26, H], ['chess', 38.4, 55, 0]]);
    const a = put('rosearch', 32, 52.4, 0); if (a) for (const s of [-1, 1]) hedge(a.x + s * 1.5, a.z, a.x + s * 5.6, a.z, 0.8); const b = put('rosearch', 32, 35.6, 0); if (b) for (const s of [-1, 1]) hedge(b.x + s * 1.5, b.z, b.x + s * 5.6, b.z, 0.8); hedge(13, 23, 29, 23, 0.8); hedge(36, 23, 52, 23, 0.8); hedge(13, 65, 27, 65, 0.8);
  }
  function fiskhamnen(): void {
    seller(put('stall', -102.6, 162.2, 0, { txt: 'fisk', c: 0x2f7fb0 }, 0.3), 0.1, -0.75);
    all([['fishstack', -113.4, 160.4, 0.1], ['fishstack', -106.6, 160.2, -0.1], ['fishstack', -86, 158.4, H], ['nethill', -97.6, 171.4, 0.4], ['nethill', -104.6, 171.8, 1.9], ['nethill', -87.2, 171.6, 0.9], ['fishrack', -114.6, 169.4, 0.1], ['boatstand', -85.4, 164.8, H, { c: 0xf0ece0 }], ['upturned', -72.8, 175, 0.15, { c: 0xb8432f }], ['upturned', -72.6, 180, -0.1, { c: 0x2f6f9c }], ['trailerboat', -75, 169, 0.1, { c: 0x2f7f6f }], ['lobster', -118, 177, H], ['cabledrum', -118.2, 165.6, 0.3, { v: 0.2 }], ['palletstack', -118.2, 152, -0.1], ['icecart', -69.6, 159, H]]);
    all([['anchor', -72, 186, 0.3], ['gulls', -103, 200.9, 0, { w: 4 }], ['gulls', -76, 200.9, 0, { w: 3 }], ['gulls', -100, 172, 0.5, { w: 4 }]]); for (const x of [-112.5, -83.5, -57.5, -30.5, 14.5, 104.5]) put('lifebuoy', x, 200.9, U, {}, 0, 1); for (const x of [-107.6, -80.4, -44.4, -8.6, 9.6, 45.4, 81.4]) put('ropecoil', x, 200.8, 0, {}, 0, 1);
    nail('gulls', -94.6, 236, 0.4, { w: 4, y: 0.12 }); nail('ropecoil', -92.2, 220, 0, { y: 0.1 }); nail('lobster', -95.2, 228, H, { y: 0.1 }); nail('lifebuoy', -91.7, 224, -H, { y: 0.1 }); nail('fishbox', -95.4, 216, 0.3, { y: 0.1 });
  }
  function containerhamnen(): void {
    all([['reachstacker', 79.4, 181.6, H], ['cabledrum', 70.4, 153.6, 0, { v: 0.2 }], ['cabledrum', 70.4, 156, 0, { v: 0.9 }], ['cabledrum', 70.4, 163.6, 0.1, { v: 0.3 }], ['pipestack', 100, 183.8, 0], ['pipestack', 104.6, 184, 0.1], ['palletstack', 108.6, 178, 0.1], ['palletstack', 117.6, 165, 0.3], ['palletstack', 88.6, 184.6, 0], ['tarp', 92, 184, 0.1], ['tarp', 116.6, 152, 1.6], ['trailerboat', 70.6, 183, 0]]);
    for (const x of [47, 62, 77]) m.lights.push({ x, y: 7.5, z: 204, c: 0xffd9a0, i: 1, r: 14, k: 'street' });
  }
  function bjorkby(): void { // midsommar och lantbruk
    const c = { c: 0xf6f0de }; void c; for (const [x, z, r] of [[-174.4, -106.4, 0.2], [-157.6, -102.4, H + 0.1], [-164.6, -95.4, 0.05]] as const) put('longtable', x, z, r, { w: 5 }); for (const [x, z, r, w] of [[-166.4, -109.6, 0.05, 11], [-172.8, -100.4, 1.2, 9]] as const) glow(put('bunting', x, z, r, { w, h: 3.3 }), 0xffc27a, 0.6, 9, 2.8);
    all([['windmill', -205, -123, 0.9], ['runestone', -164.4, -124.6, 0.15], ['milkstand', -180.4, -110.8, U], ['veggies', -156.6, -91.6, 0, { w: 4.4, d: 3.4 }], ['veggies', -151, -90.4, 0, { w: 3.6, d: 3.4 }], ['greenhouse', -157.2, -85.4, 0], ['scarecrow', -153.6, -86.6, 0.3], ['wheelbarrow', -153.4, -94, 0.7], ['beehives', -150.6, -83.6, 0.1, { w: 4 }], ['henhouse', -172.4, -84.2, 0.3], ['hens', -170, -81.6, 0, { w: 6, d: 2.6 }], ['outhouse', -165.4, -85.4, 0.2], ['wheelbarrow', -178, -83.4, 2.2], ['gnome', -189.8, -121.6, 0.4], ['gnome', -149.8, -128.8, 0.2], ['picnic', -199.4, -106.4, 0.9], ['grill', -145.2, -127.4, 0.4], ['cows', -188, -72.4, 0, { w: 4, d: 6.5 }], ['stump', -198.6, -130.2], ['infoboard', -168, -124.6, 0]]);
    fence('roundpole', [[-200, -81.4], [-188, -80.4], [-176, -78.6], [-176, -64], [-200, -64], [-200, -81.4]], 3); fence('roundpole', [[-206, -116.4], [-200.6, -119.4]], 3); fence('roundpole', [[-146, -92.6], [-146, -80.6], [-161, -80.6], [-161, -96]], 3); fence('picket', [[-184, -118.6], [-197, -115.4]], 2.6);
  }
  function tallmo(): void { // skog, timmer och kyrka
    all([['dalahorse', 73.4, -198.4, -H], ['infoboard', 69.6, -193.2, -H], ['sawbench', 30.4, -198.8, H], ['stump', 28.6, -195.8], ['stump', 39.4, -196.4], ['tarp', 40.4, -203.6, 0.2], ['huntstand', 26.6, -212.6, -H], ['wheelbarrow', 32.4, -196.6, 1], ['picnic', 69.6, -185.4, 0.3], ['grill', 48.6, -204.6, 0.3], ['sauna', 88.6, -213.4, -H], ['hottub', 87.6, -208.6, 0], ['runestone', 74.6, -190, -H], ['gnome', 70.6, -178.4, 1], ['beehives', 28.8, -178, H, { w: 3 }], ['outhouse', 36.4, -172.6, 0.4], ['woodpile', 91.6, -215, H], ['caravan', 52.4, -222.6, 0.5], ['mower', 71.4, -216, 0.7], ['sheep', 94, -186, 0, { w: 5, d: 4.4 }]]);
    const f = put('campfire', 84, -160.6); glow(f, 0xff8a3a, 1.3, 11, 0.7, 'always'); if (f) { put('lean', f.x + 0.2, f.z - 4.2, 0); put('tent', f.x - 4.6, f.z - 0.6, H); put('tent', f.x + 4.6, f.z + 0.4, -H - 0.2); put('stump', f.x - 1.2, f.z + 2.6); put('stump', f.x + 1.6, f.z + 2.4); put('kayaks', f.x - 5.4, f.z - 5, 0.4); }
    fence('picket', [[75.6, -178.8], [75.6, -203.6], [89.4, -203.6], [89.4, -178.8]], 2.7); fence('roundpole', [[90.2, -192], [100, -192], [100, -179.6], [90.2, -179.6]], 3);
  }
  function ostervik(): void { // villor med pool
    const p = put('swimpool', 241.4, -51, 0.27, { w: 7, d: 4 }, 0.4, 8); if (p) { const at = (lx: number, lz: number): [number, number] => [p.x + lx * Math.cos(p.r) + lz * Math.sin(p.r), p.z - lx * Math.sin(p.r) + lz * Math.cos(p.r)]; for (const lx of [-2.4, -0.9, 0.6]) put('lounger', ...at(lx, -3.9), p.r, { c: 0xf4f0e4 }, 0.1, 2); put('parasol', ...at(2.9, -4.2), 0.4, { c: 0xe08a3a }, 0.1, 3); put('grill', ...at(-5, 2.4), 0.4); m.lights.push({ x: p.x, y: p.y + 0.5, z: p.z, c: 0x4fd8ff, i: 0.9, r: 8, k: 'street' }); }
    all([['hottub', 236.4, -84.4, 0.4], ['evcharger', 218.8, -74, -0.6], ['evcharger', 191.6, -42.4, 0.3], ['caravan', 175.6, -62.6, 0.2], ['mower', 190.6, -63, 0.5], ['gnome', 186.4, -64.4, 0.3], ['gnome', 224.4, -84.2, 1.2], ['gnome', 201.4, -34.6, 0.4], ['sculpture', 201.6, -79.4, 0], ['scooters', 203.4, -47.4, 0.9], ['bikerow', 200.4, -60.4, 0.6], ['picnic', 211.4, -32.6, 0.2], ['grill', 205.4, -31.4, 0.2], ['parasol', 178, -50.4, 0, { c: 0x3c8a5a }], ['postbox', 206.2, -53.2, 0.9], ['infoboard', 206.6, -55.6, 0.9], ['cabledrum', 198.2, -91.6, 0.2, { v: 0.2 }], ['pipestack', 200, -95, 0.1], ['flowerbed', 184.4, -68, 0, { w: 2.2 }], ['flowerbed', 232.6, -70.4, 0, { w: 2.2 }]]);
    fence('picket', [[176.6, -71.4], [188, -66], [194, -62]], 2.6, { c: 0xf4f0e6 }); fence('picket', [[222.6, -66.4], [236.6, -69.4], [238.4, -84]], 2.6, { c: 0xf4f0e6 }); hedge(177.6, -48.6, 177.6, -66, 0.9); hedge(236.4, -43.4, 249, -46.8, 0.9); hedge(249, -46.8, 246.6, -57.4, 0.9); hedge(186.4, -92.6, 199, -92.6, 0.9);
  }
  function strandnas(): void { // badhytter och fiske
    all([['smokehouse', -238, 104, 0.9], ['fishrack', -232.6, 113.8, 0.1], ['fishrack', -226.4, 116, 0.2], ['anchor', -206.4, 92.6, 0.4], ['nethill', -221.4, 114.4, 0.4], ['nethill', -209.6, 115, 1.4], ['lobster', -199.8, 113, H], ['upturned', -214.4, 118.4, 0.3, { c: 0xb8432f }], ['upturned', -211.8, 119, 0.5, { c: 0x3f8a6a }], ['boatstand', -196.6, 104.6, 0.1, { c: 0x2f6f9c }], ['trailerboat', -184.8, 103.8, 0.4, { c: 0xf0ece0 }], ['ropecoil', -205, 113.6], ['picnic', -209, 98.6, 0.4], ['infoboard', -201.6, 90, 0], ['fishstack', -223, 102.6, 0.1], ['fishstack', -214.8, 102.6, 0], ['cabledrum', -195.6, 112, 0, { v: 0.2 }], ['bigrowboat', -220.6, 126.2, 2.9, { c: 0xd8a13a }], ['bigrowboat', -226, 127.4, 3.3, { c: 0x2f6f9c }], ['gulls', -216, 124.4, 0.4, { w: 5 }], ['gulls', -234.6, 129.4, 1, { w: 4 }], ['bikerow', -243.2, 116.4, 0], ['icecart', -238.6, 117.6, 0]]);
    const B = [0xd8432f, 0x2f7fb0, 0xe0a63a, 0x3c8a5a, 0xd85a8e, 0x5a8fae]; for (let i = 0; i < 6; i++) put('beachhut', -258 + i * 2.7, 121, 0, { c: B[i], v: i / 6 }, 0.1, 3); all([['guardtower', -247, 127.4, 0], ['kayaks', -240.4, 123, 0], ['deckchairs', -254.6, 128.2, 0.1], ['deckchairs', -251, 128.6, -0.1], ['deckchairs', -243, 128.6, 0.1], ['sandcastle', -248.8, 130.6, 0.3], ['sandcastle', -240, 130.4, 1.3], ['parasol', -253, 125.4, 0, { c: 0xd85a8e }], ['picnic', -243.4, 119.4, 0]]);
    fence('roundpole', [[-198, 100.6], [-186, 103], [-178, 98]], 3);
  }
  /** Ortsskyltar vid infarterna och vägvisare i vägskälen. */
  function vagar(): void {
    for (const v of m.villages) for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i]!, b = r.pts[i + 1]!, R = v.r + 4, da = Math.hypot(a.x - v.x, a.z - v.z), db = Math.hypot(b.x - v.x, b.z - v.z); if (da > R === db > R) continue; const s = da > R ? 1 : -1, L = Math.hypot(b.x - a.x, b.z - a.z), hx = (s * (b.x - a.x)) / L, hz = (s * (b.z - a.z)) / L; put('ortsskylt', b.x - hz * (r.w / 2 + 1.5), b.z + hx * (r.w / 2 + 1.5), Math.atan2(-hx, -hz), { txt: v.name.toUpperCase() }, 0.1, 3);
    }
    all([['vagvisare', -2.6, -63.6, 0, { txt: 'TALLMO|<BJÖRKBY|ÖSTERVIK' }], ['vagvisare', -96.6, -106.4, H, { txt: 'BJÖRKBY|<STRANDNÄS' }], ['vagvisare', 97, -96.4, -H, { txt: 'ÖSTERVIK|SÅGEN' }], ['vagvisare', 70.2, -201.6, U, { txt: '<FLYGFÄLT|STATION' }], ['vagvisare', -154.4, -116.8, H, { txt: 'STRANDNÄS|STATION' }], ['vagvisare', 206.4, -66.6, -H, { txt: '<FLYGFÄLT|HAMN' }]]);
  }
  /** NORRHAMN vid stadens tre infarter, på höger sida när man kommer körande. */
  /** Uppe på taken. Allt ligger utanför gångvägarna mellan stegar, trappor och broar (m.tak.fritt). */
  function taken(): void {
    const T = (id: number | string): Tak => m.tak.tak.find((t) => (t.b?.id ?? t.s!.key) === id)!, pa = (t: Tak, typ: string, x: number, z: number, r = 0, o: Partial<Prop> = {}) => push(make(typ, x, z, r, { y: takHojd(t, x, z), ...o })), V = 0xffd6a6, sitter = (p: Prop, lx: number, lz: number, dy = 0) => { const c = Math.cos(p.r), n = Math.sin(p.r); m.npcs.push({ x: p.x + lx * c + lz * n, y: p.y + dy, z: p.z - lx * n + lz * c, yaw: p.r + U, k: 'ped', shell: -1, key: 'sitt' }); }, star = (t: Tak, x: number, z: number, yaw: number, key: string, dy = 0) => { m.npcs.push({ x, y: takHojd(t, x, z) + dy, z, yaw, k: 'ped', shell: -1, key }); }, lada = (t: Tak, x: number, z: number, r: number, k: LootSpot['k']) => { m.loot.push({ x, y: takHojd(t, x, z), z, r, k, nb: true }); };
    { /* gårdshusets terrass: trädäck, solstolar, odlingslådor och tvätt */ const t = T(31), d = pa(t, 'tralldack', -51.2, 40.6, 0, { w: 5.2, d: 7 }), y = d.y + 0.072; pa(t, 'parasol', -52, 38.8, 0.3, { y, c: 0x3f8f7a }); pa(t, 'lounger', -50.2, 42.4, 0.15, { y, c: 0xf2c23c }); pa(t, 'lounger', -51.5, 42.5, -0.1, { y, c: 0x2f7fb8 }); pa(t, 'grill', -53.1, 43.3, 0.4, { y }); const s = pa(t, 'stringlights', -51.2, 40.6, 0, { w: 5.3, d: 7.1, h: 3 }); glow(s, 0xffd6ac, 0.7, 8, 2.4, 'street'); pa(t, 'takhuv', -45.2, 40.2, -H, { w: 2.4, d: 2.2, c: 0xd9e0e2 }); m.lights.push({ x: -46.7, y: t.y + 2.2, z: 40, c: V, i: 0.8, r: 6, k: 'street' });
      pa(t, 'planter', -53.4, 46.4, H, {}); pa(t, 'planter', -53.4, 48.6, H, {}); pa(t, 'veggies', -52.4, 52.2, H, { w: 4.2, d: 2.1 }); pa(t, 'takflakt', -45, 36.2, H, {}); pa(t, 'takror', -44.6, 53.4, 0.4); pa(t, 'takantenn', -53.4, 34.2, 0.8); lada(t, -44.6, 38.2, -H, 'crate'); star(t, -50.4, 37.2, 1.2, 'prat', 0.072); star(t, -51.3, 37.5, 1.2 + U, 'prat', 0.072); }
    { /* duvslaget och gömstället på hyreshuset mitt emot */ const t = T(205); pa(t, 'duvslag', -52.9, 90.2, H); pa(t, 'pigeons', -50.4, 90.6, 0, { w: 5, d: 1.4 }); const k = pa(t, 'takkoja', -52.4, 99.4, H); m.lights.push({ x: -52, y: t.y + 1, z: 98.4, c: 0xffb068, i: 0.7, r: 5, k: 'street' }); const e = pa(t, 'barrelfire', -49.3, 97.3); glow(e, 0xff9a4a, 1.3, 8, 1.2, 'always'); pa(t, 'crate', -49.6, 101.2, 0.3); pa(t, 'pallet', -50.6, 94.6, 0.2); lada(t, -53.4, 96.4, H, 'weapon'); lada(t, -53.2, 87.4, H, 'crate'); pa(t, 'takflakt', -45.4, 92.6, H, {}); pa(t, 'takflakt', -45.4, 95.8, H, {}); pa(t, 'takror', -46.4, 88.6, 1.2); pa(t, 'takantenn', -53.2, 83.4, 2.1); void k; }
    { /* hotellets skybar */ const t = T(279), d = pa(t, 'tralldack', 80, 88.4, 0, { w: 10, d: 10.4 }), y = d.y + 0.072, b = pa(t, 'takbar', 83.4, 88.4, -H, { y, w: 4.2, txt: 'SKYBAR' }); seller({ ...b, txt: 'bar' }, 0, -0.16); for (const z of [86.9, 87.9, 88.9, 89.9]) pa(t, 'stool', 81.95, z, 0, { y, c: 0xc0392b }); m.lights.push({ x: 82.6, y: y + 2.2, z: 88.4, c: 0xffcf9c, i: 0.95, r: 8, k: 'street' });
      for (const l of m.lights) if (l.k === 'neon' && Math.abs(l.x - 77.6) < 1 && Math.abs(l.y - 27.6) < 0.5 && Math.abs(l.z - 88.4) < 9) { l.i *= 0.36; l.r *= 0.8; } /* hotellskyltarna ska synas men inte måla hela däcket rosa */ const s = pa(t, 'stringlights', 79.2, 88.4, 0, { w: 7.4, d: 9.6, h: 3.4 }); glow(s, 0xffd6ac, 0.6, 10, 2.6, 'street'); const o = pa(t, 'sofa', 79.3, 84.2, 0, { y, w: 2.2, c: 0x2f5f6a }); pa(t, 'lowtable', 79.3, 85.7, 0, { y }); const a = pa(t, 'armchair', 77.2, 85.6, H, { y, c: 0x2f5f6a }), h = pa(t, 'hightable', 78.6, 91.2, 0, { y }); pa(t, 'hottub', 76.6, 92.2, 0, { y }); m.lights.push({ x: 76.6, y: y + 1.3, z: 92.2, c: 0x7ad8ff, i: 0.25, r: 4, k: 'street' }); pa(t, 'parasol', 80.6, 92, 0.2, { y, c: 0xe8e2d4 });
      pa(t, 'plantbig', 84.6, 84.3, 0, { y }); pa(t, 'plantbig', 84.6, 92.5, 0, { y }); pa(t, 'plantbig', 75.6, 89.2, 0, { y }); pa(t, 'takhuv', 74.1, 84.6, 0, { w: 2.2, d: 2.6, h: 2.7, c: 0x5f6b75 }); m.lights.push({ x: 73.9, y: t.y + 2.2, z: 86.5, c: V, i: 0.8, r: 6, k: 'street' }); pa(t, 'takflakt', 77.2, 82.9, 0, {}); sitter(o, -0.39, 0.07); sitter(o, 0.39, 0.07); sitter(a, 0, 0.05); star(t, 78.1, 90.9, -1.9, 'prat', 0.072); star(t, 79.1, 91.5, 1.3, 'prat', 0.072); void h; lada(t, 85, 86, -H, 'tech'); }
    { /* biografens sommarbio */ const t = T(291), f = pa(t, 'filmduk', 77.4, 124.6, U, {}); m.lights.push({ x: 77.4, y: t.y + 2.6, z: 121.8, c: 0xffa27a, i: 1.1, r: 10, k: 'street' }); pa(t, 'filmprojektor', 77.4, 112.2, 0); m.lights.push({ x: 77.4, y: t.y + 1.4, z: 113.4, c: 0xdce8ff, i: 0.5, r: 5, k: 'street' }); const S2 = [75.2, 79.6]; for (const [q, z] of [120, 117.6, 115.2].entries()) for (const x of S2) { const b = pa(t, 'bench', x, z, 0); if ((q * 2 + (x > 77 ? 1 : 0)) % 2 === 0 || q === 1) { sitter(b, 0.42, 0); if (q !== 2) sitter(b, -0.42, 0); } }
      const s = pa(t, 'stringlights', 77.4, 117.4, 0, { w: 8.6, d: 8, h: 3.3 }); glow(s, 0xffc890, 0.7, 9, 2.6, 'street'); pa(t, 'icecart', 71.2, 114, H); pa(t, 'takflakt', 86.2, 123.6, H, {}); pa(t, 'takflakt', 86.4, 114.2, H, {}); pa(t, 'takror', 70.8, 121.4, 0.2); pa(t, 'takhuv', 71, 118.2, H, { w: 2.2, d: 2, c: 0xa8493a }); pa(t, 'takantenn', 87, 110.2, 1); lada(t, 80.4, 125.5, U, 'crate'); void f; }
    { /* polisens tak: helikopterplatta, solpaneler och radiomaster */ const t = T(166); pa(t, 'helipad', -95.6, 101, 0, { w: 10.4 }); pa(t, 'takhuv', -113, 95.8, H, { w: 2.6, d: 2.8, c: 0xc6ccd2 }); m.lights.push({ x: -111.2, y: t.y + 2.2, z: 95.8, c: V, i: 0.8, r: 6, k: 'street' }); for (const [q, z] of [89.8, 91.6].entries()) pa(t, 'solpanel', -98 - q * 0.6, z, 0, { w: 14 }); for (const x of [-114, -110.8, -107.6]) pa(t, 'takflakt', x, 109.6, 0, {}); pa(t, 'dish', -109.4, 104.8, -0.6); pa(t, 'takror', -115.6, 90.4, 0.6); pa(t, 'takantenn', -104.6, 107.4, 0.4); lada(t, -115.6, 98.2, H, 'tech'); }
    { /* macken */ const t = T('mack'); pa(t, 'takflakt', -90.4, 61.8, 0, {}); pa(t, 'takror', -94, 62.4, 0.3); pa(t, 'takantenn', -88.2, 58, 0.3); lada(t, -98.6, 62.8, H, 'tool'); }
    /* husen som ingen stege leder till får bara sina fläktar */ for (const [id, L] of [[18, [['takflakt', -76.4, 28.6, H], ['takror', -73.4, 37.4, 0.4], ['lanternin', -77, 34.4, H]]], [440, [['vattentank', 114, 182, 0.35]]], [922, [['lanternin', 205.2, -89.65, 0], ['takflakt', 211.4, -90.6, 0]]], [107, [['takror', 75.2, 47, 0.2]]], [174, [['takflakt', -113.4, 121.2, 0], ['takflakt', -110, 121.2, 0], ['takror', -105, 118.6, 0.5]]], [181, [['takflakt', -114.4, 84.4, 0], ['takror', -107, 84.2, 0.4]]], ['skrot', [['takflakt', 112.6, 61.6, 0], ['takantenn', 107.4, 62.6, 0.2]]]] as const) for (const [typ, x, z, r] of L) pa(T(id), typ, x, z, r, {});
    /* larmskåpen sitter på nocken, mitt i sina hus. txt säger vilken lokal de hör till */ for (const [id, x, z, r, h, txt] of [[251, 32, 88.6, 0, 0.2, 'bank'], [290, 76.9, 101.6, H, 0.12, 'guld'], [334, -17.6, 158, 0, 0.2, 'klubb'], ['lager', 27.6, 157, 0, 0.14, 'lager'], [201, -18.5, 88.2, H, 0.2, 'narlivs'], ['mack', -92.6, 58.8, -H, 0, 'mack']] as const) { const t = T(id), p = pa(t, 'larmskap', x, z, r, { h, txt }); m.lights.push({ x, y: p.y + 1.7, z, c: 0xff4a3a, i: 0.5, r: 4.5, k: 'street' }); }
    /* lampor vid stegarnas fot, vid trappornas avsatser och ett litet märkljus där man kommer upp */ for (const p of m.props) { const c = Math.cos(p.r), n = Math.sin(p.r), W = (lx: number, lz: number) => [p.x + lx * c + lz * n, p.z - lx * n + lz * c] as const; if (p.t === 'brandstege') { if (p.w) { const [x, z] = W(0.6, -0.3); m.lights.push({ x, y: p.y + 2.7, z, c: V, i: 0.8, r: 6, k: 'street' }); } const [x, z] = W(0, 0.6); m.lights.push({ x, y: p.y + p.h! + 0.7, z, c: 0xffb860, i: 0.35, r: 4, k: 'street' }); } else if (p.t === 'brandtrappa') for (const [i, y] of avsatser(p.h!).entries()) if (i % 2 === 0) { const [x, z] = W(-(p.c ?? 1) * (TRAPP_L / 2 - 0.5), 0.5); m.lights.push({ x, y: p.y + y + 2.2, z, c: V, i: 0.75, r: 6, k: 'street' }); } }
  }

  function infarter(): void {
    for (const r of m.roads) for (const e of [0, 1]) { const n = r.pts.length - 1, a = r.pts[e ? n : 0]!; if (r.kind !== 'asphalt' || a.z < 5) continue; const k = Math.min(n, 5), p = r.pts[e ? n - k : k]!, q = r.pts[e ? n - k + 1 : k - 1]!, L = Math.hypot(q.x - p.x, q.z - p.z), hx = (q.x - p.x) / L, hz = (q.z - p.z) / L; put('ortsskylt', p.x - hz * (r.w / 2 + 1.7), p.z + hx * (r.w / 2 + 1.7), Math.atan2(-hx, -hz), { txt: 'NORRHAMN' }, 0.1, 3); }
  }
  /** Framför polishuset: målade rutor där bilarna står med nosen mot gatan, laddstolpar och två rabatter. */
  function polisgarden(): void {
    for (const z of [94.3, 107.9]) push(make('parkruta', -73, z, H, { w: 5.8, d: 5.4, txt: 'POLIS' })); put('evcharger', -76.5, 94.3, H, {}, 0.05, 1); put('evcharger', -76.5, 107.9, H, {}, 0.05, 1);
    put('flowerbed', -80.6, 89.6, 0, { w: 2.4 }, 0.2, 2); put('flowerbed', -80.6, 104.2, 0, { w: 2.4 }, 0.2, 2);
  }
  /** Folk: gäster på bänkar och serveringar, några som står och pratar och några som strosar. Ställs ut sist så att inget annat flyttas. */
  function klader(): void { put('clothes', 45.9, 95.35, 0, { w: 1.7, v: 0.05 }, 0.1, 2); put('clothes', 52.6, 95.35, 0, { w: 1.4, v: 0.4, txt: 'REA' }, 0.1, 2); }
  function folk(): void {
    let h = 0; const slump = () => hash2(++h, 4711), ny = (x: number, y: number, z: number, yaw: number, key: string) => { m.npcs.push({ x, y, z, yaw, k: 'ped', shell: -1, key }); };
    /* lx, lz = sitsens plats på möbeln, dx, dz = hållet man tittar åt */
    const sitt = (p: Prop, lx: number, lz: number, dx: number, dz: number) => { const c = Math.cos(p.r), n = Math.sin(p.r); ny(p.x + lx * c + lz * n, p.y, p.z - lx * n + lz * c, Math.atan2(-(dx * c + dz * n), dx * n - dz * c), 'sitt'); };
    const runtom = (p: Prop, a: number, r: number) => sitt(p, Math.sin(a) * r, Math.cos(a) * r, -Math.sin(a), -Math.cos(a));
    for (const p of m.props) {
      if (p.t === 'bench') { if (slump() < 0.42) { const s = slump() < 0.5 ? 0.42 : -0.42; sitt(p, s, 0, 0, 1); if (slump() < 0.35) sitt(p, -s, 0, 0, 1); } }
      else if (p.t === 'parasol') { for (let i = 0; i < 4; i++) if (slump() < 0.55) runtom(p, i * H + 0.5 + p.v, 0.78); }
      else if (p.t === 'cafetable') { for (const a of [0.4, 2.6, 4.6]) if (slump() < 0.5) runtom(p, a, 0.72); }
      else if (p.t === 'picnic') { for (const s of [1, -1]) for (const x of [-0.45, 0.45]) if (slump() < 0.4) sitt(p, x, s * 0.72, 0, -s); }
      else if (p.t === 'longtable') { const w = (p.w ?? 5) / 2; for (const s of [1, -1]) for (let x = 0.6 - w; x < w - 0.3; x += 0.85) if (slump() < 0.22) sitt(p, x, s * 0.86, 0, -s); }
    }
    for (const [x, z] of [[17, 112], [37.6, 109.4], [29.4, 104], [46.5, 112.6], [14.4, 62], [30, 45], [47, 115.4], [9.6, 121], [-172, -109.4], [-163, -104], [62, -189], [208.6, -57], [-207, 92], [-96, 198], [18, 197.6]] as const) for (let q = 0; q < 14; q++) {
      const cx = x + Math.sin(q * 2.4) * q * 0.35, cz = z + Math.cos(q * 2.4) * q * 0.35, b = new Box(cx, cz, 0.95, 0.95, 0); if (!Y.free(b) || S.height(cx, cz) < 0) continue; Y.add(b); const a = slump() * U * 2; for (const s of [0.46, -0.46]) ny(cx + Math.sin(a) * s, S.height(cx, cz), cz + Math.cos(a) * s, Math.atan2(Math.sin(a) * s, Math.cos(a) * s), 'prat'); break;
    }
    for (const [x, z, n] of [[32, 107, 4], [31, 44, 3], [-168, -108, 3], [62, -192, 2], [206, -58, 2], [-210, 90, 2], [-88, 198, 2], [16, 197, 2]] as const) for (let i = 0, q = 0; i < n && q < 40; q++) { const cx = x + Math.sin(q * 2.4) * q * 0.4, cz = z + Math.cos(q * 2.4) * q * 0.4, b = new Box(cx, cz, 0.5, 0.5, 0); if (!Y.free(b) || S.height(cx, cz) < 0) continue; Y.add(b); i++; ny(cx, S.height(cx, cz), cz, slump() * 6, 'runt'); }
  }
}
