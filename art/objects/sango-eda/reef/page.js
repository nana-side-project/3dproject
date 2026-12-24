// The lane's own judge: a piece of lagoon floor in the island's own water (kayama: src/data/locations.ts, water.*), 3 to 10 m down. Drawn in software, for looks only.
import * as THREE from 'three'
import { loadModelFile } from 'island-model-file'
const W = { up: [.34, .80, .92], hor: [.05, .40, .58], down: [.02, .17, .28], fog: .026, abs: [.26, .055, .03] }
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.5; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; document.body.append(r.domElement)
const files = {}, U = { uDepth: { value: 4 }, uTime: { value: 2 } }
const ONE = new THREE.Vector3(1, 1, 1)
const CAUS = `float cau(vec2 p){ float t=uTime*.6; float c=0.; mat2 R=mat2(.8,.6,-.6,.8); vec2 q=p*1.15; for(int i=0;i<3;i++){ q=R*q+vec2(sin(q.y*1.3+t),cos(q.x*1.1-t))*.55; c+=1./(.12+abs(sin(q.x)+sin(q.y*1.07))); } return clamp(pow(c/3.*.30,1.5),0.,3.2); }`
export function dress(o) {
  const m0 = o.material, a = o.geometry.attributes, tri = m0.userData.tri, cs = o.userData.colorScale || 1, tr = m0.userData.trans || 0, ao = !!a._ao, ti = !!a._atip
  const m = new THREE.MeshStandardMaterial({ map: m0.map, normalMap: m0.normalMap, roughness: Math.min(1, m0.roughness + .1), vertexColors: !!a.color, side: m0.side })
  if (m0.normalMap) m.normalScale.copy(m0.normalScale); for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 8
  m.onBeforeCompile = function (s) { Object.assign(s.uniforms, U, { uFoot: { value: this.userData.foot ?? ONE }, uEnd: { value: this.userData.end ?? ONE } })
    s.vertexShader = s.vertexShader.replace('void main() {', `varying vec3 vWP,vLP,vLN; varying float vA; varying vec3 vTi; uniform vec3 uFoot,uEnd; ${ao ? 'attribute vec4 _ao;' : ''} ${ti ? 'attribute float _atip;' : ''}\nvoid main() { vLP=position; vLN=normal; vA=${ao ? '_ao.w' : '1.'}; vTi=${ti ? 'mix(uFoot,uEnd,smoothstep(.55,1.,_atip))' : 'uFoot'};`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wp=instanceMatrix*wp;
      #endif
      vWP=(modelMatrix*wp).xyz; }`)
    let f = s.fragmentShader.replace('void main() {', `varying vec3 vWP,vLP,vLN; varying float vA; varying vec3 vTi; uniform float uDepth,uTime; ${tri ? 'uniform mat3 normalMatrix;' : ''} ${CAUS}\nvoid main() {`)
    f = f.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=${cs.toFixed(4)}*vTi;`)
    if (tri) { f = f.replace('#include <map_fragment>', `vec3 rq=vLP*${tri.toFixed(3)}, rw=pow(abs(normalize(vLN)),vec3(4.)); rw/=rw.x+rw.y+rw.z; diffuseColor*=texture2D(map,rq.zy)*rw.x+texture2D(map,rq.xz)*rw.y+texture2D(map,rq.xy)*rw.z;`)
      f = f.replace('#include <normal_fragment_maps>', `{ vec2 a=texture2D(normalMap,rq.zy).xy*2.-1., b=texture2D(normalMap,rq.xz).xy*2.-1., c=texture2D(normalMap,rq.xy).xy*2.-1.; vec3 dn=vec3(0.,a.y,a.x)*rw.x+vec3(b.x,0.,b.y)*rw.y+vec3(c.x,c.y,0.)*rw.z; normal=normalize(normal+normalMatrix*dn*normalScale.x); }`) }
    f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 dn=exp(-vec3(${W.abs})*max(0.,-vWP.y)*vec3(.62,.9,1.)); float c=cau(vWP.xz+vWP.y*vec2(.3,.2)); reflectedLight.directDiffuse*=dn*(.62+.55*c); reflectedLight.directSpecular*=dn*.25*c; reflectedLight.indirectDiffuse*=mix(.16,1.,vA*vA*.4+vA*.6)*dn*vec3(1.25,1.,1.);
        ${tr ? `reflectedLight.directDiffuse+=diffuseColor.rgb*${(tr * .5).toFixed(3)}*dn*(.5+.5*c);` : ''} }`)
    f = f.replace('#include <fog_fragment>', `{ float d=length(vWP-cameraPosition); vec3 up=vec3(${W.up}), ho=vec3(${W.hor}), dw=vec3(${W.down}); float y=normalize(vWP-cameraPosition).y; vec3 fc=y>0.?mix(ho,up,smoothstep(0.,.8,y)):mix(ho,dw,smoothstep(0.,.9,-y)*.6); float k=exp(-pow(d*${W.fog}*1.35,1.15)); gl_FragColor.rgb=mix(fc*.62,gl_FragColor.rgb*mix(vec3(1.),exp(-vec3(${W.abs})*d*.35),.8),k); }`)
    // (fog before the tone curve)
    const i = f.indexOf('{ float d=length(vWP-cameraPosition)'), j = f.indexOf('k); }', i) + 5, fog = f.slice(i, j); f = f.slice(0, i) + f.slice(j); f = f.replace('#include <tonemapping_fragment>', fog + '\n#include <tonemapping_fragment>')
    s.fragmentShader = f }
  m.customProgramCacheKey = () => [tri, cs, tr, ao, ti].join(); o.material = m; o.castShadow = o.receiveShadow = true
}
async function model(id, from) { const key = (from ?? 'models') + '/' + id; if (!files[key]) { const f = await loadModelFile(`/${key}.glb`), L = {}; f.scene.traverse(o => { if (o.userData.lod && !o.isMesh) L[o.userData.state + '/' + o.userData.lod] = o; if (o.isMesh && o.userData.material !== 'shadow') dress(o) }); files[key] = L } return files[key] }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v }
window.ground = (x, z) => .5 * (vn(x * .22 + 5, z * .22) - .5) + .10 * (vn(x * .9, z * .9 + 7) - .5)
/** { depth, items: [{ id, state, lod, at: [x, z], y, yaw, scale (or [x,y,z]), tint, ends: [foot, end] (as the island tints: by aTip), from: 'before' (another folder of files, REEF_BEFORE) }], cam: { p, a, f }, w, h, sand } */
window.shoot = async o => {
  const D = o.depth ?? 4, sc = new THREE.Scene(), g = new THREE.PlaneGeometry(70, 70, 280, 280).rotateX(-Math.PI / 2), P = g.attributes.position, C = new Float32Array(P.count * 3)
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), rip = .012 * Math.sin(z * 14 + 3 * vn(x * .8, z * .8)); P.setY(i, ground(x, z) + rip); const k = .84 + .16 * vn(x * 3, z * 3) - (o.reefy ?? .0) * vn(x * .6 + 3, z * .6); C.set([.62 * k, .58 * k, .48 * k], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const sand = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true })); dress(sand); sc.add(sand)
  let tris = 0; for (const i of o.items) { const L = await model(i.id, i.from), src = L[i.state + '/' + (i.lod ?? 'near')]; if (!src) throw Error('no ' + i.id + ' ' + i.state + '/' + i.lod + ' in ' + Object.keys(L)); const c = src.clone(), G = new THREE.Group(); G.add(c); const s = i.scale ?? 1; G.scale.set(...(Array.isArray(s) ? s : [s, s, s])); G.rotation.set(i.tx ?? 0, (i.yaw ?? 0) * Math.PI / 180, i.tz ?? 0); G.position.set(i.at[0], (i.y ?? ground(...i.at)) + (i.up ?? 0), i.at[1]); c.traverse(q => { if (q.isMesh) { tris += q.geometry.index.count / 3; if (i.tint) { q.material = q.material.clone(); q.material.onBeforeCompile = src.children[0].material.onBeforeCompile; q.material.customProgramCacheKey = src.children[0].material.customProgramCacheKey; q.material.color.setRGB(...i.tint) }
    if (i.ends) { q.material = q.material.clone(); q.material.onBeforeCompile = src.children[0].material.onBeforeCompile; q.material.customProgramCacheKey = src.children[0].material.customProgramCacheKey; q.material.userData = { foot: new THREE.Vector3(...i.ends[0]), end: new THREE.Vector3(...i.ends[1]) } } } }); sc.add(G) }
  sc.position.y = -D; sc.updateMatrixWorld(true); U.uDepth.value = D
  const sun = new THREE.DirectionalLight(0xfff2dc, 5.6), a = o.cam.a; sun.position.set(a[0] - 3.4, 9 - D, a[2] + 2.6); sun.target.position.set(a[0], -D, a[2]); const q = o.span ?? 5; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: .5, far: 26 }); sun.shadow.mapSize.set(4096, 4096); sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .008
  const all = new THREE.Scene(); all.add(sc, sun, sun.target, new THREE.HemisphereLight(new THREE.Color(.62, .92, 1.), new THREE.Color(.20, .40, .44), 1.5)); all.background = null
  const w = o.w ?? 1200, h = o.h ?? 750; r.setSize(w, h); const cam = new THREE.PerspectiveCamera(o.cam.f ?? 40, w / h, .02, 200); cam.position.set(o.cam.p[0], o.cam.p[1] - D, o.cam.p[2]); cam.lookAt(a[0], a[1] - D, a[2])
  const bg = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; void main(){ float y=normalize(d).y; vec3 up=vec3(${W.up}), ho=vec3(${W.hor}), dw=vec3(${W.down}); gl_FragColor=vec4((y>0.?mix(ho,up,smoothstep(0.,.8,y)):mix(ho,dw,smoothstep(0.,.9,-y)*.6))*.62,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); bg.position.copy(cam.position); bg.renderOrder = -1; all.add(bg)
  r.render(all, cam); window.tris = tris; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0); return c
}
window.ready = true
