import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js'
import { makeRakko } from './rakko.ts'
import { creatureKit } from '../ref/creatures.ts'
import { S, setSky, PANO, PUV } from './sky.js'
import { U, NE, SHW, SHR, SHADOW, FRAG_HEAD, AMBIENT } from './light.js'
import { makeOpen, GRID, GLO, GHI, DIRS } from './open.js'
import { SEA, waterGeometry, waterMaterial } from './water.js'

const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? +Q.get(k) : d
const V3 = (x, y, z) => new THREE.Vector3(x, z, -y)            // Blender axes to three
const hourOf = s => { const m = /^(\d+):(\d+)$/.exec(s); return m ? +m[1] + m[2] / 60 : +s }
const COVER = { hare: .12, usugumori: .5, kumori: 1 }, VIEWS = { wide: [[.16, -4.95, 1.30], [.02, 0, .97], 40], close: [[-.02, -2.55, 1.20], [.16, -.05, .74], 52] }
const st = { hour: Q.has('time') ? hourOf(Q.get('time')) : 9.67, sky: COVER[Q.get('weather')] !== undefined ? Q.get('weather') : 'hare', view: VIEWS[Q.get('view')] ? Q.get('view') : 'wide', dot: Q.get('dot') === 'walk' ? 'walk' : 'work', flow: Q.get('flow') === '1', tree: Q.get('tree') === '0' ? 'cut' : 'stand', hut: num('hut', 0) }
const SHN = num('sm', 2048)

const WHO = Q.get('who') || 'new', CAST = [], KEEPDOT = WHO.includes('dot'), BARE = Q.get('bench') !== '1' && !KEEPDOT
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false
document.body.prepend(renderer.domElement)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 16 / 9, .1, 2500), ctl = new OrbitControls(camera, renderer.domElement)
Object.assign(ctl, { enableDamping: true, maxPolarAngle: 1.62, minDistance: 1, maxDistance: 8 })
function setView(v) { st.view = v; camera.position.copy(V3(...(Q.has('p') ? Q.get('p').split('_').map(Number) : VIEWS[v][0]))); ctl.target.copy(V3(...(Q.has('a') ? Q.get('a').split('_').map(Number) : VIEWS[v][1]))); ctl.update() }

// ---------- one shadow light: sun by day, moon by night
const sun = new THREE.DirectionalLight(0xffffff, 1), mid = V3(-.9, .6, .6); scene.add(sun, sun.target); sun.target.position.copy(mid); sun.castShadow = true
sun.shadow.mapSize.set(SHN, SHN); Object.assign(sun.shadow.camera, { left: -SHW / 2, right: SHW / 2, top: SHW / 2, bottom: -SHW / 2, near: .1, far: SHR + .1 }); sun.shadow.bias = -.003 / SHR; sun.shadow.normalBias = .010; sun.shadow.camera.updateProjectionMatrix()
// Dot's face lights what is in front of him; its shadow is drawn only while the lamp is on
const lamp = new THREE.SpotLight(new THREE.Color().setRGB(.50, .86, 1.0), 0, 5, 1.15, 1, 2); lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.radius = 9; lamp.shadow.bias = -.0012; lamp.shadow.normalBias = .01; lamp.shadow.camera.near = .12; lamp.shadow.autoUpdate = false
{ const c = THREE.ShaderChunk.shadowmap_pars_fragment, i = c.lastIndexOf('float getShadow( sampler2D shadowMap'); let d = 0, j = c.indexOf('{', i); do { if (c[j] === '{') d++; if (c[j] === '}') d--; j++ } while (d); THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, i) + SHADOW(num('sa', 8), num('sb', 16)) + c.slice(j) }
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')

