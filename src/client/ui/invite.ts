/** Rutorna där kompisar kopplar ihop sig med varsin kod. Används i väntrummet, i pausmenyn och på sidan Online. */
import type { HostLink } from '../game/link.ts';
import { btn, h } from './dom.ts';

/** Kopierar text. Ger falskt om webbläsaren säger nej, och då är texten i alla fall markerad. */
export async function copy(t: string, f?: HTMLTextAreaElement): Promise<boolean> { try { await navigator.clipboard.writeText(t); return true; } catch { f?.focus(); f?.select(); try { return document.execCommand('copy'); } catch { return false; } } }
/** Fält för en lång kod. */
export function area(label: string, hint = '', ro = false): HTMLTextAreaElement { const a = h('textarea', 'fld kod' + (ro ? ' ro' : '')); a.rows = 3; a.readOnly = ro; a.placeholder = hint; a.spellcheck = false; a.autocomplete = 'off'; a.setAttribute('aria-label', label); if (ro) a.addEventListener('focus', () => a.select()); return a; }
export function copyBtn(f: HTMLTextAreaElement, label = 'Kopiera koden'): HTMLButtonElement { const b = btn(label, () => { void copy(f.value, f).then((ok) => { const s = b.querySelector('span')!; s.textContent = ok ? 'Kopierad' : 'Tryck Ctrl+C'; setTimeout(() => { s.textContent = label; }, 2200); }); }, 'pri', 'save'); return b; }
const step = (n: number, t: string) => h('p', 'st', h('b', 'num', n), h('span', '', t));

/** Värdens ruta: koden ut och svaret in. En kod per kompis. */
export function inviteBox(l: HostLink, tick: (k: string) => void, close: () => void): HTMLElement {
  const out = area('Inbjudan', '', true), inn = area('Svar från din kompis', 'Klistra in svaret här'), st = h('p', 'note'), cp = copyBtn(out); out.value = 'Gör en kod …'; cp.disabled = true; let done = false; const say = (t: string) => { st.textContent = t; };
  l.invite().then((i) => { out.value = i.code; cp.disabled = false; i.change = () => { if (i.state === 'kopplar') say('Kopplar upp …'); else if (i.state === 'klar' && !done) { done = true; say('Klart! Din kompis är med.'); tick('stamp'); setTimeout(close, 1500); } else if (i.state === 'fel') say('Datorerna hittade inte varandra. Pröva tvärtom, så att din kompis är värd. Annars finns START-WINDOWS i spelmappen.'); }; }).catch((e: unknown) => { out.value = ''; say(String((e as Error)?.message ?? e)); });
  inn.addEventListener('input', () => { if (inn.value.trim().length < 40) { say(''); return; } void l.accept(inn.value).then((r) => { if (typeof r === 'string') say(r); }); });
  return h('div', 'box inv', h('div', 'ih', h('h3', 'cap', 'Bjud in en kompis'), btn('Stäng', close, 'sm', 'x')), step(1, 'Skicka koden till din kompis. Varje kompis behöver en egen.'), out, h('div', 'join', cp), step(2, 'Din kompis klistrar in den under Online och får ett svar. Klistra in svaret här.'), inn, st, h('p', 'dim', 'Koden innehåller din dators adress på nätet. Skicka den bara till någon du känner.'));
}
