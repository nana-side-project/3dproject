// The residents' island's clouds, look 2 (render/look.ts, render/sky2.ts): heaps of cloud standing at their true heights
// over the sea — flat feet at 750 m, billowing tops —, looked through step by step along each line of sight, with the
// sun's and the moon's light followed into them. Too much to do for every pixel of every frame, so the whole sky round is
// drawn into one panorama, a narrow strip of it a frame: a second or two for all of it, and the finished ones shown,
// one easing into the next (sky2.ts s2Clouds), carried on by the wind meanwhile. What they are lit by is not in it —
// only how much of each light a cloud sends on — so dusk, the moon and the lightning colour them at once.
//  - The look only: the weather (uCloud, uRain) is read; nothing here is read by the world.
//  - cloudVeil: the same cloud worked out on the CPU, for what hides the moon (main.ts moonVeil).
//  - three.js's ids from a stream of their own (quietIds).
import * as THREE from 'three';
import { CN, CN_COLS, CN_PAD, CN_SIZE, cloudNoise, cn3 } from './cloud-noise';
import { S2U } from './sky2';

const BASE = 0.75, TOP = 2.7, SIG = 15.0;   // (km; how thick the cloud is to light, per km)
const HURRY = 12;   // (frames a sky changed under us is drawn anew in)
const WIND = 0.0075, EVO = 0.00022;        // (km a second; how fast they change shape)
const sat = (x: number) => Math.min(1, Math.max(0, x)), ss = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How much of the sky stands under cloud, by the weather's own figure. */
const coverOf = (cloud: number) => 0.17 + 0.95 * Math.pow(sat(cloud), 1.15);

