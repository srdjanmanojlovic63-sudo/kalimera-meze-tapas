/** Vapendelar: sikten, mynningar, magasin, lampor och lasrar som skruvas på vapnen.
 *  Vilka delar som sitter på ett vapen står som bokstäver i föremålets m, till exempel "rdml", så att de följer med när vapnet byter ägare. */
import { GUNS, type GunDef } from './items.ts';

export type Plats = 'sikte' | 'pipa' | 'mag' | 'under';
export const PLATSER: Plats[] = ['sikte', 'pipa', 'mag', 'under'];
export const PLATSNAMN: Record<Plats, string> = { sikte: 'Sikte', pipa: 'Mynning', mag: 'Magasin', under: 'Under pipan' };

/** Det en del gör med vapnet. Alla tal är faktorer: 0,65 betyder 35 procent mindre. */
export interface Verkan { dmg?: number; /** räckvidd */ r?: number; /** spridning från höften */ hip?: number; /** spridning när man siktar */ ads?: number; /** tid att lägga an */ adsT?: number; fov?: number; /** rekyl */ rek?: number; reload?: number; draw?: number; loud?: number }
export interface DelDef { k: string; /** bokstaven i koden */ c: string; p: Plats; till: string[]; v: Verkan; /** det som inte går att säga i procent */ plus?: string; minus?: string }

const D = (k: string, c: string, p: Plats, till: string, v: Verkan, plus?: string, minus?: string): DelDef => ({ k, c, p, till: till.split(' '), v, plus, minus });
const lista: DelDef[] = [
  D('rodpunkt', 'r', 'sikte', 'pistol revolver smg shotgun pump rifle', { ads: 0.65, adsT: 0.8, fov: 0.88 }, 'Röd prick där skottet tar'),
  D('kikare', 'k', 'sikte', 'revolver smg rifle', { ads: 0.3, adsT: 1.35, hip: 1.1 }, 'Fyra gångers förstoring'),
  D('dampare', 'd', 'pipa', 'pistol smg rifle hunter', { loud: 0.3, dmg: 0.9, r: 0.85, rek: 0.92 }, 'Ingen mynningsflamma'),
  D('broms', 'b', 'pipa', 'pistol revolver smg rifle hunter', { rek: 0.65, loud: 1.15 }),
  D('choke', 'c', 'pipa', 'shotgun pump', { hip: 0.72, ads: 0.68, r: 1.15 }),
  D('magplus', 'm', 'mag', 'pistol smg pump rifle hunter', { reload: 1.15, draw: 1.1 }),
  D('vlampa', 'v', 'under', 'pistol smg shotgun pump rifle hunter', {}, 'Starkt ljus dit du siktar', 'Avslöjar var du är'),
  D('laser', 'l', 'under', 'pistol revolver smg shotgun pump rifle', { hip: 0.6 }, 'Prick där skottet tar', 'Strålen syns för alla'),
  D('grepp', 'g', 'under', 'smg pump rifle', { rek: 0.75, hip: 0.85 }),
];
export const DELAR: Record<string, DelDef> = Object.fromEntries(lista.map((d) => [d.k, d]));
const BOK: Record<string, DelDef> = Object.fromEntries(lista.map((d) => [d.c, d]));
/** Så många skott det stora magasinet rymmer. */
export const STORT: Record<string, number> = { pistol: 22, smg: 45, pump: 12, rifle: 45, hunter: 8 };

