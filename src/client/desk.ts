/** När spelet ligger på en publicerad sida kan det installeras som en egen app på datorn. Gör ingenting någon annanstans. */
type State = 'available' | 'installed' | 'unavailable';
interface Desk { install?: { state(): Promise<State>; request(): Promise<string>; open?(): Promise<string> }; app?: { dock: { setIcon(png: string): Promise<unknown> } } }

/** Appens ikon: loggans klyvning på svart botten. */
function icon(): string {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; const g = (a: string, b: string) => { const q = x.createLinearGradient(0, 40, 0, 216); q.addColorStop(0, a); q.addColorStop(1, b); return q; }; const poly = (f: CanvasGradient | string, ...p: number[]) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i]!, p[i + 1]!); x.fill(); };
  x.fillStyle = '#0b1216'; x.beginPath(); x.roundRect(8, 8, 240, 240, 52); x.fill(); poly(g('#ffd23c', '#ff4a26'), 48, 56, 176, 56, 92, 200, 48, 200, 48, 176, 118, 84, 48, 84); poly(g('#7db8ff', '#1747b8'), 192, 56, 208, 56, 208, 80, 138, 172, 208, 172, 208, 200, 108, 200); return c.toDataURL('image/png');
}

/** offer får en funktion när "Installera på datorn" ska visas, annars händer inget. */
export async function desk(offer: (label: string, go: () => Promise<boolean>) => void): Promise<void> {
  const c = (window as unknown as { claude?: { use?(n: string): Promise<unknown> } }).claude; if (!c?.use) return;
  try {
    const d = (await c.use('desktop')) as Desk | null; if (!d) return; if (d.app) { await d.app.dock.setIcon(icon()); return; }
    const I = d.install, s = await I?.state(); if (I && s === 'available') offer('Installera på datorn', () => I.request().then((r) => r === 'installed')); else if (I?.open && s === 'installed') offer('Öppna appen', () => I.open!().then((r) => r === 'opened'));
  } catch (e) { console.info('Appen kan inte installeras här', e); }
}
