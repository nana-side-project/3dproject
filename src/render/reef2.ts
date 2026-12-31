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
import { mat, U } from './common';
import { look2Before, look2Level, look2Mat, look2Own } from './light2';
import { REEF_LIT2 } from './reef-lit';
import { quietly } from './model-file';
import { bank, type Model } from './models2';
import { eye2, Eye2, Pool, SCREEN2, type Part } from './pool2';
import { castStuff, type Stuff } from './models2-mat';

/* ---------- which file, which state ---------- */
type RGB = number[];
/** How a kind is drawn. from: where its mid and its far level start (m, for one of size 1); foot, tip: the colours the file
 *  is painted in, for a kind the sea tints (absent: the file's own colours, or, plain, the one tint as it is); one: 1 its
 *  first colour all over, 2 its second colour at the foot and its first at the ends, as today's shader has them. gain, grey, calm:
 *  brighter, less coloured, its picture's contrast taken down, to stand among the sea floor's own colours. */
interface Spec { file: string; state: string; sway?: number; foot?: RGB; tip?: RGB; one?: number; plain?: boolean; from?: [number, number]; end?: number; gain?: number; calm?: number; grey?: number; avg?: RGB }
const CORAL: Record<string, (Spec | Spec[])[]> = {
  branch: [
    { file: 'sango-eda', state: 'staghorn', foot: [0.60, 0.40, 0.19], tip: [0.96, 0.86, 0.76], gain: 1.4, from: [7, 26] },
    { file: 'sango-eda', state: 'corymbose', foot: [0.58, 0.45, 0.17], tip: [0.44, 0.54, 1.0], from: [7, 26] },
    { file: 'sango-eda', state: 'thicket', foot: [0.80, 0.50, 0.16], tip: [0.96, 0.84, 0.56], gain: 1.4, from: [7, 26] }],
  table: [{ file: 'sango-taku', state: 'table', foot: [0.31, 0.24, 0.14], tip: [0.50, 0.41, 0.30], calm: 0.55, avg: [0.306, 0.299, 0.286], from: [9, 34] }],
  brain: [{ file: 'sango-katamari', state: 'brain', foot: [0.43, 0.40, 0.22], tip: [0.43, 0.40, 0.22], one: 1, calm: 0.45, avg: [0.389, 0.382, 0.294], from: [8, 28] }, { file: 'sango-katamari', state: 'porites', foot: [0.57, 0.47, 0.28], tip: [0.57, 0.47, 0.28], one: 1, from: [8, 24] }],
  fan: [{ file: 'sango-yawaraka', state: 'fan-a', sway: 3, foot: [0.70, 0.21, 0.13], tip: [0.70, 0.21, 0.13], one: 1, from: [8, 26] }, { file: 'sango-yawaraka', state: 'fan-b', sway: 3, foot: [0.72, 0.46, 0.14], tip: [0.72, 0.46, 0.14], one: 1, from: [8, 26] }],
  mushroom: [{ file: 'sango-yawaraka', state: 'leather', sway: 4, foot: [0.43, 0.38, 0.26], tip: [0.48, 0.40, 0.23], one: 2, from: [8, 24] }, { file: 'sango-yawaraka', state: 'finger', sway: 4, foot: [0.32, 0.29, 0.16], tip: [0.46, 0.42, 0.27], one: 2, from: [8, 24] }, { file: 'sango-yawaraka', state: 'tree', sway: 4, foot: [0.93, 0.63, 0.63], tip: [0.45, 0.17, 0.19], one: 2, from: [8, 24] }],
  // (their colours stand ready as states, in the order of the palette: today's tint only says which)
  clam: [['whole', 'whole-teal', 'whole-violet', 'whole-green'].map((state) => ({ file: 'shako', state, from: [4, 16] as [number, number] }))],
  anemone: [['whole', 'whole-green', 'whole-red'].map((state) => ({ file: 'isoginchaku', state, sway: 5, from: [6, 20] as [number, number] }))],
};
const ROCK = ['boulder', 'angular', 'slab', 'pinnacle', 'pitted', 'rubble'].flatMap((k) => ['a', 'b'].map((v): Spec => ({ file: 'umi-iwa', state: `${k}-${v}`, gain: 1.2, grey: 0.3, from: k === 'rubble' ? [5, 14] : [9, 30] })));
// (stick, plate, two shells: pale, tinted as today; the cucumber and the star carry their own colours)
const LITTER: Spec[] = [
  { file: 'umi-kakera', state: 'stick', plain: true }, { file: 'umi-kakera', state: 'plate', plain: true }, { file: 'umi-kakera', state: 'bivalve', plain: true }, { file: 'umi-kakera', state: 'cone', plain: true },
  { file: 'namako-hitode', state: 'cucumber' }, { file: 'namako-hitode', state: 'star' }].map((s) => ({ ...s, gain: s.plain ? 1.35 : 1.1, grey: s.plain ? 0.35 : 0, from: s.plain ? [3, 1e9] : [5, 1e9], end: s.plain ? 24 : 40 }));

