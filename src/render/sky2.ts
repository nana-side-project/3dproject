// The residents' island's sky, look 2 (render/look.ts): the colours of the air by the sun's height, the sun's and the
// moon's light in it, and how the clouds (render/clouds2.ts) are lit. The look only: where the sun, the moon and the
// stars stand, the weather, the lightning and the meteors all come from where they always did, and are only read.
//  - One set of colours, worked out once a frame here on the CPU (sky2Colours) from a table by the sun's height, eased
//    through it smoothly: the dome, what the sea mirrors, the haze, the far islands and the light on the land
//    (render/light2.ts, through sky2Cpu) are all made from the same numbers, so none can disagree with another.
//  - All in light (linear), encoded at the end: the rest of the scene hands display colours to the finish.
//  - render/common.ts skyAir(d, -1.0) stays the light of the sky without discs or clouds, for every shader that asks: on
//    the island it is skySoft2 below, in every other sea the old sky to the last digit (uS2On).
//    skyFull(d, disks) is the sky with its clouds (and, disks 1, the sun and the moon): for the dome and the sea.
import * as THREE from 'three';

type V3 = [number, number, number];
const v3 = () => ({ value: new THREE.Vector3() });
/** The uniforms (render/common.ts puts them among U when the new look is asked for). */
export const S2U = {
  uS2On: { value: 0 },                    // 1 on the island, 0 in every other sea
  // the clear air: zenith; toward the middle heights and the horizon, on the sun's side and away from it (added to the zenith)
  uS2Z: v3(), uS2Ms: v3(), uS2Mf: v3(), uS2Hs: v3(), uS2Hf: v3(),
  uS2G: v3(), uS2G2: v3(),                // the glow round the sun: wide, close
  uS2Dir: { value: new THREE.Vector4(1, 0, 0, 0) },   // (toward the sun along the ground; z: how far the glow is flattened onto the horizon; w: overcast)
  uS2Cs: v3(), uS2Cm: v3(), uS2Ca: v3(), uS2Cb: v3(),   // the clouds: by the sun, by the moon, by the sky over them, from below
  uS2Air: { value: new THREE.Vector4(60000, 0, 0, 0) },   // how far one sees (m); rain; storm; the night
  tS2A: { value: null as THREE.Texture | null }, tS2B: { value: null as THREE.Texture | null }, tS2Ci: { value: null as THREE.Texture | null },
  uS2T: { value: new THREE.Vector4(1, 0, 0, 0) },   // (how far from B to A; how far the clouds have gone since A and B were drawn, km)
  uS2W: { value: new THREE.Vector2(0.8, 0.34) },    // (the way the clouds go)
  uS2Fin: { value: new THREE.Vector4(1, 1, 0.24, 1.1) },   // the finish over the island (render/post.ts film2): how far the camera is open besides its own exposure; how much of that film; its S; its colour
};

