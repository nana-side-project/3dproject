// The reef and the ground drawn only where a camera sees them (src/ocean/reef-cull.ts): nothing that shows is left out — what
// is left out in the picture is behind the drawn ground, line by line, or over the sea's underside; the ground's squares hold
// every triangle once; the lighter far shapes stand in only from the air, far off, each colony once; all is put back after;
// nothing draws the world's random numbers. And the waterline's side not drawn (render/split.ts) is one no pixel shows.
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/reef-cull-check.ts
process.env.LOOK = '2';   // (the lighter far shapes are look 2's alone: render/look.ts)
import './node-land';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { GroundTile } from '../src/ocean/reef-cull';
const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(7);
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const { U } = await import('../src/render/common');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const fake = (): any => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, style: {} });
const { buildOcean } = await import('../src/ocean/build');
const { CORAL_GEO } = await import('../src/ocean/models') as any;
const { LowGround, FAR } = await import('../src/ocean/reef-cull');
const { frustumOf } = await import('../src/ocean/plant-cull');
const { swellAt } = await import('../src/ocean/air');
const { SplitView } = await import('../src/render/split');
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fake, createElementNS: fake, getElementById: () => null } });
const oc: any = buildOcean(loc), reef = oc.reef, home = new THREE.Vector3(61, 5, -145);
for (let k = 0; k < 400 && oc.grow(home); k++);
const R = mulberry32(5), cells: any[] = oc.cells; assert.ok(cells.length > 400, 'the island has its reef');

/* the ground's squares: each triangle once, none turned over; the whole again after */
const floors: THREE.Mesh[] = oc.group.children.filter((o: any) => o.isMesh && !o.isInstancedMesh && o.geometry.attributes.aReef && o.geometry.attributes.aAO);
assert.equal(floors.length, 2, 'the near floor and the far one');
const grids = floors.map((m) => { const p = m.geometry.attributes.position; return { half: Math.max(Math.abs(p.getX(0)), Math.abs(p.getZ(0))), n: Math.sqrt(p.count) - 1, pos: p.array as Float32Array }; });
for (const m of floors) {
  const g = m.geometry, ix = g.index!.array, seen = new Set<string>(), whole = g.groups.map((q) => ({ ...q })); let n = 0;
  const fine = g.userData.fine as number, tiles = g.userData.tiles as GroundTile[], P = g.attributes.position; assert.ok(fine > 0 && tiles.length > 0);   // (after the grid's own triangles: the same tiles in fewer, look 2)
  for (let t = 0; t < fine; t += 3) { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]], lo = Math.min(a, b, c); seen.add((a === lo ? [a, b, c] : b === lo ? [b, c, a] : [c, a, b]).join()); }
  assert.equal(seen.size, fine / 3, 'each triangle once');
  for (const q of whole) { assert.equal(q.start, n); n += q.count; } assert.equal(n, fine, 'the groups hold it all');
  // (each tile in fewer triangles: over the very ground of its own ones, none turned over or doubled, its rim every corner of the grid,
  // so that no gap opens to a neighbour drawn otherwise; the water's edge in the grid's own; and it all together the rest of the index)
  const W = Math.sqrt(P.count), cell = Math.abs(P.getX(1) - P.getX(0)); let end = fine; const parts: { start: number; count: number }[] = [];
  const over = (q: { start: number; count: number }) => { let area = 0; const rim = new Map<string, number>(), beach = new Set<string>();
    for (let t = q.start; t < q.start + q.count; t += 3) { const v3 = [ix[t], ix[t + 1], ix[t + 2]], [a, b, c] = v3, A = (P.getZ(b) - P.getZ(a)) * (P.getX(c) - P.getX(a)) - (P.getX(b) - P.getX(a)) * (P.getZ(c) - P.getZ(a)); assert.ok(A > 0, 'none turned over'); area += A / 2;
      if (v3.some((i) => P.getY(i) > -1.45 && P.getY(i) < 1.85)) beach.add([...v3].sort((x, y) => x - y).join());
      for (let e = 0; e < 3; e++) { const i = v3[e], j = v3[(e + 1) % 3], k = Math.min(i, j) + ',' + Math.max(i, j); rim.set(k, (rim.get(k) ?? 0) + 1); } }
    const edge: string[] = []; for (const [k, c] of rim) { assert.ok(c < 3, 'a side of two at most'); if (c === 1) { edge.push(k); const [i, j] = k.split(',').map(Number); assert.ok(Math.abs((i % W) - (j % W)) < 2 && Math.abs(Math.floor(i / W) - Math.floor(j / W)) < 2, 'a gap at the rim'); } }
    return { area, edge: edge.sort().join(' '), beach: [...beach].sort().join(' ') }; };
  for (const t of tiles) { const own = over(t); assert.equal(t.far!.length, 2); for (const f of t.far!) { parts.push(f); assert.ok(f.count <= t.count); const o = over(f); assert.ok(Math.abs(o.area - own.area) < cell * cell * 0.01, 'the same ground'); assert.equal(o.edge, own.edge, 'the same rim'); assert.equal(o.beach, own.beach, "the water's edge as it is"); } }
  for (const f of parts.sort((a, b) => a.start - b.start)) { assert.equal(f.start, end); end += f.count; } assert.equal(end, ix.length, 'and nothing else');
}
const wholes = floors.map((m) => m.geometry.groups), ground = new LowGround(grids);
for (let k = 0; k < 4000; k++) {   // (never higher than the ground drawn there)
  const x = (R() - 0.5) * 1.9 * ground.half, z = (R() - 0.5) * 1.9 * ground.half, w = R() * R() * 60, d = R() * R() * 60, lo = ground.low(x, z, x + w, z + d);
  for (let i = 0; i < 12; i++) { const h = ground.at(x + R() * w, z + R() * d); if (!Number.isNaN(h)) assert.ok(lo <= h + 1e-4, `the ground's low ${lo} over ${h}`); }
}

