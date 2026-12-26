// Things in the hands and under them: what is held, tools, stand-ins, rope, loose bits (DESIGN.md 1.7).
//
// A thing leads and the hands follow: a job says where the thing is (lying in the world, at a place on the body, on its way
// from one to the other, or in one hand), and puts the hands on its grips. When a job stops saying where a thing is, it is no
// longer drawn; when it says another place, the thing goes there from where it was shown, never by a jump.
// Every mesh is made once, inside quietly(), at load; nothing here makes anything of three.js in an update, and nothing draws
// from Math.random.
//
//   const p = propsOf(p0)                      in character.task and the rest
//   p.it('held', 'wood').lies(p, q, s)         where it lies in the world
//   p.it('held', 'wood').at('at_carry')        at a place on the body: the hands go to its grips there
//   p.it('held', 'wood').goes(A, B, u, arc)    between two places, u from the job's clock
// A tool for two hands leads too: place it in the world or at 'root' and put both hands on it. Only what one hand alone holds
// may be placed at that hand's marker.
import { Wake } from './wake';
import * as THREE from 'three';
import type { Grip, Hands, Host, Id, Props, Quat, Snap, V3 } from './types';
import type { Body } from './rig';
import type { Places } from './hands';
import { hk, noise } from './math';

/** Where a thing can be: a frame ('' the world, 'root' the drawn body on the ground, a joint or marker) and its place and turn in it. */
export interface Spot { on: string; p: V3; q: Quat }
const Q1: Quat = { x: 0, y: 0, z: 0, w: 1 }, O: V3 = { x: 0, y: 0, z: 0 };
export const spot = (on: string, p: V3 = O, q: Quat = Q1): Spot => ({ on, p, q });
const _e = new THREE.Euler(), _qe = new THREE.Quaternion();
export const turned = (x: number, y: number, z: number): Quat => { _qe.setFromEuler(_e.set(x, y, z)); return { x: _qe.x, y: _qe.y, z: _qe.z, w: _qe.w }; };

/** What a thing of a kind weighs in the acting: 0 a shell … 1 a long piece of the house (3.1, "Weight"). */
export const WEIGHT: Record<string, number> = { shell: 0, seed: 0, drift: 0.15, coconut: 0.2, grass: 0.3, plank: 0.4, wood: 0.6, piece: 0.7, stone: 0.8, long: 1 };
/** Grips worked out from the box of a thing, until its own file brings them (5.5): a third and two thirds of its long side,
 *  from below. The first is the one toward +x (or, for an upright thing, the lower). */
export function gripsOf(geo: THREE.BufferGeometry, as: Grip['as'] = 'under'): Grip[] {
  geo.computeBoundingBox(); const b = geo.boundingBox!, sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z, cx = (b.max.x + b.min.x) / 2, cy = (b.max.y + b.min.y) / 2, cz = (b.max.z + b.min.z) / 2;
  const long = sx >= sy && sx >= sz ? 'x' : sy >= sz ? 'y' : 'z', small = Math.max(sx, sy, sz) < 0.36, k = small ? 0.5 : 1 / 6, r = Math.min(0.5 * Math.min(sy, sx, sz), 0.06);
  const g = (s: number): Grip => {
    // (a small thing is held from its two sides, a long one from below at a third and two thirds)
    if (small) return long === 'y' ? { p: { x: cx + s * sx * 0.5, y: cy, z: cz }, along: { x: 0, y: 1, z: 0 }, out: { x: -s, y: 0, z: 0 }, r, as: 'rim' } : { p: { x: cx + s * sx * 0.5, y: cy - sy * 0.12, z: cz }, along: { x: 0, y: 1, z: 0 }, out: { x: -s, y: 0.35, z: 0 }, r, as: 'under' };
    if (long === 'x') return { p: { x: cx + s * sx * k, y: b.min.y, z: cz }, along: { x: s, y: 0, z: 0 }, out: { x: 0, y: 1, z: 0 }, r, as };
    if (long === 'z') return { p: { x: cx, y: b.min.y, z: cz + s * sz * k }, along: { x: 0, y: 0, z: s }, out: { x: 0, y: 1, z: 0 }, r, as };
    return { p: { x: cx, y: cy - s * sy * k, z: b.min.z }, along: { x: 0, y: 1, z: 0 }, out: { x: 0, y: 0, z: 1 }, r, as: 'bar' };
  };
  return [g(1), g(-1)];
}

