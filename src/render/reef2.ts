// The new look's reef (render/look.ts): the corals, clams, anemones, rocks and what lies on the sea floor of the residents'
// island, drawn from the model files (public/models, made by art/objects) in place of today's shapes.
//  - What is there is untouched: today's meshes, their matrices, colours and seeds stay in the cells (ocean/build.ts), and
//    all that is measured, climbed on or met by a ray is measured on them. Here they are read, never written. What is drawn
//    here answers no ray.
//  - Until a kind's file has come, and if it never does, today's drawing of that kind stays.
//  - Drawn how: one pool a shape and level for the whole island, filled for each camera just before it draws (view, called
//    by ocean/reef-cull.ts) with the colonies that camera can see, each in the level its own distance asks for. A cell had
//    a draw of its own for every shape in it, and one level for all of it.
//  - Seen from the air through the sea a colony is some pixels of colour: the light level from close by.
//  - No random draws of the world's (quietly), and no shader reads a picture inside a branch (ANGLE/D3D11).
import * as THREE from 'three';
import { mat } from './common';
import { look2Mat, look2Own } from './light2';
import { REEF_LIT2 } from './reef-lit';
import { quietly } from './model-file';
import { bank, type Model } from './models2';
import { BLEND, M2ZOOM, type Stuff } from './models2-mat';

/* ---------- which file, which state ---------- */
type RGB = number[];
/** How a kind is drawn. from: where its mid and its far level start (m, for one of size 1); foot, tip: the colours the file
 *  is painted in, for a kind the sea tints (absent: the file's own colours, or, plain, the one tint as it is); one: 1 its
 *  first colour all over, 2 its second colour at the foot and its first at the ends, as today's shader has them. gain, grey, calm:
 *  brighter, less coloured, its picture's contrast taken down, to stand among the sea floor's own colours. */
interface Spec { file: string; state: string; sway?: number; foot?: RGB; tip?: RGB; one?: number; plain?: boolean; from?: [number, number]; end?: number; gain?: number; calm?: number; grey?: number; avg?: RGB }
const CORAL: Record<string, (Spec | Spec[])[]> = {
  branch: [
    { file: 'sango-eda', state: 'staghorn', foot: [0.60, 0.40, 0.19], tip: [0.96, 0.86, 0.76], gain: 1.12, from: [7, 26] },
    { file: 'sango-eda', state: 'corymbose', foot: [0.58, 0.45, 0.17], tip: [0.44, 0.54, 1.0], from: [7, 26] },
    { file: 'sango-eda', state: 'thicket', foot: [0.80, 0.50, 0.16], tip: [0.96, 0.84, 0.56], gain: 1.12, from: [7, 26] }],
  table: [{ file: 'sango-taku', state: 'table', foot: [0.31, 0.24, 0.14], tip: [0.50, 0.41, 0.30], calm: 0.55, avg: [0.31, 0.29, 0.257], from: [9, 34] }],
  brain: [{ file: 'sango-katamari', state: 'brain', foot: [0.43, 0.40, 0.22], tip: [0.43, 0.40, 0.22], one: 1, from: [8, 28] }, { file: 'sango-katamari', state: 'porites', foot: [0.57, 0.47, 0.28], tip: [0.57, 0.47, 0.28], one: 1, from: [8, 24] }],
  fan: [{ file: 'sango-yawaraka', state: 'fan-a', sway: 3, foot: [0.70, 0.21, 0.13], tip: [0.70, 0.21, 0.13], one: 1, from: [8, 26] }, { file: 'sango-yawaraka', state: 'fan-b', sway: 3, foot: [0.72, 0.46, 0.14], tip: [0.72, 0.46, 0.14], one: 1, from: [8, 26] }],
  mushroom: [{ file: 'sango-yawaraka', state: 'leather', sway: 4, foot: [0.43, 0.38, 0.26], tip: [0.48, 0.40, 0.23], one: 2, from: [8, 24] }, { file: 'sango-yawaraka', state: 'finger', sway: 4, foot: [0.32, 0.29, 0.16], tip: [0.46, 0.42, 0.27], one: 2, from: [8, 24] }, { file: 'sango-yawaraka', state: 'tree', sway: 4, foot: [0.93, 0.63, 0.63], tip: [0.45, 0.17, 0.19], one: 2, from: [8, 24] }],
  // (their colours stand ready as states, in the order of the palette: today's tint only says which)
  clam: [['whole', 'whole-teal', 'whole-violet', 'whole-green'].map((state) => ({ file: 'shako', state, from: [4, 16] as [number, number] }))],
  anemone: [['whole', 'whole-green', 'whole-red'].map((state) => ({ file: 'isoginchaku', state, sway: 5, from: [6, 20] as [number, number] }))],
};
const ROCK = ['boulder', 'angular', 'slab', 'pinnacle', 'pitted', 'rubble'].flatMap((k) => ['a', 'b'].map((v): Spec => ({ file: 'umi-iwa', state: `${k}-${v}`, gain: 1.4, grey: 0.3, from: k === 'rubble' ? [5, 14] : [9, 30] })));
// (stick, plate, two shells: pale, tinted as today; the cucumber and the star carry their own colours)
const LITTER: Spec[] = [
  { file: 'umi-kakera', state: 'stick', plain: true }, { file: 'umi-kakera', state: 'plate', plain: true }, { file: 'umi-kakera', state: 'bivalve', plain: true }, { file: 'umi-kakera', state: 'cone', plain: true },
  { file: 'namako-hitode', state: 'cucumber' }, { file: 'namako-hitode', state: 'star' }].map((s) => ({ ...s, gain: s.plain ? 1.35 : 1.1, grey: s.plain ? 0.35 : 0, from: s.plain ? [3, 1e9] : [5, 1e9], end: s.plain ? 24 : 40 }));

