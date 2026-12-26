/** Föremålsrutan som följer pekaren. */
import { DEPLOY } from '../../shared/data/build.ts';
import { DEMAND, GUNS, ITEMS, MELEE } from '../../shared/data/items.ts';
import type { SlotRow } from '../../shared/net/proto.ts';
import { vapen } from '../../shared/data/delar.ts';
import { h, key, kr, set, vis } from './dom.ts';
import { delRader } from './vapenruta.ts';

const VN: Record<string, string> = { bjorkby: 'Björkby', tallmo: 'Tallmo', ostervik: 'Östervik', strandnas: 'Strandnäs' };
const GENES: Record<string, string> = { G: 'Gro', S: 'Skörd', H: 'Härdig', D: 'Doftfri', X: 'Tom', T: 'Törstig' };
export const geneRow = (g: string): HTMLElement => h('div', 'gene', ...[...g].map((c) => h('i', c === 'X' || c === 'T' ? 'b' : '', c)));
const row = (a: string, b: string | number) => h('div', 'tr', h('span', '', a), h('span', 'num', b));
export class Tip {
  el = h('div', 'tip sh'); private k = '';
  constructor() { vis(this.el, false); }
  hide(): void { this.k = ''; vis(this.el, false); }
  show(q: Exclude<SlotRow, 0>, x: number, y: number, keys: [string, string][] = [], extra: (HTMLElement | null)[] = []): void {
    const id = q.join() + keys.length + extra.length; if (this.k !== id) { this.k = id; const [k, n, d, m] = q, I = ITEMS[k], g = GUNS[k] ? vapen(k, m) : undefined, w = MELEE[k], f = DEPLOY[k]; const R: (HTMLElement | null)[] = []; if (g) { R.push(row('Skada', g.pellets > 1 ? `${g.pellets} × ${g.dmg}` : Math.round(g.dmg * 10) / 10), row('Skott i minuten', g.rpm), row('Magasin', `${d ?? 0} / ${g.mag}`), row('Räckvidd', `${Math.round(g.r0)} m`), row('Ammunition', ITEMS[g.ammo]?.n ?? '')); if (g.delar.length) R.push(h('p', 'pa', 'Delar: ' + g.delar.map((q) => ITEMS[q.k]!.n).join(', '))); } else if (I?.cat === 'del') R.push(...delRader(k)); else if (w && k !== 'ram') { R.push(row('Skada', w.dmg)); if (w.wood > 5) R.push(row('Trä per slag', w.wood)); if (w.stone > 5) R.push(row('Sten per slag', w.stone)); } if (k === 'vest1' || k === 'vest2') R.push(row('Skydd kvar', Math.round(d ?? 0))); if (k === 'can') R.push(row('Vatten', `${Math.round(d ?? 0)} liter`)); if (f?.pw) R.push(row('Effekt', f.pw > 0 ? `+${f.pw}` : f.pw)); if (f?.store) R.push(row('Platser', f.store)); if (f) R.push(row('Hållfasthet', f.hp));
      if (k === 'seed' && m) for (const c of 'GSHDTX') { const c2 = [...m].filter((z) => z === c).length; if (c2) R.push(row(GENES[c]!, `${c2} av 6`)); } const V = Object.entries(DEMAND).filter(([, D]) => D[k]).sort((a, b) => b[1][k]! - a[1][k]!); if (V.length && I?.v) R.push(row('Säljs bäst i', VN[V[0]![0]]!)); const hot = (I?.hot ?? 0) * n;
      set(this.el, h('b', '', I?.n ?? k), h('p', '', I?.d ?? ''), ...R, ...extra, hot >= 20 && k !== 'dirty' ? h('div', 'ht', `Olagligt. Värt ${kr(hot)} i beslag.`) : null, keys.length ? h('div', 'ks', ...keys.map(([a, b]) => h('span', '', key(a), b))) : null); } vis(this.el, true); this.at(x, y);
  }
  /** En ruta med eget innehåll. */
  fri(id: string, L: HTMLElement[], x: number, y: number): void { if (this.k !== id) { this.k = id; set(this.el, ...L); } vis(this.el, L.length > 0); this.at(x, y); }
  at(x: number, y: number): void { const r = this.el.getBoundingClientRect(); this.el.style.left = Math.min(innerWidth - r.width - 8, x + 18) + 'px'; this.el.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, y + 14)) + 'px'; }
}
