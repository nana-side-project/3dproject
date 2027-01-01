// The land's light, look 2 (render/look.ts). render/airlit.ts adds its light up in display space, and the finish then
// raises the sum to 2.2: whatever the sun does not reach falls to a few hundredths of the sunlit side, near black.
// Here the same things — sun, moon, sky, the night's fill, the lamps and the fire — are added up as light: the albedo is
// decoded first, and the result encoded again at the end, so the finish (render/post.ts), the haze (fogIt) and the sea,
// which take display-space colours, go on as they were.
//  - Sun and moon: their colour and strength worked out once a frame here (land2Sky), times how much of them reaches the
//    point: the shadow maps (render/land-shadow.ts) near the camera, the old painted shade beyond.
//  - Sky: the same sky the sky dome is drawn with (render/common.ts skyAir, its cheap form, repeated below for the CPU),
//    gathered into 9 spherical-harmonic coefficients — so a face is lit by the part of the sky it looks at.
//  - The ground's own light, thrown back up: what the sand sends up under the sun and sky of the moment.
//  - Ambient occlusion: `occ` from what the material knows, and, for opaque things, the screen's (render/post.ts), which
//    is applied only to the share of the light that is ambient. That share rides in the drawn alpha (l2Alpha).
import * as THREE from 'three';
import { U } from './common';
import { FILM } from '../live/film';
import { LOOK2 } from './look';
import { S2U, S2WX, sky2Cpu } from './sky2';

const quietIds = <T>(make: () => T): T => {   // (three.js's ids from a stream of their own: the world's Math.random untouched)
  const keep = Math.random; let s = 0x6c696768;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return make(); } finally { Math.random = keep; }
};
export { quietIds };

export const L2U = {
  uL2Sun: { value: new THREE.Vector3() }, uL2Moon: { value: new THREE.Vector3() }, uL2Gnd: { value: new THREE.Vector3() }, uL2Fill: { value: new THREE.Vector3() },
  uL2SH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
  // the shadow maps: world → each cascade's square, the light they are drawn from (w: 1 the moon, 0 the sun), and
  // x, y: a texel's width in each cascade (m); z: how strongly they are used (0: not drawn); w: a texel of the atlas
  uL2M: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uL2Dir: { value: new THREE.Vector4(0, 1, 0, 0) }, uL2T: { value: new THREE.Vector4(0.02, 0.1, 0, 1 / 2048) },
  uL2Far: { value: 1 },   // (which part of the map, in thirds, holds the far square: 1 or 2)
  uL2Deep: { value: new THREE.Vector2(0.5, 13) },   // (the near square is read about this depth, over so much of it: DEPTH2 below)
  uL2Map: { value: null as THREE.Texture | null },
};

