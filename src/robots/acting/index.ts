// The acting of the four on the island (docs/proposals/look-acting/DESIGN.md 1.2): their new bodies, moved after the island
// has decided everything. residents.ts tells it what happens (the taps of `Acting`) and answers its questions (land.ts);
// nothing is ever written back. The old models stay the bodies of record: posed as ever, unseen (`userData.record`).
// ?act=dot,rakko : only these get their new body (a look at one part's work, or to leave out one that fails).
import * as THREE from 'three';
import { loadModelFile, quietly } from '../../render/model-file';
import type { ItemKind } from '../items';
import type { Resident, Task } from '../residents';
import { Actor } from './actor';
import { loadBody, type Level, type NewBody } from './bodies';
import { dot, useStage } from './dot';
import { kame, heldOf, onHim, FIND_R } from './kamemaru';
import type { Land } from './land';
import { glow, lantern } from './lantern';
import { makeParts, type JobParts } from './parts';
import { plainTools, useStock, type Library } from './props';
import { rakko, rakkoHolds } from './rakko';
import { rigOf, type Body } from './rig';
import { Snapper, causeOf } from './snapshot';
import { CH, type Acting, type Character, type Ev, type EvKind, type Grip, type Host, type Id, type V3 } from './types';
import { emptyRecord } from './record';

const CAST: Readonly<Record<Id, Character>> = { dot, lantern, rakko, kame }, IDS: readonly Id[] = ['dot', 'lantern', 'rakko', 'kame'];
const asked = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('act') : null;
const wanted = (id: Id) => !asked || asked.split(',').includes(id);
/** Metres to the nearest eye at which a coarser body will do, and how often it is moved there. */
const NEAR = 7, MID = 35, FAR = 90;
/** Outcomes of a step, as the characters know them (types.ts EvKind). */
const OUT: Readonly<Record<string, EvKind>> = { 'no way': 'noway', 'nowhere to stand': 'nowhere' };
const TAKES = /^(gather|collect|fetch|find|seastone|wallfetch|woodtake|cut)$/;
/** How strongly each is felt (DESIGN.md 1.6). */
const SIZE: Partial<Record<EvKind, 0 | 1 | 2>> = { done: 0, got: 0, laid: 0, accepted: 0, note: 0, ashore: 0, intowater: 0, roof: 0, wornclear: 0, woke: 0, confirmed: 2, refuted: 2, first: 2, milestone: 2, alarm: 2, swell: 2, stormcall: 2, felled: 1, fitted: 1, raised: 1 };

export interface OnIsland extends Acting {
  readonly actors: ReadonlyMap<Id, Actor>; readonly bodies: ReadonlyMap<Id, NewBody>; readonly snaps: ReadonlyMap<Id, Snapper>; readonly settled: boolean;   // (settled: every body asked for is in, or has been given up)
  /** How many triangles and meshes the new bodies and their things draw now. */
  count(): { draws: number; tris: number; shadow: number };
}
interface One { id: Id; r: Resident; ch: Character; snap: Snapper; host: Host; body: NewBody; rig: Body; parts: JobParts; actor: Actor; beam: THREE.Mesh; beamAt: THREE.Object3D; record: ReturnType<typeof emptyRecord>; owed: number; turn: number; wet: number; extra: Extra | null; was: { holding: string; wet: boolean; wear: number; roof: boolean; tried: unknown }; late: { e: Ev; at: number }[]; dead: boolean }

