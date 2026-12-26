/** Vägarna uppe på stadens tak: brandstegar, trappor på gårdarna, bryggor mellan husen och linor över gatorna.
 *  Allt räknas fram ur takens egna mått. Resultatet är vanlig rekvisita (som syns och går att gå på) och en karta över förbindelserna som bottarna och kartbilden använder. */
import { takHojd, takLokal, takPa, takPaLokal, type Fritt, type Tak } from './tak.ts';
import { avsatser, LIN_AV, LIN_FOT, LIN_PA, linY, TRAPP_L, type Lina } from './takmatt.ts';
import type { MapData, Prop } from './types.ts';

const U = Math.PI;
type Sida = 'N' | 'E' | 'S' | 'W';
/** Hållet utåt från väggen. */
const UT: Record<Sida, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
/** Stegen sitter så här långt utanför väggen. */
export const STEG_UT = 0.18;

/** En väg mellan två tak, eller mellan marken (−1) och ett tak. a och b är platserna där man står före och efter. */
export interface Vag { k: 'stege' | 'trappa' | 'bro' | 'lina'; fran: number; till: number; a: [number, number, number]; b: [number, number, number]; /** det som hör till: rekvisitans plats i listan eller linans nummer */ i: number; /** för trappor: punkterna man går mellan */ via?: [number, number, number][] }
export interface TakVag { tak: Tak[]; vagar: Vag[]; linor: Lina[]; /** platserna som ska vara fria, per tak */ fritt: Fritt[][] }

