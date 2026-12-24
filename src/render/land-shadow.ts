// The shadows on the land, look 2 (render/look.ts, render/light2.ts): the sun's, and at night the moon's, drawn once a
// frame before the picture into one depth map, outside three.js's own lights and shadow maps (this scene has none, and
// theirs would be drawn again for every view of it). Up to two squares side by side in the map: one close about the view,
// fine enough for a finger, and one out to where the single trees end (ocean/forest.ts), each held to whole texels as the
// view moves, so an edge does not crawl.
//  - Who casts: every mesh whose material says so (light2.ts look2Mat), with its own vertex shader — so it sways, bends
//    and hides as it is drawn. The residents and their things are drawn as they are. The plants (light2.ts look2Plants) stand
//    by the thousand in meshes packed with what each camera sees (ocean/plant-cull.ts): here they are taken from the list of
//    all of them, and nothing is packed for the light. For each square only those near it are gathered, the trees in
//    their coarser shape. Of these, and of everything in the wide square, only what can throw its shadow into the
//    view is drawn: a caster is followed down the light's way to the ground, and left out when all of that is out of
//    sight. What is smaller than the wide square's texels is left out of it too.
//  - A plant seen through (ocean/ghost.ts) still casts: its shadow would otherwise come and go with the camera.
//  - The look only: nothing here is read by the world; three.js's ids come from a stream of their own.
import * as THREE from 'three';
import { U } from './common';
import { standOf } from '../ocean/plant-cull';
import { L2U, land2Sky, look2Level, look2Plants, quietIds, setLook2Level, type Cast } from './light2';

const LAYER = [6, 7];                 // (casters are also on these layers, one a square; the shadow cameras see only theirs)
const R = [19, 105];                  // how far about its middle each square reaches (m)
const DEPTH = 420, BACK = 210;        // the depth the light looks through, and how far back it stands
const STEP = [2.5, 9];                // plants are gathered again when a square has moved this far
const TURN = 0.1, TURNED = Math.cos(TURN * 0.8);   // ... or the view has turned (rad: gathered for a view wider by this)
const CAST_FS = 'void main(){}';

interface Row { src: THREE.InstancedMesh; plant: { mat: THREE.ShaderMaterial; lo?: THREE.BufferGeometry; far?: THREE.BufferGeometry }; all: { n: number; mat: Float32Array; ver: number } }
interface Proxy { mesh: THREE.InstancedMesh; ver: number; n: number; at: THREE.Vector3; dir: THREE.Vector3; view: number; seen: number }

