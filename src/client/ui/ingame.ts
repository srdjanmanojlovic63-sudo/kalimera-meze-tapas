/** Håller ihop allt gränssnitt medan man spelar. */
import * as THREE from 'three';
import { inviteBox } from './invite.ts';
import { DEPLOY, GRADES, PIECES, PIECE_ORDER, pieceCost } from '../../shared/data/build.ts';
import { EMOTES } from '../../shared/data/emotes.ts';
import type { Ev, Game, GameUi } from '../game/game.ts';
import { btn, h, kr, set, vis } from './dom.ts';
import { KladPanel } from './klader.ts';
import type { Portraits } from './portrait.ts';
import { Hud } from './hud.ts';
import { InvScreen } from './inv.ts';
import { ArmoryPanel, BoardPanel, MapPanel, PcPanel, ScorePanel, scoreTable, SignPanel, Trade, type Panel } from './panels.ts';
import { howView, settingsView } from './setui.ts';
import { Wheel, type WItem } from './wheel.ts';

export interface Host { /** fotograferar figurer till garderoben */ por: Portraits; quality: () => void; volume: () => void; hud: () => void; auto: string; leave: () => void; again: () => void; save: (g: Game) => void }
const GL: Record<string, string> = { wave: 'hand', point: 'arrow', thumb: 'check', clap: 'hand', cross: 'x', salute: 'badge', laugh: 'chat', face: 'eye', dance1: 'bell', dance2: 'gear', sit: 'user', flex: 'shield' };
/** Order till laget. Skickas som lagchatt: människor läser den, bottar lyder den. [text, symbol, vad som händer, lag 0 = båda] */
const ORDERS: [string, string, string, 0 | 1 | 2][] = [['Följ mig', 'user', 'Går med, åker med och slåss bredvid dig', 0], ['Kom hit', 'arrow', 'Skyndar till dig eller till ditt märke', 0], ['Stanna här', 'shield', 'Vaktar platsen', 0], ['Samla virke', 'leaf', 'Hugger träd och lämnar virket till dig', 1], ['Bryt sten', 'box', 'Bryter sten och lämnar den till dig', 1], ['Hitta metall', 'gear', 'Bryter malm och lämnar den till dig', 1], ['Bygg huset', 'house', 'Bygger vidare så långt materialet räcker', 1], ['Gräv tunneln', 'wrench', 'Gräver från andra hållet tills gången är klar', 1], ['Råna något', 'mask', 'Närmaste kassa, montrar eller valv', 1], ['Sälj varorna', 'cash', 'Åker till byn som betalar bäst', 1], ['Tvätta pengarna', 'boat', 'Åker till en hämtplats och ringer transporten', 1], ['Spana här', 'eye', 'Letar spår där du står eller har märkt ut, från luften med en drönare', 2], ['Slå till', 'siren', 'Begär husrannsakan och går in', 2], ['Gör som du vill', 'undo', 'Släpper din order', 0]];
export class Ingame implements GameUi {
  root = h('div'); hud: Hud; inv: InvScreen; wheel = new Wheel(); private trade: Trade; private pc: PcPanel; private arm: ArmoryPanel; private board: BoardPanel; private sign: SignPanel; private klad: KladPanel; private map: MapPanel; private score: ScorePanel; private cur: Panel | null = null; private pauseEl = h('div', 'scr'); private endEl = h('div', 'scr end'); private spyEl = h('div', 'spy'); paused = false; private ended = false; spy = 0; private lockT = 0; private clickEl = h('div', 'scr'); private at = { x: 0, z: 0 }; headless = false;
  constructor(private g: Game, private host: Host) {
    this.root.className = 'team' + g.s.team; this.hud = new Hud(g, (t) => g.link.send({ t: 'chat', txt: t.replace(/^!\s*/, ''), all: t.startsWith('!') })); this.inv = new InvScreen(g); this.trade = new Trade(g); this.pc = new PcPanel(g); this.arm = new ArmoryPanel(g); this.arm.vill = () => (g.set.guide ? this.hud.guide.step?.kop ?? '' : ''); this.board = new BoardPanel(g); this.sign = new SignPanel(g); this.klad = new KladPanel(g, host.por); this.klad.done = () => this.shut(); this.inv.vill = () => (g.set.guide ? this.hud.guide.want : ''); this.inv.stang = () => this.shut(); this.inv.nasta = () => this.hud.nasta(); this.map = new MapPanel(g); this.score = new ScorePanel(g); this.map.ms = () => this.hud.ms; this.sign.done = () => this.shut(); this.pc.spy = (id) => { this.shut(); this.spy = id; vis(this.spyEl, true); }; this.hud.onChatClosed = () => this.relock(); this.wheel.onTick = () => g.sfx.ui('hover');
    set(this.spyEl, h('div', 'cap', 'Kamera'), h('div', 'dim', 'Valfri knapp stänger')); vis(this.spyEl, false); for (const e of [this.pauseEl, this.endEl, this.clickEl]) vis(e, false); set(this.clickEl, h('div', 'modal', h('h2', '', 'Klicka för att spela'), h('span', 'dim', 'Musen styr kameran. Esc släpper den igen.'))); this.clickEl.addEventListener('mousedown', () => { this.relock(); }); this.root.append(this.hud.el, this.wheel.el, this.spyEl, this.inv.el, ...[this.trade, this.pc, this.arm, this.board, this.sign, this.klad, this.map, this.score].map((p) => p.el), this.clickEl, this.pauseEl, this.endEl);
    for (const p of [this.inv.el, this.trade.el, this.pc.el, this.arm.el, this.board.el, this.klad.el, this.map.el, this.score.el]) p.addEventListener('mousedown', (e) => { if (e.target === p && !(p === this.inv.el && e.button === 2)) this.shut(); });
    g.onCam = (c) => this.spyCam(c); g.inp.onKey = (c, e) => this.key(c, e); g.inp.onLock = (l) => { if (!l && !this.open() && !this.ended && !this.hud.chatOpen && !this.headless) this.pause(true); if (l) vis(this.clickEl, false); };
  }
  dispose(): void { const g = this.g; g.inp.onKey = () => false; g.inp.onLock = () => {}; g.onCam = () => false; g.inp.unlock(); this.root.remove(); }
  /** Är något fönster öppet? */
  private open(): boolean { return this.inv.on || !!this.cur || this.paused; }
  private relock(): void { if (this.headless) return; if (!this.open() && !this.ended && !this.hud.chatOpen) { this.g.inp.lock(); this.lockT = 0.5; } }
  private show(p: Panel): void { this.shut(false); this.cur = p; this.at = { x: this.g.own.x, z: this.g.own.z }; if (!p.on) p.open(); this.g.inp.unlock(); this.g.sfx.ui('open'); }
  shut(lock = true): void { if (this.inv.on) this.inv.close(); if (this.cur) { this.cur.close(); this.cur = null; } if (lock) this.relock(); }
  private openInv(): void { this.shut(false); this.inv.open(); this.g.inp.unlock(); this.g.sfx.ui('open'); }
  private key(c: string, e: KeyboardEvent): boolean {
    const b = this.g.inp.binds; if (this.hud.chatOpen) return false; if (((e.target instanceof HTMLInputElement && (e.target.type === 'text' || e.target.type === '')) || e.target instanceof HTMLTextAreaElement) && c !== 'Escape') return false; if (this.spy) { if (!e.repeat) { this.spy = 0; vis(this.spyEl, false); } return true; } if (this.wheel.on && c === 'Escape') { this.wheel.close(false); return true; }
    if (c === 'Escape') { if (this.paused) { if (this.ended) return true; this.pause(false); } else if (this.inv.on || this.cur) this.shut(); else if (!this.ended) this.pause(true); return true; }
    if (e.repeat) return this.open(); if (this.inv.on && this.inv.key(c)) return true; if (this.paused || this.ended) return false; if (this.inv.on || this.cur) { if (c === b.inv || (this.cur === this.map && c === b.map) || (this.cur === this.score && c === b.score) || (this.cur && c === b.use)) { this.shut(); return true; } if (this.inv.on && c === b.map) { this.show(this.map); return true; } if (this.cur && c !== b.fwd && c !== b.back && c !== b.left && c !== b.right) return true; }
    return false;
  }
  // ---------- GameUi ----------
  cursor(): 0 | 1 | 2 { if (this.ended || this.paused || this.spy) return 2; if (this.hud.chatOpen) return 2; if (this.inv.on || this.cur || this.wheel.on) return 1; if (!this.headless && !this.g.inp.locked) return 1; return 0; }
  act(a: string): boolean {
    const g = this.g, st = g.s.me?.st ?? 0; switch (a) {
      case 'inv': if (this.inv.on) this.shut(); else if (st === 0 && !this.wheel.on) this.openInv(); return true; case 'map': if (this.cur === this.map) this.shut(); else this.show(this.map); return true; case 'score': this.show(this.score); return true;
      case 'chat': if (this.open()) return true; this.hud.openChat(); g.inp.unlock(); return true; case 'emote': if (st || g.s.me?.car) return true; this.wheel.open('Gester', EMOTES.slice(1).map(([k, n], i) => ({ id: String(i + 1), label: n, g: GL[k] ?? 'star' })), g.inp.binds.emote, (it) => g.cmd('emote', Number(it.id))); return true;
      case 'order': if (st || this.open()) return true; this.wheel.open('Order till laget', ORDERS.filter((q) => !q[3] || q[3] === g.s.team).map(([t, i, x]) => ({ id: t, label: t, g: i, sub: x })), g.inp.binds.order, (it) => g.link.send({ t: 'chat', txt: it.id + '!', all: false })); return true;
      case 'build': { const i = g.s.inv.findIndex((q, j) => j < 6 && !!q && q[0] === 'plan'); if (i < 0) { this.hud.toast('Du har ingen byggritning på bältet', 'bad'); return true; } if (g.p.sel === i) { const o = g.s.inv.findIndex((q, j) => j < 6 && !!q && q[0] === 'hammer'); if (o >= 0) this.sel(o); } else this.sel(i); return true; }
      default: return false;
    }
  }
  private sel(i: number): void { this.g.p.select(i); this.g.cmd('sel', i); this.g.sfx.ui('tick'); }
  chat(m: { from: string; team: number; txt: string; all: boolean }): void { this.hud.chat(m); }
  ev(e: Ev): void {
    this.hud.ev(e); if (e.e === 'ui') { const k = String(e.k), key = String(e.key ?? ''); if (this.spy) return; if (k === 'bench') this.openInv(); else if (k === 'shop' || k === 'trade') { this.shut(false); this.trade.at(k === 'shop' ? 'skrot' : key); this.show(this.trade); } else if (k === 'armory') this.show(this.arm); else if (k === 'board') this.show(this.board); else if (k === 'pc') { this.pc.id = Number(e.id); this.show(this.pc); } else if (k === 'klad') this.show(this.klad); else if (k === 'text') { this.sign.id = Number(e.id); this.show(this.sign); } } else if (e.e === 'over') this.end(Number(e.w));
  }
  aimStart(): boolean {
    const g = this.g, b = g.build; if (b.mode === 'piece') { this.wheel.open('Välj byggdel', PIECE_ORDER.map((k) => { const P = PIECES[k], c = b.cost(pieceCost(k, 0)); return { id: k, label: P.n, ic: 'p:' + k, sub: P.d, cost: c, no: c.some(([, n, a]) => a < n) }; }), g.inp.binds.aim, (it) => { b.kind = it.id as typeof b.kind; b.rot = 0; g.sfx.ui('click'); }, PIECE_ORDER.indexOf(b.kind)); return true; }
    if (b.mode === 'hammer') { const t = b.target; if (!t) return true; const id = t.id, items: WItem[] = []; if (t.t === 'P') { const p = b.piece(); if (!p) return true; for (const q of b.grades()) items.push({ id: 'g' + q.g, label: q.n, ic: 'g:' + q.g, sub: q.g <= p.g ? 'Redan minst så stark' : `${q.hp} i hållfasthet`, cost: q.g <= p.g ? [] : q.cost, no: !q.ok }); items.push({ id: 'fix', label: 'Laga', g: 'wrench', sub: p.hp >= 100 ? 'Hel' : `${Math.round(p.hp)} % kvar`, no: p.hp >= 100 }, { id: 'raze', label: 'Riv', g: 'trash', sub: 'Ger tillbaka en del av materialet' }); } else { const d = g.s.deps.get(id)!; items.push({ id: 'raze', label: 'Plocka upp', g: 'undo', sub: 'Tillbaka till ryggsäcken' }, { id: 'fix', label: 'Laga', g: 'wrench', no: d.hp >= 100, sub: d.hp >= 100 ? 'Hel' : `${Math.round(d.hp)} % kvar` }); if (DEPLOY[d.k]!.use === 'text') items.push({ id: 'text', label: 'Ändra text', g: 'chat' }); }
      this.wheel.open(t.t === 'P' ? `${PIECES[b.piece()!.k as 'wall'].n}, ${GRADES[b.piece()!.g]!.n.toLowerCase()}` : DEPLOY[g.s.deps.get(id)!.k]!.n, items, g.inp.binds.aim, (it) => { if (it.id[0] === 'g') g.cmd('up', id, Number(it.id.slice(1))); else if (it.id === 'text') { this.sign.id = id; this.show(this.sign); } else g.cmd(it.id, id); g.sfx.ui('click'); }); return true; }
    return false;
  }
  aimEnd(): void { /* hjulet stängs i frame() */ }