// ---------- sky: a formula painted into one panorama when time or weather changes
const HF = { type: THREE.HalfFloatType, depthBuffer: false }, fsq = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), fcam = new THREE.Camera(); fsq.frustumCulled = false
const pass = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: (f.includes('varying vec2 v') ? '' : 'varying vec2 v;\n') + f })
function run(m, rt) { fsq.material = m; renderer.setRenderTarget(rt); renderer.render(fsq, fcam) }
const pano = new THREE.WebGLRenderTarget(4096, 512, { ...HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping })
const panoMat = pass({ sunDir: { value: S.sunDir }, zen: { value: S.zen }, horS: { value: S.horS }, horF: { value: S.horF }, glow: { value: S.glow }, cloudLit: { value: S.cloudLit }, cloudDark: { value: S.cloudDark }, cover: { value: 0 }, seed: { value: num('seed', 3.3) } }, PANO)
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: pano.texture }, sd: { value: S.sunDir }, sc: { value: S.sunE }, md: { value: S.moonDir }, ng: { value: 0 }, oc: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D t; uniform vec3 sd,sc,md; uniform float ng,oc; varying vec3 d; ${PUV} float h(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    void main(){ vec3 n=normalize(d); vec3 c=textureLod(t,puv(n),0.).rgb;
      c+=sc*8.*smoothstep(.99994,.99997,dot(n,sd))*(1.-oc); float m=dot(n,md); c+=(1.-oc)*ng*vec3(.62,.68,.74)*(.55*smoothstep(.99991,.99996,m)+.035*pow(max(m,0.),900.)+.012*pow(max(m,0.),40.));
      vec3 q=n*170., i=floor(q); float s=h(i); if(s>.988){ vec3 o=fract(q)-.5; c+=ng*(1.-oc)*vec3(.8,.9,1.)*.16*(s-.988)/.012*smoothstep(.16,.02,length(o))*smoothstep(.02,.25,n.y); }
      gl_FragColor=vec4(c,1.); }` })
const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky)

// ---------- materials
const SWAY = /* glsl */`{ float w=_sway.x, p=_sway.y*6.283; vec3 q=position; float g=sin(uTime*.9+q.x*1.1+q.z*.8)*.6+sin(uTime*.37+q.x*.5)*.4; float f=sin(uTime*(1.7+_sway.y*1.6)+p);
  transformed+=vec3(.55,.10,-.25)*(.010*g*(.35+w)+.007*f*w)+vec3(-.2,.75,.3)*.0075*w*sin(uTime*(2.1+_sway.y)+p*3.); }`
const iorOf = s => { const r = Math.sqrt(.04 * s); return (1 + r) / (1 - r) }
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./assets/scene.glb'), meta = gltf.scene.userData, PARTS = meta.ell.map(e => e.part), HEAD = PARTS.indexOf('Head')
const rg = await new GLTFLoader().loadAsync('./assets/rakko.glb')
const N = {}, meshes = []; gltf.scene.traverse(o => { N[o.name] ??= o; if (o.isMesh) meshes.push(o) })
U.uPlo.value.fromArray(GLO); U.uPsz.value.fromArray(GHI).sub(U.uPlo.value)
U.uAOon.value = num('ao', 1); U.uBon.value = num('bounce', 1); window.__count = Q.has('count'); U.uSH.value = S.sh; U.uLitDir.value = S.litDir; U.uLitE.value = S.litE
const HEADT = FRAG_HEAD.replaceAll('HEADI', HEAD)
function build(m0, mesh) {
  const ex = m0.userData, a = mesh.geometry.attributes, cs = mesh.userData.colorScale || mesh.geometry.userData.colorScale || 1, nm = m0.name
  if (nm === 'glow') { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.userData.k = 1.7 * cs; return m }
  if (nm === 'far') return new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: 'attribute vec3 color; varying vec3 c,w; void main(){ c=color; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `${HEADT.replace('varying vec3 vWP;', 'varying vec3 c,w;').replace(/float dotOcc[\s\S]*$/, '')} void main(){ float r=fract(sin(dot(floor(w.xy*vec2(.9,1.6)),vec2(12.9,78.2)))*43758.5); vec3 n=normalize(vec3(sin(w.x*.35)*.5,.55,.9)); vec3 E=skyE(n)*.8+uLitE*max(dot(n,uLitDir)*.8+.2,.05); gl_FragColor=vec4(mix(c*c*vec3(.75,.95,.62)*(.9+.2*r)*E*.3183*1.25,uHazeC,.38),1.); }` })
  const m = new THREE.MeshPhysicalMaterial({ name: nm, map: m0.map, normalMap: m0.normalMap, roughness: m0.roughness, metalness: 0, vertexColors: !!a.color, side: ex.trans || nm === 'face' ? THREE.DoubleSide : THREE.FrontSide, ior: iorOf(ex.spec ?? 1) })
  if (m0.normalMap) m.normalScale.copy(m0.normalScale)
  for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 8
  if (nm === 'face') { m.map = null; m.color.setRGB(.004, .007, .009); m.emissive.setScalar(2.6); m.emissiveMap = m0.emissiveMap; m.envMapIntensity = .55 }
  if (nm === 'warm') { m.emissive.set('#ff9a2e'); m.userData.k = 2.2 }
  if (nm.startsWith('rakko_')) { const g = m0; m.map = g.map; m.normalMap = g.normalMap; m.roughness = g.roughness; m.side = g.side; m.alphaTest = g.alphaTest; if (g.normalScale) m.normalScale.copy(g.normalScale); m.ior = 1.45; m.specularIntensity = g.specularIntensity ?? 1
    if (g.sheen) { m.sheen = 1; m.sheenColor.copy(g.sheenColor); m.sheenRoughness = g.sheenRoughness }
    if (g.clearcoat) { m.clearcoat = g.clearcoat; m.clearcoatRoughness = g.clearcoatRoughness } }
  if (nm === 'solar') { m.clearcoat = 1; m.clearcoatRoughness = .06 }
  if (nm === 'dot') { m.roughnessMap = m0.roughnessMap; m.clearcoat = 1; m.clearcoatRoughness = .12 }
  if (nm === 'glass') { Object.assign(m, { transparent: true, opacity: .06, roughness: .05, ior: 1.3, specularIntensity: .45, depthWrite: false, vertexColors: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); m.color.set(0) }
  let isDot = null; for (let o = mesh; o; o = o.parent) if (/^J(Body|Head|Arm|Fore|Thigh|Shin|Foot)/.test(o.name)) { isDot = o.name.slice(1); break }
  if (mesh.userData.cast) isDot = null
  const lit = !!a._ao, nb = !!a._nb, sw = !!a._sway, dot = !!a._pbr, leaf = !!ex.trans, mode = nm === 'sand' ? 3 : !lit ? -1 : !nb ? 2 : leaf ? 1 : 0
  m.userData.keep = 1; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uTime: U.time, uCS: { value: cs }, uTr: { value: ex.trans || 0 }, uSelf: { value: mesh.userData.cast ? mesh.userData.self : isDot ? PARTS.indexOf(isDot) : -1 } })
    s.vertexShader = s.vertexShader.replace('void main() {', `uniform float uTime; varying vec3 vWP; ${sw ? 'attribute vec4 _sway;' : ''} ${lit ? 'attribute vec4 _ao; varying vec4 vAO;' : ''} ${nb ? 'attribute vec4 _nb; varying vec4 vNB;' : ''} ${dot ? 'attribute vec4 _pbr; varying vec4 vPbr;' : ''} ${mode >= 0 && mode < 3 ? 'uniform highp sampler3D uProbe; uniform vec3 uPlo,uPsz; varying vec4 vProbe;' : ''} uniform vec3 uLitDir;
      void main() { ${dot ? 'vPbr=_pbr;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp=vec4(transformed,1.); mat3 tm=mat3(modelMatrix);
        #ifdef USE_INSTANCING
        wp=instanceMatrix*wp; tm=tm*mat3(instanceMatrix);
        #endif
        vWP=(modelMatrix*wp).xyz; ${mode === 0 ? 'vAO=vec4(normalize(tm*(_ao.xyz*2.-1.)),_ao.w); vNB=_nb;' : mode === 1 ? 'vAO=vec4(tm*(_ao.xyz-.5)/length(tm[1]),_ao.w); vNB=_nb;' : mode === 2 ? 'vAO=_ao;' : ''} ${mode >= 0 && mode < 3 ? `
        vec3 pq=(vWP${mode === 0 ? '+normalize(tm*objectNormal)*.30' : mode === 1 ? '+vec3(0.,.15,0.)' : ''}-uPlo)/uPsz, pe=smoothstep(vec3(.5),vec3(.47),abs(pq-.5)); vProbe=texture(uProbe,clamp(pq,0.,1.)*vec3(${GRID.map(d => ((d - 1) / d).toFixed(5))})+vec3(${GRID.map(d => (.5 / d).toFixed(5))})); vProbe.xyz-=.5; vProbe=mix(vec4(0.,.5,0.,.5),vProbe,pe.x*pe.z*smoothstep(1.,.95,pq.y));` : ''} }`)
    if (m.side === THREE.DoubleSide) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias', 'uLitDir*.012'))
    if (sw) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY)
    let f = s.fragmentShader.replace('void main() {', `uniform float uTime,uCS,uTr; uniform int uSelf; ${lit ? 'varying vec4 vAO;' : ''} ${nb ? 'varying vec4 vNB;' : ''} ${mode >= 0 && mode < 3 ? 'varying vec4 vProbe;' : ''} ${dot ? 'varying vec4 vPbr;' : ''}\n${HEADT}\nvoid main() {`)
    f = f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uCS;' + (nm === 'bark' ? `
      { float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.24,1.0,.74),.42)*vec3(.97,.92,.84)*(.42+.95*smoothstep(.02,.42,l)); }` : nm === 'calo' ? 'diffuseColor.rgb*=vec3(1.18,1.22,1.05);' : nm === 'sand' ? `
      float wet=1.-smoothstep(-.29,-.20,vWP.y+.02*sin(vWP.x*2.1)); diffuseColor.rgb*=mix(1.,.80,wet);` : ''))
    if (nm === 'sand') f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.30,wet*.8);')
    if (dot) {
      f = f.replace('#include <map_fragment>', 'diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,vPbr.w);')
      f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).g,vPbr.w)*vPbr.x*1.25; metalnessFactor=vPbr.y;')
      f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=vPbr.z;')
    }
    if (m.normalMap) f = f.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', 'texture2D( normalMap, vNormalMapUv, -.7 )'))
    if (nm === 'rock') { // three projections blended: a box projection leaves hard zigzag seams on a round stone
      f = f.replace('#include <map_fragment>', `vec3 rq=vWP*1.9, rw; { vec3 gn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); rw=pow(abs(gn),vec3(4.)); rw/=rw.x+rw.y+rw.z; }
        diffuseColor*=texture2D(map,rq.zy,-.6)*rw.x+texture2D(map,rq.xz,-.6)*rw.y+texture2D(map,rq.xy,-.6)*rw.z;`)
      f = f.replace('#include <normal_fragment_maps>', `{ vec2 a=texture2D(normalMap,rq.zy,-.7).xy*2.-1., b=texture2D(normalMap,rq.xz,-.7).xy*2.-1., c=texture2D(normalMap,rq.xy,-.7).xy*2.-1.; vec3 dn=vec3(0.,a.y,a.x)*rw.x+vec3(b.x,0.,b.y)*rw.y+vec3(c.x,c.y,0.)*rw.z; normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz*normalScale.x); }`)
    } else if (m.map && !dot) f = f.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replaceAll('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -.6 )'))
    if (mode >= 0) f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + AMBIENT(mode, 'uSelf'))
    f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.-(material.specularColor*material.dfg.x+material.specularF90*material.dfg.y)*(1.-metalnessFactor);')
    if (leaf) { // light through thin leaves: from the sun and from the lamp alike, whichever ran last is the sun
      f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 tc=diffuseColor.rgb*vec3(1.9,1.75,.6); reflectedLight.directDiffuse=reflectedLight.directDiffuse*(1.-uTr)+tc*RECIPROCAL_PI*directLight.color*max(0.,-dot(geometryNormal,directLight.direction))*uTr;
        reflectedLight.indirectDiffuse*=1.-uTr+uTr*vec3(1.9,1.75,.6); reflectedLight.directSpecular*=1.-uTr*.6; }`)
    }
    s.fragmentShader = f
  }
  m.customProgramCacheKey = () => [nm === 'sand' || nm === 'rock' || nm === 'bark' || nm === 'calo' ? nm : '', mode, sw, dot, nm.startsWith('rakko_') ? nm + !!m.map : ''].join()
  return m
}
for (const o of meshes) {
  const nm = o.material.name; o.material = build(o.material, o); o.castShadow = !['sand', 'glass', 'glow', 'far'].includes(nm); o.receiveShadow = !['glow', 'glass', 'far'].includes(nm); if (nm === 'warm') o.castShadow = false; o.material.shadowSide = THREE.DoubleSide   // lit faces cast too, or light creeps in where a rock meets the sand
  if (o.geometry.attributes._sway) { const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uTime; attribute vec4 _sway;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY) }; o.customDepthMaterial = d }
  if (o.isInstancedMesh) o.frustumCulled = false; if (nm === 'glass') o.renderOrder = 3
}
// ---------- the otter, new and old, on the sand (or in the lagoon)
const ELL = [ // what of its body shades the rest: node, middle, half sizes
  ['torso', [0, -.01, -.13], [.17, .15, .25]], ['head', [0, .03, .07], [.115, .105, .115]], ['armL', [0, -.05, 0], [.032, .06, .034]], ['armR', [0, -.05, 0], [.032, .06, .034]], ['thighL', [0, 0, 0], [.068, .062, .088]], ['thighR', [0, 0, 0], [.068, .062, .088]], ['footL', [0, 0, -.09], [.045, .012, .10]], ['footR', [0, 0, -.09], [.045, .012, .10]], ['tail', [0, 0, -.13], [.05, .025, .15]], ['chest', [0, -.01, .15], [.12, .115, .13]], ['scarf', [0, 0, .235], [.13, .13, .035]], ['stone', [0, 0, 0], [.05, .026, .042]]]
