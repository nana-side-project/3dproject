// The made models (public/models/*.glb) on the residents' island, look 2: the one way in. How to use it: docs/look-models.md.
//  - swap(old, ...)   one thing or a group of today's, drawn as a model wherever it goes; many of one kind share their draws.
//  - many(old, ...)   an InstancedMesh of today's (the plants, the rocks, a pile), each of its instances as a model.
//  - bank(id, f)      the pieces themselves, for meshes and shaders of your own (shoals, corals).
// What is kept to, whoever uses it:
//  - Today's shape stays where it is, as numbers: rays, sizes, trunks and whoever reads it find what they always found. It
//    is only not drawn (on no layer, and in light2.ts look2Gone). Until a file is here and its shaders are ready — or if it
//    never comes — today's shape is drawn as ever.
//  - Loading and building take nothing from the world's Math.random (model-file.ts, quietly), and nothing here is read by
//    the world. Headless, with look 1, or with ?models=0, every call does nothing.
//  - Each shared picture is kept once, though every file names it: they go by the name the kit gave them.
//  - Near, mid and far go by the viewer's place and lens, each instance by itself, blended over a stretch (models2-mat.ts).
//    What a camera draws is picked just before it draws (view, from main.ts). The shadows are drawn from lists of all there
//    is, whichever a camera sees: the plants' by land-shadow.ts as before, the things' from here — those that have stood
//    still a while apart from those that move, so the shadows kept from frame to frame are only drawn anew when need be.
import * as THREE from 'three';
import { U } from './common';
import { LOOK2 } from './look';
import { look2Before, look2Gone, look2Movers, look2Others, look2Plants } from './light2';
import { fetchAhead, loadModelFile, quietly } from './model-file';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { castStuff, M2ZOOM, stuffMat, type Stuff, type Use } from './models2-mat';
import { frustumOf, inView, LENS, lensZoom, standAs, standFor } from '../ocean/plant-cull';
export type { Use } from './models2-mat';

export type Lod = 'near' | 'mid' | 'far';
/** One mesh of a model: a shape and what it is made of. at: where its part hangs, if it is one that moves by itself. */
export interface Piece { geo: THREE.BufferGeometry; stuff: Stuff; part?: string; at?: THREE.Matrix4 }
export interface State { near: Piece[]; mid: Piece[]; far: Piece[]; shadow: Piece[] }
export interface Model { id: string; states: Record<string, State>; upto: { near: number; mid: number }; sway: boolean; anchors: Record<string, { at: number[]; turn: number[] }> }

