// The ground of the residents' island in look 2 (render/look.ts): what it is made of, close to, and how it blends.
//  - Five textures made for it (art/ground/make.py; no photographs): dry sand; the same sand where it has been walked on;
//    the forest floor's leaves; its roots and swept patches; turf. Each is one RGBA layer — light, hue, slope x, slope z —
//    so a material costs one read, or two where it would otherwise be seen to repeat (each patch of ground shifts the
//    picture by an amount of its own, and neighbours are blended).
//  - Which is where is the land cover's to say, as before (ocean/shore.ts landAlbedo); here only its edges are given the
//    shape of what lies there: sand between the leaves, leaves blown over the sand.
//  - No detail is worked out from noise at the size of a pixel: it is in the pictures, whose smaller copies fade it out
//    evenly, so nothing twinkles. Every read has its own slopes given, so it may stand in a branch (ANGLE/D3D11): the walked
//    sand is not looked up where there is none, nor leaves and roots on the open beach.
// The look only: the land's height, its cover and everything the residents read are untouched.
import * as THREE from 'three';
import { quietIds } from './light2';
import { LOOK2 } from './look';
import sandU from '../assets/tex/g2_sand.webp';
import trodU from '../assets/tex/g2_trod.webp';
import litterU from '../assets/tex/g2_litter.webp';
import rootsU from '../assets/tex/g2_roots.webp';
import turfU from '../assets/tex/g2_turf.webp';
import crownsU from '../assets/tex/g2_crowns.webp';
import soilU from '../assets/tex/g2_soil.webp';