/* from many places: what is not drawn cannot be seen */
const near = 0.08, m4 = new THREE.Matrix4(), v = new THREE.Vector3(), eye = new THREE.Vector3();
const surface = new THREE.Object3D(); surface.visible = false;
const behind = (p: THREE.Vector3) => { const L = eye.distanceTo(p), n = Math.ceil(L / 0.5); for (let k = 1; k < n; k++) { const t = k / n; if (eye.y + (p.y - eye.y) * t < ground.at(eye.x + (p.x - eye.x) * t, eye.z + (p.z - eye.z) * t)) return true; } return false; };
const was = cells.map((c) => [c.mesh.visible, c.hi?.visible, c.far?.visible]), extra = [...new Set(cells.map((c) => c.clump).filter(Boolean))] as any[];
const draws = Math.random; let drew = 0; const counted = () => { drew++; return draws(); };
let out = 0, hid = 0, far = 0, mound = 0, tiles = 0, coarse = 0;
for (let k = 0; k < 60; k++) {
  Math.random = draws; const under = k % 4 === 3, c = new THREE.PerspectiveCamera([70, 42, 22, 100][(k >> 2) % 4], 16 / 9, near, under ? 460 : 90000); Math.random = counted;
  for (let q = 0; q < 200; q++) { const x = home.x + (R() - 0.5) * 700, z = home.z + (R() - 0.5) * 700, h = ground.at(x, z); if (under ? h < -2 : h > 0.3) { c.position.set(x, under ? h + 0.5 + R() * (-0.9 - h) : h + 0.6 + R() * (k % 5 ? 4 : 60), z); break; } }
  c.rotation.set((R() - 0.6) * 0.8, R() * 6.28, 0, 'YXZ'); c.updateMatrixWorld(); eye.copy(c.position); surface.visible = under; surface.position.y = 0; U.uLodPos.value.copy(eye);
  reef.view(c, surface); const st = reef.stats, fr = frustumOf(c), inside = (p: THREE.Vector3) => fr.planes.every((q) => q.distanceToPoint(p) >= 0);
  far += st.far; mound += st.clumps; tiles += st.tiles; if (under) assert.equal(st.far + st.clumps, 0, 'under the water the corals are their own shapes');
  for (const e of cells) {
    const clumped = !!(e.big ? e.clump?.rock : e.clump?.coral)?.visible, shown = e.mesh.visible || e.far?.visible || e.hi?.visible || clumped;
    const own = +!!e.mesh.visible + +!!e.far?.visible, twice = own + +clumped > 1;   // (twice over only where neither shows: a shape's buffers readied)
    if (shown && !twice) continue; out++;
    const P = e.mesh.geometry.attributes.position; let some = false;
    for (let i = 0; i < e.mesh.count; i += Math.max(1, Math.floor(e.mesh.count / 5))) { e.mesh.getMatrixAt(i, m4); for (let q = 0; q < 6; q++) { v.fromBufferAttribute(P, Math.floor(R() * P.count)).applyMatrix4(m4); if (inside(v)) { some = true; assert.ok((under && v.y > 0) || behind(v), `a coral left out in plain sight, from ${eye.toArray().map((n) => n.toFixed(1))}`); } } }
    if (some) hid++;
  }
  floors.forEach((m, f) => {   // (the ground: its triangles out of the groups drawn)
    const g = m.geometry, ix = g.index!.array, p = g.attributes.position; if (g.groups === wholes[f]) return;
    const fine = g.userData.fine as number, tl = g.userData.tiles as GroundTile[], has = (s: number) => g.groups.some((q) => s >= q.start && s < q.start + q.count);
    for (const q of tl) { const ways = [q, ...q.far!].filter((w) => w.count && has(w.start)); assert.ok(ways.length < 2, 'the ground there twice'); if (ways[0] && ways[0] !== q) { coarse++; for (const w of ways) assert.ok(has(w.start + w.count - 1), 'a tile cut short'); assert.ok(q.box.distanceToPoint(eye) > 30, 'few triangles close by'); } }
    const drawn = (t: number) => has(t) || tl.some((q) => t >= q.start && t < q.start + q.count && q.far!.some((w) => w.count && has(w.start)));
    for (let i = 0; i < 1500; i++) { const t = 3 * Math.floor(R() * fine / 3); if (drawn(t)) continue; v.fromBufferAttribute(p, ix[t]); v.y += 0.02; if (inside(v) && !(under && v.y > 0)) assert.ok(behind(v), 'the ground left out in plain sight'); }
  });
  reef.done();
  cells.forEach((e, i) => assert.deepEqual([e.mesh.visible, e.hi?.visible, e.far?.visible], was[i], 'put back')); assert.ok(extra.every((q) => !q.coral?.visible && !q.rock?.visible)); floors.forEach((m, i) => assert.equal(m.geometry.groups, wholes[i]));
}
assert.equal(drew, 0, 'no random draws'); Math.random = draws;
assert.ok(out > 5000 && hid > 200 && far > 50 && mound > 0 && tiles > 0 && coarse > 0, `the check saw too little: ${[out, hid, far, mound, tiles, coarse]}`);
{ reef.on = false; const c = new THREE.PerspectiveCamera(); c.updateMatrixWorld(); reef.view(c, surface); assert.equal(reef.stats.hidden, 0); assert.deepEqual(cells.map((e) => [e.mesh.visible, e.hi?.visible, e.far?.visible]), was); reef.done(); reef.on = true; }

