/** Gjuter en av spelets figurer till staty: samma kropp, kläder och hållning som spelarna har, men i brons med ärg. */
import * as THREE from 'three';
import { DEFAULT_LOOK, type Look } from '../../shared/data/look.ts';
import { CG } from '../char/cg.ts';
import { Tailor } from '../char/cloth.ts';
import { Figure } from '../char/figure.ts';
import { Gear, hatRim } from '../char/gear.ts';
import { Hair } from '../char/hair.ts';
import { pose0, Rig, type Pose } from '../char/rig.ts';
import { mixc, type Geo } from '../render/geo.ts';

const steg = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ärgad brons: ljusare grönt där regnet kommer åt, mörkt i vecken, rinningar längs sidorna och blanknött där folk tar på den. */
export function arg(x: number, y: number, z: number, ny: number, ao: number, blank = 0): number {
  const n = Math.sin(x * 9.1 + z * 4.3) * Math.sin(y * 6.7 + z * 7.9) * 0.5 + Math.sin(x * 23 + y * 17 + z * 19) * 0.22, rin = steg(0.35, 0.95, Math.sin(Math.atan2(x, z) * 17 + Math.sin(y * 4.1) * 0.7)) * (1 - Math.abs(ny)) * 0.34;
  let c = mixc(0x2e413c, 0x76a292, steg(-0.55, 0.95, ny * 0.85 + n * 0.5) * 0.85 + rin); c = mixc(c, 0x5f4a34, steg(0.1, 0.55, -n) * 0.4 * (1 - rin)); return mixc(mixc(0x17221f, c, 0.55 + 0.45 * ao), 0xa8804c, blank);
}
/** Ställer figuren i g och ger tillbaka benens matriser så att saker kan fästas i händerna. */
export function gjut(g: Geo, look: Partial<Look>, pose: Partial<Pose>, o: { sek?: number; q?: number; mossa?: number; blank?: (x: number, y: number, z: number) => number } = {}): THREE.Matrix4[] {
  const L = { ...DEFAULT_LOOK, neck: 0, wrist: 0, tat: [], ...look }, q = o.q ?? 0.55, F = new Figure(L, { q }), K = F.bygge!, R = new Rig(F.b), P = { ...pose0(), dt: 1 / 60, ...pose }; for (let i = 0; i < (o.sek ?? 1.2) * 60; i++) R.update(P); R.write(F.bones);
  const h = new CG(), T = new Tailor(h, F.b, q), W = new Gear(h, F.b, K.H, K.at, q, T), H = new Hair(h, K.H, q, o.mossa ? 1 : 0, hatRim(o.mossa ?? 0, true)); H.build(); H.beard(); if (o.mossa) W.policeHat(o.mossa);
  const S = F.bones.map((b, i) => b.matrixWorld.clone().multiply(F.skel.boneInverses[i]!).elements), bones = F.bones.map((b) => b.matrixWorld.clone());
  for (const a of [F.main, h.build()]) {
    const A = (k: string) => a.getAttribute(k).array, p = A('position'), nr = A('normal'), si = A('skinIndex'), sw = A('skinWeight'), uv = A('aUv'), col = A('aCol'), mt = A('aMat'), N = p.length / 3, id = new Int32Array(N).fill(-1), bak = new Int32Array(N).fill(-1), Y = new Float32Array(N);
    const put = (i: number, m: Int32Array, s: number): number => {
      if (m[i]! >= 0) return m[i]!; const x = p[i * 3]!, y = p[i * 3 + 1]!, z = p[i * 3 + 2]!, u = nr[i * 4]!, v = nr[i * 4 + 1]!, w = nr[i * 4 + 2]!; let X = 0, Yy = 0, Z = 0, a0 = 0, a1 = 0, a2 = 0, tot = 0;
      for (let k = 0; k < 4; k++) { const f = sw[i * 4 + k]!; if (!f) continue; const e = S[si[i * 4 + k]!]!; tot += f; X += f * (e[0]! * x + e[4]! * y + e[8]! * z + e[12]!); Yy += f * (e[1]! * x + e[5]! * y + e[9]! * z + e[13]!); Z += f * (e[2]! * x + e[6]! * y + e[10]! * z + e[14]!); a0 += f * (e[0]! * u + e[4]! * v + e[8]! * w); a1 += f * (e[1]! * u + e[5]! * v + e[9]! * w); a2 += f * (e[2]! * u + e[6]! * v + e[10]! * w); }
      X /= tot; Yy /= tot; Z /= tot; const l = (Math.hypot(a0, a1, a2) || 1) * s; a0 /= l; a1 /= l; a2 /= l; Y[i] = Yy; const b = o.blank?.(X, Yy, Z) ?? 0; g.m({ c: s < 0 ? 0x1c2c2a : arg(X, Yy, Z, a1, col[i * 4 + 3]! / 255, b), l: 'metal', r: 0.5 - 0.2 * b }); return (m[i] = g.vert(X + a0 * (s < 0 ? 0.004 : 0), Yy, Z + a2 * (s < 0 ? 0.004 : 0), a0, a1, a2, uv[i * 4]!, uv[i * 4 + 1]!));
    };
    const tri = (ix: ArrayLike<number>, bits: number) => g.only(bits, () => { for (let i = 0; i < ix.length; i += 3) { const [q0, q1, q2] = [ix[i]!, ix[i + 1]!, ix[i + 2]!], fl = mt[q0 * 4 + 3]!; if (fl & 64) continue; g.tri(put(q0, id, 1), put(q1, id, 1), put(q2, id, 1)); /* rocken syns inifrån när man står nedanför */ if (fl & 8 && Y[q0]! < 1.0 && Y[q0]! > 0.36) g.tri(put(q0, bak, -1), put(q2, bak, -1), put(q1, bak, -1)); } });
    tri(a.index!.array, 1); tri((a.userData.far as THREE.BufferGeometry).index!.array, 6); a.dispose();
  }
  F.dispose(); return bones;
}
