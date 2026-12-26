// One lighting model for everything on land. Nothing here is baked for a sun position.
import * as THREE from 'three'
import { SH_GLSL } from './sky.js'
export const NE = /old.*new|new.*old/.test(new URLSearchParams(location.search).get('who') || '') ? 24 : 12
export const U = {
  time: { value: 0 }, uSH: { value: null }, uLitDir: { value: new THREE.Vector3() }, uLitE: { value: new THREE.Vector3() }, uGM: { value: null }, uGMx: { value: new THREE.Vector4() }, uOpen: { value: null }, uOpenC: { value: null }, uProbe: { value: null }, uPlo: { value: new THREE.Vector3() }, uPsz: { value: new THREE.Vector3() },
  uEl: { value: Array.from({ length: NE }, () => new THREE.Matrix4()) }, uDot: { value: new THREE.Vector3() }, uDotE: { value: new THREE.Vector3() }, uTip: { value: new THREE.Vector3() }, uTipE: { value: new THREE.Vector3() }, uSoft: { value: .0096 }, uHazeC: { value: new THREE.Vector3() }, uWind: { value: 1 },
  uFace: { value: new THREE.Vector3() }, uFaceD: { value: new THREE.Vector3() }, uFaceE: { value: new THREE.Vector3() }, uAOon: { value: 1 }, uBon: { value: 1 }
}
export const SHW = 13, SHR = 26
// ---- soft shadow: the edge widens with the distance to whatever casts it and with how veiled the sun is
export const SHADOW = (A, B) => /* glsl */`
uniform float uSoft;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float getShadow(sampler2D sm, vec2 sz, float inten, float bias, float rad, vec4 sc){
  vec3 c=sc.xyz/sc.w; c.z+=bias; if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.) return 1.;
  float phi=ign(gl_FragCoord.xy)*6.2831853, s=0.;
  if(rad>5.){ for(int i=0;i<12;i++){ float a=float(i)*2.39996+phi; s+=step(c.z,texture2D(sm,c.xy+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/12.)*.034).r); } return s/12.; }   // Dot's own lamp
  const float W=${SHW.toFixed(1)}, D=${SHR.toFixed(1)}; float T=uSoft, sum=0., n=0.; float R=min(.034+(T-.0096)*1.6,.12)/W;
  for(int i=0;i<${A};i++){ float a=float(i)*2.39996+phi; vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/${A}.)*R; float d=texture2D(sm,c.xy+o).r; if(d<c.z){ sum+=d; n+=1.; } }
  if(n<.5) return 1.;
  float r=clamp((c.z-sum/n)*D*T/W, 1.6/sz.x, .16/W);
  for(int i=0;i<${B};i++){ float a=float(i)*2.39996+phi*1.7; vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/${B}.)*r; s+=step(c.z-r*W*.7/D,texture2D(sm,c.xy+o).r); }
  return mix(1.,s/${B}.,inten);
}`
export const FRAG_HEAD = /* glsl */`${SH_GLSL}
uniform vec3 uLitDir,uLitE,uDot,uDotE,uTip,uTipE,uHazeC,uFace,uFaceD,uFaceE; uniform sampler2D uGM,uOpen,uOpenC; uniform vec4 uGMx; uniform mat4 uEl[${NE}]; uniform float uAOon,uBon;
varying vec3 vWP;
// how much of the light round normal n is kept out by Dot: his limbs as ellipsoids, placed fresh every frame
float dotOcc(vec3 p, vec3 n, int self){
  vec3 q=p-uDot; if(dot(q,q)>2.2) return 1.; float o=1.;
  for(int i=0;i<${NE};i++){ if(i==self) continue; mat4 m=uEl[i]; vec3 a=(m*vec4(p,1.)).xyz; float d2=dot(a,a); if(d2>30.) continue; vec3 b=normalize((m*vec4(n,0.)).xyz); float d=sqrt(d2), nl=-dot(b,a)/max(d,1e-3), k=clamp((nl+.22)/1.22,0.,1.)/max(d2,1.); if(self>=0) k*=.75*smoothstep(.55,1.05,d); else k=min(k*1.7,1.); o*=1.-.94*k; }
  return o; }
// warm bulb on the antenna; the head stands in its light
vec3 tipLight(vec3 p, vec3 n, bool isTip){ vec3 l=uTip-p; float d2=dot(l,l); if(d2>9.) return vec3(0.); vec3 a=(uEl[HEADI]*vec4(p,1.)).xyz, b=(uEl[HEADI]*vec4(uTip,1.)).xyz-a; float t=clamp(-dot(a,b)/dot(b,b),0.,1.); float m=length(a+b*t); return uTipE*max(dot(n,l)/sqrt(d2),0.)/(d2+.004)*smoothstep(.86,1.12,m); }
// light handed up by the ground nearby: a small picture of the lit ground seen from above, redrawn as sun and shadows move
// a: how much of that ground stands in the sun
vec4 groundE(vec3 p, vec3 n){ vec2 u=(p.xz+n.xz*.45-uGMx.xy)*uGMx.zw; return vec4(vec3(PI),1.)*mix(textureLod(uGM,u,2.6),textureLod(uGM,u,4.4),.35); }`
// ---- replaces three's ambient. mode 0: standing things, 1: thin leaves, 2: Dot, 3: the ground.
// 0 and 1 carry what they do to themselves; vProbe is what everything standing there now does to the place (open.js). The darker of the two counts, so nothing is counted twice.
export const AMBIENT = (mode, self) => /* glsl */`
{ vec3 Nw=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz), Ng=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz); vec3 bn; float V,g; vec3 nb;
${mode === 0 ? `  bn=normalize(vAO.xyz); V=vAO.w; g=vNB.x; nb=vNB.yzw*vNB.yzw; float tilt=.5*dot(Nw-Ng,bn); V*=clamp(1.+tilt*1.6,.4,1.6); float d=max(0.,V-clamp(vProbe.w+dot(vProbe.xyz,Nw),0.,1.)); V-=d; nb+=d*vec3(.07,.10,.045); bn=normalize(bn+(Nw-Ng)*.8+vProbe.xyz*3.*d);`
    : mode === 1 ? `  vec3 b=vAO.xyz; V=clamp(vAO.w+dot(b,Nw),0.,1.); bn=normalize(b*2.5+Nw*.5+vec3(0.,.15,0.)); g=vNB.x*max(0.,.5-.5*Nw.y); nb=vNB.yzw*vNB.yzw; float d=max(0.,V-.08-clamp(vProbe.w+dot(vProbe.xyz,normalize(Nw+vec3(0.,1.,0.))),0.,1.)); V-=d; nb+=d*vec3(.05,.09,.03);`
      : mode === 3 ? `  vec2 ou=(vWP.xz-uGMx.xy)*uGMx.zw, oe=smoothstep(vec2(.5),vec2(.46),abs(ou-.5)); float ow=oe.x*oe.y; vec4 oa=mix(vec4(0.,1.,0.,1.),textureLod(uOpen,ou,0.),ow); V=oa.w; g=0.; nb=textureLod(uOpenC,ou,0.).rgb*ow; bn=normalize(oa.xyz+vec3(0.,.05,0.)); float tilt=.5*dot(Nw-Ng,bn); V*=clamp(1.+tilt*1.6,.4,1.6); bn=normalize(bn+(Nw-Ng)*.8);`
      : `  V=clamp(vProbe.w+dot(vProbe.xyz,Nw),0.,1.); g=max(0.,.5-.5*Nw.y)*.9; nb=vec3(.12,.12,.07)*max(0.,1.-V-g); V*=vAO.w*.90; g*=vAO.w*.80; nb*=vAO.w; bn=normalize(vProbe.xyz*1.4+Nw);`}
  V=mix(1.,V,uAOon); if(uAOon<.5){ bn=Nw; V=.5+.5*Nw.y; g=.5-.5*Nw.y; nb=vec3(0.); }
  float O=dotOcc(vWP,Nw,${self}); vec3 up=skyE(vec3(0.,1.,0.)), gE; vec4 gm=groundE(vWP,Nw); gE=gm.rgb*uBon; float lit=mix(gm.a,1.,smoothstep(.35,.85,V));
  // neighbours: they stand in the same light, sunny or shaded as the place itself is (lit); their sunny side shows to whatever looks away from the sun
  vec3 nE=up*.42+uLitE*uBon*lit*(.10+.20*(.5-.5*dot(Nw,uLitDir)));
  vec3 E=V*skyE(bn)+g*gE+nb*nE; E=E*O+(1.-O)*.26*(.5*gE+.25*up)*clamp(V+g+.2,0.,1.);
  iblIrradiance=E+tipLight(vWP,Nw,false);
  float so=clamp((V+g+dot(nb,vec3(.5)))*mix(O,1.,.15),0.,1.); radiance*=so;
  #ifdef USE_CLEARCOAT
  clearcoatRadiance*=smoothstep(0.,.75,so);
  #endif
}`
