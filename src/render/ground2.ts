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
const PICS: [string, number, number][] = [[sandU, 0.736, 0.42], [trodU, 0.5, 0], [litterU, 0.445, 0.45], [rootsU, 0.155, 0], [turfU, 0.4, 0.63], [crownsU, 0.56, 0.55], [soilU, 0.48, 0.4]];
const array = (N: number, data: Uint8Array<ArrayBuffer>) => { const t = new THREE.DataArrayTexture(data, N, N, PICS.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const mean = (k: number) => [PICS[k][1] * 255, PICS[k][2] * 255, 128, 128];
const T = quietIds(() => { if (!LOOK2) return {}; const t = array(1, new Uint8Array(PICS.flatMap((_, k) => mean(k)))); t.needsUpdate = true; return { tG2: { value: t } }; }) as { tG2: { value: THREE.DataArrayTexture } };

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
const SIZE = 1024; let asked = false, here = 0;
async function loadAll() {
  const out = new Uint32Array(SIZE * SIZE * PICS.length);
  // (one after another, so that no frame has two to unpack; one that will not come is asked for again, and is else left at its mean)
  for (let k = 0; k < PICS.length; k++) for (let t = 0; ; t++) {
    try { await load(k, out); break; } catch { if (t > 2) { const [a, b, c, d] = mean(k).map(Math.round); out.fill((a | (b << 8) | (c << 16) | (d << 24)) >>> 0, k * SIZE * SIZE, (k + 1) * SIZE * SIZE); break; } await new Promise((ok) => setTimeout(ok, 3000)); }
  }
  quietIds(() => {
    const t = array(SIZE, new Uint8Array(out.buffer)); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    T.tG2.value.dispose(); T.tG2.value = t; here = PICS.length;
  });
}
/** The ground's textures as uniforms (their pictures sent for the first time they are wanted, never in a headless run). */
export function ground2Uniforms() {
  if (LOOK2 && !asked && typeof document !== 'undefined') { asked = true; loadAll(); }
  return T;
}
/** How many of the pictures are here (LAB). */
export const ground2Ready = () => here;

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
vec2 g2Slope;   // (the ground's slope at the last point asked: landNormal)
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
  if (sandW > 0.0) {
    G2TWICE(1.0, p / 5.0, gx / 5.0, gy / 5.0, n1, tT)
    tB = textureGrad(tG2, vec3(qB, 1.0), qBx, qBy);   // (the walked sand's shapes once more, six times as large: low heaps and hollows)
  }
  if (litterW > 0.0) {
    G2TWICE(2.0, p / 1.6, gx / 1.6, gy / 1.6, n2, tL)
    tR = textureGrad(tG2, vec3(q5, 3.0), q5x, q5y);
  }
  if (grassW > 0.0) tG = textureGrad(tG2, vec3(p / 1.5, 4.0), gx / 1.5, gy / 1.5);   // (once: the island has only patches of it)
  float sl = sandW + litterW, lq = litterW / max(sl, 1e-3);
  lq = smoothstep(0.0, 1.0, (lq - 0.5) * 1.9 + 0.5 + (tL.r - 0.44) * 1.3 * (1.0 - abs(lq * 2.0 - 1.0)) - (tT.r - 0.5) * 0.5);
  litterW = sl * lq; sandW = sl - litterW;
  float gs = grassW + sandW, gq = grassW / max(gs, 1e-3);
  gq = smoothstep(0.0, 1.0, (gq - 0.5) * 1.7 + 0.5 + (tG.r - 0.4) * 1.6 * (1.0 - abs(gq * 2.0 - 1.0)));
  grassW = gs * gq; sandW = gs - grassW;
  float wsum = max(sandW + grassW + litterW + rockW, 1e-3);
  sandW /= wsum; grassW /= wsum; litterW /= wsum; rockW /= wsum;
  // sand: warm coral white; walked on in places; by the water smoothed over by it
  float dryH = smoothstep(0.55, 1.2, wp.y), trod = dryH * mix(0.45, 1.0, smoothstep(0.3, 0.6, n1));
  vec3 sand = mix(vec3(0.88, 0.775, 0.63), vec3(0.835, 0.755, 0.645), tS.g) * mix(1.0, tS.r / 0.736, 0.85);
  sand *= (1.0 + (tT.r - 0.5) * 0.44 * trod) * (1.0 + (tB.r - 0.5) * 0.2) * mix(vec3(1.0), ph / max(pl, 0.05), 0.1);
  sand = mix(sand, vec3(0.93, 0.87, 0.79), tT.g * 0.55 * dryH);
  // the forest floor: leaves, thinner where it is swept bare, roots across it
  vec3 litter = tL.r * mix(vec3(0.86, 0.70, 0.55), vec3(1.02, 0.77, 0.50), tL.g) * (0.86 + 0.28 * n1);
  float bareL = tR.r * (1.0 - smoothstep(0.34, 0.6, tL.r)) * 0.8;
  litter = mix(litter, vec3(0.3, 0.235, 0.175) * (0.8 + 0.5 * tS.r), bareL);
  litter = mix(litter, vec3(0.40, 0.325, 0.25) * (0.55 + 0.7 * tL.r), tR.g * 0.85);
  // turf: green and straw, in broad patches
  float dryG = smoothstep(0.35, 0.75, vn2(p * 0.09 + 4.0) * 0.65 + n2 * 0.35);
  vec3 grass = tG.r * mix(vec3(1.14, 0.97, 0.66), mix(vec3(0.82, 1.04, 0.42), vec3(1.0, 1.0, 0.52), dryG), tG.g);
  grass = mix(grass, ph * 1.15, 0.12) * (0.88 + 0.24 * n3);
  // limestone: grey, pitted and sharp, stained dark in the hollows
  vec3 rock = mix(vec3(0.6, 0.57, 0.52), rc * 1.3, 0.55) * (0.8 + 0.3 * n3);
  vec3 a = sand * sandW + grass * grassW + litter * litterW + rock * rockW;
  // rain: the open ground darkens, sand most (render/sky2.ts: the weather as this sky shows it)
  a *= mix(vec3(1.0), vec3(0.80, 0.825, 0.87), uS2On * smoothstep(0.05, 0.6, uS2Air.y) * (0.45 + 0.55 * sandW) * (1.0 - 0.6 * canW));
  landCan = canW * (1.0 - sandW * 0.8); landW = vec4(sandW, grassW, litterW, rockW); landFw = fw; landH = 0.0;
  vec2 sS = (tS.ba - 0.502) * 2.0, sT = (tT.ba - 0.502) * 2.0, sL = (tL.ba - 0.502) * 2.0, sG = (tG.ba - 0.502) * 2.0, sR = ((tR.ba - 0.502) * 2.0) * g2r, sB = ((tB.ba - 0.502) * 2.0) * g2r;
  // (the wide heaps only under a light from high up: a low one would lay their backs in shade, like that of leaves where no tree stands)
  g2Slope = sandW * (sS * 0.38 * mix(0.35, 1.0, dryH) + sT * 1.15 * trod + sB * 0.6 * smoothstep(0.05, 0.35, uL2Dir.y)) + litterW * (sL * 1.25 * (1.0 - bareL * 0.6) + sR * 1.6) + grassW * sG * 0.9 + rockW * rn * 0.8;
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
