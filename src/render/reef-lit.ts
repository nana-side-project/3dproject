// The reef out of the water (ADR 0009: the tide). Under the sea a reef surface is lit as before (render/common.ts shade:
// through the water, with caustics); where it stands above the still water there (the sea's height uSeaH where the tide
// reaches — tideReach, render/sea-reach.ts —, mean sea level in a pool cut off from the sea) it is lit by the open air
// instead (render/airlit.ts), as the island is — no caustics, no water's light — and it is wet: darker and deeper in
// colour, with the sky and the sun (the moon at night) glinting off it. What the waves still wash (a hand's breadth over the water) is wet
// through; above that it dries the longer the water has been gone: wet at the waterline, dry at the line the water stood
// at a while ago there (uWetH where the tide reaches, ocean/wet.ts — from the time alone, so a reload or a jump in time
// shows the same reef; a pool's water does not fall, so nothing in it is left wet by the tide). Reef within half a metre
// of the water keeps a little damp. Just under the water, where there is little of it, the reef keeps the open air's
// light, fading into the light under the sea by two metres down (no white glare in the shallows, no seam at the
// waterline). The look only: nothing here moves a coral, a rock or the sea.
import { AIRLIT } from './airlit';
import { AIRLIT2 } from './light2';
import { SEA_REACH } from './sea-reach';
import { FILM } from '../live/film';

const reefLit = (l2: boolean) => AIRLIT + (l2 ? AIRLIT2 : '') + SEA_REACH + /* glsl */ `
#ifndef REEF_LIT_DEF
#define REEF_LIT_DEF
// how wet a surface out of the water is, 0 dry .. 1 wet through; h: how high above the still water it stands (m), fell:
// how far above the water now it stood a while ago (m)
float reefWet(float h, float fellH){
  float wash = 1.0 - smoothstep(0.04, 0.12, h);                           // (the waves still wash it)
  float fell = 1.0 - smoothstep(0.0, max(fellH, 1e-3), h);                // (the water left it only a little while ago)
  float damp = 0.25 * (1.0 - smoothstep(0.3, 0.6, h));                     // (close over the water: never quite dry)
  return max(max(wash, fell * 0.85), damp);
}
${l2 ? `// the nets of light on the bottom, as caus2, but as fine as the small waves over a few metres of water throw them: meshes a hand
// or two across, sharp in the shallows and wider and softer deep down; far off, where they would only twinkle, caus2's own wide ones
float reefNet(vec3 wp, float depth){
  vec2 xz = wp.xz - SUN.xz / max(SUN.y, 0.3) * (wp.y - uSeaH); float far = max(smoothstep(14.0, 40.0, distance(wp, uCamPos)), smoothstep(4.0, 14.0, depth));
  float c = caustic(xz * 0.21 + vec2(3.1, 1.7), uTime * 0.40) * mix(0.85, 0.45, far);
  if (uLowFx < 0.5) c += caustic(xz * 0.075, uTime * 0.45) * 0.65 * far + caustic(xz.yx * 0.46 + vec2(0.7, 5.3), uTime * 0.36) * 0.75 * (1.0 - far);
  return c * uSunI * mix(1.35, 1.7, (1.0 - step(uSeaH, uCamPos.y)) * (1.0 - far)) * smoothstep(0.5, 0.88, SUN.y) * caveLight(wp).x;
}
` : ''}vec3 reefLit(vec3 alb, vec3 wp, vec3 n, float causAmt){
  float k = tideReach(wp.xz), top = uSeaH * k;                              // (the still water's top here: read outside the branch)
  float up = smoothstep(top - 0.005, top + 0.025, wp.y);                    // (out of the water: over a thin edge)
  // (under a film of water: how little of it there is over this point, 1 at the waterline, gone by two metres down)
  float depth = max(top - wp.y, 0.0), thin = exp(-depth / 0.5) * (1.0 - up);
  // under the water, as render/common.ts shade() works it out, with its caustics kept apart (none out of the water) — the
  // water it is lit through measured from the water's top here (shade's absorb and absorbSeen take the sea's height:
  // in a tide pool at low water that would leave it no water at all)
  ${l2 ? `// (look 2: what stands in the sun's way — a coral, a rock, a resident, a tree on the shore — throws its shade through the water
  // too: render/land-shadow.ts, off the reef's own shadow shapes, reef2.ts. The nets of light are the sun's: none in the shade)
  float sh2 = mix(l2Vis(wp, n, 0.0, 1.0), 1.0, (0.18 + 0.32 * uNight) * smoothstep(0.0, 0.8, depth) * (1.0 - up));   // (water throws light about: no shade in it is black, the moon's least)
  // (from in the water a lens set for the residents: the sunlit sand short of white, so that the nets of light and the shade are seen on it)
  float inW = 1.0 - step(uSeaH, uCamPos.y), sunny = 1.6 * mix(1.0, 0.70, inW * smoothstep(0.3, 0.9, uSunI));
  ` : ''}vec3 cz = vec3(0.95, 1.0, 0.95) * exp(-depth * uAbs) * ${l2 ? 'reefNet(wp, depth)' : 'caus2(wp)'} * max(n.y, 0.0) * causAmt * alb * (1.0 - up)${l2 ? ' * sh2' : ''};
  vec3 col = fogIt(alb * lightAt(n, caveLight(wp + n * 0.25)${l2 ? ' * vec2(sh2, 1.0)' : ''}) * ${l2 ? 'sunny' : '1.6'} * exp(-depth * uAbs * vec3(0.5, 0.78, 1.0)) + cz + lamp(alb, wp, n), wp);
${l2 && FILM ? `  // (?film=1: in the evening the whole bright surface over a few metres of water lights the bed, not the low sun)
  col += alb * (0.5 + 0.5 * uEve.rgb) * uEve.w * uAmb * inW * 0.34 * (0.65 + 0.35 * n.y) * (1.0 - up) * exp(-depth * uAbs * vec3(0.5, 0.78, 1.0)) * exp(-uFogDen * vec3(1.4, 1.0, 0.78) * distance(wp, uCamPos));
