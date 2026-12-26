/** Utseende: alla val i karaktärsskaparen. Ren data så att servern kan kontrollera och skicka vidare. */
import { Rng } from '../rng.ts';
import { clamp } from '../math.ts';

export interface Tat { z: number; d: number; t?: string; c: number }
export interface Look {
  sex: 0 | 1; h: number; w: number; m: number; hip: number; sho: number;
  skin: number; face: number[]; eye: number; hair: number; hc: number; hc2: number; brow: number; beard: number;
  freck: number; age: number; scar: number; lid: number; lip: number; blush: number;
  tat: Tat[]; neck: number; ear: number; ring: number; wrist: number; grill: number; pierce: number; jm: number;
  top: number; topC: number; topP: number; jack: number; jackC: number; leg: number; legC: number; shoe: number; shoeC: number; hat: number; hatC: number; glass: number; glove: number; mask: number;
  uni: number; uhat: number; ublue: number;
  /** vapnens lackering */ lack: number;
}
export const FACE_KEYS = ['Käkbredd', 'Haka', 'Kindben', 'Näslängd', 'Näsbredd', 'Läppar', 'Ögonstorlek', 'Ögonlutning', 'Ögonavstånd', 'Panna', 'Öron', 'Kinder'] as const;

export const SKIN = [0xfddccf, 0xf6cbb9, 0xeebaa3, 0xe2aa8c, 0xd29c7a, 0xbf8a66, 0xa87653, 0x906245, 0x785039, 0x63412f, 0x503427, 0x3f2a20];
export const EYES: [string, number][] = [['Isblå', 0x8fc4e0], ['Blå', 0x4a84b8], ['Grå', 0x8a969c], ['Grön', 0x6a9a5a], ['Hassel', 0x7c6238], ['Brun', 0x6a4426], ['Mörkbrun', 0x3a2418], ['Bärnsten', 0xa0682a], ['Violett', 0x8a6ac0], ['Röd', 0xb02a2a]];
export const HAIR_COL: [string, number][] = [['Svart', 0x1c1a1e], ['Mörkbrun', 0x3a2820], ['Brun', 0x5c3d2a], ['Kastanj', 0x7a4228], ['Rödlätt', 0xb5562a], ['Mörkblond', 0x9a7a50], ['Blond', 0xd8b474], ['Platina', 0xf0e4c8], ['Grå', 0x9a9a9c], ['Vit', 0xe8e8ec], ['Rosa', 0xf06aa8], ['Lila', 0x8a4ac8], ['Blå', 0x3a6ae0], ['Turkos', 0x2ab8b0], ['Grön', 0x4aa84a], ['Röd', 0xd02a34]];
export const HAIR = ['Rakat', 'Snagg', 'Kort', 'Sidbena', 'Bakåtslick', 'Fade med toppar', 'Hockeyfrilla', 'Lugg', 'Page', 'Långt', 'Hästsvans', 'Knut', 'Undercut', 'Mohikan', 'Afro', 'Flätor', 'Lockigt', 'Två knutar'];
export const BROWS = ['Naturliga', 'Tunna', 'Buskiga', 'Raka', 'Slits', 'Inga'];
export const BEARD = ['Slätrakad', 'Skäggstubb', 'Mustasch', 'Bockskägg', 'Kort helskägg', 'Långt helskägg', 'Hästskomustasch', 'Polisonger'];
export const SCAR = ['Inget', 'Genom ögonbrynet', 'Över kinden', 'Läppen', 'Plåster på näsan', 'Blåtira'];
export const LID = ['Inget', 'Eyeliner', 'Sotad', 'Rosa skugga', 'Blå skugga', 'Guld', 'Neongrön'];
export const LIPS: [string, number][] = [['Naturligt', -1], ['Röd', 0xc02438], ['Plommon', 0x7a2a50], ['Rosa', 0xe86a94], ['Svart', 0x1e1a20], ['Korall', 0xf0705a], ['Brun', 0x8a4a3a]];
export const TAT_ZONE = ['Hals vänster', 'Hals höger', 'Panna', 'Under ögat', 'Kind', 'Bröst', 'Mage', 'Rygg', 'Vänster överarm', 'Vänster underarm', 'Höger överarm', 'Höger underarm', 'Händer', 'Vänster lår', 'Höger lår', 'Vader'];
export const TAT = ['Egen text', 'Dalahäst', 'Runor', 'Ankare', 'Svala', 'Ros', 'Dödskalle', 'Tribal', 'Orm', 'Dolk', 'Hjärta MORSAN', 'Älg', 'Tårar', 'Krona', 'Spindelnät', 'Stjärna', 'Korpen', 'Våg', 'Geometriskt', 'Tigerränder', 'Midnattssol', 'Tärningar', 'Varg', 'Vikingaskepp', 'Kompass', 'Kurbits', 'Runorm', 'Björntass', 'Fjällnatt'];
export const TAT_COL: [string, number][] = [['Svart', 0x1f2a30], ['Röd', 0xa8262c], ['Blå', 0x2a5a9a], ['Grön', 0x2f7a4a], ['Vit', 0xf0ece4], ['UV-rosa', 0xff4ab0]];
export const NECK = ['Inget', 'Tunn kedja', 'Tjock kedja', 'Kubansk länk', 'Hänge: hammare', 'Hänge: kors', 'Pärlor', 'Hundbrickor', 'Choker', 'Tre kedjor'];
export const EAR = ['Inget', 'Stift', 'Ring', 'Stora ringar', 'Kors', 'Tunnel', 'Flera stift'];
export const RING = ['Inget', 'En ring', 'Signetring', 'Alla fingrar'];
export const WRIST = ['Inget', 'Klocka', 'Guldklocka', 'Armband', 'Klocka och armband', 'Läderrem'];
export const GRILL = ['Inget', 'Guldtand', 'Grillz'];
export const PIERCE = ['Inget', 'Näsring', 'Septum', 'Ögonbryn', 'Läpp', 'Allt'];
export const METAL: [string, number][] = [['Guld', 0xf0b83a], ['Silver', 0xd8dee4], ['Roséguld', 0xe09a80], ['Svart', 0x2a2c30]];
export const TOP = ['Bar överkropp', 'T-shirt', 'Linne', 'Långärmad', 'Hoodie', 'Skjorta', 'Stickad tröja', 'Hockeytröja', 'Mesh', 'Polo'];
export const TOP_P = ['Enfärgad', 'Ränder', 'Rutigt', 'Tryck: RAZZIA', 'Tryck: älg', 'Tryck: 08', 'Batik', 'Kamouflage', 'Blixt', 'Tvåfärgad', 'Kurbits', 'Norrsken', 'Lågor', 'Hawaii', 'Leopard'];
export const JACK = ['Ingen', 'Bomberjacka', 'Skinnjacka', 'Dunjacka', 'Träningsjacka', 'Jeansjacka', 'Trenchcoat', 'Dunväst', 'Kavaj'];
export const LEG = ['Jeans', 'Mjukisbyxor', 'Cargobyxor', 'Kostymbyxor', 'Shorts', 'Träningsbyxor', 'Kjol', 'Läderbyxor', 'Slitna jeans'];
export const SHOE = ['Sneakers', 'Höga sneakers', 'Kängor', 'Tofflor', 'Lågskor', 'Träskor', 'Gummistövlar', 'Höga stövlar'];
export const HAT = ['Ingen', 'Mössa', 'Keps', 'Bakvänd keps', 'Fiskarhatt', 'Bandana', 'Lusekofta-mössa', 'Hörlurar', 'Flatkeps', 'Cowboyhatt', 'Vikingahjälm', 'Kungakrona', 'Studentmössa', 'Midsommarkrans', 'Hög hatt'];
export const GLASS = ['Inga', 'Solglasögon', 'Pilotglasögon', 'Runda', 'Läsglasögon', 'Snabba brillor', 'Skidglasögon'];
export const GLOVE = ['Inga', 'Läderhandskar', 'Fingerlösa', 'Arbetshandskar'];
export const MASK = ['Svart rånarluva', 'Dödskalle', 'Tomte', 'Älgmask', 'Hockeymask', 'Clown', 'Bandana', 'Gris', 'Räv', 'Troll', 'Robot', 'Uggla'];
/** Lackeringen på vapnen man bär. Själva mönstren finns i client/render/lack.ts, i samma ordning. */
export const LACK = ['Fabriksgrå', 'Faluröd', 'Björknäver', 'Skogskamouflage', 'Snökamouflage', 'Avspärrning', 'Polkagris', 'Kolfiber', 'Sjuttiotal', 'Kurbits', 'Polisrutor', 'Lågor', 'Damaskus', 'Neon', 'Norrsken', 'Guld'];
export const UNI = ['Uniforms­skjorta', 'Taktisk tröja', 'Uniforms­jacka', 'Regnjacka med reflex', 'Civil spanare'];
export const UHAT = ['Ingen', 'Båtmössa', 'Skärmmössa', 'Keps POLIS', 'Taktisk hjälm', 'Mössa', 'Basker', 'Pälsmössa'];
export const COL: [string, number][] = [['Svart', 0x23252b], ['Vit', 0xf2efe8], ['Grå', 0x8c9096], ['Marin', 0x27395a], ['Blå', 0x3a6cc0], ['Ljusblå', 0x8ab8e0], ['Röd', 0xc8323a], ['Vinröd', 0x7a2436], ['Orange', 0xe8762c], ['Gul', 0xf0c23c], ['Grön', 0x3f8a54], ['Oliv', 0x6a7044], ['Turkos', 0x2fa8a8], ['Lila', 0x7a4ab8], ['Rosa', 0xf08ab4], ['Beige', 0xd2ba94], ['Brun', 0x6e4a32], ['Neongrön', 0xa8f03c], ['Neonrosa', 0xff3fa4], ['Denim', 0x4a6890]];

