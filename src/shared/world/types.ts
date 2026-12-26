import type { SurfaceMat } from './collide.ts';
import type { TakVag } from './takvag.ts';

export type GroundKind = 'grass' | 'forest' | 'dirt' | 'gravel' | 'sand' | 'rock' | 'asphalt' | 'walk' | 'cobble' | 'field' | 'concrete';

export interface Prop {
  id: number;
  t: string;
  x: number; y: number; z: number;
  r: number;           // yaw
  s: number;           // skala
  v: number;           // variantfrö
  w?: number; h?: number; d?: number; // valfria mått för parametriska props
  c?: number;          // färg
  txt?: string;
  kvar?: number;       // hur mycket av bytet som är kvar, 0–1 (bara bilden)
}

export type BuildingStyle = 'plaster' | 'brick' | 'modern' | 'funkis' | 'falu' | 'villa' | 'boat' | 'ind' | 'church' | 'barn';
export type RoofKind = 'flat' | 'gable' | 'mansard' | 'hip' | 'saw';

export interface ShopFront { side: 'N' | 'E' | 'S' | 'W'; a: number; b: number; kind: string; name: string; c: number }

export interface Building {
  id: number;
  x: number; z: number; w: number; d: number; yaw: number;
  y0: number;          // marknivå
  lift: number;        // våningarna börjar här (över ett öppet bottenplan), annars 0
  floors: number; fh: number; gh: number;
  h: number;           // total höjd till takfot över y0
  style: BuildingStyle; roof: RoofKind; ridge: 'x' | 'z';
  tint: number; trim: number; roofTint: number;
  seed: number;
  shops: ShopFront[];
  name?: string;
}

export type OpeningKind = 'door' | 'gap' | 'win' | 'shop' | 'garage' | 'bars';
export interface Opening { a: number; b: number; y0: number; y1: number; k: OpeningKind }
export interface WallSeg { x0: number; z0: number; x1: number; z1: number; h: number; t: number; op: Opening[]; ext: boolean; tint?: number }

export type ShellKind = 'narlivs' | 'mack' | 'guld' | 'bank' | 'klubb' | 'lager' | 'polis' | 'handel' | 'skrot' | 'gomstalle';
export interface Shell {
  id: number;
  key: string;
  kind: ShellKind;
  name: string;
  x: number; z: number; y: number; yaw: number;
  w: number; d: number; h: number;
  walls: WallSeg[];
  style: BuildingStyle;
  tint: number; trim: number; inTint: number;
  floorMat: 'tiles' | 'wood' | 'concrete' | 'marble' | 'carpet' | 'checker';
  roofed: boolean;     // har eget tak (ingen byggnad ovanpå)
  lights: { x: number; z: number; c: number; i: number }[];
}

export interface Pane { id: number; x: number; z: number; y0: number; y1: number; hw: number; yaw: number; shell: number }
export type LockKind = 'none' | 'locked' | 'vault' | 'police' | 'cell' | 'staff';
export interface DoorDef { id: number; x: number; y: number; z: number; yaw: number; w: number; h: number; look: 'wood' | 'glass' | 'steel' | 'vault' | 'bars' | 'garage'; lock: LockKind; shell: number }

export interface LightDef { x: number; y: number; z: number; c: number; i: number; r: number; k: 'street' | 'neon' | 'window' | 'always' | 'red' }
export interface SignDef { x: number; y: number; z: number; yaw: number; w: number; h: number; txt: string; st: 'neon' | 'script' | 'box' | 'blade' | 'mono' | 'plate' | 'flat'; c: number; c2: number; flick?: boolean; leg?: number }

export interface RoadPath { pts: { x: number; y: number; z: number }[]; w: number; kind: 'asphalt' | 'dirt' }
export interface NavNode { id: number; x: number; z: number; links: number[] }

export interface TreeDef { id: number; x: number; y: number; z: number; s: number; k: 0 | 1 | 2 | 3; r: number } // 0 gran 1 tall 2 björk 3 stadsträd
export interface RockDef { id: number; x: number; y: number; z: number; s: number; k: 'stone' | 'metal'; r: number }
export interface ScrapDef { id: number; x: number; y: number; z: number; r: number }

export interface Village { id: number; key: string; name: string; x: number; z: number; y: number; r: number; shell: number; buyer: { x: number; z: number; yaw: number }; blurb: string }
export interface ExtractPoint { id: number; key: string; name: string; x: number; y: number; z: number; r: number; kind: 'boat' | 'train' | 'plane'; yaw: number }
export interface Clearing { x: number; z: number; y: number; r: number }

export interface LootSpot { x: number; y: number; z: number; r: number; k: 'trash' | 'crate' | 'tool' | 'weapon' | 'tech'; /** bottar letar inte här */ nb?: boolean }
export interface CarSpot { x: number; z: number; yaw: number; k: string; c?: number; lock?: boolean }
export interface PedPath { pts: { x: number; z: number }[] }
export interface NpcSpot { x: number; y: number; z: number; yaw: number; k: 'clerk' | 'guard' | 'dealer' | 'buyer' | 'desk' | 'dancer' | 'bartender' | 'seller' | 'ped'; shell: number; key: string }

export interface Wire { ax: number; ay: number; az: number; bx: number; by: number; bz: number }

export interface HeistPoint {
  id: number; key: string; shell: number;
  k: 'register' | 'safe' | 'display' | 'vault' | 'crates' | 'goldrack' | 'evidence';
  x: number; y: number; z: number; r: number;
}

export interface MapData {
  seed: number;
  half: number;
  step: number;
  n: number;
  heights: Float32Array;
  ground: Uint8Array;     // GroundKind-index per rutnätspunkt (1 m)
  gn: number;
  roads: RoadPath[];
  nav: NavNode[];
  buildings: Building[];
  shells: Shell[];
  panes: Pane[];
  doors: DoorDef[];
  props: Prop[];
  lights: LightDef[];
  signs: SignDef[];
  trees: TreeDef[];
  rocks: RockDef[];
  scraps: ScrapDef[];
  villages: Village[];
  extracts: ExtractPoint[];
  clearings: Clearing[];
  loot: LootSpot[];
  cars: CarSpot[];
  peds: PedPath[];
  npcs: NpcSpot[];
  wires: Wire[];
  poles: { x: number; y: number; z: number }[];
  heists: HeistPoint[];
  spawns: { police: { x: number; y: number; z: number; yaw: number }[]; crime: { x: number; y: number; z: number; yaw: number }[] };
  cells: { x: number; y: number; z: number }[];
  hq: { armory: P; evidence: P; board: P; garage: P & { yaw: number } };
  hideout: { x: number; y: number; z: number; stash: P; bed: P; bench: P };
  dealer: P;
  /** Där man kan byta kläder: gömställets garderob, klädbutiken och polisens skåp. t = vilket lag, v = halva bredden */
  klad: (P & { t: 1 | 2; n: string; pris: number; v: number })[];
  blocks: { x0: number; z0: number; x1: number; z1: number }[];
  /** Taken och vägarna mellan dem */ tak: TakVag;
}
export interface P { x: number; y: number; z: number }

export const GROUNDS: GroundKind[] = ['grass', 'forest', 'dirt', 'gravel', 'sand', 'rock', 'asphalt', 'walk', 'cobble', 'field', 'concrete'];
export const GROUND_SOUND: Record<GroundKind, SurfaceMat> = {
  grass: 'grass', forest: 'grass', dirt: 'dirt', gravel: 'dirt', sand: 'sand', rock: 'stone', asphalt: 'stone', walk: 'stone', cobble: 'stone', field: 'dirt', concrete: 'stone',
};
