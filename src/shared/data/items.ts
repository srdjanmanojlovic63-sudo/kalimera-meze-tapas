/** Alla föremål, recept och priser. */
export type Cat = 'res' | 'tool' | 'gun' | 'melee' | 'ammo' | 'med' | 'throw' | 'build' | 'farm' | 'tech' | 'goods' | 'gear' | 'cash' | 'del';
export interface ItemDef { k: string; n: string; cat: Cat; stack: number; d: string; /** Kontraband: värde vid beslag */ hot?: number; /** Grundvärde på svarta marknaden */ v?: number; w?: number }

const I = (k: string, n: string, cat: Cat, stack: number, d: string, o: Partial<ItemDef> = {}): ItemDef => ({ k, n, cat, stack, d, ...o });
const list: ItemDef[] = [
  // Råvaror
  I('wood', 'Trä', 'res', 1000, 'Hugg träd med yxa. Grunden till allt byggande.'),
  I('stone', 'Sten', 'res', 1000, 'Bryt sten med hacka. Tegel och betong kräver mycket sten.'),
  I('metal', 'Metall', 'res', 1000, 'Skrot och malm. Vapen, dörrar och stålväggar.'),
  I('cloth', 'Tyg', 'res', 500, 'Klipp sönder kläder och säckar. Bandage, väskor och västar.'),
  I('tech', 'Elektronik', 'res', 200, 'Kretskort och kablage. Allt som drar ström behöver det.'),
  I('powder', 'Krut', 'res', 500, 'Hemblandat krut till ammunition och sprängdeg.'),
  I('fuel', 'Bensin', 'res', 200, 'Driver elverk. Köps på macken eller tappas ur bilar.'),
  // Verktyg
  I('rock', 'Sten i handen', 'tool', 1, 'Bättre än ingenting. Hugger allt, långsamt.'),
  I('axe', 'Yxa', 'tool', 1, 'Fäller träd fort. Duger i nödfall som vapen.'),
  I('pick', 'Hacka', 'tool', 1, 'Bryter sten och malm.'),
  I('hammer', 'Hammare', 'tool', 1, 'Uppgradera, laga och riva dina egna byggdelar.'),
  I('plan', 'Byggritning', 'tool', 1, 'Placera ut grund, väggar, bjälklag, trappor och tak.'),
  I('wire', 'Kabelvinda', 'tool', 1, 'Koppla ihop el. Klicka på två apparater.'),
  I('rortang', 'Rörtång', 'tool', 1, 'Drar rör mellan maskiner och lådor. Klicka där varorna kommer ut, sedan där de ska in.'),
  I('can', 'Vattenkanna', 'tool', 1, 'Fyll vid tank eller brandpost och vattna plantorna.'),
  I('pickset', 'Dyrkset', 'tool', 5, 'Dyrkar upp låsta dörrar, bilar och kassaskåp.', { hot: 200 }),
  I('drill', 'Borrmaskin', 'tool', 1, 'Borrar kassaskåp på halva tiden. Låter mycket.', { hot: 800 }),
  I('ram', 'Murbräcka', 'tool', 1, 'Slår in dörrar. Kräver husrannsakan för spelarhus.'),
  I('scanner', 'Värmekamera', 'tool', 1, 'Ser värme genom väggar på nära håll. Samlar bevis.'),
  I('cuffs', 'Handfängsel', 'tool', 1, 'Grip en nedskjuten eller överrumplad misstänkt.'),
  I('radio', 'Störsändare', 'tool', 1, 'Klicka för att slå på. Tystar larm och stör ut drönare i närheten i 45 sekunder.', { hot: 900 }),
  I('drone', 'Drönare', 'tool', 1, 'Spanar uppifrån med kamera, lampa och värmebild. Laddas medan du bär den.'),
  // Vapen
  I('knife', 'Fällkniv', 'melee', 1, 'Tyst. Dubbel skada bakifrån.', { hot: 100 }),
  I('bat', 'Slagträ', 'melee', 1, 'Tung träff som sänker farten på offret.'),
  I('baton', 'Teleskopbatong', 'melee', 1, 'Polisens närstridsvapen. Tre träffar fäller.'),
  I('pistol', 'Norr 9', 'gun', 1, '9 mm-pistol. Pålitlig och billig.', { hot: 600 }),
  I('revolver', 'Sotaren .357', 'gun', 1, 'Sex skott som känns i armen.', { hot: 900 }),
  I('smg', 'K-pist m/52', 'gun', 1, 'Snabb kulspruta för trånga rum.', { hot: 1800 }),
  I('shotgun', 'Avsågad', 'gun', 1, 'Två pipor. Förödande på nära håll.', { hot: 1500 }),
  I('pump', 'Pumphagel', 'gun', 1, 'Polisens dörröppnare. Åtta patroner.', { hot: 2000 }),
  I('rifle', 'Karbin AK 7', 'gun', 1, 'Automatkarbin för alla avstånd.', { hot: 3200 }),
  I('hunter', 'Älgstudsare', 'gun', 1, 'Jaktgevär med kikarsikte. Ett skott, en älg.', { hot: 2400 }),
  I('taser', 'Elpistol', 'gun', 1, 'Lamslår i tre sekunder på nära håll. Perfekt inför ett gripande.'),
  // Vapendelar (vad de gör står i delar.ts)
  I('rodpunkt', 'Rödpunktssikte', 'del', 1, 'En röd prick på glaset. Snabbare att sikta och lättare att träffa.'), I('kikare', 'Kikarsikte', 'del', 1, 'Fyra gångers förstoring. Gjort för tak och skogsbryn.'), I('dampare', 'Ljuddämpare', 'del', 1, 'Skottet hörs bara på nära håll. Folk springer inte och ingen larmar polisen.', { hot: 600 }), I('broms', 'Mynningsbroms', 'del', 1, 'Släpper ut krutgasen åt sidorna så att pipan håller sig nere.'), I('choke', 'Choke', 'del', 1, 'Stryper pipan så att haglen håller ihop längre.'),
  I('magplus', 'Stort magasin', 'del', 1, 'Fler skott innan du måste ladda om. Passar alla vapen med magasin.'), I('vlampa', 'Vapenlampa', 'del', 1, 'Stark lampa under pipan. Bländar den som tittar mot dig.'), I('laser', 'Lasersikte', 'del', 1, 'En ljusstråle ur vapnet. Du träffar bättre utan att sikta, men alla ser den.'), I('grepp', 'Främre grepp', 'del', 1, 'Ett handtag under pipan. Mindre rekyl när du skjuter långa salvor.'),
  // Ammo
  I('a9', '9 mm', 'ammo', 120, 'Till Norr 9 och K-pist.'), I('a357', '.357', 'ammo', 48, 'Till Sotaren.'), I('a12', 'Hagelpatroner', 'ammo', 40, 'Till hagelgevär.'), I('a556', '5,56 mm', 'ammo', 120, 'Till AK 7.'), I('a308', '.308', 'ammo', 40, 'Till Älgstudsaren.'), I('atz', 'Elpatroner', 'ammo', 10, 'Till elpistolen.'),
  // Vård och kast
  I('bandage', 'Bandage', 'med', 5, 'Stoppar blödning och läker 25 hälsa.'), I('medkit', 'Sjukvårdsväska', 'med', 2, 'Läker 80 hälsa. Tar fyra sekunder.'), I('energy', 'Energidryck', 'med', 5, 'Full uthållighet och 10 hälsa.'),
  I('flash', 'Flashbang', 'throw', 3, 'Bländar alla som tittar.'), I('smoke', 'Rökgranat', 'throw', 3, 'Tät rök i 15 sekunder.'), I('molotov', 'Molotov', 'throw', 3, 'Brinner i tio sekunder. Biter på trä.', { hot: 150 }), I('charge', 'Sprängdeg', 'throw', 3, 'Spränger väggar, dörrar och valv.', { hot: 1500 }),
  // Utrustning
  I('vest1', 'Hemgjord väst', 'gear', 1, '50 i skydd.'), I('vest2', 'Skyddsväst', 'gear', 1, '100 i skydd.'), I('mask', 'Rånarluva', 'gear', 1, 'Vittnen kan inte peka ut dig.', { hot: 20 }), I('bag', 'Sportbag', 'gear', 1, 'Tolv extra platser.'),
  // Odling
  I('seed', 'Frön', 'farm', 50, 'Sex gener per frö. Korsa plantor bredvid varandra för bättre skörd.', { hot: 20 }), I('soil', 'Växtnäring', 'farm', 50, 'Snabbare tillväxt och större skörd.'), I('potato', 'Potatis', 'farm', 100, 'Kan bli mos. Eller något starkare.'), I('sugar', 'Socker', 'farm', 100, 'Till mäsken.'),
  // Teknik
  I('gpu', 'Grafikkort', 'tech', 4, 'Hjärtat i en mining-rigg. 400 kr i minuten.', { v: 2600 }), I('usb', 'Hårdvaruplånbok', 'tech', 10, 'Krypto i fickan. Byarna tar emot utan frågor.'), I('lamp', 'Reservlampa', 'tech', 10, 'Till gatubelysningen. Eller växtbelysningen.'),
  // Varor
  I('bud', 'Färska knoppar', 'goods', 100, 'Måste torkas innan någon vill ha dem.', { hot: 40, v: 25 }), I('weed', 'Torkad weed', 'goods', 100, 'Klar att packas.', { hot: 90, v: 70 }), I('pack', 'Weedpåse', 'goods', 50, 'Försegling. Mindre lukt och bättre pris.', { hot: 140, v: 115 }),
  I('moon', 'Hembränt', 'goods', 24, 'Klart som vatten. Luktar inte som vatten.', { hot: 380, v: 450 }), I('jewel', 'Smycken', 'goods', 20, 'Stöldgods från Guldsmeden.', { hot: 1500, v: 1500 }), I('gold', 'Guldtacka', 'goods', 4, 'Tung. Du springer inte med den här.', { hot: 9000, v: 9000 }), I('stolen', 'Stöldgods', 'goods', 10, 'Elektronik och cigaretter ur hamnlagret.', { hot: 1100, v: 1200 }), I('evid', 'Beslag', 'goods', 40, 'Plomberad bevispåse. Kör den till polishuset.', { v: 0 }),
  I('dirty', 'Svarta pengar', 'cash', 200000, 'Värdelösa tills de lämnat stan. Tappas när du dör.', { hot: 1 }),
];
export const ITEMS: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.k, i]));
export const itemName = (k: string) => ITEMS[k]?.n ?? DEPLOY_NAME[k] ?? k;
/** Fylls av deploy.ts så att utplacerbara saker också är föremål. */
export const DEPLOY_NAME: Record<string, string> = {};

