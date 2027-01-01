// The soft shade of look 2 (render/look.ts): how much of the sky each place sees — under a tree, beneath the bench, against
// a wall — for the light that comes from the whole sky and not from the sun. No position of the sun is in it, so it holds
// from morning to night. Drawn on the GPU and used there: nothing is ever read back.
//  - Round Dot's home, a square 40 m across that stays where it is: what stands there is drawn as a plain depth picture from
//    DIRS directions spread over the sky, ONE a frame, and only after something has changed (a post put up, a tree felled).
//    Each adds its bit of sky to a picture of the ground (4 cm a point) and to a coarse grid of the air over it (1 m, for
//    whoever walks there). When all are in, what is shown is faded over to it in a couple of seconds.
//  - Everywhere else, a map of the whole island worked out from how much forest is round each place, what has been felled
//    left out: a few rows a frame, again only after a felling.
//  - The residents are in none of it: each keeps the sky from the ground about its feet as an upright ellipsoid of its own
//    size, worked out as it is lit.
// The look only: it reads where things are, and nothing reads it. three.js's ids come from a stream of their own.
import * as THREE from 'three';
import { L2U, look2Gone, look2Level, look2Plants, quietIds, type Cast } from './light2';
import { standOf } from '../ocean/plant-cull';
import { LOOK2 } from './look';
import { FILM } from '../live/film';

export const DIRS = 64, SIDE = 40;
const GN = 1024, HN = 256, SM = 1024, HALF = 26, DEEP = 80, AIR = [40, 8, 40] as const, LAY = 0.8, MAPN = 256, GH = GN + MAPN;   // (GH: the ground's picture with the map above it)
const WAIT_MS = 20000, LOOK_MS = 1000, FADE = 0.035;
const dirs = Array.from({ length: DIRS }, (_, i) => { const j = (i * 27) % DIRS, y = (j + 0.5) / DIRS, r = Math.sqrt(1 - y * y), a = j * 2.39996323; return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)); });
// (the residents' bodies as the ground sees them: half their width, their height)
const SIZE: Record<string, [number, number]> = { dot: [0.24, 1.18], lantern: [0.34, 0.83], kame: [0.44, 0.5], rakko: [0.34, 0.43] };

const O2 = {
  tOpG: { value: null as THREE.Texture | null }, tOpA: { value: null as THREE.Texture | null },   // (the ground's, with the island's map in a corner of it; the air's)
  uOpW: { value: new THREE.Vector4(0, 0, 1 / SIDE, 0) },      // the square: its corner, 1 / its side, how strongly it is used
  uOpY: { value: 0 },                                         // the height of the air grid's lowest layer
  uOpMap: { value: new THREE.Vector4(0, 0, 0, 0) },           // the island's map: its corner, 1 / its side, whether there is one
  uOpL: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) },   // plants left out before the camera: where, how wide, how much (open2Thin)
  uOpB: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -1000, 0, 1)) }, uOpH: { value: new THREE.Vector4(1, 1, 1, 1) },   // the residents: their middles and half widths; their half heights
};
if (LOOK2) { quietIds(() => { const t = () => { const d = new THREE.DataTexture(new Uint8Array([128, 255, 128, 255]), 1, 1, THREE.RGBAFormat); d.needsUpdate = true; return d; }; O2.tOpG.value = t(); O2.tOpA.value = t(); }); Object.assign(L2U, O2); }   // (so every look-2 material has them: light2.ts look2Mat)

/** For a shader that has AIRLIT2: open2Ground(wp, n) for the ground, open2At(wp, n) for what stands or moves on it. Each: xyz
 *  the side the open sky is on, w how much of it is seen, 0..1. (Every read outside any branch, at a given level.) */