const asked = typeof location === 'undefined' ? '' : /[?&]models=([^&#]*)/.exec(location.search)?.[1] ?? '';
/** Whether models are drawn at all; ?models=0: none (LAB: today's shapes in look 2's light), ?models=iwa,adan: only those. */
export const MODELS2 = LOOK2 && typeof document !== 'undefined' && asked !== '0';
const only = asked && asked !== '0' && asked !== '1' ? new Set(asked.split(',')) : null;

/* ---------- the files ---------- */
/** own: read by code of its own (the residents' bodies, robots/acting/bodies.ts), never by the bank. */
interface Entry { file: string; bytes: number; own?: true; upto: { near: number; mid: number }; anchors: Model['anchors']; sway: boolean }
type Slot = { model: Model | null; failed: boolean; wait: ((m: Model) => void)[]; lost?: (() => void)[] };   // (lost: told once it is certain that it will not come)
const lost = (s: Slot) => { s.failed = true; s.wait.length = 0; for (const f of s.lost?.splice(0) ?? []) f(); };
const slots = new Map<string, Slot>(), pictures = new Map<string, THREE.Texture>(), queue: string[] = [];
let list: Promise<Record<string, Entry>> | null = null, renderer: THREE.WebGLRenderer | null = null, camera: THREE.Camera | null = null, tiers: () => boolean = () => false, busy = 0;
const base = () => import.meta.env?.BASE_URL ?? './';
const later = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** main.ts: the renderer the models' shaders and pictures are made ready with, and whether the tier may still change by itself. */
export function models2Start(r: THREE.WebGLRenderer, cam: THREE.Camera, mayChange: () => boolean) { if (!MODELS2) return; renderer = r; camera = cam; tiers = mayChange; next(); }
function slot(id: string, soon = false): Slot {
  let s = slots.get(id);
  if (!s) { slots.set(id, s = { model: null, failed: false, wait: [] }); if (MODELS2 && (!only || only.has(id))) { if (soon) queue.unshift(id); else queue.push(id); next(); } }
  else if (soon) { const i = queue.indexOf(id); if (i > 0) queue.unshift(...queue.splice(i, 1)); }
  return s;
}
/** f with the model once it is here (at once if it is). Never called if models are off, or the file will not come. Make
 *  things of three's in it by quietly() only. soon: it is wanted on the screen now, so before what is still waiting. */
export function bank(id: string, f: (m: Model) => void, soon = false) { const s = slot(id, soon); if (s.model) f(s.model); else if (MODELS2 && !s.failed) s.wait.push(f); }
/** A model made here out of the stuff of another (one that depends on what the island has built so far: robots/drywall2.ts),
 *  under a name of its own, once that other is in. make: inside quietly. */
export function derive(id: string, from: string, make: (m: Model) => Model) {
  if (!MODELS2 || slots.has(id)) return; const s: Slot = { model: null, failed: false, wait: [] }; slots.set(id, s);
  bank(from, (m) => { try { s.model = quietly(() => make(m)); } catch (x) { console.error('model', id, x); lost(s); return; } for (const f of s.wait.splice(0)) try { f(s.model); } catch (x) { console.error('model', id, x); } });
}
/** What the manifest says of a file, and its address: one for whoever asks, with its size in it, so that a file made anew is not taken from an old cache. */
async function entryOf(id: string): Promise<Entry | undefined> {
  list ??= fetch(`${base()}models/manifest.json`).then((r) => { if (!r.ok) throw Error('manifest: ' + r.status); return r.json(); });
  return (await list.catch((x) => { list = null; throw x; }))[id];
}
const addressOf = (id: string, e?: Entry) => (e ? `${base()}${e.file}?${e.bytes}` : `${base()}models/${id}.glb`);
/** Asked for up to four times, 2, 6 and 18 seconds apart: a line that drops for a moment costs nobody their model. */
async function patiently<T>(f: () => Promise<T>): Promise<T> { for (let t = 0; ; t++) try { return await f(); } catch (x) { if (t > 2) throw x; await later(2000 * 3 ** t); } }
/** A file of public/models for code that reads it itself (robots/acting/bodies.ts): the bank's address, and as patiently. */
export const modelFile = (id: string): Promise<GLTF> => patiently(async () => loadModelFile(addressOf(id, await entryOf(id))));
/** The same, fetched only and nothing built: when it is here modelFile takes it at once. Fails when it will not come. */
export const modelHere = (id: string): Promise<void> => patiently(async () => fetchAhead(addressOf(id, await entryOf(id))));
/** These before the scenery: fetched at once, nothing built yet (their own code does that, by modelFile), while the bank
 *  waits for them — for so long at most: a slow line does not keep the island in its old shapes. */
export function modelsFirst(ids: string[]) {
  if (!ids.length) return; held++;
  void Promise.race([Promise.allSettled(ids.map(async (id) => fetchAhead(addressOf(id, await entryOf(id))))), later(FIRST_MS)]).then(() => { held--; next(); });
}
let held = 0; const FIRST_MS = 20000;
function next() { while (renderer && !held && busy < 2 && queue.length) { busy++; void fetchOne(queue.shift()!).finally(() => { busy--; next(); }); } }
async function fetchOne(id: string) {
  const s = slots.get(id)!;
  try {
    const m = await patiently(async () => { const e = await entryOf(id); if (!e || e.own) return null; const g = await loadModelFile(addressOf(id, e)); return quietly(() => read(id, e, g.scene)); });
    if (!m) { console.warn('no model called', id); lost(s); return; } s.model = m;
    for (const f of s.wait.splice(0)) try { f(m); } catch (x) { console.error('model', id, x); }
  } catch (x) { console.warn('model not loaded; as it was:', id, x); lost(s); }
}
const share = (t: THREE.Texture | null | undefined): THREE.Texture | null => {
  if (!t) return null; const had = pictures.get(t.name); if (had) { if (had !== t) t.dispose(); return had; }
  t.anisotropy = 4; pictures.set(t.name, t); return t;
};
const fill = (g: THREE.BufferGeometry, name: string, v: number[]) => { if (g.getAttribute(name)) return; const n = g.getAttribute('position').count, a = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = v[i % 4]; g.setAttribute(name, new THREE.BufferAttribute(a, 4, true)); };
/** Whether the shapes hold leaves whose outline the shader cuts (leaf-edge.ts): their picture's coordinates run past 1. */
const cutLeaves = (g: THREE.BufferGeometry) => { const u = g.getAttribute('uv'); if (!u || !g.getAttribute('_sway')) return false; for (let i = 0; i < u.count; i++) if (u.getY(i) < -0.005 && u.getY(i) > -10) return true; return false; };
const stuffs = new WeakMap<THREE.Material, Map<string, Stuff>>();
function stuffOf(m: THREE.MeshStandardMaterial, g: THREE.BufferGeometry): Stuff {
  const has = (k: string) => !!g.getAttribute(k), key = [has('_nb'), has('_sway'), has('_pbr'), has('uv'), cutLeaves(g), m.side].join(); let by = stuffs.get(m); if (!by) stuffs.set(m, by = new Map()); let s = by.get(key); if (s) return s;
  const x = m.userData as { spec?: number; trans?: number; tri?: number }, uv = has('uv') || !!x.tri;
  s = { name: m.name, map: uv ? share(m.map) : null, nrm: uv ? share(m.normalMap) : null, rmap: uv ? share(m.roughnessMap) : null, emap: uv ? share(m.emissiveMap) : null, ns: m.normalScale?.x ?? 1, rough: m.roughness ?? 1, spec: x.spec ?? 1, trans: x.trans ?? 0, tri: x.tri ?? 0, both: m.side === THREE.DoubleSide, cut: m.alphaTest || 0, nb: has('_nb'), sway: has('_sway'), pbr: has('_pbr'), edge: !!x.trans && cutLeaves(g) };
  by.set(key, s); return s;
}
function read(id: string, e: Entry, scene: THREE.Object3D): Model {
  const m: Model = { id, states: {}, upto: { near: e.upto?.near ?? 8, mid: e.upto?.mid ?? 30 }, sway: !!e.sway, anchors: e.anchors ?? {} }; scene.updateMatrixWorld(true);
  const walk = (o: THREE.Object3D, state: string, lod: string) => {
    state = o.userData.state ?? state; lod = o.userData.lod ?? lod;
    const q = o as THREE.Mesh;
    if (q.isMesh && state && lod) {
      const s = (m.states[state] ??= { near: [], mid: [], far: [], shadow: [] }), g = q.geometry, k = q.userData.colorScale ?? g.userData.colorScale ?? 1;
      if (lod !== 'shadow') {
        // (the colours are kept with a scale of their own a mesh; put into them here, at a quarter, so that a material need not know it)
        const c = g.getAttribute('color') as THREE.BufferAttribute | undefined;
        if (c && c.array instanceof Uint16Array && c.normalized) { const a = c.array; for (let i = 0; i < a.length; i++) if (i % c.itemSize < 3) a[i] = Math.min(65535, Math.round(a[i] * k / 4)); }
        else { const n = g.getAttribute('position').count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) a[i * 4 + j] = j > 2 ? 1 : (c ? c.getComponent(i, Math.min(j, c.itemSize - 1)) : 1) * k / 4; g.setAttribute('color', new THREE.BufferAttribute(a, 4)); }
        fill(g, '_ao', [128, 255, 128, 255]);
      }
      if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
      const eye = q.matrixWorld.elements.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-6);
      s[lod as Lod | 'shadow'].push({ geo: g, stuff: stuffOf(q.material as THREE.MeshStandardMaterial, g), ...(q.userData.part ? { part: q.userData.part } : {}), ...(eye ? {} : { at: q.matrixWorld.clone() }) });
    }
    for (const c of o.children) walk(c, state, lod);
  };
  walk(scene, '', ''); return m;
}

/* ---------- ready before it is seen ---------- */
const warm = new WeakMap<THREE.Material, Promise<void>>(), warmed = new WeakSet<THREE.Material>(), kept: THREE.Object3D[] = [], sent = new WeakSet<THREE.Texture>();
let line: Promise<unknown> = Promise.resolve();
/** Shaders compiled off the page's thread and pictures sent up one a frame, so that nothing is held up when they first show. */
function ready(ps: { geo: THREE.BufferGeometry; mat: THREE.Material }[]): Promise<void> {
  const fresh = ps.filter((p, i) => !warm.has(p.mat) && ps.findIndex((q) => q.mat === p.mat) === i);
  if (fresh.length) {
    const job = line.then(async () => {
      const seen = new Map<THREE.Material, THREE.Object3D>(), tmp = quietly(() => { const s = new THREE.Scene(); for (const p of fresh) { const o = new THREE.InstancedMesh(p.geo, p.mat, 1); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); s.add(o); seen.set(p.mat, o); } return s; });
      try { if (renderer!.extensions.has('KHR_parallel_shader_compile')) await renderer!.compileAsync(tmp, camera!); } catch { /* it will compile when first drawn */ }
      for (const p of fresh) for (const u of Object.values((p.mat as THREE.ShaderMaterial).uniforms)) { const t = u.value as THREE.Texture; if (t?.isTexture && pictures.get(t.name) === t && !sent.has(t)) { sent.add(t); renderer!.initTexture(t); await later(16); } }
      if (tiers()) void (async () => { const more = look2Others(seen); if (!more.length) return; const s = quietly(() => new THREE.Scene()); for (const o of more) s.add(o); kept.push(s); try { await renderer!.compileAsync(s, camera!); } catch { /* when first drawn */ } })();
    });
    line = job.catch(() => {}); for (const p of fresh) { const done = () => { warmed.add(p.mat); }; warm.set(p.mat, job.then(done, done)); }
  }
  return Promise.all(ps.map((p) => warm.get(p.mat))).then(() => {});
}

/** f as soon as they are ready: at once if they are (a thing drawn anew shows no frame of today's shape in between). */
const whenReady = (ps: { geo: THREE.BufferGeometry; mat: THREE.Material }[], f: () => void) => { if (ps.every((p) => warmed.has(p.mat))) f(); else void ready(ps).then(f); };

