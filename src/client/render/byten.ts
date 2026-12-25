/** Bytena i de fasta husen: kassor, kassaskåp, montrar, guld, sedlar, lådor och beslagshyllor. De ritas för sig, så att de kan tömmas och öppnas på riktigt. */
import * as THREE from 'three';
import type { HeistPoint, MapData, Prop } from '../../shared/world/types.ts';
import { Rng } from '../../shared/rng.ts';
import { SigGeo, WinGeo } from './city.ts';
import { Geo } from './geo.ts';
import { LUCKOR, RAN } from './props_ran.ts';
import type { SignAtlas } from './signs.ts';

const VARA: Record<HeistPoint['k'], string> = { register: 'cashreg', safe: 'safe', display: 'display', vault: 'cashtrolley', goldrack: 'goldrack', crates: 'techcrate', evidence: 'evshelf' };
/** Hur många gånger det går att ta av varje sak (samma som GRABS i econ.ts). */
const TAG: Record<HeistPoint['k'], number> = { register: 1, safe: 1, display: 1, vault: 5, goldrack: 2, crates: 3, evidence: 4 };
/** Så många poäng beslag som får hyllorna i polishuset att se fulla ut. */
const FULLT = 36;
/** Rörliga delar: läge i saken och hur långt de rör sig. */
const DEL: Record<string, { g: (g: Geo) => void; x: number; y: number; z: number; pose: (o: THREE.Object3D, t: number) => void; fart: number }> = {
  safe: { g: LUCKOR.skapdorr, x: -0.303, y: 0.1055, z: 0.328, pose: (o, t) => { o.rotation.y = -1.95 * t; }, fart: 3.4 },
  cashreg: { g: LUCKOR.kassalada, x: 0, y: 0, z: 0.21, pose: (o, t) => { o.position.z = 0.21 + 0.24 * t; }, fart: 9 },
  techcrate: { g: LUCKOR.ladlock, x: 0, y: 0.59, z: -0.36, pose: (o, t) => { o.rotation.x = -1.8 * t; }, fart: 4 },
};
/** Vilka saker i kartan som hör till vilket rån. Där det bara finns en disk ställs en egen kassaapparat på den. */
export function bytenI(m: MapData): Prop[][] {
  const tagna = new Set<number>(); return m.heists.map((h, i) => {
    const t = VARA[h.k], nara = (r: number, dy: number, k: string) => m.props.filter((p) => p.t === k && !tagna.has(p.id) && Math.abs(p.y - h.y) < dy).map((p) => ({ p, d: Math.hypot(p.x - h.x, p.z - h.z) })).filter((q) => q.d < r).sort((a, b) => a.d - b.d).map((q) => q.p);
    let l = nara(h.k === 'evidence' ? 12 : 2.4, 1.7, t); if (h.k !== 'crates' && h.k !== 'evidence') l = l.slice(0, 1); for (const p of l) tagna.add(p.id); if (l.length || h.k !== 'register') return l;
    const d = [...nara(6, 1, 'teller'), ...nara(6, 1, 'barcounter')][0]; if (!d) return l; const c = Math.cos(d.r), s = Math.sin(d.r), dx = h.x - d.x, dz = h.z - d.z, w = d.w ?? 6, bank = d.t === 'teller', n = Math.round(w / 1.5), a = w / n; let lx = dx * c - dz * s; lx = bank ? -w / 2 + (Math.max(0, Math.min(n - 1, Math.floor((lx + w / 2) / a))) + 0.5) * a : lx - 0.32; const lz = bank ? -0.2 : -0.15;
    return [{ id: 990000 + i, t, x: d.x + lx * c + lz * s, y: d.y + (bank ? 1.11 : 1.12), z: d.z - lx * s + lz * c, r: d.r + Math.PI, s: 1, v: 0.5 }];
  });
}
/** Alla saker som Byten ritar själv, så att staden låter bli dem. */
export const egna = (m: MapData): Set<number> => new Set(bytenI(m).flat().map((p) => p.id));

interface Sak { p: Prop; grupp: THREE.Group; niva: THREE.Mesh[]; skylt: THREE.Mesh | null; glas: THREE.Mesh | null; del: THREE.Mesh | null; t: number; vill: number; q: number; cache: Map<number, THREE.BufferGeometry[]> }