export const OPEN2 = /* glsl */ `
#ifndef OPEN2_DEF
#define OPEN2_DEF
uniform sampler2D tOpG; uniform sampler2D tOpA; uniform vec4 uOpW; uniform float uOpY; uniform vec4 uOpMap; uniform vec4 uOpB[4]; uniform vec4 uOpH; uniform vec4 uOpL[4];
// (under a plant left out before the camera, as if most of it were not there)
vec4 open2Lift(vec4 o, vec2 p){ float k = 0.0; for (int i = 0; i < 4; i++) k = max(k, uOpL[i].w * smoothstep(uOpL[i].z * 1.7, uOpL[i].z * 0.7, distance(p, uOpL[i].xy))); return vec4(o.xyz * (1.0 - 0.5 * k), mix(o.w, max(o.w, 0.86), k * 0.85)); }
float open2Edge(vec2 u){ vec2 e = smoothstep(vec2(0.5), vec2(0.42), abs(u - 0.5)); return e.x * e.y * uOpW.w; }
float open2Map(vec2 xz){ return mix(1.0, textureLod(tOpG, clamp((xz - uOpMap.xy) * uOpMap.z, ${(0.5 / MAPN).toFixed(5)}, ${(1 - 0.5 / MAPN).toFixed(5)}) * vec2(${(MAPN / GN).toFixed(5)}, ${(MAPN / GH).toFixed(5)}) + vec2(0.0, ${(GN / GH).toFixed(5)}), 0.0).r, uOpMap.w); }
vec4 open2At(vec3 wp){
  vec2 u = (wp.xz - uOpW.xy) * uOpW.z; float l = clamp((wp.y - uOpY) / ${LAY.toFixed(2)}, 0.0, ${(AIR[1] - 1).toFixed(1)}), l0 = min(floor(l), ${(AIR[1] - 2).toFixed(1)});
  vec2 q = vec2((clamp(u.x, ${(0.5 / AIR[0]).toFixed(4)}, ${(1 - 0.5 / AIR[0]).toFixed(4)}) + l0) / ${AIR[1].toFixed(1)}, clamp(u.y, 0.0, 1.0));
  vec4 a = mix(textureLod(tOpA, q, 0.0), textureLod(tOpA, q + vec2(${(1 / AIR[1]).toFixed(4)}, 0.0), 0.0), l - l0);
  float m = open2Map(wp.xz), k = open2Edge(u) * smoothstep(${((AIR[1] + 0.5) * LAY).toFixed(2)}, ${((AIR[1] - 1) * LAY).toFixed(2)}, wp.y - uOpY);
  return open2Lift(mix(vec4(0.0, m, 0.0, m), vec4(a.xyz, min(a.w, 1.0)), k), wp.xz);
}
// what a face turned to n sees of it: less where its own side is the hidden one (never quite none: what hides the sky is lit too)
float open2Face(vec4 o, vec3 n){ return clamp((o.w + dot(o.xyz, n) + 0.35) / (1.35 + n.y), 0.0, 1.0); }
vec4 open2Ground(vec3 wp){
  vec2 u = (wp.xz - uOpW.xy) * uOpW.z; vec4 a = textureLod(tOpG, clamp(u, ${(0.5 / GN).toFixed(5)}, ${(1 - 0.5 / GN).toFixed(5)}) * vec2(1.0, ${(GN / GH).toFixed(5)}), 0.0);
  return open2Lift(mix(vec4(0.0, 1.0, 0.0, 1.0) * open2Map(wp.xz), vec4(a.xyz, min(a.w, 1.0)), open2Edge(u)), wp.xz);
}
// how much of the sky the residents leave the ground at p (each an ellipsoid standing on it)
${FILM ? '// (?film=1: half of it at the most. He sits on a slope and beside the middle of his ellipsoid: the sand inside it that no body lies on was a black hole)\n' : ''}float open2Bodies(vec3 p, vec3 n){
  float o = 1.0;
  for (int i = 0; i < 4; i++) {
    vec3 s = vec3(uOpB[i].w, uOpH[i], uOpB[i].w), a = (uOpB[i].xyz - p) / s; float d2 = max(dot(a, a), 1.0), d = sqrt(d2);
    float nl = dot(normalize(n * s), a) / d, k = clamp((nl + 0.22) / 1.22, 0.0, 1.0) / d2;
    o *= 1.0 - ${FILM ? '0.52 * min(k * 1.15, 1.0)' : '0.9 * min(k * 1.35, 1.0)'} * step(d2, 40.0) * smoothstep(40.0, 16.0, d2);
  }
  return o;
}
#endif
`;

