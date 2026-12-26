/** Ett spelrum: äger världen, tar emot input och skickar varje spelare exakt det den får se. */
import { ihop } from '../data/delar.ts';
import { larmInfo } from '../sim/larm.ts';
import { hyllan } from '../sim/kund.ts';
import { clamp, dist2 } from '../math.ts';
import { sanitizeLook, randomLook, cleanText } from '../data/look.ts';
import { DEPLOY, LAGER } from '../data/build.ts';
import { CARS } from '../data/cars.ts';
import { ITEMS } from '../data/items.ts';
import { pieceHp, type PieceKind } from '../data/build.ts';
import { World } from '../sim/world.ts';
import { B_AIM, B_FIRE, LINA, type Input } from '../sim/move.ts';
import { COP, CRIME, DEAD, JAIL, OK, S_BAG, S_VEST, type Actor, type Car, type Cont, type DepS, type Dron, type Ev, type Slot, type Team } from '../sim/types.ts';
import { count, held, heldS, nItems } from '../sim/inv.ts';
import { command, findUse, store } from '../sim/uses.ts';
import { gangLas } from '../sim/tunnel.ts';
import { DRON_HP, hetaPunkter } from '../sim/dronare.ts';
import { brain } from '../sim/bot.ts';
import { spanaFran } from '../sim/botdron.ts';
import { AF, CF, DF, PROTO, type ActorRow, type BaseInfo, type CarInfo, type CarRow, type DepInfo, type DronRow, type EcoInfo, type Hello, type MeRow, type RoomOpt, type SlotRow, type Snap, type ToClient, type ToServer } from './proto.ts';
import { loadWorld, saveWorld } from './save.ts';

export interface Conn { send(m: ToClient): void; close?(): void }
interface Cl {
  conn: Conn; a: Actor; tok: string; name: string; ping: number;
  row: Map<number, string>; info: Map<number, string>; vrow: Map<number, string>; vinfo: Map<number, string>; ent: Map<string, string>; seen: Map<number, number>;
  ev: Record<string, unknown>[]; last: Record<string, string>; n: number; full: boolean; cmds: number; chatT: number;
}
const r2 = (n: number) => Math.round(n * 100) / 100, r3 = (n: number) => Math.round(n * 1000) / 1000, r1 = (n: number) => Math.round(n * 10) / 10;
const slotRow = (s: Slot): SlotRow => (s ? (s.m !== undefined ? [s.k, s.n, s.d ?? null, s.m] : s.d !== undefined ? [s.k, s.n, Math.round(s.d * 10) / 10] : [s.k, s.n]) : 0);
const RP = 175, RD = 120, RV = 230, RA = 165;
const BOTS_C = ['Räven', 'Svarta Molly', 'Nisse Näve', 'Loket', 'Zlatko', 'Fia Falk', 'Skrotis', 'Dimma'], BOTS_P = ['Ass. Lindqvist', 'Insp. Bergman', 'Ass. Haddad', 'Insp. Nyström', 'Ass. Kovač', 'Insp. Ek'];

export class Room {
  w: World; cl = new Set<Cl>(); snapEvery: number; paused = false; empty = 0; private lastT = 0; private nameI = 0; private olast = false; onSave: ((d: unknown) => void) | null = null;
  constructor(public code: string, public opt: RoomOpt, save?: unknown) {
    this.snapEvery = opt.solo ? 1 : 2; const ny = () => new World({ seed: opt.seed ?? Math.floor(Math.random() * 1e6), mode: opt.mode, days: opt.days, target: opt.target }); this.w = ny(); if (save) try { this.olast = !loadWorld(this.w, save); } catch (e) { console.error('sparningen gick inte att läsa', e); this.w = ny(); this.olast = true; } this.w.skill = opt.skill ?? 1; this.fill();
  }

