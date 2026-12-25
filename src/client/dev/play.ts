/** Utvecklingsvy: startar ett solospel direkt, med fjärrstyrning från testskript. */
import * as THREE from 'three';
import { getMap } from '../../shared/world/map.ts';
import { DEFAULT_LOOK } from '../../shared/data/look.ts';
import { PROTO } from '../../shared/net/proto.ts';
import { loadFonts } from '../fonts.ts';
import { Gfx, type Quality } from '../render/gfx.ts';
import { Game } from '../game/game.ts';
import { Input2 } from '../game/input.ts';
import { WorkerLink } from '../game/link.ts';
import { loadSettings } from '../game/settings.ts';
import { Sfx } from '../game/sfx.ts';
import { buildIcons, sheet } from '../ui/icons3d.ts';
import { randomLook } from '../../shared/data/look.ts';
import { Ingame } from '../ui/ingame.ts';
import { Portraits } from '../ui/portrait.ts';
import { mapImage } from '../ui/mapview.ts';
import css from '../ui/style.css';
import { atelje } from '../char/atelje.ts';
import { Bygge } from '../char/bygg.ts';
import type { Falt } from '../char/cg.ts';
import { Figure, type Part } from '../char/figure.ts';

/** Syr samma figur på sidan och i ateljén och räknar allt som skiljer. */
async function jamfor(seed: number, q: number, parts: Part[], mask: boolean): Promise<string> {
  const L = randomLook(seed), o = { q, atlas: 512 }, a = new Bygge(L, o), d = parts.map((k) => a.part(k)), m = mask ? a.intryckt() : undefined, sv = await atelje.ny({}, L, o, parts, mask); let fel = 0, n = 0; const lika = (x: ArrayLike<number>, y: ArrayLike<number>) => { if (x.length !== y.length) { fel += 1e6; return; } for (let i = 0; i < x.length; i++) { n++; if (x[i] !== y[i]) fel++; } }; const F = (x: Falt, y: Falt) => { for (const k of ['pos', 'nor', 'uv', 'col', 'mat', 'se', 'si', 'sw', 'idx', 'far'] as const) lika(x[k], y[k]); };
  F(a.main, sv.main!); d.forEach((x, i) => F(x, sv.delar[i]![1])); if (m) lika(m[1], sv.mask![1]); const px = (s: CanvasImageSource) => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.drawImage(s, 0, 0); return x.getImageData(0, 0, 512, 512).data; }, A = px(a.at.cv), B = px(sv.bild); let bild = 0, max = 0, fylld = 0; for (let i = 0; i < A.length; i++) { const e = Math.abs(A[i]! - B[i]!); if (e > 2) bild++; max = Math.max(max, e); if (i % 4 === 3 && A[i]) fylld++; } return `${n} tal, ${fel} skiljer; bilden: ${fylld} fyllda punkter, ${bild} värden skiljer mer än 2, som mest ${max}`;
}
async function main(): Promise<void> {
  const q = new URLSearchParams(location.search), W = window as unknown as Record<string, unknown>; const cv = document.createElement('canvas'); cv.id = 'c'; document.body.appendChild(cv); const sty = document.createElement('style'); sty.textContent = css; document.head.appendChild(sty); const uiEl = document.createElement('div'); uiEl.id = 'ui'; document.body.appendChild(uiEl); if (q.has('trad')) atelje.start(); await loadFonts(); const t0 = performance.now(), log: string[] = []; W.log = log; const lg = (s: string) => log.push(`${Math.round(performance.now() - t0)} ms ${s}`);
  const g = new Gfx(cv, getMap(), (q.get('q') as Quality) ?? 'medium'); g.dynamic = false; await g.build((t) => lg(t)); const set = loadSettings(); const inp = new Input2(cv); inp.on = true; const link = new WorkerLink({ t: 'hello', v: PROTO, name: 'Test', look: { ...DEFAULT_LOOK, ...JSON.parse(q.get('look') ?? '{}') }, team: Number(q.get('team') ?? 1) as 1 | 2, tok: 'dev', opt: { mode: (q.get('mode') as 'match') ?? 'match', days: 3, target: 300, size: 2, bots: q.get('bots') !== '0', seed: 7, solo: true, skill: 1 }, save: W.__save ?? undefined } as ConstructorParameters<typeof WorkerLink>[0]);
  const game = new Game(g, link, inp, new Sfx(set), set); W.game = game; W.gfx = g; W.THREE = THREE; await game.begin((n, of) => { if (n === of) lg('figurer ' + of); }); lg('klar'); g.resize(Number(q.get('w') ?? 960), Number(q.get('h') ?? 540), 1); cv.style.width = '100vw'; cv.style.height = '100vh';
  W.step = (n: number, dt = 1 / 30): void => { for (let i = 0; i < n; i++) game.frame(dt); }; W.shot = (): string => cv.toDataURL('image/jpeg', 0.92); await buildIcons(g.r); mapImage(); const ui = new Ingame(game, { por: new Portraits(g.r, { world: g.world.mat.world, depth: g.world.mat.depth }), quality: () => {}, volume: () => {}, hud: () => {}, auto: 'Hög', leave: () => {}, again: () => {}, save: () => {} }); ui.headless = true; game.ui = ui; uiEl.appendChild(ui.root); W.ui = ui; W.map = (): string => mapImage().toDataURL('image/jpeg', 0.9); W.icons = (): string => sheet!.toDataURL('image/png'); W.vila = () => atelje.vila(); W.jamfor = jamfor; W.ready = true; W.fig = (seed: number, q: number, atlas: number, parts: Part[]): number => { const t = performance.now(), f = new Figure(randomLook(seed), { q, atlas }); for (const k of parts) f.part(k); return performance.now() - t; };
}
main().catch((e) => { (window as unknown as Record<string, unknown>).fail = String(e?.stack ?? e); console.error(e); });
