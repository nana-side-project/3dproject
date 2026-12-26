// The photographer's stage: the sample's beach, sky, sea and colours, with whatever is asked for standing on it. Driven by ../stills.mjs.
import * as THREE from 'three'
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js'
import { loadModelFile } from 'island-model-file'
import { S, setSky, PANO, PUV } from './sky.js'
import { U, SHW, SHR, SHADOW, FRAG_HEAD } from './light.js'
import { makeOpen, GLO, GHI, DIRS } from './open.js'
import { SEA, waterGeometry, waterMaterial } from './water.js'
import { dress } from './material.js'
const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? +Q.get(k) : d, id = Q.get('id'), V3 = (x, y, z) => new THREE.Vector3(x, z, -y)   // Blender axes to three
const HEADT = FRAG_HEAD.replaceAll('HEADI', 0), COVER = { hare: .12, usugumori: .5, kumori: 1 }, SHN = 2048
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false; renderer.setPixelRatio(1)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; renderer.shadowMap.autoUpdate = false; document.body.append(renderer.domElement)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .02, 3000)
// ---------- one shadow light: sun by day, moon by night
const sun = new THREE.DirectionalLight(0xffffff, 1), mid = V3(0, .4, .6); scene.add(sun, sun.target); sun.target.position.copy(mid); sun.castShadow = true
sun.shadow.mapSize.set(SHN, SHN); Object.assign(sun.shadow.camera, { left: -SHW / 2, right: SHW / 2, top: SHW / 2, bottom: -SHW / 2, near: .1, far: SHR + .1 }); sun.shadow.bias = -.003 / SHR; sun.shadow.normalBias = .010; sun.shadow.camera.updateProjectionMatrix()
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


// ---------- the beach, the sample's things, the object, the object as it was
U.uPlo.value.fromArray(GLO); U.uPsz.value.fromArray(GHI).sub(U.uPlo.value); U.uSH.value = S.sh; U.uLitDir.value = S.litDir; U.uLitE.value = S.litE; U.uDot.value.set(0, 1e3, 0); U.uTip.value.set(0, 1e3, 0)
const base = await loadModelFile('/cache/stage.glb'), set = {}; for (const o of base.scene.children) set[o.name] = o
const all = g => { const L = []; g.traverse(o => { if (o.isMesh) L.push(o) }); return L }; all(base.scene).forEach(dress)
const sand = all(set.Sand)[0], avg = { ...base.scene.userData.avg }; scene.add(set.Sand, set.Islets)
const file = id ? await loadModelFile(id[0] === '_' ? `/cache/${id}.glb` : `/models/${id}.glb?${Date.now()}`) : null, real = id && id[0] !== '_', spec = real ? await (await fetch(`/objects/${id}/object.json`)).json() : {}, entry = real ? await (await fetch(`/objects/${id}/entry.json`)).json() : {}, old = id && spec.old ? await (await fetch(`/cache/old-${id}.json`)).json() : {}
const level = {}, cast = new THREE.MeshLambertMaterial({ color: 0x9aa0a4, name: 'cast' })
if (file) { Object.assign(avg, file.scene.userData.avg); file.scene.traverse(o => { if (o.userData.lod && !o.isMesh) level[o.userData.state + '/' + o.userData.lod] = o; if (o.isMesh) { if (o.userData.material === 'shadow') { o.geometry.computeVertexNormals(); o.material = cast; o.castShadow = true } else dress(o) } }) }
for (const [k, o] of Object.entries(old)) { // the old shape and its flat colours, in the same light
  const g = new THREE.BufferGeometry(), n = o.P.length / 3, f = (a, s) => new THREE.Float32BufferAttribute(a, s); g.setAttribute('position', f(o.P, 3)); g.setAttribute('normal', f(o.N, 3)); g.setAttribute('color', f(o.C, 3)); g.setAttribute('_ao', f(Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 1 : .5), 4)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'old', roughness: .95, side: THREE.DoubleSide })); level['old/' + k] = new THREE.Group().add(dress(m)) }
