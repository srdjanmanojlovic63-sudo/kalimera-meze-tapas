/** Pengar: byar, krypto, rån, larm, värdetransport och extraktion. */
import { klippt, stepLarm, TYST_T } from './larm.ts';
import { clamp, dist2, fwdX, fwdZ, kr } from '../math.ts';
import { DEMAND, ITEMS } from '../data/items.ts';
import { CIV, COP, CRIME, type Actor } from './types.ts';
import { count, give, mk, take } from './inv.ts';
import { spawnVan } from './traffic.ts';
import { addEv } from './police.ts';
import { nice } from '../text.ts';
import type { World } from './world.ts';

// ---------- Byarna ----------
export function unitPrice(w: World, vi: number, k: string): number { const v = w.m.villages[vi]!, s = w.villages[vi]!; const b = DEMAND[v.key]?.[k]; if (!b) return k === 'evid' ? 600 : 0; return (ITEMS[k]?.v ?? 0) * b * (s.dem[k] ?? 1) * (1 + Math.min(10, s.rep) * 0.015); }
export function usbPrice(w: World, vi: number, coins: number): number { const v = w.m.villages[vi]!; return coins * w.rate * (DEMAND[v.key]?.usb ?? 0) * (1 + Math.min(10, w.villages[vi]!.rep) * 0.01); }
export function sellGoods(w: World, a: Actor, k: string, n: number): void {
  if (a.team !== CRIME) return; const vi = w.m.villages.findIndex((v) => dist2(v.buyer.x, v.buyer.z, a.mv.x, a.mv.z) < 7); if (vi < 0) return; const s = w.villages[vi]!, v = w.m.villages[vi]!; let sum = 0, sold = 0;
  if (k === 'usb') { for (let i = 0; i < a.inv.length; i++) { const q = a.inv[i]; if (q?.k === 'usb' && q.d) { sum += usbPrice(w, vi, q.d); a.inv[i] = null; sold++; } } }
  else { n = Math.min(Math.floor(n), count(a.inv, k)); if (n <= 0) return; const o = s.order; const bonus = o && o.k === k && n >= o.n; for (let i = 0; i < n; i++) { const p = unitPrice(w, vi, k) * (bonus && i < o.n ? 1 + o.bonus : 1); if (p <= 0) break; sum += p; sold++; s.dem[k] = Math.max(0.35, (s.dem[k] ?? 1) - ((ITEMS[k]?.v ?? 500) / 26000)); } take(a.inv, k, sold); if (bonus) { w.toast(a, `Beställningen levererad! +${Math.round(o.bonus * 100)} %`, 'good'); s.order = null; s.orderT = w.t + 160 + w.rng.next() * 160; s.rep += 1; w.stat(a, 'bud'); } }
  if (sum <= 0) return; sum = Math.round(sum); w.giveOrDrop(a, 'dirty', sum); a.stats.earn += sum; w.stat(a, 'salj', sum); if (k === 'usb') w.stat(a, 'krypto', sum); if (k === 'moon') w.stat(a, 'sprit', sum); w.sellRest += sum; if (w.sellRest >= 3000) { const p = Math.floor(w.sellRest / 3000); w.sellRest -= p * 3000; w.score(CRIME, p, `Affärer i ${v.name}`); } s.sold += sum; s.rep = Math.min(10, s.rep + sum / 5000); w.snd('cash', a.mv.x, a.mv.y + 1, a.mv.z, 14); w.toast(a, `Sålde ${sold} × ${(ITEMS[k]?.n ?? k).toLowerCase()} för ${kr(sum)}`, 'money'); w.mark('w', 0);
  if (w.rng.chance(0.6 - s.rep * 0.05)) { const at = w.t + 6 + w.rng.next() * 12; w.later.push({ t: at, f: () => { w.team(COP, `Tips: någon säljer ${k === 'usb' ? 'krypto' : 'varor'} i ${v.name}`, 'cop', 'Sambandscentralen'); w.emit({ e: 'ping', tm: COP, x: v.x, y: v.y, z: v.z, k: 'tip', r: v.r }); for (const b of w.bases) if (b.hot > 0) addEv(w, b, 2.5, 'tips'); } }); }
}
/** Krypto vid datorn: sälj direkt på nätet (spårbart) eller lägg i plånbok. */
export function buyCoins(w: World, a: Actor, how: string, n: number): void {
  if (a.team !== CRIME) return; const pc = [...w.deps.values()].find((d) => d.k === 'pc' && d.team === a.team && d.p > 0.4 && Math.hypot(d.x - a.mv.x, d.z - a.mv.z) < 4); if (!pc) return; n = clamp(n, 0, w.coins); if (n < 0.01) return;
  if (how === 'usb') { const i = a.inv.findIndex((q) => q?.k === 'usb' && !q.d); if (i < 0) { w.toast(a, 'Du behöver en tom hårdvaruplånbok', 'bad'); return; } const q = a.inv[i]!; w.coins -= n; const d = Math.round(n * 1000) / 1000; if (q.n > 1) { q.n--; if (give(a, 'usb', 1, d)) { q.n++; w.coins += n; w.toast(a, 'Fullt', 'bad'); return; } } else q.d = d; w.toast(a, `${n.toFixed(2)} NORR på plånboken`, 'good'); w.snd('ding', a.mv.x, a.mv.y + 1, a.mv.z, 6); return; }
  const v = Math.round(n * w.rate * 0.82); w.coins -= n; w.rate = Math.max(480, w.rate * (1 - Math.min(0.12, v / 260000))); w.giveOrDrop(a, 'dirty', v); a.stats.earn += v; w.stat(a, 'krypto', v); w.snd('cash', a.mv.x, a.mv.y + 1, a.mv.z, 10); w.toast(a, `Sålde ${n.toFixed(2)} NORR för ${kr(v)}`, 'money'); const b = w.bases.find((q) => dist2(q.x, q.z, pc.x, pc.z) < q.r + 8); if (b) { addEv(w, b, Math.min(14, 1 + v / 2200), 'krypto'); }
}

