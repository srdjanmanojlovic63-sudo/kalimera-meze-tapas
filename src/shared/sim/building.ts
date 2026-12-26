/** Placeringsregler, kollisionsformer och stabilitet för spelarbyggda hus. Körs både på servern och i klientens förhandsvisning. */
import { APO, APO3, DEPLOY, FLOOR_T, GRADES, PAVAGG, PIECES, S, WALL_H, WALL_T, type DepDef, type PieceKind } from '../data/build.ts';
import { boxShape, CollisionWorld, F_GLASS, F_LADDER, F_MOVE, F_NOBUILD, F_SHOT, F_SOLID, rampShape, separated, triShape, type Shape } from '../world/collide.ts';
import { Gang, GANG_MAX, GANG_MIN } from '../world/gang.ts';
import { CITY, groundHeight } from '../world/map.ts';
import type { MapData } from '../world/types.ts';
import { segDist, wrapAngle } from '../math.ts';

export interface Piece { id: number; k: PieceKind; x: number; y: number; z: number; yaw: number; g: number; hp: number; st: number; b: number; /** ramp: fallhöjd, tak: vilka sidor som är stängda (se roofMask) */ h?: number }
export interface Dep { id: number; k: string; x: number; y: number; z: number; yaw: number; hp: number; team: number; own: number; /** öppen/på */ on?: boolean; txt?: string; v?: number; pid?: number; /** tunnellucka: luckan i andra änden */ lk?: number }
export interface Spot { x: number; y: number; z: number; yaw: number; ok: boolean; why?: string; h?: number; pid?: number; /** vad som händer om man ställer den här */ info?: string }
export interface Edge { x: number; z: number; y: number; yaw: number }

/** Hur högt ett sluttande tak stiger över en ruta. */
export const ROOF_H = 2.1;
const TRI = [-1.5, -APO3, 1.5, -APO3, 0, 1.7320508], SQ = [-APO, -APO, APO, -APO, APO, APO, -APO, APO];
/** Bjälklag av alla sorter, och tak av båda sorterna. */
export const isFloor = (k: PieceKind) => k === 'floor' || k === 'floortri' || k === 'lucka';
export const isRoof = (k: PieceKind) => k === 'roof' || k === 'rooftri';
export const isCell = (k: PieceKind) => k === 'fsq' || k === 'ftri' || isFloor(k);
export const isTri = (k: PieceKind) => k === 'ftri' || k === 'floortri' || k === 'rooftri';
export const isWall = (k: PieceKind) => k === 'wall' || k === 'door' || k === 'win' || k === 'half' || k === 'racke' || k === 'garage';
/** Vägg i full höjd: bara de bär bjälklag och tak. */
export const isBar = (k: PieceKind) => isWall(k) && k !== 'half' && k !== 'racke';
/** Hålet i ett bjälklag med stege, i delens egna mått: mitt på djupet z, halva sidan r. Stegen hänger i hålets yttre kant. */
export const HAL = { z: 0.75, r: 0.55 }, STEGE_Z = 1.24;
/** Räckets höjd, och hur djupt ner i hålet en lucka ligger. */
export const RACKE_H = 1.02, LUCKA_NER = 0.08;

/** Kanter runt en cell, normalen pekar utåt: (sin yaw, cos yaw). */
export function edges(p: Pick<Piece, 'k' | 'x' | 'y' | 'z' | 'yaw'>): Edge[] {
  const a = isTri(p.k) ? [Math.PI, Math.PI / 3, -Math.PI / 3] : [0, Math.PI / 2, Math.PI, -Math.PI / 2], d = isTri(p.k) ? APO3 : APO;
  return a.map((o) => { const y = p.yaw + o; return { x: p.x + Math.sin(y) * d, z: p.z + Math.cos(y) * d, y: p.y, yaw: y }; });
}
const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, e = 0.2) => Math.abs(a.x - b.x) < e && Math.abs(a.z - b.z) < e && Math.abs(a.y - b.y) < e;
/** En punkt i delens egna mått, uttryckt i världen. */
export const ut = (p: { x: number; z: number; yaw: number }, lx: number, lz: number): [number, number] => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
/** Rutans hörn i världen, indragna mot mitten med e meter. */
const horn = (k: PieceKind, p: { x: number; z: number; yaw: number }, e: number): number[] => { const q = isTri(k) ? TRI : SQ, f = 1 - e / (isTri(k) ? APO3 : APO), o: number[] = []; for (let i = 0; i < q.length; i += 2) o.push(...ut(p, q[i]! * f, q[i + 1]! * f)); return o; };
/** Ligger två rutor på samma höjd ovanpå varandra? Kant i kant går bra. */
const over = (a: PieceKind, p: { x: number; y: number; z: number; yaw: number }, q: Piece): boolean => { if (Math.abs(p.y - q.y) > 0.5 || Math.abs(p.x - q.x) > 3.3 || Math.abs(p.z - q.z) > 3.3) return false; const A = horn(a, p, 0.15), B = horn(q.k, q, 0.15); return !separated(A, B) && !separated(B, A); };
const cellSpot = (e: Edge, tri: boolean, out: boolean, y: number): Spot => { const n = out ? e.yaw : e.yaw + Math.PI, d = tri ? APO3 : APO; return { x: e.x + Math.sin(n) * d, z: e.z + Math.cos(n) * d, y, yaw: n, ok: true }; };

