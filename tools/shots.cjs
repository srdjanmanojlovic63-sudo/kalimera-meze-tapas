// Renderar stillbilder ur utvecklingsvyn: node tools/shots.cjs shots.json utmapp
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const dist = path.join(__dirname, '../dist'); const [, , file, out, q = 'high'] = process.argv; const shots = JSON.parse(fs.readFileSync(file, 'utf8')); fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((a, b) => { const f = path.join(dist, decodeURIComponent(a.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { b.writeHead(404); b.end(); } else { b.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'text/javascript' }); b.end(d); } }); }); await new Promise((r) => srv.listen(0, r));
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const pg = await br.newPage(); pg.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL_CLOSE_PATH/.test(t)) console.log('[' + m.type() + ']', t.slice(0, 3000)); }); pg.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.slice(0, 800)));
  await pg.goto(`http://localhost:${srv.address().port}/viewer.html?q=${q}`); const t0 = Date.now(); while (!(await pg.evaluate(() => window.ready || window.fail))) { if (Date.now() - t0 > 400000) { console.log('timeout'); break; } await new Promise((r) => setTimeout(r, 500)); }
  console.log(await pg.evaluate(() => window.fail || window.log.join('\n'))); console.log('stats', await pg.evaluate(() => JSON.stringify(window.gfx?.world.stats)));
  for (const [name, s] of Object.entries(shots)) { const t = Date.now(); try { const d = await pg.evaluate((x) => window.shot(x), s); fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); console.log(name, Date.now() - t, 'ms', await pg.evaluate(() => JSON.stringify(window.gfx.r.info.render))); } catch (e) { console.log(name, 'FEL', e.message.slice(0, 500)); } }
  await br.close(); srv.close();
})();