/* ---------- the material ---------- */
/** sway: today's (coralMaterial): 3 a fan, 4 a soft coral, 5 an anemone, 0 none. */
function reefMat(m0: Stuff, sway: number, tint: boolean, s: Spec) {
  const { map, nrm: nm, trans: tr } = m0;
  const m = look2Mat(mat(
    `attribute vec4 color; attribute vec4 _ao; attribute vec4 _nb;
     #ifdef ATIP
     attribute float _atip;
     #else
     const float _atip = 0.0;
     #endif
     #ifdef TINT
     attribute vec3 aFoot; attribute vec3 aEnd;
     #endif
     attribute vec3 aLv; uniform float uM2Zoom; varying vec2 vLv;   // (its seed; the distances this level comes in and goes out at)
     varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec2 vUv; varying vec4 vAO; varying vec3 vNB; varying float vLy;
     void main(){
       vec3 p = position; float aTip = _atip;
       #ifdef TINT
       float seed = aLv.x; vCol = color.rgb * 4.0 * mix(aFoot.rgb, aEnd, smoothstep(0.55, 1.0, aTip));
       #else
       float seed = aLv.x; vCol = color.rgb * 4.0;
       #endif
       vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
       float t = uTime;
       // (the water's pull on the soft ones: as ocean/models.ts coralMaterial, word for word)
       #if SWAY == 3
         p.z += sin(t * 0.8 + seed * 6.283 + ip.x * 0.1) * 0.07 * aTip * aTip;
       #elif SWAY == 4
         p.x += sin(t * 0.7 + seed * 6.283) * 0.025 * aTip; p.z += sin(t * 0.55 + seed * 4.0 + position.y * 3.0) * 0.02 * aTip;
       #elif SWAY == 5
         float ph = t * 1.1 + seed * 6.283 + position.x * 7.0 + position.z * 5.0 - aTip * 2.5;
         p.x += sin(ph) * 0.035 * aTip * aTip; p.z += cos(ph * 0.83) * 0.035 * aTip * aTip;
         p.xz *= 1.0 + 0.08 * sin(t * 0.45 + seed * 6.283) * aTip;
       #endif
       { float d = distance(uCamPos, ip) * uM2Zoom; vLv = vec2(aLv.y > 0.0 ? clamp((d / aLv.y - 1.0) / BLEND, 0.0, 1.0) : 1.0, clamp((d / aLv.z - 1.0) / BLEND, 0.0, 1.0)); }
       vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
       vec3 isc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
       #if SWAY > 0
         vec2 fd = normalize(uCurrent + vec2(1e-4));
         float cur = clamp(length(uCurrent), 0.2, 1.0);
         float surge = sin(t * 0.85 - dot(ip.xz, fd) * 0.3 + seed * 0.8) * mix(1.0, 0.45, smoothstep(-3.0, -24.0, ip.y));
         float gust = 0.65 + 0.35 * sin(t * 0.23 + dot(ip.xz, vec2(0.05, 0.07)));
         float flow = (0.3 * cur + 0.55 * surge) * gust;
         #if SWAY == 5
           float bend = aTip * aTip * 0.2;
         #elif SWAY == 4
           float bend = aTip * aTip * 0.07;
         #else
           float bend = aTip * aTip * 0.09;
         #endif
         wp.xz += fd * flow * bend * isc.y;
         wp.y -= abs(flow) * bend * 0.35 * isc.y;
       #endif
       mat3 tm = mat3(modelMatrix) * mat3(instanceMatrix);
       vWp = wp.xyz; vN = normalize(tm * (normal / (isc * isc)));
       vAO = vec4(normalize(tm * (_ao.xyz * 2.0 - 1.0 + vec3(0.0, 1e-3, 0.0))), _ao.w); vNB = _nb.yzw * _nb.yzw; vLy = position.y;
       #ifdef MAP
       vUv = uv;
       #else
       vUv = vec2(0.0);
       #endif
       gl_Position = projectionMatrix * viewMatrix * wp;
     }`,
    REEF_LIT2 + `uniform sampler2D tMap; uniform sampler2D tNor; uniform float uTr; uniform vec3 uToned; uniform vec3 uAvg;
     varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec2 vUv; varying vec4 vAO; varying vec3 vNB; varying float vLy; varying vec2 vLv;
     void main(){
       // (one level gives way to the next pixel by pixel, both by the same fixed screen: render/models2-mat.ts)
       float scr = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
       bool gone = scr >= vLv.x || scr < vLv.y;
       vec3 n = normalize(vN), V = normalize(uCamPos - vWp);
       #ifdef TWO
       if (!gl_FrontFacing) n = -n;
       #endif
       vec3 alb = vCol;
       #ifdef MAP
       {
         vec3 q0 = dFdx(vWp), q1 = dFdy(vWp); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
         vec3 px = cross(q1, n), py = cross(n, q0), T = px * s0.x + py * s1.x, B = px * s0.y + py * s1.y;
         float d = max(dot(T, T), dot(B, B)), k = d > 0.0 ? inversesqrt(d) : 0.0;
         vec3 mp = texture2D(tNor, vUv, -0.7).xyz * 2.0 - 1.0;
         alb *= mix(texture2D(tMap, vUv, -0.6).rgb, uAvg, uToned.z);
         n = normalize(T * (mp.x * k) + B * (mp.y * k) + n * mp.z);
       }
       #endif
       if (gone) discard;
       // how open the place is to the light, and what comes off its neighbours where it is not (made with the shape)
       float op = vAO.w, open = op / max(1.0 - 0.75 * dot(vNB, vec3(0.3, 0.6, 0.1)) * (1.0 - op), 0.05);
       // (the files are painted as light, the reef is lit in the colours it is shown in: reef-lit.ts)
       alb = pow(max(alb, 0.0), vec3(0.78)) * uToned.x; alb = mix(alb, vec3(dot(alb, vec3(0.3, 0.6, 0.1))), uToned.y);
       vec3 shut = mix(vec3(1.0), alb / max(max(alb.r, max(alb.g, alb.b)), 1e-3), 0.35 * (1.0 - op));
       vec3 lit = alb * mix(1.0, open, 0.8) * shut;
       // soft tissue lets the light through
       lit += alb * pow(max(dot(-V, SUN), 0.0), 2.0) * uTr * 1.4 * uSunI;
       gl_FragColor = vec4(reefLit(lit, vWp, normalize(mix(n, vAO.xyz, 0.15 * (1.0 - op))), 0.85), 1.0);
     }`,
    { defines: { SWAY: sway, BLEND: BLEND.toFixed(3), ...(map ? { MAP: 1 } : {}), ...(sway ? { ATIP: 1 } : {}), ...(tint ? { TINT: 1, ATIP: 1 } : {}), ...(m0.both ? { TWO: 1 } : {}) },
      uniforms: { uM2Zoom: M2ZOOM, uTr: { value: tr }, uToned: { value: new THREE.Vector3(1.12 * (s.gain ?? 1), s.grey ?? 0, s.calm ?? 0) }, uAvg: { value: new THREE.Vector3(...(s.avg ?? [0.5, 0.5, 0.5])) }, ...(map ? { tMap: { value: map }, tNor: { value: nm } } : {}) }, opts: { side: m0.both ? THREE.DoubleSide : THREE.FrontSide } }));
  look2Own.add(m);
  return m;
}

