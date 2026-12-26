/** Fönster i spelet: byhandel, skroten, datorn, vapenförrådet, spaningstavlan, skyltar, kartan och ställningen. */
import { clamp } from '../../shared/math.ts';
import { DEPLOY } from '../../shared/data/build.ts';
import { DELAR, delarna } from '../../shared/data/delar.ts';
import { ARMORY, DEMAND, GUNS, ITEMS, SHOPS, itemName } from '../../shared/data/items.ts';
import type { BaseInfo, ScoreRow, SlotRow } from '../../shared/net/proto.ts';
import type { Game } from '../game/game.ts';
import { btn, cls, dist, fmt, glyph, h, kr, mmss, set, vis } from './dom.ts';
import { icon } from './icons3d.ts';
import { drawMap, type Mark } from './mapview.ts';

export abstract class Panel {
  el = h('div', 'scr'); on = false; protected k = ''; constructor(protected g: Game) { vis(this.el, false); }
  open(): void { this.on = true; this.k = ''; vis(this.el, true); this.frame(0); }
  close(): void { this.on = false; vis(this.el, false); }
  abstract frame(dt: number): void;
  /** Ritar bara om när något ändrats. */
  protected fresh(k: string): boolean { if (this.k === k) return false; this.k = k; return true; }
  protected count(k: string): number { return this.g.p.count(k); }
}
export const hd = (g: string, t: string, sub = '', ...r: (Node | null)[]) => h('div', 'hd', glyph(g), t, h('span', 'sp'), sub ? h('small', '', sub) : null, ...r);
const dem = (v: number) => { const n = Math.round(clamp((v - 0.3) / 0.7, 0, 1) * 5); const e = h('div', 'dem' + (n <= 1 ? ' lo' : n <= 3 ? ' md' : '')); for (let i = 0; i < 5; i++) e.appendChild(h('i', i < Math.max(1, n) ? 'on' : '')); return e; };

