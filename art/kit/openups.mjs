// The sky a roof's upper side sees, put right in a packed .glb: leaves laid a hair's breadth over one another were baked as
// if each lay in the dark under the next, so that but for a few the roof was black without a sun on it. What faces up in the
// named stuff (its normal above 0.6) is given at least LEAST of the sky, seen straight up.
// Usage: node art/kit/openups.mjs public/models/makigoya.glb thatch 0.86
import fs from 'fs'; import { MeshoptEncoder as E } from 'meshoptimizer'; import { MeshoptDecoder as D } from 'three/examples/jsm/libs/meshopt_decoder.module.js'; await E.ready; await D.ready;
const [,, file, stuff, least = '0.86'] = process.argv, b = fs.readFileSync(file), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n, 28 + n + b.readUInt32LE(20 + n)), add = []; let end = bin.length, done = 0;
const view = (i) => { const e = J.bufferViews[i].extensions.EXT_meshopt_compression, out = new Uint8Array(e.count * e.byteStride); D.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength), e.mode, e.filter); return { e, out }; };
const views = new Map(), of = (i) => { if (!views.has(i)) views.set(i, view(i)); return views.get(i); }, touched = new Set();
for (const m of J.meshes) for (const p of m.primitives) {
  if (J.materials[p.material]?.name !== stuff || /shadow/.test(m.name) || p.attributes._AO === undefined) continue;
  const N = J.accessors[p.attributes.NORMAL], A = J.accessors[p.attributes._AO], vn = of(N.bufferView), va = of(A.bufferView), dn = new DataView(vn.out.buffer); touched.add(A.bufferView);
  for (let i = 0; i < N.count; i++) {
    if (dn.getInt16((N.byteOffset ?? 0) + i * vn.e.byteStride + 2, true) / 32767 <= 0.6) continue;
    const o = (A.byteOffset ?? 0) + i * va.e.byteStride; if (va.out[o + 3] >= +least * 255) continue; va.out.set([128, 255, 128, Math.round(+least * 255)], o); done++;
  }
}
for (const i of touched) { const { e, out } = views.get(i), q = E.encodeGltfBuffer(out, e.count, e.byteStride, e.mode); delete e.filter; e.byteOffset = end; e.byteLength = q.length; add.push(Buffer.from(q)); end += q.length; const pad = -end & 3; if (pad) { add.push(Buffer.alloc(pad)); end += pad; } }
J.buffers[0].byteLength = end; let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]); const h = Buffer.alloc(20), k = Buffer.alloc(8);
h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + end, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4E4F534A, 16); k.writeUInt32LE(end, 0); k.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(file, Buffer.concat([h, js, k, bin, ...add])); console.log(file, stuff, done, 'points opened to the sky');
