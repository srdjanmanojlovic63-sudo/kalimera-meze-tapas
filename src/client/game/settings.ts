/** Inställningar som sparas på den här datorn. */
import type { Quality } from '../render/gfx.ts';
import { DEFAULT_LOOK, START_LOOK, sanitizeLook, type Look } from '../../shared/data/look.ts';
import { DEFAULT_BINDS, type Action } from './input.ts';

export interface Settings { name: string; look: Look; looks: (Look | null)[]; quality: Quality | 'auto'; fov: number; sens: number; ads: number; invert: boolean; master: number; sfx: number; music: number; amb: number; blood: boolean; shake: number; hud: number; guide: boolean; aimToggle: boolean; crouchHold: boolean; sprintToggle: boolean; fps: boolean; binds: Record<Action, string>; tok: string; server: string; seen: string[]; /** senaste valen på sidan Spela */ val: { team: 1 | 2; mode: 'match' | 'sandbox'; len: string; skill: number; bots: boolean } }
const KEY = 'razzia.v1';
const def = (): Settings => ({ name: '', look: structuredClone(START_LOOK), looks: [null, null, null, null, null, null], quality: 'auto', fov: 68, sens: 1, ads: 0.8, invert: false, master: 0.8, sfx: 1, music: 0.6, amb: 0.8, blood: true, shake: 1, hud: 1, guide: true, aimToggle: false, crouchHold: false, sprintToggle: false, fps: false, binds: { ...DEFAULT_BINDS }, tok: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), server: '', seen: [], val: { team: 1, mode: 'match', len: 'normal', skill: 0, bots: true } });
export function loadSettings(): Settings { const d = def(); try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Settings> | null; if (s) { Object.assign(d, s, { binds: { ...DEFAULT_BINDS, ...s.binds } }); d.look = sanitizeLook(s.look); if (JSON.stringify(d.look) === JSON.stringify(DEFAULT_LOOK)) d.look = structuredClone(START_LOOK); /* aldrig ändrad: få den nya startfiguren */ d.looks = (s.looks ?? []).map((l) => (l ? sanitizeLook(l) : null)); while (d.looks.length < 6) d.looks.push(null); } } catch { /* inget sparat eller spärrat */ } return d; }
export function saveSettings(s: Settings): void { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* spärrat i den här webbläsaren */ } }

// Sparade solospel ligger i IndexedDB (kan vara stora)
const db = (): Promise<IDBDatabase | null> => new Promise((ok) => { try { const r = indexedDB.open('razzia', 1); r.onupgradeneeded = () => r.result.createObjectStore('save'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
export async function putSave(k: string, v: unknown): Promise<boolean> { const d = await db(); if (!d) return false; return new Promise((ok) => { const t = d.transaction('save', 'readwrite'); t.objectStore('save').put(v, k); t.oncomplete = () => ok(true); t.onerror = () => ok(false); }); }
export async function getSave<T>(k: string): Promise<T | null> { const d = await db(); if (!d) return null; return new Promise((ok) => { const r = d.transaction('save').objectStore('save').get(k); r.onsuccess = () => ok((r.result as T) ?? null); r.onerror = () => ok(null); }); }
export async function delSave(k: string): Promise<void> { const d = await db(); d?.transaction('save', 'readwrite').objectStore('save').delete(k); }
