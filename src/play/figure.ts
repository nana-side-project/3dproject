// The one who came: a plain wooden figure, whittled from what the beach gives (a turned float for a head, a pear-shaped trunk of drift wood, limbs of crooked
// branch, cord at the joints). And the other four trial bodies, as plain figures of their size and build, not as themselves. Posed from BodyState and
// from where the pieces are drawn; it decides nothing: where a body is, what it holds and how far its work is, the isle says. Look only.
// Its own axes: left +x, up +y, ahead +z, as the isle's. Hands close about what they hold by its thickness; a foot stays where it is set until it is lifted.
import * as THREE from 'three';
import { quietly } from '../core/quietly';
import { look2Movers } from '../render/light2';
import type { Act, BodySpec, BodyState, Isle, Land, Pose, V3 } from '../isle/types';
import { block, limb, peg, wrap, type Form, type Mat } from './shapes';
import { casterOf, empty, geoOf, meshOf, pour, type Bulk } from './bulk';
import { along, pointOf, type Look } from './look';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t: number) => t * t * (3 - 2 * t);
/** Lumps posed by hand each picture, poured into one mesh for each stuff. */
class Bones {
  private parts: { mat: Mat; from: number; n: number; p: Float32Array; q: Float32Array }[] = []; private set = new Map<Mat, { geo: THREE.BufferGeometry; part: ReturnType<typeof empty> }>(); private cast: THREE.BufferGeometry | null = null; private casts: [Mat, number, number][] = [];
  readonly group = new THREE.Group(); private ends: number[] = [];
  /** A lump's number. */
  add(f: Form): number { for (const q of f) { let s = this.set.get(q.mat); if (!s) this.set.set(q.mat, s = { geo: null!, part: empty(q.mat) }); const from = s.part.p.length / 3; pour(s.part, q, new THREE.Matrix4()); this.parts.push({ mat: q.mat, from, n: q.p.length / 3, p: new Float32Array(q.p), q: new Float32Array(q.n) }); } this.ends.push(this.parts.length); return this.ends.length - 1; }
  done(b: Bulk) {
    const all = empty('sand'); for (const [m, s] of this.set) { s.geo = geoOf(s.part); for (const k of ['position', 'normal', '_ao']) (s.geo.getAttribute(k) as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage); this.group.add(meshOf(s.geo, b.of(m))); this.casts.push([m, all.p.length, s.part.p.length]); pour(all, s.part, new THREE.Matrix4()); }
    if (b.cast) { this.cast = geoOf(all); (this.cast.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage); this.group.add(casterOf(this.cast, b.cast)); } this.group.userData.decor = true;
  }
  put(k: number, m: THREE.Matrix4) {
    const e = m.elements, sx = 1 / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1), sy = 1 / (e[4] ** 2 + e[5] ** 2 + e[6] ** 2 || 1), sz = 1 / (e[8] ** 2 + e[9] ** 2 + e[10] ** 2 || 1);
    for (let j = k ? this.ends[k - 1] : 0; j < this.ends[k]; j++) {
      const o = this.parts[j], g = this.set.get(o.mat)!.geo, P = g.getAttribute('position').array as Float32Array, N = g.getAttribute('normal').array as Float32Array, W = g.getAttribute('_ao').array as Uint8Array;
      for (let i = 0; i < o.n; i++) { const a = i * 3, t = (o.from + i) * 3, x = o.p[a], y = o.p[a + 1], z = o.p[a + 2], u = o.q[a] * sx, v = o.q[a + 1] * sy, w = o.q[a + 2] * sz, nx = e[0] * u + e[4] * v + e[8] * w, ny = e[1] * u + e[5] * v + e[9] * w, nz = e[2] * u + e[6] * v + e[10] * w, l = 1 / (Math.hypot(nx, ny, nz) || 1);
        P[t] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[t + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[t + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[t] = nx * l; N[t + 1] = ny * l; N[t + 2] = nz * l; const r = (o.from + i) * 4; W[r] = 127.5 + 127 * nx * l; W[r + 1] = 127.5 + 127 * ny * l; W[r + 2] = 127.5 + 127 * nz * l; }
    }
  }
  flush() { for (const s of this.set.values()) for (const k of ['position', 'normal', '_ao']) s.geo.getAttribute(k).needsUpdate = true; if (this.cast) { const P = this.cast.getAttribute('position'); for (const [m, at] of this.casts) (P.array as Float32Array).set(this.set.get(m)!.geo.getAttribute('position').array as Float32Array, at); P.needsUpdate = true; } }
}

/** How a figure of each way of carrying is built, as shares of its height (tall) or, for the long low ones, of its length. */
interface Build { legs: 2 | 4; hip: number; shoulder: number; wide: number; hipW: number; arm: number; head: number; headW: number; headH: number; thick: number; tone: [number, number, number]; kind: 'small' | 'square' | 'long' | 'domed' | 'table' }
const BUILD: Record<string, Build> = {
  newcomer: { legs: 2, hip: 0.405, shoulder: 0.705, wide: 0.128, hipW: 0.062, arm: 0.205, head: 0.885, headW: 0.235, headH: 0.19, thick: 0.050, tone: [1.16, 1.10, 1.02], kind: 'small' },
  dot: { legs: 2, hip: 0.36, shoulder: 0.66, wide: 0.165, hipW: 0.085, arm: 0.205, head: 0.855, headW: 0.33, headH: 0.25, thick: 0.060, tone: [0.98, 0.98, 1.0], kind: 'square' },
  rakko: { legs: 4, hip: 0.14, shoulder: 0.2, wide: 0.14, hipW: 0.12, arm: 0.12, head: 0.29, headW: 0.43, headH: 0.36, thick: 0.10, tone: [0.74, 0.66, 0.58], kind: 'long' },
  kame: { legs: 4, hip: 0.16, shoulder: 0.18, wide: 0.33, hipW: 0.28, arm: 0.2, head: 0.29, headW: 0.29, headH: 0.25, thick: 0.13, tone: [0.80, 0.80, 0.70], kind: 'domed' },
  lantern: { legs: 4, hip: 0.44, shoulder: 0.5, wide: 0.2, hipW: 0.19, arm: 0.2, head: 0.72, headW: 0.24, headH: 0.2, thick: 0.045, tone: [1.05, 0.93, 0.78], kind: 'table' },
};
/** What the hands have to do: a piece and a place along it for each hand, or a place in the air. */
interface Grip { at: THREE.Vector3; axis: THREE.Vector3; r: number }
interface Foot { at: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number; home: THREE.Vector3 }

export function makeFigure(group: THREE.Group, b: Bulk, land: Land, who: string) {
  const K = BUILD[who] ?? BUILD.newcomer, two = K.legs === 2, bones = quietly(() => new Bones()), dark: [number, number, number] = [0.10, 0.085, 0.07], t2: [number, number, number] = [K.tone[0] * 0.84, K.tone[1] * 0.82, K.tone[2] * 0.80], W: Mat = 'drift';
  const id = quietly(() => {
    const A = (f: Form) => bones.add(f), four = <T>(f: (k: number) => T) => Array.from({ length: K.legs }, (_, k) => f(k)), pair = <T>(f: (k: number) => T) => [f(0), f(1)];
    const o = {
      trunk: A(K.kind === 'small' ? limb(W, 0.86, 0.94, 0.62, K.tone, 0, 3, 16) : K.kind === 'square' ? block(W, 0.42, K.tone, 4) : K.kind === 'domed' ? block('bark', 0.9, [0.95, 0.92, 0.78], 5, 22, 14) : K.kind === 'table' ? block(W, 0.5, K.tone, 6) : limb(W, 0.7, 1, 0.66, K.tone, 0.03, 7, 14)),
      head: A(block(W, K.kind === 'square' ? 0.62 : 0.86, K.tone, 9, 18, 12)), band: A(wrap(2, 0.034, 3)), neck: A(peg(W, t2, 2)), yoke: two ? A(limb(W, 0.9, 1, 0.9, t2, 0, 15, 10)) : -1, collar: A(wrap(2, 0.022, 5)), belt: A(wrap(3, 0.03, 7)), eyes: pair(() => A(block('bark', 1, dark, 2, 8, 6))),
      thigh: four((k) => A(limb(W, 1, 0.84, 0.82, t2, 0.10 * (k % 2 ? 1 : -1), 11 + k))), shin: four((k) => A(limb(W, 0.82, 0.90, 0.66, t2, -0.08, 21 + k))), foot: four((k) => A(block(W, 0.6, t2, 31 + k, 10, 7))), knee: four((k) => A(wrap(2, 0.9, k))),
      upper: two ? pair((k) => A(limb(W, 0.92, 0.82, 0.78, t2, 0.07, 41 + k))) : [], fore: two ? pair((k) => A(limb(W, 0.80, 0.88, 0.62, t2, -0.08, 51 + k))) : [], elbow: two ? pair((k) => A(wrap(2, 0.9, k + 4))) : [], palm: two ? pair((k) => A(block(W, 0.55, t2, 61 + k, 10, 7))) : [],
      fingers: two ? pair(() => Array.from({ length: 11 }, (_, k) => A(peg(W, t2, k)))) : [], tail: K.kind === 'long' ? A(limb(W, 0.9, 0.8, 0.35, t2, 0.05, 71)) : -1, board: K.kind === 'table' ? A(block(W, 0.12, t2, 73, 16, 6)) : -1, posts: K.kind === 'table' ? pair((k) => A(peg(W, t2, k))) : [],
    }; bones.done(b); return o;
  });
  const g = bones.group; g.name = `figure ${who}`; group.add(g); look2Movers.add(g); g.position.y = -999;
  const M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), body = new THREE.Matrix4(), turn = new THREE.Matrix4(), inv = new THREE.Matrix4();
  const feet: Foot[] = Array.from({ length: K.legs }, () => ({ at: V(0, -999), from: V(), to: V(), t: 1, home: V() })), eye = V(), hands = [0, 1].map(() => ({ at: V(), axis: V(1), N: V(0, 1), F: V(0, 0, 1), curl: 0, r: 0.02, set: false }));
  let low = 0, lean = 0, lie = 0, swim = 0, ahead = V(), head = 0, time = 0, was = V(), vel = V(), first = true;
  const put = (k: number, m: THREE.Matrix4) => bones.put(k, m);
  /** A lump along a line: w across, d the other way, its front toward f. */
  const bar = (k: number, a: THREE.Vector3, c: THREE.Vector3, w: number, d = w, f: THREE.Vector3 = Z.set(0, 0, 1)) => { const y = Y.copy(c).sub(a), z = V().copy(f).addScaledVector(y, -f.dot(y) / (y.lengthSq() || 1)); if (z.lengthSq() < 1e-8) z.set(1, 0, 0).addScaledVector(y, -y.x / (y.lengthSq() || 1)); z.normalize(); X.crossVectors(y, z).normalize(); M.makeBasis(X.clone().multiplyScalar(w), y.clone(), z.multiplyScalar(d)).setPosition(a); put(k, M); };
  const lump = (k: number, c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, sx: number, sy: number, sz: number) => { M.makeBasis(x.clone().multiplyScalar(sx), y.clone().multiplyScalar(sy), z.clone().multiplyScalar(sz)).setPosition(c); put(k, M); };
  /** Where a joint between two lengths is, bent toward b. */
  const joint = (a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, bend: THREE.Vector3) => { const d = V().copy(c).sub(a), l = clamp(d.length(), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4), u = d.normalize(), x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), v = V().copy(bend).addScaledVector(u, -bend.dot(u)); return V().copy(a).addScaledVector(u, x).addScaledVector(v.lengthSq() > 1e-8 ? v.normalize() : V(0, 0, 1), h); };

  /** A hand with its palm against a round thing r thick about `at`, lying along axis; its fingers go round as far as their length lets them. */
  function hand(s: number, H: (typeof hands)[0], T: number) {
    const pt = 0.030 * T, pl = 0.060 * T, pw = 0.056 * T, N = H.N, F = H.F, R = H.r, c = V().copy(H.at).addScaledVector(N, -(R + pt / 2)); lump(id.palm[s], c, H.axis, N, F, pw, pt, pl * 1.08);
    const ring = (k0: number, n: number, off: number, sgn: number, seg: number, w: number, curl: number, start: number) => {   // (the fingers' middle line runs at R + w/2 about the thing's axis; opened, it runs straight on)
      const Rf = R + w * 0.5; let p = V().copy(c).addScaledVector(F, sgn * start).addScaledVector(H.axis, off).addScaledVector(N, pt * 0.12), a = Math.atan2(sgn * start, R + pt * 0.38);
      for (let i = 0; i < n; i++) { const step = 2 * Math.asin(clamp(seg / 2 / Rf, 0, 0.95)), round = a + step, tip = V().copy(H.at).addScaledVector(N, -Math.cos(round) * Rf).addScaledVector(F, Math.sin(round) * Rf * 1), way = V().copy(tip).addScaledVector(H.axis, off).sub(p); if (sgn < 0) { way.copy(H.at).addScaledVector(N, -Math.cos(round) * Rf).addScaledVector(F, -Math.sin(Math.abs(round)) * Rf).addScaledVector(H.axis, off).sub(p); } way.normalize().multiplyScalar(seg);
        const open = V().copy(F).multiplyScalar(sgn).addScaledVector(N, 0.25 + 0.22 * i).normalize().multiplyScalar(seg), q = V().copy(p).add(open.lerp(way, curl).normalize().multiplyScalar(seg)); bar(id.fingers[s][k0 + i], p, q, w * (1 - 0.08 * i), w * (1 - 0.08 * i), N); p = q; a = round; }
    };
    for (let f = 0; f < 3; f++) ring(f * 3, 3, (f - 1) * pw * 0.34, 1, 0.027 * T, 0.0175 * T, H.curl, pl * 0.5); ring(9, 2, (s ? -1 : 1) * pw * 0.12, -1, 0.027 * T, 0.019 * T, H.curl, pl * 0.42);
    return V().copy(c).addScaledVector(F, -pl * 0.56);   // (the wrist)
  }

  return {
    group: g, eye, build: K,
    /** Where its head, middle and feet are, for what is seen through before it. */
    marks: () => [eye.clone(), V(g.position.x, (eye.y + g.position.y) / 2, g.position.z), V(g.position.x, g.position.y + 0.12, g.position.z)],
    /** s the body, was/now where it was and is, k between them; the work point p and its axis if it is at a deed. */
    draw(s: BodyState, p: V3, want: number, dt: number, isle: Isle, me: string, look: Look, k: number) {
      const T = two ? s.spec.tall / 1.1 : s.spec.tall / 0.9, tall = s.spec.tall, H = tall, spec: BodySpec = s.spec, deed = isle.deeds[me], act: Act | null = deed?.act ?? null; time += dt; head = want;
      if (first) was.set(...p); vel.lerp(X.set(p[0] - was.x, 0, p[2] - was.z).divideScalar(Math.max(dt, 1e-3)), first ? 0 : clamp(dt * 12)); if (vel.length() > 3) vel.set(0, 0, 0); was.set(...p); const stood = p;
      // (it steps up to what its hands are at: the isle's hand reaches half a metre before the body, these arms are shorter. The picture only, under half a metre; the body is where it is)
      p = [p[0] + ahead.x, ahead.lengthSq() > 1e-6 && !s.lies && swim < 0.1 ? Math.max(p[1], p[1] + land.h(p[0] + ahead.x, p[2] + ahead.z) - land.h(p[0], p[2])) : p[1], p[2] + ahead.z];
      turn.makeRotationY(head); g.position.set(...p); g.updateMatrix(); inv.copy(turn).invert(); const local = (v: V3) => V(v[0] - p[0], v[1] - p[1], v[2] - p[2]).applyMatrix4(inv), dir = (v: V3) => V(...v).applyMatrix4(inv), speed = vel.length(), vl = vel.clone().applyMatrix4(inv), walk = clamp(speed / spec.walk);
      lie += (+s.lies - lie) * clamp(dt * 3.2); if (Math.abs(+s.lies - lie) < 0.004) lie = +s.lies; const deepAt = land.water(stood[0], stood[2]), wets = two && !s.lies ? clamp((deepAt / tall - 0.5) / 0.15) : 0; swim += (wets - swim) * clamp(dt * 3); if (swim < 0.01) swim = 0; const sw3 = ease(swim), L = Math.max(ease(lie), sw3), up = 1 - L;
      /* what the hands are for */
      const grips: (Grip | null)[] = [null, null], held = s.hold ? isle.pieces[s.hold] : null, pulled = s.drags ? isle.pieces[s.drags] : null, piece = (a: string) => (isle.pieces[a] ? look.seen(a, k) : null);
      const on = (q: Pose, r: number, t: number): Grip => ({ at: local(pointOf(q, t)), axis: dir(along(q.q)), r }), radius = (x: { shape: string; d0: number; d1: number; len: number }, t: number) => (x.shape === 'rod' ? (x.d0 + (x.d1 - x.d0) * (t / x.len + 0.5)) / 2 : 0.02);
      const shoulders = [1, -1].map((q) => V(q * K.wide * T, K.shoulder * H, 0)); let work: THREE.Vector3 | null = null, reach = 0;
      const both = (q: Pose, x: NonNullable<typeof held>) => {
        if (x.shape === 'bundle' || x.shape === 'plate' || x.shape === 'stone' || x.shape === 'cord' || x.shape === 'litter') {   // (flat: by its two sides, where they are nearest)
          const c = local(q.p), u = dir(along(q.q)), w = (x.shape === 'cord' ? 0.12 : x.len / 2) * 0.8, back = V(0, 0, -1).addScaledVector(u, u.z).normalize(), side = Math.sign(u.x) || 1, flat = x.shape === 'bundle' ? x.d0 / 2 - 0.035 : 0; if (x.shape === 'bundle') { const one = Math.min(w, 0.19 * T); [1, -1].forEach((h, i) => { grips[i] = { at: c.clone().addScaledVector(u, h * side * one).addScaledVector(back, flat), axis: u.clone(), r: 0.022 }; }); }
          else [1, -1].forEach((h, i) => { grips[i] = { at: c.clone().addScaledVector(u, h * side * w * 0.72), axis: V(0, 0, 1), r: Math.max(0.012, x.d1 / 2) }; }); return;
        }
        const end = x.len / 2 * 0.94, near = shoulders.map((h, i) => { const a = local(q.p), u = dir(along(q.q)); return clamp(V(h.x * 1.12, h.y - 0.16 * T, h.z + 0.1).sub(a).dot(u), -end, end) + (i ? 0 : 0); }), gap = 0.15 * T; if (Math.abs(near[0] - near[1]) < gap) { const m = clamp((near[0] + near[1]) / 2, -end + gap / 2, end - gap / 2), u = dir(along(q.q)), sg = Math.abs(u.x) > 0.3 ? Math.sign(u.x) : Math.sign(u.y) || 1; near[0] = m + sg * gap / 2; near[1] = m - sg * gap / 2; }
        for (const i of [0, 1]) grips[i] = on(q, radius(x, near[i]), near[i]);
      };
      if (two && !s.lies) {
        if (held) { const q = piece(s.hold!); if (q) both(q, held); } else if (pulled) { const q = piece(s.drags!); if (q) { const a = local(pointOf(q, -pulled.len / 2)), c = local(pointOf(q, pulled.len / 2)), e = a.lengthSq() < c.lengthSq() ? -1 : 1; [0.05, 0.16].forEach((d, i) => { const t = e * (pulled.len / 2 - d); grips[i] = on(q, radius(pulled, t), t); }); } }
        const swing = (f: number, w: number) => Math.sin(time * f) * w, at = (t: string, x: number): [Pose, number, number] | null => { const q = piece(t), o = isle.pieces[t]; return q && o ? [q, x, radius(o, x)] : null; };
        if (act) {
          if (act.do === 'snap') { const a = at(act.id, act.x); if (a) [1, -1].forEach((h, i) => { grips[i] = on(a[0], a[2], clamp(act.x + h * 0.13, -isle.pieces[act.id].len / 2, isle.pieces[act.id].len / 2)); }); }
          else if (act.do === 'cut' || act.do === 'point') { const x = isle.pieces[act.id], t = act.do !== 'point' ? act.x : (act.end ? 1 : -1) * (x ? x.len / 2 - 0.08 : 0), a = at(act.id, t); if (a) { const G = on(a[0], a[2], t), u = G.axis, v = V(0, 1, 0).addScaledVector(u, -u.y); if (v.lengthSq() < 0.05) v.set(0, 0, -1).addScaledVector(u, u.z); v.normalize(); const w = V().crossVectors(u, v).normalize(); work = G.at.clone();
            grips[0] = on(a[0], a[2], clamp(t + 0.17, -x.len / 2, x.len / 2)); const tool = held && held.id !== act.id ? held : Object.values(isle.pieces).filter((o) => o.edge && o.id !== act.id && o.at.on === 'ground' && Math.hypot(o.at.pose.p[0] - p[0], o.at.pose.p[2] - p[2]) < spec.r + spec.out + 0.3).sort((o, q2) => q2.edge! - o.edge!)[0] ?? null, r = tool ? tool.len / 2 * 0.75 : 0.04; const m = G.at.clone().addScaledVector(v, a[2] + r - (x.cut?.done ?? 0) * a[2] * 1.4 + 0.01 * Math.cos(time * 15)).addScaledVector(w, swing(7.5, 0.055)); grips[1] = { at: m, axis: w.clone(), r: Math.max(0.012, (tool?.d1 ?? 0.03) / 2) };
            if (tool) { const z = V().crossVectors(v, w).normalize(), y = z, q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v.clone().negate(), y, V().crossVectors(v.clone().negate(), y))).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, head)), c = m.clone().applyMatrix4(turn); look.lend({ id: tool.id, pose: { p: [c.x + p[0], c.y + p[1], c.z + p[2]], q: [q.x, q.y, q.z, q.w] } }); } } }
          else if (act.do === 'dig') { const a = local(act.at), d = isle.holes ? 0.06 : 0; work = a; const ph = time * 5; [1, -1].forEach((h, i) => { const q = Math.sin(ph + (i ? 0.5 : 0)); grips[i] = { at: a.clone().add(V(h * 0.045, 0.03 - d * (0.5 - 0.5 * q) + 0.07 * Math.max(0, -q), 0.05 * q)), axis: V(1, 0, 0), r: 0.02 }; }); }
          else if (act.do === 'pack') { const h = isle.holes[act.hole]; if (h) reach = 1; work = h ? local(h.p) : null; }
          else if (act.do === 'tie' || act.do === 'undo') { const j = Object.values(isle.joints).find((q) => (act.do === 'undo' ? q.id === act.joint : q.kind === 'tie' && ((q.a === act.a && q.b === act.b) || (q.a === act.b && q.b === act.a)))) ?? null; let c: THREE.Vector3 | null = j ? local(j.p) : null; if (!c && act.do === 'tie') { const a = piece(act.a), d = piece(act.b); if (a && d) { let best = 9; for (let i = -20; i <= 20; i++) { const q = pointOf(a, isle.pieces[act.a].len * i / 40), t = clamp(V(...q).sub(V(...d.p)).dot(V(...along(d.q))), -isle.pieces[act.b].len / 2, isle.pieces[act.b].len / 2), e = pointOf(d, t), l = Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]); if (l < best) { best = l; c = local([(q[0] + e[0]) / 2, (q[1] + e[1]) / 2, (q[2] + e[2]) / 2]); } } } }
            if (c) { work = c; [0, 1].forEach((i) => { const a = time * 3.4 + i * Math.PI; grips[i] = { at: c!.clone().add(V(Math.cos(a) * 0.075, Math.sin(a) * 0.075, -0.045)), axis: V(0, 0, 1), r: 0.007 }; }); } }
          else if (act.do === 'take' || act.do === 'raise' || act.do === 'press' || act.do === 'drag') { const x = isle.pieces[act.id], q = piece(act.id); if (x && q) { if (act.do === 'take') both(q, x); else { const e = act.end ? 1 : -1; [0.07, 0.22].forEach((d, i) => { const t = e * (x.len / 2 - Math.min(d, x.len * 0.3)); grips[i] = on(q, radius(x, t), t); }); } } }
          else if (act.do === 'push') { const q = piece(act.id); if (q) { const c = local(pointOf(q, 0)); [1, -1].forEach((h, i) => { grips[i] = { at: c.clone().add(V(h * 0.1, 0.05, 0)), axis: V(1, 0, 0), r: 0.03 }; }); } }
        }
        if (!(act && (act.do === 'cut' || act.do === 'point'))) look.lend(null);
      }
      /* how low and how far forward it has to bend to get there */
      const arm = (K.arm * 2 + 0.045) * T * 0.97, hipY = K.hip * H; let needLow = 0, needLean = 0;
      if (two) { const targets = grips.filter(Boolean) as Grip[]; let best = Infinity;
        // (of all ways to bend the one that brings the hands nearest, and of those the least bent: what is high is reached standing)
        if (targets.length) for (let q = 0; q <= 6; q++) for (let r = -2; r <= 8; r++) { const lo = q / 6 * 0.62, le = r * 0.15; let cost = lo * 0.25 + Math.abs(le) * 0.2; targets.forEach((t, i) => { const h = shoulders[i], y = hipY * (1 - lo) + (h.y - hipY) * Math.cos(le), z = (h.y - hipY) * Math.sin(le) + (le > 0.5 ? (le - 0.5) * 0.30 : -0.09 * lo) * T; cost += Math.max(0, Math.hypot(h.x - t.at.x, y - t.at.y, z - t.at.z) - arm - t.r * 0.3) * 12; }); if (cost < best - 1e-6) { best = cost; needLow = lo; needLean = le; } }
        const way = V(), t0 = targets.filter((t) => Number.isFinite(t.at.x)); for (const t of t0) way.add(V(t.at.x, 0, t.at.z).divideScalar(t0.length)); way.applyMatrix4(turn).add(ahead); const y = t0.reduce((a, t) => a + t.at.y, 0) / (t0.length || 1), sy = shoulders[0].y, near2 = y < hipY ? 0.34 * T : Math.sqrt(Math.max(0.01, arm * arm - (y - sy) ** 2)) * 0.8, go = t0.length && !s.lies && walk < 0.5 ? clamp(way.length() - near2, 0, 0.42) : 0; if (go > 0) way.setLength(go); else way.set(0, 0, 0); ahead.lerp(way, clamp(dt * 5)); if (ahead.length() < 0.002 && !go) ahead.set(0, 0, 0); if (held && walk > 0.1) needLean += 0.02; if (pulled) needLean += 0.16 * walk; }
      low += (needLow - low) * clamp(dt * 6); lean += (needLean + 0.05 * walk - lean) * clamp(dt * 6); if (first) { low = needLow; lean = needLean; }
      /* lying: on its back (the low ones on their bellies as ever) */
      const back = two ? 0.11 * T : 0; body.identity(); if (two && sw3 > 0) { const a = 1.32 * sw3, top = Math.min(deepAt, 0.7 * tall); body.makeRotationX(a).setPosition(0, sw3 * (top - 0.07 * T - hipY * Math.cos(a)), -sw3 * (hipY * Math.sin(a) + 0.08)); } else if (two && L > 0) body.makeRotationX(-Math.PI / 2 * L).setPosition(0, back * L, L * H * 0.47); const P = (v: THREE.Vector3) => v.applyMatrix4(body), D = (v: THREE.Vector3) => v.transformDirection(body);
      const bob = two ? Math.abs(Math.sin(time * speed * 9)) * 0.012 * walk * up : 0, breath = Math.sin(time * 1.7) * 0.003, hip = P(V(0, hipY * (1 - low * up) + bob, (lean > 0.5 ? (lean - 0.5) * 0.30 : -0.09 * low) * T * up)), cs = Math.cos(lean * up), sn = Math.sin(lean * up), side = D(V(1, 0, 0)), spine = D(V(0, cs, sn)), fore = D(V(0, -sn, cs)), from = (x: number, y: number, z: number) => hip.clone().addScaledVector(side, x).addScaledVector(spine, y).addScaledVector(fore, z);
      const sh = K.shoulder * H - hipY;
      /* the trunk and the head */
      const gaze = work ? clamp(Math.atan2(work.x, work.z), -0.6, 0.6) : 0, nod = sw3 > 0 ? -1.0 * sw3 : work ? clamp(0.55 - lean * 0.4, 0, 0.6) : low * 0.3;
      if (two) { bar(id.trunk, from(0, -0.075 * T, 0), from(0, sh + 0.055 * T, 0), (K.kind === 'small' ? 0.245 : 0.34) * T, (K.kind === 'small' ? 0.205 : 0.27) * T, fore); if (K.kind === 'square') lump(id.trunk, from(0, sh * 0.5, 0), side, spine, fore, 0.33 * T, (sh + 0.13) * T, 0.25 * T); lump(id.belt, from(0, 0.035 * T, 0), side, spine, fore, (K.kind === 'small' ? 0.238 : 1e-4) * T, 1, (K.kind === 'small' ? 0.20 : 1e-4) * T); }
      if (two) bar(id.yoke, from((K.wide + 0.022) * T, sh, 0), from(-(K.wide + 0.022) * T, sh, 0), 0.062 * T, 0.062 * T, fore);   // (a stick through its chest: the arms hang on it)
      const hx = D(V(Math.cos(gaze), 0, -Math.sin(gaze))), hz = V().copy(fore).applyAxisAngle(spine, gaze).applyAxisAngle(hx, sw3 > 0 ? nod : nod * up).normalize(), hy = V().crossVectors(hz, hx).normalize(); hx.crossVectors(hy, hz).normalize();
      const neckAt = two ? from(0, sh + 0.045 * T, 0.004) : V(), hd = two ? from(0, K.head * H - hipY + breath, 0.012 + 0.03 * nod) : V();
      if (two) { bar(id.neck, neckAt, hd, 0.075 * T, 0.075 * T, fore); lump(id.collar, neckAt.clone().addScaledVector(spine, 0.022 * T), side, spine, fore, 0.088 * T, 1, 0.088 * T); this.face(hd, hx, hy, hz, K.headW * T, K.headH * T, T); }
      else this.low(s, T, hipY, sh, walk, L);
      /* feet: each stays where it is set; lifted when the body has gone on from it */
      const lift = two ? 0.045 * T : 0.03 * T, far = two ? 0.15 * T : Math.min(0.14, hipY * 0.8), dur = Math.min(0.3, 0.62 * far * 2 / Math.max(speed, 0.15)), len = two ? 0 : spec.long;
      feet.forEach((f, i) => {
        const sx = i % 2 ? -1 : 1, front = i < 2 ? 1 : -1; f.home.set(sx * (two ? K.hipW * 1.12 * T : K.hipW * T * (K.kind === 'domed' ? 1.28 : 1.15)), 0, two ? 0.012 : front * len * (K.kind === 'long' ? 0.17 : K.kind === 'domed' ? 0.25 : 0.2)); const stomp = reach && act?.do === 'pack' && work; if (stomp && i === (Math.sin(time * 3.2) > 0 ? 0 : 1)) f.home.copy(work!).setY(0).add(V(sx * 0.03, 0, -0.02)).multiplyScalar(1);
        const w = f.home.clone().addScaledVector(vl, two ? dur * 0.5 + 0.02 : 0.1).applyMatrix4(turn).add(g.position); w.y = land.h(w.x, w.z); if (first || f.at.distanceTo(w) > 0.9) { f.at.copy(w); f.t = 1; }
        const mate = feet[two ? 1 - i : i ^ 1], off = Math.hypot(f.at.x - w.x, f.at.z - w.z), go = speed > 0.02 ? far : 0.06; if (f.t >= 1 && mate.t >= (two ? 1 : 0.9) && off > go && (two || feet[3 - i].t >= 1 || feet[3 - i].t < 0.3)) { const o = mate; if (o.t >= 1 && Math.hypot(o.at.x - o.to.x, o.at.z - o.to.z) >= 0) { f.t = 0; f.from.copy(f.at); } }
        if (f.t < 1) { f.t = Math.min(1, f.t + dt / dur); f.to.copy(w); f.at.lerpVectors(f.from, f.to, ease(f.t)); f.at.y += Math.sin(f.t * Math.PI) * lift * (stomp ? 2.2 : 1) * clamp(f.from.distanceTo(w) / 0.1, 0.35, 1); }
        const a = f.at.clone().sub(g.position).applyMatrix4(inv); if (two && L > 0) a.lerp(P(V(f.home.x, 0.03, 0.02 + sw3 * Math.sin(time * 5.5 + i * Math.PI) * 0.09)), L); const hipAt = two ? from(sx * K.hipW * T, 0, 0) : V(f.home.x * 0.86, hipY, f.home.z * 0.94), fh = (two ? 0.05 : 0.035) * T, ank = a.clone().addScaledVector(two ? D(V(0, 1, 0)) : UP, fh), l = (hipY - fh) * (two ? 0.535 : 0.62), kn = joint(hipAt, ank, l, l, two ? D(V(sx * 0.18, 0, 1)) : V(sx * 0.6, 0, K.kind === 'table' ? 0 : front * 0.8)), th = K.thick * T * (two ? 1.12 : 1.1);
        bar(id.thigh[i], hipAt, kn, th * 1.12, th * 1.12, fore); bar(id.shin[i], kn, ank, th * 0.96, th * 0.96, fore); const kd = V().copy(ank).sub(hipAt).normalize(); lump(id.knee[i], kn, side, kd, V().crossVectors(side, kd).normalize(), th * 1.02, 0.022 * T, th * 1.02);
        const tip = f.t < 1 && two ? Math.sin(f.t * Math.PI) * 0.35 : 0, fz = D(V(0, -tip, 1)).normalize(), fy = V().crossVectors(fz, side).normalize(), flat = K.kind === 'domed'; lump(id.foot[i], a.clone().addScaledVector(fy, fh * 0.5).addScaledVector(fz, (two ? 0.022 : 0.02) * T), side, fy, fz, (two ? 0.072 : flat ? 0.24 : 0.07) * T, fh, (two ? 0.135 : flat ? 0.40 : 0.11) * T);
      });
      /* arms and hands */
      if (two) hands.forEach((h, i) => {
        const sx = i ? -1 : 1, S = from(sx * K.wide * T, sh, 0), G = lie > 0.5 ? null : grips[i], J = clamp(dt * (act && act.do !== 'take' ? 16 : 9)), leg = feet[1 - i], sw = clamp(leg.at.clone().sub(g.position).applyMatrix4(inv).z / far, -1, 1) * 0.10 * walk * up;
        const at = V(), axis = V(1, 0, 0), N = V(), F = V(); let R = 0.03, curl = 0.32; const a = K.arm * T;
        if (G) { at.copy(G.at); axis.copy(G.axis).normalize(); R = G.r; curl = 1; if (axis.x * sx < -0.01 || (Math.abs(axis.x) < 0.01 && axis.y < 0)) axis.negate(); N.set(-sx * 0.45, at.y < S.y - 0.05 ? 0.9 : 0.25, 0.35).addScaledVector(axis, -(axis.x * -sx * 0.45 + axis.y * (at.y < S.y - 0.05 ? 0.9 : 0.25) + axis.z * 0.35)).normalize(); if (at.y < hipY * 0.55 && !(act?.do === 'tie')) { N.set(-sx * 0.25, -0.95, 0.1).addScaledVector(axis, -axis.dot(V(-sx * 0.25, -0.95, 0.1))).normalize(); } F.crossVectors(axis, N).normalize(); if (F.dot(V().copy(at).sub(S).add(V(0, 0, 0.1))) < 0) F.negate(); }
        else { at.copy(S).addScaledVector(spine, -a * 1.98 + 0.05 * L).addScaledVector(side, sx * 0.055 * T).addScaledVector(fore, 0.03 + sw - 0.10 * low); F.copy(spine).multiplyScalar(-1).addScaledVector(fore, 0.25).normalize(); N.copy(side).multiplyScalar(-sx).addScaledVector(F, side.dot(F) * sx).normalize(); axis.crossVectors(N, F).normalize(); at.addScaledVector(N, 0.03);
          if (sw3 > 0) { const c = time * 2.6, w = V().copy(S).addScaledVector(spine, a * (1.1 + 0.55 * Math.cos(c))).addScaledVector(side, sx * a * (0.7 + 0.6 * Math.sin(c))).addScaledVector(fore, a * 0.25); at.lerp(w, sw3); } }
        if (!h.set || first) { h.at.copy(at); h.N.copy(N); h.F.copy(F); h.axis.copy(axis); h.curl = curl; h.set = true; } else { const close = G && h.at.distanceTo(at) < 0.06 && !act ? 1 : J; h.at.lerp(at, close); h.N.lerp(N, J).normalize(); h.F.lerp(F, J).addScaledVector(h.N, -h.F.dot(h.N)).normalize(); h.axis.crossVectors(h.N, h.F).normalize(); h.curl += ((G && h.at.distanceTo(at) < 0.05 ? 1 : curl * (G ? 0.3 : 1)) - h.curl) * J; } h.r = G ? R : 0.03;
        // (never farther than the arm is long: what cannot be reached is not touched)
        const far2 = h.at.clone().sub(S), m = a * 2 + 0.055 * T; if (far2.length() > m) { h.at.copy(S).addScaledVector(far2.normalize(), m); }
        const wr = hand(i, h, T), el = joint(S, wr, a, a, D(V(sx * 0.75, -0.55, -0.6))), w = K.thick * T * 0.98; bar(id.upper[i], S, el, w * 1.08, w * 1.08, fore); bar(id.fore[i], el, wr, w * 0.94, w * 0.94, fore); const ed = V().copy(wr).sub(S).normalize(), ex = V().crossVectors(ed, fore).normalize(); lump(id.elbow[i], el, ex, ed, V().crossVectors(ex, ed), w * 1.0, 0.02 * T, w * 1.0);
      });
      g.matrixAutoUpdate = false; g.matrix.copy(turn).setPosition(g.position); g.matrixWorldNeedsUpdate = true; eye.copy(hd.lengthSq() ? hd : V(0, K.head * H, 0)).applyMatrix4(turn).add(g.position); bones.flush(); first = false;
    },
    /** A float for a head: wider than high, cord in the groove about it, two small holes bored for eyes. */
    face(c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, w: number, h: number, T: number) { lump(id.head, c, x, y, z, w, h, w * 0.92); lump(id.band, c.clone().addScaledVector(y, h * 0.24), x, y, z, w * (K.kind === 'square' ? 1e-4 : 0.895), 1, w * 0.92 * (K.kind === 'square' ? 1e-4 : 0.895)); for (const i of [0, 1]) { const q = i ? -1 : 1, dx = 0.185; lump(id.eyes[i], c.clone().addScaledVector(x, q * w * dx).addScaledVector(y, -h * 0.06).addScaledVector(z, w * 0.92 * 0.5 * (K.kind === 'square' ? 0.985 : Math.sqrt(1 - (dx * 2) ** 2) * 0.985)), x, y, z, 0.017 * T, 0.021 * T, 0.008 * T); } },
    /** The bodies on four legs: long, domed, or a table with a tray before it. */
    low(s: BodyState, T: number, hipY: number, sh: number, walk: number, L: number) {
      const l = s.spec.long, x = V(1, 0, 0), y = V(0, 1, 0), z = V(0, 0, 1), H = s.spec.tall, sway = Math.sin(time * 5) * 0.012 * walk, at = V(), w = K.headW * T, h = K.headH * T; void sh;
      if (K.kind === 'long') { bar(id.trunk, V(sway, hipY + 0.03, -l * 0.24), V(-sway, hipY + 0.07, l * 0.27), 0.60 * T, 0.50 * T, y); bar(id.tail, V(sway, hipY + 0.03, -l * 0.22), V(-sway * 3, 0.055, -l * 0.5), 0.17, 0.09, y); at.set(0, H * 0.76 - 0.03 * L, l * 0.405); bar(id.neck, V(0, hipY + 0.07, l * 0.22), at, 0.20, 0.20, y); }
      else if (K.kind === 'domed') { lump(id.trunk, V(0, hipY + H * 0.10, -l * 0.05), x, y, z, s.spec.r * 1.78, H * 1.14 - hipY * 0.2, l * 0.80); at.set(0, H * 0.56, l * 0.43); bar(id.neck, V(0, hipY + 0.10, l * 0.22), at, 0.12, 0.12, y); }
      else { lump(id.trunk, V(0, hipY + 0.07, -0.05), x, y, z, 0.42 * T, 0.17 * T, 0.46 * T); at.set(0, H - h * 0.5, -0.02); bar(id.neck, V(0, hipY + 0.1, -0.04), at, 0.085, 0.085, z); const [rx, ry, rz] = s.spec.rideAt; lump(id.board, V(rx, ry - 0.035, rz), x, y, z, 0.46 * T, 0.018, 0.27 * T); [1, -1].forEach((q, i) => bar(id.posts[i], V(q * 0.15, hipY + 0.02, 0.12), V(q * 0.15, ry - 0.045, rz + 0.06), 0.032, 0.032, y)); }
      bar(id.collar, at, at.clone().add(V(0, 1, 0)), 1e-4, 1e-4, z); lump(id.belt, V(0, hipY + 0.06, K.kind === 'long' ? l * 0.14 : -0.02), x, K.kind === 'long' ? z : y, K.kind === 'long' ? y : z, (K.kind === 'long' ? 0.60 : K.kind === 'domed' ? 0 : 0.425) * T, 1, (K.kind === 'long' ? 0.50 : K.kind === 'domed' ? 0 : 0.465) * T); this.face(at, x, y, z, w, h, T);
      eye.copy(at);
    },
  };
}
export type Figure = ReturnType<typeof makeFigure>;
