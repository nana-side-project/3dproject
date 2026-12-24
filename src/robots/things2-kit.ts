// The model files (public/models) as robots/things2.ts wants them: per object and state its near, mid and far shapes and
// the plain one it throws its shadow with, each a geometry and a material, and where a hand takes hold. The one place that
// knows how the files are read, so that the common model bank (render/models2.ts) can take its place here.
// Files load one after another, the first time they are asked for; pictures of the same name are one picture.
import * as THREE from 'three';
import { mat } from '../render/common';
import { AIRLIT } from '../render/airlit';
import { AIRLIT2, look2Mat } from '../render/light2';
import { OPEN2 } from '../render/open2';
import { loadModelFile, quietly } from '../render/model-file';

export interface Piece { geo: THREE.BufferGeometry; mat: THREE.Material }
export interface Shape { name: string; /** near, mid, far */ levels: Piece[][]; /** the shape for the shadow maps */ cast: Piece[]; /** near is drawn this far (m), and mid */ upto: [number, number]; ball: THREE.Sphere; at: Record<string, THREE.Vector3> }

type State = { f: Record<string, Shape> | null; failed: boolean };
const files = new Map<string, State>(), pictures = new Map<string, THREE.Texture>(), queue: string[] = []; let busy = false;
/** Where the files are; how far each level goes is the object's own (art/objects/<id>/object.json "upto"), given by the table. */
const reach = new Map<string, [number, number]>();
export const setReach = (id: string, near: number, mid: number) => { reach.set(id, [near, mid]); };

/** The model of this object in this state; null while it is not in (asking for it sends for it), or if it cannot be had. */
export function shapeOf(id: string, state: string): Shape | null {
  let s = files.get(id); if (!s) { s = { f: null, failed: typeof document === 'undefined' }; files.set(id, s); if (!s.failed) { queue.push(id); next(); } }
  return s.f?.[state] ?? null;
}
export const kitState = () => [...files].map(([id, s]) => [id, s.failed ? 'failed' : s.f ? 'in' : 'coming'] as const);
function next() {
  if (busy || !queue.length) return; busy = true; const id = queue.shift()!, s = files.get(id)!;
  loadModelFile(`${import.meta.env.BASE_URL}models/${id}.glb`).then((g) => { s.f = quietly(() => read(id, g.scene)); }).catch((e) => { s.failed = true; console.warn('model not drawn, today\'s shape stays:', id, e); }).finally(() => { busy = false; next(); });
}
function read(id: string, scene: THREE.Object3D): Record<string, Shape> {
  scene.updateMatrixWorld(true); const out: Record<string, Shape> = {}, mats = new Map<string, THREE.Material>();
  const of = (st: string) => out[st] ??= { name: `${id}/${st}`, levels: [[], [], []], cast: [], upto: reach.get(id) ?? [5, 18], ball: new THREE.Sphere(), at: {} };
  scene.traverse((o) => {
    const a = /^at_(.+)$/.exec(o.name); if (a) { for (let p = o.parent; p; p = p.parent) if (p.userData.state) { of(p.userData.state as string).at[a[1]] = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); break; } return; }
    const m = o as THREE.Mesh, q = /^(.*?)__(near|mid|far|shadow)__/.exec(o.name); if (!m.isMesh || !q) return;
    const s = of(q[1]), geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld);
    if (q[2] === 'shadow') { s.cast.push({ geo, mat: castMat() }); return; }
    const src = m.material as THREE.MeshStandardMaterial, A = geo.attributes, cs = (m.userData.colorScale ?? 1) as number, key = [src.name, cs, !!A._pbr, !!A._nb, !!A._sway].join();
    if (A.color) { geo.setAttribute('aCol', A.color); geo.deleteAttribute('color'); }
    for (const [from, to] of [['_ao', 'aAo'], ['_nb', 'aNb'], ['_sway', 'aSw'], ['_pbr', 'aPb']]) if (A[from]) { geo.setAttribute(to, A[from]); geo.deleteAttribute(from); }
    let d = mats.get(key); if (!d) { d = thingMat(src, cs, { pbr: !!A.aPb, nb: !!A.aNb, sway: !!A.aSw }); mats.set(key, d); }
    s.levels[['near', 'mid', 'far'].indexOf(q[2])].push({ geo, mat: d });
  });
  for (const k in out) {
    const s = out[k], box = new THREE.Box3(); for (const p of s.levels[0]) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox!); }
    if (box.isEmpty()) { delete out[k]; continue; } box.getBoundingSphere(s.ball); for (let l = 1; l < 3; l++) if (!s.levels[l].length) s.levels[l] = s.levels[l - 1];
  }
  return out;
}
const shared = (t: THREE.Texture | null) => {
  if (!t) return null; const k = t.name + '|' + t.colorSpace; const had = t.name ? pictures.get(k) : undefined; if (had) { if (had !== t) (t.image as ImageBitmap | undefined)?.close?.(); return had; }
  t.anisotropy = 4; pictures.set(k, t); return t;
};

