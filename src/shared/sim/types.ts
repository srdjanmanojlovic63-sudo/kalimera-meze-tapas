/** Datatyper för simuleringen. Allt här är ren data – ingen logik. */
import type { Look } from '../data/look.ts';
import type { Input, MoveState } from './move.ts';
import type { Dep, Piece } from './building.ts';

export interface Item { k: string; n: number; /** laddning, hållbarhet eller mängd */ d?: number; /** gener eller märkning */ m?: string }
export type Slot = Item | null;
export const CIV = 0, CRIME = 1, COP = 2, GUARD = 3;
export type Team = 0 | 1 | 2 | 3;
export type ActorKind = 'pl' | 'ped' | 'clerk' | 'guard' | 'dealer' | 'buyer' | 'desk' | 'dancer' | 'bartender' | 'seller' | 'elk';
export const OK = 0, DOWN = 1, DEAD = 2, JAIL = 3;

/** Platser i ett förråd: 0–5 bälte, 6–29 ryggsäck, 30 väst, 31 mask, 32 väska, 33–44 väskans extra platser. */
export const BELT = 6, MAIN = 30, S_VEST = 30, S_MASK = 31, S_BAG = 32, XTRA = 33, INV = 45;

export interface Act { k: string; id: number; t: number; dur: number; x: number; z: number; label: string; arg?: number }
export interface Sitter { id: number; x: number; y: number; z: number; yaw: number; bx: number; by: number; bz: number; t: number; /** har stått still sedan man satte sig */ still: boolean }
export interface CraftJob { r: number; n: number; t: number }
export interface Stats { down: number; deaths: number; arr: number; earn: number; seized: number; built: number; heist: number }

export interface Actor {
  id: number; kind: ActorKind; team: Team; name: string; look: Look; bot: boolean; slot: number; key: string;
  mv: MoveState; yaw: number; pitch: number; ay: number; ap: number; b: number; pb: number;
  hp: number; arm: number; st: number; stT: number; stun: number; flash: number; bleed: number; hurtT: number;
  inv: Slot[]; sel: number; cool: number; rel: number; spread: number; swing: number; swingK: string; draw: number; ads: number;
  q: Input[]; seq: number; idle: number; hist: number[]; act: Act | null; car: number; seat: number;
  wanted: number; wantT: number; seenT: number; /** sekunder som polisen haft ögonen på en under jakten */ hunt: number; mask: boolean; hands: boolean; cuffs: number;
  craft: CraftJob[]; open: number; bed: number; stats: Stats; emote: number; emT: number; /** sitsen man sitter på, och var man stod innan */ sits: Sitter | null; /** när masken senast åkte av eller på */ maskT: number; /** kläderna man håller på att byta till */ nyk: number[] | null; /** när man senast körde omkull saker på gatan */ vard: number[]; lamp: boolean; lastHit: number; lastHitT: number;
  noise: number; protect: number; fx: number; /** en bot som ska klättra. Människor får alltid */ kl?: boolean; /** gången man var i förra steget */ tn?: number; /** när en reglad lucka får nämnas igen */ lucT?: number; /** drönaren man flyger just nu */ dr?: number;
  /** NPC-tillstånd */ npc: NpcState | null; ai: unknown; gone: boolean; speedM: number; food: number;
}
export interface NpcState { home: { x: number; y: number; z: number; yaw: number }; shell: number; path: number; pi: number; dir: number; mood: number; t: number; fx: number; fz: number; tgt: number; robbed: number; talk: number; hold: number }

export type ContK = 'bag' | 'loot' | 'trunk' | 'dep' | 'evid' | 'stash';
export interface Cont { id: number; k: ContK; x: number; y: number; z: number; yaw: number; s: Slot[]; lk?: string; t: number; ref?: number; team: Team; /** beslagsväska */ ev?: boolean; /** bottar letar inte här */ nb?: boolean }

