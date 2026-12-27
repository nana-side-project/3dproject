// The reef and the ground drawn only where a camera can see them (a step before the look's new shapes: room for them).
// From the land every coral and rock within 400 m used to be drawn, behind the camera and behind the island too — most
// of all a frame drew. Just before a camera draws the sea (main.ts, the scene's onBeforeRender) this leaves out
//  - what is outside its picture;
//  - what the ground stands in front of: a line from the eye to it goes under the ground on the way (Horizon, below);
//  - from under the water, what is above the sea's underside (a flat sheet, solid to look at), the island's plants with it;
//  - the close-up corals where none of them is close, and the light ones where all are (their shaders draw nothing there).
// So far the picture is the same, to the pixel: only what no pixel would show is left out, and every doubt keeps it in.
// And from the air a long way off the corals are drawn in lighter shapes (reef-far.ts): some pixels by a shade, none to notice.
//  - Every camera by itself: both halves of the waterline view, the picture-in-picture, a photograph. Nothing is kept from
//    one render to the next that goes by the view, so a cut or a turn is right on its first frame. After the render all is
//    put back (done): the rest of the program finds the meshes as the frame's own rule (main.ts) set them.
//  - No instance is moved and no buffer written: a cell is drawn whole or not at all.
//  - A cell not drawn yet is let through a few a render, out of the picture, so its buffers reach the GPU ahead of the turn.
//  - No random draws, no objects made for three.js. Trees and leaves are not counted as hiding anything (they have gaps).
import * as THREE from 'three';
import { frustumOf, inView, LENS } from './plant-cull';
import type { Reef2 } from '../render/reef2';

const PAD = 0.6;    // (how far the surge moves any part of a coral, an anemone or a garden eel, m, and some)
const SUB = 10;      // (a cell's things are boxed by squares this big, m: a cell half behind a dune shows only if one does)
const WARM = 10;     // (cells let through a render to have their buffers ready)

/** A flat grid's drawn heights: (n + 1)² corners over ±half, as PlaneGeometry lays them; pos its position array. */
export interface GroundGrid { half: number; n: number; pos: ArrayLike<number>; hole?: number }

