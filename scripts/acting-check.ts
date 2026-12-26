// The acting held to its tests (docs/proposals/look-acting/DESIGN.md 6.1), without drawing: the real Actor on the joints of
// the body, over scenes, at 60, 30 and 20 steps a second and with updates left out.
//   npx tsx --import ./scripts/node-assets.mjs scripts/acting-check.ts [resident] [part of a scene's name] [-v]
// T1 hand to thing, T3 feet, T4 ground, T5 limits and knees, T6 work point, T7 no pops, T8 no draws and no garbage, T12 the
// same at any rate; the parts of others add theirs in scripts/fixtures/acting/<resident>.ts (scenes) and tests.ts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import type { Character, Host, Id } from '../src/robots/acting/types';
import { IDS, rigOf, type Body } from '../src/robots/acting/rig';
import { jointsOf } from './fixtures/acting/joints';
import { Actor } from '../src/robots/acting/actor';
import { makeParts } from '../src/robots/acting/parts';
import { World, sharedScenes, type Scene } from './fixtures/acting/shared';
import { quietly } from '../src/render/model-file';
import { dot } from '../src/robots/acting/dot';
import { lantern } from '../src/robots/acting/lantern';
import { rakko } from '../src/robots/acting/rakko';
import { kame } from '../src/robots/acting/kamemaru';

export const CAST: Record<Id, Character> = { dot, lantern, rakko, kame };
const args = process.argv.slice(2), loud = args.includes('-v'), who = args.find((a) => (IDS as readonly string[]).includes(a)) as Id | undefined, part = args.filter((a) => a !== who && a !== '-v')[0];
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), TRACE = process.env.TRACE?.split('-').map(Number), ALL = !!process.env.ALL; let fast = '';   // (ALL=1: every failure, not the first of each test in a scene; TRACE=0.5-2: every frame of those seconds, the feet as seen from the body in cm, the fastest joint)
interface Bad { test: string; scene: string; what: string }
const bad: Bad[] = []; let ran = 0;
// (T7 for limbs that walk, from the real bodies' lengths and the island's speeds: Dot's legs are .26 m and he goes .6 m/s, 2.6 steps a second;
// Rakko's are .15 m at .35 m/s; Kamemaru's flippers row 1.5 rad in the .8 s his pace leaves. Everything else keeps the design's ceiling.)
const LEGS_SPIN: Partial<Record<Id, RegExp>> = { dot: /Thigh|Shin|Foot|Toe/, rakko: /Arm|Elbow|Paw|Thigh|Knee|Foot/, kame: /Front|Wrist|Back/ }, LEGS_FAST: Partial<Record<Id, number>> = { dot: 18, rakko: 22, kame: 5.5 };
const LIMIT = { gripBest: 0.01, gripWorst: 0.02, slip: 0.005, slipWorst: 0.01, sole: 0.01, spin: { dot: 14, lantern: 14, rakko: 14, kame: 3 } as Record<Id, number>, jerk: 0.025, sameRate: 0.015 };

export function makeActor(id: Id, host: Host) { return quietly(() => { const body = rigOf(jointsOf(id), id); return { body, actor: new Actor(CAST[id], body, host, makeParts(CAST[id], body, host)) }; }); }

