// Look 2 (src/render/look.ts), what the 60 s fingerprint cannot see: the drawing code never runs there. Here it runs with
// a renderer that draws nothing.
//  - Making and drawing the shadows, at every tier, and making the other tiers' shaders ready take nothing from the
//    world's Math.random (every three.js Geometry, Material and Object3D draws its uuid from it).
//  - The shadow maps leave out no plant whose shadow may be in the view, whatever the view's own meshes are packed with
//    (ocean/plant-cull.ts); drawing them packs nothing, and the same view again gathers nothing again.
//  - The far square is kept: no part of it is drawn while the camera only turns, and it is drawn anew — the one in use left
//    alone meanwhile — when the camera has gone some way, the light has turned, a tree is felled, a thing is put there or
//    taken away, and once a minute. All the plants are in it once, those left out all outside; nothing that moves is.
process.env.LOOK = '2';
import './node-land';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { DOTWORLD } = await import('../src/data/locations');
const { loadLand } = await import('../src/ocean/land');
const { buildOcean } = await import('../src/ocean/build');
const { oceanScene } = await import('../src/ocean/scenery');
const { U } = await import('../src/render/common');
const { look2Others, look2Plants, look2Level, DEPTH2, LOW2, NEAR2, look2Far, look2Mat, look2Movers, L2U } = await import('../src/render/light2');
const { standOf } = await import('../src/ocean/plant-cull');
const { LandShadow } = await import('../src/render/land-shadow');
const { TIERS } = await import('../src/quality');

const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const oc: any = buildOcean(loc), group: THREE.Group = oc.group;
group.visible = true;   // (main.ts shows the sea the viewer is in)
if (!group.parent) oceanScene.add(group);
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 4000);
const views = [[70, 7.5, -136, 0.785, -0.5], [61, 2, -147, 2.6, 0], [30, 12, -110, -1.2, -0.3], [62, 1.6, -146, 4.4, 0.25]].map(([x, h, z, yaw, pitch]) => ({ pos: new THREE.Vector3(x, Math.max(0, oc.loc.f(x, z)) + h, z), e: new THREE.Euler(pitch, yaw, 0, 'YXZ') }));
oc.shore.update(views[0].pos, 85);

const info = { render: { calls: 0, triangles: 0 } };
let drawn = 0;
const none = () => {};
// (what is drawn into and wiped of the far squares, by the part of the map: the plants by where they stand, the things)
let farPlants: string[] = [], farThings: THREE.Object3D[] = [], farWiped: number[] = [], farDrawn: number[] = [], part = -1;
const r: any = { info, autoClear: true, getRenderTarget: () => null, initRenderTarget: none, setRenderTarget: (t: any) => { part = t ? t.viewport.x / t.viewport.z : -1; if (t) assert.deepEqual(t.viewport, t.scissor); }, clear: () => { if (part) farWiped.push(part); }, render: (sc: any, cm: any) => {
  drawn++; sc.onBeforeRender(r, sc, cm); if (!shadow || cm !== shadow.cams[1]) return; farDrawn.push(part);
  sc.traverseVisible((o: any) => { if (!o.isMesh || !o.layers.test(cm.layers)) return; if (sc === oceanScene) farThings.push(o); else for (let i = 0; i < o.count; i++) farPlants.push(o.geometry.id + ':' + o.instanceMatrix.array.slice(i * 16, i * 16 + 16).join()); });
} };
const cull = oc.T.cull; oceanScene.onBeforeRender = (_r: any, _s: any, c: any) => { if (!shadow?.drawing) cull.view(c); };   // (as main.ts has it)

