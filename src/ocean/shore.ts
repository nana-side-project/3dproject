// Ashore, where a sea has real land (ocean/land.ts): the forest canopy as a surface draped with the
// aerial photograph (bumpy with tree crowns, ragged where the photo's canopy ends), and the plants of a
// Yaeyama beach, placed where the photograph shows them: casuarina (モクマオウ) and screw pine (アダン)
// along the forest edge (in Dot's world, which has no casuarina, the beach forest's own テリハボク and ハスノハギリ
// there instead), beach naupaka (クサトベラ) and tree heliotrope (モンパノキ) on the upper beach.
import { RayToday } from './ray-today';
import { many, MODELS2, models2Root, models2Still, type Many, type ManyOpts } from '../render/models2';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, U } from '../render/common';
import { SURF_UNIFORMS } from '../render/surface';
import { AIRLIT } from '../render/airlit';
import { AIRLIT2, look2Far, look2Mat, look2Own, look2Plants, quietIds } from '../render/light2';
import { look2For } from '../render/look';
import { SEA_REACH } from '../render/sea-reach';
import { OPEN2 } from '../render/open2';
import { GroundBits } from './ground-bits';
import { Yard2 } from './yard2';
import { Tide2, TIDE_KINDS } from './tide2';
import { GROUND2_HEAD, GROUND2_ALBEDO, CANOPY2_HEAD, CANOPY2, ground2Uniforms } from '../render/ground2';
import { hash, smooth, R, rr, mulberry32, getStream, setStream } from '../core/math';
import { WORLD } from './scenery';
import { landOf, type Land } from './land';
import { buildForest } from './forest';
import { Crowns2 } from './crowns2';
import { Woods2 } from './woods2';
import { GHOST_VS, GHOST_FS, ghostable, makeGhosts, type GhostPlant } from './ghost';
import { leafCells, leafVeil } from './hanging';
import { makePlantCull, PAD } from './plant-cull';
import { Solids } from '../robots/solids';

// (the open air's light: render/airlit.ts, kept exported from here for the shore's users)
export { AIRLIT };

// the floor shader's view of the land: photo, cover, and how to light what is above the water
export function landUniforms(L: Land, l2 = false) {
  return { tPhoto: { value: L.near.photo }, tCover: { value: L.near.cover }, uLandHalf: { value: L.near.half },
    tPhotoF: { value: L.far.photo }, tCoverF: { value: L.far.cover }, uFarHalf: { value: L.far.half }, ...(l2 ? ground2Uniforms() : {}) };
}
// the photo and cover at a point: the close-in square's sharper copy where it reaches, else the island's
const LAND_TEX = /* glsl */ `
uniform sampler2D tPhoto; uniform sampler2D tCover; uniform float uLandHalf;
uniform sampler2D tPhotoF; uniform sampler2D tCoverF; uniform float uFarHalf;
void landTex(vec2 xz, out vec3 ph, out vec4 cv){
  vec2 uv = (xz + uLandHalf) / (2.0 * uLandHalf), uf = (xz + uFarHalf) / (2.0 * uFarHalf);
  float w = smoothstep(0.0, 8.0, uLandHalf - 2.0 - max(abs(xz.x), abs(xz.y)));
  ph = mix(texture2D(tPhotoF, uf).rgb, texture2D(tPhoto, uv).rgb, w);
  cv = mix(texture2D(tCoverF, uf), texture2D(tCover, uv), w);
}
`;
// (l2: look 2, render/look.ts — the shade of the trees is then taken off the light, not painted on the ground)
export const landFloor = (l2: boolean) => /* glsl */ `
${LAND_TEX}
${AIRLIT}${l2 ? AIRLIT2 + OPEN2 : ''}
${SEA_REACH}
// Dry land at wp, close up. The aerial photograph is half a metre a pixel: from the air it is the land,
// but at a walker's height it is a blur. So it only sets the broad colour; what the ground is made of comes
// from the land cover — coral sand (fine grain, ripples, bits of shell and coral, dark and glossy where the
// sea has just left it), grassland (blades in clumps, dry patches, little flowers), the forest floor under
// the trees (leaf litter over dark soil, roots), and grey limestone — each with its own relief.
float landH;   // (the relief at the last point asked)
vec4 landW;    // (the cover's weights there: sand, grass, litter, rock — for the relief's slope)
float landFw;  // (how much ground a pixel covers there, m)${l2 ? '\nfloat landCan, landWet;   // (how far under the trees it lies; how wet the sand is)' + GROUND2_HEAD : ''}
// the ground's relief (its height is this × 0.05 m), from the same cover as its colour: sand ripples, grass clumps,
// the leaves and roots of the forest floor, limestone; detail finer than the pixel left out, as in the colour
float landRelief(vec2 p){
  float rip = sin(dot(p, vec2(0.8, 0.6)) * 3.3 + vn2(p * 0.4) * 4.0) * 0.5 + 0.5;
  float clump = vn2(p * 1.6) * 0.6 + vn2(p * 5.0) * 0.4;
  float aaB = 1.0 - smoothstep(0.008, 0.022, landFw), aaL = 1.0 - smoothstep(0.02, 0.06, landFw);
  float blade = mix(0.5, vn2(vec2(p.x * 38.0, p.y * 38.0) + vn2(p * 9.0) * 3.0), aaB);
  vec2 pw = p + vec2(vn2(p * 2.3), vn2(p * 2.3 + 9.0)) * 0.5;
  float leaf = min(cellF1(pw * 7.0), cellF1(pw * 11.0 + 3.0) * 1.2);
  float root = 1.0 - smoothstep(0.0, 0.06, abs(vn2(p * 0.9 + 3.0) - 0.5));
  vec3 rc = texture2D(tRockC, p * 0.4).rgb;
  return landW.x * rip * 0.08 + landW.y * (blade * 0.25 + clump * 0.3) + landW.z * (mix(0.3, smoothstep(0.45, 0.15, leaf), aaL) * 0.2 + root * 0.35) + landW.w * (dot(rc, vec3(0.6)) + vn2(p * 3.0)) * 0.6;
}
vec3 landAlbedo(vec3 wp){
  vec3 ph; vec4 cv; landTex(wp.xz, ph, cv);
  vec2 p = wp.xz;
  // how much ground one pixel covers here (m): detail finer than about two pixels is faded to its average, or it
  // twinkles as the view moves (a fragment of shell, a grass blade, a flower, the size of a pixel or less, falls on
  // a pixel in one frame and between pixels in the next). (Taken here, outside any branch.)
  float fw = max(length(fwidth(p)), 1e-5);
${l2 ? '  float pl = dot(ph, vec3(0.333));\n' + GROUND2_ALBEDO : `  float aaFrag = 1.0 - smoothstep(0.004, 0.012, fw), aaBlade = 1.0 - smoothstep(0.008, 0.022, fw), aaFlower = 1.0 - smoothstep(0.006, 0.018, fw), aaLeaf = 1.0 - smoothstep(0.02, 0.06, fw);
  float sandW = smoothstep(0.15, 0.6, cv.g), rockW = smoothstep(0.2, 0.7, cv.b) * (1.0 - sandW * 0.5), canW = smoothstep(0.25, 0.75, cv.r);
  float grassW = max(0.0, 1.0 - sandW - rockW) * (1.0 - canW) * smoothstep(0.45, 1.1, wp.y);   // (by the water it is all beach)
  sandW = max(sandW, 1.0 - smoothstep(0.45, 1.1, wp.y)) * (1.0 - rockW * 0.6);
  float litterW = canW * max(0.0, 1.0 - sandW * 0.7 - rockW);
  float pl = dot(ph, vec3(0.333));
  // sand: the texture's grain, a pale coral white warmed by the photo, scattered fragments, faint ripples
  float g = dot(texture2D(tSandC, p * 0.35).rgb, vec3(0.333)) / 0.6;
  float rip = sin(dot(p, vec2(0.8, 0.6)) * 3.3 + vn2(p * 0.4) * 4.0) * 0.5 + 0.5;
  vec3 sand = vec3(0.86, 0.82, 0.73) * (0.82 + 0.25 * g) * mix(vec3(1.0), ph / max(pl, 0.05), 0.25) * (0.94 + 0.08 * rip);
  float frag = (1.0 - smoothstep(0.03, 0.09, cellF1(p * 6.0))) * step(0.82, hash2(floor(p * 6.0))) * aaFrag;
  sand = mix(sand, vec3(0.96, 0.93, 0.86), frag * 0.8);
  // grass: clumps of blades (fine streaks), greener and yellower patches, bare sandy gaps, a few flowers
  float clump = vn2(p * 1.6) * 0.6 + vn2(p * 5.0) * 0.4, blade = mix(0.5, vn2(vec2(p.x * 38.0, p.y * 38.0) + vn2(p * 9.0) * 3.0), aaBlade);
  vec3 grass = mix(vec3(0.34, 0.42, 0.18), vec3(0.52, 0.5, 0.26), smoothstep(0.45, 0.75, vn2(p * 0.35 + 4.0)));
  grass = mix(grass, ph * 1.15, 0.3) * (0.7 + 0.45 * blade) * (0.8 + 0.3 * clump);
  grass = mix(grass, sand * 0.9, smoothstep(0.65, 0.85, vn2(p * 0.7 + 11.0)) * 0.6);
  grass = mix(grass, vec3(0.9, 0.85, 0.5), (1.0 - smoothstep(0.02, 0.06, cellF1(p * 3.0 + 7.0))) * step(0.93, hash2(floor(p * 3.0 + 7.0))) * aaFlower);
  // the forest floor: dark soil under a layer of dry leaves (browns, ochres, the odd green one), roots
  vec2 pw = p + vec2(vn2(p * 2.3), vn2(p * 2.3 + 9.0)) * 0.5;   // (warped, so the leaves lie at random rather than in rows)
  float leaf = min(cellF1(pw * 7.0), cellF1(pw * 11.0 + 3.0) * 1.2), lv = hash2(floor(pw * 7.0)) * 0.6 + vn2(p * 3.0) * 0.4;
  float leafK = mix(0.45, smoothstep(0.42, 0.22, leaf), aaLeaf);   // (far off, the leaves' average cover)
  vec3 litter = mix(vec3(0.2, 0.16, 0.12), mix(vec3(0.4, 0.32, 0.22), vec3(0.3, 0.25, 0.18), lv), leafK * (0.45 + 0.4 * vn2(p * 0.8)));
  litter = mix(litter, vec3(0.3, 0.36, 0.16), step(0.92, lv) * smoothstep(0.4, 0.2, leaf) * aaLeaf);
  float root = 1.0 - smoothstep(0.0, 0.06, abs(vn2(p * 0.9 + 3.0) - 0.5));
  litter = mix(litter, vec3(0.33, 0.27, 0.2), root * 0.6);
  // limestone: grey, pitted and sharp (raised coral rock), stained dark in the hollows
  vec3 rc = texture2D(tRockC, p * 0.4).rgb;
  vec3 rock = mix(vec3(0.62, 0.6, 0.55), rc * 1.3, 0.5) * (0.75 + 0.35 * vn2(p * 2.0));
  vec3 a = sand * sandW + grass * grassW + litter * litterW + rock * rockW;
  a /= max(sandW + grassW + litterW + rockW, 1e-3);
  a *= mix(1.0, 0.45 + 0.55 * dapple(wp, wp.y + 8.0), canW * (1.0 - sandW * 0.8));   // (in the shade of the trees, flecked with sun)
  float wsum = max(sandW + grassW + litterW + rockW, 1e-3);
  landW = vec4(sandW, grassW, litterW, rockW) / wsum; landFw = fw;
  landH = sandW * (rip * 0.08 + frag * 0.15) + grassW * (blade * 0.25 + clump * 0.3) + litterW * (mix(0.3, smoothstep(0.45, 0.15, leaf), aaLeaf) * 0.2 + root * 0.35) + rockW * (dot(rc, vec3(0.6)) + vn2(p * 3.0)) * 0.6;`}
  // wet sand by the water: darker, a little glossy (see airLit's caller), then the swash line — the waves running up
  // the sand and back, higher and whiter as they are bigger (in a storm, far up the beach)
  float run = 0.08 + 0.22 * uWave, sph = vn2(wp.xz * 0.15) * 6.2832;
  float swash = run * (0.55 + 0.45 * sin(uTime * 0.55 + sph));
  // (over the still water there, not y = 0: the tide in or out — ADR 0009; a pool's water at mean sea level)
  float wh = wp.y - uSeaH * tideReach(wp.xz);
  float wet = 1.0 - smoothstep(0.02, 0.5 + run, wh);${l2 ? ' wet *= 1.0 - uL2Sea; landWet = wet;\n  a = mix(a, dot(a, vec3(0.3, 0.55, 0.15)) * vec3(1.06, 1.0, 0.875), sandW * (1.0 - smoothstep(0.25, 1.0, wh)) * 0.85);   // (by the water the sand takes the hue of the sand under it: the photo there is tinted by the lagoon)' : ''}
  vec3 col = mix(a, a * vec3(${l2 ? '0.83, 0.81, 0.8' : '0.66, 0.7, 0.74'}), wet * 0.85);
  float lace = smoothstep(0.35, 0.75, vn2(wp.xz * 2.2 + vec2(uTime * 0.25, -uTime * 0.18)) + 0.25 * vn2(wp.xz * 7.0));
  float foam = (1.0 - smoothstep(0.0, 0.05 + 0.03 * uWave, abs(wh - swash))) * lace * sandW * smoothstep(0.45, 0.9, uWave)${l2 ? ' * (1.0 - uL2Sea)' : ''};
  return mix(col, vec3(0.92, 0.95, 0.96), foam * 0.8);
}
// the relief's slope by differences over about a pixel's width of ground (not the screen's derivatives: those are
// shared by each 2×2 block of pixels, and as the view moves the blocks slide across the ripples and the shading
// twinkles — worst with the sun low)
vec3 landNormal(vec3 wp, vec3 n){
${l2 ? '  return normalize(n - vec3(g2Slope.x, 0.0, g2Slope.y));' : `  float e = clamp(landFw, 0.01, 0.25);
  vec2 p = wp.xz;
  float h0 = landRelief(p), hx = landRelief(p + vec2(e, 0.0)), hz = landRelief(p + vec2(0.0, e));
  vec2 g = vec2(hx - h0, hz - h0) / e * 0.05;
  return normalize(n - vec3(g.x, 0.0, g.y));`}
}${l2 ? `
// the dry land's light, look 2: sun and shadow, the sky (less of it under the trees), the wet sand's sheen
vec3 landLit(vec3 la, vec3 n, vec3 wp, float ao){
  float farF = smoothstep(55.0, 105.0, distance(uCamPos, wp)) * landCan;   // (under the crowns that stand there from afar, ocean/crowns2.ts, it is dark: no shadow map reaches so far)
  float vis = l2Vis(wp, n, 0.0, mix(1.0, (0.22 + 0.78 * dapple(wp, wp.y + 8.0)) * (1.0 - 0.65 * farF), landCan));
  // (the sun through the gaps of a crown: round, soft flecks that wander with the leaves; the shadow map's leaves, few and large, let hardly any by)
  { vec2 q = wp.xz + uL2Dir.xz / max(uL2Dir.y, 0.3) * 4.5; q += vec2(sin(uTime * 0.7 + q.y * 0.7), cos(uTime * 0.6 + q.x * 0.7)) * 0.05; float f = vn2(q * 1.9) * 0.42 + vn2(q * 4.3 + 7.0) * 0.58;
    vis = max(vis, smoothstep(0.60, 0.80, f) * 0.85 * smoothstep(0.1, 0.5, g2Crown) * (1.0 - farF) * smoothstep(0.25, 0.5, uL2Dir.y) * (1.0 - uL2Dir.w)); }
  vec4 op = open2Ground(wp); float occ = ao * (0.1 + 0.9 * op.w * clamp(1.0 + 0.8 * dot(n - vec3(0.0, 1.0, 0.0), normalize(op.xyz + vec3(0.0, 0.02, 0.0))), 0.4, 1.4)) * open2Bodies(wp, n) * (1.0 - 0.5 * farF);
  vec3 c = airLit2(la, n, wp, 0.0, vis, occ);
  // (wet by the sea, or with rain: a film on the grains, and still water in the hollows that mirrors the sky)
  float am = l2Amb, wk = max(landWet * landWet * 0.8, g2Rain.x * 0.8), pd = g2Rain.y;
  c = l2Sheen(c, n, wp, mix(0.42, 0.33, g2Rain.x), wk * (1.0 - pd), vis, occ); l2Amb = am * (1.0 - 0.5 * pd);
  if (pd > 0.0) {   // (a puddle: its bed seen through it, and at a slant what stands beyond — the trees, dark, and the sky over and between them)
    vec3 V = normalize(uCamPos - wp); vec2 rp = vec2(0.0); float far = smoothstep(14.0, 5.0, distance(uCamPos, wp));
    for (int i = 0; i < 2; i++) {   // (rings where drops fall)
      vec2 q = wp.xz * (i == 0 ? 3.1 : 5.3) + float(i) * 7.3, id = floor(q); float t = uTime * 1.3 + hash2(id) * 9.0, k = floor(t), a = t - k;
      vec2 o = q - id - 0.5 - (vec2(hash2(id + k * 3.7), hash2(id.yx + k * 5.1 + 2.0)) - 0.5) * 0.4; float r = length(o);
      rp += o / max(r, 0.02) * sin((r - a * 0.32) * 55.0) * smoothstep(0.07, 0.0, abs(r - a * 0.32)) * (1.0 - a) * 0.16;
    }
    vec3 nw = normalize(vec3(rp.x * far + 0.012 * (vn2(wp.xz * 9.0 + uTime) - 0.5), 1.0, rp.y * far + 0.012 * (vn2(wp.zx * 9.0 - uTime) - 0.5))), r = reflect(-V, nw); r.y = max(r.y, 0.02);
    vec2 to = r.xz / max(length(r.xz), 1e-3); float up = r.y / max(length(r.xz), 1e-3), hid = 0.0;
    for (int i = 0; i < 3; i++) {
      float D = i == 0 ? 3.5 : i == 1 ? 8.0 : 17.0; vec2 q = wp.xz + to * D; float cr = textureLod(tCover, clamp(q / uLandHalf * 0.5 + 0.5, 0.0, 1.0), 1.0).r;
      hid = max(hid, smoothstep(0.08, 0.4, cr) * smoothstep(1.35, 0.7, (wp.y + up * D) / (wp.y + 2.4 + 3.6 * vn2(q * 0.45) + 0.7 * vn2(q * 2.6))));
    }
    hid = max(hid, 1.0 - smoothstep(0.15, 0.75, op.w + dot(op.xyz, r) * 0.4));
    vec3 sky = mix(s2Air(r), l2Sky(vec3(0.0, 1.0, 0.0)) * vec3(0.075, 0.10, 0.06), hid * 0.93);
    sky *= mix(1.0, 0.45 + 1.0 * vn2(to * up * 1.3 + r.xz * 2.1 + wp.xz * 0.16 + vec2(uTime * 0.01, 3.0)), (1.0 - hid) * uS2Dir.w);   // (the cloud's own swags and hollows)
    float fr = 0.05 + 0.95 * pow(1.0 - max(dot(V, nw), 0.0), 2.5); c = l2Enc(mix(l2Lin(c) * (1.0 - 0.40 * pd), sky, fr * smoothstep(0.0, 0.8, pd)));   // (a little more of a mirror than water is: seen from a man's height the sky in it is what tells a puddle from a stain)
  }
  return c;
}` : ''}
`;

