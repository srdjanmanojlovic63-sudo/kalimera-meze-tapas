/** Husdelar, plantor och möbler ritas i grupper. När en sak byter modell ska den stå kvar på sin plats, och grannarna på sina. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { PieceInfo } from '../src/shared/net/proto.ts';
import { Instancer } from '../src/client/render/instanser.ts';
import { LampSkugga } from '../src/client/render/lampskugga.ts';
import { Structures } from '../src/client/render/structures.ts';

const M = new THREE.Matrix4(), C = new THREE.Color(), geo = () => new THREE.BoxGeometry(1, 1, 1), mt = new THREE.MeshBasicMaterial();
/** Var ritas varje modell? Läses direkt ur grupperna: [modellens namn finns inte där, så vi samlar alla platser]. */
const platser = (I: Instancer): number[] => { const o: number[] = []; for (const m of I.group.children as THREE.InstancedMesh[]) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); o.push(M.elements[12]!); } return o.sort((a, b) => a - b); };
/** Som spelet gör: samma matris och samma färg återanvänds för varje sak. */
const D = new THREE.Matrix4(), F = new THREE.Color(), stall = (I: Instancer, id: string, key: string, x: number): void => I.set(id, key, geo, mt, D.makeTranslation(x, 0, 0), F.setRGB(x / 10, 0, 0));

describe('grupper av likadana modeller', () => {
  it('en vägg som förstärks står kvar på sin plats', () => {
    const I = new Instancer(null); for (const x of [1, 2, 3, 4]) stall(I, 'P' + x, 'trä', x); stall(I, 'P1', 'tegel', 1); expect(platser(I)).toEqual([1, 2, 3, 4]); stall(I, 'P3', 'tegel', 3); stall(I, 'P2', 'tegel', 2); expect(platser(I)).toEqual([1, 2, 3, 4]);
  });
  it('färgen följer med', () => {
    const I = new Instancer(null); for (const x of [1, 2, 3]) stall(I, 'P' + x, 'a', x); stall(I, 'P1', 'b', 1); for (const m of I.group.children as THREE.InstancedMesh[]) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); m.getColorAt(i, C); expect(C.r).toBeCloseTo(M.elements[12]! / 10, 5); }
  });
  it('hundra saker som byter modell och försvinner i slumpad ordning', () => {
    const I = new Instancer(null), kvar = new Map<number, string>(); let s = 7; const slump = (n: number) => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n; for (let i = 0; i < 100; i++) { kvar.set(i, 'k0'); stall(I, 'D' + i, 'k0', i); }
    for (let n = 0; n < 1500; n++) { const i = slump(100); if (slump(6) === 0) { I.del('D' + i); kvar.delete(i); } else { const k = 'k' + slump(5); kvar.set(i, k); stall(I, 'D' + i, k, i); } } I.flush(); expect(platser(I)).toEqual([...kvar.keys()].sort((a, b) => a - b));
  });
  it('en modell som får vänta på sin tur hamnar också rätt', () => {
    const I = new Instancer(null); for (const x of [1, 2, 3]) stall(I, 'P' + x, 'a', x); I.bygg(0); stall(I, 'P1', 'b', 1); stall(I, 'P2', 'b', 2); expect(platser(I)).toEqual([1, 2, 3]); I.bygg(1e9); expect(platser(I)).toEqual([1, 2, 3]);
  });
  it('hela huset: väggar som förstärks och en planta som växer ritas där de står', () => {
    const S = new Structures({ scene: new THREE.Scene(), glass: mt, lampor: new LampSkugga() } as never, mt, mt, null as never), P = (id: number, x: number, g: number): PieceInfo => ({ id, k: 'wall', x, y: 0, z: 0, yaw: 0, g, hp: 100, st: 1, team: 1 }) as PieceInfo;
    for (const x of [1, 2, 3, 4]) S.piece(P(x, x, 0), x); for (const x of [1, 3, 2]) { S.piece(P(x, x, 1), x); expect(platser(S.inst)).toEqual([1, 2, 3, 4]); }
    const T = new Structures({ scene: new THREE.Scene(), glass: mt, lampor: new LampSkugga() } as never, mt, mt, null as never), pl = (gr: number[]) => T.dep({ id: 9, k: 'planter', x: 0, y: 0, z: 0, yaw: 0, hp: 100, team: 1, on: false, own: 1, p: 0, pl: gr.map((g) => ({ g: 'GGGGGG', gr: g, w: 1, hp: 1, f: 0 })) } as never, 9);
    pl([0.1, 0.1, 0.1, 0.1]); const fore = platser(T.inst); expect(fore.length).toBe(5); for (const g of [[0.9, 0.1, 0.1, 0.1], [0.9, 0.1, 0.9, 0.1], [0.9, 0.9, 0.9, 0.9]]) { pl(g); platser(T.inst).forEach((x, i) => expect(x).toBeCloseTo(fore[i]!, 5)); }
  });
});