export interface GunDef {
  dmg: number; head: number; rpm: number; mag: number; reload: number; auto: boolean; pellets: number;
  hip: number; ads: number; /** spridningsökning per skott */ kick: number; rv: number; rh: number;
  r0: number; r1: number; min: number; ammo: string; fov: number; adsT: number; loud: number; snd: string; two: boolean; shell?: boolean; stun?: number; draw: number; bdmg: number;
}
export const GUNS: Record<string, GunDef> = {
  pistol: { dmg: 24, head: 2.2, rpm: 380, mag: 15, reload: 1.7, auto: false, pellets: 1, hip: 0.024, ads: 0.0055, kick: 0.010, rv: 0.020, rh: 0.007, r0: 22, r1: 60, min: 0.5, ammo: 'a9', fov: 50, adsT: 0.16, loud: 95, snd: 'pistol', two: false, draw: 0.35, bdmg: 3 },
  revolver: { dmg: 48, head: 2.2, rpm: 145, mag: 6, reload: 2.6, auto: false, pellets: 1, hip: 0.030, ads: 0.005, kick: 0.024, rv: 0.052, rh: 0.012, r0: 28, r1: 75, min: 0.55, ammo: 'a357', fov: 48, adsT: 0.2, loud: 120, snd: 'revolver', two: false, draw: 0.45, bdmg: 6 },
  smg: { dmg: 17, head: 1.9, rpm: 760, mag: 30, reload: 2.2, auto: true, pellets: 1, hip: 0.030, ads: 0.011, kick: 0.0045, rv: 0.011, rh: 0.008, r0: 18, r1: 50, min: 0.45, ammo: 'a9', fov: 50, adsT: 0.2, loud: 100, snd: 'smg', two: true, draw: 0.5, bdmg: 2.5 },
  shotgun: { dmg: 13, head: 1.5, rpm: 170, mag: 2, reload: 2.4, auto: false, pellets: 10, hip: 0.068, ads: 0.052, kick: 0.02, rv: 0.07, rh: 0.02, r0: 9, r1: 28, min: 0.18, ammo: 'a12', fov: 54, adsT: 0.22, loud: 130, snd: 'shotgun', two: true, draw: 0.5, bdmg: 4 },
  pump: { dmg: 12, head: 1.5, rpm: 72, mag: 8, reload: 0.55, auto: false, pellets: 9, hip: 0.05, ads: 0.034, kick: 0.02, rv: 0.06, rh: 0.015, r0: 13, r1: 38, min: 0.2, ammo: 'a12', fov: 52, adsT: 0.24, loud: 130, snd: 'pump', two: true, shell: true, draw: 0.6, bdmg: 5 },
  rifle: { dmg: 27, head: 2.1, rpm: 600, mag: 30, reload: 2.4, auto: true, pellets: 1, hip: 0.036, ads: 0.0042, kick: 0.005, rv: 0.015, rh: 0.008, r0: 55, r1: 140, min: 0.6, ammo: 'a556', fov: 42, adsT: 0.26, loud: 145, snd: 'rifle', two: true, draw: 0.65, bdmg: 5 },
  hunter: { dmg: 86, head: 2.4, rpm: 46, mag: 5, reload: 3, auto: false, pellets: 1, hip: 0.07, ads: 0.0004, kick: 0.05, rv: 0.085, rh: 0.012, r0: 140, r1: 260, min: 0.8, ammo: 'a308', fov: 16, adsT: 0.36, loud: 170, snd: 'hunter', two: true, draw: 0.8, bdmg: 16 },
  taser: { dmg: 4, head: 1, rpm: 60, mag: 1, reload: 1.9, auto: false, pellets: 1, hip: 0.02, ads: 0.004, kick: 0.01, rv: 0.01, rh: 0, r0: 7.5, r1: 8.5, min: 0, ammo: 'atz', fov: 54, adsT: 0.14, loud: 18, snd: 'taser', two: false, stun: 3, draw: 0.35, bdmg: 0 },
};
export interface MeleeDef { dmg: number; rate: number; reach: number; wood: number; stone: number; metal: number; stun?: number; snd: string }
export const MELEE: Record<string, MeleeDef> = {
  '': { dmg: 12, rate: 0.45, reach: 1.7, wood: 0, stone: 0, metal: 0, snd: 'punch' }, rock: { dmg: 18, rate: 0.7, reach: 1.8, wood: 9, stone: 8, metal: 6, snd: 'thud' }, axe: { dmg: 34, rate: 0.75, reach: 2, wood: 30, stone: 5, metal: 5, snd: 'axe' }, pick: { dmg: 30, rate: 0.8, reach: 2, wood: 8, stone: 28, metal: 22, snd: 'pick' },
  knife: { dmg: 38, rate: 0.5, reach: 1.7, wood: 4, stone: 1, metal: 1, snd: 'knife' }, bat: { dmg: 36, rate: 0.8, reach: 2, wood: 2, stone: 1, metal: 1, stun: 0.5, snd: 'bat' }, baton: { dmg: 34, rate: 0.6, reach: 1.9, wood: 1, stone: 1, metal: 1, stun: 0.7, snd: 'bat' }, hammer: { dmg: 22, rate: 0.6, reach: 1.9, wood: 3, stone: 3, metal: 3, snd: 'thud' }, ram: { dmg: 40, rate: 1.4, reach: 2.2, wood: 0, stone: 0, metal: 0, snd: 'ram' },
};