const selfOf = n => { for (let o = n; o; o = o.parent) { const i = ELL.findIndex(e => e[0] === o.name); if (i >= 0) return i } return -1 }
const pose0 = {},poseOf = Q => { const num = (k, d) => Q.has(k) ? +Q.get(k) : d; return { act: Q.get('act') || 'idle', walk: num('walk', 0), wet: Q.has('wet'), k: num('k', .5), food: Q.get('food') || '', ...(Q.has('el') ? { elapsed: num('el', 0), key: 1, task: Q.get('task') || undefined } : {}), ...(Q.has('look') ? { look: Q.get('look').split('_').map(Number) } : {}) } }; Object.assign(pose0, poseOf(Q))
function addCast(bot, x, y, yaw, base) {
  bot.root.scale.setScalar(1.2); bot.root.position.copy(V3(x, y, 0)); bot.root.rotation.y = yaw * Math.PI / 180
  const AT = { head: [0, .02, .31], armL: [.072, -.07, .21], armR: [-.072, -.07, .21], thighL: [.11, -.045, -.255], thighR: [-.11, -.045, -.255], footL: [.11, -.08, -.3], footR: [-.11, -.08, -.3], tail: [0, -.01, -.365], stone: [0, -.155, .06], scarf: [0, -.012, .235] }
  if (!bot.root.getObjectByName('torso')) { const b = bot.root.children[0]; b.name = 'body'; b.children[0].name = 'torso'; for (const k in AT) { const o = b.children.find(q => !q.name && q.position.distanceTo(new THREE.Vector3(...AT[k])) < 1e-4); if (o) o.name = k } }
  const nodes = {}; bot.root.traverse(o => { nodes[o.name] ??= o }); const base0 = CAST.length * 12
  bot.root.traverse(o => { if (o.isMesh) { o.userData.cast = 1; { const i = selfOf(o); o.userData.self = i < 0 ? i : i + base0 } if (!o.geometry.attributes._ao) { const n = o.geometry.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([.5, 1, .5, 1], i * 4); o.geometry.setAttribute('_ao', new THREE.BufferAttribute(a, 4)); o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); if (o.name.startsWith('scarf')) 0 } const c = o.material.color; o.material = build(o.material, o); o.material.color.copy(c); o.castShadow = o.receiveShadow = true; o.material.shadowSide = THREE.DoubleSide } })
  scene.add(bot.root); const c = { bot, nodes, yaw, base, water: pose0.wet }; CAST.push(c); return c
}
const px = num('x', .15), py = num('y', -.75), yw = num('yaw', 25)
if (WHO.includes('new')) addCast(makeRakko(rg.scene), WHO.includes('old') ? px + num('gap', .42) : px, py, yw, 0)
if (WHO.includes('old')) { const std = (color, roughness = .8) => new THREE.MeshStandardMaterial({ name: 'old', color, roughness }), w = std(0xf4f1ea, .3)
  const kit = creatureKit({ fur: std(0x3a281b, .9), furPale: std(0xb9a487, .95), furDark: std(0x1f1610, .9), nose: std(0x0d0c0c, .4), eye: std(0x050506, .1), carapace: w, plastron: w, skin: w, beak: w, stone: std(0x7d776e, .9), urchin: std(0x3b1736, .5), crab: std(0xb04a2a, .5), clam: std(0xcbbca4, .5), white: w, kelp: std(0x5d6b2a, .6), blush: w }, true)
  addCast(kit.makeRakko(), WHO.includes('new') ? px - num('gap', .42) : px, py, yw, 0) }
