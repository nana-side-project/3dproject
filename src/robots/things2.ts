// Look 2 (render/look.ts): which made model stands for which of the residents' things now — the beach's finds, tools, food,
// fibre, daily things. The drawing is render/models2.ts's (docs/look-models.md); what is added here is for things that
// change what they are as they go (what is held, what flies, what is on the bench, a pot that is dry and then fired) or that
// are drawn as several models, or stand a little higher or lower than today's.
// Today's meshes stay, moved, counted, shown and hidden by the same lines as ever, and are what the island reads: they are
// only not drawn, and only while every model for them is in. Once a frame (update, from main.ts) each is asked what it is,
// and the models that say so are shown where it is: each hangs from a small empty object of its own under today's.
// The look only: nothing here is read by the island. Three.js's ids come from a stream of their own (quietly).
import * as THREE from 'three';
import { quietly } from '../render/model-file';
import { look2Gone } from '../render/light2';
import { gripsOfThing, HELD, type Grips } from './things2-grips';
import { standOf } from '../ocean/plant-cull';
import { bank, many, swap, type Many, type ManyOpts, type Swap } from '../render/models2';

/** A model in the place of a mesh: which, in which state, and how it sits in the mesh's own axes (none: as the mesh does).
 *  up: lifted so much in the world (m), where today's things hang over what they lie on. */
export interface Fit { id: string; state: string; m?: THREE.Matrix4; up?: number; /** under the sea, or at times */ water?: true }
export type Fits = readonly Fit[];
/** What a thing is drawn as now; null: as it is today; []: not at all. */
export type Ask = () => Fits | null;
interface Peg { peg: THREE.Object3D; swap: Swap; up: number }
interface Worn { o: THREE.Object3D; ask: Ask; hides: THREE.Object3D[]; pegs: Map<string, Peg>; hid: boolean }

const ids = new WeakMap<THREE.Matrix4, number>(); let idN = 0;
const keyOf = (f: Fit) => { let k = 0; if (f.m) { k = ids.get(f.m) ?? 0; if (!k) ids.set(f.m, k = ++idN); } return `${f.id}/${f.state}/${k}/${f.up ?? 0}/${f.water ? 'sea' : ''}`; };
const _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _u = new THREE.Vector3();

export class Things2 {
  private crowds: [THREE.InstancedMesh, ManyOpts][] = []; private moved: [string, THREE.InstancedMesh][] = []; private worn = new Set<Worn>(); private sharing = new Map<THREE.Object3D, [Many, THREE.InstancedMesh][]>(); private ofGeo = new WeakMap<THREE.BufferGeometry, Fits>(); private was = new WeakMap<THREE.Object3D, number>();
  /** What else is to be seen to once a frame. */
  ticks: (() => void)[] = [];
  /** LAB: switched off, today's shapes are drawn (of what is asked for once a frame). */
  on = true;
  /** root: the sea's own group; what is no longer under it is forgotten. */
  constructor(readonly root: THREE.Object3D) {}

