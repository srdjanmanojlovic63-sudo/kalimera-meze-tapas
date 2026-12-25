// Ritar filmens texter och logga som genomskinliga bilder, en per filmruta. node tools/film/text.cjs <utmapp> [w] [h] [ruta,ruta,…]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), esbuild = require('esbuild');
const FPS = 30, rot = path.join(__dirname, '../..');
/* [från s, till s, rubrik, underrad] – klippen ligger på 2,5 sekunder */
const TEXTER = [
  [0.9, 4.75, 'Norrhamn', 'En stad. Två lag.'], [5.2, 7.35, 'En levande stad', 'Folk, affärer och torghandel'], [7.7, 9.85, 'Och fyra byar', 'Dit du åker för att sälja'],
  [10.3, 14.8, 'Skapa din figur', 'Ansikte, hår, tatueringar, kläder och smycken'], [15.2, 17.3, 'Samla', 'Trä, sten och skrot'], [17.7, 22.3, 'Bygg ditt hus', 'Vägg för vägg, var du vill'],
  [22.7, 24.85, 'Odla', 'Korsa egna sorter'], [25.2, 27.35, 'Gräv krypto', 'Dra el och kyl riggarna'], [27.7, 29.85, 'Sälj i byarna', 'Priset ändras hela tiden'],
  [30.4, 34.8, 'Råna banken', 'Borra dig in i valvet'], [35.3, 39.8, 'Skjut dig ut', ''], [40.3, 44.8, 'Fly från polisen', ''],
  [45.3, 52.2, 'Eller stoppa dem', 'Samla bevis, få tillstånd, slå till'], [52.7, 54.85, 'Kom undan', 'Båt, tåg eller flyg'],
];
const LOGGA = 56.1, SLUT = 60, TOTAL = 61.5;
(async () => {
  const [ut, w0, h0, bara] = process.argv.slice(2); const w = Number(w0 || 1280), h = Number(h0 || 720); fs.mkdirSync(ut, { recursive: true });
  const t64 = (f) => fs.readFileSync(path.join(rot, 'src/client/fonts', f)).toString('base64'), js = esbuild.buildSync({ entryPoints: [path.join(rot, 'src/client/ui/logo.ts')], bundle: true, format: 'iife', globalName: 'L', write: false }).outputFiles[0].text;
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<style>
    @font-face{font-family:B;font-weight:500;src:url(data:font/woff2;base64,${t64('barlow-condensed-latin-500-normal.woff2')})}@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${t64('barlow-condensed-latin-700-normal.woff2')})}@font-face{font-family:B;font-weight:800;src:url(data:font/woff2;base64,${t64('barlow-condensed-latin-800-normal.woff2')})}
    html{font-size:${h / 72}px;background:transparent}body{margin:0;width:100vw;height:100vh;overflow:hidden;font-family:B;color:#f3ecdc;position:relative}
    #t{position:absolute;left:5.6rem;bottom:5.4rem}#sk{position:absolute;left:0;bottom:0;width:100%;height:46%;background:radial-gradient(120% 130% at 0 100%,rgba(6,11,14,.72),rgba(6,11,14,.34) 42%,rgba(6,11,14,0) 72%)}
    #ra{height:1rem;width:11rem;background:repeating-linear-gradient(-45deg,#ffc61c 0 1rem,#14100a 1rem 2rem);margin-bottom:1.5rem;transform-origin:0 0}
    #ru{font:800 9.4rem/.88 B;text-transform:uppercase;letter-spacing:-.005em;text-shadow:0 .2rem 1.6rem rgba(4,8,10,.55);white-space:nowrap;padding:.4rem .4rem 0 0;margin:-.4rem 0 0}
    #un{font:700 3.3rem/1.1 B;margin-top:1rem;letter-spacing:.01em;text-shadow:0 .1rem .9rem rgba(4,8,10,.7);white-space:nowrap}
    #lo{position:absolute;left:50%;top:9%;width:66rem;margin-left:-33rem;filter:drop-shadow(0 .5rem 2.4rem rgba(4,8,10,.5))}#lo svg{width:100%;overflow:visible;display:block}
    #lu{position:absolute;left:0;width:100%;top:36.5%;text-align:center;font:800 4.6rem/1 B;text-transform:uppercase;letter-spacing:.04em;text-shadow:0 .1rem 1.4rem rgba(4,8,10,.8)}#lp{position:absolute;left:0;width:100%;top:45%;text-align:center;font:700 2.9rem/1 B;text-shadow:0 .1rem 1.2rem rgba(4,8,10,.85)}
    #ls{position:absolute;inset:0;background:radial-gradient(70% 60% at 50% 22%,rgba(6,11,14,.55),rgba(6,11,14,.2) 55%,rgba(6,11,14,0) 80%)}#sv{position:absolute;inset:0;background:#05090b}
    </style><div id=sk></div><div id=t><div id=ra></div><div id=ru></div><div id=un></div></div><div id=ls></div><div id=lo></div><div id=lu>2 mot 2 – polis mot kriminella</div><div id=lp>Spelas på dator med tangentbord och mus</div><div id=sv></div><script>${js}</script>`);
  await page.evaluate(() => document.fonts.ready); await page.evaluate(() => { document.querySelector('#lo').append(window.L.logo()); });
  await page.evaluate(([T, LOGGA, SLUT, TOTAL]) => {
    const $ = (q) => document.querySelector(q), k = (x) => Math.max(0, Math.min(1, x)), ut = (x) => 1 - (1 - k(x)) ** 3, inn = (x) => k(x) ** 3; const G = [...document.querySelectorAll('#lo svg > g')];
    window.rita = (t) => { let syns = false; const q = T.find(([a, b]) => t >= a && t < b);
      if (q) { const [a, b, r, u] = q, s = t - a, e = b - t; $('#ru').textContent = r; $('#un').textContent = u; const I = ut(s / 0.3), U = inn(1 - e / 0.2); $('#ra').style.transform = 'scaleX(' + ut(s / 0.22) * (1 - U) + ')'; $('#ru').style.clipPath = 'inset(-10% ' + (100 - 104 * I) + '% -10% ' + U * 104 + '%)'; $('#ru').style.transform = 'translateX(' + (1 - I) * -2.4 + 'rem)'; const J = ut((s - 0.16) / 0.3); $('#un').style.opacity = J * (1 - U); $('#un').style.transform = 'translateX(' + (1 - J) * -1.6 + 'rem)'; $('#sk').style.opacity = ut(s / 0.35) * (1 - U); syns = true; }
      $('#t').style.display = $('#sk').style.display = q ? '' : 'none'; const L = t - LOGGA + 0.2; const pa = L > 0; for (const i of ['#lo', '#lu', '#lp', '#ls']) $(i).style.display = pa ? '' : 'none';
      if (pa) { /* de två halvorna – kriminella och polis – slår ihop på taktslaget */ const m = inn(L / 0.2), sk = L > 0.2 ? Math.exp(-(L - 0.2) * 9) * Math.sin((L - 0.2) * 55) * 0.7 : 0; G[0].style.transform = 'translateX(' + (-(1 - m) * 900) + 'px)'; G[1].style.transform = 'translateX(' + (1 - m) * 900 + 'px)'; $('#lo').style.transform = 'translate(' + sk + 'rem,' + sk * 0.5 + 'rem) scale(' + (1 + 0.012 * Math.max(0, L - 0.2)) + ')'; $('#ls').style.opacity = ut(L / 0.5); const o = ut((L - 0.75) / 0.4), p = ut((L - 1.15) / 0.4); $('#lu').style.opacity = o; $('#lu').style.transform = 'translateY(' + (1 - o) * 1.4 + 'rem)'; $('#lp').style.opacity = p; $('#lp').style.transform = 'translateY(' + (1 - p) * 1.2 + 'rem)'; syns = true; }
      const sv = Math.max(1 - k(t / 0.5), k((t - (SLUT - 0.35)) / 1.1)); $('#sv').style.opacity = sv; if (sv > 0) syns = true; void TOTAL; return syns; };
  }, [TEXTER, LOGGA, SLUT, TOTAL]);
  const N = Math.round(TOTAL * FPS), L = bara ? bara.split(',').map(Number) : Array.from({ length: N }, (_, i) => i); let tom = null; const t0 = Date.now();
  for (const n of L) { const syns = await page.evaluate((t) => window.rita(t), n / FPS), f = path.join(ut, String(n).padStart(5, '0') + '.png'); if (!syns && tom) { fs.copyFileSync(tom, f); continue; } await page.screenshot({ path: f, omitBackground: true }); if (!syns) tom = f; }
  console.log(L.length, 'rutor', ((Date.now() - t0) / 1000).toFixed(1), 's'); await b.close();
})();
