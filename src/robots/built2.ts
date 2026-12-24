// Look 2: what the residents build — the hut, the house, the pier, the raft — drawn with the new models, at every stage.
// Today's shapes stay in their places, shown, hidden, moved and measured by the same lines as ever (residents.ts, house.ts);
// once a model is there its old shape is only no longer drawn (on no camera's layer, `userData.record`). Here, once a frame,
// it is read which of them are shown and where, and the new pieces are drawn there. Nothing is told to the residents, no ray
// meets the new pieces, and nothing is drawn from the world's chance.
//  - What stands is merged, a shape a material (built2-merge.ts), made anew only when a piece comes or goes.
//  - A piece on its way (on the bench, in the hands, in flight) is known by its geometry, which is that of its place.
import * as THREE from 'three';
import { quietIds } from '../render/light2';
import { mergeParts, type Part } from './built2-merge';
import { HUT_MODELS, HOUSE_MODELS, PIER_MODELS, RAFT_MODELS, LATTICE, CLAY, gripsOfModel, type PieceModel } from './built2-table';
import type { Grip } from './built2-types';

export type Level = 'near' | 'mid' | 'far' | 'shadow';
/** One mesh of a model file as it is needed here: its material's name in the file, its shape, how many times its colours count. */
export interface FileMesh { name: string; geo: THREE.BufferGeometry; k: number }
/** Where models and materials come from (render/models2.ts). */
export interface Bank2 {
  /** Asks for a model; called back once, with its meshes by 'state/level', or null if it cannot be had. */
  load(id: string, done: (m: { get(state: string, level: Level): FileMesh[] | null; upto: { near: number; mid: number } } | null) => void): void;
  /** The material of that name, for shapes whose colours count k times. It casts nothing. */
  material(name: string, k: number, id: string): THREE.Material;
  /** The material of what only casts a shadow. */
  shadow(): THREE.Material;
}
type Model = NonNullable<Parameters<Parameters<Bank2['load']>[1]>[0]>;

/** Something put up piece by piece: today's piece k, and the model that stands for it. */
interface Built { name: string; root: THREE.Object3D; old: THREE.Object3D[]; models: PieceModel[]; hide?: (k: number, shown: (k: number) => boolean) => boolean }
export interface Built2Host {
  hut: THREE.Object3D; HUT: THREE.Mesh[]; house: THREE.Object3D; parts: THREE.Object3D[];
  pier: THREE.Object3D; bases: THREE.Mesh[]; posts: THREE.Mesh[]; planks: THREE.Mesh[]; raft: THREE.Object3D; raftLogs: THREE.Mesh[];
  /** Where what is on its way is drawn: any group in the world's own space. */ group: THREE.Object3D;
  /** The meshes that borrow a piece's geometry. bench: whether it is taking shape there (then its cross-section grows today). */
  loose: () => { mesh: THREE.Mesh; what: 'held' | 'bench' | 'flight' }[];
}
export interface Built2 {
  update(eyes: readonly { x: number; y: number; z: number }[]): void;
  /** The drawn model of a piece, for a hand (or anything else) to hold: a new object each time, with the piece's own origin,
   *  without the rope that ties it in its place; null while it is not there. geo: today's shape of the piece. */
  piece(geo: THREE.BufferGeometry, level?: Level): THREE.Group | null;
  /** Where to take hold of it, in the same space. */
  grips(geo: THREE.BufferGeometry): { grip_l: Grip; grip_r: Grip } | null;
  /** All that were asked for are in, or have failed. */
  readonly settled: boolean;
  stats(): { at: string; level: Level; pieces: number; draws: number; tris: number; shadowTris: number }[];
}
const MARK = 'built', LAG = 0.12;   // (a level is kept until the camera is that much further off, or nearer)
const noRay = () => {};
const long = (g: THREE.BufferGeometry): 'x' | 'y' => (g.type === 'CylinderGeometry' ? 'y' : 'x');

