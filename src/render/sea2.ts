// The sea about the residents' island as seen from land and air, look 2 (render/look.ts): after the sample's lagoon
// (docs/proposals/look-sample/src/water.js), on the island's own ground, tide and swell.
//  - One shader, two meshes. The sea's disc (ocean/air.ts: the same mesh, moved by the same swell) and, along the shore,
//    the beach's own triangles again, laid over the ground: the flat water cuts the ground's flat triangles in a line of
//    corners, but both meshes work the shore out from the same smooth heights (sea2-map.ts), so that cut is not seen —
//    the water ends where the soft curve says, and the last of the water, its foam and the wet sand go on across it.
//  - The water: what lies below (the copy of the scene, post.ts) through as much water as there is, red going first; the
//    light the water itself sends back; the sky in it, from a small picture of the sky with its clouds (skyFull); the sun or the
//    moon on it; foam where the swell feels the bottom, along the beach and, in a wind, on the crests.
//  - Nothing here moves the water: its height is ocean/air.ts swellAt's, which the residents and the camera ride. The
//    small waves are slopes for the light only, and the swash is a film drawn on the sand.
// Weight: README of the numbers in docs/proposals/look-sample/reports/sea.md. No texture is read inside a branch
// (ANGLE/D3D11); no draw of the world's Math.random.
import * as THREE from 'three';
import { mat, U } from './common';
import { AIRLIT2, look2Mat, look2Own, quietIds } from './light2';
import { LOOK2 } from './look';
import { FILM } from '../live/film';
import { SWELL, seaTop, topScene, seaHeight, rain } from '../ocean/air';
import { oceanScene } from '../ocean/scenery';
import { spray } from '../ocean/splash';
import { frustumOf, inView } from '../ocean/plant-cull';
import { S2WX } from './sky2';
import { gridOf, rippleTex, seaMap, type SeaMap } from './sea2-map';

const S2: Record<string, { value: any }> = {
  tBed: { value: null }, tBedF: { value: null }, uBedN: { value: new THREE.Vector4() }, uBedF: { value: new THREE.Vector4() },
  tRip: { value: null }, tSky: { value: null },
  // (the weather as the sky and the land's light show it, arriving over half a minute — render/sky2-frame.ts —, never the
  // world's own figures, which step: cloud, rain, the wind's waves, how murky; and how much more or less light the bottom
  // is to have than it is drawn with)
  uS2Sea: { value: new THREE.Vector4(0, 0, 1, 0) }, uS2Bed: { value: 1 },
  uS2Who: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector4()) },   // (the residents in the water: round the body of each and round its head, how far it reaches; 0: no more)
};
// the sky about the sea, laid out by bearing across and by height up, finer toward the horizon
const PUV = 'vec2 skyUv(vec3 d){ return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, sqrt(clamp(d.y, 0.0, 1.0))); }';

