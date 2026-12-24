// Look 2: many pieces of a thing built on the island (a house, a pier) made one shape a material, so that it is drawn in a
// few calls. The pieces' own shade (_ao: which way it is open, painted in the piece's own space) and their normals are
// turned with them. Shapes only, no pictures; whoever calls sees to it that no id is drawn from the world's chance.
import * as THREE from 'three';

/** One mesh of a model file, and where it goes (in the space of the merged thing). */
export interface Part { geo: THREE.BufferGeometry; /** its colours are to be taken so many times (the file's colorScale) */ k: number; m: THREE.Matrix4 }
export interface Merged { geo: THREE.BufferGeometry; k: number }

const _n = new THREE.Matrix3(), _r = new THREE.Matrix3(), _v = new THREE.Vector3();
type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const kinds: Record<string, { size: number; make: (n: number) => THREE.TypedArray; norm: boolean }> = {
  position: { size: 3, make: (n) => new Float32Array(n), norm: false }, normal: { size: 4, make: (n) => new Int8Array(n), norm: true },   // (four to a normal: the graphics card takes bytes by fours)
  color: { size: 4, make: (n) => new Uint16Array(n), norm: true }, uv: { size: 2, make: (n) => new Float32Array(n), norm: false },
  _ao: { size: 4, make: (n) => new Uint8Array(n), norm: true }, _nb: { size: 4, make: (n) => new Uint8Array(n), norm: true },
};
/** The attributes a merged shape can carry. One that some of the pieces lack is filled with what means "nothing". */
const EMPTY: Record<string, number[]> = { position: [0, 0, 0], normal: [0, 1, 0, 0], color: [1, 1, 1, 1], uv: [0, 0], _ao: [0.5, 1, 0.5, 1], _nb: [0, 0, 0, 0] };

/** One shape of all of them. bare: the places alone (a shape that only casts a shadow). */
export function mergeParts(parts: Part[], bare = false): Merged {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
  const names = Object.keys(kinds).filter((k) => (bare ? k === 'position' : parts.some((p) => p.geo.attributes[k]))), k = Math.max(1e-6, ...parts.map((p) => p.k));
  const out: Record<string, THREE.TypedArray> = {}; for (const a of names) out[a] = kinds[a].make(nv * kinds[a].size);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v0 = 0, i0 = 0;
  for (const p of parts) {
    const A = p.geo.attributes, n = A.position.count, flip = p.m.determinant() < 0;
    _n.getNormalMatrix(p.m); _r.setFromMatrix4(p.m);
    for (const a of names) {
      const src = A[a] as Attr | undefined, { size } = kinds[a], to = out[a], e = EMPTY[a];
      for (let i = 0; i < n; i++) {
        const o = (v0 + i) * size;
        if (a === 'position') { _v.fromBufferAttribute(src!, i).applyMatrix4(p.m); to[o] = _v.x; to[o + 1] = _v.y; to[o + 2] = _v.z; }
        else if (a === 'normal') { if (src) _v.fromBufferAttribute(src, i); else _v.set(0, 1, 0); _v.applyMatrix3(_n).normalize(); to[o] = Math.round(_v.x * 127); to[o + 1] = Math.round(_v.y * 127); to[o + 2] = Math.round(_v.z * 127); }
        else if (a === 'uv') { to[o] = src ? src.getX(i) : 0; to[o + 1] = src ? src.getY(i) : 0; }
        else if (a === 'color') { const s = 65535 * p.k / k; to[o] = src ? src.getX(i) * s : s; to[o + 1] = src ? src.getY(i) * s : s; to[o + 2] = src ? src.getZ(i) * s : s; to[o + 3] = src && src.itemSize > 3 ? src.getW(i) * 65535 : 65535; }
        else if (a === '_ao' && src) {   // (the way it is open to is turned, how far it is open is not)
          _v.set(src.getX(i) * 2 - 1, src.getY(i) * 2 - 1, src.getZ(i) * 2 - 1); const l = _v.length(); _v.applyMatrix3(_r); const q = _v.length(); if (q > 1e-6) _v.multiplyScalar(l / q);
          to[o] = Math.round((_v.x * 0.5 + 0.5) * 255); to[o + 1] = Math.round((_v.y * 0.5 + 0.5) * 255); to[o + 2] = Math.round((_v.z * 0.5 + 0.5) * 255); to[o + 3] = Math.round(src.getW(i) * 255);
        } else { to[o] = (src ? src.getX(i) : e[0]) * 255; to[o + 1] = (src ? src.getY(i) : e[1]) * 255; to[o + 2] = (src ? src.getZ(i) : e[2]) * 255; to[o + 3] = (src ? src.getW(i) : e[3]) * 255; }
      }
    }
    const I = p.geo.index, m = I ? I.count : n;
    for (let i = 0; i < m; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; idx[i0 + i] = v0 + a; idx[i0 + i + 1] = v0 + (flip ? c : b); idx[i0 + i + 2] = v0 + (flip ? b : c); }
    v0 += n; i0 += m;
  }
  const geo = new THREE.BufferGeometry(); for (const a of names) geo.setAttribute(a, new THREE.BufferAttribute(out[a], kinds[a].size, kinds[a].norm));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
  return { geo, k };
}

/** Shapes already in the same space, one after another: no more than copying, so a piece that is put up costs the frame
 *  only its own turning (mergeParts), whatever stands there already. Null if they do not carry the same. */
export function joinGeos(l: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  const A = l[0].attributes, names = Object.keys(A); let nv = 0, ni = 0;
  for (const g of l) { if (Object.keys(g.attributes).length !== names.length || names.some((n) => !g.attributes[n])) return null; nv += g.attributes.position.count; ni += g.index!.count; }
  const geo = new THREE.BufferGeometry();
  for (const n of names) { const a = A[n] as THREE.BufferAttribute, to = new (a.array.constructor as new (n: number) => THREE.TypedArray)(nv * a.itemSize); let o = 0; for (const g of l) { const q = g.attributes[n].array as THREE.TypedArray; to.set(q, o); o += q.length; } geo.setAttribute(n, new THREE.BufferAttribute(to, a.itemSize, a.normalized)); }
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v0 = 0, i0 = 0;
  for (const g of l) { const q = g.index!.array; for (let i = 0; i < q.length; i++) idx[i0 + i] = q[i] + v0; i0 += q.length; v0 += g.attributes.position.count; }
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); const box = geo.boundingBox = new THREE.Box3(), S = geo.boundingSphere = new THREE.Sphere(); for (const g of l) box.union(g.boundingBox!); box.getBoundingSphere(S); return geo;
}
