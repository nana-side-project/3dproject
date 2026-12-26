// Headless check: the sizes the world takes from the drawn models have not moved. A resident's body (how wide a way it
// needs, how high it steps) is measured from its model's meshes, its eyes are a point in the model, what it carries hangs
// from the model at the size of the thing's own shape, and a coral's room on the reef comes from its geometry — so a new
// model could change where residents go without anyone touching their behaviour. The numbers as they were on 2026-12-24
// are frozen in scripts/fixtures/model-sizes.json; a new look must be made to fit them (docs/ARCHITECTURE.md §7).
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/model-size-check.ts
//   --write: freeze today's sizes instead (only for a change of size that has been decided on its own, never to make a new look pass)
import fs from 'node:fs';
import { headless, fakeDocument } from '../tools/lab/life-guard/node-world';
import { seedWorld, ownStorage } from '../tools/lab/life-guard/life';

const FILE = new URL('./fixtures/model-sizes.json', import.meta.url), TOL = 0.0005;   // (half a millimetre)
headless();
const w = seedWorld(Date.parse('2026-10-10T03:00:00Z')); ownStorage({ sim: 0, store: [] });
const THREE = await import('three');
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD;
await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const { CORAL_GEO, CORAL_GEO_HI } = await import('../src/ocean/models');
const { profileOf } = await import('../src/ocean/substrate');
fakeDocument();
const O: any = buildOcean(loc), R: any = O.residents;
R.setBrain(null);

const sizes: Record<string, number> = {};
const put = (k: string, v: number) => { sizes[k] = +v.toFixed(5); };
const vec = (k: string, v: any) => { put(`${k}.x`, v.x); put(`${k}.y`, v.y); put(`${k}.z`, v.z); };
const by = (id: string) => R.list.find((r: any) => r.id === id);
const box = (o: any) => { const b = new THREE.Box3(); o.updateWorldMatrix(true, true); b.expandByObject(o, true); return b.getSize(new THREE.Vector3()); };
const upright = (r: any) => { const m = r.model.root; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true); };

// the residents as they are made: body, eyes, where things are held
for (const r of R.list) {
  const b = R.body(r); put(`${r.id} body radius`, b.r); put(`${r.id} body foot`, b.y0); put(`${r.id} body height`, b.y1); put(`${r.id} body step`, b.step);
  r.holding = 'wood'; put(`${r.id} body radius with a log`, R.body(r).r); r.holding = '';
  upright(r); r.held.position && vec(`${r.id} held at`, r.held.getWorldPosition(new THREE.Vector3()));
  if (r.model.eye) vec(`${r.id} eye`, r.model.eye.getWorldPosition(new THREE.Vector3())); else sizes[`${r.id} eye`] = NaN;
  if (r.model.carry) { vec(`${r.id} log across the arms at`, r.model.carry.getWorldPosition(new THREE.Vector3())); vec(`${r.id} log across the arms size`, box(r.model.carry)); }
  // (its eyes as the world has them when it is not drawn: from the ground under it)
  r.wet = false; put(`${r.id} eye height undrawn`, R.sense(r).eye.y - r.pos.y);
}
// what is carried, at the size it is carried
const cam = new THREE.Vector3(), dot = by('dot'), shell = by('rakko');
const carried = (r: any, name: string, holding: string) => {
  r.holding = holding; cam.copy(r.pos); w.set(w.now() + 1); R.update(0.001, w.now(), cam);
  r.held.rotation.set(0, 0, 0); r.held.position.set(0, 0, 0); r.held.removeFromParent(); r.held.updateMatrixWorld(true);
  r.held.geometry.computeBoundingBox(); const s = r.held.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(r.held.scale); vec(`carried ${name}`, s);
  r.holding = '';
};
for (const k of ['wood', 'shell', 'stone', 'coconut']) carried(shell, k, k);
for (const k of ['grass', 'plank']) carried(dot, k, k);
for (const k of [0, 4, 8]) { dot.stats.built = k; carried(dot, `hut piece ${k}`, 'piece'); }
dot.stats.built = 0;
for (let k = 0; k < 4; k++) { R.drift.kind = k; carried(dot, `sea find ${k}`, 'drift'); }
R.drift.kind = -1;
// what cannot be gone through, over the whole island: how many of each kind, their sizes, and the
// sizes added up (so that one of them moving alone shows)
{ const sum: Record<string, number[]> = {};
  const seen = new Set<string>();   // (asked in rounds that overlap: one solid is handed over by several)
  const home = dot.sp.home;
  for (let x = -15; x <= 15; x++) for (let z = -15; z <= 15; z++) R.solids.each(home[0] + x * 40, home[1] + z * 40, 30, (s: any) => {
    const id = `${s.kind},${s.x},${s.z}`; if (seen.has(id)) return; seen.add(id);
    const a = (sum[s.kind] ??= [0, 0, 0]); a[0]++; a[1] += s.r; a[2] += s.y1 - s.y0; });
  for (const k of Object.keys(sum).sort()) { put(`solid ${k} count`, sum[k][0]); put(`solid ${k} mean radius`, sum[k][1] / sum[k][0]); put(`solid ${k} mean height`, sum[k][2] / sum[k][0]); put(`solid ${k} radii in all`, sum[k][1]); put(`solid ${k} heights in all`, sum[k][2]); }
  let n = 0, h = 0; for (let x = -200; x <= 200; x += 5) for (let z = -200; z <= 200; z += 5) { const v = O.T.vegH(home[0] + x, home[1] + z); if (v > 0) { n++; h += v; } }
  put('growth in the way count', n); put('growth in the way mean height', h / n); }
// each coral's room: how far it reaches at each height
for (const [set, G] of [['', CORAL_GEO], [' close up', CORAL_GEO_HI]] as [string, any][]) for (const k in G) G[k].forEach((g: any, v: number) => {
  const p = profileOf(g); put(`coral ${k} ${v}${set} low`, p.lo); put(`coral ${k} ${v}${set} height`, p.h); p.r.forEach((r: number, i: number) => put(`coral ${k} ${v}${set} reach ${i}`, r)); });

if (process.argv.includes('--write')) {
  fs.writeFileSync(FILE, JSON.stringify(sizes, null, 1) + '\n'); console.log(`froze ${Object.keys(sizes).length} sizes in ${FILE.pathname}`); process.exit(0);
}
const frozen: Record<string, number> = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const moved = [...new Set([...Object.keys(frozen), ...Object.keys(sizes)])].filter((k) => !(Math.abs((sizes[k] ?? NaN) - (frozen[k] ?? NaN)) <= TOL));
for (const k of moved) console.log(`MOVED ${k}: ${frozen[k] ?? '(none)'} -> ${sizes[k] ?? '(none)'}`);
for (const id of ['dot', 'kame', 'lantern', 'rakko']) console.log(`${id}: body radius ${sizes[`${id} body radius`]} height ${sizes[`${id} body height`]} step ${sizes[`${id} body step`]}, eye ${sizes[`${id} eye.y`]}`);
console.log(moved.length ? `FAIL: ${moved.length} of ${Object.keys(frozen).length} frozen sizes moved` : `PASS: all ${Object.keys(frozen).length} frozen sizes hold`);
process.exit(moved.length ? 1 : 0);
