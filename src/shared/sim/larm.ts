/** Larmskåpen på taken. Den som klipper skåpet före ett rån köper sig tid: ingen siren, personalen kan inte ringa, och polisen får veta det först när någon har sprungit ut och lånat en telefon. Men efter en stund märker larmcentralen att skåpet är tyst, och då kan polisen klättra upp och laga det. */
import type { MapData, Shell } from '../world/types.ts';
import { dist2 } from '../math.ts';
import { minut as mm, nice } from '../text.ts';
import { count } from './inv.ts';
import { COP, CRIME, OK, type Actor } from './types.ts';
import type { Use } from './uses.ts';
import type { World } from './world.ts';

/** Sekunder: klippa för hand, klippa med kabelvinda, laga, hur länge det är klippt, när larmcentralen anar något, hur länge ett rån förblir okänt, och vilan efteråt. */
export const KLIPP_T = 6, KLIPP_FORT = 3, LAGA_T = 4, KLIPPT_T = 240, ANAR_T = 50, TYST_T = 75, VILA_T = 120;
export interface LarmS { shell: number; namn: string; x: number; y: number; z: number; yaw: number; /** klippt till den här tiden */ till: number; /** då märker larmcentralen det */ anar: number; sagt: boolean; /** kan klippas igen då */ vila: number; by: number }

/** Skåpen hör ihop med sina hus genom husets nyckel i txt. */
export function nyaLarm(m: MapData): LarmS[] {
  const o: LarmS[] = []; for (const p of m.props) if (p.t === 'larmskap') { const s = m.shells.find((q) => q.key === p.txt); if (s) o.push({ shell: s.id, namn: nice(s.name), x: p.x, y: p.y, z: p.z, yaw: p.r, till: 0, anar: 0, sagt: false, vila: 0, by: 0 }); } return o;
}
export const larmet = (w: World, shell: number): LarmS | undefined => w.larm.find((q) => q.shell === shell);
export const klippt = (w: World, shell: number): boolean => { const q = larmet(w, shell); return !!q && q.till > w.t; };
/** Lokalen som punkten ligger i. */
export function lokalen(m: MapData, x: number, z: number, pad = 0.5): Shell | undefined { return m.shells.find((s) => { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return Math.abs(dx * c - dz * n) < s.w / 2 + pad && Math.abs(dx * n + dz * c) < s.d / 2 + pad; }); }
/** Kan ingen där inne ringa? Klippt skåp, och det har inte kommit ut än att det är rån. */
export function tystnad(w: World, x: number, z: number): boolean { if (!w.larm.some((q) => q.till > w.t)) return false; const s = lokalen(w.m, x, z); return !!s && klippt(w, s.id) && !w.alarms.get(s.id)?.told; }

export function larmUse(w: World, a: Actor, add: (k: string, id: number, label: string, dur: number, x: number, y: number, z: number, r?: number, wide?: number, o?: Partial<Use>) => void): void {
  for (const q of w.larm) {
    if (Math.abs(q.x - a.mv.x) > 3 || Math.abs(q.z - a.mv.z) > 3) continue; const kl = q.till > w.t, put = (k: string, label: string, dur: number, sub: string, bad = false) => add(k, q.shell, label, dur, q.x, q.y + 0.85, q.z, 2.6, 0.7, { sub, ...(bad ? { bad } : {}) });
    if (a.team === CRIME) { if (kl) put('info', 'Larmet är klippt', 0, `${q.namn}, ${mm(q.till - w.t)} kvar`); else if (q.vila > w.t) put('info', 'Larmskåpet har nytt lås', 0, `${q.namn}. Går att klippa om ${mm(q.vila - w.t)}`); else put('klipp', 'Klipp larmet', count(a.inv, 'wire') ? KLIPP_FORT : KLIPP_T, `${q.namn}. Rånar ni nu får polisen veta det ${TYST_T} sekunder senare`, true); }
    else if (a.team === COP) { if (kl) put('laga', 'Laga larmet', LAGA_T, q.namn); else put('info', 'Larmet fungerar', 0, q.namn); }
  }
}
export function klipp(w: World, a: Actor, shell: number): void {
  const q = larmet(w, shell); if (!q || q.till > w.t || q.vila > w.t) return; q.till = w.t + KLIPPT_T; q.anar = w.t + ANAR_T; q.sagt = false; q.by = a.id; w.snd('zap', q.x, q.y + 1, q.z, 26); w.fx('sparks', q.x, q.y + 0.9, q.z, 40); w.crime(a, 1, 'sabotage'); w.stat(a, 'klipp');
  const al = w.alarms.get(shell); if (al) { al.tyst = true; if (!al.told) { al.jam = Math.max(al.jam, w.t + TYST_T); al.t = al.jam + 90; } w.mark('a', shell); } w.team(CRIME, `Larmet är klippt: ${q.namn}. Efter en stund börjar polisen undra.`, 'good', 'Kontakten');
}
export function laga(w: World, a: Actor, shell: number): void {
  const q = larmet(w, shell); if (!q || q.till <= w.t) return; q.till = 0; q.sagt = false; q.vila = w.t + VILA_T; w.snd('plug', q.x, q.y + 1, q.z, 14); w.score(COP, 1, 'Larm lagat'); w.stat(a, 'laga'); w.budget += 150; w.team(COP, `${a.name} har lagat larmet: ${q.namn}`, 'good', 'Larmcentralen'); w.team(CRIME, `Polisen har lagat larmet: ${q.namn}`, 'bad', 'Polisradion');
  const al = w.alarms.get(shell); if (al) { al.tyst = false; if (!al.told) al.jam = w.t; al.t = Math.max(al.t, w.t + 60); } /* pågår ett rån går sirenen direkt */
}
/** En gång i sekunden. */
export function stepLarm(w: World): void {
  for (const q of w.larm) {
    if (!q.till) continue; if (q.till <= w.t) { q.till = 0; q.sagt = false; q.vila = w.t + VILA_T / 2; w.team(CRIME, `Reservlarmet har startat: ${q.namn}`, 'info', 'Kontakten'); const al = w.alarms.get(q.shell); if (al) al.tyst = false; continue; }
    if (!q.sagt && w.t >= q.anar) { q.sagt = true; w.team(COP, `Larmfel: ${q.namn}. Någon kan ha klippt skåpet på taket.`, 'cop', 'Larmcentralen'); w.emit({ e: 'ping', tm: COP, x: q.x, y: q.y + 1, z: q.z, k: 'tip', r: 12 }); w.team(CRIME, `Polisen undrar varför larmet är tyst: ${q.namn}`, 'bad', 'Polisradion'); }
  }
}
/** Det ett lag vet om skåpen. Poliser ser ett klippt skåp på nära håll även om larmcentralen inte har märkt något. */
export const larmInfo = (w: World, a: Actor): { shell: number; t: number; v: number }[] => w.larm.filter((q) => q.till > w.t && (a.team === CRIME || q.sagt || (a.st === OK && dist2(a.mv.x, a.mv.z, q.x, q.z) < 24 && Math.abs(a.mv.y - q.y) < 6))).map((q) => ({ shell: q.shell, t: Math.round(q.till - w.t), v: +q.sagt }));
