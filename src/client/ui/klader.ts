/** Garderoben, klädbutiken och polisens skåp: byt kläder mitt i spelet. Till vänster en stor bild av plaggen man pekar på, till höger alla val. */
import { DEPLOY } from '../../shared/data/build.ts';
import { beskriv, DEFAULT_LOOK, kladOm, kladsel, STILAR, UNIFORMER, type Look } from '../../shared/data/look.ts';
import type { Game } from '../game/game.ts';
import { cls, glyph, h, kr, set, txt, vis } from './dom.ts';
import { hd, Panel } from './panels.ts';
import type { Ask, Portraits } from './portrait.ts';

interface Val { n: string; p: number[]; L: Look; b: HTMLButtonElement; cv: HTMLCanvasElement; bild: HTMLCanvasElement | null }
/** Bildens storlek. Korten visar samma bild i mindre skala. */
const W = 248, H = 496;

export class KladPanel extends Panel {
  private box = h('div', 'box klb'); private stor = h('canvas'); private namn = h('b'); private text = h('p', 'dim'); private rad = h('div', 'klr'); private lista = h('div', 'pics'); private topp = h('div'); private val: Val[] = []; private pekar = -1; private visad = ''; done: () => void = () => {};
  constructor(g: Game, private por: Portraits) { super(g); this.stor.width = W; this.stor.height = H; this.box.append(this.topp, this.rad, h('div', 'klg', h('div', 'kls', this.stor, this.namn, this.text), this.lista)); this.lista.addEventListener('pointerleave', () => { this.pekar = -1; }); this.el.append(this.box); }
  private get cop(): boolean { return this.g.s.team === 2; }
  private look(): Look { return this.g.s.infos.get(this.g.s.id)?.look ?? DEFAULT_LOOK; }
  /** Stället man står vid: butiken, gömställets garderob, skåpen eller en egen garderob. */
  private plats(): { n: string; pris: number } { const s = this.g.s, o = this.g.own; let b = { n: 'Garderob', pris: 0 }, d = 6; for (const q of s.m.klad) { const e = Math.hypot(q.x - o.x, q.z - o.z) - q.v; if (q.t === s.team && e < d) { d = e; b = q; } } for (const q of s.deps.values()) { const e = Math.hypot(q.x - o.x, q.z - o.z); if (e < d && DEPLOY[q.k]!.use === 'klad') { d = e; b = { n: DEPLOY[q.k]!.n, pris: 0 }; } } return b; }
  override open(): void {
    const cop = this.cop, L = this.look(), S = this.g.set, nu = kladsel(L, cop).join(), sett = new Set<string>(); this.val = []; this.pekar = -1; this.visad = '';
    const ny = (n: string, p: number[]): void => { const M = kladOm(L, p, cop), k = kladsel(M, cop), key = k.join(); if (sett.has(key)) return; sett.add(key); const i = this.val.length, cv = h('canvas'); cv.width = W / 2; cv.height = H / 2; const b = h('button', 'pic', cv, h('span', '', n)); b.type = 'button'; cls(b, 'on', key === nu); b.addEventListener('pointerenter', () => { this.pekar = i; }); b.addEventListener('focus', () => { this.pekar = i; }); b.addEventListener('click', () => this.valj(i)); this.val.push({ n, p: k, L: M, b, cv, bild: null }); };
    ny(cop ? 'Din uniform' : 'Din stil', kladsel(S.look, cop)); if (!cop) S.looks.forEach((q, i) => { if (q) ny(`Figur ${i + 1}`, kladsel(q)); }); for (const q of cop ? UNIFORMER : STILAR) ny(q.n, q.p); if (!sett.has(nu)) { ny('Det du har på dig', kladsel(L, cop)); this.val.unshift(this.val.pop()!); }
    this.lista.style.gridTemplateColumns = `repeat(${cop ? 4 : 7},8.9rem)`; set(this.lista, ...this.val.map((v) => v.b)); this.lista.scrollTop = 0; super.open();
    /* det man har på sig fotas först, sedan resten i ordning */ for (const v of [...this.val].sort((a, b) => +(b.p.join() === nu) - +(a.p.join() === nu))) { const a: Ask = { L: v.L, cop, crop: 'body', w: W, h: H }; this.por.ask(JSON.stringify(a), a, (c) => { v.bild = c; const x = v.cv.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, v.cv.width, v.cv.height); x.drawImage(c, 0, 0, v.cv.width, v.cv.height); v.cv.classList.add('ok'); this.visad = ''; }); }
  }
  override close(): void { if (this.on) this.por.clear(); super.close(); }
  private valj(i: number): void { const v = this.val[i]; if (!v) return; const g = this.g; g.sfx.ui('click'); if (v.p.join() !== kladsel(this.look(), this.cop).join() && !this.nej()) g.actors.forbered(g.s.id, v.L); g.cmd('klad', ...v.p); this.done(); }
  /** Det servern säger om stället just nu: låst, för dyrt, eller om någon polis ser en. */
  private nej(): string { const q = this.g.s.hint; return q && q.k === 'klad' && q.bad && !this.cop && !q.sub?.startsWith('Polisen') ? (q.sub ?? '') : ''; }
  frame(): void {
    this.por.tick(); const g = this.g, me = g.s.me, q = this.plats(), L = this.look(), nu = kladsel(L, this.cop).join(), hint = g.s.hint, efter = !this.cop && !!me && me.w > 0, nej = this.nej();
    if (this.fresh([q.n, q.pris, this.count('dirty'), nu, efter, nej, hint && hint.k === 'klad' ? hint.sub : ''].join('|'))) {
      set(this.topp, hd('shirt', q.n, q.pris ? `${kr(q.pris)} för en omgång. Du har ${kr(this.count('dirty'))}` : this.cop ? 'Välj vad du ska bära i dag' : 'Välj vad du ska ha på dig')); const sub = hint && hint.k === 'klad' ? (hint.sub ?? '') : ''; vis(this.rad, efter || !!nej); this.rad.className = 'klr' + (nej || sub.startsWith('Polisen') ? ' bad' : ' good');
      set(this.rad, glyph(nej ? 'x' : efter && sub.startsWith('Polisen') ? 'eye' : 'check'), h('div', '', h('b', '', nej || sub || 'Polisen letar efter dig'), efter ? h('span', 'dim', `De söker någon i ${beskriv(L).toLowerCase()}.`) : null)); for (const v of this.val) { cls(v.b, 'on', v.p.join() === nu); v.b.disabled = !!nej; }
    }
    const v = this.val[this.pekar] ?? this.val.find((o) => o.p.join() === nu) ?? this.val[0]; if (!v) return; const k = v.n + (v.bild ? 1 : 0); if (k === this.visad) return; this.visad = k; txt(this.namn, v.n); txt(this.text, this.cop ? '' : beskriv(v.L)); const x = this.stor.getContext('2d')!; x.clearRect(0, 0, W, H); if (v.bild) x.drawImage(v.bild, 0, 0);
  }
}