export class LandShadow {
  private rt: THREE.WebGLRenderTarget | null = null; private size = 0;
  private cams: THREE.OrthographicCamera[]; private scenes: THREE.Scene[];
  private mats = new Map<string, THREE.ShaderMaterial>(); private ids = new WeakMap<THREE.Material, number>(); private idN = 0;
  private proxies: Map<string, Proxy>[] = [new Map(), new Map()];
  private dir = new THREE.Vector3(0, 0, 0); private frame = 0;
  private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private M = new THREE.Matrix4(); private c = new THREE.Vector3(); private f = new THREE.Vector3(); private bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  /** What the last frame's shadows took (LAB): draws, triangles, plants gathered. */
  stats = { draws: 0, tris: 0, plants: 0 };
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
  private X2 = new THREE.Vector3();
  /** Whether a ball at (x, y, z), or its shadow on its way down to the sea's level, may be in the view. */
  private shows(x: number, y: number, z: number, r: number) {
    const d = this.dir, L = Math.max(0, y + r + 2) / d.y; x -= this.eye.x; y -= this.eye.y; z -= this.eye.z;
    for (const n of this.edge) if (x * n.x + y * n.y + z * n.z + Math.max(0, -L * (d.x * n.x + d.y * n.y + d.z * n.z)) < -r) return false;
    return true;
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
  private ball = new THREE.Sphere();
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
    const tan = Math.tan(cam.fov * Math.PI / 360) * Math.sqrt(1 + cam.aspect * cam.aspect), fwd = cam.getWorldDirection(this.f); this.look(cam, fwd);
    const live: THREE.Mesh[] = [], plants: Row[] = [], tiny = n > 1 ? 4 * R[1] / this.size : 0;
    root.traverseVisible((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || m.userData.record) return;   // (record: a resident's old body, moved but not drawn — robots/acting)
      const plant = look2Plants.get(m), all = plant && standOf(m); if (plant) { if (all?.n) plants.push({ src: m as THREE.InstancedMesh, plant, all }); return; }
      if (!(m.material as THREE.Material).userData.l2Cast) return;
      if ((m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.InstancedMesh).count) return;
      m.layers.enable(LAYER[0]); m.layers.enable(LAYER[1]); live.push(m);
      if ((m as THREE.InstancedMesh).isInstancedMesh || !m.frustumCulled) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const b = this.ball.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld);
      if (b.radius < tiny || !this.shows(b.center.x, b.center.y, b.center.z, b.radius)) m.layers.disable(LAYER[1]);
    });
    const st = this.stats; st.draws = st.tris = st.plants = 0;
    const keepT = r.getRenderTarget(), auto = r.autoClear, mAuto = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false;
    const mats = live.map((m) => m.material as THREE.ShaderMaterial);
    this.drawing = true; this.rt.viewport.set(0, 0, this.rt.width, this.rt.height); r.setRenderTarget(this.rt); r.clear(true, true, false); r.autoClear = false;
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
        this.gather(i, plants, u, v);
        this.rt.viewport.set(i * this.size, 0, this.size, this.size); r.setRenderTarget(this.rt);
        r.render(this.scenes[i], oc); st.draws += r.info.render.calls; st.tris += r.info.render.triangles;
        r.render(scene, oc); st.draws += r.info.render.calls; st.tris += r.info.render.triangles;
      }
      T.z = 1;
    } finally {
      this.drawing = false; live.forEach((m, i) => { m.material = mats[i]; });
      r.autoClear = auto; scene.matrixWorldAutoUpdate = mAuto; r.setRenderTarget(keepT);
    }
  }
  // the plants whose shadow may fall in square i, gathered into meshes of their own (again only when it has moved on, the
  // light or the view has turned, or the plants drawn have changed)
  private gather(i: number, rows: Row[], u: number, v: number) {
    const P = this.proxies[i], sc = this.scenes[i], reach = R[i] + STEP[i], X = this.X, Y = this.Y;
    for (const { src, plant, all } of rows) {
      const key = src.uuid; let p = P.get(key);
      const cap = src.instanceMatrix.count, geo = (i ? plant.far : undefined) ?? plant.lo ?? src.geometry;
      if (p && p.mesh.instanceMatrix.count < all.n) { sc.remove(p.mesh); p.mesh.dispose(); P.delete(key); p = undefined; }
      if (!p) {
        const mesh = quietIds(() => new THREE.InstancedMesh(geo, this.castMat(plant.mat, true), cap)); mesh.frustumCulled = false; mesh.layers.set(LAYER[i]); mesh.matrixAutoUpdate = false; mesh.matrixWorldAutoUpdate = false;
        p = { mesh, ver: -1, n: -1, at: new THREE.Vector3(1e9, 0, 0), dir: new THREE.Vector3(), view: -1, seen: 0 }; P.set(key, p); sc.add(mesh);
      }
      p.seen = this.frame;
      if (p.ver !== all.ver || p.n !== all.n || p.view !== this.view || (p.at.x - u) ** 2 + (p.at.y - v) ** 2 > STEP[i] ** 2 || p.dir.dot(this.dir) < 0.9998) {
        p.ver = all.ver; p.n = all.n; p.at.set(u, v, 0); p.dir.copy(this.dir); p.view = this.view; p.mesh.matrixWorld.copy(src.matrixWorld);
        const a = all.mat, b = p.mesh.instanceMatrix.array as Float32Array; let k = 0;
        const bb = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox!), wide = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z), hi = bb.max.y;
        for (let j = 0; j < all.n; j++) {
          const o = j * 16, sx = Math.hypot(a[o], a[o + 1], a[o + 2]), sy = Math.hypot(a[o + 4], a[o + 5], a[o + 6]), h = hi * sy * 0.5, rr = reach + Math.hypot(wide * sx * 1.2, h);
          const x = a[o + 12], y = a[o + 13] + h, z = a[o + 14];
          if (Math.abs(x * X.x + y * X.y + z * X.z - u) > rr || Math.abs(x * Y.x + y * Y.y + z * Y.z - v) > rr) continue;
          if (!this.shows(x, y, z, Math.hypot(wide * sx * 1.2, h) + STEP[i] + 1)) continue;   // (1: as far as the wind leans it)
          for (let q = 0; q < 16; q++) b[k * 16 + q] = a[o + q]; k++;
        }
        p.mesh.count = k; p.mesh.visible = k > 0; p.mesh.instanceMatrix.clearUpdateRanges(); p.mesh.instanceMatrix.addUpdateRange(0, k * 16); if (k) p.mesh.instanceMatrix.needsUpdate = true;
      }
      this.stats.plants += p.mesh.count;
    }
    for (const [k, p] of P) if (p.seen !== this.frame) { sc.remove(p.mesh); p.mesh.dispose(); P.delete(k); }
  }
}
