/** Vapenrutan i ryggsäcken: stor bild av vapnet, en plats för varje del och siffror som visar vad delarna gör. */
import { DELAR, delarna, harPlats, ihop, koda, passar, PLATSER, PLATSNAMN, vapen, yta, type DelDef, type Plats, type Vapen, type Verkan } from '../../shared/data/delar.ts';
import { GUNS, itemName } from '../../shared/data/items.ts';
import type { SlotRow } from '../../shared/net/proto.ts';
import type { Game } from '../game/game.ts';
import { fasten } from '../models/vapendelar.ts';
import { cls, glyph, h, set, txt, vis } from './dom.ts';
import { foto, fotoPunkt, setIcon } from './icons3d.ts';

const tal = (v: number, n = 1): string => v.toFixed(n).replace('.', ',');
/** Träffbilden i centimeter på 25 meters håll. */
const cm = (a: number): number => Math.tan(a) * 2500;
interface Rad { n: string; v: (g: Vapen) => number; s: (v: number, g: Vapen) => string; /** 1 = mer är bättre, -1 = mindre är bättre */ b: 1 | -1 }
const RADER: Rad[] = [
  { n: 'Skada', v: (g) => g.dmg * g.pellets, s: (v, g) => (g.pellets > 1 ? `${g.pellets} × ${tal(g.dmg, g.dmg % 1 ? 1 : 0)}` : tal(v, v % 1 ? 1 : 0)), b: 1 },
  { n: 'Magasin', v: (g) => g.mag, s: (v) => `${v} skott`, b: 1 },
  { n: 'Räckvidd', v: (g) => g.r0, s: (v) => `${Math.round(v)} m`, b: 1 },
  { n: 'Spridning, siktat', v: (g) => cm(g.ads), s: (v) => `${v < 9.5 ? tal(v) : Math.round(v)} cm`, b: -1 },
  { n: 'Spridning, höften', v: (g) => cm(g.hip), s: (v) => `${Math.round(v)} cm`, b: -1 },
  { n: 'Rekyl', v: (g) => g.rv * 57.3, s: (v) => `${tal(v)}°`, b: -1 },
  { n: 'Tid att ladda om', v: (g) => g.reload * (g.shell ? g.mag : 1), s: (v) => `${tal(v)} s`, b: -1 },
  { n: 'Hörs på håll', v: (g) => g.loud, s: (v) => `${Math.round(v)} m`, b: -1 },
];
/** Skalan för varje stapel: från det sämsta till det bästa bland alla vapen. Roten gör att små tal också syns. */
const SKALA = RADER.map((r) => { const L = Object.keys(GUNS).filter((k) => k !== 'taser').flatMap((k) => [r.v(vapen(k)!), ...Object.values(DELAR).filter((d) => passar(k, d.k)).map((d) => r.v(vapen(k, d.c)!))]); return [Math.min(...L), Math.max(...L)] as const; });
const stapel = (i: number, v: number): number => { const [a, b] = SKALA[i]!, t = Math.sqrt(Math.max(0, Math.min(1, (v - a) / (b - a || 1)))); return 0.06 + 0.94 * (RADER[i]!.b > 0 ? t : 1 - t); };

/** Det en del gör, i ord och procent. bra = grönt. */
const ORD: [keyof Verkan, string, 1 | -1][] = [['ads', 'Spridning, siktat', -1], ['hip', 'Spridning, höften', -1], ['rek', 'Rekyl', -1], ['adsT', 'Tid att sikta', -1], ['loud', 'Ljud', -1], ['dmg', 'Skada', 1], ['r', 'Räckvidd', 1], ['reload', 'Tid att ladda om', -1], ['draw', 'Tid att dra', -1]];
export function delRader(k: string): HTMLElement[] {
  const D = DELAR[k]; if (!D) return []; const o: HTMLElement[] = []; if (D.plus) o.push(h('div', 'pl', D.plus)); if (D.p === 'mag') o.push(h('div', 'pl', 'Hälften fler skott i magasinet')); for (const [q, n, b] of ORD) { const f = D.v[q]; if (f === undefined || f === 1) continue; const p = Math.round((f - 1) * 100); o.push(h('div', 'tr', h('span', '', n), h('span', 'num ' + (p > 0 === b > 0 ? 'good' : 'bad'), `${p > 0 ? '+' : '−'}${Math.abs(p)} %`))); } if (D.minus) o.push(h('div', 'mi', D.minus)); o.push(h('p', 'pa', `Sitter på: ${D.till.map(itemName).join(', ')}`)); return o;
}

