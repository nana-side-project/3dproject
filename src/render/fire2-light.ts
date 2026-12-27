// The light of the island's fires, look 2 (render/look.ts): the evening fire, what a pot is fired over, and the oil lamp.
// The old look's fire is a term of lamp() (render/common.ts) set by eye in display colours: with the new light it burnt the
// sand white for metres round and lit everything evenly. This one is added up as light:
//  - it falls off with the square of the distance, from flames as wide as they are; close by it is eased off, as a camera
//    set for the faces round the fire would have it, so sand, stones and pale shells keep their colour;
//  - what stands round the fire — the residents, and trunks, posts and stones near it — throws a soft shadow away from it,
//    worked out from its place and size alone (a column with a round top each): no map, no texture;
//  - it flickers by the island's own clock (robots/fire2.ts).
// One function for all: fire2(wp, n) is the light on a face; l2Lamps(A, wp, n) is what a surface of albedo A (linear) sends
// back of all the lamps together. The ground (light2.ts airLit2), the made models (models2-mat.ts) and the residents
// (acting/material.ts) call l2Lamps; whatever still calls lamp() gets the same fire, in display colours.
// Nothing here makes anything of three's that has an id.
import * as THREE from 'three';

/** How many things can throw a shadow away from the fire: the four residents, then what stands nearest. */
export const F2_N = 18;
const v4 = () => new THREE.Vector4(0, -100, 0, 0);
/** How many trunks and posts throw a shadow in Lantern's light, and how far that reaches (m). */
export const C2_N = 10, C2_R = 9;
export const F2U = {
  uF2: { value: v4() },                                                // the middle of the flames, and their strength (0: out)
  uF2S: { value: new THREE.Vector4(0.16, 0, 0, 0) },                   // x: half the flames' width (m), for how soft the shadows are; y: how many throw one; z: the ground's height there
  uF2O: { value: Array.from({ length: F2_N }, v4) },                   // each: its middle, and its half width
  uF2P: { value: Array.from({ length: F2_N }, () => new THREE.Vector2(1, 0)) },   // half width over half height, and how much it keeps out
  uF2L: { value: v4() },                                               // the oil lamp's flame, and its strength
  // Lantern's light on its way through the dark (robots/lamp2.ts): the lamp, and its strength; which way it shines; what stands in it (x, z, half width, height of its top)
  uF2C: { value: v4() }, uF2D: { value: new THREE.Vector4(0, 0, 1, 0) }, uF2T: { value: Array.from({ length: C2_N }, v4) },
};
const HEAD = /* glsl */ `uniform vec4 uF2; uniform vec4 uF2S; uniform vec4 uF2O[${F2_N}]; uniform vec2 uF2P[${F2_N}]; uniform vec4 uF2L; uniform vec4 uF2C; uniform vec4 uF2D; uniform vec4 uF2T[${C2_N}];`;