scene.add(gltf.scene); const JH = N.JHead, joint = Object.fromEntries(PARTS.map(p => [p, N['J' + p]])), rest = Object.fromEntries(PARTS.map(p => [p, joint[p].position.clone()]))
JH.add(lamp, lamp.target); lamp.position.set(0, .0, .17); lamp.target.position.set(0, -.28, 1)

// ---------- the ground seen from above. Once: its height, for water and feet. Now and then: how much light it hands up
const hb = [-14, -9, 28, 13], HM = new THREE.WebGLRenderTarget(448, 208, { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), GM = new THREE.WebGLRenderTarget(128, 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
const topCam = (x0, z0, w, h) => { const c = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, .1, 20); c.position.set(x0 + w / 2, 10, z0 + h / 2); c.up.set(0, 0, 1); c.lookAt(x0 + w / 2, 0, z0 + h / 2); c.updateMatrixWorld(); return c }
// looking down with +Z up mirrors X, so the picture is written straight to texture space instead
const gmU = { ...U, hgt: { value: 0 }, sm: { value: null }, smM: { value: sun.shadow.matrix }, box: { value: new THREE.Vector4() }, sea: { value: 0 } }
const gmMat = sea => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...gmU, sea: { value: sea } }, vertexShader: `uniform vec4 box; attribute vec3 color; varying vec2 a; varying vec3 w,c; void main(){ c=color; w=(modelMatrix*vec4(position,1.)).xyz; vec2 u=(w.xz-box.xy)/box.zw; a=u; gl_Position=vec4(u*2.-1.,.5-w.y*.1,1.); }`,
  fragmentShader: `${HEADT.replace(/float dotOcc[\s\S]*$/, '').replace('varying vec3 vWP;', '')} uniform sampler2D sm; uniform mat4 smM; uniform float sea,hgt; varying vec2 a; varying vec3 w,c;
    void main(){ vec3 al=sea>.5?vec3(.16,.40,.40):c*vec3(.68,.58,.45); vec4 s=smM*vec4(w+vec3(0.,.03,0.),1.); vec3 q=s.xyz/s.w; float v=1.; if(all(greaterThan(q.xy,vec2(0.)))&&all(lessThan(q.xy,vec2(1.)))){ v=0.; for(int i=0;i<12;i++){ float g=float(i)*2.39996; v+=step(q.z-.0009,texture2D(sm,q.xy+vec2(cos(g),sin(g))*sqrt((float(i)+.5)/12.)*.012).r); } v/=12.; }
      vec3 E=uLitE*max(uLitDir.y,0.)*v+skyE(vec3(0.,1.,0.))*(sea>.5?1.:textureLod(uOpen,a,0.).w); gl_FragColor=vec4(al*E*.3183,hgt>.5?w.y:v); }` })
