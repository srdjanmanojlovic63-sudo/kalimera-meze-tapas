/** Koderna som kompisar skickar till varandra måste tåla att kopieras genom chattar och ge samma handskakning på andra sidan. */
import { describe, expect, it } from 'vitest';
import { card, pack, toSdp, unpack, type Card } from '../src/client/game/p2p.ts';

const FP = Array.from({ length: 32 }, (_, i) => ((i * 37 + 11) & 255).toString(16).padStart(2, '0').toUpperCase()).join(':');
const SDP = ['v=0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'a=candidate:1 1 udp 2113937151 192.168.1.23 52685 typ host generation 0', 'a=candidate:2 1 udp 2113937151 9e90c3d1-f889-4d93-b342-f5134511093e.local 52248 typ host', 'a=candidate:3 1 udp 1677729535 203.0.113.9 61001 typ srflx raddr 0.0.0.0 rport 0', 'a=candidate:4 1 udp 2113939711 2001:db8::1:2 50000 typ host', 'a=candidate:5 1 tcp 1518280447 192.168.1.23 9 typ host tcptype active', 'a=candidate:6 1 udp 2113937151 127.0.0.1 1234 typ host', 'a=ice-ufrag:N4qR', 'a=ice-pwd:abcdefghijklmnopqrstuvwx', `a=fingerprint:sha-256 ${FP}`, ''].join('\r\n');
const K = (answer = false): Card => card(SDP, { answer, id: 41234, room: 'ABCD', name: 'Åsa Öberg' });

describe('koder för direktkontakt', () => {
  it('plockar ut rätt adresser, den publika först', () => { const k = K(); expect(k.c.map((c) => c.ip)).toEqual(['203.0.113.9', '192.168.1.23', '9e90c3d1-f889-4d93-b342-f5134511093e.local', '2001:db8::1:2']); expect(k.c[0]!.rfl).toBe(true); expect(k.fp.length).toBe(32); });
  it('ger samma innehåll efter packning, även mitt i ett chattmeddelande med radbrytningar', () => {
    const k = K(), c = pack(k); expect(c.length).toBeLessThan(260); const cut = c.replace(/(.{40})/g, '$1\n'); const r = unpack(`Hej! ${cut} `, false); expect(typeof r).toBe('object'); const q = r as Card; expect({ ...q, fp: [...q.fp], c: 0 }).toEqual({ ...k, fp: [...k.fp], c: 0 }); expect(q.c.map((x) => [x.port, x.rfl])).toEqual(k.c.map((x) => [x.port, x.rfl])); expect(q.c[3]!.ip).toBe('2001:0db8:0000:0000:0000:0000:0001:0002');
    const s = toSdp(q); expect(s).toContain(`a=fingerprint:sha-256 ${FP}`); expect(s).toContain('a=ice-ufrag:N4qR'); expect(s).toContain('a=setup:actpass'); expect(toSdp({ ...q, answer: true })).toContain('a=setup:active');
  });
  it('säger till på svenska när koden är fel', () => {
    const c = pack(K()); expect(unpack('hej på dig', false)).toMatch(/ingen kod/); expect(unpack(c, true)).toMatch(/inbjudan/); expect(unpack(pack(K(true)), false)).toMatch(/svar/); expect(unpack(c.slice(0, -4), false)).toMatch(/inte hel/); const i = 60; expect(unpack(c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1), false)).toMatch(/inte hel/);
  });
  it('kraschar aldrig på skräp', () => { for (let n = 0; n < 300; n++) { let t = 'RZV'; for (let i = 0; i < 80 + (n % 90); i++) t += 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[(n * 31 + i * i * 7 + i * 13) % 64]; expect(typeof unpack(t, false)).toBe('string'); } });
});