/* ---------- instances ---------- */
let root: THREE.Group | null = null;
/** The island's group: what is drawn here hangs under it (ocean/shore.ts). */
export function models2Root(group: THREE.Group) { if (!MODELS2) return; quietly(() => { root ??= new THREE.Group(); root.name = 'models2'; root.matrixAutoUpdate = false; group.add(root); }); }

/** A list of places drawn by one or more meshes; sent to the GPU only when it is not what it was. */
class List {
  meshes: THREE.InstancedMesh[] = []; n = 0; private cap = 0; private dirty = false; private was = -1;
  mat!: THREE.InstancedBufferAttribute; col: THREE.InstancedBufferAttribute | null = null; ver = 0;
  constructor(private coloured: boolean, cap = 8) { this.grow(cap); }
  private grow(cap: number) {
    const old = this.mat?.array as Float32Array | undefined, oc = this.col?.array as Float32Array | undefined; this.cap = cap;
    this.mat = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16); this.mat.setUsage(THREE.DynamicDrawUsage); if (old) (this.mat.array as Float32Array).set(old);
    if (this.coloured) { this.col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); this.col.setUsage(THREE.DynamicDrawUsage); if (oc) (this.col.array as Float32Array).set(oc); }
    for (const m of this.meshes) { m.dispose(); this.wear(m); } this.dirty = true;
  }
  private wear(m: THREE.InstancedMesh) { m.instanceMatrix = this.mat; if (this.col) m.instanceColor = this.col; }
  add(geo: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D, name: string) {
    const m = quietly(() => new THREE.InstancedMesh(geo, mat, 1)); this.wear(m); m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.raycast = () => {};
    this.meshes.push(m); to.add(m); return m;
  }
  begin() { this.n = 0; }
  put(M: ArrayLike<number>, o: number, r = 0, g = 0, b = 0) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    const A = this.mat.array as Float32Array, p = this.n * 16; for (let k = 0; k < 16; k++) if (A[p + k] !== M[o + k]) { const v = Math.fround(M[o + k]); if (A[p + k] !== v) { A[p + k] = v; this.dirty = true; } }
    if (this.col) { const C = this.col.array as Float32Array, q = this.n * 3; r = Math.fround(r); g = Math.fround(g); b = Math.fround(b); if (C[q] !== r || C[q + 1] !== g || C[q + 2] !== b) { C[q] = r; C[q + 1] = g; C[q + 2] = b; this.dirty = true; } }
    this.n++;
  }
  end() {
    if (!this.dirty && this.n === this.was) return; const n = this.was = this.n; this.dirty = false; this.ver++;
    for (const m of this.meshes) { m.count = n; m.visible = n > 0; }
    for (const [a, k] of [[this.mat, 16], [this.col, 3]] as [THREE.InstancedBufferAttribute | null, number][]) if (a && n) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; }
  }
  free() { for (const m of this.meshes) { m.removeFromParent(); m.dispose(); } this.meshes = []; }
}
export interface Reach { /** Metres to which near and mid are used (default: the model's own), and past which nothing is drawn (default: never). */ near?: number; mid?: number; end?: number }
const SLACK = 0.06, FADE_MS = 450;
export const levelOf = (d: number, now: number, at: (d: number) => number) => { const o = (l: number) => (l < 0 ? 99 : l); return now > -2 && o(now) >= o(at(d * (1 - SLACK))) && o(now) <= o(at(d * (1 + SLACK))) ? now : at(d); };
/** Which level each of some things is drawn at by one camera, and since when: a change is a short cross-fade, screened pixel
 *  by pixel, so that nothing jumps and a view at rest is never screened. A thing that was out of its sight, or a camera
 *  that has leapt, takes the right level at once. */
export class Levels {
  lv: Int8Array; was: Int8Array; t0: Float64Array; seen: Float64Array;   // (seen: when last. Not whether the last time: the waterline view draws twice a frame, each half its own)
  busy = false;
  constructor(n: number) { this.lv = new Int8Array(n).fill(-2); this.was = new Int8Array(n).fill(-1); this.t0 = new Float64Array(n).fill(-1e9); this.seen = new Float64Array(n).fill(-1e9); }
  step(i: number, d: Pick<Draw, 'level'>, dist: number, v: Eye) {
    if (v.cut || v.t - this.seen[i] > 250) { this.lv[i] = d.level(dist, this.lv[i]); this.t0[i] = -1e9; }
    else if (v.t - this.t0[i] >= FADE_MS) { const l = d.level(dist, this.lv[i]); if (l !== this.lv[i]) { this.was[i] = this.lv[i]; this.lv[i] = l; this.t0[i] = v.t; } }
    this.seen[i] = v.t; if (v.t - this.t0[i] < FADE_MS) this.busy = true; return this.lv[i];
  }
  how(i: number, v: Eye) { return Math.max(1e-3, Math.min(1, (v.t - this.t0[i]) / FADE_MS)); }
}
export interface Eye { t: number; at: THREE.Vector3; zoom: number; cut: boolean }
const eyes = new WeakMap<THREE.Camera, Eye>();
/** One state of a model, in one use, at all its levels. A plant's leaves are in lists apart (crown): a tree close by, whose trunk
 *  is in the picture and whose crown is all above it, has none of its leaves drawn, and they are nine tenths of it. */