export function makeActing(w: Land): OnIsland {
  const ready: Record<Id, boolean> = { dot: false, lantern: false, rakko: false, kame: false }, ones = new Map<Id, One>(), snaps = new Map<Id, Snapper>(), actors = new Map<Id, Actor>(), bodies = new Map<Id, NewBody>();
  const group = quietly(() => { const g = new THREE.Group(); g.name = 'acting'; w.group.add(g); return g; }); let now = 0; const told = new WeakSet<Task>(), before = new WeakMap<Task, string>();
  // one description of the island for all four (host.item by a small number: land.ts)
  const items = new Map<number, number>(); let itemsAt = -1; const rec = { x: 0, z: 0, ry: 0, s: 1, kind: '', by: '' };
  const itemOf = (n: number) => { if (itemsAt !== now) { itemsAt = now; items.clear(); w.items().forEach((it, i) => items.set(w.itemNumber(it.id), i)); } const i = items.get(n); return i === undefined ? null : w.items()[i]; };
  const byId = Object.fromEntries(w.list.map((r) => [r.id, r])) as Record<Id, Resident>;
  const host: Host = {
    ground: w.drawnFloor, water: w.water, free: w.free, ahead: (id, m, out) => snaps.get(id)!.ahead(m, out), shown: (id) => !!byId[id] && w.drawn(byId[id]),
    item: (n) => { const it = itemOf(n); if (!it) return null; rec.x = it.x; rec.z = it.z; rec.ry = it.ry; rec.s = it.s; rec.kind = it.kind; rec.by = it.by ?? ''; return { ...rec }; },
    slot: w.slot, next: w.next, sure: w.sure, run: w.run, weather: w.weather, sun: w.sun, thinking: (id) => w.thinking(byId[id]), stage: w.stage,
    veil: (n, on) => { const it = itemOf(n); if (it) { if (on) veiled.set(n, it.id); w.veil(it.id, on); } else { const id = veiled.get(n); if (id !== undefined) w.veil(id, false); } if (!on) veiled.delete(n); }, shiver: w.shiver,
  };
  const veiled = new Map<number, number>();
  for (const r of w.list) snaps.set(r.id as Id, new Snapper(r, w, host));

  /* ---------- what happens to them ---------- */
  function happen(id: Id, kind: EvKind, at?: V3, who?: Id, data?: string) {
    const o = ones.get(id); if (!o) return; const e: Ev = { kind, size: SIZE[kind] ?? 1, age: 0, at: at ? { x: at.x, y: at.y, z: at.z } : null, who: who ?? null, data };
    if (o.snap.s.hidden) { o.late.push({ e, at: now }); if (o.late.length > 4) o.late.shift(); } else o.actor.event(e);
  }
  /** What the island says of a resident only by a change of its own numbers. */
  function changes(o: One) {
    const r = o.r, s = o.snap.s, W = o.was; if (s.jump) { W.holding = r.holding; W.wet = r.wet; W.wear = r.wearLv ?? 0; W.roof = s.roofed; W.tried = r.tried; return; }
    if (r.tried !== W.tried) { W.tried = r.tried; const k = r.tried?.result; if (k && k !== 'done') happen(o.id, k as EvKind); }
    if (r.wet !== W.wet) { W.wet = r.wet; happen(o.id, r.wet ? 'intowater' : 'ashore'); }
    const lv = r.wearLv ?? 0; if (lv === 0 && W.wear > 0) happen(o.id, 'wornclear'); W.wear = lv;
    if (s.roofed !== W.roof) { W.roof = s.roofed; if (s.roofed && (s.rain > 0.2 || s.storm)) happen(o.id, 'roof'); }
    W.holding = r.holding;
  }

  /* ---------- the bodies ---------- */
  async function come(id: Id) {
    const r = byId[id]; if (!r || !wanted(id)) return;
    try {
      const body = await loadBody(id);
      quietly(() => {
        const ch = CAST[id], snap = snaps.get(id)!, rig = rigOf(body.root, id), parts = makeParts(ch, rig, host) as JobParts, actor = new Actor(ch, rig, host, parts), L = w.light[id];
        const beam = new THREE.Mesh(w.beamGeo[id], new THREE.MeshBasicMaterial({ color: L.c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.visible = false; beam.raycast = () => {};
        const beamAt = (rig.marks.at_light?.node ?? rig.marks.at_look.node) as THREE.Object3D, extra = id === 'rakko' || id === 'kame' ? new Extra(id, w) : null;
        body.root.visible = false; parts.props.group.visible = false; group.add(body.root, parts.props.group, beam); if (extra) group.add(extra.group);
        ones.set(id, { id, r, ch, snap, host, body, rig, parts, actor, beam, beamAt, record: emptyRecord(), owed: 0, turn: 0, wet: 0, extra, was: { holding: r.holding, wet: r.wet, wear: 0, roof: false, tried: r.tried }, late: [], dead: false });
        actors.set(id, actor); bodies.set(id, body);
      });
    } catch (e) { console.warn(`acting: ${id} keeps its old body —`, e); }
  }
  // (asked for at the first update, never while the island is being built: the loader lends chance a stream of its own while it
  // unpacks, and whatever of the building went on in between would draw from that one. scripts/acting-life-check.ts)
  const load = async () => { const dogu = wanted('dot') ? await loadModelFile(`${import.meta.env?.BASE_URL ?? './'}models/dot-dogu.glb`).then((g) => g.scene, (e) => { console.warn('acting: the plain tools —', e); return null; }) : null; stock(w, dogu); for (const id of IDS) await come(id); };
  let settled = false, begun: Promise<void> | null = null;
  function draw(o: One, dt: number, d: number) {
    const s = o.snap.s, B = o.body, lv = (d < (B.level === 0 ? NEAR * 1.15 : NEAR) ? 0 : d < (B.level <= 1 ? MID * 1.1 : MID) ? 1 : 2) as Level, every = d < MID ? 1 : d < FAR ? 2 : 4;
    o.owed += dt; if (!s.jump && (o.turn = (o.turn + 1) % every) !== 0) return false;
    s.dt = Math.min(o.owed, 0.25); o.owed = 0; if (lv !== B.level) B.show(lv);
    if (o.id === 'dot') useStage(o.parts.props);
    o.actor.update(s);
    // its light, its wet coat, its beam
    const S = B.skin, c = o.actor.shown; o.wet += ((s.wet || s.rain > 0.3 && !s.roofed ? 1 : 0) - o.wet) * (1 - Math.exp(-s.dt / (s.wet || s.rain > 0.3 ? 2 : 90))); S.uSkinWet.value = o.wet; S.uSkinWetY.value = s.wet ? w.water(s.x, s.z) : -99;
    if (o.id === 'lantern') { S.uShine.value = 0.35 + 0.65 * glow.ring; S.uRing.value.set(glow.ring, glow.up, glow.low, glow.disc); } else if (o.id === 'dot') S.uShine.value = Math.max(0.35, Math.min(1, 0.55 + 0.45 * s.lightK + c[CH.light]));
    o.beam.visible = s.lightK > 0.02; if (o.beam.visible) { o.beamAt.getWorldPosition(o.beam.position); o.beam.rotation.set(-(Math.PI / 2 - w.light[o.id].tilt), o.actor.ground.head, 0, 'YXZ'); (o.beam.material as THREE.MeshBasicMaterial).opacity = 0.07 * s.lightK; }
    o.extra?.draw(o); return true;
  }
  function gone(o: One, e: unknown) { console.warn(`acting: ${o.id} goes back to its old body —`, e); o.dead = true; ready[o.id] = false; o.record.give(); hide(o); ones.delete(o.id); actors.delete(o.id); bodies.delete(o.id); }
  const hide = (o: One) => { o.body.root.visible = o.parts.props.group.visible = o.beam.visible = false; if (o.extra) { o.extra.off(); o.extra.group.visible = false; } };

  return {
    ready, actors, bodies, snaps, get settled() { return settled; },
    update(dt, _ms, eyes) {
      begun ??= load().catch((e) => console.warn('acting:', e)).finally(() => { settled = true; });
      now += dt; for (const sn of snaps.values()) sn.take(dt, now);
      // (who hears whom: the other of a talk; round the fire, whoever speaks; else what is said to it)
      for (const a of snaps.values()) { let h = null; for (const b of snaps.values()) if (b !== a && b.s.line && (b.s.line.to === a.s.id || a.s.kind === 'fire' && a.s.arrived && b.s.kind === 'fire')) h = b.s.line; a.s.hears = h; }
      for (const o of [...ones.values()]) try {
        const s = o.snap.s; if (!ready[o.id] && !o.dead) { ready[o.id] = true; o.record.take(w.old(o.id)); s.jump = true; }
        else o.record.keep();
        o.body.root.visible = o.parts.props.group.visible = !s.hidden; if (o.extra) o.extra.group.visible = !s.hidden;
        if (s.hidden) { o.beam.visible = false; o.extra?.off(); o.owed = 0; changes(o); if (s.jump) o.actor.update(s); continue; }
        while (o.late.length) { const q = o.late.shift()!; if (now - q.at < 2) { q.e.age = now - q.at; o.actor.event(q.e); } }
        changes(o); let d = 1e9; for (const e of eyes) d = Math.min(d, Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z)); if (!eyes.length) d = 3;
        draw(o, dt, d);
        if (o.id === 'kame' && w.shade?.visible) { const g = o.actor.ground; w.shade.position.set(g.x, w.h(g.x, g.z) + 0.02, g.z); w.shade.rotation.z = -g.head; }
      } catch (e) { gone(o, e); }
    },
    before(r, tk) { before.set(tk, r.holding); },
    ended(r, tk, outcome, detail) {
      if (!tk || told.has(tk)) return; told.add(tk); const id = r.id as Id; if (!ones.has(id)) return;
      const had = before.get(tk), has = r.holding, k = tk.kind, at = { x: tk.x, y: w.h(tk.x, tk.z), z: tk.z };
      if (outcome === 'done') {
        if (TAKES.test(k) && had !== undefined && had === has) return happen(id, 'gone', at);
        if (k === 'forage' && !tk.data?.prey) return happen(id, 'empty', at);
        if (k === 'voyage' && detail) return happen(id, 'turnedback', at);
        if (k === 'give') { happen(id, 'handed', at, tk.data?.to); if (tk.data?.to) happen(tk.data.to, 'received', at, id); return; }
        if (had !== undefined && had !== has) return happen(id, has ? 'got' : 'laid', at, undefined, has || had);
        return happen(id, k === 'house' || k === 'place' ? 'fitted' : 'done', at);
      }
      if (outcome === 'interrupted' && k === 'sleep') return happen(id, 'woke');
      happen(id, OUT[outcome] ?? outcome as EvKind, at, undefined, detail);
    },
    saw(r) { if (r.act !== 'sleep') happen(r.id as Id, 'first'); },
    cause(r, why) { if (why) snaps.get(r.id as Id)!.cause = causeOf(why); },
    line(r, f, at, conv) { snaps.get(r.id as Id)!.say(f, at, conv); },
    mark(r, kind, at, who, data) { happen(r.id as Id, kind, at, who, data); },
    drawnHead(id, out) { const o = ones.get(id); if (!o || !ready[id] || o.snap.s.hidden) return false; o.actor.head(out); return true; },
    count() {
      let draws = 0, tris = 0, shadow = 0; group.updateWorldMatrix(true, false);
      group.traverseVisible((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry, n = (g.index ? Math.min(g.index.count, g.drawRange.count) : Math.min(g.attributes.position.count, g.drawRange.count)) / 3 * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1); if (!n) return; if ((m.material as THREE.Material).name === 'actor shadow') shadow += n; else { draws++; tris += n; } });
      return { draws, tris, shadow };
    },
  };
}

/* ---------- things in their hands, from the island's own shapes ---------- */
const side = (y: number, s: number, z = 0): Grip => ({ p: { x: 0, y, z }, along: { x: 0, y: 1, z: 0 }, out: { x: 0, y: 0, z: s }, r: 0.045, as: 'bar' });
const GRIPS: Readonly<Record<string, Grip[]>> = { piece: [side(0.32, -1, -0.045), side(-0.32, -1, -0.045)], post: [side(-0.28, -1, -0.055), side(0.02, -1, -0.055)] };
const TOOLS = ['hammer', 'mallet', 'axe', 'hoe', 'sickle', 'plane', 'blade'] as const;
function stock(w: Land, dogu: THREE.Object3D | null) {
  quietly(() => {
    const S = w.shapes, wood = S.wood, P = (hex: number, k = 0.2) => S.plain(hex, k), iron = P(0x59616a, 0.9), pad = P(0xc26a35), clay = P(0x8f6b4e, 0.1), bamboo = P(0x9aa35a, 0.4), bone = P(0xd8cba8), rope = P(0xb79a62, 0.05), leaf = P(0x5b8a48), slate = P(0x4a4f55, 0.4), bits = P(0xffffff, 0.05);
    const cyl = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n), G = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material; grips?: Grip[] }>();
    for (const k of ['wood', 'stone', 'coconut', 'shell'] as ItemKind[]) G.set(k, { geo: S.geo[k], mat: S.mat[k] });
    G.set('seastone', G.get('stone')!); G.set('drift', { geo: S.finds[1].geo, mat: S.finds[1].mat });
    G.set('piece', { geo: cyl(0.045, 0.045, 1.9, 8), mat: wood, grips: GRIPS.piece }); G.set('piece-short', { geo: cyl(0.045, 0.045, 0.8, 8).rotateZ(Math.PI / 2), mat: wood }); G.set('post', { geo: cyl(0.05, 0.06, 1.7, 8), mat: wood, grips: GRIPS.post }); G.set('long', { geo: cyl(0.035, 0.0385, 2.62, 8), mat: wood });
    G.set('plank', { geo: new THREE.BoxGeometry(0.6, 0.05, 0.36), mat: wood }); G.set('grass', { geo: S.grass, mat: S.grassM });
    G.set('bamboo', { geo: cyl(0.032, 0.032, 0.62, 10).rotateZ(Math.PI / 2), mat: bamboo }); G.set('pole', { geo: cyl(0.02, 0.022, 0.9, 8).rotateZ(Math.PI / 2), mat: bamboo }); G.set('jar', { geo: new THREE.LatheGeometry([[0.001, 0], [0.05, 0], [0.075, 0.05], [0.07, 0.1], [0.045, 0.125], [0.05, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 14), mat: P(0xa9683f, 0.1) }); G.set('pot', { geo: new THREE.LatheGeometry([[0.001, 0], [0.08, 0.005], [0.115, 0.07], [0.105, 0.14], [0.115, 0.155]].map(([x, y]) => new THREE.Vector2(x, y)), 16), mat: P(0x6e4a33, 0.1) });
    G.set('clay', { geo: new THREE.SphereGeometry(0.07, 12, 8).scale(1, 0.75, 1), mat: clay }); G.set('cord', { geo: new THREE.TorusGeometry(0.05, 0.012, 6, 16).rotateX(Math.PI / 2), mat: rope }); G.set('leaf', { geo: new THREE.SphereGeometry(0.13, 10, 5).scale(1, 0.06, 0.42), mat: leaf }); G.set('lantern-slate', { geo: new THREE.BoxGeometry(0.16, 0.012, 0.11), mat: slate });
    const plain = plainTools(S.wood2, iron, pad), own = new Map<string, THREE.Object3D>();
    // (Dot's own tools: the near shape is enough, a hand's length from a body that is itself near)
    if (dogu) for (const n of TOOLS) { const g = dogu.getObjectByName(n + '__near'); if (!g) continue; const o = new THREE.Group(); g.updateWorldMatrix(true, true); g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { const k = new THREE.Mesh(m.geometry, m.name.endsWith('wood') ? S.wood2 : m.name.endsWith('dot') ? pad : iron); m.matrix.decompose(k.position, k.quaternion, k.scale); o.add(k); } }); own.set(n, o); }
    const lib: Library = { shape: (n) => n === 'blade' ? null : G.get(n) ?? null, tool: (n) => (own.get(n) ?? plain[n])?.clone() ?? null };
    void bone; useStock({ lib, names: [...G.keys(), 'fork', ...TOOLS], rope, bits });
  });
}