export function pieceShapes(p: Piece): Shape[] {
  const mt = GRADES[p.g]!.mat, o: Shape[] = [], c = Math.cos(p.yaw), s = Math.sin(p.yaw), H = WALL_T / 2, own = p.id;
  const loc = (lx: number, y0: number, y1: number, hx: number, hz = H, lz = 0, f = F_SOLID) => o.push(boxShape(p.x + lx * c + lz * s, p.z - lx * s + lz * c, p.y + y0, p.y + y1, hx, hz, p.yaw, f, mt, own));
  switch (p.k) {
    case 'fsq': loc(0, -2.6, 0, APO, APO); break;
    case 'floor': loc(0, -FLOOR_T, 0, APO, APO); break;
    case 'ftri': o.push(triShape(p.x, p.z, p.y - 2.6, p.y, TRI, p.yaw, F_SOLID, mt, own)); break;
    case 'floortri': o.push(triShape(p.x, p.z, p.y - FLOOR_T, p.y, TRI, p.yaw, F_SOLID, mt, own)); break;
    case 'lucka': { const a = HAL.z - HAL.r, b = HAL.z + HAL.r, w = (APO - HAL.r) / 2; loc(0, -FLOOR_T, 0, APO, (a + APO) / 2, (a - APO) / 2); loc(0, -FLOOR_T, 0, APO, (APO - b) / 2, (APO + b) / 2); for (const q of [-1, 1]) loc(q * (HAL.r + w), -FLOOR_T, 0, w, HAL.r, HAL.z); loc(0, -WALL_H, 0, 0.26, 0.05, STEGE_Z, F_LADDER); break; }
    case 'wall': loc(0, 0, WALL_H, APO); break;
    case 'half': loc(0, 0, 1.1, APO); break;
    case 'racke': loc(0, 0, RACKE_H, APO, 0.04, 0, F_MOVE); loc(0, RACKE_H - 0.08, RACKE_H, APO, 0.04, 0, F_MOVE | F_SHOT); for (const q of [-1.44, 0, 1.44]) loc(q, 0, RACKE_H, 0.05, 0.05, 0, F_MOVE | F_SHOT); break; /* man ser och skjuter mellan spjälorna */
    case 'door': loc(-1.025, 0, WALL_H, 0.475); loc(1.025, 0, WALL_H, 0.475); loc(0, 2.2, WALL_H, 0.55); break;
    case 'garage': loc(-1.375, 0, WALL_H, 0.125); loc(1.375, 0, WALL_H, 0.125); loc(0, 2.5, WALL_H, 1.25); break;
    case 'win': loc(0, 0, 0.9, APO); loc(0, 2, WALL_H, APO); loc(-1.075, 0.9, 2, 0.425); loc(1.075, 0.9, 2, 0.425); break;
    case 'stairs': o.push(rampShape(p.x - 0.8 * c, p.z + 0.8 * s, p.y, p.y + WALL_H, 0.68, APO, p.yaw, 0.35, F_SOLID, mt, own)); break;
    case 'roof': { const m = p.h ?? 0; o.push(rampShape(p.x, p.z, p.y, p.y + ROOF_H, APO, APO, p.yaw, FLOOR_T, F_SOLID, mt, own)); for (const q of [-1, 1]) if (m & (q < 0 ? 1 : 2)) o.push(rampShape(p.x + q * APO * c, p.z - q * APO * s, p.y, p.y + ROOF_H, H, APO, p.yaw, 0, F_SOLID, mt, own)); if (m & 4) loc(0, 0, ROOF_H, APO, H, APO); break; }
    case 'rooftri': { const m = p.h ?? 0, t = triShape(p.x, p.z, p.y - FLOOR_T, p.y + ROOF_H / 3, TRI, p.yaw, F_SOLID, mt, own); t.slope = (ROOF_H * 2) / 3; t.th = FLOOR_T; o.push(t); for (const q of [-1, 1]) if (m & (q < 0 ? 1 : 2)) { const [x, z] = ut(p, q * 0.75, 0.4330127); o.push(rampShape(x, z, p.y, p.y + ROOF_H, H, APO, p.yaw - (q * Math.PI) / 6, 0, F_SOLID, mt, own)); } break; }
    case 'ramp': o.push(rampShape(p.x, p.z, p.y - (p.h ?? 1), p.y, APO, APO, p.yaw, 0, F_SOLID, mt, own)); break;
  }
  return o;
}
/** Takens sidor i egna mått, från låga till höga änden: vänster, höger. Sedan takfotens mitt och, för fyrkanten, den höga kantens mitt. */
const TAK = { roof: { L: [-APO, -APO, -APO, APO], R: [APO, -APO, APO, APO], fot: -APO, topp: APO }, rooftri: { L: [-APO, -APO3, 0, 1.7320508], R: [APO, -APO3, 0, 1.7320508], fot: -APO3, topp: 0 } } as const;
/** Taket stänger sina egna gavlar, som i RUST. 1 = vänster gavel, 2 = höger gavel, 4 = vägg på höga sidan, 8 = fritt utanför takfoten. */
export function roofMask(p: Piece, all: Iterable<Piece>): number {
  const T = TAK[p.k as 'roof'], sq = p.k === 'roof'; let m = sq ? 15 : 11; const same = (a: [number, number], b: [number, number], e = 0.35) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e;
  const side = (q: Piece, l: readonly number[]): [[number, number], [number, number]] => [ut(q, l[0]!, l[1]!), ut(q, l[2]!, l[3]!)], mid = (a: [[number, number], [number, number]]): [number, number] => [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; const L = side(p, T.L), R = side(p, T.R), lm = mid(L), rm = mid(R), fot = ut(p, 0, T.fot), topp = ut(p, 0, T.topp);
  for (const q of all) {
    if (q.id === p.id || Math.abs(q.y - p.y) > 0.3 || Math.abs(q.x - p.x) > 3.6 || Math.abs(q.z - p.z) > 3.6) continue;
    if (isRoof(q.k)) { const U = TAK[q.k as 'roof']; for (const l of [U.L, U.R]) { const o = side(q, l); if (same(o[0], L[0]) && same(o[1], L[1])) m &= ~1; if (same(o[0], R[0]) && same(o[1], R[1])) m &= ~2; if (same(mid(o), fot)) m &= ~8; } if (sq && q.k === 'roof' && same(ut(q, 0, APO), topp)) m &= ~4; if (same(ut(q, 0, U.fot), fot) || (q.k === 'roof' && same(ut(q, 0, APO), fot))) m &= ~8; }
    else if (isBar(q.k)) { const c: [number, number] = [q.x, q.z]; if (same(c, lm)) m &= ~1; else if (same(c, rm)) m &= ~2; else if (sq && same(c, topp)) m &= ~4; else if (same(c, fot)) m &= ~8; }
    else if (isCell(q.k) && edges(q).some((e) => same([e.x, e.z], fot))) m &= ~8;
  }
  return m;
}
/** Säljluckans disk på utsidan: mitt, halva bredden och djupet, och överkanten räknat från fönsterbrädan. */
export const DISK = { z: 0.26, hw: 0.66, hd: 0.17, y: 0.03 };
/** Den sida av väggen som är ute: den utan tak. Är sidorna lika gäller väggens framsida. */
function utsida(c: BuildCtx, p: Piece): number { const tak = (s: number) => c.col.ceiling(p.x + Math.sin(p.yaw) * s, p.z + Math.cos(p.yaw) * s, 0.1, p.y + 1) < p.y + 9; return tak(1.1) && !tak(-1.1) ? p.yaw + Math.PI : p.yaw; }
/** Så högt över marken får disken sitta för att en kund ska nå (m). */
const LUCKA_MAX = 1.6;
export function depShapes(d: Dep, def: DepDef = DEPLOY[d.k]!): Shape[] {
  if (d.k === 'tunnel') return [boxShape(d.x, d.z, d.y + 0.02, d.y + 1.9, 0.5, 0.5, d.yaw, F_NOBUILD, 'wood', d.id)]; /* stoppar ingen, men inget får byggas ovanpå */ if (!def.solid && def.at !== 'door') return []; if (def.link) return linkShapes(d, def); if (def.use === 'door' && d.on) return [];
  if (d.k === 'saljlucka') { /* jalusin stoppar allt, det öppna gallret bara den som vill in. Disken sticker ut på kundens sida */ const [x, z] = ut(d, 0, DISK.z); return [boxShape(d.x, d.z, d.y, d.y + def.h, def.w / 2, def.dp / 2, d.yaw, d.on ? F_MOVE : F_SOLID, 'metal', d.id), boxShape(x, z, d.y - 0.06, d.y + DISK.y, DISK.hw, DISK.hd, d.yaw, F_MOVE, 'metal', d.id)]; }
  const f = def.mat === 'glass' ? F_MOVE | F_SHOT | F_GLASS : def.at === 'win' ? F_MOVE | (d.k === 'shut' ? F_SHOT | 4 : 0) : F_SOLID; const y0 = def.at === 'ceil' ? d.y - def.h : def.at === 'wall' ? d.y - def.h / 2 : d.y;
  return [boxShape(d.x, d.z, y0, y0 + def.h, def.w / 2, def.dp / 2, d.yaw, f, (def.mat === 'glass' ? 'glass' : def.mat) ?? 'wood', d.id)];
}
/** Så djupt går plank och murar ner i marken, så att det aldrig blir en glipa i en slänt. */
export const DIG = 2.2, /** grindstolpens bredd */ POST = 0.24;
/** En mur är en låda. En grind är två stolpar som alltid står kvar och ett blad som försvinner när den är öppen. */
function linkShapes(d: Dep, def: DepDef): Shape[] {
  const c = Math.cos(d.yaw), n = Math.sin(d.yaw), box = (lx: number, hw: number, y0: number) => boxShape(d.x + lx * c, d.z - lx * n, d.y + y0, d.y + def.h, hw, def.dp / 2, d.yaw, F_SOLID, def.mat ?? 'wood', d.id);
  if (!def.use) return [box(0, def.w / 2, -DIG)]; const o = [box(-(def.w - POST) / 2, POST / 2, -DIG), box((def.w - POST) / 2, POST / 2, -DIG)]; if (!d.on) o.push(box(0, def.w / 2 - POST, -0.4)); return o;
}
/** Murens två ändar. */
export const linkEnds = (d: { k: string; x: number; z: number; yaw: number }): [[number, number], [number, number]] => { const w = DEPLOY[d.k]!.w / 2, c = Math.cos(d.yaw) * w, n = Math.sin(d.yaw) * w; return [[d.x + c, d.z - n], [d.x - c, d.z + n]]; };

/** Var får man bygga? Inte i stan, byarna, på vägar eller vid extraktionsplatser. */
export function zoneOk(m: MapData, x: number, z: number): string | null {
  if (x > CITY.x0 - 10 && x < CITY.x1 + 10 && z > CITY.z0 - 8) return 'Inte inne i stan';
  if (Math.abs(x) > 280 || z < -250 || z > 195) return 'För nära kartans kant';
  for (const v of m.villages) if (Math.hypot(x - v.x, z - v.z) < v.r + 8) return `För nära ${v.name}`;
  for (const e of m.extracts) if (Math.hypot(x - e.x, z - e.z) < 34) return 'För nära en extraktionsplats';
  const h = m.hideout; if (Math.hypot(x - h.x, z - h.z) < 18) return 'För nära gömstället';
  for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i]!, b = r.pts[i + 1]!; if (Math.abs(a.x - x) > 14 && Math.abs(b.x - x) > 14) continue; if (segDist(x, z, a.x, a.z, b.x, b.z).d < r.w / 2 + 2.4) return 'För nära vägen'; }
  return null;
}

