// The shadows on the land, look 2 (render/look.ts, render/light2.ts): the sun's, and at night the moon's, drawn before the
// picture into one depth map, outside three.js's own lights and shadow maps (this scene has none, and theirs would be drawn
// again for every view of it). Two squares: one close about the view, fine enough for a finger, drawn every frame; and one
// out to where the single trees end (ocean/forest.ts), kept from frame to frame. Each is held to whole texels as the view
// moves, so an edge does not crawl.
//  - Who casts: every mesh whose material says so (light2.ts look2Mat), with its own vertex shader — so it sways, bends
//    and hides as it is drawn. The plants stand by the thousand in meshes packed with what each camera sees
//    (ocean/plant-cull.ts): here they are taken from the lists of all of them, and nothing is packed for the light.
//  - A plant left out before the camera (ocean/ghost.ts) lets most of the light through too: its shadow breaks up into
//    flecks and all but goes, at the pace the plant itself does (THIN, thinMat). In the near square only, which holds all of the
//    view that is close enough to be stood in the way of.
//  - The near square: the plants near it gathered (light2.ts look2Plants), the trees in their coarser shape; of these only
//    what can throw its shadow into the view: a caster is followed down the light's way to the ground, and left out when
//    all of that is out of sight, or further along the light than the near square is read (NEAR2: a low sun looks down the
//    whole island). The residents and their things as they are.
//  - The far square lies about the ground under the camera, whichever way it looks: turning needs nothing drawn. It is drawn
//    again when the camera has gone AWAY m, the light has turned a step, a tree was felled or has grown, or a thing that
//    stands still was put there or taken away; and once a MINUTE all the same. A new one is drawn a part a frame beside
//    the old (SPREAD frames), then takes its place at once; after a cut, or a leap of the clock, what the view needs in one frame and the rest in the next eight.
//    What moves is not in it: not the residents, nor a thing until it has stood still a while. The wind is left out.
//  - The two are drawn by one light, the far one's, so that a shadow does not break where the one gives way to the other.
//  - The look only: nothing here is read by the world; three.js's ids come from a stream of their own.
import * as THREE from 'three';
import { U } from './common';
import { standOf } from '../ocean/plant-cull';
import { DEPTH2, L2U, LOW2, NEAR2, land2Sky, look2Before, look2Far, look2Gone, look2Level, look2Movers, look2Plants, quietIds, setLook2Level, type Cast, type FarPlants } from './light2';

const LAYER = [6, 7];                 // (casters are also on these layers, one a square; the shadow cameras see only theirs)
const R = [19, 105];                  // how far about its middle each square reaches (m)
const DEPTH = DEPTH2, BACK = DEPTH / 2;        // the depth the light looks through, and how far back it stands
const STEP = 2.5;                     // the near square's plants are gathered again when it has moved this far
const TURN = 0.1, TURNED = Math.cos(TURN * 0.8);   // ... or the view has turned (rad: gathered for a view wider by this)
const AWAY = 12, CUT = 62;            // the far square is drawn anew when the camera is this far from its middle; at once, past CUT (nearer, the old one still holds 40 m and more round the camera while the new one is drawn beside it)
const REST_IN = 8;                    // (the rest of one drawn at once: over so many)
const SPREAD = 28, MINUTE = 60;       // over how many frames; and how long one is kept at most (s)
const STILL = 1.5, REST = 2;          // a thing stands still after this long (s); for things alone, no sooner than this after the last
const LONGER = 2, LONGEST = 240;      // ... and one that stood and stirs again must stand so many times as long the next time (s, at most)
const FINE = 64;                      // a thing that has moved less than one part in this (m) has not: the far square's texels are 0.1 m
const SOFT = 16;                      // a tree so far up the light from what is looked at (m) throws its shadow by its coarser shape
const LEAP = 0.035;                   // the light has leapt (rad): at once
const CAST_FS = 'void main(){}';
/** How far the light may turn before the shadows follow (rad): a sixth of a degree with the sun high; low down, where a
 *  tree's shadow is long, so little that its end moves a hand's width or two. */
const turnOf = (y: number) => Math.min(0.003, Math.max(2e-4, 0.25 * y * y / 8));

