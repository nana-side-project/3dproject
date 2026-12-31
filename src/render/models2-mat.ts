// How the made models (public/models/*.glb) are lit and drawn on the residents' island, look 2 only: what the model kit's
// own stage does (art/kit/stage/material.js), in the island's light (light2.ts), haze, shadows and soft shade (open2.ts).
//  - One text for all, cut to size by defines: a material of the kit is a handful of numbers and two pictures, so there are
//    few materials and fewer shaders. Textures read: two of its own, the shadow map, two of the soft shade, and what
//    render/common.ts carries for the sky and the cave (tools/lab/models2-look.cjs counts them: sixteen at most, Windows).
//  - In the file: colour (linear), _ao (which way a point is open, and how much), _nb (how much ground it sees, and its
//    neighbours' colour), _sway (how freely it moves), _pbr. Pictures are read at their own slopes outside any branch.
//  - Everything is drawn as instances, one or many. The instance colour is not a colour: r how far it is seen through
//    (ocean/ghost.ts), g how far this level has come in and b how far it has gone out. For the moment that takes (models2.ts)
//    two levels share the pixels between them by one fixed screen, so no place is drawn twice or left open, and nothing jumps.
import * as THREE from 'three';
import { mat } from './common';
import { AIRLIT } from './airlit';
import { AIRLIT2, look2Mat, look2Own, quietIds } from './light2';
import { OPEN2 } from './open2';
import { REEF_LIT2 } from './reef-lit';
import { LEAF_EDGE } from './leaf-edge';
import { GHOST_FS, GHOST_VS } from '../ocean/ghost';


/** What a piece of a model is made of, as its file says. */
/** For meshes of one's own drawn by metres (robots/built2.ts, render/reef2.ts): over how much of the distance two levels share the pixels; how much nearer things count through the lens. */
export const BLEND = 0.16, M2ZOOM = { value: 1 };
export interface Stuff {
  name: string; map: THREE.Texture | null; nrm: THREE.Texture | null; rmap: THREE.Texture | null; emap: THREE.Texture | null;
  ns: number; rough: number; spec: number; trans: number; tri: number; both: boolean; cut: number;
  nb: boolean; sway: boolean; pbr: boolean; edge?: boolean;   // (edge: its leaves' outlines are cut by the shader, leaf-edge.ts)
}
/** How a use of it differs from standing about on land.
 *  water: it may be under the sea (render/reef-lit.ts: lit as the reef is, there and out of the water).
 *  plant: it can be seen through when it stands before a resident being watched (ocean/ghost.ts).
 *  tint: its colour times this (linear). motion: GLSL of your own, before it is placed: `p` (vec3) and `nrm` may be changed;
 *  head: what that needs declared (the file's own attributes are lower case: _afin). uniforms: for those.
 *  raw: for an InstancedMesh of your own, whose instance colour means something else (no levels are blended then).
 *  gain: for look 2's lit reef and such: display-space strength of the colour under water. */
export interface Use { water?: boolean; plant?: boolean; tint?: THREE.Color; motion?: string; head?: string; uniforms?: Record<string, { value: unknown }>; raw?: boolean; key?: string }