/* ---------- the files ---------- */
interface Part { geo: THREE.BufferGeometry; mat: THREE.ShaderMaterial }
/** One state's levels: near, mid, far (the last there is stands in for the rest), each one or two parts. */
interface Shape { levels: Part[][]; tris: number[] }
export const REEF2_FILES = ['sango-eda', 'sango-taku', 'sango-katamari', 'sango-yawaraka', 'shako', 'isoginchaku', 'umi-iwa', 'umi-kakera', 'namako-hitode'];
const specsOf = (file: string) => [...Object.values(CORAL).flat(2), ...ROCK, ...LITTER].filter((s) => s.file === file);
const made = new WeakMap<Model, Map<Spec, Shape>>();
function shapesOf(file: string, model: Model) {
  let out = made.get(model); if (out) return out; made.set(model, out = new Map());
  const mats = new Map<string, THREE.ShaderMaterial>();
  for (const s of specsOf(file)) {
    const st = model.states[s.state], tint = !!(s.foot || s.plain || s.sway === 5), levels: Part[][] = [];
    for (const lod of ['near', 'mid', 'far'] as const) if (st[lod].length) levels.push(st[lod].map((p) => {
      const k = [p.stuff.name, s.sway ?? 0, tint, s.gain, s.grey, s.calm].join(); let m = mats.get(k); if (!m) mats.set(k, m = reefMat(p.stuff, s.sway ?? 0, tint, s));
      return { geo: p.geo, mat: m };
    }));
    out.set(s, { levels, tris: levels.map((l) => l.reduce((n, q) => n + (q.geo.index?.count ?? q.geo.attributes.position.count) / 3, 0)) });
  }
  return out;
}

