// The island's plants drawn only where a camera looks (docs/proposals: the look's preparation, making room for shadows).
// The forest, the beach plants, the driftwood and the rocks are instanced: one draw a shape for the whole island, all of
// it handed to the GPU however little is in view. Here each mesh's instances are sorted into square chunks, and just
// before a camera draws the sea its mesh is packed with the chunks that camera sees, in the order they were placed.
//  - Any number of cameras a frame: the packing is done by the scene's own hook, once a render (main.ts: both halves of
//    the waterline view, the picture-in-picture, the fleet's shots), and only when what is in view has changed.
//  - A chunk is as big as its plants are, and as the wind can lean them (PAD): none goes at the edge of the picture.
//  - Far versions: a stand may have coarser meshes for further off (the shrubs: ocean/shore.ts). Which one a chunk is
//    drawn with goes by the viewer's place (uCamPos), not by the camera drawing it: a shadow is the shadow of what is seen.
//  - Shadows: a sun's camera of its own drawing the scene is a camera like any other. Drawn inside the main render (three's
//    own shadow maps) it shares the main camera's packing: name it with also(), and its casters are packed with it.
//    chunks() tells what another camera would need, its casters up the sun's way too (sweep), without drawing anything.
//  - What is drawn, never what is there: until a camera has drawn it, and for a ray cast at it, a mesh holds all its plants.
//    No random draws, no places changed; the numbers kept for collision and for walking round are not from here.
import * as THREE from 'three';
import { LOOK2 } from '../render/look';

/** How far the wind can lean any part of a plant from where it stands (m), above what both shaders can reach at uWind's
 *  worst (forest.ts, shore.ts: scripts/plant-cull-check.ts works it out). */
export const PAD = 1.0;
const SIZE = 20;   // (a chunk's side, m: half the forest's cell)

interface Chunk { x: number; z: number; box: THREE.Box3; at: THREE.Box3; n: number }
/** What a query asks for: a camera (or a frustum), and how far to look past the plants for what throws its shadow in:
 *  sweep, the way the light travels times how far it is followed (m). */
export interface CullView { camera?: THREE.Camera; frustum?: THREE.Frustum; sweep?: THREE.Vector3 }

const _m = new THREE.Matrix4(), _b = new THREE.Box3(), _v = new THREE.Vector3();

/** Whether any of the box, or of the box carried along sweep, may be in the frustum (never no when it is). */
export function inView(f: THREE.Frustum, b: THREE.Box3, sweep?: THREE.Vector3) {
  for (const p of f.planes) {
    const n = p.normal;
    let d = (n.x > 0 ? b.max.x : b.min.x) * n.x + (n.y > 0 ? b.max.y : b.min.y) * n.y + (n.z > 0 ? b.max.z : b.min.z) * n.z + p.constant;
    if (sweep) d += Math.max(0, sweep.dot(n));
    if (d < 0) return false;
  }
  return true;
}
export function frustumOf(cam: THREE.Camera, out = new THREE.Frustum()) {
  return out.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), THREE.WebGLCoordinateSystem, (cam as any).reversedDepth);
}