// the pictures, each a layer of ONE texture: a shader may read sixteen textures in all on Windows (ANGLE/D3D11), and the
// ground has the seabed's and the land's others to carry. (url, and its mean, shown until it has come)
const PICS: [string, number, number][] = [[sandU, 0.736, 0.42], [trodU, 0.5, 0], [litterU, 0.445, 0.45], [rootsU, 0.155, 0], [turfU, 0.4, 0.63], [crownsU, 0.56, 0.55], [soilU, 0.48, 0.4]], LAYERS = PICS.length + 2, YL = PICS.length, WL = YL + 1;   // (and two layers more, no pictures: the maps of the ground about the house and of the forest's floor, yardMap and woodsMap below)
/** The dry sand's colour as others blend into it (ocean/ground-bits.ts). */
export const SAND2 = 'vec3(0.835, 0.73, 0.62)';
const array = (N: number, data: Uint8Array<ArrayBuffer>) => { const t = new THREE.DataArrayTexture(data, N, N, LAYERS); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const mean = (k: number) => [PICS[k][1] * 255, PICS[k][2] * 255, 128, 128];
const YSIDE = 46;   // (m: the yard's map, 4.5 cm a point)
/** The forest's map: so many metres across, a quarter of a metre a point. */ export const WSIDE = 256;
const T = quietIds(() => { if (!LOOK2) return {}; const t = array(1, new Uint8Array([...PICS.flatMap((_, k) => mean(k)), 0, 0, 0, 0, 0, 0, 0, 0])); t.needsUpdate = true; return { tG2: { value: t }, uG2Yard: { value: new THREE.Vector4(0, 0, 1 / YSIDE, 0) }, uG2Woods: { value: new THREE.Vector4(0, 0, 1 / WSIDE, 0) } }; }) as { tG2: { value: THREE.DataArrayTexture }; uG2Yard: { value: THREE.Vector4 }; uG2Woods: { value: THREE.Vector4 } };

// one grey picture of four squares → the four channels of one layer
async function load(k: number, out: Uint32Array) {
  const bmp = await createImageBitmap(await (await fetch(PICS[k][0])).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const N = SIZE, W = N * 2; if (bmp.width !== W) throw Error('ground2: size');
  const c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(bmp, 0, 0); bmp.close();
  const s = new Uint32Array(g.getImageData(0, 0, W, W).data.buffer), o = k * N * N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * W + i, b = a + N * W; out[o + j * N + i] = (s[a] & 255) | ((s[a + N] & 255) << 8) | ((s[b] & 255) << 16) | ((s[b + N] & 255) << 24);
  }
}
const SIZE = 1024; let asked = false, here = 0, sent = false;   // (sent: the graphics card has had all the layers once)
async function loadAll() {
  const out = new Uint32Array(SIZE * SIZE * LAYERS);
  // (one after another, so that no frame has two to unpack; one that will not come is asked for again, and is else left at its mean)
  for (let k = 0; k < PICS.length; k++) for (let t = 0; ; t++) {
    try { await load(k, out); break; } catch { if (t > 2) { const [a, b, c, d] = mean(k).map(Math.round); out.fill((a | (b << 8) | (c << 16) | (d << 24)) >>> 0, k * SIZE * SIZE, (k + 1) * SIZE * SIZE); break; } await new Promise((ok) => setTimeout(ok, 3000)); }
  }
  if (yard) out.set(new Uint32Array(yard.buffer), YL * SIZE * SIZE); if (woods) out.set(new Uint32Array(woods.buffer), WL * SIZE * SIZE);
  quietIds(() => {
    const t = array(SIZE, new Uint8Array(out.buffer)); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    t.onUpdate = () => { sent = true; }; globalThis.addEventListener?.('webglcontextlost', () => { sent = false; }, true);
    T.tG2.value.dispose(); T.tG2.value = t; here = PICS.length;
  });
}
/** The ground's textures as uniforms (their pictures sent for the first time they are wanted, never in a headless run). */
export function ground2Uniforms() {
  if (LOOK2 && !asked && typeof document !== 'undefined') { asked = true; loadAll(); }
  return T;
}
/** The ground about the house (ocean/yard2.ts): four things, 0..1, in one more layer of the ground's texture — the ground's
 *  shader has no texture to spare. 0: earth spilled about the plots; 1: worn by feet; 2: leaves gathered; 3: ash. Painted anew
 *  when they have built, dug or moved. paint(what, x, z, r, f): f over what lies within r of (x, z), the larger value kept. */
type Painter = (paint: (what: 0 | 1 | 2 | 3, x: number, z: number, r: number | [number, number], f: (x: number, z: number) => number) => void) => void;
let yard: Uint8Array | null = null, woods: Uint8Array | null = null;
export function yardMap(at: [number, number], draw: Painter) { if (LOOK2) mapped(yard ??= new Uint8Array(SIZE * SIZE * 4), YL, YSIDE, T.uG2Yard.value, at, draw); }
/** The forest's floor about the camera (ocean/woods2.ts), in another layer. 0: ways worn by feet, how near their middle; 1: a trunk, how near;
 *  2: damp and dark under ferns; 3: nothing. Painted anew, in the same places, when the camera has gone on. */
export function woodsMap(at: [number, number], draw: Painter) { if (LOOK2) mapped(woods ??= new Uint8Array(SIZE * SIZE * 4), WL, WSIDE, T.uG2Woods.value, at, draw); }
function mapped(Y: Uint8Array, layer: number, side: number, at4: THREE.Vector4, at: [number, number], draw: Painter) {
  Y.fill(0); const S = side / SIZE, x0 = at[0] - side / 2, z0 = at[1] - side / 2;
  draw((what, x, z, r, f) => {
    const [rx, rz] = typeof r === 'number' ? [r, r] : r, i0 = Math.max(0, Math.floor((x - rx - x0) / S)), i1 = Math.min(SIZE - 1, Math.ceil((x + rx - x0) / S)), j0 = Math.max(0, Math.floor((z - rz - z0) / S)), j1 = Math.min(SIZE - 1, Math.ceil((z + rz - z0) / S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = 255 * f(x0 + (i + 0.5) * S, z0 + (j + 0.5) * S), k = (j * SIZE + i) * 4 + what; if (v > Y[k]) Y[k] = v; }
  });
  at4.set(x0, z0, 1 / side, 1);
  const t = T.tG2.value, d = t.image as { data: Uint8Array; width: number }; if (d.width !== SIZE) return;   // (the pictures are not here yet: it goes with them)
  d.data.set(Y, layer * SIZE * SIZE * 4);
  // (one layer by itself only once all have gone up: named before that, it would be the only one ever to go, and the island's ground black)
  if (sent) t.addLayerUpdate(layer); t.needsUpdate = true;
}
/** How many of the pictures are here, and on the graphics card (LAB: main.ts groundReady). */
export const ground2Ready = () => (sent ? here : 0);

// one picture read twice, shifted by an amount of each patch's own, so that it is not seen to repeat. TEX: its layer;
// K: slowly wandering noise, 0..1; the result into OUT.
export const G2_TWICE = /* glsl */ `
#ifndef G2_TWICE_DEF
#define G2_TWICE_DEF
uniform highp sampler2DArray tG2;
#define G2TWICE(TEX, P, PX, PY, K, OUT) { float k_ = (K) * 9.0, i_ = floor(k_), f_ = k_ - i_; vec2 o0_ = sin(vec2(3.0, 7.0) * i_) * 0.5, o1_ = sin(vec2(3.0, 7.0) * (i_ + 1.0)) * 0.5; vec4 a_ = textureGrad(tG2, vec3((P) + o0_, TEX), PX, PY), b_ = textureGrad(tG2, vec3((P) + o1_, TEX), PX, PY); OUT = mix(a_, b_, smoothstep(0.25, 0.75, f_ - 0.35 * (a_.r - b_.r))); }
#endif
`;
export const GROUND2_HEAD = /* glsl */ `
${G2_TWICE}
uniform vec4 uG2Yard; uniform vec4 uG2Woods;
vec2 g2Slope;   // (the ground's slope at the last point asked: landNormal)
float g2Crown;  // (how much of a crown stands over the ground there: landLit's flecks of sun)
vec2 g2Rain;    // (how wet the open ground is with rain; how much of it stands in a puddle: landLit)
`;
/** In landAlbedo, instead of its own sand, grass, litter and rock: p, wp, ph, cv, fw and pl are given; gives a, landW, landCan,
 *  sandW and g2Slope. */
export const GROUND2_ALBEDO = /* glsl */ `
  vec2 gx = dFdx(p), gy = dFdy(p);
  float n1 = vn2(p * 0.16), n2 = vn2(p * 0.55 + 9.0), n3 = vn2(p * 2.1 + 5.0);
  vec4 tS, tT = vec4(0.5), tL = vec4(0.445, 0.45, 0.502, 0.502), tG = vec4(0.4, 0.63, 0.502, 0.502), tR = vec4(0.155, 0.0, 0.502, 0.502), tB = vec4(0.5);
  G2TWICE(0.0, p / 1.2, gx / 1.2, gy / 1.2, n2, tS)
  mat2 g2r = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 q5 = g2r * p / 5.3, q5x = g2r * gx / 5.3, q5y = g2r * gy / 5.3, qB = g2r * p / 31.0, qBx = g2r * gx / 31.0, qBy = g2r * gy / 31.0;
  vec3 rc = texture2D(tRockC, p * 0.4).rgb; vec2 rn = texture2D(tRockN, p * 0.4).xy * 2.0 - 1.0;
  // whose ground it is: the cover, its edges frayed, and between sand and leaves whichever stands higher there
  float fray = (n3 - 0.5) * 0.22 + (n2 - 0.5) * 0.16;
  float sandW = smoothstep(0.15, 0.6, cv.g + fray * 0.6), rockW = smoothstep(0.2, 0.7, cv.b + fray * 0.5) * (1.0 - sandW * 0.5);
  float canW = smoothstep(0.25, 0.75, cv.r), canE = smoothstep(0.2, 0.62, cv.r + fray);
  float hi = smoothstep(0.45, 1.1, wp.y + fray);
  float grassW = max(0.0, 1.0 - sandW - rockW) * (1.0 - canE) * hi;
  sandW = max(sandW, 1.0 - hi) * (1.0 - rockW * 0.6);
  float litterW = canE * max(0.0, 1.0 - sandW * 0.7 - rockW);
  // (each looked up only where there is some of it: nothing below asks for the others)
  // (the ground about the house, as it is lived on: yardMap)
  vec2 yu = (p - uG2Yard.xy) * uG2Yard.z; vec4 yd = vec4(0.0); vec3 wd = vec3(0.0);
  if (uG2Yard.w > 0.5 && abs(yu.x - 0.5) < 0.495 && abs(yu.y - 0.5) < 0.495) yd = textureGrad(tG2, vec3(yu, 7.0), gx * uG2Yard.z, gy * uG2Yard.z);
  // (the leaves' share of what is sand and leaves: a metre and more from bare sand to a floor of them)
  float wander = (n1 - 0.5) * 0.5 + (n2 - 0.5) * 0.5 + (n3 - 0.5) * 0.22, sl = sandW + litterW;
  float leafC = smoothstep(0.02, 0.95, cv.r + wander * smoothstep(0.0, 0.12, cv.r) * 0.9) * (1.0 - 0.6 * smoothstep(0.35, 1.0, cv.g + wander * 0.6));
  leafC = max(leafC, litterW / max(sl, 1e-3) * smoothstep(0.35, 0.75, cv.r + wander * 0.5));
  float lived = uG2Yard.w * (1.0 - smoothstep(0.34, 0.49, length(yu - 0.5)));   // (and a few blown about the yard, more here, fewer there)
  leafC = max(leafC, lived * 0.4 * smoothstep(0.42, 0.85, n1 * 0.45 + n2 * 0.35 + n3 * 0.2)); leafC = max(leafC, yd.b * (0.75 + wander * 0.8)) * hi * (1.0 - 0.9 * smoothstep(0.1, 0.6, yd.g));
  litterW = sl * step(0.01, leafC);
  if (sl > 0.0) {
    G2TWICE(1.0, p / 5.0, gx / 5.0, gy / 5.0, n1, tT)
    tB = textureGrad(tG2, vec3(qB, 1.0), qBx, qBy);   // (the walked sand's shapes once more, six times as large: low heaps and hollows)
  }
  if (litterW > 0.0) {
    G2TWICE(2.0, p / 1.6, gx / 1.6, gy / 1.6, n2, tL)
    // (a second kind among them, smaller and turned: patches of the one, patches of the other)
    vec4 tM = textureGrad(tG2, vec3(g2r * p / 0.93 + 0.37, 2.0), g2r * gx / 0.93, g2r * gy / 0.93); tM.ba = ((tM.ba - 0.502) * g2r) * 0.8 + 0.502;
    tL = mix(tL, tM, smoothstep(0.46, 0.54, n3 * 0.55 + n2 * 0.45 + (tM.r - tL.r) * 0.35));
    tR = textureGrad(tG2, vec3(q5, 3.0), q5x, q5y);
    vec2 wu = (p - uG2Woods.xy) * uG2Woods.z, we = abs(wu - 0.5);   // (the forest's floor as it is lived on: woodsMap)
    if (uG2Woods.w > 0.5 && max(we.x, we.y) < 0.49) wd = textureGrad(tG2, vec3(wu, 8.0), gx * uG2Woods.z, gy * uG2Woods.z).rgb * (1.0 - smoothstep(0.36, 0.48, max(we.x, we.y)));
  }
  if (grassW > 0.0) tG = textureGrad(tG2, vec3(p / 1.5, 4.0), gx / 1.5, gy / 1.5);   // (once: the island has only patches of it)
  // (which leaves lie there: each has a tone of its own, tL.g; the more are to lie, the more tones do. Far off, their share)
  float lone = smoothstep(1.0 - leafC, 1.06 - leafC, tL.g + 0.02) * smoothstep(0.17, 0.30, tL.r), farL = smoothstep(0.004, 0.02, fw);
  float lq = mix(max(lone, smoothstep(0.62, 0.98, leafC + (tL.r - 0.44) * 0.3)), leafC * leafC, farL * 0.8) * step(0.01, leafC);
  litterW = sl * lq; sandW = sl - litterW;
  float gs = grassW + sandW, gq = grassW / max(gs, 1e-3);
  gq = smoothstep(0.0, 1.0, (gq - 0.5) * 1.7 + 0.5 + (tG.r - 0.4) * 1.6 * (1.0 - abs(gq * 2.0 - 1.0)));
  grassW = gs * gq; sandW = gs - grassW;
  float wsum = max(sandW + grassW + litterW + rockW, 1e-3);
  sandW /= wsum; grassW /= wsum; litterW /= wsum; rockW /= wsum;
  // sand: warm coral white; walked on in places; by the water smoothed over by it
  float dryH = smoothstep(0.55, 1.2, wp.y), trod = dryH * mix(0.45, 1.0, smoothstep(0.3, 0.6, n1));
  vec3 sand = mix(vec3(0.875, 0.765, 0.655), vec3(0.83, 0.735, 0.64), tS.g) * mix(1.0, tS.r / 0.736, 0.6);
  sand *= (1.0 + (tT.r - 0.5) * 0.15 * trod) * (1.0 + (tB.r - 0.5) * 0.3) * (0.93 + 0.14 * smoothstep(0.25, 0.75, n1 * 0.6 + n2 * 0.4)) * mix(vec3(1.0), ph / max(pl, 0.05), 0.06);
  sand = mix(sand, vec3(0.92, 0.85, 0.76), tT.g * 0.6 * dryH);
  // where they walk it is pressed and a little darker; earth from the plots, ash about the fire, dust of leaves under the shrubs
  vec4 tE = vec4(0.48, 0.4, 0.502, 0.502); float earth = 0.0, ash = 0.0, worn = smoothstep(0.15, 0.75, yd.g + (n3 - 0.5) * 0.5);
  if (yd.r + yd.a > 0.0) {
    tE = textureGrad(tG2, vec3(p / 0.9, 6.0), gx / 0.9, gy / 0.9);
    earth = smoothstep(0.42, 0.98, yd.r * 1.12 + (tE.r - 0.48) * 1.5 + (n3 - 0.5) * 0.55 + (tS.r - 0.736) * 0.8); ash = smoothstep(0.2, 1.0, yd.a + (tE.g - 0.4) * 0.5 + (n3 - 0.5) * 0.5) * step(0.01, yd.a);
    sand = mix(sand, clamp(tE.r * 2.1 - 0.53, 0.1, 1.0) * mix(vec3(0.54, 0.405, 0.295), vec3(0.76, 0.585, 0.44), tE.g), earth * 0.94);
    sand = mix(sand, vec3(0.30, 0.27, 0.245) * (0.75 + 0.5 * tE.r), ash * 0.62);
  }
  sand *= mix(1.0, mix(0.90, 1.07, worn), lived) * mix(vec3(1.0), vec3(0.80, 0.745, 0.69), yd.b * 0.55 * (1.0 - lq));
  // the forest floor: leaves, thinner where it is swept bare, roots across it
  vec3 litter = tL.r * mix(mix(vec3(0.76, 0.63, 0.51), vec3(1.02, 0.78, 0.52), smoothstep(0.1, 0.6, tL.g)), vec3(1.14, 0.99, 0.72), smoothstep(0.6, 0.95, tL.g)) * (0.86 + 0.28 * n1);
  float bareL = tR.r * (1.0 - smoothstep(0.34, 0.6, tL.r)) * 0.8;
  litter = mix(litter, vec3(0.3, 0.235, 0.175) * (0.8 + 0.5 * tS.r), bareL);
  // (a way worn through it: earth trodden hard and pale, its edge where the leaves lie thinner, some blown over it. About a trunk
  // the rain off the bark has bared dark earth, more on one side than on another; under ferns it is damp)
  float footW = smoothstep(0.52, 0.80, wd.r + (n3 - 0.5) * 0.30 + (n2 - 0.5) * 0.22) * (1.0 - 0.75 * smoothstep(0.62, 0.74, tL.g) * smoothstep(0.30, 0.42, tL.r));
  float footT = smoothstep(0.38, 0.86, wd.g * (0.72 + 0.66 * n2) + (n3 - 0.5) * 0.34 - (tL.r - 0.44) * 0.5);
  float crumb = (tS.r - 0.736) * 2.2 + (tT.r - 0.5) * 1.1;
  litter *= 1.0 - 0.30 * smoothstep(0.1, 0.8, wd.b);
  litter = mix(litter, vec3(0.235, 0.18, 0.135) * (1.0 + crumb), footT * 0.92);
  litter = mix(litter, mix(vec3(0.46, 0.375, 0.29), vec3(0.56, 0.47, 0.37), n1) * (1.0 + crumb * 0.8), footW * 0.94);
  float floorB = max(footW, footT); bareL *= 1.0 - floorB;
  litter = mix(litter, vec3(0.40, 0.325, 0.25) * (0.55 + 0.7 * tL.r), tR.g * 0.85);
  // turf: green and straw, in broad patches
  float dryG = smoothstep(0.35, 0.75, vn2(p * 0.09 + 4.0) * 0.65 + n2 * 0.35);
  vec3 grass = tG.r * mix(vec3(1.14, 0.97, 0.66), mix(vec3(0.82, 1.04, 0.42), vec3(1.0, 1.0, 0.52), dryG), tG.g);
  grass = mix(grass, ph * 1.15, 0.12) * (0.88 + 0.24 * n3);
  // limestone: grey, pitted and sharp, stained dark in the hollows
  vec3 rock = mix(vec3(0.6, 0.57, 0.52), rc * 1.3, 0.55) * (0.8 + 0.3 * n3);
  vec3 a = sand * sandW + grass * grassW + litter * litterW + rock * rockW;
  // rain: the open ground darkens, sand most (render/sky2.ts: the weather as this sky shows it)
float rainW = s2Wet() * (0.45 + 0.55 * sandW) * (1.0 - 0.6 * canW); a *= mix(vec3(1.0), vec3(0.69, 0.69, 0.69), rainW);
  // (and stands in the hollows: where the walked sand's shapes, large and small, lie lowest)
  float pud = 0.0; if (s2Wet() > 0.0) { float lowG = tB.r * 0.62 + tT.r * 0.26 + n2 * 0.12 - 0.03 * worn + (tS.r - 0.736) * 0.10, k = s2Wet() * sandW * dryH * (1.0 - earth);
    { float so = 0.0016 * min(distance(uCamPos, wp), 25.0); pud = k * (1.0 - smoothstep(0.392 - 0.6 * so, 0.436 + so, lowG)); }   // (its edge softer further off: there a sharp one was a grey piece cut out of the sand)
    a *= 1.0 - 0.34 * k * (1.0 - smoothstep(0.41, 0.50, lowG)); }   // (round each a dark, soaked margin, wide where the ground falls gently)
  a = mix(a, a * vec3(0.62, 0.64, 0.66), pud); g2Rain = vec2(rainW * (sandW + 0.5 * litterW), pud);
  g2Crown = canW; landCan = canW * (1.0 - sandW * 0.8); landW = vec4(sandW, grassW, litterW, rockW); landFw = fw; landH = 0.0;
  vec2 sS = (tS.ba - 0.502) * 2.0, sT = (tT.ba - 0.502) * 2.0, sL = (tL.ba - 0.502) * 2.0, sG = (tG.ba - 0.502) * 2.0, sR = ((tR.ba - 0.502) * 2.0) * g2r, sB = ((tB.ba - 0.502) * 2.0) * g2r;
  // (the wide heaps only under a light from high up: a low one would lay their backs in shade, like that of leaves where no tree stands)
  vec2 sE = (tE.ba - 0.502) * 2.0;
  g2Slope = (1.0 - pud) * (sandW * (mix(sS * 0.75 * mix(0.35, 1.0, dryH) * (1.0 - 0.35 * worn) + sT * 1.6 * trod, sE * 1.1, earth) + sB * 0.6 * smoothstep(0.05, 0.35, uL2Dir.y)) + litterW * (sL * 1.25 * (1.0 - bareL * 0.6) * (1.0 - 0.85 * floorB) + sR * 1.6 * (1.0 - 0.6 * footW) + (sS * 0.8 + sT * 1.3) * floorB) + grassW * sG * 0.9 + rockW * rn * 0.8);
`;

/* ---------- the forest's surface from afar ---------- */
export const CANOPY2_HEAD = /* glsl */ `
${G2_TWICE}
`;
/** In the canopy's shader (ocean/shore.ts), in look 2: vWp, vN, ph, cover and under are given; writes gl_FragColor. The same
 *  heaps of leaves twice: as leaves and twigs (9 m across), and four times as large as whole crowns with gaps between them;
 *  the picture is sheared by the height, so the forest's sides are not drawn out into streaks. */
export const CANOPY2 = /* glsl */ `
       vec2 q = vWp.xz + vec2(0.62, -0.48) * vWp.y, qx = dFdx(q), qy = dFdy(q);
       float cr = vn2(vWp.xz * 0.21), st = vn2(vWp.xz * 0.045 + 13.0), pl = dot(ph, vec3(0.333));
       mat2 rB = mat2(0.6, 0.8, -0.8, 0.6);
       vec4 tC, tK;
       G2TWICE(5.0, q / 9.0, qx / 9.0, qy / 9.0, cr, tC)
       G2TWICE(5.0, rB * q / 47.0, rB * qx / 47.0, rB * qy / 47.0, st, tK)
       vec2 sC = (tC.ba - 0.502) * 2.0, sK = ((tK.ba - 0.502) * 2.0) * rB;
       n = normalize(normalize(vN) + vec3(0.0, 0.25, 0.0) - vec3(sC.x, 0.0, sC.y) * 0.75 - vec3(sK.x, 0.0, sK.y) * 1.3);
       // (the kinds' greens, a crown or a stand across, as the trees close by have them; lighter and darker as the photograph)
       vec3 tint = mix(vec3(0.17, 0.29, 0.12), vec3(0.27, 0.37, 0.15), smoothstep(0.35, 0.75, st * 0.6 + tK.g * 0.4));
       tint = mix(tint, vec3(0.26, 0.42, 0.16), smoothstep(0.55, 0.85, cr) * 0.7);
       tint = mix(tint, vec3(0.36, 0.43, 0.19), smoothstep(0.6, 0.95, tC.g) * 0.4);
       float gap = smoothstep(0.24, 0.6, tK.r), leafy = smoothstep(0.16, 0.62, tC.r);
       vec3 al2 = mix(tint * clamp(pl / 0.3, 0.8, 1.15), ph * 0.7, 0.12) * L2_LEAF * (0.62 + 0.72 * tC.r);
       vec2 sh2 = l2Shadow(vWp, n, 0.8); float up2 = step(0.5, under), side = mix(0.55, 1.0, smoothstep(-0.3, 0.8, vN.y));
       float vis2 = mix(1.0, sh2.x, sh2.y) * mix(0.25, 1.0, gap) * mix(0.4, 1.0, leafy) * up2, occ2 = mix(0.35, 1.0, gap) * mix(0.55, 1.0, leafy) * side * mix(0.5, 1.0, up2);
       gl_FragColor = vec4(fogIt(airLit2(al2, n, vWp, 0.6, vis2, occ2), vWp), mix(1.0, cover, uA2C));
`;