/* ---------- the table ---------- */
//   sun (deg)  zenith               middle, sun's side   middle, far side     horizon, sun's side  horizon, far side
const KEYS: [number, V3, V3, V3, V3, V3][] = [
  [-18, [.0014, .0032, .0094], [.0022, .0047, .0126], [.0022, .0047, .0126], [.0052, .0090, .0185], [.0050, .0088, .0182]],
  [-12, [.0021, .0050, .0168], [.0080, .0098, .0255], [.0034, .0070, .0205], [.0310, .0260, .0320], [.0070, .0118, .0270]],
  [-7, [.0060, .0190, .0480], [.0640, .0440, .0560], [.0150, .0260, .0530], [.2700, .1000, .0520], [.0270, .0350, .0600]],
  [-3, [.0220, .0480, .0980], [.2900, .1350, .1000], [.0780, .0680, .0980], [.8600, .2700, .0850], [.1600, .1080, .1200]],
  [0, [.0950, .1100, .1950], [.5800, .2850, .1750], [.3000, .1850, .1700], [1.300, .5200, .1700], [.5600, .3150, .2400]],
  [4, [.1700, .1750, .2400], [.8600, .4900, .2650], [.5900, .3700, .2550], [1.550, .8000, .3000], [1.060, .6250, .3500]],
  [8, [.1500, .1800, .2750], [.7600, .5200, .3350], [.5400, .3850, .2900], [1.400, .8900, .4600], [1.030, .6900, .4200]],
  [12.5, [.0880, .1580, .3250], [.4600, .4300, .4000], [.3350, .3250, .3450], [1.120, .8400, .5400], [.8300, .6600, .5000]],
  [21, [.0480, .1350, .3650], [.2300, .3300, .5000], [.1300, .2550, .5200], [.7000, .6500, .5900], [.4200, .5300, .6900]],
  [35, [.0600, .1620, .4300], [.1800, .3500, .6500], [.1450, .3250, .6400], [.5200, .6900, .8500], [.4400, .6500, .8600]],
  [60, [.0600, .1600, .4350], [.1650, .3450, .6700], [.1550, .3400, .6650], [.4700, .6800, .8900], [.4500, .6700, .8900]],
];
// (each column eased through its keys with no overshoot and no corner — Fritsch and Carlson's cubic, on the logarithm)
const X = KEYS.map((k) => k[0]), COL: { y: number[]; m: number[] }[] = [];
for (let c = 0; c < 15; c++) {
  const y = KEYS.map((k) => Math.log((k[1 + Math.floor(c / 3)] as V3)[c % 3])), n = y.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (X[i + 1] - X[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  COL.push({ y, m });
}
const sat = (x: number) => Math.min(1, Math.max(0, x)), ss = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const at = new Array(15).fill(0) as number[];
function table(el: number) {
  const e = Math.min(X[X.length - 1], Math.max(X[0], el)); let i = 0; while (i < X.length - 2 && e > X[i + 1]) i++;
  const h = X[i + 1] - X[i], t = (e - X[i]) / h, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2;
  for (let k = 0; k < 15; k++) { const q = COL[k]; at[k] = Math.exp(a * q.y[i] + b * h * q.m[i] + c * q.y[i + 1] + d * h * q.m[i + 1]); }
}
/** The sun's light through the air at a height (deg): 1 overhead, redder and weaker low down. */
export function sunThrough(el: number, o: V3): V3 {
  const air = 1 / (Math.sin(Math.max(el, 0) * Math.PI / 180) + 0.15 * Math.pow(Math.max(el, 0) + 3.885, -1.253)), up = ss(-6.5, 1.5, el);   // (a cloud, or the haze high up, sees the sun a while after the ground has lost it)
  o[0] = Math.exp(-0.034 * (air - 1)) * up; o[1] = Math.exp(-0.092 * (air - 1)) * up; o[2] = Math.exp(-0.205 * (air - 1)) * up; return o;
}

export interface Sky2State { sun: THREE.Vector3; moon: THREE.Vector3; moonI: number; moonVeil: number; cloud: number; rain: number }
const _s: V3 = [0, 0, 0];
/** The colours of the moment, into S2U: once a frame, before anything is drawn. */
export function sky2Colours(q: Sky2State) {
  const el = Math.asin(Math.min(1, Math.max(-1, q.sun.y))) * 180 / Math.PI, U = S2U; table(el); sunThrough(el, _s);
  const day = ss(-9, 12, el), night = 1 - ss(-14, -4, el), oc = ss(0.45, 0.97, q.cloud), storm = sat((q.rain - 0.55) / 0.45) * oc;
  const moon = q.moonI * (1 - 0.5 * q.moonVeil) * night;
  // under full cloud there is no blue and no sunset left, only how much light comes through: grey, a little cool, a
  // little lighter low down where the cloud thins; under a storm darker, and greener-grey
  // (a gale's cloud is thicker than a plain rain's: a step darker)
  // (and it goes with how high the sun stands above it: a grey noon is bright, a grey late afternoon is not)
  const high = Math.pow(sat(Math.sin((Math.min(el, 60) + 9) * Math.PI / 180) / 0.9336), 0.9);
  const lum = mix(0.0042, 0.50, high * ss(-12, 3, el)) * mix(1, 0.93, storm * ss(-6, 12, el)) * (1 - 0.55 * ss(1.35, 1.9, S2WX.wave) * oc) + 0.010 * moon, warm = ss(-6, 3, el) * (1 - ss(6, 24, el));
  const g: V3 = [lum * (0.94 + 0.12 * warm - 0.3 * night), lum * (0.99 - 0.02 * warm), lum * (1.085 - 0.09 * warm + 0.45 * night)];
  const M: V3[] = [[.0030, .0116, .0290], [.0038, .0128, .0300], [.0038, .0128, .0300], [.0070, .0185, .0370], [.0070, .0185, .0370]];
  const out = [U.uS2Z.value, U.uS2Ms.value, U.uS2Mf.value, U.uS2Hs.value, U.uS2Hf.value], gk = [0.80, 0.92, 0.88, 1.16, 1.06];
  const c = [0, 0, 0]; const Z = [0, 0, 0];
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < 3; i++) { const clear = at[k * 3 + i] + M[k][i] * moon; c[i] = Math.exp(mix(Math.log(clear), Math.log(g[i] * gk[k]), oc)); }
    if (!k) { Z[0] = c[0]; Z[1] = c[1]; Z[2] = c[2]; out[0].set(c[0], c[1], c[2]); }
    else out[k].set(c[0] - Z[0], c[1] - Z[1], c[2] - Z[2]);
  }
  // (the horizon's own share is what it has over the middle heights)
  U.uS2Hs.value.sub(U.uS2Ms.value); U.uS2Hf.value.sub(U.uS2Mf.value);
  const low = 1 - ss(2, 30, el), clear = 1 - oc;
  U.uS2G.value.set(_s[0] * mix(0.10, 0.34, low), _s[1] * mix(0.095, 0.21, low), _s[2] * mix(0.085, 0.12, low)).multiplyScalar(clear);
  U.uS2G2.value.set(_s[0] * mix(0.42, 1.5, low), _s[1] * mix(0.40, 1.15, low), _s[2] * mix(0.36, 0.9, low)).multiplyScalar(clear);
  const L = Math.hypot(q.sun.x, q.sun.z) || 1; U.uS2Dir.value.set(q.sun.x / L, q.sun.z / L, 1 - ss(-1, 9, el), oc);
  // the clouds. Seen against the sky they are lit by the same sun, and in their shade by the sky about them
  const amb = (k: 0 | 1 | 2) => (at[k] * 0.5 + (at[6 + k] + at[12 + k]) * 0.27) + (M[0][k] + M[3][k]) * 0.5 * moon;
  const cs = 1.12 * (1 + 1.5 * ss(-6, 0, el) * (1 - ss(2, 14, el))) * mix(1, 0.32, oc);   // (the camera opens for a low sun, and the clouds it still reaches burn)
  U.uS2Cs.value.set(_s[0] * cs, _s[1] * cs * 0.985, _s[2] * cs * 0.955);
  U.uS2Cm.value.set(0.060, 0.074, 0.100).multiplyScalar(q.moonI * night * mix(1, 0.3, oc));
  const a = [amb(0), amb(1), amb(2)];
  // (in shade a cloud is grey-blue, not the sky's own blue: half of what lights it there has been through other cloud)
  const blue = mix(0.55, 0.92, 1 - ss(12, 26, el)), al = a[0] * 0.3 + a[1] * 0.5 + a[2] * 0.2;
  U.uS2Ca.value.set(mix(mix(al, a[0], blue), g[0] * 1.34, oc), mix(mix(al, a[1], blue), g[1] * 1.34, oc), mix(mix(al, a[2], blue), g[2] * 1.34, oc));
  U.uS2Cb.value.set(mix(mix(al, a[0], blue) * 0.62, g[0] * 0.46, oc), mix(mix(al, a[1], blue) * 0.62, g[1] * 0.46, oc), mix(mix(al, a[2], blue) * 0.64, g[2] * 0.47, oc));
  const gold = ss(-8, 1, el) * (1 - ss(10, 24, el)) * clear;
  // the finish: the camera a little less open by day, so that sunlit sand keeps its colour; more under cloud
  U.uS2Fin.value.set(mix(mix(1, mix(1.32, 1.06, ss(8, 26, el)), ss(-9, 0, el)) * (1 + 0.28 * ss(-10, -4, el) * (1 - ss(-2.5, 2, el))), 1.72, oc * day), 1, mix(0.28, 0.36, gold) + 0.24 * ss(18, 40, el) * clear + 0.10 * oc * day, mix(1.14, 1.06, oc) + 0.02 * gold + 0.22 * night * q.moonI * clear);
  // (and the shaded side of a low sun's clouds takes the rose of the sky all about, not a grey)
  U.uS2Ca.value.x *= 1 + 0.32 * gold; U.uS2Ca.value.y *= 1 + 0.08 * gold; U.uS2Cb.value.x *= 1 + 0.45 * gold; U.uS2Cb.value.y *= 1 + 0.16 * gold; U.uS2Cb.value.z *= 1 + 0.10 * gold;
  // how far one sees: clear air to the islands and beyond; a downpour hides the next shore
  const vis = Math.exp(mix(mix(Math.log(52000), Math.log(16000), oc), Math.log(380), Math.pow(sat(q.rain), 0.7)));
  U.uS2Air.value.set(vis, sat(q.rain), storm, night);
}

