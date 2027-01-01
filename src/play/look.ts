// The isle's pieces, holes and cords on the screen: read off world.isle and nothing told back. What rests is poured together, one draw for each
// stuff, and poured anew when something of it changes; what is carried, set, offered or falling has meshes of its own, blended between two steps.
//  - A piece that fell is played from `fell`: about the end that moves less, slow at first. Where it lies now it has lain since the step it gave.
//  - A piece offered to a place where it touches is drawn there, as it is. Where it touches nothing, or the hand does not reach, only its SHADE is there, dark and
//    thin, so that it is seen on pale sand, and the piece itself stays where it is: in the arms. Never more than that is shown.
//  - A real log of the beach stays the scenery's until it is first moved; then it is taken out there and drawn here, the same model, until it is cut.
import * as THREE from 'three';
import { quietly } from '../core/quietly';
import { look2Movers } from '../render/light2';
import type { Isle, Joint, Land, Piece, PieceId, Pose, V3 } from '../isle/types';
import { formKey, formOf, lash, OPEN, openOf, pit, woodOf, type Form, type Mat, type Part } from './shapes';
import { casterOf, empty, geoOf, meshOf, outline, pour, type Bulk } from './bulk';

/** The scenery's own logs (ocean/shore.ts): where each lies, and taking one out of it. */
export interface Logs { readonly list: readonly { x: number; z: number; m?: THREE.Matrix4 }[]; hide(i: number): void }
interface Own { key: string; group: THREE.Group; geos: THREE.BufferGeometry[]; }
interface One { x: Piece; key: string; first: Pose; was: Pose; now: Pose; since: number; own: Own | null; log: number; rel: THREE.Matrix4 | null }
const QUIET = 8;   // (steps a piece has to be still before it is poured in with the rest)
const same = (a: Pose, b: Pose) => a.p[0] === b.p[0] && a.p[1] === b.p[1] && a.p[2] === b.p[2] && a.q[0] === b.q[0] && a.q[1] === b.q[1] && a.q[2] === b.q[2] && a.q[3] === b.q[3];
const copy = (a: Pose): Pose => ({ p: [...a.p], q: [...a.q] });
export const along = (q: Pose['q']): V3 => [1 - 2 * (q[1] * q[1] + q[2] * q[2]), 2 * (q[0] * q[1] + q[2] * q[3]), 2 * (q[0] * q[2] - q[1] * q[3])];
export const pointOf = (x: Pose, s: number): V3 => { const u = along(x.q); return [x.p[0] + u[0] * s, x.p[1] + u[1] * s, x.p[2] + u[2] * s]; };
const ONE = new THREE.Vector3(1, 1, 1);