/** No fire (a sea without the island is entered: main.ts). */
export function fire2Out() { F2U.uF2.value.w = 0; F2U.uF2L.value.w = 0; F2U.uF2C.value.w = 0; }
/** Before lamp() in render/common.ts. */
export const FIRE2 = /* glsl */ `
${HEAD}
// how much of the fire reaches wp past what stands round it
float fire2Vis(vec3 wp){
  // (the ring of stones round it: a low, uneven shade on the ground just outside)
  vec3 g = wp - uF2.xyz; float q = length(g.xz), v = 1.0 - 0.55 * smoothstep(0.46, 0.56, q) * (1.0 - smoothstep(0.62, 0.98, q)) * (1.0 - smoothstep(uF2S.z + 0.03, uF2S.z + 0.10, wp.y)) * (0.68 + 0.32 * cos(atan(g.z, g.x) * 9.0));
  int m = int(uF2S.y + 0.5);
  for (int i = 0; i < ${F2_N}; i++) {
    if (i >= m) break;
    // (seen in plan: how far along the way to the fire it stands, and by how much that way misses it; below its middle it is
    // as wide down to the ground, so the shadow begins at its feet, above it draws in like an egg)
    vec4 O = uF2O[i]; vec3 o = O.xyz - wp, d = uF2.xyz - wp; float LL = max(dot(d.xz, d.xz), 1e-4), k = dot(o.xz, d.xz) / LL; if (k <= 0.0 || k >= 1.0) continue;
    vec3 r = d * k - o; r.y = max(r.y * uF2P[i].x, 0.0);
    float L = sqrt(LL), b = k * L, pen = O.w * 0.2 + uF2S.x * b / max(L - b, 0.25);
    // (its own near side is not in its own shadow: only from about its middle on)
    v *= 1.0 - uF2P[i].y * (1.0 - smoothstep(O.w - pen, O.w + pen * 0.8, length(r))) * mix(min(1.0, O.w / pen), min(1.0, O.w * O.w / (pen * pen)), min(uF2P[i].x * 2.0, 1.0)) * smoothstep(0.25, 0.95, b / O.w) * smoothstep(1.0, 0.9, k);
  }
  return v;
}
// the fires' light on a face at wp turned to n (linear, white albedo)
vec3 fire2(vec3 wp, vec3 n){
  vec3 c = vec3(0.0);
  vec3 d = uF2.xyz - wp; float d2 = dot(d, d);
  if (uF2.w > 0.002 && d2 < 484.0) {
    float r = sqrt(d2), nl = max((dot(n, d) / max(r, 1e-3) + 0.28) / 1.28, 0.0), far = 1.0 - d2 / 484.0;
    float e = uF2.w * 2.0 / (0.5 + d2 * (1.0 + 0.012 * d2)) * far * far;
    e *= nl * fire2Vis(wp) + 0.05;   // (and a little from all about: what the sand and the faces round it send on)
    e = e / (1.0 + 0.95 * e);        // (eased off close by: no white-out)
    c = mix(vec3(1.0, 0.37, 0.095), vec3(1.0, 0.44, 0.13), smoothstep(0.05, 0.7, e)) * e;
    c *= mix(0.22, 1.0, smoothstep(0.10, 0.40, length(d.xz)));   // (what lies in the fire is black with it)
  }
  d = uF2L.xyz - wp; d2 = dot(d, d);
  if (uF2L.w > 0.002 && d2 < 16.0) {
    float e = uF2L.w * 0.32 / (0.08 + d2) * (max((dot(n, d) / max(sqrt(d2), 1e-3) + 0.3) / 1.3, 0.0) + 0.06) * (1.0 - d2 / 16.0);
    c += vec3(1.0, 0.52, 0.19) * e / (1.0 + 1.1 * e);
  }
  return c;
}
// Lantern's lamp: a wide, soft cone ahead of it, warm, that falls on what stands there and lays the shadows of trunks away
// from it. Outside its reach and its cone a pixel is done after a few sums; the trunks (uF2D.w of them) are looked at within
// it alone. An upright column each, seen in plan: the light passes over a stump lower than its way.
vec3 cone2(vec3 wp, vec3 n){
  vec3 d = uF2C.xyz - wp; float d2 = dot(d, d);
  if (uF2C.w < 0.002 || d2 > ${(C2_R * C2_R).toFixed(1)}) return vec3(0.0);
  float r = sqrt(d2); vec3 l = d / max(r, 1e-3); float c = -dot(l, uF2D.xyz), k = smoothstep(0.30, 0.88, c) * (0.45 + 0.55 * smoothstep(0.80, 0.99, c));
  if (k <= 0.0) return vec3(0.0);
  float e = uF2C.w * k * 2.3 / (0.7 + 0.42 * d2), far = 1.0 - d2 / ${(C2_R * C2_R).toFixed(1)}; e *= far * far * smoothstep(0.25, 0.8, r) * max((dot(n, l) + 0.22) / 1.22, 0.0);
  int m = int(uF2D.w + 0.5); float LL = max(dot(d.xz, d.xz), 1e-4), L = sqrt(LL);
  for (int i = 0; i < ${C2_N}; i++) {
    if (i >= m) break;
    vec4 O = uF2T[i]; vec2 o = O.xy - wp.xz; float q = dot(o, d.xz) / LL; if (q <= 0.0 || q >= 1.0) continue;
    float b = q * L, pen = O.z * 0.12 + 0.05 * b / max(L - b, 0.3);
    e *= 1.0 - (1.0 - smoothstep(O.z - pen, O.z + pen, length(d.xz * q - o))) * smoothstep(0.3, 1.0, b / O.z) * smoothstep(0.05, -0.05, wp.y + d.y * q - O.w);
  }
  e = e / (1.0 + 0.8 * e);   // (eased off close by, as the fire is)
  return vec3(1.0, 0.70, 0.35) * e;
}
// (by the fire the little lights the residents carry count for little)
float fire2Near(vec3 wp){ vec3 d = uF2.xyz - wp; return min(uF2.w * 2.5, 1.0) * exp(-dot(d, d) * 0.05); }
`;
/** After it: every lamp but the fires (lamp0), decoded from the display colours it was set in, and the fires. */
export const LAMPS2 = /* glsl */ `
vec3 lamp(vec3 alb, vec3 wp, vec3 n){ return lamp0(alb, wp, n) + alb * pow(max(fire2(wp, n), 0.0), vec3(1.0 / 2.2)); }
// what comes back of all the lamps from a surface of (linear) albedo A. The drone's lamp and the residents' lights were set
// by eye in display colours: their strength made linear with a softer curve, so a pool of light fades out as far as it did,
// their hue kept between the two.
vec3 l2Lamps(vec3 A, vec3 wp, vec3 n){
  vec3 lm = lamp0(vec3(1.0), wp, n); float lk = 0.0;
  // (the drone's pool goes with the moon: near white, it lay brown on the sand in every shadow the moon threw)
  vec3 sd = wp - uSpot.xyz; lm = max(lm + vec3(-0.44, -0.23, 0.04) * uSpot.w * exp(-dot(sd.xz, sd.xz) * 0.014) * (1.0 - smoothstep(4.0, 14.0, abs(sd.y))) * (0.35 + 0.65 * max(n.y, 0.0)), 0.0); lk = max(max(lm.r, max(lm.g, lm.b)), 1e-4);
  return A * (pow(lm / lk, vec3(1.35)) * pow(lk, 1.6) * 0.55 + fire2(wp, n) + cone2(wp, n) * (1.0 - 0.8 * fire2Near(wp)));
}
`;