// from here on the world's own stream is watched
const own = Math.random; let taken = 0; const counted = () => { taken++; return own(); }; Math.random = counted;
var shadow: any = new LandShadow();
const place = (v: (typeof views)[number]) => { cam.position.copy(v.pos); cam.quaternion.setFromEuler(v.e); cam.updateMatrixWorld(); };
let kept = 0, all = 0, checked = 0, packed = 0, stood = 0;
const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), fr = new THREE.Frustum(), sph = new THREE.Sphere();
for (const [name, T] of Object.entries(TIERS)) {
  shadow.setTier(T.shade, T.shadeRes); assert.equal(look2Level(), T.shade, name);
  for (const sun of [[0.35, 0.85, 0.3], [-0.8, 0.28, 0.4]]) for (const v of views) {
    U.uAirSun.value.set(sun[0], sun[1], sun[2]).normalize(); place(v);
    // (come at from a little to the side, as a moving camera would: gathered there, and not again unless it must be)
    cam.rotateY(0.06); cam.position.x += 1.5; cam.updateMatrixWorld(); shadow.update(r, oceanScene, group, cam);
    place(v); cull.view(cam); const packs = cull.stats.packs; shadow.update(r, oceanScene, group, cam);
    const up = () => [...shadow.proxies.values()].map((o: any) => o.mesh.instanceMatrix.version).join(), was = up();
    shadow.update(r, oceanScene, group, cam); assert.equal(up(), was, 'the same view gathers nothing again'); assert.equal(cull.stats.packs, packs, 'the shadows pack nothing');
    if (name !== 'high') continue;
    fr.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const d = U.uAirSun.value as THREE.Vector3;
    { const w = L2U.uL2Deep.value, deep = DEPTH2 / w.y; assert.ok(deep >= LOW2 - 1e-6 && deep <= NEAR2 + 1e-6 && Math.abs(w.x - 0.5) * DEPTH2 < shadow.cams[0].right * 2 + 40, `the near square is read about the view (${deep.toFixed(1)} m of light, at ${w.x.toFixed(3)})`); }
    group.traverseVisible((o) => {
      const im = o as THREE.InstancedMesh; const st = look2Plants.has(im) && standOf(im); if (!st || !st.n) return; packed += im.count; stood += st.n;
      {
        const got = new Set<string>(), pr = shadow.proxies.get(im.id);   // (its own shape, and the coarse one of those far up the light)
        for (const px of [pr.mesh, pr.dim] as (THREE.InstancedMesh | null)[]) if (px) for (let i = 0; i < px.count; i++) got.add(px.instanceMatrix.array.slice(i * 16, i * 16 + 16).join());
        const bb = im.geometry.boundingBox ?? (im.geometry.computeBoundingBox(), im.geometry.boundingBox!), M = shadow.cams[0].matrixWorldInverse as THREE.Matrix4, R = shadow.cams[0].right;
        for (let i = 0; i < st.n; i++) {
          m.fromArray(st.mat, i * 16); m.decompose(p, q, s); all++;
          if (got.has(st.mat.slice(i * 16, i * 16 + 16).join())) { kept++; continue; }
          // left out: no part of its middle (half its own width about), nor of its shadow down to the sea, in the view and the square (as far along the light as it is read)
          p.y += bb.max.y * s.y * 0.5; const rad = 0.5 * bb.max.x * s.x;
          for (let y = p.y; y > 0; y -= 0.5) {
            sph.center.copy(p).addScaledVector(d, -(p.y - y) / d.y); sph.radius = rad;
            const inSquare = p.clone().applyMatrix4(M); checked++;
            if (Math.abs(inSquare.x) < R && Math.abs(inSquare.y) < R && Math.abs(-inSquare.z / DEPTH2 - L2U.uL2Deep.value.x) * L2U.uL2Deep.value.y < 1 && fr.intersectsSphere(sph)) assert.fail(`a plant whose shadow is in the view was left out (at ${p.toArray().map((n) => n.toFixed(1))})`);
          }
        }
      }
    });
  }
}
// --- the far square
let time = U.uTime.value = 1000, looked = 0, farMin = 1e9; const f = oc.loc.f, S = shadow.stats.far, plan = look2Far.get(group)!, at = new THREE.Vector3(61, 0, -146);
let mover: THREE.Object3D | null = null;
const go = (sec = 0.05, n = 1) => { for (let i = 0; i < n; i++) { if (mover) mover.position.x += 0.05; U.uTime.value = time += sec; const front = shadow.front?.slot, busy = shadow.job && shadow.job.far !== shadow.front; farWiped = []; farDrawn = []; shadow.update(r, oceanScene, group, cam, f); if (front !== undefined && (busy || shadow.job && shadow.job.far !== shadow.front)) for (const s of [...farWiped, ...farDrawn]) assert.notEqual(s, front, 'the far square in use is left alone while the next is drawn'); } };
const put = (x: number, z: number, yaw = 0) => { cam.position.set(x, Math.max(0, f(x, z)) + 2, z); cam.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ')); cam.updateMatrixWorld(); };
const wipe = () => { farPlants = []; farThings = []; }, finish = (why: string, act: () => void) => { const was = S.made; wipe(); act(); go(0.05, 90); assert.equal(S.made, was + 1, `drawn anew once: ${why}`); assert.equal(S.why.replace('!', ''), why); };
// (right after a cut: at least every plant whose foot or crown is in the view, as far as the square reaches)
const first = () => {
  const o = shadow.front, X = new THREE.Vector3(0, 0, 1).cross(o.dir).normalize(), Y = new THREE.Vector3().crossVectors(o.dir, X), got = new Set(farPlants), F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorld.clone().invert())); let n = 0, all = 0;
  plan.each(o.at.x, o.at.z, 100, (geo, _m, a, k) => { all++; p.set(a[k + 12], a[k + 13] + 0.5, a[k + 14]); if (!F.containsPoint(p)) return; const q = p.clone().sub(o.at); if (Math.abs(q.dot(X)) > 100 || Math.abs(q.dot(Y)) > 100) return; n++; assert.ok(got.has(geo.id + ':' + Float32Array.from(Array.prototype.slice.call(a, k, k + 16)).join()), 'a plant in the view is not in the far square after a cut'); });
  assert.ok(got.size < all, `the rest later: ${got.size} of ${all}`); firsts.push(`${got.size} of ${all} (${n} in the view)`);
};
const firsts: string[] = [];
const whole = () => {   // (the one in use holds every plant that may throw its shadow in it, once)
  const o = shadow.front, inv = new THREE.Matrix4(), X = new THREE.Vector3(0, 0, 1).cross(o.dir).normalize(), Y = new THREE.Vector3().crossVectors(o.dir, X); void inv;
  const got = new Set(farPlants); assert.equal(got.size, farPlants.length, 'no plant twice'); let n = 0;
  plan.each(o.at.x, o.at.z, 400, (geo, _m, a, k) => { const key = geo.id + ':' + Float32Array.from(Array.prototype.slice.call(a, k, k + 16)).join(); if (got.has(key)) { n++; return; } p.set(a[k + 12], a[k + 13], a[k + 14]).sub(o.at); looked++;
    if (Math.abs(p.dot(X)) < 105 && Math.abs(p.dot(Y)) < 105 && p.length() < 105) assert.fail(`a plant ${p.length().toFixed(0)} m off is not in the far square`); });
  assert.equal(n, farPlants.length, 'nothing in it but the plants that stand there'); farMin = Math.min(farMin, n);
};
U.uAirSun.value.set(0.35, 0.85, 0.3).normalize(); wipe(); put(at.x, at.z); shadow.setTier(0, 0); shadow.setTier(TIERS.high.shade, TIERS.high.shadeRes); go(); assert.ok(shadow.front, 'the first is drawn at once'); first(); go(0.05, 12); assert.equal(shadow.job, null, 'and all of it soon after'); whole();
{ // (and those plants are the ones the island shows: every tree of the meshes near the camera is among them)
  const have = new Set<string>(); plan.each(at.x, at.z, 5000, (_g, _m, a, k) => { have.add(Float32Array.from(Array.prototype.slice.call(a, k, k + 16)).join()); }); let trees = 0, not = 0;
  group.traverseVisible((o) => { const im = o as THREE.InstancedMesh, st = look2Plants.has(im) && standOf(im); if (!st) return; im.geometry.computeBoundingBox(); const h = im.geometry.boundingBox!.max.y; for (let i = 0; i < st.n; i++) { const tall = h * Math.hypot(st.mat[i * 16 + 4], st.mat[i * 16 + 5], st.mat[i * 16 + 6]); if (tall < 3) continue; trees++; if (!have.has(st.mat.slice(i * 16, i * 16 + 16).join())) not++; } });
  assert.ok(trees > 500, `${trees} trees shown`); assert.equal(not, 0, `trees shown that are not in the far square's list, of ${trees}`);
}
let was = S.made; wipe(); go(0.05, 200); for (let i = 0; i < 60; i++) { put(at.x + 5, at.z, i * 0.2); go(); } assert.equal(S.made, was); assert.equal(farPlants.length + farThings.length, 0, 'nothing of it drawn while the camera stands or turns');
finish('moved', () => { put(at.x + 12.5, at.z); go(); assert.ok(shadow.job, 'a part a frame'); }); whole();
finish('light', () => { U.uAirSun.value.set(0.355, 0.85, 0.3).normalize(); });
{ const n = farPlants.length, tr: any[] = []; oc.shore.forest?.trunks?.(at.x, at.z, 60, (t: any) => tr.push(t)); if (!tr.length) oc.T.forest.trunks(at.x, at.z, 60, (t: any) => tr.push(t)); const t = tr[0]; finish('plants', () => { assert.ok(oc.T.forest.fell(t.x, t.z), 'felled'); }); assert.ok(farPlants.length < n, 'the felled tree is gone from it'); whole(); }
{ const keep = Math.random; Math.random = own; const M = look2Mat(new THREE.ShaderMaterial({ vertexShader: 'void main(){}' }), {}), G = new THREE.BoxGeometry(3, 3, 3), box = new THREE.Mesh(G, M), goes = new THREE.Mesh(G, M), who = new THREE.Group(), held = new THREE.Mesh(G, M); who.add(held); Math.random = keep;
  for (const o of [box, goes, held]) o.position.set(at.x + 3, 5, at.z); look2Movers.add(who);
  finish('things', () => { group.add(box, goes, who); mover = goes; });
  assert.ok(farThings.includes(box) && !farThings.includes(goes) && !farThings.includes(held), 'what stands is in it; what moves, and what a resident carries, is not');
  finish('things', () => { group.remove(box); }); assert.ok(!farThings.includes(box)); was = S.made; go(0.05, 60); wipe(); group.remove(goes, who); mover = null; go(0.05, 60); assert.equal(S.made, was, 'what moves comes and goes without its being drawn anew'); }