/* the lens: a longer one shows a coral bigger, so the lighter shapes start further off, by just as much */
{
  const from = (fov: number) => {   // (the nearest cell in a lighter shape, over every way round from places low over the lagoon)
    let near = Infinity, some = 0; const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.08, 90000), r = mulberry32(12); surface.visible = false;
    for (let k = 0; k < 24; k++) {
      let x = 0, z = 0; do { x = home.x + (r() - 0.5) * 700; z = home.z + (r() - 0.5) * 700; } while (!(ground.at(x, z) < -1)); c.position.set(x, 1.5 + r() * 2, z);
      for (let q = 0; q < 360 / fov; q++) { c.rotation.set(0, q * fov * Math.PI / 180, 0, 'YXZ'); c.updateMatrixWorld(); reef.view(c, surface);
        for (const e of cells) { const m = !!(e.big ? e.clump?.rock : e.clump?.coral)?.visible; if (e.mesh.visible || !(e.far?.visible || m)) continue; some++; for (let i = 0; i < e.mesh.count; i++) { e.mesh.getMatrixAt(i, m4); near = Math.min(near, v.setFromMatrixPosition(m4).distanceTo(c.position)); } }
        reef.done(); }
    }
    return { near, some };
  }, off = (fov: number) => FAR * Math.tan(Math.PI / 6) / Math.tan(fov * Math.PI / 360), at = [70, 44, 22].map(from);
  console.log('lighter shapes from', at.map((q) => `${q.near.toFixed(0)} m (${q.some})`).join(', '), 'at 70, 44, 22 degrees');
  assert.ok(at[0].some > 100); [70, 44, 22].forEach((f, i) => assert.ok(at[i].near > off(f), `at ${f} degrees no nearer than ${off(f).toFixed(0)} m`));
}

