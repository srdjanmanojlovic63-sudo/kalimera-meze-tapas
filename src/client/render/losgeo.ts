/** Lösa saker i stadens geometri: döljer dem där de står och klipper ut dem som egna föremål när någon kör på dem. */
import * as THREE from 'three';
import type { Prop } from '../../shared/world/types.ts';
import type { Chunk } from './city.ts';

/** Antal hörn i rutans fyra delar: solitt, skyltar, blad och fönster. */
type Antal = [number, number, number, number];
type Geos = (THREE.BufferGeometry | null)[];
const antal = (c: Chunk): Antal => [c.geo.n, c.sig.pos.length / 3, c.fol.pos.length / 3, c.win.pos.length / 3];
/** a = var varje fristående del börjar i rutans hörn, sist var saken slutar. */
interface Plats { G: Geos; p: Prop; a: Antal[]; undan: (Float32Array | null)[] | null }
/** Ett fristående stycke med mitten i origo, vridet som saken. */
export interface LosBit {
  /** Solitt, skyltar, blad och fönster. */ g: Geos;
  /** Mitten i världen. */ x: number; y: number; z: number;
  /** Halva måtten längs sakens egna axlar. */ h: [number, number, number];
  /** Punkter på ytan som kan ta i marken. */ P: Float32Array;
}
/** Staket går av i bitar i stället för att flyga som en enda lång skiva. */
const SNITT: Record<string, number> = { picket: 3, roundpole: 3 };

export class LosGeo {
  private at = new Map<number, Plats>(); private rutor = new Map<Chunk, Geos>(); private ch: Chunk | null = null; private nu: Plats | null = null;

  // ---------- När staden byggs ----------
  borja(ch: Chunk, p: Prop): void { let G = this.rutor.get(ch); if (!G) this.rutor.set(ch, (G = [null, null, null, null])); this.ch = ch; this.nu = { G, p, a: [antal(ch)], undan: null }; }
  /** Modellen säger till när nästa fristående del börjar (nästa cykel, nästa låda). kvar = det som ritats hittills sitter fast i marken. */
  del = (kvar = false): void => { const q = this.nu; if (!q) return; const a = antal(this.ch!); if (kvar) { q.a = [a]; return; } const b = q.a[q.a.length - 1]!; if (a.some((n, i) => n > b[i]!)) q.a.push(a); };
  klar(i: number): void { this.del(); if (this.nu!.a.length > 1) this.at.set(i, this.nu!); this.nu = this.ch = null; }
  /** Rutans färdiga geometrier. Rutan själv släpps, annars skulle all stadens geometri ligga dubbelt i minnet. */
  byggt(ch: Chunk, g: Geos): void { const G = this.rutor.get(ch); if (G) g.forEach((q, i) => (G[i] = q)); this.rutor.delete(ch); }

  // ---------- I spelet ----------
  har(i: number): boolean { return this.at.has(i); }
  dold(i: number): boolean { return !!this.at.get(i)?.undan; }
  /** Döljer saken genom att dra ihop dess hörn till en punkt, eller ställer tillbaka den. Alla detaljnivåer och skuggor delar hörnen och följer med. */
  visa(i: number, on: boolean): void {
    const q = this.at.get(i); if (!q || !q.undan === on) return; const A = q.a[0]!, B = q.a[q.a.length - 1]!, U = q.undan;
    const ut = q.G.map((g, j) => {
      const a = A[j]! * 3, b = B[j]! * 3; if (!g || b <= a) return null; const at = g.getAttribute('position') as THREE.BufferAttribute, v = at.array as Float32Array; let spar: Float32Array | null = null;
      if (on) v.set(U![j]!, a); else { spar = v.slice(a, b); for (let k = a; k < b; k += 3) { v[k] = q.p.x; v[k + 1] = q.p.y - 4; v[k + 2] = q.p.z; } } at.addUpdateRange(a, b - a); at.needsUpdate = true; return spar;
    });
    q.undan = on ? null : ut;
  }
  /** Klipper ut saken ur stadens geometri, uppdelad i sina fristående delar. */
  bitar(i: number): LosBit[] {
    const q = this.at.get(i); if (!q) return []; const ut: LosBit[] = [], n = SNITT[q.p.t] ?? 1;
    for (let d = 0; d + 1 < q.a.length; d++) {
      const g = q.G.map((G, j) => (G ? kopia(G, q.a[d]![j]!, q.a[d + 1]![j]!, q.p, q.undan?.[j] ?? null, q.a[0]![j]!) : null)); if (n < 2 || !g[0]) { const b = bit(g, q.p); if (b) ut.push(b); continue; }
      g[0].computeBoundingBox(); const x0 = g[0].boundingBox!.min.x, l = (g[0].boundingBox!.max.x - x0) / n; for (let k = 0; k < n; k++) { const f = (e: number) => (k + e) * l + x0 + (((q.p.id * 7 + (k + e) * 13) % 5) / 5 - 0.4) * l * 0.22; const s = snitta(g[0], k ? f(0) : -1e9, k < n - 1 ? f(1) : 1e9); const b = s && bit([s, null, null, null], q.p); if (b) ut.push(b); }
    }
    return ut;
  }
}