class Draw {
  lists: List[] = []; crown: (List | null)[] = []; cc = new THREE.Vector3(); cr = 0; from: number[] = []; to: number[] = []; ps: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = []; live = false; shade: { geo: THREE.BufferGeometry; mat: THREE.ShaderMaterial }[]; r = 0; c = new THREE.Vector3(); box: THREE.Box3;
  constructor(public model: Model, state: string, use: Use, reach: Reach, label: string) {
    const s = model.states[state] ?? (() => { throw Error(`${model.id} has no state ${state}: ${Object.keys(model.states)}`); })();
    const at = [0, reach.near ?? model.upto.near, reach.mid ?? model.upto.mid], box = this.box = new THREE.Box3(), cb = new THREE.Box3(), leafy = (p: { stuff: Stuff }) => p.stuff.trans > 0, apart = (ps: { stuff: Stuff }[]) => !!use.plant && model.sway && ps.some(leafy) && !ps.every(leafy);
    (['near', 'mid', 'far'] as Lod[]).forEach((l, i) => {
      if (!s[l].length) return; const q = new List(true), cw = apart(s[l]) ? new List(true) : null; if (this.from.length) this.to[this.to.length - 1] = at[i];
      for (const p of s[l]) { const mat = stuffMat(p.stuff, use), geo = placed(p); (cw && leafy(p) ? cw : q).add(geo, mat, root!, `${label} ${l}`).userData.decor = true; this.ps.push({ geo, mat }); const bb = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox!); box.union(bb); if (cw && leafy(p)) cb.union(bb); }
      this.lists.push(q); this.crown.push(cw); this.from.push(this.from.length ? at[i] : 0); this.to.push(reach.end ?? 0);
    });
    const off = model.sway && s.far.length && this.lists.length > 1 ? further(s.far) : null;
    if (off) {
      const q = new List(true), cw = apart(off) ? new List(true) : null, d = at[2] * OFF; this.to[this.to.length - 1] = d;
      for (const p of off) { const mat = stuffMat(p.stuff, use); (cw && leafy(p) ? cw : q).add(p.geo, mat, root!, `${label} off`).userData.decor = true; this.ps.push({ geo: p.geo, mat }); }
      this.lists.push(q); this.crown.push(cw); this.from.push(d); this.to.push(reach.end ?? 0);
    }
    if (!cb.isEmpty()) { cb.getCenter(this.cc); this.cr = cb.getSize(new THREE.Vector3()).length() / 2 + 0.05; }
    box.getCenter(this.c); this.r = box.getSize(new THREE.Vector3()).length() / 2 + (model.sway ? 0.05 : 0);
    this.shade = s.shadow.map((p) => ({ geo: placed(p), mat: castStuff(model.sway) }));
    void ready(this.ps).then(() => { this.live = true; });
  }
  begin() { for (const l of this.lists) l.begin(); for (const l of this.crown) l?.begin(); }
  end() { for (const l of this.lists) l.end(); for (const l of this.crown) l?.end(); }
  /** The level for a thing d metres off (through the lens); -1: past where it is drawn. */
  private at(d: number) { const n = this.lists.length - 1; if (this.to[n] && d > this.to[n]) return -1; let l = 0; while (l < n && d >= this.from[l + 1]) l++; return l; }
  /** The same with some slack: what it is drawn at now stays until it is a good way past the border. */
  level(d: number, now: number) { return levelOf(d, now, (q) => this.at(q)); }
  /** At its level; and for the moment it takes, going out at the one before (f: how much of that has passed). */
  put(l: number, was: number, f: number, M: ArrayLike<number>, o: number, ghost: number, leaves = true) {
    if (f >= 1) { if (l >= 0) this.into(l, M, o, ghost, 1, 0, leaves); return; }
    if (l >= 0) this.into(l, M, o, ghost, f, 0, leaves); if (was >= 0) this.into(was, M, o, ghost, 1, f, leaves);
  }
  private into(l: number, M: ArrayLike<number>, o: number, ghost: number, a: number, b: number, leaves: boolean) { this.lists[l].put(M, o, ghost, a, b); if (leaves) this.crown[l]?.put(M, o, ghost, a, b); }
  free() { for (const l of this.lists) l.free(); for (const l of this.crown) l?.free(); }
}
// (a crown's shadow does not tell its leaves one by one: every second leaf is left out and those that stay are as much
// larger. A leaf is a small piece joined to nothing else; stems and branches stay whole)
// (one: one in so many is left out)
function fewer(P: Float32Array, I: number[], widest = 0.4, one = 2) {
  const larger = one === 2 ? 1.38 : Math.sqrt(one / (one - 1));
  const n = P.length / 3, up = new Int32Array(n).map((_, i) => i), top = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const spot = new Map<string, number>(); for (let i = 0; i < n; i++) { const k = `${P[i * 3].toFixed(4)},${P[i * 3 + 1].toFixed(4)},${P[i * 3 + 2].toFixed(4)}`, o = spot.get(k); if (o === undefined) spot.set(k, i); else up[top(i)] = top(o); }
  for (let t = 0; t < I.length; t += 3) { const a = top(I[t]); up[top(I[t + 1])] = a; up[top(I[t + 2])] = top(a); }
  const by = new Map<number, number[]>(); for (let i = 0; i < n; i++) { const r = top(i); let l = by.get(r); if (!l) by.set(r, l = []); l.push(i); }
  const wide = (l: number[]) => { let w = 0; for (let j = 0; j < 3; j++) { let a = Infinity, b = -Infinity; for (const i of l) { a = Math.min(a, P[i * 3 + j]); b = Math.max(b, P[i * 3 + j]); } w = Math.max(w, b - a); } return w; };
  const small = [...by].filter(([, l]) => l.length <= 40 && wide(l) < widest); if (small.length < 60) return false;
  const gone = new Set<number>(); small.forEach(([r, l], q) => {
    if (q % one === 1) { gone.add(r); return; }
    for (let j = 0; j < 3; j++) { let m = 0; for (const i of l) m += P[i * 3 + j]; m /= l.length; for (const i of l) P[i * 3 + j] = m + (P[i * 3 + j] - m) * larger; }
  });
  let k = 0; for (let t = 0; t < I.length; t += 3) if (!gone.has(top(I[t]))) { I[k++] = I[t]; I[k++] = I[t + 1]; I[k++] = I[t + 2]; } I.length = k; return true;
}
// A big plant's far shape once more, for further off still (OFF times as far as the far one begins): of its leaves every
// second one, larger, by the same rule. Null: it is light enough, or has no leaves of the kind
const OFF = 1.8, farG = new WeakMap<Piece, THREE.BufferGeometry>();
function further(ps: Piece[]): { geo: THREE.BufferGeometry; stuff: Stuff }[] | null {
  if (ps.reduce((n, p) => n + (p.geo.index?.count ?? 0) / 3, 0) < 500) return null; let any = false;
  const out = ps.map((p) => {
    const g = placed(p); let q = farG.get(p);
    if (!q) {
      const a = g.getAttribute('position'), P = new Float32Array(a.count * 3), I = Array.from(g.index!.array); for (let i = 0; i < a.count; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = a.getComponent(i, j);
      q = !p.stuff.sway || !fewer(P, I, 1.2) ? g : quietly(() => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, k === 'position' ? new THREE.BufferAttribute(P, 3) : g.attributes[k]); n.setIndex(I); n.computeBoundingBox(); n.computeBoundingSphere(); return n; });
      farG.set(p, q);
    }
    any ||= q !== g; return { geo: q, stuff: p.stuff };
  });
  return any ? out : null;
}
// (close by, a plant's shadow shows its leaves: there it is thrown by the middle level, its pieces as one)
const leafG = new Map<string, THREE.BufferGeometry>();
function leafShade(m: Model, state: string): THREE.BufferGeometry | null {
  const key = m.id + '/' + state, had = leafG.get(key); if (had) return had; const ps = m.states[state].mid; if (!ps.length) return null;
  // (its wood from the far level: a trunk and boughs, which is what a shadow shows of it)
  const wood = m.states[state].far.filter((p) => !(p.stuff.trans > 0)), own = wood.length && ps.some((p) => p.stuff.trans > 0) ? [...ps.filter((p) => p.stuff.trans > 0), ...wood] : ps;
  const gs = own.map(placed), sway = gs.every((g) => g.getAttribute('_sway')), n = gs.reduce((k, g) => k + g.getAttribute('position').count, 0), P = new Float32Array(n * 3), W = new Uint8Array(n * 4), I: number[] = []; let at = 0;
  for (const g of gs) { const p = g.getAttribute('position'), w = g.getAttribute('_sway'); for (let i = 0; i < p.count; i++) for (let j = 0; j < 4; j++) { if (j < 3) P[(at + i) * 3 + j] = p.getComponent(i, j); if (sway && j < w.itemSize) W[(at + i) * 4 + j] = Math.round(w.getComponent(i, j) * 255); } for (const k of g.index!.array) I.push(at + k); at += p.count; }
  fewer(P, I); if (I.length > 3300) fewer(P, I, 0.6, 3);   // (a tree's: of what is left a third goes as well. Hundreds of them stand round the camera in the forest)
  const g = quietly(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (sway) g.setAttribute('_sway', new THREE.BufferAttribute(W, 4, true)); g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }); leafG.set(key, g); return g;
}
const placedG = new WeakMap<Piece, THREE.BufferGeometry>();
const placed = (p: Piece) => { if (!p.at) return p.geo; let g = placedG.get(p); if (!g) placedG.set(p, g = quietly(() => p.geo.clone().applyMatrix4(p.at!))); return g; };

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _f = new THREE.Frustum(), _s = new THREE.Sphere(), _m = new THREE.Matrix4(), _b = new THREE.Box3();
const eye = () => U.uCamPos.value as THREE.Vector3;
const hush = (m: THREE.Object3D, was: Map<THREE.Object3D, number>) => { if (!was.has(m)) { was.set(m, m.layers.mask); m.layers.mask = 0; look2Gone.add(m); } };
const back = (was: Map<THREE.Object3D, number>) => { for (const [m, k] of was) { m.layers.mask = m.userData.record ? 0 : k; look2Gone.delete(m); } was.clear(); };

