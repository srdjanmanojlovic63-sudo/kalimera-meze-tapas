/** Alla rum på en server: väntrum, start av matcher, återanslutning och öppna rum. Vet inget om hur meddelandena skickas. */
import { cleanText, sanitizeLook, type Look } from '../data/look.ts';
import { PROTO, type Hello, type LobbyMsg, type RoomOpt, type RoomRow, type ToServer } from './proto.ts';
import { Room, type Cl, type Conn } from './room.ts';
import { saveWorld } from './save.ts';

export interface Peer { id: number; conn: Conn; tok: string; name: string; look: Look; team: 1 | 2; ready: boolean; lob: Lobby | null; cl: Cl | null; n: number; dead: boolean }
export interface HubOpt { max?: number; /** läser in ett sparat fritt rum */ load?: (code: string) => { opt: RoomOpt; data: unknown } | null; store?: (code: string, opt: RoomOpt, data: unknown) => void; log?: (s: string) => void }
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);
export function cleanOpt(o: Partial<RoomOpt> | undefined, base?: RoomOpt): RoomOpt { const b: RoomOpt = base ?? { mode: 'match', days: 3, target: 300, size: 2, bots: true, skill: 1, pub: false }; const q = o ?? {}; return { mode: q.mode === 'sandbox' || q.mode === 'match' ? q.mode : b.mode, days: num(q.days, 1, 9, b.days), target: num(q.target, 50, 2000, b.target), size: num(q.size, 1, 4, b.size), bots: typeof q.bots === 'boolean' ? q.bots : b.bots, skill: num(q.skill, 0, 2, b.skill ?? 1), pub: typeof q.pub === 'boolean' ? q.pub : b.pub }; }

class Lobby {
  peers = new Set<Peer>(); room: Room | null = null; host = ''; idle = 0; saveT = 0; private save: unknown;
  constructor(public code: string, public opt: RoomOpt, private hub: Hub, save?: unknown) { this.save = save; if (save) this.begin(); }
  count(t: number, but?: Peer): number { let n = 0; for (const p of this.peers) if (p !== but && p.team === t) n++; return n; }
  /** Skickar väntrummets läge till alla som inte är inne i spelet. */
  cast(): void { const l = [...this.peers]; for (const p of l) if (!p.cl) p.conn.send({ t: 'lobby', code: this.code, opt: this.opt, tok: p.tok, host: p.tok === this.host, players: l.map((q) => ({ id: q.id, name: q.name, team: q.team, ready: q.ready, me: q === p, host: q.tok === this.host, look: q.look })) } satisfies LobbyMsg); }
  private begin(): void { this.room = new Room(this.code, { ...this.opt, seed: Math.floor(Math.random() * 1e6) }, this.save); this.save = undefined; }
  start(): void { if (this.room) return; this.begin(); for (const p of this.peers) this.enter(p); this.hub.log(`Rum ${this.code}: matchen börjar med ${this.peers.size} spelare`); }
  enter(p: Peer): void { const h: Hello = { t: 'hello', v: PROTO, name: p.name, look: p.look, team: p.team, tok: p.tok }; const c = this.room!.join(p.conn, h); if (typeof c === 'string') { p.conn.send({ t: 'err', txt: c }); return; } p.cl = c; p.team = c.a.team as 1 | 2; }
  add(p: Peer): void { for (const q of [...this.peers]) if (q.tok === p.tok) { this.peers.delete(q); q.lob = null; q.dead = true; if (q.cl) q.cl = null; q.conn.close?.(); } this.peers.add(p); p.lob = this; if (!this.host || ![...this.peers].some((q) => q.tok === this.host)) this.host = p.tok; this.idle = 0; if (this.room) this.enter(p); else { if (this.count(p.team, p) >= this.opt.size) p.team = p.team === 1 ? 2 : 1; } this.cast(); }
  drop(p: Peer): void { if (!this.peers.delete(p)) return; p.lob = null; if (p.cl && this.room) this.room.leave(p.cl); p.cl = null; if (this.host === p.tok) this.host = [...this.peers][0]?.tok ?? ''; this.cast(); }
  /** Tillbaka till väntrummet efter en färdig match. */
  again(): void { if (!this.room) return; this.room = null; for (const p of this.peers) { p.cl = null; p.ready = false; } this.cast(); }
  tick(dt: number): boolean {
    if (this.room) { this.room.tick(); if (this.opt.mode === 'sandbox' && (this.saveT += dt) > 60) { this.saveT = 0; this.keep(); } } if (this.peers.size) { this.idle = 0; return true; } this.idle += dt; if (this.idle < (this.room ? 120 : 30)) return true; this.keep(); return false;
  }
  keep(): void { if (this.room && this.opt.mode === 'sandbox') this.hub.o.store?.(this.code, this.opt, saveWorld(this.room.w)); }
}

