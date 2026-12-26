// The island's plants packed to what a camera sees (src/ocean/plant-cull.ts): nothing in view is ever left out, wind and
// all; what is drawn is what was placed, in the same order; a plant seen through stays so wherever it is packed; the
// shrubs' far shapes are used only where they are the same picture; other cameras can ask for theirs.
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/plant-cull-check.ts
process.env.LOOK = '2';   // (the far shapes are look 2's alone: render/look.ts)
import './node-land';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { mulberry32, seedRandom } = await import('../src/core/math'); Math.random = mulberry32(11);
const { loadLand, landOf } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const { U } = await import('../src/render/common');
const { buildShore } = await import('../src/ocean/shore');
const { PAD, frustumOf, inView, lensZoom } = await import('../src/ocean/plant-cull');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
seedRandom(5);
const group = new THREE.Group(), T: any = { drawn: loc.f }, f = loc.f as (x: number, z: number) => number;   // (drawn: the ground as it is drawn, which the app has from its mesh)
assert.ok(landOf(loc.id));
const shore: any = buildShore(loc, group, T, { raise() {} } as any), cull = T.cull;
const home = new THREE.Vector3(61, f(61, -145) + 3, -145);
shore.update(home, 85);
const meshes = group.children.filter((o: any) => o.isInstancedMesh && !o.userData.decor && o.geometry.getAttribute('aSway')) as THREE.InstancedMesh[];
const mats = (m: THREE.InstancedMesh) => { const a: string[] = []; for (let i = 0; i < m.count; i++) a.push(Array.from((m.instanceMatrix.array as Float32Array).subarray(i * 16, i * 16 + 16)).join()); return a; };
const isFar = (m: THREE.InstancedMesh) => m.userData.shrubs === 'far';
const placed = new Map(meshes.filter((m) => !isFar(m)).map((m) => [m, mats(m)]));
const total = [...placed.values()].reduce((a, l) => a + l.length, 0);
assert.equal(cull.stats.n, total); assert.ok(total > 3000, 'the island has its plants');

// the wind's worst, as the two shaders have it, for the most it moves any corner
const wk = 1.8, rt2 = Math.SQRT2;
const reach = (m: THREE.InstancedMesh) => {
  const w = m.geometry.getAttribute('aSway'), leafy = !!m.geometry.getAttribute('aLeaf'); let s = 0; for (let i = 0; i < w.count; i++) s = Math.max(s, w.getX(i));
  return leafy ? s * ((0.12 + 0.04 * (1 + wk)) * rt2 * (0.6 + 0.6 * wk) + wk * wk * 0.22) : s * ((0.06 + 0.1 * wk) * rt2 + wk * wk * 0.08);
};
let worst = 0; for (const m of placed.keys()) worst = Math.max(worst, reach(m));
assert.ok(worst < PAD, `the wind moves a plant up to ${worst.toFixed(2)} m, the chunks allow ${PAD}`);

// some corners of each shape, to see by hand what is in view
const corners = new Map([...placed.keys()].map((m) => { const P = m.geometry.getAttribute('position'), l: THREE.Vector3[] = []; for (let i = 0; i < 48; i++) l.push(new THREE.Vector3().fromBufferAttribute(P, Math.floor(i / 48 * P.count))); return [m, l] as const; }));
const R = mulberry32(3), cams: THREE.Camera[] = [];
for (let k = 0; k < 24; k++) {
  const c = new THREE.PerspectiveCamera([70, 42, 22, 100][k % 4], [16 / 9, 0.5][k % 2], 0.08, k % 3 ? 90000 : 460), x = home.x + (R() - 0.5) * (k < 12 ? 60 : 600), z = home.z + (R() - 0.5) * (k < 12 ? 60 : 600);
  c.position.set(x, Math.max(f(x, z), 0) + 1 + R() * (k % 5 === 4 ? 120 : 6), z); c.rotation.set((R() - 0.6) * 0.9, R() * 6.28, 0, 'YXZ'); c.updateMatrixWorld(); cams.push(c);
}
{ const o = new THREE.OrthographicCamera(-30, 30, 30, -30, 1, 300); o.position.copy(home).add(new THREE.Vector3(60, 90, 40)); o.lookAt(home); o.updateMatrixWorld(); o.updateProjectionMatrix(); cams.push(o); }
const m4 = new THREE.Matrix4(), v = new THREE.Vector3(); let least = total, most = 0, farUsed = 0;
const drawnOf = (m: THREE.InstancedMesh) => { const i = meshes.indexOf(m), out = [mats(m)]; for (let j = i + 1; j < meshes.length && isFar(meshes[j]); j++) out.push(mats(meshes[j])); return out; };
for (const c of cams) {
  U.uCamPos.value.copy(c.position); cull.view(c);
  const fr = frustumOf(c); let drawn = 0;
  for (const [m, all] of placed) {
    const got = drawnOf(m), set = new Set(got.flat()); drawn += set.size;
    assert.equal(set.size, got.flat().length, 'nothing drawn twice');
    for (const l of got) { let at = -1; for (const k of l) { const n = all.indexOf(k, at + 1); assert.ok(n > at, 'as placed, in the order placed'); at = n; } }
    for (const k of all) if (!set.has(k)) {
      m4.fromArray(k.split(',').map(Number));
      for (const p of corners.get(m)!) { v.copy(p).applyMatrix4(m4); for (const q of fr.planes) if (q.distanceToPoint(v) < -worst) { v.x = NaN; break; } assert.ok(Number.isNaN(v.x), 'a plant in view is left out'); }
    }
  }
  least = Math.min(least, drawn); most = Math.max(most, drawn);
  // the far shapes: only where the plant is past where they start, as the shader measures it
  const zoom = (c as any).isPerspectiveCamera ? lensZoom(1 / Math.tan(Math.PI / 6) / c.projectionMatrix.elements[5]) : 0;   // (lensZoom: a narrow lens counted in part, look 2)
  for (const m of meshes) if (isFar(m) && m.count && zoom) {
    const l = isFar(meshes[meshes.indexOf(m) - 1]) ? 160 : 80; farUsed += m.count;
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, m4); assert.ok(v.setFromMatrixPosition(m4).distanceTo(c.position) * zoom >= l, 'a far shape too near'); }
  }
}
assert.ok(farUsed > 0 && least < total * 0.5, 'less is drawn');

