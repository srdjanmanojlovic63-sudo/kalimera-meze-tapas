/** Protokollet mellan spel och klient. Allt är små JSON-meddelanden – samma i arbetstråden (solo) och över nätet. */
import type { Look } from '../data/look.ts';
import type { ContK, Team } from '../sim/types.ts';

export const PROTO = 15;
/** Flaggor för en gestalt. */
export const AF = { mask: 1, vest: 2, vest2: 4, bag: 8, hands: 16, stun: 32, lamp: 64, aim: 128, rel: 256, air: 512, swim: 1024, sprint: 2048, climb: 4096, flash: 8192, safe: 16384, wanted: 32768, use: 65536, fire: 131072, stege: 262144, lina: 524288 };
/** Flaggor för en drönare. */
export const DF = { lamp: 1, varm: 2, mark: 4, faller: 8, hem: 16 };
export const CF = { siren: 1, lights: 2, horn: 4, engine: 8, flat: 16, brake: 32, burn: 64, dead: 128, lock: 256, air: 512 };

export interface Hello { t: 'hello'; v: number; name: string; look: Look; team: 0 | 1 | 2; tok: string; room?: string; opt?: RoomOpt; save?: unknown }
export interface RoomOpt { mode: 'match' | 'sandbox'; days: number; target: number; size: number; bots: boolean; seed?: number; /** ensam mot bottar */ solo?: boolean; skill?: number; /** syns i listan över öppna rum */ pub?: boolean }
/** Väntrummet innan matchen börjar. */
export interface LobbyP { id: number; name: string; team: 1 | 2; ready: boolean; me: boolean; host: boolean; look: Look }
export interface LobbyMsg { t: 'lobby'; code: string; opt: RoomOpt; players: LobbyP[]; host: boolean; tok: string }
export interface RoomRow { code: string; n: number; of: number; on: boolean; mode: string; host: string }