export interface BuildCtx { m: MapData; col: CollisionWorld; pieces: Iterable<Piece>; deps: Iterable<Dep> }

const NEAR = 13, HP = Math.PI / 2;
/** Närmaste kvartsvarv åt det håll man tittar, plus de varv man vridit med R. */
const kvart = (face: number, yaw: number, rot: number) => Math.round((face - yaw) / HP) * HP + yaw + Math.round(rot / HP) * HP;
function nearPieces(c: BuildCtx, x: number, y: number, z: number): Piece[] { const o: Piece[] = []; for (const p of c.pieces) if (Math.abs(p.x - x) < NEAR && Math.abs(p.z - z) < NEAR && Math.abs(p.y - y) < NEAR) o.push(p); return o; }
/** Alla socklar där delen kan sitta. dir = spelarens riktning (för trappor). */
function sockets(k: PieceKind, c: BuildCtx, near2: Piece[], face: number, rot: number): Spot[] {
  const P = PIECES[k], out: Spot[] = []; const found = (q: Piece) => q.k === 'fsq' || q.k === 'ftri';
  if (P.sock === 'found') { const tri = k === 'ftri'; for (const p of near2) if (found(p)) for (const e of edges(p)) { if (near2.some((q) => q !== p && found(q) && edges(q).some((f) => near(e, f)))) continue; out.push(cellSpot(e, tri, true, p.y)); } }
  else if (P.sock === 'edge') { for (const p of near2) if (isCell(p.k)) for (const e of edges(p)) { const s: Spot = { x: e.x, y: e.y, z: e.z, yaw: e.yaw, ok: true }; if (near2.some((q) => isWall(q.k) && near(q, s)) || out.some((q) => near(q, s))) continue; out.push(s); } }
  else if (P.sock === 'cell') {
    const tri = isTri(k), taken = (s: Spot) => near2.some((q) => (isFloor(q.k) || isRoof(q.k)) && over(k, s, q)) || out.some((q) => near(q, s, 0.3) && Math.abs(Math.sin((q.yaw - s.yaw) / 2)) < 0.05);
    const push = (s: Spot) => { /* stegen vrids som en trappa: den hänger på bortre sidan av hålet */ if (k === 'lucka') s.yaw = kvart(face, s.yaw, rot); if (!taken(s)) out.push(s); };
    for (const p of near2) {
      if (isBar(p.k)) for (const o of [true, false]) push(cellSpot({ x: p.x, z: p.z, y: 0, yaw: p.yaw }, tri, o, p.y + WALL_H));
      if (isFloor(p.k) && !isRoof(k)) for (const e of edges(p)) push(cellSpot(e, tri, true, p.y));
    }
  } else if (P.sock === 'inner') { for (const p of near2) if (p.k === 'fsq' || p.k === 'floor') { if (near2.some((q) => q.k === 'stairs' && near(q, p, 0.3))) continue; out.push({ x: p.x, y: p.y, z: p.z, yaw: kvart(face, p.yaw, rot), ok: true }); } }
  else for (const p of near2) if (found(p)) for (const e of edges(p)) { if (near2.some((q) => found(q) && q !== p && edges(q).some((f) => near(e, f)))) continue; const s = cellSpot(e, false, true, p.y); s.yaw = e.yaw + Math.PI; const g = c.col.height(e.x + Math.sin(e.yaw) * 3, e.z + Math.cos(e.yaw) * 3); s.h = Math.max(0.25, p.y - g + 0.1); if (s.h > 2.6) { s.ok = false; s.why = 'För brant'; } if (near2.some((q) => q.k === 'ramp' && near(q, s, 0.5))) continue; out.push(s); }
  return out;
}
const checkSpot = (s: Spot, k: PieceKind, c: BuildCtx, near2: Piece[]) => { if (PIECES[k].sock === 'found') checkFound(s, k, c, near2); else blocked(s, k, c); return s; };
/** Sidans höjd som spelaren siktar mot när hen väljer sockel */
const aimY = (k: PieceKind, s: Spot) => (PIECES[k].sock === 'edge' ? (k === 'half' || k === 'racke' ? 0.55 : 1.4) : isRoof(k) ? 1 : k === 'stairs' ? 0.4 : k === 'ramp' ? -(s.h ?? 1) / 2 : 0);