  /** This geometry, whatever mesh has it, is this model. */
  shape(geo: THREE.BufferGeometry, fits: Fits | Fit) { this.ofGeo.set(geo, Array.isArray(fits) ? fits : [fits as Fit]); }
  fitsOf(geo: THREE.BufferGeometry | undefined): Fits | null { return (geo && this.ofGeo.get(geo)) ?? null; }
  /** This object is drawn as `ask` says. hides: what is not drawn then (none given: itself). */
  wear(o: THREE.Object3D, ask: Fits | Ask, hides: THREE.Object3D[] = [o]) {
    const w: Worn = { o, ask: typeof ask === 'function' ? ask : () => ask, hides, pegs: new Map(), hid: false }; this.worn.add(w);
    // (as it is now, at once: a thing made anew at a change is not seen in its old shape for a frame)
    this.see(w);
  }
  /** As the geometry it has at the moment (what is held, in flight, on the bench). */
  wearShape(o: THREE.Mesh) { this.wear(o, () => this.fitsOf(o.geometry)); }
  /** Each instance of an instanced mesh as a model; hides: other meshes that are part of the same drawing. */
  wearEach(mesh: THREE.InstancedMesh, o: ManyOpts, hides: THREE.Object3D[] = []) { this.crowds.push([mesh, o]); this.start(mesh, o, hides); }
  // (its file at once, its drawing with the first of them: begun with none it would count as ready, and be made ready only as
  // it is first seen)
  private start(mesh: THREE.InstancedMesh, o: ManyOpts, hides: THREE.Object3D[]) {
    bank(o.id, () => {}); const go = () => { if (!mesh.count) return; const k = this.ticks.indexOf(go); if (k >= 0) this.ticks.splice(k, 1); this.crowd(many(mesh, o), mesh, hides); };
    this.ticks.push(go); go();
  }
  // (today's shape is put away while every crowd that stands for some of it is there: the sail lying and the sail stood up are two)
  private crowd(m: Many, own: THREE.InstancedMesh, hides: THREE.Object3D[]) {
    if (!hides.length) return; const of = hides[0]; let l = this.sharing.get(of); if (l) { l.push([m, own]); return; }
    const mine = l = [[m, own]] as [Many, THREE.InstancedMesh][]; this.sharing.set(of, mine);
    const see = () => { const all = mine.every(([c, o]) => c.shown || !o.count); for (const h of hides) if (all) this.hush(h); else this.back(h); }; this.ticks.push(see); see();
  }
  /** The same, each instance put where `put` says from where it is in today's mesh (null: not one of these). */
  wearMoved(mesh: THREE.InstancedMesh, o: ManyOpts, put: (m: THREE.Matrix4, i: number) => THREE.Matrix4 | null, hides: THREE.Object3D[] = []) {
    // (places of its own, in a mesh nobody draws, filled again whenever today's has changed)
    const own = quietly(() => { const m = new THREE.InstancedMesh(mesh.geometry, mesh.material, mesh.instanceMatrix.count); m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.layers.mask = 0; look2Gone.add(m); return m; }), M = new THREE.Matrix4(); let ver = -1, n0 = -1;
    const fill = () => { own.visible = mesh.visible; if (mesh.instanceMatrix.version === ver && mesh.count === n0) return; ver = mesh.instanceMatrix.version; n0 = mesh.count; let n = 0; for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, M); const q = put(M, i); if (q) own.setMatrixAt(n++, q); } own.count = n; own.instanceMatrix.needsUpdate = true; };
    fill(); mesh.parent!.add(own); this.ticks.push(fill); this.crowds.push([own, o]); this.moved.push([o.id, mesh]); this.start(own, o, [mesh, ...hides]);
  }

  // (as render/models2.ts puts today's shape away: on no layer, and passed over by the shadows and the soft shade)
  private hush(m: THREE.Object3D) { if (look2Gone.has(m)) return; this.was.set(m, m.layers.mask); m.layers.mask = 0; look2Gone.add(m); }
  private back(m: THREE.Object3D) { const k = this.was.get(m); if (k === undefined) return; m.layers.mask = k; look2Gone.delete(m); this.was.delete(m); }
  /** Another drawing has it (robots/acting: the old bodies; the hut's and the house's pieces): left alone. */
  private taken(m: THREE.Object3D) { return !!m.userData.record || (look2Gone.has(m) && !this.was.has(m)); }
  private attached(o: THREE.Object3D) { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === this.root) return true; return false; }

  private see(w: Worn) {
    const theirs = w.hides.length > 0 && w.hides.every((h) => this.taken(h)), fits = !this.on || theirs ? null : w.ask(), now = new Set<string>(); let all = !!fits;
    if (fits) for (const f of fits) {
      const k = keyOf(f); now.add(k); let p = w.pegs.get(k);
      if (!p) { const peg = quietly(() => new THREE.Object3D()); peg.name = 'model'; peg.visible = false; w.o.add(peg); p = { peg, swap: swap(peg, { id: f.id, state: f.state, at: f.m, water: f.water, hide: [] }), up: f.up ?? 0 }; w.pegs.set(k, p); }
      if (!p.swap.shown) all = false;
    }
    if (fits && !all && w.hid) return;   // (the new one is still on its way: the one before stays till then)
    for (const [k, p] of w.pegs) { p.peg.visible = all && now.has(k); if (p.up && p.peg.visible) this.lift(w.o, p); }
    if (all !== w.hid || all) for (const h of w.hides) if (all) { if (!this.taken(h)) this.hush(h); } else this.back(h);
    w.hid = all;
  }
  // (so much up in the world, in the turned and sized axes of what it hangs from; only turns and one size are above these)
  private lift(o: THREE.Object3D, p: Peg) { o.updateWorldMatrix(true, false); o.matrixWorld.decompose(_p, _q, _s); p.peg.position.copy(_u.set(0, p.up, 0).applyQuaternion(_q.invert()).divide(_s)); }
  /** Once a frame, after the island has moved everything. */
  update() {
    for (let i = 0; i < this.ticks.length;) { const f = this.ticks[i]; f(); if (this.ticks[i] === f) i++; }
    for (const w of this.worn) { if (w.o.parent && this.attached(w.o)) this.see(w); else if (!w.o.parent) { for (const p of w.pegs.values()) p.swap.drop(); this.worn.delete(w); } }
  }

  /** The model of what this geometry stands for (or of one by name and state), to be put in a hand: an empty object to hang
   *  there, with today's middle and turn, in which the model is drawn wherever it goes; null: none is known for it. */
  model(of: THREE.BufferGeometry | Fit): THREE.Object3D | null {
    const fits = (of as THREE.BufferGeometry).isBufferGeometry ? this.fitsOf(of as THREE.BufferGeometry) : [of as Fit]; if (!fits) return null;
    return quietly(() => { const g = new THREE.Group(); for (const f of fits) { const peg = new THREE.Object3D(); g.add(peg); swap(peg, { id: f.id, state: f.state, at: f.m, water: f.water, hide: [] }); } return g; });
  }
  /** What a resident carries (residents.ts holding; HELD in things2-grips.ts has the names; the finds: 'drift/bone'), for a
   *  hand: the drawn model to hang there, the same as lies about and stands in the store, and where to take hold of it. When
   *  `shown()` says no its file is not in yet: keep today's shape till then. `drop()` when it is not wanted any more. */
  thing(kind: string): { o: THREE.Object3D; grips: Grips | null; shown(): boolean; drop(): void } | null {
    const f = HELD[kind]; if (!f) return null;
    const o = quietly(() => new THREE.Object3D()), s = swap(o, { id: f.id, state: f.state, hide: [] }); return { o, grips: gripsOfThing(f), shown: () => s.shown, drop: () => { s.drop(); o.removeFromParent(); } };
  }
  /** LAB: what is shown on the island and still waits for its model. */
  pending() { const out = new Set<string>(); for (const w of this.worn) if (this.attached(w.o) && !w.hid) for (const k of w.pegs.keys()) out.add(k.split('/').slice(0, 2).join('/')); for (const [m, o] of this.crowds) if (m.count && !look2Gone.has(m)) out.add(o.id); for (const [m, h] of this.moved) if (h.count && !look2Gone.has(h)) out.add(m); return [...out]; }
  /** LAB: where each thing drawn as a model is: its name, and x, y, z, today's size about it. */
  places() {
    const out: Record<string, number[][]> = {}, seen = (o: THREE.Object3D | null): boolean => !o || (o.visible && seen(o.parent));
    for (const w of this.worn) for (const [k, p] of w.pegs) if (p.peg.visible && seen(p.peg)) { p.peg.updateWorldMatrix(true, false); p.peg.matrixWorld.decompose(_p, _q, _s); const n = k.split('/').slice(0, 2).join('/'); (out[n] ??= []).push([_p.x, _p.y, _p.z, _s.x]); }
    const M = new THREE.Matrix4(); for (const [m, o] of this.crowds) { const st = standOf(m), n = st?.n ?? m.count; for (let i = 0; i < n; i++) { M.fromArray(st?.mat ?? m.instanceMatrix.array, i * 16).premultiply(m.matrixWorld).decompose(_p, _q, _s); (out[`${o.id}/${typeof o.state === 'function' ? o.state(i, _p.x, _p.z) : o.state}`] ??= []).push([_p.x, _p.y, _p.z, _s.x]); } }
    return out;
  }
}
/** Has the file of this model come in? */
const seenIn = new Map<string, { yes: boolean }>();
export const isIn = (id: string) => { let s = seenIn.get(id); if (!s) { const t: { yes: boolean } = s = { yes: false }; seenIn.set(id, t); bank(id, () => { t.yes = true; }); } return s.yes; };
