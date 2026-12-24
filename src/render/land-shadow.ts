// The shadows on the land, look 2 (render/look.ts, render/light2.ts): the sun's, and at night the moon's, drawn once a
// frame before the picture into one depth map, outside three.js's own lights and shadow maps (this scene has none, and
// theirs would be drawn again for every view of it). Up to two squares side by side in the map: one close about the view,
// fine enough for a finger, and one out to where the single trees end (ocean/forest.ts), each held to whole texels as the
// view moves, so an edge does not crawl.
//  - Who casts: every mesh whose material says so (light2.ts look2Mat), with its own vertex shader — so it sways, bends
//    and hides as it is drawn. The residents and their things are drawn as they are. The plants (userData.l2Plant) stand
//    by the thousand in meshes that are never culled: for each square only those near it are gathered, and the trees in
//    their coarser shape.
//  - A plant seen through (ocean/ghost.ts) still casts: its shadow would otherwise come and go with the camera.
//  - The look only: nothing here is read by the world; three.js's ids come from a stream of their own.
import * as THREE from 'three';
import { U } from './common';
import { L2U, land2Sky, look2Level, quietIds, setLook2Level, type Cast } from './light2';

const LAYER = 6;                      // (casters are also on this layer; the shadow cameras see only it)
const R = [19, 105];                  // how far about its middle each square reaches (m)
const DEPTH = 420, BACK = 210;        // the depth the light looks through, and how far back it stands
const STEP = [2.5, 9];                // plants are gathered again when a square has moved this far
const CAST_FS = 'void main(){}';

interface Row { src: THREE.InstancedMesh; plant: { lo?: THREE.BufferGeometry } }
interface Proxy { mesh: THREE.InstancedMesh; ver: number; n: number; at: THREE.Vector3; dir: THREE.Vector3; seen: number }

