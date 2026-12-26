/**
 * Karriären mellan matcherna: grader, uppdrag, troféer och samlingen man köper för sitt kapital.
 * Bara data. Räkningen sker i client/game/karriar.ts och siffrorna kommer från world.stat().
 * Allt i samlingen ändrar bara hur man ser ut. Inget här gör någon starkare i en match.
 */
export type Sida = 1 | 2;

/** Rykte för de kriminella, meriter för polisen. En poäng för varje poäng laget får medan man är med. */
export const RYKTE: Record<Sida, string> = { 1: 'rykte', 2: 'meriter' };
export const GRADER: Record<Sida, [string, number][]> = {
  1: [['Nykomling', 0], ['Budbärare', 30], ['Odlare', 80], ['Langare', 150], ['Låssmed', 250], ['Hälare', 380], ['Smugglare', 550], ['Fixare', 760], ['Kapten', 1020], ['Storpamp', 1340], ['Skuggan', 1730], ['Legend', 2200]],
  2: [['Aspirant', 0], ['Assistent', 30], ['Förste assistent', 80], ['Spanare', 150], ['Inspektör', 250], ['Gruppchef', 380], ['Insatsledare', 550], ['Kommissarie', 760], ['Intendent', 1020], ['Polismästare', 1340], ['Rikspolischef', 1730], ['Legend', 2200]],
};
export const TOPP = GRADER[1].length - 1;
export function gradAv(s: Sida, p: number): number { let g = 0; for (let i = 1; i < GRADER[s].length; i++) if (p >= GRADER[s][i]![1]) g = i; return g; }

const ORD = ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'];
const tal = (n: number): string => ORD[n] ?? n.toLocaleString('sv-SE'), pengar = (n: number): string => `${n.toLocaleString('sv-SE')} kr`, langd = (m: number): string => (m >= 1000 ? `${(m / 1000).toLocaleString('sv-SE')} km` : `${m} meter`);

