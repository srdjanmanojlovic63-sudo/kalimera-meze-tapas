/** Arbetstråden som kör hela spelvärlden när du spelar ensam eller är värd för dina kompisar. Exakt samma rum som på servern. */
import { Hub, type Peer } from '../shared/net/lobby.ts';
import { Room, type Cl } from '../shared/net/room.ts';
import type { RoomOpt, ToServer } from '../shared/net/proto.ts';

let room: Room | null = null, cl: Cl | null = null, last = 0, acc = 0;
const post = (m: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m);
// Värd: c = vem det gäller (0 är du själv), m = meddelande, s = samma sak som text, o = kopplade upp sig, x = försvann
type FromHost = { host: 1; save?: { opt: RoomOpt; data: unknown } } | { c: number; m?: ToServer; s?: string; o?: 1; x?: 1 };
let hub: Hub | null = null; const peers = new Map<number, Peer>();
function hosting(m: FromHost): void {
  if ('host' in m) { const s = m.save; hub = new Hub({ max: 1, load: () => (s ? { opt: s.opt, data: s.data } : null), store: (_, opt, data) => post({ c: 0, k: { opt, data } }) }); last = performance.now(); acc = 0; return; } if (!hub) return; const c = m.c; let p = peers.get(c); if (m.x) { if (p) { peers.delete(c); hub.close(p); } return; }
  if (!p) { p = hub.connect({ send: (q) => post(c ? { c, s: JSON.stringify(q) } : { c, m: q }), close: () => post({ c, x: 1 }) }); peers.set(c, p); } if (m.o) return; try { hub.msg(p, m.s ? (JSON.parse(m.s) as ToServer) : m.m!); } catch (er) { console.error('meddelande', er); }
}
self.onmessage = (e: MessageEvent) => {
  // Spelets egna meddelanden har alltid t. Värdens kuvert har det aldrig. Kommandon heter också c, så gå aldrig på det.
  if ('bye' in e.data) { hub?.saveAll(); hub = null; return; } if (!('t' in e.data)) { hosting(e.data as FromHost); return; }
  const m = e.data as ToServer | { t: 'stop' };
  if (m.t === 'stop') { room = null; cl = null; return; }
  if (m.t === 'hello') {
    try { room = new Room('SOLO', { mode: 'match', days: 3, target: 150, size: 2, bots: true, ...m.opt, solo: true }, m.save); const c = room.join({ send: post }, m); if (typeof c === 'string') { post({ t: 'err', txt: c }); return; } cl = c; last = performance.now(); acc = 0; } catch (er) { post({ t: 'err', txt: 'Världen kunde inte startas: ' + String((er as Error)?.message ?? er) }); console.error(er); }
    return;
  }
  if (room && cl) room.msg(cl, m);
};
setInterval(() => { // 30 steg i sekunden, oberoende av bildfrekvensen
  if (!room && !hub) return; const n = performance.now(); acc += Math.min(200, n - last); last = n; let k = 0; while (acc >= 1000 / 30 && k++ < 5) { acc -= 1000 / 30; try { if (hub) hub.tick(); else room!.tick(); } catch (er) { console.error('simulering', er); } } if (acc > 200) acc = 0;
}, 5);