export interface Recipe { out: string; n: number; t: number; wb: 0 | 1 | 2 | 3; in: Record<string, number>; tab: 'grund' | 'bygg' | 'odling' | 'teknik' | 'vapen' | 'delar' | 'rån' }
const Rc = (out: string, n: number, t: number, wb: 0 | 1 | 2 | 3, tab: Recipe['tab'], inn: Record<string, number>): Recipe => ({ out, n, t, wb, tab, in: inn });
export const RECIPES: Recipe[] = [
  Rc('axe', 1, 5, 0, 'grund', { wood: 60, metal: 40 }), Rc('pick', 1, 5, 0, 'grund', { wood: 60, metal: 50 }), Rc('plan', 1, 2, 0, 'grund', { wood: 20 }), Rc('hammer', 1, 3, 0, 'grund', { wood: 60 }), Rc('bandage', 2, 3, 0, 'grund', { cloth: 12 }), Rc('knife', 1, 5, 0, 'grund', { metal: 50, wood: 20 }), Rc('bat', 1, 4, 0, 'grund', { wood: 120 }), Rc('bag', 1, 8, 0, 'grund', { cloth: 60 }), Rc('mask', 1, 4, 0, 'grund', { cloth: 15 }), Rc('wire', 1, 4, 0, 'grund', { metal: 30, tech: 2 }), Rc('can', 1, 3, 0, 'grund', { metal: 40 }),
  Rc('medkit', 1, 10, 1, 'grund', { cloth: 40, tech: 3 }), Rc('vest1', 1, 12, 1, 'grund', { cloth: 60, metal: 80 }), Rc('vest2', 1, 20, 2, 'grund', { cloth: 80, metal: 220, tech: 6 }), Rc('powder', 40, 6, 1, 'vapen', { stone: 40, metal: 20 }), Rc('rortang', 1, 5, 1, 'teknik', { metal: 60, tech: 2 }),
  Rc('a9', 24, 5, 1, 'vapen', { metal: 24, powder: 20 }), Rc('a12', 8, 5, 1, 'vapen', { metal: 20, powder: 24, cloth: 4 }), Rc('a357', 12, 6, 1, 'vapen', { metal: 24, powder: 24 }), Rc('a556', 30, 8, 2, 'vapen', { metal: 45, powder: 45 }), Rc('a308', 8, 8, 2, 'vapen', { metal: 30, powder: 36 }),
  Rc('pistol', 1, 18, 1, 'vapen', { metal: 180, wood: 40, tech: 3 }), Rc('shotgun', 1, 16, 1, 'vapen', { metal: 160, wood: 120 }), Rc('revolver', 1, 20, 2, 'vapen', { metal: 260, wood: 60, tech: 4 }), Rc('smg', 1, 28, 2, 'vapen', { metal: 380, tech: 12, cloth: 20 }), Rc('rifle', 1, 40, 3, 'vapen', { metal: 650, wood: 150, tech: 20 }), Rc('molotov', 1, 5, 1, 'vapen', { fuel: 12, cloth: 8 }), Rc('smoke', 1, 6, 1, 'vapen', { powder: 20, metal: 20, cloth: 6 }),
  Rc('vlampa', 1, 8, 1, 'delar', { metal: 40, tech: 3, cloth: 2 }), Rc('grepp', 1, 6, 1, 'delar', { metal: 40, wood: 40 }), Rc('rodpunkt', 1, 10, 1, 'delar', { metal: 60, tech: 5 }), Rc('magplus', 1, 10, 2, 'delar', { metal: 110, tech: 1 }), Rc('choke', 1, 8, 2, 'delar', { metal: 90 }), Rc('broms', 1, 10, 2, 'delar', { metal: 130, tech: 1 }), Rc('laser', 1, 12, 2, 'delar', { metal: 60, tech: 10 }), Rc('dampare', 1, 14, 2, 'delar', { metal: 170, cloth: 25, tech: 2 }), Rc('kikare', 1, 16, 3, 'delar', { metal: 120, tech: 14 }),
  Rc('pickset', 1, 5, 1, 'rån', { metal: 40, tech: 2 }), Rc('drill', 1, 18, 2, 'rån', { metal: 260, tech: 14 }), Rc('radio', 1, 20, 2, 'rån', { metal: 120, tech: 24 }), Rc('charge', 1, 22, 3, 'rån', { powder: 180, tech: 10, metal: 60, fuel: 20 }),
];