export function makeLook(group: THREE.Group, b: Bulk, land: Land, logs: Logs | null) {
  const root = quietly(() => new THREE.Group()), moving = quietly(() => new THREE.Group()), all = new Map<PieceId, One>(), forms = new Map<string, Form>(), gone = new Set<number>(); root.name = 'isle'; root.userData.decor = true; root.add(moving); group.add(root); look2Movers.add(moving);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), M = new THREE.Matrix4(), N = new THREE.Matrix4();
  let still: THREE.Object3D[] = [], word = '', aim: { id: PieceId; pose: Pose; touches: boolean } | null = null, lent: { id: PieceId; pose: Pose } | null = null, pale: Own | null = null;
  const form = (x: Piece, k: string) => { let f = forms.get(k); if (!f) { if (forms.size > 400) forms.clear(); forms.set(k, f = formOf(x)); } return f; };
  const mat4 = (p: Pose, m: THREE.Matrix4) => m.compose(A.set(...p.p), Q.set(...p.q).normalize(), ONE);
  const own = (x: Piece, key: string, faint: boolean): Own => quietly(() => {
    const g = new THREE.Group(), geos: THREE.BufferGeometry[] = [], f = form(x, key); g.matrixAutoUpdate = false; g.userData.decor = true;
    for (const q of f) { const geo = geoOf(q); geos.push(geo); g.add(meshOf(geo, b.of(q.mat, faint), faint ? (q.mat === 'pand' ? 0.3 : 0.4) : 0)); }
    if (b.cast && !faint) { const geo = geoOf(outline(f)); geos.push(geo); g.add(casterOf(geo, b.cast)); } moving.add(g); return { key, group: g, geos };
  });
  const drop = (o: Own | null) => { if (!o) return null; o.group.removeFromParent(); for (const g of o.geos) g.dispose(); for (const c of o.group.children) (c as THREE.InstancedMesh).dispose?.(); return null; };
  /** The beach's own model for a log not cut yet. */
  const beached = (x: One): Own => quietly(() => { const g = new THREE.Group(), s = b.log!.states.whole ?? Object.values(b.log!.states)[0]; g.matrixAutoUpdate = false; g.userData.decor = true; for (const p of s.near) { const o = meshOf(p.geo, b.of('drift')); o.setMatrixAt(0, N.copy(x.rel!).multiply(p.at ?? new THREE.Matrix4())); g.add(o); } if (b.cast) for (const p of s.shadow) { const o = casterOf(p.geo, b.cast); o.matrixAutoUpdate = false; o.matrix.copy(x.rel!).multiply(p.at ?? new THREE.Matrix4()); g.add(o); } moving.add(g); return { key: 'log', group: g, geos: [] }; });
  const logOf = (x: Piece) => { const m = /^drift@(-?[\d.]+),(-?[\d.]+)$/.exec(x.from); return m && logs ? logs.list.findIndex((l) => Math.hypot(l.x - +m[1], l.z - +m[2]) < 0.08) : -1; };
  const hide = (i: number) => { if (i >= 0 && !gone.has(i)) { gone.add(i); quietly(() => logs!.hide(i)); } };

  /** A rod that falls goes about the end that moves less; k runs as the square of the time. */
  function falling(x: Piece, t: number, out: THREE.Matrix4) {
    const f = x.fell!, k = Math.min(1, t) ** 2, h = x.shape === 'rod' ? x.len / 2 : 0, a0 = pointOf(f.pose, -h), a1 = pointOf(x.at.pose, -h), b0 = pointOf(f.pose, h), b1 = pointOf(x.at.pose, h), d = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), e = h && d(a0, a1) > d(b0, b1) ? 1 : -1, p0 = e < 0 ? a0 : b0, p1 = e < 0 ? a1 : b1;
    Q.set(...f.pose.q).normalize().slerp(R.set(...x.at.pose.q).normalize(), k); A.set(p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k).sub(B.set(e * h, 0, 0).applyQuaternion(Q)); return out.compose(A, Q, ONE);
  }
  /** The cord of a tie, in its own axes: y the way the contact pushes a, x along a. */
  function tied(j: Joint, isle: Isle): { f: Form; m: THREE.Matrix4 } | null {
    const a = isle.pieces[j.a], c = isle.pieces[j.b as string]; if (!a || !c) return null;
    const ua = along(a.at.pose.q), ub = along(c.at.pose.q), y = A.set(...j.n).normalize(), x = new THREE.Vector3(...ua); x.addScaledVector(y, -x.dot(y)); if (x.lengthSq() < 1e-4) return null; x.normalize(); const z = new THREE.Vector3().crossVectors(x, y), v = B.set(...ub), ang = Math.atan2(v.dot(z), v.dot(x));
    const at = (q: Piece) => { const u = along(q.at.pose.q), s = (j.p[0] - q.at.pose.p[0]) * u[0] + (j.p[1] - q.at.pose.p[1]) * u[1] + (j.p[2] - q.at.pose.p[2]) * u[2]; return q.shape === 'rod' ? (q.d0 + (q.d1 - q.d0) * (s / q.len + 0.5)) / 2 : q.d1 / 2; };
    return { f: lash(at(a), at(c), ang, j.tight, !!j.gave), m: new THREE.Matrix4().makeBasis(x, y.clone(), z).setPosition(...j.p) };
  }
  /** All that rests, in one draw for each stuff. */
  function pourAll(isle: Isle, rest: One[]) {
    const by = new Map<Mat, Part>(), q = (m: Mat) => by.get(m) ?? (by.set(m, empty(m)), by.get(m)!), lay = (f: Form, m: THREE.Matrix4) => { for (const p of f) pour(q(p.mat), p, m); };
    for (const o of rest) lay(form(o.x, o.key), mat4(o.x.at.pose, M));
    for (const j of Object.values(isle.joints)) if (j.kind === 'tie') { const t = tied(j, isle); if (t) lay(t.f, t.m); }
    for (const h of Object.values(isle.holes)) if (openOf(h) > OPEN) lay(pit(h.r, openOf(h), h.loose / 1.6e9 / (Math.PI * 1.2 * (h.r + 0.09) * 2), (x, z) => land.h(h.p[0] + x, h.p[2] + z) - h.p[1], h.id.length * 97 + Math.round(h.p[0] * 100)), M.makeTranslation(h.p[0], h.p[1], h.p[2]));
    quietly(() => {
      for (const o of still) { o.removeFromParent(); (o as THREE.Mesh).geometry.dispose(); (o as THREE.InstancedMesh).dispose?.(); } still = [];
      const cast = empty('sand'); for (const p of by.values()) if (p.i.length) { still.push(meshOf(geoOf(p), b.of(p.mat))); if (p.mat !== 'sand') pour(cast, p, M.identity()); }
      if (b.cast && cast.i.length) still.push(casterOf(geoOf(cast), b.cast)); for (const o of still) root.add(o);
    });
  }
  return {
    root,
    /** What is offered to a place: drawn there, and not in the hand. */
    offer(a: typeof aim) { aim = a; },
    /** A tool at its work is where the hand has it, for the picture alone. */
    lend(a: typeof lent) { lent = a; },
    /** After every step of the isle. */
    stepped(isle: Isle) {
      for (const id in isle.pieces) {
        const x = isle.pieces[id], o = all.get(id); if (!o) { const p = copy(x.at.pose), log = logOf(x); all.set(id, { x, key: formKey(x), first: p, was: p, now: p, since: -99, own: null, log, rel: null }); continue; }
        o.x = x; o.key = formKey(x); if (!same(o.now, x.at.pose)) { o.was = o.now; o.now = copy(x.at.pose); o.since = isle.tick; } else o.was = o.now;
      }
      for (const [id, o] of all) if (!isle.pieces[id]) { hide(o.log); drop(o.own); all.delete(id); }
    },
    /** Before every picture: k, how far between the last two steps (0..1). */
    draw(isle: Isle, k: number) {
      const rest: One[] = []; let w = '';
      for (const o of all.values()) {
        const x = o.x, fall = x.fell && isle.tick - 1 + k < x.fell.tick + x.fell.ticks, offered = aim?.id === x.id && aim.touches && x.at.on !== 'set';
        if (o.log >= 0 && !gone.has(o.log)) { const l = logs!.list[o.log]; if (!isle.taken[x.from] && o.since < 0 && x.at.on === 'ground' && !x.cut) continue; if (b.log && l.m && o.since >= 0) o.rel = mat4(o.first, new THREE.Matrix4()).invert().multiply(l.m); hide(o.log); }
        const whole = o.rel && !x.cut && !x.made, busy = fall || offered || lent?.id === x.id || x.at.on === 'held' || x.at.on === 'set' || isle.tick - o.since < QUIET || !!whole;
        if (!busy) { o.own = drop(o.own); rest.push(o); w += `${o.key}@${x.at.pose.p},${x.at.pose.q};`; continue; }
        const key = whole ? 'log' : o.key; if (o.own?.key !== key) { drop(o.own); o.own = whole ? beached(o) : own(x, key, false); } const g = o.own!.group;
        if (offered) mat4(aim!.pose, g.matrix); else if (lent?.id === x.id) mat4(lent.pose, g.matrix); else if (fall) falling(x, (isle.tick - 1 + k - x.fell!.tick) / Math.max(1, x.fell!.ticks), g.matrix);
        else g.matrix.compose(A.set(...o.was.p).lerp(B.set(...o.now.p), k), Q.set(...o.was.q).normalize().slerp(R.set(...o.now.q).normalize(), k), ONE); g.matrixWorldNeedsUpdate = true;
      }
      for (const j of Object.values(isle.joints)) if (j.kind === 'tie') w += `${j.id}${Math.round(j.tight * 8)}${j.gave ?? ''}`; for (const h of Object.values(isle.holes)) w += `${h.id}${h.deep.toFixed(2)}${Math.round(h.loose / 5e6)}`;
      if (w !== word) { word = w; pourAll(isle, rest); }
      const on = aim ? isle.pieces[aim.id]?.at.on : null, x = aim && (!aim.touches || on === 'set') ? all.get(aim.id) : null;   // (what the hand holds in its place stays there: another place is a shade)
       if (pale && pale.key !== x?.key) pale = drop(pale); if (x) { pale ??= own(x.x, x.key, true); mat4(aim!.pose, pale.group.matrix); pale.group.matrixWorldNeedsUpdate = true; }
    },
    /** Where a piece is drawn now, for the hands. */
    seen(id: PieceId, k: number): Pose | null { const o = all.get(id); if (aim?.id === id && aim.touches && o?.x.at.on !== 'set') return aim.pose; if (!o) return null; A.set(...o.was.p).lerp(B.set(...o.now.p), k); Q.set(...o.was.q).slerp(R.set(...o.now.q), k).normalize(); return { p: [A.x, A.y, A.z], q: [Q.x, Q.y, Q.z, Q.w] }; },
    tone: woodOf,
  };
}
export type Look = ReturnType<typeof makeLook>;