/** Byns uppköpare och handelsbod, eller Rostig på skroten. */
export class Trade extends Panel {
  shop = ''; vi = -1; private sellB = h('div', 'box'); private buyB = h('div', 'box');
  constructor(g: Game) { super(g); this.sellB.style.width = '37rem'; this.buyB.style.width = '33rem'; this.el.append(this.sellB, this.buyB); }
  at(key: string): void { const m = this.g.s.m, o = this.g.own; this.shop = key.replace(/^handel-/, ''); this.vi = m.villages.findIndex((v) => v.key === this.shop); if (this.vi < 0 && this.shop !== 'skrot') { this.vi = m.villages.findIndex((v) => Math.hypot(v.buyer.x - o.x, v.buyer.z - o.z) < 9); this.shop = m.villages[this.vi]?.key ?? 'skrot'; } this.open(); }
  /** Varor man bär på som den här byn inte vill ha, och vem som betalar bäst. */
  private nej(D: Record<string, number>): HTMLElement[] {
    const s = this.g.s; return ['bud', 'weed', 'pack', 'moon', 'jewel', 'stolen', 'gold'].filter((k) => this.count(k) && !D[k]).map((k) => { let namn = '', bp = 0; s.m.villages.forEach((q, i) => { const p = (ITEMS[k]?.v ?? 0) * (DEMAND[q.key]?.[k] ?? 0) * (s.eco?.vil[i]?.dem[k] ?? 1); if (p > bp) { bp = p; namn = q.name; } }); const n = itemName(k).toLowerCase(); return h('div', 'card', h('b', '', `Ingen här köper ${n}`), h('div', 'dim', namn ? `${namn} betalar mest just nu, ${kr(bp)} styck.` : 'Torka knopparna först, i en torkställning.')); });
  }
  frame(): void {
    const g = this.g, s = g.s, v = s.m.villages[this.vi], e = s.eco?.vil[this.vi]; const cash = this.count('dirty'), inv = s.inv.map((q) => (q ? `${q[0]}${q[1]}${q[2] ?? ''}` : '')).join(); if (!this.fresh(JSON.stringify([cash, inv, e, s.eco?.rate, s.eco?.bases.map((b) => Math.round(b.ev))]))) return; const rep = e?.rep ?? 0;
    if (v) {
      const D = DEMAND[v.key]!, o = e?.order; const keys = Object.keys(D).filter((k) => k !== 'usb'); const unit = (k: string) => (ITEMS[k]?.v ?? 0) * D[k]! * (e?.dem[k] ?? 1) * (1 + Math.min(10, rep) * 0.015); const row = (k: string) => { const n = this.count(k), u = unit(k), bonus = !!o && o.k === k && n >= o.n; const sell = (m: number) => () => { g.cmd('sell', k, m); g.sfx.ui('click'); }; const e2 = h('div', 'it', icon(k), h('div', 'm', h('b', '', itemName(k), n ? h('span', 'dim num', `  ${fmt(n)}`) : ''), h('small', '', `${kr(u)} styck`, bonus ? h('span', 'good', `  +${Math.round(o!.bonus * 100)} % på beställningen`) : null), dem(e?.dem[k] ?? 1)), n ? h('div', '', btn('1', sell(1), 'sm'), ' ', n > 3 ? btn('Hälften', sell(Math.floor(n / 2)), 'sm') : null, ' ', btn('Allt', sell(n), 'sm pri')) : null); if (!n) e2.style.opacity = '.5'; return e2; };
      let usb = 0; for (const q of s.inv) if (q && q[0] === 'usb' && q[2]) usb += Number(q[2]); const usbRow = D.usb ? h('div', 'it', icon('usb'), h('div', 'm', h('b', '', 'NORR på plånbok', usb ? h('span', 'dim num', `  ${usb.toFixed(2).replace('.', ',')}`) : ''), h('small', '', `${kr((s.eco?.rate ?? 0) * D.usb * (1 + Math.min(10, rep) * 0.01))} per mynt`)), usb ? btn('Sälj allt', () => g.cmd('sell', 'usb', 1), 'sm pri') : null) : null; if (usbRow && !usb) usbRow.style.opacity = '.5'; const L = keys.sort((a, b) => (this.count(b) ? 1 : 0) - (this.count(a) ? 1 : 0) || unit(b) - unit(a)); const stars = h('div', 'dem'); for (let i = 0; i < 10; i++) stars.appendChild(h('i', i < Math.round(rep) ? 'on' : ''));
      set(this.sellB, hd('cash', v.name, `Du har ${kr(cash)}`), h('div', 'kv', h('span', '', 'Förtroende'), stars), ...this.nej(D), o ? h('div', 'card', h('b', '', `Beställning: ${o.n} × ${itemName(o.k).toLowerCase()}`), h('div', 'dim', `Lämna allt på en gång för ${Math.round(o.bonus * 100)} % extra. ${mmss(o.t)} kvar.`)) : null, h('div', 'lst', ...(usb ? [usbRow, ...L.map(row)] : [...L.map(row), usbRow])), h('p', 'dim', 'Priset sjunker när du säljer mycket av samma vara och stiger igen efter några minuter.')); (this.sellB.lastChild as HTMLElement).style.marginTop = '.8rem'; for (const c of this.sellB.querySelectorAll('.card,.kv')) (c as HTMLElement).style.marginBottom = '.7rem';
    } else {
      const b = (s.eco?.bases ?? []).filter((q) => q.state !== 'raid' && q.ev > 0).sort((p, q) => q.ev - p.ev)[0]; set(this.sellB, hd('skull', 'Rostig', `Du har ${kr(cash)}`), h('div', 'card', h('b', '', '"Jag känner en på stationen."'), h('div', 'dim', b ? `Polisen har ${Math.round(b.ev)} bevis mot er. Rostig kan få 30 av dem att försvinna.` : 'Polisen har inget på er just nu. Kom tillbaka när det bränns.')), btn('Låt en pärm försvinna, 6 000 kr', () => g.cmd('bribe'), 'pri')); (this.sellB.querySelector('.btn') as HTMLButtonElement).disabled = !b || cash < 6000; (this.sellB.lastChild as HTMLElement).style.marginTop = '.8rem';
    }
    const S = SHOPS[this.shop]; if (!S) { vis(this.buyB, false); return; } vis(this.buyB, true); const cut = 1 - Math.min(0.15, rep * 0.015); set(this.buyB, hd('cart', v ? 'Handelsboden' : 'Under disken', cut < 0.995 ? `${Math.round((1 - cut) * 100)} % rabatt` : ''), h('div', 'lst', ...S.sells.map(([k, n, p], i) => { const c = Math.round(p * cut), buy = (m: number) => () => { g.cmd('buy', this.shop, i, m); g.sfx.ui('click'); }; const b1 = btn(kr(c), buy(1), 'sm pri'), b5 = btn('× 5', buy(5), 'sm'); b1.disabled = cash < c; b5.disabled = cash < c * 5; return h('div', 'it', icon(k), h('div', 'm', h('b', '', itemName(k), n > 1 ? h('span', 'dim num', ` × ${n}`) : ''), h('small', '', ITEMS[k]?.d ?? ''), delRad(s.inv, k)), GUNS[k] || DELAR[k] ? null : b5, b1); })));
  }
}