function run(sc: Scene, rate: number, gaps = false) {
  const w = new World(sc), { body, actor } = makeActor(sc.id, w.host), dt0 = 1 / rate, id = sc.id, note = (test: string, what: string) => { if (!sc.skip?.[test] && (ALL || !bad.some((b) => b.test === test && b.scene === `${id} ${sc.name} @${rate}${gaps ? ' gaps' : ''}`))) bad.push({ test, scene: `${id} ${sc.name} @${rate}${gaps ? ' gaps' : ''}`, what }); };
  const watch = Object.values(body.marks).map((m) => m.node as THREE.Object3D), joints = Object.values(body.joints).map((j) => ({ n: j.node as THREE.Object3D, name: j.name, limit: j.limit }));
  const at = watch.map(() => [V(), V(), V()]), q = joints.map(() => new THREE.Quaternion()), knee = body.legs.map(() => V()), held = body.legs.map(() => V()), wasDown = body.legs.map(() => false); let frames = 0, slips = 0, downs = 0, touch = 0, touchBad = 0, worst = 0, seed = 7, acc = 0, still = 0, wasGoing = false, offMax = 0;
  const poses: { key: string; p: THREE.Vector3[] }[] = []; let lastStep = -1; const p = V(), r = V(), up = V(), qb = new THREE.Quaternion(), inv = new THREE.Matrix4();
  const real = Math.random; let draws = 0; Math.random = () => { draws++; return real(); };
  try {
    while (!w.done && frames < 60 * rate) {
      const i0 = w.i; const frozen = loud ? JSON.stringify(w.snap) : ''; void frozen;
      w.step(dt0); for (const e of w.events) actor.event(e); acc += dt0; if (w.done) break;
      if (gaps) { seed = (seed * 16807) % 2147483647; if (seed % 3 === 0 && !w.snap.jump) continue; } const s = w.snap, keep = s.dt; s.dt = acc; const dt = acc; acc = 0;
      const before = `${s.x},${s.z},${s.head},${s.t},${s.spell},${s.holding}`; actor.update(s); if (before !== `${s.x},${s.z},${s.head},${s.t},${s.spell},${s.holding}`) note('T6', 'the snapshot was written to'); s.dt = keep;
      frames++; body.root.updateMatrixWorld(true); inv.copy(body.root.matrixWorld).invert(); const T = s.now.toFixed(2);
      // T1
      actor.parts.hands.goals.forEach((g, i) => { if (i > 1 || !g.claims) return; touch++; const m = actor.miss[i]; if (m > LIMIT.gripBest) touchBad++; if (m > worst) worst = m; if (m > LIMIT.gripWorst) note('T1', `hand ${i} ${(m * 100).toFixed(1)} cm from its grip at ${T} s (${s.kind} ${s.p.toFixed(2)})`); });
      // T3, T4: soles in the world while they bear
      let any = false;
      body.legs.forEach((L, i) => {
        const f = actor.planter.feet[i], on = actor.shown[20] > 0.99 && (L.spec.name[0] !== 'f' || body.legs.length < 4 || actor.shown[21] > 0.99), hand = body.arms.findIndex((a) => a.up === L.up), busy = hand >= 0 && actor.busy(hand);
        if (f.down) any = true; if (!L.bones || !on || busy || s.wet) { wasDown[i] = false; return; }
        L.mark.getWorldPosition(p); if (f.roll > 0) { const b = actor.planter.ball; p.sub(r.set(0, b * Math.sin(f.roll), b * (1 - Math.cos(f.roll))).applyAxisAngle(up.set(0, 1, 0), f.yaw).applyQuaternion(qb.setFromUnitVectors(up, f.n))); }   // (heel up: the ball of the foot is what stands)
        if (!f.down) { wasDown[i] = false; return; }
        if (wasDown[i]) { const d = Math.hypot(p.x - held[i].x, p.z - held[i].z); downs++; if (d > LIMIT.slip) slips++; if (d > LIMIT.slipWorst) note('T3', `${L.spec.name} slid ${(d * 100).toFixed(1)} cm at ${T} s`); } else { wasDown[i] = true; held[i].copy(p); }
        const g = p.y - w.host.ground(p.x, p.z); if (Math.abs(g) > LIMIT.sole) note('T4', `sole ${L.spec.name} ${(g * 100).toFixed(1)} cm over the ground at ${T} s`);
      });
      if (!any && !s.wet && id !== 'kame' && !actor.busy(0) && !actor.busy(1)) note('T3', `no foot down at ${T} s`);
      // T5: knees keep their side
      body.legs.forEach((L, i) => { if (!L.lo) return; L.lo.getWorldPosition(p).applyMatrix4(inv); L.up.getWorldPosition(r).applyMatrix4(inv); (L.end ?? L.mark).getWorldPosition(up).applyMatrix4(inv); const ax = up.sub(r).normalize(); p.sub(r); p.addScaledVector(ax, -p.dot(ax)); if (p.length() > 0.012) { p.normalize(); if (knee[i].lengthSq() > 0 && knee[i].dot(p) < Math.cos(0.7) && !s.jump) note('T5', `the knee of ${L.spec.name} went to another side at ${T} s (${(Math.acos(Math.min(1, knee[i].dot(p))) * 57.3).toFixed(0)} deg)`); knee[i].copy(p); } else knee[i].set(0, 0, 0); });
      for (const j of joints) if (j.limit) { const l = j.limit, inside = (x: number, y: number, z: number, m = 0.02) => x > l.min.x - m && x < l.max.x + m && y > l.min.y - m && y < l.max.y + m && z > l.min.z - m && z < l.max.z + m;
        // (three angles, or one turn about one axis: a hinge past 90 degrees reads as a half turn in three angles; a joint that lies outside its own range at rest counts from there)
        const r0 = body.joints[j.name].rest.q as THREE.Quaternion, e0 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().copy(r0), 'YXZ'), q = !inside(e0.x, e0.y, e0.z) ? new THREE.Quaternion().copy(body.joints[j.name].rest.q as THREE.Quaternion).invert().multiply(j.n.quaternion) : j.n.quaternion, e = new THREE.Euler().setFromQuaternion(q, 'YXZ'), m = q.w < 0 ? -1 : 1, n = Math.hypot(q.x, q.y, q.z), a = n < 1e-6 ? 2 : 2 * Math.atan2(n, q.w * m) * m / n;
        const bent = /^JFore/.test(j.name) ? new THREE.Euler().setFromQuaternion(q, 'XYZ') : e;   // (a forearm: bent at the elbow, then turned about its length)
        if (!inside(e.x, e.y, e.z) && !inside(q.x * a, q.y * a, q.z * a) && !inside(bent.x, bent.y, bent.z) && !inside(bent.x > 0 ? bent.x - Math.PI : bent.x + Math.PI, Math.PI - Math.abs(bent.y), Math.PI - Math.abs(bent.z))) note('T5', `${j.name} past its limit (${[q.x * a, q.y * a, q.z * a].map((v) => v.toFixed(2))}) at ${T} s`); }
      // T6
      const st = actor.stance, off = Math.hypot(st.ox, st.oz); offMax = Math.max(offMax, off); if (off > Math.max(st.cap, 0.35) + 0.01) note('T6', `${off.toFixed(2)} m from the island's point`);
      if (s.speed > 0.6 * w.snap.speed && s.speed > 0.05 && !s.jump) { const k = Math.hypot(st.vx, st.vz) / s.speed; if (frames > 3 && Math.abs(s.turn) < 0.3 && (k < 0.6 || k > 1.4)) note('T6', `goes at ${(k * 100).toFixed(0)}% of the island's pace at ${T} s`); }
      // T7
      if (s.jump) { at.forEach((a, i) => { watch[i].getWorldPosition(a[0]).applyMatrix4(inv); a[1].copy(a[0]); a[2].copy(a[0]); }); joints.forEach((j, i) => q[i].copy(j.n.quaternion)); still = 0; }
      else {
        fast = ''; let vm = 0; const k = (1 / 60) / dt; joints.forEach((j, i) => { const v = j.n.quaternion.angleTo(q[i]) / dt; if (v > vm) { vm = v; fast = `${j.name} ${v.toFixed(1)}`; } if (v > (LEGS_SPIN[id]?.test(j.name) && !(id === 'rakko' && (actor.busy(0) || actor.busy(1))) ? LEGS_FAST[id]! : LIMIT.spin[id]) && still > 2) note('T7', `${j.name} turns at ${v.toFixed(0)} rad/s at ${T} s (${s.act} ${s.kind} ${s.p.toFixed(2)})`); q[i].copy(j.n.quaternion); });
        if (rate === 60 && !gaps) at.forEach((a, i) => { const n = a[2]; watch[i].getWorldPosition(p).applyMatrix4(inv); const d2 = r.copy(p).addScaledVector(a[0], -2).add(a[1]).length(); if (d2 * k > LIMIT.jerk && still > 2) note('T7', `${watch[i].name} jerks ${(d2 * 100).toFixed(1)} cm at ${T} s (${s.act} ${s.kind} ${s.p.toFixed(2)})`); n.copy(a[1]); a[1].copy(a[0]); a[0].copy(p); });
      }
      if (TRACE && rate === 60 && !gaps && s.now >= TRACE[0] && s.now <= TRACE[1]) console.log(T, s.act, 'go', s.speed.toFixed(2), 'v', Math.hypot(st.vx, st.vz).toFixed(2), 'turn', st.turn.toFixed(1), 'k', actor.planter.k.toFixed(2), 'top', p.setFromMatrixPosition(body.top.matrixWorld).y.toFixed(3), actor.planter.feet.map((f) => { const l = p.set(f.p.x - st.x, f.p.y, f.p.z - st.z).applyAxisAngle(UP, -st.head); return `${f.name}${f.down ? '_' : '^'}${f.timed ? 't' : ''}${f.v.toFixed(2)} ${(l.x * 100).toFixed(0)},${(l.y * 100).toFixed(0)},${(l.z * 100).toFixed(0)}`; }).join(' | '), fast);
      still++; void wasGoing; wasGoing = s.speed > 0.05;
      if (w.i !== lastStep) { lastStep = w.i; } if (i0 !== w.i || !w.done && w.snap.speed < 0.01 && w.snap.p > 0.985) poses.push({ key: `${i0}`, p: watch.map((o) => o.getWorldPosition(V()).applyMatrix4(inv)) });
    }
  } finally { Math.random = real; }
  if (draws) note('T8', `${draws} draws of Math.random`); if (touch && touchBad / touch > 0.05) note('T1', `${(100 * touchBad / touch).toFixed(0)}% of the touches over 1 cm, worst ${(worst * 100).toFixed(1)}`); if (downs && slips / downs > 0.02) note('T3', `${(100 * slips / downs).toFixed(0)}% of the bearing frames slid over 5 mm`);
  ran++; if (loud) console.log(`  ${id} ${sc.name} @${rate}${gaps ? ' gaps' : ''}: ${frames} frames, touches ${touch}, worst ${(worst * 100).toFixed(2)} cm, offset to ${offMax.toFixed(2)} m`);
  const last = new Map<string, THREE.Vector3[]>(); for (const x of poses) last.set(x.key, x.p); return last;
}