// ---------- the ground seen from above. Once: its height, for water and feet. Now and then: how much light it hands up
const hb = [-14, -9, 28, 13], HM = new THREE.WebGLRenderTarget(448, 208, { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), GM = new THREE.WebGLRenderTarget(128, 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
const topCam = (x0, z0, w, h) => { const c = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, .1, 20); c.position.set(x0 + w / 2, 10, z0 + h / 2); c.up.set(0, 0, 1); c.lookAt(x0 + w / 2, 0, z0 + h / 2); c.updateMatrixWorld(); return c }
// looking down with +Z up mirrors X, so the picture is written straight to texture space instead
const gmU = { ...U, hgt: { value: 0 }, sm: { value: null }, smM: { value: sun.shadow.matrix }, box: { value: new THREE.Vector4() }, sea: { value: 0 } }
const gmMat = sea => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...gmU, sea: { value: sea } }, vertexShader: `uniform vec4 box; attribute vec3 color; varying vec2 a; varying vec3 w,c; void main(){ c=color; w=(modelMatrix*vec4(position,1.)).xyz; vec2 u=(w.xz-box.xy)/box.zw; a=u; gl_Position=vec4(u*2.-1.,.5-w.y*.1,1.); }`,
  fragmentShader: `${HEADT.replace(/float dotOcc[\s\S]*$/, '').replace('varying vec3 vWP;', '')} uniform sampler2D sm; uniform mat4 smM; uniform float sea,hgt; varying vec2 a; varying vec3 w,c;
    void main(){ vec3 al=sea>.5?vec3(.16,.40,.40):c*vec3(.68,.58,.45); vec4 s=smM*vec4(w+vec3(0.,.03,0.),1.); vec3 q=s.xyz/s.w; float v=1.; if(all(greaterThan(q.xy,vec2(0.)))&&all(lessThan(q.xy,vec2(1.)))){ v=0.; for(int i=0;i<12;i++){ float g=float(i)*2.39996; v+=step(q.z-.0009,texture2D(sm,q.xy+vec2(cos(g),sin(g))*sqrt((float(i)+.5)/12.)*.012).r); } v/=12.; }
      vec3 E=uLitE*max(uLitDir.y,0.)*v+skyE(vec3(0.,1.,0.))*(sea>.5?1.:textureLod(uOpen,a,0.).w); gl_FragColor=vec4(al*E*.3183,hgt>.5?w.y:v); }` })
const topScene = new THREE.Scene(), topSand = new THREE.Mesh(sand.geometry, gmMat(0)), topSea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, SEA, 0), gmMat(1)); topSand.frustumCulled = topSea.frustumCulled = false; topScene.add(topSand, topSea)
topSea.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3))
const GMB = [-7.4, -6.5, 13, 13]; U.uGM.value = GM.texture; U.uGMx.value.set(GMB[0], GMB[1], 1 / GMB[2], 1 / GMB[3])
function top(rt, b, sea) { topSea.visible = sea; for (const m of [topSand, topSea]) { m.material.uniforms.box.value.set(...b); m.material.uniforms.hgt.value = sea ? 0 : 1; m.material.uniforms.sm.value = sun.shadow.map ? sun.shadow.map.depthTexture : null } renderer.setRenderTarget(rt); renderer.clear(); renderer.render(topScene, fcam) }
top(HM, hb, false); const hmap = new Float32Array(448 * 208 * 4); renderer.readRenderTargetPixels(HM, 0, 0, 448, 208, hmap)

const avgOf = o => { const c = o.geometry.attributes.color, k = o.userData.colorScale || 1, a = avg[o.material.name] || [1, 1, 1], s = [0, 0, 0]; if (!c) return a; const st = Math.max(1, c.count / 500 | 0); let m = 0; for (let i = 0; i < c.count; i += st, m++) { s[0] += c.getX(i); s[1] += c.getY(i); s[2] += c.getZ(i) } return s.map((x, i) => Math.min(.9, x / m * k * a[i])) }
const tint = o => ['sand', 'far', 'glass', 'glow', 'cast'].includes(o.material.name) ? null : (o.userData.tint ??= avgOf(o))
const open = makeOpen({ renderer, scene, heights: HM.texture, hbox: new THREE.Vector4(hb[0], hb[1], 1 / hb[2], 1 / hb[3]), gbox: GMB, tint })
function useOpen() { U.uOpen.value = open.ground.textures[0]; U.uOpenC.value = open.ground.textures[1]; U.uProbe.value = open.vol }
const heightAt = (x, z) => hmap[(Math.min(207, Math.max(0, Math.round((z - hb[1]) / hb[3] * 208 - .5))) * 448 + Math.min(447, Math.max(0, Math.round((x - hb[0]) / hb[2] * 448 - .5)))) * 4 + 3]
const wn = await new THREE.TextureLoader().loadAsync('/cache/ripple.webp'); wn.wrapS = wn.wrapT = THREE.RepeatWrapping; wn.anisotropy = 8
const sea = new THREE.Mesh(waterGeometry(), waterMaterial(wn, pano.texture, HM.texture, new THREE.Vector4(hb[0], hb[1], 1 / hb[2], 1 / hb[3]), sun)); sea.frustumCulled = false; sea.renderOrder = 1; scene.add(sea); sea.material.uniforms.time = U.time
// ---------- post: bloom, the .blend's AgX as a table, grade, FXAA. No depth of field.
const lut = new THREE.Data3DTexture(await (await fetch('/cache/agx64.bin')).arrayBuffer().then(b => { const s = new Uint8Array(b), d = new Uint8Array(64 ** 3 * 4); for (let i = 0; i < 64 ** 3; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255 } return d }), 64, 64, 64)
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