/** Hittar bästa plats för en byggdel givet siktstrålen. Returnerar även ogiltiga lägen (ok=false) så att spökmodellen kan bli röd. */
export function findPieceSpot(k: PieceKind, c: BuildCtx, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, rot: number, reach = 7): Spot | null {
  const near2 = nearPieces(c, ox, oy, oz); const hit = c.col.raycast(ox, oy, oz, dx, dy, dz, reach, F_MOVE); const ht = hit ? hit.t : reach; const hx = ox + dx * ht, hz = oz + dz * ht;
  const cand: { s: Spot; q: number }[] = []; const lim = PIECES[k].sock === 'found' ? 1.9 : 2.3;
  const edge = PIECES[k].sock === 'edge';
  // Tittar man ner på ett golv gäller kanten närmast den punkten, även om blicken passerar en annan kant på vägen dit
  const fl = edge && hit?.shape && hit.ny > 0.7 && near2.some((p) => p.id === hit.shape!.own && isCell(p.k)) ? hit : null;
  for (const s of sockets(k, c, near2, Math.atan2(dx, dz), rot)) { const vx = s.x - ox, vy = s.y + aimY(k, s) - oy, vz = s.z - oz, t = Math.max(0.4, Math.min(ht + 1.6, vx * dx + vy * dy + vz * dz)); if (t > reach + 1) continue; let q = Math.hypot(ox + dx * t - s.x, oy + dy * t - s.y - aimY(k, s), oz + dz * t - s.z) + t * 0.03; if (fl && Math.abs(s.y - fl.y) < 0.45) q = Math.min(q, Math.hypot(fl.x - s.x, fl.z - s.z) * 0.5); if (edge && dy < -0.02) q = Math.min(q, alongEdge(s, ox, oy, oz, dx, dy, dz, ht + 0.8)); /* taket läggs hellre över rummet än utanför väggen */ if (PIECES[k].sock === 'cell' && q < lim && !near2.some((p) => isCell(p.k) && Math.abs(p.x - s.x) < 0.5 && Math.abs(p.z - s.z) < 0.5 && s.y - p.y > 1.5 && s.y - p.y < 4)) q += 0.9; if (q < lim) cand.push({ s, q }); }
  cand.sort((a, b) => a.q - b.q); let bad: Spot | null = null; for (const { s, q } of cand.slice(0, 5)) { checkSpot(s, k, c, near2); if (s.ok) { if (bad && q > cand[0]!.q + 0.6) break; return s; } bad ??= s; }
  if (bad) return bad; if (PIECES[k].sock !== 'found' || !hit || hit.shape) return null;
  return checkSpot(freeSpot(k, c, hx, hz, Math.round((Math.atan2(-dx, -dz) + rot) / (Math.PI / 12)) * (Math.PI / 12)), k, c, near2);
}
/** Hur nära kantens linje blicken träffar i golvhöjd. Så kan man peka ut en kant även när blicken går strax över den. */
function alongEdge(s: Spot, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number {
  const t = (s.y - oy) / dy; if (t < 0.4 || t > max) return 99; const px = ox + dx * t - s.x, pz = oz + dz * t - s.z, cs = Math.cos(s.yaw), sn = Math.sin(s.yaw), dn = Math.abs(px * sn + pz * cs), dt = Math.abs(px * cs - pz * sn); return dt < 1.6 && dn < 0.5 ? dn * 0.6 + dt * 0.12 + 0.02 : 99;
}
/** Fri grund på mark: höjden följer markens högsta hörn. */
export function freeSpot(k: PieceKind, c: BuildCtx, x: number, z: number, yaw: number): Spot { let mx = -1e9; for (const [a, b] of corners(k === 'ftri')) { const cs = Math.cos(yaw), sn = Math.sin(yaw); mx = Math.max(mx, c.col.height(x + a * cs + b * sn, z - a * sn + b * cs)); } return { x, z, y: mx + 0.22, yaw, ok: true }; }
/** Serverns kontroll: finns det föreslagna läget på riktigt? Returnerar det exakta läget. */
export function verifySpot(k: PieceKind, c: BuildCtx, w: { x: number; y: number; z: number; yaw: number }): Spot {
  const near2 = nearPieces(c, w.x, w.y, w.z); let best: Spot | null = null, bd = 0.3;
  for (const s of sockets(k, c, near2, w.yaw, 0)) { const d = Math.hypot(s.x - w.x, s.y - w.y, s.z - w.z) + Math.abs(Math.sin((s.yaw - w.yaw) / 2)) * (k === 'stairs' || k === 'lucka' || isRoof(k) ? 2 : 0); if (d < bd) { bd = d; best = s; } }
  if (best) return checkSpot(best, k, c, near2); if (PIECES[k].sock !== 'found') return { ...w, ok: false, why: 'Måste sitta ihop med något' };
  return checkSpot(freeSpot(k, c, w.x, w.z, w.yaw), k, c, near2);
}
const corners = (tri: boolean): [number, number][] => tri ? [[-1.5, -APO3], [1.5, -APO3], [0, 1.732], [0, 0]] : [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5], [0, 0]];
function checkFound(s: Spot, k: PieceKind, c: BuildCtx, nearby: Piece[]): void {
  const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw); let lo = 1e9, hi = -1e9; for (const [a, b] of corners(k === 'ftri')) { const h = c.col.height(s.x + a * cs + b * sn, s.z - a * sn + b * cs); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  if (lo < 0.05) { s.ok = false; s.why = 'För nära vattnet'; return; } if (hi > s.y - 0.02) { s.ok = false; s.why = 'Marken sticker upp'; return; } if (s.y - lo > 2.3) { s.ok = false; s.why = 'För brant mark'; return; }
  const z = zoneOk(c.m, s.x, s.z); if (z) { s.ok = false; s.why = z; return; }
  const own = new Set(nearby.map((p) => p.id)); const r = k === 'ftri' ? 0.95 : 1.42; const o = c.col.overlapBox(s.x, s.z, s.y - 0.4, s.y + 0.6, r, r, s.yaw, F_MOVE | F_NOBUILD, (q) => !own.has(q.own)); if (o) { s.ok = false; s.why = 'Något är i vägen'; return; }
  if (nearby.some((q) => (q.k === 'fsq' || q.k === 'ftri') && Math.hypot(q.x - s.x, q.z - s.z) < (k === 'ftri' && q.k === 'ftri' ? 1.6 : k === 'ftri' || q.k === 'ftri' ? 2.2 : 2.9))) { s.ok = false; s.why = 'Krockar med en annan grund'; }
}
function blocked(s: Spot, k: PieceKind, c: BuildCtx): void {
  if (!s.ok) return; const pc = new Set<number>(); for (const p of c.pieces) pc.add(p.id); const w = isWall(k); const o = w ? c.col.overlapBox(s.x, s.z, s.y + 0.15, s.y + (k === 'half' || k === 'racke' ? 1 : 2.8), 1.35, 0.06, s.yaw, F_MOVE | F_NOBUILD, (q) => !pc.has(q.own)) : k === 'stairs' ? c.col.overlapBox(s.x, s.z, s.y + 0.3, s.y + 2.4, 1.2, 1.2, s.yaw, F_MOVE | F_NOBUILD, (q) => !pc.has(q.own)) : k === 'ramp' ? c.col.overlapBox(s.x, s.z, s.y - 0.1, s.y + 1.2, 1.3, 1.3, s.yaw, F_MOVE | F_NOBUILD, (q) => !pc.has(q.own)) : c.col.overlapBox(s.x, s.z, s.y - 0.18, s.y + (isRoof(k) ? 1.4 : 0.1), isTri(k) ? 0.8 : 1.3, isTri(k) ? 0.8 : 1.3, s.yaw, F_MOVE, (q) => !pc.has(q.own) && !(q.own >= 1e6));
  if (o) { s.ok = false; s.why = 'Något är i vägen'; return; }
  if (k === 'lucka') { const [x, z] = ut(s, 0, 0.95); if (c.col.overlapBox(x, z, s.y - 2.6, s.y - 0.4, 0.28, 0.3, s.yaw, F_MOVE)) { s.ok = false; s.why = 'Stegen får inte plats under hålet'; } }
}