export function makeBuilt2(h: Built2Host, bank: Bank2): Built2 {
  const built: Built[] = [
    { name: 'hut', root: h.hut, old: h.HUT, models: HUT_MODELS },
    { name: 'house', root: h.house, old: h.parts, models: HOUSE_MODELS, hide: (k, shown) => k >= LATTICE && k < CLAY && shown(k - LATTICE + CLAY) },
    { name: 'pier', root: h.pier, old: [...h.bases, ...h.posts, ...h.planks], models: [...PIER_MODELS.bases, ...PIER_MODELS.posts, ...PIER_MODELS.planks] },
    { name: 'raft', root: h.raft, old: h.raftLogs, models: RAFT_MODELS },
  ];
  // the models: null while on the way, false if it cannot be had
  const got = new Map<string, Model | false>(); let asked = 0;
  for (const id of new Set(built.flatMap((b) => b.models.map((m) => m.id)))) { asked++; bank.load(id, (m) => { got.set(id, m ?? false); }); }
  const modelOf = (p: PieceModel) => got.get(p.id) || null;
  const byGeo = new Map<THREE.BufferGeometry, PieceModel>();
  for (const b of built) b.old.forEach((o, k) => { const m = o as THREE.Mesh; if (m.isMesh) byGeo.set(m.geometry, b.models[k]); });

  // (another layer's mark — the acting's `true`, the small things' 'worn' — is left alone)
  const taken = (o: THREE.Object3D) => o.userData.record !== undefined && o.userData.record !== MARK;
  const meshesOf = (o: THREE.Object3D) => { const l: THREE.Object3D[] = []; o.traverse((c) => { if ((c as THREE.Mesh).isMesh && !c.userData.built2) l.push(c); }); return l; };
  const put = (o: THREE.Object3D, away: boolean) => { if (away) { o.layers.mask = 0; o.userData.record = MARK; } else if (o.userData.record === MARK) { o.layers.mask = 1; delete o.userData.record; } };

  /* ---------- what stands ---------- */
  interface Stand { b: Built; meshes: THREE.Object3D[][]; key: string; group: THREE.Group; levels: Partial<Record<Level, THREE.Group>>; level: Level; box: THREE.Box3; upto: { near: number; mid: number }; pieces: number; ready: boolean }
  const stands: Stand[] = quietIds(() => built.map((b) => { const group = new THREE.Group(); group.userData.built2 = true; group.name = 'built2-' + b.name; b.root.add(group); return { b, meshes: b.old.map(meshesOf), key: '', group, levels: {}, level: 'far' as Level, box: new THREE.Box3(), upto: { near: 8, mid: 25 }, pieces: 0, ready: false }; }));
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _u = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
  const place = (b: Built, k: number, out: THREE.Matrix4) => {   // (at rest: the little bump as it lands is not part of the merged shape)
    const p = b.models[k], o = b.old[k]; if (p.whole) return out.identity();
    out.compose(o.position, o.quaternion, ONE);
    if (p.id === 'sanbashi-hashira') { const g = (o as THREE.Mesh).geometry; if (!g.boundingBox) g.computeBoundingBox(); out.scale(_s.set(1, g.boundingBox!.max.y - g.boundingBox!.min.y, 1)); }   // (a post of one metre, as long as the water is deep there)
    if (p.turn) out.multiply(_t.makeRotationY(p.turn));
    return out;
  };
  const shownOf = (s: Stand) => (k: number) => s.b.old[k].visible && !!modelOf(s.b.models[k]);
  const drawnOf = (s: Stand) => { const shown = shownOf(s), l: number[] = []; for (let k = 0; k < s.b.old.length; k++) if (shown(k) && !s.b.hide?.(k, shown)) l.push(k); return l; };
  const make = (s: Stand, level: Level) => {
    const by = new Map<string, Part[]>(), id = new Map<string, string>();
    for (const k of drawnOf(s)) { const p = s.b.models[k], L = modelOf(p)!.get(p.state, level) ?? (level === 'far' ? modelOf(p)!.get(p.state, 'mid') : null); if (!L) continue;
      for (const f of L) { const n = level === 'shadow' ? 'shadow' : f.name; id.set(n, p.id); let l = by.get(n); if (!l) by.set(n, l = []); l.push({ geo: f.geo, k: f.k, m: place(s.b, k, new THREE.Matrix4()) }); } }
    const g = new THREE.Group(); g.userData.built2 = true;
    for (const [n, parts] of by) { const { geo, k } = mergeParts(parts, level === 'shadow'), m = new THREE.Mesh(geo, level === 'shadow' ? bank.shadow() : bank.material(n, k, id.get(n)!)); m.raycast = noRay; m.userData.built2 = true; if (level === 'shadow') m.layers.mask = 0; g.add(m); }
    s.group.add(g); return g;
  };
  const drop = (g?: THREE.Group) => { if (!g) return; g.removeFromParent(); for (const c of g.children) (c as THREE.Mesh).geometry.dispose(); };
  const keyOf = (s: Stand) => { let q = ''; const shown = shownOf(s); for (let k = 0; k < s.b.old.length; k++) q += shown(k) ? '1' : '0'; return q; };
  const anew = (s: Stand, key: string) => {
    s.key = key; for (const l of Object.keys(s.levels) as Level[]) drop(s.levels[l]); s.levels = {}; s.box.makeEmpty(); s.pieces = 0;
    for (const k of drawnOf(s)) { s.pieces++; s.upto = modelOf(s.b.models[k])!.upto; }
    if (s.pieces) { s.levels.shadow = make(s, 'shadow'); for (const c of s.levels.shadow.children) s.box.union((c as THREE.Mesh).geometry.boundingBox!); }
  };
  const levelAt = (d: number, was: Level, u: { near: number; mid: number }): Level => {
    const n = u.near * (was === 'near' ? 1 + LAG : 1 - LAG), m = u.mid * (was === 'far' ? 1 - LAG : 1 + LAG);
    return d < n ? 'near' : d < m ? 'mid' : 'far';
  };
  const farFrom = (o: THREE.Object3D, box: THREE.Box3, eyes: readonly { x: number; y: number; z: number }[]) => { let d = 1e9; _m.copy(o.matrixWorld).invert(); for (const e of eyes) d = Math.min(d, box.distanceToPoint(_u.set(e.x, e.y, e.z).applyMatrix4(_m))); return d; };

  /* ---------- what is on its way ---------- */
  const kept = new Map<string, THREE.Group>(), roving = quietIds(() => { const g = new THREE.Group(); g.userData.built2 = true; g.name = 'built2-loose'; h.group.add(g); return g; });
  const pieceOf = (p: PieceModel, level: Level): THREE.Group | null => {
    const L = modelOf(p)?.get(p.state, level); if (!L) return null;
    return quietIds(() => { const g = new THREE.Group(); g.userData.built2 = true;
      for (const f of L) { if (f.name === 'rope') continue; const m = new THREE.Mesh(f.geo, level === 'shadow' ? bank.shadow() : bank.material(f.name, f.k, p.id)); m.raycast = noRay; m.userData.built2 = true; if (level === 'shadow') m.layers.mask = 0; g.add(m); }
      return g; });
  };
  const worldShown = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const rove = (eyes: readonly { x: number; y: number; z: number }[]) => {
    for (const g of kept.values()) g.visible = false;
    let i = 0;
    for (const { mesh, what } of h.loose()) {
      i++; if (taken(mesh)) continue;
      const p = byGeo.get(mesh.geometry), m = p && modelOf(p); put(mesh, !!m); if (!p || !m || !worldShown(mesh)) continue;
      mesh.updateWorldMatrix(true, false); const M = _m.copy(mesh.matrixWorld);
      if (what === 'bench') {   // (hewn out of the log: at first no longer than it, and as long as it will be when the log is gone)
        const g = mesh.geometry, a = long(g), k = Math.min(1, mesh.scale.x / 0.55); if (!g.boundingBox) g.computeBoundingBox(); const len = 0.55 * (g.boundingBox!.max[a] - g.boundingBox!.min[a]), l = Math.min(1, 0.8 / len + (1 - 0.8 / len) * k);
        mesh.parent!.updateWorldMatrix(true, false); _s.setScalar(0.55); _s[a] *= l; M.compose(mesh.position, mesh.quaternion, _s).premultiply(mesh.parent!.matrixWorld);
      } else if (what === 'held' && p.id === 'sanbashi-ita') { M.decompose(_p, _q, _s); M.compose(_p, _q, _s.setScalar(_s.x)); }   // (smaller, not squeezed)
      else if (p.id === 'sanbashi-hashira') { const g = mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); M.scale(_s.set(1, g.boundingBox!.max.y - g.boundingBox!.min.y, 1)); }
      if (p.turn) M.multiply(_t.makeRotationAxis(Y, p.turn));
      _p.setFromMatrixPosition(M); let d = 1e9; for (const e of eyes) d = Math.min(d, Math.hypot(_p.x - e.x, _p.y - e.y, _p.z - e.z));
      for (const lv of [d < m.upto.near ? 'near' : 'mid', 'shadow'] as Level[]) {
        const key = `${i} ${p.id}/${p.state}/${lv}`; let g = kept.get(key);
        if (!g) { const q = pieceOf(p, lv); if (!q) continue; g = q; g.matrixAutoUpdate = false; kept.set(key, g); roving.add(g); }
        // (a log of the raft stands in the raft's space, a piece in its own: nothing of the raft is ever on its way)
        g.visible = true; g.matrix.copy(M); g.matrixWorldNeedsUpdate = true;
      }
    }
  };

  return {
    get settled() { return got.size >= asked; },
    update(eyes) {
      for (const s of stands) {
        if (!s.ready) { if (s.b.models.some((m) => !got.has(m.id))) continue; s.ready = true; }   // (a thing changes over as a whole)
        s.b.old.forEach((o, k) => { if (modelOf(s.b.models[k])) for (const m of s.meshes[k]) if (!taken(m)) put(m, true); });
        const key = keyOf(s); if (key !== s.key) quietIds(() => anew(s, key));
        if (!s.pieces || !worldShown(s.b.root)) continue;
        s.b.root.updateWorldMatrix(true, false);
        const l = levelAt(farFrom(s.b.root, s.box, eyes), s.level, s.upto); s.level = l;
        if (!s.levels[l]) s.levels[l] = quietIds(() => make(s, l));
        for (const q of ['near', 'mid', 'far'] as Level[]) if (s.levels[q]) s.levels[q]!.visible = q === l;
      }
      rove(eyes);
    },
    piece: (geo, level = 'near') => { const p = byGeo.get(geo); return p ? pieceOf(p, level) : null; },
    grips: (geo) => { const p = byGeo.get(geo); return p ? gripsOfModel(p) : null; },
    stats: () => stands.map((s) => { const n = (g?: THREE.Group) => (g ? g.children.reduce((a, c) => a + (c as THREE.Mesh).geometry.index!.count / 3, 0) : 0), L = s.levels[s.level]; return { at: s.b.name, level: s.level, pieces: s.pieces, draws: s.pieces && L ? L.children.length : 0, tris: s.pieces ? n(L) : 0, shadowTris: n(s.levels.shadow) }; }),
  };
}
