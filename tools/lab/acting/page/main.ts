// The film page: draws one film of tools/lab/acting, a frame at a time, at the command of film.cjs, with the real Actor and,
// where public/models holds it, the real body. See docs/proposals/look-acting/FILM.md.
import { drawHolds } from '../../../../src/robots/acting/held';
import * as THREE from 'three';
import { CH, type Character, type Host, type Id } from '../../../../src/robots/acting/types';
import { Actor } from '../../../../src/robots/acting/actor';
import { SPEC, rigOf, stickBody, type Body } from '../../../../src/robots/acting/rig';
import { makeParts, type JobParts } from '../../../../src/robots/acting/parts';
import { useStock } from '../../../../src/robots/acting/props';
import { people } from '../../../../src/robots/acting/state';
import { loadModelFile, quietly } from '../../../../src/render/model-file';
import { World, type Scene } from '../../../../scripts/fixtures/acting/shared';
import { CAST, OWN_SCENES } from 'virtual:cast';
import { bindProps, doll, LIFT, plainGesture, plainReact } from './dolls';
import { SHEETS } from './sheets';
import { FILMS, FROM_TESTS, type Film } from './scenes';
import { NAMES, furniture, geo, lib, matOf, mats, stage } from './world';

interface Opt { film: string; at: number; zoom: number; w: number; h: number; shade: boolean; side: number; slope: number; hz: number; stick: boolean; doll: boolean; grey: boolean; why: boolean }
interface One { id: Id; world: World; actor: Actor; parts: JobParts; body: Body; items: THREE.Mesh[] }
for (const [id, sc] of Object.entries(OWN_SCENES as Record<string, Scene[]>)) FROM_TESTS(id, sc);
useStock({ lib, names: NAMES, rope: mats.rope, bits: mats.bit });
const FILES: Record<Id, string> = { dot: 'dot', lantern: 'lantern', rakko: 'rakko', kame: 'kamemaru' };
let R3: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, st: ReturnType<typeof stage>, cast: One[] = [], film: Film, opt: Opt, T = 0, aim = new THREE.Vector3(), log: any[] = [], change: any = {}, group: THREE.Group, frozen: { one: number; mesh: THREE.Object3D }[] = [], lastItem: number[] = [];
const black = new THREE.MeshBasicMaterial({ color: 0 }), gone: Partial<Record<Id, string>> = {};