// Kept in step: `dens` here, and in the shader below.
const _o: [number, number] = [0, 0];
function dens(x: number, y: number, z: number, cover: number, evo: number) {
  const hf = (y - BASE) / (TOP - BASE); if (hf <= 0 || hf >= 1) return 0;
  cn3(x * 0.021 + 0.37, z * 0.021 + 0.11, evo * 0.3 + 0.2, _o); const m = _o[0];
  const c = sat(cover + (m - 0.5) * 0.72 * (1 - ss(0.8, 1.05, cover)));
  cn3(x * 0.118, z * 0.118, y * 0.15 + evo, _o); const n = _o[0];
  const tall = 0.28 + 0.72 * c, p = hf / tall, prof = 1 - p * p, thr = 1 - c * Math.max(prof, 0) - 0.34 * ss(0.94, 1.1, cover) * (1 - hf);   // (a full cover leaves no hole)
  let d = (n - thr) / 0.13; if (d <= 0) return 0;
  cn3(x * 0.61, z * 0.61, y * 0.72 + evo * 3, _o);
  const g = _o[1]; cn3(x * 1.73, z * 1.73, y * 1.9 + evo * 7, _o);
  d -= (g * 0.72 + _o[1] * 0.36) * (1.05 + 0.6 * hf) * (1 - ss(1, 3, d));
  return sat(d) * ss(0, 0.045, hf);
}
const evoAt = (t: number) => t * EVO, windAt = (t: number) => { const w = S2U.uS2W.value, s = (t * WIND) % 100000; return [w.x * s, w.y * s]; };
/** How much cloud stands before the sky in direction d (unit, y up) at uTime t: 0 clear, 1 covered. */
export function cloudVeil(dx: number, dy: number, dz: number, t: number, cloud: number) {
  if (dy <= 0.01) return 0;
  const R = 6371, r = R * dy, s0 = Math.sqrt(r * r + 2 * R * BASE) - r, s1 = Math.sqrt(r * r + 2 * R * TOP) - r, [wx, wz] = windAt(t), e = evoAt(t), cv = coverOf(cloud), N = 40, ds = (s1 - s0) / N; let od = 0;
  for (let i = 0; i < N; i++) { const s = s0 + (i + 0.5) * ds; od += dens(dx * s - wx, s * dy + s * s / (2 * R), dz * s - wz, cv, e) * ds * SIG; }
  return 1 - Math.exp(-od);
}

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const CLOUD_FS = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D tN; uniform vec3 uSun; uniform vec3 uMoon; uniform vec4 uK; uniform vec4 uW;   // uK: cover, evolution, sun drawn, moon drawn; uW: wind gone (km), storm
vec2 cn3(vec3 p){
  vec3 f = fract(p); float z = f.z * ${CN}.0, k = min(floor(z), ${CN - 1}.0);
  vec2 o = vec2(mod(k, ${CN_COLS}.0), floor(k / ${CN_COLS}.0)) * ${CN_PAD}.0;
  vec4 t = textureLod(tN, (o + f.xy * ${CN}.0 + 1.0) / ${CN_SIZE}.0, 0.0); return mix(t.rb, t.ga, z - k);
}
float dens(vec3 p, bool fine){
  float hf = (p.y - ${BASE}) / ${(TOP - BASE).toFixed(3)};
  float m = cn3(vec3(p.x * 0.021 + 0.37, p.z * 0.021 + 0.11, uK.y * 0.3 + 0.2)).x;
  float c = clamp(uK.x + (m - 0.5) * 0.72 * (1.0 - smoothstep(0.8, 1.05, uK.x)), 0.0, 1.0);
  float n = cn3(vec3(p.x * 0.118, p.z * 0.118, p.y * 0.15 + uK.y)).x;
  float q = hf / (0.28 + 0.72 * c), thr = 1.0 - c * max(1.0 - q * q, 0.0) - 0.34 * smoothstep(0.94, 1.1, uK.x) * (1.0 - hf), d = (n - thr) / 0.13;
  if (d > 0.0 && fine) d -= (cn3(vec3(p.x * 0.61, p.z * 0.61, p.y * 0.72 + uK.y * 3.0)).y * 0.72 + cn3(vec3(p.x * 1.73, p.z * 1.73, p.y * 1.9 + uK.y * 7.0)).y * 0.36) * (1.05 + 0.6 * hf) * (1.0 - smoothstep(1.0, 3.0, d)); else d -= 0.3;
  return clamp(d, 0.0, 1.0) * smoothstep(0.0, 0.045, hf) * step(hf, 1.0);
}
// the light that comes through the cloud toward p: straight through, and what goes from drop to drop and still arrives
float into(vec3 p, vec3 L){
  float od = 0.0, s = 0.05, ds = 0.09;
  for (int i = 0; i < 5; i++) { od += dens(p + L * (s + ds * 0.5), i < 2) * ds; s += ds; ds *= 1.75; }
  od *= ${SIG.toFixed(1)}; return exp(-od) * 0.74 + exp(-od * 0.16) * 0.26;
}
void main(){
  float az = (vUv.x - 0.5) * 6.2831853, el = vUv.y * vUv.y * 1.5707963, sy = sin(el), R = 6371.0;
  vec3 d = vec3(cos(az) * cos(el), sy, sin(az) * cos(el));
  float r = R * sy, s0 = sqrt(r * r + 2.0 * R * ${BASE}) - r, s1 = min(sqrt(r * r + 2.0 * R * ${TOP}) - r, s0 + 45.0);
  // the light never quite level: from just under the horizon it still comes in along the cloud's side
  vec3 Ls = normalize(vec3(uSun.x, max(uSun.y, 0.05), uSun.z)), Lm = normalize(vec3(uMoon.x, max(uMoon.y, 0.05), uMoon.z));
  float big = clamp((s1 - s0) / 44.0, 0.05, 0.55), fine = max(big * 0.22, 0.03), s = s0, T = 1.0; vec3 acc = vec3(0.0); bool in_ = false; int miss = 0;
  for (int i = 0; i < 150; i++) {
    if (s > s1 || T < 0.015) break;
    vec3 p = vec3(d.x * s - uW.x, s * sy + s * s / (2.0 * R), d.z * s - uW.y);
    if (!in_) { if (dens(p, false) > 0.0) { in_ = true; miss = 0; s = max(s - big * 0.85, s0); } else s += big; continue; }
    float D = dens(p, true);
    if (D > 0.002) {
      miss = 0; float a = 1.0 - exp(-D * ${SIG.toFixed(1)} * fine), hf = clamp((p.y - ${BASE}) / ${(TOP - BASE).toFixed(3)}, 0.0, 1.0);
      float pw = 0.55 + 0.45 * smoothstep(0.0, 0.5, D);   // (thin edges send on less: they stand out a little darker against the lit body)
      vec3 l = vec3(uK.z > 0.0 ? into(p, Ls) * pw : 0.0, uK.w > 0.0 ? into(p, Lm) * pw : 0.0, clamp(0.05 + 1.25 * hf * (1.25 - 0.5 * D) + 0.25 * (1.0 - D), 0.0, 1.0));
      // (far off, all fades into the air: nothing is drawn past where the eye could tell it)
      acc += l * a * T; T *= 1.0 - a;
    } else if (++miss > 5) in_ = false;
    s += fine;
  }
  float al = 1.0 - T; al = clamp((al - 0.01) / 0.965, 0.0, 1.0); acc *= al / max(1.0 - T, 1e-4);
  // (kept in 8 bits: half a step of noise, so a slow fall of light in a dark cloud does not come out in bands)
  float no = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) * 0.37) * 4375.85); gl_FragColor = clamp(vec4(al, acc + (no - 0.5) * step(0.004, al) / 255.0), 0.0, 1.0);
}`;
// (R how much is hidden; G, B, A the light sent on, the sun's, the moon's, the sky's: already times R, so it may be blurred)

const CIRRUS_FS = /* glsl */ `
precision highp float; varying vec2 vUv;
float h2(vec2 p, vec2 w, float s){ p = mod(p, w); vec3 q = fract(vec3(p.xyx + s) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 u, vec2 w, float s){ vec2 p = u * w, i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h2(i, w, s), h2(i + vec2(1, 0), w, s), f.x), mix(h2(i + vec2(0, 1), w, s), h2(i + vec2(1, 1), w, s), f.x), f.y); }
float fb(vec2 u, vec2 w, float s){ float a = 0.5, r = 0.0; for (int i = 0; i < 6; i++) { r += a * vn(u, w, s + float(i) * 7.0); w *= 2.0; a *= 0.55; } return r / 1.08; }
void main(){
  vec2 u = vUv; float w1 = fb(u, vec2(3, 3), 1.0) - 0.5, w2 = fb(u, vec2(4, 3), 41.0) - 0.5;
  vec2 q = u + vec2(w1, w2) * vec2(0.10, 0.07);
  float patchy = smoothstep(0.34, 0.66, fb(u + vec2(w2, w1) * 0.12, vec2(3, 4), 71.0));
  float hair = fb(q, vec2(3, 22), 13.0), fine = fb(q + vec2(0.0, hair * 0.02), vec2(7, 64), 23.0);
  gl_FragColor = vec4(patchy * (0.35 + 0.65 * hair) + (hair - 0.5) * 0.7 * patchy, mix(fine, hair, 0.35), 0.0, 1.0);
}`;

export class Clouds2 {
  private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private mat: THREE.ShaderMaterial;
  private rt: THREE.WebGLRenderTarget[] = []; private at = [0, 0, 0]; private k = 0; private strip = 0; private strips = 64; private ready = false;
  private sun = new THREE.Vector3(); private moon = new THREE.Vector3(); private cloud = -1; private w = 0; private hgt = 0; private cir: THREE.WebGLRenderTarget | null = null; private made = false;
  /** (LAB) how many whole skies have been drawn, and how many of them all at once. */
  stats = { skies: 0, whole: 0 };
  constructor(make: <T>(f: () => T) => T) {
    [this.quad, this.mat] = make(() => {
      const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: CLOUD_FS, depthTest: false, depthWrite: false, uniforms: { tN: { value: null }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: new THREE.Vector3(0, 1, 0) }, uK: { value: new THREE.Vector4() }, uW: { value: new THREE.Vector4() } } });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; this.sc.add(q); return [q, m] as [THREE.Mesh, THREE.ShaderMaterial];
    });
    this.quiet = make;
  }
  private quiet: <T>(f: () => T) => T;
  /** By the tier: how wide the panorama is (0: as narrow as it gets), a quarter as high; and over how many frames one is drawn. */
  setTier(width: number, strips: number) {
    const w = Math.max(768, width), h = w / 4; this.strips = strips; if (w === this.w) return; this.w = w; this.hgt = h;
    for (const t of this.rt) t.dispose();
    this.rt = this.quiet(() => [0, 1, 2].map(() => { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping; return t; }));
    this.ready = false;
  }
  private first(r: THREE.WebGLRenderer) {
    this.made = true;
    this.quiet(() => {
      const t = new THREE.DataTexture(cloudNoise(), CN_SIZE, CN_SIZE, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; this.mat.uniforms.tN.value = t;
      this.cir = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.UnsignedByteType, depthBuffer: false }); this.cir.texture.wrapS = this.cir.texture.wrapT = THREE.RepeatWrapping;
      const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: CIRRUS_FS, depthTest: false, depthWrite: false }); this.quad.material = m;
      r.setRenderTarget(this.cir); r.render(this.sc, this.cam); this.quad.material = this.mat; m.dispose(); S2U.tS2Ci.value = this.cir.texture;
    });
  }
  // what the next sky is drawn for: the wind, the light and the weather of this moment, held till it is done
  private begin(t: number, sun: THREE.Vector3, moon: THREE.Vector3, moonI: number, cloud: number) {
    const u = this.mat.uniforms, [wx, wz] = windAt(t); this.at[this.k] = t; this.sun.copy(sun); this.moon.copy(moon); this.cloud = cloud;
    u.uSun.value.copy(sun); u.uMoon.value.copy(moon); u.uK.value.set(coverOf(cloud), evoAt(t), sun.y > -0.16 ? 1 : 0, sun.y < 0.06 && moonI > 0.004 ? 1 : 0); u.uW.value.set(wx, wz, 0, 0); this.strip = 0;
  }
  private draw(r: THREE.WebGLRenderer, x0: number, x1: number) {
    const t = this.rt[this.k]; t.scissorTest = true; t.scissor.set(x0, 0, x1 - x0, this.hgt); t.viewport.set(0, 0, this.w, this.hgt); r.setRenderTarget(t); r.render(this.sc, this.cam);
  }
  /** Once a frame: the next strip. When the sky has changed under it (turned: the clock put to another hour, a long time
   *  gone by) the sky being drawn is begun anew and done in HURRY frames, the old one standing meanwhile, and then takes its
   *  place; all of it in one frame only when there is none to show yet (a sea first opened), or for a still (atOnce). */
  update(r: THREE.WebGLRenderer, t: number, sun: THREE.Vector3, moon: THREE.Vector3, moonI: number, cloud: number, turned = false) {
    const keep = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false;
    if (!this.made) this.first(r);
    const gap = Math.abs(t - this.at[this.k]) > 30, far = !this.ready || (!this.hurry && (turned || gap || (sun.y > -0.2 && sun.dot(this.sun) < 0.985) || (sun.y < 0 && moon.dot(this.moon) < 0.985)));
    if (far && (!this.ready || this.atOnce)) {
      this.k = 0; this.begin(t, sun, moon, moonI, cloud); for (let i = 0; i < 32; i++) this.draw(r, this.w * i / 32, this.w * (i + 1) / 32); /* (in pieces: no single draw long enough for a slow GPU to be reset over) */ this.at[1] = this.at[2] = t; S2U.tS2A.value = S2U.tS2B.value = this.rt[0].texture;
      this.a = this.b = 0; this.k = 1; this.begin(t, sun, moon, moonI, cloud); this.ready = true; this.hurry = false; this.stats.whole++; this.stats.skies++;
    } else {
      if (far) { this.hurry = true; if (gap) this.at[this.a] = this.at[this.b] = t; this.begin(t, sun, moon, moonI, cloud); }   // (after a long time the old one is shown where it stood, not carried off by the wind)
      const n = this.hurry ? HURRY : this.strips;
      this.draw(r, Math.floor(this.w * this.strip / n), Math.floor(this.w * (this.strip + 1) / n));
      if (++this.strip >= n) { this.b = this.hurry ? this.k : this.a; this.a = this.k; this.hurry = false; this.k = [0, 1, 2].find((i) => i !== this.a && i !== this.b)!; this.stats.skies++; this.begin(t, sun, moon, moonI, cloud); }
    }
    S2U.tS2A.value = this.rt[this.a].texture; S2U.tS2B.value = this.rt[this.b].texture;
    const x = this.strip / this.strips; if (!this.hurry) this.fade = x * x * (3 - 2 * x);   // (held where it was while a new sky is hurried)
    S2U.uS2T.value.set(this.fade, (this.at[this.a] - t) * WIND, (this.at[this.b] - t) * WIND, 0);
    r.autoClear = auto; r.setRenderTarget(keep);
  }
  /** Every changed sky drawn in one frame, however long that takes: for pictures taken a few frames after the clock is set. */
  atOnce = false; private hurry = false; private fade = 0;
  private a = 0; private b = 0;
}