let _cast: THREE.ShaderMaterial | null = null;
const VS = (o: { pbr: boolean; nb: boolean; sway: boolean }) => `attribute vec4 aCol; attribute vec4 aAo; ${o.nb ? 'attribute vec4 aNb;' : ''} ${o.pbr ? 'attribute vec4 aPb;' : ''}
  varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec2 vUv2; varying vec4 vAo; varying vec4 vNb; varying vec4 vPb; varying vec3 vLp; varying vec3 vLn; varying mat3 vRt;
  void main(){
    #ifdef USE_INSTANCING
    mat4 im = modelMatrix * instanceMatrix;
    #else
    mat4 im = modelMatrix;
    #endif
    vec4 w = im * vec4(position, 1.0); mat3 r = mat3(im);
    vec3 s2 = max(vec3(dot(r[0], r[0]), dot(r[1], r[1]), dot(r[2], r[2])), vec3(1e-9));   // (a thing drawn out along one side keeps its faces' true directions)
    vRt = mat3(r[0] / s2.x, r[1] / s2.y, r[2] / s2.z); vN = normalize(vRt * normal);
    vWp = w.xyz; vCol = aCol.rgb; vUv2 = uv; vLp = position; vLn = normal; vAo = vec4(vRt * (aAo.xyz * 2.0 - 1.0), aAo.w); vNb = ${o.nb ? 'aNb' : 'vec4(0.0)'}; vPb = ${o.pbr ? 'aPb' : 'vec4(1.0, 0.0, 0.0, 1.0)'};
    gl_Position = projectionMatrix * viewMatrix * w; }`;
