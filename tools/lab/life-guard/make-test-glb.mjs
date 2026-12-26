// The model file the browser check loads (test-model.glb): a plain little shelf of our own making, thirty boards in five
// materials with two pictures inside — many parts on purpose, so that a loader which draws from the world's chance is
// sure to show. Written from numbers here; no outside material.
// Usage: node tools/lab/life-guard/make-test-glb.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const h = Buffer.alloc(8); h.writeUInt32BE(d.length); h.write(t, 4, 'ascii'); const e = Buffer.alloc(4); e.writeUInt32BE(crc(Buffer.concat([h.subarray(4), d]))); return Buffer.concat([h, d, e]); };
function png(n, f) {
  const raw = Buffer.alloc(n * (n * 3 + 1)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f(x, y).forEach((v, c) => { raw[y * (n * 3 + 1) + 1 + x * 3 + c] = v; });
  const h = Buffer.alloc(13); h.writeUInt32BE(n); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const P = [], N = [], U = [], I = [];
for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) {
  const st = P.length / 3;
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = s / 2; p[b] = (u * s) / 2; p[c] = v / 2; const n = [0, 0, 0]; n[a] = s; P.push(...p); N.push(...n); U.push((u + 1) / 2, (v + 1) / 2); }
  I.push(st, st + 1, st + 2, st, st + 2, st + 3);
}
const parts = [Buffer.from(new Float32Array(P).buffer), Buffer.from(new Float32Array(N).buffer), Buffer.from(new Float32Array(U).buffer), Buffer.from(new Uint16Array(I).buffer),
  png(64, (x, y) => { const g = 20 * Math.sin(x * 0.9 + 2 * Math.sin(y * 0.1)); return [150 + g, 110 + g, 70 + g]; }), png(32, (x, y) => ((x >> 3) + (y >> 3)) % 2 ? [90, 160, 170] : [225, 215, 190])];
const views = []; let at = 0; const bin = [];
parts.forEach((b, i) => { views.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...(i < 3 ? { target: 34962 } : i === 3 ? { target: 34963 } : {}) }); const pad = (4 - (b.length % 4)) % 4; bin.push(b, Buffer.alloc(pad)); at += b.length + pad; });
const nodes = []; for (let k = 0; k < 30; k++) nodes.push({ name: `board${k}`, mesh: k % 5, translation: [(k % 5) * 0.32 - 0.64, Math.floor(k / 5) * 0.3 + 0.05, 0], scale: [0.3, k % 2 ? 0.06 : 0.22, 0.25] });
const json = { asset: { version: '2.0', generator: 'make-test-glb.mjs' }, scene: 0, scenes: [{ nodes: [30] }], nodes: [...nodes, { name: 'shelf', children: nodes.map((_, i) => i) }],
  meshes: [0, 1, 2, 3, 4].map((m) => ({ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: m }] })),
  materials: [0, 1, 2, 3, 4].map((m) => ({ name: `m${m}`, pbrMetallicRoughness: { baseColorFactor: [1 - m * 0.1, 0.9, 0.7 + m * 0.07, 1], metallicFactor: 0, roughnessFactor: 0.4 + m * 0.1, ...(m < 4 ? { baseColorTexture: { index: m % 2 } } : {}) } })),
  textures: [{ source: 0, sampler: 0 }, { source: 1, sampler: 0 }], images: [{ bufferView: 4, mimeType: 'image/png' }, { bufferView: 5, mimeType: 'image/png' }], samplers: [{}],
  accessors: [{ bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] }, { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: 24, type: 'VEC2' }, { bufferView: 3, componentType: 5123, count: 36, type: 'SCALAR' }],
  bufferViews: views, buffers: [{ byteLength: at }] };
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
const head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + at, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
const bh = Buffer.alloc(8); bh.writeUInt32LE(at); bh.writeUInt32LE(0x004e4942, 4);
const out = new URL('./test-model.glb', import.meta.url); fs.writeFileSync(out, Buffer.concat([head, js, bh, ...bin])); console.log(out.pathname, fs.statSync(out).size, 'bytes');