  // ---------- Spelare ----------
  /** Fyller tomma platser med bottar. */
  fill(): void {
    for (const t of [CRIME, COP] as const) { const l = this.w.players(t); const want = this.opt.bots ? this.opt.size : 0; for (let i = l.length; i < want; i++) { const N = t === COP ? BOTS_P : BOTS_C; const nm = N[(this.nameI++ * 3 + t) % N.length]!; const look = randomLook(this.w.rng.int(1, 9e5)); const a = this.w.addPlayer(t, nm, look, true); a.key = 'bot'; } }
  }
  join(conn: Conn, h: Hello): Cl | string {
    if (h.v !== PROTO) return 'Du har en annan version av spelet. Ladda om sidan.'; const tok = String(h.tok || '').slice(0, 40); const name = cleanText(String(h.name || 'Spelare'), 16) || 'Spelare'; const w = this.w;
    for (const c of [...this.cl]) if (c.tok === tok && tok) { this.cl.delete(c); c.conn.close?.(); }
    let a = tok ? w.players().find((p) => p.key === tok) : undefined;
    if (!a) {
      const free = (t: Team) => w.players(t).filter((p) => p.bot && p.key === 'bot').length + Math.max(0, this.opt.size - w.players(t).length); let team = (h.team || 0) as Team; const hum = (t: Team) => w.players(t).filter((p) => p.key !== 'bot').length; if (team !== CRIME && team !== COP) team = hum(CRIME) <= hum(COP) ? CRIME : COP; if (!free(team)) team = team === CRIME ? COP : CRIME; if (!free(team)) return 'Rummet är fullt.';
      const bot = w.players(team).find((p) => p.key === 'bot'); if (bot && w.players(team).length >= this.opt.size) w.removeActor(bot);
      a = w.addPlayer(team, name, sanitizeLook(h.look), false); a.key = tok;
    }
    a.bot = false; a.ai = null; a.name = name; a.look = sanitizeLook(h.look); a.q = []; a.idle = 0; w.mark('A', a.id); w.actorIn?.(a);
    const c: Cl = { conn, a, tok, name, ping: 0, row: new Map(), info: new Map(), vrow: new Map(), vinfo: new Map(), ent: new Map(), seen: new Map(), ev: [], last: {}, n: 0, full: true, cmds: 0, chatT: 0 }; this.cl.add(c); this.empty = 0;
    conn.send({ t: 'welcome', v: PROTO, id: a.id, room: this.code, team: a.team, opt: this.opt, tok, T: w.t }); w.team(a.team, `${name} är med i spelet`, 'info'); if (this.olast) { this.olast = false; w.toast(a, 'Den sparade världen gick inte att läsa. Du börjar i en ny.', 'bad'); } return c;
  }
  leave(c: Cl): void { if (!this.cl.delete(c)) return; const a = c.a; if (this.w.actors.has(a.id)) { a.bot = true; a.ai = null; a.q = []; this.w.team(a.team, `${c.name} lämnade. En bot tar över.`, 'info'); if (!this.opt.bots) this.w.removeActor(a); } }
  msg(c: Cl, m: ToServer): void {
    const a = c.a; if (!this.w.actors.has(a.id)) return;
    switch (m.t) {
      case 'i': { if (!Array.isArray(m.i)) return; for (const r of m.i.slice(-8)) { if (!Array.isArray(r) || r[0] <= a.seq || (a.q.length && r[0] <= a.q[a.q.length - 1]!.s)) continue; const i: Input = { s: r[0], mx: +r[1] || 0, mz: +r[2] || 0, yaw: +r[3] || 0, pitch: +r[4] || 0, ay: +r[5] || 0, ap: +r[6] || 0, b: r[7] | 0, rt: clamp(+r[8] || this.w.t, this.w.t - 0.55, this.w.t) }; a.q.push(i); } if (a.q.length > 14) a.q.splice(0, a.q.length - 14); break; }
      case 'c': if (typeof m.c !== 'string' || ++c.cmds > 90) return; if (this.paused && m.c !== 'close') return; command(this.w, a, m.c, Array.isArray(m.a) ? m.a : []); break;
      case 'chat': { if (this.w.t - c.chatT < 0.6) return; c.chatT = this.w.t; const txt = String(m.txt ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 140).trim(); if (!txt) return; for (const o of this.cl) if (m.all || o.a.team === a.team) o.conn.send({ t: 'chat', from: a.name, team: a.team, txt, all: !!m.all }); if (!m.all) this.w.onChat?.(a, txt); break; }
      case 'ping': c.conn.send({ t: 'pong', n: m.n }); break;
      case 'pause': if (this.opt.solo) this.paused = !!m.on; break;
      case 'save': if (this.opt.solo) c.conn.send({ t: 'saved', data: saveWorld(this.w) }); break;
      case 'look': a.look = sanitizeLook(m.look); this.w.mark('A', a.id); break;
      case 'debug': if (this.opt.solo) this.debug(a, m.c, m.a); break;
      default: break;
    }
  }
  private debug(a: Actor, c: string, v: unknown[]): void { const w = this.w, n = (i: number) => Number(v[i]) || 0; if (c === 'give') { if (ITEMS[String(v[0])]) w.giveOrDrop(a, String(v[0]), n(1) || 1, v[2] === undefined ? undefined : n(2), v[3] as string | undefined); } else if (c === 'tp') { a.mv.x = n(0); a.mv.z = n(1); a.mv.y = v[2] === undefined ? w.col.ground(n(0), n(1), 0.3, 60).y : n(2); a.mv.vx = a.mv.vz = a.mv.vy = 0; } else if (c === 'time') w.time = n(0) * 720; else if (c === 'wanted') { a.wanted = n(0); a.wantT = 70 + 40 * n(0); a.seenT = n(1); } else if (c === 'rain') { w.rainW = n(0); w.rain = n(0); w.wet = n(0) > 0 ? 1 : 0; w.rainT = 400; w.cloud = n(0) > 0 ? 0.95 : 0.25; } else if (c === 'raid') { for (const b of w.bases) if (dist2(b.x, b.z, a.mv.x, a.mv.z) < 80) { b.ev = 90; b.state = 'wait'; b.t = 1; } } else if (c === 'ev') { for (const b of w.bases) if (dist2(b.x, b.z, a.mv.x, a.mv.z) < 120) b.ev = n(0); } else if (c === 'kund') { /* nästa kund till säljluckan kommer om n(0) sekunder, n(1) = ryktet */ w.kund.nasta = n(0); if (v[1] !== undefined) w.kund.rykte = n(1); } else if (c === 'flyg') { /* polisbotten n(0) spanar mot platsen n(1), n(2) från luften, vad som än händer */ const o = w.players(COP).filter((q) => q.bot)[n(0)]; if (o) { if (!count(o.inv, 'drone')) w.giveOrDrop(o, 'drone', 1, 100); const b = brain(w, o); b.start('spanar', 95, spanaFran(b, n(1), n(2), { r: n(3) || 14, h: n(4) || 17, tid: 90 }), 95); } } else if (c === 'car') { let k: Car | null = null; for (const q of w.cars.values()) if (q.k === String(v[0]) && !q.seats.some((o) => o) && (!k || dist2(q.x, q.z, n(1), n(2)) < dist2(k.x, k.z, n(1), n(2)))) k = q; k ??= w.addCar(String(v[0]), n(1), n(2), n(3), 0); k.x = n(1); k.z = n(2); k.yaw = n(3); k.y = w.col.height(k.x, k.z) + 0.05; k.vx = k.vz = 0; k.siren = !!v[4]; k.lights = !!v[4]; k.engine = !!v[4]; } else if (c === 'bot') { const L = [...w.actors.values()].filter((o) => o.bot && o.kind === 'pl' && o.team === n(0)), o = L[n(1)]; if (o) { o.mv.x = n(2); o.mv.z = n(3); o.mv.y = v[4] === undefined ? w.col.ground(n(2), n(3), 0.3, 60).y : n(4); if (v[5]) { const f = o.inv.findIndex((q, i) => i > 6 && !q); if (f > 0) o.inv[f] = { k: String(v[5]), n: 1, d: 100 } as never; } if (v[6]) { o.wanted = n(6); o.wantT = 70 + 40 * n(6); w.mark('A', o.id); } } } else if (c === 'larm') { const q = w.larm.find((q) => q.shell === n(0)); if (q) { q.till = w.t + 240; q.anar = w.t + n(1); q.sagt = false; q.vila = 0; } } else if (c === 'run') (v[0] as unknown as (w: World, a: Actor) => void)(w, a); }