// ---------- Rån ----------
interface HU { k: string; label: string; dur: number; bad?: boolean; sub?: string }
const GRABS: Record<string, number> = { register: 1, safe: 1, display: 1, vault: 5, goldrack: 2, crates: 3, evidence: 4 };
export function heistUse(w: World, a: Actor, i: number): HU | null {
  if (a.team !== CRIME) return null; const h = w.m.heists[i]!, s = w.heists[i]!, sh = w.m.shells.find((q) => q.id === h.shell)!; if (s.cool > w.t) return { k: 'info', label: h.k === 'display' ? 'Krossad' : 'Tomt', dur: 0 }; const left = GRABS[h.k]! - s.amt; const sub = GRABS[h.k]! > 1 ? `${left} kvar` : undefined;
  switch (h.k) {
    case 'register': return { k: 'hgrab', label: 'Töm kassan', dur: 4.5, bad: true }; case 'display': return { k: 'hgrab', label: 'Krossa montern', dur: 1.3, bad: true };
    case 'safe': return count(a.inv, 'drill') ? { k: 'hdrill', label: 'Borra kassaskåpet', dur: 7, bad: true } : count(a.inv, 'pickset') ? { k: 'hpick', label: 'Dyrka kassaskåpet', dur: 13, bad: true } : { k: 'info', label: 'Kassaskåp: kräver dyrkset eller borr', dur: 0, bad: true };
    case 'vault': { const d = w.m.doors.findIndex((q) => q.shell === h.shell && q.lock === 'vault'); if (d >= 0 && !w.doors[d]!.open) return null; return { k: 'hgrab', label: 'Fyll väskan', dur: 3.6, bad: true, sub }; }
    case 'goldrack': { const d = w.m.doors.findIndex((q) => q.shell === h.shell && q.lock === 'vault'); if (d >= 0 && !w.doors[d]!.open) return null; return { k: 'hgrab', label: 'Ta guldtackor', dur: 3, bad: true, sub }; }
    case 'crates': return { k: 'hgrab', label: 'Bryt upp lådan', dur: 4, bad: true, sub }; case 'evidence': return w.evStock > 0 ? { k: 'hgrab', label: 'Stjäl beslag', dur: 4, bad: true, sub: `${w.evStock} p i hyllorna` } : { k: 'info', label: 'Inget beslag här än', dur: 0 };
  } void sh; return null;
}
/** Poäng för ett rån. Ju svårare ställe, desto mer. Högst en gång var femte minut per ställe. */
export const ROB_P: Record<string, number> = { narlivs: 3, mack: 3, lager: 5, guld: 6, klubb: 6, bank: 10 };
export function heistDone(w: World, a: Actor, i: number, how: string): void {
  const h = w.m.heists[i]!, s = w.heists[i]!, sh = w.m.shells.find((q) => q.id === h.shell)!, r = w.rng; if (s.cool > w.t) return; const big = sh.kind === 'bank' ? 2 : sh.kind === 'mack' || sh.kind === 'klubb' ? 1.35 : 1; let n = 0;
  if (how === 'hpick') { w.stat(a, 'dyrk'); if (r.chance(0.35)) take(a.inv, 'pickset', 1); }
  switch (h.k) {
    case 'register': n = Math.round(r.int(1400, 2600) * big); w.giveOrDrop(a, 'dirty', n); w.snd('register', h.x, h.y + 1, h.z, 25); break; case 'safe': n = Math.round((sh.kind === 'lager' ? 7000 : sh.kind === 'klubb' ? 11000 : sh.kind === 'guld' ? 9000 : sh.kind === 'bank' ? 9000 : 4200) * r.range(0.8, 1.25)); w.giveOrDrop(a, 'dirty', n); w.snd('safeopen', h.x, h.y + 0.6, h.z, 20); if (r.chance(0.4)) w.giveOrDrop(a, 'a357', 6); break;
    case 'display': { const q = r.int(2, 4); w.giveOrDrop(a, 'jewel', q); n = q * 1500; w.snd('glass', h.x, h.y + 1, h.z, 70); w.fx('glass', h.x, h.y + 1.05, h.z, 50, { hw: 0.9, hh: 0.2, yaw: h.key.length }); break; }
    case 'vault': n = r.int(6200, 8200); w.giveOrDrop(a, 'dirty', n); w.snd('cash', h.x, h.y + 1, h.z, 16); break; case 'goldrack': w.giveOrDrop(a, 'gold', 1); n = 9000; w.snd('clink', h.x, h.y + 1, h.z, 16); break; case 'crates': { const q = r.int(2, 3); w.giveOrDrop(a, 'stolen', q); n = q * 1200; w.snd('crate', h.x, h.y + 1, h.z, 24); break; }
    case 'evidence': { const q = Math.min(6, w.evStock); w.evStock -= q; w.giveOrDrop(a, 'evid', q); w.score(COP, -q, 'Beslag stulet'); n = q * 600; break; }
  }
  if (h.k !== 'evidence') { w.statEn(a, 'ran', sh.id, 300); if (klippt(w, sh.id)) w.statEn(a, 'tystran', sh.id, 300); }
  if (h.k !== 'evidence' && (w.robbed.get(sh.id) ?? -1) < w.t) { w.robbed.set(sh.id, w.t + 300); w.score(CRIME, ROB_P[sh.kind] ?? 3, `Rån: ${nice(sh.name)}`); }
  a.stats.heist += n; a.stats.earn += n; s.amt++; s.by = a.id; if (s.amt >= GRABS[h.k]!) { s.amt = 0; s.st = 1; s.cool = w.t + (sh.kind === 'bank' ? 760 : sh.kind === 'guld' ? 560 : h.k === 'evidence' ? 60 : 380) + r.next() * 60; if (h.k === 'vault') { w.score(CRIME, 5, 'Bankvalvet tömt'); w.statLag(CRIME, 'valv'); } } w.mark('h', i); startAlarm(w, h.shell, a, 'rån'); w.crime(a, sh.kind === 'bank' || sh.kind === 'polis' ? 4 : sh.kind === 'narlivs' ? 2 : 3, 'rån');
}
export function startAlarm(w: World, shell: number, a: Actor | null, what: string): void {
  const sh = w.m.shells.find((q) => q.id === shell); if (!sh || sh.kind === 'handel' || sh.kind === 'gomstalle' || sh.kind === 'skrot') return; const o = w.alarms.get(shell); if (o && o.t > w.t) { o.t = Math.max(o.t, w.t + 40); return; } const j = w.jam.find((q) => dist2(q.x, q.z, sh.x, sh.z) < 45), tyst = klippt(w, shell); const delay = Math.max(j ? j.t - w.t : 0, tyst ? TYST_T : j ? 0 : sh.kind === 'narlivs' || sh.kind === 'mack' ? 9 : sh.kind === 'bank' ? 4 : 6); w.alarms.set(shell, { shell, t: w.t + 90 + delay, jam: w.t + delay, told: false, tyst }); void a; void what;
}
export function spawnTruckLoot(w: World, x: number, y: number, z: number): void { for (let i = 0; i < 3; i++) w.dropBag([mk('dirty', w.rng.int(13500, 17500)), i === 0 ? mk('gold', 1) : null], x + (w.rng.next() - 0.5) * 2.6, y, z + (w.rng.next() - 0.5) * 2.6 + i * 1.2, CIV); }