/** What Rakko has between its paws and Kamemaru on its neck: they say where it is (rakko.ts, kamemaru.ts), drawn here. */
class Extra {
  readonly group = new THREE.Group(); private things = new Map<string, THREE.Object3D>(); private veil = -1; private host: Host | null = null; private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private a = new THREE.Vector3(); private lie = new THREE.Vector3(); private lies: V3 = { x: 0, y: 0, z: 0 };
  constructor(readonly id: Id, w: Land) {
    const S = w.shapes, put = (k: string, geo: THREE.BufferGeometry, mat: THREE.Material, size = 1) => { const o = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.scale.setScalar(size); o.add(m); this.things.set(k, o); }, P = S.plain;
    if (id === 'rakko') {
      // (its paws are small: wide things are held at the size its arms go round)
      put('wood', S.geo.wood, S.mat.wood, 0.8); put('shell', S.geo.shell, S.mat.shell, 0.9); put('stone', S.geo.stone, S.mat.stone, 0.5); put('seastone', S.geo.stone, P(0xd6cfbd, 0.05), 0.5); put('coconut', S.geo.coconut, S.mat.coconut, 0.42); put('own', S.geo.stone, P(0x7d776e, 0.15), 0.32);
      put('piece', new THREE.CylinderGeometry(0.036, 0.036, 0.6, 10).rotateZ(Math.PI / 2), S.wood); put('post', new THREE.CylinderGeometry(0.045, 0.05, 1.6, 10).translate(0, 0.1, 0), S.wood); put('drift', S.finds[3].geo, S.finds[3].mat, 0.5);
      const ug = new THREE.IcosahedronGeometry(0.036, 3), a = ug.attributes.position; for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a, i), k = 1 + 0.35 * Math.pow(Math.abs(Math.sin(v.x * 260) * Math.sin(v.y * 260) * Math.sin(v.z * 260)), 0.5); a.setXYZ(i, v.x * k, v.y * 0.7 * k, v.z * k); } ug.computeVertexNormals(); put('urchin', ug, P(0x3b1736, 0.5));
      const crab = new THREE.Group(), cm = P(0xb04a2a, 0.5); crab.add(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.034, 0.013, 0.025), cm)); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.0035, 0.026, 3, 5), cm); m.position.set(s * 0.036, -0.004, (k - 1.5) * 0.011); m.rotation.set((k - 1.5) * 0.3, 0, s * (k ? 1.1 : 1.9)); crab.add(m); } this.things.set('crab', crab);
      const clam = new THREE.Group(), lm = P(0xcbbca4, 0.5); for (const s of [1, -1]) { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.034, 0.014, 0.027), lm); m.scale.y = s; m.position.z = 0.024; h.position.z = -0.024; h.name = s > 0 ? 'lid' : 'cup'; h.add(m); clam.add(h); } this.things.set('clam', clam);
    } else w.shapes.finds.forEach((f, i) => put('find' + i, f.geo, f.mat));
    for (const o of this.things.values()) { o.visible = false; o.traverse((m) => { m.raycast = () => {}; m.castShadow = true; }); this.group.add(o); }
  }
  off() { for (const o of this.things.values()) o.visible = false; if (this.veil >= 0) { this.host?.veil(this.veil, false); this.veil = -1; } }
  private set(k: string, on: string, p: V3, q: { x: number; y: number; z: number; w: number }, size: number, rig: Body) {
    const o = this.things.get(k); if (!o) return null; o.visible = true; this.p.set(p.x, p.y, p.z); this.q.set(q.x, q.y, q.z, q.w); const n = on ? rig.node(on) : null; if (n) { n.localToWorld(this.p); this.q.premultiply(n.getWorldQuaternion(new THREE.Quaternion())); }
    o.position.copy(this.p); o.quaternion.copy(this.q); o.scale.setScalar(rig.scale * (0.45 + 0.55 * size)); return o;
  }
  draw(o: One) {
    for (const x of this.things.values()) x.visible = false; const s = o.snap.s, rig = o.rig; this.host = o.host;
    if (this.id === 'rakko') {
      const h = rakkoHolds.held, st = rakkoHolds.stone, item = !s.holding && s.arrived && typeof s.data.item === 'number' ? s.data.item : -1;
      if (h.kind) { const m = this.set(h.kind, h.on, h.p, h.q, h.size, rig); if (m && h.kind === 'clam') m.getObjectByName('lid')!.rotation.x = -1.5 * h.open; }
      // (the one on the ground is hidden from the moment its paws have it)
      const v = h.kind && item >= 0 ? item : -1; if (v !== this.veil) { if (this.veil >= 0) o.host.veil(this.veil, false); if (v >= 0) o.host.veil(v, true); this.veil = v; }
      if (st.out > 0.02) this.set('own', 'at_hug', this.lies = { x: 0.05 * (1 - st.out), y: -0.055 - 0.05 * (1 - st.out), z: -0.005 - 0.02 * (1 - st.out) }, FLAT, 1, rig);
    } else {
      const h = heldOf(s), k = Math.max(0, s.findKind); if (!h || s.holding && s.holding !== 'drift') return; const r = FIND_R[k] ?? 0.1; onHim(rig, h.q, r, this.a);
      if (h.lies > 0) { const g = o.actor.ground; this.lie.set(s.tx + Math.sin(g.head) * 0.1 * h.push, o.host.ground(s.tx, s.tz) + r, s.tz + Math.cos(g.head) * 0.1 * h.push); this.a.lerp(this.lie, h.lies); }
      if (h.put > 0) { const q = o.host.slot('shelf', k); if (q) this.a.lerp(this.lie.set(q.at.x, q.at.y, q.at.z), h.put); }
      const n = this.things.get('find' + k); if (n) { n.visible = true; n.position.copy(this.a); n.quaternion.setFromAxisAngle(UP, o.actor.ground.head); if (k === 2) n.rotateZ(Math.PI / 2); }
    }
  }
}
const UP = new THREE.Vector3(0, 1, 0), FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