  // ---------- Loop ----------
  /** Kör ett steg. Anropas 30 gånger i sekunden. */
  tick(): void {
    const w = this.w; if (this.paused) { for (const c of this.cl) if (++c.n % 6 === 0) this.snap(c, new Set(), true); return; }
    w.step(); this.route(); const S = w.tick; for (const c of this.cl) if (S % 30 === 0) c.cmds = 0;
    if (S % this.snapEvery === 0) { const d = w.dirty; w.dirty = new Set(); for (const c of this.cl) this.snap(c, d, false); } if (!this.cl.size) { this.empty++; w.dirty.clear(); }
  }
  private route(): void {
    const w = this.w, E = w.ev; if (!E.length) return; w.ev = [];
    for (const e of E) { const { to, tm, not, r, ...o } = e as Ev; for (const c of this.cl) { const a = c.a; if (to !== undefined && to !== a.id) continue; if (tm !== undefined && tm !== a.team) continue; if (not === a.id) continue; if (r !== undefined && e.x !== undefined && this.near(c, e.x, e.z!) > r * 1.15 + 6) continue; const q: Record<string, unknown> = { ...o }; if (r !== undefined) q.r = r; for (const k of ['x', 'y', 'z'] as const) if (typeof q[k] === 'number') q[k] = r2(q[k] as number); c.ev.push(q); } }
  }