export class Hub {
  rooms = new Map<string, Lobby>(); private ids = 1; private seen = 0;
  constructor(public o: HubOpt = {}) {}
  log(s: string): void { this.o.log?.(s); }
  connect(conn: Conn): Peer { return { id: this.ids++, conn, tok: '', name: 'Spelare', look: sanitizeLook(null), team: 1, ready: false, lob: null, cl: null, n: 0, dead: false }; }
  private code(): string { for (;;) { let s = ''; for (let i = 0; i < 4; i++) s += ABC[Math.floor(Math.random() * ABC.length)]; if (!this.rooms.has(s)) return s; } }
  private hello(p: Peer, h: Hello): void {
    if (h.v !== PROTO) { p.conn.send({ t: 'err', txt: 'Du har en annan version av spelet än servern. Ladda om sidan.' }); return; }
    p.tok = String(h.tok || '').slice(0, 40) || Math.random().toString(36).slice(2) + this.seen++; p.name = cleanText(String(h.name || ''), 16) || 'Spelare'; p.look = sanitizeLook(h.look); p.team = h.team === 2 ? 2 : h.team === 1 ? 1 : 1; const c = String(h.room ?? '').toUpperCase().replace(/[^A-Z0-9*]/g, '').slice(0, 8);
    let l: Lobby | null | undefined; if (c === '*') { l = [...this.rooms.values()].find((r) => r.opt.pub && r.peers.size < r.opt.size * 2 && !r.room?.w.match.over); if (!l) l = this.make({ ...cleanOpt(h.opt), pub: true }); if (l && !h.team) p.team = l.count(1) <= l.count(2) ? 1 : 2; }
    else if (c) { l = this.rooms.get(c); if (!l) { const s = this.o.load?.(c); if (s) { l = new Lobby(c, cleanOpt(s.opt), this, s.data); this.rooms.set(c, l); } } if (!l) { p.conn.send({ t: 'err', txt: `Rummet ${c} finns inte. Kontrollera koden.` }); return; } if (l.peers.size >= l.opt.size * 2 && ![...l.peers].some((q) => q.tok === p.tok)) { p.conn.send({ t: 'err', txt: 'Rummet är fullt.' }); return; } }
    else l = this.make(cleanOpt(h.opt)); if (!l) { p.conn.send({ t: 'err', txt: 'Servern har inte plats för fler rum just nu.' }); return; } l.add(p); this.log(`${p.name} gick in i rum ${l.code}`);
  }
  private make(o: RoomOpt): Lobby | null { if (this.rooms.size >= (this.o.max ?? 24)) return null; const l = new Lobby(this.code(), o, this); this.rooms.set(l.code, l); return l; }
  msg(p: Peer, m: ToServer): void {
    if (p.dead || !m || typeof m !== 'object') return; if (++p.n > 160) return; if (m.t === 'hello') { if (!p.lob) this.hello(p, m); return; } const l = p.lob; if (!l) return;
    if (l.room && p.cl) { if (m.t === 'again') { if (l.room.w.match.over) l.again(); return; } if (m.t === 'team' || m.t === 'ready' || m.t === 'opt' || m.t === 'start' || m.t === 'pause' || m.t === 'debug' || m.t === 'save') return; l.room.msg(p.cl, m); return; }
    const host = p.tok === l.host; switch (m.t) {
      case 'team': { const t = m.team === 2 ? 2 : 1; if (t !== p.team && l.count(t) < l.opt.size) { p.team = t; p.ready = false; l.cast(); } break; } case 'ready': p.ready = !!m.on; l.cast(); break; case 'opt': if (host) { l.opt = cleanOpt(m.opt, l.opt); l.cast(); } break;
      case 'start': if (host) l.start(); break; case 'look': p.look = sanitizeLook(m.look); l.cast(); break; case 'chat': { const txt = String(m.txt ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 140).trim(); if (txt) for (const q of l.peers) q.conn.send({ t: 'chat', from: p.name, team: p.team, txt, all: true }); break; } case 'ping': p.conn.send({ t: 'pong', n: m.n }); break; default: break;
    }
  }
  close(p: Peer): void { p.dead = true; p.lob?.drop(p); }
  private secT = 0;
  /** Kör alla rum ett steg. Ska anropas 30 gånger i sekunden. */
  tick(): void { const dt = 1 / 30; if ((this.secT += dt) >= 1) { this.secT = 0; for (const l of this.rooms.values()) for (const p of l.peers) p.n = 0; } for (const [c, l] of this.rooms) { let ok = true; try { ok = l.tick(dt); } catch (e) { this.log(`Fel i rum ${c}: ${String((e as Error)?.stack ?? e)}`); } if (!ok) { this.rooms.delete(c); this.log(`Rum ${c} stängdes`); } } }
  list(): RoomRow[] { return [...this.rooms.values()].filter((l) => l.opt.pub).map((l) => ({ code: l.code, n: l.peers.size, of: l.opt.size * 2, on: !!l.room, mode: l.opt.mode, host: [...l.peers].find((p) => p.tok === l.host)?.name ?? '' })); }
  saveAll(): void { for (const l of this.rooms.values()) l.keep(); }
}