/* ---------- the light of the moment (once a frame) ---------- */
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mx = (a: number, b: number, t: number) => a + (b - a) * t;
type V3 = [number, number, number];
const lin = (c: number, p = 2.2) => Math.pow(Math.max(c, 0), p);
/** render/common.ts skyAir(d, -1.0): the light of the sky, without discs, stars or clouds (display space). */
export function skyAirCpu(d: V3, out: V3): V3 {
  if (S2U.uS2On.value > 0.5) return sky2Cpu(d, out, U.uFlash.value as number);   // (the island's own sky: render/sky2.ts)
  const s = U.uAirSun.value as THREE.Vector3, sy = s.y, day = sm(-0.12, 0.12, sy), h = Math.max(d[1], 0);
  const twi = sm(-0.28, -0.02, sy) * (1 - sm(0.02, 0.35, sy));
  const mu = d[0] * s.x + d[1] * s.y + d[2] * s.z, side = Math.pow(Math.max(mu, 0) * 0.5 + 0.5, 4);
  const Z0 = [0.058, 0.05, 0.155], Z1 = [0.13, 0.33, 0.7], ZT = [0.14, 0.18, 0.36], H0 = [0.085, 0.08, 0.175], H1 = [0.66, 0.8, 0.93], HT = [1, 0.5, 0.25];
  const GL = [1, 0.42, 0.28], MO = [0.075, 0.12, 0.225], S0 = [1, 0.36, 0.1], S1 = [1, 0.96, 0.9];
  const up = Math.pow(h, 0.42), glow = twi * side * Math.exp(-h * 9) * 0.6, halo = Math.pow(Math.max(mu, 0), 14) * 0.35 * day * sm(-0.06, 0.01, sy), st = sm(-0.02, 0.3, sy);
  const moon = U.uMoonI.value * (1 - 0.5 * U.uMoonVeil.value) * (1 - day) * (1.3 - h), k = mx(1, 0.6, U.uCloud.value) * (1 + U.uFlash.value * 0.35);
  for (let i = 0; i < 3; i++) {
    const zen = mx(mx(Z0[i], Z1[i], day), ZT[i], twi * 0.6), hor = mx(mx(H0[i], H1[i], day), HT[i], twi * (0.35 + 0.65 * side));
    out[i] = (mx(hor, zen, up) + GL[i] * glow + MO[i] * moon + mx(S0[i], S1[i], st) * halo) * k;
  }
  return out;
}
// directions spread evenly over the upper half of the sky, and the harmonics' values there
const N_DIR = 72, DIRS: V3[] = [], Y9: number[][] = [];
for (let i = 0; i < N_DIR; i++) {
  const y = (i + 0.5) / N_DIR, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  const x = Math.cos(a) * r, z = Math.sin(a) * r; DIRS.push([x, y, z]);
  Y9.push([0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)]);
}
const COS_L = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25];   // (each band after the cosine lobe, over pi)
const _c: V3 = [0, 0, 0]; let last = '';
const GROUND: V3 = [0.56, 0.44, 0.31];   // (what the sand and the growth about send back up, as a linear albedo)
/** The sun, the moon and the sky as they are now (from the same uniforms the sky is drawn with), into L2U. */
export function land2Sky() {
  if (!LOOK2) return;
  const s = U.uAirSun.value as THREE.Vector3, m = U.uAirMoon.value as THREE.Vector3, own = S2U.uS2On.value > 0.5, cloud = own ? S2WX.cloud : U.uCloud.value as number, rain = own ? S2WX.rain : U.uRain.value as number, moonI = U.uMoonI.value as number, night = U.uNight.value as number;
  const key = [s.x, s.y, s.z, m.y, moonI, U.uMoonVeil.value, cloud, U.uFlash.value, night, rain, S2U.uS2On.value, S2WX.wave].map((v) => (v as number).toFixed(4)).join();
  if (key === last) return; last = key;
  const sy = s.y, veil = sm(0.2, 0.95, cloud), day = sm(-0.12, 0.12, sy);
  // the sun: its colour through the air (white high up, orange low down), stronger low down, where it only grazes the
  // ground (the camera opens up for it, as for the sky then: a golden hour, not a dim one), and lost behind full cloud
  // (?film=1 stays with it as it goes down: its light dies away with it, and what is left is the glow of the sky)
  const st = sm(-0.02, 0.3, sy), sk = (own ? 1.28 : 1.08) * mx(own ? 1.98 : 2.1, 1, sm(0.08, 0.55, sy)) * (FILM ? sm(-0.045, 0.045, sy) : sm(-0.06, 0.01, sy)) * (1 - (own ? 0.985 : 0.94) * veil) * (1 - 0.92 * sm(0, 0.35, rain));   // (and no shadows in the rain)
  const S0 = own ? [1, 0.47, 0.11] : [1, 0.36, 0.1], S1 = [1, 0.955, 0.87];   // (on the island a low sun is gold before it is red)
  const sun: V3 = [0, 0, 0]; for (let i = 0; i < 3; i++) sun[i] = lin(mx(S0[i], S1[i], st), 1.6) * sk;
  L2U.uL2Sun.value.set(...sun);
  // the moon (uMoonI has its phase and height in it already); nothing while the shadows are still the sun's
  // (on the island none comes through full cloud, and less while one of its clouds stands before it: no sharp shadows in a storm)
  const mk = moonI * (own ? (1 - 0.97 * veil) * (1 - 0.45 * (U.uMoonVeil.value as number)) : 1 - 0.6 * cloud) * sm(-0.05, -0.14, sy);
  L2U.uL2Moon.value.set(...(own ? [0.056, 0.118, 0.232] : [0.205, 0.25, 0.325]) as V3).multiplyScalar(mk);
  // the sky, a little less blue than it is drawn (a clear, soft shade, not a blue one); under cloud grey, and brighter
  // than its drawn colour alone would make it: the whole sky is then the lamp
  // (the island's own sky, render/sky2.ts, is drawn nearer to how bright it is: under cloud, at dusk and without a moon it
  // needs less help than the old one did, to give the land the light it had — tools/lab/sky-light.ts)
  const high = own ? sm(0.2, 0.55, sy) * (1 - veil) : 0;   // (a clear sky high over the island: its shade on the sand is a cool, light grey beside the warm sun, as in the approved picture)
  const SH = L2U.uL2SH.value, gain = (1 + 0.42 * high) * mx(1, own ? mx(1.55, 1.22, day) : 3.6, veil) * mx(1.25, own ? 1.08 : 1, day) * (1 + (own ? 0.10 * (1 - veil) * sm(-0.03, 0.06, sy) : 1.8 * sm(-0.16, 0.0, sy)) * (1 - sm(0.08, 0.5, sy))); for (const v of SH) v.set(0, 0, 0);
  if (FILM) filmEve(sy, veil);
  // (and with the sun low the shade is warmed by the light all about; on the island it stays cool beside the gold, and its overcast a cool grey)
  const twi = own ? sm(-0.15, -0.04, sy) * (1 - sm(0, 0.1, sy)) * (1 - veil) : 0, gold = sm(-0.06, 0.04, sy) * (1 - sm(0.2, 0.55, sy)) * (1 - veil), sat = mx(0.34, own ? 0.34 : 0.12, veil) + 0.24 * high - (own ? 0.10 * gold : 0), warm = (own ? mx(1.05, 0.93, veil) : 1.05) * (1 + (own ? -0.16 : 0.16) * gold + 0.09 * twi), cool = (own ? mx(0.94, 1.12, veil) : 0.94) * (1 + (own ? 0.17 : -0.2) * gold);
  for (let i = 0; i < N_DIR; i++) {
    skyAirCpu(DIRS[i], _c);
    const r = lin(_c[0]), g = lin(_c[1]), b = lin(_c[2]), l = r * 0.3 + g * 0.55 + b * 0.15, w = gain * 2 * Math.PI / N_DIR;
    for (let k = 0; k < 9; k++) { const q = Y9[i][k] * COS_L[k] * w; SH[k].x += mx(l, r, sat) * q * warm; SH[k].y += mx(l, g, sat) * q * (own ? 1 - 0.015 * gold - 0.05 * twi : 1); SH[k].z += mx(l, b, sat) * q * cool; }
  }
  // (folded so the shader needs only the polynomials of n)
  const K = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274]; for (let k = 0; k < 9; k++) SH[k].multiplyScalar(K[k]);
  const up = skyE(0, 1, 0), q = Math.max(sy, 0) * 0.8;
  L2U.uL2Gnd.value.set(GROUND[0] * (sun[0] * q + up.x), GROUND[1] * (sun[1] * q + up.y), GROUND[2] * (sun[2] * q + up.z));
  // the night kept legible, as the old look has it (airlit.ts nightFill), as light
  L2U.uL2Fill.value.set(...(own ? [0.013, 0.036, 0.080] : [0.074, 0.092, 0.158]) as V3).multiplyScalar(night * (1 - 0.35 * cloud) * (1 - 0.35 * moonI) * (own ? 1 - 0.32 * (1 - moonI) : 1));
}
/** ?film=1: what colour the sky gives the water under a low sun and after it: all of the sky but its zenith, which is what a shallow sea is lit by from
 *  the sides, less what red a few metres of water take. */