export class LandShadow {
  private rt: THREE.WebGLRenderTarget | null = null; private size = 0;
  private cams: THREE.OrthographicCamera[]; private scenes: THREE.Scene[];
  private mats = new Map<string, THREE.ShaderMaterial>(); private ids = new WeakMap<THREE.Material, number>(); private idN = 0;
  private proxies: Map<string, Proxy>[] = [new Map(), new Map()];
  private dir = new THREE.Vector3(0, 0, 0); private frame = 0;
  private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private M = new THREE.Matrix4(); private c = new THREE.Vector3(); private f = new THREE.Vector3(); private bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  /** What the last frame's shadows took (LAB): draws, triangles, plants gathered. */
  stats = { draws: 0, tris: 0, plants: 0 };
  constructor() {
    this.cams = quietIds(() => R.map((r) => { const c = new THREE.OrthographicCamera(-r, r, r, -r, 0, DEPTH); c.layers.set(LAYER); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; return c; }));
    this.scenes = quietIds(() => R.map(() => { const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; return s; }));
  }
  /** By the tier: 0 no maps, 1 one square, 2 two; and a square's texels across. */
  setTier(cascades: number, size: number) {
    setLook2Level(cascades); const s = cascades ? size : 0;
    if (s === this.size && !!this.rt === !!s && this.rt?.width === s * cascades) return;
    this.rt?.dispose(); this.rt?.depthTexture?.dispose(); this.rt = null; this.size = s;
    if (s) this.rt = quietIds(() => {
      const t = new THREE.WebGLRenderTarget(s * cascades, s, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
      const d = new THREE.DepthTexture(s * cascades, s, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t;
    });
    L2U.uL2Map.value = this.rt?.depthTexture ?? null; L2U.uL2T.value.z = 0;
    R.forEach((r, i) => { (L2U.uL2T.value as THREE.Vector4).setComponent(i, 2 * r / Math.max(1, s)); }); L2U.uL2T.value.w = 1 / Math.max(1, s);
  }
  // the material a caster is drawn into the map with: its own vertex shader, and nothing (or its cut-out) for the rest
  private castMat(src: THREE.ShaderMaterial, inst: boolean) {
    const c = src.userData.l2Cast as Cast; let id = this.ids.get(src);
    if (id === undefined) { id = this.idN++; this.ids.set(src, id); }
    const key = (c.shared ? 'v' + src.vertexShader.length : 'm' + id) + (inst ? 'i' : '');   // (the residents' sixty colours cast alike)
    let m = this.mats.get(key);
    if (!m) { m = quietIds(() => new THREE.ShaderMaterial({ uniforms: src.uniforms, defines: { ...src.defines }, vertexShader: src.vertexShader, fragmentShader: c.frag ?? CAST_FS, side: THREE.DoubleSide, colorWrite: false })); this.mats.set(key, m); }
    return m;
  }
  /** Off for this frame (under the water, no sea with land): the painted shade is used throughout. */
  off(r: THREE.WebGLRenderer) { L2U.uL2T.value.z = 0; this.ready(r); }
  // (the map made on the GPU before anything that may read it is drawn: a shader whose shadow sampler has no texture yet
  // is not drawn at all)
  private made: THREE.WebGLRenderTarget | null = null;
  private ready(r: THREE.WebGLRenderer) { if (this.rt && this.made !== this.rt) { r.initRenderTarget(this.rt); this.made = this.rt; } }
  /** The light of the moment, and the shadows about `cam` drawn from everything under `root` (in `scene`). */
  update(r: THREE.WebGLRenderer, scene: THREE.Scene, root: THREE.Object3D, cam: THREE.PerspectiveCamera) {
    land2Sky(); this.ready(r); const T = L2U.uL2T.value; T.z = 0;
    const n = look2Level(); if (!n || !this.rt) return;
    const sun = U.uAirSun.value as THREE.Vector3, moon = U.uAirMoon.value as THREE.Vector3, byMoon = sun.y < -0.05;
    const from = byMoon ? moon : sun, E = byMoon ? L2U.uL2Moon.value : L2U.uL2Sun.value;
    if (E.x + E.y + E.z < 0.004 || (byMoon && moon.y < 0.03)) return;   // (nothing to cast by: a moonless night, full cloud)
    this.frame++;
    // (the light's direction in small steps — a sixth of a degree —, and never flatter than 5 degrees)
    const d = this.f.copy(from); d.y = Math.max(d.y, 0.09); d.normalize();
    if (d.dot(this.dir) < 0.9999955) this.dir.copy(d);
    L2U.uL2Dir.value.set(this.dir.x, this.dir.y, this.dir.z, byMoon ? 1 : 0);
    const Z = this.dir; this.X.set(0, 0, 1).cross(Z).normalize(); this.Y.crossVectors(Z, this.X);
    // who casts
    if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld(); cam.updateMatrixWorld();
    const live: THREE.Mesh[] = [], plants: Row[] = [];
    root.traverseVisible((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || !(m.material as THREE.Material).userData.l2Cast) return;
      if (m.userData.l2Plant) { if ((m as THREE.InstancedMesh).count) plants.push({ src: m as THREE.InstancedMesh, plant: m.userData.l2Plant }); return; }
      if ((m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.InstancedMesh).count) return;
      m.layers.enable(LAYER); live.push(m);
    });
    const tan = Math.tan(cam.fov * Math.PI / 360) * Math.sqrt(1 + cam.aspect * cam.aspect), fwd = cam.getWorldDirection(this.f), st = this.stats; st.draws = st.tris = st.plants = 0;
    const keepT = r.getRenderTarget(), auto = r.autoClear, mAuto = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false;
    const mats = live.map((m) => m.material as THREE.ShaderMaterial);
    this.rt.viewport.set(0, 0, this.rt.width, this.rt.height); r.setRenderTarget(this.rt); r.clear(true, true, false); r.autoClear = false;
    live.forEach((m, i) => { m.material = this.castMat(mats[i], !!(m as THREE.InstancedMesh).isInstancedMesh); });
    try {
      for (let i = 0; i < n; i++) {
        // the ball that holds the view from the lens out to where it is as wide as this square: the same size however the
        // camera turns or zooms, so its texels stay the same size too
        const rad = R[i], reach = tan >= 1 ? rad / tan : 2 * rad / (1 + tan * tan); this.c.copy(cam.position).addScaledVector(fwd, Math.min(tan >= 1 ? reach : rad, rad));
        const tx = 2 * rad / this.size, u = Math.round(this.c.dot(this.X) / tx) * tx, v = Math.round(this.c.dot(this.Y) / tx) * tx, w = this.c.dot(Z);
        const oc = this.cams[i]; this.M.makeBasis(this.X, this.Y, Z).setPosition(this.X.x * u + this.Y.x * v + Z.x * (w + BACK), this.X.y * u + this.Y.y * v + Z.y * (w + BACK), this.X.z * u + this.Y.z * v + Z.z * (w + BACK));
        oc.matrixWorld.copy(this.M); oc.matrixWorldInverse.copy(this.M).invert();
        (L2U.uL2M.value[i] as THREE.Matrix4).multiplyMatrices(this.bias, oc.projectionMatrix).multiply(oc.matrixWorldInverse);
        if (i) for (const m of live) if (m.userData.l2Near) m.layers.disable(LAYER);   // (the ground's tufts and vines: in the fine square only)
        this.gather(i, plants, u, v);
        this.rt.viewport.set(i * this.size, 0, this.size, this.size); r.setRenderTarget(this.rt);
        r.render(this.scenes[i], oc); st.draws += r.info.render.calls; st.tris += r.info.render.triangles;
        r.render(scene, oc); st.draws += r.info.render.calls; st.tris += r.info.render.triangles;
      }
      T.z = 1;
    } finally {
      live.forEach((m, i) => { m.material = mats[i]; });
      r.autoClear = auto; scene.matrixWorldAutoUpdate = mAuto; r.setRenderTarget(keepT);
    }
  }
  // the plants whose shadow may fall in square i, gathered into meshes of their own (again only when it has moved on, the
  // light has turned, or the plants drawn have changed)
  private gather(i: number, rows: Row[], u: number, v: number) {
    const P = this.proxies[i], sc = this.scenes[i], reach = R[i] + STEP[i], X = this.X, Y = this.Y;
    for (const { src, plant } of rows) {
      const key = src.uuid; let p = P.get(key);
      const cap = src.instanceMatrix.count, geo = plant.lo ?? src.geometry;
      if (p && p.mesh.instanceMatrix.count < src.count) { sc.remove(p.mesh); p.mesh.dispose(); P.delete(key); p = undefined; }
      if (!p) {
        const mesh = quietIds(() => new THREE.InstancedMesh(geo, this.castMat(src.material as THREE.ShaderMaterial, true), cap)); mesh.frustumCulled = false; mesh.layers.set(LAYER); mesh.matrixAutoUpdate = false; mesh.matrixWorldAutoUpdate = false;
        p = { mesh, ver: -1, n: -1, at: new THREE.Vector3(1e9, 0, 0), dir: new THREE.Vector3(), seen: 0 }; P.set(key, p); sc.add(mesh);
      }
      p.seen = this.frame;
      if (p.ver !== src.instanceMatrix.version || p.n !== src.count || (p.at.x - u) ** 2 + (p.at.y - v) ** 2 > STEP[i] ** 2 || p.dir.dot(this.dir) < 0.9998) {
        p.ver = src.instanceMatrix.version; p.n = src.count; p.at.set(u, v, 0); p.dir.copy(this.dir); p.mesh.matrixWorld.copy(src.matrixWorld);
        const a = src.instanceMatrix.array as Float32Array, b = p.mesh.instanceMatrix.array as Float32Array; let k = 0;
        const bb = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox!), wide = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), hi = bb.max.y;
        for (let j = 0; j < src.count; j++) {
          const o = j * 16, sx = Math.hypot(a[o], a[o + 1], a[o + 2]), sy = Math.hypot(a[o + 4], a[o + 5], a[o + 6]), h = hi * sy * 0.5, rr = reach + Math.hypot(wide * sx * 1.2, h);
          const x = a[o + 12], y = a[o + 13] + h, z = a[o + 14];
          if (Math.abs(x * X.x + y * X.y + z * X.z - u) > rr || Math.abs(x * Y.x + y * Y.y + z * Y.z - v) > rr) continue;
          for (let q = 0; q < 16; q++) b[k * 16 + q] = a[o + q]; k++;
        }
        p.mesh.count = k; p.mesh.visible = k > 0; p.mesh.instanceMatrix.clearUpdateRanges(); p.mesh.instanceMatrix.addUpdateRange(0, k * 16); if (k) p.mesh.instanceMatrix.needsUpdate = true;
      }
      this.stats.plants += p.mesh.count;
    }
    for (const [k, p] of P) if (p.seen !== this.frame) { sc.remove(p.mesh); p.mesh.dispose(); P.delete(k); }
  }
}
