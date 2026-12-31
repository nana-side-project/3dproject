// Look 2's little fish (src/render/school2.ts) keep the owner's rule: none comes from nothing or goes before the lens. A made-up reef and
// a lens that goes through it, by day, at dusk, by night and at dawn. Every fish a camera could see is followed from frame to frame. It
// may come to be there, go, or change its size only where it cannot be seen: down in its coral and not close, past what the water
// lets one see, or out of the picture. And it never jumps.
(globalThis as any).location = { search: '?look=2', hash: '' };
const THREE = await import('three'), { School2 } = await import('../src/render/school2'), { U } = await import('../src/render/common');
let bad = 0; const said = new Map<string, number>(), no = (what: string, more: string) => { bad++; const n = (said.get(what) ?? 0) + 1; said.set(what, n); if (n <= 3) console.log('NO', what, more); };
const H = (a: number, b: number) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const FLOOR = -6, R = 0.9, TOP = 0.8, corals = new Map<string, number[]>(), cells: any[] = [];
for (let cx = -160; cx <= 160; cx += 40) for (let cz = -160; cz <= 160; cz += 40) {
  const M: number[] = [], size: number[] = [], ids: number[] = [];
  for (let i = 0; i < 40; i++) { const x = cx + (H(cx + i, cz) - 0.5) * 40, z = cz + (H(cz, cx + i * 1.7) - 0.5) * 40, s = 0.6 + H(i, cx + cz) * 0.9; M.push(s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, x, FLOOR, z, 1); size.push(s); ids.push(i); corals.set(x.toFixed(2) + ',' + z.toFixed(2), [x, FLOOR, z, s]); }
  cells.push({ x: cx, z: cz, r2: { coral: 'branch', parts: [{ ids, M, size, kind: { top: TOP, R } }] } });
}
const by = () => new THREE.ShaderMaterial(), oc: any = { fish: ['chromis', 'sergeant'].map((id) => ({ sp: { id }, mesh: { userData: { life2: { by: by() } } } })), group: new THREE.Group(), life2: { add() {}, loaded: true }, reef2: { loaded: true, has: () => true }, cells, T: { drawn: () => FLOOR } };
const school: any = new School2(oc), cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 900); U.uSeaH.value = 0; U.uFogDen.value = 0.026; U.uMurk.value = 0;
interface F { s: number; x: number; y: number; z: number; d: number; host: number[] | null }
const eye = new THREE.Vector3(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), v = new THREE.Vector3();
function frame(x: number, y: number, z: number, yaw: number, pitch: number, night: number, t: number) {
  U.uNight.value = night; U.uTime.value = t; cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); school.swim(cam); eye.set(x, y, z); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const out = new Map<string, F>(), take = (k: any, key: string, q: any, n: number, host: number[] | null) => { const M = k.mesh.instanceMatrix.array; for (let i = 0; i < n; i++) { const o = (q.from + i) * 16, X = M[o + 12], Y = M[o + 13], Z = M[o + 14], s = q.seen ? Math.hypot(M[o + 8], M[o + 9], M[o + 10]) * 1.28 : 0; out.set(key + '#' + i, { s, x: X, y: Y, z: Z, d: Math.hypot(X - x, Y - y, Z - z), host }); } };
  for (const [k, q] of school.hosts) take(school.kinds.chromis, 'c' + k, q, q.n, corals.get(k)!); for (const [k, q] of school.rounds) if (q) take(school.kinds.sergeant, 's' + k, q, 11, null);
  return out;
}
const full = (k: string) => (k[0] === 'c' ? 0.066 : 0.115), stats = { frames: 0, seen: 0, came: 0, hid: 0, near: 1e9, most: 0 };
/** Whether a fish there could be made out: in the picture, not past the water's sight, not down in its coral from afar. */
const open = (f: F) => fr.containsPoint(v.set(f.x, f.y, f.z)) && f.d < school.stats.sight && !(f.host && f.d > 19.9 && Math.hypot(f.x - f.host[0], f.z - f.host[2]) < R * f.host[3] * 0.6 && f.y < f.host[1] + TOP * f.host[3] * 0.85);
function run(name: string, n: number, dt: number, at: (k: number) => [number, number, number, number, number, number]) {
  let was = new Map<string, F>(); for (let k = 0; k < n; k++) {
    const t = 1000 + k * dt, now = frame(...at(k), t); stats.frames++; let there = 0;
    for (const [id, f] of now) {
      const o = was.get(id); if (f.s > 0) { there++; stats.near = Math.min(stats.near, f.d); }
      if (f.s > 0 && open(f) && f.s < full(id) * 0.999) no(name + ': one smaller than it is, in plain view', `${id} ${f.s.toFixed(3)} at ${f.d.toFixed(1)} m`);
      if (k && f.s > 0 && !o?.s && open(f) && inWas(f)) no(name + ': one came from nothing', `${id} at ${f.d.toFixed(1)} m`);
      if (o?.s && f.s) { const go = Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z); if (go > 1.6 * dt + (f.d < 1.3 ? 0.12 : 0.02)) no(name + ': one jumped', `${id} ${go.toFixed(2)} m in ${dt} s, ${f.d.toFixed(1)} m off`); }
      if (o && !o.s && f.s) stats.came++; if (o?.s && !f.s) { stats.hid++; if (openWas(o)) no(name + ': one went', `${id} at ${o.d.toFixed(1)} m`); }
    }
    for (const [id, o] of was) if (o.s && !now.has(id) && openWas(o)) no(name + ': one went with its place', id);
    was = now; stats.seen += there; stats.most = Math.max(stats.most, there); last.copy(fr); lastSight = school.stats.sight;
  }
}
// (a fish right before the lens darts aside: up to 4 m/s.) By the picture of the frame before: what comes in at the edge, or goes out by it, is neither
const last = new THREE.Frustum(); let lastSight = 0;
const inWas = (f: F) => last.containsPoint(v.set(f.x, f.y, f.z)), openWas = (o: F) => last.containsPoint(v.set(o.x, o.y, o.z)) && o.d < lastSight && fr.containsPoint(v.set(o.x, o.y, o.z)) && !(o.host && o.d > 19.9 && Math.hypot(o.x - o.host[0], o.z - o.host[2]) < R * o.host[3] * 0.6 && o.y < o.host[1] + TOP * o.host[3] * 0.85);
const near = [...corals.values()].sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2]))[0];
run('through the reef by day', 1600, 0.05, (k) => [near[0] - 60 + k * 0.075, FLOOR + 1.6, near[2] + 0.4, -Math.PI / 2 + 0.3 * Math.sin(k * 0.01), -0.05, 0]);
run('the same by night', 1600, 0.05, (k) => [near[0] - 60 + k * 0.075, FLOOR + 1.6, near[2] + 0.4, -Math.PI / 2 + 0.3 * Math.sin(k * 0.01), -0.05, 1]);
run('up through the surface into the air', 900, 0.05, (k) => [near[0], FLOOR + 1.5 + k * 0.06, near[2] + 6, 0, -0.5 - 0.9 * Math.min(1, k / 300), 0]);
for (const back of [1, -1]) run(back > 0 ? 'dusk' : 'dawn', 3600, 0.4, (k) => [near[0] - 4, FLOOR + 1.6, near[2], -Math.PI / 2, -0.15, back > 0 ? k / 3600 * 0.75 : 0.75 - k / 3600 * 0.75]);
console.log(JSON.stringify({ ...stats, near: +stats.near.toFixed(2), seen: Math.round(stats.seen / stats.frames), corals: school.stats.hosts, schools: school.stats.rounds, lookMs: +school.stats.lookMs.toFixed(1) }));
if (stats.most < 100 || !stats.came || !stats.hid) no('the check saw too little', JSON.stringify(stats));
console.log(bad ? `${bad} NO` : 'ok: no little fish comes from nothing, none goes before the lens'); process.exit(bad ? 1 : 0);
export {};