// tree crowns: domes about 2.5 m across on a jittered 3.5 m grid
function crowns(x: number, z: number) {
  const C = 3.5, ci = Math.floor(x / C), cj = Math.floor(z / C);
  let b = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const ii = ci + i, jj = cj + j;
    const cx = (ii + hash(ii, jj)) * C, cz = (jj + hash(ii + 71, jj - 13)) * C, r = 1.6 + hash(ii - 5, jj + 9) * 1.4;
    const d2 = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r);
    if (d2 < 1) b = Math.max(b, Math.sqrt(1 - d2) * (0.7 + 0.6 * hash(ii + 3, jj + 3)));
  }
  return b;
}

// today's shapes and the made models that stand in for them (public/models, art/OBJECTS.md)
const MADE: Record<string, Pick<ManyOpts, 'id' | 'state' | 'lean'>> = {
  naupaka: { id: 'kusatobera', state: 'whole' },
  drift: { id: 'ryuboku', state: 'whole' },
  pandanus: { id: 'adan', state: 'full' },
  heliotrope: { id: 'monpanoki', state: 'whole', lean: true },
  rock: { id: 'iwa', state: (_i, x, z) => 'abcd'[Math.floor(hash(x * 2.7 + 3, z * 1.9) * 4) & 3] },
};

