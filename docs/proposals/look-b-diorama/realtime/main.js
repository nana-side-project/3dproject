import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js'

const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? +Q.get(k) : d
const V3 = (x, y, z) => new THREE.Vector3(x, z, -y)            // Blender axes to three
// ---------- the .blend's light and cameras
const AZ = 212 * Math.PI / 180, EL = 48 * Math.PI / 180, SUN = V3(Math.cos(AZ) * Math.cos(EL), Math.sin(AZ) * Math.cos(EL), Math.sin(EL))
const VIEWS = { wide: [[.16, -4.95, 1.30], [.02, 0, .97], 40, 4.0 * .16], close: [[-.02, -2.55, 1.20], [.16, -.05, .74], 52, 5.6 * .35] }
const view = VIEWS[Q.get('view')] || VIEWS.wide, FOCUS = V3(.30, -.12, .8)
const SHW = 13, SHR = 24, SHN = num('sm', 4096)                // shadow map: metres across, depth range, texels
const U = { time: { value: 0 }, bounce: { value: num('bounce', 1) }, baked: { value: num('baked', 1) } }

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap   // raw depth; the soft filter below reads it
renderer.info.autoReset = false
document.body.appendChild(renderer.domElement)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 16 / 9, .1, 1500)
camera.position.copy(V3(...(Q.has('p') ? Q.get('p').split('_').map(Number) : view[0]))); const ctl = new OrbitControls(camera, renderer.domElement); ctl.target.copy(V3(...view[1])); ctl.enableDamping = true; ctl.maxPolarAngle = 1.62; ctl.minDistance = 1; ctl.maxDistance = 8; ctl.update()

// ---------- sun, with a shadow edge that widens with the distance to whatever casts it (sun disc 1.1 degrees)
const sun = new THREE.DirectionalLight(new THREE.Color().setRGB(1, .85, .65), num('sun', 6.15)); const mid = V3(-.9, .6, .6)
sun.position.copy(mid).addScaledVector(SUN, 12); sun.target.position.copy(mid); scene.add(sun, sun.target); sun.castShadow = true
sun.shadow.mapSize.set(SHN, SHN); Object.assign(sun.shadow.camera, { left: -SHW / 2, right: SHW / 2, top: SHW / 2, bottom: -SHW / 2, near: .1, far: SHR + .1 }); sun.shadow.bias = -.0025 / SHR; sun.shadow.normalBias = .007
const PCSS = /* glsl */`
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float getShadow(sampler2D sm, vec2 sz, float inten, float bias, float rad, vec4 sc){
  vec3 c=sc.xyz/sc.w; c.z+=bias; if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.) return 1.;
  const float W=${SHW.toFixed(1)}, D=${SHR.toFixed(1)}, T=.0096; float phi=ign(gl_FragCoord.xy)*6.2831853, sum=0., n=0.; float R=.034/W;
  for(int i=0;i<18;i++){ float a=float(i)*2.39996+phi; vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/18.)*R; float d=texture2D(sm,c.xy+o).r; if(d<c.z){ sum+=d; n+=1.; } }
  if(n<.5) return 1.;
  float r=max((c.z-sum/n)*D*T/W, 2./sz.x), s=0.;
  for(int i=0;i<32;i++){ float a=float(i)*2.39996+phi*1.7; vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/32.)*r; s+=step(c.z-r*W*.6/D,texture2D(sm,c.xy+o).r); }
  return mix(1.,s/32.,inten);
}`
{ const c = THREE.ShaderChunk.shadowmap_pars_fragment, i = c.lastIndexOf('float getShadow( sampler2D shadowMap')
  let d = 0, j = c.indexOf('{', i); do { if (c[j] === '{') d++; if (c[j] === '}') d--; j++ } while (d); THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, i) + PCSS + c.slice(j) }

// ---------- sky: one 8-bit square-root texture; the camera sees it brighter and bluer than it lights with, as in the .blend
const tl = new THREE.TextureLoader(), skyTex = await tl.loadAsync('./assets/sky.webp'); skyTex.wrapS = THREE.RepeatWrapping; skyTex.generateMipmaps = false; skyTex.minFilter = THREE.LinearFilter
const skyMul = { light: new THREE.Vector3(.84, 1, 1.08).multiplyScalar(.62), look: new THREE.Vector3(.52, .97, 1.32).multiplyScalar(1.45) }
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: skyTex }, m: { value: skyMul.light } },
  vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D t; uniform vec3 m; varying vec3 d; void main(){ vec3 n=normalize(d); vec2 uv=vec2(atan(n.z,n.x)*.15915494+.5, asin(clamp(n.y,-1.,1.))*.31830989+.5); vec3 c=textureLod(t,uv,0.).rgb; gl_FragColor=vec4(c*c*4.*m,1.); }' })
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; const pm = new THREE.PMREMGenerator(renderer)
const skyScene = new THREE.Scene(); skyScene.add(sky); const skyEnv = pm.fromScene(skyScene, 0, 1, 2000, { size: 512 }).texture; scene.add(sky)
scene.environment = skyEnv