export interface Plant { g: string; gr: number; w: number; hp: number; x: boolean; f: number }
export interface DepS extends Dep {
  s: Slot[] | null; pl: (Plant | null)[] | null; wtr: number; p: number; t: number; cn: number[]; net: number; heat: number; coin: number; chg: number; code: number; hurt: number; dose: number; /** tunnellucka: grävda meter härifrån, och om polisen har hittat den */ dug?: number; hitt?: boolean; /** panikknapp: det den släckte */ av?: number[]; /** rörpost: vart rören går, vad som åker i dem just nu ('' = stilla) och när något senast åkte */ rr?: number[]; rk?: string[]; rt?: number[]; /** dörröppnare: den håller dörren öppen */ opp?: boolean; /** säljlucka */ ku?: LuckS;
}
/** Säljluckans egna uppgifter. n = kunder hittills, sum = sålt för, st = läget (se data/kund.ts), pa = kunder på väg just nu. sp, nej och prov är klockslag: skrämda av polis till, ingen väg fram till, inget nytt provköp före. miss = försök i rad utan väg. */
export interface LuckS { n: number; sum: number; st: number; pa: number; sp: number; nej: number; prov: number; miss: number }
export interface PieceS extends Piece { team: Team; hurt: number }

export interface Car {
  id: number; k: string; col: number; x: number; y: number; z: number; yaw: number; pitch: number; roll: number; vx: number; vy: number; vz: number; yr: number; steer: number; gr: boolean;
  hp: number; seats: number[]; lock: boolean; siren: boolean; lights: boolean; team: Team; cont: number; home: { x: number; z: number; yaw: number }; q: Input[]; seq: number; idle: number; own: number; flat: boolean; t: number; hit: number; engine: boolean; horn: boolean; thr: number; hist: number[]; ev?: boolean; burn: number;
}

export interface DoorS { open: boolean; lock: boolean; hp: number; t: number; amt: number }
export interface HeistS { st: number; cool: number; amt: number; by: number }
export interface VillageS { rep: number; dem: Record<string, number>; warn: number; order: { k: string; n: number; bonus: number; t: number } | null; orderT: number; stock: Record<string, number>; sold: number }
export interface Base { id: number; x: number; y: number; z: number; r: number; ev: number; hot: number; smell: number; pow: number; state: 'none' | 'ready' | 'wait' | 'raid' | 'cool'; t: number; seized: number; scan: number; ox: number; oz: number; imm: number; /** när huset började byggas */ born: number; src: Record<string, number>; /** poäng som datorstyrda poliser har tagit i den här razzian */ av?: number }
export interface Extract { st: 'idle' | 'called' | 'here' | 'cool'; t: number; by: number; sum: number }
export interface Call { id: number; k: string; x: number; y: number; z: number; t: number; txt: string; npc: number; shell: number }
export interface Alarm { shell: number; t: number; jam: number; told: boolean; /** skåpet är klippt: ingen siren */ tyst?: boolean }
export interface Thrown { id: number; k: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; own: number; stuck: number; team: Team }
/** Det i drönaren som både servern och klienten räknar på. */
export interface DronKropp { x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; pitch: number }
/** En drönare. st: 0 flyger, 1 på väg hem, 2 går ner där den är, 3 står på marken, 4 faller. */
export interface Dron extends DronKropp {
  id: number; own: number; team: Team; /** platsen i bältet den togs ur */ slot: number; hp: number; /** batteri 0–100 */ bat: number; lamp: boolean; /** värmebild */ varm: boolean; st: number; /** signalstyrka 0–1 */ sig: number; t: number; /** där den startade */ hx: number; hy: number; hz: number;
  /** autopilotens mål för datorstyrda förare: mitten, höjden över havet, varvets radie, första vinkeln, höjden över marken och tiden på plats */ mal: { x: number; y: number; z: number; r: number; v: number; h: number; t: number } | null; hinder: number; pingT: number; /** de som redan har hört den */ varn: number[];
  /** det kameran ser just nu: [id, 0 syns | 1 värme | 2 person] */ fynd: number[][]; /** bevisen mot huset i bild, −1 = inget hus */ ev: number; /** kameran kan inte ge mer bevis mot det huset */ full?: boolean; hist: number[];
}
export interface Fire { id: number; x: number; y: number; z: number; t: number; own: number; r: number }
export interface Smoke { id: number; x: number; y: number; z: number; t: number }

/** Händelse som ska till klienterna. to = bara en spelare, tm = bara ett lag, r = hörs/ses inom r meter från x,z. */
export interface Ev { e: string; to?: number; tm?: number; not?: number; x?: number; y?: number; z?: number; r?: number; [k: string]: unknown }
export type Tone = 'info' | 'good' | 'bad' | 'money' | 'cop' | 'crime';
export interface MatchState { mode: 'match' | 'sandbox'; days: number; target: number; pts: [number, number, number]; over: number; overT: number; washed: number; seized: number; arrests: number; started: number }