/** Var rutorna står runt bilden, i andelar av den, och åt vilket håll linjen går ut. */
const VAR: Record<Plats, [number, number]> = { sikte: [0.5, 0], pipa: [0, 0], mag: [1, 1], under: [0.22, 1] };
const B = 27, H = 21.5, RUTA = 4.75, BB = 25, BH = 9.4, BY = 6.05;
interface Plt { p: Plats; i: number; el: HTMLElement; ic: HTMLElement; na: HTMLElement; lin: SVGPathElement; rng: SVGCircleElement; x: number; y: number }
export class VapenRuta {
  el = h('div', 'box vr'); private vald: { A: number; i: number } | null = null; /** rutan som visas just nu */ mal: { A: number; i: number } | null = null; private pl: Plt[] = []; private namn = h('span'); private und = h('small'); private bild = h('img', 'vb'); private rader: { v: HTMLElement; a: HTMLElement; d: HTMLElement; m: HTMLElement }[] = []; private k = ''; private tomt = h('p', 'dim vt');
  constructor(private g: Game) {
    const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', `0 0 ${B} ${H}`); sv.setAttribute('class', 'vl'); const yta0 = h('div', 'vy', this.bild); yta0.appendChild(sv); this.bild.alt = '';
    for (const [i, p] of PLATSER.entries()) { const [fx, fy] = VAR[p], x = fx * (B - RUTA), y = fy * (H - RUTA), ic = h('i', 'ic'); ic.style.visibility = 'hidden'; const na = h('span', 'vn' + (fy ? ' ne' : ''), PLATSNAMN[p]), el = h('div', 'slot vs', glyph('plus', 'gh'), ic, na); el.dataset.a = '2'; el.dataset.i = String(i); el.style.left = x + 'rem'; el.style.top = y + 'rem'; yta0.appendChild(el); const lin = document.createElementNS(NS, 'path'), rng = document.createElementNS(NS, 'circle'); rng.setAttribute('r', '.32'); sv.append(lin, rng); this.pl.push({ p, i, el, ic, na, lin, rng, x, y }); }
    const T = h('div', 'vd'); for (const r of RADER) { const v = h('span', 'num'), a = h('i', 'a'), d = h('i', 'd'), m = h('i', 'm'); T.append(h('div', 'vk', h('span', '', r.n), v, h('div', 'vm', a, d, m))); this.rader.push({ v, a, d, m }); }
    this.el.append(h('div', 'hd', glyph('gun'), this.namn, h('span', 'sp'), this.und), yta0, this.tomt, T); vis(this.el, false);
  }
  private rad(c: { A: number; i: number } | null): SlotRow { if (!c) return 0; const s = this.g.s; return (c.A ? (s.cont ? s.cont.s[c.i] : 0) : s.inv[c.i]) || 0; }
  /** Visar vapnet i en ruta, om det är ett vapen som kan ha delar. */
  valj(c: { A: number; i: number }): boolean { const q = this.rad(c); if (!q || !GUNS[q[0]] || q[0] === 'taser') return false; this.vald = { A: c.A, i: c.i }; return true; }
  glom(): void { this.vald = null; }
  /** Delen på plats i, som om den låg i en vanlig ruta. */
  del(i: number): SlotRow { const q = this.rad(this.mal); if (!q) return 0; const D = delarna(q[3]).find((d) => d.p === PLATSER[i]); return D ? [D.k, 1] : 0; }
  cell(i: number): { el: HTMLElement } | undefined { return this.pl[i]; }
  /** Skruvar av delen på plats i. */
  av(i: number): void { if (this.mal && this.del(i)) { this.g.cmd('lossa', this.mal.A, this.mal.i, i); this.g.sfx.ui('slot'); } }
  /** Klick på en plats: delen tas av, eller så hämtas en som passar ur ryggsäcken. */
  klick(i: number): void { if (this.del(i)) { this.av(i); return; } const q = this.rad(this.mal), p = PLATSER[i]; if (!q || !this.mal) return; const j = this.g.s.inv.findIndex((s) => !!s && DELAR[s[0]]?.p === p && passar(q[0], s[0])); if (j >= 0) this.pa(0, j); }
  /** Sätter delen i ruta (A, i) på vapnet som visas. */
  pa(A: number, i: number): void { if (!this.mal) return; this.g.cmd('mv', A, i, this.mal.A, this.mal.i, 0); this.g.sfx.ui('slot'); }
  /** Vad som passar på en tom plats, till rutan vid pekaren. */
  tips(i: number): HTMLElement[] { const q = this.rad(this.mal), p = PLATSER[i]; if (!q || !p) return []; const L = Object.values(DELAR).filter((d) => d.p === p && passar(q[0], d.k)).map((d) => itemName(d.k)); return [h('b', '', PLATSNAMN[p]), h('p', '', 'Här passar: ' + L.join(', ') + '.'), h('p', '', this.g.s.team === 2 ? 'Delar köps i vapenskåpet på stationen.' : 'Delar görs vid en arbetsbänk, köps i Tallmo eller hittas i lådor och på poliser.')]; }