/** One shape's plants, all of them, and the meshes they are drawn with: the first its own, the rest its far versions. */
class Stand {
  n = 0; chunks: Chunk[] = []; ver = 0;   // (ver: how many times it has been filled)
  mat = new Float32Array(0); col = new Float32Array(0); painted = 0;   // (painted: how many times any was made more or less see-through)
  idle = false;   // (drawn by others from these lists: render/models2.ts. Nothing is packed here)
  private of = new Int32Array(0); private slot = new Int32Array(0);   // (each plant's chunk; its place as packed: level × 2^24 + index, -1 not drawn)
  private lv = new Int8Array(0); private want = new Int8Array(0); private packed = false;
  constructor(public meshes: THREE.InstancedMesh[], public from: number[]) {
    for (const m of meshes) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor?.setUsage(THREE.DynamicDrawUsage); }
  }
  /** Take what the first mesh now holds (its first `count` matrices) as all the plants there are. */
  refill() {
    this.ver++; const m = this.meshes[0], n = this.n = m.count, src = m.instanceMatrix.array as Float32Array;
    if (this.mat.length < n * 16) { const c = m.instanceMatrix.count; this.mat = new Float32Array(c * 16); this.col = new Float32Array(c); this.of = new Int32Array(c); this.slot = new Int32Array(c); }
    this.mat.set(src.subarray(0, n * 16));
    const colour = m.instanceColor?.array as Float32Array | undefined;
    for (let i = 0; i < n; i++) { this.col[i] = colour ? colour[i * 3] : 0; this.slot[i] = i; }
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new THREE.Vector3()), h = g.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    this.chunks = []; const by = new Map<string, number>(), M = this.mat;
    for (let i = 0; i < n; i++) {
      const o = i * 16, x = M[o + 12], y = M[o + 13], z = M[o + 14], X = Math.floor(x / SIZE), Z = Math.floor(z / SIZE), k = X + ',' + Z;
      let at = by.get(k);
      if (at === undefined) { at = this.chunks.length; by.set(k, at); this.chunks.push({ x: (X + 0.5) * SIZE, z: (Z + 0.5) * SIZE, box: new THREE.Box3(), at: new THREE.Box3(), n: 0 }); }
      const ch = this.chunks[at]; this.of[i] = at; ch.n++;
      for (let r = 0; r < 3; r++) {   // (the box its shape's box fills, turned and scaled)
        const mid = M[o + r] * c.x + M[o + 4 + r] * c.y + M[o + 8 + r] * c.z + M[o + 12 + r], half = Math.abs(M[o + r]) * h.x + Math.abs(M[o + 4 + r]) * h.y + Math.abs(M[o + 8 + r]) * h.z + PAD;
        _b.min.setComponent(r, mid - half); _b.max.setComponent(r, mid + half);
      }
      ch.box.union(_b); ch.at.expandByPoint(_v.set(x, y, z));
    }
    this.lv = new Int8Array(this.chunks.length); this.want = new Int8Array(this.chunks.length); this.packed = false;
    this.done(0, n); for (let l = 1; l < this.meshes.length; l++) this.done(l, 0);
  }
  /** Draw what these see: `see` for each chunk, `eye` and `zoom` for how far off it looks. */
  pack(see: (b: THREE.Box3) => boolean, eye: THREE.Vector3, zoom: number, lod: boolean) {
    if (this.idle) return false;
    // (three.js puts the opaque meshes in order by the ball round each, worked out once, from what the mesh holds when it is
    // first drawn: that must be all of its plants, as it was, or the order would hang on where the camera first looked —
    // and with it which of two leaves equally deep is seen)
    const ball = this.meshes[0]; if (!ball.boundingSphere) { this.whole(); ball.computeBoundingSphere(); for (const m of this.meshes) m.boundingSphere ??= ball.boundingSphere!.clone(); }
    let same = this.packed;
    for (let k = 0; k < this.chunks.length; k++) {
      const c = this.chunks[k]; let l = -1;
      if (see(c.box)) { l = 0; if (lod && this.from.length) { const d = c.at.distanceToPoint(eye) * zoom - 0.05; while (l < this.from.length && d >= this.from[l]) l++; } }
      this.want[k] = l; if (l !== this.lv[k]) same = false;
    }
    if (same) return false;
    this.lv.set(this.want); this.packed = true;
    const at = this.meshes.map(() => 0), mats = this.meshes.map((m) => m.instanceMatrix.array as Float32Array), cols = this.meshes.map((m) => m.instanceColor?.array as Float32Array | undefined), M = this.mat;
    for (let i = 0; i < this.n; i++) {
      const l = this.lv[this.of[i]]; if (l < 0) { this.slot[i] = -1; continue; }
      const j = at[l]++, A = mats[l]; for (let k = 0, o = i * 16, p = j * 16; k < 16; k++) A[p++] = M[o++];
      const C = cols[l]; if (C) C[j * 3] = this.col[i];
      this.slot[i] = l * 0x1000000 + j;
    }
    at.forEach((n, l) => this.done(l, n));
    return true;
  }
  /** All of them in the first mesh, as placed. */
  whole() {
    if (!this.packed) return;
    const m = this.meshes[0], C = m.instanceColor?.array as Float32Array | undefined;
    (m.instanceMatrix.array as Float32Array).set(this.mat.subarray(0, this.n * 16));
    for (let i = 0; i < this.n; i++) { if (C) C[i * 3] = this.col[i]; this.slot[i] = i; }
    this.lv.fill(0); this.packed = false;
    this.done(0, this.n); for (let l = 1; l < this.meshes.length; l++) this.done(l, 0);
  }
  /** Plant i's amount seen through (ocean/ghost.ts), wherever it is drawn. */
  paint(i: number, g: number) {
    if (i >= this.n) return;
    this.col[i] = g; this.painted++; const s = this.slot[i]; if (s < 0) return;
    const c = this.meshes[Math.floor(s / 0x1000000)].instanceColor; if (c) { (c.array as Float32Array)[(s % 0x1000000) * 3] = g; c.needsUpdate = true; }
  }
  private done(l: number, n: number) {   // (only the part in use goes to the GPU)
    const m = this.meshes[l]; m.count = n;
    for (const [a, k] of [[m.instanceMatrix, 16], [m.instanceColor, 3]] as [THREE.InstancedBufferAttribute | null, number][]) if (a) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * k); a.needsUpdate = true; } }
  }
}