/** Kopierar hörnen a…b och trianglarna mellan dem till en egen geometri i sakens koordinater. */
function kopia(G: THREE.BufferGeometry, a: number, b: number, p: Prop, undan: Float32Array | null, a0: number): THREE.BufferGeometry | null {
  if (b <= a) return null; const o = new THREE.BufferGeometry(), c = Math.cos(p.r), s = Math.sin(p.r);
  for (const k of Object.keys(G.attributes)) {
    const A = G.getAttribute(k) as THREE.BufferAttribute, w = A.itemSize, v = k === 'position' && undan ? undan.slice((a - a0) * 3, (b - a0) * 3) : (A.array as Float32Array).slice(a * w, b * w);
    if (k === 'position') for (let i = 0; i < v.length; i += 3) { const x = v[i]! - p.x, z = v[i + 2]! - p.z; v[i] = x * c - z * s; v[i + 1]! -= p.y; v[i + 2] = x * s + z * c; } else if (k === 'normal') for (let i = 0; i < v.length; i += w) { const x = v[i]!, z = v[i + 2]!; v[i] = x * c - z * s; v[i + 2] = x * s + z * c; }
    o.setAttribute(k, new THREE.BufferAttribute(v, w, A.normalized));
  }
  /* trianglarna ligger i samma ordning som hörnen: leta upp den första som hör hit */ const I = G.index!.array; let lo = 0, hi = I.length / 3; while (lo < hi) { const m = (lo + hi) >> 1; if (Math.max(I[m * 3]!, I[m * 3 + 1]!, I[m * 3 + 2]!) < a) lo = m + 1; else hi = m; }
  const ix: number[] = []; for (let i = lo * 3; i < I.length && Math.min(I[i]!, I[i + 1]!, I[i + 2]!) < b; i += 3) ix.push(I[i]! - a, I[i + 1]! - a, I[i + 2]! - a); if (!ix.length) return null; o.setIndex(ix); return o;
}