const load = async (id: Id): Promise<Scene[]> => { const f = `./fixtures/acting/${id === 'kame' ? 'kamemaru' : id}.ts`; return existsSync(new URL(f, import.meta.url)) ? (await import(f)).scenes ?? [] : []; };
const t0 = Date.now();
for (const id of who ? [who] : IDS) {
  const scenes = [...sharedScenes(id), ...await load(id)].filter((s) => !part || s.name.includes(part));
  for (const sc of scenes) {
    const a = run(sc, 60), b = run(sc, 30); run(sc, 20); run(sc, 60, true);
    const names = Object.keys(rigOf(jointsOf(id), id).marks);
    if (!sc.skip?.T12) for (const [k, pa] of a) { const pb = b.get(k); if (!pb) continue; let far = 0; pa.forEach((v, i) => { if (!names[i].startsWith('at_sole') && !names[i].startsWith('at_foot')) far = Math.max(far, v.distanceTo(pb[i])); }); if (far > LIMIT.sameRate * 2) { bad.push({ test: 'T12', scene: `${id} ${sc.name}`, what: `at the end of step ${k} ${(far * 100).toFixed(1)} cm between 60 and 30 a second` }); break; } }
  }
}
// T8: the sums alone, for four
if (!part) {
  const all = IDS.map((id) => { const w = new World({ ...sharedScenes(id)[2], steps: [{ go: [0, 1e5] }] }); return { w, ...makeActor(id, w.host) }; });
  for (let i = 0; i < 3000; i++) for (const a of all) { a.w.step(1 / 60); a.actor.update(a.w.snap); }
  const gc = (globalThis as any).gc as undefined | (() => void); gc?.(); const h0 = process.memoryUsage().heapUsed, N = 20000, t = performance.now(); for (let i = 0; i < N; i++) for (const a of all) a.actor.update(a.w.snap); const ms = (performance.now() - t) / N; gc?.();
  const grown = (process.memoryUsage().heapUsed - h0) / 1e6; console.log(`four updates: ${ms.toFixed(3)} ms${gc ? `, the heap grew ${grown.toFixed(2)} MB over ${4 * N}` : ''}`);
  if (ms > 0.25) bad.push({ test: 'T8', scene: 'all', what: `${ms.toFixed(3)} ms for four` }); if (gc && grown > 1) bad.push({ test: 'T8', scene: 'all', what: `the heap grew ${grown.toFixed(1)} MB` });
}
for (const b of bad) console.log(`NG ${b.test}  ${b.scene}: ${b.what}`);
const by: Record<string, number> = {}; for (const b of bad) by[b.test] = (by[b.test] ?? 0) + 1;
console.log(`${ran} runs in ${((Date.now() - t0) / 1000).toFixed(1)} s; ${bad.length ? 'failed: ' + Object.entries(by).map(([k, n]) => `${k} ${n}`).join(', ') : 'all pass'}`);
// It does not all pass yet. What fails today is counted in known.json, test by test; the whole run fails when any count grows
// (or fewer runs were made), and says so when one has shrunk: then write the new counts with KNOWN=write, never larger ones.
const FILE = new URL('./fixtures/acting/known.json', import.meta.url), known: { runs: number; failures: Record<string, number> } | null = !who && !part && existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null;
if (process.env.KNOWN === 'write' && !who && !part) { writeFileSync(FILE, JSON.stringify({ runs: ran, failures: Object.fromEntries(Object.entries(by).sort()) }, null, 1) + '\n'); console.log('wrote', FILE.pathname); process.exit(0); }
if (!known) process.exit(bad.length ? 1 : 0);
const all = [...new Set([...Object.keys(known.failures), ...Object.keys(by)])].sort(), more = all.filter((k) => (by[k] ?? 0) > (known.failures[k] ?? 0)), fewer = all.filter((k) => (by[k] ?? 0) < (known.failures[k] ?? 0));
for (const k of fewer) console.log(`${k}: ${known.failures[k]} known failures, now ${by[k] ?? 0}. Better: KNOWN=write keeps it so`);
for (const k of more) console.log(`FAIL ${k}: ${known.failures[k] ?? 0} known failures, now ${by[k]}`);
if (ran < known.runs) console.log(`FAIL ${ran} runs, ${known.runs} before: scenes are missing`);
const worse = more.length > 0 || ran < known.runs;
console.log(worse ? 'FAIL: worse than what is known' : bad.length ? `no worse than what is known; ${bad.length} known failures remain (this is not a pass of the acting itself)` : 'all pass');
process.exit(worse ? 1 : 0);