  frame(dt: number): void {
    const g = this.g, me = g.s.me!, cur = this.cursor(); if (this.wheel.on) { this.wheel.move(g.inp.dx, g.inp.dy); if (!g.inp.down.has(this.wheel.hold)) this.wheel.close(true); else if (g.inp.tap('fire')) this.wheel.close(true); if (me.st) this.wheel.close(false); } if (me.st && (this.inv.on || (this.cur && this.cur !== this.map && this.cur !== this.score))) this.shut(); if (this.cur && this.cur !== this.map && this.cur !== this.score && Math.hypot(g.own.x - this.at.x, g.own.z - this.at.z) > 3.2) this.shut();
    if (g.s.cont && !this.inv.on && !this.paused && me.st === 0 && cur < 2) { if (this.cur) this.shut(false); this.openInv(); } this.hud.hidden = this.paused || !!this.spy || (!!this.cur && this.cur !== this.score); this.hud.menu = this.inv.on || !!this.cur; this.hud.frame(dt, this.hud.menu ? 1 : cur); this.inv.frame(); this.cur?.frame(dt); if (g.s.W.over && !this.ended) this.end(g.s.W.over); if (this.lockT > 0 && (this.lockT -= dt) <= 0 && !g.inp.locked && !this.open() && !this.headless && !this.ended) vis(this.clickEl, true);
  }
  /** Övervakningskamerans bild, anropas efter att spelets kamera räknats fram. */
  spyCam(c: THREE.PerspectiveCamera): boolean { const d = this.spy ? this.g.s.deps.get(this.spy) : null; if (!d) { if (this.spy) { this.spy = 0; vis(this.spyEl, false); } return false; } const sx = Math.sin(d.yaw), sz = Math.cos(d.yaw), w = Math.sin(this.g.t * 0.35) * 0.5; c.position.set(d.x + sx * 0.45, d.y + 0.02, d.z + sz * 0.45); c.up.set(0, 1, 0); c.lookAt(d.x + sx * 6 + sz * w * 6, d.y - 2.2, d.z + sz * 6 - sx * w * 6); c.fov = 82; c.updateProjectionMatrix(); c.updateMatrixWorld(true); return true; }

