/** Rörposten i spelarnas hus: rör som blåser varor mellan maskinerna, skördearmen i taket, laströret till bilen och dörröppnaren. */
import { fwdX, fwdZ } from '../math.ts';
import { CARS } from '../data/cars.ts';
import { DEPLOY } from '../data/build.ts';
import { PUMP_R, ROR, ROR_IN, ROR_MAX, ROR_UT, rorNamn, rorTakt, rorTxt, rorVad, versal } from '../data/ror.ts';
import { F_MOVE } from '../world/collide.ts';
import { COP, OK, type Actor, type Car, type DepS, type Slot } from './types.ts';
import { addTo, count, heldK, rum, stackOf } from './inv.ts';
import { plantYield, toggleDoor } from './base.ts';
import { plantPos } from './uses.ts';
import type { World } from './world.ts';

type P3 = { x: number; y: number; z: number };
const avst = (a: P3, b: P3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// ---------- Rören ----------
/** Tar bort röret från p till sak nummer id. */
function kapa(w: World, p: DepS, id: number): void { const i = p.rr?.indexOf(id) ?? -1; if (i < 0) return; p.rr!.splice(i, 1); p.rk?.splice(i, 1); p.rt?.splice(i, 1); w.mark('D', p.id); }
/** Tar bort alla rör till och från en sak. Svarar med hur många det var. */
export function rorBort(w: World, d: DepS): number { let n = d.rr?.length ?? 0; if (n) { d.rr = []; d.rk = []; d.rt = []; w.mark('D', d.id); } for (const o of w.deps.values()) if (o.rr?.includes(d.id)) { kapa(w, o, d.id); n++; } return n; }
const inne = (w: World, d: DepS): number => { let n = 0; for (const o of w.deps.values()) if (o.rr?.includes(d.id)) n++; return n; };
const lada = (d: DepS): boolean => ROR[d.k]?.in === '*' && ROR[d.k]!.ut === '*';
/** Kommer man från a till b genom bara lådor? Då skulle samma varor kunna åka runt för evigt. En maskin på vägen gör om dem, så det går bra. */
function runt(w: World, a: DepS, b: DepS): boolean { if (!lada(a) || !lada(b)) return false; const sett = new Set([a.id]), q = [a]; while (q.length) for (const id of q.pop()!.rr ?? []) { if (id === b.id) return true; const o = w.deps.get(id); if (o && !sett.has(id) && lada(o)) { sett.add(id); q.push(o); } } return false; }
/** Starkaste pumpen med ström nära någon av rörets ändar. 0 = röret står stilla. */
export function pumpKraft(P: Iterable<{ k: string; x: number; y: number; z: number; team: number; p: number }>, a: P3 & { team: number }, b: P3): number { let k = 0; for (const d of P) if (d.k === 'rorpump' && d.team === a.team && d.p > k && Math.min(avst(d, a), avst(d, b)) <= PUMP_R) k = d.p; return k; }

/** Rörtången: drar ett rör från sak i till sak j. Samma två igen tar bort det, och j = 0 tar bort allt från sak i. */
export function cmdRor(w: World, a: Actor, i: number, j: number): void {
  let p = w.deps.get(i), q = w.deps.get(j); if (heldK(a) !== 'rortang' || a.st !== OK || !p || p.team !== a.team || !ROR[p.k] || avst(p, a.mv) > (q ? ROR_MAX + 9 : 12)) return;
  if (!q) { const n = rorBort(w, p); if (n) { w.toast(a, n > 1 ? 'Rören nedmonterade' : 'Röret nedmonterat', 'info'); w.snd('rorlos', p.x, p.y + 0.5, p.z, 12); } return; }
  if (p === q || q.team !== a.team || !ROR[q.k] || avst(q, a.mv) > 12) return;
  if (!rorVad(p.k, q.k)) { if (!rorVad(q.k, p.k)) { w.toast(a, `${versal(rorNamn(p.k))} har inget att skicka till ${rorNamn(q.k)}`, 'bad'); return; } [p, q] = [q, p]; }
  if (p.rr?.includes(q.id)) { kapa(w, p, q.id); w.toast(a, 'Röret nedmonterat', 'info'); w.snd('rorlos', q.x, q.y + 0.5, q.z, 12); return; }
  const bak = !!q.rr?.includes(p.id); let nej = ''; if (avst(p, q) > ROR_MAX) nej = `Röret räcker bara ${ROR_MAX} meter`; else if ((p.rr?.length ?? 0) >= ROR_UT) nej = `Högst ${ROR_UT} rör ut ur samma sak`; else if (inne(w, q) >= ROR_IN) nej = `Högst ${ROR_IN} rör in i samma sak`;
  if (!nej && bak) kapa(w, q, p.id); if (!nej && runt(w, q, p)) { nej = 'Då åker varorna bara runt i en ring'; if (bak) dra(w, q, p); } if (nej) { w.toast(a, nej, 'bad'); return; }
  dra(w, p, q); w.snd('rorsatt', q.x, q.y + 0.5, q.z, 16); w.toast(a, `${versal(rorNamn(p.k))} skickar ${rorTxt(rorVad(p.k, q.k))} till ${rorNamn(q.k)}`, 'good');
  if (!pumpKraft(w.deps.values(), p, q)) w.toast(a, 'Rören behöver en rörpump med ström i närheten', 'bad');
}
/** Lägger röret utan att fråga. */
export function dra(w: World, p: DepS, q: DepS): void { (p.rr ??= []).push(q.id); (p.rk ??= []).push(''); (p.rt ??= []).push(0); w.mark('D', p.id); }

/** Bilen som står vid laströret, med bakänden närmast. */
export function bilVid(w: World, d: P3): Car | null { let b: Car | null = null, bd = 3.4; for (const c of w.cars.values()) { if (!c.cont || c.hp <= 0 || c.lock || c.team === COP || Math.abs(c.y - d.y) > 1.6 || c.vx * c.vx + c.vz * c.vz > 0.4) continue; const l = CARS[c.k]!.hl * 0.75, q = Math.hypot(c.x - fwdX(c.yaw) * l - d.x, c.z - fwdZ(c.yaw) * l - d.z); if (q < bd) { bd = q; b = c; } } return b; }
/** Så många av varje sort får stå kvar i eller fyllas på i skördearmen. Glappet gör att fröna inte åker fram och tillbaka. */
const FRO_IN = 4, FRO_KVAR = 8;
/** Hur mycket till av en vara får komma in genom rören? */
function plats(q: DepS, T: Slot[], k: string, d?: number, m?: string): number { const R = ROR[q.k]!, r = rum(R.fack ? R.fack.map((i) => T[i] ?? null) : T, k, d, m); if (R.in === '*') return r; return Math.min(r, (q.k === 'skord' ? FRO_IN : R.full * stackOf(k)) - count(T, k)); }
/** Flyttar det som hinner på en sekund genom ett rör. Svarar med varan, eller '' om inget åkte. */
function fora(w: World, d: DepS, q: DepS, kraft: number): string {
  const S = d.s, vad = rorVad(d.k, q.k); if (!S || !vad || kraft <= 0) return ''; const bil = q.k === 'lastare' ? bilVid(w, q) : null, C = bil ? w.conts.get(bil.cont) : undefined, T = C ? C.s : q.s; if (!T) return '';
  const syskon = ROR[q.k]!.in === '*' ? d.rr!.map((id) => w.deps.get(id)).filter((o): o is DepS => !!o?.s && !!ROR[o.k]?.in && ROR[o.k]!.in !== '*') : []; let b = -1, bf = 9, bn = 0;
  S.forEach((s, i) => { if (!s || (vad !== '*' && !vad.includes(s.k)) || /* en låda får det som blir över när maskinerna har sagt sitt */ syskon.some((o) => (ROR[o.k]!.in as readonly string[]).includes(s.k) && (o.k !== 'saljlucka' || plats(o, o.s!, s.k, s.d, s.m) > 0))) return; const kvar = d.k === 'skord' && s.k === 'seed' ? count(S, 'seed') - FRO_KVAR : s.n, r = Math.min(kvar, plats(q, T, s.k, s.d, s.m)); if (r <= 0) return; /* det som det finns minst av fylls på först */ const f = ROR[q.k]!.in === '*' ? 0 : count(T, s.k) / stackOf(s.k); if (f < bf) { b = i; bf = f; bn = r; } });
  const it = S[b]; if (!it) return ''; const k = it.k, n = Math.min(it.n, bn, Math.max(1, Math.floor(rorTakt(k) * kraft))), m = n - addTo(T, k, n, it.d, it.m, C ? undefined : ROR[q.k]!.fack); if (m <= 0) return ''; it.n -= m; if (it.n <= 0) S[b] = null; w.mark('D', d.id); if (C) w.mark('C', C.id); else w.mark('D', q.id); return k;
}
/** En gång i sekunden. d.rk[i] säger vad som åker i rör i just nu, och ligger kvar en liten stund så att det inte blinkar. */
export function rorpost(w: World): void {
  const P = [...w.deps.values()].filter((d) => d.k === 'rorpump' && d.p > 0), s = Math.floor(w.t);
  for (const d of w.deps.values()) { const R = d.rr; if (!R?.length) continue; const K = (d.rk ??= []), T = (d.rt ??= []); let om = false; for (let n = 0; n < R.length; n++) { /* rören turas om att få välja först */ const i = (n + s) % R.length, q = w.deps.get(R[i]!), k = q ? fora(w, d, q, pumpKraft(P, d, q)) : ''; if (k) { T[i] = w.t; if (K[i] !== k) { K[i] = k; om = true; } } else if (K[i] === undefined || (K[i] && w.t - (T[i] ?? 0) > 1.6)) { K[i] = ''; om = true; } } if (om) w.mark('D', d.id); }
}

// ---------- Skördearmen ----------
/** Armens räckvidd (m), och hur länge ett klipp och en sådd tar (s). */
export const SKORD_R = 2.5, KLIPP_T = 3, SA_T = 2;
/** Hur bra är ett frö? Skörd, fart, tålighet och svag lukt räknas uppåt, törst och skräpgener neråt. */
export const froVarde = (g: string | undefined): number => { let n = 0; for (const c of g ?? 'XXXXXX') n += c === 'S' ? 1.2 : c === 'G' ? 1 : c === 'X' ? -1 : c === 'T' ? -0.6 : 0.6; return n; };
/** Magasinet har plats för två sorters frön. Blir det fler sparar armen de bästa. */
function sparaFro(S: Slot[], g: string, n: number): void {
  const F = S.map((s, i) => (s?.k === 'seed' ? i : -1)).filter((i) => i >= 0);
  if (F.length >= 2 && !F.some((i) => S[i]!.m === g)) {
    const i = F.reduce((a, b) => (froVarde(S[a]!.m) <= froVarde(S[b]!.m) ? a : b)), tom = S.indexOf(null); /* ont om frön: ta en tredje plats så länge knopparna ändå ryms, hellre det än en tom kruka */
    if (!(F.length < 3 && tom >= 0 && count(S, 'seed') + n <= 6 && S.some((s, k) => k !== tom && (!s || (s.k === 'bud' && s.n <= 60))))) { if (froVarde(S[i]!.m) >= froVarde(g)) return; S[i] = null; }
  }
  addTo(S, 'seed', n, undefined, g);
}
/** Skördar en mogen planta. Den som skördar tar själv hand om knopparna och fröna. */
export function skorda(w: World, d: DepS, i: number): { bud: number; fro: number; g: string } | null { const p = d.pl?.[i]; if (!p || p.gr < 1) return null; const o = { bud: plantYield(p), fro: w.rng.chance(0.75) ? w.rng.int(1, 2) : 0, g: p.g }; d.pl![i] = null; w.snd('harvest', d.x, d.y + 0.5, d.z, 14); w.fx('leaves', d.x, d.y + 0.9, d.z, 30); w.mark('D', d.id); return o; }
/** d.v = växten som armen är på väg till (saknummer · 4 + plats + 1), 0 = vilar. d.t = sekunder kvar. */
export function skordar(w: World, dt: number): void {
  const A: DepS[] = []; for (const d of w.deps.values()) if (d.k === 'skord') A.push(d); if (!A.length) return; const tagna = new Set(A.map((d) => d.v ?? 0));
  for (const d of A) {
    const S = d.s!; let v = d.v ?? 0; if (d.p <= 0) { if (v) { d.v = 0; w.mark('D', d.id); } continue; } const vaxt = (n: number) => ({ P: w.deps.get(Math.floor((n - 1) / 4)), i: (n - 1) % 4 });
    if (v) { d.t -= dt * d.p; const { P, i } = vaxt(v); if (P?.pl && d.t > 0.01) continue; if (P?.pl) { const q = skorda(w, P, i); if (q) { w.stat(w.actors.get(d.own), 'skord'); const over = addTo(S, 'bud', q.bud); if (over) w.dropBag([{ k: 'bud', n: over }], P.x, P.y, P.z, d.team); if (q.fro) sparaFro(S, q.g, q.fro); } else if (!P.pl[i]) { let j = -1; S.forEach((s, n) => { if (s?.k === 'seed' && (j < 0 || froVarde(s.m) > froVarde(S[j]!.m))) j = n; }); const s = S[j]; if (s) { P.pl[i] = { g: s.m ?? w.gene(), gr: 0, w: 0.6, hp: 1, x: false, f: 0 }; if (--s.n <= 0) S[j] = null; w.snd('plant', P.x, P.y, P.z, 10); w.mark('D', P.id); } } } tagna.delete(v); d.v = v = 0; w.mark('D', d.id); }
    const fro = count(S, 'seed') > 0, fullt = rum(S, 'bud') < 20; let b = 0, bs = 1e9, mogen = false;
    for (const P of w.deps.values()) { if (!P.pl || P.team !== d.team || d.y - P.y < 0.9 || d.y - P.y > 4 || Math.hypot(P.x - d.x, P.z - d.z) > SKORD_R + 0.6) continue; for (let i = 0; i < 4; i++) { const p = P.pl[i], [x, z] = plantPos(P, i), l = Math.hypot(x - d.x, z - d.z), n = P.id * 4 + i + 1; if (l > SKORD_R || tagna.has(n) || (p ? p.gr < 1 : !fro)) continue; if (p) mogen = true; if (p && fullt) continue; const s = l + (p ? 0 : 10); if (s < bs && w.col.los(d.x, d.y - 0.55, d.z, x, d.y - 0.55, z, F_MOVE, P.id)) { bs = s; b = n; } } }
    if (mogen && fullt) w.saga('armfull' + d.team, 90, d.team, 'Skördearmen är full. Töm den eller dra ett rör till torkställningen.', 'bad'); if (b) { const { P, i } = vaxt(b); d.v = b; tagna.add(b); d.t = P!.pl![i] ? KLIPP_T : SA_T; w.snd('arm', d.x, d.y - 0.5, d.z, 9); w.mark('D', d.id); }
  }
}

// ---------- Dörröppnaren ----------
/** Vad öppnaren gör. Läget ligger i d.v. */
export const OPPNARE = ['Öppnar när någon i laget kommer', 'Öppen så länge den får ström'];
/** Dörren eller porten i samma karm. */
export const dorrVid = (w: World, d: DepS): DepS | null => { for (const o of w.deps.values()) if (o.pid === d.pid && DEPLOY[o.k]!.use === 'door') return o; return null; };
/** Kommer någon i laget mot dörren? Den som bara står bredvid räknas inte, för då skulle den stå öppen jämt. */
function kommer(w: World, d: DepS, D: DepS): boolean {
  const port = DEPLOY[D.k]!.w > 2; for (const a of w.actors.values()) { if (a.kind !== 'pl' || a.team !== d.team || a.st !== OK || a.gone || a.mv.tn || Math.abs(a.mv.y - D.y) > 1.6) continue; const c = a.car ? w.cars.get(a.car) : undefined, q = c ?? a.mv; if (c && !port) continue; const dx = D.x - q.x, dz = D.z - q.z, l = Math.hypot(dx, dz) || 0.01, mot = (q.vx * dx + q.vz * dz) / l; if (D.on && l < (c ? 5 : port ? 1.8 : 1.3)) return true; if (l < (c ? 13 : port ? 3.6 : 2.4) && mot > 0.6) return true; } return false;
}
/** Några gånger i sekunden. dt = tiden sedan sist. */
export function dorrar(w: World, dt: number): void {
  for (const d of w.deps.values()) {
    if (d.k !== 'dorrm') continue; const D = dorrVid(w, d); if (!D) { d.opp = false; continue; } d.t = d.p > 0.4 && (d.v === 1 || kommer(w, d, D)) ? (d.v === 1 ? 0.3 : 0.9) : Math.max(0, d.t - dt);
    if (d.t > 0) { if (!D.on) { toggleDoor(w, D, true); w.snd('servo', d.x, d.y, d.z, 10); } D.t = w.t + 1.2; d.opp = true; }
    else if (d.opp) { if (!D.on) { d.opp = false; continue; } let mitt = false; for (const a of w.actors.values()) if (!a.gone && !a.car && Math.abs(a.mv.y - D.y) < 1.6 && Math.hypot(a.mv.x - D.x, a.mv.z - D.z) < 0.85) { mitt = true; break; } if (mitt) { D.t = w.t + 1.2; continue; } toggleDoor(w, D, false); d.opp = D.on; if (!D.on) w.snd('servo', d.x, d.y, d.z, 10); }
  }
}
export function oppnarLage(w: World, a: Actor, d: DepS): void { d.v = d.v ? 0 : 1; d.t = 0; w.mark('D', d.id); w.snd('switch', d.x, d.y, d.z, 8); w.toast(a, OPPNARE[d.v]!, 'info'); }
