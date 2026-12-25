/** Hjul för byggdelar, hammare och gester. Pekaren följer musen medan knappen hålls inne. */
import { cls, css, glyph, h, set, vis } from './dom.ts';
import { icon } from './icons3d.ts';

export interface WItem { id: string; label: string; /** ikon ur atlasen */ ic?: string; /** symbol */ g?: string; no?: boolean; sub?: string; cost?: [string, number, number][] }
const NS = 'http://www.w3.org/2000/svg', R0 = 78, R1 = 186;
export class Wheel {
  el = h('div', 'wheel sh'); on = false; hold = ''; private items: WItem[] = []; private x = 0; private y = 0; private sel = -1; private segs: SVGPathElement[] = []; private labs: HTMLElement[] = []; private ct = h('div', 'ct'); private dot!: SVGCircleElement; private pick: (it: WItem) => void = () => {}; private title = ''; private now = ''; onTick: () => void = () => {};
  constructor() { vis(this.el, false); }
  open(title: string, items: WItem[], hold: string, pick: (it: WItem) => void, start = -1): void {
    if (!items.length) return; this.on = true; this.hold = hold; this.items = items; this.pick = pick; this.title = title; this.sel = -2; this.x = this.y = 0; const n = items.length, svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-190 -190 380 380'); svg.setAttribute('class', 'w'); this.segs = []; this.labs = [];
    for (let i = 0; i < n; i++) { const a0 = ((i - 0.5) / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2, g = 2.2; const p = (r: number, a: number, s: number) => { const d = (g / r) * s; return `${(Math.cos(a + d) * r).toFixed(2)} ${(Math.sin(a + d) * r).toFixed(2)}`; }; const s = document.createElementNS(NS, 'path'), big = a1 - a0 > Math.PI ? 1 : 0; s.setAttribute('d', `M${p(R0, a0, 1)}A${R0} ${R0} 0 ${big} 1 ${p(R0, a1, -1)}L${p(R1, a1, -1)}A${R1} ${R1} 0 ${big} 0 ${p(R1, a0, 1)}z`); s.setAttribute('class', 'sg'); svg.appendChild(s); this.segs.push(s); }
    const hub = document.createElementNS(NS, 'circle'); hub.setAttribute('r', '74'); hub.setAttribute('fill', 'rgba(11,18,22,.82)'); svg.prepend(hub); this.dot = document.createElementNS(NS, 'circle'); this.dot.setAttribute('r', '3.6'); this.dot.setAttribute('fill', '#fff'); svg.appendChild(this.dot); set(this.el, svg); items.forEach((it, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, r = 14.4, e = h('div', 'it', it.ic ? icon(it.ic) : it.g ? glyph(it.g) : null, h('span', '', it.label)); e.style.left = (Math.cos(a) * r).toFixed(2) + 'rem'; e.style.top = (Math.sin(a) * r).toFixed(2) + 'rem'; if (it.no) e.style.opacity = '.55'; this.labs.push(e); this.el.appendChild(e); cls(this.segs[i]!, 'no', !!it.no); }); this.el.appendChild(this.ct); cls(this.el, 'tat', n > 12); vis(this.el, true); /* pekaren börjar alltid i mitten, så att samma rörelse alltid ger samma val. Det man har nu får en ram. */ this.now = items[start]?.label ?? ''; this.segs.forEach((q, i) => cls(q, 'now', i === start)); this.show();
  }
  move(dx: number, dy: number): void { if (!this.on) return; this.x += dx * 0.7; this.y += dy * 0.7; const l = Math.hypot(this.x, this.y); if (l > 120) { this.x *= 120 / l; this.y *= 120 / l; } if (dx || dy) this.show(); }
  private show(): void {
    const l = Math.hypot(this.x, this.y), n = this.items.length; let s = -1; if (l > 26) { let a = Math.atan2(this.y, this.x) + Math.PI / 2; if (a < 0) a += Math.PI * 2; s = Math.round((a / (Math.PI * 2)) * n) % n; } this.dot.setAttribute('cx', (this.x * 0.5).toFixed(1)); this.dot.setAttribute('cy', (this.y * 0.5).toFixed(1)); if (s === this.sel) return; if (this.sel >= -1 && s >= 0) this.onTick(); this.sel = s; this.segs.forEach((q, i) => cls(q, 'on', i === s)); this.labs.forEach((q, i) => cls(q, 'on', i === s));
    const it = this.items[s]; set(this.ct, h('b', '', it ? it.label : this.title), it?.sub ? h('span', '', it.sub) : it ? null : h('span', '', this.now ? 'Nu: ' + this.now : 'Flytta musen och släpp'), it?.cost?.length ? h('div', 'co', ...it.cost.map(([k, m, a]) => h('span', a < m ? 'no' : '', `${m} ${NAME[k] ?? k}`))) : null); css(this.ct, 'color', '');
  }
  close(choose: boolean): void { if (!this.on) return; this.on = false; vis(this.el, false); const it = this.items[this.sel]; if (choose && it) this.pick(it); }
}
const NAME: Record<string, string> = { wood: 'trä', stone: 'sten', metal: 'metall', tech: 'elektronik', cloth: 'tyg' };
