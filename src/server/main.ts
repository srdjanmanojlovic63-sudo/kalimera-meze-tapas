/** Spelservern: visar spelets sida och kör alla rum. Starta med npm start. */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { WebSocketServer, type WebSocket } from 'ws';
import { Hub, type Peer } from '../shared/net/lobby.ts';
import type { RoomOpt, ToServer } from '../shared/net/proto.ts';

const here = dirname(fileURLToPath(import.meta.url)), saves = join(here, '..', 'saves'), arg = (n: string) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : undefined; };
const PORT = Number(arg('port') ?? process.env.PORT ?? 8080), HOST = arg('host') ?? process.env.HOST ?? '0.0.0.0', time = () => new Date().toTimeString().slice(0, 8), log = (s: string) => console.log(`${time()}  ${s}`);
const hub = new Hub({ max: Number(process.env.MAX_ROOMS ?? 24), log, load: (c) => { try { const f = join(saves, `${c}.json`); return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as { opt: RoomOpt; data: unknown }) : null; } catch (e) { log(`Kunde inte läsa rum ${c}: ${String(e)}`); return null; } }, store: (c, opt, data) => { try { mkdirSync(saves, { recursive: true }); const f = join(saves, `${c}.json`); writeFileSync(f + '.tmp', JSON.stringify({ opt, data })); renameSync(f + '.tmp', f); } catch (e) { log(`Kunde inte spara rum ${c}: ${String(e)}`); } } });

// ---------- Sidan ----------
const TYPE: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' }; const cache = new Map<string, { t: number; raw: Buffer; gz: Buffer }>();
const OPEN = new Set(['/index.html', '/game.js', '/razzia.html']), PAGE = existsSync(join(here, 'index.html')) ? join(here, 'index.html') : join(here, '..', 'RAZZIA.html'); // färdigbyggt: hela spelet i en fil
const http = createServer((q, r) => {
  const p = normalize(decodeURIComponent((q.url ?? '/').split('?')[0]!)).replace(/\\/g, '/'); if (p === '/rooms') { r.writeHead(200, { 'content-type': TYPE['.json']!, 'cache-control': 'no-store', 'access-control-allow-origin': '*' }); r.end(JSON.stringify(hub.list())); return; }
  const f = p === '/' ? '/index.html' : p, file = f === '/index.html' ? PAGE : join(here, f); if ((q.method !== 'GET' && q.method !== 'HEAD') || !OPEN.has(f) || !existsSync(file)) { r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); r.end('Finns inte'); return; }
  const t = statSync(file).mtimeMs; let c = cache.get(file); if (!c || c.t !== t) { const raw = readFileSync(file); c = { t, raw, gz: gzipSync(raw) }; cache.set(file, c); } const tag = `"${Math.round(t)}"`; if (q.headers['if-none-match'] === tag) { r.writeHead(304); r.end(); return; } const gz = /\bgzip\b/.test(String(q.headers['accept-encoding'] ?? '')); r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream', etag: tag, 'cache-control': 'no-cache', ...(gz ? { 'content-encoding': 'gzip' } : {}) }); r.end(q.method === 'HEAD' ? undefined : gz ? c.gz : c.raw);
});

// ---------- Spelet ----------
const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 64 * 1024, perMessageDeflate: { threshold: 600, zlibDeflateOptions: { level: 3 } } }); const alive = new WeakMap<WebSocket, boolean>();
wss.on('connection', (s) => {
  alive.set(s, true); (s as unknown as { _socket?: { setNoDelay(b: boolean): void } })._socket?.setNoDelay(true); const p: Peer = hub.connect({ send: (m) => { if (s.readyState === 1 && s.bufferedAmount < 2e6) s.send(JSON.stringify(m)); }, close: () => s.close() });
  s.on('message', (d) => { let m: ToServer; try { m = JSON.parse(String(d)) as ToServer; } catch { return; } try { hub.msg(p, m); } catch (e) { log(`Fel från ${p.name}: ${String((e as Error)?.stack ?? e)}`); } }); s.on('pong', () => alive.set(s, true)); s.on('close', () => hub.close(p)); s.on('error', () => s.terminate());
});
setInterval(() => { for (const s of wss.clients) { if (!alive.get(s)) { s.terminate(); continue; } alive.set(s, false); s.ping(); } }, 10000);
let last = performance.now(), acc = 0; setInterval(() => { const n = performance.now(); acc += Math.min(250, n - last); last = n; while (acc >= 1000 / 30) { acc -= 1000 / 30; hub.tick(); } }, 5);

const fail = (e: NodeJS.ErrnoException) => { if (e.code === 'EADDRINUSE') console.error(`\nPort ${PORT} används redan. Stäng det andra programmet eller välj en annan port:\n  npm start -- --port ${PORT + 1}\n`); else console.error(e); process.exit(1); }; http.on('error', fail); wss.on('error', fail);
http.listen(PORT, HOST, () => {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i!.address), url = `http://localhost:${PORT}`; console.log(`\n  RAZZIA är igång\n\n  På den här datorn:      ${url}${ips.map((i) => `\n  Andra i samma nätverk:  http://${i}:${PORT}`).join('')}\n\n  Stäng servern med Ctrl+C.\n`);
  if (process.argv.includes('--open')) { try { const c = process.platform === 'win32' ? spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }) : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' }); c.on('error', () => {}); c.unref(); } catch { /* öppna sidan själv */ } }
});
const bye = () => { hub.saveAll(); process.exit(0); }; process.on('SIGINT', bye); process.on('SIGTERM', bye);