/** Nyckeln är samma som i world.stat(). n = så många på varje nivå, t = texten, h = så gör man, fran = lägsta grad. */
export interface UppDef { k: string; s: 0 | Sida; g: string; n: [number, number, number]; t: (n: number) => string; h: string; /** hur framstegen skrivs */ e?: 'kr' | 'm'; fran?: number }
export const UPPDRAG: UppDef[] = [
  { k: 'skord', s: 1, g: 'leaf', n: [4, 12, 30], t: (n) => `Skörda ${tal(n)} plantor`, h: 'Så frön i krukor i ert hus. Växtlampa och vatten gör att de växer.' },
  { k: 'salj', s: 1, g: 'cash', e: 'kr', n: [3000, 12000, 30000], t: (n) => `Sälj varor i byarna för ${pengar(n)}`, h: 'Byarna ligger utanför stan. Kartan visar vad de betalar bäst för.' },
  { k: 'ut', s: 1, g: 'boat', e: 'kr', n: [8000, 25000, 60000], t: (n) => `Få ut ${pengar(n)} ur stan`, h: 'Ring båten, tåget eller flyget och lasta pengarna. Det kompisen lastar räknas också.' },
  { k: 'ran', s: 1, g: 'mask', n: [1, 3, 6], t: (n) => (n === 1 ? 'Råna ett ställe' : `Råna ${tal(n)} ställen`), h: 'Närlivs och macken är lättast. Dra på dig masken först.' },
  { k: 'tystran', s: 1, g: 'bell', n: [1, 2, 4], t: (n) => (n === 1 ? 'Råna ett ställe med klippt larm' : `Råna ${tal(n)} ställen med klippt larm`), h: 'Klipp larmskåpet på taket först. Då får polisen veta det över en minut senare.', fran: 1 },
  { k: 'klipp', s: 1, g: 'scissors', n: [1, 3, 6], t: (n) => `Klipp ${tal(n)} larmskåp`, h: 'Skåpen sitter på taken. Stegarna dit upp syns på kartan.' },
  { k: 'lina', s: 1, g: 'arrow', e: 'm', n: [60, 250, 700], t: (n) => `Åk ${langd(n)} lina`, h: 'Linorna går mellan taken i stan. Kliv upp på en stege och ta tag där linan börjar.' },
  { k: 'undan', s: 1, g: 'siren', n: [1, 2, 4], t: (n) => (n === 1 ? 'Skaka av dig polisen' : `Skaka av dig polisen ${tal(n)} gånger`), h: 'Kom ur sikte och håll dig borta. Byt kläder, så går det fortare.' },
  { k: 'bygg', s: 1, g: 'house', n: [15, 40, 90], t: (n) => `Sätt upp ${n} byggdelar`, h: 'Väggar, golv, dörrar och allt annat du ställer upp räknas.' },
  { k: 'kund', s: 1, g: 'users', n: [2, 8, 20], t: (n) => `Ta emot ${tal(n)} kunder i din säljlucka`, h: 'Sätt in en säljlucka i väggen, fyll hyllan och öppna jalusin.', fran: 2 },
  { k: 'krypto', s: 1, g: 'power', e: 'kr', n: [1500, 6000, 18000], t: (n) => `Sälj krypto för ${pengar(n)}`, h: 'En rigg gräver NORR. Sälj vid datorn eller ta med en plånbok till Östervik.', fran: 1 },
  { k: 'sprit', s: 1, g: 'drop', e: 'kr', n: [1800, 7000, 18000], t: (n) => `Sälj hembränt för ${pengar(n)}`, h: 'Apparaten vill ha potatis, socker och vatten. Björkby betalar bäst.', fran: 1 },
  { k: 'bud', s: 1, g: 'box', n: [1, 2, 4], t: (n) => (n === 1 ? 'Leverera en beställning till en by' : `Leverera ${tal(n)} beställningar till byarna`), h: 'Byarna ropar ut vad de vill ha. Kom med allt på en gång, så betalar de extra.' },
  { k: 'dronare', s: 1, g: 'dron', n: [1, 2, 3], t: (n) => (n === 1 ? 'Skjut ner polisens drönare' : `Skjut ner ${tal(n)} drönare`), h: 'Hör du ett surr i luften? Leta efter lampan och skjut.', fran: 2 },
  { k: 'dyrk', s: 1, g: 'lock', n: [1, 3, 8], t: (n) => `Dyrka ${tal(n)} lås`, h: 'Dyrkset finns på skroten. Bilar räknas också.' },
  { k: 'gang', s: 1, g: 'wrench', e: 'm', n: [8, 20, 40], t: (n) => `Gräv ${langd(n)} tunnel`, h: 'Ställ en tunnellucka i huset och en i skogen. Gräv från vilket håll du vill.', fran: 2 },
  { k: 'fri', s: 1, g: 'user', n: [1, 1, 2], t: (n) => (n === 1 ? 'Frita en kompis ur cellen' : 'Frita en kompis två gånger'), h: 'Cellerna ligger i polishuset. Dörren går att dyrka eller borra.', fran: 3 },
  { k: 'valv', s: 1, g: 'vault', n: [1, 1, 2], t: (n) => (n === 1 ? 'Töm bankvalvet' : 'Töm bankvalvet två gånger'), h: 'Valvdörren ger sig för en borr eller en sprängladdning.', fran: 3 },
  { k: 'grip', s: 2, g: 'cuffs', n: [1, 3, 8], t: (n) => (n === 1 ? 'Grip en misstänkt' : `Grip ${tal(n)} misstänkta`), h: 'Stoppa med elpistol eller batong och sätt på handfängsel.' },
  { k: 'kall', s: 2, g: 'badge', n: [1, 4, 10], t: (n) => (n === 1 ? 'Klara en utryckning' : `Klara ${tal(n)} utryckningar`), h: 'De blå märkena på kartan. Åk dit och red ut vad som har hänt.' },
  { k: 'bevis', s: 2, g: 'eye', n: [20, 60, 150], t: (n) => `Samla ${n} bevis`, h: 'Fråga folk i byarna, känn på lukten och titta in genom fönster. Hela lagets bevis räknas.' },
  { k: 'drbevis', s: 2, g: 'dron', n: [8, 25, 70], t: (n) => `Samla ${tal(n)} bevis med drönaren`, h: 'Flyg över ett misstänkt hus med värmebilden på.', fran: 1 },
  { k: 'razz', s: 2, g: 'shield', n: [1, 2, 4], t: (n) => (n === 1 ? 'Genomför en lyckad razzia' : `Genomför ${tal(n)} lyckade razzior`), h: 'Begär husrannsakan när bevisen räcker. Ta minst fem poäng i beslag.' },
  { k: 'besl', s: 2, g: 'box', n: [5, 20, 50], t: (n) => `Lämna in beslag för ${tal(n)} poäng`, h: 'Ta beslagen under razzian och kör dem till polishuset.' },
  { k: 'laga', s: 2, g: 'wrench', n: [1, 2, 5], t: (n) => (n === 1 ? 'Laga ett klippt larmskåp' : `Laga ${tal(n)} klippta larmskåp`), h: 'Larmcentralen säger till när ett skåp är dött. De sitter på taken.' },
  { k: 'vis', s: 2, g: 'hand', n: [1, 3, 8], t: (n) => (n === 1 ? 'Visitera en kund' : `Visitera ${tal(n)} kunder`), h: 'Kommer någon ur skogen med en påse i handen? Stoppa och fråga var luckan finns.', fran: 1 },
  { k: 'dorr', s: 2, g: 'hammer', n: [1, 3, 8], t: (n) => (n === 1 ? 'Slå in en dörr' : `Slå in ${tal(n)} dörrar`), h: 'Murbräckan finns i förrådet. Den får bara användas under en razzia.' },
  { k: 'tun', s: 2, g: 'stege', n: [1, 1, 2], t: (n) => (n === 1 ? 'Hitta och förstör en tunnel' : 'Hitta och förstör två tunnlar'), h: 'Titta under mattor och bakom bokhyllor under razzian.', fran: 3 },
  { k: 'blaljus', s: 2, g: 'car', e: 'm', n: [1000, 4000, 10000], t: (n) => `Kör ${langd(n)} med blåljus`, h: 'Sätt dig i en polisbil och slå på sirenen.' },
  { k: 'skruv', s: 0, g: 'gun', n: [1, 3, 6], t: (n) => (n === 1 ? 'Skruva på en vapendel' : `Skruva på ${tal(n)} vapendelar`), h: 'Skaffa en del och dra den till vapnet i ryggsäcken.' },
  { k: 'hjalp', s: 0, g: 'heart', n: [1, 2, 5], t: (n) => (n === 1 ? 'Hjälp upp en kompis' : `Hjälp upp en kompis ${tal(n)} gånger`), h: 'Ligger någon i laget på marken? Gå fram och hjälp till innan tiden är ute.' },
];
/** Lönen för ett uppdrag på varje nivå: [rykte eller meriter, kapital]. */
export const LON: [number, number][] = [[12, 5000], [30, 15000], [60, 40000]];
export const uppDef = (k: string): UppDef | undefined => UPPDRAG.find((q) => q.k === k);

