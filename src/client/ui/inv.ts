/** Ryggsäcken: egna platser, behållare och tillverkning. Dra och släpp, snabbflytt och tangenter över en plats. */
import { DEPLOY } from '../../shared/data/build.ts';
import { COP_CRAFT, GUNS, ITEMS, MELEE, RECIPES, itemName } from '../../shared/data/items.ts';
import type { SlotRow } from '../../shared/net/proto.ts';
import type { Game } from '../game/game.ts';
import { btn, cls, fmt, glyph, h, set, vis } from './dom.ts';
import { icon, setIcon } from './icons3d.ts';
import { geneRow, Tip } from './tips.ts';

interface Cell { el: HTMLElement; ic: HTMLElement; n: HTMLElement; du: HTMLElement; ge: HTMLElement; k: string }
const TABS: [string, string][] = [['', 'Allt'], ['grund', 'Verktyg'], ['bygg', 'Hus'], ['odling', 'Odling'], ['teknik', 'El och teknik'], ['vapen', 'Vapen'], ['rån', 'Rån']];
const FULLD: Record<string, number> = { vest1: 50, vest2: 100, can: 100 };
export class InvScreen {
  el = h('div', 'scr'); on = false; private left = h('div', 'col'); private right = h('div', 'col'); private own: Cell[] = []; private cont: Cell[] = []; private contId = -1; private extra = h('div'); private tip = new Tip(); private ghost = h('div', 'ghost'); private drag: { A: number; i: number; n: number; sx: number; sy: number; live: boolean; btn: number } | null = null; private over: { A: number; i: number } | null = null; private mx = 0; private my = 0; private tab = ''; private sel = 0; private recs: { r: number; el: HTMLElement }[] = []; private det = h('div', 'rdet'); private que = h('div', 'queue'); private grid = h('div', 'recs'); private tabs = h('div', 'tabs'); private craftK = ''; private side = ''; private info = h('div', 'kv'); private amount = 1;
  constructor(private g: Game) {
    this.el.append(this.left, this.right, this.ghost, this.tip.el); vis(this.el, false); vis(this.ghost, false); this.buildOwn(); this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.el.addEventListener('pointerdown', (e) => this.down(e)); this.el.addEventListener('pointermove', (e) => this.move(e)); this.el.addEventListener('pointerup', (e) => this.up(e)); this.el.addEventListener('pointerleave', () => this.tip.hide()); this.el.addEventListener('dblclick', (e) => { const c = this.cellAt(e.target); if (c && e.button === 0) this.g.cmd('quick', c.A, c.i); });
  }
  open(): void { this.on = true; vis(this.el, true); this.contId = -1; this.craftK = ''; this.side = ''; this.frame(); }
  close(): void { this.on = false; vis(this.el, false); this.drag = null; vis(this.ghost, false); this.tip.hide(); if (this.g.s.cont) { this.g.cmd('close'); this.g.s.cont = 0; } }