  // ---------- Paus ----------
  pause(on: boolean): void {
    const g = this.g; if (on === this.paused || (on && this.ended)) return; this.paused = on; this.wheel.close(false); if (on) { this.shut(false); g.inp.unlock(); this.pauseMain(); } vis(this.pauseEl, on); if (g.link.local) { g.link.send({ t: 'pause', on }); g.sfx.mute(on); } if (!on) { g.inp.binds = g.set.binds; this.relock(); }
  }
  private pauseMain(): void { const g = this.g, hl = g.link.host; let sure = !hl; const out: HTMLButtonElement = btn(g.link.local ? 'Spara och avsluta' : 'Lämna matchen', () => { if (!sure) { sure = true; out.querySelector('span')!.textContent = 'Avsluta för alla?'; return; } if (g.link.local) this.host.save(g); setTimeout(() => this.host.leave(), g.link.local ? 350 : 0); }, 'warn', 'x'); const back = (v: HTMLElement, t: string) => set(this.pauseEl, h('div', 'col', h('div', 'pgh', btn('Tillbaka', () => this.pauseMain(), '', 'undo'), h('h1', '', t)), v)); const sv = btn('Spara', () => { this.host.save(g); sv.textContent = 'Sparar'; setTimeout(() => (sv.textContent = 'Sparat'), 600); }, '', 'save'); set(this.pauseEl, h('div', 'modal', h('h2', '', g.link.local ? 'Paus' : 'Meny'), g.link.local ? null : h('span', 'dim', 'Matchen fortsätter medan menyn är öppen.'), btn('Fortsätt', () => this.pause(false), 'pri', 'play'), btn('Inställningar', () => back(settingsView(g.set, g.inp, this.host), 'Inställningar'), '', 'gear'), btn('Så spelar du', () => back(howView(), 'Så spelar du'), '', 'book'), g.link.local ? sv : null, hl ? btn('Bjud in en kompis', () => back(inviteBox(hl, (k) => g.sfx.ui(k), () => { if (this.paused) this.pauseMain(); }), 'Bjud in'), '', 'users') : null, out)); }

  // ---------- Slut ----------
  private end(w: number): void { if (this.ended) return; const g = this.g, win = w === g.s.team; this.shut(false); this.ended = true; g.inp.unlock(); const W = g.s.W; g.sfx.ui('stamp'); set(this.endEl, h('h1', w === 3 ? '' : win ? 'acc' : 'bad', w === 3 ? 'Oavgjort' : win ? 'Ni vann' : 'Ni förlorade'), h('div', 'sub', w === 1 ? 'Norrhamn tillhör de kriminella.' : w === 2 ? 'Lag och ordning råder i Norrhamn.' : 'Ingen gav sig.', '  ', h('span', 'num t1', W.pts[0]), ' mot ', h('span', 'num t2', W.pts[1])), h('div', 'box', scoreTable(g)), h('div', '', btn('Spela igen', () => this.host.again(), 'pri big'), ' ', btn('Till menyn', () => this.host.leave(), 'big'))); (this.endEl.children[2] as HTMLElement).style.width = '56rem'; vis(this.endEl, true); }
}
void kr;