/** Datorn: kurs, plånbok, riggar och kameror. */
export class PcPanel extends Panel {
  id = 0; private box = h('div', 'pcs pe'); private cv = h('canvas'); spy: (id: number) => void = () => {};
  constructor(g: Game) { super(g); this.el.append(this.box); }
  frame(): void {
    const g = this.g, s = g.s, e = s.eco; if (!e) return; const rigs = [...s.deps.values()].filter((d) => d.k === 'rig' && d.team === s.team), cams = [...s.deps.values()].filter((d) => d.k === 'cam' && d.team === s.team && d.p > 0.4), usb = s.inv.some((q) => q && q[0] === 'usb' && !q[2]); if (!this.fresh(JSON.stringify([Math.round(e.coins * 1000), e.rate, usb, rigs.map((d) => [d.id, Math.round(d.heat ?? 0), d.n?.gpu, d.p, d.v]), cams.length]))) return;
    const H = e.hist.length > 1 ? e.hist : [e.rate, e.rate], up = H[H.length - 1]! >= H[Math.max(0, H.length - 6)]!; const sell = (f: number) => () => { g.cmd('coin', 'net', Math.floor(e.coins * f * 1000) / 1000); g.sfx.ui('click'); }; const v = Math.round(e.coins * e.rate); const perMin = rigs.reduce((a, d) => a + (d.p > 0 ? (d.n?.gpu ?? 0) * 0.4 * d.p * ((d.heat ?? 0) < 60 ? 1 : (d.heat ?? 0) < 80 ? 0.6 : 0.25) : 0), 0); const B = [btn('Sälj 25 %', sell(0.25), 'sm'), btn('Sälj hälften', sell(0.5), 'sm'), btn('Sälj allt', sell(1), 'sm'), btn('Flytta till plånbok', () => g.cmd('coin', 'usb', e.coins), 'sm')]; B.forEach((b, i) => { b.disabled = e.coins < 0.01 || (i === 3 && !usb); });
    set(this.box, h('div', 'kv', h('h2', '', 'NORR/SEK'), h('span', 'big', `${fmt(e.rate)} kr `, h('span', up ? 'good' : 'bad', up ? '▲' : '▼'))), h('div', '', this.cv), h('div', 'row', h('div', '', h('div', '', 'I gemensam plånbok'), h('div', 'big', e.coins.toFixed(3).replace('.', ',')), h('div', '', `värt ${kr(v)}`)), h('div', '', h('div', '', 'Riggarna ger'), h('div', 'big', perMin.toFixed(2).replace('.', ',')), h('div', '', 'mynt i minuten')), h('div', '', ...(rigs.length ? rigs.map((d, i) => h('div', (d.heat ?? 0) > 60 ? 'bad' : '', `Rigg ${i + 1}: ${d.n?.gpu ?? 0} kort, ${d.heat ?? 0} grader${d.p < 0.05 ? ', ingen ström' : d.v ? '' : ', inget nät'}`)) : ['Ingen rigg är kopplad till nätet']))), h('div', 'row', ...B), h('p', '', 'Försäljning på nätet ger 82 % av kursen och kan spåras hit. Byarna tar emot plånböcker utan frågor.'), cams.length ? h('div', 'row', ...cams.slice(0, 5).map((c, i) => btn(`Kamera ${i + 1}`, () => this.spy(c.id), 'sm', 'eye'))) : null); (this.box.children[4] as HTMLElement).style.marginTop = '1rem'; this.chart(H);
  }
  private chart(H: number[]): void { const c = this.cv, r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = (c.width = Math.max(200, Math.round(r.width * d))), Q = (c.height = Math.max(80, Math.round(r.height * d))), x = c.getContext('2d')!; const lo = Math.min(...H) * 0.985, hi = Math.max(...H) * 1.015; x.strokeStyle = 'rgba(120,255,190,.14)'; x.lineWidth = d; x.fillStyle = 'rgba(160,255,210,.6)'; x.font = `500 ${12 * d}px 'Chakra Petch'`; for (let i = 0; i <= 3; i++) { const y = Q * (0.08 + 0.84 * (i / 3)); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); x.fillText(fmt(hi + (lo - hi) * (i / 3)), 6 * d, y - 4 * d); } const px = (i: number) => W * 0.09 + (i / (H.length - 1)) * W * 0.89, py = (v: number) => Q * (0.08 + 0.84 * ((hi - v) / (hi - lo || 1))); x.beginPath(); H.forEach((v, i) => (i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v)))); x.strokeStyle = '#7dffc0'; x.lineWidth = 2.5 * d; x.lineJoin = 'round'; x.stroke(); x.lineTo(px(H.length - 1), Q); x.lineTo(px(0), Q); x.closePath(); const g = x.createLinearGradient(0, 0, 0, Q); g.addColorStop(0, 'rgba(90,255,180,.28)'); g.addColorStop(1, 'rgba(90,255,180,0)'); x.fillStyle = g; x.fill(); }
}

