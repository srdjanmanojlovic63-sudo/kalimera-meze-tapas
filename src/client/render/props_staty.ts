/** Stadsparkens landmärke: skepparen som grundade Norrhamn, i brons på en sockel av granit. */
import type { Prop } from '../../shared/world/types.ts';
import { B } from '../char/body.ts';
import { gjut } from '../models/staty.ts';
import { HP, loft, rrect, TAU, vid } from './form.ts';
import type { Geo } from './geo.ts';
import { ring, text, type PropCtx, type PropFn } from './props_out.ts';

const brons = (g: Geo, k = 0) => g.m({ c: [0x45635a, 0x6f9a8a, 0x2e413c, 0xa88350][k], l: 'metal', r: k === 3 ? 0.32 : 0.5 }), granit = (g: Geo, c = 0x8f8a86) => g.m({ c, l: 'marble', r: 0.6 });
/** Fyrkantigt block med profil: [bredd, höjd] nerifrån och upp, två lika rader ger en skarp kant. */
const block = (g: Geo, P: [number, number][], r = 0.03) => { g.push().rx(-HP); loft(g, P.map(([w, y]) => vid(rrect(w, -w / 2, w / 2, r, 2), y)), '1'); g.pop(); };
/** Litet ankare i relief eller fritt, h meter högt. */
const ankare = (g: Geo, h: number, d: number) => { const s = h; g.box(s * 0.09, s * 0.86, d, d * 0.3, { y: s * 0.02 }); g.box(s * 0.5, s * 0.07, d, d * 0.3, { y: s * 0.7 }); g.push().t(0, s * 0.95, 0).rx(HP).tube(ring(s * 0.085, 12), s * 0.024, 6, true).pop(); const P: number[][] = []; for (let i = 0; i <= 10; i++) { const a = -1.15 + (i / 10) * 2.3; P.push([Math.sin(a) * s * 0.36, s * 0.42 - Math.cos(a) * s * 0.38, 0]); } g.tube(P, s * 0.042, 6); for (const e of [-1, 1]) g.push().t(e * s * 0.335, s * 0.27, 0).rz(e * -0.5).extrude([[-s * 0.1, 0], [s * 0.1, 0], [0, s * 0.17]], d, 0.004).pop(); };

