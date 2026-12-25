/** Laddar spelets typsnitt innan skyltatlasen ritas. */
import barlow5 from './fonts/barlow-condensed-latin-500-normal.woff2';
import barlow7 from './fonts/barlow-condensed-latin-700-normal.woff2';
import barlow8 from './fonts/barlow-condensed-latin-800-normal.woff2';
import bungee from './fonts/bungee-latin-400-normal.woff2';
import chakra5 from './fonts/chakra-petch-latin-500-normal.woff2';
import chakra7 from './fonts/chakra-petch-latin-700-normal.woff2';
import monoton from './fonts/monoton-latin-400-normal.woff2';
import marker from './fonts/permanent-marker-latin-400-normal.woff2';
import fraktur from './fonts/unifrakturcook-latin-700-normal.woff2';
import yellowtail from './fonts/yellowtail-latin-400-normal.woff2';

export const FONTS: [string, string, Uint8Array][] = [['Barlow Condensed', '500', barlow5], ['Barlow Condensed', '700', barlow7], ['Barlow Condensed', '800', barlow8], ['Bungee', '400', bungee], ['Chakra Petch', '500', chakra5], ['Chakra Petch', '700', chakra7], ['Monoton', '400', monoton], ['Permanent Marker', '400', marker], ['UnifrakturCook', '700', fraktur], ['Yellowtail', '400', yellowtail]];
export async function loadFonts(): Promise<void> {
  await Promise.all(FONTS.map(async ([n, w, d]) => { try { const f = new FontFace(n, d as unknown as BufferSource, { weight: w }); await f.load(); document.fonts.add(f); } catch (e) { console.warn('typsnitt', n, e); } }));
}