/* ---------- one thing, wherever it goes ---------- */
export interface SwapOpts extends Use, Reach {
  id: string; state?: string;
  /** Where the model stands in the old thing's own axes (default: just as it does); its size there. */
  at?: THREE.Matrix4 | [number, number, number]; scale?: number;
  /** What of today's is not drawn once the model is here: the thing's own mesh, or it and all that hangs from it (default),
   *  or these; [] for none. */
  hide?: 'self' | 'all' | THREE.Object3D[];
  /** false: it throws no shadow. */ shadow?: boolean;
  /** Nothing stands there until the model does (a tree), unless its file will not come. */ wait?: boolean;
}
interface Pool { draw: Draw; still: List | null; moving: List | null; users: number }
const pools = new Map<string, Pool>(); let poolN = 0; const useIds = new WeakMap<object, number>();
export class Swap {
  /** @internal */ pool: Pool | null = null; /** @internal */ world = new Float32Array(16); /** @internal */ since = -1e9; private at: THREE.Matrix4 | null = null; private was = new Map<THREE.Object3D, number>(); private want = ''; /** @internal */ lod = new WeakMap<THREE.Camera, Levels>(); private off = false; private gone = false;
  /** Whether the model is what is drawn now. */ shown = false;
  constructor(readonly old: THREE.Object3D, private o: SwapOpts) {
    if (o.at || o.scale) { this.at = new THREE.Matrix4(); if (Array.isArray(o.at)) this.at.setPosition(...o.at); else if (o.at) this.at.copy(o.at); if (o.scale) this.at.scale(_v.setScalar(o.scale)); }
    this.state(o.state ?? '');
    if (MODELS2 && o.wait && !this.pool && (!only || only.has(o.id))) { const s = slot(o.id); if (!s.failed) { this.waits = true; (s.lost ??= []).push(() => { this.waits = false; if (!this.gone) this.show(); }); this.show(); } }
  }
  private waits = false;
  /** Another state of the model from now on (kept as it was until that is ready). */
  state(name: string, use?: Use) {
    if (use) this.o = { ...this.o, ...use };
    const w = this.want = name + '/' + (use ? ++poolN : 0) + (this.want ? '' : ' '); if (!MODELS2) return this;
    bank(this.o.id, (m) => { if (this.gone || this.want !== w || !root) return; const p = poolFor(m, name || Object.keys(m.states)[0], this.o); p.users++; whenReady(p.draw.ps, () => { if (this.gone || this.want !== w) { left(p); return; } if (this.pool) left(this.pool); this.pool = p; this.waits = false; this.show(); }); });
    return this;
  }
  /** Off: today's shape is drawn again, until it is on. */
  on(yes: boolean) { this.off = !yes; this.show(); return this; }
  private show() {
    this.shown = !!this.pool && !this.off; if (!this.shown && !this.waits) { back(this.was); return; }
    const h = this.o.hide ?? 'all'; if (Array.isArray(h)) for (const m of h) hush(m, this.was); else if (h === 'self') hush(this.old, this.was); else this.old.traverse((m) => { if ((m as THREE.Mesh).isMesh) hush(m, this.was); });
  }
  /** Meshes put under the old thing since: not drawn either (with hide: 'all'). */
  again() { if (this.shown) this.show(); }
  /** For good: today's again, and nothing kept of it here. */
  drop() { this.gone = true; if (this.pool) left(this.pool); this.pool = null; this.shown = false; back(this.was); }
  /** @internal Where it is now; false: not to be seen. moves: carried by what goes about. */
  place(): 0 | 1 | 2 {
    if (!this.shown) return 0; let top: THREE.Object3D | null = this.old, moves = false;
    for (let p: THREE.Object3D | null = this.old; p; p = p.parent) { if (!p.visible) return 0; if (look2Movers.has(p)) moves = true; top = p; }
    if (!(top as THREE.Scene).isScene) return 0;   // (taken out of the world)
    const E = this.at ? _m.multiplyMatrices(this.old.matrixWorld, this.at).elements : this.old.matrixWorld.elements, W = this.world; let same = true;
    for (let k = 0; k < 16; k++) { const v = Math.fround(E[k]); if (W[k] !== v) { if (Math.abs(W[k] - v) > 1e-4) same = false; W[k] = v; } }
    const now = U.uTime.value as number; if (!same || now < this.since) this.since = this.since < -1e8 ? -1e8 : now;   // (as first met: taken to have stood there)
    return moves || now - this.since < 2 ? 2 : 1;
  }
  /** @internal */ get casts() { return this.o.shadow !== false; }
}
function keyOf(m: Model, state: string, o: Use & Reach) {
  let un = 0; if (o.uniforms) { un = useIds.get(o.uniforms) ?? 0; if (!un) useIds.set(o.uniforms, un = ++poolN); }
  return [m.id, state, o.water, o.plant, o.tint?.getHexString(), o.motion, o.key, un, o.near, o.mid, o.end].join('|');
}
function poolFor(m: Model, state: string, o: SwapOpts): Pool {
  const key = keyOf(m, state, o); let p = pools.get(key);
  if (!p) pools.set(key, p = { draw: new Draw(m, state, o, o, `${m.id} ${state}`), still: null, moving: null, users: 0 }); return p;
}
const left = (p: Pool) => { if (--p.users > 0) return; for (const [k, q] of pools) if (q === p) pools.delete(k); p.draw.free(); p.still?.free(); p.moving?.free(); };
const swaps = new Set<WeakRef<Swap>>(), byOld = new WeakMap<THREE.Object3D, Swap[]>();
/** Draw a model in place of a thing of today's — a mesh or a group —, wherever it is put, turned, carried or hidden. */
export function swap(old: THREE.Object3D, o: SwapOpts): Swap {
  const s = new Swap(old, o); if (MODELS2) { let l = byOld.get(old); if (!l) byOld.set(old, l = []); l.push(s); swaps.add(new WeakRef(s)); } return s;   // (kept as long as the thing is)
}

/* ---------- many at once ---------- */
/** The house, for the plants drawn beside it: one whose crown would grow through wall and roof is drawn leaning away from it,
 *  its near side drawn in. Where it stands, and everything anyone knows of it, is as it was. (ocean/yard2.ts says where the house is.) */