const topScene = new THREE.Scene(), topSand = new THREE.Mesh(N.sand.geometry, gmMat(0)), topSea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, SEA, 0), gmMat(1)); topSand.frustumCulled = topSea.frustumCulled = false; topScene.add(topSand, topSea)
topSea.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3))
const GMB = [-7.4, -6.5, 13, 13]; U.uGM.value = GM.texture; U.uGMx.value.set(GMB[0], GMB[1], 1 / GMB[2], 1 / GMB[3])
function top(rt, b, sea) { topSea.visible = sea; for (const m of [topSand, topSea]) { m.material.uniforms.box.value.set(...b); m.material.uniforms.hgt.value = sea ? 0 : 1; m.material.uniforms.sm.value = sun.shadow.map ? sun.shadow.map.depthTexture : null } renderer.setRenderTarget(rt); renderer.clear(); renderer.render(topScene, fcam) }
top(HM, hb, false); const hmap = new Float32Array(448 * 208 * 4); renderer.readRenderTargetPixels(HM, 0, 0, 448, 208, hmap)
// ---------- what stands can be felled or built; how open every place is follows by itself (open.js)
const avgOf = o => { const c = o.geometry.attributes.color, n = o.material.name, k = (o.userData.colorScale || o.geometry.userData.colorScale || 1), a = meta.avg[n] || [1, 1, 1], s = [0, 0, 0]; if (!c) return a; const st = Math.max(1, c.count / 500 | 0); let m = 0; for (let i = 0; i < c.count; i += st, m++) { s[0] += c.getX(i); s[1] += c.getY(i); s[2] += c.getZ(i) } return s.map((x, i) => Math.min(.9, x / m * k * a[i])) }
const tints = new Map(), tint = o => { if (!tints.has(o)) tints.set(o, ['sand', 'far', 'glass', 'glow'].includes(o.material.name) ? null : avgOf(o)); return tints.get(o) }
const stump = new THREE.Group(); for (const k of ['Bark', 'StumpTop']) { const s = N[k].clone(); if (k === 'StumpTop') { s.geometry = s.geometry.clone(); const p = s.geometry.attributes.position, u = new Float32Array(p.count * 2), v = new THREE.Vector3(), b = new THREE.Box3().setFromBufferAttribute(p), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(c).divide(z); const t = s.material.map; u[i * 2] = (.5 + v.x * .98 - t.offset.x) / t.repeat.x; u[i * 2 + 1] = (.5 + v.z * .98 - t.offset.y) / t.repeat.y } s.geometry.setAttribute('uv', new THREE.BufferAttribute(u, 2)) } s.applyMatrix4(new THREE.Matrix4().makeTranslation(-V3(-.15, -.27, 0).x, k === 'StumpTop' ? .02 : 0, -V3(-.15, -.27, 0).z)); stump.add(s) } stump.position.copy(V3(-1.75, .62, -.03)); stump.scale.set(2, .75, 2); gltf.scene.add(stump)
const hut = [0, 1, 2, 3].map(() => new THREE.Group())
{ const src = N.Wood, W = [], X0 = -.62, X1 = 1.32, Z0 = .62, Z1 = -.72, H = 1.62, box = (k, sx, sy, sz, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz), n = g.attributes.normal, u = g.attributes.uv, p = g.attributes.position, c = n.count, a = new Float32Array(c * 4), b = new Float32Array(c * 4), col = new Float32Array(c * 3).fill(.95 + .2 * (W.length % 3) / 3), L = sx > sy && sx > sz ? 0 : sy > sz ? 1 : 2, m = new THREE.Mesh(g, src.material)
    for (let i = 0; i < c; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], q = [n.getX(i), n.getY(i), n.getZ(i)], o = [0, 1, 2].filter(j => j !== L), t = Math.abs(q[o[0]]) > .5 ? o[1] : o[0]; u.setXY(i, Math.abs(q[L]) > .5 ? v[o[1]] * 2 : v[L] * 2 + W.length * .21, Math.abs(q[L]) > .5 ? v[o[0]] * 2 : v[t] * 2 + W.length * .37); const up = .5 + .5 * q[1]; a.set([q[0] * .35 + .5, Math.max(q[1], .3) * .5 + .5, q[2] * .35 + .5, up], i * 4); b[i * 4] = 1 - up }
    g.setAttribute('_ao', new THREE.BufferAttribute(a, 4)); g.setAttribute('_nb', new THREE.BufferAttribute(b, 4)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; hut[k].add(m); W.push(m) }
  hut.forEach(h => { h.userData.blocks = true; scene.add(h) });
  for (const x of [X0, X1]) for (const z of [Z0, Z1]) { const top = z > 0 ? H - .10 : H + .12; box(0, .085, top + .3, .085, x, top / 2 - .15, z) }
  for (const z of [Z0, Z1]) box(1, X1 - X0 + .3, .075, .07, (X0 + X1) / 2, (z > 0 ? H - .10 : H + .12) + .037, z)
  const sl = Math.atan2(.22, Z0 - Z1); for (let i = 0; i < 4; i++) box(2, .06, .06, Z0 - Z1 + .4, X0 + .12 + (X1 - X0 - .24) * i / 3, H + .115, (Z0 + Z1) / 2, sl)
  for (let i = 0; i < 8; i++) { const t = (i + .5) / 8, z = Z0 + .22 + (Z1 - Z0 - .44) * t; box(3, X1 - X0 + .44, .022, .19, (X0 + X1) / 2 + (i % 3 - 1) * .015, H + .152 + (z - (Z0 + Z1) / 2) * -Math.tan(sl), z, sl) } }
gltf.scene.userData.blocks = true
const open = makeOpen({ renderer, scene, heights: HM.texture, hbox: new THREE.Vector4(hb[0], hb[1], 1 / hb[2], 1 / hb[3]), gbox: GMB, tint: o => { for (let p = o; p; p = p.parent) if (p === N.Dot || CAST.some(c => c.bot.root === p)) return null; return tint(o) } })
function useOpen() { U.uOpen.value = open.ground.textures[0]; U.uOpenC.value = open.ground.textures[1]; U.uProbe.value = open.vol }
function setStill() { const up = st.tree === 'stand'; N.TreeBark.visible = N.TreeLeaves.visible = up; stump.visible = !up; hut.forEach((h, i) => { h.visible = i < st.hut }); open.changed() }
const heightAt = (x, z) => hmap[(Math.min(207, Math.max(0, Math.round((z - hb[1]) / hb[3] * 208 - .5))) * 448 + Math.min(447, Math.max(0, Math.round((x - hb[0]) / hb[2] * 448 - .5)))) * 4 + 3]
const wn = await new THREE.TextureLoader().loadAsync('./assets/ripple.webp'); wn.wrapS = wn.wrapT = THREE.RepeatWrapping; wn.anisotropy = 8
const wgeo = waterGeometry(), sea = new THREE.Mesh(wgeo, waterMaterial(wn, pano.texture, HM.texture, new THREE.Vector4(hb[0], hb[1], 1 / hb[2], 1 / hb[3]), sun)); sea.frustumCulled = false; sea.renderOrder = 1; scene.add(sea); sea.material.uniforms.time = U.time

