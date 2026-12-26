/** Många likadana modeller i ett enda anrop till grafikkortet. Var sak har ett id, och kan byta modell (en vägg förstärks, en planta växer) utan att de andra märker det. */
import * as THREE from 'three';
import { CAST } from './shadow.ts';

/** Egna mellanled: den som anropar får lämna in en matris och en färg som den använder om och om igen, och de får inte skrivas över här inne. */
const FM = new THREE.Matrix4(), FC = new THREE.Color(), VIT = new THREE.Color(1, 1, 1);

interface Pool { mesh: THREE.InstancedMesh; ids: string[]; dirty: boolean; lv?: THREE.BufferGeometry[]; n: number; /** egna, enklare modeller som bara kastar skugga */ sh?: THREE.InstancedMesh[] }
const tri = (g: THREE.BufferGeometry): number => (g.index?.count ?? 0) / 3;
/** Håller en InstancedMesh per modell och flyttar in/ut enskilda exemplar. */
export class Instancer {
  group = new THREE.Group(); private pools = new Map<string, Pool>(); private at = new Map<string, { key: string; i: number }>(); private kvar = 1e9; private vantar = new Map<string, { key: string; geo: () => THREE.BufferGeometry; m: THREE.Material; mx: THREE.Matrix4; c?: THREE.Color }>();
  constructor(private depth: THREE.Material | null) { this.group.matrixAutoUpdate = false; }
  private mk(geo: THREE.BufferGeometry, m: THREE.Material, cap: number, skugga: boolean): THREE.InstancedMesh { const me = new THREE.InstancedMesh(geo, m, cap); me.count = 0; me.matrixAutoUpdate = false; if (m.transparent) me.renderOrder = 10; else if (this.depth && skugga) me.userData.depth = this.depth; me.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); this.group.add(me); return me; }
  /** Skuggorna ritas med enklare modeller: tunga saker med mellannivån nära, allt med grovnivån långt bort. */
  private skuggor(lv: THREE.BufferGeometry[]): THREE.InstancedMesh[] { const L: THREE.InstancedMesh[] = [], a = (g: THREE.BufferGeometry, mask: number) => { if (!tri(g)) return; const s = new THREE.InstancedMesh(g, this.depth!, 0); s.layers.mask = mask; s.matrixAutoUpdate = false; s.visible = false; this.group.add(s); L.push(s); }; if (tri(lv[0]!) > 1200) a(lv[1]!, CAST[0] | CAST[1]); else { a(lv[0]!, CAST[0]); a(lv[1]!, CAST[1]); } a(lv[2]!, CAST[2] | CAST[3]); return L; }
  set(id: string, key: string, geo: () => THREE.BufferGeometry, m: THREE.Material, mx: THREE.Matrix4, c?: THREE.Color): void {
    /* nya modeller byggs högst några millisekunder per bild, resten väntar till nästa */
    let p = this.pools.get(key); if (!p && this.kvar <= 0) { this.vantar.set(id, { key, geo, m, mx: mx.clone(), c: c?.clone() }); return; } this.vantar.delete(id);
    const o = this.at.get(id); if (o && o.key !== key) this.del(id); if (!p) { const t0 = performance.now(), q = geo(); this.kvar -= performance.now() - t0; const lv = q.userData.lv as THREE.BufferGeometry[] | undefined, sh = lv && this.depth && !m.transparent ? this.skuggor(lv) : undefined; p = { mesh: this.mk(q, m, 8, !sh), ids: [], dirty: true, lv, n: 0, sh }; this.pools.set(key, p); } let i = this.at.get(id)?.i ?? -1;
    if (i < 0) { i = p.ids.length; if (i >= p.mesh.instanceMatrix.count) { const n = this.mk(p.mesh.geometry, m, p.mesh.instanceMatrix.count * 2, !p.sh); (n.instanceMatrix.array as Float32Array).set(p.mesh.instanceMatrix.array); (n.instanceColor!.array as Float32Array).set(p.mesh.instanceColor!.array); this.group.remove(p.mesh); p.mesh.dispose(); p.mesh = n; } p.ids.push(id); p.mesh.count = p.ids.length; this.at.set(id, { key, i }); }
    p.mesh.setMatrixAt(i, mx); p.mesh.setColorAt(i, c ?? VIT); p.dirty = true;
  }
  /** En gång per bild: bygg det som väntar. */
  bygg(ms: number): void { this.kvar = ms; for (const [id, v] of this.vantar) if (this.kvar > 0 || this.pools.has(v.key)) this.set(id, v.key, v.geo, v.m, v.mx, v.c); }
  del(id: string): void { this.vantar.delete(id); const o = this.at.get(id); if (!o) return; this.at.delete(id); const p = this.pools.get(o.key)!; const l = p.ids.length - 1; if (o.i !== l) { const q = p.ids[l]!; p.mesh.getMatrixAt(l, FM); p.mesh.setMatrixAt(o.i, FM); p.mesh.getColorAt(l, FC); p.mesh.setColorAt(o.i, FC); p.ids[o.i] = q; this.at.get(q)!.i = o.i; } p.ids.pop(); p.mesh.count = l; p.dirty = true; }
  has(id: string): boolean { return this.at.has(id) || this.vantar.has(id); }
  /** Byter detaljnivå per modell efter närmaste exemplar. k = hur långt bort som räknas som nära (1 = medel). */
  lod(x: number, y: number, z: number, k: number): void { for (const p of this.pools.values()) { const lv = p.lv; if (!lv || !p.ids.length) continue; const a = p.mesh.instanceMatrix.array; let m = 1e9; for (let i = 0; i < p.ids.length; i++) { const dx = a[i * 16 + 12]! - x, dy = a[i * 16 + 13]! - y, dz = a[i * 16 + 14]! - z; m = Math.min(m, dx * dx + dy * dy + dz * dz); } const d = Math.sqrt(m) - (p.n > 0 ? 1.5 : 0), n = d < (p.n > 0 ? 17 : 15) * k ? 0 : d < (p.n > 1 ? 50 : 46) * k ? 1 : 2; if (n !== p.n) { p.n = n; p.mesh.geometry = lv[n]!; } } }
  flush(): void { for (const p of this.pools.values()) if (p.dirty) { p.dirty = false; p.mesh.visible = p.ids.length > 0; if (p.ids.length) { p.mesh.instanceMatrix.needsUpdate = true; p.mesh.instanceColor!.needsUpdate = true; p.mesh.computeBoundingSphere(); } if (p.sh) for (const s of p.sh) { s.instanceMatrix = p.mesh.instanceMatrix; s.count = p.mesh.count; s.visible = p.mesh.visible; s.boundingSphere = p.mesh.boundingSphere; } } }
}