/** Räknar om stabiliteten i en bas. Returnerar de delar som rasar. */
export function stability(ps: Piece[]): Piece[] {
  for (const p of ps) p.st = p.k === 'fsq' || p.k === 'ftri' ? 1 : 0;
  const cells = ps.filter((p) => isCell(p.k)), walls = ps.filter((p) => isBar(p.k)); const E = new Map(ps.filter((p) => isCell(p.k) || isRoof(p.k)).map((c) => [c, edges(c)] as const));
  const sup = new Map<Piece, { p: Piece; f: number }[]>();
  for (const p of ps) {
    const a: { p: Piece; f: number }[] = [];
    if (isWall(p.k)) { for (const c of cells) if (Math.abs(c.y - p.y) < 0.2 && E.get(c)!.some((e) => near(e, p))) a.push({ p: c, f: 0.9 }); }
    else if (isFloor(p.k)) { for (const e of E.get(p)!) { for (const w of walls) if (near({ x: w.x, y: w.y + WALL_H, z: w.z }, e)) a.push({ p: w, f: 0.9 }); for (const c of cells) if (c !== p && Math.abs(c.y - p.y) < 0.2 && E.get(c)!.some((q) => near(q, e))) a.push({ p: c, f: 0.62 }); } }
    else if (isRoof(p.k)) { for (const e of E.get(p)!) for (const w of walls) if (near({ x: w.x, y: w.y + WALL_H, z: w.z }, e)) a.push({ p: w, f: 0.9 }); }
    else if (p.k === 'stairs') { for (const c of cells) if (near(c, p, 0.3)) a.push({ p: c, f: 0.9 }); }
    else if (p.k === 'ramp') { const e = { x: p.x + Math.sin(p.yaw) * APO, y: p.y, z: p.z + Math.cos(p.yaw) * APO }; for (const c of cells) if (E.get(c)!.some((q) => near(q, e, 0.3))) a.push({ p: c, f: 0.9 }); }
    sup.set(p, a);
  }
  for (let it = 0; it < 24; it++) { let ch = false; for (const p of ps) { if (p.k === 'fsq' || p.k === 'ftri') continue; let b = 0; for (const s of sup.get(p)!) b = Math.max(b, s.p.st * s.f); if (Math.abs(b - p.st) > 1e-3) { p.st = b; ch = true; } } if (!ch) break; }
  return ps.filter((p) => p.st < 0.12);
}