finish('minute', () => { go(1, 62); });
finish('cut', () => { put(at.x + 80, at.z); go(); assert.equal(shadow.front.at.x, at.x + 80, 'after a cut at once'); first(); go(0.05, 12); assert.equal(shadow.job, null, 'and all of it soon after'); }); whole();
finish('sun or moon', () => { U.uAirSun.value.set(0.3, -0.5, 0.3).normalize(); U.uAirMoon.value.set(-0.4, 0.6, 0.2).normalize(); U.uMoonI.value = 1; L2U.uL2Moon.value.set(1, 1, 1); }); whole();
assert.ok(packed > 0 && packed < stood * 0.7, `the views' own meshes hold a part of the plants: ${packed} of ${stood}`);
assert.ok(drawn > 0 && kept > 20 && kept < all * 0.8, `the shadows gather some plants, and not all: ${kept} of ${all}`);
const seen = new Map<THREE.Material, THREE.Object3D>();
group.traverse((o: any) => { if (o.material && !Array.isArray(o.material) && !seen.has(o.material)) seen.set(o.material, o); });
const more = look2Others(seen); assert.ok(more.length >= 6, `the other tiers' shaders: ${more.length}`);
shadow.setTier(0, 0); Math.random = own;
assert.equal(taken, 0, `the look took ${taken} draws from the world's Math.random`);
console.log(`look 2: no draws from the world's stream; ${kept} of ${all} plants gathered for the near square, ${checked} points of those left out all out of sight; the far square kept (${farMin} plants or more in it, ${looked} left out all outside), drawn anew when it must be, after a cut first what the view needs: ${firsts.join(', ')}; ${more.length} shaders made ready`);