  // ---------- Paket ----------
  private flags(a: Actor): number { const v = a.inv[S_VEST]?.k; return (a.mask ? AF.mask : 0) | (v === 'vest1' ? AF.vest : v === 'vest2' ? AF.vest2 : 0) | (a.inv[S_BAG]?.k === 'bag' ? AF.bag : 0) | (a.hands ? AF.hands : 0) | (a.stun > 0 ? AF.stun : 0) | (a.lamp ? AF.lamp : 0) | ((a.b & B_AIM) && !a.car ? AF.aim : 0) | (a.rel > 0 ? AF.rel : 0) | (!a.mv.gr && !a.mv.sw ? AF.air : 0) | (a.mv.sw ? AF.swim : 0) | (a.mv.sp ? AF.sprint : 0) | (a.mv.mt > 0 ? AF.climb : 0) | (a.flash > 0 ? AF.flash : 0) | (a.protect > 0 ? AF.safe : 0) | (a.wanted >= 1 ? AF.wanted : 0) | (a.act ? AF.use : 0) | (a.b & B_FIRE ? AF.fire : 0) | (a.mv.lad >= LINA ? AF.lina : a.mv.lad > 0 ? AF.stege : 0); }
  private aRow(a: Actor): ActorRow { const m = a.mv; return [a.id, r2(m.x), r2(m.y), r2(m.z), r3(a.yaw), r3(a.ay), r3(a.ap), r1(m.vx), r1(m.vz), this.flags(a), a.st, a.st === OK && !a.hands ? heldS(a) : '', r1(m.cr), a.dr ? 'dron' : a.act?.k ?? '', a.emote, a.car, a.seat, a.kind === 'pl' ? 0 : Math.round(a.npc?.mood ?? 0)]; }
  private vRow(c: Car): CarRow { return [c.id, r2(c.x), r2(c.y), r2(c.z), r3(c.yaw), r3(c.pitch), r3(c.roll), r1(c.vx), r1(c.vz), r2(c.steer), (c.siren ? CF.siren : 0) | (c.lights ? CF.lights : 0) | (c.horn ? CF.horn : 0) | (c.engine ? CF.engine : 0) | (c.flat ? CF.flat : 0) | (c.thr < -0.1 ? CF.brake : 0) | (c.burn > 0 ? CF.burn : 0) | (c.hp <= 0 ? CF.dead : 0) | (c.lock ? CF.lock : 0) | (!c.gr ? CF.air : 0), Math.round((c.hp / CARS[c.k]!.hp) * 100)]; }
  depInfo(d: DepS, own: boolean): DepInfo {
    const o: DepInfo = { id: d.id, k: d.k, x: r3(d.x), y: r3(d.y), z: r3(d.z), yaw: r3(d.yaw), hp: Math.round((d.hp / DEPLOY[d.k]!.hp) * 100), team: d.team as Team, on: !!d.on, own: d.own, p: r2(d.p) }; if (d.txt) o.txt = d.txt; if (d.v) o.v = d.v; if (d.pid) o.pid = d.pid;
    if (d.pl) o.pl = d.pl.map((p) => (p ? { g: p.g, gr: r2(p.gr), w: r1(p.w), hp: r1(p.hp), f: p.f > 0 ? 1 : 0 } : null)); if (d.k === 'tank') o.wtr = Math.round(d.wtr / 20) * 20; if (d.k === 'battery') o.chg = r1(d.chg);
    if (d.s && ['rig', 'dryer', 'packer', 'still', 'gen', 'skord'].includes(d.k)) { const n: Record<string, number> = {}; for (const s of d.s) if (s) n[s.k] = (n[s.k] ?? 0) + s.n; o.n = n; if (d.k === 'still' || d.k === 'gen') o.job = Math.ceil(d.t); }
    if (own && LAGER.has(d.k)) { const n: Record<string, number> = {}; for (const s of d.s!) if (s && ITEMS[s.k]?.cat === 'res') n[s.k] = (n[s.k] ?? 0) + s.n; o.n = n; }
    if (d.k === 'saljlucka') { const v = hyllan(d); if (v) o.v = v; if (own) o.ku = [d.ku?.n ?? 0, d.ku?.sum ?? 0, Math.round(this.w.kund.rykte * 100), d.ku?.st ?? 0]; }
    if (d.k === 'vapen') o.sk = d.s!.map((q) => (q ? ihop(q.k, q.m) : '')); if (d.rr?.length) { o.rr = d.rr; o.rk = d.rk; }
    if (own) { if (d.cn.length) o.cn = d.cn; if (d.k === 'rig') { o.heat = Math.round(d.heat); } const q = d.net ? this.w.nets.get(d.net) : null; if (q) o.net = [Math.round(q.sup), Math.round(q.dem)]; if (d.lk) { o.lk = d.lk; o.dug = Math.floor(d.dug ?? 0); } } return o;
  }
  private contInfo(c: Cont) { return { id: c.id, k: c.k, x: r2(c.x), y: r2(c.y), z: r2(c.z), yaw: r2(c.yaw), lk: c.lk, full: nItems(c.s) > 0, ev: !!c.ev }; }
  private misc(k: string, id: number): unknown {
    const w = this.w; switch (k) {
      case 'd': { const d = w.doors[id]; return d ? [d.open ? 1 : 0, d.lock ? 1 : 0] : null; } case 'g': return w.panes[id] ? 1 : 0; case 't': return (w.trees.get(id)?.left ?? 1) <= 0 ? 1 : 0; case 'r': return (w.rocks.get(id)?.left ?? 1) <= 0 ? 1 : 0; case 'k': return (w.scraps.get(id)?.left ?? 1) <= 0 ? 1 : 0; case 'l': return w.valt.has(id) ? 1 : 0;
      case 'h': { const h = w.heists[id]; return h ? { st: h.st, amt: h.amt, ...(w.m.heists[id]!.k === 'evidence' ? { n: w.evStock } : {}) } : null; } default: return undefined;
    }
  }
  /** Drönaren man flyger är ett extra par ögon. */
  private oga(c: Cl): Dron | undefined { return c.a.dr ? this.w.dron.get(c.a.dr) : undefined; }
  private near(c: Cl, x: number, z: number): number { const l = dist2(c.a.mv.x, c.a.mv.z, x, z), d = this.oga(c); return d ? Math.min(l, dist2(d.x, d.z, x, z)) : l; }
  /** Syns den andra spelaren? Skydd mot fusk som visar folk genom väggar. */
  private visible(c: Cl, b: Actor): boolean {
    const a = c.a, w = this.w; if (b.id === a.id || b.team === a.team) return true; const d = this.near(c, b.mv.x, b.mv.z); if (d > RA) return false; if (b.kind !== 'pl') return true; if (a.st === DEAD || a.st === JAIL) return d < 60 && w.sees(a, b); if (d < 11) return true; const t = c.seen.get(b.id) ?? -9; if (w.t - t < 0.5) return true; let v = w.sees(a, b, RA); const o = v ? undefined : this.oga(c); if (o) { const h = b.mv.y + (b.car ? 1.1 : 1.6 - 0.55 * b.mv.cr); v = (!w.smokes.length || !w.smokeBetween(o.x, o.y, o.z, b.mv.x, h, b.mv.z)) && (w.col.los(o.x, o.y - 0.1, o.z, b.mv.x, h, b.mv.z, 2, b.car) || w.col.los(o.x, o.y - 0.1, o.z, b.mv.x, b.mv.y + 0.8, b.mv.z, 2, b.car)); }
    if (!v && d < 90) { const e = w.eye(a), cs = Math.cos(a.yaw), sn = Math.sin(a.yaw); for (const [sx, sy] of [[0.75, 0.35], [-0.75, 0.35], [0, 1.0]] as const) { const x = e.x + cs * sx + sn * 1.6, z = e.z - sn * sx + cs * 1.6, y = e.y + sy; if (w.col.los(e.x, e.y, e.z, x, y, z, 2) && w.col.los(x, y, z, b.mv.x, b.mv.y + 1.45, b.mv.z, 2, b.car)) { v = true; break; } } }
    if (!v && b.noise > d * 1.15 && d < 40) v = true; if (v) c.seen.set(b.id, w.t); return v;
  }
  private depVis(c: Cl, d: DepS): boolean { const a = c.a; if (d.team === a.team) return true; const q = this.near(c, d.x, d.z); if (d.k === 'stash') return q < 4; if (d.k === 'tunnel' && !d.hitt) return q < 5; if (q < 7) return true; if (q > 60) return false; const e = this.w.eye(a), f = DEPLOY[d.k]!; const y = f.at === 'ceil' ? d.y - 0.2 : f.at === 'wall' ? d.y : d.y + f.h * 0.7; const X = d.x + Math.sin(d.yaw) * 0.2, Z = d.z + Math.cos(d.yaw) * 0.2, o = this.oga(c); return this.w.col.los(e.x, e.y, e.z, X, y, Z, 2, d.id) || (!!o && this.w.col.los(o.x, o.y - 0.1, o.z, X, y, Z, 2, d.id)); }