const VS_SEA = SWELL + /* glsl */ `varying vec3 vWp; uniform float uDrop;
void main(){   // (as ocean/air.ts seaTop: the same surface)
  vec4 w = modelMatrix * vec4(position, 1.0); float dist = length(w.xz - uCamPos.xz); vec2 p0 = w.xz;
  w.xz += swellShift(p0, uTime, dist);
  w.y += swell(p0, uTime, dist).x + uSeaH * tideReach(p0) - uDrop * (1.0 - smoothstep(1.5, 10.0, dist));
  vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const VS_SHORE = /* glsl */ `varying vec3 vWp; void main(){ vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;

export const SEA2_FS = SWELL + AIRLIT2 + PUV + /* glsl */ `
varying vec3 vWp;
uniform float uPxA; uniform sampler2D tRefr; uniform float uRefrOn; uniform vec2 uRes; uniform mat4 uProj;
uniform highp sampler2D tBed; uniform highp sampler2D tBedF; uniform vec4 uBedN; uniform vec4 uBedF; uniform sampler2D tRip; uniform sampler2D tSky; uniform vec4 uS2Sea; uniform float uS2Bed; uniform vec4 uS2Who[8];
// a small wave: ph its phase, k its waves a metre, a its height: its slope along its way (x) and its height (y); crests sharper than troughs
vec2 wv(float ph, float k, float a){ float s = sin(ph), e = exp(s - 1.0) * 1.55; return vec2(a * k * cos(ph) * e, a * (e - 0.72)); }
void main(){
  vec3 v = vWp - uCamPos; float d = length(v); vec3 dir = v / max(d, 1e-3), V = -dir; vec2 p = vWp.xz; float t = uTime;
  float fp = d * uPxA / max(abs(V.y), 0.04), wk = clamp(uS2Sea.z / 0.83, 0.5, 2.6);   // (fp: how much sea a pixel covers; wk: the wind sea, 1 on a fair day)
  // the ground below (h), how far out from the shore (so), the way out (go), how much of the swell and the tide reach here
  vec2 un = ((p - uBedN.x) * uBedN.y + 0.5) * uBedN.z, uf = ((p - uBedF.x) * uBedF.y + 0.5) * uBedF.z;
  float ed = max(abs(p.x), abs(p.y));
  vec4 bf = textureLod(tBedF, clamp(uf, 0.0, 1.0), 0.0); float bn = textureLod(tBed, clamp(un, 0.0, 1.0), 0.0).r;
  float past = smoothstep(uBedF.w - 230.0, uBedF.w - 25.0, max(ed, ed * 0.75 + length(p) * 0.2 + (texture2D(tRip, p * 0.0021).a - 0.5) * 220.0));
  past = max(past * smoothstep(-1.2, -5.0, bf.r), smoothstep(uBedF.w - 25.0, uBedF.w - 5.0, ed));   // (but not over land or a flat that reaches out there: the beach's band would drown it)
${FILM ? `  // (?film=1, from offshore: a flat of a metre or two that reached the survey's edge ended there in a straight line)
  past = max(past, smoothstep(uBedF.w - 190.0, uBedF.w - 30.0, ed + (texture2D(tRip, p * 0.0033 + 0.4).a - 0.5) * 260.0) * smoothstep(-0.25, -1.1, bf.r));
` : ''}  float h = mix(mix(bn, bf.r, smoothstep(uBedN.w - 6.0, uBedN.w - 1.0, ed)), -40.0, past);   // (past the survey: the open sea, by a ragged edge)
  float so = bf.g; vec2 go = bf.ba; vec2 K = vec2(seaK(p), tideReach(p));
  vec4 n0 = texture2D(tRip, p * 0.013 + t * vec2(0.0006, 0.0004)), n1 = texture2D(tRip, p * 0.071 + vec2(0.3, 0.7));
  // (slow, wide noise: two turned samples, so that the tile is nowhere seen again)
  vec4 s1 = texture2D(tRip, mat2(0.82, 0.57, -0.57, 0.82) * p * 0.0047 + t * 0.0004), s2 = texture2D(tRip, mat2(0.31, -0.95, 0.95, 0.31) * p * 0.0083 - t * 0.0006);
  float wide = s1.a * 0.55 + s2.a * 0.45, st = smoothstep(1.3, 2.0, uS2Sea.z);   // (st: a gale, 0 .. 1)
  float calm = smoothstep(0.01, 0.12, K.x);                                   // (a pool: still water)
  // the water's top: the sea's height and the swell (ocean/air.ts), and the small waves on it (slopes for the light)
  vec3 sw = swell(p, t, d); float top = uSeaH * K.y + sw.x, dep0 = top - h;
  float feel = smoothstep(0.02, 0.45, dep0) * calm, near = exp(-max(so, 0.0) / 60.0) * feel;
  vec2 g = sw.yz * (1.0 - 0.85 * smoothstep(250.0, 1300.0, d)); float small = 0.0, lost = 0.0, crest = 0.0;
  // coming in along the shore …
  for (int i = 0; i < 3; i++) {
    float L = i == 0 ? 5.4 : i == 1 ? 3.1 : 1.8, k = 6.28318 / L, a = (i == 0 ? 0.046 : i == 1 ? 0.03 : 0.017) * wk * near, fi = float(i);
    float keep = 1.0 - smoothstep(0.12, 0.42, fp / L);
    vec2 w = wv(so * k + t * sqrt(9.8 * k) * 0.5 + (n0.a * 9.0 + n1.a * 2.4) * (1.0 + fi * 0.45) + fi * 1.9, k, a * (0.45 + 1.1 * n1.r));
    g += w.x * go * keep; small += w.y * keep; lost += w.x * w.x * (1.0 - keep);
  }
  // … and with the wind, further out
  float wa = atan(uCurrent.y, uCurrent.x) + 0.6, open = calm * mix(0.35, 1.0, smoothstep(0.0, 90.0, so)) * smoothstep(0.05, 0.7, dep0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i), L = 11.0 * pow(0.56, fi), k = 6.28318 / L, a = wa + sin(fi * 2.4 + 0.6) * 0.85, keep = 1.0 - smoothstep(0.12, 0.42, fp / L); vec2 wd = vec2(cos(a), sin(a));
    float sl = 0.052 * wk * (1.0 + 0.7 * st) * open; vec2 w = wv(dot(wd, p) * k - sqrt(9.81 * k) * t + n0.r * (4.0 + fi * 3.0) + fi * 1.7, k, sl / k * (0.3 + 1.4 * (i < 2 ? n0.a : n1.a)));
    g += w.x * wd * keep; lost += sl * sl * 0.4 * (1.0 - keep); crest += i < 3 ? w.y * k / max(sl, 1e-3) * keep * 0.45 : 0.0;
  }
  // two sheets of ripples crossing (the texture's own coarser levels take them out before they turn to noise)
  vec4 r1 = texture2D(tRip, p * 0.31 + t * vec2(0.013, 0.031)), r2 = texture2D(tRip, p.yx * 0.113 + t * vec2(0.017, -0.009));
  vec4 r3 = texture2D(tRip, p * 1.83 + t * vec2(0.04, -0.055));
  vec2 rip = (r1.xy - 0.5) * 0.44 + (r2.yx - 0.5) * 0.4; float rk = mix(0.25, 1.0, calm) * mix(0.55, 1.0, smoothstep(0.03, 0.4, dep0)) * min(wk, 1.5);
  g += rip * rk * 0.62; float fine = 1.0 - smoothstep(0.02, 0.12, fp);
  // rain: rings on the near water, and a dull, pitted face further off
  vec2 rg = vec2(0.0);
  if (uS2Sea.y > 0.01 && fine > 0.0) for (int i = 0; i < 2; i++) {
    vec2 q = p * (i == 0 ? 3.1 : 4.7) + float(i) * 7.3, ci = floor(q); float tt = t * 1.7 + hash2(ci) * 9.0, n = floor(tt), f = fract(tt);
    vec2 o = q - ci - 0.25 - 0.5 * vec2(hash2(ci + n * 1.7), hash2(ci.yx + n * 2.3)); float rr = length(o), on = step(hash2(ci + n * 3.1), uS2Sea.y * 0.8);
    rg += o / max(rr, 0.02) * sin((rr - f * 0.42) * 42.0) * smoothstep(0.07, 0.0, abs(rr - f * 0.42)) * (1.0 - f) * on;
  }
  g += rg * 0.45 * fine;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

  /* the shore: a film of water that runs up the sand and back, over the ground as the smooth heights have it */
  float run = (0.035 + 0.085 * wk) * calm, cyc = t / 6.4 + wide * 3.0, f = fract(cyc);
  float up = f < 0.3 ? sin(f / 0.3 * 1.5708) : pow(max(cos((f - 0.3) / 0.7 * 1.5708), 0.0), 1.4);
  float reach = run * (0.55 + 0.45 * sin(floor(cyc) * 2.4 + 1.0)) * up;
  float edge = top + small * 0.5 + reach + (n1.a - 0.5) * 0.05 * calm + (r2.a - 0.5) * 0.02, film = edge - h;   // (the film's depth here: below 0, sand)
  float dep = max(dep0 + small * 0.6, 0.0), aw = smoothstep(0.0, 0.014, film);
  float mark = max(uSeaH * K.y + run * 1.02 + uSwell * 0.75 * K.x, uWetH * K.y), wet = max(aw, 1.0 - smoothstep(-0.03, 0.09, h - mark + (n1.a - 0.5) * 0.07 + (r1.a - 0.5) * 0.03));

  #ifdef SHORE
  if (max(aw, wet) < 0.004) discard;   // (dry sand: nothing of the sea on it)
  #endif

  /* the light on it */
  vec3 L = mix(uAirSun, uAirMoon, uL2Dir.w), Lc = mix(uL2Sun, uL2Moon, uL2Dir.w); L.y = max(L.y, 0.035); L = normalize(L);
  vec3 sky = l2Sky(vec3(0.0, 1.0, 0.0)) + uL2Fill * 0.8; float vis = 1.0;
${FILM ? '  // (high over a low sun\'s sea: further down than the light looks there is nothing in its way — light2.ts has the same)\n' : ''}  #if L2_SH > 1
  { vec3 b = (uL2M[1] * vec4(vWp + vec3(g.x, 0.1, g.y) * vec3(0.8, 1.0, 0.8), 1.0)).xyz; vec2 eb = abs(b.xy * 2.0 - 1.0); float wb = (1.0 - smoothstep(0.86, 0.97, max(eb.x, eb.y))) * uL2T.z;
    b.x = l2FarX(b.x);${FILM ? ' b.z = min(b.z, 1.0);' : ''} vec2 ta = l2FarT() * 0.8;
    vis = mix(1.0, (textureLod(uL2Map, vec3(b.xy + ta, b.z), 0.0) + textureLod(uL2Map, vec3(b.xy - ta, b.z), 0.0) + textureLod(uL2Map, vec3(b.xy + ta * vec2(1.0, -1.0), b.z), 0.0) + textureLod(uL2Map, vec3(b.xy + ta * vec2(-1.0, 1.0), b.z), 0.0)) * 0.25, wb); }
  #endif
  vec3 key = Lc * (0.05 + 0.9 * L.y) * vis, E = key + sky * 0.95 + uL2Fill * 1.4;

  /* what lies below, bent by the waves */
  vec2 uv = gl_FragCoord.xy / uRes; float zs = -(viewMatrix * vec4(vWp, 1.0)).z; vec4 b0 = mix(vec4(l2Enc(vec3(0.52, 0.44, 0.32) * E), zs * 0.001 + 0.001 * dep / max(V.y, 0.1)), texture2D(tRefr, uv), uRefrOn);   // (no copy of the scene — no finish: plain sand)
  #ifdef SHORE
  vec4 b2 = b0; float deep = dep;
  #else
  float below = clamp(b0.a * 1000.0 - zs, 0.0, 12.0);
  vec4 c2 = uProj * viewMatrix * vec4(vWp + vec3(n.x, 0.0, n.z) * below * 0.3 * smoothstep(0.02, 0.25, dep) * min(1.0, d / 9.0), 1.0);   // (right before the lens less: the waves there are wide in the picture, and the floor under them went into swirls like marble)
  vec2 u2 = c2.xy / c2.w * 0.5 + 0.5, u3 = abs(uv * 2.0 - 1.0); u2 = mix(u2, uv, smoothstep(0.84, 1.0, max(u3.x, u3.y)));   // (at the picture's edge the straight view: past it there is nothing to bend, and the last row was drawn out into bars)
  vec4 b2 = mix(b0, texture2D(tRefr, u2), uRefrOn); b2 = mix(b2, b0, step(b2.a * 1000.0, zs + 0.05));   // (something in front of the water: the straight view)
  float dv = max(vWp.y - (uCamPos.y + v.y * b2.a * 1000.0 / max(zs, 1e-3)), 0.0), deep = mix(dep, min(dv, 60.0), smoothstep(0.25, 0.8, dv));
  #endif
  // (a resident near the surface is no floor: told from the ground by where it is, it keeps its own colours. As the floor it was a flat blue shape)
  float who = 0.0; vec3 wq = uCamPos + v * (b2.a * 1000.0 / max(zs, 1e-3)); float under = max(vWp.y - wq.y, 0.0);
  if (uS2Who[0].w > 0.0) { for (int i = 0; i < 8; i++) { if (uS2Who[i].w <= 0.0) break; who = max(who, 1.0 - smoothstep(0.72, 1.0, distance(wq, uS2Who[i].xyz) / uS2Who[i].w)); } who *= smoothstep(0.03, 0.12, wq.y - h); }
  deep = mix(deep, min(deep, under), who);
  deep = mix(deep, 60.0, past * past);
  float low = (1.0 - smoothstep(0.08, 0.36, uAirSun.y)) * smoothstep(-0.22, -0.07, uAirSun.y) * (1.0 - 0.8 * smoothstep(0.45, 1.0, uS2Sea.x));   // (low: under a low sun the sky's colours lie on the water more than the water's own)
  vec3 bed = l2Lin(b2.rgb) * mix(1.0, uS2Bed, 1.0 - exp(-dep * 2.0)); bed *= mix(vec3(1.0), vec3(1.2, 1.36, 1.48), smoothstep(0.02, 0.3, dep) * (1.0 - who) * (1.0 - 0.7 * uNight) * smoothstep(0.12, 0.5, dot(bed, vec3(0.3, 0.55, 0.15)) / max(dot(E, vec3(0.3, 0.55, 0.15)), 1e-3)));   // (the pale floor's own light was made for the water's haze over it: ocean/build.ts)
  // (what grows down there is told from the sand by its colour. Through more than a knee's depth of water yellow and brown came out a hard, bright
  // green, like paint: less of the colour, a little less of the light)
  { float bs = dot(bed, vec3(0.3, 0.55, 0.15)), grown = (1.0 - smoothstep(0.42, 0.72, bed.b / max(max(bed.r, bed.g), 1e-4))) * smoothstep(0.25, 1.1, dep) * (1.0 - uNight) * (1.0 - who); bed = mix(bed, bs * vec3(1.06, 0.93, 0.80), 0.62 * grown) * (1.0 - 0.22 * grown); }
  // (corals seen from the beach: dark patches ever so sharp broke the calm of the lagoon. The further off, the more the light that
  // hangs in the water between lies over them)
  bed = mix(bed, max(bed, vec3(0.40, 0.375, 0.31) * E), 0.62 * smoothstep(8.0, 50.0, d) * smoothstep(0.15, 0.6, dep) * (1.0 - 0.5 * uNight));
  // (the ground under a film or just wetted: darker, deeper in colour)
  float bl = dot(bed, vec3(0.3, 0.55, 0.15)); vec3 sand = max(mix(vec3(bl), bed, mix(1.18, 0.62, low)), 0.0) * mix(vec3(1.0), mix(vec3(0.52, 0.47, 0.43), vec3(0.50, 0.50, 0.52), low), wet * (1.0 - 0.9 * smoothstep(0.0, 0.13, dep)));
  // the water: red goes first; what is left is the blue-green it sends back itself
  float body2 = smoothstep(0.12, 0.45, dep - deep) * (1.0 - smoothstep(9.0, 26.0, d));   // (one who swims near by, and not the floor: Kamemaru is to be known by his shell)
  float tint = deep * (1.0 - 0.45 * body2) + 2.2 * (1.0 - 0.95 * body2) * smoothstep(0.02, 0.4, dep) * exp(-0.5 * deep) * (1.0 - uNight) * (1.0 - 0.6 * smoothstep(0.45, 1.0, uS2Sea.x));   // (the first water off the beach already has the lagoon's colour, as in the approved picture: as if a little deeper than it is)
  tint = mix(tint, 0.55 * deep, who); float mk = 1.0 + 2.0 * uS2Sea.w + 0.9 * st; vec3 Tr = exp(-vec3(0.33, 0.112, 0.078) * mk * tint * (1.5 + 1.0 / max(L.y * 0.6 + 0.4, 0.3)));
  vec3 body = mix(vec3(0.062, 0.108, 0.128), vec3(0.014, 0.062, 0.114), smoothstep(3.0, 22.0, deep)); body = mix(body, vec3(0.075, 0.11, 0.075), uS2Sea.w * 0.6); body *= mix(vec3(1.0), vec3(0.40, 1.12, 1.20), low); body = mix(body, vec3(0.052, 0.105, 0.112), st * 0.6);   // (and stirred up, in a gale)
  // nets of light on a shallow floor
  float net = pow(clamp(1.0 - abs(r1.a - r2.b * 0.35 - r3.a * 0.45 + 0.1) * 3.6, 0.0, 1.0), 3.0) * exp(-deep * 1.0) * smoothstep(0.05, 0.3, deep) * fine;
  vec3 kd = key / max(E, vec3(1e-4));
  vec3 c = sand * Tr * (1.0 + kd * net * 1.1) + body * (1.0 - exp(-vec3(0.3, 0.34, 0.42) * mk * tint)) * E * mix(mix(1.35, 3.0, low), mix(2.0, 1.5, min(uMoonI, 1.0)), uNight);
  // (by night, and under a sky all cloud, the eye finds little of the lagoon's colour)
  c = mix(c, dot(c, vec3(0.3, 0.55, 0.15)) * mix(vec3(0.86, 1.03, 1.12), vec3(0.30, 0.95, 1.50), uNight), max(uNight * 0.72, smoothstep(0.45, 1.0, uS2Sea.x) * 0.46) * smoothstep(0.05, 0.6, dep) * (1.0 - 0.6 * who));
  // a face turned to the eye lets more of the lit water through; its back is the sky's
  float face = dot(g, normalize(V.xz + 1e-5)) * smoothstep(0.02, 0.3, dep); c *= 1.0 + clamp(face * mix(3.2, 8.0, near), -0.4, 0.7);

  /* the sky in it */
  float nv = max(dot(n, V), 0.0), F = 0.02 + 0.98 * pow(max(1.0 - nv, 0.0), 5.0);
  c *= mix(vec3(1.0), vec3(0.56, 1.16, 1.22), smoothstep(0.05, 0.9, dep) * (1.0 - 0.85 * who) * smoothstep(0.20, 0.42, uAirSun.y) * (1.0 - 0.75 * smoothstep(0.45, 1.0, uS2Sea.x)));   // (the soft film takes colour from what is bright: under a high sun the water is given its turquoise back)
  F = min(F * mix(0.8 + 0.2 * low, 0.32 + 0.44 * low, smoothstep(4.0, 34.0, d)), 0.46 + 0.24 * low);
  vec3 R = reflect(dir, n); R.y = abs(R.y) + 0.04 + 0.1 * smoothstep(5.0, 60.0, d) * (1.0 - 0.6 * low); R = normalize(R);
  vec3 refl = l2Lin(textureLod(tSky, skyUv(R), 1.0 + 1.6 * smoothstep(2.0, 24.0, d) + 1.5 * uS2Sea.y).rgb);
  float lane = mix(smoothstep(0.36, 0.66, wide), 0.45, smoothstep(300.0, 1500.0, d));   // (lanes of wind: smoother water and rougher)
  F *= 0.62 + 0.76 * lane; F = mix(F, F * 0.75 + 0.05, uS2Sea.y);
  c = mix(c, refl, F * aw);
  // the sun or the moon on it: a broad sheen, and single sparks close by
  vec3 H = normalize(L + V); float rough = sqrt(0.022 + 0.02 * smoothstep(5.0, 80.0, d) + lost + uS2Sea.y * 0.03), a2 = rough * rough * rough * rough + 1e-4, nh = max(dot(n, H), 0.0), dd = nh * nh * (a2 - 1.0) + 1.0;
  float spec = a2 / (3.14159 * dd * dd) * 0.25 * (0.02 + 0.98 * pow(clamp(1.0 - dot(H, V), 0.0, 1.0), 5.0));
  vec3 ng = normalize(vec3(-g.x - (r3.x + r1.x - 1.0) * 0.8, 1.0, -g.y - (r3.y + r1.y - 1.0) * 0.8)); float gl = pow(max(dot(ng, H), 0.0), 700.0) * 2.6 * (1.0 - uS2Sea.y);
  vec3 Ls = Lc * 3.14159 * mix(1.0, 7.5, uL2Dir.w) * vis * smoothstep(0.0, 0.06, max(uAirSun.y, uAirMoon.y));${FILM ? '\n  Ls *= mix(smoothstep(-0.030, -0.006, uAirSun.y), 1.0, uL2Dir.w); Lc *= mix(smoothstep(-0.030, -0.006, uAirSun.y), 1.0, uL2Dir.w);   // (?film=1: no path of the sun on the water once it is down, only the sky)' : ''}
  float thin = 1.0 - smoothstep(0.03, 0.30, dep);   // (on the last film the small ripples are too low to break the sun up: it lies there as a sheen, not as a white patch)
  c += Ls * min(spec * 0.9 * (1.0 - 0.75 * thin) + gl * (0.25 + F), mix(7.0, 1.1, thin)) * aw * smoothstep(0.0, 0.1, film);
  // (and the sparkle further off, where a ripple is less than a pixel: now one and now another of them throws the sun at the eye, the more the
  // nearer they lie under it; each a point for a third of a second or so)
  { float px = max(uRes.y / 240.0, 2.0); vec2 gc = gl_FragCoord.xy / px, gi = floor(gc); float h0 = hash2(gi + 17.0), tt = uTime * (1.0 + 1.4 * h0) + h0 * 37.0, ti = floor(tt), tf = tt - ti, h9 = hash2(gi * 1.31 + vec2(ti * 7.13, ti * 3.7));
    vec2 tl = H.xz / max(H.y, 0.05), go = fract(gc) - 0.5 - (vec2(h9, h0) - 0.5) * 0.35; go.y *= 1.6; float pr = exp(-dot(tl, tl) / (0.11 + 0.05 * st)) * (0.35 + 0.9 * lane) * smoothstep(5.0, 16.0, d) * smoothstep(0.10, 0.5, dep) * (1.0 - uS2Sea.y) * (1.0 - smoothstep(0.35, 0.8, uS2Sea.x));
${FILM ? '    pr *= smoothstep(0.02, 0.12, pr);   // (?film=1: none but in its path: over a whole sea by night the odd one was a stray white dot)\n' : ''}    float on_ = smoothstep(1.0 - 0.13 * pr, 1.0 - 0.10 * pr, hash2(gi * 0.73 + vec2(ti * 5.31, 41.0)));
    c += Lc / max(max(Lc.r, Lc.g), max(Lc.b, 0.05)) * min(max(Lc.r, 0.0) * 1.4 + uL2Dir.w * 0.10, 1.6) * 2.4 * on_ * step(0.001, pr) * smoothstep(0.42, 0.05, length(go)) * sin(3.1416 * tf) * vis * aw; }
  // (wet sand mirrors the sky while the film has only just drained away)
  float gloss = (1.0 - aw) * wet * exp(-max(h - edge, 0.0) / (0.02 + run * 0.3)) * smoothstep(0.02, 0.1, run);
  float Fs = 0.02 + 0.98 * pow(clamp(1.0 - V.y, 0.0, 1.0), 5.0); c = mix(c, l2Lin(textureLod(tSky, skyUv(normalize(vec3(dir.x, abs(dir.y) + 0.05, dir.z))), 2.0).rgb), min(Fs, 0.5) * (gloss * 0.95 + mix(0.22, 0.6, low) * wet * (1.0 - aw)));

  /* foam: a line at the film's edge as it comes, lace left behind it, the swell where it feels the bottom, crests in a wind */
  float keepL = 1.0 - smoothstep(0.05, 0.6, fp), froth = r3.a * 0.5 + r1.a * 0.5, thread = max(texture2D(tRip, p * 0.83 + t * vec2(0.011, 0.014) + (r1.xy - 0.5) * 0.09).b, r3.b * 0.7);
  float la = mix(0.4, thread * 0.42 + froth * 0.8, keepL), age = f < 0.3 ? 0.0 : (f - 0.3) / 0.7;                 // (la: where froth lies, 0 .. 1; age: since the film turned back)
  float rope = smoothstep(0.30, 0.68, n1.a * 0.55 + r2.b * 0.2 + s2.a * 0.45);   // (thick here, nearly nothing there, as each tongue of water left it)
  float front = smoothstep(mix(0.004, 0.020, rope) + mix(0.010, 0.034, rope) * froth, 0.0, abs(film - 0.011)) * mix(0.30, 1.0, rope) * step(0.0, film) * smoothstep(0.35, 0.72, la + 0.16 + 0.5 * (r2.a - 0.5) - age * 0.3) * 0.95;
  float lacy = smoothstep(0.2, 0.03, film) * aw * smoothstep(0.56 + 0.16 * age, 0.92 + 0.1 * age, la + 0.3 * (n1.a - 0.5) + 0.25 * (r2.a - 0.5) + 0.06) * (0.55 + 0.2 * wk);
  float foam = max(front, lacy) * calm;
  // (the little break a step out from the edge, where the last wave stands up)
  float brk = smoothstep(0.34, 0.2, dep) * smoothstep(0.05, 0.12, dep) * smoothstep(0.35, 0.95, small / (0.04 * wk) + n1.r * 0.5 + st * 0.35) * smoothstep(0.35, 0.75, la) * smoothstep(12.0, 3.0, abs(so)); foam = max(foam, brk * 0.6 * min(wk, 1.4) * calm);
  // (the reef's edge: the swell steeper than the water is deep)
  float amp = uSwell * 1.1 * K.x, surf = smoothstep(0.11, 0.42, amp / max(dep0, 0.25)) * smoothstep(0.35, 0.95, K.x) * smoothstep(18.0, 60.0, so) * smoothstep(-0.2, 0.7, sw.x / max(amp, 0.02) + (n0.a - 0.5) * 2.0);
  foam = max(foam, surf * smoothstep(0.3, 0.75, la * 0.7 + n1.a * 0.5));
  // (whitecaps: on the crests of the wind's own waves where they run highest, torn along the crest; behind them thin streaks down the wind; too far to tell apart, a paler sea)
  vec2 wn = vec2(cos(wa), sin(wa)); vec4 sk = texture2D(tRip, vec2(dot(p, wn) * 0.019, dot(p, vec2(-wn.y, wn.x)) * 0.17));
  float gale = clamp((uS2Sea.z - 1.1) * 1.4, 0.0, 1.0), hi = crest * 1.25 + (n0.a - 0.5) * 0.9 + (n1.a - 0.5) * 1.6 + (wide - 0.5) * 0.9, farw = smoothstep(0.7, 3.2, fp);
  float cap = smoothstep(0.62, 1.0, hi - 0.35 * (1.0 - st)) * smoothstep(0.3, 0.62, la * 0.7 + r2.a * 0.35), streak = smoothstep(0.5, 0.95, sk.b * 0.6 + sk.a * 0.55) * smoothstep(0.0, 0.7, hi + 0.35) * 0.3 * st * smoothstep(0.25, 0.6, la);
  foam = max(foam, mix(max(cap * 0.9, streak), 0.07, farw) * gale * open);
  float bd = length(p - uBoil.xy), boil = uBoil.w * smoothstep(uBoil.z, uBoil.z * 0.3, bd); foam = max(foam, boil * smoothstep(0.3, 0.7, la * 0.6 + r2.a * 0.5));   // (a bait ball)
  foam = max(foam, seaFoam(p));   // (what a leap leaves)
  c = mix(c, vec3(0.8, 0.84, 0.85) * E, clamp(foam, 0.0, 1.0) * 0.92);

  /* the residents' lights and the fire on the water by the shore, and the air between */
  c += l2Lin(lamp(vec3(0.5), vWp, n)) * 0.25 * aw * uNight;
  c *= 1.0 + uFlash * 0.6;
  vec3 haze = l2Lin(skyAir(normalize(vec3(dir.x, 0.004, dir.z)), -1.0)); float fh = 1.0 - exp(-max(d - 60.0, 0.0) / 5200.0 - d / uS2Air.x);   // (and what rain hangs between: render/sky2.ts, as before the land)
  c = mix(c, haze, fh);
  float cover = max(aw, wet);
  #ifdef SHORE
  gl_FragColor = vec4(l2Enc(c), cover);
  #else
  gl_FragColor = vec4(l2Enc(c), 1.0);
  #endif
}`;

/** The sky drawn small for the sea to mirror. */
const skyMat = () => mat('varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  'varying vec2 vUv; void main(){ float a = (vUv.x - 0.5) * 6.2831853, y = vUv.y * vUv.y, r = sqrt(max(1.0 - y * y, 0.0)); gl_FragColor = vec4(skyFull(vec3(cos(a) * r, max(y, 0.002), sin(a) * r), 0.0), 1.0); }',
  { opts: { depthTest: false, depthWrite: false } });

const oldMat = seaTop.material as THREE.ShaderMaterial;
let mSea: THREE.ShaderMaterial | null = null, mShore: THREE.ShaderMaterial | null = null, sky: { rt: THREE.WebGLRenderTarget; scene: THREE.Scene; cam: THREE.Camera } | null = null, tick = 0, flash = 0;
interface Shore { map: SeaMap; group: THREE.Group; tris: number; chunks: { m: THREE.Mesh; lo: number; hi: number; wet: boolean; low: Float32Array }[] }
const shores = new WeakMap<object, Shore>(); let on: Shore | null = null;

function materials(rip: THREE.DataTexture) {
  if (mSea) { rip.dispose(); return; }
  quietIds(() => {
    S2.tRip.value = rip;
    const rt = new THREE.WebGLRenderTarget(256, 64, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat()), scene = new THREE.Scene(); q.frustumCulled = false; scene.add(q);
    sky = { rt, scene, cam: new THREE.Camera() }; S2.tSky.value = rt.texture;
    const uniforms = { ...oldMat.uniforms, ...S2 };   // (the same uniform objects as the old sea: ocean/air.ts sets them)
    // (what is ambient in the ground's light stays marked in the alpha for the finish's occlusion: the shore leaves it be)
    mSea = look2Mat(mat(VS_SEA, SEA2_FS, { uniforms, opts: { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.NoBlending } }));
    mShore = look2Mat(mat(VS_SHORE, SEA2_FS, { uniforms, defines: { SHORE: 1 }, opts: { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } }));
    // (the spray as seen over the sea: its drops and mist; the bubbles driven under are lost in the white water)
    const sm = spray.material as THREE.ShaderMaterial; drops = sm.clone(); drops.uniforms = sm.uniforms; drops.fragmentShader = sm.fragmentShader.replace(/}\s*$/, 'gl_FragColor *= step(vTop - 0.05, vWp.y); }');
    for (const m of [mSea, mShore, drops, q.material as THREE.Material]) look2Own.add(m);   // (made ready apart from the world's chance: main.ts prepareShaders)
  });
  lendTo();
}
const CHUNK = 128, LOW = -1.35, HIGH = 1.75;   // (the ground the tide and the swash can come to, m about mean sea level)
/** An island's map and its strip of beach, made once from the floors it was built with (ocean/build.ts oc.sea2Floors). */
function shoreOf(oc: any): Shore | null { for (const _ of sea2Steps(oc)); return shores.get(oc) ?? null; }
/** The same a slice at a time (main.ts prepareShaders gives the page a frame between them). */
export function* sea2Steps(oc: any): Generator<void> {
  if (!LOOK2 || !oc?.sea2Floors || shores.has(oc)) return;
  if (!mSea) { materials(yield* rippleTex()); yield; }
  const [near, far] = oc.sea2Floors as THREE.BufferGeometry[], w = oc.water, map = yield* seaMap(gridOf(near), gridOf(far), (x, z, h) => h < 0 && (!w || !/pool|inland/.test(w.at(x, z))));
  if (shores.has(oc)) { map.near.dispose(); map.far.dispose(); return; }
  const chunks: Shore['chunks'] = []; let tris = 0;
  const group = quietIds(() => {
    const G = new THREE.Group(); G.matrixAutoUpdate = false;
    for (const g of [near, far]) {
      const P = g.attributes.position, ix = g.index!, by = new Map<string, number[]>();
      for (let t = 0; t < (g.userData.fine ?? ix.count); t += 3) {   // (the ground's own triangles: after them come the coarser ones, ocean/reef-cull.ts)
        const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2), ya = P.getY(a), yb = P.getY(b), yc = P.getY(c);
        if (Math.max(ya, yb, yc) < LOW || Math.min(ya, yb, yc) > HIGH) continue;
        const k = Math.floor(P.getX(a) / CHUNK) + ',' + Math.floor(P.getZ(a) / CHUNK) + ',' + (Math.max(ya, yb, yc) < -0.45 ? 0 : 1);   // (the flats that only a low tide bares apart)
        let l = by.get(k); if (!l) by.set(k, l = []); l.push(a, b, c);
      }
      for (const l0 of by.values()) {
        // (its triangles by their lowest corner: of them only the first are drawn, those the water can come to now)
        const low0 = Float32Array.from({ length: l0.length / 3 }, (_, t) => Math.min(P.getY(l0[t * 3]), P.getY(l0[t * 3 + 1]), P.getY(l0[t * 3 + 2]))), order = Array.from(low0.keys()).sort((a, b) => low0[a] - low0[b] || a - b);
        const l = order.flatMap((t) => [l0[t * 3], l0[t * 3 + 1], l0[t * 3 + 2]]), low = Float32Array.from(order, (t) => low0[t]);
        const q = new THREE.BufferGeometry(); q.setAttribute('position', P); q.setIndex(l);
        const bb = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) bb.expandByPoint(v.fromBufferAttribute(P as THREE.BufferAttribute, i));
        q.boundingBox = bb; q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
        const m = new THREE.Mesh(q, mShore!); m.matrixAutoUpdate = false; m.renderOrder = -1; G.add(m); chunks.push({ m, lo: bb.min.y, hi: bb.max.y, wet: true, low }); tris += l.length / 3;
      }
    }
    return G;
  });
  shores.set(oc, { map, group, tris, chunks }); near.addEventListener('dispose', () => { for (const c of chunks) c.m.geometry.dispose(); map.near.dispose(); map.far.dispose(); });
}
/* What is seen through and stands over the water — rain, spray, a flame, smoke, a lamp's glow — is in the copy of the scene
 * the water bends and tints, so it would lie under the water. These are left out of the world's own picture and drawn
 * after the sea: put on a layer of their own (LIFT) and lent to topScene while it is drawn, then put back. */
