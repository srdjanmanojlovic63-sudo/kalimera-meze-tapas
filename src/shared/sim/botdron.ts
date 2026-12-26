/** Bottarna och drönarna: polisen spanar från luften, och den som blir spanad på skjuter tillbaka. */
import { clamp, dist2, wrapAngle, yawTo } from '../math.ts';
import { vapen } from '../data/delar.ts';
import { F_SHOT } from '../world/collide.ts';
import { B_AIM, B_FIRE, B_RELOAD, TICK } from './move.ts';
import { COP, OK, type Base, type Dron } from './types.ts';
import { slappDron, startaDron, stord } from './dronare.ts';
import { inCity, SKILL, type Bot, type Gen } from './botcore.ts';

/** Så mycket ström (%) ska det finnas kvar innan det är värt att starta. */
const LADDAD = 55;
export const flygklar = (b: Bot): boolean => b.a.inv.some((s) => s?.k === 'drone' && (s.d ?? 100) >= LADDAD);
/** En öppen plats att stå på, lagom långt från det vi vill titta på. */
function startplats(b: Bot, x: number, z: number, r0: number, r1: number): [number, number] | null {
  const { w, a } = b, v0 = Math.atan2(a.mv.z - z, a.mv.x - x), P: [number, number] = [0, 0]; let bs = 1e9, fann = false;
  for (let i = 0; i < 26; i++) { const v = v0 + (i % 2 ? 1 : -1) * (i >> 1) * 0.19, r = r0 + (r1 - r0) * ((i * 0.618) % 1), X = x + Math.cos(v) * r, Z = z + Math.sin(v) * r, s = w.grid.spot(X, Z, 3); if (!s || stord(w, s[0], s[1])) continue; const y = w.col.height(s[0], s[1]); if (y < 0.4 || w.col.ceiling(s[0], s[1], 0.5, y + 1.1) < y + 9) continue; const p = Math.abs(i >> 1) * 5 + b.dist(s[0], s[1]) * 0.12; if (p < bs) { bs = p; P[0] = s[0]; P[1] = s[1]; fann = true; } }
  return fann ? P : null;
}
/** Går till en öppen plats, skickar upp drönaren och låter den kretsa medan den filmar. Sann = den hann filma. */
export function* spanaFran(b: Bot, x: number, z: number, o: { bas?: Base; r?: number; h?: number; tid?: number; klar?: (d: Dron) => boolean } = {}): Gen {
  const { w, a } = b, q = o.bas, r = o.r ?? 14, h = o.h ?? 18; if (!flygklar(b)) return false; const s = startplats(b, x, z, 46, 78); if (!s) return false; if (!(yield* b.travel(s[0], s[1], 2.5, { stop: () => !!q && q.state !== 'none' }))) return false; if (a.car) yield* b.alight();
  const t0 = w.t + 4; while (!b.hold('drone')) { if (w.t > t0) return false; b.lookAt(x, a.mv.y + 6, z, 5); yield; } yield* b.wait(0.7, () => b.lookAt(x, a.mv.y + 6, z, 5)); const d = startaDron(w, a); if (!d) return false; b.trace('drönaren upp'); b.say(`Drönaren är uppe över ${w.place(x, z)}`, 60, 'cop'); let kom = false;
  try {
    const y = Math.max(w.col.height(x, z), q ? q.y : -9) + h; d.varm = true; d.lamp = w.night; d.mal = { x, y, z, r, h: h - 1.2, v: Math.atan2(d.z - z, d.x - x), t: 0 }; let slut = w.t + 60;
    while (a.dr === d.id && w.t < slut) {
      if (!kom && dist2(d.x, d.z, x, z) < r + 9) { kom = true; slut = w.t + (o.tid ?? [26, 34, 42][b.skill]!); } if (o.klar?.(d)) break;
      if (q) { if (!w.bases.includes(q) || q.state !== 'none' || d.full) break; if (d.ev >= 0) { b.mind.known.add(q.id); /* nu vet den precis var huset står */ d.mal.x += clamp(q.x - d.mal.x, -0.2, 0.2); d.mal.z += clamp(q.z - d.mal.z, -0.2, 0.2); } } yield;
    }
  } finally { if (a.dr === d.id) slappDron(w, a); }
  /* väntar in den, eller hämtar den där den gick ner */
  const hem = w.t + 24; while (w.dron.has(d.id) && d.st < 3 && w.t < hem) { b.lookAt(d.x, d.y, d.z, 4); yield; } if (w.dron.has(d.id) && d.st === 3 && b.dist(d.x, d.z) < 120) yield* b.use('dron', d.id, d.x, d.y, d.z, 2, { t: 40 }); b.trace(`drönaren klar: ${kom ? 'filmade' : 'kom inte fram'}, ${w.dron.has(d.id) ? 'kvar ute' : b.n('drone') ? 'hemma' : 'borta'}`); return kom;
}

