// Look 2 (render/look.ts): the beach's things, tools, food, fibre and daily things drawn as their new models
// (public/models), wherever today's shapes stand for them. The look only.
//
// Today's meshes stay where they are and go on being moved, counted, shown and hidden by the same lines as ever: the
// residents, the list of solids, the checks and the ray casts read them. Once the model of one is in, it is only no longer
// drawn (on no camera's layer, and passed over by the shadow maps: userData.record), and the model is drawn where it is.
// Which model stands for which mesh is said in things2-table.ts; here is how they are followed and drawn:
//  - update(), once a frame when the island has moved everything: where each thing is, worked out from its places, turns
//    and sizes up its parents. Nothing of the island's is written to but the layer.
//  - view(), just before a camera draws (main.ts): what that camera sees, each at the level its distance asks for, packed
//    into one instanced draw a shape, level and material. Shadows are thrown by meshes of their own that no camera draws,
//    holding all of them, so that turning the camera changes no shadow.
//  - While a file loads, or if it fails, today's shape goes on being drawn, thing by thing.
//  - Every object of three.js is made with a stream of chance of its own (render/model-file.ts quietly).
// Another drawing may have taken a mesh over (robots/acting: userData.record === true); that one is left alone.
import * as THREE from 'three';
import { quietly } from '../render/model-file';
import { frustumOf, inView, LENS } from '../ocean/plant-cull';
import { shapeOf, type Shape } from './things2-kit';

/** A model in the place of a mesh: which, in which state, and how it sits in the mesh's own frame (none: as the mesh does).
 *  up: lifted so much in the world (m), where today's things hang over what they lie on. */
export interface Fit { id: string; state: string; m?: THREE.Matrix4; up?: number }
export type Fits = readonly Fit[];
/** What a mesh is drawn as now; null: as it is today. */
export type Ask = () => Fits | null;

interface Worn { o: THREE.Object3D; ask: Ask; hides: THREE.Object3D[]; moves: boolean }
interface Each { mesh: THREE.InstancedMesh; ask: (i: number, m: THREE.Matrix4) => Fits | null; hides: THREE.Object3D[] }
/** All the things of one shape: where they are (m, 16 a thing), and the meshes that draw them. */
interface Pool { shape: Shape; n: number; m: Float32Array; ball: Float32Array; still: Uint8Array; levels: THREE.InstancedMesh[][]; casts: { still: THREE.InstancedMesh[]; moves: THREE.InstancedMesh[] } }

const MARK = 'worn';
const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _q = new THREE.Quaternion(), _c = new THREE.Vector3(), _b = new THREE.Box3(), _f = new THREE.Frustum(), _h = new THREE.Vector3();
/** Smaller than this in the picture (its radius over its distance, through the usual lens) it is not drawn: half a pixel. */
const SPECK = 0.0005;

export class Things2 {
  readonly group: THREE.Group;
  private worn = new Map<THREE.Object3D, Worn>(); private eaches: Each[] = []; private pools = new Map<Shape, Pool>(); private ofGeo = new WeakMap<THREE.BufferGeometry, Fits>();
  private at = new Map<THREE.Object3D, THREE.Matrix4>(); private spare: THREE.Matrix4[] = [];
  /** LAB: switched off, today's shapes are drawn. */
  on = true;
  constructor(readonly root: THREE.Object3D) { this.group = quietly(() => { const g = new THREE.Group(); g.name = 'things2'; g.matrixAutoUpdate = false; root.add(g); return g; }); }

  /* ---------- which model stands for what ---------- */
  /** This geometry, whatever mesh has it, is this model. */
  shape(geo: THREE.BufferGeometry, fits: Fits | Fit) { this.ofGeo.set(geo, Array.isArray(fits) ? fits : [fits as Fit]); }
  fitsOf(geo: THREE.BufferGeometry | undefined): Fits | null { return (geo && this.ofGeo.get(geo)) ?? null; }
  /** This object is drawn as `ask` says. hides: what is not drawn then (none given: itself). moves: carried or in flight. */
  wear(o: THREE.Object3D, ask: Fits | Ask, hides: THREE.Object3D[] = [o], moves = false) { this.worn.set(o, { o, ask: typeof ask === 'function' ? ask : () => ask, hides, moves }); }
  /** As the geometry it has at the moment (what is held, in flight, on the bench); up: lifted so much. */
  wearShape(o: THREE.Mesh, moves = false, up?: (f: Fit) => number) { this.wear(o, up ? () => { const f = this.fitsOf(o.geometry); return f && f.map((x) => ({ ...x, up: up(x) })); } : () => this.fitsOf(o.geometry), [o], moves); }
  /** Each instance of an instanced mesh; `hides`: other meshes that are part of the same drawing. */
  wearEach(mesh: THREE.InstancedMesh, ask: Each['ask'], hides: THREE.Object3D[] = []) { this.eaches.push({ mesh, ask, hides: [mesh, ...hides] }); }

