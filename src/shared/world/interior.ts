/** Hur alla lokaler är möblerade. Ligger för sig, med egna id och egen slump, så att resten av kartan inte påverkas när något flyttas.
 *  Koordinater i husets lokala rum: +z är gatusidan, golvet är y = 0. r = 0 vänder framsidan mot +z, H mot +x, -H mot -x och U mot -z. */
import type { LightDef, MapData, Prop, Shell } from './types.ts';
import { hash2 } from '../rng.ts';

const H = Math.PI / 2, U = Math.PI;
type Item = [t: string, x: number, z: number, r?: number, o?: Partial<Prop>];
type Glow = [x: number, y: number, z: number, c: number, i: number, r: number];
interface Room { items: Item[]; glow?: Glow[] }

const HANDEL: Item[] = [
  ['rug', -0.7, 1.6, 0, { w: 2.7, d: 1.7, txt: 'frans' }], ['stove', 3.95, -0.4, -H, { h: 3.1 }], ['jars', -4.34, -1.3, H, { y: 1.35, w: 2 }], ['sacks', -4.0, 1.35, H], ['applebarrel', -3.3, 0.2], ['lantern', -2.6, 1.2, 0, { y: 2.98 }], ['lantern', 2.2, 1.2, 0, { y: 2.98 }], ['clock', 1.7, -3.33, 0, { y: 2.45, c: 0xb98a3c }], ['painting', 4.33, 2.2, -H, { y: 2.2, w: 0.9, txt: 'tavla3', v: 0.1 }],
];
const ROOMS: Record<string, Room> = {
  polis: {
    items: [
      // Entréhallen
      ['logo', 0, 11.4, 0, { w: 3.6 }], ['crest', 0, 5.1, 0, { y: 3.4, w: 1.36 }], ['pillar', -5.4, 7.6], ['pillar', 5.4, 7.6], ['pillar', -5.4, 12.2], ['pillar', 5.4, 12.2],
      ['gate', 3.2, 8], ['belt', 4.36, 8.05], ['ticket', 2.7, 10.4, 0.2], ['number', -3.6, 9.2, 0, { y: 4.2 }], ['filecab', 2.3, 5.45], ['filecab', -2.35, 5.45], ['screen', -7.6, 5.11, 0, { y: 3.18, w: 2.3, txt: 'lage' }], ['pressbord', -7.6, 6.15, 0], ['notice', -10.4, 5.13, 0, { y: 1.9, w: 1.7 }], ['screen', 7.6, 5.11, 0, { y: 2.55, w: 2.1, txt: 'nyhet' }], ['clock', 3.9, 5.12, 0, { y: 3.1, s: 1.2 }], ['sale', 10.2, 5.13, 0, { y: 2, txt: 'rea', w: 0.62 }],
      ['rug', -9.6, 10.9, 0, { w: 3.2, d: 3, c: 0x23476e }], ['lowtable', -9.4, 11, 0], ['armchair', -11.1, 11, H, { c: 0x3d5878 }], ['armchair', -9.4, 9.2, 0, { c: 0x3d5878 }], ['rug', 10, 10.6, 0, { w: 2.9, d: 3.2, c: 0x23476e }], ['sofa', 11.3, 10.6, -H, { w: 2.4 }], ['lowtable', 9.7, 10.6, H], ['cooler', 11.6, 8.2, -H], ['vending', -11.45, 8, H], ['plantbig', -2.15, 14.35], ['plantbig', 2.15, 14.35], ['dome', -6, 6.2, 0, { y: 4.2 }], ['dome', 6, 6.2, 0, { y: 4.2 }], ['dome', 0, 13.4, 0, { y: 4.2 }],
      // Vapenrummet
      ['vests', -9.3, 4.5, U], ['ammo', -6.5, 4.6, U, { w: 2 }], ['helmets', -6.5, 4.88, U, { y: 2.45, w: 2 }], ['radios', -1.82, 3, -H, { y: 1.45 }], ['target', -1.82, -1.6, -H, { y: 1.75 }], ['target', -1.82, -2.4, -H, { y: 1.75 }], ['lockbench', -6, -2.3, 0, { w: 3.4 }], ['clock', -10.6, -3.88, 0, { y: 2.8 }], ['dome', -2.4, -3.4, 0, { y: 4.2 }], ['vaggtext', -11.84, 1, H, { y: 3.0, w: 4.6, h: 0.62, txt: 'VAPENRUM' }], ['trumma', -4.6, 0.5, H, { y: 4.2, w: 8.8 }],
      // Bevisrummet
      ['binders', -9.4, -4.3, U, { w: 2 }], ['filecab', -7.6, -4.45, U], ['bike', -3.6, -13.2, 0.5], ['techcrate', -9, -10, 0.4], ['screen', -1.82, -12.4, -H, { y: 2.1, w: 1.5, txt: 'kamera' }], ['wrapped', -3, -11, 0.1, { v: 0.2 }], ['dome', -11.4, -4.6, 0, { y: 4.2 }], ['vaggtext', -7, -14.84, 0, { y: 2.95, w: 3.2, h: 0.62, txt: 'BESLAG' }], ['trumma', -4.2, -9.5, H, { y: 4.2, w: 10.8 }],
      // Korridoren
      ['notice', 1.58, -2.6, -H, { y: 1.95, w: 1.7 }], ['whiteboard', -1.58, -4.6, H, { y: 1.95, w: 1.7 }], ['painting', 1.6, 2.9, -H, { y: 2, w: 0.62, txt: 'tavla2', v: 0.9 }], ['exit', 0, -14.84, 0, { y: 2.85 }], ['clock', 1.6, -9.4, -H, { y: 2.9 }], ['dome', 0, -5, 0, { y: 4.2 }],
      // Spaningsrummet
      ['rug', 6, 0.7, 0, { w: 4.8, d: 3, c: 0x3a2f52 }], ['station', 9.3, -2.55, H, { v: 0.9 }], ['binders', 5, 4.66, U, { w: 2.4 }], ['filecab', 7.2, 4.6, U], ['copier', 9.4, 4.55, U], ['whiteboard', 4.2, -3.88, 0, { y: 1.85, w: 1.9 }], ['screen', 8.9, -3.88, 0, { y: 2.55, w: 2.7, txt: 'lage' }], ['notice', 1.82, -2.3, H, { y: 1.85, w: 1.8 }], ['clock', 7.2, 4.88, U, { y: 2.8 }], ['plantbig', 11.45, -3.5], ['dome', 2.2, 4.5, 0, { y: 4.2 }], ['chair', 5.1, -0.4, 0.15], ['chair', 7.2, -0.35, -0.2], ['trumma', 3.1, 0.5, H, { y: 4.2, w: 8.8 }],
      // Cellerna
      ['scratches', 7.2, -4.12, U, { y: 1.75 }], ['scratches', 6.4, -9.52, U, { y: 1.7 }], ['cellbord', 5.4, -8.35, 0.06], ['cellbord', 5.4, -14, -0.05], ['vaggtext', 1.58, -6.6, -H, { y: 3.0, w: 1.7, h: 0.4, txt: 'CELL 1' }], ['vaggtext', 1.58, -12, -H, { y: 3.0, w: 1.7, h: 0.4, txt: 'CELL 2' }], ['gallerfonster', 11.86, -7.2, -H, { y: 2.95, w: 1.2, h: 0.62 }], ['gallerfonster', 11.86, -11.9, -H, { y: 2.95, w: 1.2, h: 0.62 }],
    ],
    glow: [[0, 3.1, 6.4, 0x4a94ff, 0.5, 5]],
  },
  gomstalle: {
    items: [
      // Verkstaden
      ['project', -3, 0.5], ['oil', -3.1, 0.6, 0.3, { w: 1.8 }], ['oil', -1.9, 2.9, 1.2, { w: 1.2 }], ['workbench', -1.5, -4.42, 0, { w: 2.5 }], ['stashbox', 1.4, -4.42], ['toolcab', -6.08, -2.75, H], ['boombox', -6.1, -2.75, H, { y: 1.0 }], ['hoist', -5.6, 1.5, 0], ['worklight', -0.9, -1.5, -0.8], ['fusebox', 0.15, -4.84, 0, { y: 1.7 }], ['pipes', 0.4, -4.84, 0, { y: 3.3, w: 4.6 }], ['spraycans', -0.1, 4.45], ['shelving', 6.05, -1.75, -H, { w: 1.6 }], ['drums', -4.2, -4.18, 0.04], ['garderob', 2.68, -4.57],
      // Vardagsrummet
      ['rug', 5.1, 2.9, 0, { w: 2.6, d: 1.7, txt: 'frans' }], ['lowtable', 5.1, 2.75, 0, { w: 0.9 }], ['neonw', 5, 4.84, U, { y: 2.75, w: 2.5, h: 0.6, txt: 'NATTSKIFT', c: 0xff3f8f, v: 0 }], ['bulbs', 3, 1, 0, { y: 3.95, w: 6.4 }], ['kitchen', 0.72, 4.52, U, { w: 1.5 }], ['retrofridge', 1.86, 4.5, U], ['plantable', 3.7, -0.75], ['stool', 3.1, -1.7], ['stool', 4.4, 0.2, 0, { c: 0x2f6bb0 }], ['punchbag', -0.2, 0.7, 0, { h: 4 }], ['dart', 6.34, -3.4, -H, { y: 1.75 }],
    ],
    glow: [[5, 2.7, 3.9, 0xff3f8f, 0.75, 5.5], [3, 3.4, 0.8, 0xffcf96, 0.4, 6]],
  },
  mack: {
    items: [
      ['screen', -6.84, 1.4, H, { y: 2.75, w: 2.4, txt: 'meny' }], ['roller', -4.55, 2.75, H, { y: 1.03 }], ['magrack', -1.7, -1.28, 0, { w: 1.6 }], ['freezer', -3.9, 3.85, U, { w: 1.8 }], ['baskets', 0.75, 3.95, 0.1], ['cans', 4.2, 3.6, 0.2, { v: 0.1 }], ['sale', 0.4, -1.47, 0, { y: 2.45, w: 0.75 }], ['sale', 1.6, -1.47, 0, { y: 2.45, w: 0.75, txt: 'glass' }], ['clock', 3.1, -1.48, 0, { y: 2.9 }], ['dome', -2.2, 0, 0, { y: 4 }], ['dome', 5.8, 3.8, 0, { y: 4 }], ['applebarrel', -2.55, 0.1],
      ['shelving', -2.6, -4.05, 0, { w: 2.2 }], ['filecab', -0.4, -4], ['notice', -3, -1.72, U, { y: 1.8, w: 1.6 }], ['pipes', -1, -4.34, 0, { y: 3.2, w: 9 }],
    ],
  },
  skrot: {
    items: [
      ['shelving', -4.55, -1.1, H, { w: 2.2 }], ['stove', -4.05, 2.55, 2.2, { h: 3.4 }], ['workbench', 4.4, 1.3, -H, { w: 2.3 }], ['trophy', 0.32, -3.3, 0, { y: 2.45 }], ['neonw', -4.8, 0.9, H, { y: 2.6, w: 2.2, h: 0.5, txt: 'KÖPER ALLT', c: 0xffa83a, v: 0 }], ['oil', 1.6, 1.4, 0, { w: 1.6 }], ['clock', 3.9, -3.34, 0, { y: 2.6 }], ['rug', 0.4, 0.75, 0, { w: 2.4, d: 1.3, c: 0x5a3a2a }], ['jerries', 3.6, 2.9, 0.3],
    ],
    glow: [[-4, 2.4, 1.2, 0xffa83a, 0.5, 4.5]],
  },
  narlivs: {
    items: [
      ['bread', -2, -1.95], ['fruit', 0.8, -1.8, 0, { w: 2.2 }], ['freezer', -3.2, 5.25, U, { w: 1.9 }], ['baskets', -1.35, 5.3, 0.1], ['cans', 2.3, 5.1, 0.15, { v: 0.6 }], ['jars', -5.84, 2.6, H, { y: 1.5, w: 3.2 }], ['sale', -4.2, -2.18, 0, { y: 2.5, w: 0.8 }], ['sale', 4.95, -2.18, 0, { y: 2.3, w: 0.75, txt: 'glass' }], ['clock', 2.2, -2.18, 0, { y: 3 }], ['dome', -1, 0, 0, { y: 3.9 }], ['dome', 5.2, 5.2, 0, { y: 3.9 }], ['magrack', 5.6, 5, -H, { w: 1.3 }],
      ['shelving', 1.2, -5.55, 0, { w: 1.9 }], ['wrapped', -3.1, -5.1, 0, { v: 0.1 }], ['notice', -2.4, -2.42, U, { y: 1.8, w: 1.5 }], ['pipes', 0, -5.84, 0, { y: 3.2, w: 9 }],
    ],
  },
  bank: {
    items: [
      ['rug', 0, 4.3, 0, { w: 2.3, d: 4.6, c: 0x8a2430 }], ['writedesk', -5.7, 4.35], ['writedesk', 5.7, 4.35], ['sofa', -5.9, 6.35, U, { w: 1.5, c: 0x2f5a48 }], ['sofa', 5.9, 6.35, U, { w: 1.5, c: 0x2f5a48 }], ['plantbig', -1.85, 6.3], ['plantbig', 1.85, 6.3], ['bust', -10.35, 3.1, H], ['painting', -10.83, 4.7, H, { y: 2.9, w: 1.7, txt: 'tavla1', v: 0.9 }], ['painting', 10.83, 4.4, -H, { y: 2.9, w: 1.6, txt: 'tavla3', v: 0.9 }], ['painting', -9.2, -1.28, 0, { y: 3.1, w: 1.8, txt: 'tavla1', v: 0.9 }], ['painting', -2.2, -1.28, 0, { y: 3.1, w: 1.15, txt: 'tavla2', v: 0.9 }], ['painting', 4.9, -1.28, 0, { y: 3.1, w: 1.8, txt: 'tavla3', v: 0.9 }], ['clock', 1.6, -1.28, 0, { y: 3.6, s: 1.7, c: 0xc9a24a }], ['dome', -9.8, 0.2, 0, { y: 5.2 }], ['dome', 9.8, 6, 0, { y: 5.2 }],
      ['deposit', -4.3, -6.77, 0, { w: 2.1, h: 2.6 }], ['deposit', -8.5, -6.77, 0, { w: 1.8, h: 2.6 }], ['deposit', -9, -1.58, U, { w: 2.7, h: 2.6 }], ['deposit', -3.4, -1.58, U, { w: 1.8, h: 2.6 }], ['dome', -2.5, -6.45, 0, { y: 3.3 }],
      ['rug', 1.2, -3.9, 0, { w: 3.4, d: 2.2, c: 0x2f5a48 }], ['binders', -1.7, -4.6, H, { w: 2.2, c: 0x5e3826 }], ['filecab', 4, -5.9, -H, { c: 0x6a4630 }], ['painting', 1.2, -6.84, 0, { y: 2.7, w: 1, txt: 'tavla2', v: 0.9 }], ['plantbig', 3.95, -2], ['binders', 4.72, -4.4, H, { w: 2.2, c: 0x5e3826 }], ['filecab', 5.7, -6.52], ['copier', 10.4, -2.4, -H],
    ],
  },
  guld: {
    items: [
      ['vitrine', -4.6, -1.9, 0, { v: 0.2 }], ['vitrine', -3.4, -1.9, 0, { v: 0.7 }], ['vitrine', -2.2, -1.9], ['bust', 4.9, -1.75], ['neonw', 0, -2.17, 0, { y: 2.75, w: 3.4, h: 0.85, txt: 'Guldsmeden', c: 0xffcf6a, v: 0.9 }], ['painting', -5.33, 1.8, H, { y: 2.4, w: 1.5, txt: 'tavla1', v: 0.9 }], ['painting', 5.33, 1.8, -H, { y: 2.4, w: 1.5, txt: 'tavla3', v: 0.9 }], ['armchair', -4.6, 4.85, 2.4, { c: 0x5a2338 }], ['clock', 3.1, -2.18, 0, { y: 3, s: 1.2, c: 0xc9a24a }], ['dome', 5, 5.2, 0, { y: 3.9 }], ['dome', -5, -1.8, 0, { y: 3.9 }],
      ['binders', 1.3, -5.35, 0, { w: 1.7 }], ['filecab', -2.6, -5.25], ['notice', -2.4, -2.42, U, { y: 1.8, w: 1.4 }],
    ],
    glow: [[0, 2.7, -1.5, 0xffcf6a, 0.45, 4.5]],
  },
  klubb: {
    items: [
      ['truss', -2.6, 1.2, 0, { y: 5, w: 7, d: 6, h: 0.75 }], ['hightable', 2.7, 6.2, 0, { v: 0.9 }], ['hightable', 2.5, -1.6, 0, { v: 0.1 }], ['hightable', 2.8, 2.2, 0, { v: 0.7 }], ['clubposter', -3, 9.84, U, { y: 2 }], ['clubposter', -4.6, 9.84, U, { y: 2 }], ['clubposter', 3, 9.84, U, { y: 2 }], ['clubposter', 4.6, 9.84, U, { y: 2 }], ['neonw', -7.84, 1.4, H, { y: 2.55, w: 3.8, h: 0.85, txt: 'Vi ses i natten', c: 0x3fe0ff, v: 0.9 }],
      ['rug', -5.9, 8.2, 0, { w: 2.8, d: 2.8, c: 0x3a1a4a }], ['sofa', -7.35, 8.2, H, { w: 2.5, c: 0x7a1f5a }], ['lowtable', -5.7, 8.2, H, { w: 1.2 }], ['armchair', -4.4, 8.2, -H, { c: 0x5a1f7a }], ['dome', 7.4, 9.4, 0, { y: 5 }], ['dome', -7.4, -4.4, 0, { y: 5 }],
      ['neonw', -5.4, -4.84, 0, { y: 2.85, w: 1.3, h: 0.62, txt: 'BILJARD', c: 0x5bff8f, v: 0 }], ['dart', -4.9, -9.83, 0, { y: 1.75 }], ['clubposter', -7.83, -7.4, H, { y: 2 }], ['clubposter', -6.6, -9.83, 0, { y: 2 }], ['stool', -2.5, -9.3], ['stool', -2.4, -5.7],
      ['rug', 3.2, -7.2, 0, { w: 3.6, d: 2.4, txt: 'frans' }], ['filecab', 1.5, -9.5], ['screen', -1.48, -7, H, { y: 2.1, w: 1.8, txt: 'kamera' }], ['shelving', 7.5, -9, -H, { w: 1.7 }], ['clubposter', 1.6, -5.12, U, { y: 2 }],
    ],
  },
  lager: {
    items: [
      ['wrapped', -15.1, 4.4, 0.05, { v: 0.7 }], ['wrapped', -15.1, 5.9, -0.04, { v: 0.2 }], ['wrapped', 15.2, -2.9, 0.03, { v: 0.8 }], ['wrapped', 15.2, -1.5, -0.05, { v: 0.3 }], ['drums', 15.2, 4.6, 0.05, { v: 0.1 }], ['drums', 15.2, 6.1, 0, { v: 0.8 }], ['wrapped', -7, 10.1, 0, { v: 0.6 }], ['wrapped', -5.6, 10.1, 0.06, { v: 0.1 }], ['drums', 0.1, 10.1, 0.04, { v: 0.5 }], ['wrapped', 7.8, 10.1, 0, { v: 0.3 }], ['jack', 9.6, 6, -0.6], ['jack', -8.6, 6.6, 1.2],
      ['notice', -3.7, 10.83, U, { y: 1.95, w: 1.7 }], ['fusebox', 15.83, -3.7, -H, { y: 1.7 }], ['pipes', -4, -10.83, 0, { y: 6.1, w: 20 }], ['workbench', -9, -10.4, 0, { w: 3 }], ['toolcab', -11.4, -10.5], ['techcrate', -12.3, -8.5, 0.15], ['techcrate', -10.8, -8.3, -0.2], ['shelving', -6, -10.55, 0, { w: 2.2 }], ['shelving', -3.4, -10.55, 0, { w: 2.2 }], ['drums', -0.8, -10.1, 0, { v: 0.3 }], ['worklight', 5.4, 7.6, 2.4], ['clock', 0.1, 10.83, U, { y: 4.2, s: 2.4 }], ['oil', 6, 6.2, 0, { w: 2 }], ['cooler', 7.7, -5.2, -H],
      ['binders', 8.32, -8.4, H, { w: 2.4 }], ['filecab', 10.3, -10.5], ['screen', 15.83, -8.6, -H, { y: 2.1, w: 1.8, txt: 'kamera' }], ['notice', 13.4, -4.62, U, { y: 1.9, w: 1.7 }], ['rug', 13, -7.9, 0, { w: 3.2, d: 2, c: 0x3a4a3a }],
    ],
  },
  'handel-bjorkby': { items: [...HANDEL, ['trophy', -4.32, 2.1, H, { y: 2.2 }]], glow: [[3.4, 0.6, 0.2, 0xff8a3a, 0.5, 4]] },
  'handel-tallmo': { items: [...HANDEL.filter((q) => q[0] !== 'painting'), ['painting', 4.33, 2.2, -H, { y: 2, w: 0.85, txt: 'tavla4', v: 0.1 }], ['trophy', -4.32, 2.1, H, { y: 2.2 }], ['clothes', -1.7, 2.95, U, { w: 1.7 }]], glow: [[3.4, 0.6, 0.2, 0xff8a3a, 0.5, 4]] },
  'handel-ostervik': { items: [...HANDEL, ['rods', -4.34, 2.0, H]], glow: [[3.4, 0.6, 0.2, 0xff8a3a, 0.5, 4]] },
  'handel-strandnas': { items: [...HANDEL, ['rods', -4.34, 2.0, H], ['clothes', -1.7, 2.95, U, { w: 1.7 }]], glow: [[3.4, 0.6, 0.2, 0xff8a3a, 0.5, 4]] },
};

/** Ställer in möblerna i alla lokaler. Körs sist, när kartan i övrigt är klar. */
export function furnish(m: MapData): void {
  let id = 900000; const put = (s: Shell, R: Room) => {
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw), at = (x: number, z: number): [number, number] => [s.x + x * c + z * n, s.z - x * n + z * c];
    for (const [t, lx, lz, r = 0, o = {}] of R.items) { const [x, z] = at(lx, lz); m.props.push({ id: id++, t, r: s.yaw + r, s: 1, v: hash2(id, 77), ...o, x, z, y: s.y + (o.y ?? 0) }); }
    for (const [lx, y, lz, col, i, r] of R.glow ?? []) { const [x, z] = at(lx, lz); m.lights.push({ x, y: s.y + y, z, c: col, i, r, k: 'always' } satisfies LightDef); }
  };
  for (const s of m.shells) { const R = ROOMS[s.key] ?? ROOMS[s.kind]; if (R) put(s, R); }
}