/** The lowest the drawn ground is, by squares, and by bigger and bigger ones: never higher than what is drawn there. */
export class LowGround {
  static readonly G = 3;
  readonly half: number; readonly n: number; readonly levels: { n: number; g: number; a: Float32Array }[] = [];
  constructor(private grids: GroundGrid[]) {
    this.half = Math.max(...grids.map((g) => g.half)); const G = LowGround.G, n = this.n = Math.ceil(2 * this.half / G), a = new Float32Array(n * n).fill(Infinity);
    for (const { half, n: s, pos } of grids) {
      const c = 2 * half / s;
      for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) {   // (a corner counts in every square a triangle of it can reach into)
        const y = pos[(j * (s + 1) + i) * 3 + 1], x = -half + i * c, z = -half + j * c;
        // (where a finer sheet lies over a coarser one, the seam round it aside, the finer alone is the ground)
        if (grids.some((o) => o.half < half && Math.max(Math.abs(x), Math.abs(z)) < o.half - 2 * G - c)) continue;
        const i0 = Math.max(0, Math.floor((x - c + this.half) / G)), i1 = Math.min(n - 1, Math.floor((x + c + this.half) / G)), j0 = Math.max(0, Math.floor((z - c + this.half) / G)), j1 = Math.min(n - 1, Math.floor((z + c + this.half) / G));
        for (let q = j0; q <= j1; q++) for (let p = i0; p <= i1; p++) if (y < a[q * n + p]) a[q * n + p] = y;
      }
    }
    for (let k = 0; k < a.length; k++) if (a[k] === Infinity) a[k] = -Infinity;
    this.levels.push({ n, g: G, a });
    for (let l = this.levels[0]; l.n > 2;) {
      const m = Math.ceil(l.n / 2), b = new Float32Array(m * m);
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
        let v = Infinity; for (let q = 2 * j; q < Math.min(l.n, 2 * j + 2); q++) for (let p = 2 * i; p < Math.min(l.n, 2 * i + 2); p++) v = Math.min(v, l.a[q * l.n + p]);
        b[j * m + i] = v;
      }
      this.levels.push(l = { n: m, g: l.g * 2, a: b });
    }
  }
  /** No higher than the drawn ground anywhere in the rectangle; -Infinity where any of it is off the ground. */
  low(x0: number, z0: number, x1: number, z1: number) {
    return this.lowOf(this.level(Math.max(x1 - x0, z1 - z0)), x0, z0, x1, z1);
  }
  /** Which squares to ask of, for a rectangle this wide. */
  level(w: number) { let k = 0; while (k < this.levels.length - 1 && this.levels[k].g < w * 0.6) k++; return k; }
  lowOf(k: number, x0: number, z0: number, x1: number, z1: number) {
    const H = this.half, l = this.levels[k], n = l.n, g = l.g, a = l.a, i0 = Math.floor((x0 + H) / g), i1 = Math.floor((x1 + H) / g), j0 = Math.floor((z0 + H) / g), j1 = Math.floor((z1 + H) / g);
    if (x0 < -H || z0 < -H || x1 > H || z1 > H || i1 >= n || j1 >= n) return -Infinity;
    let v = Infinity; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = a[j * n + i]; if (h < v) v = h; }
    return v;
  }
  /** The drawn ground at a point (PlaneGeometry's own split of each square), the finest there; NaN off it. */
  at(x: number, z: number) {
    let best = NaN, bh = Infinity;
    for (const { half, n, pos } of this.grids) {
      const c = 2 * half / n, gx = (x + half) / c, gz = (z + half) / c, i = Math.floor(gx), j = Math.floor(gz);
      if (half > bh || i < 0 || j < 0 || i >= n || j >= n) continue;
      const u = gx - i, v = gz - j, y = (p: number, q: number) => pos[(q * (n + 1) + p) * 3 + 1], a = y(i, j), b = y(i, j + 1), e = y(i + 1, j + 1), d = y(i + 1, j);
      bh = half; best = u + v <= 1 ? a + u * (d - a) + v * (b - a) : e + (1 - u) * (b - e) + (1 - v) * (d - e);
    }
    return best;
  }
}

const SECT = 256, DA = 2 * Math.PI / SECT, RING: number[] = [1.5];
while (RING[RING.length - 1] < 1000) { const r = RING[RING.length - 1]; RING.push(r + Math.max(3, r * DA)); }
const COS = Array.from({ length: SECT + 1 }, (_, k) => Math.cos(k * DA)), SIN = Array.from({ length: SECT + 1 }, (_, k) => Math.sin(k * DA));
const OUT = 1 / Math.cos(DA / 2);   // (a ring's outer edge bulges past the line between its corners)
/** The rectangle about each piece of each ring, from the eye: x0, z0, x1, z1 (the same for every eye: worked out once). */
const PIECE = new Float64Array(SECT * RING.length * 4);
for (let k = 0, o = 0; k < SECT; k++) for (let i = 0; i < RING.length; i++, o += 4) {
  const r = RING[i], q = (RING[i + 1] ?? r) * OUT, x = [COS[k] * r, COS[k + 1] * r, COS[k] * q, COS[k + 1] * q], z = [SIN[k] * r, SIN[k + 1] * r, SIN[k] * q, SIN[k + 1] * q];
  PIECE.set([Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)], o);
}

/** How high the ground stands about an eye: for each direction and each distance, a slope such that every line of sight
 *  that way under it has met the ground by then. Worked out only for the directions asked about, once for an eye. */
