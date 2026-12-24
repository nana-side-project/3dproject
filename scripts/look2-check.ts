// Look 2 (src/render/look.ts), what the 60 s fingerprint cannot see: the drawing code never runs there. Here it runs with
// a renderer that draws nothing.
//  - Making and drawing the shadows, at every tier, and making the other tiers' shaders ready take nothing from the
//    world's Math.random (every three.js Geometry, Material and Object3D draws its uuid from it).
//  - The shadow maps leave out no plant whose shadow may be in the view, whatever the view's own meshes are packed with
//    (ocean/plant-cull.ts); drawing them packs nothing, and the same view again gathers nothing again.
process.env.LOOK = '2';
import './node-land';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { DOTWORLD } = await import('../src/data/locations');
const { loadLand } = await import('../src/ocean/land');
const { buildOcean } = await import('../src/ocean/build');
const { oceanScene } = await import('../src/ocean/scenery');
const { U } = await import('../src/render/common');
const { look2Others, look2Plants, look2Level } = await import('../src/render/light2');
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
const r: any = { info, autoClear: true, getRenderTarget: () => null, setRenderTarget: none, clear: none, initRenderTarget: none, render: (sc: any, cm: any) => { drawn++; sc.onBeforeRender(r, sc, cm); } };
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
    const up = () => shadow.proxies.flatMap((P: any) => [...P.values()].map((o: any) => o.mesh.instanceMatrix.version)).join(), was = up();
    shadow.update(r, oceanScene, group, cam); assert.equal(up(), was, 'the same view gathers nothing again'); assert.equal(cull.stats.packs, packs, 'the shadows pack nothing');
    if (name !== 'high') continue;
    fr.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const d = U.uAirSun.value as THREE.Vector3;
    group.traverseVisible((o) => {
      const im = o as THREE.InstancedMesh; const st = look2Plants.has(im) && standOf(im); if (!st || !st.n) return; packed += im.count; stood += st.n;
      for (let c = 0; c < 2; c++) {
        const got = new Set<string>(), px = shadow.proxies[c].get(im.uuid).mesh as THREE.InstancedMesh;
        for (let i = 0; i < px.count; i++) got.add(px.instanceMatrix.array.slice(i * 16, i * 16 + 16).join());
        const bb = im.geometry.boundingBox ?? (im.geometry.computeBoundingBox(), im.geometry.boundingBox!), M = shadow.cams[c].matrixWorldInverse as THREE.Matrix4, R = shadow.cams[c].right;
        for (let i = 0; i < st.n; i++) {
          m.fromArray(st.mat, i * 16); m.decompose(p, q, s); if (c) all++;
          if (got.has(st.mat.slice(i * 16, i * 16 + 16).join())) { if (c) kept++; continue; }
          // left out: no part of its middle (half its own width about), nor of its shadow down to the sea, in the view and the square
          p.y += bb.max.y * s.y * 0.5; const rad = 0.5 * bb.max.x * s.x;
          for (let y = p.y; y > 0; y -= 0.5) {
            sph.center.copy(p).addScaledVector(d, -(p.y - y) / d.y); sph.radius = rad;
            const inSquare = p.clone().applyMatrix4(M); checked++;
            if (Math.abs(inSquare.x) < R && Math.abs(inSquare.y) < R && fr.intersectsSphere(sph)) assert.fail(`a plant whose shadow is in the view was left out (square ${c}, at ${p.toArray().map((n) => n.toFixed(1))})`);
          }
        }
      }
    });
  }
}
assert.ok(packed > 0 && packed < stood * 0.7, `the views' own meshes hold a part of the plants: ${packed} of ${stood}`);
assert.ok(drawn > 0 && kept > 20 && kept < all * 0.8, `the shadows gather some plants, and not all: ${kept} of ${all}`);
const seen = new Map<THREE.Material, THREE.Object3D>();
group.traverse((o: any) => { if (o.material && !Array.isArray(o.material) && !seen.has(o.material)) seen.set(o.material, o); });
const more = look2Others(seen); assert.ok(more.length >= 6, `the other tiers' shaders: ${more.length}`);
shadow.setTier(0, 0); Math.random = own;
assert.equal(taken, 0, `the look took ${taken} draws from the world's Math.random`);
console.log(`look 2: no draws from the world's stream; ${kept} of ${all} plants gathered for the wide square, ${checked} points of those left out all out of sight; ${more.length} shaders made ready`);
