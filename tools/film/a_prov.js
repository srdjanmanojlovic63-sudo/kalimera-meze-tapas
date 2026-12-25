// Provscen: en bil i staden om natten.
window.SCENER = window.SCENER || {};
SCENER.prov = { start(F) {
  F.tid(22.4); F.vader(0, 0.75, 0.2); const c = F.bil('sport', 0, 130, 0, 2), f = F.roll(1, 'Räven', 31, 3, 130, 0); f.bil(c); c.lights = true; f.ga([[0, 130], [0, 40]]); f.mal = 24;
  F.kamera((k, t) => F.rikta(k, [4.5, 1.1, 118 - t * 3], [c.x, c.y + 0.7, c.z], 50));
} };