/* ---------- the pools ---------- */
/** One shape at one level: every one of it a camera sees, in a draw a part. */
class Pool {
  meshes: THREE.InstancedMesh[] = []; n = 0; cap = 0; M = new Float32Array(0); L = new Float32Array(0); A: Float32Array | null = null; B: Float32Array | null = null;
  h = 0; was = -1; wasN = -1;
  constructor(private parts: Part[], private tint: boolean, private group: THREE.Object3D) { this.room(16); }
  room(need: number) {
    if (need <= this.cap) return;
    const cap = Math.max(16, 2 ** Math.ceil(Math.log2(need))), keep = [this.M, this.A, this.B, this.L];
    quietly(() => {
      this.drop(); this.cap = cap; this.M = new Float32Array(cap * 16); this.L = new Float32Array(cap * 3); this.A = this.tint ? new Float32Array(cap * 3) : null; this.B = this.tint ? new Float32Array(cap * 3) : null;
      this.M.set(keep[0]!); this.L.set(keep[3]!); if (keep[1]) { this.A!.set(keep[1]); this.B!.set(keep[2]!); }
      const at = (a: Float32Array, n: number) => new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, im = at(this.M, 16), lv = at(this.L, 3), a = this.A && at(this.A, 3), b = this.B && at(this.B, 3);
      this.meshes = this.parts.map(({ geo, mat }) => {
        const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'uv', '_ao', '_nb', '_atip']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]);
        g.setIndex(geo.index); g.setAttribute('aLv', lv); if (a) { g.setAttribute('aFoot', a); g.setAttribute('aEnd', b!); }
        const m = new THREE.InstancedMesh(g, mat, 0); m.instanceMatrix = im; m.frustumCulled = false; m.visible = false; m.raycast = () => {}; m.name = 'reef2'; m.userData.decor = true;
        this.group.add(m); return m;
      });
    });
    this.was = this.wasN = -1;
  }
  begin() { this.n = 0; this.h = 17; }
  put(c: Part2, i: number, from: number, to: number) {
    if (this.n >= this.cap) this.room(this.n + 1);
    const n = this.n++, M = this.M, S = c.M; for (let k = 0, o = i * 16, p = n * 16; k < 16; k++) M[p++] = S[o++];
    const q = n * 3; this.L[q] = c.T ? c.T[i * 7 + 3] : 0.5; this.L[q + 1] = from; this.L[q + 2] = to;
    if (this.A) { const T = c.T!; for (let k = 0; k < 3; k++) this.A[n * 3 + k] = T[i * 7 + k]; for (let k = 0; k < 3; k++) this.B![n * 3 + k] = T[i * 7 + 4 + k]; }
    this.h = (Math.imul(this.h, 31) + c.id * 1013 + i + from * 64 + to) | 0;
  }
  /** Shown to the camera about to draw; sent to the GPU only when it holds something else than last time. */
  end(shown: THREE.Object3D[]) {
    const fresh = this.h !== this.was || this.n !== this.wasN; this.was = this.h; this.wasN = this.n;
    this.meshes.forEach((m, k) => {
      m.count = this.n; if (!this.n) return;
      m.visible = true; shown.push(m); if (!fresh || k) return;
      for (const [a, s] of [[m.instanceMatrix, 16], [m.geometry.attributes.aLv, 3], [m.geometry.attributes.aFoot, 3], [m.geometry.attributes.aEnd, 3]] as [THREE.InstancedBufferAttribute, number][]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * s); a.needsUpdate = true; }
    });
  }
  drop() {
    for (const m of this.meshes) { this.group.remove(m); const g = m.geometry; for (const k of Object.keys(g.attributes)) if (!(g.attributes[k] as any).isInstancedBufferAttribute) g.deleteAttribute(k); g.setIndex(null); g.dispose(); m.dispose(); }
    this.meshes = [];
  }
}
interface Kind { spec: Spec; pools: Pool[]; tris: number[]; R: number; top: number }
/** A cell's things of one kind: the cell's own matrices, their colours as this look wants them, how big each is. */
interface Part2 { id: number; kind: Kind; M: Float32Array; T: Float32Array | null; ids: Int32Array; size: Float32Array }

