// Bygger klient och server med esbuild. Användning: node tools/build.mjs [--dev] [--if-missing] [--release]
// --release lägger dessutom färdiga filer i projektets rot (RAZZIA.html) och i spel/ så att man kan spela utan att bygga.
import esbuild from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const args = new Set(process.argv.slice(2)); const dev = args.has('--dev');
const out = join(root, 'dist');
if (args.has('--if-missing')) { // bygg bara om något saknas eller har ändrats
  const newest = (d) => readdirSync(d, { withFileTypes: true }).reduce((t, f) => Math.max(t, f.isDirectory() ? newest(join(d, f.name)) : statSync(join(d, f.name)).mtimeMs), 0);
  const need = ['index.html', 'game.js', 'server.mjs'].map((f) => join(out, f)); if (need.every(existsSync) && Math.min(...need.map((f) => statSync(f).mtimeMs)) > Math.max(newest(join(root, 'src')), newest(join(root, 'tools')))) process.exit(0); console.log('Bygger RAZZIA …');
}
if (!dev) rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const common = { bundle: true, logLevel: 'info', target: 'es2022', loader: { '.woff2': 'binary', '.css': 'text' }, sourcemap: dev ? 'inline' : false, minify: !dev, legalComments: dev ? 'none' : 'eof' };
// Arbetstrådarna bäddas in som text så att de kan starta utan egna filer: simuleringen (sim) och den som syr figurer (atelje).
// Ateljén behöver bara three:s matematik och geometri, inte renderaren, och inga färdiga modeller
const slim = { name: 'slim', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: join(root, 'node_modules/three/src/Three.Core.js') })); b.onResolve({ filter: /^models:pack$/ }, () => ({ path: 'tom', namespace: 'slim' })); b.onLoad({ filter: /.*/, namespace: 'slim' }, () => ({ contents: 'export default new Uint8Array(0)', loader: 'js' })); } };
const trad = async (entry, plugins = []) => (await esbuild.build({ ...common, sourcemap: false, entryPoints: [join(root, entry)], write: false, platform: 'browser', format: 'iife', plugins, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning' })).outputFiles[0].text;
const TRADAR = { sim: await trad('src/client/worker.ts'), atelje: await trad('src/client/char/atelje_trad.ts', [slim]) }; if (args.has('--storlek')) for (const k in TRADAR) console.log(k, TRADAR[k].length);
const worker = { name: 'worker', setup(b) { b.onResolve({ filter: /^worker:/ }, (a) => ({ path: a.path.slice(7), namespace: 'worker' })); b.onLoad({ filter: /.*/, namespace: 'worker' }, (a) => ({ contents: 'export default ' + JSON.stringify(TRADAR[a.path]), loader: 'js' })); } };
// Färdiga 3D-modeller packas ihop till en enda bit data
const packDir = join(root, 'src/client/models/pack');
const models = { name: 'models', setup(b) { b.onResolve({ filter: /^models:pack$/ }, () => ({ path: 'pack', namespace: 'models' })); b.onLoad({ filter: /.*/, namespace: 'models' }, () => { const files = existsSync(packDir) ? readdirSync(packDir).filter((f) => f.endsWith('.mdl')).sort() : []; return { contents: Buffer.concat(files.flatMap((f) => { const d = readFileSync(join(packDir, f)), n = Buffer.alloc(4); n.writeUInt32LE(d.length); return [n, d]; })), loader: 'binary' }; }); } };
const glsl = { name: 'glsl-min', setup(b) { if (dev) return; b.onLoad({ filter: /src\/client\/render\/.*\.ts$/ }, () => undefined); } };
const jobs = [];
const cli = (entry, file, extra = {}) => { if (existsSync(join(root, entry))) jobs.push({ ...common, entryPoints: [join(root, entry)], outfile: join(out, file), platform: 'browser', format: 'iife', plugins: [glsl, worker, models], define: { 'process.env.NODE_ENV': dev ? '"development"' : '"production"' }, ...extra }); };
cli('src/client/main.ts', 'game.js'); if (dev) { cli('src/client/dev/viewer.ts', 'viewer.js'); cli('src/client/dev/studio.ts', 'studio.js'); cli('src/client/dev/play.ts', 'play.js'); cli('src/client/dev/film.ts', 'film.js'); }
if (existsSync(join(root, 'src/server/main.ts'))) jobs.push({ ...common, entryPoints: [join(root, 'src/server/main.ts')], outfile: join(out, 'server.mjs'), platform: 'node', format: 'esm', minify: false, sourcemap: false, banner: { js: "/* RAZZIA spelserver. Innehåller ws (MIT, © Einar Otto Stangvik, Arnout Kazemier, Luigi Pinca m.fl.), se docs/LICENSER.md */\nimport { createRequire as razziaRequire } from 'node:module'; const require = razziaRequire(import.meta.url);" } });
await Promise.all(jobs.map((j) => esbuild.build(j)));
if (dev) for (const n of ['viewer', 'studio', 'play', 'film']) writeFileSync(join(out, n + '.html'), `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;background:#000}</style><body><script src="${n}.js"></script>`);
const html = join(root, 'src/client/index.html'); if (existsSync(html)) { const h = readFileSync(html, 'utf8'); writeFileSync(join(out, 'index.html'), h.replace('<!--SCRIPT-->', '<script src="game.js"></script>')); if (!dev && existsSync(join(out, 'game.js'))) { const js = readFileSync(join(out, 'game.js'), 'utf8').replaceAll('</script', '<\\/script'); writeFileSync(join(out, 'razzia.html'), h.replace('<!--SCRIPT-->', () => `<script>${js}</script>`)); } }
if (args.has('--release')) { mkdirSync(join(root, 'spel'), { recursive: true }); copyFileSync(join(out, 'razzia.html'), join(root, 'RAZZIA.html')); copyFileSync(join(out, 'server.mjs'), join(root, 'spel', 'server.mjs')); console.log('Klart: RAZZIA.html och spel/server.mjs'); }
