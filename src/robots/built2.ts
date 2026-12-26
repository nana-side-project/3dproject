// Look 2: what the residents build — the hut, the house, the pier, the raft — drawn with the new models, at every stage.
// Today's shapes stay in their places, shown, hidden, moved and measured by the same lines as ever (residents.ts, house.ts);
// once a model is there its old shape is only no longer drawn (on no camera's layer, and in light2.ts look2Gone). Here, once
// a frame, it is read which of them are shown and where, and the new pieces are drawn there. Nothing is told to the
// residents, no ray meets the new pieces, and nothing is drawn from the world's chance.
//  - What stands is merged, a shape a material (built2-merge.ts), made anew only when a piece comes or goes. Near, mid and
//    far go by how far off the thing's own middle is, and change as all models do (render/models2.ts Levels).
//  - A piece on its way (on the bench, in the hands, in flight) is known by its geometry, which is that of its place.
import * as THREE from 'three';
import { look2Gone, quietIds } from '../render/light2';
import { levelOf, Levels, type Eye } from '../render/models2';
import { joinGeos, mergeParts } from './built2-merge';
import { HUT_MODELS, HOUSE_MODELS, PIER_MODELS, RAFT_MODELS, LATTICE, CLAY, gripsOfModel, type PieceModel } from './built2-table';
import type { Grip } from './built2-types';

export type Level = 'near' | 'mid' | 'far' | 'shadow';
/** One mesh of a model as it is needed here: what it is made of (the same name: the same material), and its shape. */
export interface FileMesh { name: string; geo: THREE.BufferGeometry }
/** Where models and materials come from (render/models2.ts, by built2-island.ts). */
export interface Bank2 {
  /** Asks for a model; called back once, when it can be drawn at once. Never, if it cannot be had. */
  load(id: string, done: (m: { get(state: string, level: Level): FileMesh[] | null; upto: { near: number; mid: number } }) => void): void;
  /** The material of that name. It casts nothing. */
  material(name: string): THREE.Material;
  /** The material of what only casts a shadow. */
  shadow(): THREE.Material;
  /** Seconds, as the shadows count them (how long a thing has stood still). */
  now(): number;
}
type Model = Parameters<Parameters<Bank2['load']>[1]>[0];

/** Something put up piece by piece: today's piece k, and the model that stands for it. */
interface Built { name: string; root: THREE.Object3D; old: THREE.Object3D[]; models: PieceModel[]; hide?: (k: number, shown: (k: number) => boolean) => boolean }
export interface Built2Host {
  hut: THREE.Object3D; HUT: THREE.Mesh[]; house: THREE.Object3D; parts: THREE.Object3D[];
  pier: THREE.Object3D; bases: THREE.Mesh[]; posts: THREE.Mesh[]; planks: THREE.Mesh[]; raft: THREE.Object3D; raftLogs: THREE.Mesh[];
  /** The ground as it is drawn, in the world (none: today's heights are kept). */ ground?: (x: number, z: number) => number;
  /** Where what is on its way is drawn: any group in the world's own space. */ group: THREE.Object3D;
  /** The meshes that borrow a piece's geometry. bench: whether it is taking shape there (then its cross-section grows today). */
  loose: () => { mesh: THREE.Mesh; what: 'held' | 'bench' | 'flight' }[];
}
export interface Built2 {
  /** Once a frame, when the residents have been moved. */
  update(): void;
  /** Before anything of the frame is drawn, its shadows too: what is on its way is put where it is now — by then whoever
   *  else draws what residents carry (robots/things2.ts) has let go of what is a piece. */
  before(): void;
  /** Just before a camera draws, and from where (render/models2.ts models2View). */
  view(cam: object, v: Eye, at: { x: number; y: number; z: number }): void;
  /** The drawn model of a piece, for a hand (or anything else) to hold: a new object each time, with the piece's own origin,
   *  as long as it is there, without the rope that ties it in its place (a log of the raft: where it lies in the raft); null while it is not there. geo: today's shape of the piece. */
  piece(geo: THREE.BufferGeometry, level?: Level): THREE.Group | null;
  /** Where to take hold of it, in the same space. */
  grips(geo: THREE.BufferGeometry): { grip_l: Grip; grip_r: Grip } | null;
  /** All that were asked for are in (none, as long as nothing of theirs is shown). */
  readonly settled: boolean;
  stats(): { at: string; level: Level; pieces: number; draws: number; tris: number; shadowTris: number }[];
}
const MARK = 'built', STOOD = 2.2;
const noRay = () => {}, ID = new THREE.Matrix4(), ORDER: Level[] = ['near', 'mid', 'far'];
const long = (g: THREE.BufferGeometry): 'x' | 'y' => (g.type === 'CylinderGeometry' ? 'y' : 'x');