  private me(c: Cl): MeRow {
    const a = c.a, w = this.w, m = a.mv, q = w.modOf(a); const o: MeRow = { s: a.seq, m: [m.x, m.y, m.z, m.vx, m.vy, m.vz, m.gr ? 1 : 0, m.cr, m.st, m.sw ? 1 : 0, m.sp ? 1 : 0, m.mt, m.tx, m.ty, m.tz, m.jl ? 1 : 0, m.lad, m.tn].map((n) => Math.round(n * 1e4) / 1e4), mod: [r3(q.speed), q.down ? 1 : 0, q.frozen ? 1 : 0, q.noSprint ? 1 : 0, q.sit ? 1 : 0], hp: r1(a.hp), arm: Math.round(a.arm), st: a.st, stT: r1(a.stT), stun: r1(a.stun), flash: r1(a.flash), act: a.act ? [a.act.k, a.act.label, r2(a.act.t), r2(a.act.dur)] : 0, rel: r2(a.rel), w: Math.floor(a.wanted), wt: Math.round(a.wantT), car: a.car, seat: a.seat, sel: a.sel, food: Math.round(a.food), prot: r1(a.protect), bl: 0 };
    const g = m.tn ? w.col.gangar.find((e) => e.id === m.tn) : undefined; if (g) o.tn = [g.id, g.ax, g.ay, g.az, g.bx, g.by, g.bz, r2(g.da), r2(g.db), gangLas(w, a)];
    const q2 = this.oga(c); if (q2) o.dr = { id: q2.id, m: [q2.x, q2.y, q2.z, q2.vx, q2.vy, q2.vz].map((n) => Math.round(n * 1e4) / 1e4), bat: Math.ceil(q2.bat), sig: r2(q2.sig), hp: r2(q2.hp / DRON_HP), ev: q2.ev, ...(q2.full && q2.ev >= 0 ? { full: 1 as const } : {}), f: q2.fynd };
    const v = a.car ? w.cars.get(a.car) : null; if (v) o.c = [v.x, v.y, v.z, v.yaw, v.vx, v.vy, v.vz, v.yr, v.steer, v.gr ? 1 : 0, v.pitch, v.roll].map((n) => Math.round(n * 1e4) / 1e4); return o;
  }
  private bases(t: Team): BaseInfo[] {
    const w = this.w, o: BaseInfo[] = []; for (const b of w.bases) { if (t === CRIME) o.push({ id: b.id, x: r1(b.x), z: r1(b.z), r: r1(b.r), ev: Math.round(b.ev), state: b.state, t: Math.round(b.t), src: b.src, smell: r1(b.smell), pow: Math.round(b.pow), hot: Math.round(b.hot) }); else if (b.ev >= 8 || b.state !== 'none') { const k = b.state === 'raid' || b.state === 'ready' || b.state === 'wait' ? 0 : 1 - b.ev / 60; o.push({ id: b.id, x: Math.round(b.x + b.ox * k), z: Math.round(b.z + b.oz * k), r: Math.round(b.r + 6 + 34 * k), ev: Math.round(b.ev), state: b.state, t: Math.round(b.t), src: Object.fromEntries(Object.entries(b.src).map(([q, n]) => [q, Math.round(n)])) }); } } return o;
  }
  private eco(a: Actor): EcoInfo {
    const w = this.w, cr = a.team === CRIME; return { rate: Math.round(w.rate), hist: w.rateH.slice(-40), coins: cr ? Math.round(w.coins * 1e4) / 1e4 : 0, vil: w.villages.map((v) => ({ rep: r1(v.rep), dem: Object.fromEntries(Object.entries(v.dem).map(([k, n]) => [k, r2(n)])), warn: Math.round(v.warn), order: cr && v.order ? { ...v.order, t: Math.round(v.order.t) } : null })), ext: w.ext.map((e) => ({ st: cr || e.st === 'called' || e.st === 'here' ? e.st : 'idle', t: Math.round(e.t), sum: cr ? Math.round(e.sum) : 0 })), bases: this.bases(a.team), budget: cr ? 0 : Math.round(w.budget), calls: cr ? [] : w.calls.map((q) => ({ id: q.id, k: q.k, x: r1(q.x), z: r1(q.z), txt: q.txt, t: Math.round(q.t) })), alarms: [...w.alarms.values()].filter((q) => cr || q.told).map((q) => ({ shell: q.shell, t: Math.max(0, Math.round(q.t - w.t)), ...(q.told ? {} : { d: Math.max(1, Math.round(q.jam - w.t)) }), ...(q.tyst ? { q: 1 as const } : {}) })), larm: larmInfo(w, a), van: w.van.st && w.cars.has(w.van.car) ? { car: w.van.car, st: w.van.st, t: Math.round(w.van.t) } : null, jam: cr ? w.jam.map((j) => ({ x: r1(j.x), z: r1(j.z), t: Math.round(j.t - w.t) })) : [] };
  }