// ---------- materials: three's physical material plus baked light, leaf translucency and sway
const SWAY = /* glsl */`{ float w=_sway.x, p=_sway.y*6.283; vec3 q=position; float g=sin(uTime*.9+q.x*1.1+q.z*.8)*.6+sin(uTime*.37+q.x*.5)*.4; float f=sin(uTime*(1.7+_sway.y*1.6)+p);
  transformed+=vec3(.55,.10,-.25)*(.010*g*(.35+w)+.007*f*w)+vec3(-.2,.75,.3)*.0075*w*sin(uTime*(2.1+_sway.y)+p*3.); }`
const iorOf = s => { const r = Math.sqrt(.04 * s); return (1 + r) / (1 - r) }                      // Blender's specular level is an IOR; reflection still goes to 1 at grazing angles
function build(m0, mesh) {
  const ex = m0.userData, g = mesh.geometry, a = g.attributes, E = mesh.userData.colorScale ? mesh.userData : (g.userData.colorScale ? g.userData : { colorScale: 1, bakeScale: 1.6 }), nm = m0.name
  if (nm === 'glow') return new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(1.7 * E.colorScale) })
  const m = new THREE.MeshPhysicalMaterial({ name: nm, map: m0.map, normalMap: m0.normalMap, roughness: m0.roughness, metalness: 0, vertexColors: !!a.color, side: ex.trans || nm === 'foam' || nm === 'face' ? THREE.DoubleSide : THREE.FrontSide, ior: iorOf(ex.spec ?? 1) })
  if (m0.normalMap) m.normalScale.copy(m0.normalScale)
  for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 8
  if (nm === 'face') { m.map = null; m.color.setRGB(.004, .007, .009); m.emissive.setScalar(2.6); m.emissiveMap = m0.emissiveMap; m.envMapIntensity = .55 }
  if (nm === 'warm') { m.emissive.set('#ff9a2e').multiplyScalar(2.2) }
  if (nm === 'solar') { m.clearcoat = 1; m.clearcoatRoughness = .06 }
  if (nm === 'dot') { m.roughnessMap = m0.roughnessMap; m.clearcoat = 1; m.clearcoatRoughness = .12 }
  if (nm === 'glass') { Object.assign(m, { transparent: true, opacity: .06, roughness: .05, ior: 1.3, specularIntensity: .45, depthWrite: false, vertexColors: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); m.color.set(0) }
  if (nm === 'water') { m.transparent = true; m.envMap = skyEnv; m.envMapIntensity = .8; m.color.setScalar(1.05); m.depthWrite = true }
  if (nm === 'sand') m.color.setScalar(.94)
  if (nm === 'foam') { m.transparent = true; m.depthWrite = false }
  const bk = !!a._sky, sw = !!a._sway, dot = !!a._pbr
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.time, uBounce: U.bounce, uBaked: U.baked, uCS: { value: E.colorScale }, uTr: { value: ex.trans || 0 } })
    s.vertexShader = s.vertexShader.replace('void main() {', `uniform float uTime; ${sw ? 'attribute vec4 _sway;' : ''} ${bk ? 'attribute vec4 _sky,_bounce; varying vec3 vSky,vBou;' : ''} ${dot ? 'attribute vec4 _pbr; varying vec4 vPbr;' : ''}
      void main() { ${bk ? 'vSky=_sky.rgb; vBou=_bounce.rgb;' : ''} ${dot ? 'vPbr=_pbr;' : ''}`)
    if (m.side === THREE.DoubleSide) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias', `vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)})*.010`))   // thin sheets: step towards the sun, whichever way they face
    if (sw) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY)
    let f = s.fragmentShader.replace('void main() {', `uniform float uTime,uBounce,uBaked,uCS,uTr; ${bk ? 'varying vec3 vSky,vBou;' : ''} ${dot ? 'varying vec4 vPbr;' : ''}\nvoid main() {`)
    f = f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uCS;')
    if (dot) {
      f = f.replace('#include <map_fragment>', 'diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,vPbr.w);')
      f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).g,vPbr.w)*vPbr.x*1.25; metalnessFactor=vPbr.y;')
      f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=vPbr.z;')
    }
    if (nm === 'water') f = f.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0', '(texture2D(normalMap,vNormalMapUv+uTime*vec2(.006,.010)).xyz+texture2D(normalMap,vNormalMapUv*.77+vec2(.37,.11)+uTime*vec2(-.007,.004)).xyz)*1.3-1.3+vec3(0.,0.,.2)'))
    // textures a little sharper than plain mip choice, nearer to Cycles
    if (m.normalMap && nm !== 'water') f = f.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', 'texture2D( normalMap, vNormalMapUv, -.8 )'))
    if (m.map && !dot) f = f.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replaceAll('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -.6 )'))
    if (bk) f = f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { // light from sky and surroundings, baked per vertex in Cycles; the normal map still turns it
        vec3 bl=(vSky*vSky+vBou*vBou*uBounce)*${E.bakeScale.toFixed(2)}; const vec3 LW=vec3(.2126,.7152,.0722);
        float e0=dot(getIBLIrradiance(nonPerturbedNormal),LW), e1=dot(iblIrradiance,LW), q=sqrt(clamp(e1/max(e0,1e-4),.3,2.));
        float oc=clamp(dot(bl,LW)*PI/max(e0,1e-4),0.,1.); iblIrradiance=mix(iblIrradiance,PI*bl*q,uBaked); radiance*=mix(1.,oc,uBaked);
        #ifdef USE_CLEARCOAT
        clearcoatRadiance*=mix(1.,smoothstep(0.,.6,oc),uBaked);
        #endif
      }`)
    // like Cycles, light the surface mirrors away is not also scattered; three only does this for indirect light
    f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.-(material.specularColor*material.dfg.x+material.specularF90*material.dfg.y)*(1.-metalnessFactor);')
    if (ex.trans) f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 tc=diffuseColor.rgb*vec3(1.9,1.75,.6); reflectedLight.directDiffuse=reflectedLight.directDiffuse*(1.-uTr)+tc*RECIPROCAL_PI*directLight.color*max(0.,-dot(geometryNormal,directLight.direction))*uTr;
        reflectedLight.indirectDiffuse*=1.-uTr+uTr*vec3(1.9,1.75,.6); reflectedLight.directSpecular*=1.-uTr; reflectedLight.indirectSpecular*=1.-uTr; }`)
    s.fragmentShader = f
  }
  m.customProgramCacheKey = () => [nm, bk, sw, dot].join()
  return m
}
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./assets/scene.glb')
const N = {}, meshes = []; gltf.scene.traverse(o => { N[o.name] ??= o; if (o.isMesh) meshes.push(o) })
for (const o of meshes) {
  const nm = o.material.name; o.material = build(o.material, o); N[o.name] = o
  o.castShadow = !['Sand', 'sand', 'water', 'Foam', 'DotGlass', 'DotFace', 'DotEyeL', 'DotEyeR', 'DotMouth'].includes(o.name); o.receiveShadow = !['glow', 'glass'].includes(nm)
  if (nm === 'sand') o.castShadow = false
  if (o.geometry.attributes._sway) { const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uTime; attribute vec4 _sway;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY) }; o.customDepthMaterial = d }
  if (o.isInstancedMesh) o.frustumCulled = false
  o.renderOrder = { water: 1, foam: 2, glass: 3 }[nm] || 0
}
scene.add(gltf.scene)