const jerk = (u: number) => { const x = u <= 0 ? 0 : u >= 1 ? 1 : u; return x * x * x * (x * (x * 6 - 15) + 10); };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();

const LONG = new Set(['wood', 'piece', 'post', 'long']), HALF = [new THREE.Quaternion(0, 1, 0, 0), new THREE.Quaternion(1, 0, 0, 0), new THREE.Quaternion(0, 0, 1, 0)];
export class Thing {
  key = ''; kind = ''; grips: Grip[] = [];
  /** What is drawn: right after the actor's reach. */
  readonly node = new THREE.Group(); mesh: THREE.Object3D | null = null;
  asked = false; shown = false; ghost = false; size = 1; age = 9; fade = 0.25; by: 'hand' | 'world' | 'stand-in' = 'world';
  /** The frame it leads in this update ('' the world, 'root', a joint or marker) and its place in it. Hands ask for this. */
  readonly f = { on: '', p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
  /** Seconds since another's hands gave it over; the giver (9: not lately). */
  given = 9; giver: Id | '' = ''; private readonly ends = new THREE.Quaternion();
  private last = ''; private gp = new THREE.Vector3(); private gq = new THREE.Quaternion(); private fp = new THREE.Vector3(); private fq = new THREE.Quaternion(); private lp = new THREE.Vector3(); private lq = new THREE.Quaternion();
  constructor(readonly body: Body, readonly clock: { dt: number }) {}
  /** Lying, standing or held at one place. */
  at(on: string, p: V3 = O, q: Quat = Q1) { if (on === 'world') on = ''; return this.goes(null, spot(on, p, q), 1); }
  lies(p: V3, q: Quat = Q1, s = 1) { this.size = s; return this.at('', p, q); }
  /** On its way from a to b: u 0..1 on the job's clock, bowing up by arc. Size and turn are set before this. */
  goes(a: Spot | null, b: Spot, u: number, arc = 0) {
    const f = this.f, first = !this.asked; this.asked = true; f.s = this.size; const way = a && u < 1 ? a : null, key = b.on + (way ? '<' + way.on : '');
    // (another place than before, without a way asked for: from where it was shown, the difference dying out)
    if (!this.shown) this.age = 9; else if (first && this.last !== key && !(way && this.last === way.on) && !this.last.startsWith(b.on + '<')) { this.age = 0; this.fade = 0.25; toRoot(b, this.body, _v, _q); if (this.last === 'given') { this.keepEnds(_q); this.gp.copy(this.lp); this.gq.copy(this.lq); this.given = 0; } this.fp.copy(this.lp).sub(_v); this.fq.copy(_q).invert().premultiply(this.lq); }
    if (first) { this.last = key; this.age += this.clock.dt; }
    // (out of another's hands: it stays where both have it, then comes over without haste)
    if (first && this.given < GIVEN) this.given += this.clock.dt;
    if (this.given < GIVEN && !way) { toRoot(b, this.body, _v, _q); const e = jerk((this.given - BOTH) / (GIVEN - BOTH)); f.on = 'root'; f.p.copy(this.gp).lerp(_v, e); f.p.y += 0.02 / this.body.scale * Math.sin(Math.PI * e); f.q.copy(this.gq).slerp(_q, e); this.age = 9; return this; }
    if (!way && this.age >= this.fade) { f.on = b.on; f.p.set(b.p.x, b.p.y, b.p.z); f.q.set(b.q.x, b.q.y, b.q.z, b.q.w); return this; }
    if (way && way.on === '' && b.on === '' && this.age >= this.fade) { const e = jerk(u); f.on = ''; f.p.set(way.p.x, way.p.y, way.p.z).lerp(_v.set(b.p.x, b.p.y, b.p.z), e); f.p.y += arc * Math.sin(Math.PI * e); f.q.set(way.q.x, way.q.y, way.q.z, way.q.w).slerp(_q.set(b.q.x, b.q.y, b.q.z, b.q.w), e); return this; }
    toRoot(b, this.body, _v, _q); f.on = 'root';
    if (way) { const e = jerk(u); toRoot(way, this.body, _w, _r); _v.lerpVectors(_w, _v, e); _v.y += arc / this.body.scale * Math.sin(Math.PI * e); _r.slerp(_q, e); _q.copy(_r); }
    if (this.age < this.fade) { const k = 1 - jerk(this.age / this.fade); _v.addScaledVector(this.fp, k); _r.identity().slerp(this.fq, k); _q.premultiply(_r); }
    // (between the ground and the body: told in the world, so that hips and back go along with the hands; near the body
    // in its own frame, or it would run after its own lean)
    if (way && (way.on === '' ? jerk(u) < 0.65 : b.on === '' && jerk(u) > 0.35)) { f.on = ''; this.body.root.localToWorld(_v); _q.premultiply(this.body.root.getWorldQuaternion(_r2)); }
    f.p.copy(_v); f.q.copy(_q); return this;
  }
  /** Its size. Say it before the place. */
  scaled(s: number) { this.size = s; this.f.s = s; return this; }
  /** Turned a little about its own middle, over and above its place (handling it, a knock). After the place. */
  turn(q: Quat) { this.f.q.multiply(_r.set(q.x, q.y, q.z, q.w)); return this; }
  /** Not drawn: until the touch the island's own drawing is the thing. */
  unseen(on = true) { this.ghost = on; return this; }
  /** A point of the thing in the world now (an edge, an end), as the job counts it. */
  point(p: V3, out = new THREE.Vector3()) { const f = this.f; out.set(p.x, p.y, p.z).multiplyScalar(f.s).applyQuaternion(f.q).add(f.p); if (f.on) this.body.node(f.on)?.localToWorld(out); return out; }
  /** Drawn where it leads, after the reach. */
  draw() {
    const f = this.f, n = this.node, o = f.on ? this.body.node(f.on) : null; n.position.copy(f.p); n.quaternion.copy(f.q);
    if (o) { o.localToWorld(n.position); n.quaternion.premultiply(o.getWorldQuaternion(_r)); }
    n.scale.setScalar(f.s); n.visible = !this.ghost; this.shown = true; n.updateMatrixWorld(true); const r = this.body.root; this.lp.copy(n.position); r.worldToLocal(this.lp); this.lq.copy(n.quaternion).premultiply(r.getWorldQuaternion(_r).invert()); n.quaternion.multiply(this.ends); n.updateMatrixWorld(true);
  }
  /** It comes from here (another's hands): the difference dies out on its way to where it rides. */
  from(p: V3, q: Quat, giver: Id | '' = '') { this.giver = giver; const r = this.body.root; this.lp.set(p.x, p.y, p.z); r.worldToLocal(this.lp); this.lq.set(q.x, q.y, q.z, q.w).premultiply(r.getWorldQuaternion(_r).invert()); this.shown = true; this.last = 'given'; this.age = 0; return this; }
  /** A log given face to face has its ends the other way round in the taker's arms: which end is which is kept, or it would
   *  swing half round in his hands. Only the drawing is turned; the grips are the same from both ends. */
  private keepEnds(to: THREE.Quaternion) {
    if (!this.mesh || !LONG.has(this.kind)) return; let best = Math.abs(this.lq.dot(to)), f = -1;
    HALF.forEach((h, i) => { const d = Math.abs(_r.copy(this.lq).multiply(h).dot(to)); if (d > best + 0.05) { best = d; f = i; } }); if (f >= 0) { this.lq.multiply(HALF[f]); this.ends.copy(HALF[f]).invert(); }
  }
  hide() { if (this.shown) { this.ends.identity(); this.shown = false; this.node.visible = false; this.last = ''; this.given = 9; } }
}
/** A spot in the drawn body's own frame, as the body stood at the last update. */
function toRoot(s: Spot, body: Body, p: THREE.Vector3, q: THREE.Quaternion) {
  p.set(s.p.x, s.p.y, s.p.z); q.set(s.q.x, s.q.y, s.q.z, s.q.w); if (s.on === 'root') return;
  if (s.on) { const n = body.node(s.on); if (n) { n.localToWorld(p); q.premultiply(n.getWorldQuaternion(_r2)); } }
  body.root.worldToLocal(p); q.premultiply(body.root.getWorldQuaternion(_r2).invert());
}
const _r2 = new THREE.Quaternion();

/** A rope through points, hanging between them. Points are kept from the last update; the drawn skin is one buffer. */
export class Rope {
  static readonly N = 40; static readonly K = 5;
  readonly mesh: THREE.Mesh; asked = false; private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private pts: THREE.Vector3[] = Array.from({ length: Rope.N + 1 }, () => new THREE.Vector3());
  private way: V3[] = []; private sag: number[] = []; private n = 0; r = 0.011;
  constructor(mat: THREE.Material) {
    const { N, K } = Rope, g = new THREE.BufferGeometry(), idx: number[] = [];
    this.pos = new THREE.BufferAttribute(new Float32Array((N + 1) * K * 3), 3); this.nor = new THREE.BufferAttribute(new Float32Array((N + 1) * K * 3), 3); g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((N + 1) * K * 2), 2));
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; idx.push(a, a + K, b, b, a + K, b + K); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.castShadow = true;
    for (let i = 0; i < 8; i++) { this.way.push({ x: 0, y: 0, z: 0 }); this.sag.push(0); }
  }
  /** Begin again, then add its points in order (world). sag: how far it hangs below the straight line on the way to that point. */
  start(p: V3) { this.asked = true; this.n = 0; return this.to(p, 0); }
  to(p: V3, sag = 0) { if (this.n < 8) { const w = this.way[this.n]; w.x = p.x; w.y = p.y; w.z = p.z; this.sag[this.n++] = sag; } return this; }
  draw() {
    this.mesh.visible = this.asked && this.n > 1; if (!this.mesh.visible) return;
    const { N, K } = Rope, legs = this.n - 1; let tot = 0; for (let i = 0; i < legs; i++) tot += Math.max(0.02, dist(this.way[i], this.way[i + 1]));
    let i0 = 0;
    for (let l = 0; l < legs; l++) {
      const a = this.way[l], b = this.way[l + 1], i1 = l === legs - 1 ? N : Math.min(N - (legs - 1 - l), Math.max(i0 + 1, Math.round(i0 + N * Math.max(0.02, dist(a, b)) / tot)));
      for (let i = i0; i <= i1; i++) { const u = (i - i0) / (i1 - i0); this.pts[i].set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - this.sag[l + 1] * 4 * u * (1 - u), a.z + (b.z - a.z) * u); }
      i0 = i1;
    }
    for (let i = 0; i <= N; i++) {
      _v.copy(this.pts[Math.min(N, i + 1)]).sub(this.pts[Math.max(0, i - 1)]); if (_v.lengthSq() < 1e-10) _v.set(0, 1, 0); _v.normalize();
      _w.set(0, 1, 0); if (Math.abs(_v.y) > 0.95) _w.set(1, 0, 0); _s.crossVectors(_v, _w).normalize(); _w.crossVectors(_s, _v);
      for (let j = 0; j < K; j++) { const c = Math.cos(j / K * 6.2832), s = Math.sin(j / K * 6.2832), nx = _s.x * c + _w.x * s, ny = _s.y * c + _w.y * s, nz = _s.z * c + _w.z * s, p = this.pts[i]; this.pos.setXYZ(i * K + j, p.x + nx * this.r, p.y + ny * this.r, p.z + nz * this.r); this.nor.setXYZ(i * K + j, nx, ny, nz); }
    }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true;
  }
}
const dist = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Chips, clods, sand, drips: one mesh of 64 for a resident, thrown at a touch, gone within two seconds. */
export class Bits {
  static readonly N = 64; readonly mesh: THREE.InstancedMesh; private p = new Float32Array(Bits.N * 3); private v = new Float32Array(Bits.N * 3); private t = new Float32Array(Bits.N).fill(9); private s = new Float32Array(Bits.N * 3); private floor = new Float32Array(Bits.N); private seed = new Float32Array(Bits.N); private next = 0; private hue = new THREE.Color();
  private wet = new Uint8Array(Bits.N);   // (drops: gone where they meet the water)
  constructor(mat: THREE.Material) { this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, Bits.N); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Bits.N * 3).fill(1), 3); }
  /** Throw n bits from p, mostly along dir, falling to the ground at floor. seed: a number that changes with each throw. */
  fly(n: number, p: V3, dir: V3, size: V3, color: number, floor: number, seed: number, spread = 0.8, water = false) {
    this.hue.set(color);
    for (let k = 0; k < n; k++) { const i = this.next; this.next = (i + 1) % Bits.N; const a = hk(seed, k * 5), b = hk(seed, k * 5 + 1), c = hk(seed, k * 5 + 2), e = 0.7 + 0.6 * hk(seed, k * 5 + 3);
      this.t[i] = 0; this.wet[i] = water ? 1 : 0; this.seed[i] = hk(seed, k * 5 + 4) * 6.28; this.floor[i] = floor; this.p[i * 3] = p.x; this.p[i * 3 + 1] = p.y; this.p[i * 3 + 2] = p.z;
      this.v[i * 3] = dir.x * e + (a - 0.5) * spread; this.v[i * 3 + 1] = dir.y * e + b * spread * 0.7; this.v[i * 3 + 2] = dir.z * e + (c - 0.5) * spread;
      this.s[i * 3] = size.x * e; this.s[i * 3 + 1] = size.y * e; this.s[i * 3 + 2] = size.z * e; this.hue.toArray(this.mesh.instanceColor!.array as Float32Array, i * 3); }
    this.mesh.instanceColor!.needsUpdate = true;
  }
  step(dt: number) {
    let any = false;
    for (let i = 0; i < Bits.N; i++) {
      const t = this.t[i] += dt, live = t < 1.8; any ||= live; const j = i * 3;
      if (live) { if (this.p[j + 1] > this.floor[i] + 0.006) { this.v[j + 1] -= 9.8 * dt * 0.8; this.p[j] += this.v[j] * dt; this.p[j + 1] = Math.max(this.floor[i] + 0.005, this.p[j + 1] + this.v[j + 1] * dt); this.p[j + 2] += this.v[j + 2] * dt; this.seed[i] += dt * 9; } else if (this.wet[i]) this.t[i] = 9; }
      const k = live && this.t[i] < 9 ? 1 - jerk((t - 1.2) / 0.6) : 0;
      _m.compose(_v.set(this.p[j], this.p[j + 1], this.p[j + 2]), _q.setFromEuler(_e.set(this.seed[i], this.seed[i] * 1.7, 0)), _s.set(this.s[j] * k, this.s[j + 1] * k, this.s[j + 2] * k)); this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.count = any ? Bits.N : 0; this.mesh.instanceMatrix.needsUpdate = any;
  }
}