const HOUSE = { x: 0, z: 0, r: 0, ver: 0 };
export function leanFrom(x: number, z: number, r: number) { if (HOUSE.x !== x || HOUSE.z !== z || HOUSE.r !== r) { HOUSE.x = x; HOUSE.z = z; HOUSE.r = r; HOUSE.ver++; } }
const _l = new THREE.Matrix4(), _l2 = new THREE.Matrix4();
function leaning(m: THREE.Matrix4, wide: number, high: number) {
  const e = m.elements, dx = e[12] - HOUSE.x, dz = e[14] - HOUSE.z, d = Math.hypot(dx, dz), s = Math.hypot(e[4], e[5], e[6]), w = wide * Math.hypot(e[0], e[1], e[2]), over = HOUSE.r + w - d; if (!HOUSE.r || over <= 0.1 || d < 0.3) return;
  // (drawn in along the way to the house, and sheared from it: its foot stays)
  const k = Math.max(0.62, 1 - over / w * 0.5), q = Math.min(0.75, Math.max(0, HOUSE.r + w * k - d) / (high * s * 0.6)), ux = dx / d, uz = dz / d, X = e[12], Y = e[13], Z = e[14];
  _l.set(1 + (k - 1) * ux * ux, q * ux, (k - 1) * ux * uz, 0, 0, 1, 0, 0, (k - 1) * ux * uz, q * uz, 1 + (k - 1) * uz * uz, 0, 0, 0, 0, 1);
  m.premultiply(_l2.makeTranslation(-X, -Y, -Z)).premultiply(_l).premultiply(_l2.makeTranslation(X, Y, Z));
}
export interface ManyOpts extends Use, Reach {
  id: string;
  /** It makes room for the house (leanFrom), if it stands so near that its boughs would go through the roof. */ lean?: boolean;
  /** Which state each is: one for all, or from where it stands (never from the world's dice). */
  state?: string | ((i: number, x: number, z: number) => string);
  /** How it stands on the old one's place: each old matrix times this. */ fit?: THREE.Matrix4;
  shadow?: boolean;
}
interface Part { draw: Draw; name: string; at: Int32Array; n: number; mat: Float32Array; ver: number; shade: List | null; holder: THREE.InstancedMesh | null; col: Float32Array; painted: number }
interface Chunk { x: number; z: number; box: THREE.Box3; is: number[] }
const crowds = new Set<Many>();
// (crowds of one model, state and use — the forest's trees and the beach's — fill the same draws)
const crowdDraws = new Map<string, { draw: Draw; users: number }>(), stale = new Set<Draw>();
const drawFor = (m: Model, state: string, o: ManyOpts) => { const key = keyOf(m, state, o); let d = crowdDraws.get(key); if (!d) crowdDraws.set(key, d = { draw: new Draw(m, state, o, o, `${m.id} ${state}`), users: 0 }); d.users++; return d.draw; };
const drawLeft = (d: Draw) => { for (const [k, q] of crowdDraws) if (q.draw === d) { if (--q.users > 0) stale.add(d); else { crowdDraws.delete(k); stale.delete(d); d.free(); } } };
const CELL_P = 0.02, sampled = new WeakMap<Draw, { wood: Float32Array; leaf: Float32Array }>();
function pointsOf(d: Draw) {
  let o = sampled.get(d); if (o) return o; const out = [[], []] as number[][], had = [new Set<number>(), new Set<number>()], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), near = new Set([...(d.lists[0]?.meshes ?? []), ...(d.crown[0]?.meshes ?? [])].map((m) => m.geometry));
  for (const q of d.ps) { if (!near.has(q.geo)) continue; const P = q.geo.attributes.position, I = q.geo.index, leaf = (q.mat as THREE.ShaderMaterial).uniforms?.uM2?.value.z > 0 ? 1 : 0; if (!I) continue;
    const put = (x: number, y: number, z: number) => { const k = (Math.round(x / CELL_P) + 512) * 1048576 + (Math.round(y / CELL_P) + 512) * 1024 + Math.round(z / CELL_P) + 512; if (had[leaf].has(k)) return; had[leaf].add(k); out[leaf].push(x, y, z); };
    for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2)); const n = Math.min(24, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / CELL_P));
      for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { const s = u / n || 0, t = v / n || 0, r = 1 - s - t; put(a.x * r + b.x * s + c.x * t, a.y * r + b.y * s + c.y * t, a.z * r + b.z * s + c.z * t); } } }
  sampled.set(d, o = { wood: new Float32Array(out[0]), leaf: new Float32Array(out[1]) }); return o;
}
export class Many {
  /** @internal */ parts: Part[] = []; private chunks: Chunk[] = []; private n = -1; private ver = -1; private hv = 0; private was = new Map<THREE.Object3D, number>(); private of = new Uint8Array(0); private idx = new Int32Array(0); private size = new Float32Array(0); private mid = new Float32Array(0); private code = new Uint8Array(0); private want = new Uint8Array(0); private lods = new Map<THREE.Camera, Levels>(); private lod: Levels | null = null; private keys: number[] = []; private painted = -1; private E = new Float32Array(16);
  shown = false; private building = false; private model: Model | null = null; private dead = false;
  constructor(public old: THREE.InstancedMesh, private o: ManyOpts, private then?: () => void) {
    if (!MODELS2) return; crowds.add(this); bank(o.id, (m) => { if (this.dead) return; this.model = m; this.sync(); });
    // (a plant whose model is on its way is not there yet, rather than there as a dark lump that turns into a tree: its leaves come out one by one
    // when it is ready. If it will not come, today's shape after all)
    if (o.plant && !this.shown && (!only || only.has(o.id))) { const s = slot(o.id); if (!s.failed) { this.awaited = true; this.quiet(); (s.lost ??= []).push(() => { if (this.shown || this.dead) return; this.awaited = false; this.today(); }); } }
  }
  private awaited = false; private born = -1e9; private others: THREE.Object3D[] = [];
  private today() { const s = standFor(this.old); if (s) s.idle = false; back(this.was); }
  /** Another mesh of today's with more of the same plants in it (those far off): not drawn as long as these are not. */
  beside(m: THREE.Object3D) { if (!MODELS2) return; this.others.push(m); if (this.awaited || this.shown) hush(m, this.was); }
  private part(name: string) {
    let k = this.parts.findIndex((p) => p.name === name); if (k >= 0) return k;
    const draw = drawFor(this.model!, name, this.o), p: Part = { draw, name, at: new Int32Array(0), n: 0, mat: new Float32Array(0), ver: 0, shade: null, holder: null, col: new Float32Array(0), painted: 0 };
    if (this.o.shadow !== false && draw.shade.length) {
      if (this.o.plant) { // (as today's plants: gathered by land-shadow.ts from the list of all of them, under a mesh no camera draws)
        const s = draw.shade[0], h = p.holder = quietly(() => new THREE.InstancedMesh(s.geo, s.mat, 1)); h.count = 0; h.layers.mask = 0; h.name = `${this.o.id} ${name} shade`; h.frustumCulled = false; h.matrixAutoUpdate = h.matrixWorldAutoUpdate = false; h.raycast = () => {};
        look2Plants.set(h, { mat: s.mat, lo: (this.model!.sway && leafShade(this.model!, name)) || s.geo }); standAs(h, p); root!.add(h);
      } else { p.shade = new List(false); for (const s of draw.shade) p.shade.add(s.geo, s.mat, root!, `${this.o.id} ${name} shade`).layers.mask = 0; }
    }
    this.parts.push(p); return this.parts.length - 1;
  }
  /** @internal The places taken from today's mesh again, if they are others. */
  sync() {
    if (!this.model || !root || this.dead) return; const old = this.old, stand = standFor(old), src = stand ? stand.mat : old.instanceMatrix.array as Float32Array, n = stand ? stand.n : old.count, ver = stand ? stand.ver : old.instanceMatrix.version, W = old.matrixWorld.elements;
    let same = n === this.n && ver === this.ver && (!this.o.lean || this.hv === HOUSE.ver); if (same) for (let k = 0; k < 16; k++) if (this.E[k] !== Math.fround(W[k])) { same = false; break; } if (same) return;
    this.n = n; this.ver = ver; this.hv = HOUSE.ver; this.E.set(W); this.painted = -1;
    if (this.of.length < n) { const c = Math.ceil(n * 1.3) + 8; this.of = new Uint8Array(c); this.idx = new Int32Array(c); this.size = new Float32Array(c); this.mid = new Float32Array(c * 3); this.code = new Uint8Array(c); this.want = new Uint8Array(c); }
    const st = this.o.state, by = new Map<string, number>(), fit = this.o.fit; for (const p of this.parts) p.n = 0;
    const w = new Float32Array(n * 16), tree = this.o.lean ? this.parts[this.part(Object.keys(this.model.states)[0])].draw.box : null;
    for (let i = 0; i < n; i++) {
      _m.fromArray(src, i * 16).premultiply(old.matrixWorld); if (fit) _m.multiply(fit); if (this.o.lean) leaning(_m, tree!.max.x, tree!.max.y); _m.toArray(w, i * 16);
      const x = w[i * 16 + 12], z = w[i * 16 + 14], k = this.part(typeof st === 'function' ? st(i, x, z) : st ?? Object.keys(this.model.states)[0]); this.of[i] = k; this.idx[i] = this.parts[k].n++;
    }
    for (const p of this.parts) { if (p.at.length < p.n) { p.at = new Int32Array(Math.ceil(p.n * 1.3)); p.col = new Float32Array(p.at.length); } p.mat = new Float32Array(p.n * 16); p.ver++; }
    // (each keeps the level it is drawn at, though its place in the list is another)
    const keys = Array.from({ length: n }, (_, i) => Math.round(w[i * 16 + 12] * 200) * 1e6 + Math.round(w[i * 16 + 14] * 200));
    if (this.lods.size) { const at = new Map(this.keys.map((k, i) => [k, i])); for (const [c, a] of this.lods) { const b = new Levels(n); keys.forEach((k, i) => { const j = at.get(k); if (j !== undefined) { b.lv[i] = a.lv[j]; b.was[i] = a.was[j]; b.t0[i] = a.t0[j]; b.seen[i] = a.seen[j]; } }); this.lods.set(c, b); } }
    this.keys = keys; this.lod = null;
    this.chunks = []; const C = this.o.plant ? 20 : 8;
    for (let i = 0; i < n; i++) {
      const p = this.parts[this.of[i]], o = i * 16, d = p.draw; p.at[this.idx[i]] = i; p.mat.set(w.subarray(o, o + 16), this.idx[i] * 16);
      const s = this.size[i] = Math.max(Math.hypot(w[o], w[o + 1], w[o + 2]), Math.hypot(w[o + 4], w[o + 5], w[o + 6]), Math.hypot(w[o + 8], w[o + 9], w[o + 10])) * d.r + (d.model.sway ? 0.4 : 0);
      _v.copy(d.c).applyMatrix4(_m.fromArray(w, o)); this.mid[i * 3] = _v.x; this.mid[i * 3 + 1] = _v.y; this.mid[i * 3 + 2] = _v.z;
      const X = Math.floor(_v.x / C), Z = Math.floor(_v.z / C), key = X + ',' + Z; let at = by.get(key); if (at === undefined) { by.set(key, at = this.chunks.length); this.chunks.push({ x: X, z: Z, box: new THREE.Box3(), is: [] }); }
      const c = this.chunks[at]; c.is.push(i); c.box.union(_b.set(_w.copy(_v).subScalar(s), _v.addScalar(s)));
    }
    this.code.fill(255);
    for (const p of this.parts) if (p.shade) { p.shade.begin(); for (let k = 0; k < p.n; k++) p.shade.put(p.mat, k * 16); p.shade.end(); }
    if (!this.shown && !this.building) { this.building = true; const all = typeof st === 'function' ? Object.keys(this.model.states) : [st ?? Object.keys(this.model.states)[0]]; for (const s of all) this.part(s);   // (every state there may be, though none stands here yet)
      whenReady(this.parts.flatMap((p) => p.draw.ps), () => { this.building = false; if (this.dead) return; this.shown = true; if (this.awaited) this.born = performance.now(); this.awaited = false; this.quiet(); this.then?.(); }); }
  }
  /** The same things are in another mesh of today's from now on (made anew, with room for more). */
  onto(old: THREE.InstancedMesh) { back(this.was); this.old = old; this.n = -1; if (this.shown || this.awaited) this.quiet(); }
  private quiet() { const s = standFor(this.old); if (s) { s.whole(); s.idle = true; } hush(this.old, this.was); for (const m of this.others) hush(m, this.was); }
  /** @internal What this camera sees of them; true: not what is laid out. */
  view(cam: THREE.Camera, v: Eye, f: THREE.Frustum, zoom: number, hides?: (b: THREE.Box3) => boolean): boolean {
    this.sync(); if (!this.shown) return false;
    let up = this.old.parent; while (up && up.visible) up = up.parent; const none = !this.old.visible || !!up || !!this.old.userData.record;   // (record: another drawing has it now, robots/acting)
    const e = eye(), M = this.mid, want = this.want, stand = standFor(this.old); let lod = this.lods.get(cam); if (!lod) { if (this.lods.size > 7) this.lods.clear(); this.lods.set(cam, lod = new Levels(this.n)); }
    let same = lod === this.lod && !lod.busy; lod.busy = false; this.lod = lod; want.fill(0);
    if (!none) for (const c of this.chunks) {
      if (!inView(f, c.box) || hides?.(c.box)) continue;
      for (const i of c.is) {
        _s.center.set(M[i * 3], M[i * 3 + 1], M[i * 3 + 2]); _s.radius = this.size[i]; if (!f.intersectsSphere(_s)) continue;
        const p = this.parts[this.of[i]], o = this.idx[i] * 16, x = p.mat[o + 12] - e.x, y = p.mat[o + 13] - e.y, z = p.mat[o + 14] - e.z; want[i] = lod.step(i, p.draw, Math.sqrt(x * x + y * y + z * z) * zoom, v) + 2;
        // (its crown, by itself: is any of it in the picture?)
        const d = p.draw; if (d.cr && want[i] > 1) { const W = p.mat; _s.center.copy(d.cc).applyMatrix4(_m.fromArray(W, o)); _s.radius = (this.size[i] - 0.4) / d.r * d.cr + 0.4; if (!f.intersectsSphere(_s)) want[i] |= 32; }
        if (v.t - this.born < FADE_MS && lod.t0[i] < this.born) { lod.was[i] = -1; lod.t0[i] = this.born; lod.busy = true; }
      }
    }
    for (let i = 0; i < this.n; i++) if (want[i] !== this.code[i]) { same = false; break; }
    if (lod.busy) same = false;
    const pv = stand?.painted ?? 0; if (same && pv === this.painted) return false;
    if (this.o.plant && stand && pv !== this.painted) for (const p of this.parts) { let news = false; for (let k = 0; k < p.n; k++) { const g = stand.col[p.at[k]]; if (p.col[k] !== g) { p.col[k] = g; news = true; } } if (news) p.painted++; }   // (for their shadows, which thin with them: land-shadow.ts)
    this.painted = pv; this.code.set(want); return true;
  }
  /** @internal */
  lay(hot: Set<Draw>, v: Eye) {
    if (!this.shown || !this.lod) return; const lod = this.lod, want = this.code, stand = standFor(this.old);
    for (let i = 0; i < this.n; i++) if (want[i]) { const p = this.parts[this.of[i]], g = this.o.plant && stand ? stand.col[i] : 0; if (g < 1 && hot.has(p.draw)) p.draw.put(lod.lv[i], lod.was[i], lod.how(i, v), p.mat, this.idx[i] * 16, g, !(want[i] & 32)); }   // (1: seen through altogether, ocean/ghost.ts)
  }
  /** What instance i casts its shadow with far off, for whoever keeps the far shadows' list (light2.ts look2Far); null: today's. */
  caster(name: string) { if (!this.shown) return null; const p = this.parts.find((q) => q.name === name); return p?.draw.shade[0] ?? null; }
  /** Points on the near shape of a state, in its own axes, one to a small cell: its wood and its leaves (ocean/ghost.ts: is a branch before the lens?). Null: not here yet. */
  points(name: string): { wood: Float32Array; leaf: Float32Array } | null { if (!this.shown) return null; const p = this.parts.find((q) => q.name === name); return p ? pointsOf(p.draw) : null; }
  drop() { this.dead = true; crowds.delete(this); for (const p of this.parts) { drawLeft(p.draw); p.shade?.free(); p.holder?.removeFromParent(); p.holder?.dispose(); } this.parts = []; this.today(); this.shown = false; }
}
/** Draw each instance of an InstancedMesh of today's as a model; it goes on being filled and read as before. then: once shown. */
export const many = (old: THREE.InstancedMesh, o: ManyOpts, then?: () => void) => new Many(old, o, then);