/** skySoft2 for the CPU (display space): the light of the sky in direction d. */
export function sky2Cpu(d: V3, out: V3, flash = 0): V3 {
  const U = S2U, h = Math.max(d[1], 0), D = U.uS2Dir.value, sun = SUN.value, r = Math.sqrt(d[0] * d[0] + d[2] * d[2]);
  const a = Math.pow(0.5 + 0.5 * (d[0] * D.x + d[2] * D.y) / Math.max(r, 0.35), 2), e1 = Math.exp(-h * 3.4), e2 = Math.exp(-h * 10);
  const mu = Math.max(d[0] * sun.x + mix(h, 0, D.z * 0.6) * sun.y + d[2] * sun.z, 0), g = 0.30 * Math.pow(mu, 5) + 0.5 * Math.pow(mu, 28);
  for (let i = 0; i < 3; i++) {
    const k = i === 0 ? 'x' : i === 1 ? 'y' : 'z';
    out[i] = Math.pow(Math.max(U.uS2Z.value[k] + mix(U.uS2Mf.value[k], U.uS2Ms.value[k], a) * e1 + mix(U.uS2Hf.value[k], U.uS2Hs.value[k], a) * e2 + U.uS2G.value[k] * g, 0), 1 / 2.2) * (1 + flash * 0.35);
  }
  return out;
}
/** The weather as this sky shows it: the world's own, arriving over half a minute (render/sky2-frame.ts). */
export const S2WX = { cloud: 0, rain: 0, wave: 1, murk: 0, bed: 1 };   // (bed: how much more or less light the sea's bottom is to have than it is drawn with, for that light steps with the weather)
const SUN = { value: new THREE.Vector3(0, 1, 0) };
/** (the sun's direction uniform is render/common.ts's own: handed over, not imported, for common.ts imports this file) */
export function sky2Sun(v: { value: THREE.Vector3 }) { SUN.value = v.value; }