export const DEFAULT_LOOK: Look = { sex: 0, h: 0, w: 0, m: 0, hip: 0, sho: 0, skin: 2, face: FACE_KEYS.map(() => 0), eye: 1, hair: 5, hc: 2, hc2: -1, brow: 0, beard: 1, freck: 0, age: 0, scar: 0, lid: 0, lip: 0, blush: 0, tat: [], neck: 1, ear: 0, ring: 0, wrist: 1, grill: 0, pierce: 0, jm: 0, top: 4, topC: 0, topP: 0, jack: 1, jackC: 11, leg: 0, legC: 19, shoe: 0, shoeC: 1, hat: 0, hatC: 0, glass: 0, glove: 0, mask: 0, uni: 1, uhat: 3, ublue: 0, lack: 0 };

/** Figuren man möter första gången spelet startas. Allt går att göra om i karaktärsskaparen. */
export const START_LOOK: Look = { ...DEFAULT_LOOK, m: 0.3, sho: 0.25, skin: 3, face: [0.25, 0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, -0.3], hair: 3, hc: 1, beard: 4, scar: 1, tat: [{ z: 0, d: 5, c: 0 }, { z: 1, d: 9, c: 0 }], neck: 2, ear: 1, wrist: 2, leg: 8, legC: 0, shoe: 1 };

