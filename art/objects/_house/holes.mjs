// Is there a place where one sees the inside of a surface? Rays from all round, aimed at every part of a shape; the first thing each meets must turn its face to the eye
// (thatch is double-sided and may do as it likes).      node art/objects/_house/holes.mjs ie-dai ...    -> per state and level: share of rays that met a back, and where
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; const { MathUtils, Matrix4, Quaternion, Vector3 } = await import(path.join(import.meta.dirname, '../../node_modules/three/build/three.module.js'))
const HERE = import.meta.dirname, req = createRequire(path.join(HERE, '../../kit/x.mjs')), { MeshoptDecoder: D } = req('meshoptimizer'); await D.ready
const N = +(process.env.RAYS ?? 5000), CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, W = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }; let bad = 0
for (const id of process.argv.slice(2)) {
  const b = fs.readFileSync(path.join(HERE, '../../../public/models', id + '.glb')), jl = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), views = {}
  const view = i => views[i] ??= (() => { const v = J.bufferViews[i], e = v.extensions?.EXT_meshopt_compression ?? v.extensions?.KHR_meshopt_compression; if (!e) return { d: new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)), s: v.byteStride }
    const d = new Uint8Array(e.count * e.byteStride); D.decodeGltfBuffer(d, e.count, e.byteStride, new Uint8Array(bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength)), e.mode, e.filter); return { d, s: e.byteStride } })()
  const acc = i => { const a = J.accessors[i], v = view(a.bufferView), T = CT[a.componentType], n = W[a.type], st = (v.s ?? n * T.BYTES_PER_ELEMENT), o = new Float64Array(a.count * n), dv = new T(v.d.slice().buffer), s = st / T.BYTES_PER_ELEMENT, o0 = (a.byteOffset ?? 0) / T.BYTES_PER_ELEMENT, k = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1; for (let q = 0; q < a.count; q++) for (let c = 0; c < n; c++) o[q * n + c] = dv[o0 + q * s + c] / k; return o }
  const G = {}; const walk = (i, M, key) => { const n = J.nodes[i], L = new Matrix4(); if (n.matrix) L.fromArray(n.matrix); else L.compose(new Vector3(...(n.translation ?? [0, 0, 0])), new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(...(n.scale ?? [1, 1, 1])))
    const K = M.clone().multiply(L); if (n.extras?.lod) key = n.extras.state + '/' + n.extras.lod
    if (n.mesh !== undefined) for (const p of J.meshes[n.mesh].primitives) { const P = acc(p.attributes.POSITION), I = p.indices !== undefined ? acc(p.indices) : P.map((_, q) => q).slice(0, P.length / 3), m = J.materials?.[p.material]?.name ?? 'cast', g = G[key ?? n.name] ??= { t: [], m: [] }, v = new Vector3(); for (let q = 0; q < I.length; q++) { v.fromArray(P, I[q] * 3).applyMatrix4(K); g.t.push(v.x, v.y, v.z); if (q % 3 === 0) g.m.push(m) } }
    for (const c of n.children ?? []) walk(c, K, key) }
  for (const r of J.scenes[0].nodes) walk(r, new Matrix4(), null)
  let shapes = 0, worst = 0
  for (const [k, g] of Object.entries(G)) { shapes++; const t = Float64Array.from(g.t), n = g.m.length, rnd = () => MathUtils.seededRandom(), E = new Float64Array(n * 6), C = new Float64Array(n * 4); MathUtils.seededRandom(7)
    for (let i = 0; i < n; i++) { const o = i * 9; for (let c = 0; c < 3; c++) { E[i * 6 + c] = t[o + 3 + c] - t[o + c]; E[i * 6 + 3 + c] = t[o + 6 + c] - t[o + c]; C[i * 4 + c] = (t[o + c] + t[o + 3 + c] + t[o + 6 + c]) / 3 } C[i * 4 + 3] = Math.max(...[0, 3, 6].map(q => (t[o + q] - C[i * 4]) ** 2 + (t[o + q + 1] - C[i * 4 + 1]) ** 2 + (t[o + q + 2] - C[i * 4 + 2]) ** 2)) + 1e-12 }
    let hit = 0; const back = {}
    for (let q = 0; q < N; q++) { const f = Math.floor(rnd() * n) % n, z = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - z * z), dx = s * Math.cos(a), dy = z, dz = s * Math.sin(a); let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w }
      const ox = t[f * 9] + E[f * 6] * u + E[f * 6 + 3] * w - dx * 20, oy = t[f * 9 + 1] + E[f * 6 + 1] * u + E[f * 6 + 4] * w - dy * 20, oz = t[f * 9 + 2] + E[f * 6 + 2] * u + E[f * 6 + 5] * w - dz * 20; let best = 1e9, bi = -1, bd = 0
      for (let i = 0; i < n; i++) { const cx = C[i * 4] - ox, cy = C[i * 4 + 1] - oy, cz = C[i * 4 + 2] - oz, pr = cx * dx + cy * dy + cz * dz; if (cx * cx + cy * cy + cz * cz - pr * pr > C[i * 4 + 3]) continue
        const e = i * 6, ax = E[e], ay = E[e + 1], az = E[e + 2], bx = E[e + 3], by = E[e + 4], bz = E[e + 5], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (Math.abs(det) < 1e-14) continue
        const tx = ox - t[i * 9], ty = oy - t[i * 9 + 1], tz = oz - t[i * 9 + 2], uu = (tx * px + ty * py + tz * pz) / det; if (uu < -1e-7 || uu > 1 + 1e-7) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, vv = (dx * qx + dy * qy + dz * qz) / det; if (vv < -1e-7 || uu + vv > 1 + 1e-7) continue
        const tt = (bx * qx + by * qy + bz * qz) / det; if (tt < best) { best = tt; bi = i; bd = det } }
      if (bi < 0) continue; hit++; if (bd < 0 && g.m[bi] !== 'thatch') (back[g.m[bi]] ??= []).push([ox + dx * best, oy + dy * best, oz + dz * best].map(x => +x.toFixed(2)).join(' ')) }
    if (hit < N * .5) { bad++; console.log(`${id} ${k}: only ${hit} rays met anything: the check itself is wrong`) } const c = Object.values(back).reduce((s, x) => s + x.length, 0), pc = c / Math.max(1, hit) * 100; worst = Math.max(worst, pc); if (pc > .3) { bad++; console.log(`${id} ${k} (${n} tri): ${pc.toFixed(2)}%  ` + Object.entries(back).map(([m, x]) => `${m} ${x.length}: ${x.slice(0, 4).join(' | ')}`).join('; ')) } }
  console.log(`${id}: ${shapes} shapes, worst ${worst.toFixed(2)}% of rays met a back`)
}
process.exit(bad ? 1 : 0)
