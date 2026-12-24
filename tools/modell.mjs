// Gör om en 3D-modell (GLB) till spelets eget lilla format och lägger den i src/client/models/pack/.
// Byggskriptet packar sedan in allt som ligger där i spelet. Kräver ImageMagick (convert) för texturerna.
//
//   node tools/modell.mjs <in.glb> <namn> [--h 2.3 | --w 2 | --d 2] [--box x0,y0,z0,x1,y1,z1] [--fyll]
//        [--vrid 90] [--luta 0] [--rulla 0] [--tri 4000] [--mid .4] [--far .12] [--tex 1024] [--ro 1] [--q 82] [--ljus 1] [--matt 1] [--in center]
//
// Riktning: framsidan mot +z, uppåt +y, origo mitt under modellen. --box lägger modellen i en given låda (samma skala åt alla håll,
// --fyll sträcker den till lådans alla sidor). --tri är antalet trianglar på nära håll, --mid och --far andelen på längre håll.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const [file, name, ...rest] = process.argv.slice(2);
if (!file || !name) { console.log('node tools/modell.mjs <in.glb> <namn> [val]'); process.exit(1); }
const opt = {}; for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) { const k = rest[i].slice(2), v = rest[i + 1]; if (v === undefined || (v.startsWith('--') && Number.isNaN(Number(v)))) opt[k] = true; else { opt[k] = v; i++; } }
const num = (k, d) => (opt[k] === undefined ? d : Number(opt[k]));

// ---------- läs GLB
const buf = readFileSync(file); if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('Filen är ingen GLB'); let js, bin; for (let p = 12; p < buf.length;) { const n = buf.readUInt32LE(p), t = buf.readUInt32LE(p + 4), d = buf.subarray(p + 8, p + 8 + n); if (t === 0x4e4f534a) js = JSON.parse(d.toString('utf8')); else if (t === 0x004e4942) bin ??= d; p += 8 + n; }
if ((js.extensionsRequired ?? []).some((e) => /draco|meshopt/i.test(e))) throw new Error('Komprimerad GLB stöds inte: ' + js.extensionsRequired);
const view = (i) => { const v = js.bufferViews[i]; return { d: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), stride: v.byteStride }; };
const TYPE = { 5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 1], 5126: ['readFloatLE', 4, 1] }, COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const acc = (i) => { const a = js.accessors[i], [fn, sz, mx] = TYPE[a.componentType], n = COMP[a.type], o = new Float64Array(a.count * n); if (a.bufferView === undefined) return o; const { d, stride } = view(a.bufferView), st = stride ?? sz * n, b = a.byteOffset ?? 0; for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const v = d[fn](b + k * st + c * sz); o[k * n + c] = a.normalized ? Math.max(-1, v / mx) : v; } return o; };
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const local = (n) => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1], [tx, ty, tz] = n.translation ?? [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1]; };
const P = [], N = [], U = [], I = [], mats = new Set(); let parts = 0;
const cof = (m) => [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8], m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9], m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]];
const walk = (i, M) => {
  const n = js.nodes[i], W = mul(M, local(n)), C = cof(W), neg = W[0] * C[0] + W[1] * C[1] + W[2] * C[2] < 0;
  if (n.mesh !== undefined) for (const pr of js.meshes[n.mesh].primitives) {
    if ((pr.mode ?? 4) !== 4) continue; parts++; mats.add(pr.material ?? -1); const p = acc(pr.attributes.POSITION), nr = pr.attributes.NORMAL !== undefined ? acc(pr.attributes.NORMAL) : null, uv = pr.attributes.TEXCOORD_0 !== undefined ? acc(pr.attributes.TEXCOORD_0) : null, b = P.length / 3, cnt = p.length / 3;
    for (let k = 0; k < cnt; k++) { const [x, y, z] = [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]; P.push(W[0] * x + W[4] * y + W[8] * z + W[12], W[1] * x + W[5] * y + W[9] * z + W[13], W[2] * x + W[6] * y + W[10] * z + W[14]); if (nr) { const [a, c, d] = [nr[k * 3], nr[k * 3 + 1], nr[k * 3 + 2]], q = [C[0] * a + C[3] * c + C[6] * d, C[1] * a + C[4] * c + C[7] * d, C[2] * a + C[5] * c + C[8] * d], l = Math.hypot(...q) || 1, s = neg ? -1 : 1; N.push(q[0] / l * s, q[1] / l * s, q[2] / l * s); } else N.push(0, 0, 0); U.push(uv ? uv[k * 2] : 0, uv ? uv[k * 2 + 1] : 0); }
    const ix = pr.indices !== undefined ? acc(pr.indices) : Float64Array.from({ length: cnt }, (_, k) => k); for (let k = 0; k + 2 < ix.length; k += 3) if (neg) I.push(b + ix[k], b + ix[k + 2], b + ix[k + 1]); else I.push(b + ix[k], b + ix[k + 1], b + ix[k + 2]);
  }
  for (const c of n.children ?? []) walk(c, W);
};
const E = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (const n of js.scenes[js.scene ?? 0].nodes) walk(n, E); if (!I.length) throw new Error('Modellen är tom');
const before = I.length / 3;