/* ---------- the shader's side ---------- */
export const SKY2_GLSL = /* glsl */ `
uniform float uS2On; uniform vec3 uS2Z; uniform vec3 uS2Ms; uniform vec3 uS2Mf; uniform vec3 uS2Hs; uniform vec3 uS2Hf; uniform vec3 uS2G; uniform vec3 uS2G2;
uniform vec4 uS2Dir; uniform vec3 uS2Cs; uniform vec3 uS2Cm; uniform vec3 uS2Ca; uniform vec3 uS2Cb; uniform vec4 uS2Air; uniform vec4 uS2T; uniform vec2 uS2W;
uniform sampler2D tS2A; uniform sampler2D tS2B; uniform sampler2D tS2Ci;
// the clear air in direction d, as light: the zenith's colour, and two falls of colour down to the horizon
vec3 s2Air(vec3 d){
  float h = max(d.y, 0.0), a = 0.5 + 0.5 * dot(d.xz, uS2Dir.xy) / max(length(d.xz), 0.35); a *= a;
  float mu = max(dot(vec3(d.x, h * (1.0 - 0.6 * uS2Dir.z), d.z), uAirSun), 0.0);
  return max(uS2Z + mix(uS2Mf, uS2Ms, a) * exp(-h * 3.4) + mix(uS2Hf, uS2Hs, a) * exp(-h * 10.0) + uS2G * (0.30 * pow(mu, 5.0) + 0.5 * pow(mu, 28.0)), vec3(0.0));
}
vec3 skySoft2(vec3 d){ return pow(s2Air(d), vec3(1.0 / 2.2)) * (1.0 + uFlash * 0.35); }
// the clouds as they were last drawn all round (render/clouds2.ts): how much they hide, and how much of the sun, of the
// moon and of the sky over them each sends on. Two drawings, a second or so apart, each moved on by how far the wind has
// carried it since, one easing into the other
vec2 s2Uv(vec3 d, float gone){
  float h = max(d.y, 0.0); vec2 g = d.xz + uS2W * (gone * h / 1.15); vec3 q = normalize(vec3(g.x, h, g.y));
  return vec2(atan(q.z, q.x) * 0.15915494 + 0.5, sqrt(asin(clamp(q.y, 0.0, 1.0)) * 0.63661977));
}
vec4 s2Clouds(vec3 d){ return mix(textureLod(tS2B, s2Uv(d, uS2T.z), 0.0), textureLod(tS2A, s2Uv(d, uS2T.y), 0.0), uS2T.x); }
float s2Cover(vec3 d){ return s2Clouds(d).r * smoothstep(-0.002, 0.004, d.y); }
// a bolt: a crooked line from the cloud to the sea and two that leave it; x across (rad), y up
float s2Line(float x, float w){ return exp(-x * x / (w * w)); }
float s2Jag(float y, float s){ return (vn2(vec2(y * 26.0, s)) - 0.5) * 0.040 + (vn2(vec2(y * 90.0, s + 7.0)) - 0.5) * 0.0105 + (vn2(vec2(y * 260.0, s + 13.0)) - 0.5) * 0.0030; }
vec3 skyFull2(vec3 d, float disks){
  vec3 c = s2Air(d); float h = max(d.y, 0.0), oc = uS2Dir.w, mu = max(dot(d, uAirSun), 0.0), mm = max(dot(d, uAirMoon), 0.0), sy = uAirSun.y, day = dayAir();
  c += uS2G2 * (0.55 * pow(mu, 180.0) + 1.1 * pow(mu, 1400.0)) * smoothstep(-0.03, 0.01, sy);
  float cloudy = 1.0 - oc;
  // the light from beyond the air: the Milky Way and the air's own faint glow, in real darkness and away from the moon
  float dark = (1.0 - smoothstep(-0.3, -0.14, sy)) * (1.0 - 0.8 * uMoonI) * cloudy;
  vec3 q = transpose(uStarM) * d;
  vec2 mwuv = vec2(fract(0.5 - atan(q.y, q.x) / 6.28318), 0.5 + asin(clamp(q.z, -1.0, 1.0)) / 3.14159);   // (the map runs east to the left, RA 0h in the middle)
  vec3 mw = textureLod(uMilky, mwuv, 0.0).rgb;
  vec3 far = mix(vec3(dot(mw, vec3(0.3, 0.55, 0.15))), mw, 0.42); far = far * far * vec3(0.86, 0.95, 1.12) * 0.066 * dark * smoothstep(0.0, 0.25, d.y);   // (as an eye has it: pale and hardly coloured, not the camera's red and gold)
  c += far;
  // thin cloud, high up and drawn out by the wind: lit long after the low clouds have gone grey
  vec2 cp = d.xz / (h + 0.11); vec2 cd = vec2(cp.x * uS2W.x + cp.y * uS2W.y, cp.y * uS2W.x - cp.x * uS2W.y);
  // (under full cloud the same two reads, unstretched, are the swags and hollows of its underside)
  float under = smoothstep(0.5, 0.95, oc); vec2 cq = (oc > 0.5 ? vec2(cd.x * 0.21 + cd.y * 0.085, cd.y * 0.12 - cd.x * 0.05) + 0.022 * vec2(sin(cd.y * 1.7 + 0.8 * cd.x), sin(cd.x * 1.3)) : vec2(cd.x * 0.075, cd.y * 0.17)) - vec2(uTime * (oc > 0.5 ? 0.0011 : 0.00012), 0.0);
  float c1 = textureLod(tS2Ci, cq, 0.0).r, c2 = textureLod(tS2Ci, cq * 2.7 + vec2(0.31, c1 * 0.06), 0.0).g;
  float ci = smoothstep(0.56, 1.0, c1 * 0.72 + c2 * 0.36) * smoothstep(0.015, 0.16, h) * (1.0 - smoothstep(0.0, 0.5, oc)) * 0.40 * smoothstep(0.38, 0.8, textureLod(tS2Ci, cq.yx * vec2(1.3, 0.8) + 0.5, 0.0).r * 0.8 + c1 * 0.2) * (1.0 - 0.45 * smoothstep(0.35, 0.8, h));   // (which patches of the sky have any: by a wide, soft edge; and fainter overhead, where it is looked at from below and its hair shows as stripes)
  vec3 cic = uS2Cs * (0.62 + 0.9 * pow(mu, 6.0)) + uS2Ca * 0.55 + uS2Cm * (0.5 + 1.6 * pow(mm, 10.0));
  c = mix(c, cic, ci * 0.8);
  if (disks > 0.5) {
    // the sun, a touch larger than life, darker toward its limb
    float sa = acos(clamp(dot(d, uAirSun), -1.0, 1.0)); vec3 sc = uS2Cs;
    c += (1.0 - smoothstep(0.55, 0.9, oc)) * sc * smoothstep(0.0076, 0.0062, sa) * (0.7 + 0.3 * sqrt(max(1.0 - sa * sa / 5.625e-5, 0.0))) * 900.0;
    // the moon: lit on the side facing the sun, with its seas; round it, the glow of the air
    vec3 w = uAirMoon, mu1 = normalize(cross(w, abs(w.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), mv1 = cross(mu1, w);
    vec2 mp = vec2(dot(d, mu1), dot(d, mv1)) / 0.0085; float mr = dot(mp, mp), up = smoothstep(-0.02, 0.02, w.y), nightK = 1.0 - smoothstep(-0.12, 0.02, sy);
    c += vec3(0.62, 0.78, 1.0) * uMoonIllum * nightK * up * (0.010 * pow(mm, 60.0) + 0.030 * pow(mm, 900.0) + 0.09 * pow(mm, 9000.0));
    float disc = (1.0 - smoothstep(0.55, 0.9, oc)) * (1.0 - smoothstep(0.90, 1.0, mr)) * step(0.0, dot(d, w)) * up;
    vec3 mn = mu1 * mp.x + mv1 * mp.y - w * sqrt(max(1.0 - mr, 0.0));
    float lit = smoothstep(-0.05, 0.14, dot(mn, uAirSun)), sea = smoothstep(0.38, 0.62, vn2(mp * 1.7 + 5.0) * 0.62 + vn2(mp * 4.3) * 0.38);
    vec3 mc = vec3(1.0, 0.965, 0.89) * mix(0.42, 1.0, sea) * (0.92 + 0.08 * vn2(mp * 11.0)) * (lit * mix(4.2, 1.5, day) + 0.0016);
    c = mix(c, c - far + mc, disc);   // (its disc hides what lies beyond the air; the air in front of it stays)
  }
  // the clouds
  vec4 k = s2Clouds(d); float ca = k.r;
  vec3 kk = k.gba / max(ca, 0.004);
  // (light through the thin edge of a cloud toward the sun or the moon, brightest close to it)
  float fw = 0.62 + 0.55 * pow(mu, 4.0) + 2.2 * pow(mu, 60.0) * (1.0 - ca), fm = 0.55 + 0.9 * pow(mm, 5.0) + 3.0 * pow(mm, 90.0) * (1.0 - ca);
  vec3 cc = uS2Cs * kk.x * fw + uS2Cm * kk.y * fm + mix(uS2Cb, uS2Ca, kk.z);
  cc += vec3(0.62, 0.70, 1.0) * uFlash * 0.9 * (0.35 + 0.65 * kk.z) * exp(-pow(acos(clamp(dot(d, uBolt.xyz), -1.0, 1.0)) / 0.55, 2.0));   // (lit from inside, round the strike)
  cc *= 1.0 + under * mix(0.6, 1.25, uS2Air.z) * (smoothstep(0.12, 0.88, c1 * 0.65 + c2 * 0.35) - 0.5) * smoothstep(0.02, 0.2, h);
  // (and the air between, more of it the lower they stand)
  float off = 1.15 / max(h, 0.012), air = 1.0 - exp(-off * 1000.0 / clamp(uS2Air.x * 1.15, 11000.0, 60000.0));
  c = mix(c, mix(cc, s2Air(d), clamp(air, 0.0, 1.0)), clamp(ca, 0.0, 1.0));
  // rain hangs under the cloud: darker veils of it leaning in the wind, far off; near, only the grey air
  if (uS2Air.y > 0.001) {
  float rk = uS2Air.y * (1.0 - smoothstep(0.02, 0.26, h));
  vec2 az = normalize(d.xz + 1e-5); az += vec2(-az.y, az.x) * h * 0.5;
  float veil = vn2(az * 3.0 + 50.0 + uTime * 0.008) * 0.55 + vn2(az * 11.0 + 70.0 - uTime * 0.016) * 0.3 + vn2(az * 60.0 + 400.0 + uTime * 0.03) * 0.15;
  c *= 1.0 - rk * 0.34 * smoothstep(0.3, 0.85, veil);
  }
  // a bolt from the cloud to the sea
  if (uFlash > 0.3 && disks > 0.5) {   // (a uniform's own choice, and no texture read inside)
  vec3 bd = normalize(vec3(uBolt.x, 0.0, uBolt.z)), hd = normalize(vec3(d.x, 0.0, d.z) + 1e-5);
  float bx = dot(hd, vec3(-bd.z, 0.0, bd.x)), by = d.y, bs = uBolt.w, bon = smoothstep(0.3, 0.8, uFlash) * step(0.5, disks) * step(0.0, dot(hd, bd)) * smoothstep(-0.002, 0.004, by) * (1.0 - smoothstep(0.13, 0.17, by));
  float main = bx - s2Jag(by, bs), top = 0.15 - by;
  float b1 = bx - s2Jag(by, bs) - max(0.102 - by, 0.0) * 0.75 - s2Jag(by, bs + 31.0) * smoothstep(0.102, 0.07, by), b2 = bx - s2Jag(by, bs) + max(0.066 - by, 0.0) * 0.95 - s2Jag(by, bs + 57.0) * smoothstep(0.066, 0.04, by);
  float bolt = s2Line(main, 0.0009) * 8.0 + s2Line(main, 0.009) * 0.10 + s2Line(b1, 0.0007) * 2.2 * step(by, 0.102) * smoothstep(0.035, 0.06, by) + s2Line(b2, 0.0007) * 1.6 * step(by, 0.066) * smoothstep(0.015, 0.035, by);
  c += vec3(0.80, 0.84, 1.0) * bolt * bon;
  }
  return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)) * (1.0 + uFlash * 0.15);
}
`;

