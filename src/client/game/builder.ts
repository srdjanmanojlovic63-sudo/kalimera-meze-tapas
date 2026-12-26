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

export interface BuildUi { mode: 'piece' | 'dep' | 'hammer' | 'wire'; title: string; sub: string; bad: string; cost: [string, number, number][]; hp?: number; keys: [string, string][] }
const NO_SPOT = 'Sikta på marken eller på något att bygga vidare på';
export class Builder {
  kind: PieceKind = 'fsq'; rot = 0; spot: Spot | null = null; target: { t: 'P' | 'D'; id: number } | null = null; from = 0; mode: BuildUi['mode'] | '' = ''; ui: BuildUi | null = null; private ghost: THREE.Mesh; private mat: THREE.ShaderMaterial; private hi: THREE.Mesh; private hmat: THREE.ShaderMaterial; private line: THREE.Mesh | null = null; private cool = 0; /** knappen måste hållas nere så här länge till innan bygget upprepas */ private hall = 0; private key = ''; private slot = 0; private item = '';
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
    this.cool = Math.max(0, this.cool - dt); this.hall = Math.max(0, this.hall - dt); this.item = k; this.slot = slot; const mode = !on ? '' : k === 'plan' ? 'piece' : k === 'hammer' ? 'hammer' : k === 'wire' ? 'wire' : DEPLOY[k] ? 'dep' : ''; if (mode !== this.mode) { this.mode = mode; this.from = 0; this.spot = null; this.target = null; this.key = ''; if (mode === 'dep' || mode === 'piece') this.rot = 0; } this.ghost.visible = this.hi.visible = false; if (this.line) this.line.visible = false; this.ui = null; if (!mode) return;
    if (mode === 'piece') {
      const P = PIECES[this.kind], c = pieceCost(this.kind, 0); this.spot = findPieceSpot(this.kind, this.ctxL(), ox, oy, oz, dx, dy, dz, this.rot); const cost = this.cost(c), poor = cost.some(([, n, h]) => h < n), q = this.spot; if (q) this.show('p' + this.kind, () => pieceGeo(this.kind, 0), q, q.ok && !poor, this.kind === 'ramp' ? q.h ?? 1 : 1);
      this.ui = { mode, title: P.n, sub: P.d, bad: poor ? 'För lite trä' : !q ? (P.sock === 'found' ? 'Sikta på marken' : 'Sikta på en grund, vägg eller ett golv') : q.ok ? '' : q.why ?? 'Går inte här', cost, keys: [['fire', 'Bygg'], ['aim', 'Välj del'], ['rotate', 'Rotera']] };
    } else if (mode === 'dep') {
      const f = DEPLOY[k]!; this.spot = findDepSpot(k, this.ctxL(), ox, oy, oz, dx, dy, dz, this.rot); const q = this.spot; if (q) this.show('d' + k, () => depGeo(k, true, 0), q, q.ok); const pw = f.pw ? (f.pw > 0 ? `Ger ${f.pw} i effekt` : `Drar ${-f.pw} i effekt`) : ''; this.ui = { mode, title: f.n, sub: (q?.ok && q.info) || pw || f.d, bad: !q ? { door: 'Sikta på en dörrkarm', garage: 'Sikta på en garageöppning', win: 'Sikta på en fönstervägg', ceil: 'Sikta på ett tak', wall: 'Sikta på en vägg', ground: 'Sikta på marken', lucka: 'Sikta på hålet i ett bjälklag med stege' }[f.at as string] ?? 'Sikta på golvet' : q.ok ? '' : q.why ?? 'Går inte här', cost: [], keys: [['fire', 'Ställ ut'], ['rotate', 'Rotera']] };
    } else { this.pick(ox, oy, oz, dx, dy, dz, mode); }
  }
  private show(key: string, geo: () => THREE.BufferGeometry, q: { x: number; y: number; z: number; yaw: number }, ok: boolean, sy = 1): void { if (key !== this.key) { this.key = key; this.ghost.geometry = geo(); } this.ghost.visible = true; this.ghost.position.set(q.x, q.y, q.z); this.ghost.rotation.set(0, q.yaw, 0); this.ghost.scale.set(1.002, sy, 1.002); (this.mat.uniforms.uTint!.value as THREE.Vector4).set(...(ok ? [0.35, 1.1, 1.5, 1] : [2.2, 0.28, 0.16, 1]) as [number, number, number, number]); }
  private mark(id: number, m: THREE.Mesh, c: [number, number, number]): void {
    const p = this.s.pieces.get(id), d = this.s.deps.get(id); if (p) { m.geometry = pieceGeo(p.k as PieceKind, p.g, isRoof(p.k as PieceKind) ? p.h ?? 0 : 0); m.position.set(p.x, p.y, p.z); m.rotation.set(0, p.yaw, 0); m.scale.set(1.006, (p.k === 'ramp' ? p.h ?? 1 : 1) * 1.004, 1.006); } else if (d) { m.geometry = depGeo(d.k, d.on, d.k === 'rig' ? Math.min(4, d.n?.gpu ?? 0) : 0); m.position.set(d.x, d.y, d.z); m.rotation.set(0, d.yaw, 0); m.scale.setScalar(1.03); } else return; m.visible = true; ((m.material as THREE.ShaderMaterial).uniforms.uTint!.value as THREE.Vector4).set(...c, 1); if (m === this.ghost) this.key = 'mark' + id;
  }
  /** Vad pekar hammaren eller kabelverktyget på? */
  private pick(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, mode: 'hammer' | 'wire'): void {
    const s = this.s, reach = mode === 'wire' ? 8 : 6; const h = s.col.raycast(ox, oy, oz, dx, dy, dz, reach, F_MOVE | F_SHOT); const lim = (h ? h.t : reach) + 0.45; let best: DepInfo | null = null, bq = 1e9; for (const d of s.deps.values()) { if (d.team !== s.team || Math.abs(d.x - ox) > 9 || Math.abs(d.z - oz) > 9) continue; const f = DEPLOY[d.k]!; if (mode === 'wire' && !f.el) continue; const y = f.at === 'ceil' ? d.y - f.h / 2 : f.at === 'wall' ? d.y : d.y + f.h / 2; const t = (d.x - ox) * dx + (y - oy) * dy + (d.z - oz) * dz; if (t < 0.2 || t > lim + 0.3) continue; const m = Math.hypot(ox + dx * t - d.x, (oy + dy * t - y) * (f.h > 1 ? 0.7 : 1), oz + dz * t - d.z), r = Math.max(0.28, Math.max(f.w, f.h) * (mode === 'wire' ? 0.55 : 0.42)); if (m > r) continue; const q = m / r + t * 0.05; if (q < bq) { bq = q; best = d; } }
    let t: { t: 'P' | 'D'; id: number } | null = best ? { t: 'D', id: best.id } : null; if (!t && mode === 'hammer' && h?.shape) { const p = s.pieces.get(h.shape.own); if (p && p.team === s.team) t = { t: 'P', id: p.id }; else if (s.deps.get(h.shape.own)?.team === s.team) t = { t: 'D', id: h.shape.own }; } this.target = t;
    if (mode === 'wire') {
      if (this.from && !s.deps.has(this.from)) this.from = 0; if (t) this.mark(t.id, this.ghost, [0.4, 1.3, 1.6]); const f = this.from ? s.deps.get(this.from) : null; if (f) { this.mark(f.id, this.hi, [1.9, 0.9, 0.2]); this.wire(f, t && t.id !== f.id ? s.deps.get(t.id)! : null, ox + dx * Math.min(lim, 3.5), oy + dy * Math.min(lim, 3.5), oz + dz * Math.min(lim, 3.5)); }
      const d = t ? s.deps.get(t.id)! : null, net = (d ?? f)?.net; const nt = net ? `Nätet ger ${net[0]} och drar ${net[1]} i effekt` : d ? 'Inte inkopplad' : 'Peka på något som går på ström'; this.ui = { mode, title: f && d && d.id !== f.id ? `${DEPLOY[f.k]!.n} till ${DEPLOY[d.k]!.n.toLowerCase()}` : f ? `Kabel från ${DEPLOY[f.k]!.n.toLowerCase()}` : d ? DEPLOY[d.k]!.n : 'Kabelverktyg', sub: nt, bad: net && net[1] > net[0] ? 'För lite ström på nätet' : '', cost: [], keys: f ? [['fire', d && f.cn?.includes(d.id) ? 'Koppla loss' : 'Koppla ihop'], ['aim', 'Avbryt']] : [['fire', 'Börja här'], ['aim', 'Klipp alla kablar']] }; return;
    }
    if (!t) { this.ui = { mode, title: 'Hammare', sub: 'Peka på en egen byggdel', bad: '', cost: [], keys: [['aim', 'Uppgradera och riv'], ['fire', 'Laga']] }; return; } this.mark(t.id, this.hi, [0.35, 1.0, 1.4]);
    if (t.t === 'P') { const p = s.pieces.get(t.id)!; const k = p.k as PieceKind, full = pieceHp(k, p.g); this.ui = { mode, title: `${PIECES[k].n}, ${GRADES[p.g]!.n.toLowerCase()}`, sub: `${Math.round((p.hp / 100) * full)} av ${full} i hållfasthet. Stöd ${Math.round(p.st * 100)} %.`, bad: p.g === 0 ? 'Stomme går sönder av ingenting. Uppgradera den!' : '', cost: [], hp: p.hp, keys: [['aim', 'Uppgradera och riv'], ['fire', 'Laga']] }; }
    else { const d = s.deps.get(t.id)!; const f = DEPLOY[d.k]!; this.ui = { mode, title: f.n, sub: f.d, bad: '', cost: [], hp: d.hp, keys: [['aim', 'Plocka upp'], ['fire', 'Laga']] }; }
  }
  private wire(a: DepInfo, b: DepInfo | null, x: number, y: number, z: number): void {
    const end = (d: DepInfo): number[] => { const f = DEPLOY[d.k]!; return [d.x, f.at === 'ceil' ? d.y - 0.05 : f.at === 'wall' ? d.y : d.y + Math.min(0.5, f.h * 0.5), d.z]; }; const A = end(a), B = b ? end(b) : [x, y, z]; const L = Math.hypot(A[0]! - B[0]!, A[1]! - B[1]!, A[2]! - B[2]!), g = new Geo(); g.m({ c: L > 14 ? 0xff3a20 : 0xffa040, l: 'rubber' }); const pts: number[][] = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([A[0]! + (B[0]! - A[0]!) * t, A[1]! + (B[1]! - A[1]!) * t - Math.sin(t * Math.PI) * Math.min(0.5, L * 0.08), A[2]! + (B[2]! - A[2]!) * t]); } g.tube(pts, 0.016, 5);
    if (!this.line) { this.line = new THREE.Mesh(new THREE.BufferGeometry(), this.hmat); this.line.frustumCulled = false; this.line.renderOrder = 31; this.g.scene.add(this.line); this.g.noReflect.push(this.line); } this.line.geometry.dispose(); this.line.geometry = g.build(); this.line.visible = true;
  }
  /** Vänster musknapp. held = knappen hålls nere. */
  fire(held: boolean): boolean {
    if (!held) this.hall = 0.42; if (!this.mode || this.cool > 0 || (held && this.hall > 0)) return !!this.mode; const q = this.spot;
    if (this.mode === 'piece') { if (q?.ok) { this.cmd('place', this.kind, q.x, q.y, q.z, q.yaw); this.cool = held ? 0.24 : 0.12; } else if (!held) this.cool = 0.15; }
    else if (this.mode === 'dep') { if (held) return true; if (q?.ok) { this.cmd('dep', this.slot, q.x, q.y, q.z, q.yaw); this.cool = 0.25; const f = DEPLOY[this.item]; /* vänd bara den här, inte nästa */ if (f && (f.link || f.at === 'door')) this.rot = 0; } }
    else if (this.mode === 'hammer') { if (this.target) { this.cmd('fix', this.target.id); this.cool = 0.45; } return false; }
    else if (this.mode === 'wire' && !held) { const t = this.target; if (!t) return true; if (!this.from) this.from = t.id; else if (t.id !== this.from) { this.cmd('wire', this.from, t.id); this.from = DEPLOY[this.s.deps.get(t.id)?.k ?? '']?.pw ? t.id : 0; } else this.from = 0; this.cool = 0.12; }
    return true;
  }
  /** Höger musknapp i kabelläget. */
  alt(): void { if (this.mode !== 'wire') return; if (this.from) this.from = 0; else if (this.target) { this.cmd('wire', this.target.id, 0); } }
  /** Vad kostar nästa steg för delen vi pekar på? */
  grades(): { g: number; n: string; cost: [string, number, number][]; ok: boolean; hp: number }[] { const t = this.target; const p = t?.t === 'P' ? this.s.pieces.get(t.id) : null; if (!p) return []; const k = p.k as PieceKind; return [1, 2, 3, 4].map((g) => { const c = this.cost(pieceCost(k, g)); return { g, n: GRADES[g]!.n, cost: c, ok: g > p.g && c.every(([, n, h]) => h >= n), hp: pieceHp(k, g) }; }); }
  piece(): PieceInfo | null { const t = this.target; return t?.t === 'P' ? this.s.pieces.get(t.id) ?? null : null; }
  dispose(): void { for (const m of [this.ghost, this.hi, this.line]) if (m) { m.removeFromParent(); const i = this.g.noReflect.indexOf(m); if (i >= 0) this.g.noReflect.splice(i, 1); } this.mat.dispose(); this.hmat.dispose(); }
}
void itemName; void NO_SPOT;
