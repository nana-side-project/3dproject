// The look of every material of the kit: the sample's own shader. This is the reference for the island's: whoever puts the models on the island
// takes this file with light.js and open.js. build(material from the .glb, mesh) -> the material to draw with.
// Read from the .glb: name, rough, spec, trans, tri (size of a three-sided picture) and the attributes _AO _NB _SWAY _PBR (see RULES.md).
import * as THREE from 'three'
import { U, FRAG_HEAD, AMBIENT } from './light.js'
import { GRID } from './open.js'
import { LEAF_EDGE } from '../../../src/render/leaf-edge.ts'
export const SWAY = /* glsl */`{ float w=_sway.x, p=_sway.y*6.283; vec3 q=position; float g=sin(uTime*.9+q.x*1.1+q.z*.8)*.6+sin(uTime*.37+q.x*.5)*.4; float f=sin(uTime*(1.7+_sway.y*1.6)+p);
  transformed+=vec3(.55,.10,-.25)*(.010*g*(.35+w)+.007*f*w)+vec3(-.2,.75,.3)*.0075*w*sin(uTime*(2.1+_sway.y)+p*3.)+vec3(.55,-.05,-.25)*.045*g*_sway.z; }`
const iorOf = s => { const r = Math.sqrt(.04 * s); return (1 + r) / (1 - r) }
const HEADT = FRAG_HEAD.replaceAll('HEADI', 0)   // (the walking robot's own soft shade and lamp, light.js: far away on this stage)
export function build(m0, mesh) {
  const ex = m0.userData, a = mesh.geometry.attributes, cs = mesh.userData.colorScale || mesh.geometry.userData.colorScale || 1, nm = m0.name, tri = ex.tri
  if (nm === 'glow') { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.userData.k = 1.7 * cs; return m }
  if (nm === 'far') return new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: 'attribute vec3 color; varying vec3 c,w; void main(){ c=color; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `${HEADT.replace('varying vec3 vWP;', 'varying vec3 c,w;').replace(/float dotOcc[\s\S]*$/, '')} void main(){ float r=fract(sin(dot(floor(w.xy*vec2(.9,1.6)),vec2(12.9,78.2)))*43758.5); vec3 n=normalize(vec3(sin(w.x*.35)*.5,.55,.9)); vec3 E=skyE(n)*.8+uLitE*max(dot(n,uLitDir)*.8+.2,.05); gl_FragColor=vec4(mix(c*c*vec3(.75,.95,.62)*(.9+.2*r)*E*.3183*1.25,uHazeC,.38),1.); }` })
  const m = new THREE.MeshPhysicalMaterial({ name: nm, map: m0.map, normalMap: m0.normalMap, roughness: m0.roughness, metalness: 0, vertexColors: !!a.color, side: m0.side === THREE.DoubleSide || nm === 'face' ? THREE.DoubleSide : THREE.FrontSide, ior: iorOf(ex.spec ?? 1) })
  if (m0.normalMap) m.normalScale.copy(m0.normalScale)
  for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 8
  if (nm === 'face') { m.map = null; m.color.setRGB(.004, .007, .009); m.emissive.setScalar(2.6); m.emissiveMap = m0.emissiveMap; m.envMapIntensity = .55 }
  if (nm === 'warm') { m.emissive.set('#ff9a2e'); m.userData.k = 2.2 }
  if (nm === 'solar') { m.clearcoat = 1; m.clearcoatRoughness = .06 }
  if (nm === 'dot') { m.roughnessMap = m0.roughnessMap; m.clearcoat = 1; m.clearcoatRoughness = .12 }
  if (nm === 'glass') { Object.assign(m, { transparent: true, opacity: .06, roughness: .05, ior: 1.3, specularIntensity: .45, depthWrite: false, vertexColors: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); m.color.set(0) }
  const lit = !!a._ao, nb = !!a._nb, sw = !!a._sway, dot = !!a._pbr, leaf = !!ex.trans, edge = leaf && sw && !!a.uv && a.uv.array.some((v, i) => i % 2 && v < -.005 && v > -10), mode = nm === 'sand' ? 3 : !lit ? -1 : !nb ? 2 : leaf ? 1 : 0
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uTime: U.time, uCS: { value: cs }, uTr: { value: ex.trans || 0 }, uSelf: { value: -1 } })
    s.vertexShader = s.vertexShader.replace('void main() {', `uniform float uTime; varying vec3 vWP; ${tri ? 'varying vec3 vLP,vLN;' : ''} ${sw ? 'attribute vec4 _sway;' : ''} ${lit ? 'attribute vec4 _ao; varying vec4 vAO;' : ''} ${nb ? 'attribute vec4 _nb; varying vec4 vNB;' : ''} ${dot ? 'attribute vec4 _pbr; varying vec4 vPbr;' : ''} ${mode >= 0 && mode < 3 ? 'uniform highp sampler3D uProbe; uniform vec3 uPlo,uPsz; varying vec4 vProbe;' : ''} uniform vec3 uLitDir;
      void main() { ${dot ? 'vPbr=_pbr;' : ''} ${tri ? 'vLP=position; vLN=normal;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp=vec4(transformed,1.); mat3 tm=mat3(modelMatrix);
        #ifdef USE_INSTANCING
        wp=instanceMatrix*wp; tm=tm*mat3(instanceMatrix);
        #endif
        vWP=(modelMatrix*wp).xyz; ${mode === 0 ? 'vAO=vec4(normalize(tm*(_ao.xyz*2.-1.)),_ao.w); vNB=_nb;' : mode === 1 ? 'vAO=vec4(tm*(_ao.xyz-.5)/length(tm[1]),_ao.w); vNB=_nb;' : mode === 2 ? 'vAO=_ao;' : ''} ${mode >= 0 && mode < 3 ? `
        vec3 pq=(vWP${mode === 0 ? '+normalize(tm*objectNormal)*.30' : mode === 1 ? '+vec3(0.,.15,0.)' : ''}-uPlo)/uPsz, pe=smoothstep(vec3(.5),vec3(.47),abs(pq-.5)); vProbe=texture(uProbe,clamp(pq,0.,1.)*vec3(${GRID.map(d => ((d - 1) / d).toFixed(5))})+vec3(${GRID.map(d => (.5 / d).toFixed(5))})); vProbe.xyz-=.5; vProbe=mix(vec4(0.,.5,0.,.5),vProbe,pe.x*pe.z*smoothstep(1.,.95,pq.y));` : ''} }`)
    if (m.side === THREE.DoubleSide) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias', 'uLitDir*.012'))
    if (sw) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY)
    let f = s.fragmentShader.replace('void main() {', `${tri ? 'varying vec3 vLP,vLN; uniform mat3 normalMatrix;' : ''} uniform float uTime,uCS,uTr; uniform int uSelf; ${lit ? 'varying vec4 vAO;' : ''} ${nb ? 'varying vec4 vNB;' : ''} ${mode >= 0 && mode < 3 ? 'varying vec4 vProbe;' : ''} ${dot ? 'varying vec4 vPbr;' : ''}\n${HEADT}\n${edge ? LEAF_EDGE : ''}\nvoid main() {${edge ? '{ vec3 lf=leafAt(vMapUv); if(leafCover(lf.z,fwidth(lf.z))<.5) discard; }' : ''}`)
    f = f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uCS;' + (nm === 'bark' ? `
      { float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.24,1.0,.74),.42)*vec3(.97,.92,.84)*(.42+.95*smoothstep(.02,.42,l)); }` : nm === 'calo' ? 'diffuseColor.rgb*=vec3(1.18,1.22,1.05);' : nm === 'sand' ? `
      float wet=1.-smoothstep(-.29,-.20,vWP.y+.02*sin(vWP.x*2.1)); diffuseColor.rgb*=mix(1.,.80,wet);` : ''))
    if (nm === 'sand') f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.30,wet*.8);')
    if (dot) {
      f = f.replace('#include <map_fragment>', 'diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,vPbr.w);')
      f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=mix(1.,texture2D(roughnessMap,vRoughnessMapUv).g,vPbr.w)*vPbr.x*1.25; metalnessFactor=vPbr.y;')
      f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=vPbr.z;')
    }
    if (m.normalMap && !tri) f = f.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', 'texture2D( normalMap, vNormalMapUv, -.7 )'))
    if (tri) { // three projections in the thing's own space, blended: a box projection leaves hard zigzag seams on a round stone
      f = f.replace('#include <map_fragment>', `vec3 rq=vLP*${tri.toFixed(3)}, rw; { rw=pow(abs(normalize(vLN)),vec3(4.)); rw/=rw.x+rw.y+rw.z; }
        diffuseColor*=texture2D(map,rq.zy,-.6)*rw.x+texture2D(map,rq.xz,-.6)*rw.y+texture2D(map,rq.xy,-.6)*rw.z;`)
      f = f.replace('#include <normal_fragment_maps>', `{ vec2 a=texture2D(normalMap,rq.zy,-.7).xy*2.-1., b=texture2D(normalMap,rq.xz,-.7).xy*2.-1., c=texture2D(normalMap,rq.xy,-.7).xy*2.-1.; vec3 dn=vec3(0.,a.y,a.x)*rw.x+vec3(b.x,0.,b.y)*rw.y+vec3(c.x,c.y,0.)*rw.z; normal=normalize(normal+normalMatrix*dn*normalScale.x); }`)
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
  m.customProgramCacheKey = () => [nm === 'sand' || nm === 'bark' || nm === 'calo' ? nm : '', tri || 0, mode, sw, dot, leaf, edge].join()
  return m
}
export function dress(o) {
  const nm = o.material.name; o.material = build(o.material, o); o.castShadow = !['sand', 'glass', 'glow', 'far', 'warm'].includes(nm); o.receiveShadow = !['glow', 'glass', 'far'].includes(nm); o.material.shadowSide = THREE.DoubleSide; if (nm === 'glass') o.renderOrder = 3
  if (o.geometry.attributes._sway) { const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uTime; attribute vec4 _sway;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY) }; o.customDepthMaterial = d }
  return o
}