/** render/common.ts's shader text with this sky in it: the old functions kept under names of their own for every other
 *  sea, and skyAir and cloudAt choosing by the sea. In the air of the island, rain and cloud stand between the eye and
 *  what is further off as well (fogAir), as they do before the islands on the horizon. */
export const SKY2_COMMON = (c: string) => {
  const swap = (a: string, b: string) => { if (c.split(a).length !== 2) throw new Error(`sky2: "${a}" is not once in COMMON`); c = c.replace(a, () => b); };
  swap('float cloudAt(vec3 d){', 'float cloudAt1(vec3 d){'); swap('vec3 skyAir(vec3 d, float disks){', 'vec3 skyAir1(vec3 d, float disks){'); swap('float cl = cloudAt(d);', 'float cl = cloudAt1(d);');
  swap('// Seen from the air: water between', `${SKY2_GLSL}
float cloudAt(vec3 d){ return uS2On > 0.5 ? s2Cover(d) : cloudAt1(d); }
// (how overcast it is, coming on and going as this sky has it: what shines on wet things and animals goes by it, not by the weather's own step)
float s2Cloud(){ return uS2On > 0.5 ? uS2Dir.w : uCloud; }
// (rain on what lies open to the sky, up: 0..1 — the ground's own darkening, ground2.ts, goes by the same)
float s2Wet(){ return uS2On * smoothstep(0.05, 0.6, uS2Air.y); }
// (the soft light of the sky, on either side of the switch, reads no texture)
vec3 skyAir(vec3 d, float disks){ return uS2On > 0.5 ? skySoft2(d) : skyAir1(d, -1.0); }
vec3 skyFull(vec3 d, float disks){ return uS2On > 0.5 ? skyFull2(d, disks) : skyAir1(d, disks); }
// Seen from the air: water between`);
  swap('vec3(0.36, 0.44, 0.3), 0.55) * (0.3 + 0.55 * smoothstep(-0.05, 0.3, uAirSun.y));\n    col = mix(col, hz, uHaze * 0.55 * (1.0 - exp(-d * 0.03)));\n  }',
    'vec3(0.36, 0.44, 0.3), 0.55) * (0.3 + 0.55 * smoothstep(-0.05, 0.3, uAirSun.y));\n    hz *= mix(1.0, 1.0 - 0.72 * uNight, uS2On); col = mix(col, hz, uHaze * mix(0.55 * (1.0 - exp(-d * 0.03)), 0.42 * (1.0 - exp(-max(d - 22.0, 0.0) * 0.022)), uS2On));   // (the wood is clear for a good way in, and by night the dark between the trunks stays dark)\n  }\n  col = s2Haze(col, wp, d, dir);');
  swap('vec3 fogAir(vec3 col, vec3 wp){', `// the air between the eye and what stands in it: clear, nothing to speak of on the island; in rain the far trees go grey
vec3 s2Haze(vec3 col, vec3 wp, float d, vec3 dir){
  float k = (1.0 - exp(-d / uS2Air.x)) * uS2On * step(uSeaH, wp.y);
  // (and on the island itself a little of it already: what stands further off lies paler and cooler behind what is near; under a low sun more, and gold toward it)
  float low = smoothstep(-0.12, 0.05, uAirSun.y) * (1.0 - smoothstep(0.10, 0.40, uAirSun.y)); k = max(k, uS2On * smoothstep(uSeaH + 0.2, uSeaH + 0.7, wp.y) * (0.15 + 0.15 * low) * (1.0 - 0.45 * uS2Air.w) * (1.0 - exp(-max(d - mix(14.0, 25.0, uHaze), 0.0) / 75.0)));
  return mix(col, skyAir(normalize(vec3(dir.x, max(dir.y, 0.0) * 0.5 + 0.03, dir.z)), -1.0), k);
}
vec3 fogAir(vec3 col, vec3 wp){`);
  return c;
};