// ---------- post: bloom, the .blend's AgX as a table, grade, FXAA. No depth of field.
const lut = new THREE.Data3DTexture(await (await fetch('./assets/agx64.bin')).arrayBuffer().then(b => { const s = new Uint8Array(b), d = new Uint8Array(64 ** 3 * 4); for (let i = 0; i < 64 ** 3; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255 } return d }), 64, 64, 64)
lut.minFilter = lut.magFilter = THREE.LinearFilter; lut.unpackAlignment = 1; lut.needsUpdate = true
const rtMain = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: num('msaa', 4) }), rtA = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), rtB = rtA.clone(), rtF = rtA.clone(), ev = { value: 1 }
const LUTF = 'uniform sampler3D lut; uniform float ev; vec3 agx(vec3 c){ vec3 t=(log2(max(c*ev,vec3(1e-6)))+10.)/15.; return texture(lut,clamp(t,0.,1.)*(63./64.)+.5/64.).rgb; }'
const P = {
  fxaa: new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: rtF.texture }, resolution: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FXAAShader.fragmentShader }),
  bright: pass({ t: { value: rtMain.texture }, lut: { value: lut }, ev, px: { value: new THREE.Vector2() } }, LUTF + 'uniform sampler2D t; uniform vec2 px; void main(){ vec3 x=vec3(0.); for(int i=0;i<4;i++) x+=.25*agx(texture2D(t,v+(vec2(float(i&1),float(i>>1))*2.-1.)*px).rgb); float l=dot(x,vec3(.2126,.7152,.0722)); gl_FragColor=vec4(x*clamp((l-.74)/.26,0.,1.),1.); }'),
  blur: pass({ t: { value: null }, s: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 s; void main(){ vec3 c=vec3(0.); float n=0.; for(int i=-7;i<=7;i++){ float x=float(i)*1.5/4.45, w=exp(-.5*x*x); c+=texture2D(t,v+s*float(i)*1.5).rgb*w; n+=w; } gl_FragColor=vec4(c/n,1.); }'),
  final: pass({ t: { value: rtMain.texture }, b: { value: rtA.texture }, lut: { value: lut }, ev, sa: { value: 1 } }, LUTF + `uniform sampler2D t,b; uniform float sa; const vec3 L=vec3(.2126,.7152,.0722);
    void main(){ vec3 x=agx(texture2D(t,v).rgb); x=1.-(1.-x)*(1.-.26*texture2D(b,v).rgb); x+=.24*(x*x*(3.-2.*x)-x); float l=dot(x,L); x=l+(x-l)*sa; x*=1.+(clamp(l,0.,1.)-.35)*vec3(.05,.012,-.055);
      vec2 q=vec2(v.x-.5,(1.-v.y-.5)*.8); x*=1.-.22*pow(clamp(length(q)-.30,0.,1.),1.5); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); gl_FragColor=vec4(x+(n-.5)/255.,1.); }`)
}
function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(pr); renderer.setSize(w, h); const W = Math.round(w * pr), H = Math.round(h * pr)
  rtMain.setSize(W, H); rtF.setSize(W, H); for (const r of [rtA, rtB]) r.setSize(W >> 2, H >> 2)
  camera.aspect = W / H; camera.fov = 2 * Math.atan(18 / VIEWS[st.view][2] / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix(); P.fxaa.uniforms.resolution.value.set(1 / W, 1 / H); P.bright.uniforms.px.value.set(1 / W, 1 / H)
}
addEventListener('resize', resize)

// ---------- light for the hour; the mirror picture is retaken where Dot stands
const pm = new THREE.PMREMGenerator(renderer); let env = null, envAt = [-99, ''], stale = 0
function applySky() {
  setSky(((st.hour % 24) + 24) % 24, COVER[st.sky]); panoMat.uniforms.cover.value = S.cover; ev.value = S.ev * num('ev', 1); U.uSoft.value = S.soft; const oc = THREE.MathUtils.smoothstep(S.cover, .35, 1); skyMat.uniforms.ng.value = S.night; skyMat.uniforms.oc.value = oc
  U.uHazeC.value.copy(S.horF).add(S.horS).multiplyScalar(.5); sun.color.setRGB(S.litE.x, S.litE.y, S.litE.z); sun.position.copy(mid).addScaledVector(S.litDir, 13); sun.updateMatrixWorld(); P.final.uniforms.sa.value = THREE.MathUtils.lerp(1.22, 1.06, oc)
  // Dot's lights are always on; they only matter once the sky is dim
  const k = 1 / S.ev; lampOn = S.night > .02; lamp.intensity = lampOn ? .55 * Math.pow(S.night, .7) : 0; U.uTipE.value.set(1, .52, .16).multiplyScalar(.014 * (.12 + S.night)); face.emissiveIntensity = Math.min(1, 2.6 * k); for (const m of glows) m.color.setScalar(Math.min(m.userData.k, m.userData.k * 2.4 * k)); warm.emissiveIntensity = Math.min(1, 2 * k) * warm.userData.k
  run(panoMat, pano); stale = 0; dirtyGM = true
}
let lampOn = false, dirtyGM = true; const face = N.DotFace.material, warm = N.DotTip.material, glows = [N.DotEyeL, N.DotEyeR, N.DotMouth].map(o => o.material)
function shootEnv() {
  if (Math.abs(st.hour - envAt[0]) < .12 && envAt[1] === st.sky) return; envAt = [st.hour, st.sky]
  const p = V3(.38, .05, .85).addScaledVector(V3(-.55, -.75, 0), .25), hid = meshes.filter(o => o.name.startsWith('Dot')), vis = [S.sunE.clone(), S.night]; hid.forEach(o => { o.visible = false }); sky.position.set(0, 0, 0); skyMat.uniforms.sc.value = new THREE.Vector3(); scene.environment = envDummy
  const e = pm.fromScene(scene, 0, .05, 2500, { size: 128, position: p }); hid.forEach(o => { o.visible = true }); skyMat.uniforms.sc.value = S.sunE; env?.dispose(); env = e; scene.environment = e.texture
}
const envDummy = pm.fromScene(new THREE.Scene(), 0, .1, 10, { size: 128 }).texture

// ---------- Dot: at work, or walking up and down behind the bench
if (!KEEPDOT) N.Dot.visible = false
if (BARE) for (const k of ['Wood', 'End', 'Bark', 'StumpTop', 'Thin']) if (N[k]) N[k].visible = false
let settled = false
function castPose(t) {
  const SEAY = -.30
  for (const c of CAST) { const r = c.bot.root; if (!settled) for (let i = 0; i < 160; i++) c.bot.update(t - (160 - i) * .05, .05, pose0); c.bot.update(t, settled ? .016 : .05, pose0)
    r.position.y = Q.has('h') ? num('h', 0) : c.water ? SEAY + (c.lift ?? num('lift', .02)) : heightAt(r.position.x, r.position.z) + (c.lift ?? num('lift', 0)); r.updateMatrixWorld(true) }
  settled = true
  if (!CAST.length || KEEPDOT) return
  U.uDot.value.set(0, 0, 0); CAST.forEach((c, b) => { ELL.forEach((e, i) => { const n = c.nodes[e[0] === 'chest' ? 'torso' : e[0]] || c.bot.root; M4.makeTranslation(...e[1].map((v, k) => e[0] === 'scarf' && c.nodes.scarf && c.nodes.scarf.isMesh ? 0 : v)); M4.premultiply(new THREE.Matrix4().compose(n.getWorldPosition(new THREE.Vector3()), n.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1.2, 1.2, 1.2))); Mi.makeScale(...e[2].map(v => v * (n.visible ? 1.05 : .001))); U.uEl.value[i + b * 12].copy(M4.multiply(Mi)).invert() }); U.uDot.value.add(v0.setFromMatrixPosition(c.bot.root.matrixWorld)) }); U.uDot.value.multiplyScalar(1 / CAST.length).y += .15
  U.uTipE.value.set(0, 0, 0); lampOn = false; lamp.intensity = 0
}
const eyes = [N.DotEyeL, N.DotEyeR], eyeS = eyes.map(e => e.scale.x), qe = new THREE.Quaternion(), eu = new THREE.Euler(), rootAt = N.Dot.position.clone(), rootQ = N.Dot.quaternion.clone(), bodyY = rest.Body.y, Y = new THREE.Vector3(0, 1, 0), rot = (j, x, y = 0, z = 0) => joint[j].quaternion.setFromEuler(eu.set(x, y, z)), aim = new THREE.Vector3(), v0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), Mi = new THREE.Matrix4()
const wrist = { L: new THREE.Vector3().fromArray(meta.wrist.L), R: new THREE.Vector3().fromArray(meta.wrist.R) }
function pose(t) {
  const c = t % 4.7, bl = Math.min(1, Math.abs(c - 4.5) / .075); eyes.forEach((e, i) => e.scale.x = eyeS[i] * Math.max(.06, bl))
  if (st.dot === 'walk') {
    const len = 1.75, v = .30, T = len / v, u = t % (2 * T), back = u > T, k = back ? 2 - u / T : u / T, x = .92 - len * k, z = -.74 - .06 * k, ph = t * 5.4, turn = THREE.MathUtils.smoothstep(Math.min(u % T, T - u % T), 0, .35), dir = back ? 1 : -1
    N.Dot.position.set(x, 0, z); N.Dot.quaternion.setFromAxisAngle(Y, dir * Math.PI / 2 * (.35 + .65 * turn)); let foot = 9
    rot('Body', .05, .06 * Math.sin(ph), .03 * Math.sin(ph))
    for (const [a, s] of [['L', 0], ['R', Math.PI]]) { const w = Math.sin(ph + s), l = Math.max(0, Math.cos(ph + s)); rot('Thigh' + a, -.42 * w - .10 - .28 * l); rot('Shin' + a, .16 + .62 * l); rot('Foot' + a, .42 * w * .8 - .06 - .34 * l)
      v0.copy(rest['Fore' + a]).normalize(); aim.set((a === 'L' ? 1 : -1) * .30, -1, .10 - .55 * w).normalize(); joint['Arm' + a].quaternion.setFromUnitVectors(v0, aim); q0.copy(joint['Arm' + a].quaternion).invert(); v0.copy(wrist[a]).normalize(); aim.set((a === 'L' ? 1 : -1) * .10, -.80, .62 - .45 * w).normalize().applyQuaternion(q0); joint['Fore' + a].quaternion.setFromUnitVectors(v0, aim) }
    joint.Body.position.y = bodyY; N.Dot.updateMatrixWorld(true); for (const a of ['L', 'R']) { v0.set(0, -.088, 0); joint['Foot' + a].getWorldPosition(aim); foot = Math.min(foot, aim.y - .091) } joint.Body.position.y = bodyY + heightAt(x, z) - foot
    rot('Head', .06 + .02 * Math.sin(ph * 2), -.35 * dir * -1 * .6 + .05 * Math.sin(t * .7), 0)
  } else {
    N.Dot.position.copy(rootAt); N.Dot.quaternion.copy(rootQ); joint.Body.position.copy(rest.Body); for (const p of PARTS) joint[p].quaternion.identity(); rot('Head', .012 * Math.sin(t * .7), .022 * Math.sin(t * .43), .012 * Math.sin(t * .6))
  }
  N.Dot.updateMatrixWorld(true)
  meta.ell.forEach((e, i) => { M4.makeTranslation(...e.c).premultiply(joint[e.part].matrixWorld); Mi.makeScale(...e.r.map(x => x * 1.12)); U.uEl.value[i].copy(M4.multiply(Mi)).invert() })
  joint.Body.getWorldPosition(U.uDot.value).y += .12; N.DotTip.geometry.boundingSphere || N.DotTip.geometry.computeBoundingSphere(); U.uTip.value.fromArray(meta.tip).applyMatrix4(JH.matrixWorld)
}