  // ---------- Platser ----------
  private cell(A: number, i: number, key = '', gh = ''): Cell { const ic = icon(''), n = h('b', 'n num'), du = h('div', 'du', h('i')), ge = h('div'); ic.style.visibility = 'hidden'; const el = h('div', 'slot', gh ? glyph(gh, 'gh') : null, ic, ge, key ? h('span', 'k', key) : null, n, du); if (gh) (el.firstChild as SVGElement).setAttribute('class', 'g gh'); el.dataset.a = String(A); el.dataset.i = String(i); vis(du, false); return { el, ic, n, du, ge, k: '~' }; }
  private buildOwn(): void {
    const mk = (i: number, k = '', g = '') => (this.own[i] = this.cell(0, i, k, g)).el; const grid = (n: number, a: number, cols: number) => { const e = h('div', 'grid'); e.style.gridTemplateColumns = `repeat(${cols},4.75rem)`; for (let i = 0; i < n; i++) e.appendChild(mk(a + i)); return e; };
    const belt = h('div', 'grid'); belt.style.gridTemplateColumns = 'repeat(6,4.75rem)'; for (let i = 0; i < 6; i++) belt.appendChild(mk(i, String(i + 1))); const doll = h('div', 'doll', mk(30, '', 'shield'), mk(31, '', 'eye'), mk(32, '', 'box')); this.extra = h('div', 'grid'); this.extra.style.gridTemplateColumns = 'repeat(6,4.75rem)'; for (let i = 0; i < 12; i++) this.extra.appendChild(mk(33 + i));
    const main = grid(24, 6, 6); const box = h('div', 'box', h('div', 'hd', glyph('box'), 'Ryggsäck', h('span', 'sp'), h('small', '')), h('div', '', main)); const row = h('div', '', doll); row.style.cssText = 'display:flex;gap:.9rem;align-items:flex-start'; row.replaceChildren(doll, h('div', 'col', main, this.extra, belt)); box.replaceChild(row, box.lastChild!); belt.style.marginTop = '.35rem'; this.left.appendChild(box); this.left.appendChild(this.info);
  }
  private fill(c: Cell, q: SlotRow): void {
    const k = q ? q.join() : ''; if (c.k === k) return; c.k = k; const it = q ? ITEMS[q[0]] : null; setIcon(c.ic, q ? q[0] : ''); const g = q ? GUNS[q[0]] : null; c.n.textContent = !q ? '' : g ? `${q[2] ?? 0}` : q[1] > 1 ? fmt(q[1]) : ''; const f = q ? FULLD[q[0]] : 0; vis(c.du, !!f); if (f && q) (c.du.firstChild as HTMLElement).style.transform = `scaleX(${Math.min(1, (q[2] ?? 0) / f)})`; cls(c.el, 'hot', !!it && (it.hot ?? 0) >= 100); set(c.ge, q && q[0] === 'seed' && q[3] ? geneRow(q[3]) : null); const gh = c.el.querySelector('.gh') as SVGElement | null; if (gh) gh.style.display = q ? 'none' : '';
  }
  private cellAt(t: EventTarget | null): { A: number; i: number } | null { const e = (t as HTMLElement | null)?.closest?.('.slot') as HTMLElement | null; return e && e.dataset.a ? { A: Number(e.dataset.a), i: Number(e.dataset.i) } : null; }
  private get(c: { A: number; i: number } | null): SlotRow { if (!c) return 0; return (c.A ? (this.g.s.cont ? this.g.s.cont.s[c.i] : 0) : this.g.s.inv[c.i]) || 0; }