export class Horizon {
  readonly eye = new THREE.Vector3(NaN, 0, 0); private ok = false;
  private h = new Float32Array(SECT * RING.length); private done = new Int16Array(SECT);
  private lv = new Uint8Array(SECT * RING.length);   // (which of the ground's squares each piece asks of)
  constructor(private g: LowGround) { for (let i = 0; i < this.lv.length; i++) this.lv[i] = g.level(Math.max(PIECE[i * 4 + 2] - PIECE[i * 4], PIECE[i * 4 + 3] - PIECE[i * 4 + 1])); }
  /** Look from here. False: from here nothing can be said (the eye in the ground, or almost). */
  from(eye: THREE.Vector3) {
    if (this.eye.equals(eye)) return this.ok;
    this.eye.copy(eye); this.done.fill(0);
    // (above the ground all round by more than the near plane cuts off, or a line could slip in under it there)
    this.ok = [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].every(([x, z]) => eye.y > this.g.at(eye.x + x, eye.z + z) + 0.25);
    return this.ok;
  }
  /** Whether that way the ground has by then come over the slope `top`; looked at only as far out as it takes to tell. */
  private over(k: number, rings: number, top: number) {
    const H = this.h, o = k * RING.length, had = Math.min(this.done[k], rings); if (had && H[o + had - 1] > top) return true;
    if (had === rings) return false;   // (it only rises with the distance)
    const { x, y, z } = this.eye, g = this.g;
    for (let i = had; i < rings; i++) {
      const q = o + i, e = q * 4, m = g.lowOf(this.lv[q], x + PIECE[e], z + PIECE[e + 1], x + PIECE[e + 2], z + PIECE[e + 3]) - y;
      const s = m / (m > 0 ? RING[i] : RING[i + 1]); H[q] = i && H[q - 1] > s ? H[q - 1] : s; this.done[k] = i + 1;
      if (H[q] > top) return true;
    }
    return false;
  }
  /** Whether the ground hides all of the box. Never yes when any of it shows. */
  hides(b: THREE.Box3) {
    const { x, y, z } = this.eye, x0 = b.min.x - x, x1 = b.max.x - x, z0 = b.min.z - z, z1 = b.max.z - z;
    const nx = Math.max(x0, 0, -x1), nz = Math.max(z0, 0, -z1), near = Math.hypot(nx, nz) - 3;   // (met a good way before it: past what the depth can tell apart)
    if (near < RING[1]) return false;
    const far = Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)), up = b.max.y - y, top = up / (up > 0 ? near : far) + 1e-4;
    let rings = 0; while (rings < RING.length - 1 && RING[rings + 1] <= near) rings++;
    const mid = Math.atan2(z0 + z1, x0 + x1); let lo = 0, hi = 0;
    for (let c = 0; c < 4; c++) { let d = Math.atan2(c & 1 ? z1 : z0, c & 2 ? x1 : x0) - mid; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); lo = Math.min(lo, d); hi = Math.max(hi, d); }
    for (let k = Math.floor((mid + lo) / DA - 1e-3), e = Math.floor((mid + hi) / DA + 1e-3); k <= e; k++) if (!this.over(((k % SECT) + SECT) % SECT, rings, top)) return false;
    return true;
  }
}

/** A stretch of the ground's triangles: where in its index, which material, the box about them. */
export interface GroundTile { start: number; count: number; mat: number; box: THREE.Box3; far?: { start: number; count: number }[] }
/** Lay a flat grid's triangles out by squares of `size` m within each of the lists (one a material): the same triangles,
 *  each once. The squares follow a winding order, so those seen together lie together. */