/** The plants left out before the camera now (ocean/ghost.ts): their soft shade thins as they do. The four that matter most. */
export function open2Thin(l: readonly { x: number; z: number; r: number; g: number }[]) { for (let i = 0; i < 4; i++) { const p = l[i]; if (p) O2.uOpL.value[i].set(p.x, p.z, p.r, p.g); else O2.uOpL.value[i].w = 0; } }

export interface OpenWorld { drawn: (x: number, z: number) => number; can: (x: number, z: number) => number; half: number; near: () => number; felled: () => number;
  /** Where the residents live now (ocean/ground-bits.ts keeps clear of it). */ live: (at: [number, number][], offs?: number[][], items?: { x: number; z: number }[]) => void }
interface Who { id: string; pos: { x: number; y: number; z: number }; sp: { home: [number, number] }; model?: unknown }

export class OpenSky {
  private made = false; private shot!: THREE.WebGLRenderTarget; private sumG!: THREE.WebGLRenderTarget; private sumA!: THREE.WebGLRenderTarget; private showG!: THREE.WebGLRenderTarget; private showA!: THREE.WebGLRenderTarget;
  private cam!: THREE.OrthographicCamera; private still!: THREE.Camera; private tri!: THREE.Mesh; private scene!: THREE.Scene;
  private gm!: THREE.ShaderMaterial; private am!: THREE.ShaderMaterial; private fg!: THREE.ShaderMaterial; private fa!: THREE.ShaderMaterial; private fm!: THREE.ShaderMaterial; private out = true;
  private casts = new Map<string, THREE.ShaderMaterial>(); private ids = new WeakMap<THREE.Material, number>(); private idN = 0;
  private mid = new THREE.Vector3(1e9, 0, 0); private dirN = -1; private fade = 1; private sig = ''; private want = ''; private lookAt = -1e9; private doneAt = -1e9; private shown = false;
  private world: OpenWorld | null = null; private map: Uint8Array | null = null; private mapT: THREE.DataTexture | null = null; private row = 0; private mapFor = -1;
  /** Directions a frame (LAB: more, to have it done for a still). */
  perFrame = 1;
  /** What it took (LAB): the last direction's draws and triangles, how many rounds have been made, how far this one is. */
  stats = { draws: 0, tris: 0, rounds: 0, at: -1, plants: 0, things: 0 };
  private make() {
    if (this.made) return; this.made = true;
    quietIds(() => {
      const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false } as const;
      this.shot = new THREE.WebGLRenderTarget(SM, SM, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
      const d = new THREE.DepthTexture(SM, SM, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.shot.depthTexture = d;
      this.sumG = new THREE.WebGLRenderTarget(GN, GN, HF); this.showG = new THREE.WebGLRenderTarget(GN, GH, HF); this.showG.scissorTest = false;
      this.sumA = new THREE.WebGLRenderTarget(AIR[0] * AIR[1], AIR[2], HF); this.showA = new THREE.WebGLRenderTarget(AIR[0] * AIR[1], AIR[2], HF);
      this.cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 0, DEEP); this.still = new THREE.Camera(); this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false;
      const H = new THREE.DataTexture(new Uint16Array(HN * HN), HN, HN, THREE.RedFormat, THREE.HalfFloatType); H.minFilter = H.magFilter = THREE.LinearFilter;
      const u = { d: { value: d }, hm: { value: H }, m: { value: new THREE.Matrix4() }, dir: { value: new THREE.Vector3() }, w: O2.uOpW, y0: O2.uOpY };
      const add = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } as const;
      const vs = 'varying vec2 v; void main(){ v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
      const head = `varying vec2 v; uniform highp sampler2D d; uniform highp sampler2D hm; uniform mat4 m; uniform vec3 dir; uniform vec4 w; uniform float y0;
        float H(vec2 u){ return textureLod(hm, u, 0.0).r; }
        float see(vec3 p, float spread){ vec3 q = (m * vec4(p, 1.0)).xyz; float s = 0.0;
          for (int i = 0; i < 4; i++) { vec2 o = q.xy + (vec2(i == 1 || i == 3 ? 0.5 : -0.5, i > 1 ? 0.5 : -0.5)) * spread; s += step(q.z - 0.0004, textureLod(d, o, 0.0).r) * 0.25; }
          return s; }`;
      // the ground: its part of this bit of sky, by the cosine; the air: the plain share, and to which side
      this.gm = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: `${head} void main(){ float e = ${(2 / HN).toFixed(5)}, s = ${SIDE.toFixed(1)}, h = H(v); vec3 n = normalize(vec3(H(v - vec2(e, 0.0)) - H(v + vec2(e, 0.0)), 2.0 * e * s, H(v - vec2(0.0, e)) - H(v + vec2(0.0, e))));
        float k = 2.0 * max(dot(n, dir), 0.0) / ${DIRS.toFixed(1)} * see(vec3(w.x + v.x * s, h, w.y + v.y * s) + n * 0.03 + dir * 0.03, 0.0026); gl_FragColor = vec4(dir * k, k); }`, ...add });
      this.am = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: `${head} void main(){ float x = v.x * ${AIR[1].toFixed(1)}, l = floor(x); vec2 q = vec2(x - l, v.y); vec3 p = vec3(w.x + q.x * ${SIDE.toFixed(1)}, y0 + l * ${LAY.toFixed(2)}, w.y + q.y * ${SIDE.toFixed(1)});
        p.y = max(p.y, H(q) + 0.3); float k = see(p, 0.012) / ${DIRS.toFixed(1)}; gl_FragColor = vec4(dir * k * 2.0, k); }`, ...add });
      const over = (src: THREE.Texture, f: string) => new THREE.ShaderMaterial({ uniforms: { t: { value: src }, a: { value: 1 } }, vertexShader: vs, fragmentShader: `varying vec2 v; uniform highp sampler2D t; uniform float a; void main(){ ${f} }`, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor });
      this.fg = over(this.sumG.texture, 'gl_FragColor = textureLod(t, v, 0.0);');
      this.fm = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs, fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = vec4(textureLod(t, v, 0.0).r); }', depthTest: false, depthWrite: false });
      // (a point of the air inside a trunk or a post knows nothing: it takes over from its neighbours)
      this.fa = over(this.sumA.texture, `vec2 e = vec2(${(1 / (AIR[0] * AIR[1])).toFixed(6)}, ${(1 / AIR[2]).toFixed(6)}); vec4 c = textureLod(t, v, 0.0), n = vec4(0.0), k; float s = 1e-4;
        k = textureLod(t, v + vec2(e.x, 0.0), 0.0); n += k * step(0.05, k.w); s += step(0.05, k.w); k = textureLod(t, v - vec2(e.x, 0.0), 0.0); n += k * step(0.05, k.w); s += step(0.05, k.w);
        k = textureLod(t, v + vec2(0.0, e.y), 0.0); n += k * step(0.05, k.w); s += step(0.05, k.w); k = textureLod(t, v - vec2(0.0, e.y), 0.0); n += k * step(0.05, k.w); s += step(0.05, k.w);
        gl_FragColor = c.w > 0.05 ? c : n / s;`);
    });
  }
  /** Something else than this sea's island is seen, or nothing of the land: only what is cheap to keep. */
  off() { O2.uOpB.value.forEach((b) => b.set(0, -1000, 0, 1)); }
  private castMat(src: THREE.ShaderMaterial, inst: boolean) {
    const c = src.userData.l2Cast as Cast; let id = this.ids.get(src); if (id === undefined) { id = this.idN++; this.ids.set(src, id); }
    const key = (c.shared ? 'v' + src.vertexShader.length : 'm' + id) + (inst ? 'i' : ''); let m = this.casts.get(key);
    if (!m) { m = new THREE.ShaderMaterial({ uniforms: src.uniforms, defines: { ...src.defines }, vertexShader: src.vertexShader, fragmentShader: c.frag ?? 'void main(){}', side: THREE.DoubleSide, colorWrite: false }); this.casts.set(key, m); }
    return m;
  }
  // everything that stands still in the square and about it, or a note of it alone (take: false)
  private gather(root: THREE.Object3D, who: Who[], take: boolean): string {
    const bodies = new Set<unknown>(); for (const r of who) { const m = r.model as { group?: unknown; root?: unknown } | undefined; bodies.add(m); bodies.add(m?.group); bodies.add(m?.root); }
    const c = this.mid, S = new THREE.Sphere(), reach = SIDE / 2 + 4; let sum = 0, n = 0, things = 0, plants = 0; const seen = new Set<string>();
    if (take) { for (const o of [...this.scene.children]) { this.scene.remove(o); (o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.InstancedMesh).dispose(); } }
    const mix = (v: number) => { sum = (sum + Math.imul(Math.round(v * 16) | 0, 0x9e3779b1) ^ (sum >>> 13)) | 0; };
    const visit = (o: THREE.Object3D) => {
      if (!o.visible || bodies.has(o) || o.userData.decor) return;
      const m = o as THREE.Mesh, mt = m.material as THREE.ShaderMaterial;
      // (a plant's mesh holds only what the last camera saw: ocean/plant-cull.ts. Here all of them are taken, whoever looks)
      const stand = look2Plants.get(m), full = stand && standOf(m), cast = stand?.mat ?? mt;
      if (m.isMesh && !Array.isArray(m.material) && !look2Gone.has(m) && cast.userData?.l2Cast && !('uLegTip' in (cast.uniforms ?? {}))) {
        const im = m as THREE.InstancedMesh, geo = stand?.lo ?? m.geometry;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        if (im.isInstancedMesh) {
          const a = full?.mat ?? im.instanceMatrix.array as Float32Array, E = m.matrixWorld.elements, at: number[] = [], plant = !!stand, all = full?.n ?? im.count;
          for (let j = 0; j < all; j++) {
            const k = j * 16, x = E[0] * a[k + 12] + E[4] * a[k + 13] + E[8] * a[k + 14] + E[12], z = E[2] * a[k + 12] + E[6] * a[k + 13] + E[10] * a[k + 14] + E[14], s = Math.hypot(a[k], a[k + 1], a[k + 2]) * geo.boundingSphere!.radius;
            if (s < 0.15 || Math.abs(x - c.x) > reach + Math.min(s, 6) || Math.abs(z - c.z) > reach + Math.min(s, 6)) continue;
            // (a plant is in the finer or the coarser mesh as the camera goes: counted by where it stands, whichever)
            const key = Math.round(x * 8) + ',' + Math.round(z * 8) + ',' + Math.round(s * 4); if (plant && seen.has(key)) continue; seen.add(key);
            at.push(k); n = (n + Math.imul(Math.round(x * 16), 73856093) + Math.imul(Math.round(z * 16), 19349663)) | 0;
          }
          if (plant) plants += at.length; else things += at.length;
          if (at.length) n = (n + Math.imul(geo.getAttribute('position').count, 83492791)) | 0;   // (and in which shape: a made model comes in the place of today's, render/models2.ts)
          if (take && at.length) {
            const q = new THREE.InstancedMesh(geo, this.castMat(cast, true), at.length), b = q.instanceMatrix.array as Float32Array; at.forEach((k, i) => { for (let e = 0; e < 16; e++) b[i * 16 + e] = a[k + e]; });
            q.frustumCulled = false; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.matrixWorld.copy(m.matrixWorld); this.scene.add(q);
          }
        } else {
          S.copy(geo.boundingSphere!).applyMatrix4(m.matrixWorld);
          if (S.radius >= 0.15 && Math.abs(S.center.x - c.x) < reach + S.radius && Math.abs(S.center.z - c.z) < reach + S.radius && S.radius < 60) {
            things++; mix(S.center.x); mix(S.center.y); mix(S.center.z); mix(S.radius);
            if (take) { const q = new THREE.Mesh(geo, this.castMat(cast, false)); q.frustumCulled = false; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.matrixWorld.copy(m.matrixWorld); this.scene.add(q); }
          }
        }
      }
      for (const k of o.children) visit(k);
    };
    visit(root); if (take) { this.stats.plants = plants; this.stats.things = things; }
    return sum + '/' + n;
  }
  private full(r: THREE.WebGLRenderer, m: THREE.Material, to: THREE.WebGLRenderTarget) { this.tri.material = m; r.setRenderTarget(to); r.render(this.tri, this.still); }
  // (drawn to pictures of its own, the renderer handed back as it was)
  private apart(r: THREE.WebGLRenderer, f: () => void) {
    const keep = r.getRenderTarget(), auto = r.autoClear, bg = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(bg); r.setClearColor(0, 0); r.autoClear = false;
    try { f(); } finally { r.setRenderTarget(keep); r.autoClear = auto; r.setClearColor(bg, al); }
  }
  // the island's own map: how much sky is left under what grows round each place
  private mapRows(r: THREE.WebGLRenderer, rows: number) {
    const w = this.world!, S = 2 * w.half / MAPN; if (!this.map) {
      const T = quietIds(() => new THREE.DataTexture(this.map = new Uint8Array(MAPN * MAPN).fill(255), MAPN, MAPN, THREE.RedFormat)); T.minFilter = T.magFilter = THREE.LinearFilter; T.unpackAlignment = 1; this.mapT = T;
    }
    for (let q = 0; q < rows && this.row < MAPN; q++, this.row++) for (let i = 0; i < MAPN; i++) {
      const x = -w.half + (i + 0.5) * S, z = -w.half + (this.row + 0.5) * S; let c = w.can(x, z) * 2;
      for (let k = 0; k < 6; k++) c += w.can(x + Math.cos(k * 1.047) * 4.5, z + Math.sin(k * 1.047) * 4.5);
      this.map![this.row * MAPN + i] = 255 * (1 - 0.6 * Math.pow(c / 8, 1.2));
    }
    if (this.row >= MAPN) { this.mapT!.needsUpdate = true; this.make(); this.fm.uniforms.t.value = this.mapT;
      this.apart(r, () => { this.showG.viewport.set(0, GN, MAPN, MAPN); this.full(r, this.fm, this.showG); }); O2.tOpG.value = this.showG.texture; O2.uOpMap.value.set(-w.half, -w.half, 1 / (2 * w.half), 1); }
  }
  /** Once a frame, before the picture. ms: the clock on the wall. */
  update(r: THREE.WebGLRenderer, root: THREE.Object3D, cam: THREE.Vector3, who: Who[], world: OpenWorld, ms: number, drawnAt?: (id: string) => { x: number; y: number; z: number } | null) {
    // (under the body as it is drawn: at the bench it stands a good half metre from the island's own point for it, robots/acting)
    for (let i = 0; i < 4; i++) { const p = who[i], s = p && SIZE[p.id]; if (p && s) { const q = drawnAt?.(p.id) ?? p.pos; O2.uOpB.value[i].set(q.x, q.y + s[1] * 0.5, q.z, s[0]); O2.uOpH.value.setComponent(i, s[1] * 0.5); } else O2.uOpB.value[i].set(0, -1000, 0, 1); }
    if (world !== this.world) { this.world = world; this.mapFor = -1; O2.uOpMap.value.w = 0; } if (who.length) world.live(who.map((q) => q.sp.home));
    const f = world.felled(); if (f !== this.mapFor) { this.mapFor = f; this.row = 0; } if (this.row < MAPN) this.mapRows(r, 6 * this.perFrame);
    const dot = who.find((q) => q.id === 'dot'); this.out = !dot || !look2Level(); if (this.out || !dot) { O2.uOpW.value.w = 0; return; }
    const W = O2.uOpW.value, [hx, hz] = dot.sp.home;
    if (Math.hypot(hx - this.mid.x, hz - this.mid.z) > 4) {   // (its home, or a new one)
      this.make(); W.set(hx - SIDE / 2, hz - SIDE / 2, 1 / SIDE, 0); this.shown = false; this.dirN = -1; this.sig = ''; this.lookAt = this.doneAt = -1e9;
      const T = this.gm.uniforms.hm.value as THREE.DataTexture, a = T.image.data as Uint16Array; let lo = 1e9;
      for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) { const h = world.drawn(W.x + (i + 0.5) / HN * SIDE, W.y + (j + 0.5) / HN * SIDE); lo = Math.min(lo, h); a[j * HN + i] = THREE.DataUtils.toHalfFloat(h); }
      T.needsUpdate = true; O2.uOpY.value = Math.max(lo, 0.3) + 0.3; this.mid.set(hx, world.drawn(hx, hz) + 1, hz);
    }
    const near = Math.hypot(cam.x - hx, cam.z - hz) < Math.min(50, world.near() - 36);   // (the forest is only there round the camera: only while all of the square's is, or its shade would come and go with the camera)
    if (this.dirN < 0 && near && ms - this.lookAt > (this.perFrame > 1 ? 0 : LOOK_MS) && (!this.shown || ms - this.doneAt > (this.perFrame > 1 ? 0 : WAIT_MS))) {
      this.lookAt = ms; const s = this.gather(root, who, false);
      // (once it has settled: the same twice running)
      if (s !== this.sig && s === this.want) { this.sig = s; quietIds(() => this.gather(root, who, true)); this.dirN = 0; }
      this.want = s;
    }
    if (this.dirN < 0 && this.fade >= 1) return;
    this.apart(r, () => {
      if (this.dirN >= 0) {
        if (this.dirN === 0) for (const t of [this.sumG, this.sumA]) { r.setRenderTarget(t); r.clear(true, false, false); }
        for (let q = 0; q < this.perFrame && this.dirN < DIRS; q++, this.dirN++) {
          const d = dirs[this.dirN]; this.cam.position.copy(this.mid).addScaledVector(d, DEEP / 2); this.cam.up.set(0, d.y > 0.95 ? 0 : 1, d.y > 0.95 ? 1 : 0); this.cam.lookAt(this.mid); this.cam.updateMatrixWorld();
          r.setRenderTarget(this.shot); r.clear(true, true, false); r.render(this.scene, this.cam); this.stats.draws = r.info.render.calls; this.stats.tris = r.info.render.triangles;
          (this.gm.uniforms.m.value as THREE.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.cam.projectionMatrix).multiply(this.cam.matrixWorldInverse); (this.gm.uniforms.dir.value as THREE.Vector3).copy(d);
          this.full(r, this.gm, this.sumG); this.full(r, this.am, this.sumA);
        }
        this.stats.at = this.dirN;
        if (this.dirN >= DIRS) { this.dirN = -1; this.doneAt = ms; this.fade = 0; this.stats.rounds++; }
      } else {
        // what is shown goes over to what has just been worked out (the first time at once, and is then brought in)
        const a = this.shown ? Math.min(1, FADE / (1 - this.fade + 1e-6)) : 1; this.fade = this.shown ? Math.min(1, this.fade + FADE / 2) : 1; const k = this.fade >= 1 ? 1 : a; this.showG.viewport.set(0, 0, GN, GN);
        for (const [m, t] of [[this.fg, this.showG], [this.fa, this.showA]] as const) { m.blendAlpha = k; this.full(r, m, t); }
        O2.tOpG.value = this.showG.texture; O2.tOpA.value = this.showA.texture; this.shown = true;
      }
    });
  }
  /** Each frame after update: the square brought in, once there is one. dt in s. */
  settle(dt: number) { const W = O2.uOpW.value; if (this.made && !this.out) W.w = this.shown ? Math.min(1, W.w + dt / 2) : 0; }
}