export function makeBuilt2(h: Built2Host, bank: Bank2): Built2 {
  const built: Built[] = [
    { name: 'hut', root: h.hut, old: h.HUT, models: HUT_MODELS },
    { name: 'house', root: h.house, old: h.parts, models: HOUSE_MODELS, hide: (k, shown) => k >= LATTICE && k < CLAY && shown(k - LATTICE + CLAY) },
    { name: 'pier', root: h.pier, old: [...h.bases, ...h.posts, ...h.planks], models: [...PIER_MODELS.bases, ...PIER_MODELS.posts, ...PIER_MODELS.planks] },
    { name: 'raft', root: h.raft, old: h.raftLogs, models: RAFT_MODELS },
  ];
  // (a file is fetched when the first piece drawn with it is there to be seen, and with a piece taking shape on the bench
  //  those of the whole thing it is for; today's shape is drawn until it is in, as with every model)
  const got = new Map<string, Model>(), asked = new Set<string>();
  const ask = (id: string) => { if (!asked.has(id)) { asked.add(id); bank.load(id, (m) => { got.set(id, m); }); } };
  const modelOf = (p: PieceModel) => got.get(p.id) || null;
  const byGeo = new Map<THREE.BufferGeometry, PieceModel>(), thingOf = new Map<PieceModel, Built>();
  for (const b of built) b.old.forEach((o, k) => { const m = o as THREE.Mesh; if (m.isMesh) { byGeo.set(m.geometry, b.models[k]); thingOf.set(b.models[k], b); } });

  // (one that others have put away — the bank's swap, the residents' new bodies — is left to them)
  // (one put away here, then taken by another and given back, has lost its mark: it is begun with afresh)
  const mine = new WeakSet<THREE.Object3D>();
  const taken = (o: THREE.Object3D) => { if (mine.has(o) && o.userData.record === undefined) { mine.delete(o); look2Gone.delete(o); } return (look2Gone.has(o) || o.userData.record !== undefined) && o.userData.record !== MARK; };
  const meshesOf = (o: THREE.Object3D) => { const l: THREE.Object3D[] = []; o.traverse((c) => { if ((c as THREE.Mesh).isMesh && !c.userData.built2) l.push(c); }); return l; };
  const put = (o: THREE.Object3D, away: boolean) => { if (away) { o.layers.mask = 0; o.userData.record = MARK; mine.add(o); look2Gone.add(o); } else if (o.userData.record === MARK) { o.layers.mask = 1; delete o.userData.record; mine.delete(o); look2Gone.delete(o); } };
  // (one instance of the bank's material: its instance colour says how far this level has come in and gone out)
  const lod = (geo: THREE.BufferGeometry, name: string) => {
    const m = new THREE.InstancedMesh(geo, bank.material(name), 1); m.setMatrixAt(0, ID); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 0]), 3); m.raycast = noRay; m.userData.built2 = m.userData.decor = true; return m;
  };
  const fade = (g: THREE.Group | null | undefined, on: boolean, from = 1, out = 0) => {
    if (!g) return; g.visible = on; if (!on) return;
    for (const c of g.children) { const q = (c as THREE.InstancedMesh).instanceColor; if (q && (q.getY(0) !== Math.fround(from) || q.getZ(0) !== Math.fround(out))) { q.setXYZ(0, 0, from, out); q.needsUpdate = true; } }
  };
  /** What a camera sees of one thing: its level by the distance, and for a moment the one it had (as models2.ts Draw.put). */
  const show = (lv: WeakMap<object, Levels>, cam: object, v: Eye, d: number, u: { near: number; mid: number }, of: (l: Level, on: boolean) => THREE.Group | null | undefined): Level => {
    let q = lv.get(cam); if (!q) lv.set(cam, q = new Levels(1));
    const l = q.step(0, { level: (x, now) => levelOf(x, now, (y) => (y < u.near ? 0 : y < u.mid ? 1 : 2)) }, d * v.zoom, v), f = q.how(0, v), was = f < 1 ? q.was[0] : -1;
    for (let i = 0; i < 3; i++) { if (i === l) fade(of(ORDER[i], true), true, f, 0); else if (i === was) fade(of(ORDER[i], true), true, 1, f); }
    for (let i = 0; i < 3; i++) if (i !== l && i !== was) fade(of(ORDER[i], false), false);
    return ORDER[l];
  };
  /** How a model sits in the axes of the piece it stands for: a pier's post as long as today's (the file's is one metre), a stone turned. */
  const own = (p: PieceModel, g: THREE.BufferGeometry, m: THREE.Matrix4) => {
    if (p.id === 'sanbashi-hashira') m.scale(_s.set(1, longOf(g), 1));
    return p.turn ? m.multiply(_t.makeRotationY(p.turn)) : m;
  };
  const longOf = (g: THREE.BufferGeometry) => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox!.max.y - g.boundingBox!.min.y; };
  const caster = (geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, bank.shadow()); m.raycast = noRay; m.userData.built2 = true; m.layers.mask = 0; return m; };

  /* ---------- what stands ---------- */
  interface Stand { b: Built; meshes: THREE.Object3D[][]; key: string; group: THREE.Group; levels: Partial<Record<Level, THREE.Group>>; level: Level; reach: { near: number; mid: number }; pieces: number; ready: boolean; last: { g: THREE.Group; until: number } | null; ahead: string; set: Map<string, [string, THREE.BufferGeometry][]>; lv: WeakMap<object, Levels> }
  const stands: Stand[] = quietIds(() => built.map((b) => { const group = new THREE.Group(); group.userData.built2 = true; group.name = 'built2-' + b.name; b.root.add(group);
    // (about its own middle: the pier's root is the island's, and how far off it is goes by the middle)
    const box = new THREE.Box3(); for (const o of b.old) box.expandByPoint(o.position); if (!box.isEmpty()) { box.getCenter(group.position); group.position.y = 0; }
    return { b, meshes: b.old.map(meshesOf), key: '', group, levels: {}, level: 'far' as Level, reach: { near: 8, mid: 25 }, pieces: 0, ready: false, last: null, ahead: '', set: new Map(), lv: new WeakMap() }; }));
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), _w = new THREE.Vector3(), SUNK = 0.26;   // (a stake of the fence stands in the sand under it, which falls away from the hut they are measured from: its middle that much over the sand)
  const place = (b: Built, k: number, out: THREE.Matrix4) => {   // (at rest: the little bump as it lands is not part of the merged shape)
    const p = b.models[k], o = b.old[k]; if (p.whole) return out.identity();
    _p.copy(o.position); if (h.ground && p.id === 'koya-kui') { b.root.updateWorldMatrix(true, false); _w.copy(_p).setY(0).applyMatrix4(b.root.matrixWorld); _p.y = Math.min(_p.y, Math.max(_p.y - 0.4, h.ground(_w.x, _w.z) - _w.y + SUNK)); }
    return own(p, (o as THREE.Mesh).geometry, out.compose(_p, o.quaternion, ONE));
  };
  const shownOf = (s: Stand) => (k: number) => s.b.old[k].visible && !!modelOf(s.b.models[k]);
  const drawnOf = (s: Stand) => { const shown = shownOf(s), l: number[] = []; for (let k = 0; k < s.b.old.length; k++) if (shown(k) && !s.b.hide?.(k, shown)) l.push(k); return l; };
  /** One piece as it stands in the thing's space, by material: worked out once, its place never changes. */
  const set = (s: Stand, k: number, level: Level): [string, THREE.BufferGeometry][] => {
    const key = `${k} ${level}`, had = s.set.get(key); if (had) return had;
    const p = s.b.models[k], L = modelOf(p)!.get(p.state, level) ?? (level === 'far' ? modelOf(p)!.get(p.state, 'mid') : null) ?? [];
    const m = place(s.b, k, new THREE.Matrix4()).premultiply(_t.makeTranslation(-s.group.position.x, 0, -s.group.position.z)), names = [...new Set(L.map((f) => f.name))];
    const l = names.map((n): [string, THREE.BufferGeometry] => [n, mergeParts(L.filter((f) => f.name === n).map((f) => ({ geo: f.geo, k: 1, m })), level === 'shadow').geo]); s.set.set(key, l); return l;
  };
  const make = (s: Stand, level: Level) => {
    const by = new Map<string, THREE.BufferGeometry[]>(), bare = level === 'shadow';
    for (const k of drawnOf(s)) for (const [n, geo] of set(s, k, level)) { const l = by.get(n); if (l) l.push(geo); else by.set(n, [geo]); }
    const g = new THREE.Group(); g.userData.built2 = true;
    for (const [n, l] of by) { const geo = joinGeos(l) ?? mergeParts(l.map((q) => ({ geo: q, k: 1, m: ID })), bare).geo; g.add(bare ? caster(geo) : lod(geo, n)); }
    s.group.add(g); return g;
  };
  const drop = (g?: THREE.Group) => { if (!g) return; g.removeFromParent(); for (const c of g.children) { (c as THREE.Mesh).geometry.dispose(); (c as THREE.InstancedMesh).isInstancedMesh && (c as THREE.InstancedMesh).dispose(); } };
  const keyOf = (s: Stand) => { let q = ''; const shown = shownOf(s); for (let k = 0; k < s.b.old.length; k++) q += shown(k) ? '1' : '0'; return q; };
  const anew = (s: Stand, key: string) => {
    // (the far shadows take only what has stood still a while — land-shadow.ts STILL: the shape that casts now stays until the
    //  new one is taken too, or the whole house would be without a shadow for that long. Of several in a row, the first)
    const was = s.levels.shadow, t = bank.now(); delete s.levels.shadow; if (s.last) { s.last.until = t + STOOD; drop(was); } else if (was) s.last = { g: was, until: t + STOOD };
    s.key = key; for (const l of Object.keys(s.levels) as Level[]) drop(s.levels[l]); s.levels = {}; const l = drawnOf(s); s.pieces = l.length; if (!l.length) { drop(s.last?.g); s.last = null; return; }
    s.levels.shadow = make(s, 'shadow');
    // (the bank's metres are from a thing's own middle: here from the middle of the whole, so as much more as it reaches out)
    let r = 0; for (const c of s.levels.shadow.children) { const b = (c as THREE.Mesh).geometry.boundingBox!; r = Math.max(r, Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z))); }
    s.reach = { near: Math.min(...l.map((k) => modelOf(s.b.models[k])!.upto.near)) + r, mid: Math.min(...l.map((k) => modelOf(s.b.models[k])!.upto.mid)) + r };
  };

  /* ---------- what is on its way ---------- */
  const kept = new Map<string, THREE.Group>(), roving = quietIds(() => { const g = new THREE.Group(); g.userData.built2 = true; g.name = 'built2-loose'; h.group.add(g); return g; });
  const pieceOf = (p: PieceModel, level: Level): THREE.Group | null => {
    const L = modelOf(p)?.get(p.state, level); if (!L) return null;
    return quietIds(() => { const g = new THREE.Group(); g.userData.built2 = true;
      for (const f of L) if (!f.name.startsWith('rope')) g.add(level === 'shadow' ? caster(f.geo) : lod(f.geo, f.name));
      return g; });
  };
  const worldShown = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  interface Rover { near: THREE.Group; mid: THREE.Group; at: THREE.Vector3; upto: { near: number; mid: number }; lv: WeakMap<object, Levels> }
  const rovers = new Map<string, Rover>(), out: Rover[] = [];   // (each piece on its way, at near and mid; those there now)
  const rove = () => {
    for (const g of kept.values()) g.visible = false;
    out.length = 0; let i = 0;
    for (const { mesh, what } of h.loose()) {
      i++; if (taken(mesh)) continue;
      const p = byGeo.get(mesh.geometry); if (p && !asked.has(p.id) && worldShown(mesh)) for (const q of what === 'bench' ? thingOf.get(p)!.models : [p]) ask(q.id);
      const m = p && modelOf(p); put(mesh, !!m); if (!p || !m || !worldShown(mesh)) continue;
      mesh.updateWorldMatrix(true, false); const M = _m.copy(mesh.matrixWorld);
      if (what === 'bench') {   // (hewn out of the log: at first no longer than it, and as long as it will be when the log is gone)
        const g = mesh.geometry, a = long(g), k = Math.min(1, mesh.scale.x / 0.55); if (!g.boundingBox) g.computeBoundingBox(); const len = 0.55 * (g.boundingBox!.max[a] - g.boundingBox!.min[a]), l = Math.min(1, 0.8 / len + (1 - 0.8 / len) * k);
        mesh.parent!.updateWorldMatrix(true, false); _s.setScalar(0.55); _s[a] *= l; M.compose(mesh.position, mesh.quaternion, _s).premultiply(mesh.parent!.matrixWorld);
      } else if (what === 'held' && p.id === 'sanbashi-ita') { M.decompose(_p, _q, _s); M.compose(_p, _q, _s.setScalar(_s.x)); }   // (smaller, not squeezed)
      if (!p.whole) own(p, mesh.geometry, M);
      const id = `${i} ${p.id}/${p.state}`, at = (lv: Level) => { let g = kept.get(`${id}/${lv}`) ?? null; if (!g) { g = pieceOf(p, lv); if (!g) return null; g.matrixAutoUpdate = false; kept.set(`${id}/${lv}`, g); roving.add(g); } g.visible = true; g.matrix.copy(M); g.matrixWorldNeedsUpdate = true; return g; };
      const near = at('near'), mid = at('mid') ?? near; at('shadow'); if (!near) continue;
      let q = rovers.get(id); if (!q) rovers.set(id, q = { near, mid: mid!, at: new THREE.Vector3(), upto: { near: m.upto.near, mid: Infinity }, lv: new WeakMap() }); q.at.setFromMatrixPosition(M); out.push(q);
    }
  };

  let due = false; const before = () => { if (!due) return; due = false; rove(); roving.updateMatrixWorld(true); };

  return {
    get settled() { return got.size >= asked.size; },
    update() {
      for (const s of stands) {
        if (!s.ready) { if (s.b.old.some((o) => o.visible) && worldShown(s.b.root)) for (const m of s.b.models) ask(m.id); if (s.b.models.some((m) => !got.has(m.id))) continue; s.ready = true; }   // (a thing changes over as a whole)
        s.b.old.forEach((o, k) => { if (modelOf(s.b.models[k])) for (const m of s.meshes[k]) if (!taken(m)) put(m, true); });
        const key = keyOf(s); if (key !== s.key) quietIds(() => anew(s, key)); if (s.last && !(bank.now() < s.last.until)) { drop(s.last.g); s.last = null; }
        // (one piece a frame turned into its place beforehand, near and mid: coming near then only joins them)
        if (s.ahead !== key) { let k = -1, lv: Level = 'near'; for (const q of drawnOf(s)) for (const l of ORDER) if (k < 0 && !s.set.has(`${q} ${l}`)) { k = q; lv = l; } if (k < 0) s.ahead = key; else quietIds(() => set(s, k, lv)); }
      }
      due = true;
    },
    before,
    view(cam, v, at) {
      before();
      for (const s of stands) {
        if (!s.pieces || !worldShown(s.b.root)) continue; const E = s.group.matrixWorld.elements;
        s.level = show(s.lv, cam, v, Math.hypot(E[12] - at.x, E[13] - at.y, E[14] - at.z), s.reach, (l, on) => { if (on && !s.levels[l]) { s.levels[l] = quietIds(() => make(s, l)); s.levels[l]!.updateMatrixWorld(true); } return s.levels[l]; });
      }
      for (const o of out) show(o.lv, cam, v, Math.hypot(o.at.x - at.x, o.at.y - at.y, o.at.z - at.z), o.upto, (l) => (l === 'near' ? o.near : l === 'mid' ? o.mid : null));
    },
    piece: (geo, level = 'near') => { const p = byGeo.get(geo); if (p) ask(p.id); const g = p ? pieceOf(p, level) : null; if (g && !p!.whole) { own(p!, geo, _m.identity()); for (const c of g.children) c.applyMatrix4(_m); } return g; },
    grips: (geo) => {
      const p = byGeo.get(geo), g = p ? gripsOfModel(p) : null; if (!g || p!.id !== 'sanbashi-hashira') return g;
      const k = longOf(geo), of = (q: Grip): Grip => ({ ...q, p: { ...q.p, y: q.p.y * k } }); return { grip_l: of(g.grip_l), grip_r: of(g.grip_r) };
    },
    stats: () => stands.map((s) => { const n = (g?: THREE.Group) => (g ? g.children.reduce((a, c) => a + (c as THREE.Mesh).geometry.index!.count / 3, 0) : 0), L = s.levels[s.level]; return { at: s.b.name, level: s.level, pieces: s.pieces, draws: s.pieces && L ? L.children.length : 0, tris: s.pieces ? n(L) : 0, shadowTris: n(s.levels.shadow) }; }),
  };
}