/** Mat i torgstånden: vad, pris, läkning och hur länge man är pigg (sekunder). */
/** Vad ett ombyte kostar i klädbutiken. */
export const KLADPRIS = 400;
export const SNACK: Record<string, { n: string; p: number; hp: number; t: number }> = { frukt: { n: 'ett äpple', p: 20, hp: 6, t: 40 }, ost: { n: 'en ostmacka', p: 45, hp: 12, t: 80 }, fisk: { n: 'rökt makrill', p: 60, hp: 15, t: 90 }, honung: { n: 'en honungskaka', p: 35, hp: 10, t: 60 }, icecart: { n: 'en glass', p: 30, hp: 8, t: 50 } };
/** Utgångspris i handelsbodar och hos skroten. */
export interface Shop { sells: [string, number, number][] /* vara, antal, pris */; }
export const SHOPS: Record<string, Shop> = {
  bjorkby: { sells: [['seed', 4, 200], ['soil', 10, 250], ['potato', 40, 300], ['sugar', 20, 240], ['can', 1, 200], ['cloth', 50, 250], ['axe', 1, 350]] },
  tallmo: { sells: [['seed', 4, 220], ['soil', 10, 250], ['hunter', 1, 5200], ['a308', 10, 500], ['a12', 10, 380], ['pick', 1, 400], ['wood', 300, 450], ['powder', 60, 420], ['kikare', 1, 1900], ['vlampa', 1, 650], ['choke', 1, 700]] },
  ostervik: { sells: [['gpu', 1, 2600], ['tech', 10, 550], ['usb', 1, 150], ['wire', 1, 220], ['radio', 1, 2400], ['fuel', 25, 300], ['drone', 1, 3500], ['rortang', 1, 350], ['rodpunkt', 1, 950], ['laser', 1, 1200]] },
  strandnas: { sells: [['seed', 4, 180], ['fuel', 25, 260], ['metal', 200, 600], ['pistol', 1, 2200], ['a9', 30, 420], ['charge', 1, 3800], ['cloth', 50, 240], ['sugar', 20, 260], ['broms', 1, 900], ['grepp', 1, 600]] },
  skrot: { sells: [['metal', 200, 520], ['tech', 8, 520], ['pickset', 1, 350], ['drill', 1, 2900], ['shotgun', 1, 1900], ['smg', 1, 5600], ['a9', 30, 380], ['a12', 10, 340], ['vest1', 1, 900], ['mask', 1, 150], ['fuel', 25, 320], ['dampare', 1, 1800], ['magplus', 1, 1100]] },
};
/** Vad byarna köper och grundpris i förhållande till v. */
export const DEMAND: Record<string, Record<string, number>> = {
  bjorkby: { moon: 1.15, pack: 0.95, weed: 0.8, jewel: 0.6, gpu: 0.4 },
  tallmo: { pack: 1.25, weed: 1.05, moon: 0.9, stolen: 0.7, gold: 0.75 },
  ostervik: { usb: 1.12, jewel: 0.95, stolen: 1, pack: 1.0, gpu: 0.7, gold: 0.85 },
  strandnas: { pack: 1, weed: 0.85, moon: 1, usb: 0.95, jewel: 0.85, stolen: 0.95, gold: 1, gpu: 0.6 },
};
/** Polisens förråd: kostnad i anslag. */
export const ARMORY: [string, number, number][] = [['a9', 30, 100], ['a12', 10, 150], ['a556', 30, 250], ['atz', 4, 80], ['bandage', 2, 60], ['medkit', 1, 250], ['vest2', 1, 500], ['pump', 1, 1200], ['smg', 1, 1500], ['rifle', 1, 3000], ['hunter', 1, 3200], ['a308', 10, 300], ['flash', 1, 200], ['smoke', 1, 150], ['scanner', 1, 800], ['ram', 1, 400], ['charge', 1, 2500], ['taser', 1, 300], ['bag', 1, 100], ['energy', 2, 60], ['drone', 1, 900], ['rodpunkt', 1, 250], ['vlampa', 1, 150], ['grepp', 1, 150], ['laser', 1, 300], ['magplus', 1, 350], ['kikare', 1, 600], ['dampare', 1, 600]];
/** Det enda polisen tillverkar själv. */
export const COP_CRAFT = new Set(['barricade', 'sandbag', 'spikes', 'bandage', 'axe', 'pick']);
