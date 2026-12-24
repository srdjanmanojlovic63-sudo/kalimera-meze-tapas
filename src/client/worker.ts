/** Arbetstråden som kör hela spelvärlden när du spelar ensam. Exakt samma rum som på servern. */
import { Room, type Cl } from '../shared/net/room.ts';
import type { ToServer } from '../shared/net/proto.ts';

let room: Room | null = null, cl: Cl | null = null, last = 0, acc = 0;
const post = (m: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m);
self.onmessage = (e: MessageEvent) => {
  const m = e.data as ToServer | { t: 'stop' };
  if (m.t === 'stop') { room = null; cl = null; return; }
  if (m.t === 'hello') {
    try { room = new Room('SOLO', { mode: 'match', days: 3, target: 300, size: 2, bots: true, ...m.opt, solo: true }, m.save); const c = room.join({ send: post }, m); if (typeof c === 'string') { post({ t: 'err', txt: c }); return; } cl = c; last = performance.now(); acc = 0; } catch (er) { post({ t: 'err', txt: 'Världen kunde inte startas: ' + String((er as Error)?.message ?? er) }); console.error(er); }
    return;
  }
  if (room && cl) room.msg(cl, m);
};
setInterval(() => { // 30 steg i sekunden, oberoende av bildfrekvensen
  if (!room) return; const n = performance.now(); acc += Math.min(200, n - last); last = n; let k = 0; while (acc >= 1000 / 30 && k++ < 5) { acc -= 1000 / 30; try { room.tick(); } catch (er) { console.error('simulering', er); } } if (acc > 200) acc = 0;
}, 5);