export const STATY: Record<string, PropFn> = {
  statue(g: Geo, _p: Prop, c: PropCtx) {
    granit(g, 0x7f7a77); block(g, [[2.6, 0], [2.6, 0], [2.6, 0.17], [2.56, 0.2], [2.12, 0.2], [2.12, 0.2], [2.12, 0.37], [2.08, 0.4], [1.6, 0.4]], 0.05);
    granit(g); block(g, [[1.62, 0.4], [1.62, 0.4], [1.62, 0.52], [1.62, 0.52], [1.54, 0.55], [1.46, 0.62], [1.38, 0.66], [1.3, 0.72], [1.3, 0.72], [1.22, 1.86], [1.22, 1.86], [1.26, 1.88], [1.28, 1.92], [1.36, 1.98], [1.46, 2.03], [1.48, 2.06], [1.48, 2.06], [1.48, 2.16], [1.48, 2.16], [1.4, 2.2], [1.4, 2.2], [0.4, 2.2]], 0.02);
    /* namnskylt framtill, ankare i krans baktill, repstav runt sockeln */
    const sida = (a: number, f: () => void) => { g.push().ry(a).t(0, 1.27, 0.637).rx(-0.035); f(); g.pop(); };
    sida(0, () => { brons(g); g.box(0.94, 0.74, 0.03, 0.012, { c: true }); brons(g, 2); g.box(0.86, 0.66, 0.012, 0, { c: true, z: 0.012 }); brons(g, 3); for (const x of [-0.43, 0.43]) for (const y of [-0.33, 0.33]) g.sphere(0.014, 6, { x, y, z: 0.018 }); text(g, c, 'ERIK NORR', 'graverad', 0.78, 0.17, 0, 0.17, 0.021, 0xe8c88a, 0, true); text(g, c, 'SKEPPARE OCH SMUGGLARE', 'graverad', 0.78, 0.075, 0, 0.03, 0.021, 0xd8bc84, 0, true); text(g, c, 'GRUNDADE NORRHAMN 1641', 'graverad', 0.78, 0.075, 0, -0.07, 0.021, 0xd8bc84, 0, true); text(g, c, '”Hamnen tillhör den som vågar.”', 'graverad', 0.78, 0.075, 0, -0.21, 0.021, 0xa8c4b8, 0, true); });
    sida(Math.PI, () => { brons(g, 1); g.push().t(0, -0.36, 0.02); ankare(g, 0.66, 0.05); g.pop(); g.only(3, () => { for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; if (Math.abs(a - Math.PI / 2) < 0.2) continue; brons(g, i % 2); g.push().t(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.015).rz(a + HP + 0.35 * (i % 2 ? 1 : -1)); g.sphere(0.085, 6, { sx: 1, sy: 0.36, sz: 0.28 }); g.pop(); } }); });
    for (const e of [-1, 1]) sida(e * HP, () => { g.only(3, () => { brons(g); g.push().rx(HP); g.lathe([[0.36, 0], [0.36, 0.03], [0.34, 0.045], [0.3, 0.03], [0.3, 0.03], [0.001, 0.03]], 24); g.pop(); brons(g, 1); /* kompassros */ for (let i = 0; i < 8; i++) { const L = i % 2 ? 0.17 : 0.27, w = i % 2 ? 0.04 : 0.055; g.push().rz((i / 8) * TAU); g.triP([0, L, 0.034], [-w, w, 0.034], [0, 0, 0.066]); g.triP([0, L, 0.034], [0, 0, 0.066], [w, w, 0.034]); g.pop(); } }); });
    /* själva gjutningen */
    g.push().t(0, 2.2, 0); brons(g); g.lathe([[0.68, 0], [0.68, 0.05], [0.66, 0.08], [0.001, 0.08]], 20, { hard: true });
    g.push().t(0, 0.08, 0).sc(1.3); const M = gjut(g, { beard: 5, hair: 3, m: 0.7, sho: 0.7, h: 0.4, jack: 6, top: 6, leg: 3, shoe: 7, skin: 2 }, { emote: 'staty', vz: -1.35, yaw: Math.PI }, { sek: 1.02, mossa: 2, blank: (_x, y, z) => (y < 0.2 && z > 0.1 ? 0.55 : 0) });
    /* kikaren i vänster hand */ { const e = M[B.handL]!.elements, l = Math.hypot(e[0]!, e[1]!, e[2]!); g.push().t(e[12]! - 0.075 * l, e[13]! + 0.01, e[14]! + 0.045 * l).rx(0.24).rz(-0.1); brons(g, 3); g.lathe([[0.019, -0.13], [0.019, -0.13], [0.021, 0.02], [0.021, 0.02], [0.027, 0.025], [0.027, 0.045], [0.024, 0.05], [0.026, 0.19], [0.026, 0.19], [0.034, 0.195], [0.034, 0.23], [0.028, 0.235], [0.001, 0.228]], 14); g.pop(); } g.pop();
    /* ankare och tågvirke bakom honom */ g.push().t(-0.34, 0.06, -0.36).ry(0.5).rx(0.28).rz(0.2); brons(g, 1); ankare(g, 1.02, 0.07); g.pop(); brons(g); g.push().t(0.4, 0.105, -0.3).tube(Array.from({ length: 64 }, (_, i) => { const a = i * 0.42, r = i > 58 ? 0.19 + (i - 58) * 0.03 : 0.175 + Math.sin(i * 1.7) * 0.008; return [Math.sin(a) * r, i > 58 ? 0.19 - (i - 58) * 0.035 : i * 0.0033, Math.cos(a) * r]; }), 0.027, 6).pop(); g.pop();
  },
};