/** Raden under en vapendel: vilka av ens egna vapen den passar på. */
function delRad(inv: SlotRow[], k: string): HTMLElement | null {
  const D = DELAR[k]; if (!D) return null; const har = inv.filter((q): q is Exclude<SlotRow, 0> => !!q && D.till.includes(q[0])), fri = har.filter((q) => !delarna(q[3]).some((d) => d.p === D.p)), namn = (L: typeof har) => [...new Set(L.map((q) => itemName(q[0])))].join(', '); return fri.length ? h('small', 'good', 'Passar på ' + namn(fri)) : har.length ? h('small', '', `Platsen är upptagen på ${namn(har)}`) : h('small', '', 'Passar inget vapen du bär');
}
/** Hyllorna i vapenförrådet, efter sakens sort. */
const HYLLOR: [string, (k: string) => boolean][] = [['Vapen', (k) => !!GUNS[k]], ['Vapendelar', (k) => !!DELAR[k]], ['Ammunition', (k) => ITEMS[k]?.cat === 'ammo'], ['Skydd och förband', (k) => /^(vest|bandage|medkit|energy|bag)/.test(k)], ['Utrustning', () => true]];

/** Polisens vapenförråd. */
export class ArmoryPanel extends Panel {
  private box = h('div', 'box'); constructor(g: Game) { super(g); this.box.style.width = '64rem'; this.el.append(this.box); }
  /** det som "Nästa steg" vill att man köper */ vill: () => string = () => '';
  frame(): void {
    const s = this.g.s, b = s.eco?.budget ?? 0, v = this.vill(), inv = s.inv.filter((q) => q && GUNS[q[0]]).join('|'); if (!this.fresh(b + v + inv)) return; const L = h('div', 'lst for2'), kvar = ARMORY.map((r, i) => ({ k: r[0], n: r[1], p: r[2], i }));
    const rad = ({ k, n, p, i }: (typeof kvar)[number]): HTMLElement => { const kop = () => { this.g.cmd('arm', i); this.g.sfx.ui('click'); }, q = btn(kr(p), () => {}, 'sm pri'); q.disabled = b < p; const e = h('div', 'it' + (k === v ? ' vill' : ''), icon(k), h('div', 'm', h('b', '', itemName(k), n > 1 ? h('span', 'dim num', ` × ${n}`) : ''), h('small', '', ITEMS[k]?.d ?? ''), delRad(s.inv, k)), q); if (b >= p) e.onclick = kop; return e; };
    const forst = kvar.findIndex((r) => r.k === v), ut: HTMLElement[] = []; if (forst >= 0) ut.push(rad(kvar.splice(forst, 1)[0]!)); for (const [namn, ok] of HYLLOR) { const D = kvar.filter((r) => ok(r.k)); if (!D.length) continue; for (const d of D) kvar.splice(kvar.indexOf(d), 1); ut.push(h('h4', 'hylla', namn), ...D.map(rad)); }
    const rull = this.box.querySelector('.lst')?.scrollTop ?? 0; set(L, ...ut); set(this.box, hd('badge', 'Vapenförrådet', `Anslag ${kr(b)}`), L, h('p', 'dim', 'Anslaget växer med tiden och när ni löser uppdrag, griper efterlysta och lämnar in beslag.')); (this.box.lastChild as HTMLElement).style.marginTop = '.8rem'; L.scrollTop = rull;
  }
}

