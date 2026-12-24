/** Förbindelsen till spelvärlden: antingen en arbetstråd (ensam) eller en server över nätet. */
import type { Hello, ToClient, ToServer } from '../../shared/net/proto.ts';
import simSource from 'worker:sim';

export interface Link { send(m: ToServer): void; close(): void; on: (m: ToClient) => void; lost: (why: string) => void; readonly local: boolean }

export class WorkerLink implements Link {
  on: (m: ToClient) => void = () => {}; lost: (why: string) => void = () => {}; readonly local = true; private w: Worker; private url: string;
  constructor(h: Hello) { this.url = URL.createObjectURL(new Blob([simSource], { type: 'text/javascript' })); this.w = new Worker(this.url); this.w.onmessage = (e) => this.on(e.data as ToClient); this.w.onerror = (e) => { console.error('arbetstråd', e.message, e.lineno); this.lost('Spelvärlden stannade: ' + e.message); }; this.w.postMessage(h); }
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
