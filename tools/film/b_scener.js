// Filmens scener. En takt är 2,5 s (96 slag i minuten), så allt klipps på musiken. Kör en scen: node tools/film.cjs <namn> <utmapp> <sekunder>
window.SCENER = window.SCENER || {};
(() => {
  const S = window.SCENER, TAKT = 2.5, SLAG = TAKT / 4, Y = 4.816;
  const lerp = (a, b, t) => a + (b - a) * t, P = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), mjuk = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, ut = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3, sin = Math.sin, cos = Math.cos;
  const plus = (a, b) => a.map((v, i) => v + b[i]);
  /** Rollerna. */
  const RAV = { sex: 0, m: 0.4, sho: 0.3, skin: 4, eye: 5, hair: 5, hc: 0, hc2: 7, beard: 4, face: [0.3, 0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, -0.2], top: 4, topC: 0, topP: 0, jack: 1, jackC: 6, leg: 2, legC: 0, shoe: 1, shoeC: 1, neck: 3, ear: 1, wrist: 2, glove: 2, mask: 1, tat: [{ z: 0, d: 6, c: 0 }, { z: 1, d: 9, c: 0 }] };
  const LO = { sex: 1, skin: 7, eye: 7, hair: 15, hc: 0, hc2: 10, brow: 0, lid: 1, lip: 2, top: 4, topC: 13, jack: 2, jackC: 0, leg: 2, legC: 11, shoe: 2, shoeC: 0, neck: 9, ear: 3, ring: 3, wrist: 1, glove: 2, mask: 4, tat: [{ z: 0, d: 15, c: 0 }] };
  const NORD = { sex: 0, m: 0.5, sho: 0.4, skin: 2, eye: 2, hair: 2, hc: 5, beard: 1, uni: 1, uhat: 4, ublue: 0, glove: 1, shoe: 2, shoeC: 0, wrist: 1 };
  const EK = { sex: 1, skin: 3, eye: 3, hair: 10, hc: 3, uni: 1, uhat: 4, ublue: 0, glove: 1, shoe: 2, shoeC: 0, lid: 0, wrist: 1 };
  /** Sätter klockan direkt, utan att spelet hinner glätta. */
  const tid = (F, h) => { F.tid(h); F.game.hourV = h; };
  const natt = (F, h = 22.4, vat = 0.8, moln = 0.3, regn = 0) => { tid(F, h); F.vader(regn, vat, moln); };
  const ut2 = (F, r, k, n, d) => { const I = r.a.inv; I[F[k]] = F.mk(n, 1, d); F.w.mark('A', r.a.id); };
  const mask = (F, r) => ut2(F, r, 'S_MASK', 'mask'), vaska = (F, r) => ut2(F, r, 'S_BAG', 'bag'), vast = (F, r, n = 2) => ut2(F, r, 'S_VEST', 'vest' + n);
  /** Håller figuren i en arbetspose: låsa upp, plocka, sälja … */
  const jobbar = (r, k, id = 0) => { r.a.act = { k, id, t: 0.5, dur: 99, x: r.a.mv.x, z: r.a.mv.z }; };
  const skytt = (F, r, k, d, am) => { r.hall(k, 1, d); r.a.inv[20] = F.mk(am, 200); return r; };
  /** Huset med allt i. q: {delar, saker, y} */
  const hus = (F, q = {}) => { const { w, base } = F, ut = { P: [], D: [] }; if (q.delar !== 0) for (const [k, x, y, z, yaw, g, h] of HUS.delar) ut.P.push(base.addPiece(w, 1, k, x, y, z, yaw, g, h)); if (q.saker !== 0) HUS.saker.forEach((s, i) => { ut.D[i] = sak(F, i); }); for (const p of w.pieces.values()) { p.hurt = -999; } return ut; };
  const sak = (F, i) => { const [k, x, y, z, yaw, e = {}] = HUS.saker[i], d = F.base.addDep(F.w, 1, k, x, y, z, yaw, 0); if (e.s && d.s) e.s.forEach((o, j) => { if (o && j < d.s.length) d.s[j] = F.mk(o[0], o[1]); }); if (e.pl) d.pl = e.pl.map((o) => (o ? { g: o[0], gr: o[1], w: 0.9, hp: 1, h: 1, x: true, f: 0 } : null)); if (e.txt) d.txt = e.txt; if (e.v !== undefined) d.v = e.v; if (e.wtr) d.wtr = e.wtr; if (e.on === 0) d.on = false; F.w.mark('D', d.id); return d; };
  /** Tar bort folk som annars kan springa in i kameran. */
  /* ger torgets strosare bestämda vägar, så att ingen går rakt in i kameran */ const strosa = (F, L) => { const R = [...F.w.actors.values()].filter((a) => a.key === 'runt' && Math.hypot(a.mv.x - 32, a.mv.z - 107) < 25); L.forEach(([x0, z0, x1, z1], i) => { const a = R[i]; if (!a) return; a.mv.x = x0; a.mv.z = z0; a.npc.t = 0; a.ai = { p: F.w.grid.path(x0, z0, x1, z1, 2000, 40) || [], i: 0, t: 60 }; }); };
  const glesa = (F, x, z, r) => { for (const a of [...F.w.actors.values()]) if (['sitt', 'prat', 'runt'].includes(a.key) && Math.hypot(a.mv.x - x, a.mv.z - z) < r) F.w.removeActor(a); };
  /** Fäller ett träd utan att visa det. */
  const bort = (F, x, z) => { const t = F.w.m.trees.find((q) => Math.hypot(q.x - x, q.z - z) < 0.6); if (!t) return; F.w.trees.set(t.id, { left: 0, t: 1e9 }); const s = F.w.sol.trees.get(t.id); if (s) F.w.col.remove(s); F.w.mark('t', t.id); };

  // ---------- 1. Hamnen i skymningen ----------
  S.hamn = { inled: 40, start(F) { natt(F, 20.7, 0.5, 0.5); F.kamera((k, t) => { const e = t / 5; F.rikta(k, F.bana([[14, 9, 187], [26, 6.4, 189], [40, 4.2, 191]], e), P([64, 11, 205], [74, 9.4, 204], e), 54); }); const c = F.bil('van', 96, 194, 1.571, 4), r = F.roll(1, 'Bud', 5, 96, 190); r.bil(c); c.lights = true; r.ga([[96, 192.5], [20, 192.5]]); r.mal = 11; } };
  // ---------- 2. Torget ----------
  S.torget = { inled: 70, start(F) { tid(F, 13.4); F.vader(0, 0, 0.32); strosa(F, [[41, 102.6, 25.6, 109.6], [27.4, 103.4, 43, 100.8], [36.6, 118.6, 22, 114.6], [22.4, 106.2, 30.4, 119.4]]); F.kamera((k, t) => { const e = t / TAKT; F.rikta(k, P([21.6, 2.4, 99.2], [25.4, 3.1, 97.6], e), P([34, 1.5, 116], [35.5, 1.7, 118], e), 56); }); } };
  // ---------- 3. Landet ----------
  S.landet = { inled: 40, start(F) {
    tid(F, 18.7); F.vader(0, 0, 0.35); const a = F.w.addActor('elk', 0, 'Älg', F.look(3), -129.4, F.mark(-129.4, -151), -151, 0); a.npc = null; this.a = a; this.F = F;
    F.kamera((k, t) => { const e = t / TAKT, h = F.mark(-131, -148); F.rikta(k, P([-116.4, h + 2.3, -147.2], [-118.2, h + 2.0, -146.8], e), P([-140, h + 3.1, -146.6], [-140, h + 3.0, -145.8], e), 42); });
  }, varje(n) { /* älgen lufsar över fältet */ const F = this.F, a = this.a, s = n / 30 * 1.5, x = -129.6 - s * 0.33, z = -150.0 + s * 0.944; a.mv.x = x; a.mv.z = z; a.mv.y = F.mark(x, z); a.mv.vx = -1.5 * 0.33; a.mv.vz = 1.5 * 0.944; a.yaw = F.yawTo(x, z, x - 0.33, z + 0.944); } };

  // ---------- 4. Din figur: ett nytt utseende på varje slag ----------
  const UTS = [
    { L: { sex: 0, w: 0.35, m: 0.6, sho: 0.5, skin: 2, eye: 2, hair: 0, hc: 4, beard: 5, brow: 2, top: 2, topC: 1, jack: 0, leg: 8, legC: 19, shoe: 2, shoeC: 0, neck: 2, wrist: 5, ring: 1, tat: [{ z: 8, d: 1, c: 0 }, { z: 10, d: 11, c: 0 }, { z: 9, d: 2, c: 0 }, { z: 11, d: 18, c: 0 }, { z: 0, d: 5, c: 1 }, { z: 1, d: 3, c: 0 }] }, e: 'cross' },
    { L: { sex: 1, skin: 1, eye: 3, hair: 8, hc: 10, lid: 1, lip: 1, top: 1, topC: 0, topP: 8, jack: 2, jackC: 0, leg: 6, legC: 0, shoe: 7, shoeC: 0, neck: 8, ear: 6, ring: 1, pierce: 2, jm: 1, tat: [{ z: 13, d: 5, c: 1 }, { z: 14, d: 8, c: 0 }, { z: 0, d: 4, c: 0 }] }, e: 'cool' },
    { L: { sex: 0, w: -0.2, skin: 9, eye: 6, hair: 5, hc: 0, hc2: 7, beard: 0, top: 3, topC: 1, jack: 3, jackC: 17, leg: 5, legC: 0, shoe: 1, shoeC: 1, glass: 5, neck: 3, ear: 1, wrist: 2 }, e: 'cool' },
    { L: { sex: 1, skin: 8, eye: 5, hair: 15, hc: 0, hc2: 13, lid: 5, lip: 2, top: 4, topC: 13, topP: 3, jack: 0, leg: 2, legC: 15, shoe: 0, shoeC: 1, hat: 3, hatC: 0, ear: 3, neck: 9, ring: 3, wrist: 3 }, e: 'point' },
    { L: { sex: 0, w: 0.2, skin: 3, eye: 0, age: 0.8, hair: 4, hc: 8, beard: 2, top: 5, topC: 1, jack: 8, jackC: 3, leg: 3, legC: 3, shoe: 4, shoeC: 0, glass: 2, wrist: 2, ring: 2, neck: 1 }, e: 'cool' },
    { L: { sex: 1, skin: 10, eye: 5, hair: 14, hc: 0, lid: 5, lip: 1, top: 6, topC: 9, jack: 5, jackC: 19, leg: 0, legC: 0, shoe: 2, shoeC: 16, glass: 3, ear: 3, neck: 6, wrist: 4, ring: 1 }, e: 'laugh' },
    { L: { sex: 0, w: -0.3, skin: 1, eye: 3, hair: 13, hc: 14, beard: 1, scar: 1, pierce: 5, lid: 2, jm: 1, top: 1, topC: 0, topP: 3, jack: 2, jackC: 0, leg: 8, legC: 0, shoe: 2, shoeC: 7, neck: 7, ear: 5, ring: 3, tat: [{ z: 0, d: 14, c: 0 }, { z: 3, d: 12, c: 0 }, { z: 1, d: 6, c: 0 }] }, e: 'flex' },
    { L: { sex: 0, m: 0.3, skin: 3, hair: 2, top: 4, topC: 0, jack: 6, jackC: 15, leg: 0, legC: 0, shoe: 2, shoeC: 0, glove: 1, mask: 3 }, g: { mask: true }, e: 'cross' },
  ];
  S.figur = { inled: 24, start(F) {
    natt(F, 22.6, 1, 0.65, 0.2); const { g, THREE, Character } = F, POS = new THREE.Vector3(-5.35, 0, 151.4), V = new THREE.Vector3(), W = g.world.mat; const vinkel = [0.1, -0.35, 0.4, -0.15, 0.3, -0.4, 0.45, 0.05];
    const C = UTS.map((q, i) => { const c = new Character(F.lookAv(q.L), { world: W.world, depth: W.depth }, { q: 1, atlas: 1024 }, q.g ?? {}); c.pose.yaw = vinkel[i]; c.pose.emote = q.e; c.pose.dt = 1 / 30; for (let j = 0; j < 40; j++) c.animate(); c.group.position.copy(POS); c.group.visible = false; g.scene.add(c.group); c.fig.mat.uniforms.uLampK.value = 0.25; return c; });
    const bilar = [F.bil('sport', -1.9, 156.6, 0.62, 2)]; bilar[0].lights = true; bilar[0].engine = true; const taxi = F.bil('taxi', 2.1, 196, 0, 0), tr = F.roll(1, 'Taxi', 8, 4, 196); tr.bil(taxi); taxi.lights = true; tr.ga([[2.1, 196], [2.1, 100]]); tr.mal = 12;
    // hur mycket av figuren som syns (m), riktpunkt i höjd och hur långt åt sidan
    const V0 = [[2.35, 0.95, 0], [2.1, 0.98, 0.1], [1.75, 1.12, -0.08], [1.35, 1.3, 0.05], [1.15, 1.42, -0.04], [1.0, 1.5, 0.05], [1.15, 1.5, 0], [2.3, 0.98, 0]]; let nu = 0, fram = new THREE.Vector3(), hoger = new THREE.Vector3(), avst = 3;
    F.kamera((k, t) => { nu = Math.max(0, Math.min(7, Math.floor(t / SLAG + 1e-6))); const u = t / SLAG - nu, [vis, y, dx] = V0[nu], v = vis * (1.05 - 0.07 * ut(u)), fov = 30, d = v / 2 / Math.tan((fov * Math.PI) / 360), yw = Math.PI - 0.12 + (u - 0.5) * 0.05 * (nu % 2 ? 1 : -1); avst = d; const kv = (C[nu].fig.b.scale ?? 1); F.rikta(k, [POS.x + sin(yw) * d + cos(yw) * dx, y * kv + 0.05, POS.z + cos(yw) * d - sin(yw) * dx], [POS.x + cos(yw) * dx, y * kv, POS.z - sin(yw) * dx], fov); });
    F.fore((t) => { C.forEach((c, i) => { c.group.visible = i === nu; }); const c = C[nu]; c.pose.dt = 1 / 30; const k = g.cam.position; c.pose.lookX = Math.max(-0.6, Math.min(0.6, F.wrapAngle(Math.atan2(POS.x - k.x, POS.z - k.z) - c.pose.yaw))) * 0.9; c.pose.lookY = 0.05; c.animate(); c.group.position.copy(POS); c.group.updateMatrixWorld(true);
      fram.set(POS.x - k.x, 0, POS.z - k.z).normalize(); hoger.set(-fram.z, 0, fram.x); const at = (f, r, y, rad, farg, aim) => { const l = { x: POS.x + fram.x * f + hoger.x * r, y, z: POS.z + fram.z * f + hoger.z * r, r: rad, c: farg, pri: 3 }; if (aim) { const d = V.set(POS.x - l.x, 1.2 - y, POS.z - l.z).normalize(); l.dir = [d.x, d.y, d.z]; l.cos = 0.35; } g.lights.push(l); };
      at(-1.5, -2.0, 2.5, 6.5, [3.5, 2.9, 2.35]); at(-1.5, 1.5, 1.35, 4.5, [0.5, 0.36, 0.56]); at(1.15, 1.25, 1.95, 4.2, [5.2, 0.8, 3.2], true); at(1.2, -1.25, 2.0, 4.2, [0.5, 2.4, 5.4], true); const D = g.post.dof; D.focus = avst; D.range = Math.max(0.35, avst * 0.2); D.r = 0.009; });
  } };

  // ---------- 5. Träd faller ----------
  S.hugga = { inled: 20, start(F) {
    tid(F, 15.4); F.vader(0, 0.1, 0.25); const t = F.w.m.trees.find((q) => Math.hypot(q.x - 29.1, q.z + 205.9) < 0.6), dx = 0.688, dz = 0.726, hx = -dz, hz = dx, r = F.roll(1, 'Räven', RAV, t.x - hx * 1.3 - dx * 0.25, t.z - hz * 1.3 - dz * 0.25); r.mot(t.x, t.z); r.yaw = r.a.yaw = F.yawTo(r.x, r.z, t.x, t.z); r.hall('axe'); r.se(t.x, t.y + 1.05, t.z); F.w.trees.set(t.id, { left: 60, t: 0 }); this.r = r;
    /* f = framåt från kameran sett, h = åt höger, räknat från stammen */ const at = (f, h, y) => { const x = t.x + dx * f + hx * h, z = t.z + dz * f + hz * h; return [x, y, z]; };
    F.kamera((k, s) => { const e = s / TAKT, h = F.hand(s, 0.012); F.rikta(k, plus(P(at(-4.6, -0.6, t.y + 1.05), at(-5.6, -0.2, t.y + 1.2), e), h), plus(P(at(0, -0.1, t.y + 1.7), at(0, 1.3, t.y + 1.75), mjuk(e * 1.4 - 0.35)), h), 60); });
  }, varje(n) { this.r.knapp(16, n >= -8 && n < 26); } };

  // ---------- 6. Huset byggs ----------
  S.bygge = { inled: 16, start(F) {
    F.vader(0, 0, 0.3); tid(F, 8.6); for (const [x, z] of [[175.8, 94.4], [188.8, 89.7], [193.3, 91.4], [197.5, 90.6]]) bort(F, x, z); this.F = F; this.i = 0; this.j = 0; const C = [186.4, Y + 2.3, 103.6]; this.saker = HUS.saker.map((_, i) => i).filter((i) => { const [k, , y] = HUS.saker[i]; return k !== 'bedroll' && k !== 'box2' && (k !== 'poster') && y > 0; });
    F.kamera((k, t) => { const e = mjuk(t / 5), a = Math.PI + lerp(0.95, -0.42, e), R = lerp(17.5, 15.2, e); F.rikta(k, [C[0] + sin(a) * R, Y + lerp(6.4, 3.1, e), C[2] + cos(a) * R], plus(C, [0, lerp(-1.4, 0.5, e), 0]), 50); });
  }, varje(n, t) {
    const F = this.F, e = Math.max(0, t) / 5; tid(F, 8.6 + 12.3 * e ** 1.15); if (n < 2) return; const m = HUS.delar.length, mal = Math.min(m, Math.floor((n - 2) / 2.35));
    while (this.i < mal) { const [k, x, y, z, yaw, g, h] = HUS.delar[this.i++]; F.base.addPiece(F.w, 1, k, x, y, z, yaw, g, h); if (this.i % 3 === 1) F.w.snd(g > 1 ? 'place_stone' : 'place_wood', x, y + 1, z, 60, 0.7); F.w.fx('dust', x, y + 0.2, z, 40); }
    const L = this.saker, mal2 = Math.max(0, Math.min(L.length, Math.floor((n - 62) * 0.72))); while (this.j < mal2) { const d = sak(F, L[this.j++]); if (this.j % 4 === 1) F.w.snd('place_metal', d.x, d.y + 0.5, d.z, 60, 0.6); }
  } };

  // ---------- 7. Odlingen ----------
  S.odling = { inled: 60, start(F) {
    natt(F, 23, 0.1, 0.2); this.H = hus(F); this.F = F; const r = F.roll(1, 'Lo', LO, 190.3, 103.95, Math.PI); r.plats(190.35, 104.15, Math.PI, Y + 0.1); r.hall('can', 1, 95); r.se(189.9, Y + 0.7, 105.8); this.r = r; F.kamera((k, t) => { const e = mjuk(t / TAKT); F.rikta(k, P([186.75, Y + 1.12, 103.5], [187.1, Y + 1.28, 103.9], e), P([189.2, Y + 0.82, 105.5], [189.5, Y + 0.86, 105.5], e), 60); });
  }, varje(n, t) { const F = this.F; this.r.knapp(16, true); let i = 0; for (const d of this.H.D) if (d.pl) { d.pl.forEach((p, j) => { if (!p) return; const f = ((i * 4 + j) * 0.37) % 1, steg = Math.floor((Math.max(0, t) / SLAG) * 2 + f * 0.9) / 8; p.gr = Math.min(1, 0.06 + steg * 1.02 + f * 0.05); p.w = 0.9; }); i++; F.w.mark('D', d.id); } } };

  // ---------- 8. Mining ----------
  S.mining = { inled: 40, start(F) {
    natt(F, 23, 0.1, 0.2); hus(F); for (const d of [...F.w.deps.values()]) if (d.k === 'fan') F.base.removeDep(F.w, d.id, false); const r = F.roll(1, 'Räven', { ...RAV, jack: 0 }, 182.95, 102.45); r.plats(183.0, 102.4, 0, Y + 0.1); F.kamera((k, t) => { const e = mjuk(t / TAKT); F.rikta(k, P([183.5, Y + 0.72, 105.5], [184.75, Y + 1.45, 103.1], e), P([182.3, Y + 0.62, 104.2], [182.75, Y + 1.12, 101.8], e), lerp(58, 54, e)); });
    this.F = F; this.r = r;
  }, varje() { jobbar(this.r, 'pc'); } };

  // ---------- 9. Byn: varorna säljs ----------
  S.by = { inled: 60, start(F) {
    tid(F, 17.3); F.vader(0, 0, 0.35); const c = F.bil('pickup', -146, -117.3, 1.48, 8), r = F.roll(1, 'Räven', RAV, -146, -114), l = F.roll(1, 'Lo', LO, -147, -114); r.bil(c); l.bil(c, 1); c.lights = false; r.ga([[-146, -117.3], [-157, -118.4], [-166, -118.4], [-186, -117.2]]); r.mal = 9; F.kamera((k, t) => { const e = t / TAKT; F.rikta(k, P([-158.8, 10.2, -99.4], [-160.6, 10.0, -100.2], e), [lerp(-163, -168.5, mjuk(e)), 9.6, -112], 58); });
  } };
  S.kopare = { inled: 50, start(F) {
    tid(F, 17.3); F.vader(0, 0, 0.35); const r = F.roll(1, 'Räven', RAV, -175.2, -128.7); r.plats(-175.2, -128.7, 0, 7.95); r.mot(-175.2, -131); vaska(F, r); const l = F.roll(1, 'Lo', LO, -176.5, -128.3); l.plats(-176.5, -128.3, 0, 7.95); l.mot(-175.3, -131); this.r = r; this.F = F;
    const y = F.golv(-175.1, -129.9, 9.4); this.varor = [[-175.3, -129.86, 0.2], [-175.07, -129.9, -0.3], [-174.84, -129.84, 0.1], [-175.2, -129.62, 0.5]].map(([x, z, ry]) => F.vara('pack', x, y, z, ry)); this.sedlar = [[-175.25, -129.8, 0.3], [-175.0, -129.86, -0.2], [-175.1, -129.62, 1.2]].map(([x, z, ry]) => F.vara('dirty', x, y, z, ry)); for (const m of this.sedlar) m.visible = false;
    F.kamera((k, t) => { const e = mjuk(t / TAKT * 2); F.rikta(k, P([-174.2, 9.62, -127.75], [-174.35, 9.55, -128.0], e), P([-175.35, 9.0, -130.5], [-175.3, 9.02, -130.4], e), 50); });
  }, varje(n) { if (n >= 2) jobbar(this.r, 'trade'); if (n === 16) { const m = this.r.a.mv; this.F.w.snd('cash', m.x, m.y + 1, m.z, 30); for (const q of this.varor) q.visible = false; for (const q of this.sedlar) q.visible = true; } } };

  // ---------- 10. Banken ----------
  S.bank = { inled: 30, start(F) {
    natt(F, 21.9, 0.8, 0.3); const a = F.roll(1, 'Räven', RAV, 31.4, 99.6), b = F.roll(1, 'Lo', LO, 32.9, 100.4); for (const r of [a, b]) { mask(F, r); vaska(F, r); } skytt(F, a, 'rifle', 30, 'a556'); skytt(F, b, 'smg', 30, 'a9'); a.yaw = b.yaw = 0; F.w.setDoor(13, true); F.w.doors[13].t = 1e9; this.a = a; this.b = b; this.F = F;
    F.kamera((k, t) => { const e = t / TAKT, h = F.hand(t, 0.01); if (t < TAKT / 2 - 1e-6) F.rikta(k, plus(P([33.3, 0.85, 90.0], [33.1, 1.0, 90.5], e * 2), h), plus([31.0, 1.35, 95.2], h), 62); else F.rikta(k, plus(P([27.35, 1.72, 87.55], [27.2, 1.68, 87.75], e * 2 - 1), h), plus([27.6, 1.5, 92.2], h), 47); });
  }, varje(n) { if (n === -12) { this.a.ga([[31.4, 95.2], [28.4, 92.3]], 1.2); this.b.ga([[32.7, 95.6], [30.3, 92.9]], 1.2); } if (n === 22) { this.a.se(26.5, 1.45, 88.9); this.a.knapp(8); } if (n === 26) { this.b.se(36.8, 1.45, 88.9); this.b.knapp(8); } } };
  S.valv = { inled: 40, start(F) {
    natt(F, 21.9, 0.8, 0.3); F.w.setDoor(15, true); F.w.doors[15].t = 1e9; F.w.doors[15].lock = false; const a = F.roll(1, 'Räven', RAV, 29.3, 88.4), b = F.roll(1, 'Lo', LO, 30.6, 88.6); for (const r of [a, b]) { mask(F, r); vaska(F, r); r.yaw = 1.57; } this.a = a; this.b = b; this.F = F;
    /* först rusar de in genom valvdörren, sedan töms guldhyllan */
    F.kamera((k, t) => { const e = t / TAKT * 2, h = F.hand(t, 0.008); if (e < 1 - 1e-6) F.rikta(k, plus(P([29.3, 0.95, 82.8], [28.8, 1.05, 83.2], e), h), plus([26.0, 1.25, 86.9], h), 62); else F.rikta(k, plus(P([24.18, 1.74, 82.5], [24.36, 1.68, 82.56], e - 1), h), plus([25.75, 1.24, 82.98], h), 60); });
  }, varje(n) {
    const F = this.F, H = TAKT / 2 * 30; if (n === -9) { this.a.ga([[26.9, 87.9], [26.5, 86.6], [26.9, 85.0], [26.7, 83.9]], 1.2); this.b.ga([[27.1, 88.0], [26.1, 86.8], [24.6, 86.2], [23.2, 85.0]], 1.2); } if (n === 6) F.econ.startAlarm(F.w, F.w.m.heists[7].shell, this.a.a, 'rån');
    if (n === Math.ceil(H)) { this.a.vag = []; this.b.vag = []; this.a.plats(25.75, 83.2, 0, 0.2); this.a.mot(25.65, 82.2); this.b.plats(22.75, 84.2, 1.571, 0.2); this.b.mot(21.6, 84.2); } if (n >= Math.ceil(H)) { jobbar(this.a, 'hgrab', 9); jobbar(this.b, 'hgrab', 8); const e = (n - H) / H; F.g.byten.set(9, 0, e); F.g.byten.set(8, 0, e * 1.2); if ((n - Math.ceil(H)) % 12 === 4) F.w.snd('cash', 25, 1, 84, 30, 0.6); }
  } };

  // ---------- 11. Skottlossning på torget ----------
  const torg = (F) => {
    natt(F, 22.2, 0.9, 0.35); glesa(F, 32, 100, 9); glesa(F, 28.7, 123.9, 6); for (const q of [...F.w.actors.values()]) if (q.kind === 'guard' && q.key === 'bank') F.w.removeActor(q); F.w.setDoor(13, true); const a = F.roll(1, 'Räven', RAV, 25.4, 99.0, Math.PI), b = F.roll(1, 'Lo', LO, 39.0, 98.9, Math.PI); for (const r of [a, b]) { mask(F, r); vaska(F, r); } skytt(F, a, 'rifle', 30, 'a556'); skytt(F, b, 'smg', 30, 'a9');
    const p1 = F.bil('police', 29.0, 119.9, 1.25, 0), p2 = F.bil('police', 36.2, 120.6, -1.2, 0); for (const c of [p1, p2]) { c.siren = true; c.lights = true; c.engine = true; } const n = F.roll(2, 'Nord', NORD, 27.5, 121.7, 0), e = F.roll(2, 'Ek', EK, 38.0, 121.7, 0); for (const r of [n, e]) vast(F, r); skytt(F, n, 'rifle', 30, 'a556'); skytt(F, e, 'smg', 30, 'a9');
    /* alla siktar på det den andre gömmer sig bakom: kanten på rabatten och bilarnas plåt */ a.se(28.3, 0.95, 119.4); b.se(37.0, 0.95, 120.0); n.se(23.4, 1.9, 95.6); e.se(43.8, 2.3, 95.6); for (const r of [a, b, n, e]) r.knapp(8); a.knapp(2); return { a, b, n, e, p1, p2 };
  };
  /** Svagt ljus bakom kameran, så att en figur i mörkret går att läsa. */
  const lyft = (F, p, r, c) => F.g.lights.push({ x: p[0], y: p[1], z: p[2], r, c, pri: 3 });
  const eld = (F, r, n, t0, langd, paus) => r.knapp(16, n >= t0 && (n - t0) % (langd + paus) < langd);
  S.skott1 = { inled: 40, start(F) {
    this.F = F; Object.assign(this, torg(F)); F.kamera((k, t) => { const h = F.hand(t * 1.6, 0.02); if (t < TAKT / 2 - 1e-6) { const e = t / TAKT * 2; F.rikta(k, plus(P([28.3, 1.0, 102.9], [27.7, 1.05, 102.2], e), h), plus([25.2, 1.1, 98.6], h), 52); } else { const e = t / TAKT * 2 - 1; F.rikta(k, plus(P([37.2, 1.15, 102.9], [37.6, 1.15, 102.3], e), h), plus([39.0, 1.3, 98.6], h), 46); } });
    F.fore((t) => { if (t < TAKT / 2 - 1e-6) { lyft(F, [26.9, 2.6, 101.4], 5.5, [0.75, 1.05, 1.7]); lyft(F, [23.6, 1.5, 97.6], 3.2, [1.5, 0.5, 0.9]); } else { lyft(F, [37.3, 2.6, 101.2], 5.5, [0.75, 1.05, 1.7]); lyft(F, [40.8, 1.5, 97.6], 3.2, [1.5, 0.5, 0.9]); } });
  }, varje(n) { const F = this.F; eld(F, this.a, n, 2, 9, 9); eld(F, this.b, n, 3, 8, 10); eld(F, this.n, n, 12, 7, 12); eld(F, this.e, n, 5, 6, 13); for (const r of [this.a, this.b, this.n, this.e]) r.a.hp = 100; } };
  S.skott2 = { inled: 40, start(F) {
    this.F = F; Object.assign(this, torg(F)); F.kamera((k, t) => { const e = t / TAKT, h = F.hand(t * 1.6, 0.02); F.rikta(k, plus(P([29.75, 1.72, 123.75], [29.35, 1.64, 123.3], e), h), plus([21.5, 1.5, 104], h), 56); });
  }, varje(n) { const F = this.F; eld(F, this.n, n, 1, 8, 10); eld(F, this.e, n, 8, 6, 12); eld(F, this.a, n, 11, 8, 11); eld(F, this.b, n, 4, 6, 14); for (const r of [this.a, this.b, this.n, this.e]) r.a.hp = 100; } };

  // ---------- 12. Biljakten ----------
  const jakt = (F, vag, z0, gap = [9, 17], v = 25) => { natt(F, 22.6, 1, 0.4, 0.25); const [x, z] = vag[0], y0 = F.yawTo(vag[0][0], vag[0][1], vag[1][0], vag[1][1]), fx = -sin(y0), fz = -cos(y0); const L = [['sport', 9, 0], ['police', 0, gap[0]], ['police', 0, gap[1]]].map(([k, f, d], i) => { const c = F.bil(k, x - fx * d, z - fz * d + z0 * 0, y0, f), r = F.roll(i ? 2 : 1, ['Räven', 'Nord', 'Ek'][i], [RAV, NORD, EK][i], x + 4, z); r.bil(c); c.lights = true; c.engine = true; if (i) c.siren = true; r.ga([[c.x, c.z], ...vag.slice(1)]); r.mal = v; c.vx = fx * v; c.vz = fz * v; return { c, r }; }); const lo = F.roll(1, 'Lo', LO, x + 4, z); lo.bil(L[0].c, 1); return L; };
  S.jakt1 = { inled: 14, start(F) {
    const L = jakt(F, [[-1.6, 178], [-1.6, 150], [0.4, 120], [1.6, 96], [-0.4, 70], [0, 40]], 0, [8.5, 16], 24); this.L = L; F.kamera((k, t) => { const c = L[0].c, h = F.hand(t * 3, 0.018), fx = -sin(c.yaw), fz = -cos(c.yaw); const f = lerp(6.4, 5.0, t / TAKT); F.rikta(k, plus([c.x + fx * f + 2.4 * cos(t * 0.7), 1.0 + 0.15 * t, c.z + fz * f], h), plus([c.x - fx * 3, 1.0, c.z - fz * 3], h), 62); });
  } };
  S.jakt2 = { inled: 10, start(F) {
    const L = jakt(F, [[1.5, 112], [0.6, 92], [-1.5, 80], [-9, 74.6], [-24, 73.6], [-60, 73.6]], 0, [11, 21], 21); this.L = L; this.F = F; for (const q of L) q.r.slapp = 2.2; F.kamera((k, t) => { const c = L[0].c, e = mjuk(t / 1.7), h = F.hand(t * 2, 0.012); F.rikta(k, plus(P([-6.4, 0.75, 68.6], [-5.2, 0.8, 68.0], t / TAKT), h), plus(P([1, 0.9, 96], [c.x, 0.8, c.z], e), h), 60); });
  }, varje(n) { const c = this.L[0].c, d = Math.hypot(c.x + 4, c.z - 76); for (const q of this.L) { const v = Math.hypot(q.c.x + 3, q.c.z - 77); q.r.hand = v < 7.5 && n > 0; q.r.mal = v < 16 && q.c.z > 76 ? 13 : 23; } void c; void d; } };

  // ---------- 13. Razzian ----------
  const razzia = (F) => { natt(F, 22.6, 0.6, 0.35); const H = hus(F); bort(F, 188.8, 89.7); this.H = H; const D = H.D.find((d) => d.k === 'door2'); for (const [i, d] of H.D.entries()) if (d.k === 'barricade') F.base.removeDep(F.w, d.id, false); return { H, D }; };
  const poliser = (F, P0) => P0.map(([x, z, y], i) => { const r = F.roll(2, ['Nord', 'Ek', 'Berg', 'Dahl'][i], [NORD, EK, { ...NORD, skin: 8, beard: 0 }, { ...EK, skin: 1, hc: 6 }][i], x, z, y); vast(F, r); skytt(F, r, i % 2 ? 'smg' : 'rifle', 30, 'a556'); return r; });
  S.razzia1 = { inled: 60, start(F) {
    this.F = F; Object.assign(this, razzia(F)); bort(F, 193.3, 91.4); const c = F.bil('police', 178.6, 74, Math.PI, 0), v = F.bil('policevan', 195.4, 73, 2.95, 0); const f1 = F.roll(2, 'A', NORD, 176, 74), f2 = F.roll(2, 'B', EK, 199, 73); f1.bil(c); f2.bil(v); for (const q of [c, v]) { q.siren = true; q.lights = true; q.engine = true; } this.f = [f1, f2]; const g = poliser(F, [[185.0, 81.0, Math.PI], [188.2, 81.4, Math.PI], [183.9, 79.6, Math.PI], [189.4, 79.8, Math.PI]]); this.g = g; g[0].hall('ram');
    F.kamera((k, t) => { const e = t / TAKT, h = F.hand(t * 1.4, 0.014); F.rikta(k, plus(P([186.5, Y + 0.75, 82.2], [186.5, Y + 1.15, 85.4], mjuk(e)), h), plus(P([186.7, Y + 2.0, 99], [186.6, Y + 2.0, 100], e), h), 66); });
  }, varje(n) { if (n === -52) { this.f[0].ga([[178.6, 74], [180.2, 84], [181.6, 91.4]]); this.f[0].mal = 9; this.f[0].stanna = 0.5; this.f[1].ga([[195.4, 73], [194.2, 83], [191.9, 91.0]]); this.f[1].mal = 9; this.f[1].stanna = 0.5; } if (n === 4) this.g.forEach((r, i) => r.ga([[186.5 + (i % 2 ? 1.0 : -0.9), 91 - (i >> 1) * 1.2], [186.5 + (i % 2 ? 1.2 : -0.5), 99.2 - (i >> 1) * 1.4]], 1.2)); } };
  S.razzia2 = { inled: 24, start(F) {
    this.F = F; Object.assign(this, razzia(F)); const c = F.bil('police', 180.8, 91.8, -2.45, 0), v = F.bil('policevan', 191.0, 90.8, 2.8, 0); for (const q of [c, v]) { q.siren = true; q.lights = true; q.engine = true; } const g = poliser(F, [[186.45, 99.45, Math.PI], [187.75, 99.2, Math.PI], [185.3, 98.6, Math.PI], [186.9, 97.5, Math.PI]]); this.g = g; g[0].hall('ram'); g[0].se(186.5, Y + 1.15, 101); for (const r of g.slice(1)) { r.se(186.5, Y + 1.2, 101.5); r.knapp(8); } for (const b of F.w.bases) { b.state = 'raid'; b.t = 300; }
    F.kamera((k, t) => { const e = t / TAKT, h = F.hand(t * 1.8, 0.02 + 0.06 * Math.max(0, 1 - Math.abs(t - 1.28) * 4)); F.rikta(k, plus(P([183.3, Y + 1.15, 97.0], [183.9, Y + 1.3, 97.6], mjuk(e)), h), plus(P([187.1, Y + 1.25, 100.6], [187.0, Y + 1.3, 101.4], e), h), 58); });
  }, varje(n) { const F = this.F, r = this.g[0]; r.knapp(16, (n >= -9 && n < -5) || (n >= 27 && n < 31)); if (n === 38 && this.D) { F.base.hurtDep(F.w, this.D.id, 9999, 'ram', r.a); if (F.w.deps.has(this.D.id)) F.base.removeDep(F.w, this.D.id, true); F.w.fx('flash', 186.5, Y + 1.0, 103.6, 60); F.w.snd('flash', 186.5, Y + 1, 103.6, 80); } if (n === 44) { this.g[1].sikte = null; this.g[1].ga([[186.7, 100.4], [186.5, 103.2]], 1.2); } if (n === 54) { this.g[2].sikte = null; this.g[2].ga([[186.3, 100.2], [186.4, 102.8]], 1.2); } if (n === 40) { r.sikte = null; r.ga([[185.2, 98.7]], 0.7); } } };
  S.razzia3 = { inled: 60, start(F) {
    this.F = F; Object.assign(this, razzia(F)); if (this.D) F.base.removeDep(F.w, this.D.id, false); const c = F.bil('police', 184.4, 91.8, -2.9, 0); c.siren = true; c.lights = true; c.engine = true; const a = F.roll(1, 'Räven', RAV, 187.5, 104.2), b = F.roll(1, 'Lo', LO, 185.6, 104.8); a.plats(187.7, 104.1, 0, Y + 0.1); b.plats(186.0, 104.7, 0.2, Y + 0.1); a.a.hands = b.a.hands = true; this.a = a; this.b = b;
    const g = poliser(F, [[186.4, 100.2, Math.PI], [187.0, 98.6, Math.PI], [186.0, 97.2, Math.PI]]); this.g = g; g[0].plats(186.4, 100.0, Math.PI, Y + 0.1);
    F.kamera((k, t) => { const e = mjuk(t / TAKT), h = F.hand(t * 1.5, 0.012); F.rikta(k, plus(P([184.9, Y + 1.7, 106.2], [185.3, Y + 1.6, 106.0], e), h), plus(P([187.0, Y + 1.15, 102.0], [187.1, Y + 1.05, 102.8], e), h), 68); });
  }, varje(n) { const g = this.g; this.a.a.hands = this.b.a.hands = true; if (n === -6) g[0].ga([[186.5, 101.4], [187.9, 102.3]], 1.1); if (n === 2) g[1].ga([[186.5, 101.2], [185.2, 102.6]], 1.1); if (n === 12) g[2].ga([[186.4, 101.4]], 1); if (n === 16) { g[0].se(187.7, Y + 1.3, 104.1); g[0].knapp(8); } if (n === 26) { g[1].se(186.0, Y + 1.3, 104.7); g[1].knapp(8); } if (n === 34) { g[2].se(187.0, Y + 1.2, 104.4); g[2].knapp(8); } } };

  // ---------- 14. Flykten: båten ----------
  S.bat = { inled: 275, start(F) {
    tid(F, 20.4); F.vader(0, 0, 0.45); this.F = F; const a = F.roll(1, 'Räven', RAV, 92.6, 236), b = F.roll(1, 'Lo', LO, 94.4, 237); for (const r of [a, b]) { vaska(F, r); r.plats(r.x, r.z, 0, F.golv(93.7, 236, 2)); r.mot(97, 262); } a.gest(1, 9); F.w.ext[0].st = 'called'; F.w.ext[0].t = 13; F.w.ext[0].by = a.a.id;
    F.kamera((k, t) => { const e = t / TAKT; F.rikta(k, P([92.6, 1.7, 231.4], [93.0, 1.8, 232.4], e), P([96.6, 0.9, 250], [97.0, 0.7, 247.5], e), 60); });
  }, varje(n) { void n; } };

  // ---------- 15. Slutet: två mot två ----------
  S.slut = { inled: 40, start(F) {
    natt(F, 22.6, 1, 0.5, 0.2); const c1 = F.bil('sport', -3.1, 126.6, -0.42, 9), c2 = F.bil('police', 3.2, 126.6, 0.42, 0); c1.lights = true; c2.siren = true; c2.lights = true; c1.engine = c2.engine = true; const a = F.roll(1, 'Räven', RAV, -2.0, 121.6, 0), b = F.roll(1, 'Lo', LO, -0.75, 121.2, 0), n = F.roll(2, 'Nord', { ...NORD, uhat: 3 }, 0.8, 121.2, 0), e = F.roll(2, 'Ek', { ...EK, uhat: 3 }, 2.05, 121.6, 0); for (const r of [n, e]) vast(F, r, 1); a.gest(5, 30); n.gest(5, 30); skytt(F, b, 'smg', 30, 'a9'); skytt(F, e, 'rifle', 30, 'a556');
    F.kamera((k, t) => { const u = mjuk(t / 5); F.rikta(k, P([-0.3, 1.05, 117.5], [0.05, 0.92, 116.0], u), P([0.05, 1.3, 122], [0, 1.88, 122], u), 44); });
    F.fore(() => { const L = F.g.lights, at = (x, y, z, r, c, mx) => { const d = [mx - x, 1.1 - y, 121.3 - z], l = Math.hypot(...d); L.push({ x, y, z, r, c, dir: d.map((v) => v / l), cos: 0.55, pri: 3 }); }; at(-2.6, 2.7, 117.2, 8, [4.2, 3.3, 2.5], -1.3); at(2.7, 2.7, 117.2, 8, [2.6, 3.2, 4.1], 1.4); });
  } };
})();