/** The shapes a resident can hold, by name: from the island (its items and pieces) or from the tools' own file. */
export interface Library { shape(name: string): { geo: THREE.BufferGeometry; mat: THREE.Material; grips?: Grip[] } | null; tool(name: string): THREE.Object3D | null; /** the mesh of a shape as it is drawn on the island (made.ts) */ made?(name: string): THREE.Object3D }
/** What the whole island gives once, at load, before any actor is made (inside quietly). Without it things are only places with
 *  grips: enough for the tests. */
export interface Stock { lib: Library; names: readonly string[]; rope: THREE.Material; bits: THREE.Material }
let stock: Stock | null = null;
export const useStock = (s: Stock | null) => { stock = s; };
/** Size of what the tests hold without a drawing: length along x, height, depth. */
const BOX: Record<string, V3> = { wood: { x: 0.85, y: 0.12, z: 0.12 }, drift: { x: 0.3, y: 0.1, z: 0.12 }, shell: { x: 0.12, y: 0.05, z: 0.1 }, stone: { x: 0.24, y: 0.16, z: 0.2 }, coconut: { x: 0.22, y: 0.22, z: 0.22 }, plank: { x: 0.6, y: 0.05, z: 0.36 }, piece: { x: 0.09, y: 1.9, z: 0.09 }, post: { x: 0.11, y: 1.7, z: 0.11 }, long: { x: 0.08, y: 2.62, z: 0.08 }, grass: { x: 0.28, y: 0.9, z: 0.28 } };
const bare = (n: string) => { const b = BOX[n]; return b ? gripsOf(new THREE.BoxGeometry(b.x, b.y, b.z)) : []; };