  // ---------- Mus ----------
  private down(e: PointerEvent): void { const c = this.cellAt(e.target), q = this.get(c); if (!c || !q || e.button > 2) return; e.preventDefault(); if (e.shiftKey && e.button === 0) { this.g.cmd('quick', c.A, c.i); this.g.sfx.ui('slot'); return; } this.drag = { ...c, n: e.button === 2 ? Math.max(1, Math.floor(q[1] / 2)) : e.button === 1 ? 1 : 0, sx: e.clientX, sy: e.clientY, live: false, btn: e.button }; }
  private move(e: PointerEvent): void {
    this.mx = e.clientX; this.my = e.clientY; const d = this.drag, c = this.cellAt(document.elementFromPoint(e.clientX, e.clientY)); if (d) { const q = this.get(d); if (!q) { this.endDrag(); return; } if (!d.live && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) { d.live = true; set(this.ghost, icon(q[0]), h('b', 'n num', (d.n || q[1]) > 1 ? fmt(d.n || q[1]) : '')); vis(this.ghost, true); this.cellOf(d)?.el.classList.add('drag'); this.tip.hide(); } if (d.live) this.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }
    if (c?.A !== this.over?.A || c?.i !== this.over?.i) { if (this.over) this.cellOf(this.over)?.el.classList.remove('over'); this.over = c; if (c && d?.live) this.cellOf(c)?.el.classList.add('over'); if (c && this.get(c) && !d) this.g.sfx.ui('hover'); } if (!d?.live) this.showTip(e);
  }
  private showTip(e: PointerEvent): void { const q = this.get(this.over); if (q && this.over) { const K: [string, string][] = [['ShiftLeft', this.g.s.cont ? 'och klick flyttar' : 'och klick ordnar']]; if (q[1] > 1) K.push(['Mouse2', 'dra halva']); K.push([this.g.inp.binds.drop, 'släpp']); this.tip.show(q, e.clientX, e.clientY, K); return; } const r = (e.target as HTMLElement).closest?.('.rec') as HTMLElement | null; if (r) { const R = RECIPES[Number(r.dataset.r)]!; this.tip.show([R.out, R.n], e.clientX, e.clientY); return; } this.tip.hide(); }
  private up(e: PointerEvent): void {
    const d = this.drag; if (!d) return; const c = this.cellAt(document.elementFromPoint(e.clientX, e.clientY)); if (d.live) { if (c) { if (c.A !== d.A || c.i !== d.i) { this.g.cmd('mv', d.A, d.i, c.A, c.i, d.n); this.g.sfx.ui('slot'); } } else if (!(e.target as HTMLElement).closest?.('.box') && !document.elementFromPoint(e.clientX, e.clientY)?.closest('.box') && d.A === 0) { this.g.cmd('drop', d.i, d.n); } } this.endDrag();
  }
  private endDrag(): void { if (this.drag) this.cellOf(this.drag)?.el.classList.remove('drag'); if (this.over) this.cellOf(this.over)?.el.classList.remove('over'); this.drag = null; vis(this.ghost, false); }
  private cellOf(c: { A: number; i: number }): Cell | undefined { return (c.A ? this.cont : this.own)[c.i]; }
  /** Tangent medan pekaren är över en plats. */
  key(code: string): boolean { const o = this.over, q = this.get(o), b = this.g.inp.binds as Record<string, string>; if (!o || !q) return false; if (code === b.drop) { if (o.A === 0) this.g.cmd('drop', o.i, 0); return true; } for (let i = 0; i < 6; i++) if (code === b['s' + (i + 1)]) { this.g.cmd('mv', o.A, o.i, 0, i, 0); this.g.sfx.ui('slot'); return true; } return false; }