/** [id,x,y,z,yaw,ay,ap,vx,vz,flaggor,tillstånd,föremål,huk,handling,emote,bil,plats,slag] */
export type ActorRow = [number, number, number, number, number, number, number, number, number, number, number, string, number, string, number, number, number, number];
/** [id,x,y,z,yaw,pitch,roll,vx,vz,styr,flaggor,hp 0–100] */
export type CarRow = [number, number, number, number, number, number, number, number, number, number, number, number];
export interface ActorInfo { id: number; kind: string; team: Team; name: string; look: Look; bot: boolean; slot: number; key?: string }
export interface CarInfo { id: number; k: string; col: number; team: Team; seats: number[]; cont: number; /** låst */ lk?: 1 }
export interface PieceInfo { id: number; k: string; x: number; y: number; z: number; yaw: number; g: number; hp: number; st: number; h?: number; team: Team }
export interface PlantInfo { g: string; gr: number; w: number; hp: number; f: number }
export interface DepInfo { id: number; k: string; x: number; y: number; z: number; yaw: number; hp: number; team: Team; on: boolean; own: number; txt?: string; v?: number; pid?: number; p: number; pl?: (PlantInfo | null)[]; wtr?: number; chg?: number; cn?: number[]; heat?: number; coin?: number; /** innehåll i maskiner, och material i det egna lagets skåp och lådor */ n?: Record<string, number>; job?: number; net?: [number, number]; /** tunnellucka: luckan i andra änden och hela meter grävda härifrån (bara för det egna laget) */ lk?: number; dug?: number; /** vapenvägg: vad som hänger på varje krok, '' = tom */ sk?: string[]; /** rörpost: vart rören går, och vad som åker i vart och ett ('' = stilla) */ rr?: number[]; rk?: string[]; /** egen säljlucka: kunder hittills, sålt för, rykte i procent och läget (data/kund.ts) */ ku?: [number, number, number, number] }
export interface ContInfo { id: number; k: ContK; x: number; y: number; z: number; yaw: number; lk?: string; full: boolean; ev?: boolean }
export type SlotRow = 0 | [string, number, (number | null)?, string?];
export interface Hint { k: string; id: number; label: string; dur: number; x: number; y: number; z: number; bad?: boolean; sub?: string }
export interface MeRow { s: number; m: number[]; mod: [number, number, number, number, number]; hp: number; arm: number; st: number; stT: number; stun: number; flash: number; act: [string, string, number, number] | 0; rel: number; w: number; wt: number; car: number; seat: number; sel: number; c?: number[]; food: number; prot: number; bl: number; /** gången man är nere i: nummer, båda luckorna (x y z), grävt från var ände, reglade luckor */ tn?: number[]; /** drönaren man flyger */ dr?: DronInfo }
/** Den egna drönaren: läge och fart, batteri 0–100, signal 0–1, skick 0–1, bevis mot huset i bild (−1 = inget hus, full = kameran ger inget mer) och det kameran ser just nu. */
export interface DronInfo { id: number; m: number[]; bat: number; sig: number; hp: number; ev: number; full?: 1; f: number[][] }
/** [id,x,y,z,yaw,pitch,flaggor,lag] */
export type DronRow = [number, number, number, number, number, number, number, number];
export interface TeamRow { id: number; name: string; hp: number; st: number; w: number; x: number; z: number; car: number; bot: boolean }
export interface VillageInfo { rep: number; dem: Record<string, number>; warn: number; order: { k: string; n: number; bonus: number; t: number } | null; stock?: Record<string, number> }
export interface BaseInfo { id: number; x: number; z: number; r: number; ev: number; state: string; t: number; src: Record<string, number>; smell?: number; pow?: number; hot?: number }
export interface EcoInfo { rate: number; hist: number[]; coins: number; vil: VillageInfo[]; ext: { st: string; t: number; sum: number }[]; bases: BaseInfo[]; budget: number; calls: { id: number; k: string; x: number; z: number; txt: string; t: number }[]; /** d = sekunder tills polisen får veta (bara tjuvarna ser det), q = ingen siren */ alarms: { shell: number; t: number; d?: number; q?: 1 }[]; /** klippta larmskåp, v = polisen har märkt det */ larm: { shell: number; t: number; v: number }[]; van: { car: number; st: number; t: number } | null; jam: { x: number; z: number; t: number }[] }
export interface ScoreRow { id: number; name: string; team: Team; bot: boolean; down: number; deaths: number; arr: number; earn: number; seized: number; built: number; heist: number; ping: number }
export interface WorldRow { t: number; day: number; hour: number; rain: number; wet: number; cloud: number; pts: [number, number]; over: number; days: number; target: number; mode: string; left: number; paused?: boolean }

export interface Welcome { t: 'welcome'; v: number; id: number; room: string; team: Team; opt: RoomOpt; tok: string; T: number }
export interface Snap { t: 's'; T: number; me: MeRow; A?: ActorRow[]; xA?: number[]; V?: CarRow[]; xV?: number[]; O?: [number, string, number, number, number][]; F?: [number, number, number, number, number, number][]; /** drönare i närheten */ N?: DronRow[]; /** varma saker i värmebilden: x, y, z, styrka */ H?: number[][]; e?: Record<string, unknown>[]; d?: [string, number, unknown][]; W?: WorldRow; inv?: SlotRow[]; craft?: { q: [number, number, number][]; wb: number }; cont?: { id: number; k: string; n: string; s: SlotRow[]; ok?: string } | 0; hint?: Hint | 0; team?: TeamRow[]; eco?: EcoInfo; score?: ScoreRow[] }
export type ToClient = Welcome | Snap | { t: 'err'; txt: string } | LobbyMsg | { t: 'chat'; from: string; team: Team; txt: string; all: boolean } | { t: 'saved'; data: unknown } | { t: 'pong'; n: number };
export type InputRow = [number, number, number, number, number, number, number, number, number];
export type ToServer = Hello | { t: 'i'; i: InputRow[] } | { t: 'c'; c: string; a: unknown[] } | { t: 'chat'; txt: string; all?: boolean } | { t: 'ping'; n: number } | { t: 'pause'; on: boolean } | { t: 'save' } | { t: 'look'; look: Look } | { t: 'team'; team: 1 | 2 } | { t: 'ready'; on: boolean } | { t: 'opt'; opt: Partial<RoomOpt> } | { t: 'start' } | { t: 'again' } | { t: 'debug'; c: string; a: unknown[] };