export function takvag(m: MapData, laggTill: (p: Omit<Prop, 'id' | 's' | 'v'> & Partial<Prop>) => number): TakVag {
  const tak: Tak[] = [...m.buildings.map(takPa), ...m.shells.map(takPaLokal).filter((t): t is Tak => !!t)], fritt: Fritt[][] = tak.map(() => []), vagar: Vag[] = [], linor: Lina[] = [];
  const pa = (x: number, z: number): number => tak.findIndex((t) => takHojd(t, x, z) > -1e8), hojd = (x: number, z: number): number => { const i = pa(x, z); return i < 0 ? 0 : takHojd(tak[i]!, x, z); };
  const fri = (i: number, x: number, z: number, r: number, b: number) => { if (i >= 0) fritt[i]!.push({ x, z, r, b }); };

  /** Stege på husets vägg. langs = plats längs väggen på kartan (x för N och S, z för E och W). fot = taket den står på, annars marken. */
  const stege = (hx: number, hz: number, s: Sida, langs: number, o: { y0?: number; korg?: number; /** en plats på taket som avsatsen under stegen hör till */ fr?: [number, number] } = {}) => {
    const i = pa(hx, hz), t = tak[i]!, [nx, nz] = UT[s], B = t.b ?? t.s!, w = B.w / 2, d = B.d / 2, vrid = t.s ? Math.abs(Math.sin(t.s.yaw)) > 0.7 : false, hw = vrid ? d : w, hd = vrid ? w : d, vx = nx ? B.x + nx * hw : langs, vz = nz ? B.z + nz * hd : langs;
    const mans = t.k === 'mansard', topp = mans ? t.y1 + 0.02 : takHojd(t, vx - nx * 0.36, vz - nz * 0.36), y0 = o.y0 ?? 0.14, x = vx + nx * STEG_UT, z = vz + nz * STEG_UT, yaw = Math.atan2(-nx, -nz);
    const n = laggTill({ t: 'brandstege', x, y: y0, z, r: yaw, h: topp - y0, w: o.korg ?? (topp - y0 > 5 ? 1 : 0) }); fri(i, vx, vz, 1.35, 0.52); fri(i, vx - nx * 2.4, vz - nz * 2.4, 1.1, 0);
    /* en stege till ligger på taket och visar vägen upp mot nocken */ if ((t.k === 'sadel' || t.k === 'valm') && Math.abs(takLokal(t, vx, vz)[1]) > t.hd - 0.2 && !t.s) { const d = t.hd - 1.15, q = 0.75; laggTill({ t: 'takstege', x: vx - nx * q, y: takHojd(t, vx - nx * q, vz - nz * q), z: vz - nz * q, r: yaw, d, h: d * t.lut }); for (let e = 1; e < t.hd; e += 0.9) fri(i, vx - nx * e, vz - nz * e, 0.35, 0); }
    /* mansardtakets branta sida får en liten avsats att kliva av på */ if (mans) { bro(vx + nx * 0.06, vz + nz * 0.06, vx - nx * 1.3, vz - nz * 1.3, 1.3, 'galler', 3, t.y1 + 0.02, t.y1 + 0.02, false); }
    const f = 0.75, a: [number, number, number] = [x + nx * f, y0, z + nz * f], fr = o.fr ? pa(...o.fr) : y0 > 1 ? pa(a[0], a[2]) : -1; vagar.push({ k: 'stege', fran: fr, till: i, a, b: [vx - nx * 0.45, topp, vz - nz * 0.45], i: n }); fri(fr, a[0], a[2], 1.1, 0.6);
  };
  /** Brygga från a till b. racke: 1 vänster, 2 höger, 4 början, 8 slutet. */
  function bro(ax: number, az: number, bx: number, bz: number, w: number, slag: 'galler' | 'plank' | 'fackverk' | 'trosk', racke: number, ya?: number, yb?: number, vag = true): void {
    const L = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2), r = Math.atan2(bx - ax, bz - az), A = ya ?? hojd(ax, az) + 0.05, B = yb ?? hojd(bx, bz) + 0.05, i = pa(ax, az), j = pa(bx, bz);
    const n = laggTill({ t: 'takbro', x: (ax + bx) / 2, y: A, z: (az + bz) / 2, r, w, d: L, h: B - A, c: racke, txt: slag }); if (vag && i >= 0 && j >= 0 && i !== j) vagar.push({ k: 'bro', fran: i, till: j, a: [ax, A, az], b: [bx, B, bz], i: n });
    for (let q = 0; q <= L + 0.01; q += Math.max(0.3, L / Math.ceil(L / 0.7))) { const x = ax + ((bx - ax) * q) / L, z = az + ((bz - az) * q) / L, y = A + ((B - A) * q) / L; for (const k of [i, j]) if (k >= 0) { const h = takHojd(tak[k]!, x, z); if (h > -1e8 && y - h < 1.9) fri(k, x, z, w / 2 + 0.3, y - h < 0.9 ? w / 2 + 0.12 : 0); } }
  }
  /** Trappa i flera våningar mot en vägg på en gård. langs = trappans mitt, hall = 1 om loppen stiger åt höger sett utifrån, −1 åt vänster. */
  const trappa = (hx: number, hz: number, s: Sida, langs: number, hall: 1 | -1, topp: number) => {
    const i = pa(hx, hz), b = tak[i]!.b!, [nx, nz] = UT[s], vx = nx ? b.x + (nx * b.w) / 2 : langs, vz = nz ? b.z + (nz * b.d) / 2 : langs, r = Math.atan2(nx, nz), c = Math.cos(r), q = Math.sin(r), till = (lx: number, lz: number): [number, number] => [vx + lx * c + lz * q, vz - lx * q + lz * c];
    const n = laggTill({ t: 'brandtrappa', x: vx, y: 0.14, z: vz, r, h: topp - 0.14, c: hall }), e = TRAPP_L / 2 - 0.55, via: [number, number, number][] = [], p = (lx: number, y: number, lz: number) => { const [x, z] = till(lx, lz); via.push([x, y, z]); };
    p(-hall * (e + 0.75), 0.14, 1.45); let y0 = 0.14; for (const y of avsatser(topp - 0.14)) { p(-hall * e, y0, 1.45); p(hall * e, y + 0.14, 1.45); p(hall * e, y + 0.14, 0.5); p(-hall * e, y + 0.14, 0.5); y0 = y + 0.14; }
    const [ix, iz] = till(-hall * e, -0.5), [gx, gz] = till(-hall * e, 0); fri(i, gx, gz, 1.4, 0.55); vagar.push({ k: 'trappa', fran: -1, till: i, a: via[0]!, b: [ix, takHojd(tak[i]!, ix, iz), iz], i: n, via });
  };
  /** Lina från tak till tak, eller ner till marken. Fästena är stolpar med en liten avsats. */
  const lina = (ax: number, az: number, bx: number, bz: number, o: { yb?: number; h?: number } = {}) => {
    const i = pa(ax, az), j = pa(bx, bz), A = hojd(ax, az), B = o.yb ?? hojd(bx, bz), h = o.h ?? 2.95, L = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2), ux = (bx - ax) / L, uz = (bz - az) / L, r = Math.atan2(ux, uz), id = linor.length + 1; laggTill({ t: 'linmast', x: ax, y: A, z: az, r, h, c: 1 }); laggTill({ t: 'linmast', x: bx, y: B, z: bz, r: r + U, h: 2.55, c: 0 });
    linor.push({ id, ax, ay: A + h - 0.2, az, bx, by: B + 2.35, bz, L, ux, uz, hang: L * 0.022 }); for (const [k, x, z] of [[i, ax, az], [j, bx, bz]] as const) for (const q of [-0.9, 0, 0.9]) fri(k, x + ux * q, z + uz * q, 1, 0.8);
    /* krönet öppnas där den som åker passerar det */ for (let q = 0; q < L; q += 0.4) { const x = ax + ux * q, z = az + uz * q, y = linY(linor[id - 1]!, q) - LIN_FOT; for (const k of [i, j]) if (k >= 0) { const h = takHojd(tak[k]!, x, z); if (h > -1e8 && y - h < 1.3) fri(k, x, z, 0.9, y - h < 0.75 ? 0.6 : 0); } }
    vagar.push({ k: 'lina', fran: i, till: j, a: [ax + ux * LIN_PA, hojd(ax + ux * LIN_PA, az + uz * LIN_PA), az + uz * LIN_PA], b: [bx - ux * LIN_AV, hojd(bx - ux * LIN_AV, bz - uz * LIN_AV), bz - uz * LIN_AV], i: id });
  };

  // --- Kvarteret i nordväst: från gårdens trappa runt till det höga gula huset
  trappa(-48.9, 44.8, 'E', 47, 1, 13.59); stege(-15.1, 51.8, 'W', 58.39); stege(-15.8, 27.1, 'W', 31.9);
  bro(-47.2, 33.6, -47.2, 32, 1.2, 'trosk', 0); bro(-27, 27.1, -21.1, 27.1, 0.95, 'galler', 3); bro(-19.4, 27.3, -19.4, 38.2, 0.95, 'galler', 3);
  // --- Kvarteret med gränden: Livs och krogen i väster, Närlivs till Apoteket i öster
  trappa(-48.9, 92.3, 'E', 86, -1, 13.59); stege(-15.6, 98.1, 'S', -15.6); bro(-47.07, 102.3, -47.07, 105.98, 1.2, 'galler', 3, 13.62, 13.62); stege(-48.9, 116.2, 'N', -47.07, { y0: 13.62, fr: [-47.07, 102.3] });
  bro(-15.6, 91.8, -15.6, 97.3, 0.95, 'galler', 3); bro(-19.7, 101.8, -19.7, 106.8, 0.7, 'plank', 0); stege(-15.6, 121.1, 'N', -15.6, { y0: 13.95 });
  // --- Banken och grannarna vid torget
  stege(14.6, 88, 'E', 91.2); stege(49.2, 88, 'N', 47.47); bro(19, 88.3, 24.5, 88.3, 0.95, 'galler', 3); bro(41.8, 88, 43.98, 88, 1.2, 'galler', 3, 12.5, 12.5); stege(49.2, 88, 'W', 88, { y0: 12.5, fr: [41.8, 88] });
  // --- Hotellet, guldaffären och bion
  stege(78.8, 117.5, 'N', 84.57); stege(78.8, 117.5, 'E', 119); bro(72.45, 109.5, 72.45, 107.12, 1.2, 'galler', 3, 9.68, 9.68); stege(75.3, 101.6, 'S', 72.45, { y0: 9.68, fr: [72.45, 109.5] }); bro(71.25, 97.7, 71.25, 95.22, 1, 'galler', 3, 16.05, 16.05); stege(77.6, 88.4, 'S', 71.25, { y0: 16.05 });
  // --- Klubben och tegelhusen
  trappa(-47, 150.6, 'E', 145.6, -1, 10.38); stege(-19.6, 158, 'S', -26.74); bro(-25, 148.2, -25, 150.7, 1.2, 'trosk', 0); bro(-25, 163.9, -25, 170, 0.95, 'galler', 3); bro(-40.5, 150.65, -28.9, 150.65, 1.1, 'fackverk', 3); bro(-42.62, 158.7, -42.62, 163.48, 1.2, 'galler', 3, undefined, 12.5); stege(-47, 174.4, 'N', -42.62, { y0: 12.5, fr: [-42.62, 158.7] });
  // --- Lagret, polishuset och macken
  stege(32, 157, 'N', 40.5); stege(-102.9, 100, 'W', 103.6); stege(-93.75, 60.4, 'N', -98);
  // --- Linorna: norrifrån mot hamnen, från hotellet ut över torget och tillbaka mot nordväst
  lina(-15.1, 64.6, -15.6, 84.2); lina(-48.9, 107.6, -48.9, 54.6); lina(-15.6, 124.4, -15.6, 144.6); lina(73, 93.9, 44.5, 152.4, { h: 3.35 }); lina(70.7, 85.6, 51.6, 86.6); lina(-11, 158, 18.6, 157.6);
  return { tak, vagar, linor, fritt };
}

const TAKNAMN: Record<string, string> = { narlivs: 'taket ovanför Närlivs', bank: 'bankens tak', guld: 'guldbutikens tak', klubb: 'klubbens tak', lager: 'lagrets tak', mack: 'mackens tak' };
/** Vad ett tak kallas i texter: "hotellets tak", "taket ovanför Närlivs" … −1 = marken. */
export function takNamn(m: MapData, i: number): string { const t = m.tak.tak[i]; if (!t) return 'marken'; const k = t.s?.key ?? m.shells.find((s) => Math.abs(s.x - t.x) < 1 && Math.abs(s.z - t.z) < 1)?.key ?? ''; return TAKNAMN[k] ?? (t.b?.id === 279 ? 'hotellets tak' : t.b?.id === 291 ? 'biografens tak' : t.b?.id === 166 ? 'polishusets tak' : 'grannhusets tak'); }