const LIM: [keyof Look, number][] = [['skin', SKIN.length], ['eye', EYES.length], ['hair', HAIR.length], ['hc', HAIR_COL.length], ['brow', BROWS.length], ['beard', BEARD.length], ['scar', SCAR.length], ['lid', LID.length], ['lip', LIPS.length], ['neck', NECK.length], ['ear', EAR.length], ['ring', RING.length], ['wrist', WRIST.length], ['grill', GRILL.length], ['pierce', PIERCE.length], ['jm', METAL.length], ['top', TOP.length], ['topC', COL.length], ['topP', TOP_P.length], ['jack', JACK.length], ['jackC', COL.length], ['leg', LEG.length], ['legC', COL.length], ['shoe', SHOE.length], ['shoeC', COL.length], ['hat', HAT.length], ['hatC', COL.length], ['glass', GLASS.length], ['glove', GLOVE.length], ['mask', MASK.length], ['uni', UNI.length], ['uhat', UHAT.length], ['ublue', 3], ['lack', LACK.length]];
const SL: (keyof Look)[] = ['h', 'w', 'm', 'hip', 'sho'], U: (keyof Look)[] = ['freck', 'age', 'blush'];
export const cleanText = (s: unknown, n: number) => String(s ?? '').replace(/[^\p{L}\p{N} .,!?'&+*#-]/gu, '').slice(0, n).trim();

/** Städar okänd indata så att ingen kan skicka trasiga utseenden. */
export function sanitizeLook(v: unknown): Look {
  const s = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>; const o = structuredClone(DEFAULT_LOOK) as unknown as Record<string, unknown>; const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
  o.sex = s.sex === 1 ? 1 : 0; for (const [k, n] of LIM) o[k] = clamp(Math.floor(num(s[k], o[k] as number)), 0, n - 1); for (const k of SL) o[k] = clamp(num(s[k], 0), -1, 1); for (const k of U) o[k] = clamp(num(s[k], 0), 0, 1); o.hc2 = clamp(Math.floor(num(s.hc2, -1)), -1, HAIR_COL.length - 1);
  o.face = FACE_KEYS.map((_, i) => clamp(num((s.face as number[] | undefined)?.[i], 0), -1, 1));
  o.tat = (Array.isArray(s.tat) ? s.tat : []).slice(0, 10).map((t: Tat) => ({ z: clamp(Math.floor(num(t?.z, 0)), 0, TAT_ZONE.length - 1), d: clamp(Math.floor(num(t?.d, 0)), 0, TAT.length - 1), c: clamp(Math.floor(num(t?.c, 0)), 0, TAT_COL.length - 1), ...(t?.t ? { t: cleanText(t.t, 12) } : {}) }));
  return o as unknown as Look;
}
/** Det som byts i en garderob, i den ordning det skickas. Kropp, ansikte, hår, smycken och tatueringar följer alltid med. */
export const PLAGG = ['top', 'topC', 'topP', 'jack', 'jackC', 'leg', 'legC', 'shoe', 'shoeC', 'hat', 'hatC', 'glass', 'glove'] as const;
export const UNIFORM = ['uni', 'uhat', 'ublue'] as const;
export interface Stil { n: string; p: number[] }
/** Färdiga klädstilar i karaktärsskaparen, garderoben och klädbutiken. Talen står i samma ordning som PLAGG. */
export const STILAR: Stil[] = [
  { n: 'Turisten', p: [1, 12, 6, 0, 0, 4, 15, 3, 16, 4, 15, 1, 0] }, { n: 'Bygget', p: [3, 2, 0, 7, 8, 2, 3, 2, 16, 2, 9, 0, 3] }, { n: 'Kontoret', p: [5, 1, 0, 8, 3, 3, 3, 4, 0, 0, 0, 4, 0] }, { n: 'Joggaren', p: [1, 17, 0, 4, 4, 5, 0, 0, 1, 7, 0, 5, 0] },
  { n: 'Fiskaren', p: [6, 15, 1, 0, 0, 2, 11, 6, 9, 1, 6, 0, 0] }, { n: 'Raggaren', p: [1, 1, 0, 2, 0, 8, 19, 2, 0, 0, 0, 2, 2] }, { n: 'Fjället', p: [6, 6, 1, 3, 12, 1, 2, 2, 16, 6, 6, 0, 1] }, { n: 'Hockeyfan', p: [7, 4, 9, 0, 0, 0, 3, 1, 0, 3, 9, 0, 0] },
  { n: 'Klubben', p: [1, 13, 8, 1, 18, 7, 0, 7, 0, 0, 0, 5, 0] }, { n: 'Antikvariatet', p: [5, 5, 2, 0, 0, 3, 16, 4, 16, 8, 2, 3, 0] }, { n: 'Detektiven', p: [9, 0, 0, 6, 15, 3, 2, 4, 16, 8, 16, 0, 1] }, { n: 'Countrykväll', p: [5, 6, 2, 5, 19, 0, 19, 2, 16, 9, 16, 0, 0] },
];
/** Polisens skåp: uniform, huvudbonad och färg. */
export const UNIFORMER: Stil[] = [{ n: 'Skjorta', p: [0, 2, 0] }, { n: 'Taktisk', p: [1, 3, 0] }, { n: 'Uniformsjacka', p: [2, 1, 0] }, { n: 'Regnjacka', p: [3, 3, 0] }, { n: 'Insats', p: [1, 4, 1] }, { n: 'Vinter', p: [2, 5, 1] }, { n: 'Civil spanare', p: [4, 0, 0] }, { n: 'Civil i mössa', p: [4, 5, 0] }];
/** Klädseln som tal, för garderoben och för att jämföra. */
export const kladsel = (L: Look, cop = false): number[] => (cop ? UNIFORM : PLAGG).map((k) => L[k]);
/** Samma person i andra kläder. Okänd indata städas. */
export function kladOm(L: Look, p: readonly unknown[], cop = false): Look { const o = { ...L } as unknown as Record<string, unknown>; (cop ? UNIFORM : PLAGG).forEach((k, i) => { if (typeof p[i] === 'number') o[k] = p[i]; }); return sanitizeLook(o); }
/** Kläderna med ord, så som de beskrivs på radion: "Skinnjacka (svart), jeans (denim), keps". */
export function beskriv(L: Look): string { const f = (c: number) => ` (${COL[c]![0].toLowerCase()})`, s = [L.jack ? JACK[L.jack]! + f(L.jackC) : TOP[L.top]! + (L.top ? f(L.topC) : ''), LEG[L.leg]! + f(L.legC), ...(L.hat ? [HAT[L.hat]!] : [])]; return s.map((q, i) => (i ? q.toLowerCase() : q)).join(', '); }
/** Så många av varje sort som alla har från början. Det som kommer efter låses upp i karriären, så slumpade figurer får det aldrig. */
export const GRUND = { tat: 22, topP: 10, hat: 10, mask: 8, uhat: 6 };

export function randomLook(seed: number, plain = false): Look {
  const r = new Rng(seed), L = structuredClone(DEFAULT_LOOK); L.sex = r.chance(0.5) ? 1 : 0; for (const k of SL) (L[k] as number) = clamp(r.gauss() * 0.42, -1, 1); L.face = FACE_KEYS.map(() => clamp(r.gauss() * 0.45, -1, 1));
  L.skin = r.weighted([{ w: 3, v: 0 }, { w: 4, v: 1 }, { w: 4, v: 2 }, { w: 3, v: 3 }, { w: 2, v: 4 }, { w: 2, v: 5 }, { w: 1.5, v: 6 }, { w: 1.5, v: 7 }, { w: 1.2, v: 8 }, { w: 1.2, v: 9 }, { w: 1, v: 10 }, { w: 0.8, v: 11 }]);
  L.eye = L.skin > 5 ? r.pick([4, 5, 6, 6, 5]) : r.pick([0, 1, 1, 2, 3, 4, 5]); L.hc = L.skin > 5 ? r.pick([0, 0, 1, 2]) : r.pick([0, 1, 2, 3, 4, 5, 6, 6, 7]); if (!plain && r.chance(0.12)) L.hc = r.int(10, 15); L.hc2 = !plain && r.chance(0.12) ? r.int(6, 15) : -1;
  L.hair = L.sex ? r.pick([7, 8, 9, 9, 10, 10, 11, 12, 14, 15, 16, 17, 2]) : r.pick([0, 1, 2, 2, 3, 4, 5, 5, 6, 11, 12, 13, 14, 15, 16]); L.brow = r.pick([0, 0, 0, 1, 2, 3, 4]); L.beard = L.sex ? 0 : r.pick([0, 0, 1, 1, 2, 3, 4, 5, 6, 7]); L.freck = r.chance(0.3) ? r.range(0.3, 1) : 0; L.age = r.chance(0.4) ? r.range(0.2, 0.9) : 0; L.scar = r.chance(plain ? 0.05 : 0.22) ? r.int(1, 5) : 0;
  if (L.sex) { L.lid = r.chance(0.6) ? r.int(1, plain ? 2 : 6) : 0; L.lip = r.chance(0.55) ? r.int(1, 6) : 0; L.blush = r.chance(0.4) ? r.range(0.3, 0.8) : 0; }
  const nT = plain ? (r.chance(0.2) ? 1 : 0) : r.pick([0, 1, 2, 3, 4]); const zs = r.shuffle([0, 1, 5, 7, 8, 9, 10, 11, 12, 3]); L.tat = Array.from({ length: nT }, (_, i) => ({ z: zs[i]!, d: r.int(1, GRUND.tat - 1), c: r.chance(0.8) ? 0 : r.int(1, 3) }));
  const j = (n: number, p: number) => (r.chance(p) ? r.int(1, n - 1) : 0); L.neck = j(NECK.length, plain ? 0.2 : 0.55); L.ear = j(EAR.length, L.sex ? 0.6 : 0.25); L.ring = j(RING.length, 0.3); L.wrist = j(WRIST.length, 0.5); L.grill = plain ? 0 : j(GRILL.length, 0.12); L.pierce = plain ? 0 : j(PIERCE.length, 0.15); L.jm = r.pick([0, 0, 1, 1, 2]);
  L.top = r.pick(plain ? [1, 1, 3, 4, 4, 5, 6, 7, 9] : [1, 1, 2, 2, 3, 4, 4, 5, 6, 7, 8, 9]); L.topC = r.int(0, 16); L.topP = r.chance(0.5) ? 0 : r.int(1, GRUND.topP - 1); L.jack = r.chance(L.top === 2 || L.top === 8 ? 0.25 : 0.55) ? r.int(1, JACK.length - 1) : 0; L.jackC = r.pick([0, 2, 3, 7, 10, 11, 15, 16, 19, 6]); L.leg = r.pick(L.sex ? [0, 0, 1, 2, 5, 6, 7, 8] : [0, 0, 1, 2, 3, 5, 8]); L.legC = L.leg === 0 || L.leg === 8 ? r.pick([19, 19, 0, 3]) : r.pick([0, 2, 3, 11, 15, 16]); L.shoe = r.pick([0, 0, 1, 2, 4, 2]); L.shoeC = r.pick([0, 1, 1, 2, 16, 6]); L.hat = r.chance(0.35) ? r.int(1, GRUND.hat - 1) : 0; L.hatC = r.int(0, 16); L.glass = r.chance(0.2) ? r.int(1, GLASS.length - 1) : 0; L.glove = r.chance(0.1) ? r.int(1, 3) : 0; L.mask = r.int(0, GRUND.mask - 1); L.uni = r.pick([0, 1, 1, 2, 3]); L.uhat = r.pick([1, 2, 3, 3, 4, 0]); L.ublue = r.int(0, 2);
  return L;
}