function filmEve(sy: number, veil: number) {
  let r = 0, g = 0, b = 0; for (let i = 0; i < 24; i++) { const y = i % 3 ? 0.14 : 0.5, h = Math.sqrt(1 - y * y), a = i * Math.PI / 12; skyAirCpu([Math.cos(a) * h, y, Math.sin(a) * h], _c); r += lin(_c[0]) * 0.74; g += lin(_c[1]) * 0.95; b += lin(_c[2]); }
  r = Math.pow(r, 1 / 2.2); g = Math.pow(g, 1 / 2.2); b = Math.pow(b, 1 / 2.2); const l = Math.max(1e-6, r * 0.3 + g * 0.5 + b * 0.2);
  const k = (x: number) => Math.max(0.3, 1 + (x / l - 1) * 1.5);   // (what comes through a crest is a bright piece of that sky, a cloud or the glow, and not all of it at once: half as far again from white)
  (U as any).uEve.value.set(k(r) + 0.09, k(g) - 0.03, k(b), (1 - sm(0.06, 0.34, sy)) * sm(-0.24, -0.10, sy) * (1 - 0.5 * veil));
}
const _e = new THREE.Vector3();
/** The sky's light on a face turned to (x, y, z): the shader's l2Sky, for the CPU. */
export function skyE(x: number, y: number, z: number) {
  const S = L2U.uL2SH.value; _e.copy(S[0]);
  const P = [0, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y]; for (let k = 1; k < 9; k++) _e.addScaledVector(S[k], P[k]);
  return _e;
}

