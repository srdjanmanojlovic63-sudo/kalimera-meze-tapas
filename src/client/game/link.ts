/** Förbindelsen till spelvärlden: en arbetstråd (ensam), en arbetstråd som kompisar kopplar upp sig mot (värd), en kompis dator eller en server. */
import type { Hello, ToClient, ToServer } from '../../shared/net/proto.ts';
import { Invite, unpack, type Pipe } from './p2p.ts';
import simSource from 'worker:sim';

export interface Link { send(m: ToServer): void; close(): void; on: (m: ToClient) => void; lost: (why: string) => void; readonly local: boolean; /** finns när den här datorn är värd */ readonly host?: HostLink }

const spawn = (): [Worker, string] => { const url = URL.createObjectURL(new Blob([simSource], { type: 'text/javascript' })); return [new Worker(url), url]; };

export class WorkerLink implements Link {
  on: (m: ToClient) => void = () => {}; lost: (why: string) => void = () => {}; readonly local = true; private w: Worker; private url: string;
  constructor(h: Hello) { [this.w, this.url] = spawn(); this.w.onmessage = (e) => this.on(e.data as ToClient); this.w.onerror = (e) => { console.error('arbetstråd', e.message, e.lineno); this.lost('Spelvärlden stannade: ' + e.message); }; this.w.postMessage(h); }
  send(m: ToServer): void { this.w.postMessage(m); }
  close(): void { this.w.terminate(); URL.revokeObjectURL(this.url); }
}
export class WsLink implements Link {
  on: (m: ToClient) => void = () => {}; lost: (why: string) => void = () => {}; readonly local = false; private s: WebSocket | null = null; private q: string[] = []; private done = false; private tries = 0; private got = false;
  constructor(private url: string, private hello: Hello) { this.open(); }
  private open(): void {
    const s = new WebSocket(this.url); this.s = s; s.onopen = () => { this.tries = 0; s.send(JSON.stringify(this.hello)); for (const m of this.q) s.send(m); this.q = []; };
    s.onmessage = (e) => { const m = JSON.parse(String(e.data)) as ToClient; if (m.t === 'welcome') { this.got = true; this.hello.tok = m.tok; this.hello.room = m.room; } if (m.t === 'err') this.done = true; this.on(m); };
    s.onclose = () => { if (this.done) return; if (!this.got || this.tries >= 6) { this.done = true; this.lost(this.got ? 'Tappade kontakten med servern.' : 'Får ingen kontakt med servern.'); return; } this.tries++; setTimeout(() => { if (!this.done) this.open(); }, 500 * this.tries); };
  }
  send(m: ToServer): void { if (this.s?.readyState === 1) this.s.send(JSON.stringify(m)); else if (m.t !== 'i' && m.t !== 'ping') this.q.push(JSON.stringify(m)); }
  close(): void { this.done = true; this.s?.close(); }
}
/** Du är värd: spelvärlden körs på din dator och kompisarna kopplar upp sig direkt mot den. */
export class HostLink implements Link {
  on: (m: ToClient) => void = () => {}; lost: (why: string) => void = () => {}; readonly local = false; readonly host = this; code = ''; invites: Invite[] = []; /** sparar ett fritt läge */ keep: (d: unknown) => void = () => {}; private w: Worker; private url: string; private pipes = new Map<number, Pipe>(); private n = 1;
  constructor(private hello: Hello, save?: unknown) {
    [this.w, this.url] = spawn(); this.w.onerror = (e) => { console.error('arbetstråd', e.message, e.lineno); this.lost('Spelvärlden stannade: ' + e.message); };
    this.w.onmessage = (e) => { const { c, m, s, x, k } = e.data as { c: number; m?: ToClient; s?: string; x?: 1; k?: unknown }; if (k) { this.keep(k); return; } if (!c) { if (m) { if (m.t === 'lobby') this.code = m.code; else if (m.t === 'welcome') this.code = m.room; this.on(m); } return; } const p = this.pipes.get(c); if (s) p?.send(s); if (x) { this.pipes.delete(c); p?.close(); } }; this.w.postMessage({ host: 1, save }); this.send(hello);
  }
  send(m: ToServer): void { this.w.postMessage({ c: 0, m }); }
  /** Gör en ny inbjudan. Koden finns i .code när löftet är klart. */
  async invite(): Promise<Invite> { const i = new Invite(this.code, this.hello.name, (p) => this.add(p)); this.invites.push(i); while (this.invites.length > 6) this.invites.shift()!.close(); await i.make(); return i; }
  /** Tar emot svaret från en kompis. Ger en förklaring om koden inte duger. */
  async accept(txt: string): Promise<Invite | string> { const k = unpack(txt, true); if (typeof k === 'string') return k; const i = this.invites.find((q) => q.id === k.id); if (!i) return 'Svaret hör till en annan inbjudan. Skicka en ny kod.'; if (i.state === 'fel') return 'Den inbjudan har gått ut. Skicka en ny kod.'; try { await i.accept(k); } catch (e) { console.error(e); return 'Koden går inte att använda. Skicka en ny.'; } return i; }
  private add(p: Pipe): void { const c = this.n++; this.pipes.set(c, p); p.on = (s) => this.w.postMessage({ c, s }); p.lost = () => { this.pipes.delete(c); this.w.postMessage({ c, x: 1 }); }; this.w.postMessage({ c, o: 1 }); }
  close(): void { for (const i of this.invites) i.close(); for (const p of this.pipes.values()) p.close(); this.pipes.clear(); this.w.postMessage({ bye: 1 }); setTimeout(() => { this.w.terminate(); URL.revokeObjectURL(this.url); }, 600); /* hinner spara ett fritt läge */ }
}
/** Du går med hos en kompis som är värd. */
export class PeerLink implements Link {
  on: (m: ToClient) => void = () => {}; lost: (why: string) => void = () => {}; readonly local = false; private done = false;
  constructor(private p: Pipe, hello: Hello) { p.on = (s) => { const m = JSON.parse(s) as ToClient; if (m.t === 'err') this.done = true; this.on(m); }; p.lost = () => { if (!this.done) { this.done = true; this.lost('Tappade kontakten med värden.'); } }; this.send(hello); }
  send(m: ToServer): void { this.p.send(JSON.stringify(m)); }
  close(): void { this.done = true; this.p.close(); }
}