  // ---------- Bildruta ----------
  frame(): void {
    if (!this.on) return; const s = this.g.s, bag = s.inv[32] ? true : false; for (let i = 0; i < 45; i++) if (this.own[i]) this.fill(this.own[i]!, s.inv[i] || 0); vis(this.extra, bag); this.own.slice(0, 6).forEach((c, i) => cls(c.el, 'sel', i === this.g.p.sel));
    const c = s.cont, side = c ? 'c' + c.id : 'craft'; if (side !== this.side) { this.side = side; this.contId = c ? c.id : -1; if (c) this.buildCont(c); else this.buildCraft(); } if (c) { c.s.forEach((q, i) => this.cont[i] && this.fill(this.cont[i]!, q)); this.contInfo(); } else this.craft(); if (this.drag && !this.get(this.drag)) this.endDrag(); void this.contId;
  }
  private ci = h('div');
  private buildCont(c: { id: number; k: string; n: string; s: SlotRow[]; ok?: string }): void {
    const cols = c.s.length <= 6 ? Math.max(1, Math.min(c.s.length, 4)) : 6; const g = h('div', 'grid'); g.style.gridTemplateColumns = `repeat(${cols},4.75rem)`; this.cont = c.s.map((_, i) => { const q = this.cell(1, i); g.appendChild(q.el); return q; }); const own = c.k === 'dep' || c.k === 'trunk' || c.k === 'stash';
    const bt = h('div', 'act2', btn('Ta allt', () => this.g.cmd('all'), 'sm pri'), own ? btn('Lägg till i staplar', () => this.g.cmd('dump', 0), 'sm') : null, own ? btn('Lägg in allt', () => this.g.cmd('dump', 1), 'sm') : null); bt.style.cssText = 'display:flex;gap:.4rem;margin-top:.9rem;flex-wrap:wrap'; const f = c.ok ? DEPLOY[c.ok] : null; const bx = h('div', 'box', h('div', 'hd', glyph(c.k === 'trunk' ? 'car' : c.k === 'bag' ? 'box' : f?.tab === 'odling' ? 'leaf' : f?.tab === 'teknik' ? 'bolt' : 'box'), c.n), f ? h('p', 'dim', f.d) : null, this.ci, g, bt); if (f) (bx.children[1] as HTMLElement).style.cssText = 'margin:-.4rem 0 .7rem;max-width:30rem'; set(this.right, bx);
  }
  private ciK = '';
  private contInfo(): void {
    const c = this.g.s.cont; if (!c || !c.ok) { if (this.ciK) { this.ciK = ''; set(this.ci); } return; } const d = this.g.s.deps.get(c.id), f = DEPLOY[c.ok]!; if (!d) return; const L: [string, string, string][] = []; if (f.pw && f.pw < 0) L.push(['Ström', d.p > 0.9 ? 'På' : d.p > 0.05 ? `${Math.round(d.p * 100)} %` : 'Saknas', d.p > 0.5 ? 'good' : 'bad']); if (d.k === 'rig') { const n = d.n?.gpu ?? 0, t = d.heat ?? 0; L.push(['Grafikkort', `${n} av 4`, n ? 'good' : 'bad'], ['Temperatur', `${t} grader`, t > 60 ? 'bad' : 'good'], ['Nät', d.v ? 'Uppkopplad' : 'Kräver en router', d.v ? 'good' : 'bad'], ['Utvinner', `${(d.p > 0 ? n * 0.4 * d.p * (t < 60 ? 1 : t < 80 ? 0.6 : 0.25) : 0).toFixed(2).replace('.', ',')} NORR i minuten`, '']); } if (d.k === 'gen') L.push(['Elverket', !d.on ? 'Avslaget' : d.p > 0 ? 'Går' : 'Saknar bensin', d.p > 0 ? 'good' : 'bad']); if (d.k === 'still') L.push(d.job ? ['Kokar', `${d.job} s kvar`, 'good'] : ['En sats', '10 potatis, 3 socker, 8 liter vatten', '']); if (d.net) L.push(['Elnätet', `${d.net[1]} av ${d.net[0]} i effekt`, d.net[1] > d.net[0] ? 'bad' : 'good']);
    const k = L.join('|'); if (k === this.ciK) return; this.ciK = k; set(this.ci, ...L.map(([a, b, q]) => h('div', 'kv', h('span', '', a), h('span', q, b)))); this.ci.style.marginBottom = L.length ? '.7rem' : '';
  }