// the wind: how a plant bends as a whole (b), as the island's old plants did (ocean/shore.ts, ocean/forest.ts); size: its
// height (m); o: where it stands
const BEND = /* glsl */ `
vec2 m2Bend(vec2 o, float size, float b){
  float ph = o.x * 0.37 + o.y * 0.23, wk = clamp(uWind.z / 10.0, 0.0, 1.8), s = min(size, 9.0);
  return b * (vec2(sin(uTime * 1.1 + ph), cos(uTime * 0.9 + ph * 1.7)) * (0.012 + 0.0045 * s) * (0.8 + 1.4 * wk)
    + uWind.xy * wk * wk * (0.015 + 0.014 * s) * (0.72 + 0.28 * sin(uTime * 1.5 + ph)));
}`;
const VS = /* glsl */ `
${GHOST_VS}
${BEND}
uniform float uM2Zoom;
attribute vec4 color; attribute vec4 _ao;
#ifdef M_NB
attribute vec4 _nb; varying vec4 vNB;
#endif
#ifdef M_SWAY
attribute vec4 _sway;
#endif
#ifdef M_PBR
attribute vec4 _pbr; varying vec4 vPbr;
#endif
#ifdef M_TRI
varying vec3 vLP; varying vec3 vLN; varying mat3 vRot;
#else
varying vec2 vUv;
#endif
varying vec3 vWp; varying vec3 vEye; varying vec3 vN; varying vec3 vCol; varying vec4 vAO; varying vec3 vLv;
#ifdef M_FOOT
varying float vFoot;
#endif
/*HEAD*/
void main(){
  mat4 mm = modelMatrix;
  #ifdef USE_INSTANCING
  mm = mm * instanceMatrix;
  #endif
  vec3 p = position, nrm = normal;
  #ifdef M_TRI
  vLP = p; vLN = nrm;
  #else
  vUv = uv;
  #endif
  /*MOTION*/
  #ifdef M_FOOT
  // (a trunk runs out into the ground, in ridges between its roots: it does not stand on it like a post)
  { float f = 1.0 - smoothstep(-0.02, 0.055, p.y); p.xz += normalize(nrm.xz + 1e-4) * f * f * (0.010 + 0.007 * sin(atan(nrm.z, nrm.x) * 5.0 + mm[3].x)); }
  #endif
  mat3 m3 = mat3(mm); vec3 s2 = vec3(dot(m3[0], m3[0]), dot(m3[1], m3[1]), dot(m3[2], m3[2]));
  vec4 w = mm * vec4(p, 1.0); vec3 o = mm[3].xyz;
  #ifdef M_TRI
  vRot = mat3(m3[0] / sqrt(s2.x), m3[1] / sqrt(s2.y), m3[2] / sqrt(s2.z));   // (its axes in the world, for the bumps)
  #endif
  #ifdef M_SWAY
  { // (the kit's flutter of each leaf, art/kit/stage/material.js; harder as it blows)
    float f = _sway.x, q = _sway.y * 6.283, wk = clamp(uWind.z / 10.0, 0.0, 1.8);
    float g = sin(uTime * 0.9 + w.x * 1.1 + w.z * 0.8) * 0.6 + sin(uTime * 0.37 + w.x * 0.5) * 0.4, t = sin(uTime * (1.7 + _sway.y * 1.6) + q);
    w.xyz += (vec3(0.55, 0.10, -0.25) * (0.010 * g * f + 0.007 * t * f) + vec3(-0.2, 0.75, 0.3) * 0.0075 * f * sin(uTime * (2.1 + _sway.y) + q * 3.0)) * (0.7 + 0.9 * wk);
    w.xz += m2Bend(o.xz, sqrt(s2.y), _sway.z);
  }
  #endif
  #ifdef M_FOOT
  vFoot = w.y - o.y;
  #endif
  vWp = w.xyz; vEye = w.xyz - uCamPos; vN = normalize(m3 * (nrm / s2)); vCol = color.rgb * 4.0;   // (stored at a quarter: models2.ts)
  #ifdef M_LEAF
  #if defined(M_PLANT) && defined(M_LEAF) && defined(USE_INSTANCING)
  // (no two plants of a kind quite the same green, by where they stand: one yellower and light, its neighbour deep and cool)
  { vec2 h = fract(sin(vec2(dot(o.xz, vec2(12.71, 31.17)), dot(o.xz, vec2(26.95, 18.33)))) * 437.585); vCol *= mix(vec3(0.72, 0.86, 0.90), vec3(1.16, 1.03, 0.84), h.x) * (0.86 + 0.22 * h.y); }
  #endif
  vAO = vec4(m3 * (_ao.xyz - 0.5) / sqrt(s2.y), _ao.w);
  #else
  vAO = vec4(normalize(m3 * (_ao.xyz * 2.0 - 1.0) + 1e-5), _ao.w);
  #endif
  #ifdef M_NB
  vNB = _nb;
  #endif
  #ifdef M_PBR
  vPbr = _pbr;
  #endif
  vLv = vec3(1.0, 0.0, 0.0);
  #if defined(M_SWAY) && defined(M_LEAF)
  vLv.z = _sway.y;   // (each leaf's own number)
  #endif
  #ifdef M_RAW
  vGh = 0.0;
  #else
  ghostVs();
  #ifdef USE_INSTANCING_COLOR
  // (up to 1: how far in, how far out. More: metres, where it comes in and goes out, over BLEND of them)
  { float d = distance(uCamPos, o) * uM2Zoom; vec2 b = instanceColor.gb, k = clamp((d / max(b, vec2(1e-3)) - 1.0) / ${BLEND.toFixed(3)}, 0.0, 1.0);
    vLv.xy = vec2(b.x > 1.5 ? k.x : b.x > 0.0 ? b.x : 1.0, b.y > 1.5 ? k.y : b.y); }
  #endif
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FS = /* glsl */ `
${GHOST_FS}
#ifdef M_MAP
uniform sampler2D tM2;
#endif
#ifdef M_NRM
uniform sampler2D tM2n;
#endif
#ifdef M_RMAP
uniform sampler2D tM2r;
#endif
#ifdef M_EMAP
uniform sampler2D tM2e;
#endif
uniform vec4 uM2; uniform vec4 uM2b; uniform vec3 uM2Tint;   // (uM2: roughness, shine, light let through, how strong its bumps are; uM2b.x: a three-sided picture's size, y: where its cut-out edge is)
varying vec3 vWp; varying vec3 vEye; varying vec3 vN; varying vec3 vCol; varying vec4 vAO; varying vec3 vLv;
#ifdef M_FOOT
varying float vFoot;
#endif
#ifdef M_NB
varying vec4 vNB;
#endif
#ifdef M_PBR
varying vec4 vPbr;
#endif
#ifdef M_TRI
varying vec3 vLP; varying vec3 vLN; varying mat3 vRot;
#else
varying vec2 vUv;
#endif
#ifdef M_EDGE
${LEAF_EDGE}
#endif
void main(){
  // (interleaved gradient noise: a screen whose steps are fine and even, the same for both levels)
  float scr = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  #if defined(M_SWAY) && defined(M_LEAF)
  // (leaves come and go one by one, each as a whole: a screen of dots over a bush close by was a net drawn over the picture)
  scr = fract(vLv.z * 61.0 + 0.137) * 0.94 + scr * 0.06;
  #endif
  bool gone = scr >= vLv.x || scr < vLv.y; float cov = 1.0;
  #if defined(M_PLANT) && !defined(M_LEAF)
  // (a plant's wood, where the picture's edges are smoothed: no dots. The new shape comes over the old one, which stays whole until it has;
  // then the old one goes. They lie all but in one place, so only what one has and the other has not is ever half there)
  if (uA2C > 0.5) { cov = min(clamp(vLv.x * 2.0, 0.0, 1.0), clamp(2.0 - vLv.y * 2.0, 0.0, 1.0)); gone = cov < 0.02; }
  #endif
  #ifdef M_PLANT
  // (one that steps out of the lens's way: its leaves first, one by one, and then in a moment its wood. Both at once left
  // leaves hanging in the air about branches of dots)
  #ifdef M_LEAF
  gone = gone || (vGh > 0.0 && 1.0 - vGh * 1.5 <= scr);
  #else
  { float k = clamp(1.0 - (vGh - 0.68) * 5.5, 0.0, 1.0); if (uA2C > 0.5) { cov *= k; gone = gone || cov < 0.02; } else gone = gone || (vGh > 0.0 && k <= scr); }
  #endif
  #endif
  vec3 ng = normalize(vN); float face = 1.0;
  #ifdef M_BOTH
  face = gl_FrontFacing ? 1.0 : -1.0; ng *= face;
  #endif
  vec3 n = ng, A = vCol * uM2Tint; float rough = uM2.x, alpha = 1.0;
  #ifdef M_TRI
  vec3 q = vLP * uM2b.x, k = pow(abs(normalize(vLN)), vec3(4.0)); k /= k.x + k.y + k.z;
  #ifdef M_MAP
  A *= (texture2D(tM2, q.zy, -0.6) * k.x + texture2D(tM2, q.xz, -0.6) * k.y + texture2D(tM2, q.xy, -0.6) * k.z).rgb;
  #endif
  #ifdef M_NRM
  { vec2 a = texture2D(tM2n, q.zy, -0.7).xy * 2.0 - 1.0, b = texture2D(tM2n, q.xz, -0.7).xy * 2.0 - 1.0, c = texture2D(tM2n, q.xy, -0.7).xy * 2.0 - 1.0;
    n = normalize(ng + vRot * (vec3(0.0, a.y, a.x) * k.x + vec3(b.x, 0.0, b.y) * k.y + vec3(c.x, c.y, 0.0) * k.z) * uM2.w); }
  #endif
  #else
  #ifdef M_MAP
  vec4 t = texture2D(tM2, vUv, -0.6);
  #ifdef M_EDGE
  vec3 lf = leafAt(vUv); alpha = leafCover(lf.z, fwidth(lf.z)); gone = gone || alpha < mix(0.5, 0.02, uA2C); alpha = mix(1.0, alpha, uA2C);
  #endif
  #ifdef M_PBR
  A *= mix(vec3(1.0), t.rgb, vPbr.w);
  #else
  A *= t.rgb;
  #endif
  #ifdef M_FOOT
  // (bark, as one walks by it: its cracks darker than the photograph has them and its plates paler, the whole of it in broad patches; grey
  // crusts of lichen, and moss on the side away from the sun, thick at the foot. nearB: further off only the patches are left)
  float nearB = 1.0 - smoothstep(8.0, 24.0, length(vEye));
  { float big = texture2D(tM2, vUv * vec2(0.27, 0.21) + 0.37).g - 0.53; A *= clamp(1.0 + (t.g - 0.53) * 2.6 * nearB + big * 1.7, 0.4, 1.8) * 1.12;
    vec2 q = vec2(vWp.x * 0.8 + vWp.z * 0.6, vWp.y * 0.8); float fine = (t.g - 0.53) * 1.2, wide = vn2(q * 2.3 + 3.0), up = 1.0 - smoothstep(0.3, 2.6, vFoot);
    A = mix(A, vec3(0.30, 0.31, 0.25) * (1.0 + fine), 0.55 * smoothstep(0.60, 0.72, wide * 0.6 + vn2(q * 8.0) * 0.4 + fine * 0.4));
    A = mix(A, vec3(0.060, 0.082, 0.022) * (1.0 + fine * 1.5), 0.8 * smoothstep(0.52, 0.74, vn2(q * 1.7 + 11.0) * 0.45 + up * 0.32 + max(-ng.z, 0.0) * 0.16 + ng.y * 0.10 - fine * 0.3)); }
  // (earth thrown up on it by the rain, by an uneven line, deepest where it goes in)
  { float e = vFoot + 0.07 * sin(vWp.x * 17.0 + vWp.y * 5.0) * sin(vWp.z * 15.0 + 1.7) + 0.05 * sin(vWp.x * 41.0 - vWp.z * 37.0) - 0.4 * (0.85 - t.g);
    A = mix(A, vec3(0.034, 0.023, 0.014) + A * 0.12, 0.94 * (1.0 - smoothstep(0.03, 0.34, e)) + 0.45 * smoothstep(0.03, 0.34, e) * (1.0 - smoothstep(0.1, 0.9, e))); }
  #endif
  #ifdef M_CUT
  { float ed = (t.a - uM2b.y) / max(fwidth(t.a), 1e-3) + 0.5; alpha = clamp(ed, 0.0, 1.0); gone = gone || alpha < mix(0.5, 0.02, uA2C); alpha = mix(1.0, alpha, uA2C); }
  #endif
  #endif
  #ifdef M_NRM
  { vec3 m = texture2D(tM2n, vUv, -0.7).xyz * 2.0 - 1.0; m.xy *= uM2.w;
    #ifdef M_FOOT
    m.xy *= 1.0 + 0.9 * nearB;
    #endif
    vec3 q0 = dFdx(vEye), q1 = dFdy(vEye); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv); vec3 q1p = cross(q1, ng), q0p = cross(ng, q0);
    vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float det = max(dot(T, T), dot(B, B)), sc = det > 0.0 ? inversesqrt(det) : 0.0;
    n = normalize((T * m.x + B * m.y) * sc * face + ng * m.z); }
  #endif
  #endif
  #ifdef M_PBR
  rough = clamp(vPbr.x * 1.25, 0.05, 1.0);
  #ifdef M_RMAP
  rough *= mix(1.0, texture2D(tM2r, vUv).g, vPbr.w);
  #endif
  #endif
  #ifdef M_LEAF
  // (no two leaves alike: dark old ones, a few young and pale. And a leaf bends, as its flat shape does not: its light goes partly by the
  // way the crown is open there, so a tree is seen as a round thing in soft layers and not as cut card)
  { float own = fract(vLv.z * 23.7 + 0.31), o2 = fract(vLv.z * 91.3 + 0.17); A *= mix(vec3(0.70, 0.76, 0.74), vec3(1.16, 1.10, 0.98), own) * mix(vec3(1.0), vec3(1.32, 1.12, 0.72), smoothstep(0.86, 1.0, o2));
    n = normalize(n + normalize(vAO.xyz + vec3(0.0, 0.02, 0.0)) * 0.55); }
  #endif
  vec4 opA = open2At(vWp + ng * 0.25);
  if (gone) discard;
  #ifdef M_GLOW
  gl_FragColor = vec4(fogIt(l2Enc(A * uM2.y), vWp), 1.0);
  #else
  // how the light of the whole sky comes to it: straight (V, from the side bn), up from the ground (g) and back from its
  // own neighbours (nb) — worked out by the kit for each point, in the model alone; what else stands about: open2
  vec3 bn, nb = vec3(0.0); float V, g; float all = open2Face(opA, ng);
  #ifdef M_LEAF
  V = clamp(vAO.w + dot(vAO.xyz, n), 0.0, 1.0); bn = normalize(vAO.xyz * 2.5 + n * 0.5 + vec3(0.0, 0.15, 0.0)); g = 0.5 - 0.5 * n.y;
  #ifdef M_NB
  g *= vNB.x; nb = vNB.yzw * vNB.yzw;
  #endif
  { float d = max(0.0, V - 0.08 - all * (0.62 + 0.38 * n.y)); V -= d; nb += d * vec3(0.05, 0.09, 0.03); }
  #else
  bn = normalize(vAO.xyz); V = vAO.w; g = 0.5 - 0.5 * n.y;
  #ifdef M_NB
  g = vNB.x; nb = vNB.yzw * vNB.yzw;
  #endif
  { float tilt = 0.5 * dot(n - ng, bn); V *= clamp(1.0 + tilt * 1.6, 0.4, 1.6); float d = max(0.0, V - all * (0.55 + 0.45 * ng.y)); V -= d; nb += d * vec3(0.07, 0.10, 0.045); bn = normalize(bn + (n - ng) * 0.8 + vec3(0.0, 1e-4, 0.0)); }
  #endif
  // (rain: what lies open to the sky above is wet as the ground about it is — darker where it is rough, and shining; not
  // under a roof, on a wall's lee or in the thick of the leaves. ground2.ts goes by the same rain)
  float wt = 0.0;
  #ifndef M_GLASS
  { bool lf = uM2.z > 0.001; float bare = lf ? 1.0 : smoothstep(0.15, 0.55, uM2.x);
    wt = s2Wet() * (lf ? smoothstep(0.2, 0.65, all) * smoothstep(-0.5, 0.35, ng.y) * smoothstep(0.08, 0.4, V) : smoothstep(0.08, 0.42, all) * smoothstep(-0.8, 0.0, ng.y) * smoothstep(0.03, 0.26, V));   // (it runs down posts and walls too, and the eaves drip)
  #ifdef M_TIDE
    // (rock of the beach: wet as far up as the sea stood and splashed a little while ago, and a dark film where it comes every day)
    { float r1 = vn2(vWp.xz * 3.1 + vWp.y * 2.3) - 0.5, h = vWp.y - 0.16 * r1; wt = max(wt, 0.92 * (1.0 - smoothstep(0.14, 0.34, h - max(uWetH, uSeaH) - uSwell * 0.5)));
      A *= mix(vec3(1.0), vec3(0.44, 0.45, 0.40), (1.0 - smoothstep(0.66, 0.92, h)) * (0.85 + 0.3 * r1)); }
  #endif
    if (!lf) A = mix(A, vec3(dot(A, vec3(0.3, 0.55, 0.15))), 0.22 * wt * bare);
    A *= mix(vec3(1.0), lf ? vec3(0.60, 0.70, 0.56) : vec3(0.36), wt * bare); rough = mix(rough, min(rough, 0.24), wt); n = normalize(mix(n, ng, 0.65 * wt)); }
  #endif
  float vis = l2Vis(vWp, ng, 0.05 * step(0.001, uM2.z), 1.0), tr = uM2.z;
  vec3 L = mix(uAirSun, uAirMoon, uL2Dir.w), S = mix(uL2Sun, uL2Moon, uL2Dir.w), up = l2Sky(vec3(0.0, 1.0, 0.0));
  float nl = dot(n, L);
  float gold = smoothstep(-0.06, 0.04, uAirSun.y) * (1.0 - smoothstep(0.16, 0.42, uAirSun.y));   // (a low sun's own colour in the leaves: olive and amber, no lemon)
  vec3 through = mix(vec3(1.9, 1.75, 0.6), vec3(1.42, 1.32, 0.45), gold);
  #ifdef M_LEAF
  S = l2LeafSun(S);
  #endif
  vec3 dirL = S * vis * (max(nl, 0.0) * (1.0 - tr) + max(-nl, 0.0) * tr * through);
  #ifdef M_LEAF
  // (a leaf under other leaves is not in the dark: what sun falls through those above it reaches it, green, and goes on through
  // it — seen from below a crown glows a little. Not in its heart: V)
  dirL += S * (1.0 - vis) * all * smoothstep(0.02, 0.4, V) * tr * through * 0.16 * (1.0 - 0.75 * gold);
  #endif
  // (the other of the two lights, the lower one, as the land has it: unshadowed, and nearly nothing)
  vec3 L1 = mix(uAirMoon, uAirSun, uL2Dir.w); dirL += mix(uL2Moon, uL2Sun, uL2Dir.w) * max(dot(n, L1), 0.0);
  float lit = mix(0.45, 1.0, smoothstep(0.25, 0.85, all)), sunK = mix(mix(0.75, 0.12, gold), 1.0, vis);   // (sunK: what lies in the shade has neighbours in the shade, all the more with a low sun: they send it none of its orange)
  vec3 E = V * l2Sky(bn) / max(0.5 + 0.5 * bn.y, 0.3) + g * uL2Gnd * lit + nb * (up * 0.42 + S * lit * sunK * (0.10 + 0.20 * (0.5 - 0.5 * dot(n, L))));
  // (what comes through a leaf from the bright side counts with a sun behind it; under cloud and at night a leaf is no
  // brighter than what it stands on)
  float sunny = dot(S, vec3(0.3, 0.55, 0.15)); sunny /= sunny + dot(up, vec3(0.3, 0.55, 0.15)) * 0.6 + 1e-4;
  E *= mix(vec3(1.0 - 0.45 * tr), 1.0 - tr + tr * through, sunny);
  float occ = clamp(V + g * 0.6 + dot(nb, vec3(0.5)), 0.0, 1.0);
  // (with the sun high the inside of a crown is deep: what the sky gives it there is little beside the leaves in the sun, and
  // that is what a tree's shape is seen by. A low sun reaches in under the leaves: then it is left as it is)
  #ifdef M_LEAF
  E *= mix(vec3(1.0), 0.80 * l2LeafSky(), gold * sunny);
  E *= mix(1.0, mix(0.26, 0.56, smoothstep(0.15, 0.8, V)), sunny * smoothstep(0.22, 0.6, uAirSun.y));
  #endif
  vec3 amb = A * E + (A + 0.02) * uL2Fill * (0.75 + 0.25 * n.y) * mix(0.45, 1.0, occ);
  vec3 lm = l2Lamps(A, vWp, n);
  #ifdef M_LEAF
  lm = mix(lm, dot(lm, vec3(0.3, 0.55, 0.15)) * vec3(1.05, 0.98, 0.55), 0.55) * 0.62;   // (a small lamp close to a bush: olive in the dark, not a green lit from inside)
  #endif
  #ifdef M_WARM
  lm += A * 2.2 * vec3(1.0, 0.32, 0.03);
  #endif
  vec3 c = A * dirL + amb; c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.4 * uNight) + lm + l2Edge(A, n, -normalize(vEye)) * vis * occ;   // (by moon and stars colours are half gone; not where a lamp shines)
  l2Amb = dot(amb, vec3(0.3, 0.55, 0.15)) / max(dot(c, vec3(0.3, 0.55, 0.15)), 1e-5); float am = l2Amb * 0.6;   // (its own hollows are worked out: the screen's shade takes less)
  vec3 col = l2Sheen(l2Enc(c), n, vWp, clamp(rough, 0.12, 1.0), mix(uM2.y * (1.0 - tr * 0.6), max(uM2.y, tr > 0.001 ? 0.5 : 0.85), wt), vis, occ * occ);
  #ifdef M_WATER
  // (under the sea and just out of it: the reef's light, on the same colours — less what its own hollows keep out)
  vec3 under = reefLit(l2Enc(A) * 0.62 * mix(0.5, 1.0, clamp(V * 1.6 + g, 0.0, 1.0)), vWp, n, 0.5 * clamp(V * 1.5, 0.0, 1.0));
  col = mix(under, fogIt(col, vWp), smoothstep(uSeaH + 0.35, uSeaH + 0.8, vWp.y)); am *= step(uSeaH, vWp.y);
  #else
  col = fogIt(col, vWp);
  #endif
  l2Amb = am;
  #ifdef M_GLASS
  gl_FragColor = vec4(col, 0.06 + 0.5 * pow(1.0 - abs(dot(ng, normalize(vEye))), 3.0));
  #elif defined(M_PLANT) || defined(M_CUT) || defined(M_EDGE)
  gl_FragColor = vec4(ghostCol(col), ghostA(alpha * cov));
  #else
  gl_FragColor = vec4(col, l2Alpha());
  #endif
  #endif
}`;

const made = new Map<string, THREE.ShaderMaterial>(); let ids = 0; const texId = new WeakMap<object, number>();
const idOf = (o: object | null | undefined) => { if (!o) return 0; let i = texId.get(o); if (!i) texId.set(o, i = ++ids); return i; };
/** What a stuff's colour (linear) is multiplied by for the island's light, whichever file it is in: old thatch is a grey gold and
 *  not a lemon, and stone that lies about a yard is darker than the sand. */
const TONE: Record<string, [number, number, number]> = { thatch: [0.80, 0.70, 0.78], rock: [0.70, 0.665, 0.65] };
/** The material for a piece: the same one for all pieces made of the same stuff and used in the same way. */
export function stuffMat(s: Stuff, use: Use = {}): THREE.ShaderMaterial {
  const key = [s.name, s.rough, s.spec, s.trans, s.tri, s.ns, s.both, s.cut, s.nb, s.sway, s.pbr, !!s.edge, idOf(s.map), idOf(s.nrm), idOf(s.rmap), idOf(s.emap), !!use.water, !!use.plant, !!use.raw, use.key ?? '', use.tint ? use.tint.getHexString() : '', use.motion ?? '', idOf(use.uniforms)].join('|');
  let m = made.get(key); if (m) return m;
  m = quietIds(() => {
    const defines: Record<string, number> = {}, on = (k: string, v: unknown) => { if (v) defines[k] = 1; };
    on('M_MAP', s.map && s.name !== 'face'); on('M_NRM', s.nrm); on('M_RMAP', s.pbr && s.rmap); on('M_TRI', s.tri); on('M_BOTH', s.both); on('M_CUT', s.cut); on('M_NB', s.nb); on('M_SWAY', s.sway); on('M_PBR', s.pbr); on('M_EDGE', s.edge);
    on('M_LEAF', s.trans > 0 && s.nb); on('M_WATER', use.water); on('M_TIDE', !use.water && !use.raw && s.name === 'rock'); on('M_PLANT', use.plant && !use.raw); on('M_FOOT', use.plant && !use.raw && s.name === 'bark' && s.map && !s.tri); on('M_RAW', use.raw); on('M_GLOW', s.name === 'glow'); on('M_WARM', s.name === 'warm'); on('M_GLASS', s.name === 'glass');
    const uniforms = { tM2: { value: s.map }, tM2n: { value: s.nrm }, tM2r: { value: s.rmap }, tM2e: { value: s.emap }, uM2: { value: new THREE.Vector4(s.rough, s.name === 'glow' ? 1.7 : s.spec, s.trans, s.ns) }, uM2b: { value: new THREE.Vector4(s.tri, s.cut, 0, 0) }, uM2Zoom: M2ZOOM, uM2Tint: { value: use.tint?.clone() ?? new THREE.Color(...(TONE[s.name] ?? [1, 1, 1])) }, ...(use.uniforms ?? {}) };
    const glass = s.name === 'glass', a2c = !glass && (!!s.cut || !!use.plant || !!s.edge);
    const o = look2Mat(mat(VS.replace('/*HEAD*/', use.head ?? '').replace('/*MOTION*/', use.motion ?? ''), AIRLIT + AIRLIT2 + OPEN2 + (use.water ? REEF_LIT2 : '') + FS, { defines, uniforms, opts: { side: s.both ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: a2c, transparent: glass, depthWrite: !glass, name: 'm2 ' + s.name } }));
    look2Own.add(o); return o;
  });
  made.set(key, m); return m;
}
/** What the shadow shapes are drawn with: nothing but their outline, which leans with the wind as the plant does. */
const casts = new Map<string, THREE.ShaderMaterial>();
export function castStuff(sway: boolean): THREE.ShaderMaterial {
  const key = sway ? 's' : ''; let m = casts.get(key); if (m) return m;
  m = quietIds(() => { const o = look2Mat(mat(`${sway ? BEND : ''} void main(){ mat4 mm = modelMatrix;
    #ifdef USE_INSTANCING
    mm = mm * instanceMatrix;
    #endif
    vec4 w = mm * vec4(position, 1.0); ${sway ? 'w.xz += m2Bend(mm[3].xz, length(mm[1].xyz), pow(clamp(position.y, 0.0, 1.0), 1.5));' : ''} gl_Position = projectionMatrix * viewMatrix * w; }`, 'void main(){ gl_FragColor = vec4(1.0); }', { opts: { side: THREE.DoubleSide } }), {}); look2Own.add(o); return o; });
  casts.set(key, m); return m;
}
/** All the materials made so far (LAB: counted by tools/lab/models2-look.cjs). */
export const stuffMats = () => [...made.values()];