/* the far shapes: as big as those they stand for, and the shapes places are worked out from as they were */
{
  const a = new THREE.Box3(), b = new THREE.Box3(), done = new Set();
  for (const e of cells) if (e.far) {
    const g = e.mesh.geometry, q = e.far.geometry; assert.equal(e.far.instanceMatrix, e.mesh.instanceMatrix); assert.equal(e.far.count, e.mesh.count); if (done.has(g.attributes.position)) continue; done.add(g.attributes.position);
    assert.ok(Object.values(CORAL_GEO).flat().some((s: any) => s.attributes.position === g.attributes.position)); a.setFromBufferAttribute(g.attributes.position); b.setFromBufferAttribute(q.attributes.position);
    assert.ok(a.min.distanceTo(b.min) < 0.25 && a.max.distanceTo(b.max) < 0.25, 'the far shape as big'); assert.ok((q.index ?? q.attributes.position).count < 0.55 * (g.index ?? g.attributes.position).count, 'and lighter');
  }
  assert.ok(done.size >= 6);
}

/* the waterline: a side left out is one no pixel shows any of */
{
  const split = new SplitView(), got = { both: 0, air: 0, water: 0 }; U.uSwell.value = 0.6;
  for (let k = 0; k < 900; k++) {
    const c = new THREE.PerspectiveCamera(70, [16 / 9, 0.5][k % 2], 0.08, 460), x = 300 + R() * 200, z = 300 + R() * 200; U.uTime.value = R() * 500; U.uSwell.value = R() * 1.2;
    c.position.set(x, swellAt(x, z) + (R() - 0.5), z); c.rotation.set((R() - 0.5) * 2, R() * 6.28, (R() - 0.5) * 0.2, 'YXZ'); c.updateProjectionMatrix();
    const side = split.sides(c, swellAt, U.uSwell.value); got[side]++; if (side === 'both') continue;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
      const d = v.set(i / 6 - 1, j / 6 - 1, -1).applyMatrix4(c.projectionMatrixInverse).applyQuaternion(c.quaternion).normalize(), s = c.position.y + 0.3 * d.y - swellAt(x + 0.3 * d.x, z + 0.3 * d.z);
      assert.ok(side === 'air' ? s - 0.033 > 0.05 : s + 0.033 < -0.02, 'the side left out shows');
    }
  }
  assert.ok(got.air > 20 && got.water > 20 && got.both > 20, JSON.stringify(got));
  console.log(`waterline: ${got.both} of 900 need both sides, ${got.air} the air's alone, ${got.water} the water's`);
}
console.log(`reef cull: ${cells.length} cells, 60 cameras: ${out} left out, ${hid} of them in the picture behind the ground or over the water; ${far} in far shapes, ${mound} stretches as mounds, ${coarse} squares of ground in few triangles`);
process.exit(0);
