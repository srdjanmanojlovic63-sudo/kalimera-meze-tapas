/** Den egna spelaren svarar direkt på knapparna: samma rörelsekod som servern, som rättas till när svaret kommer. */
import { clamp } from '../../shared/math.ts';
import { GUNS, ITEMS, MELEE } from '../../shared/data/items.ts';
import { likaDelar, vapen, type Vapen } from '../../shared/data/delar.ts';
import { DEPLOY } from '../../shared/data/build.ts';
import { groundKindAt } from '../../shared/world/map.ts';
import { stepCar, type CarBody, type CarImpact } from '../../shared/sim/drive.ts';
import { B_AIM, B_FIRE, B_RELOAD, newMove, noInput, stepMove, TICK, type Input, type MoveMod, type MoveState } from '../../shared/sim/move.ts';
import { Gang } from '../../shared/world/gang.ts';
import { stepPilot, styrDron } from '../../shared/sim/dronare.ts';
import type { DronKropp } from '../../shared/sim/types.ts';
import type { DronInfo, MeRow } from '../../shared/net/proto.ts';
import type { Sync } from './sync.ts';

export type Shot = { k: string; g: Vapen; ay: number; ap: number };
export class Predict {
  mv: MoveState = newMove(0, 0, 0); car: CarBody | null = null; seq = 0; private pend: Input[] = []; private acc = 0; private px = 0; private py = 0; private pz = 0; private pcr = 0; private pc = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 }; ex = 0; ey = 0; ez = 0; eyaw = 0; last: Input = noInput(); alive = false;
  /** Vapnets tillstånd, räknat lokalt */
  cool = 0; rel = 0; relD = 1; private relSeq = 0; spread = 0; draw = 0; ads = 0; swing = -1; swingD = 1; swingK = ''; shots: number[] = []; sel = 0; private selSeq = -1; k = ''; /** delarna på vapnet i handen, och vapnet så som det skjuter med dem */ m = ''; v: Vapen | undefined; private pb = 0; land = 0; jumped = false;
  onShot: (s: Shot) => void = () => {}; onDry: () => void = () => {}; onReload: (k: string, d: number) => void = () => {}; onSwing: (k: string) => void = () => {}; onThrow: (k: string) => void = () => {}; onCrash: (h: CarImpact) => void = () => {}; onLand: (v: number) => void = () => {};
  /** Fart som gått åt till det vi kört omkull, per steg: omspelningen måste räkna likadant fast saken redan är borta. */ private bet: { s: number; f: number }[] = []; private nu = 0;
  /** Drönaren man flyger. Den svarar direkt, precis som bilen. kyaw = åt vilket håll kroppen står under tiden. */
  dron: DronKropp | null = null; kyaw = 0; private dnr = 0; private pd = { x: 0, y: 0, z: 0 }; private dex = 0; private dey = 0; private dez = 0; onStot: (v: number) => void = () => {};
  constructor(private s: Sync) {}

  private mod(): MoveMod { const m = this.s.me!.mod; return { speed: m[0], down: !!m[1], frozen: !!m[2], noSprint: !!m[3] || this.rel > 0, own: 0, sit: !!m[4], lad: true, las: this.s.me!.tn?.[9] ?? 0 }; }
  /** Gången man är nere i. Servern skickar luckornas lägen och hur långt den är grävd, resten räknas ut här. */
  gang: Gang | null = null;
  private underjord(t: number[] | undefined): void { const c = this.s.col; if (!t) { if (this.gang) { this.gang = null; c.gangar = []; } return; } let g = this.gang; if (!g || g.id !== t[0] || g.ax !== t[1] || g.az !== t[3] || g.bx !== t[4] || g.bz !== t[6]) { g = new Gang(t[0]!, [t[1]!, t[2]!, t[3]!], [t[4]!, t[5]!, t[6]!], (x, z) => c.height(x, z)); this.gang = g; c.gangar = [g]; } g.da = t[7]!; g.db = t[8]!; }
  private grip(c: CarBody): number { const k = groundKindAt(this.s.m, c.x, c.z); const g = k === 'asphalt' || k === 'walk' || k === 'concrete' ? 1 : k === 'cobble' ? 0.93 : k === 'dirt' || k === 'gravel' ? 0.82 : 0.68; return g * (1 - this.s.W.wet * 0.16); }
  /** Något löst flög iväg i steget som räknas just nu. */
  tapp(f: number): void { this.bet.push({ s: this.nu, f }); }
  private kor(c: CarBody, i: Input, om: boolean): CarImpact | null { let f = 1; if (om) for (const b of this.bet) if (b.s === i.s) f *= b.f; this.nu = i.s; const h = stepCar(c, i.mx, i.mz, i.b, this.s.col, TICK, this.grip(c)); c.vx *= f; c.vz *= f; return h; }
  /** Svar från servern: ta serverns läge och spela om allt den inte hunnit se. */
  ack(me: MeRow): void {
    this.pend = this.pend.filter((i) => i.s > me.s); this.shots = this.shots.filter((q) => q > me.s); if (this.bet.length) this.bet = this.bet.filter((b) => b.s > me.s); const m = me.m, v = this.mv, ox = v.x, oy = v.y, oz = v.z, tn = v.tn; const was = this.alive; this.alive = true; if (!me.dr) this.dron = null; this.underjord(me.tn);
    v.x = m[0]!; v.y = m[1]!; v.z = m[2]!; v.vx = m[3]!; v.vy = m[4]!; v.vz = m[5]!; v.gr = !!m[6]; v.cr = m[7]!; v.st = m[8]!; v.sw = !!m[9]; v.sp = !!m[10]; v.mt = m[11]!; v.tx = m[12]!; v.ty = m[13]!; v.tz = m[14]!; v.jl = !!m[15]; v.lad = m[16] ?? 0; v.tn = m[17] ?? 0;
    if (me.s >= this.relSeq) this.rel = me.rel > 0.02 ? me.rel : this.rel > 0.12 ? 0 : this.rel; if (me.s >= this.selSeq) this.sel = me.sel;
    if (me.car && me.seat === 0 && me.c) {
      const info = this.s.cinfo.get(me.car), r = this.s.cars.get(me.car); if (info && r) { const c = me.c, o = this.car, fresh = !o || o.id !== me.car; const b: CarBody = o && !fresh ? o : { id: me.car, k: info.k, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, yr: 0, steer: 0, gr: true, flat: false, hp: 1, thr: 0 }; const bx = b.x, by = b.y, bz = b.z, bw = b.yaw; b.x = c[0]!; b.y = c[1]!; b.z = c[2]!; b.yaw = c[3]!; b.vx = c[4]!; b.vy = c[5]!; b.vz = c[6]!; b.yr = c[7]!; b.steer = c[8]!; b.gr = !!c[9]; b.pitch = c[10]!; b.roll = c[11]!; b.hp = r.hp > 0 ? 100 : 0; b.flat = (r.fl & 16) !== 0;
        for (const i of this.pend) this.kor(b, i, true); if (fresh) { this.car = b; Object.assign(this.pc, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, pitch: b.pitch, roll: b.roll }); this.ex = this.ey = this.ez = this.eyaw = 0; } else this.fix(bx - b.x, by - b.y, bz - b.z, Math.atan2(Math.sin(bw - b.yaw), Math.cos(bw - b.yaw))); v.x = b.x; v.y = b.y; v.z = b.z; }
      return;
    }
    if (this.car) { this.car = null; this.px = v.x; this.py = v.y; this.pz = v.z; this.ex = this.ey = this.ez = 0; } if (me.car) { this.px = v.x; this.py = v.y; this.pz = v.z; return; }
    if (me.dr) { this.flyg(me.dr); for (let n = this.pend.length; n--;) stepPilot(v, this.kyaw, this.s.col); v.land = 0; this.fix(ox - v.x, oy - v.y, oz - v.z, 0); return; }
    const mod = this.mod(); for (const i of this.pend) stepMove(v, i, this.s.col, mod); v.land = 0; if (!was || v.tn !== tn) { /* ner i eller upp ur en tunnel: ingen mjuk övergång */ this.px = v.x; this.py = v.y; this.pz = v.z; this.ex = this.ey = this.ez = 0; } else this.fix(ox - v.x, oy - v.y, oz - v.z, 0);
  }
  private flyg(d: DronInfo): void {
    const q = d.m, ny = !this.dron || this.dnr !== d.id, b: DronKropp = ny ? { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: this.last.yaw, pitch: -0.25 } : this.dron!, x = b.x, y = b.y, z = b.z; b.x = q[0]!; b.y = q[1]!; b.z = q[2]!; b.vx = q[3]!; b.vy = q[4]!; b.vz = q[5]!; for (const i of this.pend) styrDron(b, i, this.s.col); this.dron = b; this.dnr = d.id; const dx = x - b.x, dy = y - b.y, dz = z - b.z;
    if (ny || Math.hypot(dx, dy, dz) > 4) { this.pd.x = b.x; this.pd.y = b.y; this.pd.z = b.z; this.dex = this.dey = this.dez = 0; } else { this.dex += dx; this.dey += dy; this.dez += dz; this.pd.x -= dx; this.pd.y -= dy; this.pd.z -= dz; }
  }
  /** Var drönaren är i den här bildrutan. */
  dronPos(o: { x: number; y: number; z: number }): void { const d = this.dron!, p = this.pd, k = clamp(this.acc / TICK, 0, 1); o.x = p.x + (d.x - p.x) * k + this.dex; o.y = p.y + (d.y - p.y) * k + this.dey; o.z = p.z + (d.z - p.z) * k + this.dez; }
  private fix(dx: number, dy: number, dz: number, dw: number): void { const l = Math.hypot(dx, dy, dz); if (l > 3.5) { this.ex = this.ey = this.ez = this.eyaw = 0; this.px = this.mv.x; this.py = this.mv.y; this.pz = this.mv.z; if (this.car) { this.pc.x = this.car.x; this.pc.y = this.car.y; this.pc.z = this.car.z; this.pc.yaw = this.car.yaw; } return; } if (l < 1e-5 && Math.abs(dw) < 1e-6) return; this.ex += dx; this.ey += dy; this.ez += dz; this.eyaw += dw; this.px -= dx; this.py -= dy; this.pz -= dz; this.pc.x -= dx; this.pc.y -= dy; this.pc.z -= dz; this.pc.yaw -= dw; }

  select(i: number): void { if (i === this.sel) return; this.sel = i; this.selSeq = this.seq + 2; this.rel = 0; this.swing = -1; this.draw = 0; this.k = '\0'; this.setHeld(); }
  slot(): [string, number, (number | null)?, string?] | null { const r = this.s.inv[this.sel]; return r ? r : null; }
  /** Skott kvar i magasinet, inklusive sådana servern inte hunnit räkna bort. */
  mag(): number { const s = this.slot(); return Math.max(0, (s?.[2] ?? 0) - this.shots.length); }
  count(k: string): number { let n = 0; for (const s of this.s.inv) if (s && s[0] === k) n += s[1]; return n; }
  setHeld(): void { const q = this.slot(), k = q?.[0] ?? '', m = (GUNS[k] && q?.[3]) || ''; if (k === this.k && m === this.m) return; const samma = k === this.k, bara = samma && likaDelar(m, this.m); this.k = k; this.m = m; this.v = vapen(k, m); /* bara lasern tändes eller släcktes */ if (bara) return; this.ads = 0; this.rel = 0; if (samma) { /* en del skruvades på eller av */ this.draw = Math.max(this.draw, 0.35); return; } this.draw = this.v?.draw ?? 0.3; this.spread = 0; this.shots = []; }

  /** Kör fram simuleringen. make() anropas en gång per steg och ger knapparna. */
  update(dt: number, make: () => Input, send: (i: Input) => void): void {
    this.setHeld(); this.acc += dt; let n = 0; while (this.acc >= TICK && n++ < 6) { this.acc -= TICK; const i = make(); i.s = ++this.seq; this.px = this.mv.x; this.py = this.mv.y; this.pz = this.mv.z; this.pcr = this.mv.cr; this.pend.push(i); if (this.pend.length > 60) this.pend.shift(); const me = this.s.me!; if (this.dron) { const d = this.dron; this.pd.x = d.x; this.pd.y = d.y; this.pd.z = d.z; const v = styrDron(d, i, this.s.col); if (v > 2.5) this.onStot(v); stepPilot(this.mv, this.kyaw, this.s.col); this.mv.land = 0; this.pb = i.b; this.last = i; send(i); continue; } if (this.car) { const c = this.car; Object.assign(this.pc, { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch, roll: c.roll }); const h = this.kor(c, i, false); if (h && h.v > 3.5) this.onCrash(h); this.mv.x = c.x; this.mv.y = c.y; this.mv.z = c.z; this.mv.vx = c.vx; this.mv.vz = c.vz; } else if (!me.car) { const g = this.mv.gr, vy = this.mv.vy; this.jumped = false; const lad = this.mv.lad > 0; stepMove(this.mv, i, this.s.col, this.mod()); if (g && !this.mv.gr && this.mv.vy > 3) this.jumped = true; if (!g && !lad && this.mv.gr && vy < -2.5) this.onLand(-vy); this.mv.land = 0; } this.weapon(i); this.pb = i.b; this.last = i; send(i); }
    if (this.acc > 0.2) this.acc = 0; const e = Math.exp(-dt * 11); this.ex *= e; this.ey *= e; this.ez *= e; this.eyaw *= e; this.dex *= e; this.dey *= e; this.dez *= e;
  }
  /** Var ska kroppen ritas? */
  pos(o: { x: number; y: number; z: number }): number { const k = clamp(this.acc / TICK, 0, 1); const m = this.mv; o.x = this.px + (m.x - this.px) * k + this.ex; o.y = this.py + (m.y - this.py) * k + this.ey; o.z = this.pz + (m.z - this.pz) * k + this.ez; return this.pcr + (m.cr - this.pcr) * k; }
  carPos(o: CarBody): CarBody { const c = this.car!, p = this.pc, k = clamp(this.acc / TICK, 0, 1); Object.assign(o, c); o.x = p.x + (c.x - p.x) * k + this.ex; o.y = p.y + (c.y - p.y) * k + this.ey; o.z = p.z + (c.z - p.z) * k + this.ez; o.yaw = p.yaw + (c.yaw - p.yaw) * k + this.eyaw; o.pitch = p.pitch + (c.pitch - p.pitch) * k; o.roll = p.roll + (c.roll - p.roll) * k; return o; }

  private weapon(i: Input): void { // speglar stepWeapon på servern
    const dt = TICK, me = this.s.me!, k = this.k, g = this.v; this.cool = Math.max(0, this.cool - dt); this.draw = Math.max(0, this.draw - dt); this.spread = Math.max(0, this.spread - dt * (0.055 + this.spread * 3.2)); const can = me.st === 0 && me.stun <= 0 && !me.mod[2] && this.draw <= 0 && !me.act && this.mv.lad <= 0; if (this.swing >= 0) { this.swing += dt / this.swingD; if (this.swing >= 1) this.swing = -1; }
    this.ads = clamp(this.ads + (g && can && i.b & B_AIM && this.rel <= 0 ? dt / g.adsT : -dt / (g?.adsT ?? 0.2)), 0, 1); if (!can || (me.car && me.seat === 0)) return; const fire = (i.b & B_FIRE) !== 0, fresh = fire && !(this.pb & B_FIRE);
    if (g) {
      if (this.rel > 0) { this.rel -= dt; if (g.shell && fresh && this.mag() > 0) this.rel = 0; if (this.rel < 0) this.rel = 0; return; }
      const start = () => { this.rel = this.relD = g.reload; this.relSeq = this.seq + 1; this.onReload(k, g.reload); }; if (i.b & B_RELOAD && !(this.pb & B_RELOAD) && this.mag() < g.mag) { if (this.count(g.ammo) > 0) start(); return; }
      if (!(g.auto ? fire : fresh) || this.cool > 0) return; if (this.mag() <= 0) { if (this.count(g.ammo) > 0) start(); else if (fresh) this.onDry(); this.cool = 0.25; return; }
      this.cool = 60 / g.rpm; this.shots.push(i.s); this.onShot({ k, g, ay: i.ay, ap: i.ap }); this.spread = Math.min(0.09, this.spread + g.kick); return;
    }
    const cat = ITEMS[k]?.cat; if (cat === 'throw') { if (fresh && this.cool <= 0) { this.cool = 0.9; this.onThrow(k); } return; } if (cat === 'med' || k === 'can' || k === 'plan' || k === 'wire' || k === 'rortang' || k === 'scanner' || DEPLOY[k] || k === 'pickset' || k === 'drill' || k === 'radio' || k === 'drone' || k === 'cuffs' || me.car) return;
    const m = MELEE[k] ?? MELEE['']!; if (fire && this.cool <= 0) { this.cool = m.rate; this.swing = 0; this.swingD = m.rate * 0.95; this.swingK = MELEE[k] ? k : ''; this.onSwing(k); }
  }
  rows(): Input[] { return this.pend; }
}
