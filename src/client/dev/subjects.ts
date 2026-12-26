/** Motiv till studion. */
import * as THREE from 'three';
import { DEFAULT_LOOK, randomLook, type Look } from '../../shared/data/look.ts';
import { Body, B } from '../char/body.ts';
import { Head } from '../char/head.ts';
import { CG, C_SKIN } from '../char/cg.ts';
import { Atlas, paintHead } from '../char/ink.ts';
import { charMaterial } from '../char/charmat.ts';
import { makeSkeleton } from '../char/skeleton.ts';
import { bildtextur, type Part } from '../char/figure.ts';
import { Character } from '../char/character.ts';
import { CarMesh } from '../models/vehicles.ts';
import { ElkMesh, PROP, propGeo, transportGeo } from '../models/loot.ts';
import { pieceGeo } from '../models/build.ts';
import { depGeo, grenGeo, plantGeo } from '../models/deps.ts';
import { depthMaterial, foliageMaterial, ghostMaterial, signMaterial, windowMaterial, worldMaterial } from '../render/materials.ts';
import { ask, hatt, keps, plagg, skor, type Plagg } from '../models/plagg.ts';
import { Geo } from '../render/geo.ts';
import { SigGeo, WinGeo } from '../render/city.ts';
import { Leaf, bushGeometry, leafTexture } from '../render/nature.ts';
import { djurGrupp } from '../render/critters.ts';
import { huggStubbe } from '../render/props_skog.ts';
import { blockForm, brytForm, klippForm } from '../render/sten.ts';
import { treeGeometry } from '../render/trad.ts';
import { SignAtlas } from '../render/signs.ts';
import { OUTSIDE } from '../render/props_all.ts';
import { IN } from '../render/props_in.ts';
import { Rng } from '../../shared/rng.ts';
import { PROP_COL } from '../../shared/data/props.ts';
import type { Prop } from '../../shared/world/types.ts';
import type { PieceKind } from '../../shared/data/build.ts';
import { CARS } from '../../shared/data/cars.ts';
import { itemMesh } from '../models/items.ts';
import { Arm } from '../render/robot.ts';
import { plantPos } from '../../shared/sim/uses.ts';
import type { DepInfo } from '../../shared/net/proto.ts';

