// How open to the sky every place is, worked out from the scene as it stands now. Nothing here is stored in a file:
// fell a tree, grow a bush or put up a house beam by beam, call open.changed(), and the soft shade follows.
// The things that stand still are drawn as plain depth pictures from DIRS directions spread over the sky, a few per frame.
// Each picture says, for a place, "this bit of sky is hidden, and by something of this colour". The sum goes into
//  - a picture of the ground (512x512): share of open sky, its main side, colour of what hides the rest
//  - a coarse grid of the air (28x8x21, one point each .4 m): the same for whatever stands or walks there
import * as THREE from 'three'
export const DIRS = +(new URLSearchParams(location.search).get('dirs') || 64), GRID = [28, 8, 21], GLO = [-5.6, .05, -4.4], GHI = [5.6, 3.2, 4.0]
const SM = 768, HALF = 8.2, MID = new THREE.Vector3(-1, .9, -.6), DEEP = 24
export const dirs = Array.from({ length: DIRS }, (_, i) => { const j = (i * 27) % DIRS, y = (j + .5) / DIRS, r = Math.sqrt(1 - y * y), a = j * 2.39996323; return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)) })
export function makeOpen({ renderer, scene, heights, hbox, gbox, tint }) {
  const cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, .1, DEEP), shot = new THREE.WebGLRenderTarget(SM, SM, { depthTexture: new THREE.DepthTexture(SM, SM, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
  const ground = [0, 1].map(() => new THREE.WebGLRenderTarget(512, 512, { ...HF, count: 2 })), air = new THREE.WebGLRenderTarget(GRID[0] * GRID[1], GRID[2], HF)
  const vol = new THREE.Data3DTexture(new Uint8Array(GRID[0] * GRID[1] * GRID[2] * 4), ...GRID); vol.minFilter = vol.magFilter = THREE.LinearFilter; vol.unpackAlignment = 1
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), still = new THREE.Camera(); tri.frustumCulled = false
  const u = { d: { value: shot.depthTexture }, c: { value: shot.texture }, m: { value: new THREE.Matrix4() }, dir: { value: new THREE.Vector3() }, hm: { value: heights }, hb: { value: hbox }, gb: { value: new THREE.Vector4(...gbox) } }
  const add = f => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `in vec2 v; uniform highp sampler2D d; uniform sampler2D c,hm; uniform mat4 m; uniform vec3 dir; uniform vec4 hb,gb;
    // rgb: colour of what is in the way, a: 1 where the sky is seen
    vec4 see(vec3 p,float spread){ vec3 q=(m*vec4(p,1.)).xyz; vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec2 o=q.xy+(vec2(float(i&1),float(i>>1))-.5)*spread; bool open=any(lessThan(o,vec2(0.)))||any(greaterThan(o,vec2(1.)))||texture(d,o).r>=q.z-.0006; s+=open?vec4(0.,0.,0.,.25):vec4(texture(c,o).rgb*.25,0.); } return s; }
    ${f}` })
  const N = DIRS.toFixed(1)
  const gm = add(`layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; float H(vec2 w){ return texture(hm,(w-hb.xy)*hb.zw).a; }
    void main(){ vec2 w=gb.xy+v*gb.zw; float e=.07, h=H(w); vec3 n=normalize(vec3(H(w-vec2(e,0.))-H(w+vec2(e,0.)),2.*e,H(w-vec2(0.,e))-H(w+vec2(0.,e)))); float k=2.*max(dot(n,dir),0.)/${N}; vec4 s=see(vec3(w.x,h+.006,w.y),.0022)*k; o0=vec4(dir*s.a,s.a); o1=vec4(s.rgb,0.); }`)
  const am = add(`layout(location=0) out vec4 o0; void main(){ ivec2 f=ivec2(gl_FragCoord.xy); vec3 g=vec3(float(f.x%${GRID[0]}),float(f.x/${GRID[0]}),float(f.y))/vec3(${GRID.map(x => (x - 1).toFixed(1))}); float a=see(mix(vec3(${GLO}),vec3(${GHI}),g),.014).a; o0=vec4(dir*a/${N},a*.5/${N}); }`)
  const flat = new Map(), full = (mat, rt) => { tri.material = mat; renderer.setRenderTarget(rt); renderer.render(tri, still) }
  let at = 0, side = 0
  const api = { ground: ground[0], vol, busy: true, cost: null, changed() { at = 0; api.busy = true },
    // draw n more directions; true when a new result has just been put to use
    step(n) {
      if (!api.busy) return false
      const list = [], hid = [], I = renderer.info.render, a = I.calls, b = I.triangles, auto = renderer.autoClear, bg = new THREE.Color(), al = renderer.getClearAlpha(), sh = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.getClearColor(bg); renderer.setClearColor(0, 0)
      for (const o of scene.children) if (o.visible && !o.userData.blocks) { hid.push(o); o.visible = false }
      scene.traverseVisible(o => { if (!o.isMesh) return; const t = tint(o); if (!t) { hid.push(o); o.visible = false; return } list.push([o, o.material]); if (!flat.has(o.material)) flat.set(o.material, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...t), side: THREE.DoubleSide })) })
      for (const [o, m] of list) o.material = flat.get(m)
      if (at === 0) for (const t of [ground[1 - side], air]) { renderer.setRenderTarget(t); renderer.clear() }
      for (let i = 0; i < n && at < DIRS; i++, at++) {
        const d = dirs[at]; cam.position.copy(MID).addScaledVector(d, DEEP / 2); cam.up.set(0, d.y > .95 ? 0 : 1, d.y > .95 ? 1 : 0); cam.lookAt(MID); cam.updateMatrixWorld()
        renderer.setRenderTarget(shot); renderer.autoClear = true; renderer.render(scene, cam)
        u.m.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); u.dir.value.copy(d); renderer.autoClear = false; full(gm, ground[1 - side]); full(am, air)
      }
      renderer.autoClear = auto; renderer.shadowMap.needsUpdate = sh; renderer.setClearColor(bg, al); for (const [o, m] of list) o.material = m; for (const o of hid) o.visible = true
      api.cost = [(I.calls - a) / n, Math.round((I.triangles - b) / n)]
      if (at < DIRS) return false
      side = 1 - side; api.ground = ground[side]; api.busy = false; settle(); return true
    } }
  function settle() { // grid points that lie inside a trunk or a rock know nothing: they take over from their neighbours
    const [X, Y, Z] = GRID, raw = new Uint16Array(X * Y * Z * 4), f = new Float32Array(X * Y * Z * 4); renderer.readRenderTargetPixels(air, 0, 0, X * Y, Z, raw)
    for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) for (let k = 0; k < 4; k++) f[((z * Y + y) * X + x) * 4 + k] = THREE.DataUtils.fromHalfFloat(raw[(z * X * Y + y * X + x) * 4 + k])
    for (let p = 0; p < 2; p++) { const g = f.slice(); for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = ((z * Y + y) * X + x) * 4; if (g[i + 3] > .012) continue; let n = 0, s = [0, 0, 0, 0]; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) { const q = x + a, r = y + b, t = z + c; if (q < 0 || r < 0 || t < 0 || q >= X || r >= Y || t >= Z) continue; const j = ((t * Y + r) * X + q) * 4; if (g[j + 3] > .012) { n++; for (let k = 0; k < 4; k++) s[k] += g[j + k] } } if (n) for (let k = 0; k < 4; k++) f[i + k] = s[k] / n } }
    const o = vol.image.data; for (let i = 0; i < f.length; i++) o[i] = Math.max(0, Math.min(255, Math.round((f[i] + (i % 4 < 3 ? .5 : 0)) * 255))); vol.needsUpdate = true
  }
  return api
}