const SRC: Record<string, string> = { lukt: 'Lukt', värme: 'Värmebilder', el: 'Elstöld', ljud: 'Motorljud', tips: 'Tips', vittnen: 'Vittnen', gripanden: 'Gripanden', krypto: 'Kryptospår', syn: 'Iakttagelser', drönare: 'Drönarbilder', kunder: 'Kunder i luckan' };
/** Spaningstavlan på stationen. */
export class BoardPanel extends Panel {
  private box = h('div', 'box'); constructor(g: Game) { super(g); this.box.style.width = '58rem'; this.el.append(this.box); }
  frame(): void {
    const g = this.g, e = g.s.eco; if (!e) return; if (!this.fresh(JSON.stringify([e.bases.map((b) => [b.id, Math.round(b.ev), b.state, Math.round(b.t), b.src]), e.calls.map((c) => [c.id, Math.round(c.t / 5)])]))) return;
    const base = (b: BaseInfo) => { const i = h('i'); i.style.transform = `scaleX(${clamp(b.ev / 60, 0, 1)})`; if (b.ev >= 60) i.style.background = 'var(--good)'; const bt = btn(b.state === 'ready' ? 'Begär husrannsakan' : b.state === 'wait' ? `Klar om ${mmss(b.t)}` : b.state === 'raid' ? `Razzia pågår, ${mmss(b.t)}` : `${Math.round(b.ev)} av 60 bevis`, () => { g.cmd('warrant', b.id); g.sfx.ui('stamp'); }, 'pri'); bt.disabled = b.state !== 'ready'; const S = Object.entries(b.src).filter(([, n]) => n >= 1).sort((p, q) => q[1] - p[1]); return h('div', 'card', h('div', 'kv', h('b', '', `Misstänkt adress, ${this.where(b.x, b.z)}`), bt), h('div', 'bar', i), h('div', 'dim', S.length ? S.map(([k, n]) => `${SRC[k] ?? k} ${Math.round(n)}`).join('   ') : 'Inga detaljer än')); };
    const C = e.calls.map((c) => h('div', 'it', glyph('warn'), h('div', 'm', h('b', '', c.txt), h('small', '', `${dist(Math.hypot(c.x - g.own.x, c.z - g.own.z))} bort`)), h('span', 'num', mmss(c.t)))); for (const q of C) (q.firstChild as SVGElement).setAttribute('style', 'font-size:1.8rem;color:var(--tape);margin:.4rem');
    set(this.box, hd('eye', 'Spaningstavlan', ''), h('div', 'lst', ...(e.bases.length ? e.bases.map(base) : [h('div', 'card', h('b', '', 'Inga misstänkta adresser än'), h('div', 'dim', 'Kör i skogarna runt stan. Lukt, el och ljus lämnar spår. Fråga ut folk i byarna och svep med värmekameran eller flyg drönaren över hus du hittar.'))]), h('div', 'hd', 'Uppdrag i stan'), ...(C.length ? C : [h('span', 'dim', 'Lugnt just nu')])));
  }
  private where(x: number, z: number): string { const m = this.g.s.m; const v = [...m.villages].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]!; const d = Math.hypot(v.x - x, v.z - z), t = Math.hypot(x, z - 90); return d < 110 && d < t ? `nära ${v.name}` : t < 160 ? 'strax utanför stan' : z < 0 ? 'norra skogarna' : 'utmed kusten'; }
}