export interface Reef2Cell { mesh: THREE.InstancedMesh; hi?: any; far?: any; r2?: { specs: Spec[]; coral?: string; v?: number; parts?: Part2[]; no?: boolean } }
/** Say what a new cell's things are, by today's own kinds. */
export const reef2Tag = {
  coral(c: any, kind: string, v: number) { const s = CORAL[kind]?.[v]; if (s) c.r2 = { specs: Array.isArray(s) ? s : [s], coral: kind, v }; },
  rock(c: any, k: number, kinds: string[]) { const s = ROCK[k]; if (s && s.state.startsWith(kinds[k >> 1])) c.r2 = { specs: [s] }; },
  litter(c: any, k: number) { c.r2 = { specs: [LITTER[k]] }; },
};

let ids = 1;
const SUB = 10, PAD = 0.6;
export interface Reef2View { planes: THREE.Plane[]; eye: THREE.Vector3; zoom: number; air: boolean; sea: number; subShows: (k: string) => boolean }

export class Reef2 {
  /** LAB / a way back: off, today's shapes are drawn; k: every distance stretched. */
  on = true; k = 1; loaded = false; private kinds = new Map<Spec, Kind>(); private shown: THREE.Object3D[] = []; stats = { n: [0, 0, 0], tris: 0, draws: 0 };
  constructor(private group: THREE.Object3D, private paletteOf: (kind: string) => number[][][]) {}
  /** Ask the bank for the files; each kind is drawn anew from when its file is in and `ready` has made it ready. */
  load(ready: (o: THREE.Object3D[]) => Promise<unknown>) {
    let left = REEF2_FILES.length;
    for (const f of REEF2_FILES) bank(f, (model) => void (async () => {
      const got = quietly(() => shapesOf(f, model)), made: [Spec, Kind][] = [];
      quietly(() => { for (const spec of specsOf(f)) {
        const sh = got.get(spec)!, tint = !!sh.levels[0][0].mat.defines.TINT; let R = 0, top = 0;
        for (const l of sh.levels) for (const q of l) { const b = q.geo.boundingBox!; R = Math.max(R, Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.y, b.max.y), Math.max(-b.min.z, b.max.z))); top = Math.max(top, b.max.y); }
        made.push([spec, { spec, pools: sh.levels.map((l) => new Pool(l, tint, this.group)), tris: sh.tris, R, top }]);
      } });
      await ready(made.flatMap(([, k]) => k.pools.flatMap((p) => p.meshes))).catch(() => {});
      for (const [s, k] of made) this.kinds.set(s, k);
      if (!--left) this.loaded = true;
    })().catch((e) => console.warn(`[look 2] ${f}: today's drawing stays`, e)));
  }
  /** Which of these cells is drawn here (its file is in), and so not as today. */
  has(c: Reef2Cell): boolean {
    const r = c.r2; if (!this.on || !r || r.no) return false;
    if (r.parts) return true;
    if (!r.specs.every((s) => this.kinds.has(s))) return false;
    r.parts = this.parts(c); return true;
  }
  private parts(c: Reef2Cell): Part2[] {
    const { specs, coral } = c.r2!, n = c.mesh.count, M = c.mesh.instanceMatrix.array as Float32Array, at = c.mesh.geometry.attributes, C = at.aCol?.array, C2 = at.aCol2?.array, S = at.aSeed?.array;
    const by: number[][] = specs.map(() => []);
    // (one of several ready colours: the palette's pair whose mix comes nearest to the tint it was given)
    for (let i = 0; i < n; i++) by[specs.length > 1 ? nearest(C!, i, this.paletteOf(coral!)) : 0].push(i);
    return specs.flatMap((spec, q) => {
      if (!by[q].length) return [];
      const kind = this.kinds.get(spec)!, ids_ = Int32Array.from(by[q]), size = new Float32Array(n); const tint = !!kind.pools[0].A, T = tint ? new Float32Array(n * 7) : null;
      for (const i of by[q]) {
        const o = i * 16; size[i] = Math.sqrt(Math.max(M[o] ** 2 + M[o + 1] ** 2 + M[o + 2] ** 2, M[o + 4] ** 2 + M[o + 5] ** 2 + M[o + 6] ** 2, M[o + 8] ** 2 + M[o + 9] ** 2 + M[o + 10] ** 2));
        if (T) { const f = spec.foot, e = spec.tip, own = specs.length > 1 || (!f && !spec.plain && !C);
          const a = (k: number) => own ? 1 : C![i * 3 + k], b = (k: number) => own ? 1 : C2 ? C2[i * 3 + k] : a(k);
          for (let k = 0; k < 3; k++) { T[i * 7 + k] = (spec.one === 2 ? b(k) : a(k)) / (f ? f[k] : 1); T[i * 7 + 4 + k] = (spec.one ? a(k) : b(k)) / (e ? e[k] : 1); }
          T[i * 7 + 3] = S ? S[i] : 0.5; }
      }
      return [{ id: ids++, kind, M, T, ids: ids_, size } as Part2];
    });
  }
  begin() { for (const k of this.kinds.values()) for (const p of k.pools) p.begin(); this.stats = { n: [0, 0, 0], tris: 0, draws: 0 }; }
  /** The things of a cell this camera sees, each into the pool of its level. */
  put(c: Reef2Cell, v: Reef2View) {
    const { planes, eye, zoom, air, sea } = v, ex = eye.x, ey = eye.y, ez = eye.z; let last = '', lastOk = true;
    for (const p of c.r2!.parts!) {
      const { kind, M, ids: I, size } = p, from = kind.spec.from!, L = kind.pools.length - 1, end = kind.spec.end ?? 1e8;
      next: for (let q = 0; q < I.length; q++) {
        const i = I[q], o = i * 16, x = M[o + 12], y = M[o + 13], z = M[o + 14], s = size[i], r = kind.R * s + PAD * (kind.spec.sway ? 1 : 0) + 0.02;
        for (let k = 0; k < 6; k++) { const n = planes[k].normal; if (n.x * x + n.y * y + n.z * z + planes[k].constant < -r) continue next; }
        const key = Math.floor(x / SUB) + ',' + Math.floor(z / SUB); if (key !== last) { last = key; lastOk = v.subShows(key); } if (!lastOk) continue;
        const d = Math.hypot(x - ex, y - ey, z - ez) * zoom;
        // (from the air what lies under the sea is seen through its ripples: the light level from ever so near)
        const w = this.k * Math.min(1.5, Math.max(0.55, s)) * (air && y + kind.top * s < sea ? 0.3 : 1);
        for (let l = 0, a = 0; l <= L; l++) { const b = l < L ? from[l] * w : end * w; if (d >= a && d < b * (1 + BLEND)) kind.pools[l].put(p, i, a, b); a = b; }
      }
    }
  }
  end() {
    for (const k of this.kinds.values()) k.pools.forEach((p, l) => { p.end(this.shown); if (p.n) { this.stats.n[Math.min(2, l)] += p.n; this.stats.tris += p.n * k.tris[l]; this.stats.draws += p.meshes.length; } });
  }
  /** The camera has drawn. */
  done() { for (const m of this.shown) m.visible = false; this.shown.length = 0; }
}
/** Which of the palette's pairs a tinted colour came from: by hue, as the tint pulls toward grey and scales (build.ts tintCol). */
function nearest(C: ArrayLike<number>, i: number, pal: number[][][]) {
  const dir = (r: number, g: number, b: number) => { const m = (r + g + b) / 3 || 1; return [r / m, g / m, b / m]; }, a = dir(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); let best = 0, bd = Infinity;
  pal.forEach(([c], k) => { const g = (c[0] + c[1] + c[2]) / 3, q = dir(g + (c[0] - g) * 0.72, g + (c[1] - g) * 0.72, g + (c[2] - g) * 0.72), d = Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]); if (d < bd) { bd = d; best = k; } });
  return best;
}