/** Dot's own file has no gestures and no reactions yet: plain ones stand in for them (drop this as soon as it has). */
const lent = (own: Character): Character => own.id !== 'dot' || own.signs.length ? own : { ...own, gesture: (g, age, s, c, h) => plainGesture('dot', g, age, s, c, h as never), react: (e, _s, c) => plainReact('dot', e, c) };
/** The body of a resident: its file, or sticks where there is none (or a joint is missing: said in the report). */
async function bodyOf(id: Id, o: Opt): Promise<THREE.Object3D> {
  if (!o.stick && !o.grey) try {
    const g = (await loadModelFile(`/models/${FILES[id]}.glb`)).scene; g.traverse((x: any) => { if (/__(mid|far|shadow)/.test(x.name)) x.visible = false; if (x.isMesh) { x.castShadow = true; x.frustumCulled = false; if (x.material?.transparent) x.castShadow = false; } }); quietly(() => graft(g, id)); quietly(() => rigOf(g, id)); return g;
  } catch (e) { gone[id] = String((e as Error).message ?? e); }
  return quietly(() => { const b = stickBody(id, (hex) => new THREE.MeshStandardMaterial({ color: o.grey ? 0x9a9a9a : hex, roughness: 0.8 })); b.traverse((x: any) => { if (x.isMesh) x.castShadow = true; }); return b; });
}
/** A marker the file has not got yet, put where the names' table has it, so that the film can be made; said in the report. */
function graft(g: THREE.Object3D, id: Id) { for (const [n, par, x, y, z, r] of SPEC[id].rows) if (n.startsWith('at_') && !g.getObjectByName(n) && g.getObjectByName(par)) { const m = new THREE.Object3D(); m.name = n; m.position.set(x, y, z); if (r) m.rotation.set(r[0], r[1], r[2]); g.getObjectByName(par)!.add(m); gone[id] = `${gone[id] ?? 'missing, put in for the film:'} ${n}`; } }
async function load(o: Opt) {
  const def = FILMS.find((s) => s.name === o.film); if (!def) throw Error('no film ' + o.film + '. There are: ' + FILMS.map((s) => s.name).join(' ')); film = def; opt = o;
  st = stage(); st.ground.rotation.x = -Math.atan(o.slope); group = new THREE.Group(); st.scene.add(group); change = def.set?.(group) ?? {}; for (const a of change.after ?? []) a.show.visible = false; T = 0; log = []; people.clear(); frozen = []; lastItem = [];
  cast = [];
  for (const sc0 of def.cast) {
    const sc: Scene = o.slope && !sc0.ground ? { ...sc0, slope: Math.atan(o.slope) } : sc0, id = sc.id, root = await bodyOf(id, o), world = new World(sc);
    const items = (sc.items ?? []).map((it) => { const m = new THREE.Mesh(geo(it.kind), matOf(it.kind)), s = it.s ?? 1; m.position.set(it.x, world.ground(it.x, it.z) + (LIFT[it.kind] ?? 0.05) * s, it.z); m.rotation.y = it.ry ?? 0; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; group.add(m); return m; });
    const host: Host = { ...world.host, veil: (n, on) => { if (items[n] && !items[n].userData.gone) items[n].visible = !on; } };
    const own = (CAST as Record<Id, Character>)[id], ch = o.doll ? doll(id) : lent(own); group.add(furniture(sc));
    const one = quietly(() => { const body = rigOf(root, id), parts = makeParts(ch, body, host) as JobParts; bindProps(parts.hands, parts.props); return { id, world, body, parts, actor: new Actor(ch, body, host, parts), items }; }); cast.push(one); st.scene.add(root, one.parts.props.group);
  }
  // (a hilly scene: the ground drawn as the scene has it)
  if (def.cast[0].ground) { const G = def.cast[0].ground, g = new THREE.PlaneGeometry(40, 40, 200, 200); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, G(p.getX(i), p.getZ(i))); g.computeVertexNormals(); st.ground.geometry = g; }
  if (def.wide && !o.w) { o.w = def.wide[0]; o.h = def.wide[1]; } o.w ||= 640; o.h ||= 400;
  R3 ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R3.setPixelRatio(1); R3.setSize(Math.round(o.w * o.zoom), Math.round(o.h * o.zoom), false); R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFSoftShadowMap; R3.toneMapping = THREE.ACESFilmicToneMapping; if (!R3.domElement.parentElement) document.body.append(R3.domElement);
  cam = new THREE.PerspectiveCamera(70, 1920 / 1080, 0.1, 200);
  if (o.shade) { st.scene.background = new THREE.Color(0xffffff); st.scene.fog = null; group.visible = false; st.ground.visible = false; for (const m of cast) { m.body.root.traverse((x: any) => { if (x.isMesh) x.material = black; }); m.parts.props.group.visible = false; } R3.shadowMap.enabled = false; R3.toneMapping = THREE.NoToneMapping; }
  // how long it is: the scenes run once on their own
  let dur = def.dur ?? 0; if (!dur) for (const sc of def.cast) { const w = new World(sc); let t = 0; while (!w.done && t < 180) { w.step(1 / 60); t += 1 / 60; } dur = Math.max(dur, t); }
  aim.copy(where()); return { dur, start: def.start ?? 0, frames: def.frames ?? null, about: def.about, w: R3.domElement.width, h: R3.domElement.height, bodies: Object.fromEntries(cast.map((c) => [c.id, gone[c.id] ?? (opt.stick || opt.grey ? 'sticks' : 'file')])) };
}
function where() { if (film.look) return new THREE.Vector3(film.look.x, film.look.y, film.look.z); const v = new THREE.Vector3(); for (const c of cast) v.add(new THREE.Vector3(c.world.snap.x, c.world.snap.y + 0.55, c.world.snap.z)); return v.divideScalar(cast.length); }
const wp = (o: any) => { const v = new THREE.Vector3(); o.getWorldPosition(v); return [v.x, v.y, v.z]; };
/** How deep a dive is at a share of it (the island moves it so). */
const under = (p: number) => { const e = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (p - a) / (b - a))); return x * x * (3 - 2 * x); }; return e(0.06, 0.2) * (1 - e(0.8, 0.9)); };
drawHolds(true);
function tick(dt: number) {
  // (a talk: who speaks, who hears, and both look at each other; else at what they were looking at)
  if (film.talk) { const say = film.talk.find((l) => T >= l.at && T < l.at + 3.8); for (const c of cast) { const s = c.world.snap, l = say?.line, st = c.world.sc.steps[c.world.i]; const mine = !!l && l.who === c.id; if (l) l.age = T - say!.at; s.line = mine ? l! : null; s.hears = l && !mine ? l : null; const o = l && cast.find((q) => q.id === (mine ? l.to : l.who)); s.look = o ? { x: o.world.snap.x, y: 0.7, z: o.world.snap.z } : st?.look ?? null; } }
  cast.forEach((c, i) => {
    const w = c.world, i0 = w.i, was = w.snap.holding, laid = !!was && lastThing(c); if (w.snap.id === 'rakko' && w.snap.kind === 'forage') w.snap.under = under(w.snap.p); w.step(dt); if (w.snap.thinking >= 0) w.snap.thinking += dt; for (const e of w.events) c.actor.event(e);
    if (w.i !== i0) {
      // (what the island changes when a job ends: the thing taken is gone from the ground, the one laid down stays where it was left)
      const s = w.snap; if (s.holding && !was) { let b = -1, d = 0.8; const st0 = w.sc.steps[i0]; c.items.forEach((m, n) => { const e = Math.hypot(m.position.x - (st0.go?.[0] ?? s.x), m.position.z - (st0.go?.[1] ?? s.z)); if (!m.userData.gone && e < d) { d = e; b = n; } }); if (b >= 0) { c.items[b].userData.gone = true; c.items[b].visible = false; } }
      // (given: the other has it from the same moment, and stops waiting)
      const to = w.sc.steps[i0].data?.to, got = to && was && !s.holding ? cast.find((o) => o.id === to) : null; if (got) { const g = got.world as any; g.holding = got.world.snap.holding = was; g.t = 1e9; }
      const shown = (change.after ?? []).filter((a: any) => a.who === i && a.step === i0); for (const a of shown) a.show.visible = true;
      if (was && !s.holding && laid && !shown.length && !w.sc.steps[i0].data?.to) { laid.visible = true; group.add(laid); frozen.push({ one: i, mesh: laid }); }
    }
    if (!w.done || w.snap.now > 0) c.actor.update(w.snap);
  });
}
function lastThing(c: One): THREE.Object3D | null { let o: THREE.Object3D | null = null; c.parts.props.each((t) => { if (t.key === 'held' && t.mesh) { o = new THREE.Mesh((t.mesh as THREE.Mesh).geometry, (t.mesh as THREE.Mesh).material); o.position.copy(t.node.position); o.quaternion.copy(t.node.quaternion); o.scale.copy(t.node.scale); o.castShadow = o.receiveShadow = true; } }); return o; }
function to(t: number) { while (T < t - 1e-6) { const dt = 1 / opt.hz; tick(dt); T += dt; record(); aim.lerp(where(), 1 - Math.exp(-dt / 0.5)); } }
function record() {
  log.push(cast.map((c) => { const s = c.world.snap, th: any = {}, g = c.parts.hands.goals; c.parts.props.each((t) => { if (!t.ghost) th[t.key] = t.node.position.toArray(); }); return { t: T, kind: s.kind, off: Math.hypot(c.actor.stance.ox, c.actor.stance.oz), hands: c.body.arms.map((a, k) => ({ p: wp(a.mark), on: g[k].claims, miss: c.actor.miss[k] })), soles: c.body.legs.map((l, k) => ({ p: wp(l.mark), down: c.actor.planter.feet.find((f) => f.limb === l)!.down && c.actor.shown[20] > 0.99 && (l.spec.name[0] !== 'f' || c.actor.shown[21] > 0.99) && !g[k]?.w })), head: wp(c.body.node('at_look')), th, root: [c.actor.stance.x, 0, c.actor.stance.z], ch: opt.why ? Object.fromEntries(Object.entries(CH).map(([n, i]) => [n, +c.actor.shown[i as number].toFixed(3)]).filter(([, v]) => v)) : null, ask: opt.why ? g.slice(0, 2).map((q, k) => ({ on: q.on, p: [q.p.x, q.p.y, q.p.z], arm: wp(c.body.arms[k].up), w: q.w, turn: q.turn })) : null, sg: c.parts.react.now?.e.kind ?? '' }; }));
}
function draw() {
  const yaw = (film.yaw ?? 0.6) + opt.side, hgt = film.high ?? 1.6, d = opt.at, f = Math.sqrt(Math.max(1, d * d - (hgt - aim.y) ** 2)); cam.position.set(aim.x + Math.sin(yaw) * f, hgt, aim.z + Math.cos(yaw) * f); cam.lookAt(aim);
  const z = opt.zoom, W = 1920 * z, H = 1080 * z; cam.setViewOffset(W, H, (W - opt.w * z) / 2, (H - opt.h * z) / 2, opt.w * z, opt.h * z); cam.updateProjectionMatrix();
  st.sun.position.set(aim.x + 5, 9, aim.z + 6); st.sun.target.position.set(aim.x, 0, aim.z); st.sun.target.updateMatrixWorld(); R3.render(st.scene, cam);
}
const shot = (q = 0.93) => { draw(); return R3.domElement.toDataURL('image/jpeg', q); };
/** Numbers of the run: touches, slips, jumps. */
function report() {
  return cast.map((m, i) => {
    const L = log.map((r) => r[i]), dt = 1 / opt.hz, far: string[] = []; let miss = 0, missAt = 0, slip = 0, slipAt = 0; const jerk: Record<string, [number, number]> = {};
    const rel = (r: any, p: number[]) => [p[0] - r.root[0], p[1], p[2] - r.root[2]], track = (n: string, k: number, get: (r: any) => number[] | undefined) => { const [a, b, c] = [L[k - 1], L[k], L[k + 1]].map((r) => { const p = get(r); return p && rel(r, p); }); if (!a || !b || !c) return; const e = Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1], a[2] - 2 * b[2] + c[2]) / (3600 * dt * dt); if (!jerk[n] || e > jerk[n][0]) jerk[n] = [e, L[k].t]; };
    let touch = 0, over = 0; for (let k = 2; k < L.length - 1; k++) { L[k].hands.forEach((h: any, j: number) => { if (h.on) { touch++; if (h.miss > 0.01) { over++; if (h.miss > 0.02) far.push(`${'LR'[j]}@${L[k].t.toFixed(1)}:${L[k].kind}`); } if (h.miss > miss) { miss = h.miss; missAt = L[k].t; } } track('hand ' + 'LR'[j], k, (r) => r.hands[j].p); });
      L[k].soles.forEach((f: any, j: number) => { const o = L[k - 1].soles[j]; if (f.down && o.down) { const e = Math.hypot(f.p[0] - o.p[0], f.p[2] - o.p[2]); if (e > slip) { slip = e; slipAt = L[k].t; } } }); track('head', k, (r) => r.head); for (const n of Object.keys(L[k].th)) track(n, k, (r) => r.th[n]); }
    const spans: Record<string, number[][]> = {}; L.forEach((r) => r.hands.forEach((h: any, j: number) => { if (h.on) { const a = spans['LR'[j]] ??= [], e = a[a.length - 1]; if (e && r.t - e[1] < 0.05) e[1] = r.t; else a.push([r.t, r.t]); } }));
    return { id: m.id, body: gone[m.id] ?? 'ok', over1cm: touch ? `${(100 * over / touch).toFixed(0)}% of ${touch}` : '-', worstCm: `${(miss * 100).toFixed(1)} @${missAt.toFixed(2)}`, over2cm: [...new Set(far)].slice(0, 12).join(' '), slipMm: `${(slip * 1000).toFixed(1)} @${slipAt.toFixed(2)}`, jumpsCm: Object.fromEntries(Object.entries(jerk).map(([n, [e, t]]) => [n, `${(e * 100).toFixed(1)} @${t.toFixed(2)}`])), touch: Object.entries(spans).map(([n, a]) => n + ' ' + a.map((e) => e.map((x) => x.toFixed(1)).join('-')).join(' ')) };
  });
}
/** A picture of the run: height of each hand, sole and thing over time, touches marked under them. */
function trace() {
  const m = cast.length, cv = document.createElement('canvas'), W = 1400, H = 340; cv.width = W; cv.height = H * m; const x = cv.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height); x.font = '13px sans-serif'; const X = (t: number) => 50 + (W - 200) * t / T;
  for (let i = 0; i < m; i++) { const y0 = H * i, Y = (h: number) => y0 + 250 - 80 * h; x.strokeStyle = '#ddd'; x.fillStyle = '#555'; for (let h = 0; h <= 3; h++) { x.beginPath(); x.moveTo(50, Y(h)); x.lineTo(W - 150, Y(h)); x.stroke(); x.fillText(h + ' m', 14, Y(h) + 4); } for (let t = 0; t <= T; t += 2) x.fillText(t + ' s', X(t) - 6, y0 + 330);
    const line = (n: string, col: string, k: number, f: (r: any) => number[] | undefined) => { x.strokeStyle = col; x.lineWidth = 1.6; x.beginPath(); let on = false; for (const r of log) { const p = f(r[i]); if (!p) { on = false; continue; } if (on) x.lineTo(X(r[i].t), Y(p[1])); else x.moveTo(X(r[i].t), Y(p[1])); on = true; } x.stroke(); x.fillStyle = col; x.fillText(n, W - 140, y0 + 40 + 17 * k); };
    line('left hand', '#d1495b', 0, (r) => r.hands[0].p); line('right hand', '#2e74b5', 1, (r) => r.hands[1].p); line('head', '#888', 2, (r) => r.head); line('held thing', '#3a8a4d', 3, (r) => r.th.held); line('left sole', '#e8a0aa', 4, (r) => r.soles[0].p); line('right sole', '#9cc3e6', 5, (r) => r.soles[1].p);
    for (const r of log) r[i].hands.forEach((h: any, j: number) => { if (h.on) { x.fillStyle = j ? '#2e74b5' : '#d1495b'; x.fillRect(X(r[i].t), y0 + 268 + j * 14, 1.6, 10); } }); x.fillStyle = '#555'; x.fillText('touch', 10, y0 + 284); }
  return cv.toDataURL('image/png');
}
/** Pictures side by side. */
async function strip(urls: string[], cols: number, notes: string[], title: string) {
  const im = await Promise.all(urls.map((u) => new Promise<HTMLImageElement>((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; }))), k = Math.min(1, 600 / im[0].width), w = Math.round(im[0].width * k), h = Math.round(im[0].height * k), top = title ? 34 : 0, cv = document.createElement('canvas'); cv.width = w * cols; cv.height = top + h * Math.ceil(im.length / cols); const x = cv.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#222'; x.font = '20px sans-serif'; if (title) x.fillText(title, 10, 24);
  im.forEach((m, i) => { const a = (i % cols) * w, b = top + Math.floor(i / cols) * h; x.drawImage(m, a, b, w, h); x.strokeStyle = '#999'; x.strokeRect(a, b, w, h); if (notes[i]) { x.font = '16px sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(a + 4, b + 4, x.measureText(notes[i]).width + 10, 22); x.fillStyle = '#222'; x.fillText(notes[i], a + 9, b + 20); } });
  return cv.toDataURL('image/jpeg', 0.9);
}
/** What one hand was asked and where it came, at a time: for the maker. */
function ask(t: number) { return log.length ? cast.map((c, i) => { const r = log.reduce((a, b) => Math.abs(b[i].t - t) < Math.abs(a[i].t - t) ? b : a)[i]; return { id: c.id, t: r.t, kind: r.kind, hands: r.hands, ask: r.ask, root: r.root, ch: r.ch }; }) : null; }
(window as any).film = { ask, sheets: SHEETS, list: () => FILMS.map((s) => ({ name: s.name, about: s.about })), load, to, shot, report, trace, strip };