/** Texten på en neonskylt. */
export class SignPanel extends Panel {
  id = 0; private inp = h('input', 'fld'); done: () => void = () => {};
  constructor(g: Game) { super(g); this.inp.maxLength = 14; this.inp.placeholder = 'Högst 14 tecken'; const go = () => { this.g.cmd('text', this.id, this.inp.value); this.done(); }; this.inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') this.done(); }); this.el.append(h('div', 'modal', h('h2', '', 'Neonskylt'), this.inp, btn('Tänd skylten', go, 'pri'))); }
  override open(): void { super.open(); this.inp.value = this.g.s.deps.get(this.id)?.txt ?? ''; setTimeout(() => this.inp.select(), 0); }
  frame(): void { /* inget att uppdatera */ }
}

/** Stora kartan. */
export class MapPanel extends Panel {
  private cv = h('canvas'); private side = h('div', 'mapi'); private tit = h('div', 'mapt'); private v = { x: 0, z: 40, s: 2, a: 0 }; private hov = ''; private px = 0; private py = 0; private drag = false; ms: () => Mark[] = () => []; private follow = true; private sideK = '';
  constructor(g: Game) {
    super(g); const w = h('div', 'mapw', this.cv, this.tit, this.side); this.el.append(w); const c = this.cv; c.addEventListener('pointerdown', (e) => { this.drag = true; this.px = e.clientX; this.py = e.clientY; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointerup', () => { this.drag = false; }); c.addEventListener('pointermove', (e) => { const d = this.dpr(), r = c.getBoundingClientRect(); if (this.drag) { this.follow = false; this.v.x -= ((e.clientX - this.px) * d) / this.v.s; this.v.z -= ((e.clientY - this.py) * d) / this.v.s; this.px = e.clientX; this.py = e.clientY; this.lim(); } const x = (e.clientX - r.left) * d, y = (e.clientY - r.top) * d; let b = 22 * d; this.hov = ''; for (const m of this.ms()) { const q = Math.hypot((m.x - this.v.x) * this.v.s + c.width / 2 - x, (m.z - this.v.z) * this.v.s + c.height / 2 - y); if (q < b) { b = q; this.hov = m.id; } } });
    c.addEventListener('wheel', (e) => { e.preventDefault(); const d = this.dpr(), r = c.getBoundingClientRect(), x = (e.clientX - r.left) * d - c.width / 2, y = (e.clientY - r.top) * d - c.height / 2, k = Math.exp(-Math.sign(e.deltaY) * 0.18), s = clamp(this.v.s * k, this.minS(), 9 * d); this.v.x += x / this.v.s - x / s; this.v.z += y / this.v.s - y / s; this.v.s = s; this.follow = false; this.lim(); }, { passive: false }); c.addEventListener('dblclick', (e) => { const d = this.dpr(), r = c.getBoundingClientRect(); const X = ((e.clientX - r.left) * d - c.width / 2) / this.v.s + this.v.x, Z = ((e.clientY - r.top) * d - c.height / 2) / this.v.s + this.v.z; this.g.cmd('ping', X, this.g.s.col.height(X, Z) + 0.5, Z); }); c.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  private dpr(): number { return Math.min(2, devicePixelRatio || 1); }
  private minS(): number { return Math.min(this.cv.width, this.cv.height) / 620; }
  private lim(): void { this.v.x = clamp(this.v.x, -290, 290); this.v.z = clamp(this.v.z, -290, 290); }
  override open(): void { super.open(); this.sideK = ''; const c = this.cv, r = c.getBoundingClientRect(), d = this.dpr(); c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); this.v.s = Math.max(this.minS() * 1.02, c.height / 560); this.v.x = this.v.z = 0; this.follow = false; if (this.v.s * 600 < c.height) this.v.s = c.height / 600; this.v.z = 0; }
  frame(): void {
    const g = this.g, c = this.cv, r = c.getBoundingClientRect(), d = this.dpr(), w = Math.round(r.width * d), hh = Math.round(r.height * d); if (!w) return; if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; } if (this.follow) { this.v.x = g.own.x; this.v.z = g.own.z; } drawMap(c.getContext('2d')!, w, hh, this.v, this.ms(), { x: g.own.x, z: g.own.z, yaw: g.carB ? g.carB.yaw : g.cam.yaw }, g.t, { u: Math.max(d * 0.95, hh / 1000), hover: this.hov, labels: true }); this.panel();
  }
  private panel(): void {
    const s = this.g.s, e = s.eco; if (!e) return; const cop = s.team === 2; const k = JSON.stringify([e.vil.map((v) => [v.order, Object.values(v.dem).map((q) => Math.round(q * 10))]), e.ext.map((x) => [x.st, Math.round(x.t)]), e.bases.map((b) => [Math.round(b.ev), b.state, Math.round(b.t)]), e.calls.length]); if (this.sideK === k) return; this.sideK = k; set(this.tit, h('b', '', 'Norrhamn'), h('div', 'dim', 'Dra för att flytta, hjulet zoomar, dubbelklicka för att markera åt laget'));
    if (cop) { set(this.side, h('div', 'box', hd('eye', 'Spaning'), ...(e.bases.length ? e.bases.map((b) => h('div', 'kv', h('span', '', b.state === 'raid' ? 'Razzia pågår' : 'Misstänkt adress'), h('b', 'num', b.state === 'raid' ? mmss(b.t) : `${Math.round(b.ev)} av 60`))) : [h('span', 'dim', 'Inga adresser än')])), h('div', 'box', hd('warn', 'Uppdrag'), ...(e.calls.length ? e.calls.map((c) => h('div', 'kv', h('span', '', c.txt), h('b', 'num', mmss(c.t)))) : [h('span', 'dim', 'Lugnt just nu')]))); return; }
    const V = s.m.villages.map((v, i) => { const q = e.vil[i]!, D = DEMAND[v.key]!; const L = Object.entries(D).map(([k2, m]) => [k2, k2 === 'usb' ? m * e.rate : (ITEMS[k2]?.v ?? 0) * m * (q.dem[k2] ?? 1)] as const).sort((a, b) => D[b[0]]! * (q.dem[b[0]] ?? 1) - D[a[0]]! * (q.dem[a[0]] ?? 1)); return h('div', 'box', hd('house', v.name, dist(Math.hypot(v.x - this.g.own.x, v.z - this.g.own.z))), q.order ? h('div', 'good', `Vill ha ${q.order.n} × ${itemName(q.order.k).toLowerCase()}, +${Math.round(q.order.bonus * 100)} %, ${mmss(q.order.t)}`) : null, h('div', 'cost', ...L.slice(0, 5).map(([k2, p]) => h('span', '', icon(k2), h('b', 'num', fmt(p)))))); });
    set(this.side, h('div', 'box', hd('boat', 'Transporter'), ...s.m.extracts.map((x, i) => { const q = e.ext[i]!; return h('div', 'kv', h('span', '', x.name), h('b', q.st === 'here' ? 'good' : '', q.st === 'here' ? `Här, ${mmss(q.t)}` : q.st === 'called' ? `Kommer ${mmss(q.t)}` : q.st === 'cool' ? `Tillbaka ${mmss(q.t)}` : 'Ring in på plats')); })), ...V);
  }
}

export function scoreTable(g: Game, mvp = false): HTMLElement {
  const S = [...g.s.score].sort((a, b) => a.team - b.team || b.earn + b.seized * 400 - a.earn - a.seized * 400), T = (tm: number, t: string, f: [string, (r: ScoreRow) => string | number][]) => h('table', 'tbl', h('tr', '', h('th', '', t), ...f.map(([n]) => h('th', '', n))), ...S.filter((r) => r.team === tm).map((r) => h('tr', r.id === g.s.id ? 'me' : '', h('td', '', r.name, r.bot ? h('span', 'dim', ' bot') : ''), ...f.map(([, q]) => h('td', 'num', q(r)))))); void mvp;
  return h('div', '', T(1, 'Kriminella', [['Tjänat', (r) => kr(r.earn)], ['Rån', (r) => r.heist], ['Byggt', (r) => r.built], ['Fällda', (r) => r.down], ['Döda', (r) => r.deaths]]), h('div', '', '\u00a0'), T(2, 'Poliser', [['Beslag', (r) => r.seized], ['Gripna', (r) => r.arr], ['Fällda', (r) => r.down], ['Döda', (r) => r.deaths]]));
}
export class ScorePanel extends Panel { private box = h('div', 'box'); constructor(g: Game) { super(g); this.box.style.width = '56rem'; this.el.append(this.box); } frame(): void { const W = this.g.s.W; if (!this.fresh(JSON.stringify([this.g.s.score, W.pts]))) return; set(this.box, h('div', 'hd', glyph('trophy'), W.mode === 'sandbox' ? 'Ställning' : `Först till ${W.target}`, h('span', 'sp'), h('b', 'num t1', W.pts[0]), h('span', 'dim', 'mot'), h('b', 'num t2', W.pts[1])), scoreTable(this.g)); } }
void cls; void DEPLOY;
