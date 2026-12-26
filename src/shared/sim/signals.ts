/** Interna händelser: skott hörs, vittnen flyr, larm går, värdetransport stannar. */
import { dist2, fwdX, fwdZ } from '../math.ts';
import { CARS } from '../data/cars.ts';
import { COP, CRIME, OK, type Ev } from './types.ts';
import { explode } from './combat.ts';
import { spawnTruckLoot, startAlarm } from './econ.ts';
import { panic, spawnFlyer, spawnGuard } from './npc.ts';
import { mk } from './inv.ts';
import type { World } from './world.ts';

const last = new WeakMap<World, { gun: number }>();
export function signals(w: World, g: Ev): void {
  const a = w.actors.get((g.id ?? 0) as number); const S = last.get(w) ?? { gun: -99 }; last.set(w, S);
  switch (g.e) {
    case '_gun': { const x = g.x!, z = g.z!, l = g.l as number; for (const b of w.actors.values()) if (b.npc && !b.gone && b.st === OK && dist2(b.mv.x, b.mv.z, x, z) < Math.min(48, l * 0.5)) panic(w, b, x, z); if (!a) break; if (a.team === CRIME) { w.crime(a, 2, 'skottlossning', l > 60 ? 1 : 0.5); /* med ljuddämpare märker bara de som är nära något */ if (w.t - S.gun > 22 && l > 60) { S.gun = w.t; const city = x > -131 && x < 131 && z > 6; if (city || w.players(COP).some((c) => dist2(c.mv.x, c.mv.z, x, z) < 220)) { w.team(COP, `Skottlossning vid ${w.place(x, z)}`, 'bad', 'Sambandscentralen'); w.emit({ e: 'ping', tm: COP, x: x + (w.rng.next() - 0.5) * 24, y: a.mv.y, z: z + (w.rng.next() - 0.5) * 24, k: 'tip', r: 26 }); } } } break; }
    case '_npchurt': { const v = w.actors.get(g.v as number), by = w.actors.get(g.by as number); if (!v?.npc || !by) break; if (v.kind === 'guard') { if (by.team === CRIME) { v.npc.tgt = by.id; v.npc.mood = 2; v.npc.t = 9; v.npc.fx = by.mv.x; v.npc.fz = by.mv.z; v.sel = 0; if (v.npc.shell > 0) startAlarm(w, v.npc.shell, by, 'våld'); } } else panic(w, v, by.mv.x, by.mv.z, 12); if (by.team === CRIME) w.crime(by, 1, 'misshandel'); break; }
    case '_break': { if (a && a.team === CRIME) { startAlarm(w, g.shell as number, a, 'inbrott'); w.crime(a, 1, 'inbrott'); } break; }
    case '_boomcar': { const c = w.cars.get(g.id as number); if (c) { for (const s of [...c.seats]) { const p = w.actors.get(s); if (p) { w.leaveCar(p); w.hurt(p, 60, null, 'boom', { raw: true }); } } explode(w, c.x, c.y + 0.6, c.z, null, 0.9); c.burn = -1; c.t = w.t + 50; w.mark('V', c.id); } break; }
    case '_boom': { const x = g.x!, y = g.y!, z = g.z!; for (const p of w.m.props) if (p.t === 'atm' && !w.atms.has(p.id) && Math.hypot(p.x - x, p.y - y + 0.6, p.z - z) < 2.8) { w.atms.set(p.id, w.t + 520); w.mark('m', p.id); w.dropBag([mk('dirty', w.rng.int(5500, 8500))], p.x + Math.sin(p.r) * 1, p.y, p.z + Math.cos(p.r) * 1, 0); w.team(COP, `Bankomat sprängd vid ${w.place(p.x, p.z)}`, 'bad', 'Larmcentralen'); w.emit({ e: 'ping', tm: COP, x: p.x, y: p.y, z: p.z, k: 'alarm' }); } const c = w.van.st === 1 ? w.cars.get(w.van.car) : null; if (c && dist2(c.x, c.z, x, z) < 5.5) openVan(w); if (a && a.team === CRIME) w.crime(a, 3, 'sprängning'); break; }
    case '_van': openVan(w); if (a) w.crime(a, 4, 'rån mot värdetransport'); break;
    case '_vanstop': { const c = w.cars.get(g.id as number); if (!c) break; const near = w.players(CRIME).filter((p) => p.st === OK && dist2(p.mv.x, p.mv.z, c.x, c.z) < 70).sort((p, q) => dist2(p.mv.x, p.mv.z, c.x, c.z) - dist2(q.mv.x, q.mv.z, c.x, c.z))[0] ?? null; const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), h = CARS.armored!.hw + 0.7; for (const s of [-1, 1]) spawnGuard(w, c.x - fz * h * s + fx, c.y + 0.1, c.z + fx * h * s + fz, near); w.team(COP, `Värdetransporten är stoppad vid ${w.place(c.x, c.z)}!`, 'bad', 'Larmcentralen'); w.team(CRIME, 'Värdetransporten har stannat. Bryt upp bakdörren!', 'crime', 'Kontakten'); w.emit({ e: 'ping', tm: COP, x: c.x, y: c.y, z: c.z, k: 'alarm' }); c.t = w.t; w.mark('w', 0); break; }
    case '_vandone': { const c = w.cars.get(g.id as number); if (c) w.removeCar(c); w.van = { car: 0, t: 420, st: 0 }; w.score(COP, 2, 'Värdetransporten kom fram'); w.budget += 300; w.mark('w', 0); break; }
    case '_driverout': { const c = w.cars.get(g.id as number); if (c) spawnFlyer(w, c.x - fwdZ(c.yaw) * -1.6, c.y + 0.1, c.z + fwdX(c.yaw) * -1.6, c.x, c.z); break; }
  }
}
function openVan(w: World): void { const c = w.cars.get(w.van.car); if (!c || w.van.st !== 1) return; w.van.st = 2; w.van.t = 90; w.mark('w', 0); const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), l = CARS.armored!.hl + 1.6; spawnTruckLoot(w, c.x - fx * l, c.y + 0.3, c.z - fz * l); w.snd('vault', c.x, c.y + 1, c.z, 60); w.team(CRIME, 'Dörren är öppen! Ta pengarna!', 'money', 'Kontakten'); }