  /** prova = delen man pekar på eller drar: siffrorna visar vad den skulle göra. */
  frame(prova: string): void {
    const s = this.g.s; let m: { A: number; i: number } | null = this.vald; const ok = (c: { A: number; i: number } | null): boolean => { const q = this.rad(c); return !!q && !!GUNS[q[0]] && q[0] !== 'taser'; }; if (!ok(m)) { this.vald = null; const h0 = { A: 0, i: this.g.p.sel }; const j = s.inv.findIndex((q) => !!q && !!GUNS[q[0]] && q[0] !== 'taser'); m = ok(h0) ? h0 : j >= 0 ? { A: 0, i: j } : null; } this.mal = m; vis(this.el, !!m); if (!m) { this.k = ''; return; }
    const q = this.rad(m) as Exclude<SlotRow, 0>, D: DelDef | undefined = DELAR[prova], L = delarna(q[3]), kan = !!D && passar(q[0], D.k) && !L.includes(D), id = [q[0], q[3] ?? '', q[2] ?? 0, m.A, m.i, m.i === this.g.p.sel, prova].join(); if (id === this.k) return; this.k = id;
    const nu = vapen(q[0], q[3])!, bas = vapen(q[0])!, ny = kan ? vapen(q[0], koda([...L.filter((x) => x.p !== D!.p), D!], yta(q[3])))! : null; txt(this.namn, itemName(q[0])); txt(this.und, `${q[2] ?? 0} av ${nu.mag} skott`);
    const nk = ihop(q[0], q[3]), W = 1000, Hp = Math.round((W * BH) / BB), u = foto(nk, W, Hp, false); if (u && this.bild.src !== u) this.bild.src = u; const F = fasten(q[0], q[3]);
    for (const p of this.pl) { const har = harPlats(q[0], p.p), d = L.find((x) => x.p === p.p); vis(p.el, har); p.lin.style.display = p.rng.style.display = har ? '' : 'none'; if (!har) continue; setIcon(p.ic, d ? d.k : ''); cls(p.el, 'full', !!d); cls(p.el, 'pass', kan && D!.p === p.p); const f = fotoPunkt(nk, W, Hp, F[p.p][0], F[p.p][1]), X = (B - BB) / 2 + f[0] * BB, Y = BY + f[1] * BH, ned = VAR[p.p][1] > 0, x0 = Math.max(p.x + 0.5, Math.min(p.x + RUTA - 0.5, X)), y0 = ned ? p.y : p.y + RUTA, y1 = ned ? Math.max(Y + 1, y0 - 1.5) : Math.min(Y - 1, y0 + 1.5); p.lin.setAttribute('d', `M${x0} ${y0}L${x0} ${y1}L${X} ${Y}`); p.rng.setAttribute('cx', String(X)); p.rng.setAttribute('cy', String(Y)); cls(p.lin as never, 'pass', kan && D!.p === p.p); cls(p.lin as never, 'full', !!d); cls(p.rng as never, 'full', !!d); cls(p.rng as never, 'pass', kan && D!.p === p.p); }
    RADER.forEach((r, i) => { const R = this.rader[i]!, a = ny ? nu : bas, b = ny ?? nu, va = r.v(a), vb = r.v(b), sa = stapel(i, va), sb = stapel(i, vb), lika = Math.abs(va - vb) < 1e-6, bra = (vb - va) * r.b > 0; R.a.style.width = Math.min(sa, sb) * 100 + '%'; R.d.style.left = Math.min(sa, sb) * 100 + '%'; R.d.style.width = Math.abs(sa - sb) * 100 + '%'; R.d.className = 'd ' + (bra ? 'g' : 'b'); R.m.style.left = sa * 100 + '%'; vis(R.m, !lika); set(R.v, ny && !lika ? h('small', '', r.s(va, a) + ' ') : null, r.s(vb, b)); R.v.className = 'num ' + (lika ? '' : bra ? 'good' : 'bad'); });
    txt(this.tomt, m.A ? 'Vapnet ligger i lådan. Delar går att byta ändå.' : L.length ? '' : 'Dra en del hit eller klicka på en tom plats.'); vis(this.tomt, !!this.tomt.textContent);
  }
}