export function groundTiles(lists: ArrayLike<number>[], pos: ArrayLike<number>, half: number, size: number) {
  const index: number[] = [], tiles: GroundTile[] = [], spread = (v: number) => { let o = 0; for (let k = 0; k < 8; k++) o |= ((v >> k) & 1) << (2 * k); return o; };
  lists.forEach((l, mat) => {
    const by = new Map<number, number[]>();
    for (let t = 0; t < l.length; t += 3) {
      const cx = (pos[l[t] * 3] + pos[l[t + 1] * 3] + pos[l[t + 2] * 3]) / 3, cz = (pos[l[t] * 3 + 2] + pos[l[t + 1] * 3 + 2] + pos[l[t + 2] * 3 + 2]) / 3;
      const k = spread(Math.floor((cx + half) / size)) | (spread(Math.floor((cz + half) / size)) << 1); let a = by.get(k); if (!a) by.set(k, a = []); a.push(l[t], l[t + 1], l[t + 2]);
    }
    for (const [, a] of [...by].sort((p, q) => p[0] - q[0])) {
      const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of a) { index.push(i); box.expandByPoint(v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); }
      tiles.push({ start: index.length - a.length, count: a.length, mat, box });
    }
  });
  return { index, tiles };
}
/** The same ground again in fewer triangles, for tiles a long way off (look 2): after the grid's own triangles in its index, each tile
 *  once in blocks of two by two squares and once of four by four. A block whose squares are all the tile's own, and none of them where
 *  the water's edge comes and goes (keep: the beach is drawn over the ground's very triangles there, render/sea2.ts), is two triangles;
 *  a side it does not share with another such block keeps all its corners, so that no gap opens to what lies beside it. No corner is
 *  moved: heights, light and colours at those that stay are the ground's own. */
export function coarser(index: number[], tiles: GroundTile[], n: number, pos: ArrayLike<number>, keep: (y: number) => boolean) {
  const w = n + 1, own = new Map<number, number[]>();
  for (const t of tiles) t.far = [];
  for (const S of [2, 4]) for (const t of tiles) {   // (all of one coarseness together: those seen side by side are one draw)
    own.clear();   // (a square's triangles of this tile, by its corner)
    for (let k = t.start; k < t.start + t.count; k += 3) { const a = index[k], b = index[k + 1], c = index[k + 2], x = Math.min(a % w, b % w, c % w), y = Math.floor(Math.min(a, b, c) / w), q = y * w + x; let l = own.get(q); if (!l) own.set(q, l = []); l.push(k); }
    {
      const start = index.length, ok = new Set<number>(), seen = new Set<number>();
      const whole = (bx: number, by: number) => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (own.get((by + j) * w + bx + i)?.length !== 2) return false;
        for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) if (keep(pos[((by + j) * w + bx + i) * 3 + 1])) return false; return true; };
      for (const q of own.keys()) { const bx = Math.floor((q % w) / S) * S, by = Math.floor(Math.floor(q / w) / S) * S, b = by * w + bx; if (seen.has(b)) continue; seen.add(b); if (whole(bx, by)) ok.add(b); }
      for (const b of ok) {
        const has = [ok.has(b - S * w), ok.has(b + S), ok.has(b + S * w), ok.has(b - S)], c = [b, b + S, b + S * w + S, b + S * w];   // (its sides: north, east, south, west; its corners from the north-west on)
        if (has.every(Boolean)) { index.push(c[0], c[3], c[1], c[3], c[2], c[1]); continue; }
        const step = [1, w, -1, -w], mid = b + (S / 2) * w + S / 2, rim: number[] = []; for (let s = 0; s < 4; s++) for (let k = 0; k < (has[s] ? 1 : S); k++) rim.push(c[s] + step[s] * k);
        for (let k = 0; k < rim.length; k++) index.push(mid, rim[(k + 1) % rim.length], rim[k]);
      }
      for (const [q, l] of own) if (!ok.has(Math.floor(Math.floor(q / w) / S) * S * w + Math.floor((q % w) / S) * S)) for (const k of l) index.push(index[k], index[k + 1], index[k + 2]);
      t.far!.push({ start, count: index.length - start });
    }
  }
}
const COARSE = [70, 125];   // (m through a 60 degree lens: from here on a tile in blocks of two, and of four)
const GAP = 6000;   // (corners: a stretch out of sight this short is drawn along, rather than one more draw)

const SURF = 440;   // (the sea's underside is a sheet 450 m each way about the camera: scenery.ts)