  // ---------- Tillverkning ----------
  private buildCraft(): void { this.cont = []; const T = this.g.s.team === 2 ? [] : TABS; set(this.tabs, ...T.map(([k, n]) => { const b = h('button', 'tab' + (k === this.tab ? ' on' : ''), n); b.addEventListener('click', () => { this.tab = k; this.g.sfx.ui('click'); this.buildCraft(); }); return b; })); const wb = this.g.s.craft.wb; const L = RECIPES.map((r, i) => ({ r, i })).filter(({ r }) => (this.g.s.team === 2 ? COP_CRAFT.has(r.out) : !this.tab || r.tab === this.tab)).sort((a, b) => a.r.wb - b.r.wb); if (!L.some((q) => q.i === this.sel)) this.sel = L[0]?.i ?? 0; this.recs = L.map(({ r, i }) => { const e = h('button', 'rec', icon(r.out), h('span', '', itemName(r.out)), r.wb ? h('b', 'wb', 'B' + r.wb) : null); e.dataset.r = String(i); e.addEventListener('click', (ev) => { if (this.sel === i && (ev as MouseEvent).detail > 1) { this.make(); return; } this.sel = i; this.amount = 1; this.craftK = ''; this.g.sfx.ui('click'); }); return { r: i, el: e }; }); set(this.grid, ...this.recs.map((q) => q.el)); const bx = h('div', 'box', h('div', 'hd', glyph('hammer'), this.g.s.team === 2 ? 'Fältutrustning' : 'Tillverka', h('span', 'sp'), h('small', '', wb ? `Arbetsbänk ${wb}` : 'Ingen arbetsbänk i närheten')), this.tabs, this.grid, this.det, this.que); this.tabs.style.marginBottom = '.7rem'; this.que.style.marginTop = '.7rem'; bx.style.width = '32.5rem'; set(this.right, bx); this.craftK = ''; }
  private have(k: string): number { let n = 0; for (const q of this.g.s.inv) if (q && q[0] === k) n += q[1]; return n; }
  private make(): void { const R = RECIPES[this.sel]; if (!R) return; this.g.cmd('craft', this.sel, this.amount); this.g.sfx.ui('click'); }
  private wbK = -1;
  private craft(): void {
    const s = this.g.s, wb = s.craft.wb; if (wb !== this.wbK) { this.wbK = wb; this.buildCraft(); } const hv: Record<string, number> = {}; for (const q of s.inv) if (q) hv[q[0]] = (hv[q[0]] ?? 0) + q[1]; const k = JSON.stringify([hv, wb, this.sel, this.amount]); if (k !== this.craftK) {
      this.craftK = k; for (const q of this.recs) { const R = RECIPES[q.r]!; cls(q.el, 'no', R.wb > wb || Object.entries(R.in).some(([a, n]) => (hv[a] ?? 0) < n)); cls(q.el, 'on', q.r === this.sel); }
      const R = RECIPES[this.sel]; if (R) { const mx = Math.max(0, Math.min(20, ...Object.entries(R.in).map(([a, n]) => Math.floor((hv[a] ?? 0) / n)))); const ok = R.wb <= wb && mx >= this.amount; const step = (d: number) => () => { this.amount = Math.max(1, Math.min(Math.max(1, mx), this.amount + d)); this.craftK = ''; }; const f = DEPLOY[R.out]; const st = (ITEMS[R.out]?.stack ?? 1) > 1 || R.n > 1 || !!f;
        set(this.det, icon(R.out), h('div', 'bd', h('b', '', itemName(R.out) + (R.n > 1 ? ` × ${R.n}` : '')), h('p', '', ITEMS[R.out]?.d ?? '', f?.pw ? h('span', 'acc', f.pw > 0 ? ` Ger ${f.pw} i effekt.` : ` Drar ${-f.pw} i effekt.`) : null), h('div', 'cost', ...Object.entries(R.in).map(([a, n]) => h('span', (hv[a] ?? 0) < n * this.amount ? 'no' : '', icon(a), h('b', 'num', `${fmt(Math.min(hv[a] ?? 0, 99999))}/${fmt(n * this.amount)}`))))), h('div', 'go', st ? h('div', '', btn('−', step(-1), 'sm'), h('b', 'num', ` ${this.amount} `), btn('+', step(1), 'sm')) : null, btn(R.wb > wb ? `Kräver bänk ${R.wb}` : `Tillverka, ${Math.round(R.t * this.amount)} s`, () => this.make(), 'pri'))); (this.det.querySelector('.pri') as HTMLButtonElement).disabled = !ok; } }
    const Q = s.craft.q, qk = Q.map((j) => j.join()).join('|'); if (this.que.dataset.k !== qk) { this.que.dataset.k = qk; set(this.que, ...Q.map(([r, n, t], i) => { const R = RECIPES[r]!; const pg = h('div', 'pg'); pg.style.transform = `scaleY(${i === 0 ? 1 - Math.min(1, t / R.t) : 0})`; const e = h('button', 'qi', icon(R.out), pg, h('b', 'n num', n > 1 ? n : '')); e.title = 'Klicka för att avbryta'; e.addEventListener('click', () => this.g.cmd('uncraft', i)); return e; }), Q.length ? h('span', 'dim', 'Klicka för att avbryta') : null); }
  }
}
void MELEE;