const castMat = () => _cast ??= look2Mat(mat('void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }', 'void main(){ gl_FragColor = vec4(1.0); }', { opts: { side: THREE.DoubleSide } }), {});
function thingMat(src: THREE.MeshStandardMaterial, cs: number, o: { pbr: boolean; nb: boolean; sway: boolean }): THREE.Material {
  const ex = src.userData, map = shared(src.map), nm = shared(src.normalMap), tri = +(ex.tri ?? 0);
  // (every picture is read outside any branch: ANGLE / Direct3D 11)
  const m = look2Mat(mat(VS(o), `${AIRLIT}${AIRLIT2}${OPEN2}
   varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec2 vUv2; varying vec4 vAo; varying vec4 vNb; varying vec4 vPb; varying vec3 vLp; varying vec3 vLn; varying mat3 vRt;
   uniform sampler2D tMap; uniform sampler2D tNm; uniform vec4 uKit; uniform vec4 uKit2;   // colour's scale, roughness, sheen, light through; three-sided picture's size, bumps
   void main(){
     vec3 n = normalize(vN), ng = n; float back = gl_FrontFacing ? 1.0 : -1.0;
     ${tri ? `vec3 q = vLp * uKit2.x, rw = pow(abs(normalize(vLn)), vec3(4.0)); rw /= rw.x + rw.y + rw.z;
     vec3 pic = texture2D(tMap, q.zy, -0.6).rgb * rw.x + texture2D(tMap, q.xz, -0.6).rgb * rw.y + texture2D(tMap, q.xy, -0.6).rgb * rw.z;
     vec2 a = texture2D(tNm, q.zy, -0.7).xy * 2.0 - 1.0, b = texture2D(tNm, q.xz, -0.7).xy * 2.0 - 1.0, c2 = texture2D(tNm, q.xy, -0.7).xy * 2.0 - 1.0;
     n = normalize(n + normalize(vRt[0]) * (b.x * rw.y + c2.x * rw.z) * uKit2.y + normalize(vRt[1]) * (a.y * rw.x + c2.y * rw.z) * uKit2.y + normalize(vRt[2]) * (a.x * rw.x + b.y * rw.y) * uKit2.y);`
    : `vec3 pic = texture2D(tMap, vUv2, -0.6).rgb;
     vec3 t = texture2D(tNm, vUv2, -0.7).xyz * 2.0 - 1.0; t.xy *= uKit2.y;
     vec3 p0 = dFdx(vWp), p1 = dFdy(vWp); vec2 u0 = dFdx(vUv2), u1 = dFdy(vUv2); vec3 a1 = cross(p1, n), a0 = cross(n, p0);
     vec3 T = a1 * u0.x + a0 * u1.x, B = a1 * u0.y + a0 * u1.y; float dt = max(dot(T, T), dot(B, B)), sc = dt > 0.0 ? inversesqrt(dt) : 0.0;
     n = normalize(T * (t.x * sc) + B * (t.y * sc) + n * t.z);`}
     n *= back; ng *= back;
     vec3 lin = vCol * uKit.x * mix(vec3(1.0), pic, vPb.w); float rough = clamp(uKit.y * vPb.x, 0.08, 1.0), tr = uKit.w;
     vec4 op = open2At(vWp + vec3(0.0, 0.05, 0.0)); float vis = l2Vis(vWp, ng, 0.004, 1.0);
     // the light from all round: from the sky as far as the thing itself and what stands about it leave it open, from the
     // ground below, and from its own near parts
     vec3 bn = normalize(vAo.xyz + n * 0.4 + 1e-4); float own = clamp(vAo.w * clamp(1.0 + dot(n - ng, bn) * 0.8, 0.4, 1.6), 0.0, 1.0), V = min(own, open2Face(op, n));
     vec3 alb = l2Enc(lin), c = airLit2(alb, n, vWp, tr, vis, 0.0); vec3 up = l2Sky(vec3(0.0, 1.0, 0.0));
     float g = ${o.nb ? 'vNb.x' : '(0.5 - 0.5 * n.y) * vAo.w'}; vec3 nb = ${o.nb ? 'vNb.yzw * vNb.yzw' : 'vec3(0.0)'} + (own - V) * vec3(0.07, 0.10, 0.045);
     vec3 key = mix(uL2Sun, uL2Moon, uL2Dir.w), amb = lin * (V * l2Sky(bn) + g * uL2Gnd * mix(0.35, 1.0, op.w) + nb * (up * 0.42 + key * vis * 0.6) + uL2Fill * (0.75 + 0.25 * n.y) * mix(0.4, 1.0, V));
     vec3 dl = l2Lin(c); c = l2Enc(dl + amb); float am = dot(amb, vec3(0.3, 0.55, 0.15)) / max(dot(dl + amb, vec3(0.3, 0.55, 0.15)), 1e-5);
     c = l2Sheen(c, n, vWp, rough, uKit.z, vis, V); l2Amb = am;
     gl_FragColor = vec4(fogIt(c, vWp), l2Alpha()); }`, { uniforms: { tMap: { value: map ?? white() }, tNm: { value: nm ?? flat() }, uKit: { value: new THREE.Vector4(cs, src.roughness, Math.min(1, ex.spec ?? 1), ex.trans ?? 0) }, uKit2: { value: new THREE.Vector4(tri, src.normalScale?.x ?? 1, 0, 0) } }, opts: { side: src.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide } }));
  m.name = 'things2 ' + src.name; return m;
}
const one = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
let _w: THREE.Texture | null = null, _fl: THREE.Texture | null = null;
const white = () => _w ??= one(255, 255, 255), flat = () => _fl ??= one(128, 128, 255);