export function buildShore(loc: any, group: THREE.Group, T: any, obst: { raise(x: number, z: number, top: number): void }) {
  const L = landOf(loc.id)!, l2 = look2For(loc);   // (l2: look 2, render/look.ts)
  const f = loc.f as (x: number, z: number) => number;
  const can = L.canopy, sand = L.sand;
  const FAR = L.far.half - 8;
  // how deep into the forest: canopy averaged over a wide ring (edges are low, the middle is tall)
  const inner = (x: number, z: number) => {
    let s = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; s += can(x + Math.cos(a) * 9, z + Math.sin(a) * 9); }
    return s / 8;
  };

  /* ---------- the canopy ---------- */
  const top = (x: number, z: number) => {
    const c = can(x, z);
    if (c < 0.08) return { y: f(x, z) - 0.3, c };
    const tall = 2.2 + 4.8 * smooth(0.2, 0.85, inner(x, z));
    return { y: f(x, z) + (tall + 1.3 * crowns(x, z)) * smooth(0.08, 0.5, c), c };
  };
  const canopyMat0 = mat(
    `attribute float aC; varying vec3 vWp; varying vec3 vN; varying float vC;
     void main(){ vec3 p = position; float w = smoothstep(1.0, 6.0, p.y);
       float wk = clamp(uWind.z / 10.0, 0.0, 1.8);
       p.xz += vec2(sin(uTime * 0.9 + p.x * 0.3 + p.z * 0.2), cos(uTime * 0.7 + p.z * 0.3)) * 0.06 * w * (0.5 + 0.8 * wk) + uWind.xy * w * wk * wk * 0.12;
       vWp = p; vN = normal; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    `${LAND_TEX}
     ${AIRLIT}${l2 ? AIRLIT2 + CANOPY2_HEAD : ''}
     varying vec3 vWp; varying vec3 vN; varying float vC; uniform float uNear; uniform vec4 uClear[16]; uniform int uClearN;
     void main(){
       vec3 ph; vec4 cv; landTex(vWp.xz, ph, cv);
       float nz = vn2(vWp.xz * 0.9) * 0.6 + vn2(vWp.xz * 3.1 + 7.0) * 0.4;
       // ragged where the forest ends, and opened where the trees close by take over (ocean/forest.ts): edges soft over a
       // pixel and drawn as coverage when the scene is multisampled, so they do not crawl as the view moves
       float e1 = cv.r - (0.3 + 0.3 * nz), e2 = length(vWp.xz - uCamPos.xz) - uNear * (0.9 + 0.2 * nz);
       float cover = min(smoothstep(-1.0, 1.0, e1 / max(fwidth(e1), 1e-4)), smoothstep(-1.0, 1.0, e2 / max(fwidth(e2), 1e-4)));
       if (cover < mix(0.5, 0.02, uA2C)) discard;
       if (length(vWp.xz - uCut.xz) < uCut.w * (0.85 + 0.3 * nz)) discard;   // (opened up over a resident being watched from above)
       for (int i = 0; i < 16; i++) { if (i >= uClearN) break; vec4 c = uClear[i]; if (length(vWp.xz - c.xy) < c.w * (0.9 + 0.2 * nz)) discard; }   // (where the residents have felled trees)
       vec3 n = normalize(vN);
       float under = gl_FrontFacing ? 1.0 : 0.3;                       // seen from beneath: the shade inside the crowns
${l2 ? CANOPY2 : `       // leafy texture: clumps of light and shade at the scale of branches
       float leaf = vn2(vWp.xz * 4.3 + vWp.y * 2.0) * 0.5 + vn2(vWp.xz * 11.0 - vWp.y * 3.0) * 0.5;
       n = normalize(n + vec3(leaf - 0.5, 0.0, vn2(vWp.zx * 4.1) - 0.5) * 0.9);
       // the colour of the trees themselves (ocean/forest.ts: their kinds' greens, in patches a crown or a stand
       // across), lightened and darkened as the photograph is, so that where the surface gives way to the trees
       // close by there is no seam; the photograph only lends a little of its own hue
       float cr = vn2(vWp.xz * 0.3), st = vn2(vWp.xz * 0.045 + 13.0);
       vec3 tint = mix(vec3(0.17, 0.3, 0.11), vec3(0.3, 0.4, 0.15), smoothstep(0.35, 0.75, st));
       tint = mix(tint, vec3(0.24, 0.4, 0.15), smoothstep(0.55, 0.85, cr) * 0.7);
       float pl = dot(ph, vec3(0.333));
       vec3 alb = mix(tint * clamp(pl / 0.3, 0.7, 1.15), ph * 0.7, 0.15) * 0.82;
       alb *= (0.68 + 0.5 * leaf) * mix(0.38, 1.1, smoothstep(0.2, 0.62, vn2(vWp.xz * 0.55 + 3.0)) * 0.7 + smoothstep(0.3, 0.7, cr) * 0.3) * mix(0.55, 1.0, smoothstep(-0.3, 0.8, n.y));   // (crowns in light and shade; the sides of the forest in shade)
       gl_FragColor = vec4(fogIt(airLit(alb * under, n, vWp, 0.5), vWp), mix(1.0, cover, uA2C));
`}     }`,
    { uniforms: { ...landUniforms(L, l2), uNear: { value: 0 }, uClear: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uClearN: { value: 0 } }, opts: { side: THREE.DoubleSide, alphaToCoverage: true } });
  const canopyMat = l2 ? look2Mat(canopyMat0) : canopyMat0;
  // a grid of step S over +-E1, leaving out what lies inside +-E0 (drawn finer by the other)
  const canopyMesh = (E0: number, E1: number, S: number) => {
    const N = Math.round(2 * E1 / S) + 1;
    const pos = new Float32Array(N * N * 3), aC = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -E1 + i * S, z = -E1 + j * S, k = j * N + i;
      const c = can(x, z);
      const y = c < 0.08 ? f(x, z) + 1.3 : top(x, z).y;   // (the edge hangs down like the outer leaves, not to the ground)
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; aC[k] = c;
    }
    const idx: number[] = [];
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
      if (Math.max(aC[a], aC[b], aC[c], aC[d]) < 0.12) continue;
      const x0 = -E1 + i * S, z0 = -E1 + j * S;
      if (E0 > 0 && x0 >= -E0 && x0 + S <= E0 && z0 >= -E0 && z0 + S <= E0) continue;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aC', new THREE.BufferAttribute(aC, 1));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, canopyMat);
    // (drawn in squares, four by four, those out of the picture left out: the same surface, its triangles shared out and
    // its corners shared by all. The first is the mesh itself; the others' ids from a stream of their own)
    const by = new Map<number, number[]>(), TILE = E1 / 2, T1 = 4;
    for (let k = 0; k < idx.length; k += 3) {
      const a = Math.min(idx[k], idx[k + 1], idx[k + 2]), t = Math.floor((a % N) * S / TILE) + Math.floor(Math.floor(a / N) * S / TILE) * T1;   // (by its square's first corner, as laid above)
      let l = by.get(t); if (!l) by.set(t, l = []); l.push(idx[k], idx[k + 1], idx[k + 2]);
    }
    const keepM = Math.random, box = new THREE.Box3(), v = new THREE.Vector3(); Math.random = mulberry32(0x74696c65);
    const out: THREE.Mesh[] = [];
    try {
      for (const l of by.values()) {
        const own = !out.length, tg = own ? g : new THREE.BufferGeometry();
        if (!own) for (const k in g.attributes) tg.setAttribute(k, g.attributes[k]);
        tg.setIndex(l); box.makeEmpty(); for (const k of l) box.expandByPoint(v.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, k));
        tg.boundingBox = box.clone().expandByScalar(PAD); tg.boundingSphere = tg.boundingBox.getBoundingSphere(new THREE.Sphere());   // (the wind and all)
        const tm = own ? m : new THREE.Mesh(tg, canopyMat); group.add(tm); out.push(tm);
      }
    } finally { Math.random = keepM; }
    return out;
  };
  const E = WORLD;
  const cull = T.cull = makePlantCull(U.uCamPos.value, SHRUB_ZOOM);   // (each camera says so just before it draws: main.ts)
  const canopy = [...canopyMesh(0, E, 1.5), ...canopyMesh(E, FAR, 3)];
  cull.tiles(canopy);
  // (look 2 on the residents' island: from afar every tree has a crown of its own, ocean/crowns2.ts, and this surface is not drawn)
  const crowned = l2 && loc.world === 'planet' && MODELS2; if (crowned) for (const m of canopy) m.layers.mask = 0;
  // the drone and birds keep above the treetops: near the modelled sea from a 1 m grid, further out
  // from the shape itself
  T.over = (x: number, z: number) => (can(x, z) < 0.3 ? -1e9 : top(x, z).y + 0.5);
  T.landCover = (x: number, z: number) => ({ can: forest.cleared(x, z) ? 0 : can(x, z), sand: sand(x, z) });   // (felled ground: open)
  // (the canopy is no longer solid as a block: the drone cruising by keeps above it by T.over, but flown by
  // hand it can go in among the trees, which stand apart — see forest.push)
  void obst;

  /* ---------- plants of the beach and the forest edge ---------- */
  type Spot = { x: number; z: number; y: number; s: number; ry: number; m?: THREE.Matrix4 };   // (m: where it is drawn, kept as placed)
  const lists: Record<string, Spot[]> = { casuarina: [], pandanus: [], naupaka: [], heliotrope: [], drift: [], rock: [] };
  const cellsOf: Record<string, Map<string, Spot[]>> = {};
  const far = (list: Spot[], x: number, z: number, d: number) => {   // nothing of this kind within d
    const kind = Object.keys(lists).find((k) => lists[k] === list)!, M = (cellsOf[kind] ??= new Map());
    const ci = Math.floor(x / 8), cj = Math.floor(z / 8);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) for (const p of M.get(i + ',' + j) || []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < d * d) return false;
    return true;
  };
  const add = (kind: string, sp: Spot) => { lists[kind].push(sp); const k = Math.floor(sp.x / 8) + ',' + Math.floor(sp.z / 8), M = (cellsOf[kind] ??= new Map()); if (!M.has(k)) M.set(k, []); M.get(k)!.push(sp); };
  const near = (fn: (x: number, z: number) => number, x: number, z: number, r: number) => {
    let m = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; m = Math.max(m, fn(x + Math.cos(a) * r, z + Math.sin(a) * r)); } return m;
  };
  for (let t = 0; t < 400000; t++) {
    const x = rr(-FAR, FAR), z = rr(-FAR, FAR), y = f(x, z);
    if (y < 0.5) continue;
    const c = can(x, z), sd = sand(x, z);
    if (c > 0.35 && c < 0.9 && near(sand, x, z, 7) > 0.5 && lists.casuarina.length < 340 && far(lists.casuarina, x, z, 6)) add('casuarina', { x, z, y, s: rr(7, 12), ry: R() * 6.28 });
    else if (c > 0.15 && c < 0.7 && near(sand, x, z, 4) > 0.4 && lists.pandanus.length < 460 && far(lists.pandanus, x, z, 4.2)) add('pandanus', { x, z, y, s: rr(2.6, 4.2), ry: R() * 6.28 });
    else if (sd > 0.35 && c < 0.3 && near(can, x, z, 4) > 0.4 && y > 0.9 && lists.naupaka.length < 560 && far(lists.naupaka, x, z, 2.0)) add('naupaka', { x, z, y, s: rr(1.4, 2.4), ry: R() * 6.28 });
    else if (sd > 0.6 && c < 0.1 && near(can, x, z, 10) > 0.3 && y > 1.1 && lists.heliotrope.length < 120 && far(lists.heliotrope, x, z, 6)) add('heliotrope', { x, z, y, s: rr(2.4, 4), ry: R() * 6.28 });
    else if (sd > 0.5 && c < 0.2 && y > 0.7 && y < 1.5 && lists.drift.length < 160 && far(lists.drift, x, z, 7)) add('drift', { x, z, y: y + 0.08, s: rr(1.6, 4.5), ry: R() * 6.28 });
    else if ((L.rock(x, z) > 0.4 || (y < 0.9 && hash(x * 3.3, z * 1.7) < 0.15)) && lists.rock.length < 260 && far(lists.rock, x, z, 3)) add('rock', { x, z, y: y + 0.05, s: rr(0.4, 1.4), ry: R() * 6.28 });
  }
  const geos = fineGeos();
  // (the rounder shapes these replace took 52 of the world's Math.random draws for their ids, at this point of the
  // build: drawn all the same, so the island's later draws — and its residents' days — stay as they were)
  for (let k = 0; k < 52; k++) Math.random();
  const plantMatOf = (thin: boolean) => mat(
    GHOST_VS + (thin ? THIN_VS : '') + `attribute vec3 aTint; attribute float aSway; varying vec3 vWp; varying vec3 vN; varying vec3 vCol;
     void main(){
       vec4 w = modelMatrix * instanceMatrix * vec4(${thin ? 'thinned(position)' : 'position'}, 1.0);
       float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
       float wk = clamp(uWind.z / 10.0, 0.0, 1.8);
       w.xz += vec2(sin(uTime * 1.3 + ph), cos(uTime * 1.1 + ph * 1.7)) * aSway * (0.06 + 0.1 * wk) + uWind.xy * aSway * wk * wk * 0.08 * (0.7 + 0.3 * sin(uTime * 1.7 + ph));
       vWp = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
       vCol = aTint * (0.85 + 0.3 * fract(sin(ph * 12.9) * 43758.5)); ghostVs();
       gl_Position = projectionMatrix * viewMatrix * w;${thin ? ' if (shut) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);' : ''} }`,
    `${AIRLIT}${l2 ? AIRLIT2 : ''}${GHOST_FS}
     varying vec3 vWp; varying vec3 vN; varying vec3 vCol;
     void main(){
       if (ghostCut()) discard;   // (a plant seen through, between the camera and a resident being watched: ocean/ghost.ts)
       vec3 n = normalize(vN); if (!gl_FrontFacing) n = normalize(-n * 0.4 + vec3(0.0, 0.9, 0.0));   // (a leaf seen from beneath: the light comes through it)
       n = normalize(n + vec3(0.0, 0.35, 0.0));
       ${l2 ? `// (look 2: green is leaf, waxy and let through by the light; grey and brown is bark, driftwood, rock)
       float leafy = smoothstep(0.02, 0.1, vCol.g - vCol.r);
       float vis = l2Vis(vWp, n, 0.06 + 0.14 * leafy, 1.0), occ = mix(0.7, 1.0, smoothstep(-0.6, 0.8, n.y));
       vec3 c = airLit2(vCol * mix(vec3(1.0), L2_LEAF, leafy), n, vWp, 0.7 * leafy, vis, occ);
       c = l2Sheen(c, n, vWp, mix(0.85, 0.5, leafy), 0.45, vis, occ);
       gl_FragColor = vec4(fogIt(ghostCol(c), vWp), ghostA(1.0));` : 'gl_FragColor = vec4(fogIt(ghostCol(airLit(vCol, n, vWp, 0.7)), vWp), ghostA(1.0));'}
     }`, { uniforms: thin ? { uShrubZoom: SHRUB_ZOOM } : {}, opts: { side: THREE.DoubleSide, alphaToCoverage: true } });
  const plantMat = l2 ? look2Mat(plantMatOf(false), {}) : plantMatOf(false);
  const e = new THREE.Euler(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  let count = 0, thinMat: THREE.ShaderMaterial | null = null;
  // (the plants that may be seen through, between the camera and a resident being watched — the beach's growing ones,
  // each as the upright cylinder its drawn shape fills; not the driftwood or the rocks: ocean/ghost.ts)
  const ghosts = makeGhosts(), fixedGhosts: GhostPlant[] = [];
  // Dot's world has none of the casuarina, brought to the Ryukyus by people (owner 2026-10-26: only what has always
  // lived on the island; 2026-10-31, the nature team's proposal): there the same places along the forest edge, the same
  // heights, are the beach forest's own trees — テリハボク, and ハスノハギリ among them (below, once the forest is built).
  // The same random numbers are drawn either way: the beach and its residents' days stay as they were.
  const native = loc.world === 'planet', meshOf: Record<string, THREE.InstancedMesh> = {};
  for (const kind in lists) {
    const list = lists[kind]; if (!list.length) continue;
    const mesh = native && kind === 'casuarina' ? null : new THREE.InstancedMesh(geos[kind], plantMat, list.length);
    if (!mesh) THREE.MathUtils.generateUUID();   // (the id the casuarinas' mesh drew)
    if (mesh && kind !== 'drift' && kind !== 'rock') {
      ghostable(mesh);
      const g = geos[kind]; if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox!, wide = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z);
      list.forEach((it, i) => fixedGhosts.push({ mesh, i, key: kind + i, x: it.x, z: it.z, y0: it.y - 0.1, y1: it.y - 0.1 + bb.max.y * it.s, r: Math.max(0.4, wide * it.s), g: 0, t: 0 }));
    }
    list.forEach((it, i) => {
      q.setFromEuler(e.set((R() - 0.5) * 0.12, it.ry, (R() - 0.5) * 0.12));
      if (kind === 'drift') s3.set(it.s, it.s * 0.45, it.s * 0.45); else s3.set(it.s * rr(0.85, 1.15), it.s, it.s * rr(0.85, 1.15));
      m4.compose(p3.set(it.x, it.y - 0.1, it.z), q, s3);
      if (l2 && kind === 'drift') {   // (look 2: a log lies along the slope, part sunk, not held level over it. Only as drawn: what is solid stays)
        const d = 0.32 * it.s, ux = Math.cos(it.ry) * d, uz = -Math.sin(it.ry) * d, vx = Math.sin(it.ry) * 0.15, vz = Math.cos(it.ry) * 0.15, H = (x: number, z: number) => T.drawn(it.x + x, it.z + z);
        const X = new THREE.Vector3(2 * ux, H(ux, uz) - H(-ux, -uz), 2 * uz).normalize(), Z = new THREE.Vector3(2 * vx, H(vx, vz) - H(-vx, -vz), 2 * vz), Y = Z.cross(X).normalize();
        m4.makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y)).scale(s3).setPosition(it.x, (H(ux, uz) + H(-ux, -uz) + H(0, 0)) / 3 + 0.012 * it.s, it.z);
      }
      mesh?.setMatrixAt(i, m4);
      it.m = m4.clone();   // (kept for trunks() below: no draw of its own)
    });
    if (!mesh) continue;
    mesh.frustumCulled = false; if (l2) look2Plants.set(mesh, { mat: plantMat });
    group.add(mesh); count += list.length;
    // (the shrubs thin out with distance, and are drawn with fewer leaves once those are gone: thinLevels below. What
    // that adds takes its ids from a stream of its own: the island's draws stay as they were)
    const thin: { mesh: THREE.InstancedMesh; from: number }[] = [];
    if (l2 && geos[kind].getAttribute('aRank')) {   // (look 2 alone: the old look keeps every leaf)
      const keepM = Math.random; Math.random = mulberry32(0x7468696e);
      try {
        if (!thinMat) look2Own.add(thinMat = look2Mat(plantMatOf(true)));
        mesh.material = thinMat; look2Plants.set(mesh, { mat: plantMat });   // (its shadow is the whole shrub's, whoever looks: render/land-shadow.ts)
        for (const l of thinLevels(geos[kind])) { const o = new THREE.InstancedMesh(l.geo, thinMat, list.length); o.frustumCulled = false; o.count = 0; o.userData.shrubs = 'far'; ghostable(o); group.add(o); thin.push({ mesh: o, from: l.from }); }
      } finally { Math.random = keepM; }
    }
    cull.track(mesh, thin); meshOf[kind] = mesh;
  }
  // (the beach plants' shapes and how they are drawn, for what grows by the residents' home — the young casuarinas
  // Dot clears for the field: robots/residents.ts. Shared: not to be disposed of)
  T.plantLook = { geo: geos, mat: plantMat };
  // (look 2 on the dots' own island: the made models in place of these shapes, once they are here — render/models2.ts. The
  // shapes above stay, as numbers. Which of a model's states stands where goes by the place, not by the island's dice)
  const made: Record<string, Many> = {}; let madeN = 0;
  if (l2 && native) {
    models2Root(group);
    for (const kind in MADE) if (meshOf[kind]) made[kind] = many(meshOf[kind], { ...MADE[kind], plant: true }, () => { madeN++; });
  }
  ghosts.setFixed(fixedGhosts);
  // (look 2: how much of a face the screw pines' blades cover from a place, for the stream's camera: hanging.ts)
  if (made.pandanus) { let cells: ReturnType<typeof leafCells> | null = null; const hung = lists.pandanus.map((t) => ({ m: t.m!.elements, x: t.x, y: t.y, z: t.z })); T.veil = (p: THREE.Vector3Like, q: THREE.Vector3Like) => { const s = cells ? null : made.pandanus.points('full'); if (s) cells = leafCells(s.leaf); return cells ? leafVeil(cells, hung, p, q) : 0; }; }
  T.ghosts = ghosts;   // (the camera says each frame whom it watches, and from where: main.ts)
  const forest = buildForest(AIRLIT, group, f, can, top, FAR, ghosts, l2, cull, l2 && native);
  const crown2 = crowned ? new Crowns2(group) : null; let crownsOf = -1;
  // Dot's world: the beach trees, as the forest draws its own (one of its two shapes of each kind, its light, its sway).
  // Which kind and which shape stand at a place is the place's own (no random draws); each as tall as the casuarina was,
  // as wide as its kind grows. Near the camera the fine shape, the coarser one further off — as the forest is drawn
  // (each refilled only when the camera has moved a good way). The ids three.js draws for them: from a stream of their own.
  type Native = { it: Spot; kind: number; v: number; m: THREE.Matrix4 };
  const natives: Native[] = [];
  let beachCast = (kind: number, v: number): { geo: THREE.BufferGeometry; mat: THREE.ShaderMaterial } => { const s = forest.shape(kind, v); return { geo: s.far, mat: s.mat }; };
  let nativeUpdate = (_c: THREE.Vector3, _now = false) => {};
  if (native && lists.casuarina.length) {
    const sc = new THREE.Matrix4();
    for (const it of lists.casuarina) {
      const kind = hash(it.x * 1.31 + 7, it.z * 0.77 - 3) < 0.72 ? 0 : 2, v = hash(it.x * 4.1, it.z * 2.9 + 1) < 0.5 ? 0 : 1;
      const w = forest.shape(kind, v).wide * (kind === 0 ? 0.9 : 1);
      natives.push({ it, kind, v, m: it.m!.clone().multiply(sc.makeScale(w, 1, w)) });
    }
    const keepM = Math.random; Math.random = mulberry32(0x6e617469);
    const meshes: { kind: number; v: number; lo: boolean; mesh: THREE.InstancedMesh }[] = [];
    try {
      for (const kind of [0, 2]) for (const v of [0, 1]) for (const lo of [false, true]) {
        const n = natives.filter((t) => t.kind === kind && t.v === v).length; if (!n) continue;
        const sh = forest.shape(kind, v), mesh = new THREE.InstancedMesh(lo ? sh.lo : sh.geo, sh.mat, n);
        mesh.frustumCulled = false; mesh.count = 0; mesh.userData.beachTrees = lo ? "far" : "near"; if (l2) look2Plants.set(mesh, { mat: sh.mat, lo: sh.lo }); ghostable(mesh); group.add(mesh); meshes.push({ kind, v, lo, mesh }); cull.track(mesh);
      }
    } finally { Math.random = keepM; }
    const at = new THREE.Vector3(1e9, 0, 1e9), NEAR = 110;
    // (as made models, each with its own levels by distance: all of them in the near mesh from then on)
    const asMade = new Map<number, Many>();
    if (l2) for (const o of meshes) if (!o.lo) asMade.set(o.kind * 2 + o.v, many(o.mesh, { ...forest.model(o.kind, o.v), end: undefined }, () => { madeN++; nativeUpdate(at.x > 1e8 ? U.uCamPos.value : at.clone(), true); }));
    for (const o of meshes) if (o.lo) asMade.get(o.kind * 2 + o.v)?.beside(o.mesh);
    const rays = new Map(meshes.filter((o) => l2 && !o.lo).map((o) => { const k = o.kind * 2 + o.v, sh = forest.shape(o.kind, o.v), R = new RayToday(sh.geo, sh.lo, sh.mat, () => !!asMade.get(k)?.shown); R.on(o.mesh); return [k, R] as const; }));
    { const plain = beachCast; beachCast = (kind, v) => asMade.get(kind * 2 + v)?.caster('ab'[v]) ?? plain(kind, v); }
    for (const R of rays.values()) { R.holds(0, () => [], true); R.holds(1, () => [], true); }
    nativeUpdate = (c: THREE.Vector3, now = false) => {
      if (!now && (c.x - at.x) ** 2 + (c.z - at.z) ** 2 < 15 * 15) return;
      at.copy(c);
      const seen: GhostPlant[] = [];   // (each as the forest's own: its trunk's girth wide, as tall as it stands)
      for (const o of meshes) {
        const R = rays.get(o.kind * 2 + o.v), nigh = (t: (typeof natives)[number]) => (t.it.x - c.x) ** 2 + (t.it.z - c.z) ** 2 < NEAR * NEAR, own = natives.filter((t) => t.kind === o.kind && t.v === o.v), as = own.filter((t) => nigh(t) !== o.lo); let n = 0;
        R?.holds(o.lo ? 1 : 0, () => as.map((t) => t.m.elements), false); if (!o.lo) R?.split(as.length);
        // (as made models: those far off, which today are in the other mesh, come last)
        for (const t of asMade.get(o.kind * 2 + o.v)?.shown ? (o.lo ? [] : as.concat(own.filter((t) => !nigh(t)))) : as) {
          seen.push({ mesh: o.mesh, i: n, key: 'beach' + natives.indexOf(t), x: t.it.x, z: t.it.z, y0: t.it.y - 0.1, y1: t.it.y - 0.1 + t.it.s, r: Math.max(0.6, 0.5 * Math.hypot(t.m.elements[0], t.m.elements[2])), g: 0, t: 0 });
          o.mesh.setMatrixAt(n++, t.m);
        }
        o.mesh.count = n; o.mesh.instanceMatrix.needsUpdate = true; cull.refill(o.mesh);
      }
      ghosts.setMoving(seen, 'beach');
    };
    count += natives.length;
    // (and the young trees by the residents' home, Dot's to clear for the field: young オオハマボウ, as the forest's
    // understorey has them — robots/residents.ts)
    const yh = forest.shape(1, 0, true);
    T.plantLook.sapling = { geo: yh.geo, mat: yh.mat, wide: yh.wide };
  }
  // (look 2: all of them for the shadows far off, which are kept from frame to frame: render/land-shadow.ts)
  if (l2) {
    const kinds = Object.keys(lists).filter((k) => lists[k].length && !(native && k === 'casuarina')).map((k) => ({ kind: k, list: lists[k] as Spot[], geo: geos[k].getAttribute('aRank') ? quietIds(() => castShrub(geos[k])) : geos[k] }));
    look2Far.set(group, {
      get ver() { return forest.changes + madeN + models2Still.ver; },
      each(x, z, r, put) {
        forest.casters(x, z, r, put); models2Still.each(x, z, r, put);
        for (const t of natives) if ((t.it.x - x) ** 2 + (t.it.z - z) ** 2 < r * r) { const c = beachCast(t.kind, t.v); put(c.geo, c.mat, t.m.elements, 0); }
        for (const k of kinds) {
          const M = made[k.kind], st = MADE[k.kind]?.state, by = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.ShaderMaterial } | null>();
          for (const it of k.list) if (it.m && (it.x - x) ** 2 + (it.z - z) ** 2 < r * r) {
            const n = typeof st === 'function' ? st(0, it.x, it.z) : st ?? ''; if (M && !by.has(n)) by.set(n, M.caster(n)); const c = by.get(n);
            put(c?.geo ?? k.geo, c?.mat ?? plantMat, it.m.elements, 0);
          }
        }
      },
    });
  }
  // how tall the growth is at a point (m): for those who walk on the island and go round what is above their
  // waist (robots/residents.ts). The shrubs and rocks one by one; inside the forest, its undergrowth.
  const VEG: Record<string, [number, number]> = { naupaka: [0.55, 0.5], heliotrope: [0.5, 0.75],   // (0.62, 0.55: the rounder mounds, nature-look HANDOFF §4)
    pandanus: [0.38, 1], rock: [0.85, 0.5], casuarina: [0.05, 9] };   // (radius, height, per unit of its size)
  T.pushTrees = (p: THREE.Vector3) => forest.push(p);   // (keeping walkers out of the trunks)
  // what cannot be walked through (robots/solids.ts): the trunks, the rocks, the driftwood, each its own size
  // (from its geometry: a rock ~1.1 × its size across and 0.7 high; a casuarina's trunk 0.03, a pandanus with
  // its prop roots 0.14; a log its length along its heading, a tenth of its size high)
  const solids: Solids = T.solids = new Solids();
  for (const p of lists.rock) solids.add({ kind: 'rock', x: p.x, z: p.z, r: 1.05 * p.s, y0: p.y - 0.3, y1: p.y - 0.1 + 0.7 * p.s });
  for (const p of lists.casuarina) solids.add({ kind: 'trunk', x: p.x, z: p.z, r: Math.max(0.12, 0.03 * p.s), y0: p.y - 0.3, y1: p.y + p.s * 0.8 });
  for (const p of lists.pandanus) solids.add({ kind: 'trunk', x: p.x, z: p.z, r: 0.14 * p.s, y0: p.y - 0.3, y1: p.y + p.s });
  for (const [log, p] of lists.drift.entries()) {
    // (a log: discs along it, its length s along its own x, turned by ry; the root plate at one end. g: stepped over,
    // or not, by the ground under it: robots/solids.ts hit)
    const ux = Math.cos(p.ry), uz = -Math.sin(p.ry), w = Math.max(0.08, 0.06 * 0.45 * p.s), n = Math.ceil(p.s / (w * 2));
    for (let k = 0; k <= n; k++) { const t = -0.5 + k / n, x = p.x + ux * p.s * t, z = p.z + uz * p.s * t; solids.add({ kind: 'driftwood', log, x, z, g: f(x, z), r: k === 0 ? Math.max(w, 0.055 * p.s) : w, y0: p.y - 0.3, y1: p.y - 0.1 + 0.12 * 0.45 * p.s * (k === 0 ? 2 : 1) }); }
  }
  // (the beach's logs, for one who takes one up: play/look.ts. hide: gone from the picture, from its shadow and from what stands in the way. Called only with ?play=1)
  T.logs = { list: lists.drift, hide(i: number) {
    const L = lists.drift, it = L[i], o = meshOf.drift; if (!it?.m) return; it.m = undefined; madeN++; solids.drop((s) => s.log === i); if (!o) return;
    const none = new THREE.Matrix4().makeScale(0, 0, 0); L.forEach((p, k) => o.setMatrixAt(k, p.m ?? none.setPosition(p.x, p.y - 50, p.z))); o.count = L.length; o.instanceMatrix.needsUpdate = true; cull.refill(o);
  } };
  // (the residents fell trees: robots/residents.ts. What they have cleared opens the canopy above it, too)
  T.forest = {
    standingNear: (x: number, z: number, r: number) => forest.standingNear(x, z, r),
    fell: (x: number, z: number) => {
      const t = forest.fell(x, z); if (!t) return null;
      const v = (canopyMat.uniforms.uClear.value as THREE.Vector4[]), cl = forest.clearings, i = cl.length - 1;
      if (i < 16) v[i].set(t.clear.x, t.clear.z, 0, t.clear.r + 0.6); else { v.copyWithin(0, 1); v[15] = new THREE.Vector4(t.clear.x, t.clear.z, 0, t.clear.r + 0.6); }
      canopyMat.uniforms.uClearN.value = Math.min(16, cl.length);   // (only as many as there are: nothing to do on most of the island)
      return t;
    },
    cleared: (x: number, z: number) => forest.cleared(x, z),
    look: (kind: number) => forest.look(kind),
    model: l2 && native ? (kind: number, v: number) => forest.model(kind, v) : null,
  };
  solids.source((x, z, r, f) => forest.trunks(x, z, r, (t) => f({ kind: 'trunk', x: t.x, z: t.z, r: Math.max(0.55, 0.058 * t.h), y0: t.y - 0.5, y1: t.y + t.h })));   // (a tall tree's foot is wider: nature-look HANDOFF §4)
  T.vegH = (x: number, z: number, pad = 0) => {   // (pad: a margin round each plant, to keep clear of it)
    let h = (can(x, z) > 0.55 && !forest.cleared(x, z)) || forest.trunkNear(x, z, pad) ? 1 : 0;   // (in the forest; or by a tree's trunk, where it thins out)
    const ci = Math.floor(x / 8), cj = Math.floor(z / 8);
    for (const kind in VEG) {
      const M = cellsOf[kind]; if (!M) continue; const [rk, hk] = VEG[kind];
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) for (const p of M.get(i + ',' + j) || []) {
        const r = Math.max(0.35, p.s * rk) + pad; if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) h = Math.max(h, p.s * hk);
      }
    }
    return h;
  };
  // the beach trees' trunks as they are drawn (each from its own geometry above: pandanusGeo, casuarinaGeo), within rad of
  // (x, z): the trunk's foot and top and its girth there, in the world — for a coconut crab to climb (ocean/crab.ts)
  const trunks = (x: number, z: number, rad: number, out: (t: TrunkLine) => void) => {
    for (const kind of ['pandanus', 'casuarina'] as const) for (const it of lists[kind]) {
      if (!it.m || Math.abs(it.x - x) > rad || Math.abs(it.z - z) > rad) continue;
      if (kind === 'casuarina' && native) continue;   // (none in Dot's world: its beach trees below)
      const T0 = TRUNK[kind];
      out({ kind, base: new THREE.Vector3(...T0.base).applyMatrix4(it.m), top: new THREE.Vector3(...T0.top).applyMatrix4(it.m), r0: T0.r0 * it.s, r1: T0.r1 * it.s });
    }
    for (const t of natives) {
      if (Math.abs(t.it.x - x) > rad || Math.abs(t.it.z - z) > rad) continue;
      const T0 = forest.shape(t.kind, t.v).geo.userData.trunk; if (!T0) continue;
      out({ kind: 'tree', base: new THREE.Vector3(...T0.base).applyMatrix4(t.m), top: new THREE.Vector3(...T0.top).applyMatrix4(t.m), r0: T0.r0 * t.it.s, r1: T0.r1 * t.it.s });
    }
  };
  // (look 2: the small things on the ground, and what its soft shade is worked out from — looks only)
  let homes: [number, number][] = [[64, -147], [333, 66], [405, -285], [-117, -290]];   // (until the residents are here: render/open2.ts says)
  const near2 = (x: number, z: number, y: number, r: number) => !homes.some(([a, b], i) => Math.hypot(x - a, z - b) < (off.length ? 1.6 : i ? 5 : 9) + r) && !solids.hit(x, z, { r: r + 0.15, y0: 0, y1: 2, step: 0.03 }, y);
  let off: number[][] = [], offIs = '';   // (the ground they live, work and walk on: residents.ts keptOff)
  const kept = (x: number, z: number, r: number) => off.some(([ax, az, bx, bz, w]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 < (w + r) ** 2; });
  const shrubs = (x0: number, z0: number, x1: number, z1: number) => [...lists.naupaka.filter((p) => p.x >= x0 && p.x < x1 && p.z >= z0 && p.z < z1).map((p) => ({ x: p.x, z: p.z, r: 0.8 * p.s })), ...lists.heliotrope.filter((p) => p.x >= x0 && p.x < x1 && p.z >= z0 && p.z < z1).map((p) => ({ x: p.x, z: p.z, r: 0.42 * p.s }))];
  // (what gathers about Dot's home: ocean/yard2.ts)
  const gaps = (x0: number, z0: number, R: number) => {   // (all that stands within R, once, by squares of 2 m)
    const at = new Map<number, [number, number, number][]>(), key = (i: number, j: number) => i * 4096 + j, add = (x: number, z: number, r: number) => { for (let j = Math.floor((z - r - 1.2) / 2); j <= (z + r + 1.2) / 2; j++) for (let i = Math.floor((x - r - 1.2) / 2); i <= (x + r + 1.2) / 2; i++) { const k = key(i, j), l = at.get(k); if (l) l.push([x, z, r]); else at.set(k, [[x, z, r]]); } };
    solids.each(x0, z0, R, (s) => { const y = f(s.x, s.z); if (s.y1 > y + 0.03 && s.y0 < y + 0.6) add(s.x, s.z, s.r); }); for (const p of shrubs(x0 - R, z0 - R, x0 + R, z0 + R)) add(p.x, p.z, p.r);
    return (x: number, z: number) => { let d = 1.2; for (const [a, b, r] of at.get(key(Math.floor(x / 2), Math.floor(z / 2))) ?? []) d = Math.min(d, Math.hypot(a - x, b - z) - r); return d; };
  };
  const yard = l2 && native ? new Yard2(group, { f: T.drawn, can, sand, gaps, shrubs, felled: () => forest.clearings }) : null;
  const tide = l2 && native ? new Tide2(group, { f: T.drawn, can, sand, kept }, lists.drift, lists.rock) : null; tide?.lay();   // (what the sea leaves along the beach: ocean/tide2.ts)
  const bits = l2 && native ? new GroundBits(group, { kinds: TIDE_KINDS(), f: T.drawn, can, sand, rock: L.rock, clear: (x, z, y, r) => !kept(x, z, r) && near2(x, z, y, r), kept: (x, z) => kept(x, z, 0.03),
    shrubs, extra: (k) => { const a = yard?.extra.get(k), b = tide?.extra.get(k); return a && b ? [...a, ...b] : a ?? b; } }) : null;
  const woods = l2 && native && MODELS2 ? new Woods2(group, { f: T.drawn, can, clear: (x, z, y, r) => !kept(x, z, r) && near2(x, z, y, r), trunks: (x, z, r, f) => forest.trunks(x, z, r, f), felled: () => forest.clearings.length, faint: () => ghosts.thin() }) : null;   // (the forest's floor close to)
  if (woods) T.lowPlants = (x: number, z: number, r: number) => [...forest.clumps(x, z, r), ...woods.low(x, z, r)];
  const open = l2 ? { drawn: T.drawn, can: (x: number, z: number) => T.landCover(x, z).can as number, half: L.far.half, near: () => forest.near, felled: () => forest.clearings.length, live: (at: [number, number][], offs?: number[][], items?: { x: number; z: number }[]) => { homes = at; if (!offs) return; const is = offs.flat().map((v) => v.toFixed(1)).join() + '/' + forest.clearings.length; if (is !== offIs) { offIs = is; off = offs; yard?.lay(at[0], offs); tide?.lay(); bits?.anew(); } if (items) yard?.mind(items); } } : null;
  return {
    bits, open, yard, crown2, woods, tide,
    canopy, plants: count, lists, forest, trunks,
    // each frame: the trees near the camera, and the canopy surface stepping aside for them
    update(cam: THREE.Vector3, near: number, life?: THREE.Vector3) {
      forest.update(cam, near, life); nativeUpdate(cam); bits?.update(cam, performance.now(), near); woods?.update(cam, near); (canopyMat.uniforms.uNear as { value: number }).value = near;
      if (crown2 && crownsOf !== forest.clearings.length) { crownsOf = forest.clearings.length; crown2.fill(forest.all()); }
      // under the trees? then the air there is hazy (render/common.ts fogAir)
      const inF = Math.abs(cam.x) < FAR && Math.abs(cam.z) < FAR && cam.y > 0 && can(cam.x, cam.z) > 0.5 && cam.y < top(cam.x, cam.z).y - 0.5 ? 1 : 0;
      U.uHaze.value += (inF - U.uHaze.value) * 0.05;
    },
    push: (p: THREE.Vector3) => forest.push(p),
    /** The beach trees (Dot's world) drawn, at once, as they are seen from `pos` — the fine shape near it, the coarser one
     *  beyond — however little the camera has moved: for a cut to another place, or a turn, the frame it happens
     *  (viewer design D35: the drones' crew). Nothing else is changed; update() goes on as before from there. */
    repack: (pos: THREE.Vector3) => nativeUpdate(pos, true),
  };
}

/* ---------- plant geometry (unit height; colours and sway per vertex) ---------- */
// The island's original fine shapes (owner 2026-10-10: the rounder ones went the wrong way; back to fine leaves and
// twigs, docs/proposals/nature-look-2026-10-09). They take their own random numbers: built in fineGeos() with a
// stream of their own lent for R/rr and for three.js's ids, the sea's stream and Math.random handed back untouched.
function fineGeos(): Record<string, THREE.BufferGeometry> {
  const keepS = getStream(), keepM = Math.random; setStream(mulberry32(0x6f726967)); Math.random = mulberry32(0x69647321);
  try { return { casuarina: casuarinaGeo(), pandanus: pandanusGeo(), naupaka: shrubGeo(false), heliotrope: shrubGeo(true), drift: driftGeo(), rock: rockGeo() }; }
  finally { setStream(keepS); Math.random = keepM; }
}
// The shrubs with distance: their leaves are many and soon smaller than a pixel. Each leaf (and twig) has a rank, 0..1,
// spread evenly over the whole plant; as the plant is further off, those of the highest ranks close up one after another
// along their midribs, to nothing, and the rest widen to cover what they covered. It goes by each plant's own distance,
// smoothly: no leaf comes or goes at once. Where a stretch of ranks has closed on all the plants of a chunk, that chunk
// is drawn with a shape that leaves them out — the same picture exactly, so the change of shape cannot be seen.
const THIN = { keep: [1, 0.55, 0.3], at: [45, 80, 160], soft: 0.12, widen: 1 };   // (how many are left at these distances (m, through a 60-degree lens); the stretch closing at once; how much the rest make up)
const SHRUB_ZOOM = { value: 0 };   // (the lens the shrubs are seen through: ocean/plant-cull.ts. 0: all leaves, however far)
const F1 = (v: number) => v.toFixed(4);
const THIN_VS = /* glsl */ `attribute vec3 aMid; attribute float aRank; uniform float uShrubZoom;
bool shut = false;   // (this leaf has closed: gone, not a line that could still catch a pixel)
vec3 thinned(vec3 p){
  float d = distance(uCamPos, instanceMatrix[3].xyz) * uShrubZoom;
  if (d <= ${F1(THIN.at[0])} || aRank < 0.0) return p;
  float k = d < ${F1(THIN.at[1])} ? mix(${F1(THIN.keep[0])}, ${F1(THIN.keep[1])}, (d - ${F1(THIN.at[0])}) / ${F1(THIN.at[1] - THIN.at[0])})
    : mix(${F1(THIN.keep[1])}, ${F1(THIN.keep[2])}, min((d - ${F1(THIN.at[1])}) / ${F1(THIN.at[2] - THIN.at[1])}, 1.0));
  float open = clamp((k * ${F1(1 + THIN.soft)} - aRank) / ${F1(THIN.soft)}, 0.0, 1.0);
  shut = open <= 0.0;
  return aMid + (p - aMid) * open * pow(k, ${F1(-THIN.widen)});
}
`;
/** The shapes a shrub is drawn with from each distance on: its own corners, the closed leaves' triangles left out. */
function thinLevels(g: THREE.BufferGeometry) {
  const ix = g.index!.array, rank = g.getAttribute('aRank').array, P = g.getAttribute('position').array;
  const same = (a: number, b: number) => P[a * 3] === P[b * 3] && P[a * 3 + 1] === P[b * 3 + 1] && P[a * 3 + 2] === P[b * 3 + 2];
  return [1, 2].map((l) => {
    const keep: number[] = [], lim = THIN.keep[l] * (1 + THIN.soft);
    for (let k = 0; k < ix.length; k += 3) {
      const a = ix[k], b = ix[k + 1], c = ix[k + 2];
      if (rank[a] < lim && !same(a, b) && !same(b, c) && !same(a, c)) keep.push(a, b, c);   // (nor those with no size: a folded leaf's halves)
    }
    const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]);
    o.setIndex(keep); return { geo: o, from: THIN.at[l] };
  });
}
/** The shape a shrub throws its shadow with far off (look 2): as it is drawn a long way off, for good — a third of its leaves, grown wide. */
function castShrub(g: THREE.BufferGeometry) {
  const k = THIN.keep[2], rank = g.getAttribute('aRank').array, mid = g.getAttribute('aMid').array, P = g.getAttribute('position').array, p = new Float32Array(P.length);
  for (let i = 0; i < P.length; i++) { const r = rank[Math.floor(i / 3)], open = r < 0 ? 1 : Math.min(1, Math.max(0, (k * (1 + THIN.soft) - r) / THIN.soft)) * k ** -THIN.widen; p[i] = mid[i] + (P[i] - mid[i]) * open; }
  const o = new THREE.BufferGeometry(); for (const a in g.attributes) o.setAttribute(a, g.attributes[a]);
  o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setIndex([...thinLevels(g)[1].geo.index!.array]); return o;
}
class Builder {
  p: number[] = []; n: number[] = []; c: number[] = []; w: number[] = []; i: number[] = [];
  mid: number[] = []; rank: number[] = [];   // (for the shrubs, which thin out with distance: each corner's place on its leaf's midrib, its leaf's rank; -1: always there)
  private leaves = 0; private now = -1;
  /** The quads from here on are one leaf's (or one twig's): the next rank, spread evenly however many there are. */
  leaf() { this.now = (this.leaves++ * 0.6180339887) % 1; }
  /** ...or belong to no leaf. */
  solid() { this.now = -1; }
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, nrm: THREE.Vector3, col: number[], sway: number[], rib: THREE.Vector3[] = [a, b, c, d]) {
    const o = this.p.length / 3;
    for (const v of rib) { this.mid.push(v.x, v.y, v.z); this.rank.push(this.now); }
    for (const [v, s] of [[a, sway[0]], [b, sway[1]], [c, sway[2]], [d, sway[3]]] as [THREE.Vector3, number][]) {
      this.p.push(v.x, v.y, v.z); this.n.push(nrm.x, nrm.y, nrm.z); this.c.push(col[0], col[1], col[2]); this.w.push(s);
    }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // a tapered tube from a to b
  tube(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, col: number[], sw0 = 0, sw1 = 0, seg = 5) {
    const ax = new THREE.Vector3().subVectors(b, a).normalize();
    const u = new THREE.Vector3(1, 0, 0); if (Math.abs(ax.x) > 0.9) u.set(0, 0, 1);
    const v1 = new THREE.Vector3().crossVectors(ax, u).normalize(), v2 = new THREE.Vector3().crossVectors(ax, v1);
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * Math.PI * 2, a1 = (k + 1) / seg * Math.PI * 2;
      const d0 = v1.clone().multiplyScalar(Math.cos(a0)).addScaledVector(v2, Math.sin(a0)), d1 = v1.clone().multiplyScalar(Math.cos(a1)).addScaledVector(v2, Math.sin(a1));
      const nm = d0.clone().add(d1).normalize();
      this.quad(a.clone().addScaledVector(d0, r0), a.clone().addScaledVector(d1, r0), b.clone().addScaledVector(d1, r1), b.clone().addScaledVector(d0, r1), nm, col, [sw0, sw0, sw1, sw1], [a, a, b, b]);
    }
  }
  geo(thins = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.w, 1));
    if (thins) { g.setAttribute('aMid', new THREE.Float32BufferAttribute(this.mid, 3)); g.setAttribute('aRank', new THREE.Float32BufferAttribute(this.rank, 1)); }
    g.setIndex(this.i);
    return g;
  }
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const jit = (c: number[], k: number) => { const t = 1 + (R() - 0.5) * k; return [c[0] * t, c[1] * t * (1 + (R() - 0.5) * k * 0.4), c[2] * t]; };

// モクマオウ: a tall, thin, often leaning trunk with a few upward-angled limbs; a light, open crown of
// fine grey-green twigs that hang in soft drooping curtains (it is no pine: its "needles" are jointed
// twigs) — airy enough to see the sky through, sighing in the wind
function casuarinaGeo() {
  const B = new Builder(), bark = [0.36, 0.3, 0.25];
  const lean = V(0.08, 1, 0.03).normalize();
  const trunkTop = lean.clone().multiplyScalar(0.92);
  B.tube(V(0, 0, 0), trunkTop, 0.02, 0.007, bark, 0, 0.3, 6);
  for (let t = 0; t < 12; t++) {
    const h = 0.32 + t * 0.052 + R() * 0.04, a = t * 2.4 + R() * 0.6, len = 0.09 + Math.sin((1 - t / 12) * Math.PI * 0.85) * 0.16;
    const base = lean.clone().multiplyScalar(h), tip = base.clone().add(V(Math.cos(a) * len, len * 0.55, Math.sin(a) * len));   // (the limbs angle up)
    B.tube(base, tip, 0.006, 0.0025, bark, h * 0.3, h * 0.5, 4);
    // curtains of fine twigs hanging from the limb: long, thin, curving down, light grey-green
    for (let k = 0; k < 90; k++) {
      const f = 0.2 + R() * 0.8, c = base.clone().lerp(tip, f).add(V((R() - 0.5) * 0.06, (R() - 0.2) * 0.05, (R() - 0.5) * 0.06));
      let d = V(Math.cos(a) * 0.5 + (R() - 0.5) * 0.9, -0.5, Math.sin(a) * 0.5 + (R() - 0.5) * 0.9).normalize();
      const L = 0.05 + R() * 0.07, col = jit([0.36, 0.44, 0.33], 0.22);
      let p0 = c;
      for (let s = 0; s < 3; s++) {   // (each twig a little curved: steeper toward the tip)
        const p1 = p0.clone().addScaledVector(d, L / 3);
        const side = V(-d.z, 0, d.x).normalize().multiplyScalar(0.0035);
        B.quad(p0.clone().sub(side), p0.clone().add(side), p1.clone().add(side), p1.clone().sub(side), V(side.x, 0.6, side.z).normalize(), col, [h * 0.7 + s * 0.1, h * 0.7 + s * 0.1, h * 0.8 + s * 0.1, h * 0.8 + s * 0.1]);
        p0 = p1; d.y -= 0.45; d.normalize();
      }
    }
  }
  return B.geo();
}
/** A beach tree's trunk as drawn: its foot and top (world), its radius at each end (m). */
export interface TrunkLine { kind: 'pandanus' | 'casuarina' | 'tree'; base: THREE.Vector3; top: THREE.Vector3; r0: number; r1: number }
// (each one's trunk in its own geometry, per unit of its size: the tubes pandanusGeo and casuarinaGeo lay first)
const TRUNK = {
  pandanus: { base: [0, 0.12, 0] as [number, number, number], top: [0.05, 0.42, 0] as [number, number, number], r0: 0.035, r1: 0.028 },
  casuarina: { base: [0, 0, 0] as [number, number, number], top: (() => { const l = Math.hypot(0.08, 1, 0.03); return [0.08 / l * 0.92, 1 / l * 0.92, 0.03 / l * 0.92] as [number, number, number]; })(), r0: 0.02, r1: 0.007 },
};
// アダン: a short trunk on stilt roots, forking into branches, each ending in a spiral of long
// arching, sword-like leaves; a few dead leaves hang brown underneath. cut (a sail tree, robots/coir-look.ts): leaves
// cut for the sail leave a short stub where they grew — 'thinned' every other grown leaf, 'stripped' all but the young
// ones at each head's middle. The same random numbers are drawn whatever cut is: the beach's own are as they were.
function pandanusGeo(cut: 'full' | 'thinned' | 'stripped' = 'full') {
  const B = new Builder(), bark = [0.42, 0.38, 0.3];
  const top = V(0.05, 0.42, 0);
  B.tube(V(0, 0.12, 0), top, 0.035, 0.028, bark, 0, 0.05, 6);
  for (let k = 0; k < 6; k++) {   // prop roots
    const a = k / 6 * Math.PI * 2 + R() * 0.4;
    B.tube(V(0, 0.2 + R() * 0.08, 0), V(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14), 0.012, 0.01, [0.46, 0.4, 0.32], 0, 0, 4);
  }
  const heads = 2 + Math.floor(R() * 2);
  for (let hI = 0; hI < heads; hI++) {
    const a = hI / heads * Math.PI * 2 + R();
    const tip = top.clone().add(V(Math.cos(a) * 0.22, 0.22 + R() * 0.12, Math.sin(a) * 0.22));
    B.tube(top, tip, 0.024, 0.02, bark, 0.05, 0.2, 5);
    for (let l = 0; l < 26; l++) {
      const la = l * 2.4 + R() * 0.3, up = l < 18 ? 0.6 + R() * 0.5 : -0.9;   // the last few hang dead
      const dir = V(Math.cos(la), up, Math.sin(la)).normalize();
      const len = 0.42 + R() * 0.22, w = 0.028;
      const col = l < 18 ? jit([0.4, 0.52, 0.24], 0.3) : jit([0.52, 0.4, 0.24], 0.2);
      let p0 = tip.clone(), d = dir.clone();
      const gone = l < 18 && (cut === 'stripped' ? l < 14 : cut === 'thinned' && l % 2 === 0);
      if (gone) {   // (cut: a short stub of the leaf's base, its cut end drying brown)
        const p1 = p0.clone().addScaledVector(d, 0.035), side = V(-d.z, 0, d.x).normalize().multiplyScalar(w);
        B.quad(p0.clone().sub(side), p0.clone().add(side), p1.clone().add(side), p1.clone().sub(side), V(0, 1, 0).addScaledVector(d, -0.3).normalize(), [0.5, 0.44, 0.28], [0.3, 0.3, 0.32, 0.32]);
        continue;
      }
      for (let s = 0; s < 4; s++) {   // arching: each segment droops more
        const p1 = p0.clone().addScaledVector(d, len / 4);
        const side = V(-d.z, 0, d.x).normalize().multiplyScalar(w * (1 - s * 0.22));
        const sideB = V(-d.z, 0, d.x).normalize().multiplyScalar(w * (1 - (s + 1) * 0.22));
        B.quad(p0.clone().sub(side), p0.clone().add(side), p1.clone().add(sideB), p1.clone().sub(sideB), V(0, 1, 0).addScaledVector(d, -0.3).normalize(), col, [0.3 + s * 0.2, 0.3 + s * 0.2, 0.4 + s * 0.2, 0.4 + s * 0.2]);
        p0 = p1; d.y -= 0.35; d.normalize();
      }
    }
  }
  return B.geo();
}
// クサトベラ (beach naupaka): a low dome of shoots, each ending in a rosette of fleshy, glossy, spoon-shaped
// leaves held up and out, the young ones at the centre paler; モンパノキ (tree heliotrope): a small gnarled
// tree, its silvery felted leaves in loose rosettes at the ends of the twigs, the crown a rounded heap of them
function rosette(B: Builder, c: THREE.Vector3, out: THREE.Vector3, n: number, L: number, col: number[], young: number[], sway: number, fold = false) {
  const up = V(0, 1, 0), a0 = R() * 6.28;
  for (let k = 0; k < n; k++) {
    const an = a0 + k * 2.4, inner = k < 2;
    // each leaf leans out from the rosette's axis (the shoot's direction), the inner ones more upright
    const side = V(Math.cos(an), 0, Math.sin(an)), tilt = inner ? 0.35 : 0.85;
    const d = out.clone().multiplyScalar(1 - tilt * 0.6).addScaledVector(side, tilt).addScaledVector(up, 0.25).normalize();
    const w = V(-d.z, 0, d.x).normalize(), l = L * (inner ? 0.6 : rr(0.85, 1.15));
    const nrm = new THREE.Vector3().crossVectors(w, d).normalize(); if (nrm.y < 0) nrm.negate();
    const dome = out.clone().add(up).normalize(), nm = nrm.lerp(dome, 0.55).normalize();
    // spoon-shaped: narrow at the stalk, widest two-thirds out, round at the tip
    const p0 = c, p1 = c.clone().addScaledVector(d, l * 0.62), p2 = c.clone().addScaledVector(d, l);
    const hw = l * 0.24, cl = jit(inner ? young : col, 0.2);
    B.leaf();
    if (!fold) { B.quad(p0, p1.clone().addScaledVector(w, -hw), p2, p1.clone().addScaledVector(w, hw), nm, cl, [sway, sway + 0.05, sway + 0.1, sway + 0.05], [p0, p1, p2, p1]); continue; }
    // a thick felted leaf: folded up along the midrib, arched, its tip curling down — four facets, each
    // shaded a little differently, so it reads as a leaf with a body rather than a flat card
    const m1 = c.clone().addScaledVector(d, l * 0.5).addScaledVector(up, l * 0.08), m2 = c.clone().addScaledVector(d, l).addScaledVector(up, -l * 0.18);
    const eAt = (t: number, sgn: number, wd: number) => c.clone().addScaledVector(d, l * t).addScaledVector(w, sgn * wd).addScaledVector(up, -wd * 0.45 + (t < 0.7 ? l * 0.05 : -l * 0.06));
    for (const sgn of [-1, 1]) {
      const e1 = eAt(0.5, sgn, hw * 1.1), e2 = eAt(0.82, sgn, hw * 0.75);
      const fn = (a: THREE.Vector3, b: THREE.Vector3, q: THREE.Vector3) => { const f = new THREE.Vector3().crossVectors(b.clone().sub(a), q.clone().sub(a)).normalize(); if (f.y < 0) f.negate(); return f.lerp(dome, 0.45).normalize(); };
      B.quad(c, e1, m1, m1, fn(c, e1, m1), cl, [sway, sway + 0.05, sway + 0.05, sway + 0.05], [c, m1, m1, m1]);
      B.quad(m1, e1, e2, m2, fn(m1, e1, m2), cl.map((v) => v * 0.93), [sway + 0.05, sway + 0.05, sway + 0.1, sway + 0.1], [m1, m1, m1.clone().lerp(m2, 0.64), m2]);
    }
  }
}
// the leafy heart of a shrub or crown, so what shows between the rosettes is more leaves, not sand: small rosettes
// tucked in on a shell inside the outer ones, facing out, in the shade of those over them. (A smooth lumpy dome was
// here; it read as a dark ball in the middle of the plant. Its numbers are still drawn, into nothing, so the shapes
// after it come out as they were; the leaves here take a stream of their own.)
function heart(B: Builder, c: THREE.Vector3, rx: number, ry: number, n: number, L: number, col: number[], young: number[], sway: number, seed: number, fold = false, cap = false) {
  dome(new Builder(), c, rx, ry, col, sway, cap);
  const keep = getStream(); setStream(mulberry32(seed));
  try {
    for (let k = 0; k < n; k++) {
      // (spread evenly over the upper shell, a golden-angle spiral; a little lower for a crown, closed from beneath)
      const t = (k + 0.5) / n, v = cap ? Math.acos(1 - 1.35 * t) : Math.acos(1 - t), u = k * 2.39996 + R() * 0.4;
      const nm = V(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)), sh = rr(0.55, 0.8);
      const at = V(c.x + nm.x * rx * sh, c.y + nm.y * ry * sh, c.z + nm.z * rx * sh);
      rosette(B, at, V(nm.x, Math.max(nm.y, -0.3) * 0.7 + 0.2, nm.z).normalize(), 6, L * rr(0.8, 1.0), col, young, sway, fold);
    }
  } finally { setStream(keep); }
}
function dome(B: Builder, c: THREE.Vector3, rx: number, ry: number, col: number[], sway: number, cap = false) {
  const NU = 12, NV = 5, seed = R() * 30, pt = (i: number, j: number) => {
    const u = i / NU * 6.28, v = j / NV * Math.PI * 0.5, n = V(Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u));
    const r = 0.85 + 0.25 * Math.abs(Math.sin(u * 3 + seed) * Math.sin(v * 4 + seed * 0.7));
    return { p: V(c.x + n.x * rx * r, c.y + n.y * ry * r, c.z + n.z * rx * r), n };
  };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = pt(i, j), b = pt(i + 1, j), d = pt(i + 1, j + 1), e = pt(i, j + 1);
    B.quad(a.p, b.p, d.p, e.p, a.n.clone().add(d.n).normalize(), jit(col, 0.15), [sway * 0.5, sway * 0.5, sway, sway]);
  }
  // (a crown up in the air is closed underneath: a shallow, shaded underside, not a hollow seen into from below)
  if (cap) for (let i = 0; i < NU; i++) {
    const a = pt(i, 0), b = pt(i + 1, 0), lo = V(c.x, c.y - ry * 0.25, c.z);
    const nn = V(a.n.x * 0.6, -0.5, a.n.z * 0.6).normalize();
    B.quad(a.p, lo, b.p, b.p, nn, jit(col.map((v) => v * 0.8), 0.12), [sway * 0.5, sway * 0.5, sway * 0.5, sway * 0.5]);
  }
}
function shrubGeo(silver: boolean) {
  const B = new Builder(), bark = silver ? [0.42, 0.38, 0.32] : [0.4, 0.36, 0.26];
  if (!silver) {
    heart(B, V(0, 0.02, 0), 0.5, 0.42, 34, 0.17, [0.13, 0.32, 0.12], [0.26, 0.42, 0.18], 0.15, 0x6e617570);
    // shoots spreading from the foot to points over a low dome, a rosette at each
    for (let k = 0; k < 85; k++) {
      const u = R() * 6.28, v = Math.acos(1 - R() * 1.1);
      const nm = V(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
      const tip = V(nm.x * 0.6, 0.08 + nm.y * 0.45, nm.z * 0.6).multiplyScalar(rr(0.8, 1.05));
      const mid = tip.clone().multiplyScalar(0.5).add(V(0, -0.04, 0));
      if (k % 3 === 0) { B.leaf(); B.tube(V(nm.x * 0.05, 0, nm.z * 0.05), mid, 0.018, 0.012, bark, 0, 0.1, 3); B.tube(mid, tip, 0.012, 0.008, bark, 0.1, 0.25, 3); }
      rosette(B, tip, V(nm.x, nm.y * 0.6, nm.z).normalize(), 8, rr(0.15, 0.2), [0.2, 0.44, 0.16], [0.42, 0.6, 0.25], 0.25);
    }
  } else {
    // a short crooked trunk, limbs out and up, twigs ending in rosettes
    const top = V(rr(-0.06, 0.06), 0.22, rr(-0.06, 0.06)), cc = top.clone().add(V(0, 0.26, 0));
    B.tube(V(0, 0, 0), top, 0.05, 0.035, bark, 0, 0.05, 6);
    heart(B, cc.clone().add(V(0, -0.1, 0)), 0.3, 0.28, 16, 0.13, [0.27, 0.33, 0.25], [0.38, 0.42, 0.33], 0.25, 0x68656c69, true, true);
    for (let k = 0; k < 5; k++) {
      const an = k * 1.26 + R() * 0.5, e = top.clone().add(V(Math.cos(an) * rr(0.18, 0.28), rr(0.1, 0.2), Math.sin(an) * rr(0.18, 0.28)));
      B.solid(); B.tube(top, e, 0.03, 0.015, bark, 0.05, 0.25, 4);
      for (let j = 0; j < 9; j++) {
        // twig ends over a rounded crown
        const u = an + rr(-0.75, 0.75), v = Math.acos(1 - R() * 1.55), t = cc.clone().add(V(Math.sin(v) * Math.cos(u) * 0.48, Math.cos(v) * 0.4, Math.sin(v) * Math.sin(u) * 0.48));   // (a rounded heap, down its sides too)
        B.leaf(); B.tube(e, t, 0.012, 0.006, bark, 0.25, 0.35, 3);
        const o = t.clone().sub(cc).normalize();
        rosette(B, t, o, 11, rr(0.13, 0.17), [0.46, 0.54, 0.44], [0.56, 0.64, 0.5], 0.35, true);
      }
    }
  }
  return B.geo(true);
}
// driftwood thrown up along the high-tide line: bleached, split, a stub of root or branch; and beach rocks
function driftGeo() {
  const B = new Builder(), col = [0.66, 0.63, 0.57];
  const a = V(-0.5, 0.04, 0), m = V(rr(-0.05, 0.05), 0.05, rr(-0.04, 0.04)), b = V(0.5, 0.035, rr(-0.06, 0.06));
  B.tube(a, m, 0.06, 0.055, jit(col, 0.1), 0, 0, 6); B.tube(m, b, 0.055, 0.035, jit(col, 0.1), 0, 0, 6);
  for (let k = 0; k < 3; k++) { const p = a.clone().lerp(b, rr(0.1, 0.8)), an = R() * 6.28; B.tube(p, p.clone().add(V(Math.cos(an) * 0.1, rr(0.02, 0.1), Math.sin(an) * 0.1)), 0.02, 0.01, jit(col, 0.12), 0, 0, 4); }
  // the root plate at one end: short stubs splaying out
  for (let k = 0; k < 6; k++) { const an = k * 1.05 + R() * 0.4; B.tube(a, a.clone().add(V(-0.05, Math.sin(an) * 0.12 + 0.03, Math.cos(an) * 0.12)), 0.03, 0.008, jit([0.55, 0.5, 0.44], 0.15), 0, 0, 3); }
  return B.geo();
}
function rockGeo() {
  const g0 = new THREE.IcosahedronGeometry(1, 3); g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0), P = g.attributes.position;
  const seed = R() * 40, C: number[] = [], W: number[] = [];
  for (let k = 0; k < P.count; k++) {
    const v = new THREE.Vector3(P.getX(k), P.getY(k), P.getZ(k)).normalize();
    const n1 = Math.sin(v.x * 4.1 + seed) * Math.sin(v.y * 3.7 + seed * 0.7) * Math.sin(v.z * 4.3 + seed * 1.3);
    const n2 = Math.sin(v.x * 9 + v.z * 7 + seed) * Math.sin(v.y * 8 - v.x * 5), n3 = Math.sin(v.x * 23 + v.y * 19 + seed) * Math.sin(v.z * 21 - v.y * 17);
    const r = 1 + 0.22 * n1 + 0.07 * n2 + 0.025 * n3;   // (lumps, ledges, and the sharp pitting of raised coral rock)
    P.setXYZ(k, v.x * r, Math.max(-0.2, v.y * 0.55 * r), v.z * r * 0.85);
    // grey limestone, dark in the hollows and at the foot (wet, algae), pale on the tops
    const t = 0.5 + 0.5 * v.y, dk = (n1 < -0.1 ? 0.75 : 1) * (0.85 + 0.25 * n3) * (v.y < -0.1 ? 0.7 : 1);
    C.push(0.5 * dk * (0.75 + 0.35 * t), 0.49 * dk * (0.75 + 0.35 * t), 0.44 * dk * (0.72 + 0.35 * t)); W.push(0);
  }
  g.computeVertexNormals();
  g.setAttribute('aTint', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(W, 1));
  return g;
}
// (LAB: the beach plants' and things' geometries, for counting and portraits)
export const __plantGeos = () => fineGeos();
/** A sail tree's pandanus (robots/coir-look.ts): the beach's shape, as full of leaves as it grew or with some cut
 *  (pandanusGeo cut). Its own random numbers, from seed: the island's and Math.random are handed back untouched. */
export function pandanusCutGeo(cut: 'full' | 'thinned' | 'stripped', seed: number): THREE.BufferGeometry {
  const keepS = getStream(), keepM = Math.random; setStream(mulberry32(seed)); Math.random = mulberry32(seed ^ 0x5a17);
  try { return pandanusGeo(cut); } finally { setStream(keepS); Math.random = keepM; }
}