const stats = window.__stats = {}; let frames = 0
function frame(t) {
  U.time.value = t; const I = renderer.info.render; renderer.info.reset(); pose(t); castPose(t)
  renderer.shadowMap.needsUpdate = true; lamp.shadow.needsUpdate = lampOn; sky.position.set(0, 0, 0)
  if (open.step(open.first ? num('per', 2) : DIRS)) { open.first = true; useOpen(); envAt = [-99, '']; stale = Math.min(stale, 1); dirtyGM = true; stats.openPerDirection = open.cost }
  if (stale < 2) { // sky changed: refresh the shadow first, then the ground picture and the mirror picture that use it
    if (!sun.shadow.map) { renderer.setRenderTarget(rtMain); scene.environment ??= envDummy; renderer.render(scene, camera); renderer.shadowMap.needsUpdate = true }
    sea.material.uniforms.sm.value = sun.shadow.map.depthTexture
    if (stale === 1) shootEnv(); stale++; dirtyGM = true
  }
  if (frames++ % 12 === 0 || dirtyGM) { const a = I.calls, b = I.triangles; top(GM, GMB, true); dirtyGM = stale < 2; stats.groundMap = [I.calls - a, I.triangles - b] }
  const a = I.calls, b = I.triangles; sky.position.copy(camera.position); renderer.setRenderTarget(rtMain); renderer.render(scene, camera); stats.scenePlusShadow = [I.calls - a, I.triangles - b]
  renderer.shadowMap.needsUpdate = false
  if (window.__count) { const c = I.calls, d = I.triangles; renderer.render(scene, camera); stats.sceneOnly = [I.calls - c, I.triangles - d] }
  const e = I.calls; run(P.bright, rtA); P.blur.uniforms.t.value = rtA.texture; P.blur.uniforms.s.value.set(1 / rtA.width, 0); run(P.blur, rtB); P.blur.uniforms.t.value = rtB.texture; P.blur.uniforms.s.value.set(0, 1 / rtA.height); run(P.blur, rtA); run(P.final, rtF); run(P.fxaa, null); stats.post = I.calls - e
  Object.assign(stats, { textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, programs: renderer.info.programs.length, lamp: lampOn, ev: +S.ev.toFixed(2), sunEl: +(Math.asin(S.sunDir.y) * 57.3).toFixed(1), moonEl: +(Math.asin(S.moonDir.y) * 57.3).toFixed(1) })
}