/* ---------- each camera, each frame ---------- */
let lens = 1;
/** Others' own drawing by distance (robots/built2.ts): told where each camera is, just before it draws; v: its turn, for Levels. */
export const models2Views: ((eye: THREE.Vector3, zoom: number, cam: THREE.Camera, v: Eye) => void)[] = [];
export { ready as models2Ready };
/** Just before a camera draws the sea (main.ts). hides: what stands in front of a box, all of it. */
export function models2View(cam: THREE.Camera, hides?: (b: THREE.Box3) => boolean) {
  if (!root) return;
  // (a long lens counts as nearer; a flat one as the view before it)
  if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera) lens = M2ZOOM.value = Math.max(0.2, lensZoom(LENS / cam.projectionMatrix.elements[5]));
  frustumOf(cam, _f); const zoom = lens, e = eye(), t = performance.now(); let v = eyes.get(cam); if (!v) eyes.set(cam, v = { t: -1e9, at: new THREE.Vector3(1e9, 0, 0), zoom, cut: true });
  v.cut = t - v.t > 500 || t < v.t || v.at.distanceToSquared(e) > 9 || Math.abs(Math.log(zoom / v.zoom)) > 0.15; v.t = t; v.zoom = zoom; v.at.copy(e);
  for (const f of models2Views) f(e, zoom, cam, v);
  const hot = new Set(stale); stale.clear(); for (const c of crowds) if (c.view(cam, v, _f, zoom, hides)) for (const p of c.parts) hot.add(p.draw);
  if (hot.size) { for (const d of hot) d.begin(); for (const c of crowds) c.lay(hot, v); for (const d of hot) d.end(); }
  for (const p of pools.values()) p.draw.begin();
  for (const r of swaps) {
    const s = r.deref(); if (!s) { swaps.delete(r); continue; } if (!s.pool || !s.place()) continue;
    const d = s.pool.draw, W = s.world; _v.copy(d.c).applyMatrix4(_m.fromArray(W)); _s.center.copy(_v); _s.radius = d.r * Math.max(Math.hypot(W[0], W[1], W[2]), Math.hypot(W[4], W[5], W[6]), Math.hypot(W[8], W[9], W[10])) + (d.model.sway ? 0.4 : 0);
    if (!_f.intersectsSphere(_s)) continue; let q = s.lod.get(cam); if (!q) s.lod.set(cam, q = new Levels(1)); q.step(0, d, Math.hypot(W[12] - e.x, W[13] - e.y, W[14] - e.z) * zoom, v);
    d.put(q.lv[0], q.was[0], q.how(0, v), W, 0, 0);
  }
  for (const p of pools.values()) p.draw.end();
}
// (just before the shadows are gathered: where every thing that casts is, those that stand and those that go about apart)
look2Before.push(() => {
  if (!root) return; for (const c of crowds) c.sync();
  for (const p of pools.values()) { p.still?.begin(); p.moving?.begin(); }
  for (const r of swaps) {
    const s = r.deref(); if (!s?.pool || !s.casts) continue; const k = s.place(), p = s.pool; if (!k || !p.draw.shade.length) continue;
    const which = k === 1 ? 'still' : 'moving'; let l = p[which];
    if (!l) { l = p[which] = new List(false); for (const c of p.draw.shade) { const m = l.add(c.geo, c.mat, root, `${p.draw.model.id} shade`); m.layers.mask = 0; m.userData.l2Near = true; if (k === 2) m.userData.decor = true; } l.begin(); }
    l.put(s.world, 0);
  }
  let sum = 0; for (const p of pools.values()) { p.still?.end(); p.moving?.end(); if (p.still?.n) sum += p.still.ver + p.still.n * 1e-4; }
  const now = U.uTime.value as number; if (sum !== standsWas && (now - standsAt > 8 || now < standsAt)) { standsWas = sum; standsAt = now; models2Still.ver++; }
});
let standsWas = 0, standsAt = -1e9;
/** The swaps that stand still, for whoever keeps the list the far shadows are drawn from (light2.ts look2Far: ocean/shore.ts).
 *  Not told more than once in some seconds: that square is drawn anew each time. */
export const models2Still = { ver: 0, each(x: number, z: number, r: number, put: (geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, m: Float32Array, o: number) => void) {
  for (const p of pools.values()) { const l = p.still; if (!l) continue; const A = l.mat.array as Float32Array; for (let i = 0; i < l.n; i++) if ((A[i * 16 + 12] - x) ** 2 + (A[i * 16 + 14] - z) ** 2 < r * r) for (const s of p.draw.shade) put(s.geo, s.mat, A, i * 16); }
} };
/** LAB: what is here, what is drawn now. */
export const models2Stats = () => { let tris = 0, draws = 0; const by: Record<string, number> = {}; root?.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isMesh || !m.visible || !m.count || !(m.layers.mask & 1)) return; const t = m.geometry.index!.count / 3 * m.count; tris += t; draws++; by[m.name] = (by[m.name] ?? 0) + t; }); return { files: [...slots].map(([id, s]) => `${id}${s.model ? '' : s.failed ? ' FAILED' : ' ...'}`), pictures: pictures.size, pools: pools.size, crowds: crowds.size, swaps: swaps.size, waiting: queue.length + busy, draws, tris, by }; };