// ---------- vrid, skala och ställ på marken
const rad = Math.PI / 180, rot = (a, i, j, v) => { const c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < v.length; k += 3) { const x = v[k + i], y = v[k + j]; v[k + i] = c * x - s * y; v[k + j] = s * x + c * y; } };
for (const v of [P, N]) { if (opt.rulla) rot(num('rulla') * rad, 0, 1, v); if (opt.luta) rot(num('luta') * rad, 1, 2, v); if (opt.vrid) rot(num('vrid') * rad, 2, 0, v); }
const box = (ix = null) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; const put = (k) => { for (let c = 0; c < 3; c++) { a[c] = Math.min(a[c], P[k * 3 + c]); b[c] = Math.max(b[c], P[k * 3 + c]); } }; if (ix) for (const k of ix) put(k); else for (let k = 0; k < P.length / 3; k++) put(k); return [a, b]; };
{ const [a, b] = box(I), s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let k = [1, 1, 1], o = [0, 0, 0];
  if (opt.box) { const q = String(opt.box).split(',').map(Number), t = [q[3] - q[0], q[4] - q[1], q[5] - q[2]], f = Math.min(t[0] / s[0], t[1] / s[1], t[2] / s[2]); k = opt.fyll ? [t[0] / s[0], t[1] / s[1], t[2] / s[2]] : [f, f, f]; o = [0, 1, 2].map((c) => (c === 1 && opt.in !== 'center' ? q[1] - a[1] * k[1] : (q[c] + q[c + 3]) / 2 - ((a[c] + b[c]) / 2) * k[c])); }
  else { const f = opt.h ? num('h') / s[1] : opt.w ? num('w') / s[0] : opt.d ? num('d') / s[2] : 1; k = [f, f, f]; o = [-((a[0] + b[0]) / 2) * f, -a[1] * f, -((a[2] + b[2]) / 2) * f]; }
  for (let i = 0; i < P.length; i++) P[i] = P[i] * k[i % 3] + o[i % 3]; if (opt.fyll) for (let i = 0; i < N.length; i += 3) { const q = [N[i] / k[0], N[i + 1] / k[1], N[i + 2] / k[2]], l = Math.hypot(...q) || 1; for (let c = 0; c < 3; c++) N[i + c] = q[c] / l; } }
if (N.every((x) => x === 0)) for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += n[k]; }
for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }

// ---------- slå ihop lika hörn, förenkla i tre nivåer
const [mn, mx] = box(I), dim = Math.max(...[0, 1, 2].map((c) => mx[c] - mn[c])); const seen = new Map(), map = new Uint32Array(P.length / 3), keep = [];
for (let i = 0; i < map.length; i++) { const k = [0, 1, 2].map((c) => Math.round((P[i * 3 + c] / dim) * 40000)).join() + '|' + [0, 1, 2].map((c) => Math.round(N[i * 3 + c] * 60)).join() + '|' + Math.round(U[i * 2] * 8192) + ',' + Math.round(U[i * 2 + 1] * 8192); let v = seen.get(k); if (v === undefined) { seen.set(k, (v = keep.length)); keep.push(i); } map[i] = v; }
const pos = new Float32Array(keep.length * 3), att = new Float32Array(keep.length * 5); keep.forEach((i, k) => { for (let c = 0; c < 3; c++) { pos[k * 3 + c] = P[i * 3 + c]; att[k * 5 + c] = N[i * 3 + c]; } att[k * 5 + 3] = U[i * 2]; att[k * 5 + 4] = U[i * 2 + 1]; });
let ix0 = Uint32Array.from(I, (i) => map[i]); { const o = []; for (let i = 0; i < ix0.length; i += 3) if (ix0[i] !== ix0[i + 1] && ix0[i + 1] !== ix0[i + 2] && ix0[i] !== ix0[i + 2]) o.push(ix0[i], ix0[i + 1], ix0[i + 2]); ix0 = Uint32Array.from(o); }
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
const simp = (ix, n, err, w = 1) => { const t = Math.floor(n) * 3; if (ix.length <= t) return ix; return MeshoptSimplifier.simplifyWithAttributes(ix, pos, 3, att, 5, [0.5 * w, 0.5 * w, 0.5 * w, 1 * w, 1 * w], null, t, err, ['Prune'])[0]; };
const tri = num('tri', 4000); ix0 = simp(ix0, tri, 0.02); if (ix0.length > tri * 3 * 1.15) ix0 = simp(ix0, tri, 0.2, 0.2);
const n0 = ix0.length / 3; let ix1 = simp(ix0, n0 * num('mid', 0.4), 0.04, 0.4), ix2 = simp(ix1, n0 * num('far', 0.12), 0.12, 0.1); const want = n0 * num('far', 0.12) * 3; if (ix2.length > want * 1.6) ix2 = MeshoptSimplifier.simplifySloppy(ix1, pos, 3, null, Math.floor(want / 3) * 3, 0.15)[0]; if (!ix2.length) ix2 = ix1;
{ const [re, un] = MeshoptEncoder.reorderMesh(ix0, true, true); // skriver om ix0 och ger nya hörnnummer
  const p2 = new Float32Array(un * 3), a2 = new Float32Array(un * 5); for (let i = 0; i < re.length; i++) { const k = re[i]; if (k === 0xffffffff) continue; p2.set(pos.subarray(i * 3, i * 3 + 3), k * 3); a2.set(att.subarray(i * 5, i * 5 + 5), k * 5); } ix1 = ix1.map((i) => re[i]); ix2 = ix2.map((i) => re[i]); var V = un, PP = p2, AA = a2; }
if (V > 65535) throw new Error('För många hörn: ' + V);

// ---------- packa geometrin: skillnader mellan grannar, låga och höga bytes var för sig, sedan deflate
const [lo, hi] = (() => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < PP.length; i++) { a[i % 3] = Math.min(a[i % 3], PP[i]); b[i % 3] = Math.max(b[i % 3], PP[i]); } return [a, b]; })();
const out = []; const plane = (n, f) => { const l = new Uint8Array(n), h = new Uint8Array(n); let p = 0; for (let i = 0; i < n; i++) { const v = f(i) & 0xffff, s = ((v - p) << 16) >> 16, z = ((s << 1) ^ (s >> 15)) & 0xffff; p = v; l[i] = z & 255; h[i] = z >> 8; } out.push(l, h); };
for (let c = 0; c < 3; c++) plane(V, (i) => Math.round(((PP[i * 3 + c] - lo[c]) / (hi[c] - lo[c] || 1)) * 65535)); for (let c = 0; c < 3; c++) plane(V, (i) => Math.round(AA[i * 5 + c] * 127) & 255); let odd = 0; for (let c = 3; c < 5; c++) plane(V, (i) => { const u = AA[i * 5 + c]; if (u < -0.001 || u > 1.001) odd++; return Math.round(Math.min(1, Math.max(0, u)) * 65535); });
for (const ix of [ix0, ix1, ix2]) plane(ix.length, (i) => ix[i]); const geo = deflateRawSync(Buffer.concat(out), { level: 9 });

