/** Startar spelet: laddar, visar menyn, kör matcher och tar hand om allt runt omkring. */
import { getMap } from '../shared/world/map.ts';
import { PROTO, type Hello, type RoomOpt, type ToClient } from '../shared/net/proto.ts';
import { Game } from './game/game.ts';
import { Input2 } from './game/input.ts';
import { HostLink, PeerLink, WorkerLink, WsLink, type Link } from './game/link.ts';
import { Reply } from './game/p2p.ts';
import { getSave, loadSettings, putSave, saveSettings } from './game/settings.ts';
import { Sfx } from './game/sfx.ts';
import { atelje } from './char/atelje.ts';
import { desk } from './desk.ts';
import { loadFonts } from './fonts.ts';
import { Gfx, type Quality } from './render/gfx.ts';
import { buildIcons } from './ui/icons3d.ts';
import { Ingame } from './ui/ingame.ts';
import { mapImage } from './ui/mapview.ts';
import { Menu, type HostSave, type SaveHead } from './ui/menu.ts';
import { Portraits } from './ui/portrait.ts';
import { Stage } from './ui/stage.ts';
import { btn, h, set as fill } from './ui/dom.ts';
import css from './ui/style.css';

const $ = (id: string) => document.getElementById(id)!;
const TIPS = ['Lägg verktygslådan först när grunden står. Utan den ruttnar huset sakta.', 'Plantor korsar sig med grannarna. Två bra bredvid en dålig gör den dåliga bättre.', 'Kolfilter i taket håller lukten inne. Lukt är polisens bästa ledtråd.', 'Med en rörpump och en rörtång sköter torkställning, packbord och lådor sig själva medan ni är i stan.', 'En dörröppnare på garageporten släpper in er bil, men inte polisens.', 'Ett rör från packbordet håller hyllan i säljluckan full. Ett till kassaskåpet tömmer kassan.', 'Poliser: kommer någon ur skogen med en påse i handen? Visitera. Den vet var luckan finns.', 'I säljluckan är gott rykte allt. Tom hylla eller stängd jalusi gör kunderna sura.', 'Säljer du allt i samma by rasar priset. Sprid ut det.', 'Tjuvkopplad el är gratis tills elbolaget undrar varför.', 'Alla på kartan får veta när transporten är på väg. Var där före den.', 'En vägg av betong tål en sprängladdning. En dörr av plåt gör det inte.', 'Poliser: skjut inte i onödan. Ett gripande ger mer än ett dödsfall.', 'Värmekameran ser lampor och riggar genom väggen.', 'Hör du ett surr i luften? Det är polisens drönare. Skjut ner den eller slå på störsändaren.', 'Poliser: flyg drönaren med värmebild över ett misstänkt hus. Lampor och datorer lyser genom taket.', 'Ett kylaggregat gör att drönaren bara ser värmen på nära håll.', 'Byt kläder i garderoben eller i klädbutiken när ingen ser dig. Då tappar polisen bort dig.', 'Klädbutiken vid torget tar 400 kr. Expediten tipsar polisen efter en stund, så dröj inte kvar.', 'Poliser: signalementet i radion säger vad den efterlysta har på sig. Byter någon om är det gammalt.', 'Efterlyst? Ta av masken och sätt dig på en bänk bland folket. På håll känner polisen inte igen dig.', 'Poliser: en efterlyst kan sitta och gömma sig bland folket. Gå nära, så ser du vem det är.', 'Alla låsta dörrar går att dyrka. Alla går också att spränga.', 'Kör inte genom hamnen med blåljus på. De hör dig på halva stan.', 'Klipp larmskåpet på taket före rånet. Då får polisen veta det över en minut senare.', 'Poliser: larmfel? Någon kan ha klippt skåpet på taket. Klättra upp och laga det.', 'På kartan syns stegar, gångbroar och linor. En jakt behöver inte ta slut på gatan.', 'Släpp inte linan för tidigt. Det är långt ner till gatan.'];

