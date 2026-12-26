/** De första knapparna. Högst tre åt gången visas ovanför bältet tills man har prövat dem, sedan aldrig mer på den här datorn. */
import { GUNS } from '../../shared/data/items.ts';
import type { Game } from '../game/game.ts';
import type { Action } from '../game/input.ts';
import { saveSettings } from '../game/settings.ts';
import { G } from '../render/glsl.ts';
import { cls, glyph, h, key, set, vis } from './dom.ts';

interface Rad { a: Action[]; t: string; /** så många sekunder ska knappen hållas */ s?: number; /** bara för laget */ lag?: number }
interface Grupp { id: string; nar: (g: Game) => boolean; L: Rad[] }
/** Är det så mörkt att man behöver ficklampan? */
const morkt = (g: Game): boolean => { const o = g.own, v = g.g.vol, n = G.uNight.value, y = o.y + 1.5; return !g.s.me?.car && v.sample(o.x, y, o.z, n) / 3 + v.skyAt(o.x, y, o.z) * (1 - n) * 0.6 < 0.09; };
/** Den första gruppen som gäller just nu och inte är avklarad visas. */
const GRUPPER: Grupp[] = [
  { id: 'bil', nar: (g) => !!g.s.me?.car && g.s.me.seat === 0, L: [{ a: ['fwd', 'back'], t: 'Gas och broms', s: 0.6 }, { a: ['left', 'right'], t: 'Sväng', s: 0.3 }, { a: ['jump'], t: 'Handbroms' }, { a: ['siren'], t: 'Sirener', lag: 2 }, { a: ['horn'], t: 'Tuta', lag: 1 }, { a: ['use'], t: 'Kliv ur' }] },
  { id: 'mork', nar: morkt, L: [{ a: ['lamp'], t: 'Ficklampa' }] },
  { id: 'ga', nar: (g) => !g.s.me?.car, L: [{ a: ['fwd', 'left', 'back', 'right'], t: 'Gå', s: 0.8 }, { a: ['sprint'], t: 'Spring', s: 0.6 }, { a: ['jump'], t: 'Hoppa' }, { a: ['use'], t: 'Använd' }, { a: ['inv'], t: 'Ryggsäck' }, { a: ['map'], t: 'Karta' }] },
  { id: 'vapen', nar: (g) => !g.s.me?.car && !!GUNS[g.p.slot()?.[0] ?? ''], L: [{ a: ['aim'], t: 'Sikta', s: 0.3 }, { a: ['fire'], t: 'Skjut' }, { a: ['reload'], t: 'Ladda om' }, { a: ['shoulder'], t: 'Byt axel' }] },
];
/** Så länge visas en grupp allra längst, i sekunder. */
const LANGST = 100;

export class Kurs {
  el = h('div', 'kurs'); private hall = new Map<string, number>(); /** avklarade rader och hur länge bocken ska synas */ private klar = new Map<string, number>(); private tid = new Map<string, number>(); private k = '';
  constructor(private g: Game) { vis(this.el, false); }
  /** dold = något annat behöver platsen */
  frame(dt: number, dold: boolean): void {
    const g = this.g, S = g.set, q = S.guide && !g.s.paused && g.s.me?.st === 0 ? GRUPPER.find((x) => !S.seen.includes('k-' + x.id) && x.nar(g)) : undefined; vis(this.el, !!q && !dold); /* den som redan hittat ficklampan slipper tipset */ if (q?.id !== 'mork' && g.inp.tap('lamp') && !S.seen.includes('k-mork')) { S.seen.push('k-mork'); saveSettings(S); } if (!q) return;
    const L = q.L.filter((r) => !r.lag || r.lag === g.s.team), id = (r: Rad) => q.id + r.a[0]; for (const r of L) { const i = id(r), o = this.klar.get(i); if (o !== undefined) { if (o > 0) this.klar.set(i, o - dt); continue; } if (!r.a.some((a) => g.inp.is(a) || g.inp.tap(a))) continue; const t = (this.hall.get(i) ?? 0) + dt; this.hall.set(i, t); if (t >= (r.s ?? 0)) { this.klar.set(i, 0.9); g.sfx.ui('tick'); } }
    const t = (this.tid.get(q.id) ?? 0) + (dold ? 0 : dt); this.tid.set(q.id, t); const V = L.filter((r) => (this.klar.get(id(r)) ?? 1) > 0); if (!V.length || t > LANGST) { S.seen.push('k-' + q.id); saveSettings(S); return; }
    const vy = V.slice(0, 3), ny = q.id + vy.map((r) => id(r) + (this.klar.has(id(r)) ? 1 : 0)).join() + Object.values(g.inp.binds).join(''); if (ny === this.k) return; this.k = ny; set(this.el, ...vy.map((r) => { const ok = this.klar.has(id(r)), e = h('span', '', ...(ok ? [glyph('check')] : r.a.map((a) => key(g.inp.binds[a]))), r.t); cls(e, 'ok', ok); return e; }));
  }
}
