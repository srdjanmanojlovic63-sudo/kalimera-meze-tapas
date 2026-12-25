// Filmens musik: spelets egna slingor, 96 slag i minuten, 24 takter = 60 sekunder. Klippen i filmen ligger på taktstrecken.
window.MUSIK = () => {
  const spar = [
    ['pad', [[0, 0], [0.5, 0.75], [4, 0.62], [12, 0.6], [14, 0.5], [21.9, 0.5], [22.1, 0.9], [24, 0.85], [25, 0]]],
    ['arp', [[0, 0], [1, 0.4], [6, 0.45], [11.9, 0.42], [12, 0.1], [13.9, 0.16], [14, 0.34], [21.9, 0.34], [22, 0.42], [24, 0.3], [25, 0]]],
    ['bass', [[0, 0], [1.98, 0], [2, 0.42], [11.98, 0.46], [12, 0], [13.98, 0], [14, 0.52], [21.98, 0.52], [22, 0]]],
    ['hats', [[0, 0], [1.98, 0], [2, 0.3], [6, 0.42], [11.98, 0.42], [12, 0.24], [13.98, 0.3], [14, 0.46], [21.98, 0.46], [22, 0]]],
    ['drums', [[0, 0], [3.98, 0], [4, 0.46], [11.98, 0.52], [12, 0], [13.98, 0], [14, 0.66], [21.98, 0.66], [22, 0]]],
    ['pulse', [[0, 0], [11.98, 0], [12, 0.62], [13.98, 0.7], [14, 0.3], [21.98, 0.3], [22, 0]]],
    ['lead', [[0, 0], [7.98, 0], [8, 0.42], [11.98, 0.42], [12, 0], [15.98, 0], [16, 0.5], [21.98, 0.5], [22, 0.46], [24, 0.4], [25, 0]]],
  ];
  return [24, spar, (c, ut, takt, slag) => {
    const brus = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = brus.getChannelData(0); let s = 11; for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) | 0; d[i] = s / 2147483648; }
    /* brus som stiger mot ett taktstreck */ const svep = (till, langd, styrka) => { const t0 = till - langd, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = brus; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(260, t0); f.frequency.exponentialRampToValueAtTime(7200, till); g.gain.setValueAtTime(0.0008, t0); g.gain.exponentialRampToValueAtTime(styrka, till - 0.02); g.gain.linearRampToValueAtTime(0, till + 0.02); n.connect(f); f.connect(g); g.connect(ut); n.start(t0); n.stop(till + 0.05); };
    /* djup smäll på taktstrecket */ const small = (t, styrka, langd = 1.6) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.35); g.gain.setValueAtTime(styrka, t); g.gain.exponentialRampToValueAtTime(0.001, t + langd); o.connect(g); g.connect(ut); o.start(t); o.stop(t + langd + 0.05); const n = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createGain(); n.buffer = brus; f.type = 'lowpass'; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(240, t + langd * 0.8); h.gain.setValueAtTime(styrka * 0.5, t); h.gain.exponentialRampToValueAtTime(0.001, t + langd); n.connect(f); f.connect(h); h.connect(ut); n.start(t); n.stop(t + langd + 0.05); };
    svep(takt * 2, takt * 0.75, 0.1); svep(takt * 4, takt * 0.5, 0.1); svep(takt * 14, takt, 0.2); svep(takt * 22, takt * 0.75, 0.16);
    small(takt * 4, 0.35, 1.1); small(takt * 12, 0.5); small(takt * 14, 0.6); small(takt * 18, 0.45); small(takt * 22, 0.62, 2.2); small(takt * 22 + slag * 4, 0.55, 2.4);
  }];
};