/** (col, painted: how much each is seen through, ocean/ghost.ts, and how many times that has changed.) */
export type PlantList = { readonly n: number; readonly mat: Float32Array; readonly ver: number; readonly col?: Float32Array; readonly painted?: number };
const stands = new WeakMap<THREE.Object3D, Stand>(), others = new WeakMap<THREE.Object3D, PlantList>();
/** The plants another way of drawing keeps (render/models2.ts), under a mesh that stands for them. */
export const standAs = (mesh: THREE.Object3D, list: PlantList) => { others.set(mesh, list); };
/** The stand of a mesh packed here, itself: for who draws its plants instead. */
export const standFor = (mesh: THREE.Object3D) => stands.get(mesh);
/** All of a mesh's plants as placed (the first n matrices of mat), whatever it is packed with now; ver goes up when they
 *  change. For a pass that is no view of the island: the shadows of what stands out of the picture (render/land-shadow.ts). */
export const standOf = (mesh: THREE.Object3D): PlantList | undefined => stands.get(mesh) ?? others.get(mesh);
/** Set plant i of the mesh's amount seen through; false: the mesh is not one packed here. */
export function paintStand(mesh: THREE.InstancedMesh, i: number, g: number) { const s = stands.get(mesh); if (!s) return false; s.paint(i, g); return true; }