interface Seen { box: THREE.Box3; subs: THREE.Box3[]; by: Map<string, THREE.Box3>; at: THREE.Box3 }
const _m = new THREE.Matrix4(), _b = new THREE.Box3(), _v = new THREE.Vector3();
/** What a cell holds, boxed: the whole, by small squares, and where its things stand. */
export function boxesOf(mesh: THREE.InstancedMesh, geos: THREE.BufferGeometry[]): Seen {
  const shape = new THREE.Box3(); for (const g of geos) { if (!g.boundingBox) g.computeBoundingBox(); shape.union(g.boundingBox!); }
  const by = new Map<string, THREE.Box3>(), box = new THREE.Box3(), at = new THREE.Box3();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, _m); _v.setFromMatrixPosition(_m); at.expandByPoint(_v);
    const k = Math.floor(_v.x / SUB) + ',' + Math.floor(_v.z / SUB); let s = by.get(k); if (!s) by.set(k, s = new THREE.Box3());
    s.union(_b.copy(shape).applyMatrix4(_m).expandByScalar(PAD));
  }
  for (const s of by.values()) box.union(s);
  return { box, subs: [...by.values()], by, at };
}

/** What it needs of the world: the cells, where the close-up corals are and how far they reach, the sea's height, the fish. */
export interface ReefView { cells: () => any[]; lodPos: THREE.Vector3; lodR: { value: number }; seaH: { value: number }; swarms?: () => THREE.InstancedMesh[]; look2?: () => Reef2 | null }
// From the air, the reef a long way off: past FAR m its light shapes (reef-far.ts), past MOUND m mounds, a stretch at a
// draw. Only what is under the water, and only where the sea is seen at a slant, and so mostly mirrors the sky: the eye no
// higher over it than LOW of the way for the one, SLANT for the other. (At low water what stands dry keeps its own shape.)
// Metres as a 60 degree lens sees them, the plants' own measure: a longer one shows things bigger, so it all moves further
// off; at the drone's own 70 the two are 132 m and 239 m.
export const FAR = 160, MOUND = 290, SLANT = 0.05, LOW = 0.07;
const _s = new THREE.Vector3(), _p = new THREE.Vector3();