async function main(): Promise<void> {
  const st = document.createElement('style'); st.textContent = css; document.head.append(st); const cv = $('c') as HTMLCanvasElement, ui = $('ui'), load = $('load'), W = window as unknown as Record<string, unknown>; let tipI = Math.floor(Math.random() * TIPS.length);
  const prog = (t: string, p: number) => { $('lt').textContent = t; $('lb').style.width = `${Math.round(2 + p * 98)}%`; $('ln').textContent = `${Math.round(p * 100)} %`; }; const tip = () => { $('tp').textContent = TIPS[tipI++ % TIPS.length]!; }; tip(); const paint = () => new Promise<void>((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); }); prog('Laddar spelet', 0); await paint();
  const crash = (t: string, x = '') => { load.classList.remove('hide'); $('tp').textContent = t; $('lt').textContent = x; $('ln').textContent = ''; $('lb').style.width = '0'; };
  if (navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer: fine)').matches) { crash('RAZZIA spelas på dator med tangentbord och mus. Öppna samma länk på din dator, så är det bara att börja.', ''); return; } // telefon eller surfplatta utan mus
  atelje.start(); await loadFonts(); const set = loadSettings(); if (!set.seen.includes('start')) set.seen.push('start'); saveSettings(set);
  const hud = () => { document.documentElement.style.fontSize = set.hud === 1 ? '' : `calc(${set.hud} * clamp(10px, min(.8333vw, 1.4815vh), 34px))`; }; hud();

  // Grafik
  const test = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }); if (!test) { crash('Webbläsaren kan inte visa 3D. Prova Chrome, Edge eller Firefox och slå på maskinvaruacceleration.', 'WebGL2 saknas'); return; }
  const dbg = test.getExtension('WEBGL_debug_renderer_info'), gpu = String(dbg ? test.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : test.getParameter(test.RENDERER)); test.getExtension('WEBGL_lose_context')?.loseContext();
  const mjukvara = /swiftshader|llvmpipe|basic render|software/i.test(gpu), guess = (): Quality => (mjukvara ? 'low' : /rtx|radeon (rx|pro)|geforce gtx 1[06-9]|arc\(tm\) a|apple m[1-9]/i.test(gpu) ? 'high' : /geforce|radeon|apple/i.test(gpu) ? 'medium' : 'low'); const NAMES: Record<Quality, string> = { low: 'Låg', medium: 'Mellan', high: 'Hög', ultra: 'Ultra' }; let auto: Quality = (new URLSearchParams(location.search).get('q') as Quality) ?? guess();
  const live = { quality: () => { const q = set.quality === 'auto' ? auto : set.quality; if (gfx.quality !== q) { gfx.apply(q); size(); } }, volume: () => sfx.volumes(), hud, auto: NAMES[auto] };
  const gfx = new Gfx(cv, getMap(), set.quality === 'auto' ? auto : set.quality), mats = { world: gfx.world.mat.world, depth: gfx.world.mat.depth }, stage = new Stage(gfx, mats); gfx.menyOk = !mjukvara; stage.enter(); stage.set(set.look); const figurer = stage.klar(); /* menyns figurer sys medan staden byggs */ await gfx.build((t, p) => prog(t, p * 0.78)); const size = () => gfx.resize(Math.max(320, innerWidth), Math.max(200, innerHeight)); size(); addEventListener('resize', size); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); crash('Grafikkortet startade om. Ladda om sidan för att fortsätta.', ''); });
  prog('Fotar utrustningen', 0.8); await paint(); await buildIcons(gfx.r); prog('Ritar kartan', 0.86); await paint(); mapImage();
  const sfx = new Sfx(set), inp = new Input2(cv); inp.binds = set.binds; const tick = (k: string) => sfx.ui(k); const por = new Portraits(gfx.r, mats);
  const wake = () => { if (sfx.ctx) return; sfx.start(); void sfx.warm(); sfx.music?.setMenu(!game); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake);

  // Spel
  let game: Game | null = null, gui: Ingame | null = null, link: Link | null = null, last: { opt: RoomOpt; team: 1 | 2 } | null = null, busy = false;
  const hello = (team: 0 | 1 | 2, o: Partial<Hello>): Hello => ({ t: 'hello', v: PROTO, name: set.name || 'Spelare', look: set.look, team, tok: set.tok, ...o });
  const store = (g: Game) => { g.link.send({ t: 'save' }); };
  const menu = new Menu({ set, inp, stage, por, live, tick, save: () => getSave<SaveHead>('solo').then((s) => (s && s.data && s.opt ? s : null)),
    solo: (opt, team, save) => { last = { opt, team }; void play(new WorkerLink(hello(team, { opt, save: save?.data })), 'Startar Norrhamn'); },
    connect: (url, room, team, opt) => { link?.close(); attach(new WsLink(url, hello(team, { room, opt: opt as RoomOpt }))); }, hangup: () => { link?.close(); link = null; },
    host: (team, opt, save) => { link?.close(); const l = new HostLink(hello(team, { room: save ? 'EGET' : '', opt }), save); l.keep = (d) => { void putSave('host', { at: Date.now(), ...(d as object) }); }; attach(l); }, hosted: () => getSave<HostSave>('host').then((s) => (s && s.data && s.opt ? s : null)), hosting: () => link?.host ?? null, direct: () => !!link && !(link instanceof WsLink),
    reply: (k) => new Reply(k, set.name || 'Spelare', (p) => { link?.close(); attach(new PeerLink(p, hello(0, { room: k.room }))); }) }); ui.append(menu.el); inp.onKey = (c, e) => menu.key(c, e);
  function attach(l: Link): void { link = l; const lost = (t: string) => { if (link === l) link = null; menu.note(t); }; l.lost = lost; l.on = (m) => online(l, m, lost); }
  /** Meddelanden från servern när man inte är inne i en match. */
  const online = (l: Link, m: ToClient, lost: (t: string) => void): void => { if (m.t === 'lobby') menu.setLobby(m, (q) => l.send(q)); else if (m.t === 'chat') menu.chat(m); else if (m.t === 'err') { l.close(); lost(m.txt); } else if (m.t === 'welcome') void play(l, 'Går in i rummet', m); };
  async function play(l: Link, title: string, first?: ToClient): Promise<void> {
    if (busy) return; busy = true; link = l; const early: ToClient[] = first ? [first] : []; l.on = (m) => early.push(m); /* världens första bild kan komma innan allt är byggt */ tip(); prog(title, 0); load.classList.remove('hide'); await paint(); stage.leave(); menu.el.style.display = 'none'; sfx.music?.setMenu(false); const g = new Game(gfx, l, inp, sfx, set); game = g; let dead = ''; const inner = l.on; l.on = (m) => { if (m.t === 'lobby') { leave(); attach(l); menu.setLobby(m, (q) => l.send(q)); return; } inner(m); };
    for (const m of early) l.on(m); g.onLost = (t) => { dead = t; if (g.ready && game === g) { leave(); menu.go(l.local ? 'home' : 'online'); menu.note(t); } }; g.onSaved = (d) => { const w = g.s.W, head: SaveHead = { at: Date.now(), team: g.s.team as 1 | 2, opt: last?.opt ?? { mode: 'match', days: 3, target: 150, size: 2, bots: true, solo: true }, day: w.day, pts: w.pts, data: d }; if (!w.over) void putSave('solo', head); };
    try { await g.begin((n, of) => prog(title, 0.1 + 0.8 * (n / Math.max(1, of)))); } catch (e) { dead ||= String((e as Error)?.message ?? e); console.error(e); } if (dead || game !== g) { busy = false; if (game === g) { leave(); menu.go(l.local ? 'home' : 'online'); menu.note(dead || 'Kunde inte starta.'); } load.classList.add('hide'); return; }
    gui = new Ingame(g, { ...live, por, leave: () => { const loc = l.local; leave(); if (!loc) { l.close(); link = null; } menu.go('home'); }, again: () => { if (!l.local) { l.send({ t: 'again' }); return; } const q = last; leave(); if (q) { last = q; void play(new WorkerLink(hello(q.team, { opt: q.opt })), 'Startar en ny match'); } }, save: store }); g.ui = gui; ui.append(gui.root); inp.on = true; prog(title, 0.95); await paint(); await gfx.kompilera(); for (let i = 0; i < 3; i++) { g.frame(1 / 60); await paint(); } prog('Klart', 1); load.classList.add('hide'); saveT = 0; busy = false; if (l.local) inp.lock();
  }
  /** Stänger matchen och visar menyns scen igen. */
  function leave(): void { const g = game; game = null; gui?.dispose(); gui = null; inp.on = false; inp.end(); inp.down.clear(); if (g) { const l = g.link; if (!l.local) { const c = l.close; l.close = () => {}; g.dispose(); l.close = c; } else g.dispose(); } sfx.mute(false); inp.onKey = (c, e) => menu.key(c, e); inp.onLock = () => {}; menu.el.style.display = ''; stage.enter(); sfx.music?.setMenu(true); link = null; }

  // Menyn värms upp bakom laddningsbilden
  prog('Tänder skyltarna', 0.9); await paint(); await figurer; stage.frame(1 / 60); await gfx.kompilera(); gfx.skicka(); gfx.dynamic = false; gfx.render(1 / 60); await paint();
  if (set.quality === 'auto' && !mjukvara && !new URLSearchParams(location.search).get('q')) { gfx.meny(false); // mät på riktigt hur snabbt grafikkortet är, med samma skärpa som i spelet
    const px = new Uint8Array(4), gl = gfx.r.getContext(); const t = () => { const a = performance.now(); for (let i = 0; i < 5; i++) { stage.frame(1 / 60); gfx.render(1 / 60); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - a) / 5; }; t(); let ms = t(); const order: Quality[] = ['low', 'medium', 'high', 'ultra']; if (ms > 15) while (ms > 15 && auto !== 'low') { auto = order[order.indexOf(auto) - 1]!; gfx.apply(auto); size(); t(); ms = t(); } else if (ms < 4.5 && auto !== 'ultra') { auto = order[order.indexOf(auto) + 1]!; gfx.apply(auto); size(); t(); if (t() > 11) { auto = order[order.indexOf(auto) - 1]!; gfx.apply(auto); size(); } } live.auto = NAMES[auto]; console.info(`Grafik: ${gpu}, ${ms.toFixed(1)} ms per bild, nivå ${auto}`); gfx.menyOk = ms < 12; gfx.meny(true);
  }
  gfx.dynamic = !new URLSearchParams(location.search).has('fast'); prog('Klart', 1); await paint(); load.classList.add('hide');

  void desk((label, go) => menu.offer(label, go));
  let prev = performance.now(), saveT = 0, slow = 0, err = 0; const frame = (dt: number): void => {
    if (game && gui) { game.frame(dt); if (game && link?.local && !gui?.paused && (saveT += dt) > 90) { saveT = 0; store(game); } if (game && set.quality === 'auto' && auto !== 'low' && (slow = dt > 0.026 ? slow + dt : Math.max(0, slow - dt * 0.5)) > 6) { slow = -8; const o: Quality[] = ['low', 'medium', 'high', 'ultra']; auto = o[o.indexOf(auto) - 1]!; live.auto = NAMES[auto]; gfx.apply(auto); } return; }
    if (!busy || !game) { stage.frame(dt); menu.frame(dt); sfx.music?.update(dt, 0, 0); gfx.render(dt); }
  };
  const loop = (t: number): void => { requestAnimationFrame(loop); if (W.manual) return; const dt = Math.min(0.1, Math.max(0.001, (t - prev) / 1000)); prev = t; try { frame(dt); } catch (e) { if (err++ < 5) console.error('bild', e); } }; requestAnimationFrame(loop);
  addEventListener('beforeunload', (e) => { if (game && link?.local && !game.s.W.over) { store(game); e.preventDefault(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && gui && link?.local) gui.pause(true); });
  Object.assign(W, { razzia: { gfx, stage, menu, set, sfx, por, frame, vila: () => atelje.vila(), ute: () => atelje.ute, step: (n: number, dt = 1 / 30) => { for (let i = 0; i < n; i++) frame(dt); }, game: () => game, gui: () => gui }, ready: true }); void btn; void h; void fill;
}
main().catch((e) => { console.error(e); (window as unknown as Record<string, unknown>).fail = String((e as Error)?.stack ?? e); const l = document.getElementById('load'); if (l) { l.classList.remove('hide'); document.getElementById('tp')!.textContent = 'Något gick fel när spelet startade. Ladda om sidan.'; document.getElementById('lt')!.textContent = String((e as Error)?.message ?? e); } });