/** A sea's plants, packed for each camera that draws them. `eye`: the viewer's place, as the shaders have it (uCamPos). */
export function makePlantCull(eye: THREE.Vector3, zoom: { value: number }) {
  const all = new Set<Stand>(), f = new THREE.Frustum(), f2: THREE.Frustum[] = [];
  let extra: CullView[] = [], packs = 0, surf: THREE.Mesh[] = [];
  const seer = (views: CullView[]) => {
    const fs = views.map((v, i) => v.camera ? frustumOf(v.camera, (f2[i] ??= new THREE.Frustum())) : v.frustum!);
    return (b: THREE.Box3) => fs.some((q, i) => inView(q, b, views[i].sweep));
  };
  return {
    /** LAB / a way back: off, everything is drawn as it was before (lod: the shrubs thinning out with distance;
     *  swap: their far shapes, once thinned — off, the same picture from the whole shape). */
    on: true, lod: true, swap: true,
    /** Pack this mesh from now on: it holds its plants as placed. far: its coarser meshes and the distance (m) each starts at. */
    track(mesh: THREE.InstancedMesh, far: { mesh: THREE.InstancedMesh; from: number }[] = []) {
      const s = new Stand([mesh, ...far.map((o) => o.mesh)], far.map((o) => o.from));
      stands.set(mesh, s); all.add(s); s.refill();
      mesh.raycast = function (r, hits) { s.whole(); THREE.InstancedMesh.prototype.raycast.call(this, r, hits); };   // (a ray meets what is there, seen or not)
      for (const o of far) o.mesh.raycast = () => {};
      return s;
    },
    /** Surfaces cut in squares (the canopy): three.js leaves out those a camera does not see, by their own bounds. */
    tiles(m: THREE.Mesh[]) { surf = m; },
    /** The mesh has been filled again (its matrices and count set, from the first). */
    refill(mesh: THREE.InstancedMesh) { stands.get(mesh)?.refill(); },
    drop(mesh: THREE.InstancedMesh) { const s = stands.get(mesh); if (s) { all.delete(s); stands.delete(mesh); } },
    /** Just before a camera draws the sea (main.ts, the scene's onBeforeRender). hides: what stands in front of a box, all
     *  of it, for this camera (the ground; the sea's underside, from under the water: reef-cull.ts). */
    view(cam: THREE.Camera, hides?: (b: THREE.Box3) => boolean) {
      // (how far off things look goes by the viewer's lens: a long one brings them near. A sun's flat camera leaves it be)
      if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera) zoom.value = this.on && this.lod ? lensZoom(LENS / cam.projectionMatrix.elements[5]) : 0;
      for (const m of surf) { m.frustumCulled = this.on; m.visible = !(this.on && hides?.(m.geometry.boundingBox!)); }
      if (!this.on) { for (const s of all) s.whole(); return; }
      frustumOf(cam, f);
      const more = extra.length ? seer(extra) : null, see = (b: THREE.Box3) => (inView(f, b) && !hides?.(b)) || !!more?.(b);
      for (const s of all) if (s.pack(see, eye, zoom.value, this.lod && this.swap)) packs++;
    },
    /** The camera has drawn. */
    done() { for (const m of surf) m.visible = true; },
    /** Cameras whose plants are packed along with every view's: for a pass drawn inside the main render, sharing its
     *  meshes (three's own shadow maps). Their matrices are read at each render: keep them up to date before it. */
    also(views: CullView[]) { extra = views; },
    /** The chunks another camera would need, nothing drawn or changed: each its middle, its box (wind and all), how many
     *  plants, and the mesh they are of. */
    chunks(q: CullView) {
      const see = seer([q]), out: { x: number; z: number; box: THREE.Box3; n: number; mesh: THREE.InstancedMesh }[] = [];
      for (const s of all) for (const c of s.chunks) if (see(c.box)) out.push({ x: c.x, z: c.z, box: c.box, n: c.n, mesh: s.meshes[0] });
      return out;
    },
    /** LAB: how many there are, how many are packed now, how many times anything was packed. */
    get stats() { let n = 0, drawn = 0, chunks = 0; for (const s of all) { n += s.n; chunks += s.chunks.length; for (const m of s.meshes) drawn += m.count; } return { stands: all.size, chunks, n, drawn, packs }; },
  };
}
export type PlantCull = ReturnType<typeof makePlantCull>;
/** The lens the far versions' distances are for (1 / tan of half the drone camera's upright angle). */
export const LENS = 1 / Math.tan(THREE.MathUtils.degToRad(60) / 2);
/** Look 2 is filmed with lenses of 40 to 50 degrees near a resident (live/cam2.ts): these bring the plants' near shapes in only
 *  a little sooner, or a picture with one bush close to would take half as many triangles again. A long lens counts in full. */
export const lensZoom = (z: number) => (LOOK2 && z < 1 ? (z > 0.6 ? 1 - (1 - z) * 0.4 : z * 1.4) : z);
