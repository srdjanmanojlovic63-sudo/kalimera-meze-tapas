/** Ritar alla skyltar, affischer och graffiti till en gemensam texturatlas. */
import * as THREE from 'three';

export interface SignReq { txt: string; st: string; w: number; h: number; c: number; c2: number }
export interface AtlasRect { u0: number; v0: number; u1: number; v1: number }

const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const light = (c: number, k: number) => { const f = (s: number) => Math.round(((c >> s) & 255) + (255 - ((c >> s) & 255)) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };

export class SignAtlas {
  size = 4096;
  cv: HTMLCanvasElement;
  cx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  /** Alla lediga rutor, så stora de kan bli (de får gå omlott). Varje ny bild läggs i den minsta som räcker. */
  private fria: { x: number; y: number; w: number; h: number }[] = [{ x: 0, y: 0, w: 4096, h: 4096 }];
  private cache = new Map<string, AtlasRect>();

  constructor() {
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = this.size;
    this.cx = this.cv.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.NoColorSpace; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
  }

  /** Letar upp en ledig ruta med 4 bildpunkters kant runt om. Null när det är fullt. */
  alloc(w: number, h: number): { x: number; y: number } | null {
    w = Math.ceil(w) + 8; h = Math.ceil(h) + 8; type Ruta = { x: number; y: number; w: number; h: number }; let bi: Ruta | null = null, ba = 1e12, bk = 0;
    for (const f of this.fria) { if (f.w < w || f.h < h) continue; const a = f.w * f.h, k = Math.min(f.w - w, f.h - h); if (a < ba || (a === ba && k < bk)) { ba = a; bk = k; bi = f; } }
    if (!bi) return null;
    const { x, y } = bi, kvar: Ruta[] = [], ny: Ruta[] = [], inuti = (a: Ruta, b: Ruta) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
    for (const f of this.fria) {
      if (x >= f.x + f.w || x + w <= f.x || y >= f.y + f.h || y + h <= f.y) { kvar.push(f); continue; }
      if (x > f.x) ny.push({ x: f.x, y: f.y, w: x - f.x, h: f.h }); if (x + w < f.x + f.w) ny.push({ x: x + w, y: f.y, w: f.x + f.w - x - w, h: f.h });
      if (y > f.y) ny.push({ x: f.x, y: f.y, w: f.w, h: y - f.y }); if (y + h < f.y + f.h) ny.push({ x: f.x, y: y + h, w: f.w, h: f.y + f.h - y - h });
    }
    ny.forEach((u, i) => { if (u.w < 24 || u.h < 20 || kvar.some((k) => inuti(u, k)) || ny.some((k, j) => j > i && inuti(u, k))) return; kvar.push(u); });
    this.fria = kvar; return { x: x + 4, y: y + 4 };
  }

  /** Reserverar en yta och ritar i den med lokala koordinater 0..w, 0..h. */
  draw(key: string, w: number, h: number, f: (c: CanvasRenderingContext2D, w: number, h: number) => void): AtlasRect {
    const hit = this.cache.get(key); if (hit) return hit;
    /* får bilden inte plats ritas den mindre: hellre lite suddig än ovanpå en annan skylt */
    let k = 1, p = this.alloc(w, h); while (!p && k > 0.2) { k *= 0.75; p = this.alloc(w * k, h * k); } if (k < 1) console.warn('skyltatlas full', key, k.toFixed(2)); p ??= { x: 4, y: 4 };
    const c = this.cx, W = w * k, H = h * k; c.save(); c.translate(p.x, p.y); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.scale(k, k); f(c, w, h); c.restore();
    const S = this.size, r = { u0: p.x / S, v0: 1 - (p.y + H) / S, u1: (p.x + W) / S, v1: 1 - p.y / S };
    this.cache.set(key, r); this.tex.needsUpdate = true;
    return r;
  }

  get(s: SignReq): AtlasRect {
    const k = Math.max(s.w, s.h), ppm = Math.min(900 / k, Math.max(240, Math.min(640, 130 / k)) /* små skyltar ses på nära håll */, Math.max(96, 300 / k)) * (s.w * s.h > 14 ? 0.8 : 1), W = Math.round(s.w * ppm), H = Math.round(s.h * ppm);
    return this.draw(`${s.txt}|${s.st}|${W}|${H}|${s.c}|${s.c2}`, W, H, (c, w, h) => {
      const vertical = h > w * 1.6; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const fit = (font: string, txt: string, mw: number, mh: number) => { let px = mh; c.font = font.replace('$', String(px)); const m = c.measureText(txt).width; if (m > mw) px *= mw / m; c.font = font.replace('$', px.toFixed(1)); return px; };
      const neonText = (font: string, txt: string, x: number, y: number, mw: number, mh: number, col: number) => {
        const px = fit(font, txt, mw, mh); c.lineWidth = Math.max(2, px * 0.055);
        c.shadowColor = css(col, 1); c.shadowBlur = px * 0.35; c.strokeStyle = css(col, 0.55); c.strokeText(txt, x, y); c.shadowBlur = px * 0.14; c.fillStyle = css(light(col, 0.35)); c.fillText(txt, x, y); c.shadowBlur = 0; c.fillStyle = css(light(col, 0.82)); c.lineWidth = Math.max(1, px * 0.02); c.globalAlpha = 0.85; c.fillText(txt, x, y); c.globalAlpha = 1;
      };
      if (s.st === 'graverad') { fit('600 $px Georgia, "Times New Roman", serif', s.txt, w * 0.96, h * 0.86); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(s.txt, w / 2 - h * 0.02, h * 0.5); c.fillStyle = css(s.c); c.fillText(s.txt, w / 2, h * 0.53); return; }
      if (s.st === 'neon') neonText('700 $px "Barlow Condensed"', s.txt, w / 2, h * 0.54, w * 0.93, h * 0.86, s.c);
      else if (s.st === 'script') neonText('$px Yellowtail', s.txt, w / 2, h * 0.52, w * 0.9, h * 0.9, s.c);
      else if (s.st === 'mono') neonText('$px Monoton', s.txt, w / 2, h * 0.55, w * 0.94, h * 0.72, s.c);
      else if (s.st === 'blade') {
        if (vertical) { const n = s.txt.length, step = h / (n + 0.3); for (let i = 0; i < n; i++) neonText('800 $px "Barlow Condensed"', s.txt[i]!, w / 2, step * (i + 0.7), w * 0.86, step * 1.0, s.c); }
        else neonText('800 $px "Barlow Condensed"', s.txt, w / 2, h * 0.53, w * 0.88, h * 0.72, s.c);
      } else if (s.st === 'box') {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, css(light(s.c, 0.15))); g.addColorStop(1, css(s.c)); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = css(s.c2, 0.85); c.lineWidth = h * 0.045; c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
        fit(s.c2 === 0x201510 ? '$px Bungee' : '800 $px "Barlow Condensed"', s.txt, w * 0.86, h * (s.c2 === 0x201510 ? 0.6 : 0.8)); c.fillStyle = css(s.c2); c.fillText(s.txt, w / 2, h * 0.55);
      } else { // plate / flat
        if (s.st === 'plate' && s.c === 0xffd23a) { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = h * 0.08; c.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); fit('$px Bungee', s.txt, w * 0.8, h * 0.6); c.fillStyle = '#111'; c.fillText(s.txt, w / 2, h * 0.56); return; }
        const px = fit(s.st === 'flat' || s.st === 'ren' ? '$px Bungee' : '700 $px "Barlow Condensed"', s.txt, w * 0.92, h * 0.82); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillText(s.txt, w / 2 + px * 0.04, h * 0.55 + px * 0.05); c.fillStyle = css(s.c); c.fillText(s.txt, w / 2, h * 0.55);
        if (s.st === 'flat') { c.globalCompositeOperation = 'destination-out'; /* slitage: små flagor och lodräta repor */ for (let i = 0, n = Math.min(420, Math.round((w / h) * 70)); i < n; i++) { const repa = Math.random() < 0.3, q = h * (0.005 + Math.random() ** 4 * 0.026); c.fillStyle = `rgba(0,0,0,${0.2 + Math.random() * 0.6})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, repa ? Math.max(0.6, q * 0.3) : q, repa ? h * (0.04 + Math.random() * 0.16) : q * (0.6 + Math.random() * 0.9), repa ? (Math.random() - 0.5) * 0.3 : Math.random() * 3, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; }
      }
    });
  }

  /** Graffiti: tag i flera lager med kontur. */
  graffiti(i: number, w: number, h: number): AtlasRect {
    const T = ['NORR', 'ACAB?', 'BLÄCK', 'KUNGEN', 'FRITT', 'RAZZIA', 'SKUGGAN', '08 VEM', 'HAMN BOYS', 'NATTEN'], C = [[0xff3f8a, 0x2a0f3a], [0x35e0c8, 0x0d2a3a], [0xffc93a, 0x7a1f1f], [0x7aff5a, 0x123a1a], [0xff6a2a, 0x2a1030], [0x8a7bff, 0x15104a]];
    return this.draw(`gr${i}`, 512, 240, (c, W, H) => {
      const t = T[i % T.length]!, [a, b] = C[(i * 7) % C.length]! as [number, number]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.translate(W / 2, H / 2); c.rotate(-0.06 + ((i % 5) - 2) * 0.03);
      for (let k = 0; k < 40; k++) { c.fillStyle = css(a, 0.05); c.beginPath(); c.arc((Math.sin(k * 12.9) * W) / 2.4, (Math.cos(k * 7.1) * H) / 3, 20 + (k % 5) * 9, 0, 7); c.fill(); }
      let px = 170; const f = i % 3 === 0 ? '"Permanent Marker"' : i % 3 === 1 ? 'Bungee' : 'UnifrakturCook'; c.font = `${px}px ${f}`; const m = c.measureText(t).width; if (m > W * 0.86) px *= (W * 0.86) / m; c.font = `${px}px ${f}`;
      c.strokeStyle = css(b); c.lineWidth = px * 0.26; c.strokeText(t, px * 0.05, px * 0.06); c.strokeStyle = '#f7f2e8'; c.lineWidth = px * 0.13; c.strokeText(t, 0, 0); const g = c.createLinearGradient(0, -px / 2, 0, px / 2); g.addColorStop(0, css(light(a, 0.45))); g.addColorStop(0.55, css(a)); g.addColorStop(1, css(b)); c.fillStyle = g; c.fillText(t, 0, 0); c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 7; k++) c.fillRect(-W * 0.36 + k * W * 0.12, -px * 0.27 + (k % 3) * 6, 14, 5);
      c.fillStyle = css(a, 0.8); for (let k = 0; k < 6; k++) c.fillRect(-W * 0.3 + k * W * 0.115, px * 0.25, 4, 20 + ((k * 37) % 40));
    });
  }
}