/** A sea's reef and ground, for each camera that draws them. */
export function makeReefCull(o: ReefView) {
  const seen = new WeakMap<object, Seen>(), hid: THREE.Object3D[] = [], lit: THREE.Object3D[] = [], warm = new WeakSet<object>(), f = new THREE.Frustum(), eye = new THREE.Vector3(), shown: any[] = [];
  const grounds: { geo: THREE.BufferGeometry; tiles: GroundTile[]; whole: any[] }[] = [];
  let horizon: Horizon | null = null, hz: Horizon | null = null, roof = Infinity, n = { cells: 0, drawn: 0, hidden: 0, far: 0, clumps: 0, tiles: 0, swarms: 0, warm: 0 };
  const hide = (m: THREE.Object3D) => { if (m.visible) { m.visible = false; hid.push(m); } };
  const light = (m: THREE.Object3D) => { if (!m.visible) { m.visible = true; lit.push(m); warm.add(m); } };
  const api = {
    /** LAB / a way back: off, everything is drawn as it was before (behind: what the ground or the surface hides; far: the
     *  lighter shapes a long way off; at: how far; fish: the fish too). */
    on: true, behind: true, far: true, coarse: true, fish: true, at: [FAR, MOUND, SLANT, LOW] as number[],
    /** The ground as drawn: hides what is behind it. */
    ground(grids: GroundGrid[]) { horizon = new Horizon(new LowGround(grids)); },
    /** A ground mesh laid out by groundTiles, its geometry's groups the whole of it. */
    tiles(geo: THREE.BufferGeometry, tiles: GroundTile[]) { geo.userData.tiles = tiles; grounds.push({ geo, tiles, whole: geo.groups }); },
    /** Whether, for the camera just told of (view), none of this box can show though it may be in its picture. */
    hides(b: THREE.Box3) {
      if (b.min.y > roof && Math.hypot(Math.max(eye.x - b.min.x, b.max.x - eye.x), Math.max(eye.z - b.min.z, b.max.z - eye.z)) < SURF) return true;
      return !!hz && hz.hides(b);
    },
    /** Just before a camera draws the sea. surface: its underside, when this camera sees that: a flat sheet nothing over it shows through. */
    view(cam: THREE.Camera, surface?: THREE.Object3D) {
      api.done(); n = { cells: 0, drawn: 0, hidden: 0, far: 0, clumps: 0, tiles: 0, swarms: 0, warm: 0 }; hz = null; roof = Infinity;
      if (!api.on) return;
      frustumOf(cam, f); eye.setFromMatrixPosition(cam.matrixWorld);
      const one = (cam as THREE.PerspectiveCamera).isPerspectiveCamera;   // (a flat camera, a sun's, has no one place to look from)
      if (api.behind && one) { if (horizon?.from(eye)) hz = horizon; if (surface?.visible) {   // (and the sheet further off, up every ray of the picture, than the near plane, which would cut a hole in it)
        const m = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, up = -m[9] + Math.abs(m[1]) / p[0] + Math.abs(m[5]) / p[5], over = surface.position.y - eye.y;
        if (over > 0.02 && over > 1.1 * up * (cam as THREE.PerspectiveCamera).near) roof = surface.position.y + 0.02;
      } }
      const air = one && api.far && !surface?.visible && eye.y > o.seaH.value - 1, zoom = one ? LENS / cam.projectionMatrix.elements[5] : 1, up = eye.y - o.seaH.value, dry = o.seaH.value - 0.1;
      shown.length = 0;
      const R2 = o.look2?.(), r2 = R2?.on ? R2 : null; r2?.begin(cam, zoom, !!(one && !surface?.visible && eye.y > o.seaH.value));   // (the new look's shapes: render/reef2.ts)
      for (const c of o.cells()) {
        if (!c.mesh.visible) continue;
        n.cells++; if (c.clump) c.clump.want = (c.clump.at === api.turn ? c.clump.want : 0) + 1, c.clump.at = api.turn;
        let s = seen.get(c); if (!s) seen.set(c, s = boxesOf(c.mesh, [c.mesh, c.hi, c.far].filter(Boolean).map((m) => m.geometry)));
        if (inView(f, s.box) && s.subs.some((b) => inView(f, b) && !api.hides(b))) { shown.push(c); warm.add(c.mesh); if (c.clump) c.clump.seen = api.turn; continue; }
        n.hidden++; if (c.hi) hide(c.hi);
        if (r2?.has(c)) { hide(c.mesh); continue; }   // (today's shape of it is never drawn: nothing to have ready)
        if (!warm.has(c.mesh) && n.warm < WARM) { warm.add(c.mesh); n.warm++; } else { hide(c.mesh); if (c.far && air && !warm.has(c.far) && n.warm < WARM) { light(c.far); n.warm++; } }
      }
      // (a stretch's mounds, the same: only where none of the stretch shows, or they would stand among its corals)
      if (air) for (const c of o.cells()) { const q = c.clump; if (n.warm >= WARM) break; if (q && q.at === api.turn && q.seen !== api.turn) for (const m of [q.coral, q.rock]) if (m && !warm.has(m)) { light(m); n.warm++; } }
      let cell: any = null; const view2 = { planes: f.planes, eye, zoom, air: !!(one && !surface?.visible && eye.y > o.seaH.value), sea: o.seaH.value - 0.05, subShows: (k: string) => { const b = seen.get(cell)!.by.get(k); return !b || (inView(f, b) && !api.hides(b)); } };
      for (const c of shown) {
        cell = c;
        const s = seen.get(c)!, d = air ? s.box.distanceToPoint(eye) * zoom : 0, q = c.clump;
        if (q && air && d > api.at[1] - 80) {   // (a stretch all of it far enough off, and all of it to be drawn: its mounds)
          if (q.far !== api.turn && q.far !== -api.turn) { let near = Infinity; for (const e of q.cells) { const b = seen.get(e)?.box; near = Math.min(near, b && b.max.y - PAD < dry ? b.distanceToPoint(eye) : 0); } q.far = q.want === q.cells.length && near * zoom > api.at[1] && up < near * api.at[2] ? api.turn : -api.turn; if (q.far > 0) n.clumps++; }
          if (q.far > 0) { hide(c.mesh); if (c.hi) hide(c.hi); light(c.big ? q.rock : q.coral); continue; }
        }
        n.drawn++;
        if (r2?.has(c)) { hide(c.mesh); if (c.hi) hide(c.hi); r2.put(c, view2); continue; }
        if (c.far && d > api.at[0] && up * zoom < d * api.at[3] && s.box.max.y - PAD < dry) { hide(c.mesh); light(c.far); n.far++; }
        if (c.hi) {   // (each colony is drawn in one shape or the other, by how far it stands from the drone)
          const r = o.lodR.value, a = s.at, { x, y, z } = o.lodPos;
          if (a.distanceToPoint(o.lodPos) > r + 0.01) hide(c.hi);
          else if (Math.hypot(Math.max(x - a.min.x, a.max.x - x), Math.max(y - a.min.y, a.max.y - y), Math.max(z - a.min.z, a.max.z - z)) < r - 0.01) { hide(c.mesh); if (c.far) hide(c.far); }
        }
      }
      r2?.end(); api.turn++;
      for (const g of grounds) {
        // (0 its own triangles, 1 blocks of two, 2 of four. A stretch out of sight is drawn along if it is short; one drawn at another
        // coarseness never, or the ground would lie there twice)
        const out: any[] = [], last: any[] = [null, null, null];
        for (const t of g.tiles) {
          if (!inView(f, t.box) || api.hides(t.box)) continue;
          n.tiles++; let l = 0; if (t.far && one && api.coarse) { const d = t.box.distanceToPoint(eye) * zoom; l = d > COARSE[1] ? 2 : d > COARSE[0] ? 1 : 0; }
          const q = l ? t.far![l - 1] : t, was = last[l]; last[0] = l ? null : last[0]; last[1] = l === 1 ? last[1] : null; last[2] = l === 2 ? last[2] : null;
          if (was && was.materialIndex === t.mat && q.start - (was.start + was.count) <= GAP / (l ? 4 : 1)) was.count = q.start + q.count - was.start;
          else out.push(last[l] = { start: q.start, count: q.count, materialIndex: t.mat });
        }
        g.geo.groups = out;
      }
      if (api.fish) for (const m of o.swarms?.() ?? []) if (m.visible && m.count && !someShow(m)) { hide(m); n.swarms++; }
    },
    turn: 1,
    /** The camera has drawn: everything as it was. */
    done() { o.look2?.()?.done(); for (const m of hid) m.visible = true; for (const m of lit) m.visible = false; hid.length = lit.length = 0; for (const g of grounds) g.geo.groups = g.whole; },
    /** LAB: at the last view, the cells there were, drawn, left out, drawn in far shapes, the stretches drawn as mounds,
     *  the ground's squares drawn, the kinds of fish left out. */
    get stats() { return { ...n }; },
  };
  // (a kind's fish, all one mesh: whether any of them may show. Each a ball about its middle, wide of any bend of its body)
  function someShow(m: THREE.InstancedMesh) {
    const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const A = m.instanceMatrix.array as Float32Array, R = (g.boundingSphere!.center.length() + g.boundingSphere!.radius) * 1.6;
    for (let i = 0, e = 0; i < m.count; i++, e += 16) {
      const r = R * Math.sqrt(Math.max(A[e] ** 2 + A[e + 1] ** 2 + A[e + 2] ** 2, A[e + 4] ** 2 + A[e + 5] ** 2 + A[e + 6] ** 2, A[e + 8] ** 2 + A[e + 9] ** 2 + A[e + 10] ** 2));
      if (!(r > 0)) continue;   // (one not there: drawn as nothing)
      _b.setFromCenterAndSize(_p.set(A[e + 12], A[e + 13], A[e + 14]), _s.setScalar(2 * r + 0.2));
      if (inView(f, _b) && !api.hides(_b)) return true;
    }
    return false;
  }
  return api;
}
export type ReefCull = ReturnType<typeof makeReefCull>;
