// Bygger klient och server med esbuild. Användning: node tools/build.mjs [--dev] [--watch]
import esbuild from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const args = new Set(process.argv.slice(2)); const dev = args.has('--dev');
const out = join(root, 'dist'); if (!dev) rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const common = { bundle: true, logLevel: 'info', target: 'es2022', loader: { '.woff2': 'binary', '.css': 'text' }, sourcemap: dev ? 'inline' : false, minify: !dev, legalComments: 'none' };
const glsl = { name: 'glsl-min', setup(b) { if (dev) return; b.onLoad({ filter: /src\/client\/render\/.*\.ts$/ }, () => undefined); } };
const jobs = [];
const cli = (entry, file, extra = {}) => { if (existsSync(join(root, entry))) jobs.push({ ...common, entryPoints: [join(root, entry)], outfile: join(out, file), platform: 'browser', format: 'iife', plugins: [glsl], define: { 'process.env.NODE_ENV': dev ? '"development"' : '"production"' }, ...extra }); };
cli('src/client/main.ts', 'game.js'); if (dev) { cli('src/client/dev/viewer.ts', 'viewer.js'); cli('src/client/dev/studio.ts', 'studio.js'); }
if (existsSync(join(root, 'src/server/main.ts'))) jobs.push({ ...common, entryPoints: [join(root, 'src/server/main.ts')], outfile: join(out, 'server.mjs'), platform: 'node', format: 'esm', external: ['ws'], minify: false });
await Promise.all(jobs.map((j) => esbuild.build(j)));
if (dev) for (const n of ['viewer', 'studio']) writeFileSync(join(out, n + '.html'), `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;background:#000}</style><body><script src="${n}.js"></script>`);
const html = join(root, 'src/client/index.html'); if (existsSync(html)) { const h = readFileSync(html, 'utf8'); writeFileSync(join(out, 'index.html'), h.replace('<!--SCRIPT-->', '<script src="game.js"></script>')); if (!dev && existsSync(join(out, 'game.js'))) { const js = readFileSync(join(out, 'game.js'), 'utf8').replaceAll('</script', '<\\/script'); writeFileSync(join(out, 'razzia.html'), h.replace('<!--SCRIPT-->', () => `<script>${js}</script>`)); } }
