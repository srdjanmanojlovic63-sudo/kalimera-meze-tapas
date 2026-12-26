/** Byggläget: spökmodeller, val av del, hammare och kabelverktyg. Räknar med exakt samma regler som servern. */
import * as THREE from 'three';
import { DEPLOY, GRADES, PIECES, pieceCost, pieceHp, type PieceKind } from '../../shared/data/build.ts';
import { itemName } from '../../shared/data/items.ts';
import { F_MOVE, F_SHOT } from '../../shared/world/collide.ts';
import { findDepSpot, findPieceSpot, isRoof, type BuildCtx, type Dep, type Piece, type Spot } from '../../shared/sim/building.ts';
import { depGeo } from '../models/deps.ts';
import { pieceGeo } from '../models/build.ts';
import { Geo } from '../render/geo.ts';
import { ghostMaterial } from '../render/materials.ts';
import type { Gfx } from '../render/gfx.ts';
import type { DepInfo, PieceInfo } from '../../shared/net/proto.ts';
import type { Sync } from './sync.ts';
import { PUMP_R, ROR, ROR_MAX, rorNamn, rorTxt, rorVad, versal } from '../../shared/data/ror.ts';
import { pumpKraft, SKORD_R } from '../../shared/sim/ror.ts';
import { plantPos } from '../../shared/sim/uses.ts';
import { R as ROR_R, vagar } from '../render/rorpost.ts';

export interface BuildUi { mode: 'piece' | 'dep' | 'hammer' | 'wire' | 'ror'; title: string; sub: string; bad: string; cost: [string, number, number][]; hp?: number; keys: [string, string][] }
const NO_SPOT = 'Sikta på marken eller på något att bygga vidare på';
/** Hur långt lampan, spridaren och skördearmen når i sidled (m). */
const RACK: Record<string, number> = { growlamp: 4.2, sprinkler: 4.2, skord: SKORD_R };
export class Builder {
  kind: PieceKind = 'fsq'; rot = 0; spot: Spot | null = null; target: { t: 'P' | 'D'; id: number } | null = null; from = 0; mode: BuildUi['mode'] | '' = ''; ui: BuildUi | null = null; private ghost: THREE.Mesh; private mat: THREE.ShaderMaterial; private hi: THREE.Mesh; private hmat: THREE.ShaderMaterial; private line: THREE.Mesh | null = null; private lmat = ghostMaterial(); private ring: THREE.Mesh | null = null; private ringR = 0; private cool = 0; /** knappen måste hållas nere så här länge till innan bygget upprepas */ private hall = 0; private key = ''; private slot = 0; private item = '';
  constructor(private g: Gfx, private s: Sync, private cmd: (c: string, ...a: unknown[]) => void) {
    this.mat = ghostMaterial(); this.hmat = ghostMaterial(); this.ghost = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.hi = new THREE.Mesh(this.ghost.geometry, this.hmat); for (const m of [this.ghost, this.hi]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 30; m.rotation.order = 'YXZ'; g.scene.add(m); g.noReflect.push(m); }
  }
  get material(): THREE.Material { return this.mat; }
  private ctx(): BuildCtx { return { m: this.s.m, col: this.s.col, pieces: this.s.pieces.values() as unknown as Iterable<Piece>, deps: this.s.deps.values() as unknown as Iterable<Dep> }; }
  private ctxL(): BuildCtx { const s = this.s; return { m: s.m, col: s.col, get pieces() { return s.pieces.values() as unknown as Iterable<Piece>; }, get deps() { return s.deps.values() as unknown as Iterable<Dep>; } }; }
  count(k: string): number { let n = 0; for (const q of this.s.inv) if (q && q[0] === k) n += q[1]; return n; }
  cost(c: Record<string, number>): [string, number, number][] { return Object.entries(c).map(([k, n]) => [k, n, this.count(k)]); }