/** Så långt från byggskåpet får plank och murar stå. */
export const YARD = 24;
/** Får en mur stå precis här? Används av servern och av spökmodellen. */
export function checkLink(k: string, c: BuildCtx, x: number, z: number, yaw: number): Spot {
  const def = DEPLOY[k]!, gate = !!def.use, hw = def.w / 2, cs = Math.cos(yaw), sn = Math.sin(yaw), l = [-1, -0.5, 0, 0.5, 1].map((t) => c.col.height(x + cs * hw * t, z - sn * hw * t)), lo = Math.min(...l), /* mätt från högsta punkten, så att muren aldrig blir låg nog att klättra över */ y = Math.max(...l) - 0.03, s: Spot = { x, y, z, yaw, ok: true }; const bad = (w: string) => { s.ok = false; s.why ??= w; };
  const ds = [...c.deps]; if (!ds.some((d) => d.k === 'cupboard' && Math.hypot(d.x - x, d.z - z) < YARD)) bad(ds.some((d) => d.k === 'cupboard') ? 'För långt från byggskåpet' : 'Ställ ut ett byggskåp först'); if (lo < 0.05) bad('För nära vattnet'); if (y - lo > (gate ? 0.5 : 1.9)) bad(gate ? 'En grind behöver plan mark' : 'För brant mark'); const zo = zoneOk(c.m, x, z); if (zo) bad(zo);
  const walls = new Set<number>(), me = linkEnds({ k, x, z, yaw }); for (const d of ds) { const e = DEPLOY[d.k]; if (!e?.link) continue; walls.add(d.id); const r = Math.hypot(d.x - x, d.z - z); if (r > (def.w + e.w) / 2 + 0.2) continue; if (r < 1.3 && Math.abs(Math.sin(d.yaw - yaw)) < 0.5) bad('Där står redan en mur'); /* inget får stå tvärs genom en grindöppning */ if ((gate || e.use) && crossing(me, linkEnds(d), gate, !!e.use)) bad('Muren hamnar i grindens öppning'); }
  if (c.col.overlapBox(x, z, y + 0.35, y + def.h - 0.3, hw - 0.1, def.dp / 2, yaw, F_MOVE | F_NOBUILD, (q) => !walls.has(q.own))) bad('Något är i vägen'); return s;
}
/** Korsar två murar varandra mitt i? ga/gb = den delen är en grind. */
function crossing(a: [number, number][], b: [number, number][], ga: boolean, gb: boolean): boolean {
  const [[ax, az], [bx, bz]] = a as [[number, number], [number, number]], [[cx, cz], [dx, dz]] = b as [[number, number], [number, number]]; const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, D = rx * sz - rz * sx; if (Math.abs(D) < 1e-3) return false; const t = ((cx - ax) * sz - (cz - az) * sx) / D, u = ((cx - ax) * rz - (cz - az) * rx) / D; const inn = (q: number, m: number) => q > m && q < 1 - m; return inn(t, ga ? 0.07 : -0.01) && inn(u, gb ? 0.07 : -0.01);
}
/** Vridknappen ger 15 grader i taget. Sådant som sitter fast vänds i stället fram och tillbaka. */
const odd = (rot: number) => Math.round(rot / (Math.PI / 12)) % 2 !== 0;
/** Var hamnar muren man siktar ut? Nära änden på en annan mur hakar den i, i steg om 15 grader. */
function linkSpot(k: string, c: BuildCtx, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, rot: number, reach: number): Spot | null {
  const hit = c.col.raycast(ox, oy, oz, dx, dy, dz, reach, F_MOVE); if (!hit) return null; const hw = DEPLOY[k]!.w / 2, ds: Dep[] = []; for (const d of c.deps) if (DEPLOY[d.k]?.link && Math.hypot(d.x - hit.x, d.z - hit.z) < 9) ds.push(d);
  let bd = 2.7, best: { e: [number, number]; s: number; d: Dep } | null = null; for (const d of ds) linkEnds(d).forEach((e, i) => { const l = Math.hypot(hit.x - e[0], hit.z - e[1]); if (l < bd && !ds.some((q) => q !== d && linkEnds(q).some((p) => Math.hypot(p[0] - e[0], p[1] - e[1]) < 0.35))) { bd = l; best = { e, s: i ? -1 : 1, d }; } });
  const B = best as { e: [number, number]; s: number; d: Dep } | null; if (!B) return hit.shape && hit.shape.own > 0 && ds.some((d) => d.id === hit.shape!.own) ? null : checkLink(k, c, hit.x, hit.z, /* framsidan utåt, bort från den som bygger */ snapYaw(Math.atan2(dx, dz) + rot, null));
  const ux = (hit.x - B.e[0]) * B.s, uz = (hit.z - B.e[1]) * B.s, st = Math.PI / 12; let t = Math.round(wrapAngle(Math.atan2(-uz, ux) - B.d.yaw) / st) * st; if (Math.hypot(ux, uz) < 0.25 || Math.abs(t) > 2.2) t = 0; const yaw = B.d.yaw + t; return checkLink(k, c, B.e[0] + Math.cos(yaw) * hw * B.s, B.e[1] - Math.sin(yaw) * hw * B.s, yaw + (odd(rot) ? Math.PI : 0));
}
// ---------- Tunnlar ----------
/** Närmaste ensamma tunnellucka: den som en ny lucka blir hopkopplad med. */
export function gangPar(c: Pick<BuildCtx, 'deps'>, x: number, z: number, skip = 0): { d: Dep; l: number } | null { let b: Dep | null = null, bl = 90; for (const d of c.deps) { if (d.k !== 'tunnel' || d.lk || d.id === skip) continue; const l = Math.hypot(d.x - x, d.z - z); if (l < bl) { bl = l; b = d; } } return b && { d: b, l: bl }; }
type P3 = { x: number; y: number; z: number };
/** Går det att gräva mellan två luckor? Svarar med hindret, annars null. */
export function gangNej(c: BuildCtx, a: P3, b: P3): string | null {
  const l = Math.hypot(a.x - b.x, a.z - b.z); if (l < GANG_MIN) return `Minst ${GANG_MIN} meter från den första luckan`; if (l > GANG_MAX) return `${Math.round(l)} meter till den första luckan. Högst ${GANG_MAX}.`;
  const g = new Gang(0, [a.x, a.y, a.z], [b.x, b.y, b.z], (x, z) => c.col.height(x, z)); for (let s = 0; s <= g.L; s += 1.5) if (c.col.height(g.px(s, 0), g.pz(s, 0)) < 0.05) return 'Det går inte att gräva under vatten'; if (Math.max(a.y - g.golv(0), b.y - g.golv(g.L)) > 8.5) return 'För stor höjdskillnad';
  const m = new Map<number, Dep>(); for (const d of c.deps) if (d.k === 'tunnel' && d.lk) m.set(d.id, d); for (const d of m.values()) { const e = m.get(d.lk!); if (e && d.id < e.id && strecken(a, b, d, e) < 2.6) return 'Krockar med en annan tunnel'; } return null;
}
/** Kortaste avståndet mellan två sträckor sedda uppifrån. */
function strecken(a: P3, b: P3, p: P3, q: P3): number {
  const si = (u: P3, v: P3, w: P3) => Math.sign((v.x - u.x) * (w.z - u.z) - (v.z - u.z) * (w.x - u.x)); if (si(a, b, p) !== si(a, b, q) && si(p, q, a) !== si(p, q, b)) return 0;
  const d = (o: P3, u: P3, v: P3) => segDist(o.x, o.z, u.x, u.z, v.x, v.z).d; return Math.min(d(a, p, q), d(b, p, q), d(p, a, b), d(q, a, b));
}