` : ''}  // (the glint only where the surface's bends are wider than a pixel: on fine coral and far off it would only twinkle
  // as the view moves — taken outside the branch)
  float sharp = 1.0 - smoothstep(0.08, 0.35, length(fwidth(n)));
  if (up > 0.0 || thin > 0.01) {   // (no texture is read in here: ANGLE/D3D11)
    float wet = mix(1.0, reefWet(wp.y - top, (uWetH - uSeaH) * k), up);${l2 ? ' wet = max(wet, 0.9 * s2Wet() * up * smoothstep(-0.3, 0.5, n.y));   // (or the rain)' : ''}
    // (the reef's colours are made for the light under the water, which shade lifts by 1.6 and adds its caustics to; in
    // the open air a little more, so a reef flat out of the water is about as bright as it was under it, and as the beach)
    vec3 a = alb * 2.0 * mix(1.0, 0.7, wet);
    a = max(mix(vec3(dot(a, vec3(0.3, 0.5, 0.2))), a, 1.0 + 0.3 * wet), 0.0);   // (wet: darker, and deeper in colour)
    ${l2 ? 'vec3 air = airLit2(a * L2_REEF, n, wp, 0.0, sh2, 1.0);' : 'vec3 air = airLit(a, n, wp, 0.0);'}
    vec3 v = normalize(uCamPos - wp), r = reflect(-v, n);
    float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 glint = skyAir(r, -1.0) * fr * 0.3 + sunAirCol() * pow(max(dot(r, uAirSun), 0.0), 16.0) * (1.0 - 0.7 * ${l2 ? 's2Cloud()' : 'uCloud'}) * 0.45${l2 ? ' * sh2' : ''};
    // (and the moon in it at night: as bright as its phase and height let it be (uMoonI), dimmed behind cloud — on a
    // moonlit low water the wet reef and its pools catch it, toward the moon. Off the surface smoothed toward the level
    // and soft, so it lies on the reef as a broad path of light, not a scatter of flecks off every ripple
    // — and so not dropped with the fine detail as the sun's glint is: the smoothed surface has none to twinkle)
    vec3 rm = reflect(-v, normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.7)));
    vec3 moonG = vec3(0.75, 0.8, 0.9) * uMoonI * pow(max(dot(rm, uAirMoon), 0.0), 10.0) * (1.0 - 0.7 * ${l2 ? 's2Cloud()' : 'uCloud'}) * smoothstep(0.0, 0.05, uAirMoon.y) * 0.8;
    // under a few centimetres of water a reef is lit much as it is just out of it — the same sun, little water to take
    // it — not as the full light under the sea (lifted for the deep, and nothing above to dim it): a little of the red
    // taken on the way down and back, and the caustics' net, faint where the film is too thin to bend the light
    vec3 under = air * exp(-depth * 2.0 * uAbs * vec3(0.5, 0.78, 1.0)) + cz * 0.6 * smoothstep(0.0, 0.15, depth);
    col = mix(col, fogIt(under, wp), thin);
    col = mix(col, fogIt(air + (glint * sharp + moonG) * wet, wp), up);
  }
  return col;
}
#endif
`;
export const REEF_LIT = reefLit(false);
/** The same in look 2 (render/look.ts): what is out of the water lit as the look-2 land is. */
export const REEF_LIT2 = reefLit(true);