  /** Husdelar vrids ett kvarts varv, saker 45 grader (15 grader med spring nere). */
  rotate(d = 1): void { this.rot = (this.rot + (this.mode === 'piece' ? (Math.PI / 2) * d : d > 0 ? Math.PI / 4 : Math.PI / 12)) % (Math.PI * 2); }
  /** Räknar fram spökmodellen. (ox,oy,oz) = ögat, (dx,dy,dz) = mot det man siktar på. */
  update(dt: number, k: string, slot: number, on: boolean, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): void {
    this.cool = Math.max(0, this.cool - dt); this.hall = Math.max(0, this.hall - dt); this.item = k; this.slot = slot; const mode = !on ? '' : k === 'plan' ? 'piece' : k === 'hammer' ? 'hammer' : k === 'wire' ? 'wire' : k === 'rortang' ? 'ror' : DEPLOY[k] ? 'dep' : ''; if (mode !== this.mode) { this.mode = mode; this.from = 0; this.spot = null; this.target = null; this.key = ''; if (mode === 'dep' || mode === 'piece') this.rot = 0; } this.ghost.visible = this.hi.visible = false; if (this.line) this.line.visible = false; if (this.ring) this.ring.visible = false; this.ui = null; if (!mode) return;
    if (mode === 'piece') {
      const P = PIECES[this.kind], c = pieceCost(this.kind, 0); this.spot = findPieceSpot(this.kind, this.ctxL(), ox, oy, oz, dx, dy, dz, this.rot); const cost = this.cost(c), poor = cost.some(([, n, h]) => h < n), q = this.spot; if (q) this.show('p' + this.kind, () => pieceGeo(this.kind, 0), q, q.ok && !poor, this.kind === 'ramp' ? q.h ?? 1 : 1);
      this.ui = { mode, title: P.n, sub: P.d, bad: poor ? 'För lite trä' : !q ? (P.sock === 'found' ? 'Sikta på marken' : 'Sikta på en grund, vägg eller ett golv') : q.ok ? '' : q.why ?? 'Går inte här', cost, keys: [['fire', 'Bygg'], ['aim', 'Välj del'], ['rotate', 'Rotera']] };
    } else if (mode === 'dep') {
      const f = DEPLOY[k]!; this.spot = findDepSpot(k, this.ctxL(), ox, oy, oz, dx, dy, dz, this.rot); const q = this.spot; if (q) this.show('d' + k, () => depGeo(k === 'skord' ? 'skordikon' : k, true, 0), q, q.ok); const pw = f.pw ? (f.pw > 0 ? `Ger ${f.pw} i effekt` : `Drar ${-f.pw} i effekt`) : '', nar = q && RACK[k] ? this.nar(k, q) : ''; this.ui = { mode, title: f.n, sub: (q?.ok && q.info) || (nar && pw ? `${nar}. ${pw}` : pw) || f.d, bad: !q ? { door: 'Sikta på en dörrkarm', garage: 'Sikta på en garageöppning', win: 'Sikta på en fönstervägg', ceil: 'Sikta på ett tak', wall: 'Sikta på en vägg', ground: 'Sikta på marken', lucka: 'Sikta på hålet i ett bjälklag med stege', karm: 'Sikta på en dörr eller garageport' }[f.at as string] ?? 'Sikta på golvet' : q.ok ? '' : q.why ?? 'Går inte här', cost: [], keys: [['fire', 'Ställ ut'], ['rotate', 'Rotera']] };
    } else { this.pick(ox, oy, oz, dx, dy, dz, mode); }
  }
  private show(key: string, geo: () => THREE.BufferGeometry, q: { x: number; y: number; z: number; yaw: number }, ok: boolean, sy = 1): void { if (key !== this.key) { this.key = key; this.ghost.geometry = geo(); } this.ghost.visible = true; this.ghost.position.set(q.x, q.y, q.z); this.ghost.rotation.set(0, q.yaw, 0); this.ghost.scale.set(1.002, sy, 1.002); (this.mat.uniforms.uTint!.value as THREE.Vector4).set(...(ok ? [0.35, 1.1, 1.5, 1] : [2.2, 0.28, 0.16, 1]) as [number, number, number, number]); }
  /** Vad når saken om man sätter den här? Ringen på golvet visar räckvidden. */
  private nar(k: string, q: Spot): string {
    const s = this.s, r = RACK[k]!; let lador = 0, plantor = 0; for (const d of s.deps.values()) { if (d.k !== 'planter' || d.team !== s.team || q.y - d.y < 0.4 || q.y - d.y > 5) continue; if (Math.hypot(d.x - q.x, d.z - q.z) < r) lador++; for (let i = 0; i < 4; i++) { const [x, z] = plantPos(d, i); if (Math.hypot(x - q.x, z - q.z) <= r) plantor++; } }
    if (!this.ring) { this.ring = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.ring.frustumCulled = false; this.ring.renderOrder = 31; this.g.scene.add(this.ring); this.g.noReflect.push(this.ring); }
    if (r !== this.ringR) { this.ringR = r; const g = new Geo(), n = Math.round(r * 14), p = (a: number, R: number) => [Math.cos(a) * R, 0, Math.sin(a) * R]; g.m({ c: 0xffffff }); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 0.56) / n) * Math.PI * 2; g.quad(p(b, r + 0.022), p(a, r + 0.022), p(a, r - 0.022), p(b, r - 0.022)); } this.ring.geometry.dispose(); this.ring.geometry = g.build(); }
    this.ring.visible = true; this.ring.position.set(q.x, s.col.ground(q.x, q.z, 0.05, q.y - 0.5).y + 0.03, q.z);
    if (k === 'skord') return plantor ? `Når ${plantor} ${plantor === 1 ? 'planta' : 'plantor'}` : 'Når ingen odlingslåda härifrån'; if (!lador) return 'Ingen odlingslåda inom räckhåll'; const n = lador === 1 ? 'en odlingslåda' : `${lador} odlingslådor`; if (k === 'growlamp') return `Lyser på ${n}`; let tank = false; for (const d of s.deps.values()) if (d.k === 'tank' && d.team === s.team && Math.hypot(d.x - q.x, d.z - q.z) < 9) tank = true; return `Vattnar ${n}${tank ? '' : ', men ingen vattentank är nära'}`;
  }
  private mark(id: number, m: THREE.Mesh, c: [number, number, number]): void {
    const p = this.s.pieces.get(id), d = this.s.deps.get(id); if (p) { m.geometry = pieceGeo(p.k as PieceKind, p.g, isRoof(p.k as PieceKind) ? p.h ?? 0 : 0); m.position.set(p.x, p.y, p.z); m.rotation.set(0, p.yaw, 0); m.scale.set(1.006, (p.k === 'ramp' ? p.h ?? 1 : 1) * 1.004, 1.006); } else if (d) { m.geometry = depGeo(d.k, d.on, d.k === 'rig' ? Math.min(4, d.n?.gpu ?? 0) : 0); m.position.set(d.x, d.y, d.z); m.rotation.set(0, d.yaw, 0); m.scale.setScalar(1.03); } else return; m.visible = true; ((m.material as THREE.ShaderMaterial).uniforms.uTint!.value as THREE.Vector4).set(...c, 1); if (m === this.ghost) this.key = 'mark' + id;
  }
  /** Vad pekar hammaren, kabelverktyget eller rörtången på? */
  private pick(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, mode: 'hammer' | 'wire' | 'ror'): void {
    const s = this.s, reach = mode === 'hammer' ? 6 : 8; const h = s.col.raycast(ox, oy, oz, dx, dy, dz, reach, F_MOVE | F_SHOT); const lim = (h ? h.t : reach) + 0.45; let best: DepInfo | null = null, bq = 1e9; for (const d of s.deps.values()) { if (d.team !== s.team || Math.abs(d.x - ox) > 9 || Math.abs(d.z - oz) > 9) continue; const f = DEPLOY[d.k]!; if (mode === 'wire' && !f.el) continue; if (mode === 'ror' && !ROR[d.k]) continue; const y = f.at === 'ceil' ? d.y - f.h / 2 : f.at === 'wall' || f.at === 'karm' ? d.y : d.y + f.h / 2; const t = (d.x - ox) * dx + (y - oy) * dy + (d.z - oz) * dz; if (t < 0.2 || t > lim + 0.3) continue; const m = Math.hypot(ox + dx * t - d.x, (oy + dy * t - y) * (f.h > 1 ? 0.7 : 1), oz + dz * t - d.z), r = Math.max(0.28, Math.max(f.w, f.h) * (mode === 'hammer' ? 0.42 : 0.55)); if (m > r) continue; const q = m / r + t * 0.05; if (q < bq) { bq = q; best = d; } }
    let t: { t: 'P' | 'D'; id: number } | null = best ? { t: 'D', id: best.id } : null; if (!t && mode === 'hammer' && h?.shape) { const p = s.pieces.get(h.shape.own); if (p && p.team === s.team) t = { t: 'P', id: p.id }; else if (s.deps.get(h.shape.own)?.team === s.team) t = { t: 'D', id: h.shape.own }; } this.target = t;
    if (mode === 'ror') { this.rorval(t ? s.deps.get(t.id)! : null, ox + dx * Math.min(lim, 3.5), oy + dy * Math.min(lim, 3.5), oz + dz * Math.min(lim, 3.5)); return; }
    if (mode === 'wire') {
      if (this.from && !s.deps.has(this.from)) this.from = 0; if (t) this.mark(t.id, this.ghost, [0.4, 1.3, 1.6]); const f = this.from ? s.deps.get(this.from) : null; if (f) { this.mark(f.id, this.hi, [1.9, 0.9, 0.2]); this.wire(f, t && t.id !== f.id ? s.deps.get(t.id)! : null, ox + dx * Math.min(lim, 3.5), oy + dy * Math.min(lim, 3.5), oz + dz * Math.min(lim, 3.5)); }
      const d = t ? s.deps.get(t.id)! : null, net = (d ?? f)?.net; const nt = net ? `Nätet ger ${net[0]} och drar ${net[1]} i effekt` : d ? 'Inte inkopplad' : 'Peka på något som går på ström'; this.ui = { mode, title: f && d && d.id !== f.id ? `${DEPLOY[f.k]!.n} till ${DEPLOY[d.k]!.n.toLowerCase()}` : f ? `Kabel från ${DEPLOY[f.k]!.n.toLowerCase()}` : d ? DEPLOY[d.k]!.n : 'Kabelverktyg', sub: nt, bad: net && net[1] > net[0] ? 'För lite ström på nätet' : '', cost: [], keys: f ? [['fire', d && f.cn?.includes(d.id) ? 'Koppla loss' : 'Koppla ihop'], ['aim', 'Avbryt']] : [['fire', 'Börja här'], ['aim', 'Klipp alla kablar']] }; return;
    }
    if (!t) { this.ui = { mode, title: 'Hammare', sub: 'Peka på en egen byggdel', bad: '', cost: [], keys: [['aim', 'Uppgradera och riv'], ['fire', 'Laga']] }; return; } this.mark(t.id, this.hi, [0.35, 1.0, 1.4]);
    if (t.t === 'P') { const p = s.pieces.get(t.id)!; const k = p.k as PieceKind, full = pieceHp(k, p.g); this.ui = { mode, title: `${PIECES[k].n}, ${GRADES[p.g]!.n.toLowerCase()}`, sub: `${Math.round((p.hp / 100) * full)} av ${full} i hållfasthet. Stöd ${Math.round(p.st * 100)} %.`, bad: p.g === 0 ? 'Stomme går sönder av ingenting. Uppgradera den!' : '', cost: [], hp: p.hp, keys: [['aim', 'Uppgradera och riv'], ['fire', 'Laga']] }; }
    else { const d = s.deps.get(t.id)!; const f = DEPLOY[d.k]!; this.ui = { mode, title: f.n, sub: f.d, bad: '', cost: [], hp: d.hp, keys: [['aim', 'Plocka upp'], ['fire', 'Laga']] }; }
  }
  /** Rörtången: d = saken man pekar på. Röret ritas där det kommer att gå. */
  private rorval(d: DepInfo | null, x: number, y: number, z: number): void {
    const s = this.s; if (this.from && !s.deps.has(this.from)) this.from = 0; const f = this.from ? s.deps.get(this.from)! : null, till = f && d && d.id !== f.id ? d : null; const kan = (k: string): string => { const v = ROR[k]!, a = v.in ? `Tar emot ${v.in === '*' && !v.ut ? 'allt som ska till bilen' : rorTxt(v.in)}.` : '', b = v.ut ? `Skickar ${v.ut === '*' ? 'det nästa sak behöver' : rorTxt(v.ut)}.` : ''; return `${a} ${b}`.trim(); };
    if (d) this.mark(d.id, this.ghost, [0.4, 1.3, 1.6]); if (f) this.mark(f.id, this.hi, [1.9, 0.9, 0.2]); let title = 'Rörtång', sub = 'Peka på en maskin eller låda', bad = '', keys: [string, string][] = [['fire', 'Börja här'], ['aim', 'Ta bort rören']]; const n = d ? (d.rr?.length ?? 0) + [...s.deps.values()].filter((o) => o.rr?.includes(d.id)).length : 0; if (!n) keys = [['fire', 'Börja här']];
    if (!f) { if (d) { title = DEPLOY[d.k]!.n; sub = kan(d.k); if (n && !this.pump(d, d)) bad = 'Rören står stilla. Ställ en rörpump med ström i närheten'; } else keys = []; }
    else { keys = [['fire', 'Dra röret hit'], ['aim', 'Avbryt']]; title = `Rör från ${rorNamn(f.k)}`; sub = kan(f.k);
      if (till) {
        const fram = rorVad(f.k, till.k), vad = fram ?? rorVad(till.k, f.k), p = fram ? f : till, q = fram ? till : f; title = `${DEPLOY[p.k]!.n} till ${rorNamn(q.k)}`; const l = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), finns = !!p.rr?.includes(q.id); sub = vad ? `Skickar ${rorTxt(vad)}` : ''; if (finns) keys = [['fire', 'Ta bort röret'], ['aim', 'Avbryt']];
        if (!vad) { keys = [['aim', 'Avbryt']]; title = 'Går inte ihop'; bad = `${versal(rorNamn(f.k))} har inget att skicka till ${rorNamn(till.k)}`; } else if (l > ROR_MAX) bad = `För långt: ${l.toFixed(0)} av högst ${ROR_MAX} meter`; else if (!finns && !this.pump(p, q)) bad = `Ingen rörpump med ström inom ${PUMP_R} meter`; if (vad && !finns) this.visaRor(p, q, l > ROR_MAX); else this.rorK = '';
      } else { this.wire(f, null, x, y, z, 0.03); this.rorK = ''; } }
    this.ui = { mode: 'ror', title, sub, bad, cost: [], keys };
  }
  private pump(a: DepInfo, b: DepInfo): number { return pumpKraft(this.s.deps.values(), a, b); }
  private rorK = '';
  private visaRor(p: DepInfo, q: DepInfo, nej: boolean): void {
    const s = this.s, k = `${p.id}>${q.id}|${nej}|${s.deps.size}|${s.pieces.size}`; if (k !== this.rorK) { this.rorK = k; const par: [number, number][] = []; for (const d of s.deps.values()) for (const r of d.rr ?? []) if (d.id !== q.id || r !== p.id) par.push([d.id, r]); par.sort((a, b) => a[0] - b[0] || a[1] - b[1]); par.push([p.id, q.id]); const v = vagar(s.deps, [...s.pieces.values()], s.col, par).at(-1), g = new Geo(); g.m({ c: nej ? 0xff3a20 : 0xffffff }); if (v) g.tube(v.L, ROR_R, 10); this.linje(g, nej ? [2.2, 0.28, 0.16] : [0.35, 1.3, 1.1]); } this.line!.visible = true;
  }
  private linje(g: Geo, c: [number, number, number] = [1.9, 0.9, 0.2]): void { (this.lmat.uniforms.uTint!.value as THREE.Vector4).set(...c, 1); if (!this.line) { this.line = new THREE.Mesh(new THREE.BufferGeometry(), this.lmat); this.line.frustumCulled = false; this.line.renderOrder = 31; this.g.scene.add(this.line); this.g.noReflect.push(this.line); } this.line.geometry.dispose(); this.line.geometry = g.build(); }
  private wire(a: DepInfo, b: DepInfo | null, x: number, y: number, z: number, r = 0.016): void {
    const end = (d: DepInfo): number[] => { const f = DEPLOY[d.k]!; return [d.x, f.at === 'ceil' ? d.y - 0.05 : f.at === 'wall' || f.at === 'karm' ? d.y : d.y + (r > 0.02 ? f.h : Math.min(0.5, f.h * 0.5)), d.z]; }; const A = end(a), B = b ? end(b) : [x, y, z]; const L = Math.hypot(A[0]! - B[0]!, A[1]! - B[1]!, A[2]! - B[2]!), g = new Geo(); g.m({ c: L > 14 ? 0xff3a20 : 0xffa040, l: 'rubber' }); const pts: number[][] = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([A[0]! + (B[0]! - A[0]!) * t, A[1]! + (B[1]! - A[1]!) * t - Math.sin(t * Math.PI) * Math.min(0.5, L * 0.08), A[2]! + (B[2]! - A[2]!) * t]); } g.tube(pts, r, 6); this.linje(g); this.line!.visible = true;
  }
  /** Vänster musknapp. held = knappen hålls nere. */
  fire(held: boolean): boolean {
    if (!held) this.hall = 0.42; if (!this.mode || this.cool > 0 || (held && this.hall > 0)) return !!this.mode; const q = this.spot;
    if (this.mode === 'piece') { if (q?.ok) { this.cmd('place', this.kind, q.x, q.y, q.z, q.yaw); this.cool = held ? 0.24 : 0.12; } else if (!held) this.cool = 0.15; }
    else if (this.mode === 'dep') { if (held) return true; if (q?.ok) { this.cmd('dep', this.slot, q.x, q.y, q.z, q.yaw); this.cool = 0.25; const f = DEPLOY[this.item]; /* vänd bara den här, inte nästa */ if (f && (f.link || f.at === 'door')) this.rot = 0; } }
    else if (this.mode === 'hammer') { if (this.target) { this.cmd('fix', this.target.id); this.cool = 0.45; } return false; }
    else if (this.mode === 'wire' && !held) { const t = this.target; if (!t) return true; if (!this.from) this.from = t.id; else if (t.id !== this.from) { this.cmd('wire', this.from, t.id); this.from = DEPLOY[this.s.deps.get(t.id)?.k ?? '']?.pw ? t.id : 0; } else this.from = 0; this.cool = 0.12; }
    else if (this.mode === 'ror' && !held) { const t = this.target, a = this.s.deps.get(this.from), b = t ? this.s.deps.get(t.id) : undefined; if (!b) return true; if (!a) this.from = b.id; else { if (a !== b) this.cmd('ror', a.id, b.id); /* från en maskin går det direkt att dra nästa rör */ this.from = a !== b && rorVad(a.k, b.k) && !a.rr?.includes(b.id) && ROR[b.k]!.ut && ROR[b.k]!.ut !== '*' ? b.id : 0; } this.cool = 0.15; }
    return true;
  }
  /** Höger musknapp med kabelvindan eller rörtången. */
  alt(): void { if (this.mode !== 'wire' && this.mode !== 'ror') return; if (this.from) this.from = 0; else if (this.target) { this.cmd(this.mode, this.target.id, 0); } }
  /** Vad kostar nästa steg för delen vi pekar på? */
  grades(): { g: number; n: string; cost: [string, number, number][]; ok: boolean; hp: number }[] { const t = this.target; const p = t?.t === 'P' ? this.s.pieces.get(t.id) : null; if (!p) return []; const k = p.k as PieceKind; return [1, 2, 3, 4].map((g) => { const c = this.cost(pieceCost(k, g)); return { g, n: GRADES[g]!.n, cost: c, ok: g > p.g && c.every(([, n, h]) => h >= n), hp: pieceHp(k, g) }; }); }
  piece(): PieceInfo | null { const t = this.target; return t?.t === 'P' ? this.s.pieces.get(t.id) ?? null : null; }
  dispose(): void { for (const m of [this.ghost, this.hi, this.line]) if (m) { m.removeFromParent(); const i = this.g.noReflect.indexOf(m); if (i >= 0) this.g.noReflect.splice(i, 1); } this.mat.dispose(); this.hmat.dispose(); this.lmat.dispose(); }
}
void itemName; void NO_SPOT;
