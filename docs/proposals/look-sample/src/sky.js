// The sky as a formula: sun and moon position, light colours, the sky's own colour, and nine numbers (SH) that stand for its soft light.
import * as THREE from 'three'
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, sat = x => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x) }
const LAT = 24.36 * D
// hour angle -> direction. The scene is turned so that the sun of 9:40 stands where the first sample had it.
function heaven(H) {
  const se = Math.cos(LAT) * Math.cos(H), el = Math.asin(se), south = Math.atan2(Math.sin(H), Math.sin(LAT) * Math.cos(H)), az = (332 - (180 + south / D)) * D
  return V(Math.cos(az) * Math.cos(el), se, -Math.sin(az) * Math.cos(el))
}
//        el   zenith              horizon, sun side   horizon, far side   glow   exposure
const K = [[-18, [.0030, .0056, .015], [.0065, .011, .022], [.0055, .010, .020], 0, 6.2],
  [-9, [.009, .017, .048], [.075, .050, .072], [.020, .027, .056], .1, 5.6],
  [-3, [.040, .068, .17], [.66, .25, .13], [.14, .13, .20], .7, 2.3],
  [3, [.085, .135, .30], [.78, .24, .055], [.24, .20, .27], 2.4, 1.36],
  [11, [.080, .165, .42], [.60, .30, .11], [.27, .28, .37], 2.1, 1.16],
  [25, [.085, .26, .68], [.66, .82, .92], [.46, .72, .95], .5, .84],
  [50, [.066, .26, .74], [.42, .73, 1.02], [.39, .70, 1.02], .3, .79]]