/** Möbler vänder sig alltid rakt mot rummet. Vridknappen vrider vidare därifrån. */
function rakYaw(y: number, s: Shape | null, tri: boolean): number { const b = s ? Math.atan2(s.s, s.c) : 0, H = tri ? Math.PI / 3 : Math.PI / 2; return b + Math.round(wrapAngle(y - b) / H) * H; }
type Kant = ReturnType<typeof edges>;
/** De av cellens kanter som har en vägg, eller där det går att bygga en. */
function kanter(c: BuildCtx, p: Piece): Kant { const alla = [...c.pieces]; return edges(p).filter((e) => alla.some((q) => isWall(q.k) && near(q, e, 0.4)) || !alla.some((q) => q !== p && isCell(q.k) && Math.abs(q.y - p.y) < 0.3 && Math.hypot(q.x - p.x, q.z - p.z) < 3.3 && edges(q).some((f) => near(f, e, 0.3)))); }
/** Håller möbler innanför väggarnas insida, så att det alltid går att bygga en vägg på kanten efteråt. */
function innanfor(K: Kant, s: Spot, p: Piece, w: number, dp: number): void {
  const D = (isTri(p.k) ? APO3 : APO) - WALL_T / 2 - 0.015, cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  for (let i = 0; i < 2; i++) for (const e of K) { const nx = Math.sin(e.yaw), nz = Math.cos(e.yaw), t = (s.x - p.x) * nx + (s.z - p.z) * nz + (Math.abs(nx * cs - nz * sn) * w + Math.abs(nx * sn + nz * cs) * dp) / 2 - D; if (t > 0) { s.x -= nx * t; s.z -= nz * t; } }
}
/** Steg åt sidan för en möbel som krockar med en annan, närmast först. */
const GLID: [number, number][] = []; for (let u = -15; u <= 15; u++) for (let v = -4; v <= 4; v++) GLID.push([u * 0.06, v * 0.12]); GLID.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
/** Placering av föremål: golv, vägg, tak, dörrkarm eller mark. */
export function findDepSpot(k: string, c: BuildCtx, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, rot: number, reach = 5, /** exakt vridning (servern kontrollerar spelarens val) */ want?: number): Spot | null {
  const def = DEPLOY[k]; if (!def) return null; if (def.link) return linkSpot(k, c, ox, oy, oz, dx, dy, dz, rot, reach); const face = Math.atan2(-dx, -dz); // vänd mot spelaren
  if (def.at === 'lucka') {
    let best: Spot | null = null, bs = 1.3; for (const p of c.pieces) { if (p.k !== 'lucka' || Math.hypot(p.x - ox, p.z - oz) > reach + 1) continue; const [hx, hz] = ut(p, 0, HAL.z), vx = hx - ox, vy = p.y - oy, vz = hz - oz, t = Math.max(0.3, vx * dx + vy * dy + vz * dz), q = Math.hypot(ox + dx * t - hx, oy + dy * t - p.y, oz + dz * t - hz); if (q >= bs) continue; let taken = false; for (const d of c.deps) if (d.pid === p.id) { taken = true; break; } bs = q; best = { x: hx, y: p.y - LUCKA_NER, z: hz, yaw: p.yaw, ok: !taken, why: taken ? 'Hålet har redan en lucka' : undefined, pid: p.id }; } return best;
  }
  if (def.at === 'door' || def.at === 'garage' || def.at === 'win') {
    const pk = def.at; let best: Spot | null = null, bs = 1.6; for (const p of c.pieces) { if (p.k !== pk || Math.hypot(p.x - ox, p.z - oz) > reach + 1) continue; const cy = p.y + (pk === 'win' ? 1.45 : 1.1); const vx = p.x - ox, vy = cy - oy, vz = p.z - oz, t = Math.max(0.3, vx * dx + vy * dy + vz * dz); const q = Math.hypot(ox + dx * t - p.x, oy + dy * t - cy, oz + dz * t - p.z); if (q >= bs) continue; let taken = false; for (const d of c.deps) if (d.pid === p.id && DEPLOY[d.k]?.at !== 'karm') { taken = true; break; } const flip = (want !== undefined ? Math.cos(want - p.yaw) < 0 : Math.sin(p.yaw) * -dx + Math.cos(p.yaw) * -dz < 0 !== odd(rot)) ? Math.PI : 0; bs = q; best = { x: p.x, y: p.y + (pk === 'win' ? 0.9 : 0), z: p.z, yaw: p.yaw + flip, ok: !taken, why: taken ? 'Öppningen är redan fylld' : undefined, pid: p.id }; if (k === 'saljlucka') { best.yaw = utsida(c, p); const [x, z] = ut(best, 0, 1); if (best.ok && best.y - c.col.ground(x, z, 0.2, best.y + 0.3).y > LUCKA_MAX) { best.ok = false; best.why = 'För högt upp. Kunderna når inte luckan'; } } } return best;
  }
  if (def.at === 'karm') { /* på väggen ovanför en dörr eller garageport, på den sida där man står */
    let best: Spot | null = null, bs = 1.5; for (const p of c.pieces) { if ((p.k !== 'door' && p.k !== 'garage') || Math.hypot(p.x - ox, p.z - oz) > reach + 1) continue; const cy = p.y + (p.k === 'door' ? 2.31 : 2.62), vx = p.x - ox, vy = cy - oy, vz = p.z - oz, t = Math.max(0.3, vx * dx + vy * dy + vz * dz), q = Math.min(Math.hypot(ox + dx * t - p.x, oy + dy * t - cy, oz + dz * t - p.z), /* det räcker att titta på dörren */ Math.hypot(ox + dx * t - p.x, (oy + dy * t - p.y - 1.1) * 0.7, oz + dz * t - p.z) + 0.3); if (q >= bs) continue; let taken = false; for (const d of c.deps) if (d.pid === p.id && d.k === k) { taken = true; break; } const yaw = p.yaw + ((ox - p.x) * Math.sin(p.yaw) + (oz - p.z) * Math.cos(p.yaw) < 0 ? Math.PI : 0), n = WALL_T / 2 + def.dp / 2; bs = q; best = { x: p.x + Math.sin(yaw) * n, y: cy, z: p.z + Math.cos(yaw) * n, yaw, ok: !taken, why: taken ? 'Här sitter redan en dörröppnare' : undefined, pid: p.id }; } return best;
  }
  let hit = c.col.raycast(ox, oy, oz, dx, dy, dz, reach, F_MOVE), mot: number | null = null; if (!hit) return null; const eget = (h: typeof hit): boolean => !!h?.shape && h.shape.own > 0 && h.shape.own < 1e6;
  if (def.at === 'floor' && Math.abs(hit.ny) < 0.3 && !PAVAGG.has(k) && eget(hit)) { /* pekar man på väggen ställs saken på golvet nedanför, med ryggen mot väggen */ const n = c.col.raycast(hit.x + hit.nx * 0.12, hit.y, hit.z + hit.nz * 0.12, 0, -1, 0, 3.2, F_MOVE); if (n && n.ny > 0.7 && eget(n)) { mot = Math.atan2(hit.nx, hit.nz); hit = n; } }
  const s: Spot = { x: hit.x, y: hit.y, z: hit.z, yaw: face + rot, ok: true }; const bad = (w: string) => { s.ok = false; s.why ??= w; };
  const indoor = eget(hit); let cell: Piece | null = null; if (indoor) for (const p of c.pieces) if (p.id === hit.shape!.own && isCell(p.k)) { cell = p; break; } if (indoor) for (const d of c.deps) if (d.id === hit.shape!.own && DEPLOY[d.k]?.at === 'lucka') { bad('Inte på en lucka'); break; }
  if (def.at === 'wall') { if (Math.abs(hit.ny) > 0.3) bad('Måste sitta på en vägg'); s.yaw = Math.atan2(hit.nx, hit.nz); s.x += hit.nx * (def.dp / 2 + 0.01); s.z += hit.nz * (def.dp / 2 + 0.01); }
  else if (def.at === 'ceil') { if (hit.ny > -0.5) bad('Måste hänga i ett tak'); s.y -= 0.01; s.yaw = Math.round((face + rot) / (Math.PI / 4)) * (Math.PI / 4); }
  else {
    if (hit.ny < 0.7) { if (PAVAGG.has(k) && hit.ny > -0.3) { s.yaw = Math.atan2(hit.nx, hit.nz); s.x += hit.nx * (def.dp / 2 + 0.01); s.z += hit.nz * (def.dp / 2 + 0.01); s.y -= def.h / 2; } else bad('Måste stå på plan yta'); }
    s.yaw = hit.ny < 0.7 ? s.yaw : cell && def.at === 'floor' ? rakYaw(mot ?? face, hit.shape, isTri(cell.k)) + rot : snapYaw(face + rot, hit.shape);
    if (def.at === 'floor' && !indoor && hit.shape) bad('Bygg en grund först'); if (def.at === 'ground' && hit.shape) bad('Måste grävas ner i mark');
  }
  if (k === 'vapen' && s.ok) { /* hela tavlan ska ha vägg bakom sig */ const c1 = Math.cos(s.yaw), n1 = Math.sin(s.yaw); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { const x = s.x + u * (def.w / 2 - 0.05) * c1 + n1 * 0.1, z = s.z - u * (def.w / 2 - 0.05) * n1 + c1 * 0.1; if (!c.col.raycast(x, s.y + v * (def.h / 2 - 0.05), z, -n1, 0, -c1, 0.4, F_MOVE)) { bad('Får inte plats på väggen'); break; } } }
  const tun = k === 'tunnel'; if (tun) { let g = !hit.shape; if (indoor) for (const p of c.pieces) if (p.id === hit.shape!.own && (p.k === 'fsq' || p.k === 'ftri')) g = true; if (!g) bad('Måste ligga på marken eller på en grund'); else if (!hit.shape) { if (hit.ny < 0.88) bad('För brant mark'); for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) s.y = Math.max(s.y, c.col.height(s.x + u * 0.45, s.z + v * 0.45) - 0.03); } }
  if (want !== undefined && (def.at === 'ceil' || (def.at !== 'wall' && hit.ny >= 0.7))) s.yaw = want; const pa = cell && def.at === 'floor' && hit.ny >= 0.7 && !tun ? cell : null, K = pa && kanter(c, pa); if (pa && K) innanfor(K, s, pa, def.w, def.dp);
  if (!indoor) { const z = zoneOk(c.m, s.x, s.z); if (z && !def.cop) bad(z); if (def.at === 'floor' && !hit.shape && !['box1', 'bedroll', 'wb1', 'planter', 'cupboard', 'dryer'].includes(k)) bad('Bygg en grund först'); }
  const y0 = def.at === 'ceil' ? s.y - def.h : def.at === 'wall' ? s.y - def.h / 2 : s.y; const trangt = (q: Spot) => !!c.col.overlapBox(q.x, q.z, y0 + 0.06, y0 + (tun ? 1.85 : Math.max(0.12, def.h - 0.05)), def.w / 2 - 0.04, Math.max(0.02, def.dp / 2 - 0.04), q.yaw, /* mattan får gömma en lucka */ k === 'rug' ? F_MOVE : F_MOVE | F_NOBUILD);
  if (def.at !== 'wall' && trangt(s)) { /* är något i vägen glider möbeln åt sidan till närmaste lediga plats, och vänder sig om den måste */
    let fri: Spot | null = null; if (s.ok && pa && K && want === undefined) for (const t of [0, isTri(pa.k) ? Math.PI / 3 : Math.PI / 2]) { for (const [u, v] of GLID) { const [x, z] = ut({ x: hit.x, z: hit.z, yaw: s.yaw + t }, u, v), q: Spot = { ...s, x, z, yaw: s.yaw + t }; innanfor(K, q, pa, def.w, def.dp); if (!trangt(q)) { fri = q; break; } } if (fri) break; } if (fri) Object.assign(s, fri); else bad('Något är i vägen');
  }
  if (def.solid) for (const d of c.deps) { const e = DEPLOY[d.k]!; if (e.solid || Math.abs(d.y - s.y) > 0.3 || e.at !== def.at) continue; void e; }
  if (k === 'tap' && !c.m.poles.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 16)) bad('Ingen elstolpe inom 16 meter');
  if (tun && s.ok) { const q = gangPar(c, s.x, s.z), n = q && gangNej(c, q.d, s); if (n) bad(n); else s.info = q ? `Kopplas ihop med luckan ${Math.round(q.l)} meter bort` : `Första luckan. Sätt nästa ${GANG_MIN} till ${GANG_MAX} meter bort.`; }
  if (def.dp > 0.5 && def.at === 'floor' && k === 'cupboard') { /* skåpets regler kontrolleras av servern */ }
  return s;
}
/** Vapenväggens sex krokar i världen: två spalter och tre rader. */
export const krok = (d: { x: number; y: number; z: number; yaw: number }, i: number): [number, number, number] => { const [x, z] = ut(d, i % 2 ? 0.51 : -0.51, 0.06); return [x, d.y + 0.4 - (i >> 1) * 0.36, z]; };
function snapYaw(y: number, s: Shape | null): number { const b = s ? Math.atan2(s.s, s.c) : 0; return b + Math.round((y - b) / (Math.PI / 12)) * (Math.PI / 12); }
export { groundHeight, S };