const THIN = 0.86;                    // how much of the light a plant left out lets by
const uGo = { value: new THREE.Vector2() };   // (where the near square's texels lie on the light's own grid: the flecks stay put as the view moves)
/** A caster that lets light by in flecks a hand or so across, as much as its instance colour's red says. */
function thinned(m: THREE.ShaderMaterial): THREE.ShaderMaterial {
  m.vertexShader = m.vertexShader.replace(/void\s+main\s*\(\s*\)\s*\{/, `varying float vThin; void main(){\n#ifdef USE_INSTANCING_COLOR\nvThin = instanceColor.r;\n#else\nvThin = 0.0;\n#endif\n`);
  m.fragmentShader = m.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, `varying float vThin; uniform vec2 uGo;
    float thH(vec2 p){ return fract(52.9829189 * fract(dot(mod(p, 289.0), vec2(0.06711056, 0.00583715)))); }
    float thN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(thH(i), thH(i + vec2(1.0, 0.0)), f.x), mix(thH(i + vec2(0.0, 1.0)), thH(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main(){ { vec2 q = gl_FragCoord.xy + uGo; float k = clamp(thN(q / 9.0) * 0.65 + thN(q / 4.0 + 17.0) * 0.35, 0.0, 1.0); if (smoothstep(0.12, 0.88, k) < vThin * ${THIN.toFixed(2)}) discard; }\n`);
  m.uniforms = { ...m.uniforms, uGo }; return m;
}

interface Row { src: THREE.InstancedMesh; plant: { mat: THREE.ShaderMaterial; lo?: THREE.BufferGeometry }; all: { n: number; mat: Float32Array; ver: number; col?: Float32Array; painted?: number } }
interface Proxy { mesh: THREE.InstancedMesh; thin: THREE.InstancedMesh | null; dim: THREE.InstancedMesh | null; painted: number; ver: number; n: number; at: THREE.Vector3; dir: THREE.Vector3; eye: THREE.Vector3; view: number; seen: number }
interface Thing { mesh: THREE.Mesh; hash: number; since: number; wait: number; seen: number; x: number; z: number; r: number }
interface Bin { geo: THREE.BufferGeometry; mat: THREE.ShaderMaterial; a: Float32Array; n: number; tris: number; wide: number; hi: number; mesh: THREE.InstancedMesh | null; first: number }
/** A far square: where, by which light, in which part of the map, and what stood there. */
interface Far { at: THREE.Vector3; dir: THREE.Vector3; moon: boolean; slot: number; M: THREE.Matrix4; ver: number; sig: number; t: number }
interface Job { far: Far; world: THREE.Matrix4; inv: THREE.Matrix4; step: number; b: number; i: number; begun: boolean; first: boolean; ahead: boolean }