export const S = { sunDir: V(0, 1, 0), sunE: V(0, 0, 0), litDir: V(0, 1, 0), litE: V(0, 0, 0), zen: V(0, 0, 0), horS: V(0, 0, 0), horF: V(0, 0, 0), glow: V(0, 0, 0), cloudLit: V(0, 0, 0), cloudDark: V(0, 0, 0), cover: 0, ev: 1, moonDir: V(0, 1, 0), night: 0, soft: .0096, sh: Array.from({ length: 9 }, () => V(0, 0, 0)) }
export function setSky(hour, cover) {
  const H = (hour - 12) * 15 * D; S.sunDir.copy(heaven(H)); S.moonDir.copy(heaven(H - 97 * D)); const el = Math.asin(S.sunDir.y) / D
  let i = 0; while (i < K.length - 2 && el > K[i + 1][0]) i++; const t = sat((el - K[i][0]) / (K[i + 1][0] - K[i][0])), m = j => { const a = K[i][j], b = K[i + 1][j]; return a.length ? V(...a.map((x, k) => Math.exp(lerp(Math.log(x), Math.log(b[k]), t)))) : lerp(a, b, t) }
  S.zen.copy(m(1)); S.horS.copy(m(2)); S.horF.copy(m(3)); S.ev = m(5); S.cover = cover; S.night = 1 - ss(-9, -2, el)
  // sun through the air: what is left after a longer path is redder
  const air = 1 / (Math.max(0, S.sunDir.y) + .15 * Math.pow(Math.max(.5, el + 3.885), -1.253)), up = ss(-1.2, 3, el)
  S.sunE.set(8.6 * Math.exp(-.060 * air), 8.0 * Math.exp(-.145 * air), 7.7 * Math.exp(-.285 * air)).multiplyScalar(up)
  const g = m(4), oc = ss(.35, 1, cover)
  S.glow.copy(S.sunE).multiplyScalar(.10 * g + .02).add(V(.9, .42, .14).multiplyScalar(.35 * g * ss(-8, -1, el) * (1 - ss(4, 22, el)))).multiplyScalar(1 - oc)
  // cloud light
  const day = V(.30, .36, .43).lerp(V(.96, 1.0, 1.04), ss(2, 40, el)).multiplyScalar(ss(-7, 6, el)), skyE = S.zen.clone().add(S.horF).multiplyScalar(.5)
  S.cloudLit.copy(S.sunE).multiplyScalar(.17).add(skyE); S.cloudDark.copy(skyE).multiplyScalar(.72).addScaledVector(S.sunE, .045)
  const grey = day.clone().multiplyScalar(.74).multiply(V(.95, 1, 1.05)).add(V(.010, .014, .022).multiplyScalar(1 - ss(-9, 4, el)))
  S.zen.lerp(grey.clone().multiplyScalar(1.12), oc); S.horS.lerp(grey.clone().multiplyScalar(.80), oc); S.horF.lerp(grey.clone().multiplyScalar(.76), oc); S.cloudLit.lerp(grey.clone().multiplyScalar(1.22), oc); S.cloudDark.lerp(grey.clone().multiplyScalar(.60), oc)
  S.sunE.multiplyScalar(lerp(1, .035, ss(.25, 1, cover))); S.soft = lerp(.0096, .07, ss(.3, 1, cover)); S.ev *= lerp(1, 1.36, oc)
  // no moon up: the eye opens further, starlight and air glow carry the shapes
  const ml = (1 - ss(-24, -11, el)) * (1 - ss(.0, .16, S.moonDir.y)); for (const v of [S.zen, S.horS, S.horF, S.cloudLit, S.cloudDark]) v.multiplyScalar(1 + .75 * ml); S.ev *= 1 + .45 * ml
  // one light at a time casts the shadow: the sun, and after dusk the moon
  if (el > -2.5) { S.litDir.copy(S.sunDir); S.litE.copy(S.sunE) } else { S.litDir.copy(S.moonDir); S.litE.set(.150, .205, .30).multiplyScalar(ss(4, 10, -el)).multiplyScalar(ss(0, .12, S.moonDir.y) * lerp(1, .08, oc)) }
  if (S.litDir.y < .035) { S.litDir.y = .035; S.litDir.normalize() }
  project()
}
// the smooth sky without cloud shapes; clouds enter as their average. GLSL twin below.
function rad(x, y, z, o) {
  const h = Math.abs(y), hl = Math.hypot(S.sunDir.x, S.sunDir.z) || 1, r = Math.hypot(x, z) || 1, a = Math.pow(.5 + .5 * (x * S.sunDir.x + z * S.sunDir.z) / (hl * r), 2), f = Math.exp(-h * 4.2), mu = Math.max(0, x * S.sunDir.x + h * S.sunDir.y + z * S.sunDir.z), g = .22 * Math.pow(mu, 6) + .5 * Math.pow(mu, 40), c = .26 + .5 * ss(.2, .6, S.cover) * (1 - ss(.6, 1, S.cover))
  for (const k of ['x', 'y', 'z']) { let v = lerp(S.zen[k], lerp(S.horF[k], S.horS[k], a), f) + S.glow[k] * g; v = lerp(v, lerp(S.cloudDark[k], S.cloudLit[k], .6), c * Math.min(1, h * 5)); o[k] = v }
}
const dirs = Array.from({ length: 400 }, (_, i) => { const y = 1 - 2 * (i + .5) / 400, r = Math.sqrt(1 - y * y), a = i * 2.39996323; return [r * Math.cos(a), y, r * Math.sin(a)] }), tmp = V(0, 0, 0)
function project() { // mirrored below the horizon, so a share of open sky can scale it; result is irradiance, ready to use
  S.sh.forEach(v => v.set(0, 0, 0)); const w = 4 * Math.PI / 400, A = [Math.PI, 2.094395, .785398]
  for (const [x, y, z] of dirs) { rad(x, y, z, tmp); const b = [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; for (let k = 0; k < 9; k++) S.sh[k].addScaledVector(tmp, b[k] * w) }
  // shade on a clear day is kept a little deeper and warmer than the plain sum, as a painter would
  const cl = (1 - ss(.35, 1, S.cover)) * ss(.05, .3, S.sunDir.y), w3 = V(1 - .10 * cl, 1 - .16 * cl, 1 - .24 * cl); S.sh.forEach(v => v.multiply(w3))
  S.sh.forEach((v, k) => v.multiplyScalar(A[k ? k < 4 ? 1 : 2 : 0]))
}
export const SH_GLSL = /* glsl */`uniform vec3 uSH[9];
vec3 skyE(vec3 n){ return max(vec3(0.),uSH[0]*.282095+uSH[1]*(.488603*n.y)+uSH[2]*(.488603*n.z)+uSH[3]*(.488603*n.x)+uSH[4]*(1.092548*n.x*n.y)+uSH[5]*(1.092548*n.y*n.z)+uSH[6]*(.315392*(3.*n.z*n.z-1.))+uSH[7]*(1.092548*n.x*n.z)+uSH[8]*(.546274*(n.x*n.x-n.y*n.y))); }`
// the sky picture: drawn into one panorama only when time or weather changes; dome, water and mirrors read it
// only the sky's half is kept, with most rows near the horizon where the eye is
export const PUV = 'vec2 puv(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5,sqrt(asin(clamp(d.y,0.,1.))*.63661977)); }'
export const PANO = /* glsl */`varying vec2 v; uniform vec3 sunDir,zen,horS,horF,glow,cloudLit,cloudDark; uniform float cover,seed;
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ns(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p,int o){ float a=.5,s=0.,n=0.; for(int i=0;i<o;i++){ s+=a*ns(p); n+=a; a*=.52; p=p*2.03+vec3(1.7,9.2,3.1); } return s/n; }
// heaped clouds standing along the horizon: a flat foot, a billowing top
float heap(vec2 c,float h){ float top=.035+.42*pow(smoothstep(.36,.80,fbm(vec3(c*1.9,seed),4)),1.25); vec3 q=vec3(c*7.,h*8.+seed); float b=fbm(q,6), r=1.-abs(2.*ns(q*2.1)-1.); float fz=fbm(q*5.,4)-.5; return smoothstep(-.004,.026,(top-h)+(b-.52)*.30*smoothstep(0.,.09,h)+(r-.5)*.045+fz*.040)*smoothstep(.004,.022,h+(b-.5)*.03); }
void main(){ float az=(v.x-.5)*6.2831853, e=v.y*v.y*1.5707963, h=sin(e); vec2 c=vec2(cos(az),sin(az)); vec3 d=vec3(c.x*cos(e),h,c.y*cos(e));
  float a=pow(.5+.5*dot(c,normalize(sunDir.xz)),2.), mu=max(dot(d,sunDir),0.); vec3 o=mix(zen,mix(horF,horS,a),exp(-h*4.2)); float oc=smoothstep(.35,1.,cover);
  o+=glow*(.22*pow(mu,6.)+.5*pow(mu,40.)+3.*pow(mu,700.));
  // thin high cloud, drawn out by the wind
  vec2 p=d.xz/(h+.16); float th=fbm(vec3(p*vec2(.9,2.1)+seed,1.),5), t2=smoothstep(.50,.86,th+.10*smoothstep(.1,.6,cover))*smoothstep(.02,.2,h); o=mix(o,cloudLit*.92,t2*.55*(1.-oc));
  if(oc<1.){ float k=heap(c,h); vec2 sd=normalize(sunDir.xz); float s=sign(c.x*sd.y-c.y*sd.x), b0=fbm(vec3(c*7.,h*8.+seed),6), b1=fbm(vec3((c+vec2(-c.y,c.x)*s*.028)*7.,(h+.022)*8.+seed),5);
    b0+=(fbm(vec3(c*7.,h*8.+seed)*5.,4)-.5)*.10; float lt=clamp(.60+(b0-b1)*3.4+(h-.05)*1.5-.35*(1.-smoothstep(0.,.10,h)),0.,1.); vec3 cc=mix(cloudDark,cloudLit,lt); cc+=glow*pow(mu,5.)*.5; cc=mix(cc,mix(horF,horS,a),.42*exp(-h*13.)); o=mix(o,cc,k*(.55+.40*smoothstep(0.,.3,cover+.15))*(1.-oc)); }
  if(oc>0.){ float g=fbm(vec3(p*.8+seed,3.),6), g2=fbm(vec3(p*2.3+g*2.,5.),5); vec3 cc=mix(cloudDark*.86,cloudLit*1.12,smoothstep(.36,.66,.6*g+.4*g2)); o=mix(o,mix(cc,mix(horF,horS,a),exp(-h*16.)),oc); }
  gl_FragColor=vec4(o,1.); }`