// ---------- Extraktion ----------
export function callExtract(w: World, a: Actor, i: number): void {
  const e = w.ext[i]!, q = w.m.extracts[i]!; if (e.st !== 'idle') return; if (w.ext.some((o) => o.st === 'called' || o.st === 'here')) { w.toast(a, 'En annan transport är redan på väg', 'bad'); return; } e.st = 'called'; e.t = 45; e.by = a.id; e.sum = 0; w.mark('x', i); w.team(CRIME, `${q.name} är på väg. 45 sekunder kvar.`, 'crime', 'Kontakten'); w.later.push({ t: w.t + 25, f: () => { w.team(COP, `Radiotrafik tyder på en överlämning vid ${q.kind === 'boat' ? 'kajen' : q.kind === 'train' ? 'järnvägen i norr' : 'fältet i öster'}`, 'cop', 'Sambandscentralen'); w.emit({ e: 'ping', tm: COP, x: q.x, y: q.y, z: q.z, k: 'tip', r: 70 }); } });
}
/** Lastning: kontanter tvättas 1:1, varor till nedsatt pris. */
export const EXPORT: Record<string, number> = { pack: 0.8, weed: 0.7, moon: 0.75, jewel: 0.85, gold: 0.95, stolen: 0.8, evid: 0, gpu: 0.3 };
/** Så mycket får man behålla som växelpengar, så att det räcker till bensin och frön. */
export const CHANGE = 1000;
export function depositExtract(w: World, a: Actor, i: number): void {
  const e = w.ext[i]!, q = w.m.extracts[i]!; if (e.st !== 'here' || a.team !== CRIME) return; let sum = 0, change = CHANGE; const all = [a.inv]; for (const c of w.cars.values()) if (c.cont && !CARS_COP.has(c.k) && dist2(c.x, c.z, q.x, q.z) < q.r + 9) { const t = w.conts.get(c.cont); if (t) all.push(t.s); }
  for (const s of all) for (let j = 0; j < s.length; j++) { const o = s[j]; if (!o) continue; if (o.k === 'dirty') { const keep = s === a.inv ? Math.min(change, o.n) : 0; change -= keep; sum += o.n - keep; if (keep) o.n = keep; else s[j] = null; } else if (o.k === 'usb' && o.d) { sum += o.d * w.rate * 0.85; s[j] = null; } else if (o.k === 'evid') { sum += o.n * 700; s[j] = null; } else if (EXPORT[o.k]) { sum += o.n * (ITEMS[o.k]!.v ?? 0) * EXPORT[o.k]!; s[j] = null; } }
  sum = Math.round(sum); if (sum <= 0) { w.toast(a, 'Du har inget att lasta', 'bad'); return; } e.sum += sum; w.match.washed += sum; w.statLag(CRIME, 'ut', sum); w.washRest += sum; const p = Math.floor(w.washRest / 1000); w.washRest -= p * 1000; w.score(CRIME, p, `Tvättade ${kr(sum)}`); w.snd('cash', a.mv.x, a.mv.y + 1, a.mv.z, 30); w.snd('ding', a.mv.x, a.mv.y + 1, a.mv.z, 30); w.team(CRIME, `${kr(sum)} är tvättade och säkra`, 'money'); w.mark('x', i);
}
const CARS_COP = new Set(['police', 'policevan', 'armored']);