  /* ---------- where they are ---------- */
  // (from the places as they are set, not from the matrices three.js keeps, which may be a frame old; and without writing
  // to those). null: not shown, or no longer on the island
  private where(o: THREE.Object3D): THREE.Matrix4 | null {
    if (!o.visible) return null; const had = this.at.get(o); if (had) return had;
    const p = o.parent; if (!p) return null; const up = p === this.root ? null : this.where(p); if (!up && p !== this.root) return null;
    const m = this.spare.pop() ?? new THREE.Matrix4(); if (o.matrixAutoUpdate) m.compose(o.position, o.quaternion, o.scale); else m.copy(o.matrix);
    if (up) m.premultiply(up); this.at.set(o, m); return m;
  }
  private attached(o: THREE.Object3D) { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === this.root) return true; return false; }
  private hide(hs: readonly THREE.Object3D[]) { for (const h of hs) if (h.userData.record === undefined) { h.userData.record = MARK; h.userData.mask = h.layers.mask; h.layers.mask = 0; } }
  private show(hs: readonly THREE.Object3D[]) { for (const h of hs) if (h.userData.record === MARK) { delete h.userData.record; h.layers.mask = h.userData.mask; delete h.userData.mask; } }
  private taken(o: THREE.Object3D) { return o.userData.record !== undefined && o.userData.record !== MARK; }

  private put(fits: Fits, M: THREE.Matrix4, still: boolean) {
    for (const f of fits) {
      const s = shapeOf(f.id, f.state)!, p = this.pool(s), i = p.n++; if (p.m.length < p.n * 16) this.grow(p);
      _w.copy(M); if (f.m) _w.multiply(f.m); if (f.up) _w.elements[13] += f.up; _w.toArray(p.m, i * 16); p.still[i] = still ? 1 : 0;
      _c.copy(s.ball.center).applyMatrix4(_w); p.ball[i * 4] = _c.x; p.ball[i * 4 + 1] = _c.y; p.ball[i * 4 + 2] = _c.z; p.ball[i * 4 + 3] = s.ball.radius * _w.getMaxScaleOnAxis();
    }
  }
  /** Whether all of these are in: only then does the old shape go. */
  private ready(fits: Fits | null) { if (!fits) return false; let all = true; for (const f of fits) if (!shapeOf(f.id, f.state)) all = false; return all; }

  /** Once a frame, after the island has moved everything. */
  update() {
    for (const m of this.at.values()) this.spare.push(m); this.at.clear(); for (const p of this.pools.values()) p.n = 0;
    for (const w of this.worn.values()) {
      const M = this.where(w.o);
      if (!M) { if (!this.attached(w.o)) this.worn.delete(w.o); continue; }   // (taken down: drawn anew, it is told anew)
      if (this.taken(w.o)) continue; const fits = this.on ? w.ask() : null;
      if (!this.ready(fits)) { this.show(w.hides); continue; }
      this.hide(w.hides); this.put(fits!, M, !w.moves);
    }
    for (const e of this.eaches) {
      const M = this.where(e.mesh); if (!M || this.taken(e.mesh)) continue; let all = this.on; const a = e.mesh.instanceMatrix.array as Float32Array, put: [Fits, THREE.Matrix4][] = [];
      for (let i = 0; i < e.mesh.count && all; i++) { if (a[i * 16 + 15] === 0) continue; const m = new THREE.Matrix4().fromArray(a, i * 16); if (Math.abs(m.determinant()) < 1e-12) continue; const f = e.ask(i, m); if (this.ready(f)) put.push([f!, m.premultiply(M)]); else all = false; }
      if (!all) { this.show(e.hides); continue; }   // (all of a mesh or none: its instances cannot be hidden one by one)
      this.hide(e.hides); for (const [f, m] of put) this.put(f, m, true);
    }
    for (const p of this.pools.values()) { this.cast(p, 'still', 1); this.cast(p, 'moves', 0); }
  }

  /* ---------- how they are drawn ---------- */
  private pool(s: Shape): Pool {
    let p = this.pools.get(s); if (p) return p;
    p = quietly(() => {
      const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, shade: boolean) => {
        const m = new THREE.InstancedMesh(geo, mat, 1); m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => {}; m.userData.decor = true;   // (decor: the old shapes stand for them in how much sky a place sees: render/open2.ts)
        if (shade) { m.layers.disableAll(); m.userData.l2Near = s.ball.radius < 0.3; }
        this.group.add(m); return m;
      };
      const casts = () => s.cast.map((q) => mesh(q.geo, q.mat, true));
      return { shape: s, n: 0, m: new Float32Array(16 * 4), ball: new Float32Array(4 * 4), still: new Uint8Array(4), levels: s.levels.map((l) => l.map((q) => mesh(q.geo, q.mat, false))), casts: { still: casts(), moves: casts().map((m) => { m.userData.l2Near = true; return m; }) } };
    });
    this.pools.set(s, p); return p;
  }
  private grow(p: Pool) { const n = p.m.length / 8, m = new Float32Array(n * 16), b = new Float32Array(n * 4), s = new Uint8Array(n); m.set(p.m); b.set(p.ball); s.set(p.still); p.m = m; p.ball = b; p.still = s; }
  /** These of a pool's things into these meshes; what they hold already is not sent again. */
  private pack(p: Pool, ms: THREE.InstancedMesh[], pick: (i: number) => boolean) {
    if (!ms.length) return; let q = ms[0].instanceMatrix, a = q.array as Float32Array, k = 0, same = true;
    for (let i = 0; i < p.n; i++) {
      if (!pick(i)) continue;
      if (a.length < (k + 1) * 16) { const g = new Float32Array(a.length * 2); g.set(a); for (const m of ms) m.dispose(); q = new THREE.InstancedBufferAttribute(g, 16); q.setUsage(THREE.DynamicDrawUsage); a = g; same = false; }
      for (let j = 0, o = i * 16, t = k * 16; j < 16; j++, o++, t++) if (a[t] !== p.m[o]) { a[t] = p.m[o]; same = false; }
      k++;
    }
    if (!same) q.needsUpdate = true;
    for (const m of ms) { m.instanceMatrix = q; m.count = k; m.visible = k > 0; }
  }
  private cast(p: Pool, which: 'still' | 'moves', is: number) { this.pack(p, p.casts[which], (i) => p.still[i] === is); }
  /** Just before a camera draws the sea (main.ts, with the plants). hides: what stands in front of a box, all of it. */
  view(cam: THREE.Camera, hides?: (b: THREE.Box3) => boolean) {
    frustumOf(cam, _f); const eye = _h.setFromMatrixPosition(cam.matrixWorld), lens = (cam as THREE.PerspectiveCamera).isPerspectiveCamera ? LENS / cam.projectionMatrix.elements[5] : 1;
    for (const p of this.pools.values()) {
      const B = p.ball, U = p.shape.upto, lv = p.shape.levels, of: number[] = [];
      for (let i = 0; i < p.n; i++) {
        const x = B[i * 4], y = B[i * 4 + 1], z = B[i * 4 + 2], r = B[i * 4 + 3], d = Math.max(0, Math.hypot(x - eye.x, y - eye.y, z - eye.z) - r) * lens; of[i] = -1;
        if (r < SPECK * d) continue; _b.min.set(x - r, y - r, z - r); _b.max.set(x + r, y + r, z + r); if (!inView(_f, _b) || hides?.(_b)) continue;
        // (a thing the island draws larger or smaller than it was made changes its level as much further off or nearer)
        const e = d * p.shape.ball.radius / Math.max(r, 1e-4); of[i] = Math.min(lv.length - 1, e < U[0] ? 0 : e < U[1] ? 1 : 2);
      }
      lv.forEach((ms, l) => this.pack(p, ms, (i) => of[i] === l));
    }
  }

  /* ---------- for a hand ---------- */
  /** The drawn model of what this geometry stands for (or of a model by name and state): one object, its middle and turn as
   *  the old shape's, the near level; null while it is not in. For whoever draws it in a hand: robots/acting. */
  model(of: THREE.BufferGeometry | Fit): THREE.Object3D | null {
    const fits = (of as THREE.BufferGeometry).isBufferGeometry ? this.fitsOf(of as THREE.BufferGeometry) : [of as Fit]; if (!this.ready(fits)) return null;
    return quietly(() => { const g = new THREE.Group(); for (const f of fits!) { const s = shapeOf(f.id, f.state)!, h = new THREE.Group(); if (f.m) f.m.decompose(h.position, h.quaternion, h.scale); for (const q of s.levels[0]) { const m = new THREE.Mesh(q.geo, q.mat); m.raycast = () => {}; h.add(m); } g.add(h); } return g; });
  }
  /** What the last camera was given (LAB): things, draws, triangles; draws and triangles of the shadows. */
  stats() {
    const t = { things: 0, draws: 0, tris: 0, shadowDraws: 0, shadowTris: 0, by: {} as Record<string, number[]> }, tri = (m: THREE.InstancedMesh) => (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 * m.count;
    for (const p of this.pools.values()) {
      t.things += p.n; const n = p.shape.levels.map(() => 0); p.levels.forEach((ms, l) => { n[l] = ms[0]?.count ?? 0; for (const m of ms) if (m.visible) { t.draws++; t.tris += tri(m); } });
      for (const m of [...p.casts.still, ...p.casts.moves]) if (m.visible) { t.shadowDraws++; t.shadowTris += tri(m); } if (p.n) t.by[p.shape.name] = [p.n, ...n];
    }
    return t;
  }
}
void _m; void _q;
