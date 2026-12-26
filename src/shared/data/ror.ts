/** Rörposten: vilka saker ett rör kan sitta i, och vad som får åka in och ut. Används av servern och av bygghjälpen på skärmen. */
import { DEPLOY } from './build.ts';
import { ITEMS, itemName } from './items.ts';
import { LUCKA_PLATS, LUCKA_VAROR } from './kund.ts';

/** Rörets längd (m), hur långt en pump når från rörets närmaste ände, och hur många rör som får gå ut ur och in i samma sak. */
export const ROR_MAX = 12, PUMP_R = 14, ROR_UT = 3, ROR_IN = 4;
type Vad = readonly string[] | '*' | null;
/** full = så många staplar av varje sort som rören fyller på med. Resten lämnas fritt, så att maskinen har plats för det den gör. */
export interface RorDef { in: Vad; ut: Vad; full: number; /** bara de här platserna fylls på */ fack?: number[] }
const lada: RorDef = { in: '*', ut: '*', full: 99 };
export const ROR: Record<string, RorDef> = {
  dryer: { in: ['bud'], ut: ['weed'], full: 3 }, packer: { in: ['weed'], ut: ['pack'], full: 3 }, still: { in: ['potato', 'sugar'], ut: ['moon'], full: 2 },
  skord: { in: ['seed'], ut: ['bud', 'seed'], full: 1 }, gen: { in: ['fuel'], ut: null, full: 2 }, rig: { in: ['gpu'], ut: null, full: 1 }, trap: { in: ['a12'], ut: null, full: 1 }, kamin: { in: ['wood'], ut: null, full: 2 },
  cupboard: { in: ['wood', 'stone', 'metal', 'tech'], ut: null, full: 3 }, lastare: { in: '*', ut: null, full: 99 }, /* luckan får bara lite i taget, så att det mesta ligger i säkerhet */ saljlucka: { in: Object.keys(LUCKA_VAROR), ut: ['dirty'], full: 0.4, fack: LUCKA_PLATS }, box1: lada, box2: lada, safebox: lada, shelf: lada,
};
/** Vad ett rör från a till b kan föra. '*' = vad som helst, null = ingenting. */
export function rorVad(a: string, b: string): Vad { const u = ROR[a]?.ut, i = ROR[b]?.in; if (!u || !i) return null; if (u === '*') return i; if (i === '*') return u; const o = u.filter((k) => i.includes(k)); return o.length ? o : null; }
/** Så mycket hinner igenom ett rör på en sekund när pumpen har full ström. */
export const rorTakt = (k: string): number => { const s = ITEMS[k]?.stack ?? 1; return s > 5000 ? 1000 : s >= 500 ? 25 : s >= 200 ? 8 : s >= 50 ? 4 : 1; };
/** Varunamn som ska stå i flertal när de åker i ett rör. */
const FLER: Record<string, string> = { pack: 'weedpåsar', gpu: 'grafikkort', seed: 'frön', dirty: 'pengar' };
/** "torkad weed", "potatis och socker", "allt". */
export const rorTxt = (v: Vad): string => (v === '*' ? 'allt' : v ? v.map((k) => FLER[k] ?? itemName(k).toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' och $1') : 'ingenting');
/** Namnet i bestämd form: "torkställningen". */
const BEST: Record<string, string> = { dryer: 'torkställningen', packer: 'packbordet', still: 'hembränningsapparaten', skord: 'skördearmen', gen: 'elverket', rig: 'riggen', trap: 'självskottet', kamin: 'kaminen', cupboard: 'byggskåpet', lastare: 'laströret', saljlucka: 'säljluckan', box1: 'trälådan', box2: 'den stora lådan', safebox: 'kassaskåpet', shelf: 'bokhyllan' };
export const rorNamn = (k: string): string => BEST[k] ?? (DEPLOY[k]?.n ?? k).toLowerCase();
export const versal = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
