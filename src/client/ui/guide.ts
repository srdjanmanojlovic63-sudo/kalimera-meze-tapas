/** Nästa steg: visar alltid en sak i taget för den som är ny, utifrån vad laget faktiskt har gjort. */
import type { Game } from '../game/game.ts';
import type { Action } from '../game/input.ts';
import type { Mark } from './mapview.ts';
import { PIECES } from '../../shared/data/build.ts';
import { CARS } from '../../shared/data/cars.ts';

export interface Step { id: string; t: string; /** {use} byts mot knappen, {item:plan} mot bältesplatsen */ x: string; done: (c: Ctx) => boolean; p?: (c: Ctx) => number; at?: (c: Ctx) => Mark | null }
export interface Ctx { g: Game; pc: Record<string, number>; up: number; dep: (k: string) => number; grown: boolean; flags: Set<string>; earn: number; seized: number }
const near = (g: Game, l: { x: number; z: number }[]) => { let b = l[0]!, d = 1e9; for (const q of l) { const e = Math.hypot(q.x - g.own.x, q.z - g.own.z); if (e < d) { d = e; b = q; } } return b; };
const mk = (id: string, q: { x: number; z: number; y?: number }, g: string, t: string): Mark => ({ id: 'g' + id, x: q.x, z: q.z, y: q.y, g, c: '#ffc61c', t, w: true, e: true, pulse: true });
const CRIME: Step[] = [
  { id: 'base', t: 'Lägg grunden till ert hus', x: 'Ta er till en glänta utanför stan. Välj byggritningen {item:plan}, titta på marken och klicka {fire}.', done: (c) => (c.pc.fsq ?? 0) + (c.pc.ftri ?? 0) > 0, at: (c) => { const g = c.g, l = g.s.m.clearings.filter((q) => Math.hypot(q.x - 150, q.z - 52) < 150); return mk('base', near(g, l.length ? l : g.s.m.clearings), 'house', 'Bra byggplats'); } },
  { id: 'cup', t: 'Ta marken i besittning', x: 'Öppna ryggsäcken {inv} och tillverka ett byggskåp. Ställ det på grunden, så kan ingen annan bygga där.', done: (c) => c.dep('cupboard') > 0 },
  { id: 'walls', t: 'Väggar, tak och dörr', x: 'Håll {aim} med ritningen för att välja del. Ni behöver tre väggar, en dörrkarm med dörr och ett tak.', done: () => false, p: (c) => (Math.min(3, (c.pc.wall ?? 0) + (c.pc.win ?? 0) + (c.pc.half ?? 0)) + Math.min(1, (c.pc.door ?? 0) + (c.pc.garage ?? 0)) + Math.min(1, c.dep('door1') + c.dep('door2') + c.dep('door3') + c.dep('gdoor')) + Math.min(1, (c.pc.floor ?? 0) + (c.pc.floortri ?? 0) + (c.pc.roof ?? 0))) / 6 },
  { id: 'grade', t: 'Förstärk huset', x: 'En stomme går sönder av ingenting. Ta hammaren {item:hammer}, peka på en vägg och håll {aim} för att uppgradera.', done: (c) => c.up >= 4, p: (c) => c.up / 4 },
  { id: 'bench', t: 'Sätt upp en arbetsbänk', x: 'Arbetsbänk 1 låser upp växtlampor, vapen och mining-riggar. Hugg träd {item:axe} och slå sönder skrot om ni saknar material.', done: (c) => c.dep('wb1') + c.dep('wb2') + c.dep('wb3') > 0 },
  { id: 'sow', t: 'Så första skörden', x: 'Tillverka en odlingslåda och ställ den i huset. Ha frön i handen och tryck {use} på jorden.', done: (c) => c.grown },
  { id: 'light', t: 'Vatten, ljus och ström', x: 'Vattna med kanna. Inomhus behövs en växtlampa och ström: elverk eller tjuvkoppling. Dra kabel med kabelvindan.', done: (c) => c.dep('growlamp') + c.dep('rig') + c.dep('still') > 0 },
  { id: 'sell', t: 'Sälj till byarna', x: 'Torka och packa skörden, eller råna något i stan. Byarna betalar olika mycket. Öppna kartan {map} och jämför.', done: (c) => c.earn > 0, at: (c) => { const v = near(c.g, c.g.s.m.villages.map((q) => ({ x: q.buyer.x, z: q.buyer.z }))); return c.g.p.count('pack') + c.g.p.count('weed') + c.g.p.count('moon') + c.g.p.count('jewel') + c.g.p.count('stolen') > 0 ? mk('sell', v, 'cash', 'Uppköpare') : null; } },
  { id: 'wash', t: 'Tvätta pengarna', x: 'Svarta pengar ger inga poäng förrän de lämnat stan. Åk till en hämtplats, ring in transporten med {use} och håll ut.', done: (c) => c.g.s.W.pts[0] >= 5, at: (c) => { const g = c.g; if (g.p.count('dirty') < 1000) return null; const q = near(g, g.s.m.extracts); return mk('wash', q, 'boat', 'Hämtplats'); } },
];
const COPS: Step[] = [
  { id: 'car', t: 'Hämta en polisbil', x: 'Bilarna står på gården bredvid stationen. Sätt dig vid ratten med {use}. Sirenerna slås på med {siren}.', done: (c) => c.flags.has('car'), at: (c) => { const l = c.g.s.m.cars.filter((q) => CARS[q.k]?.cop), s = [...c.g.s.cars.values()].filter((q) => q.info && CARS[q.info.k]?.cop && !q.info.seats.some((n) => n)); return mk('car', s.length ? near(c.g, s) : l.length ? near(c.g, l) : c.g.s.m.hq.garage, 'car', 'Polisbil'); } },
  { id: 'call', t: 'Ta en utryckning', x: 'Larm och samtal syns som gula märken. Åk dit och tryck {use}. Det ger anslag till bättre utrustning.', done: (c) => c.flags.has('pts') },
  { id: 'ev', t: 'Hitta gömstället', x: 'Lukt, värme, elstölder och vittnen lämnar spår i skogarna. Värmekameran från vapenförrådet ser genom väggar.', done: (c) => (c.g.s.eco?.bases ?? []).some((b) => b.ev >= 25), p: (c) => Math.max(0, ...(c.g.s.eco?.bases ?? []).map((b) => b.ev)) / 25 },
  { id: 'war', t: 'Få fram en husrannsakan', x: 'Vid 60 bevis kan du begära husrannsakan vid tavlan på stationen. Fortsätt spana runt adressen.', done: (c) => c.flags.has('raid'), p: (c) => Math.max(0, ...(c.g.s.eco?.bases ?? []).map((b) => b.ev)) / 60, at: (c) => ((c.g.s.eco?.bases ?? []).some((b) => b.state === 'ready') ? mk('war', c.g.s.m.hq.board, 'badge', 'Tavlan') : null) },
  { id: 'seize', t: 'Slå till och beslagta', x: 'Spräng eller bräck upp dörren. Håll {use} på odlingar och riggar för att ta dem i beslag.', done: (c) => c.seized > 0 || c.g.p.count('evid') > 0 },
  { id: 'del', t: 'Kör in beslagen', x: 'Beslagen ger poäng först när de ligger i bevisrummet på stationen.', done: (c) => c.seized > 0, at: (c) => (c.g.p.count('evid') > 0 ? mk('del', c.g.s.m.hq.evidence, 'box', 'Bevisrummet') : null) },
];
export class Guide {
  step: Step | null = null; prog = -1; mark: Mark | null = null; flags = new Set<string>(); private t = 0; private skip = new Set<string>();
  constructor(private g: Game) {}
  update(dt: number): void {
    if ((this.t -= dt) > 0) return; this.t = 0.5; const g = this.g, s = g.s, pc: Record<string, number> = {}; let up = 0; for (const p of s.pieces.values()) if (p.team === s.team && p.k in PIECES) { pc[p.k] = (pc[p.k] ?? 0) + 1; if (p.g > 0) up++; } const dc: Record<string, number> = {}; let grown = false; for (const d of s.deps.values()) if (d.team === s.team) { dc[d.k] = (dc[d.k] ?? 0) + 1; if (d.pl?.some((q) => q)) grown = true; } if (grown) this.flags.add('grown'); const me = s.score.find((r) => r.id === s.id); const car = s.me?.car ? s.cinfo.get(s.me.car) : null; if (car && car.team === 2) this.flags.add('car'); if (s.eco?.bases.some((b) => b.state === 'raid' || b.state === 'wait')) this.flags.add('raid');
    const c: Ctx = { g, pc, up, dep: (k) => dc[k] ?? 0, grown: grown || this.flags.has('grown') || (me?.earn ?? 0) > 0, flags: this.flags, earn: me?.earn ?? 0, seized: me?.seized ?? 0 }; const L = s.team === 2 ? COPS : CRIME; let q: Step | null = null, pr = -1; for (const st of L) { if (this.skip.has(st.id)) continue; const p = st.p ? st.p(c) : -1; if (st.id === 'walls' ? p >= 1 : st.done(c)) { this.skip.add(st.id); continue; } q = st; pr = p; break; } this.step = q; this.prog = pr; this.mark = q?.at?.(c) ?? null;
  }
  /** Delar upp texten i text och knappar. */
  static parts(x: string): (string | { a: Action } | { item: string })[] { return x.split(/(\{[^}]+\})/).filter(Boolean).map((p) => (p[0] !== '{' ? p : p.startsWith('{item:') ? { item: p.slice(6, -1) } : { a: p.slice(1, -1) as Action })); }
}