export function stepEcon(w: World, dt: number): void {
  if (w.later.length) { const l = w.later.filter((q) => q.t <= w.t); if (l.length) { w.later = w.later.filter((q) => q.t > w.t); for (const q of l) q.f(); } }
  if (w.tick % 30 !== 13) return; dt = 1;
  w.villages.forEach((s, i) => { const v = w.m.villages[i]!; for (const k in s.dem) s.dem[k] = Math.min(1, s.dem[k]! + dt / 300); if (s.order) { s.order.t -= dt; if (s.order.t <= 0) { s.order = null; s.orderT = w.t + 120 + w.rng.next() * 150; w.mark('w', 0); } } else if (w.t > s.orderT) { const ks = Object.keys(DEMAND[v.key]!).filter((k) => ['pack', 'weed', 'moon', 'jewel', 'stolen'].includes(k)); const k = w.rng.pick(ks); const n = k === 'moon' ? w.rng.int(4, 10) : k === 'jewel' || k === 'stolen' ? w.rng.int(2, 5) : w.rng.int(12, 40); s.order = { k, n, bonus: w.rng.int(3, 6) / 10, t: 300 }; s.orderT = 1e9; w.team(CRIME, `${v.name} vill ha ${n} × ${ITEMS[k]!.n.toLowerCase()}. Betalar ${Math.round(s.order.bonus * 100)} % extra.`, 'money', v.name); w.mark('w', 0); }
    if (s.rep >= 1.5 && w.t > s.warn) for (const c of w.players(COP)) if (dist2(c.mv.x, c.mv.z, v.x, v.z) < v.r + 45 && w.players(CRIME).some((a) => dist2(a.mv.x, a.mv.z, v.x, v.z) < v.r + 70)) { s.warn = w.t + 60; w.team(CRIME, `Polis på väg mot ${v.name}!`, 'bad', 'Spejaren'); w.emit({ e: 'ping', tm: CRIME, x: c.mv.x, y: c.mv.y, z: c.mv.z, k: 'enemy' }); break; } });
  w.ext.forEach((e, i) => { if (e.st === 'idle') return; e.t -= dt; const q = w.m.extracts[i]!; if (e.st === 'called' && e.t <= 0) { e.st = 'here'; e.t = 55; w.trans.set(i, true); w.snd('horn_' + q.kind, q.x, q.y + 2, q.z, 260); w.team(CRIME, `${q.name} är här! Lasta inom ${e.t} sekunder.`, 'good', 'Kontakten'); w.team(COP, `${q.name} har synts på plats!`, 'cop', 'Sambandscentralen'); w.emit({ e: 'ping', tm: COP, x: q.x, y: q.y, z: q.z, k: 'tip', r: 20 }); w.mark('x', i); } else if (e.st === 'here' && e.t <= 0) { e.st = 'cool'; e.t = 75; w.trans.set(i, false); w.snd('horn_' + q.kind, q.x, q.y + 2, q.z, 260); w.mark('x', i); } else if (e.st === 'cool' && e.t <= 0) { e.st = 'idle'; w.mark('x', i); } else if (Math.floor(e.t) % 5 === 0) w.mark('x', i); });
  stepLarm(w); for (const [id, al] of w.alarms) { const sh = w.m.shells.find((s) => s.id === id)!; if (!al.told && w.t >= al.jam) { al.told = true; w.mark('a', id); w.team(COP, al.tyst ? `Vittnen ringer: rån, ${nice(sh.name)}` : `Larm: ${nice(sh.name)}`, 'bad', al.tyst ? 'Sambandscentralen' : 'Larmcentralen'); w.emit({ e: 'ping', tm: COP, x: sh.x, y: sh.y, z: sh.z, k: 'alarm' }); if (!al.tyst) w.snd('alarmstart', sh.x, sh.y + 3, sh.z, 120); } if (w.t > al.t) { w.alarms.delete(id); w.mark('a', id); } }
  w.heists.forEach((h, i) => { if (h.st && w.t > h.cool) { h.st = 0; h.amt = 0; w.mark('h', i); const q = w.m.heists[i]!; if (q.k === 'vault') w.doors.forEach((d, j) => { if (w.m.doors[j]!.shell === q.shell && w.m.doors[j]!.lock === 'vault') { d.lock = true; d.hp = 2000; w.setDoor(j, false); } }); } }); w.doors.forEach((d, j) => { const q = w.m.doors[j]!; if (!d.open && !d.lock && ['locked', 'police', 'cell'].includes(q.lock) && w.tick % 1800 < 30 && !w.actorNear(q.x, q.z, 12)) d.lock = true; });
  w.van.t -= dt; if (w.van.st === 0 && w.van.t <= 0) { spawnVan(w); if ((w.van.st as number) === 1) { w.team(CRIME, 'En värdetransport har kört in i stan. 50 000 kr ombord.', 'money', 'Kontakten'); w.team(COP, 'Värdetransport i stan. Eskortera den till hamnen.', 'cop', 'Sambandscentralen'); } } else if (w.van.st > 0 && !w.cars.has(w.van.car)) { w.van = { car: 0, t: 460, st: 0 }; w.mark('w', 0); } else if (w.van.st === 2 && w.van.t <= 0) { const c = w.cars.get(w.van.car); if (c) w.removeCar(c); }
  for (const [id, t] of w.atms) if (w.t > t) { w.atms.delete(id); w.mark('m', id); }
  for (const b of w.players(CRIME)) if (b.car && w.night) { const c = w.cars.get(b.car); if (c && !c.lights && b.seat === 0) { c.lights = true; w.mark('V', c.id); } } void fwdX; void fwdZ;
}