/* ---------- the shader's side ---------- */
// L2_SH (a define, by tier: quality.ts `shade`): 0 no shadow maps, 1 one cascade, 2 two. The maps are read at an explicit
// level or with no slope, and no sampler is handed to a function (ANGLE/D3D11).
/** How deep the light's cameras look (m), and how far along the light, to and fro from its middle, the near square is read
 *  at all: past that the far one says (render/land-shadow.ts); LOW2: the same with a low sun, which looks down the whole island. */
export const DEPTH2 = 420, NEAR2 = 32, LOW2 = 15;
export const AIRLIT2 = /* glsl */ `
#ifndef AIRLIT2_DEF
#define AIRLIT2_DEF
// (the old colours were made for a light that swallowed them: under this one leaves are a warmer, fuller green, and bark
// a warmer brown)
const vec3 L2_LEAF = vec3(0.93, 1.0, 0.8), L2_BARK = vec3(1.18, 1.08, 1.0);
uniform vec3 uL2Sun; uniform vec3 uL2Moon; uniform vec3 uL2Gnd; uniform vec3 uL2Fill; uniform vec3 uL2SH[9];
uniform mat4 uL2M[2]; uniform vec4 uL2Dir; uniform vec4 uL2T; uniform float uL2Far; uniform vec2 uL2Deep;
#if L2_SH > 0
uniform highp sampler2DShadow uL2Map;
#endif
// (the reef's colours in the open air, so that the wet sand under the last of the water meets the beach's: reef-lit.ts)
const float L2_REEF = 0.8;
vec3 l2Lin(vec3 c){ return pow(max(c, 0.0), vec3(2.2)); }
vec3 l2Enc(vec3 c){ return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 l2Sky(vec3 n){
  return max(uL2SH[0] + uL2SH[1] * n.y + uL2SH[2] * n.z + uL2SH[3] * n.x + uL2SH[4] * (n.x * n.y) + uL2SH[5] * (n.y * n.z)
    + uL2SH[6] * (3.0 * n.z * n.z - 1.0) + uL2SH[7] * (n.x * n.z) + uL2SH[8] * (n.x * n.x - n.y * n.y), vec3(0.0));
}
// (where in the map the far square lies now: for whoever reads it, here and the sea)
float l2FarX(float x){ return (clamp(x, 0.0, 1.0) + uL2Far) / 3.0; }
vec2 l2FarT(){ return vec2(uL2T.w / 3.0, uL2T.w); }
// how much of the light the shadows are drawn from reaches wp: x the share, y how far the maps can say (0: not at all).
// soft: how far toward the light it is looked for (m) — leaves are not to shade themselves leaf by leaf
vec2 l2Shadow(vec3 wp, vec3 n, float soft){
  #if L2_SH > 0
  float side = 1.0 - clamp(dot(n, uL2Dir.xyz), 0.0, 1.0);
  vec3 p0 = wp + n * uL2T.x * (0.6 + 1.6 * side) + uL2Dir.xyz * (uL2T.x * 1.2 + soft);
  vec3 a = (uL2M[0] * vec4(p0, 1.0)).xyz;
  vec2 ea = abs(a.xy * 2.0 - 1.0); float wa = 1.0 - smoothstep(0.86, 0.97, max(ea.x, ea.y));
  float t = uL2T.w;
  #if L2_SH > 1
  vec3 p1 = wp + n * uL2T.y * (0.4 + 1.2 * side) + uL2Dir.xyz * (uL2T.y * 1.2 + soft);
  vec3 b = (uL2M[1] * vec4(p1, 1.0)).xyz;
  vec2 eb = abs(b.xy * 2.0 - 1.0); float wb = 1.0 - smoothstep(0.86, 0.97, max(eb.x, eb.y));
  wa *= 1.0 - smoothstep(0.8, 1.0, abs(a.z - uL2Deep.x) * uL2Deep.y);   // (nor far along the light: with a low sun the near square would look all the way down the island, and all that stands there be drawn into it — land-shadow.ts NEAR)
  a.x = clamp(a.x, 0.0, 1.0) / 3.0; b.x = l2FarX(b.x);   // (side by side in one map: near, far, and the next far one being drawn)
  vec2 ta = l2FarT();
  #else
  vec2 ta = vec2(t);
  #endif
  a.z = min(a.z, 1.0);   // (further down than the light looks, as from high in the air: nothing known to stand in its way)
  // near: a 3 x 3 tent of filtered taps, a little over 4 texels across (no wider apart, or the gaps show as a weave); further: four
  // (each square is read only where it counts: most of a wide picture lies past the near one. By textureGrad with no slope
  // at all, the one read of a shadow map that needs nothing from the pixels beside it: allowed in a branch on D3D11 too)
  ta *= 1.0 + 0.5 * max(uL2Dir.w, 1.0 - smoothstep(0.12, 0.42, uL2Dir.y));   // (under a low sun and the moon the edges a step softer: beside gold, or a lamp's light, a sharp one is a patch cut out; still under two texels from tap to tap)
  #define L2TAP(P, X, Y) textureGrad(uL2Map, vec3((P).xy + vec2(X, Y) * ta, (P).z), vec2(0.0), vec2(0.0))
  float va = 1.0;
  if (wa > 0.0) va = (L2TAP(a, 0.0, 0.0) * 4.0 + (L2TAP(a, 1.15, 0.0) + L2TAP(a, -1.15, 0.0) + L2TAP(a, 0.0, 1.15) + L2TAP(a, 0.0, -1.15)) * 2.0
    + L2TAP(a, 1.15, 1.15) + L2TAP(a, -1.15, 1.15) + L2TAP(a, 1.15, -1.15) + L2TAP(a, -1.15, -1.15)) / 16.0;
  #if L2_SH > 1
  b.z = min(b.z, 1.0);
  float vb = 1.0;
  // (a sun on the horizon looks in under the crowns, where in truth scrub and heaps of leaves stand: what lies low takes the shade a little higher up too, or shavings and shells burn orange on dark sand)
  float lw = 1.0 - smoothstep(0.10, 0.17, uL2Dir.y);
  if (lw > 0.0 && wb > 0.0) { vec3 c = (uL2M[1] * vec4(p1 + vec3(0.0, 0.9, 0.0), 1.0)).xyz; c.x = l2FarX(c.x); c.z = min(c.z, 1.0); vb = mix(1.0, (L2TAP(c, 0.8, 0.8) + L2TAP(c, -0.8, 0.8) + L2TAP(c, 0.8, -0.8) + L2TAP(c, -0.8, -0.8)) * 0.25, lw); va *= vb; }
  if (wa < 1.0 && wb > 0.0) vb *=  (L2TAP(b, 0.6, 0.6) + L2TAP(b, -0.6, 0.6) + L2TAP(b, 0.6, -0.6) + L2TAP(b, -0.6, -0.6)) * 0.25;
  return vec2(mix(vb, va, wa), max(wa, wb) * uL2T.z);
  #else
  return vec2(va, wa * uL2T.z);
  #endif
  #else
  return vec2(1.0, 0.0);
  #endif
}
// the same, and where the maps do not reach, the shade painted as before (fake)
float l2Vis(vec3 wp, vec3 n, float soft, float fake){ vec2 s = l2Shadow(wp, n, soft);
  // (and further off the shade of the clouds, wide, soft and slowly going over the woods: what lies near the camera keeps its sun)
  vec2 q = wp.xz - uL2Dir.xz / max(uL2Dir.y, 0.25) * wp.y; q = q * 0.021 - uS2W * uTime * 0.012;
  float veil = smoothstep(0.50, 0.72, vn2(q) * 0.7 + vn2(q * 2.3 + 9.0) * 0.3) * smoothstep(15.0, 34.0, distance(uCamPos.xz, wp.xz)) * smoothstep(0.12, 0.4, uL2Dir.y) * (1.0 - uL2Dir.w) * uS2On;
  return mix(fake, s.x, s.y) * (1.0 - 0.62 * veil); }
// by night a cold edge on what stands before the moon, where its light only grazes
vec3 l2Edge(vec3 A, vec3 n, vec3 V){ float e = 1.0 - max(dot(n, V), 0.0), b = 0.5 - 0.5 * dot(V, uAirMoon); return uL2Moon * (0.10 + 0.5 * A) * (e * e * e * b * b * 1.6 * (1.0 - smoothstep(0.55, 0.9, n.y))); }
// a resident's own outline by night (robots/acting/material.ts), under the open sky: the moon's edge, and without a moon what the sky
// itself lays on a shoulder or a shell seen aslant. occ: how much of the sky it stands under
vec3 l2Rim(vec3 A, vec3 n, vec3 V, float vm, float occ){
  float e = 1.0 - max(dot(n, V), 0.0), side = 0.5 - 0.5 * dot(normalize(V.xz + 1e-4), normalize(uAirMoon.xz + 1e-4)); e *= e;
  return (uL2Moon * (0.35 + 0.65 * side) * vm * 2.2 + uL2Fill * 3.2) * (0.16 + 0.55 * A) * (e * uNight * occ * occ * smoothstep(-0.45, 0.5, n.y));
}
float l2Amb;   // (the share of the last light worked out that was ambient)
// a leaf under a low sun: gold laid on green at full strength is mustard, and on a pale shrub scorched. To the eye the green
// holds: the sun's strength stays, less of its red; and the side away from it has the cool of the sky
float l2Gold(){ return smoothstep(-0.06, 0.04, uAirSun.y) * (1.0 - smoothstep(0.16, 0.42, uAirSun.y)) * (1.0 - uL2Dir.w); }
vec3 l2LeafSun(vec3 S){ return mix(S, dot(S, vec3(0.3, 0.55, 0.15)) * vec3(0.88, 1.12, 0.50), 0.58 * l2Gold()); }
vec3 l2LeafSky(){ return mix(vec3(1.0), vec3(0.74, 0.92, 1.22), l2Gold()); }
// alb: display space, as every colour here; vis: how much of the sun (or the moon) reaches it; occ: how much of the sky
vec3 airLit2(vec3 alb, vec3 n, vec3 wp, float trans, float vis, float occ){
  vec3 A = l2Lin(alb);
  float nl = dot(n, uAirSun), nm = dot(n, uAirMoon), vs = mix(vis, 1.0, uL2Dir.w), vm = mix(1.0, vis, uL2Dir.w);
  float lf = smoothstep(0.2, 0.5, trans);
  vec3 key = mix(uL2Sun, l2LeafSun(uL2Sun), lf) * (max(nl, 0.0) * A + trans * 0.55 * max(-nl, 0.0) * A * vec3(1.15, 1.2, 0.7)) * vs
           + uL2Moon * A * (max(nm, 0.0) + trans * 0.4 * max(-nm, 0.0)) * vm;
  vec3 amb = A * (l2Sky(n) + uL2Gnd * (0.5 - 0.5 * n.y)) * mix(vec3(1.0), l2LeafSky(), lf) * occ + (A + 0.035) * uL2Fill * (0.75 + 0.25 * n.y) * mix(0.6, 1.0, occ);
  vec3 lm = l2Lamps(A, wp, n);   // (the lamps, the fires: render/fire2-light.ts)
  vec3 c = key + amb + lm, V = normalize(uCamPos - wp); float nv = max(dot(n, V), 0.0), wt = s2Wet();
  c += l2Edge(A, n, V) * vm * occ;
  // in the rain everything out under the sky has a skin of water: the sky lies in it, most at a slant, and in the low
  // places of level ground it stands
  if (wt > 0.0) {
    vec3 r = reflect(-V, n); float lie = smoothstep(0.75, 0.97, n.y), pud = mix(0.7, 0.35 + 0.35 * smoothstep(0.40, 0.66, vn2(wp.xz * 0.55) * 0.65 + vn2(wp.xz * 2.3) * 0.35), lie);
    float e = 1.0 - nv; vec3 up = s2Air(normalize(vec3(r.x, abs(r.y) + 0.05, r.z)));
    c += up * (0.03 + 0.42 * e * e * e * e) * pud * smoothstep(-0.15, 0.35, r.y) * smoothstep(0.35, 0.9, occ) * wt;
  }
  l2Amb = dot(amb, vec3(0.3, 0.55, 0.15)) / max(dot(c, vec3(0.3, 0.55, 0.15)), 1e-5);
  return l2Enc(c);
}
// a sheen on it: the sun's glint (GGX) and the sky in it, by its roughness. Added to a colour from airLit2
vec3 l2Sheen(vec3 col, vec3 n, vec3 wp, float rough, float k, float vis, float occ){
  vec3 V = normalize(uCamPos - wp), L = mix(uAirSun, uAirMoon, uL2Dir.w), H = normalize(V + L), r = reflect(-V, n);
  float nv = max(dot(n, V), 0.03), nl = max(dot(n, L), 0.0), nh = max(dot(n, H), 0.0), a = rough * rough, a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.14159 * d * d), kv = (rough + 1.0) * (rough + 1.0) * 0.125;
  float G = 0.25 / ((nv * (1.0 - kv) + kv) * (nl * (1.0 - kv) + kv)), F = 0.04 + 0.96 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
  vec3 s = mix(uL2Sun, uL2Moon, uL2Dir.w) * 3.14159 * min(D * G * F, 6.0) * nl * vis;
  // (the sky it mirrors: sharp when smooth, the soft sky of the harmonics when rough; below the horizon, the ground)
  vec3 sky = mix(l2Lin(skyAir(vec3(r.x, max(r.y, 0.02), r.z), -1.0)), l2Sky(r), smoothstep(0.25, 0.7, rough));
  sky = mix(uL2Gnd, sky, smoothstep(-0.25, 0.25, r.y));
  float fe = 0.04 + (max(1.0 - rough, 0.04) - 0.04) * pow(1.0 - nv, 5.0);
  return l2Enc(l2Lin(col) + (s + sky * fe * occ) * k);
}
float l2Alpha(){ return 1.0 - 0.96 * clamp(l2Amb, 0.0, 1.0); }   // (read by the finish: how much of this pixel its occlusion may take)
#endif
`;

