// Filmar en scen ur spelet bild för bild, med ljud. node tools/film.cjs <scen> <utmapp> <sekunder> ["q=high&w=1280&h=720&rutor=0,30,60"]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const [namn, ut, sek, query = ''] = process.argv.slice(2); const Q = new URLSearchParams(query), w = Number(Q.get('w') || 1280), h = Number(Q.get('h') || 720); fs.mkdirSync(ut, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const page = await b.newPage({ viewport: { width: w, height: h } }); let fel = 0;
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|GL Driver/.test(t) && fel++ < 12) console.log('[' + m.type() + ']', t.slice(0, 600)); } else if (m.type() === 'log') console.log(m.text().slice(0, 400)); }); page.on('pageerror', (e) => console.log('FEL', String(e.stack || e).slice(0, 900)));
  const sv = Q.get('save'); if (sv) await page.addInitScript(`window.__save = ${fs.readFileSync(sv, 'utf8')};`); const hud = Q.get('hud') === '1';
  await page.exposeFunction('spara', async (n, d) => { const f = path.join(ut, String(n).padStart(5, '0') + '.jpg'); if (hud) await page.screenshot({ path: f, type: 'jpeg', quality: 95 }); else fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); });
  const t0 = Date.now(); await page.goto('file://' + path.resolve(__dirname, '../dist/film.html') + '?sek=' + sek + '&' + query); await page.waitForFunction('window.ready||window.fail', null, { timeout: 280000 }); const f = await page.evaluate('window.fail'); if (f) { console.log('FEL', f); await b.close(); process.exit(1); } console.log('klar', Date.now() - t0, 'ms');
  for (const s of fs.readdirSync(path.join(__dirname, 'film')).filter((x) => x.endsWith('.js')).sort()) await page.addScriptTag({ path: path.join(__dirname, 'film', s) }); const ex = Q.get('extra'); if (ex) await page.addScriptTag({ path: ex });
  const bara = Q.get('rutor') ? Q.get('rutor').split(',').map(Number) : null, n = Math.round(Number(sek) * 30);
  try { if (namn === 'musik') await page.evaluate((s) => window.musik(...window.MUSIK(s)), Number(sek)); else console.log(namn, await page.evaluate(([a, n, l]) => window.filma(a, n, l ?? undefined), [namn, n, bara])); const d = await page.evaluate('window.wav'); fs.writeFileSync(path.join(ut, 'ljud.wav'), Buffer.from(d, 'base64')); } catch (e) { console.log('FEL', String(e.stack || e).slice(0, 1500)); }
  await b.close(); process.exit(0);
})();