export class LandShadow {
  private rt: THREE.WebGLRenderTarget | null = null; private size = 0;
  private cams: THREE.OrthographicCamera[]; private scenes: THREE.Scene[];
  private mats = new Map<string, THREE.ShaderMaterial>(); private ids = new WeakMap<THREE.Material, number>(); private idN = 0;
  private proxies = new Map<number, Proxy>();   // (by the mesh's number: ids made apart, each by quietIds, can be the same)
  private dir = new THREE.Vector3(0, 0, 0); private want = new THREE.Vector3(); private frame = 0; private noted = -2;
  private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private M = new THREE.Matrix4(); private c = new THREE.Vector3(); private f = new THREE.Vector3(); private at = new THREE.Vector3(); private bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  private front: Far | null = null; private job: Job | null = null; private root: THREE.Object3D | null = null;
  private bins = new Map<THREE.BufferGeometry, Bin>(); private things: Thing[] = []; private known = new WeakMap<THREE.Object3D, Thing>();
  /** What the last frame's shadows took (LAB): draws, triangles, plants gathered; the far square: how many times drawn, why the
   *  last time, whether a part of one was drawn this frame, and what is in it. */
  stats = { draws: 0, tris: 0, plants: 0, far: { made: 0, why: '', draws: 0, tris: 0, plants: 0, things: 0 } };
  /** The maps are being drawn: this is no view of the island, and nothing is to be packed for it (main.ts). */
  drawing = false;
  constructor() {
    this.cams = quietIds(() => R.map((r, i) => { const c = new THREE.OrthographicCamera(-r, r, r, -r, 0, DEPTH); c.layers.set(LAYER[i]); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; return c; }));
    this.scenes = quietIds(() => R.map(() => { const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; return s; }));
  }
  // the view the casters are sorted for: its edges (inward normals; the last one behind it), a little wider than it is, and
  // the light's way. Counted up when the view has turned out of what was allowed for
  private edge = Array.from({ length: 5 }, () => new THREE.Vector3()); private eye = new THREE.Vector3(); private facing = new THREE.Vector3(); private up = new THREE.Vector3(); private lens = ''; private view = 0;
  private look(cam: THREE.PerspectiveCamera, fwd: THREE.Vector3) {
    this.eye.copy(cam.position); const lens = cam.fov.toFixed(1) + '/' + cam.aspect.toFixed(3), e = cam.matrixWorld.elements;
    const top = this.X2.set(e[4], e[5], e[6]);
    if (lens === this.lens && fwd.dot(this.facing) > TURNED && top.dot(this.up) > TURNED) return;
    this.lens = lens; this.facing.copy(fwd); this.up.copy(top); this.view++;
    const v = Math.min(1.5, cam.fov * Math.PI / 360 + TURN), h = Math.min(1.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + TURN);
    const put = (i: number, x: number, y: number, z: number) => this.edge[i].set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z);
    put(0, Math.cos(h), 0, -Math.sin(h)); put(1, -Math.cos(h), 0, -Math.sin(h)); put(2, 0, Math.cos(v), -Math.sin(v)); put(3, 0, -Math.cos(v), -Math.sin(v)); put(4, 0, 0, -1);
  }
  private X2 = new THREE.Vector3(); private mid = 0; private deep = NEAR2;
  /** Whether a ball at (x, y, z), or its shadow on its way down to the sea's level, may be in the view. */
  private shows(x: number, y: number, z: number, r: number) {
    const d = this.dir, L = Math.max(0, y + r + 2) / d.y; x -= this.eye.x; y -= this.eye.y; z -= this.eye.z;
    for (const n of this.edge) if (x * n.x + y * n.y + z * n.z + Math.max(0, -L * (d.x * n.x + d.y * n.y + d.z * n.z)) < -r) return false;
    return true;
  }
  /** By the tier: 0 no maps, 1 one square, 2 two; and a square's texels across. (Side by side in the map: the near one, and
   *  with it two far ones, the one in use and the one being drawn.) */
  setTier(cascades: number, size: number) {
    setLook2Level(cascades); const s = cascades ? size : 0, w = s * (cascades > 1 ? 3 : 1);
    if (s === this.size && !!this.rt === !!s && (!s || this.rt?.width === w)) return;
    this.rt?.dispose(); this.rt?.depthTexture?.dispose(); this.rt = null; this.size = s; this.front = this.job = this.ready2 = null;
    if (s) this.rt = quietIds(() => {
      const t = new THREE.WebGLRenderTarget(w, s, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
      const d = new THREE.DepthTexture(w, s, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; t.scissorTest = true; return t;
    });
    L2U.uL2Map.value = this.rt?.depthTexture ?? null; L2U.uL2T.value.z = 0;
    R.forEach((r, i) => { (L2U.uL2T.value as THREE.Vector4).setComponent(i, 2 * r / Math.max(1, s)); }); L2U.uL2T.value.w = 1 / Math.max(1, s);
  }
  // the material a caster is drawn into the map with: its own vertex shader, and nothing (or its cut-out) for the rest.
  // calm: with no wind, for the square that is kept (a shadow caught at the end of its sway would jump when drawn again)
  private castMat(src: THREE.ShaderMaterial, inst: boolean, calm = false, thin = false) {
    const c = src.userData.l2Cast as Cast; let id = this.ids.get(src);
    if (id === undefined) { id = this.idN++; this.ids.set(src, id); }
    const key = (c.shared ? 'v' + src.vertexShader.length : 'm' + id) + (inst ? 'i' : '') + (calm ? 'c' : '') + (thin ? 't' : '');   // (the residents' sixty colours cast alike)
    let m = this.mats.get(key);
    if (!m) { m = quietIds(() => new THREE.ShaderMaterial({ uniforms: calm ? { ...src.uniforms, uTime: { value: 0 }, uWind: { value: new THREE.Vector4() } } : src.uniforms, defines: { ...src.defines }, vertexShader: src.vertexShader, fragmentShader: c.frag ?? CAST_FS, side: THREE.DoubleSide, colorWrite: false })); if (thin) thinned(m); this.mats.set(key, m); }
    return m;
  }
  /** Where the picture is about to cut to, if that is known (the live page's way through the sky): its far square is drawn beside the one
   *  in use, a part a frame, and taken up at the cut, which then costs no more than another frame. Null: nowhere. */
  next: { x: number; z: number } | null = null; private ready2: Far | null = null;
  private aheadOf(moon: boolean, plan: FarPlants | undefined, now: number) {
    const q = this.next, f = this.front; if (!q || !f || this.job || Math.hypot(q.x - f.at.x, q.z - f.at.z) < CUT || (this.ready2 && Math.hypot(q.x - this.ready2.at.x, q.z - this.ready2.at.z) < AWAY)) return;
    this.begin(moon, plan, now, false, this.X2.set(q.x, 0, q.z)); this.job!.ahead = true;
  }
  /** Off for this frame (under the water, no sea with land): the painted shade is used throughout. */
  off(r: THREE.WebGLRenderer) { L2U.uL2T.value.z = 0; this.ready(r); }
  // (the map made on the GPU before anything that may read it is drawn: a shader whose shadow sampler has no texture yet
  // is not drawn at all)
  private ball = new THREE.Sphere();
  private made: THREE.WebGLRenderTarget | null = null;
  private ready(r: THREE.WebGLRenderer) { if (this.rt && this.made !== this.rt) { r.initRenderTarget(this.rt); this.made = this.rt; } }
  // draw into one square's part of the map from here on
  private into(r: THREE.WebGLRenderer, slot: number, clear: boolean) {
    const rt = this.rt!, s = this.size; rt.viewport.set(slot * s, 0, s, s); rt.scissor.set(slot * s, 0, s, s); r.setRenderTarget(rt); if (clear) r.clear(false, true, false);
  }
  // the light's own axes (this.X, this.Y) for the way it comes from
  private axes(Z: THREE.Vector3) { this.X.set(0, 0, 1).cross(Z).normalize(); this.Y.crossVectors(Z, this.X); }
  // a square's camera: about c, held to whole texels
  private aim(c: THREE.Vector3, Z: THREE.Vector3, i: number, out: THREE.Matrix4) {
    const X = this.X, Y = this.Y, tx = 2 * R[i] / this.size, u = Math.round(c.dot(X) / tx) * tx, v = Math.round(c.dot(Y) / tx) * tx, w = c.dot(Z) + BACK;
    out.makeBasis(X, Y, Z).setPosition(X.x * u + Y.x * v + Z.x * w, X.y * u + Y.y * v + Z.y * w, X.z * u + Y.z * v + Z.z * w); return [u, v];
  }
  /** The light of the moment, and the shadows about `cam` drawn from everything under `root` (in `scene`). ground: its height. */
  update(r: THREE.WebGLRenderer, scene: THREE.Scene, root: THREE.Object3D, cam: THREE.PerspectiveCamera, ground: (x: number, z: number) => number = () => 0) {
    land2Sky(); this.ready(r); const T = L2U.uL2T.value; T.z = 0;
    const n = look2Level(); if (!n || !this.rt) return;
    const sun = U.uAirSun.value as THREE.Vector3, moon = U.uAirMoon.value as THREE.Vector3, byMoon = sun.y < -0.05;
    const from = byMoon ? moon : sun, E = byMoon ? L2U.uL2Moon.value : L2U.uL2Sun.value;
    if (E.x + E.y + E.z < (byMoon ? 0.004 : 0.008) || (byMoon && moon.y < 0.03)) return;   // (nothing to cast by: a moonless night, full cloud)
    this.frame++; const now = U.uTime.value as number, anew = root !== this.root, fresh = anew || (n > 1 && this.noted !== this.frame - 1);   // (fresh: nobody looked at what stands here the frame before — a tier without the far square — so all of it is taken to have stood)
    if (n > 1) this.noted = this.frame;
    if (anew) { this.root = root; this.front = this.job = this.ready2 = null; this.known = new WeakMap(); }
    // (the light's direction, never flatter than 5 degrees)
    const d = this.want.copy(from); d.y = Math.max(d.y, 0.09); d.normalize();
    if (n < 2 && d.distanceTo(this.dir) > turnOf(d.y)) this.dir.copy(d);
    if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld(); cam.updateMatrixWorld(); for (const f of look2Before) f();
    // who casts
    const live: THREE.Mesh[] = [], plants: Row[] = [], tiny = n > 1 ? 4 * R[1] / this.size : 0; this.things.length = 0;
    const walk = (o: THREE.Object3D, moves: boolean) => {
      if (!o.visible) return; moves ||= look2Movers.has(o);
      const m = o as THREE.Mesh;
      if (m.isMesh && !Array.isArray(m.material) && !look2Gone.has(m) && !m.userData.record) {   // (record: a resident's old body, moved but not drawn — robots/acting)
        const plant = look2Plants.get(m), all = plant && standOf(m), inst = (m as THREE.InstancedMesh).isInstancedMesh;
        if (plant) { if (all?.n) plants.push({ src: m as THREE.InstancedMesh, plant, all }); }
        else if ((m.material as THREE.Material).userData.l2Cast && !(inst && !(m as THREE.InstancedMesh).count)) { m.layers.enable(LAYER[0]); live.push(m); if (n > 1 && !moves && !m.userData.l2Near) this.note(m, inst, tiny, now, fresh); }
      }
      for (const c of o.children) walk(c, moves);
    };
    walk(root, false);
    const st = this.stats; st.draws = st.tris = st.plants = st.far.draws = st.far.tris = 0;
    const keepT = r.getRenderTarget(), auto = r.autoClear, mAuto = scene.matrixWorldAutoUpdate, mats = live.map((m) => m.material as THREE.ShaderMaterial);
    this.drawing = true; scene.matrixWorldAutoUpdate = false; r.autoClear = false;
    try {
      if (n > 1) {
        this.at.set(cam.position.x, Math.max(0, ground(cam.position.x, cam.position.z)), cam.position.z); if (!(this.at.y < 1e4)) this.at.y = 0;
        const plan = look2Far.get(root), R2 = this.ready2; let why = this.why(byMoon, plan, now);
        if (why === '!cut' && R2 && R2.moon === byMoon && Math.hypot(this.at.x - R2.at.x, this.at.z - R2.at.z) < AWAY && this.want.distanceTo(R2.dir) < 0.01) { this.front = R2; this.ready2 = this.job = null; st.far.why = 'ahead'; why = ''; }
        else if (why && why[0] !== '!' && this.next) why = '';   // (on the way elsewhere: what lies ahead is what is drawn)
        if (why) { if (why[0] === '!') { this.dir.copy(this.want); this.look(cam, cam.getWorldDirection(this.f)); } this.begin(byMoon, plan, now, why[0] === '!'); st.far.why = why; } else this.aheadOf(byMoon, plan, now);
        if (this.job) this.part(r, scene, tiny);
        const far = this.front!; this.dir.copy(far.dir); (L2U.uL2M.value[1] as THREE.Matrix4).copy(far.M); L2U.uL2Far.value = far.slot;
      }
      const Z = this.dir; this.axes(Z); L2U.uL2Dir.value.set(Z.x, Z.y, Z.z, byMoon ? 1 : 0);
      // the near square: the ball that holds the view from the lens out to where it is as wide as this square: the same
      // size however the camera turns or zooms, so its texels stay the same size too
      const tan = Math.tan(cam.fov * Math.PI / 360) * Math.sqrt(1 + cam.aspect * cam.aspect), fwd = cam.getWorldDirection(this.f); this.look(cam, fwd);
      const rad = R[0], reach = tan >= 1 ? rad / tan : 2 * rad / (1 + tan * tan); this.c.copy(cam.position).addScaledVector(fwd, Math.min(tan >= 1 ? reach : rad, rad));
      const oc = this.cams[0], [u, v] = this.aim(this.c, Z, 0, oc.matrixWorld), tx = 2 * R[0] / this.size; uGo.value.set(Math.round(u / tx) % 7225, Math.round(v / tx) % 7225); oc.matrixWorldInverse.copy(oc.matrixWorld).invert();
      (L2U.uL2M.value[0] as THREE.Matrix4).multiplyMatrices(this.bias, oc.projectionMatrix).multiply(oc.matrixWorldInverse);
      // (how far along the light it is read: with a low sun only about what is looked at, a few metres before the lens; the rest is the far square's)
      const hi = Math.min(1, Math.max(0, (Z.y - 0.12) / 0.4)); this.deep = LOW2 + (NEAR2 - LOW2) * hi; this.mid = this.X2.copy(cam.position).addScaledVector(fwd, 8).lerp(this.c, hi).dot(Z);
      L2U.uL2Deep.value.set(0.5 - (this.mid - this.c.dot(Z)) / DEPTH, DEPTH / this.deep);
      live.forEach((m, i) => { m.material = this.castMat(mats[i], !!(m as THREE.InstancedMesh).isInstancedMesh); });
      this.gather(plants, u, v); this.into(r, 0, true);
      r.render(this.scenes[0], oc); st.draws += r.info.render.calls; st.tris += r.info.render.triangles;
      r.render(scene, oc); st.draws += r.info.render.calls; st.tris += r.info.render.triangles;
      T.z = 1;
    } finally {
      this.drawing = false; live.forEach((m, i) => { m.material = mats[i]; });
      r.autoClear = auto; scene.matrixWorldAutoUpdate = mAuto; r.setRenderTarget(keepT);
    }
  }

  /* ---------- the far square ---------- */
  // a thing that casts, as it stands: since when it has been so. (An instanced one is taken to be anywhere)
  private note(m: THREE.Mesh, inst: boolean, tiny: number, now: number, fresh: boolean) {
    let x = 0, z = 0, rad = Infinity;
    if (!inst) {
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const b = this.ball.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld); if (b.radius < tiny) return;   // (smaller than the wide square's texels)
      x = b.center.x; z = b.center.z; rad = b.radius;
    }
    const e = m.matrixWorld.elements; let h = m.id ^ Math.imul(m.geometry.id, 7919);
    for (let k = 0; k < 16; k++) if (k % 4 < 3) h = Math.imul(h ^ Math.round(e[k] * FINE), 16777619);
    if (inst) h = Math.imul(h ^ (m as THREE.InstancedMesh).count, 16777619) ^ (m as THREE.InstancedMesh).instanceMatrix.version;
    let t = this.known.get(m); if (!t) this.known.set(m, t = { mesh: m, hash: h, since: fresh ? -1e9 : now, wait: STILL, seen: this.frame, x, z, r: rad });
    if (fresh) { t.hash = h; t.since = -1e9; }
    else if (t.hash !== h || t.seen < this.frame - 1) {   // (what sways, or is taken out and put back over and over, would have the square drawn again each time)
      const stood = now - t.since; if (stood >= t.wait && stood < 1e8) t.wait = stood > t.wait * 10 ? STILL : Math.min(LONGEST, t.wait * LONGER);
      t.hash = h; t.since = now;
    }
    t.seen = this.frame; t.x = x; t.z = z; t.r = rad; this.things.push(t);
  }
  // the things standing still about a place, and one number for all of them as they stand
  private standing(at: THREE.Vector3, now: number, f?: (t: Thing) => void) {
    let s = 0; for (const t of this.things) if (now - t.since >= t.wait && Math.hypot(t.x - at.x, t.z - at.z) - t.r < R[1] * 1.3) { s = (s + Math.imul(t.hash, 2654435761)) | 0; f?.(t); }
    return s;
  }
  // why the far square is to be drawn anew, if it is ('!': at once)
  private why(moon: boolean, plan: FarPlants | undefined, now: number) {
    const f = this.front; if (!f) return '!first';
    const gone = Math.hypot(this.at.x - f.at.x, this.at.z - f.at.z), turned = this.want.distanceTo(f.dir);
    if (f.moon !== moon) return '!sun or moon';
    if (gone > CUT) return '!cut';
    if (turned > LEAP) return '!clock';
    if (this.job) return '';
    if (gone > AWAY) return 'moved';
    if (turned > turnOf(this.want.y)) return 'light';
    if (f.ver !== (plan?.ver ?? 0)) return 'plants';
    if (now - f.t > REST && this.standing(f.at, now) !== f.sig) return 'things';
    return now - f.t > MINUTE || now < f.t ? 'minute' : '';
  }
  // a new one: the plants about it gathered, nothing drawn yet
  private begin(moon: boolean, plan: FarPlants | undefined, now: number, atOnce: boolean, about = this.at) {
    this.ready2 = null;
    const Z = this.want, oc = this.cams[1], far: Far = { at: about.clone(), dir: Z.clone(), moon, slot: this.front ? 3 - this.front.slot : 1, M: new THREE.Matrix4(), ver: plan?.ver ?? 0, sig: this.standing(about, now), t: now };
    this.axes(Z); const world = new THREE.Matrix4(), [u, v] = this.aim(far.at, Z, 1, world), inv = world.clone().invert(), X = this.X, Y = this.Y;
    far.M.multiplyMatrices(this.bias, oc.projectionMatrix).multiply(inv);
    for (const b of this.bins.values()) b.n = b.first = 0;
    // (as far off as a tall tree's shadow can come from, the light as low as it is)
    plan?.each(far.at.x, far.at.z, R[1] + Math.min(60, 11 * Math.sqrt(1 - Z.y * Z.y) / Z.y), (geo, mat, m, o) => {
      let b = this.bins.get(geo);
      if (!b) { const bb = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox!); this.bins.set(geo, b = { geo, mat, a: new Float32Array(16 * 64), n: 0, first: 0, tris: geo.index!.count / 3, wide: Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), hi: bb.max.y, mesh: null }); }
      const sx = Math.hypot(m[o], m[o + 1], m[o + 2]), h = b.hi * Math.hypot(m[o + 4], m[o + 5], m[o + 6]) * 0.5, rr = R[1] + Math.hypot(b.wide * sx * 1.2, h), x = m[o + 12], y = m[o + 13] + h, z = m[o + 14];
      if (Math.abs(x * X.x + y * X.y + z * X.z - u) > rr || Math.abs(x * Y.x + y * Y.y + z * Y.z - v) > rr) return;
      if (b.a.length < (b.n + 1) * 16) { const a = new Float32Array(b.a.length * 2); a.set(b.a); b.a = a; }
      // (at once: those whose shadow may lie in the view come first; the last of them changes places with this one)
      let p = b.n++ * 16; if (atOnce && this.shows(x, y, z, Math.hypot(b.wide * sx * 1.2, h) + 3)) { const to = b.first++ * 16; b.a.copyWithin(p, to, to + 16); p = to; }
      for (let q = 0; q < 16; q++) b.a[p + q] = m[o + q];
    });
    let tris = 0, n = 0; for (const b of this.bins.values()) { tris += b.n * b.tris; n += b.n; } this.stats.far.plants = n;
    this.job = { far, world, inv, step: atOnce ? Infinity : Math.max(12000, tris / SPREAD), b: 0, i: 0, begun: false, first: atOnce, ahead: false };
  }
  // the next part of it: the things that stand there first, then as many plants as a frame's share; the last: it is taken up
  private part(r: THREE.WebGLRenderer, scene: THREE.Scene, _tiny: number) {
    const j = this.job!, oc = this.cams[1], st = this.stats.far, bins = [...this.bins.values()].filter((b) => b.n), took = () => { st.draws += r.info.render.calls; st.tris += r.info.render.triangles; };
    oc.matrixWorld.copy(j.world); oc.matrixWorldInverse.copy(j.inv); this.into(r, j.far.slot, !j.begun);
    if (!j.begun) {
      j.begun = true; const on: THREE.Mesh[] = []; j.far.sig = this.standing(j.far.at, U.uTime.value, (t) => on.push(t.mesh)); st.things = on.length;
      const keep = on.map((m) => m.material as THREE.ShaderMaterial);
      try { on.forEach((m, i) => { m.layers.enable(LAYER[1]); m.material = this.castMat(keep[i], !!(m as THREE.InstancedMesh).isInstancedMesh, true); }); r.render(scene, oc); took(); }
      finally { on.forEach((m, i) => { m.layers.disable(LAYER[1]); m.material = keep[i]; }); }
    }
    let left = j.step; const used: THREE.InstancedMesh[] = [];
    while (j.b < bins.length && left > 0) {
      const b = bins[j.b], to = j.first ? b.first : b.n; if (j.i >= to) { j.b++; j.i = j.first ? 0 : bins[j.b]?.first ?? 0; continue; }
      const n = Math.min(to - j.i, Math.max(1, Math.floor(left / b.tris)));
      if (!b.mesh || b.mesh.instanceMatrix.count < n) {
        if (b.mesh) { this.scenes[1].remove(b.mesh); b.mesh.dispose(); }
        b.mesh = quietIds(() => new THREE.InstancedMesh(b.geo, this.castMat(b.mat, true, true), Math.ceil(n * 1.3))); b.mesh.frustumCulled = false; b.mesh.layers.set(LAYER[1]); b.mesh.matrixAutoUpdate = b.mesh.matrixWorldAutoUpdate = false; this.scenes[1].add(b.mesh);
      }
      const q = b.mesh.instanceMatrix; (q.array as Float32Array).set(b.a.subarray(j.i * 16, (j.i + n) * 16)); q.clearUpdateRanges(); q.addUpdateRange(0, n * 16); q.needsUpdate = true;
      b.mesh.count = n; b.mesh.visible = true; used.push(b.mesh); left -= n * b.tris; j.i += n; if (j.i < to) break;
    }
    if (used.length) { r.render(this.scenes[1], oc); took(); for (const m of used) m.visible = false; }
    if (j.b < bins.length) return;
    // (after a cut: with what throws its shadow into the view drawn, it is taken up at once, and the rest, about half of
    // it, comes into it over the next few frames, before the camera can have turned that way)
    if (j.first) { this.front = j.far; j.first = false; j.b = 0; j.i = bins[0]?.first ?? 0; let rest = 0; for (const b of bins) rest += (b.n - b.first) * b.tris; j.step = Math.max(12000, rest / REST_IN); if (rest) return; }
    if (j.ahead) this.ready2 = j.far; else this.front = j.far; this.job = null; st.made++;
  }

  /* ---------- the near square's plants ---------- */
  // those whose shadow may fall in it, gathered into meshes of their own (again only when it has moved on, the light or the
  // view has turned, or the plants there have changed)
  private gather(rows: Row[], u: number, v: number) {
    const mid = this.mid, deep = look2Level() > 1 ? this.deep : Infinity;
    const P = this.proxies, sc = this.scenes[0], reach = R[0] + STEP, X = this.X, Y = this.Y;
    for (const { src, plant, all } of rows) {
      const key = src.id; let p = P.get(key);
      const cap = Math.max(src.instanceMatrix.count, all.n), geo = plant.lo ?? src.geometry;
      if (p && p.mesh.instanceMatrix.count < all.n) { this.drop(p); P.delete(key); p = undefined; }
      if (!p) {
        const mesh = quietIds(() => new THREE.InstancedMesh(geo, this.castMat(plant.mat, true), cap)); mesh.frustumCulled = false; mesh.layers.set(LAYER[0]); mesh.matrixAutoUpdate = false; mesh.matrixWorldAutoUpdate = false;
        p = { mesh, thin: null, dim: null, painted: -1, ver: -1, n: -1, at: new THREE.Vector3(1e9, 0, 0), dir: new THREE.Vector3(), eye: new THREE.Vector3(1e9, 0, 0), view: -1, seen: 0 }; P.set(key, p); sc.add(mesh);
      }
      p.seen = this.frame;
      if (p.painted !== (all.painted ?? 0) || p.ver !== all.ver || p.n !== all.n || p.view !== this.view || (p.at.x - u) ** 2 + (p.at.y - v) ** 2 > STEP ** 2 || p.eye.distanceToSquared(this.eye) > STEP ** 2 || p.dir.dot(this.dir) < 0.9998) {   // (the eye itself too: along the light it moves without the square moving)
        p.ver = all.ver; p.painted = all.painted ?? 0; p.n = all.n; p.at.set(u, v, 0); p.dir.copy(this.dir); p.eye.copy(this.eye); p.view = this.view; p.mesh.matrixWorld.copy(src.matrixWorld);
        const a = all.mat, b = p.mesh.instanceMatrix.array as Float32Array; let k = 0, kt = 0, kd = 0; const two = !!plant.lo && plant.lo !== src.geometry;
        const bb = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox!), wide = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), hi = bb.max.y;
        for (let j = 0; j < all.n; j++) {
          const o = j * 16, sx = Math.hypot(a[o], a[o + 1], a[o + 2]), sy = Math.hypot(a[o + 4], a[o + 5], a[o + 6]), h = hi * sy * 0.5, rr = reach + Math.hypot(wide * sx * 1.2, h);
          const x = a[o + 12], y = a[o + 13] + h, z = a[o + 14];
          if (Math.abs(x * X.x + y * X.y + z * X.z - u) > rr || Math.abs(x * Y.x + y * Y.y + z * Y.z - v) > rr) continue;
          // (its shadow, from where it stands down to the sea's level, must come by where the near square is read)
          const along = x * this.dir.x + y * this.dir.y + z * this.dir.z - mid, long = (y + h + 2) / this.dir.y; if (along < -deep - rr + reach - STEP || along - long > deep + rr - reach + STEP) continue;
          if (!this.shows(x, y, z, Math.hypot(wide * sx * 1.2, h) + STEP + 1)) continue;   // (1: as far as the wind leans it)
          const g = all.col ? all.col[j] : 0;
          if (g > 0 && kt < 32) {   // (seen through, or on its way: apart, with how much)
            const t = p.thin ??= quietIds(() => { const m = new THREE.InstancedMesh(geo, this.castMat(plant.mat, true, false, true), 32); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(96), 3); m.frustumCulled = false; m.layers.set(LAYER[0]); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; sc.add(m); return m; });
            for (let q = 0; q < 16; q++) (t.instanceMatrix.array as Float32Array)[kt * 16 + q] = a[o + q]; (t.instanceColor!.array as Float32Array)[kt++ * 3] = g; continue;
          }
          // (one that stands well up the light, so that only the end of its long, soft shadow comes here: by its far shape)
          if (two && along - h > SOFT) {
            if (!p.dim || p.dim.instanceMatrix.count <= kd) { const was = p.dim; p.dim = quietIds(() => { const m = new THREE.InstancedMesh(src.geometry, this.castMat(plant.mat, true), Math.max(16, kd * 2)); m.frustumCulled = false; m.layers.set(LAYER[0]); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; if (was) (m.instanceMatrix.array as Float32Array).set(was.instanceMatrix.array); sc.add(m); return m; }); if (was) { sc.remove(was); was.dispose(); } }
            const c = p.dim.instanceMatrix.array as Float32Array; for (let q = 0; q < 16; q++) c[kd * 16 + q] = a[o + q]; kd++; continue;
          }
          for (let q = 0; q < 16; q++) b[k * 16 + q] = a[o + q]; k++;
        }
        if (p.dim) { const t = p.dim; t.count = kd; t.visible = kd > 0; t.matrixWorld.copy(src.matrixWorld); if (kd) t.instanceMatrix.needsUpdate = true; }
        if (p.thin) { const t = p.thin; t.count = kt; t.visible = kt > 0; t.matrixWorld.copy(src.matrixWorld); if (kt) t.instanceMatrix.needsUpdate = t.instanceColor!.needsUpdate = true; }
        p.mesh.count = k; p.mesh.visible = k > 0; p.mesh.instanceMatrix.clearUpdateRanges(); p.mesh.instanceMatrix.addUpdateRange(0, k * 16); if (k) p.mesh.instanceMatrix.needsUpdate = true;
      }
      this.stats.plants += p.mesh.count + (p.dim?.count ?? 0);
    }
    for (const [k, p] of P) if (p.seen !== this.frame) { this.drop(p); P.delete(k); }
  }
  private drop(p: Proxy) { for (const m of [p.mesh, p.thin, p.dim]) if (m) { this.scenes[0].remove(m); m.dispose(); } }
}