// ---------- texturer: färg i en WebP, normal, råhet, metall och eventuell glöd staplade i en gråskalig WebP
const tmp = mkdtempSync(join(tmpdir(), 'modell-')); const im = (a, o = {}) => execFileSync('convert', a, { maxBuffer: 1 << 28, ...o });
const matI = [...mats].find((i) => js.materials?.[i]?.pbrMetallicRoughness?.baseColorTexture) ?? [...mats][0], mat = js.materials?.[matI] ?? {}, pbr = mat.pbrMetallicRoughness ?? {}; if (mats.size > 1) console.log(`Obs: ${mats.size} material, bara ett används`);
const img = (t, f) => { if (!t) return null; const tx = js.textures[t.index], s = js.images[tx.source ?? tx.extensions?.EXT_texture_webp?.source]; const d = s.uri ? Buffer.from(s.uri.split(',')[1], 'base64') : view(s.bufferView).d; const p = join(tmp, f); writeFileSync(p, d); return p; };
const S = num('tex', 1024), S2 = S / 2, q = num('q', 82), fA = img(pbr.baseColorTexture, 'a'), fN = img(mat.normalTexture, 'n'), fR = img(pbr.metallicRoughnessTexture, 'r'), fE = img(mat.emissiveTexture, 'e');
const col = pbr.baseColorFactor ?? [1, 1, 1, 1]; let webA; { const o = join(tmp, 'a.webp'); const mod = ['-modulate', `${Math.round(num('ljus', 1) * 100)},${Math.round(num('matt', 1) * 100)}`]; im([...(fA ? [fA] : ['-size', '16x16', `xc:rgb(${col.slice(0, 3).map((x) => Math.round(255 * Math.pow(x, 1 / 2.2))).join()})`]), '-alpha', 'off', '-colorspace', 'sRGB', '-resize', `${S}x${S}!`, ...mod, '-strip', '-quality', String(q), '-define', 'webp:method=6', '-define', 'webp:use-sharp-yuv=true', o]); webA = readFileSync(o); }
const raw = (f, ch) => (f ? im([f, '-alpha', 'off', '-resize', `${S2}x${S2}!`, '-depth', '8', ch + ':-']) : null); let webM = Buffer.alloc(0);
if (fN || fR || fE) { const n = raw(fN, 'rgb'), r = raw(fR, 'rgb'), e = raw(fE, 'rgb'), k = S2 * S2, np = e ? 5 : 4, o = Buffer.alloc(k * np); let me = 0, gl = 0; const rf = pbr.roughnessFactor ?? 1, mf = pbr.metallicFactor ?? 1; for (let i = 0; i < k; i++) { o[i] = n ? n[i * 3] : 128; o[k + i] = n ? n[i * 3 + 1] : 128; o[2 * k + i] = r ? Math.round(r[i * 3 + 1] * rf) : Math.round(255 * rf); const m = r ? (r[i * 3 + 2] / 255) * mf : 0, g = e ? Math.max(e[i * 3], e[i * 3 + 1], e[i * 3 + 2]) / 255 : 0; o[3 * k + i] = Math.round(255 * m); if (e) o[4 * k + i] = Math.round(255 * g); me += m; gl += g; } const f = join(tmp, 'm.webp'); im(['-size', `${S2}x${S2 * np}`, '-depth', '8', 'gray:-', '-strip', '-quality', String(Math.min(95, q + 6)), '-define', 'webp:method=6', f], { input: o }); webM = readFileSync(f); console.log(`metall ${(me / k).toFixed(2)}, glöd ${(gl / k).toFixed(3)}`); }
rmSync(tmp, { recursive: true, force: true });

const r4 = (a) => a.map((x) => Math.round(x * 1e4) / 1e4), head = Buffer.from(JSON.stringify({ n: name, nv: V, ni: [ix0.length, ix1.length, ix2.length], lo: r4(lo), hi: r4(hi), s: S, ro: num('ro', 1), g: geo.length, a: webA.length, m: webM.length, np: webM.length ? (fE ? 5 : 4) : 0 })); const len = Buffer.alloc(4); len.writeUInt32LE(head.length);
const dir = join(root, 'src/client/models/pack'); mkdirSync(dir, { recursive: true }); const all = Buffer.concat([len, head, geo, webA, webM]); writeFileSync(join(dir, name + '.mdl'), all);
console.log(`${name}: ${parts} delar, ${before} → ${ix0.length / 3} / ${ix1.length / 3} / ${ix2.length / 3} trianglar, ${V} hörn, mått ${r4(hi.map((x, c) => x - lo[c])).join(' × ')} m, ${(all.length / 1024).toFixed(0)} kB (form ${(geo.length / 1024).toFixed(0)}, färg ${(webA.length / 1024).toFixed(0)}, yta ${(webM.length / 1024).toFixed(0)})${odd ? `, OBS ${odd} uv utanför bilden` : ''}`);