/* ---------- the materials it is on ---------- */
/** The plants (instanced, by the thousand) that the shadow maps gather for themselves — all of them, whichever a camera
 *  sees: ocean/plant-cull.ts standOf —, the material they cast by, and the coarser shapes they cast with close by, if there
 *  is one. (Not in userData: three.js writes that out as text whenever a mesh is copied.) */
export const look2Plants = new WeakMap<THREE.Object3D, { mat: THREE.ShaderMaterial; lo?: THREE.BufferGeometry }>();
/** A sea's plants for the shadows far off, whatever is drawn of them now: each about a place, its shape for that, its
 *  material and where it stands (m, from o on); ver goes up when one is felled, or grows. By the sea's group. */
export interface FarPlants { ver: number; each(x: number, z: number, r: number, put: (geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, m: ArrayLike<number>, o: number) => void): void }
export const look2Far = new WeakMap<THREE.Object3D, FarPlants>();
/** Materials that only the new look has (main.ts prepareShaders makes their stand-ins without the world's chance). */
export const look2Own = new WeakSet<THREE.Material>();
/** What goes about, with all it carries: the residents. Not in the shadows that are kept. */
export const look2Movers = new WeakSet<THREE.Object3D>();
/** Today's shapes that a made model stands in for (render/models2.ts): there as ever for whoever reads them, drawn by nobody
 *  and casting nothing. And what is to be done just before anyone gathers what casts. */