// (how bright each kind's file is on average beside the one its colours above were chosen on: docs/proposals/look-sample/
// reports/j-reef2.md, now / first. The tint is made up by that much, once for the whole kind; the colour is raised to 0.78
// before it, so the number is, too. Where the greater part of it is as bright as it was — a clam's mantle, the crown of a
// tree coral, a cucumber — there is none)
const NOW: Record<string, number> = { staghorn: 0.78, corymbose: 0.61, thicket: 0.84, table: 0.71, brain: 0.90, porites: 0.82, 'fan-a': 0.93, 'fan-b': 0.82, leather: 0.92, finger: 0.87, whole: 0.92, 'whole-red': 0.87,
  'boulder-a': 0.79, 'boulder-b': 0.73, 'angular-a': 0.79, 'angular-b': 0.75, 'slab-a': 0.78, 'slab-b': 0.80, 'pinnacle-a': 0.90, 'pinnacle-b': 0.83, 'pitted-a': 0.85, 'pitted-b': 0.82, 'rubble-a': 0.90, 'rubble-b': 0.79, star: 0.92, bivalve: 0.75, cone: 0.91 };
const liftOf = (s: Spec) => Math.pow(s.file === 'shako' ? 1 : NOW[s.state] ?? 1, -0.78);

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
     attribute vec3 aLv; varying vec2 vLv;   // (its seed; how much of this level is there, how much of it has gone: pool2.ts)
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
       vLv = aLv.yz;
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
       vec2 lv = vLv; ${SCREEN2}
       vec3 n = normalize(vN), V = normalize(uCamPos - vWp);
       #ifdef TWO
       if (!gl_FrontFacing) n = -n;
       #endif
       vec3 alb = vCol, dFdxN = vec3(0.0), dFdyN = vec3(0.0);
       #ifdef MAP
       {
         vec3 q0 = dFdx(vWp), q1 = dFdy(vWp); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
         vec3 px = cross(q1, n), py = cross(n, q0), T = px * s0.x + py * s1.x, B = px * s0.y + py * s1.y;
         float d = max(dot(T, T), dot(B, B)), k = d > 0.0 ? inversesqrt(d) : 0.0;
         vec3 mp = texture2D(tNor, vUv, -0.7).xyz * 2.0 - 1.0;
         alb *= mix(texture2D(tMap, vUv, -0.6).rgb, uAvg, uToned.z);
         n = normalize(T * (mp.x * k) + B * (mp.y * k) + n * mp.z); dFdxN = B * k; dFdyN = T * k;   // (the picture turned a quarter: x along its y)
       }
       #endif
       #ifdef BARE
       // (a boulder's picture is drawn out over two metres of it: right before the lens its pits and crusts once more, four times as fine)
       { vec2 q = vUv.yx * 4.3 + 0.31; float k = 1.0 - smoothstep(0.004, 0.016, max(length(dFdx(vUv)), length(dFdy(vUv)))); vec3 t = texture2D(tMap, q, -0.5).rgb, b = texture2D(tNor, q, -0.5).xyz * 2.0 - 1.0;
         float l = dot(t, vec3(0.3, 0.6, 0.1)) / 0.36; alb *= mix(1.0, clamp(l, 0.35, 1.8), 0.62 * k); n = normalize(n + (dFdxN * b.x + dFdyN * b.y) * 0.75 * k); }
       #endif
       if (gone) discard;
       // how open the place is to the light, and what comes off its neighbours where it is not (made with the shape)
       float op = vAO.w, open = op / max(1.0 - 0.75 * dot(vNB, vec3(0.3, 0.6, 0.1)) * (1.0 - op), 0.05);
       // (the files are painted as light, the reef is lit in the colours it is shown in: reef-lit.ts)
       alb = pow(max(alb, 0.0), vec3(0.78)) * uToned.x; alb = mix(alb, vec3(dot(alb, vec3(0.3, 0.6, 0.1))), uToned.y);
       #ifndef BARE
       // (sand lies about the foot of whatever grows on it)
       alb = mix(alb, vec3(0.60, 0.545, 0.46), 0.5 * (1.0 - smoothstep(0.015, 0.11, vLy)) * smoothstep(-0.35, 0.6, vN.y));
       #endif
       #ifdef BARE
       // (where the tide never reaches, a reef rock wears no crust of growth: weathered limestone, as the shore's rocks are)
       alb = mix(alb, dot(alb, vec3(0.3, 0.6, 0.1)) * vec3(0.70, 0.675, 0.62), 0.9 * smoothstep(-0.04, 0.22, vWp.y - uSeaH * tideReach(vWp.xz)));
       #endif
       // (right under the surface, seen from in the water: the full sun there burnt every coral out to a pinkish white)
       if (uCamPos.y < uSeaH) alb *= mix(0.72, 1.0, smoothstep(0.0, 4.5, uSeaH - vWp.y));
       // (and from over it: a colony's pale rim a hand under the surface was cut out of white paper)
       else { float y = dot(alb, vec3(0.3, 0.6, 0.1)); alb *= mix(1.0, 0.52 / max(y, 0.52), 0.85 * step(vWp.y, uSeaH)); }
       vec3 shut = mix(vec3(1.0), alb / max(max(alb.r, max(alb.g, alb.b)), 1e-3), 0.35 * (1.0 - op));
       // (a table's underside is lit by the pale sand below it: shut in as it is, it was a black sheet in the water)
       float under = max(-vN.y, 0.0) * step(vWp.y, uSeaH);
       vec3 lit = alb * mix(vec3(mix(1.0, open, 0.8)) * shut, vec3(1.9, 1.8, 1.55), 0.75 * under);
       // soft tissue lets the light through
       lit += alb * pow(max(dot(-V, SUN), 0.0), 2.0) * uTr * 1.4 * uSunI;
       gl_FragColor = vec4(reefLit(lit, vWp, normalize(mix(n, vAO.xyz, 0.15 * (1.0 - op))), 0.85), 1.0);
     }`,
    { defines: { SWAY: sway, ...(map ? { MAP: 1 } : {}), ...(sway ? { ATIP: 1 } : {}), ...(tint ? { TINT: 1, ATIP: 1 } : {}), ...(m0.both ? { TWO: 1 } : {}), ...(s.file === 'umi-iwa' ? { BARE: 1 } : {}) },
      uniforms: { uTr: { value: tr }, uToned: { value: new THREE.Vector3(1.12 * (s.gain ?? 1) * liftOf(s), s.grey ?? 0, s.calm ?? 0) }, uAvg: { value: new THREE.Vector3(...(s.avg ?? [0.5, 0.5, 0.5])) }, ...(map ? { tMap: { value: map }, tNor: { value: nm } } : {}) }, opts: { side: m0.both ? THREE.DoubleSide : THREE.FrontSide } }));
  look2Own.add(m);
  return m;
}

/* ---------- the files ---------- */
/** One state's levels: near, mid, far (the last there is stands in for the rest), each one or two parts. */
interface Shape { levels: Part[][]; tris: number[]; shade: Part[] }
export const REEF2_FILES = ['sango-eda', 'sango-taku', 'sango-katamari', 'sango-yawaraka', 'shako', 'isoginchaku', 'umi-iwa', 'umi-kakera', 'namako-hitode'];
const specsOf = (file: string) => [...Object.values(CORAL).flat(2), ...ROCK, ...LITTER].filter((s) => s.file === file);
const made = new WeakMap<Model, Map<Spec, Shape>>();
function shapesOf(file: string, model: Model) {
  let out = made.get(model); if (out) return out; made.set(model, out = new Map());
  const mats = new Map<string, THREE.ShaderMaterial>();
  for (const s of specsOf(file)) {
    const st = model.states[s.state], tint = !!(s.foot || s.plain || s.sway === 5), levels: Part[][] = [];
    for (const lod of ['near', 'mid', 'far'] as const) if (st[lod].length) levels.push(st[lod].map((p) => {
      const k = [p.stuff.name, s.sway ?? 0, tint, s.gain, s.grey, s.calm, liftOf(s)].join(); let m = mats.get(k); if (!m) mats.set(k, m = reefMat(p.stuff, s.sway ?? 0, tint, s));
      return { geo: p.geo, mat: m };
    }));
    out.set(s, { levels, tris: levels.map((l) => l.reduce((n, q) => n + (q.geo.index?.count ?? q.geo.attributes.position.count) / 3, 0)),
      shade: (st.shadow.reduce((n, p) => n + p.geo.index!.count / 3, 0) < 60 ? st.mid : st.shadow).map((p) => ({ geo: p.at ? p.geo.clone().applyMatrix4(p.at) : p.geo, mat: castStuff(false) })) });
  }
  return out;
}

/* ---------- what is drawn ---------- */
interface Kind { spec: Spec; pools: Pool[]; tris: number[]; R: number; /** half its width, seen from above */ wide: number; top: number; shade: Pool | null }
/** A cell's things of one kind: the cell's own matrices, their colours as this look wants them, how big each is. */
interface Part2 { id: number; kind: Kind; M: Float32Array; T: Float32Array | null; ids: Int32Array; size: Float32Array }

const pool0 = (k: number) => Math.round(k * 4096);
function put(q: Pool, c: Part2, i: number, from: number, to: number) {
  const n = q.put(c.M, i, c.id * 1013 + i + pool0(from) * 7919 + pool0(to) * 104729) * 3, [L, A, B] = q.X, T = c.T;
  L[n] = T ? T[i * 7 + 3] : 0.5; L[n + 1] = from; L[n + 2] = to;
  if (A) for (let k = 0; k < 3; k++) { A[n + k] = T![i * 7 + k]; B[n + k] = T![i * 7 + 4 + k]; }
}

export interface Reef2Cell { mesh: THREE.InstancedMesh; hi?: any; far?: any; r2?: { specs: Spec[]; coral?: string; v?: number; parts?: Part2[]; no?: boolean } }
/** Say what a new cell's things are, by today's own kinds. */
export const reef2Tag = {
  coral(c: any, kind: string, v: number) { const s = CORAL[kind]?.[v]; if (s) c.r2 = { specs: Array.isArray(s) ? s : [s], coral: kind, v }; },
  rock(c: any, k: number, kinds: string[]) { const s = ROCK[k]; if (s && s.state.startsWith(kinds[k >> 1])) c.r2 = { specs: s.state.startsWith('pinnacle') ? [s, ROCK[(k & 1)]] : [s] }; },
  litter(c: any, k: number) { c.r2 = { specs: [LITTER[k]] }; },
};

let ids = 1;
const SUB = 10, PAD = 0.6, FEW = 14, NONE = 1e6;   // (FEW: the picture's points, of 1080 lines, a colony under the sea must cover for a camera in the air to draw it; NONE: past all levels)
const AHEAD = 11, REACH = 15, STEP = 2, HIGH = 24;   // (the shadows' near square is a ball 19 m wide before the lens; from higher up than HIGH a colony's shadow is nothing)
export interface Reef2View { planes: THREE.Plane[]; eye: THREE.Vector3; zoom: number; air: boolean; sea: number; subShows: (k: string) => boolean }

let last: Reef2 | null = null, asked = false;   // (the island's reef: there is one)
export class Reef2 {
  /** LAB / a way back: off, today's shapes are drawn; k: every distance stretched. */
  on = true; k = 1; few = FEW; loaded = false; private kinds = new Map<Spec, Kind>(); private shown: THREE.Object3D[] = []; stats = { n: [0, 0, 0], tris: 0, draws: 0 };
  constructor(private group: THREE.Object3D, private paletteOf: (kind: string) => number[][][]) { last = this; if (!asked) { asked = true; look2Before.push(() => { if (last?.group.parent) last.shade(); }); } }
  /** Ask the bank for the files; each kind is drawn anew from when its file is in and `ready` has made it ready. */
  load(ready: (o: THREE.Object3D[]) => Promise<unknown>) {
    let left = REEF2_FILES.length;
    for (const f of REEF2_FILES) bank(f, (model) => void (async () => {
      const got = quietly(() => shapesOf(f, model)), made: [Spec, Kind][] = [];
      quietly(() => { for (const spec of specsOf(f)) {
        const sh = got.get(spec)!, tint = !!sh.levels[0][0].mat.defines.TINT; let R = 0, wide = 0, top = 0;
        for (const l of sh.levels) for (const q of l) { const b = q.geo.boundingBox!; R = Math.max(R, Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.y, b.max.y), Math.max(-b.min.z, b.max.z))); wide = Math.max(wide, 0.25 * (b.max.x - b.min.x + b.max.z - b.min.z)); top = Math.max(top, b.max.y); }
        made.push([spec, { spec, pools: sh.levels.map((l) => new Pool(l, tint ? [['aLv', 3], ['aFoot', 3], ['aEnd', 3]] : [['aLv', 3]], this.group, 'reef2')), tris: sh.tris, R, wide, top, shade: sh.shade.length ? new Pool(sh.shade, [], this.group, 'reef2 shade') : null }]);
      } });
      await ready(made.flatMap(([, k]) => k.pools.flatMap((p) => p.meshes))).catch(() => {});
      for (const [s, k] of made) this.kinds.set(s, k);
      if (!--left) this.loaded = true;
    })().catch((e) => console.warn(`[look 2] ${f}: today's drawing stays`, e)));
  }
  /** What throws a shadow about the camera (render/land-shadow.ts, its near square): each colony and rock in its shadow shape, under
   *  meshes no camera draws. Gathered again when the camera has gone, or turned, a step. */
  private cx = 1e9; private cz = 1e9; private cn = -1; private cast = false; cells: () => any[] = () => [];
  shade() {
    const c = U.uCamPos.value, f = U.uCamFwd.value, l = Math.hypot(f.x, f.z) || 1, x = c.x + f.x / l * AHEAD, z = c.z + f.z / l * AHEAD, on = this.on && look2Level() > 0 && c.y < HIGH;
    if (!on) { if (this.cast) { this.cast = false; this.cn = -1; for (const k of this.kinds.values()) for (const m of k.shade?.meshes ?? []) m.visible = false; } return; }
    const cells = this.cells(), n = cells.length * 64 + this.kinds.size; if (n === this.cn && Math.hypot(x - this.cx, z - this.cz) < STEP) return;
    this.cx = x; this.cz = z; this.cn = n; this.cast = true; const R = REACH + STEP, all = [...this.kinds.values()]; for (const k of all) k.shade?.begin();
    for (const c of cells) {
      if (!c.r2 || Math.hypot(c.x - x, c.z - z) > R + 64 || !this.has(c)) continue;
      for (const p of c.r2.parts as Part2[]) { const q = p.kind.shade; if (!q) continue;
        for (const i of p.ids) { const o = i * 16, r = p.kind.R * p.size[i]; if (r > 0.12 && Math.hypot(p.M[o + 12] - x, p.M[o + 14] - z) < R + r) q.put(p.M, i, p.id * 1013 + i); } }
    }
    for (const k of all) if (k.shade) { k.shade.end([]); for (const m of k.shade.meshes) { m.visible = m.count > 0; m.layers.mask = 0; m.userData.l2Near = true; } }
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
    // (a pinnacle that would stand out of the sea is a boulder there: from the beach they were a row of cones)
    if (specs[0].file === 'umi-iwa' && specs.length > 1) for (let i = 0; i < n; i++) by[M[i * 16 + 13] + 1.9 * Math.hypot(M[i * 16 + 4], M[i * 16 + 5], M[i * 16 + 6]) > -0.9 ? 1 : 0].push(i);
    else for (let i = 0; i < n; i++) by[specs.length > 1 ? nearest(C!, i, this.paletteOf(coral!)) : 0].push(i);
    return specs.flatMap((spec, q) => {
      if (!by[q].length) return [];
      const kind = this.kinds.get(spec)!, ids_ = Int32Array.from(by[q]), size = new Float32Array(n); const tint = kind.pools[0].X.length > 1, T = tint ? new Float32Array(n * 7) : null;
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
  private eye = new Eye2();
  /** A camera (its place, how near its lens brings things) is about to be given the reef. air: its picture from above the water, whose levels are
   *  remembered apart: at the waterline one camera draws both, and they want different ones. */
  begin(cam: THREE.Camera, zoom: number, air: boolean) { const e = cam.matrixWorld.elements; this.eye = eye2(air ? this.kinds : this, cam); this.eye.next(e[12], e[13], e[14], zoom); for (const k of this.kinds.values()) for (const p of k.pools) p.begin(); this.stats = { n: [0, 0, 0], tris: 0, draws: 0 }; }
  /** The things of a cell this camera sees, each into the pool of its level. */
  put(c: Reef2Cell, v: Reef2View) {
    const { planes, eye, zoom, air, sea } = v, ex = eye.x, ey = eye.y, ez = eye.z; let last = '', lastOk = true;
    for (const p of c.r2!.parts!) {
      const { kind, M, ids: I, size } = p, from = kind.spec.from!, L = kind.pools.length - 1, ends = [...from.slice(0, L), kind.spec.end ?? 1e8], endsAir = [...ends.slice(0, L), Math.min(NONE, ends[L] / 0.3)], S = this.eye.levels(p, size.length);
      next: for (let q = 0; q < I.length; q++) {
        const i = I[q], o = i * 16, x = M[o + 12], y = M[o + 13], z = M[o + 14], s = size[i], r = kind.R * s + PAD * (kind.spec.sway ? 1 : 0) + 0.02;
        for (let k = 0; k < 6; k++) { const n = planes[k].normal; if (n.x * x + n.y * y + n.z * z + planes[k].constant < -r) continue next; }
        const key = Math.floor(x / SUB) + ',' + Math.floor(z / SUB); if (key !== last) { last = key; lastOk = v.subShows(key); } if (!lastOk) continue;
        const d = Math.hypot(x - ex, y - ey, z - ez) * zoom;
        // (from the air what lies under the sea is seen through its ripples: the light level from near by, though not right before the lens)
        const under = air && y + kind.top * s < sea, w = this.k * Math.min(1.5, Math.max(0.55, s)) * (under ? 0.85 - 0.55 * Math.min(1, Math.max(0, (d - 5) / 9)) : 1);
        // (and seen flat from far off it is a line with the sky lying on it: once it covers no more than some points of the picture it goes, each
        // colony for itself as it comes to that, a dot at a time. A camera on land drew half a million triangles of reef it could not show)
        let dv = d / w; if (under && d > 25) { const q = 1870 * kind.R * s / d, few = q * q * 0.7 * Math.max(0.004, (ey - sea) * zoom / d) / this.few; if (few < 1.6) dv = Math.max(dv, NONE * Math.pow(few, -1 / 3)); }
        this.eye.each(S, i, dv, under ? endsAir : ends, (l, into, out) => put(kind.pools[l], p, i, into, out));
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