/** Efter en hel match: [poäng, del av matchens kapital en gång till]. */
export const SLUT = { vinst: [25, 0.25], oavgjort: [15, 0.1], forlust: [10, 0] } as const satisfies Record<string, readonly [number, number]>;
/** Polisen har inget att lasta på en båt. De får lön för varje poäng i stället. */
export const POLISLON = 600;

export interface Trofe { id: string; n: string; t: string; k: string; antal: number; s: 0 | Sida; g: string; /** titeln man får visa efter namnet */ titel: string }
export const TROFEER: Trofe[] = [
  { id: 'gron', n: 'Gröna fingrar', t: 'Skörda 150 plantor', k: 'skord', antal: 150, s: 1, g: 'leaf', titel: 'Odlaren' },
  { id: 'luft', n: 'Luftburen', t: 'Åk tre kilometer lina', k: 'lina', antal: 3000, s: 1, g: 'arrow', titel: 'Linåkaren' },
  { id: 'tyst', n: 'Inte ett pip', t: 'Råna tio ställen med klippt larm', k: 'tystran', antal: 10, s: 1, g: 'bell', titel: 'Smygaren' },
  { id: 'valv', n: 'Stor växel', t: 'Töm bankvalvet tre gånger', k: 'valv', antal: 3, s: 1, g: 'vault', titel: 'Valvöppnaren' },
  { id: 'miljon', n: 'Miljonär', t: 'Få ut en miljon kronor ur stan', k: 'ut', antal: 1e6, s: 1, g: 'cash', titel: 'Miljonären' },
  { id: 'kiosk', n: 'Kön ringlar', t: 'Ta emot 150 kunder i säljluckan', k: 'kund', antal: 150, s: 1, g: 'users', titel: 'Kioskägaren' },
  { id: 'al', n: 'Hal som en ål', t: 'Skaka av dig polisen 20 gånger', k: 'undan', antal: 20, s: 1, g: 'siren', titel: 'Ålen' },
  { id: 'gruva', n: 'Kallt kapital', t: 'Sälj krypto för 150 000 kr', k: 'krypto', antal: 150000, s: 1, g: 'power', titel: 'Gruvägaren' },
  { id: 'arm', n: 'Lång arm', t: 'Grip 50 misstänkta', k: 'grip', antal: 50, s: 2, g: 'cuffs', titel: 'Griparen' },
  { id: 'jour', n: 'Alltid i tjänst', t: 'Klara 60 utryckningar', k: 'kall', antal: 60, s: 2, g: 'badge', titel: 'Jouren' },
  { id: 'falk', n: 'Falköga', t: 'Samla 400 bevis med drönaren', k: 'drbevis', antal: 400, s: 2, g: 'dron', titel: 'Falkögat' },
  { id: 'stad', n: 'Storstädning', t: 'Genomför 15 lyckade razzior', k: 'razz', antal: 15, s: 2, g: 'shield', titel: 'Städaren' },
  { id: 'knack', n: 'Knack, knack', t: 'Slå in 30 dörrar', k: 'dorr', antal: 30, s: 2, g: 'hammer', titel: 'Dörröppnaren' },
  { id: 'saker', n: 'Ny säkring', t: 'Laga 20 larmskåp', k: 'laga', antal: 20, s: 2, g: 'wrench', titel: 'Elektrikern' },
  { id: 'smed', n: 'Finmekanik', t: 'Skruva på 40 vapendelar', k: 'skruv', antal: 40, s: 0, g: 'gun', titel: 'Vapensmeden' },
  { id: 'liv', n: 'Räddande hand', t: 'Hjälp upp kompisar 25 gånger', k: 'hjalp', antal: 25, s: 0, g: 'heart', titel: 'Livräddaren' },
  { id: 'bygg', n: 'Byggherre', t: 'Sätt upp 1 000 byggdelar', k: 'bygg', antal: 1000, s: 1, g: 'house', titel: 'Byggherren' },
  { id: 'vet', n: 'Veteran', t: 'Spela klart 25 matcher', k: 'match', antal: 25, s: 0, g: 'clock', titel: 'Veteranen' },
  { id: 'seger', n: 'Vinnarskalle', t: 'Vinn 15 matcher', k: 'vinst', antal: 15, s: 0, g: 'trophy', titel: 'Vinnaren' },
];
/** Titlarna i ordning. Numret skickas till de andra i matchen: 0 = visa graden. Lägg nya sist. */
export const TITLAR: string[] = ['', ...TROFEER.map((t) => t.titel)];

/** Kortet som de andra ser: grad som kriminell, grad som polis, titel. */
export type Kort = [number, number, number];
export const KORT0: Kort = [0, 0, 0];
export function stadaKort(v: unknown): Kort { const q = Array.isArray(v) ? v : [], n = (i: number, max: number) => { const x = Math.floor(Number(q[i])); return Number.isFinite(x) ? Math.max(0, Math.min(max, x)) : 0; }; return [n(0, TOPP), n(1, TOPP), n(2, TITLAR.length - 1)]; }
/** Det som står under någons namn: titeln om hen har valt en, annars graden i laget. */
export const visaTitel = (k: Kort | undefined, lag: number): string => (k && k[2] ? TITLAR[k[2]]! : lag === 1 || lag === 2 ? GRADER[lag][k?.[lag - 1] ?? 0]![0] : '');