export class JobProps implements Props, Places {
  readonly group = new THREE.Group(); private pool: Thing[] = []; readonly ropes: Rope[]; readonly bits: Bits; readonly wake: Wake; readonly clock = { dt: 0 };
  private meshes = new Map<string, THREE.Object3D>(); private grip = new Map<string, Grip[]>(); private veils = new Map<number, boolean>(); private main = '';
  readonly root: THREE.Object3D; private out = { p: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, kind: '', by: 'none' as 'hand' | 'world' | 'stand-in' | 'none' };
  /** What is looked at (gaze.ts): said by the job each update, the strongest wins. */
  readonly focus = { p: { x: 0, y: 0, z: 0 }, w: 0, share: 1, key: '' };
  /** Make inside quietly(). */
  constructor(readonly body: Body, readonly host: Host, slots = 8) {
    const s = stock, plain = s ? null : new THREE.MeshBasicMaterial();
    for (let i = 0; i < slots; i++) { const t = new Thing(body, this.clock); t.node.visible = false; this.pool.push(t); this.group.add(t.node); }
    this.ropes = [new Rope(s?.rope ?? plain!), new Rope(s?.rope ?? plain!)]; for (const r of this.ropes) this.group.add(r.mesh);
    this.bits = new Bits(s?.bits ?? plain!); this.group.add(this.bits.mesh); this.wake = new Wake(body, host, this.bits); this.group.add(this.wake.mesh); this.root = body.root;
    // (for each shape two copies: a log in the arms and a stand-in of another)
    if (s) for (const n of s.names) for (const c of ['', '#2']) { const g = s.lib.shape(n), o = g ? s.lib.made?.(n) ?? new THREE.Mesh(g.geo, g.mat) : s.lib.tool(n); if (!o) continue; o.traverse((m) => { m.castShadow = true; }); o.visible = false; this.meshes.set(n + c, o); this.group.add(o); this.grip.set(n, g ? g.grips ?? gripsOf(g.geo) : TOOL_GRIPS[n.split(':')[0]] ?? []); }
    else { for (const n of Object.keys(BOX)) this.grip.set(n, bare(n)); for (const n of Object.keys(TOOL_GRIPS)) this.grip.set(n, TOOL_GRIPS[n]); }
    this.group.traverse((m) => { m.raycast = () => {}; });
    // ('root' as a frame a hand can be sent in)
    if (!body.marks.root) Object.defineProperty(body.marks, 'root', { value: { name: 'root', node: body.root, rest: { p: O, q: Q1 }, limit: null, pole: null }, enumerable: false });
  }
  begin(dt: number) { this.clock.dt = dt; this.main = ''; this.focus.w = 0; for (const t of this.pool) { t.asked = false; t.ghost = false; t.size = 1; } for (const r of this.ropes) r.asked = false; for (const k of this.veils.keys()) this.veils.set(k, false); }
  /** The thing by that key, drawn as `shape`. Say where it is on the same line: it('held', 'wood').at('at_carry'). */
  it(key: string, shape: string): Thing {
    let t: Thing | undefined; for (const x of this.pool) if (x.key === key) { t = x; break; }
    if (!t) { for (const x of this.pool) if (!x.shown && !x.asked) { t = x; t.unseen(false); break; } t ??= this.pool[0]; t.key = key; t.hide(); }
    if (t.kind !== shape) { if (t.mesh) { t.mesh.visible = false; this.group.add(t.mesh); } const m = this.meshes.get(shape), m2 = m?.parent === this.group ? m : this.meshes.get(shape + '#2'); t.mesh = m2 ?? null; if (t.mesh) { t.mesh.position.set(0, 0, 0); t.mesh.quaternion.identity(); t.mesh.visible = true; t.node.add(t.mesh); } t.kind = shape; t.grips = this.grip.get(shape) ?? NONE; }
    if (key === 'held' && !t.shown && !t.asked) { const o = taken(this.body.id); if (o) t.from(o.p, o.q, o.from); }   // (what was held out to it is now its own)
    if (!this.main || key === 'held') this.main = key; return t;
  }
  shapeOf(key: string) { for (const t of this.pool) if (t.key === key && t.asked) return t.kind; return ''; }
  grips(shape: string): readonly Grip[] { return this.grip.get(shape) ?? NONE; }
  /** Is there a shape by that name? */
  known(shape: string) { return this.meshes.has(shape); }
  floor(x: number, z: number) { return this.host.ground(x, z); }
  has(key: string) { for (const x of this.pool) if (x.key === key && x.shown) return true; return false; }
  frame(key: string) { for (const x of this.pool) if (x.key === key && x.asked) return x.f; return null; }
  /** The island's own drawing of a lying thing hidden while ours stands for it (drawing only; let go by itself). */
  veil(item: number, on = true) { if (on) { if (!this.veils.has(item)) this.host.veil(item, true); this.veils.set(item, true); } }
  /** Look there (gaze.ts takes the strongest of an update). share: how much of it the head may take. */
  look(at: V3, w = 1, share = 1, key = '') { const f = this.focus; if (w <= f.w) return; f.w = w; f.share = share; f.p.x = at.x; f.p.y = at.y; f.p.z = at.z; f.key = key; }
  /** thing(key, shape): the same as `it` (a character's own door to its things). thing(id): what is held now, for the tests. */
  thing(id: string, shape: string): Thing; thing(id: Id): { p: V3; q: Quat; kind: string; by: 'hand' | 'world' | 'stand-in' | 'none' } | null;
  thing(id: string, shape?: string): any { if (shape !== undefined) return this.it(id, shape); for (const t of this.pool) if (t.key === this.main && t.asked) { const o = this.out, n = t.node; o.p.x = n.position.x; o.p.y = n.position.y; o.p.z = n.position.z; o.q.x = n.quaternion.x; o.q.y = n.quaternion.y; o.q.z = n.quaternion.z; o.q.w = n.quaternion.w; o.kind = t.kind; o.by = t.by; return o; } return null; }
  update(_s?: Snap, _h?: Hands) { for (const t of this.pool) if (t.asked) { t.draw(); if (t.given < GIVEN) leaves(t); } else t.hide(); for (const r of this.ropes) r.draw(); if (_s) this.wake.step(_s, this.clock.dt); this.bits.step(this.clock.dt); for (const [k, on] of this.veils) if (!on) { this.host.veil(k, false); this.veils.delete(k); } }
  /** A thing at its place at once, without its way from where it was shown before. */
  settle(key: string) { for (const t of this.pool) if (t.key === key) t.age = 9; }
  snap() { for (const t of this.pool) t.age = 9; }
  /** The lighter shapes of what has them, farther off (bodies.ts LEVELS). */
  level(far: boolean) { if (far === this.far) return; this.far = far; for (const o of this.meshes.values()) if (o.userData.mid) for (const c of o.children) if (/__(near|mid)$/.test(c.name)) c.visible = /mid$/.test(c.name) === far; }
  private far = false;
  each(f: (t: Thing) => void) { for (const t of this.pool) if (t.shown) f(t); }
}
/* ---------- from one to another (3.5) ---------- */
/** A thing held out to somebody: where it is now, and how long until the island gives it to him. */
export interface Passing { from: Id; kind: string; shape: string; size: number; p: V3; q: Quat; left: number; ready: number }
const passing = new Map<Id, Passing & { stale: number; since: number }>();
/** Said by the giver each update. */
export const passOn = (to: Id, o: Passing) => { passing.set(to, { ...o, stale: 0, since: -1 }); };
/** What is held out to it, if anyone does. */
export const passed = (id: Id): Passing | null => { const o = passing.get(id); return o && o.since < 0 && o.ready > 0.5 ? o : null; };
/** It has just become its own: where from, once. */
export const taken = (id: Id): Passing | null => { const o = passing.get(id); if (!o || o.stale > 1) return null; passing.delete(id); after.set(id, { t: 0, who: o.from, got: true }); after.set(o.from, { t: 0, who: id, got: false }); return o; };
/** How long both have hold of it after it has changed owners, and when it is all the way with the new one (s). */
export const BOTH = 0.32, GIVEN = 1.15;
const leaving = new Map<Id, { p: V3; q: Quat; t: number }>(), after = new Map<Id, { t: number; who: Id; got: boolean }>();
const leaves = (t: Thing) => { if (!t.giver) return; const n = t.node, o = leaving.get(t.giver); if (o) { o.p.x = n.position.x; o.p.y = n.position.y; o.p.z = n.position.z; o.q.x = n.quaternion.x; o.q.y = n.quaternion.y; o.q.z = n.quaternion.z; o.q.w = n.quaternion.w; o.t = t.given; } else leaving.set(t.giver, { p: { x: n.position.x, y: n.position.y, z: n.position.z }, q: { x: n.quaternion.x, y: n.quaternion.y, z: n.quaternion.z, w: n.quaternion.w }, t: t.given }); };
/** For the giver: where the thing is that it has just let another have, for as long as its own hands are still at it. */
export const leavingOf = (id: Id) => { const o = leaving.get(id), a = after.get(id); return o && a && !a.got && o.t < GIVEN ? o : null; };
/** What has just gone from one to another: seconds since, the other one, and which side of it this one is. Null after a while. */
export const lately = (id: Id) => after.get(id) ?? null;
export const forget = (id: Id) => { after.delete(id); leaving.delete(id); };
/** Offers grow old when nobody says them any more. */
export const agePassing = (from: Id, dt: number) => { const a = after.get(from); if (a && (a.t += dt) > 4) forget(from); for (const [k, o] of passing) if (o.from === from) { o.stale += dt; if (o.stale > 3) passing.delete(k); } };

