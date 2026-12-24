/**
 * Direktkontakt mellan två datorer, utan server. Värden skickar en inbjudan, kompisen skickar tillbaka ett svar,
 * och sedan pratar datorerna direkt med varandra. Koderna är WebRTC:s handskakning, packad till ett par hundra tecken.
 */
import { PROTO } from '../../shared/net/proto.ts';

/** Publika tjänster som bara svarar på frågan "vilken adress syns jag på?". Ingen speltrafik går genom dem. */
const ICE: RTCConfiguration = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
interface Cand { ip: string; port: number; rfl: boolean }
export interface Card { answer: boolean; id: number; room: string; name: string; ufrag: string; pwd: string; fp: Uint8Array; c: Cand[] }

// ---------- Koder ----------
const enc = new TextEncoder(), dec = new TextDecoder();
const sum = (b: Uint8Array, n: number) => { let s = 17; for (let i = 0; i < n; i++) s = (s * 31 + b[i]!) & 0xffff; return s; };
const v6 = (ip: string): number[] => { const [a, b] = ip.split('::'), L = a ? a.split(':') : [], R = b !== undefined ? (b ? b.split(':') : []) : null; const w = R ? [...L, ...Array<string>(8 - L.length - R.length).fill('0'), ...R] : L; return w.flatMap((x) => { const n = parseInt(x || '0', 16); return [n >> 8, n & 255]; }); };
export function pack(k: Card): string {
  const o: number[] = [PROTO, k.id & 255, k.id >> 8]; const str = (s: string) => { const b = enc.encode(s); o.push(b.length, ...b); }; str(k.room); str(k.name); str(k.ufrag); str(k.pwd); o.push(...k.fp); o.push(k.c.length);
  for (const c of k.c) { const m = /^([0-9a-f-]{36})\.local$/i.exec(c.ip), t = m ? 2 : c.ip.includes(':') ? 1 : 0; o.push(t | (c.rfl ? 4 : 0)); if (m) for (const h of m[1]!.replace(/-/g, '').match(/../g)!) o.push(parseInt(h, 16)); else if (t) o.push(...v6(c.ip)); else o.push(...c.ip.split('.').map(Number)); o.push(c.port >> 8, c.port & 255); }
  const b = new Uint8Array(o.length + 2); b.set(o); const s = sum(b, o.length); b[o.length] = s >> 8; b[o.length + 1] = s & 255; let q = ''; for (const x of b) q += String.fromCharCode(x); return (k.answer ? 'RZS' : 'RZV') + btoa(q).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** Läser en kod ur inklistrad text. Ger en förklaring på svenska om den inte duger. */
export function unpack(txt: string, answer: boolean): Card | string {
  const m = /RZ([VS])([A-Za-z0-9_-]{60,})/.exec(txt.replace(/\s+/g, '')); if (!m) return 'Det där är ingen kod från RAZZIA. Kopiera hela texten.'; if ((m[1] === 'S') !== answer) return answer ? 'Det där är en inbjudan. Du ska ha svaret som din kompis får fram.' : 'Det där är ett svar. Det ska värden klistra in.';
  try {
    const b = Uint8Array.from(atob(m[2]!.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), n = b.length - 2; if (sum(b, n) !== ((b[n]! << 8) | b[n + 1]!)) return 'Koden är inte hel. Kopiera den igen.'; if (b[0] !== PROTO) return 'Ni har olika versioner av spelet. Ladda ner samma version båda två.';
    let i = 3; const str = () => { const l = b[i++]!; i += l; return dec.decode(b.subarray(i - l, i)); }; const k: Card = { answer, id: b[1]! | (b[2]! << 8), room: str(), name: str(), ufrag: str(), pwd: str(), fp: b.slice(i, (i += 32)), c: [] }; const N = b[i++]!; const hex = (a: Uint8Array) => [...a].map((x) => x.toString(16).padStart(2, '0')).join('');
    for (let q = 0; q < N; q++) { const f = b[i++]!, t = f & 3, l = t ? 16 : 4, a = b.subarray(i, (i += l)); const h = hex(a); const ip = t === 0 ? [...a].join('.') : t === 1 ? h.match(/.{4}/g)!.join(':') : `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local`; k.c.push({ ip, port: (b[i]! << 8) | b[i + 1]!, rfl: !!(f & 4) }); i += 2; }
    return k;
  } catch { return 'Koden går inte att läsa. Kopiera den igen.'; }
}
/** Plockar ut det som behövs ur webbläsarens egen beskrivning. */
export function card(sdp: string, o: Pick<Card, 'answer' | 'id' | 'room' | 'name'>): Card {
  const g = (r: RegExp) => r.exec(sdp)?.[1] ?? ''; const c: Cand[] = []; for (const l of sdp.split(/\r?\n/)) { const m = /^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/i.exec(l); if (m && m[1] !== '127.0.0.1' && m[1] !== '::1' && !c.some((q) => q.ip === m[1] && q.port === +m[2]!)) c.push({ ip: m[1]!, port: +m[2]!, rfl: m[3]!.toLowerCase() === 'srflx' }); }
  c.sort((a, b) => +b.rfl - +a.rfl); return { ...o, ufrag: g(/a=ice-ufrag:(\S+)/), pwd: g(/a=ice-pwd:(\S+)/), fp: Uint8Array.from(g(/a=fingerprint:sha-256 (\S+)/i).split(':').map((x) => parseInt(x, 16))), c: c.slice(0, 7) };
}
const line = (c: Cand, i: number) => `candidate:${i + 1} 1 udp ${(c.rfl ? 1686052607 : 2122260223) - i * 256} ${c.ip} ${c.port} typ ${c.rfl ? 'srflx raddr 0.0.0.0 rport 0' : 'host'}`;
export const toSdp = (k: Card): string => ['v=0', `o=- ${k.id + 1} 2 IN IP4 127.0.0.1`, 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...k.c.map((c, i) => 'a=' + line(c, i)), `a=ice-ufrag:${k.ufrag}`, `a=ice-pwd:${k.pwd}`, `a=fingerprint:sha-256 ${[...k.fp].map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join(':')}`, `a=setup:${k.answer ? 'active' : 'actpass'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');

// ---------- Röret ----------
const PART = 30000;
/** En öppen förbindelse. Stora meddelanden delas upp, för webbläsarna har en gräns per paket. */
export class Pipe {
  on: (s: string) => void = () => {}; lost: () => void = () => {}; private buf = ''; private done = false; private t = 0;
  constructor(private pc: RTCPeerConnection, private ch: RTCDataChannel) {
    ch.onmessage = (e) => { const s = String(e.data), k = s[0]; if (k === 'm') this.on(s.slice(1)); else { this.buf += s.slice(1); if (k === 'e') { const q = this.buf; this.buf = ''; this.on(q); } } }; ch.onclose = () => this.end(); ch.onerror = () => this.end();
    pc.onconnectionstatechange = () => { clearTimeout(this.t); if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.end(); else if (pc.connectionState === 'disconnected') this.t = window.setTimeout(() => this.end(), 12000); };
  }
  send(s: string): void { if (this.done || this.ch.readyState !== 'open' || this.ch.bufferedAmount > 4e6) return; if (s.length <= PART) { this.ch.send('m' + s); return; } for (let i = 0; i < s.length; i += PART) this.ch.send((i + PART >= s.length ? 'e' : 'p') + s.slice(i, i + PART)); }
  private end(): void { if (this.done) return; this.done = true; clearTimeout(this.t); try { this.pc.close(); } catch { /* redan stängd */ } this.lost(); }
  /** Stänger utan att meddela den egna sidan. */
  close(): void { if (this.done) return; this.done = true; clearTimeout(this.t); try { this.ch.close(); setTimeout(() => this.pc.close(), 400); } catch { /* redan stängd */ } }
}
const BLOCKED = 'Den här sidan släpper inte fram direktkontakt. Ladda ner spelet och öppna filen RAZZIA.html i stället.';
/** Visas spelet inuti en annan sida? */
const framed = () => { try { return window.top !== window; } catch { return true; } };
const open = (): RTCPeerConnection => { if (typeof RTCPeerConnection === 'undefined') throw new Error(BLOCKED); return new RTCPeerConnection(ICE); };
/** Väntar tills datorn vet sina adresser. Den publika adressen brukar komma inom en halv sekund; kommer den inte alls duger den lokala. */
const gather = (pc: RTCPeerConnection) => new Promise<void>((ok) => { let t = window.setTimeout(ok, 12000), any = false; const by = (ms: number) => { clearTimeout(t); t = window.setTimeout(ok, ms); }; pc.onicecandidate = (e) => { if (!e.candidate) { clearTimeout(t); ok(); } else if (/ typ srflx /.test(e.candidate.candidate)) by(500); else if (!any) { any = true; by(3000); } }; });
const mine = (pc: RTCPeerConnection, o: Pick<Card, 'answer' | 'id' | 'room' | 'name'>): string => { const k = card(pc.localDescription?.sdp ?? '', o); if (!k.c.length || !k.pwd) throw new Error(framed() ? BLOCKED : 'Datorn hittar ingen väg ut på nätet. Är du uppkopplad?'); return pack(k); };

/** Värdens inbjudan till en kompis. */
export class Invite {
  id = 1 + Math.floor(Math.random() * 65000); code = ''; state: 'öppen' | 'kopplar' | 'klar' | 'fel' = 'öppen'; private pc = open(); private t = 0;
  constructor(private room: string, private name: string, private opened: (p: Pipe) => void, public change: () => void = () => {}) {}
  async make(): Promise<string> { const ch = this.pc.createDataChannel('razzia', { ordered: true }), g = gather(this.pc); ch.onopen = () => { clearTimeout(this.t); this.state = 'klar'; this.opened(new Pipe(this.pc, ch)); this.change(); }; await this.pc.setLocalDescription(await this.pc.createOffer()); await g; return (this.code = mine(this.pc, { answer: false, id: this.id, room: this.room, name: this.name })); }
  async accept(k: Card): Promise<void> { if (this.state === 'klar' || this.state === 'kopplar') return; this.state = 'kopplar'; this.change(); this.t = window.setTimeout(() => { if (this.state !== 'kopplar') return; this.state = 'fel'; this.close(); this.change(); }, 25000); await this.pc.setRemoteDescription({ type: 'answer', sdp: toSdp(k) }); }
  close(): void { clearTimeout(this.t); if (this.state !== 'klar') this.pc.close(); }
}
/** Kompisens svar på en inbjudan. */
export class Reply {
  code = ''; private pc = open(); private t = 0; private done = false;
  constructor(readonly to: Card, private name: string, private opened: (p: Pipe) => void) {}
  async make(): Promise<string> {
    const { pc, to } = this, g = gather(pc); pc.ondatachannel = (e) => { const ch = e.channel, go = () => { if (this.done) return; this.done = true; clearInterval(this.t); this.opened(new Pipe(pc, ch)); }; if (ch.readyState === 'open') go(); else ch.onopen = go; };
    await pc.setRemoteDescription({ type: 'offer', sdp: toSdp(to) }); await pc.setLocalDescription(await pc.createAnswer()); await g;
    this.t = window.setInterval(() => { if (pc.connectionState === 'connected' || this.done) return; to.c.forEach((c, i) => { pc.addIceCandidate({ candidate: line(c, i), sdpMid: '0', sdpMLineIndex: 0 }).catch(() => {}); }); }, 4000); /* det tar en stund innan värden klistrat in svaret: håll vägen genom routern öppen så länge */
    return (this.code = mine(pc, { answer: true, id: to.id, room: to.room, name: this.name }));
  }
  close(): void { this.done = true; clearInterval(this.t); this.pc.close(); }
}