export class Byten {
  group = new THREE.Group(); private rader: Sak[][];
  constructor(private m: MapData, private mat: { world: THREE.Material; glass: THREE.Material; depth: THREE.Material; sig: THREE.Material }, private signs: SignAtlas) {
    const delar = new Map<string, THREE.BufferGeometry[]>(); this.rader = bytenI(m).map((l) => l.map((p) => {
      const grupp = new THREE.Group(); grupp.position.set(p.x, p.y, p.z); grupp.rotation.y = p.r; const mesh = (g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, mat.world); o.userData.depth = mat.depth; o.userData.reach = 2; return o; };
      const e: Sak = { p, grupp, niva: [], skylt: null, glas: null, del: null, t: 0, vill: 0, q: -1, cache: new Map() }; const g = this.form(e, 1); e.niva = g.map(mesh); grupp.add(...e.niva); e.q = 1;
      const D = DEL[p.t]; if (D) { let dg = delar.get(p.t); if (!dg) { const q = new Geo(); D.g(q); delar.set(p.t, (dg = [q.build()])); } e.del = mesh(dg[0]!); e.del.position.set(D.x, D.y, D.z); D.pose(e.del, 0); grupp.add(e.del); }
      if (p.t === 'display') { e.glas = new THREE.Mesh(this.ruta(), mat.glass); e.glas.renderOrder = 10; grupp.add(e.glas); }
      this.group.add(grupp); return e;
    }));
  }
  private rutor: THREE.BufferGeometry | null = null;
  /** Glaset runt en monter: fyra sidor och ett lock. */
  private ruta(): THREE.BufferGeometry {
    if (this.rutor) return this.rutor; const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], f = (a: number[], b: number[], c: number[], d: number[], n: number[]) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) N.push(...n); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, x = 0.944, z = 0.354, y0 = 0.787, y1 = 1.128;
    f([-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z], [0, 0, 1]); f([x, y0, -z], [-x, y0, -z], [-x, y1, -z], [x, y1, -z], [0, 0, -1]); f([x, y0, z], [x, y0, -z], [x, y1, -z], [x, y1, z], [1, 0, 0]); f([-x, y0, -z], [-x, y0, z], [-x, y1, z], [-x, y1, -z], [-1, 0, 0]); f([-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z], [0, 1, 0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return (this.rutor = g);
  }
  /** Sakens modell när andelen q är kvar: nära och lite längre bort. */
  private form(e: Sak, q: number): THREE.BufferGeometry[] {
    const k = Math.round(q * 100); let l = e.cache.get(k); if (l) return l; const g = new Geo(), sig = new SigGeo(), p = { ...e.p, kvar: q }; g.lod = true; g.mask = 3; RAN[p.t]!(g, p, { sig, win: new WinGeo(), signs: this.signs, r: new Rng(Math.floor(p.v * 1e6) + p.id) }); g.groundAO(0, 0.45, 0.42); const [a, b] = g.levels(); l = [a, b]; e.cache.set(k, l);
    if (sig.pos.length && !e.skylt) { e.skylt = new THREE.Mesh(sig.build(), this.mat.sig); e.skylt.renderOrder = 20; e.grupp.add(e.skylt); } return l;
  }
  /** Läget för rån i: st 1 = tömt, amt = antal gånger någon har tagit, n = beslag i hyllorna. */
  set(i: number, st: number, amt: number, n = 0, genast = false): void {
    const l = this.rader[i], h = this.m.heists[i]; if (!l || !h) return; const f = h.k === 'evidence' ? 1 - Math.min(1, n / FULLT) : st ? 1 : amt / TAG[h.k];
    l.forEach((e, k) => { const hyll = h.k === 'evidence', q = Math.max(0, Math.min(1, hyll ? (1 - f) * l.length - k : 1 - (f * l.length - k))), s = Math.round(q * 12) / 12; if (s !== e.q) { this.form(e, s).forEach((g, j) => { e.niva[j]!.geometry = g; }); e.q = s; } if (e.glas) e.glas.visible = s > 0.5; e.vill = s < 0.99 ? 1 : 0; if (genast && e.t !== e.vill) { e.t = e.vill; if (e.del) DEL[e.p.t]!.pose(e.del, e.t); } });
  }
  update(dt: number, cam: THREE.Vector3, langt: number): void {
    for (const l of this.rader) for (const e of l) { const d = Math.hypot(cam.x - e.p.x, cam.z - e.p.z), nara = d < langt * 0.2; e.grupp.visible = d < langt; e.niva[0]!.visible = nara; e.niva[1]!.visible = !nara; if (e.skylt) e.skylt.visible = d < langt * 0.5; if (e.del && e.t !== e.vill) { const D = DEL[e.p.t]!; e.t += (e.vill - e.t) * (1 - Math.exp(-D.fart * dt)); if (Math.abs(e.t - e.vill) < 0.004) e.t = e.vill; D.pose(e.del, e.t); } }
  }
  /** Allt på plats igen (ny match). */
  ny(): void { this.m.heists.forEach((_, i) => this.set(i, 0, 0, 0, true)); }
}