const LIFT = 9; let found: THREE.Object3D[] = [], lifted: THREE.Object3D[] = [], lent: THREE.Object3D[] = [], lentCam: THREE.Camera | null = null, age = 0, drops: THREE.ShaderMaterial | null = null, sprayMat: THREE.Material | null = null;
const _v = new THREE.Vector3(), _sun = new THREE.Vector3(), _f = new THREE.Frustum();
function look() {   // (now and then: which there are)
  found = [];
  oceanScene.traverse((o: any) => { const m = o.material; if (m && !o.children.length && !Array.isArray(m) && m.transparent && !m.depthWrite && (m.isMeshBasicMaterial || m.isSpriteMaterial || m.userData.overSea || o === rain || o === spray)) found.push(o); });
}
function takeBack() {   // (also when a draw broke off half way)
  if (lent.length) { const had = new Set(lent); topScene.children = topScene.children.filter((o) => !had.has(o)); lent = []; }
  lentCam?.layers.disable(LIFT); lentCam = null;
}
function lift(up: boolean) {
  takeBack();
  for (const o of lifted) o.layers.set(0);
  lifted = []; if (sprayMat) { spray.material = sprayMat as any; sprayMat = null; }
  if (!up) return;
  const s = seaHeight();
  each: for (const o of found) {
    if (!o.layers.isEnabled(0) || (o as any).material.opacity === 0) continue;
    let q: THREE.Object3D | null = o; for (; q && q !== oceanScene; q = q.parent) if (!q.visible) continue each;
    if (!q) continue;   // (taken out of the world since)
    if (o !== rain && o !== spray && !(o as any).isInstancedMesh && _v.setFromMatrixPosition(o.matrixWorld).y < s + 0.02) continue;
    o.layers.set(LIFT); lifted.push(o);
  }
  if (spray.layers.isEnabled(LIFT) && drops) { sprayMat = spray.material as THREE.Material; spray.material = drops; }
}
function lendTo() {
  topScene.onBeforeRender = (_r, _s, cam) => { takeBack(); if (lifted.length) { lent = lifted.slice(); topScene.children.push(...lent); cam.layers.enable(LIFT); lentCam = cam; } };
  topScene.onAfterRender = () => lift(false);
}
/** Called as a sea is entered: this sea's surface, or the old one. */
export function sea2Enter(oc: any) {
  if (!LOOK2) return;
  if (on) topScene.remove(on.group); lift(false);
  on = shoreOf(oc); (U as any).uL2Sea.value = on ? 1 : 0; seaTop.material = on ? mSea! : oldMat; seaTop.renderOrder = on ? -0.9 : 0;   // (what is drawn after the sea is)
  if (!on) return;
  S2.tBed.value = on.map.near; S2.tBedF.value = on.map.far; S2.uBedN.value.copy(on.map.boxN); S2.uBedF.value.copy(on.map.boxF); topScene.add(on.group); tick = 0; age = 0;
}
/** What of it is to be made ready ahead (main.ts prepareShaders). */
export function sea2Things(oc: any): THREE.Object3D[] { const s = LOOK2 ? shoreOf(oc) : null; if (!s) return [];
  const one = (g: THREE.BufferGeometry, m: THREE.Material, pts = false): THREE.Object3D => quietIds(() => { const o: any = pts ? new THREE.Points(g, m) : new THREE.Mesh(g, m); o.clone = () => one(g, m, pts); return o; });
  return [one(seaTop.geometry, mSea!), one(s.chunks[0].m.geometry, mShore!), one((sky!.scene.children[0] as THREE.Mesh).geometry, (sky!.scene.children[0] as any).material), one(spray.geometry, drops!, true)];
}
/** Once a frame, before the picture: the sky it mirrors (every few frames: clouds are slow), and which beaches may be wet. */
export function sea2Frame(r: THREE.WebGLRenderer, air: boolean, seen: boolean, swim: readonly { id: string; wet?: unknown; pos: THREE.Vector3Like }[] = [], face?: (id: string) => THREE.Object3D | undefined) {   // (air: the camera is in the air; seen: or at the waterline)
  if (!on || !sky) return;
  { const W = S2.uS2Who.value as THREE.Vector4[]; let n = 0; for (const q of swim) if (q.wet && n < 7) { W[n++].set(q.pos.x, q.pos.y + 0.15, q.pos.z, 0.85); const e = face?.(q.id)?.matrixWorld.elements; if (e && Math.hypot(e[12] - q.pos.x, e[14] - q.pos.z) < 2) W[n++].set(e[12], e[13], e[14], 0.5); } while (n < 8) W[n++].w = 0; }
  S2.uS2Sea.value.set(S2WX.cloud, S2WX.rain, S2WX.wave, S2WX.murk); S2.uS2Bed.value = S2WX.bed;
  on.group.visible = seaTop.visible; if (age++ % 20 === 0) look(); lift(air); if (!seen) return;
  const s = seaHeight(), lo = s - 0.35 - U.uSwell.value * 1.8, hi = Math.max(s, U.uWetH.value) + 0.3 + 0.12 * Math.max(U.uWave.value, S2WX.wave) + U.uSwell.value * 0.8;
  for (const c of on.chunks) {
    let a = 0, b = c.low.length; while (a < b) { const m = (a + b) >> 1; if (c.low[m] < hi) a = m + 1; else b = m; }
    c.wet = c.hi > lo && a > 0; c.m.geometry.setDrawRange(0, a * 3);
  }
  const sun = U.uAirSun.value as THREE.Vector3;
  if (tick++ % 6 && U.uFlash.value === flash && sun.dot(_sun) > 0.9998) return;   // (at once in a flash, and when the clock is turned)
  flash = U.uFlash.value; _sun.copy(sun); const keep = r.getRenderTarget(); r.setRenderTarget(sky.rt); r.render(sky.scene, sky.cam); r.setRenderTarget(keep);
}
/** Just before a camera draws the sea (main.ts, the world's onBeforeRender; topScene is drawn after it by the same camera):
 *  of the beaches that may be wet, those in its picture and not behind the island. hides: ocean/reef-cull.ts. */
export function sea2View(cam: THREE.Camera, hides?: (b: THREE.Box3) => boolean) {
  if (!on || !on.group.visible) return; frustumOf(cam, _f);
  for (const c of on.chunks) c.m.visible = c.wet && inView(_f, c.m.geometry.boundingBox!) && !hides?.(c.m.geometry.boundingBox!);
}
/** At the waterline (render/split.ts): the sea seen from the air lowered round the lens, and seen on that side alone. */
export function sea2Split(asAir: boolean, drop: number, done = false) {   // (done: both sides drawn)
  if (!on) return; oldMat.uniforms.uDrop.value = asAir ? drop : 0; on.group.visible = asAir; lift(asAir && !done); }
/** LAB: its two materials (tools/lab: a shader tried without a build), and what it takes. */
export const sea2Mats = () => [mSea, mShore];
export const sea2Stats = () => on && { shoreTris: on.tris, over: found.length, chunks: on.chunks.length, shown: on.chunks.filter((c) => c.m.visible).length, shownTris: on.chunks.reduce((n, c) => n + (c.m.visible ? c.m.geometry.drawRange.count / 3 : 0), 0) };
