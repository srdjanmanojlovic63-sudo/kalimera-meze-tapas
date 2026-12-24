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

async function main(): Promise<void> {
  const q = new URLSearchParams(location.search), W = window as unknown as Record<string, unknown>; const cv = document.createElement('canvas'); document.body.appendChild(cv); await loadFonts(); const t0 = performance.now(), log: string[] = []; W.log = log; const lg = (s: string) => log.push(`${Math.round(performance.now() - t0)} ms ${s}`);
  const g = new Gfx(cv, getMap(), (q.get('q') as Quality) ?? 'medium'); g.dynamic = false; await g.build((t) => lg(t)); const set = loadSettings(); const inp = new Input2(cv); inp.on = true; const link = new WorkerLink({ t: 'hello', v: PROTO, name: 'Test', look: { ...DEFAULT_LOOK, ...JSON.parse(q.get('look') ?? '{}') }, team: Number(q.get('team') ?? 1) as 1 | 2, tok: 'dev', opt: { mode: (q.get('mode') as 'match') ?? 'match', days: 3, target: 300, size: 2, bots: q.get('bots') !== '0', seed: 7, solo: true, skill: 1 } });
  const game = new Game(g, link, inp, new Sfx(set), set); W.game = game; W.gfx = g; W.THREE = THREE; await game.begin((n, of) => { if (n === of) lg('figurer ' + of); }); lg('klar'); g.resize(Number(q.get('w') ?? 960), Number(q.get('h') ?? 540), 1);
  W.step = (n: number, dt = 1 / 30): void => { for (let i = 0; i < n; i++) game.frame(dt); }; W.shot = (): string => cv.toDataURL('image/jpeg', 0.92); W.ready = true;
}
main().catch((e) => { (window as unknown as Record<string, unknown>).fail = String(e?.stack ?? e); console.error(e); });
