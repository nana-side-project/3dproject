// The shape as the island draws it today, taken from the repository's own builder: its size (to freeze) and its triangles (for old beside new).
// object.json: "old": { "whole": { "from": "src/robots/items.ts", "get": "coconutGeo()", "tint": "7a5a3a" } }   get: any expression that file could write, giving a geometry, a mesh or a group.
// For things made inside a long function (residents.ts), write old.js in the object's folder instead: "from": "art/objects/<id>/old.js", get: "make()".
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'
const KIT = import.meta.dirname, REPO = path.resolve(KIT, '../..'), CACHE = process.env.ART_CACHE ?? path.join(KIT, '../.cache'), id = process.argv[2], file = path.join(KIT, '../objects', id ?? '', 'object.json'); if (!id || !fs.existsSync(file)) { console.log(`write art/objects/${id ?? '<id>'}/object.json first: "id" and "old" are enough to measure (RULES.md, The folder)`); process.exit(1) }
const spec = JSON.parse(fs.readFileSync(file, 'utf8')); if (!Object.keys(spec.old ?? {}).length) console.log(`note: ${id} has no "old" in object.json, so nothing of today's shape was measured or will stand in compare.jpg`)
const all = {}; fs.rmSync(path.join(CACHE, `old-${id}.json`), { force: true })
for (const [state, o] of Object.entries(spec.old ?? {})) {
  const from = path.join(REPO, o.from), out = path.join(CACHE, `old-${id}-${state}.mjs`)
  await build({ stdin: { contents: `import { __old } from ${JSON.stringify(from)}; import * as THREE from 'three'; export { THREE, __old }`, resolveDir: path.join(REPO, 'src') }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', nodePaths: [path.join(KIT, '../node_modules')], loader: { '.jpg': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl', '.mp3': 'empty', '.glsl': 'text' }, define: { 'import.meta.env': '{}', __BUILD__: '"art"' }, external: ['node:*'],
    plugins: [{ name: 'expose', setup(b) { b.onLoad({ filter: /\.[jt]s$/ }, a => a.path === from ? { contents: fs.readFileSync(from, 'utf8') + `\nexport const __old = () => (${o.get});\n`, loader: from.endsWith('ts') ? 'ts' : 'js', resolveDir: path.dirname(from) } : null) } }] })
  // (enough of a page for the island's files to load; nothing is drawn)
  const el = () => new Proxy({ style: {}, addEventListener() {}, removeEventListener() {}, appendChild() {}, setAttribute() {}, getContext: () => new Proxy({}, { get: () => () => ({ data: [] }) }) }, { get: (t, k) => t[k] ?? undefined, set: () => true })
  globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.document ??= { createElement: el, createElementNS: el, addEventListener() {}, body: el(), documentElement: el(), getElementById: () => null, querySelector: () => null }; globalThis.location ??= { search: '', hash: '', href: 'http://x/' }; globalThis.__THREE__ = undefined
  const { THREE, __old } = await import(pathToFileURL(out) + '?' + Date.now()), g = __old(), root = g.isBufferGeometry ? new THREE.Mesh(g) : g; if (g.isObject3D) g.visible = true; root.updateMatrixWorld(true)   // (a part of a building is made hidden)
  const P = [], N = [], C = [], v = new THREE.Vector3(), tint = new THREE.Color('#' + (o.tint ?? 'b0a898'))
  root.traverse(m => { if (!m.isMesh || !m.visible) return; let q = m.geometry; if (q.index) q = q.toNonIndexed(); if (!q.attributes.normal) q.computeVertexNormals(); const a = q.attributes, t = a.aTint ?? a.color, nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), mc = m.material?.color && !m.material.isShaderMaterial && g.isObject3D && !o.tint ? m.material.color : tint
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld); P.push(+v.x.toFixed(5), +v.y.toFixed(5), +v.z.toFixed(5)); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)); C.push(...(t ? [t.getX(i), t.getY(i), t.getZ(i)] : [mc.r, mc.g, mc.b]).map(x => +x.toFixed(3))) } })
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; P.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x) })
  console.log(`old ${id}/${state}: ${P.length / 9} triangles, min [${lo.join(', ')}], max [${hi.join(', ')}], size [${hi.map((x, i) => +(x - lo[i]).toFixed(4)).join(', ')}]`)
  all[state] = { P, N, C, triangles: P.length / 9, painted: !!root.geometry?.attributes?.aTint }; fs.rmSync(out)
}
fs.writeFileSync(path.join(CACHE, `old-${id}.json`), JSON.stringify(all))