  private snap(c: Cl, dirty: Set<string>, still: boolean): void {
    const w = this.w, a = c.a, o: Snap = { t: 's', T: Math.round(w.t * 1e4) / 1e4, me: this.me(c) }; const n = c.n++, D: [string, number, unknown][] = []; const every = (k: number) => c.full || (n + 1) % k === 0;
    const put = (k: string, v: unknown) => { const s = JSON.stringify(v); if (c.last[k] !== s) { c.last[k] = s; (o as unknown as Record<string, unknown>)[k] = v; } };
    if (c.full) { w.doors.forEach((d, i) => { if (d.open || d.lock) D.push(['d', i, this.misc('d', i)]); }); w.panes.forEach((p, i) => { if (p) D.push(['g', i, 1]); }); for (const [k, m] of [['t', w.trees], ['r', w.rocks], ['k', w.scraps]] as const) for (const [id, q] of m) if (q.left <= 0) D.push([k, id, 1]); for (const i of w.valt.keys()) D.push(['l', i, 1]); w.heists.forEach((_, i) => D.push(['h', i, this.misc('h', i)])); }
    // Gestalter
    const A: ActorRow[] = [], xA: number[] = []; for (const b of w.actors.values()) {
      if (b.gone || !this.visible(c, b)) { if (c.row.delete(b.id)) xA.push(b.id); continue; } const known = c.info.get(b.id); if (known === undefined || dirty.has('A' + b.id)) { const inf = { id: b.id, kind: b.kind, team: b.team, name: b.name, look: b.look, bot: b.bot, slot: b.slot, key: b.kind === 'pl' ? undefined : b.key }; const s = JSON.stringify(inf); if (s !== known) { c.info.set(b.id, s); D.push(['A', b.id, inf]); } }
      const row = this.aRow(b), s = row.join(); if (c.row.get(b.id) !== s) { c.row.set(b.id, s); A.push(row); }
    }
    for (const id of c.info.keys()) if (!w.actors.has(id)) { c.info.delete(id); if (c.row.delete(id)) xA.push(id); D.push(['A', id, null]); } if (A.length) o.A = A; if (xA.length) o.xA = xA;
    // Bilar
    const V: CarRow[] = [], xV: number[] = []; for (const v of w.cars.values()) { const d = this.near(c, v.x, v.z); if (d > (c.vrow.has(v.id) ? RV + 15 : RV)) { if (c.vrow.delete(v.id)) xV.push(v.id); continue; } const kn = c.vinfo.get(v.id); if (kn === undefined || dirty.has('V' + v.id)) { const inf: CarInfo = { id: v.id, k: v.k, col: v.col, team: v.team, seats: v.seats, cont: v.cont, ...(v.lock ? { lk: 1 } : {}) }; const s = JSON.stringify(inf); if (s !== kn) { c.vinfo.set(v.id, s); D.push(['V', v.id, inf]); } } const row = this.vRow(v), s = row.join(); if (c.vrow.get(v.id) !== s) { c.vrow.set(v.id, s); V.push(row); } }
    for (const id of c.vinfo.keys()) if (!w.cars.has(id)) { c.vinfo.delete(id); if (c.vrow.delete(id)) xV.push(id); D.push(['V', id, null]); } if (V.length) o.V = V; if (xV.length) o.xV = xV;
    if (w.thrown.length || c.last.O) put('O', w.thrown.filter((q) => this.near(c, q.x, q.z) < 110).map((q) => [q.id, q.k, r2(q.x), r2(q.y), r2(q.z)])); if (w.fires.length || w.smokes.length || c.last.F) put('F', [...w.fires.map((f) => [f.id, 0, r1(f.x), r1(f.y), r1(f.z), r1(f.r)]), ...w.smokes.map((f) => [f.id, 1, r1(f.x), r1(f.y), r1(f.z), 3.4])]);
    if (w.dron.size || c.last.N) { put('N', [...w.dron.values()].filter((q) => q.team === a.team || this.near(c, q.x, q.z) < 150).map((q): DronRow => [q.id, r2(q.x), r2(q.y), r2(q.z), r2(q.yaw), r2(q.pitch), (q.lamp ? DF.lamp : 0) | (q.varm ? DF.varm : 0) | (q.st === 3 ? DF.mark : 0) | (q.st === 4 ? DF.faller : 0) | (q.st === 1 || q.st === 2 ? DF.hem : 0), q.team])); if (every(3)) { const q = this.oga(c); put('H', q ? hetaPunkter(w, q) : []); } }
    // Saker i världen
    const send = (k: string, id: number, v: unknown) => { const key = k + id, s = JSON.stringify(v); if (c.ent.get(key) !== s) { c.ent.set(key, s); D.push([k, id, v]); } }; const drop = (k: string, id: number) => { if (c.ent.delete(k + id)) D.push([k, id, null]); };
    for (const key of dirty) { const k = key[0]!, id = +key.slice(1); if (k === 'P') { const p = w.pieces.get(id); if (!p) drop('P', id); else if (c.ent.has(key) || this.near(c, p.x, p.z) < RP) send('P', id, this.pInfo(id)); } else if (k === 'D') { const d = w.deps.get(id); if (!d) drop('D', id); else if (c.ent.has(key) || (this.near(c, d.x, d.z) < RD && this.depVis(c, d))) send('D', id, this.depInfo(d, d.team === a.team)); } else if (k === 'C') { const q = w.conts.get(id); if (!q || q.k === 'trunk') drop('C', id); else if (c.ent.has(key) || this.near(c, q.x, q.z) < 90) send('C', id, this.contInfo(q)); } else if ('dgtrkhl'.includes(k)) { const v = this.misc(k, id); if (v !== undefined) D.push([k, id, v]); } }
    if (every(8)) { for (const p of w.pieces.values()) { const q = this.near(c, p.x, p.z), h = c.ent.has('P' + p.id); if (!h && q < RP) send('P', p.id, this.pInfo(p.id)); else if (h && q > RP + 20) drop('P', p.id); } for (const d of w.deps.values()) { const q = this.near(c, d.x, d.z), h = c.ent.has('D' + d.id); if (!h && q < RD && this.depVis(c, d)) send('D', d.id, this.depInfo(d, d.team === a.team)); else if (h && (q > RD + 20 || (d.team !== a.team && (d.k === 'stash' ? q > 6 : d.k === 'tunnel' && !d.hitt && q > 7)))) drop('D', d.id); } for (const q of w.conts.values()) { if (q.k === 'trunk') continue; const l = this.near(c, q.x, q.z), h = c.ent.has('C' + q.id); if (!h && l < 90) send('C', q.id, this.contInfo(q)); else if (h && l > 110) drop('C', q.id); } }
    // Eget
    put('inv', a.inv.map(slotRow)); if (every(3) || a.craft.length) put('craft', { q: a.craft.map((j) => [j.r, j.n, r1(j.t)]), wb: w.benchLevel(a) }); const S = store(w, a); if (a.open && !S) a.open = 0; put('cont', S ? { id: S.id, k: S.c?.k ?? 'dep', n: S.d ? DEPLOY[S.d.k]!.n : S.c?.k === 'trunk' ? 'Bagageutrymme' : S.c?.k === 'bag' ? (S.c.ev ? 'Beslagsväska' : 'Väska') : S.c?.k === 'stash' ? 'Gömställets låda' : LOOTN[S.c?.lk ?? 'crate'] ?? 'Låda', s: S.s.map(slotRow), ok: S.d ? S.d.k : undefined } : 0);
    if (every(2) || a.act) { const u = still ? null : findUse(w, a); put('hint', u ? { k: u.k, id: u.id, label: u.label, dur: u.dur, x: r2(u.x), y: r2(u.y), z: r2(u.z), bad: u.bad, sub: u.sub } : 0); }
    if (every(6)) put('team', w.players(a.team).map((b) => ({ id: b.id, name: b.name, hp: Math.round(b.hp), st: b.st, w: Math.floor(b.wanted), x: r1(b.mv.x), z: r1(b.mv.z), car: b.car, bot: b.bot })));
    if (every(8)) { const M = w.match; put('W', { t: r2(w.time), day: w.day, hour: r2(w.hour), rain: r2(w.rain), wet: r2(w.wet), cloud: r2(w.cloud), pts: [Math.round(M.pts[1]), Math.round(M.pts[2])], over: M.over, days: M.days, target: M.target, mode: M.mode, left: Math.max(0, Math.round((M.days - w.day + 1) * 720 - w.time)), paused: this.paused }); }
    if (every(15)) put('eco', this.eco(a)); if (every(45)) put('score', w.players().map((b) => ({ id: b.id, name: b.name, team: b.team, bot: b.bot, ...b.stats, ping: [...this.cl].find((q) => q.a === b)?.ping ?? 0 })));
    if (c.ev.length) { o.e = c.ev; c.ev = []; } if (D.length) o.d = D; c.full = false; c.conn.send(o);
  }
  private pInfo(id: number) { const p = this.w.pieces.get(id)!; return { id, k: p.k, x: r3(p.x), y: r3(p.y), z: r3(p.z), yaw: Math.round(p.yaw * 1e5) / 1e5, g: p.g, hp: Math.round((p.hp / pieceHp(p.k as PieceKind, p.g)) * 100), st: r2(p.st), h: p.h === undefined ? undefined : r3(p.h), team: p.team }; }
}
const LOOTN: Record<string, string> = { trash: 'Sopcontainer', crate: 'Trälåda', tool: 'Verktygslåda', weapon: 'Vapenlåda', tech: 'Teknikskåp' };
export type { Cl }; void held; void count;