/** Hur länge (s) och hur långt bort (m) en bot hör en drönare innan den skjuter. */
const TAL = [6.5, 4, 2.2] as const, SKJUT = [30, 40, 50] as const;
/** Motståndarnas drönare som hänger i närheten och går att träffa härifrån. */
export function dronMal(b: Bot): Dron | null {
  const { w, a } = b; if (!w.dron.size || a.car || a.mv.tn || (inCity(a.mv.x, a.mv.z) && a.wanted < 2 && a.team !== COP)) return null; let o: Dron | null = null, bd: number = SKJUT[b.skill]!; const e = w.eye(a);
  for (const d of w.dron.values()) { if (d.team === a.team || d.st > 1) continue; const l = Math.hypot(d.x - e.x, d.y - e.y, d.z - e.z); if (l < bd && w.col.los(e.x, e.y, e.z, d.x, d.y, d.z, F_SHOT)) { bd = l; o = d; } }
  const k = o ? 'dron' + o.id : ''; if (!o) return null; if (!(k in b.mem)) { b.mem[k] = w.t; b.say(a.team === COP ? 'Det hänger en drönare över oss!' : 'En drönare! Den ser oss.', 40, 'bad', 'dron'); } return w.t - b.mem[k]! > TAL[b.skill]! && b.gun(bd) && w.t > (b.mem.dronVila ?? 0) ? o : null;
}
/** Står still, siktar uppåt och skjuter tills den faller, försvinner eller tålamodet tar slut. */
export function* skjutNer(b: Bot, d: Dron): Gen {
  const { w, a } = b, s = b.skill, slut = w.t + 11, t0 = w.t; let nx = 0, ny = 0, skott = 0;
  while (w.t < slut && w.dron.has(d.id) && d.st <= 1 && a.st === OK) {
    const e = w.eye(a), l = Math.hypot(d.x - e.x, d.y - e.y, d.z - e.z), lag = [0.0, 0.05, 0.07][s]!; if (l > SKJUT[s]! + 12) break; const k = b.gun(l), g = vapen(k, a.inv.find((q) => q?.k === k)?.m); if (!g) return false;
    const br = SKILL.noise[s]! * 1.25 * (1 + 1.4 * Math.exp(-(w.t - t0) / 1.4)), f = Math.exp(-TICK / 0.4), n = Math.sqrt(1 - f * f); nx = nx * f + br * n * w.rng.gauss(); ny = ny * f + br * 0.8 * n * w.rng.gauss(); /* siktar en aning framför, de duktiga mest */ const X = d.x + d.vx * lag, Y = d.y + d.vy * lag, Z = d.z + d.vz * lag, yw = yawTo(e.x, e.z, X, Z);
    b.look(yw + nx, Math.atan2(Y - e.y, Math.hypot(X - e.x, Z - e.z)) + ny, SKILL.turn[s]!); if (!b.hold(k)) { yield; continue; } const it = a.inv[a.sel]; if (!it || a.rel > 0) { yield; continue; } if ((it.d ?? 0) <= 0) { b.i.b |= B_RELOAD; yield; continue; } b.i.b |= B_AIM;
    if (w.t - t0 > SKILL.react[s]! + 0.4 && Math.abs(wrapAngle(yw - a.ay)) < 0.12 && w.t > skott && !(a.b & B_FIRE) && w.col.los(e.x, e.y, e.z, d.x, d.y, d.z, F_SHOT)) { b.i.b |= B_FIRE; skott = w.t + (60 / g.rpm) * b.rnd(1.4, 2.6 - s * 0.4) + (g.auto ? 0.12 : 0.25); } yield;
  }
  const ner = !w.dron.has(d.id) || d.st >= 4; if (ner) b.say('Drönaren är nere!', 10, 'good'); else b.mem.dronVila = w.t + 14; return ner;
}
/** Letar från luften efter någon som just kom undan. Drönaren följer efter så länge den ser personen. */
export function* sokUppifran(b: Bot, x: number, z: number): Gen {
  const { w } = b; b.say(`Tappade bort en misstänkt vid ${w.place(x, z)}. Jag letar från luften.`, 40, 'cop'); let sist = w.t;
  return yield* spanaFran(b, x, z, { r: 15, h: 21, tid: 46, klar: (d) => { for (const f of d.fynd) { const p = f[1] === 2 ? w.actors.get(f[0]!) : null; if (!p || p.wanted < 1 || !d.mal) continue; sist = w.t; d.mal.x += clamp(p.mv.x - d.mal.x, -0.3, 0.3); d.mal.z += clamp(p.mv.z - d.mal.z, -0.3, 0.3); break; } return w.t - sist > 26; } });
}
/** Egen drönare som fick gå ner någon annanstans. */
export const tappad = (b: Bot): Dron | null => { for (const d of b.w.dron.values()) if (d.st === 3 && d.own === b.a.id && b.dist(d.x, d.z) < 220 && !b.shunned('dron' + d.id)) return d; return null; };