export const look2Gone = new WeakSet<THREE.Object3D>();
export const look2Before: (() => void)[] = [];
export type Cast = { frag?: string; shared?: boolean };
const all = new Set<THREE.ShaderMaterial>(); let level = 0;
/** Puts the new light's uniforms on a material (whose shader takes AIRLIT2 in), and how it casts its shadow: `cast`
 *  absent: it casts none; frag: what of it lets the light by (leaf edges), as GLSL ending in a `discard` or not. */
export function look2Mat(m: THREE.ShaderMaterial, cast?: Cast): THREE.ShaderMaterial {
  Object.assign(m.uniforms, L2U); m.defines = { ...(m.defines || {}), L2_SH: level };
  if (cast) m.userData.l2Cast = cast;
  all.add(m); const off = () => { all.delete(m); m.removeEventListener('dispose', off); }; m.addEventListener('dispose', off);
  return m;
}
export const look2Level = () => level;
export function setLook2Level(n: number) {
  if (n === level) return; level = n;
  for (const m of all) { m.defines.L2_SH = n; m.needsUpdate = true; }
}
/** Of the objects given (material → one thing drawn with it), one of each distinct shader the new look has, as it would be
 *  at the other levels: for compiling them ahead, so a tier that changes mid-stream has its shaders ready. The copies are
 *  to be kept (three.js lets a program go with the last material that uses it). */