/** Delarna i en kod. Okända bokstäver hoppas över. */
export function delarna(m?: string): DelDef[] { const o: DelDef[] = []; if (m) for (const c of m.split(':')[0]!) { const d = BOK[c === 'L' ? 'l' : c]; if (d && !o.some((q) => q.p === d.p)) o.push(d); } return o; }
/** Ytan på vapnet, om den är något annat än den vanliga. */
export const yta = (m?: string): string => m?.split(':')[1] ?? '';
/** Numret på lackeringen, 0 = ingen. Den står sist i koden som en siffra i bas 36: "rdl:9". */
export const lackNr = (m?: string): number => { const n = parseInt(yta(m), 36); return n > 0 && n < 36 ? n : 0; };
/** "rifle#rdl" med bärarens lackering: "rifle#rdl:9". Annat än skjutvapen lämnas i fred. */
export function medLack(q: string, nr: number): string { if (!nr || !q) return q; const [k, m] = isar(q); return GUNS[k] && k !== 'taser' && !yta(m) ? `${k}#${m ?? ''}:${nr.toString(36)}` : q; }
/** En släckt laser står med stor bokstav: "rdL". */
export const slackt = (m?: string): boolean => !!m && m.split(':')[0]!.includes('L');
/** Tänder eller släcker lasern i koden. */
export function vaxla(m: string): string { const [d, ...y] = m.split(':'); return [d!.replace(/l/i, (c) => (c === 'l' ? 'L' : 'l')), ...y].join(':'); }
/** Samma delar på vapnet, oavsett om lasern är tänd? */
export const likaDelar = (a = '', b = ''): boolean => a === b || a.toLowerCase() === b.toLowerCase();
/** Koden för delarna, alltid i samma ordning. */
export function koda(l: DelDef[], y = '', av = false): string | undefined { const s = PLATSER.map((p) => { const c = l.find((q) => q.p === p)?.c ?? ''; return av && c === 'l' ? 'L' : c; }).join(''); return s || y ? s + (y ? ':' + y : '') : undefined; }
export const passar = (gun: string, del: string): boolean => !!DELAR[del]?.till.includes(gun);
/** Har vapnet någon plats av den här sorten? */
export const harPlats = (gun: string, p: Plats): boolean => lista.some((d) => d.p === p && d.till.includes(gun));

/** Ett vapen så som det skjuter med sina delar på. */
export interface Vapen extends GunDef { k: string; delar: DelDef[]; tyst: boolean; broms: boolean; /** 1 = röd prick, 2 = kikarsikte */ optik: 0 | 1 | 2; /** bildvinkeln i kikarsiktet */ kik: number; /** tänd laser */ laser: boolean; /** det sitter en laser på men den är släckt */ slackt: boolean; lampa: boolean }
const minne = new Map<string, Vapen>();
/** Räknar ut vapnet. Ger inget om k inte är ett skjutvapen. */
export function vapen(k: string, m?: string): Vapen | undefined {
  const id = m ? k + '#' + m : k, hit = minne.get(id); if (hit) return hit; const g = GUNS[k]; if (!g) return undefined;
  const L = delarna(m).filter((d) => d.till.includes(k)), har = (q: string) => L.some((d) => d.k === q), hagel = g.pellets > 1; const v: Vapen = { ...g, k, delar: L, tyst: har('dampare'), broms: har('broms'), optik: har('kikare') || k === 'hunter' ? 2 : har('rodpunkt') ? 1 : 0, kik: k === 'hunter' ? 13.5 : 20, laser: har('laser') && !slackt(m), slackt: har('laser') && slackt(m), lampa: har('vlampa') };
  for (const d of L) {
    if (d.k === 'laser' && v.slackt) continue; const q = d.v; /* ett sikte samlar inte haglen, det gör bara en choke */ const sprid = (f = 1) => (hagel && d.p !== 'pipa' ? 1 - (1 - f) * 0.35 : f);
    v.dmg *= q.dmg ?? 1; v.r0 *= q.r ?? 1; v.r1 *= q.r ?? 1; v.hip *= sprid(q.hip); v.ads *= sprid(q.ads); v.adsT *= q.adsT ?? 1; v.fov *= q.fov ?? 1; v.rv *= q.rek ?? 1; v.rh *= q.rek ?? 1; v.kick *= q.rek ?? 1; v.draw *= q.draw ?? 1; v.loud *= q.loud ?? 1; if (!g.shell) v.reload *= q.reload ?? 1;
    if (d.p === 'mag') v.mag = STORT[k] ?? v.mag;
  }
  if (minne.size > 3000) minne.clear(); minne.set(id, v); return v;
}

/** "pistol#rdl": saken i handen så som den skickas över nätet. */
export const ihop = (k: string, m?: string): string => (m && GUNS[k] ? k + '#' + m : k);
export function isar(s: string): [string, string | undefined] { const i = s.indexOf('#'); return i < 0 ? [s, undefined] : [s.slice(0, i), s.slice(i + 1) || undefined]; }