export interface StudioCtx { r: THREE.WebGLRenderer; scene: THREE.Scene; holder: THREE.Group; wm: THREE.ShaderMaterial; dm: THREE.ShaderMaterial; THREE: typeof THREE }
type Kind = (c: StudioCtx, o: any) => void | Promise<void>;
const lookOf = (o: any): Look => ({ ...DEFAULT_LOOK, ...(o.seed ? randomLook(o.seed, o.plain) : {}), ...(o.look ?? {}) });
export const KINDS: Record<string, Kind> = {
  /** Hela figurer på rad. o.list = [{seed,look,cop,parts,k,pose,sim}] – sim = sekunder att spela fram innan bilden */
  fig(c, o) {
    if (o.delar) KINDS.piece!(c, { list: o.delar });
    const list: any[] = o.list ?? [o]; list.forEach((e, i) => { const t0 = performance.now(); const C = new Character(lookOf(e), { world: c.wm, depth: c.dm }, { cop: e.cop, q: e.q ?? o.q ?? 1 }); const parts: Part[] = e.parts ?? ['crown']; C.gear({ mask: parts.includes('mask'), vest: parts.includes('vest1') ? 1 : parts.includes('vest2') ? 2 : 0, bag: parts.includes('bag') || parts.includes('bagv') }); C.hold(e.k ?? ''); if (e.lv ?? o.lv) C.level(1); const yaw = Math.PI + (e.ry ?? o.ry ?? 0); const P = C.pose; Object.assign(P, o.pose ?? {}, e.pose ?? {}); P.yaw = yaw + (P.yaw === Math.PI ? 0 : P.yaw); const mv = e.mv ?? o.mv; if (mv) { const a = yaw + (e.dir ?? 0); P.vx = -Math.sin(a) * mv; P.vz = -Math.cos(a) * mv; } P.dt = 1 / 60; const n = Math.round((e.sim ?? o.sim ?? 1.2) * 60); const sw0 = P.swing, rl0 = P.reload, th0 = P.thr; for (let q = 0; q < n; q++) { const f = (q + 1) / n; if (sw0 >= 0) P.swing = sw0 * f; if (rl0 >= 0) P.reload = rl0 * f; if (th0 >= 0) P.thr = th0 * f; C.animate(); if (e.shoot && q === n - 3) C.rig.shoot(); } C.group.position.set((i - (list.length - 1) / 2) * (o.gap ?? 0.95), e.y ?? 0, e.z ?? 0); c.holder.add(C.group); { let a = 0, b = 0; C.group.traverse((x) => { const lv = x.userData.lv as THREE.BufferGeometry[] | undefined; if (lv && x.visible) { a += lv[0]!.getIndex()!.count / 3; b += lv[1]!.getIndex()!.count / 3; } }); console.log('figur', e.q ?? o.q ?? 1, C.fig.verts, 'hörn', a, 'nära', b, 'håll', Math.round(performance.now() - t0), 'ms'); } });
  },
  /** Byggdelar. o.list = [{k,g,x,y,z,ry}] */
  piece(c, o) { for (const e of o.list as any[]) { const m = new c.THREE.Mesh(pieceGeo(e.k as PieceKind, e.g, String(e.k).startsWith('roof') ? e.h ?? 0 : 0), c.wm); m.userData.depth = c.dm; m.position.set(e.x ?? 0, e.y ?? 0, e.z ?? 0); m.rotation.y = e.ry ?? 0; if (e.h && !String(e.k).startsWith('roof')) m.scale.y = e.h; c.holder.add(m); } },
  /** Inredning. o.list = [[namn,på,v]] radvis */
  plagg(c, o) { const g = new Geo(); g.lod = true; const L = o.list as [Plagg, number, number?, number?][], gap = o.gap ?? 0.6; L.forEach(([k, a, b, ry], i) => { g.push().t((i - (L.length - 1) / 2) * gap, 1.5, 0).ry(ry ?? 0); plagg(g, k, a, b ?? undefined, i * 0.17); g.pop(); }); if (o.skor) { skor(g, 0xe9e6dc, 0xf6f3ea, -0.5, 0, 0.6, 0.4, 0); skor(g, 0x6b4327, 0x2a2320, 0, 0, 0.6, 0.5, 1); skor(g, 0x1c1a1c, 0x101012, 0.5, 0, 0.6, 0.6, 2); keps(g, 0xc7352d, 0xc7352d, -1, 0, 0.6, 0.5); hatt(g, 0x7a5636, 0x2f2620, 1, 0, 0.6, 0.5); ask(g, 0x5a8f8a, 0xe8b23c, 1.5, 0, 0.6); } const l = g.levels(); console.log('mått plagg', l.map((q) => q.index!.count / 3).join('/')); c.holder.add(new c.THREE.Mesh(l[o.lv ?? 0]!, worldMaterial())); },
  dep(c, o) { const L = o.list as [string, number?, number?][], cols = o.cols ?? 6, sx = o.sx ?? 2.1, sz = o.sz ?? 2.2; const dbl = worldMaterial({ double: true }); L.forEach(([k, on, v], i) => { const col = i % cols, row = Math.floor(i / cols); const g0 = k.startsWith('plant:') ? plantGeo(+k.slice(6), v ?? 0) : k === 'gren' ? grenGeo(v ?? 0) : depGeo(k, on !== 0, v ?? 0), g = (g0.userData.lv as typeof g0[])[o.lv ?? 0]!; console.log('mått', k, (g0.userData.lv as typeof g0[]).map((q) => q.index!.count / 3).join('/')); const m = new c.THREE.Mesh(g, k.startsWith('plant:') || k === 'gren' ? dbl : c.wm); m.userData.depth = c.dm; const y = ['growlamp', 'sprinkler', 'filter', 'lampc', 'disco', 'gren', 'skord'].includes(k) ? 1.1 : ['ac', 'neon', 'cam', 'alarm', 'poster', 'vapen', 'dorrm', 'dorra', 'dorrb', 'dorraxel'].includes(k) ? 0.75 : k.startsWith('vs:') ? 1.4 - Math.floor(i / cols) * 0.45 : 0; m.position.set((col - (cols - 1) / 2) * sx, y, row * sz); m.rotation.y = o.ry ?? 0.35; c.holder.add(m); }); },
  /** Skördearmen hopsatt. o.v = 0 vila, annars plats 1–4 på en odlingslåda i (o.x, o.z), o.tid = så många sekunder den har rört sig */
  arm(c, o) {
    const y = o.y ?? 2.8, d = { id: 1, k: 'skord', x: 0, y, z: 0, yaw: 0, p: 1, v: o.v ? 2 * 4 + o.v : 0 } as DepInfo, pl = { id: 2, k: 'planter', x: o.x ?? 1.3, y: 0, z: o.z ?? 0.6, yaw: 0, p: 0, pl: [0, 1, 2, 3].map(() => ({ g: 'GGYY', gr: 1, w: 1, hp: 1, f: 0 })) } as unknown as DepInfo; const mk = (geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, c.wm); m.userData.depth = c.dm; return m; };
    const A = new Arm(d, mk, { los: () => true } as never), D = new Map([[1, d], [2, pl]]); for (let i = 0; i < (o.tid ?? 3) * 60; i++) A.update(1 / 60, D); const b = mk(depGeo('skord', true)); b.position.set(0, y, 0); c.holder.add(A.g, b); const p = mk(depGeo('planter', true)); p.position.set(pl.x, 0, pl.z); c.holder.add(p); if (o.pl !== 0) for (let i = 0; i < 4; i++) { const q = mk(plantGeo(5, i)); q.material = worldMaterial({ double: true }); const [x, z] = plantPos(pl, i); q.position.set(x, 0.375, z); q.rotation.y = i * 1.7; c.holder.add(q); }
    if (o.tak) { const t = new Geo(); t.m({ c: 0x9a7a58, l: 'grain', r: 0.8 }); t.box(3, 0.1, 3, 0.01, { y }); c.holder.add(new THREE.Mesh(t.build(), c.wm)); }
  },
  /** Färdiga modeller. o.list = [{n,ry,x,y,z,c,r,e,lv,col}], lv = detaljnivå 0–2, col = rekvisita vars kollisionslådor visas genomskinligt */
  model(c, o) {
    const L = o.list as any[], gap = o.gap ?? 3; const gm = ghostMaterial(); gm.uniforms.uTint!.value.set(0.2, 0.9, 1, 1);
    L.forEach((e, i) => { const g = new Geo(); g.lod = true; g.model(e.n, e); const all = g.levels(), m = new THREE.Mesh(all[(e.lv ?? 0) as 0], c.wm); m.userData.depth = c.dm; const G2 = new THREE.Group(); G2.add(m); if (e.col) { const q = new Geo(), sp = PROP_COL[e.col]!, S = typeof sp === 'function' ? sp({ t: e.col, ...e } as Prop) : sp; q.m({ c: 0xffffff }); for (const s of S) if (s[0] === 'b') q.box(s[5] * 2, s[4] - s[3], s[6] * 2, 0, { x: s[1], y: s[3], z: s[2] }); else if (s[0] === 'c') { q.push().t(s[1], s[3], s[2]); q.lathe([[s[5], 0], [s[5], s[4] - s[3]]] as never, 20, {}); q.pop(); } G2.add(new THREE.Mesh(q.build(), gm)); } G2.position.set(e.x ?? (i - (L.length - 1) / 2) * gap, e.y ?? 0, e.z ?? 0); G2.rotation.y = e.ry ?? 0.5; c.holder.add(G2); });
  },
  /** Rekvisita ur stan. o.list = [{t,s,w,d,h,c,txt,ry,sc}], o.cols, o.gap */
  prop(c, o) {
    const L = o.list as any[], cols = o.cols ?? 6, gap = o.gap ?? 3, signs = new SignAtlas(); const S: SigGeo[] = []; const tex = leafTexture(), fm = foliageMaterial(tex), fd = depthMaterial(true); fd.uniforms.uLeaf!.value = tex;
    L.forEach((e, i) => { const g = new Geo(), sig = new SigGeo(), win = new WinGeo(), fol = new Leaf(); g.lod = true; const p = { id: i, t: e.t, x: 0, y: 0, z: 0, r: 0, s: 1, v: 0.37, ...e } as Prop; (OUTSIDE[e.t] ?? IN[e.t])!(g, p, { sig, win, signs, r: new Rng(7 + i), fol }); S.push(sig); const G2 = new THREE.Group(); if (fol.idx.length && (e.lv ?? o.lv ?? 0) < 2) { const m = new THREE.Mesh(fol.build(), fm); m.userData.depth = fd; G2.add(m); console.log('löv', e.t, fol.idx.length / 3); } if (g.n) { const lv = g.levels(), m = new THREE.Mesh(lv[(e.lv ?? o.lv ?? 0) as 0], c.wm); m.userData.depth = c.dm; G2.add(m); const b = lv[0].boundingBox!; console.log('mått', e.t, (['x', 'y', 'z'] as const).map((k) => `${k} ${b.min[k].toFixed(2)}..${b.max[k].toFixed(2)}`).join('  '), lv.map((q) => q.index!.count / 3).join('/'), 'trianglar'); } if (win.pos.length) G2.add(new THREE.Mesh(win.build(), windowMaterial())); G2.position.set(((i % cols) - (Math.min(cols, L.length) - 1) / 2) * gap, e.y ?? 0, -Math.floor(i / cols) * (o.sz ?? gap)); G2.rotation.y = e.ry ?? o.ry ?? 0.5; G2.scale.setScalar(e.sc ?? 1); c.holder.add(G2); });
    const sm = signMaterial(signs.tex); S.forEach((q, i) => { if (q.pos.length) c.holder.children[i]!.add(new THREE.Mesh(q.build(), sm)); });
  },
  /** Träd och sten. o.list = [{k,v,lv,x,z,ry,sc}], k 0 gran, 1 tall, 2 björk, 3 lind, 4 buske, 10 block, 11 sten, 12 malm, 13 klippa, 14 färsk stubbe */
  trad(c, o) { const L = o.list as any[], tex = leafTexture(), fm = foliageMaterial(tex), fd = depthMaterial(true); fd.uniforms.uLeaf!.value = tex; L.forEach((e, i) => { const t0 = performance.now(), lv = e.lv ?? o.lv ?? 0, g = e.k === 14 ? huggStubbe(e.v ?? 0) : e.k === 10 ? blockForm(e.v ?? 0, lv) : e.k === 13 ? klippForm(e.v ?? 0, lv) : e.k > 10 ? brytForm(e.k === 12, e.v ?? 0, lv) : e.k === 4 ? bushGeometry(e.v ?? 0) : treeGeometry(e.k, e.v ?? 0, lv), m = new THREE.InstancedMesh(g, e.k >= 10 ? c.wm : fm, 1); g.computeBoundingBox(); console.log('träd', e.k, e.v ?? 0, 'nivå', e.lv ?? o.lv ?? 0, g.index!.count / 3, 'trianglar', g.boundingBox!.max.toArray().map((q) => q.toFixed(1)).join(' '), Math.round(performance.now() - t0), 'ms'); m.setMatrixAt(0, new THREE.Matrix4().makeRotationY(e.ry ?? 0).scale(new THREE.Vector3().setScalar(e.sc ?? 1)).setPosition(e.x ?? (i - (L.length - 1) / 2) * (o.gap ?? 7), e.y ?? 0, e.z ?? 0)); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.userData.depth = e.k >= 10 ? c.dm : fd; c.holder.add(m); }); },
  /** Älgar på rad. o.list = [{ry, v (m/s), sim (sekunder), x, dead}] */
  djur(c, o) { const L = (o.list ?? [o]) as any[]; L.forEach((e, i) => { const G = djurGrupp(e.k, c.wm, c.dm, e.bete ?? 0, e.steg ?? 0, e.lv ?? 0, e.flyg); G.position.set(e.x ?? (i - (L.length - 1) / 2) * (o.gap ?? 2), e.y ?? 0, e.z ?? 0); G.rotation.y = e.ry ?? 0; c.holder.add(G); }); },
  alg(c, o) { const L = (o.list ?? [o]) as any[]; L.forEach((e, i) => { const m = new ElkMesh(c.wm, c.dm); for (let q = 0; q < (e.sim ?? 1) * 60; q++) m.update(1 / 60, e.v ?? 0, !!e.dead); m.group.position.x = e.x ?? (i - (L.length - 1) / 2) * (o.gap ?? 3.4); m.group.rotation.y = e.ry ?? 0; c.holder.add(m.group); }); },
  /** Flykttransporter. o.k = boat | train | plane */
  trans(c, o) { const g = new THREE.Group(), m = new THREE.Mesh(transportGeo(o.k), c.wm); m.userData.depth = c.dm; g.add(m); if (o.k === 'plane') { const p = new THREE.Mesh(propGeo(), c.wm); p.position.set(...PROP); p.rotation.z = 0.4; m.add(p); } g.rotation.y = o.ry ?? 0; g.position.y = o.y ?? 0; c.holder.add(g); console.log('mått', o.k, transportGeo(o.k).index!.count / 3, 'trianglar'); },
  /** Fordon. o.list = [{k,c,ry,v,steer,lights,siren,who}] */
  car(c, o) {
    const list: any[] = o.list ?? [o]; const gx = o.gap ?? 2.6; list.forEach((e, i) => { const t0 = performance.now(); const C = new CarMesh(e.k, e.c ?? 0x8a1f26, i + 3); for (let q = 0; q < 30; q++) C.update(1 / 60, { v: 0, steer: e.steer ?? 0, yr: 0, lights: !!e.lights, brake: !!e.brake, siren: !!e.siren, burn: e.burn, on: true }); C.group.position.set((i - (list.length - 1) / 2) * gx, 0, 0); C.group.rotation.y = e.ry ?? o.ry ?? 0; if (e.lv ?? o.lv) C.level(e.lv ?? o.lv); c.holder.add(C.group); if (e.who) { const D = CARS[e.k]!; D.seats.slice(0, e.who).forEach((s, j) => { const P = new Character(lookOf({ seed: 5 + j }), { world: c.wm, depth: c.dm }, { q: 0.6 }); P.pose.seat = D.two ? 3 + j : j === 0 ? 1 : 2; if (e.k === 'sport') P.pose.recl = 0.26; P.pose.steer = (e.steer ?? 0) * 1.9; P.pose.yaw = 0; P.pose.dt = 1 / 60; for (let q = 0; q < 90; q++) P.animate(); const g = new c.THREE.Group(); g.add(P.group); P.group.position.set(s[0], s[1], s[2]); C.group.add(g); }); } console.log('bil', e.k, Math.round(performance.now() - t0), 'ms'); });
  },
  /** Föremål i rutnät, alla skalade till samma storlek. o.keys, o.cols, o.side */
  items(c, o) {
    const keys: string[] = o.keys, cols = o.cols ?? 6; keys.forEach((k, i) => { const geo = itemMesh(k); const bb = geo.boundingBox!; const s = new THREE.Vector3(), m = new THREE.Vector3(); bb.getSize(s); bb.getCenter(m); const f = 0.40 / Math.max(s.x * 0.8, s.y, s.z * (o.side ? 1 : 0.8)); const me = new THREE.Mesh(geo, c.wm); me.userData.depth = c.dm; me.position.copy(m).negate(); const G2 = new THREE.Group(); G2.add(me); G2.scale.setScalar(f); G2.rotation.set(o.rx ?? 0.35, o.ry ?? -0.6, 0); const H = new THREE.Group(); H.add(G2); H.position.set((i % cols - (cols - 1) / 2) * 0.5, 1.2 + (Math.floor((keys.length - 1) / cols) / 2 - Math.floor(i / cols)) * (o.rh ?? 0.45), 0); c.holder.add(H); });
  },
  head(c, o) {
    const L: Look = { ...DEFAULT_LOOK, ...(o.seed ? randomLook(o.seed) : {}), ...(o.look ?? {}) }; const t0 = performance.now(); const b = new Body(L), H = new Head(b), g = new CG(), at = new Atlas(1024), R = at.alloc(512, 512); H.build(g, R, o.q ?? 1); paintHead(at, R, L, H);
    // Kropp i hudton
    const P: [number, number, number] = [0, 0, 0]; g.m('flat', 0.55, C_SKIN); const col = (A: { c: number }) => { A.c = H.skin; };
    if (o.body !== false) { const nu = 48, nv = 40; g.grid(nu, nv, true, (i, j, q) => { b.torsoPt((j / (nv - 1)) * 2, (i / nu) * Math.PI * 2, 0, q); }, (_i, _j, p, _n, A) => { col(A); b.wTorso(p, A.w); }, { nrm: (p, n) => { b.grad(p, n); } }); for (const s of [1, -1]) { g.grid(24, 40, true, (i, j, q) => { b.armPt(-0.12 + 1.12 * (j / 39), (i / 24) * Math.PI * 2, 0, q); q[0] *= s; }, (_i, j, p, _n, A) => { col(A); b.wArm(s, -0.12 + 1.12 * (j / 39), p, A.w); }, { flip: s < 0, nrm: (p, n) => { b.grad(p, n); } }); g.grid(28, 44, true, (i, j, q) => { b.legPt(b.H[1] + 0.02 - (b.H[1] + 0.02 - 0.09) * (j / 43), (i / 28) * Math.PI * 2, 0, q); q[0] *= s; }, (_i, _j, p, _n, A) => { col(A); b.wLeg(s, p[1], p, A.w); }, { flip: s > 0, nrm: (p, n) => { b.grad(p, n); } }); } }
    console.log('figur', g.n, 'hörn', g.idx.length / 3, 'trianglar', Math.round(performance.now() - t0), 'ms'); const { root, bones, skel } = makeSkeleton(b); const me = new THREE.SkinnedMesh(g.build(), charMaterial(bildtextur(at.cv))); me.add(root); me.bind(skel, new THREE.Matrix4()); me.frustumCulled = false; me.userData.depth = c.dm; if (o.jaw) { bones[B.jaw]!.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), o.jaw); bones[B.jaw]!.updateMatrix(); } if (o.lid) for (const k of [B.lidL, B.lidR]) { bones[k]!.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), o.lid); bones[k]!.updateMatrix(); } me.rotation.y = o.ry ?? 0; c.holder.add(me);
  },
};