const NONE: Grip[] = [];
/** The props a character is given, with all they can do (parts.ts always makes these). */
export const propsOf = (p: Props) => p as JobProps;

/* ---------- tools, until dot-dogu brings its own ---------- */
// y along the handle, the working edge toward +z, the origin at the lower hand's grip. grips: lower hand, upper hand.
const bar = (y: number, r = 0.014): Grip => ({ p: { x: 0, y, z: 0 }, along: { x: 0, y: 1, z: 0 }, out: { x: 0, y: 0, z: 1 }, r, as: 'bar' });
export const TOOL_GRIPS: Record<string, Grip[]> = {
  axe: [bar(0), bar(0.2)], hoe: [bar(0), bar(0.24)], hammer: [bar(0)], mallet: [bar(0)], sickle: [bar(0)], blade: [bar(0)],
  plane: [{ p: { x: 0, y: 0.05, z: 0 }, along: { x: 0, y: 0, z: -1 }, out: { x: 0, y: -1, z: 0 }, r: 0.02, as: 'bar' }], fork: [bar(0.7), bar(0.35)],
};
/** Where a tool's edge is, in its own frame: what must land on the mark. */
export const TOOL_EDGE: Record<string, V3> = { axe: { x: 0, y: 0.4, z: 0.075 }, hoe: { x: 0, y: 0.56, z: 0.15 }, hammer: { x: 0, y: 0.17, z: 0.05 }, mallet: { x: 0, y: 0.16, z: 0.055 }, sickle: { x: 0, y: 0.17, z: 0.1 }, blade: { x: 0, y: 0.13, z: 0.01 }, plane: { x: 0, y: 0, z: 0 } };
/** Plain tools from boxes and rods. Call inside quietly(). */
export function plainTools(wood: THREE.Material, iron: THREE.Material, pad: THREE.Material): Record<string, THREE.Object3D> {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; return o; };
  const rod = (r: number, y0: number, y1: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 8), m); o.position.y = (y0 + y1) / 2; return o; };
  const g = (...a: THREE.Object3D[]) => { const o = new THREE.Group(); o.add(...a); return o; };
  const out: Record<string, THREE.Object3D> = {
    axe: g(rod(0.013, -0.06, 0.42, wood), box(0.022, 0.075, 0.1, 0, 0.385, 0.03, iron)), hoe: g(rod(0.013, -0.08, 0.56, wood), box(0.1, 0.012, 0.15, 0, 0.55, 0.075, iron, 0.25)),
    hammer: g(rod(0.012, -0.05, 0.16, wood), box(0.034, 0.036, 0.095, 0, 0.17, 0.0, iron)), mallet: g(rod(0.013, -0.05, 0.12, wood), box(0.07, 0.075, 0.12, 0, 0.16, 0, wood)),
    plane: g(box(0.055, 0.045, 0.2, 0, 0.0225, 0, wood), box(0.03, 0.02, 0.05, 0, 0.053, 0.05, iron), rod(0.013, 0.04, 0.075, wood)), blade: g(rod(0.013, -0.05, 0.05, wood), box(0.004, 0.13, 0.026, 0, 0.11, 0, iron)),
  };
  { const c = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.007, 5, 14, 3.4), iron); c.rotation.set(0, Math.PI / 2, 0); c.position.set(0, 0.13, 0.07); out.sickle = g(rod(0.013, -0.05, 0.08, wood), c); }
  out.fork = makeFork(wood, iron, pad);
  return out;
}
/** Four rods one inside the next, .55 m closed and 2.0 m open, with a wide padded fork. Its foot is at the origin. */
export function makeFork(wood: THREE.Material, iron: THREE.Material, pad: THREE.Material) {
  const o = new THREE.Group(), n = 4, l = 0.52; o.name = 'fork';
  for (let i = 0; i < n; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.019 - i * 0.0035, 0.019 - i * 0.0035, l, 10), i % 2 ? iron : wood); s.geometry.translate(0, l / 2, 0); s.name = 's' + i; o.add(s); const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0225 - i * 0.0035, 0.0225 - i * 0.0035, 0.025, 10), iron); ring.position.y = l - 0.012; if (i < 3) s.add(ring); }
  const head = new THREE.Group(); head.name = 'head'; o.add(head);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 8, 16, Math.PI), pad); arc.rotation.z = Math.PI; arc.position.y = 0.075; head.add(arc);
  for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), pad); tip.position.set(s * 0.075, 0.08, 0); head.add(tip); }
  return o;
}
export const FORK_SHUT = 0.55, FORK_OPEN = 2.0;
/** Slide the fork's parts so that its cradle stands `len` above its foot. */
export function forkLength(o: THREE.Object3D | null, len: number) {
  if (!o) return; const l = Math.max(FORK_SHUT, Math.min(FORK_OPEN, len)), k = (l - FORK_SHUT) / (FORK_OPEN - FORK_SHUT);
  for (const c of o.children) { const i = c.name[0] === 's' ? +c.name[1] : 3; c.position.y = c.name === 'head' ? l : k * (FORK_OPEN - FORK_SHUT) * i / 3 + (i ? 0.01 * i : 0); }
}
export { noise };