// a plant seen through, its place in the mesh changing under it
const eye = cams[0]; U.uCamPos.value.copy(eye.position); cull.view(eye);
const pand = [...placed.keys()].find((m) => m.count > 0 && m.instanceColor && m.count < placed.get(m)!.length)!, key = mats(pand)[pand.count - 1], where = placed.get(pand)!.indexOf(key);
const { paintStand } = await import('../src/ocean/plant-cull');
assert.ok(paintStand(pand, where, 0.7));
const faint = (m: THREE.InstancedMesh) => { const o: number[] = []; for (let i = 0; i < m.count; i++) if (Math.abs(m.instanceColor!.getX(i) - 0.7) < 1e-6) o.push(i); return o; };
assert.deepEqual(faint(pand), [pand.count - 1]);
cull.on = false; cull.view(eye); assert.deepEqual(faint(pand), [where]); paintStand(pand, where, 0);
for (const [m, all] of placed) assert.deepEqual(mats(m), all, 'off: all of it, as placed');
cull.on = true;

// a ray meets a plant out of the picture; the next render packs again
{ const c = cams[0]; cull.view(c); const m = [...placed.keys()].find((q) => q.count < placed.get(q)!.length)!; m.raycast(new THREE.Raycaster(new THREE.Vector3(0, 500, 0), new THREE.Vector3(0, 1, 0)), []); assert.equal(m.count, placed.get(m)!.length); cull.view(c); assert.ok(m.count < placed.get(m)!.length); }

// another camera's: asked without drawing; followed up the light's way; packed along with the main one's
{
  const c = cams[0], sun = cams[cams.length - 1], n0 = (cull.view(c), cull.stats.drawn), sum = (l: any[]) => l.reduce((a, q) => a + q.n, 0);
  const own = cull.chunks({ camera: c }); assert.equal(sum(own), n0); assert.equal(cull.stats.drawn, n0);
  const wide = cull.chunks({ camera: c, sweep: new THREE.Vector3(20, -12, 0) }), had = new Set(own.map((q: any) => q.box)); let kept = 0; for (const q of wide) if (had.has(q.box)) kept++;
  assert.ok(kept === own.length && wide.length > own.length, 'with the casters up the light\'s way, more');
  cull.also([{ camera: sun }]); cull.view(c); const both = cull.stats.drawn; assert.ok(both > n0 && both <= n0 + sum(cull.chunks({ camera: sun }))); cull.also([]); cull.view(c); assert.equal(cull.stats.drawn, n0);
  assert.ok(!inView(frustumOf(c), new THREE.Box3(new THREE.Vector3(1e6, 1e6, 1e6), new THREE.Vector3(1e6 + 1, 1e6 + 1, 1e6 + 1))));
}
// the camera gone far: the forest's meshes filled again, and packed from what they now hold
shore.update(new THREE.Vector3(300, 20, -300), 85); cull.on = false; cull.view(cams[0]); { let n = 0; for (const m of group.children as any[]) if (m.isInstancedMesh) n += m.count; assert.equal(n, cull.stats.n); }
// the canopy's squares: every triangle once
{ const seen = new Set<string>(); for (const t of shore.canopy) { const ix = t.geometry.index.array; for (let k = 0; k < ix.length; k += 3) { const s = t.geometry.attributes.position.count + ':' + ix[k] + ',' + ix[k + 1] + ',' + ix[k + 2]; assert.ok(!seen.has(s)); seen.add(s); } } console.log('canopy', shore.canopy.length, 'squares', seen.size, 'triangles'); }
console.log(`plant-cull-check: ok (${total} plants; drawn ${least}..${most} over ${cams.length} cameras; the wind at most ${worst.toFixed(2)} m)`);
for (const m of meshes) if (m.userData.shrubs) console.log('far shrub', m.geometry.index!.count / 3, 'triangles');
