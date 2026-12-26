/** Det man ser i drönarens kamera: ram, märken runt det den hittar, höjd, batteri, signal och knappar. */
import { clamp, wrapAngle, yawTo } from '../../shared/math.ts';
import { DEPLOY } from '../../shared/data/build.ts';
import { AF, DF } from '../../shared/net/proto.ts';
import { DRON_TID } from '../../shared/sim/dronare.ts';
import type { Game } from '../game/game.ts';
import type { Action } from '../game/input.ts';
import { cls, css, dist, glyph, h, key, mmss, set, txt, vis } from './dom.ts';

/** En ruta på skärmen runt något kameran ser. */
interface Ruta { x0: number; y0: number; x1: number; y1: number; c: string; t: string; n: number; d: number; vik: number }
const P = { x: 0, y: 0, z: 0 }, NAMN: Record<string, string> = { planter: 'Odling', still: 'Hembränt', rig: 'Kryptorigg', growlamp: 'Växtlampa', vapen: 'Vapen' }, VADER = ['N', 'NÖ', 'Ö', 'SÖ', 'S', 'SV', 'V', 'NV'];
/** Så brett är ett grads steg på kompassen, i rem. */
const GRAD = 0.3;
const KNAPPAR: [Action[] | null, string, string][] = [[['fwd', 'left', 'back', 'right'], 'Flyg', ''], [['jump'], 'Upp', ''], [['crouch'], 'Ner', ''], [['sprint'], 'Snabbt', 'snabb'], [['aim'], 'Värmebild', 'varm'], [['fire'], 'Märk ut', ''], [['lamp'], 'Sökljus', 'lampa'], [null, 'Zoom', 'zoom'], [['use'], 'Flyg hem', '']];
export class DronVy {
  el = h('div', 'dv'); private E: Record<string, HTMLElement> = {}; private pa = false; private t = 0; private hallna = new Map<string, { id: number; k: number; t: number }>(); private rutor: { el: HTMLElement; b: HTMLElement; s: HTMLElement }[] = []; private hp = 100; private skott = 0; private kn = ''; private kap = new Map<string, HTMLElement>(); private hojd = 0; private vt = 0;
  constructor(private g: Game) {
    const E = this.E, n = (k: string, c: string, ...kids: Parameters<typeof h>[2][]) => (E[k] = h('div', c, ...kids)), rem = h('div', 'rem'); for (let a = -180; a <= 540; a += 15) { const s = h('i', a % 45 ? '' : 'st', a % 45 ? null : h('b', a % 90 ? '' : 'vs', VADER[(((a / 45) % 8) + 8) % 8]!)); s.style.left = `${(a + 180) * GRAD}rem`; rem.appendChild(s); } E.rem = rem;
    this.el.append(n('ram', 'ram', h('i'), h('i'), h('i'), h('i')), n('fynd', 'fynd'), n('mitt', 'mitt', h('i'), h('i'), h('i'), h('i'), h('b')), n('rec', 'spelar', h('i'), 'REC', (E.rt = h('span', 'num'))), n('zo', 'zo num'), n('komp', 'komp', h('div', 'fon', rem, (E.hem = h('div', 'hem', glyph('user')))), h('em')), n('va', 'va'), n('bv', 'bv', h('div', 'ln', (E.bl = h('span')), (E.bn = h('span', 'num'))), (E.bb = h('div', 'bar', h('i'), h('em'))), (E.bs = h('small'))),
      n('pan', 'pan', (E.cn = h('div', 'cn', 'Drönare')), h('div', '', (E.hv = h('span', 'v num')), h('span', 'u', 'm upp')), (E.rad = h('div', 'rad num')), h('div', 'mat', (E.sig = h('div', 'sig', h('i'), h('i'), h('i'), h('i'))), (E.bat = h('div', 'bat', h('i'))), (E.bt = h('span', 'num')))), n('ks', 'dks')); vis(this.el, false);
  }
  frame(dt: number, dold: boolean): void {
    const g = this.g, s = g.s, me = s.me!, D = me.dr, pa = g.flyger && !!D && me.st === 0 && !dold, E = this.E; if (!g.flyger) { this.t = 0; this.hallna.clear(); this.hp = me.hp; this.skott = 0; this.vt = 0; } if (pa !== this.pa) { this.pa = pa; vis(this.el, pa); } if (!D) return; this.t += dt; g.nara = Math.max(0, g.nara - dt); if (me.hp < this.hp - 0.5) this.skott = 3.5; this.hp = me.hp; this.skott -= dt; if (!pa) return;
    const p = g.dronP, o = g.own, d = g.p.dron, l = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z), v = d ? Math.hypot(d.vx, d.vy, d.vz) : 0, fl = s.dron.get(D.id)?.fl ?? 0; txt(E.rt!, mmss(Math.floor(this.t))); css(E.rec!.firstChild as HTMLElement, 'opacity', this.t % 1.2 < 0.7 ? '1' : '.15'); const z = g.cam.zoom; txt(E.zo!, z > 1.05 ? `${z.toFixed(1).replace('.', ',')}×` : '');
    if (g.frames % 5 === 0) { this.hojd = p.y - s.col.ground(p.x, p.z, 0.3, p.y).y; txt(E.hv!, Math.max(0, Math.round(this.hojd))); txt(E.rad!, `${dist(l)} bort   ${Math.round(v * 3.6)} km/h`); const kvar = (D.bat / 100) * DRON_TID, lag = D.bat <= 13 + l * 0.06; txt(E.bt!, mmss(kvar)); css(E.bat!.firstChild as HTMLElement, 'transform', `scaleX(${clamp(D.bat / 100, 0, 1).toFixed(2)})`); cls(E.bat!, 'lag', lag); const st = D.sig > 0.85 ? 4 : D.sig > 0.55 ? 3 : D.sig > 0.28 ? 2 : 1; for (const [i, e] of [...E.sig!.children].entries()) cls(e as HTMLElement, 'on', i < st); cls(E.sig!, 'lag', st < 3);
      const va = this.skott > 0 ? 'Någon skjuter på dig! Släpp kontrollen' : g.nara > 0 ? 'Någon skjuter på drönaren! Flyg undan' : D.sig < 0.42 ? 'Svag signal. Flyg tillbaka mot dig själv' : lag ? 'Batteriet räcker snart bara hem' : D.hp < 0.5 ? 'Drönaren är skadad' : ''; if (E.va!.dataset.k !== va) { E.va!.dataset.k = va; set(E.va!, va ? glyph('warn') : null, va, this.skott > 0 ? key(g.inp.binds.use) : null); if (va) g.sfx.ui('bad'); } vis(E.va!, !!va); }
    /* bevisen: hur långt huset som filmas har kommit, och när kameran inte räcker längre */ const bv = D.ev >= 0; if (bv) this.vt = 1.2; else this.vt -= dt; vis(E.bv!, this.vt > 0); if (bv) { txt(E.bl!, D.full ? 'Kameran har gjort sitt' : 'Filmar bevis'); txt(E.bn!, D.ev >= 60 ? 'Räcker!' : `${D.ev} av 60`); css(E.bb!.firstChild as HTMLElement, 'transform', `scaleX(${clamp(D.ev / 60, 0, 1).toFixed(3)})`); txt(E.bs!, D.ev >= 60 ? 'Begär husrannsakan vid tavlan på stationen' : D.full ? 'Resten måste ni hitta till fots eller genom att fråga folk' : ''); cls(E.bv!, 'full', !!D.full || D.ev >= 60); }
    /* kompassen, med en liten gubbe åt det håll där man själv står */ const rik = -g.cam.yaw * 57.2958, gr = ((((rik + 180) % 360) + 360) % 360) - 180; css(E.rem!, 'transform', `translateX(${(-(gr + 180) * GRAD).toFixed(2)}rem)`); const hem = -wrapAngle(yawTo(p.x, p.z, o.x, o.z) - g.cam.yaw) * 57.2958, B = 16; css(E.hem!, 'transform', `translateX(${clamp(hem * GRAD, -B, B).toFixed(2)}rem)`); cls(E.hem!, 'kant', Math.abs(hem * GRAD) > B);
    this.knappar({ varm: g.varm, lampa: (fl & DF.lamp) !== 0, snabb: g.inp.is('sprint'), zoom: z > 1.05 }); this.marken(dt, D.f);
  }
  private knappar(pa: Record<string, boolean>): void {
    const b = this.g.inp.binds, k = Object.values(b).join(); if (k !== this.kn) { this.kn = k; this.kap.clear(); set(this.E.ks!, ...KNAPPAR.map(([a, t, id]) => { const e = h('span', '', ...(a ? a.map((q) => key(b[q])) : [h('kbd', '', 'Hjul')]), t); if (id) this.kap.set(id, e); return e; })); } for (const [id, e] of this.kap) cls(e, 'on', !!pa[id]);
  }
  /** Hörnmärken runt det kameran ser. Saker som står tätt får en gemensam ruta. */
  private marken(dt: number, f: number[][]): void {
    const g = this.g, s = g.s, W = innerWidth, H = innerHeight, c = g.g.cam.position, tan = Math.tan((g.g.cam.fov * Math.PI) / 360), L: Ruta[] = [], cop = s.team === 2; for (const r of f) { const id = r[0]!, k = r[1]!; if (k !== 1) this.hallna.set(k + '.' + id, { id, k, t: 0.45 }); }
    const lagg = (x: number, y: number, z: number, rx: number, ry: number, col: string, t: string, vik: number) => { g.project(x, y, z, P); if (P.z < 0.1 || P.x < -0.1 || P.x > 1.1 || P.y < -0.1 || P.y > 1.1) return; const d = Math.hypot(x - c.x, y - c.y, z - c.z), q = H / (2 * tan * Math.max(1, d)), a = Math.max(rx * q, 11), b = Math.max(ry * q, 11), X = P.x * W, Y = P.y * H; L.push({ x0: X - a, y0: Y - b, x1: X + a, y1: Y + b, c: col, t, n: 1, d, vik }); };
    for (const [k, q] of this.hallna) {
      if ((q.t -= dt) <= 0) { this.hallna.delete(k); continue; }
      if (q.k === 0) { const e = s.deps.get(q.id); if (e) lagg(e.x, e.y + 0.5, e.z, 0.85, 0.75, 'tape', NAMN[e.k] ?? DEPLOY[e.k]?.n ?? '', 1); }
      else { const a = s.actors.get(q.id); if (a && a.st < 2) lagg(a.x, a.y + 0.95 - a.cr * 0.3, a.z, 0.55, 1.1, 'bad', !cop ? 'Polis' : a.fl & AF.wanted ? 'Efterlyst' : a.fl & AF.mask ? 'Maskerad' : 'Misstänkt', 2); }
    }
    if (g.varm) for (const q of s.heta) lagg(q[0]!, q[1]!, q[2]!, 1, 0.9, 'hot', 'Värme', 0);
    /* lika saker som överlappar slås ihop */ for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i]!, b = L[j]!, m = 6; if (a.vik !== b.vik || a.vik === 2 || a.x0 - m > b.x1 || b.x0 - m > a.x1 || a.y0 - m > b.y1 || b.y0 - m > a.y1) continue; a.x0 = Math.min(a.x0, b.x0); a.y0 = Math.min(a.y0, b.y0); a.x1 = Math.max(a.x1, b.x1); a.y1 = Math.max(a.y1, b.y1); if (a.t !== b.t) a.t = b.t === 'Odling' ? b.t : a.t; a.n += b.n; a.d = Math.min(a.d, b.d); L.splice(j, 1); j = i; }
    while (this.rutor.length < L.length) { const b = h('b'), u = h('small'), el = h('div', 'fd', h('div', 'tx', b, u)); this.E.fynd!.appendChild(el); this.rutor.push({ el, b, s: u }); }
    for (const [i, r] of this.rutor.entries()) { const q = L[i]; vis(r.el, !!q); if (!q) continue; css(r.el, 'transform', `translate(${q.x0.toFixed(1)}px,${q.y0.toFixed(1)}px)`); css(r.el, 'width', `${(q.x1 - q.x0).toFixed(1)}px`); css(r.el, 'height', `${(q.y1 - q.y0).toFixed(1)}px`); css(r.el, '--c', `var(--${q.c})`); txt(r.b, q.n > 1 ? `${q.t} × ${q.n}` : q.t); txt(r.s, dist(q.d)); }
  }
}