// ---------- controls
const ui = document.getElementById('ui'), dirty = () => { applySky(); draw() }, fmt = h => { h = ((h % 24) + 24) % 24; const m = Math.round(h * 60) % 1440; return `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}` }
function draw() { ui.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === 'hour' ? Math.abs(st.hour - b.dataset.v) < .02 : String(st[b.dataset.k]) === b.dataset.v)); ui.querySelector('input').value = st.hour; ui.querySelector('output').textContent = fmt(st.hour) }
{ const B = (k, v, l) => `<button data-k="${k}" data-v="${v}">${l}</button>`
  ui.innerHTML = `<b>時刻</b><span><input type="range" min="0" max="24" step="0.05" aria-label="時刻"> <output></output><br>${B('hour', 7.33, '朝')}${B('hour', 9.67, '昼前')}${B('hour', 17.3, '夕方')}${B('hour', 22.5, '月夜')}${B('flow', true, '時間を進める')}</span><b>天気</b><span>${B('sky', 'hare', '晴れ')}${B('sky', 'usugumori', 'うす曇り')}${B('sky', 'kumori', '曇り')}</span><b>カメラ</b><span>${B('view', 'wide', '引き')}${B('view', 'close', '寄り')}</span><b>ドット</b><span>${B('dot', 'work', '作業')}${B('dot', 'walk', '歩く')}</span><b>島の木</b><span>${B('tree', 'stand', '立っている')}${B('tree', 'cut', '切る')}</span><b>小屋</b><span>${B('hut', 0, 'なし')}${B('hut', 1, '柱')}${B('hut', 2, '桁')}${B('hut', 3, '垂木')}${B('hut', 4, '屋根')}</span>`
  ui.querySelector('input').oninput = e => { st.hour = +e.target.value; dirty() }
  ui.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; if (k === 'flow') st.flow = !st.flow; else if (k === 'view') { setView(v); resize() } else { st[k] = k === 'hour' || k === 'hut' ? +v : v; if (k === 'tree' || k === 'hut') setStill() } dirty() } }
useOpen(); setStill(); setView(st.view); resize(); applySky(); draw(); document.getElementById('e').remove()
if (Q.has('t')) { window.__draw = frame; const t = num('t', 0); for (let i = 0; i < 3; i++) frame(t); renderer.getContext().finish(); window.__done = true }
else { ui.hidden = Q.get('ui') === '0'; const t0 = performance.now(); let last = t0, acc = 0; renderer.setAnimationLoop(() => { const n = performance.now(), d = Math.min(.1, (n - last) / 1000); last = n; if (st.flow) { acc += d; st.hour = (st.hour + d * .25) % 24; if (acc > .12) { acc = 0; dirty() } } ctl.update(); frame((n - t0) / 1000) }) }
Object.assign(window, { scene, camera, renderer, frame, N, U, S, st, applySky, openness: open })

Object.defineProperty(window, "CAST0", { get: () => CAST[0] })
window.THREE = THREE
window.__measure = () => CAST.map(c => { const b = new THREE.Box3().setFromObject(c.bot.root, true), z = b.getSize(new THREE.Vector3()); let t = 0, d = 0; c.bot.root.traverseVisible(o => { if (o.isMesh) { d++; t += (o.geometry.index || o.geometry.attributes.position).count / 3 } }); return { size: z.toArray().map(v => +v.toFixed(3)), top: +(b.max.y - c.bot.root.position.y).toFixed(3), bottom: +(b.min.y - c.bot.root.position.y).toFixed(3), tris: t, draws: d } })

// several pictures from one page: move the otter, the camera and the clock, settle it, draw again
let jq = Q
{ // a stand-in for a shell it has found (the game hangs its own on `hand`)
  const g = new THREE.SphereGeometry(.036, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .75, 1).translate(0, -.013, 0), n = g.attributes.position.count; g.setAttribute('_ao', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => [.5, 1, .5, 1][i % 4]), 4)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [.80, .52, .40][i % 3] * (.8 + .3 * (((i / 3 | 0) % 19) % 2))), 3))
  for (const c of CAST) if (c.bot.hand) { const s = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'old', roughness: .5 })); s.userData.cast = 1; s.userData.self = -1; s.material = build(s.material, s); s.material.side = THREE.DoubleSide; s.castShadow = s.receiveShadow = true; s.visible = false; s.name = 'found'; c.bot.hand.add(s) } }
window.__job = str => { const q = new URLSearchParams(str); jq = q; for (const k of Object.keys(pose0)) delete pose0[k]; Object.assign(pose0, poseOf(q)); const g = (k, d) => q.has(k) ? +q.get(k) : d
  CAST.forEach((c, i) => { const two = CAST.length > 1, x = g('x', .15) + (two ? (i ? -1 : 1) * g('gap', .42) : 0); c.bot.root.position.x = x; c.bot.root.position.z = -g('y', -.75); c.bot.root.rotation.y = g('yaw', 25) * Math.PI / 180; c.water = pose0.wet; { const f = c.bot.root.getObjectByName('found'); if (f) f.visible = q.has('held') } c.lift = g('lift', c.water ? .02 : 0) })
  for (const k of ['drift', 'Husk', 'Flat', 'vine', 'Rocks']) if (N[k]) N[k].visible = !(q.get('hide') || '').split('_').includes(k)
  VIEWS.job = [q.get('p').split('_').map(Number), q.get('a').split('_').map(Number), g('mm', 40)]; Q.delete('p'); Q.delete('a'); setView('job'); resize(); st.hour = hourOf(q.get('time') || '9:40'); st.sky = q.get('weather') || 'hare'; settled = false; stale = 0; applySky(); const t = g('t', 2); for (let i = 0; i < 3; i++) frame(t) }