const pm = new THREE.PMREMGenerator(renderer), envDummy = pm.fromScene(new THREE.Scene(), 0, .1, 10, { size: 128 }).texture; let env = null, stood = new THREE.Group(), was = '', skyWas = ''; stood.userData.blocks = true; scene.add(stood)
const K = spec.stage?.scale ?? 1, box = k => { const b = new THREE.Box3().setFromObject(level[k]); return b }
function size(w, h) { renderer.setSize(w, h); rtMain.setSize(w, h); rtF.setSize(w, h); for (const r of [rtA, rtB]) r.setSize(w >> 2, h >> 2); camera.aspect = w / h; P.fxaa.uniforms.resolution.value.set(1 / w, 1 / h); P.bright.uniforms.px.value.set(1 / w, 1 / h) }
/** items: [{ what: 'whole/near' | 'old/whole' | 'prop/Rock', at: [x, y] (right, back), yaw, scale, shade: 'whole/shadow' }] ; shade: this shape casts instead */
function stand(items) {
  stood.clear()
  for (const i of items) { const prop = i.what.startsWith('prop/'), src = prop ? set[i.what.slice(5)] : level[i.what]; if (!src) throw Error('nothing called ' + i.what + ': ' + Object.keys(level)); const g = new THREE.Group(), k = i.scale ?? (prop ? 1 : K), b = prop || spec.stage?.rest !== 'lie' ? null : box(i.what), c = src.clone(); c.visible = true; g.add(c); g.scale.setScalar(k); g.rotation.y = (i.yaw ?? 0) * Math.PI / 180; const [x, y] = i.at ?? [0, 0]; g.position.set(x, heightAt(x, -y) + (b ? -b.min.y * k * .97 : 0) + (i.up ?? 0), -y)
    if (i.shade) { all(c).forEach(o => { o.castShadow = false }); const s = level[i.shade].clone(); all(s).forEach(o => { o.castShadow = true; o.material = new THREE.MeshBasicMaterial({ name: 'cast', transparent: true, opacity: 0, depthWrite: false, shadowSide: THREE.DoubleSide }) }); g.add(s) }
    stood.add(g) }
  stood.updateMatrixWorld(true)
}
function render(first) {
  if (!first) renderer.shadowMap.needsUpdate = true; sky.position.copy(camera.position); renderer.setRenderTarget(rtMain); renderer.render(scene, camera); renderer.shadowMap.needsUpdate = false
}
/** One picture. cam: { p: [x,y,z], a: [x,y,z], f } in Blender axes, or { yaw, tilt, fill, on: item number, up, round: a width to keep whichever way it is turned } framed by itself */
window.shoot = o => {
  const items = o.items ?? [{ what: entry.stateNames[0] + '/near' }], key = JSON.stringify(items), hour = o.time ?? 9.67, w = o.w ?? 1200, h = o.h ?? 750, moved = key !== was; U.time.value = 2; if (moved) { stand(items); was = key }
  const c = o.cam ?? {}, f = c.f ?? 50; size(w, h); camera.fov = 2 * Math.atan(18 / f / camera.aspect) * 180 / Math.PI
  if (c.p) { camera.position.copy(V3(...c.p)); camera.lookAt(V3(...c.a)) } else {
    const b = new THREE.Box3(); (c.on === undefined ? stood.children : [stood.children[c.on]]).forEach(g => b.expandByObject(g)); const m = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), _ = c.round && (z.x = z.z = c.round), y = (c.yaw ?? 12) * Math.PI / 180, t = (c.tilt ?? 14) * Math.PI / 180, th = Math.tan(camera.fov * Math.PI / 360), W = Math.abs(Math.cos(y)) * z.x + Math.abs(Math.sin(y)) * z.z, H = Math.cos(t) * z.y + Math.sin(t) * z.z
    const d = Math.max(W / 2 / (th * camera.aspect), H / 2 / th) / (c.fill ?? .55) + z.z * .3; m.y += (c.up ?? 0) * z.y; if (c.side) m.x += c.side * z.x; camera.position.set(m.x + Math.sin(y) * Math.cos(t) * d, m.y + Math.sin(t) * d, m.z + Math.cos(y) * Math.cos(t) * d); camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + .06); camera.lookAt(m); if (c.shift) camera.setViewOffset(w, h, 0, c.shift * h, w, h) }
  camera.updateProjectionMatrix()
  const sk = hour + (o.weather ?? 'hare'), turned = sk !== skyWas; skyWas = sk
  if (turned) { setSky(hour, COVER[o.weather ?? 'hare']); panoMat.uniforms.cover.value = S.cover; ev.value = S.ev; U.uSoft.value = S.soft; const oc = THREE.MathUtils.smoothstep(S.cover, .35, 1); skyMat.uniforms.ng.value = S.night; skyMat.uniforms.oc.value = oc; U.uHazeC.value.copy(S.horF).add(S.horS).multiplyScalar(.5); sun.color.setRGB(S.litE.x, S.litE.y, S.litE.z); sun.position.copy(mid).addScaledVector(S.litDir, 13); sun.updateMatrixWorld(); P.final.uniforms.sa.value = THREE.MathUtils.lerp(1.22, 1.06, oc); run(panoMat, pano) }
  if (moved || turned) {
    scene.environment ??= envDummy; useOpen(); if (moved) { open.changed(); while (!open.step(DIRS)); useOpen() }
    rtMain.setSize(64, 64); render(); sea.material.uniforms.sm.value = sun.shadow.map.depthTexture; dirty()
    const b = new THREE.Box3().setFromObject(stood), e = skyMat.uniforms.sc.value; stood.visible = false; skyMat.uniforms.sc.value = new THREE.Vector3(); sky.position.set(0, 0, 0); scene.environment = envDummy; const n = pm.fromScene(scene, 0, .05, 2500, { size: 128, position: new THREE.Vector3(0, THREE.MathUtils.clamp((b.min.y + b.max.y) / 2, .35, 1.5), b.max.z + .4) }); env?.dispose(); env = n; scene.environment = n.texture; stood.visible = true; skyMat.uniforms.sc.value = e; rtMain.setSize(w, h)
  }
  render(); P.blur.uniforms.t.value = rtA.texture; run(P.bright, rtA); P.blur.uniforms.s.value.set(1 / rtA.width, 0); run(P.blur, rtB); P.blur.uniforms.t.value = rtB.texture; P.blur.uniforms.s.value.set(0, 1 / rtA.height); run(P.blur, rtA); run(P.final, rtF); run(P.fxaa, null); camera.clearViewOffset()
  const pic = document.createElement('canvas'); pic.width = w; pic.height = h; pic.getContext('2d').drawImage(renderer.domElement, 0, 0); return pic
}
function dirty() { top(GM, GMB, true) }
/** pictures side by side, each with a line of words: rows of [canvas, words] */
window.sheet = (rows, width, q = .82) => {
  const gap = 6, bar = 24, hs = rows.map(r => { const n = r.reduce((a, [c]) => a + c.width / c.height, 0); return (width - gap * (r.length - 1)) / n }), C = document.createElement('canvas'); C.width = width; C.height = Math.round(hs.reduce((a, h) => a + h + bar + gap, 0) - gap); const x = C.getContext('2d'); x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, C.width, C.height); x.font = '14px "Noto Sans CJK JP","Hiragino Sans",sans-serif'; x.textBaseline = 'middle'; x.imageSmoothingQuality = 'high'; let y = 0
  rows.forEach((r, i) => { let l = 0; for (const [c, t] of r) { const w = c.width / c.height * hs[i]; x.drawImage(c, l, y, w, hs[i]); x.fillStyle = '#33312c'; x.fillText(t, l + 6, y + hs[i] + bar / 2, w - 8); l += w + gap } y += hs[i] + bar + gap }); return C.toDataURL('image/jpeg', q)
}
window.crop = (c, k) => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, c.width * (1 - k) / 2, c.height * (1 - k) / 2, c.width * k, c.height * k, 0, 0, o.width, o.height); return o }
Object.assign(window, { heightAt, scene, sun, hmap, spec, entry, level, set, K, box, ready: true })