// ---------- post: depth of field, bloom, the .blend's own AgX transform as a 64-cube table, grade
const lut = new THREE.Data3DTexture(await (await fetch('./assets/agx64.bin')).arrayBuffer().then(b => { const s = new Uint8Array(b), d = new Uint8Array(64 ** 3 * 4); for (let i = 0; i < 64 ** 3; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255 } return d }), 64, 64, 64)
lut.minFilter = lut.magFilter = THREE.LinearFilter; lut.unpackAlignment = 1; lut.needsUpdate = true
const HF = { type: THREE.HalfFloatType, depthBuffer: false }, rtMain = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: num('msaa', 4), depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) }), rtDof = new THREE.WebGLRenderTarget(4, 4, HF), rtT = new THREE.WebGLRenderTarget(4, 4, HF), rtA = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), rtB = rtA.clone(), rtF = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })
const fsq = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), fcam = new THREE.Camera(); fsq.frustumCulled = false
const LUTF = 'uniform sampler3D lut; vec3 agx(vec3 c){ vec3 t=(log2(max(c,vec3(1e-6)))+10.)/15.; return texture(lut,clamp(t,0.,1.)*(63./64.)+.5/64.).rgb; }'
const pass = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v;\n' + f })
const P = {
  fxaa: new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: rtF.texture }, resolution: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FXAAShader.fragmentShader }),
  dof: pass({ t: { value: rtMain.texture }, d: { value: rtMain.depthTexture }, px: { value: new THREE.Vector2() }, k: { value: 0 }, zf: { value: 5 }, nf: { value: new THREE.Vector2(.1, 1500) } }, `
    uniform sampler2D t,d; uniform vec2 px,nf; uniform float k,zf;
    float Z(vec2 u){ float x=texture2D(d,u).r; return nf.x*nf.y/(nf.y-x*(nf.y-nf.x)); } float C(float z){ return min(abs(z-zf)/z*k,20.); }
    float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ float z0=Z(v), c0=C(z0); vec3 c=texture2D(t,v).rgb; float n=1., ph=ign(gl_FragCoord.xy)*6.2831853, R=max(k*1.05,c0);
      R=min(R,20.); for(int i=0;i<56;i++){ float a=float(i)*2.39996+ph, r=sqrt((float(i)+.5)/56.)*R; vec2 u=v+vec2(cos(a),sin(a))*r*px; float z=Z(u), s=C(z); if(z>z0) s=min(s,c0*1.6); float m=smoothstep(r-.75,r+.75,s); c+=mix(c/n,min(texture2D(t,u).rgb,vec3(12.)),m); n+=1.; }
      c/=n; float a=0.;
      if(c0>1.){ // an edge pixel already holds some of the sharp thing in front of it (from MSAA): work out how much and lay that share back over the blur
        float zm=z0; vec2 o=vec2(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float z=Z(v+vec2(x,y)*px); if(z<zm){ zm=z; o=vec2(x,y); } }
        if(zm<z0*.97&&C(zm)<c0*.6){ vec3 f=texture2D(t,v+o*px*1.5).rgb, m=texture2D(t,v).rgb, B=c/(1.+c), F=f/(1.+f), M=m/(1.+m); vec3 e=F-B; a=clamp(dot(M-B,e)/max(dot(e,e),1e-4),0.,1.); c=mix(c,f,a); } }
      gl_FragColor=vec4(c,a); }`),
  // the disc above is turned per pixel; a 3x3 average over equally blurred neighbours takes that grain out again
  tidy: pass({ t: { value: rtDof.texture }, d: { value: rtMain.depthTexture }, px: { value: new THREE.Vector2() }, k: { value: 0 }, zf: { value: 5 }, nf: { value: new THREE.Vector2(.1, 1500) } }, `
    uniform sampler2D t,d; uniform vec2 px,nf; uniform float k,zf; float C(vec2 u){ float x=texture2D(d,u).r, z=nf.x*nf.y/(nf.y-x*(nf.y-nf.x)); return min(abs(z-zf)/z*k,20.); }
    void main(){ float c0=C(v); vec4 q=texture2D(t,v); vec3 c=q.rgb; float n=1., g=smoothstep(.8,2.,c0)*step(q.a,.02); if(g>0.) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 u=v+vec2(x,y)*px; vec4 r=texture2D(t,u); float w=g*step(c0*.6,C(u))*step(r.a,.02); c+=min(r.rgb,vec3(8.))*w; n+=w; } gl_FragColor=vec4(c/n,1.); }`),
  bright: pass({ t: { value: rtT.texture }, lut: { value: lut } }, LUTF + 'uniform sampler2D t; void main(){ vec3 x=agx(texture2D(t,v).rgb); float l=dot(x,vec3(.2126,.7152,.0722)); gl_FragColor=vec4(x*clamp((l-.78)/.22,0.,1.),1.); }'),
  blur: pass({ t: { value: null }, s: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 s; void main(){ vec3 c=vec3(0.); float n=0.; for(int i=-7;i<=7;i++){ float x=float(i)*1.5/4.45, w=exp(-.5*x*x); c+=texture2D(t,v+s*float(i)*1.5).rgb*w; n+=w; } gl_FragColor=vec4(c/n,1.); }'),
  final: pass({ t: { value: rtT.texture }, b: { value: rtA.texture }, lut: { value: lut }, g: { value: num('grade', 1) } }, LUTF + `uniform sampler2D t,b; uniform float g; const vec3 L=vec3(.2126,.7152,.0722);
    void main(){ vec3 x=agx(texture2D(t,v).rgb), r=x; x=1.-(1.-x)*(1.-.16*texture2D(b,v).rgb); x+=.20*(x*x*(3.-2.*x)-x); float l=dot(x,L); x=l+(x-l)*1.09; x*=1.+(clamp(l,0.,1.)-.35)*vec3(.05,.012,-.055);
      vec2 q=vec2(v.x-.53,(1.-v.y-.55)*.8); x*=1.-.38*pow(clamp(length(q)-.28,0.,1.),1.5); x=mix(r,x,g); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); gl_FragColor=vec4(x+(n-.5)/255.,1.); }`)
}
function run(m, rt) { fsq.material = m; renderer.setRenderTarget(rt); renderer.render(fsq, fcam) }
function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(pr); renderer.setSize(w, h); const W = Math.round(w * pr), H = Math.round(h * pr)
  for (const r of [rtMain, rtDof, rtT, rtF]) r.setSize(W, H); for (const r of [rtA, rtB]) r.setSize(W >> 2, H >> 2)
  camera.aspect = W / H; camera.fov = 2 * Math.atan(18 / view[2] / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix()
  P.dof.uniforms.px.value.set(1 / W, 1 / H); P.tidy.uniforms.px = P.dof.uniforms.px; P.tidy.uniforms.k = P.dof.uniforms.k; P.tidy.uniforms.zf = P.dof.uniforms.zf; P.fxaa.uniforms.resolution.value.set(1 / W, 1 / H); P.dof.uniforms.k.userW = W
}
addEventListener('resize', resize); resize()
const fwd = new THREE.Vector3(), head = N.DotHeadPivot, headQ = head.quaternion.clone(), eyes = [N.DotEyeL, N.DotEyeR], eyeS = eyes.map(e => e.scale.x), qe = new THREE.Quaternion(), eu = new THREE.Euler()
const stats = window.__stats = {}
function frame(t) {
  U.time.value = t; const info = renderer.info, I = info.render
  // idle: blink every few seconds, the head drifts by about a degree
  const c = t % 4.7, bl = Math.min(1, Math.abs(c - 4.5) / .075); eyes.forEach((e, i) => e.scale.x = eyeS[i] * Math.max(.06, bl)); eu.set(.012 * Math.sin(t * .7), .022 * Math.sin(t * .43), .012 * Math.sin(t * .6)); head.quaternion.copy(headQ).multiply(qe.setFromEuler(eu))
  camera.getWorldDirection(fwd); const zf = Math.max(.5, fwd.dot(FOCUS.clone().sub(camera.position))), D = view[2] / view[3]   // aperture in mm
  P.dof.uniforms.zf.value = zf; P.dof.uniforms.k.value = num('dof', 1) * view[2] * D / (zf * 1000 - view[2]) / 36 * P.dof.uniforms.k.userW / 2
  info.reset(); sky.position.copy(camera.position); renderer.setRenderTarget(rtMain); renderer.render(scene, camera); stats.sceneCalls = I.calls; stats.sceneTris = I.triangles
  run(P.dof, rtDof); run(P.tidy, rtT); run(P.bright, rtA); P.blur.uniforms.t.value = rtA.texture; P.blur.uniforms.s.value.set(1 / rtA.width, 0); run(P.blur, rtB); P.blur.uniforms.t.value = rtB.texture; P.blur.uniforms.s.value.set(0, 1 / rtA.height); run(P.blur, rtA); run(P.final, rtF); run(P.fxaa, null)
  Object.assign(stats, { calls: I.calls, tris: I.triangles, geometries: info.memory.geometries, textures: info.memory.textures })
}
// one reflection probe where Dot stands, so shells, glass and steel mirror this beach and not an empty sky
{ const p = V3(.38, .05, .85).addScaledVector(V3(-.55, -.75, 0), .25), dots = meshes.filter(o => o.name.startsWith('Dot')); dots.forEach(o => o.layers.set(1)); for (const o of dots) o.visible = false; sky.position.set(0, 0, 0)
  const e = pm.fromScene(scene, 0, .05, 2500, { size: 512, position: p }).texture; dots.forEach(o => { o.visible = true; o.layers.set(0) }); if (Q.get('probe') !== '0') { scene.environment = e; N.DotFace.material.envMap = e } skyMat.uniforms.m.value = skyMul.look }
document.getElementById('e').remove()
if (Q.has('t')) { window.__draw = frame; frame(num('t', 0)); await new Promise(r => setTimeout(r, 50)); frame(num('t', 0)); renderer.getContext().finish(); window.__done = true }
else { const t0 = performance.now(); renderer.setAnimationLoop(() => { ctl.update(); frame((performance.now() - t0) / 1000) }) }
Object.assign(window, { scene, camera, renderer, frame, N, U })