/** Flyttar origo till bitens mitt och letar upp punkterna som bär den. */
function bit(g: Geos, p: Prop): LosBit | null {
  const m = g[0] ?? g.find((q) => q); if (!m) return null; const v = m.getAttribute('position').array as Float32Array, ix = m.index!.array, L = [1e9, 1e9, 1e9], H = [-1e9, -1e9, -1e9], S = [0, 0, 0];
  for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) { const q = v[ix[i]! * 3 + k]!; if (q < L[k]!) L[k] = q; if (q > H[k]!) H[k] = q; S[k]! += q; }
  /* tyngdpunkten: mellan lådans mitt och där det sitter mest material */ const C = [0, 1, 2].map((k) => ((L[k]! + H[k]!) / 2) * 0.6 + (S[k]! / ix.length) * 0.4) as [number, number, number], h = [0, 1, 2].map((k) => Math.max(0.03, (H[k]! - L[k]!) / 2)) as [number, number, number];
  for (const q of g) if (q) { const u = q.getAttribute('position').array as Float32Array; for (let i = 0; i < u.length; i++) u[i]! -= C[i % 3]!; q.computeBoundingSphere(); }
  const c = Math.cos(p.r), s = Math.sin(p.r); return { g, x: p.x + C[0] * c + C[2] * s, y: p.y + C[1], z: p.z - C[0] * s + C[2] * c, h, P: stod(v, ix, Math.max(...h)) };
}
/** Riktningar som kroppen kan landa på. */
const RIKT: number[] = (() => { const o = [0, 1, 0, 0, -1, 0]; for (const e of [-0.95, -0.32, 0.32, 0.95]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13; o.push(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); } return o; })();
/** Hörnen som ligger ytterst åt olika håll. Räcker för att saken ska rulla och lägga sig som den ser ut. */
function stod(v: Float32Array, ix: ArrayLike<number>, r: number): Float32Array {
  const P: number[] = [], nara = (r * 0.09 + 0.012) ** 2, sett = new Set<number>(ix as ArrayLike<number> & Iterable<number>), alla = [...sett];
  for (let d = 0; d < RIKT.length; d += 3) { let b = -1e9, j = 0; const x = RIKT[d]!, y = RIKT[d + 1]!, z = RIKT[d + 2]!; for (const i of alla) { const q = v[i * 3]! * x + v[i * 3 + 1]! * y + v[i * 3 + 2]! * z; if (q > b) { b = q; j = i; } } const X = v[j * 3]!, Y = v[j * 3 + 1]!, Z = v[j * 3 + 2]!; let ny = true; for (let k = 0; k < P.length; k += 3) if ((P[k]! - X) ** 2 + (P[k + 1]! - Y) ** 2 + (P[k + 2]! - Z) ** 2 < nara) { ny = false; break; } if (ny) P.push(X, Y, Z); }
  return new Float32Array(P);
}

/** Den del av geometrin som ligger mellan två plan tvärs över x. Trianglar över gränsen skärs av. */
function snitta(g: THREE.BufferGeometry, x0: number, x1: number): THREE.BufferGeometry | null {
  const N = Object.keys(g.attributes), A = N.map((k) => g.getAttribute(k) as THREE.BufferAttribute), W = A.map((a) => a.itemSize), pi = N.indexOf('position'), po = W.slice(0, pi).reduce((a, b) => a + b, 0), hela = N.map((k) => k === 'aMat'), I = g.index!.array, ut: number[][] = [], ny = new Map<number, number>(), ix: number[] = [];
  const hamta = (i: number): number[] => { const o: number[] = []; A.forEach((a, k) => { for (let j = 0; j < W[k]!; j++) o.push(a.array[i * W[k]! + j]!); }); return o; };
  const mitt = (a: number[], b: number[], t: number): number[] => { const o: number[] = []; let n = 0; for (let k = 0; k < N.length; k++) for (let j = 0; j < W[k]!; j++, n++) o.push(hela[k] ? a[n]! : a[n]! + (b[n]! - a[n]!) * t); return o; };
  const skar = (P: number[][], x: number, k: number): number[][] => { const o: number[][] = []; for (let i = 0; i < P.length; i++) { const a = P[i]!, b = P[(i + 1) % P.length]!, da = (a[po]! - x) * k, db = (b[po]! - x) * k; if (da >= 0) o.push(a); if (da >= 0 !== db >= 0) o.push(mitt(a, b, da / (da - db))); } return o; };
  for (let i = 0; i < I.length; i += 3) {
    const T = [I[i]!, I[i + 1]!, I[i + 2]!], X = T.map((j) => A[pi]!.array[j * 3]!); if (Math.max(...X) <= x0 || Math.min(...X) >= x1) continue;
    if (Math.min(...X) >= x0 && Math.max(...X) <= x1) { for (const j of T) { let n = ny.get(j); if (n === undefined) { ny.set(j, (n = ut.length)); ut.push(hamta(j)); } ix.push(n); } continue; }
    const P = skar(skar(T.map(hamta), x0, 1), x1, -1); if (P.length < 3) continue; const n = ut.length; ut.push(...P); for (let k = 1; k + 1 < P.length; k++) ix.push(n, n + k, n + k + 1);
  }
  if (!ix.length) return null; const o = new THREE.BufferGeometry(); let f = 0; N.forEach((k, j) => { const w = W[j]!, v = new (A[j]!.array.constructor as Float32ArrayConstructor)(ut.length * w); ut.forEach((q, i) => { for (let e = 0; e < w; e++) v[i * w + e] = q[f + e]!; }); f += w; o.setAttribute(k, new THREE.BufferAttribute(v, w, A[j]!.normalized)); }); o.setIndex(ix); return o;
}