export function look2Others(seen: Map<THREE.Material, THREE.Object3D>): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], had = new Set<string>();
  quietIds(() => {
    for (const [m, o] of seen) {
      const s = m as THREE.ShaderMaterial; if (!all.has(s)) continue;
      const inst = (o as THREE.InstancedMesh).isInstancedMesh ? ((o as THREE.InstancedMesh).instanceColor ? 'c' : 'i') : '';
      const k = s.vertexShader.length + inst + s.fragmentShader + JSON.stringify(s.defines) + s.side + s.alphaToCoverage; if (had.has(k)) continue; had.add(k);
      for (const n of [0, 1, 2]) if (n !== level) {
        const c = new THREE.ShaderMaterial({ uniforms: s.uniforms, defines: { ...s.defines, L2_SH: n }, vertexShader: s.vertexShader, fragmentShader: s.fragmentShader, transparent: s.transparent, side: s.side, alphaToCoverage: s.alphaToCoverage, depthWrite: s.depthWrite });
        const im = o as THREE.InstancedMesh; let p: THREE.Mesh;
        if (im.isInstancedMesh) { const q = new THREE.InstancedMesh(im.geometry, c, 1); if (im.instanceColor) q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); p = q; }   // (one of them is enough for its shader)
        else { p = o.clone(false) as THREE.Mesh; p.material = c; p.visible = true; }
        out.push(p);
      }
    }
  });
  return out;
}
