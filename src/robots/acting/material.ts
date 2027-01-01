// The one material of the residents' new bodies, and its shadow twin (docs/proposals/look-acting/DESIGN.md 1.9): the
// island's own light (render/light2.ts), haze and water, on a skin that follows its joints, with the pictures and the
// painted attributes the model files carry. One shader for all: what a part has not is left out by a #define, so there is
// no branch round a picture and no early way out (ANGLE / D3D11).
//   attributes, as three.js's loader names them: color (linear; alpha see `dial`), _ao (xyz the open side at rest, w how
//   open), _pbr (x roughness, y metal, z coat, w how much of the picture shows), _ring (Lantern's lamp ring)
// Only drawn: nothing here is read by the world. Make them inside quietly() (render/model-file.ts).
import * as THREE from 'three';
import { mat } from '../../render/common';
import { AIRLIT } from '../../render/airlit';
import { AIRLIT2, L2U, look2Mat } from '../../render/light2';
import { OPEN2 } from '../../render/open2';
import { REEF_LIT2 } from '../../render/reef-lit';
import { FILM } from '../../live/film';

/** What one body shows of its moment, shared by all its materials. */
export interface Skin {
  /** 0 dry .. 1 dripping; and up to which height in the world (m) it is wet at least (Rakko just out of the sea). */
  uSkinWet: { value: number }; uSkinWetY: { value: number };
  /** the lamp or eyes: how bright (1 as painted), and its colour as a tint */
  uShine: { value: number }; uHue: { value: THREE.Color };
  /** how far its lids are shut, 0..1: what is seen of the eye between them then lies in their shade */
  uEyeShut: { value: number };
  /** Lantern's ring: brightness, upper half, lower half, the dot in the middle, 0..1 each */
  uRing: { value: THREE.Vector4 };
}
export const newSkin = (): Skin => ({ uSkinWet: { value: 0 }, uSkinWetY: { value: -9 }, uShine: { value: 1 }, uHue: { value: new THREE.Color(1, 1, 1) }, uEyeShut: { value: 0 }, uRing: { value: new THREE.Vector4(1, 1, 1, 1) } });

const VS = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vWp; varying vec3 vN;
#ifdef A_UV
varying vec2 vUv;
#endif
#ifdef A_COL
attribute vec4 color; varying vec4 vCol;
#endif
#ifdef A_AO
attribute vec4 _ao; varying float vAo;
#endif
#ifdef A_PBR
attribute vec4 _pbr; varying vec4 vPbr;
#endif
#ifdef A_RING
attribute vec4 _ring; varying vec4 vRing;
#endif
#ifdef FUR
attribute float _lid; varying float vLid;
#endif
#ifdef CASTS
uniform vec4 uL2Dir; uniform vec4 uL2T;
#endif
void main(){
  vec3 transformed = position; vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vWp = w.xyz; vN = mat3(modelMatrix) * objectNormal;
  #ifdef A_UV
  vUv = uv;
  #endif
  #ifdef A_COL
  vCol = color;
  #endif
  #ifdef A_AO
  vAo = _ao.w;
  #endif
  #ifdef A_PBR
  vPbr = _pbr;
  #endif
  #ifdef A_RING
  vRing = _ring;
  #endif
  #ifdef FUR
  vLid = _lid;
  #endif
  #ifdef CASTS
  // (the ground asks for its shadow from a little way toward the light, or it would shade itself: light2.ts l2Shadow. What stands
  // lower than that, a shoe, a paw, would throw none, and the body would seem to float: so its feet are moved as far; higher up it would streak the body itself)
  w.xyz += uL2Dir.xyz * uL2T.x * 1.6 * (1.0 - smoothstep(0.12, 0.3, w.y - modelMatrix[3].y));
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// (the pictures come decoded to light, as the hardware reads sRGB; the island's light takes display colours: l2Enc)
const FS = /* glsl */ `
varying vec3 vWp; varying vec3 vN;
uniform float uSkinWet; uniform float uSkinWetY; uniform float uEyeShut; uniform float uShine; uniform vec3 uHue; uniform vec4 uRing;
uniform vec4 uSurf; uniform vec3 uFuzz; uniform vec3 uBase;   // (uSurf: roughness, coat, the coat's roughness, how strong the normal picture)
#ifdef A_UV
varying vec2 vUv;
#endif
#ifdef A_COL
varying vec4 vCol;
#endif
#ifdef A_AO
varying float vAo;
#endif
#ifdef A_PBR
varying vec4 vPbr;
#endif
#ifdef A_RING
varying vec4 vRing;
#endif
#ifdef FUR
varying float vLid;
#endif
#ifdef P_MAP
uniform sampler2D uMap;
#endif
#ifdef P_NOR
uniform sampler2D uNor;
#endif
#ifdef P_RGH
uniform sampler2D uRgh;
#endif
#ifdef P_EMI
uniform sampler2D uEmi;
#endif
// the island's light on it as the made models have it (render/models2-mat.ts), so that who holds a thing and the thing are one in
// brightness and warmth: open2's shade of what stands about, and by moon and stars the colours half gone, not where a lamp shines
vec3 actorLight(vec3 A, vec3 n, vec3 wp, float vis, float occ){
  float nl = dot(n, uAirSun), nm = dot(n, uAirMoon), vs = mix(vis, 1.0, uL2Dir.w), vm = mix(1.0, vis, uL2Dir.w);
  vec3 key = uL2Sun * A * (max(nl, 0.0) + TRANS * 0.55 * max(-nl, 0.0) * vec3(1.15, 1.2, 0.7)) * vs + uL2Moon * A * (max(nm, 0.0) + TRANS * 0.4 * max(-nm, 0.0)) * vm;
  vec3 amb = A * (l2Sky(n) + uL2Gnd * (0.5 - 0.5 * n.y)) * occ + (A + 0.02) * uL2Fill * (0.75 + 0.25 * n.y) * mix(0.45, 1.0, occ);
  vec3 lm = l2Lamps(A, wp, n) + l2Edge(A, n, normalize(uCamPos - wp)) * vm * occ + l2Rim(A, n, normalize(uCamPos - wp), vm, occ);
  vec3 c = key + amb; c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.4 * uNight) + lm;
  l2Amb = dot(amb, vec3(0.3, 0.55, 0.15)) / max(dot(c, vec3(0.3, 0.55, 0.15)), 1e-5); return l2Enc(c);
}
void main(){
  vec3 A = uBase; float alpha = 1.0, rough = uSurf.x, coat = uSurf.y, metal = 0.0, occ = 1.0;
  #ifdef A_COL
  A *= vCol.rgb;
  #endif
  #ifdef P_MAP
  vec4 tx = texture2D(uMap, vUv, -0.5); alpha = tx.a;
  #ifdef A_PBR
  A *= mix(vec3(1.0), tx.rgb, vPbr.w);
  #else
  A *= tx.rgb;
  #endif
  #endif
  #ifdef P_RGH
  vec4 tr = texture2D(uRgh, vUv);
  #ifdef A_PBR
  rough = mix(1.0, tr.g, vPbr.w) * vPbr.x * 1.25;
  #else
  rough *= tr.g; coat *= tr.r;
  #endif
  #endif
  #ifdef A_PBR
  metal = vPbr.y; coat = vPbr.z;
  #endif
  #ifdef A_AO
  occ = vAo;
  #endif
  vec3 n0 = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), n = n0;
  #ifdef P_NOR
  { vec3 q0 = dFdx(vWp), q1 = dFdy(vWp); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
    vec3 a = cross(q1, n0), b = cross(n0, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float dt = max(dot(T, T), dot(B, B)), k = dt == 0.0 ? 0.0 : inversesqrt(dt);
    vec3 m = texture2D(uNor, vUv, -0.5).xyz * 2.0 - 1.0; m.xy *= uSurf.w * (gl_FrontFacing ? 1.0 : -1.0); n = normalize(T * (m.x * k) + B * (m.y * k) + n0 * m.z); }
  #endif
  #ifdef GLOW
  float lit = uShine;
  #ifdef A_RING
  // (x: which way round / pi, 0 up; y: its height -1..1; w: 1 the ring, 2 the dot in the middle)
  float up = smoothstep(-0.12, 0.12, vRing.y); lit *= mix(uRing.x * mix(uRing.z, uRing.y, up), uRing.w, step(1.5, vRing.w));
  #endif
  gl_FragColor = vec4(fogIt(l2Enc(A * uHue * (0.03 + 1.7 * lit)), vWp), 1.0);
  #else
  #ifdef FUR
  // (its lids: bare skin of the coat's own brown, without gloss or strands, and the dark line of the lashes where they meet)
  float lid = step(0.5, vLid), lash = lid * smoothstep(1.6, 1.9, vLid); A = mix(A, vec3(0.022, 0.0145, 0.0105), lid); A *= 1.0 - 0.93 * lash; rough = mix(rough, 1.0, lid); coat *= 1.0 - lid; n = normalize(mix(n, n0, lid));
  #endif
  vec3 V = normalize(uCamPos - vWp); float nv = clamp(dot(n, V), 0.0, 1.0);
  vec4 opn = open2At(vWp + n0 * 0.25); float all = open2Face(opn, n0), rn = s2Wet() * smoothstep(0.25, 0.7, all) * smoothstep(-0.55, 0.3, n0.y);   // (rn: in the rain, what of it lies open to the sky)
  float wet = max(max(uSkinWet, 0.85 * rn), 1.0 - smoothstep(uSkinWetY - 0.03, uSkinWetY + 0.03, vWp.y));
  #if defined(A_UV) && !defined(FUR)
  // (and drops standing on it: each a small dome that leans the light outward from its middle, large enough to be seen as one; further off,
  // where one would be a pixel or two and a face covered with them a screen full of static, none)
  { vec2 q = vUv * 40.0, id = floor(q), s0 = dFdx(vUv), s1 = dFdy(vUv); float px = 40.0 * max(length(s0), length(s1)), r = 0.17 + 0.20 * hash2(id + 31.0); vec2 o = q - id - 0.5 - 0.24 * (vec2(hash2(id + 7.0), hash2(id + 13.0)) - 0.5); float l = length(o) / r;
    float b = step(hash2(id), 0.34) * (1.0 - smoothstep(1.0 - min(0.6, 2.0 * px / r), 1.0, l)) * rn * (1.0 - smoothstep(0.07, 0.16, px));
    vec3 e0 = dFdx(vWp), e1 = dFdy(vWp), a = cross(e1, n0), c = cross(n0, e0), T = a * s0.x + c * s1.x, B = a * s0.y + c * s1.y; float dt = max(dot(T, T), dot(B, B));
    if (b > 0.0 && dt > 0.0) n = normalize(n + (T * o.x + B * o.y) * (0.55 * b * min(l, 1.0) / (r * max(l, 1e-3) * sqrt(dt)))); }
  #endif
  A *= mix(1.0, 0.72, wet * smoothstep(0.1, 0.6, rough)); rough = mix(rough, min(rough, 0.4), wet); coat = max(coat, mix(0.14, 0.7, rn) * wet);   // (a wet coat is darker, not black: more would only mirror the sky, blue on brown)
 
  #ifdef FUR
  // (its dark coat is so dark that under the open sky only the blue it mirrors was left of it: a warm brown, as an otter's is in
  // the sun, and the pale face as it was; and hair scatters what a smooth thing would mirror)
  A *= 1.0 + vec3(1.9, 1.45, 0.95) * (1.0 - smoothstep(0.03, 0.22, dot(A, vec3(0.3, 0.55, 0.15)))) * (1.0 - 0.35 * wet);
  #endif
  #ifdef FUR
  float dark0 = 1.0 - smoothstep(0.25, 0.46, dot(A, vec3(0.3, 0.55, 0.15)));   // (before the light in the tips: with it the whole back, seen from ahead, counted as cream and was a pale ball)
  A += uFuzz * vec3(0.13, 0.080, 0.035) * pow(1.0 - nv, 3.0) * (1.0 - 0.8 * wet);   // (all of it is edge, tuft by tuft: at full strength the back went lilac under a blue sky)
  // (and its hue: the hairs' grey tips under a blue sky made the whole back mauve. What is not the cream of face and breast is
  // brown through and through, a little deeper in blue than it should be, for the sky gives that back)
  float furY = dot(A, vec3(0.3, 0.55, 0.15)), furDark = dark0; A = mix(A, furY * vec3(1.90, 1.02, 0.40), 0.85 * furDark);
  A *= 1.0 + 1.5 * uNight * furDark * (1.0 - lid);   // (by night the same brown was a hole in the picture: the eye, used to the dark, still finds it)
  #else
  A += uFuzz * pow(1.0 - nv, 3.0) * (1.0 - 0.8 * wet);
  #endif
  #ifdef EYES
  // (what is wet and near black, and smoother than anything else on it: an eye)
  float eye = (1.0 - smoothstep(0.19, 0.24, rough)) * (1.0 - smoothstep(0.02, 0.06, dot(A, vec3(0.333))));
  #ifdef PAWS
  // (its feet are of the same dark coat: brown, not the sky's blue)
  A *= 1.0 + vec3(1.5, 1.3, 1.1) * (1.0 + 0.9 * uNight) * (1.0 - eye) * (1.0 - smoothstep(0.03, 0.15, dot(A, vec3(0.3, 0.55, 0.15))));
  { float y = dot(A, vec3(0.3, 0.55, 0.15)); A = mix(A, y * vec3(1.62, 0.90, 0.42), 0.7 * (1.0 - eye) * (1.0 - smoothstep(0.12, 0.3, y))); }
  #endif
  #endif
  float vis = l2Vis(vWp, n0, 0.0, 1.0), am = 0.0; l2Amb = 0.0; rough = clamp(rough, 0.08, 1.0); occ = min(occ, all);
  #ifdef WATER
  float top = uSeaH * tideReach(vWp.xz), dry = smoothstep(top - 0.02, top + 0.02, vWp.y);
  #else
  float dry = step(0.0, vWp.y);
  #endif
  vec3 col = actorLight(A * (1.0 - 0.6 * metal), n, vWp, vis, occ); am = l2Amb * dry;
  #ifdef FUR
  rough = max(rough, 0.8 * (1.0 - wet)); coat *= smoothstep(0.0, 0.3, wet);   // (dry, hair by hair: a soft light over the back, not the white glint of something varnished)
  col = l2Sheen(col, normalize(mix(n0, n, 0.35 + 0.65 * wet)), vWp, rough, (0.055 + 0.705 * wet) * (1.0 - 0.9 * lid), vis, occ);
  col = l2Enc(l2Lin(col) * mix(vec3(1.0), vec3(1.14, 0.96, 0.74), furDark * (1.0 - 0.6 * wet)) * (1.0 - 0.5 * furDark * (1.0 - lid) * pow(1.0 - nv, 1.5)));   // (the sky's light comes back out of a brown coat brown; and tufts seen end-on shade one another)
  { float rim = pow(1.0 - clamp(dot(n0, V), 0.0, 1.0), 3.2) * uNight * all * (1.0 - lid) * smoothstep(-0.5, 0.6, n.y); col = l2Enc(l2Lin(col) + rim * (0.10 * uL2Moon * vis + 0.40 * uL2Fill) * vec3(1.15, 0.95, 0.72)); }   // (and the moon in the ends of the hairs draws his outline)
  #elif defined(PAWS)
  col = l2Sheen(col, n, vWp, rough, mix(0.35, 1.0, eye), vis, occ);
  #else
  col = l2Sheen(col, n, vWp, rough, 1.0 + 6.0 * metal, vis, occ);
  #endif
  #ifdef COAT
  col = l2Sheen(col, n0, vWp, uSurf.z, coat, vis, occ);
  #endif
  #ifdef EYES
  // (the light of the sky in it, up and to one side of whoever looks: without it an eye in the shade is a hole)
  { vec3 side = normalize(vec3(V.z, 0.0, -V.x) + 1e-4); float g = smoothstep(0.90, 0.93, dot(n0, normalize(V + vec3(0.0, 0.42, 0.0) + side * 0.34)));
    col = l2Enc(l2Lin(col) + eye * g * (1.4 * l2Sky(vec3(0.0, 1.0, 0.0)) + 0.25 * uL2Sun + 0.5 * l2Lamps(vec3(1.0), vWp, n0))); }
  #endif
  #ifdef WATER
  // (in the sea: the reef's light and the caustics on it, as the made things have it there)
  vec3 sea = reefLit(l2Enc(A) * 0.72 * mix(0.6, 1.0, occ), vWp, n, 0.5);
  // (by night, seen from in the water, it was a dark hole before the lit reef: the lamp finds it as it finds the corals, and what comes down
  // through the surface draws the edge of its back)
  { float inW = uNight * (1.0 - step(uSeaH, uCamPos.y)), e = 1.0 - nv; sea *= 1.0 + 0.95 * inW;
    #ifdef FUR
    sea *= 1.0 + 0.8 * (1.0 - uNight) * (1.0 - step(uSeaH, uCamPos.y));   // (and his brown coat by day: beside the white sand it was near black)
    #endif
    sea += inW * exp(-0.12 * length(uCamPos - vWp)) * e * e * smoothstep(-0.5, 0.5, n0.y) * mix(0.35, 1.0, occ) * vec3(0.045, 0.105, 0.135); }
${FILM ? `  // (?film=1: the light in the water comes from all about: most from the surface over it, some from the lit water beside it, and from the sand below.
  // The reef's own light has only the sun and an even gloom, and a face turned from a low sun was black. And what the eye mirrors, the
  // bright surface and its light: with none it was a hole)
  { float in2 = 1.0 - step(uSeaH, uCamPos.y), dp = max(top - vWp.y, 0.0), dv = length(uCamPos - vWp); vec3 day = mix(vec3(0.80, 1.0, 1.04), 0.5 + 0.5 * uEve.rgb, uEve.w);
    vec3 E = day * (0.5 + 0.5 * n.y) * 0.42 + day * vec3(0.94, 1.0, 1.0) * 0.26 + day * vec3(1.06, 1.0, 0.86) * max(-n.y, 0.0) * 0.20;
    // (a low sun's red is mostly gone from light that came in flat and was scattered: it left a brown coat near the surface burning orange)
    vec3 own = l2Enc(A); sea = mix(sea, own * (dot(sea, vec3(0.3, 0.55, 0.15)) / max(dot(own, vec3(0.3, 0.55, 0.15)), 0.02)), 0.75 * uEve.w * in2);
    sea += own * mix(0.6, 1.0, occ) * E * in2 * uAmb * (1.0 - 0.8 * uNight) * mix(0.35, 0.72, uEve.w) * exp(-dp * uAbs * vec3(0.5, 0.78, 1.0)) * exp(-uFogDen * vec3(1.4, 1.0, 0.78) * dv);
    #ifdef EYES
    vec3 sd = normalize(vec3(V.z, 0.0, -V.x) + 1e-4), rf = reflect(-V, n0); float g = smoothstep(0.90, 0.93, dot(n0, normalize(V + vec3(0.0, 0.42, 0.0) + sd * 0.34)));
    sea += eye * in2 * (g * 0.95 + 0.16 * smoothstep(0.0, 0.9, rf.y)) * day * (0.15 + 0.75 * uAmb);
    #endif
  }
` : ''}  #else
  vec3 sea = shade(l2Enc(A) * mix(0.7, 1.0, occ), vWp, n, 0.5);
  #endif
  #if defined(P_EMI) || defined(WARM)
  { vec3 em = vec3(0.0);
    #ifdef P_EMI
    em += texture2D(uEmi, vUv).rgb * uHue * 2.6 * uShine;
    #endif
    #ifdef WARM
    em += A * uHue * 1.2 * uShine;
    #endif
    col = l2Enc(l2Lin(col) + em); sea = l2Enc(l2Lin(sea) + em); }
  #endif
  #ifdef EYES
  // (nearly shut: no glint and no sky in the line between the lids)
  { float dim = 1.0 - 0.85 * eye * smoothstep(0.6, 0.95, uEyeShut); col *= dim; sea *= dim; }
  #endif
  col = mix(sea, fogIt(col, vWp), dry);
  l2Amb = am;
  #ifdef GLASS
  { float f = 0.04 + 0.96 * pow(1.0 - nv, 5.0); gl_FragColor = vec4(col * f, 0.06 + 0.5 * f); }
  #else
  gl_FragColor = vec4(col, l2Alpha());
  #endif
  #endif
  #ifdef CUT
  if (alpha < 0.5) discard;   // (last: after every picture has been read)
  #endif
}`;

const CUT_FS = /* glsl */ `varying vec2 vUv; uniform sampler2D uMap; void main(){ if (texture2D(uMap, vUv).a < 0.5) discard; }`;

/** The island's material for one part of a body: `m0` as the loader read it, on `geo`. It casts no shadow of its own
 *  unless `casts`: the shadow comes from the body's coarse shape (actorCaster). */
export function actorMaterial(m0: THREE.MeshPhysicalMaterial, geo: THREE.BufferGeometry, skin: Skin, casts = false, water = false): THREE.ShaderMaterial {
  const a = geo.attributes, x = m0.userData ?? {}, name = m0.name, glow = name === 'glow', glass = name === 'glass', D: Record<string, string> = { TRANS: (0.12 + (x.trans ?? 0)).toFixed(3) };
  const tex = (key: string, u: string, t: THREE.Texture | null | undefined) => { if (t && a.uv) { D[key] = ''; D.A_UV = ''; t.anisotropy = 8; un[u] = { value: t }; } };
  const face = name === 'face', un: Record<string, { value: any }> = { ...skin, uSurf: { value: new THREE.Vector4(m0.roughness ?? 1, m0.clearcoat ?? 0, m0.clearcoatRoughness || 0.12, m0.normalScale?.x ?? 1) }, uFuzz: { value: new THREE.Vector3(...(m0.sheenColor ? m0.sheenColor.toArray() : [0, 0, 0])) }, uBase: { value: face ? new THREE.Vector3(0.004, 0.007, 0.009) : new THREE.Vector3(...m0.color.toArray()) } };
  if (!face) tex('P_MAP', 'uMap', m0.map); tex('P_NOR', 'uNor', m0.normalMap); tex('P_RGH', 'uRgh', m0.roughnessMap); tex('P_EMI', 'uEmi', m0.emissiveMap);
  if (a.color) D.A_COL = ''; if (a._ao) D.A_AO = ''; if (a._pbr) D.A_PBR = ''; if (a._ring) D.A_RING = '';
  if (glow) D.GLOW = ''; if (glass) D.GLASS = ''; if (name === 'warm') D.WARM = '';
  if ((m0.clearcoat ?? 0) > 0 || a._pbr || name === 'solar' || glass) { D.COAT = ''; if (name === 'solar') { un.uSurf.value.y = 1; un.uSurf.value.z = 0.06; } }
  if (m0.alphaTest > 0 && m0.map) D.CUT = '';
  if (name === 'rakko_fur') D.FUR = ''; if (name === 'rakko_skin' || name === 'kame') D.EYES = ''; if (name === 'rakko_skin') D.PAWS = '';
  if (water && !glow) D.WATER = '';   // (who goes into the sea)
  const m = mat(VS, AIRLIT + AIRLIT2 + OPEN2 + ('WATER' in D ? REEF_LIT2 : '') + FS, { uniforms: un, defines: D, opts: { side: m0.side === THREE.DoubleSide || face ? THREE.DoubleSide : THREE.FrontSide } }); m.name = 'actor ' + name;
  // (glass: laid over what is behind it, and what the finish reads in the alpha left alone)
  if (glass) Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  return look2Mat(m, casts && !glow && !glass ? { shared: false, ...('CUT' in D ? { frag: CUT_FS } : {}) } : undefined);
}
/** What a body throws its shadow with: a skinned shape seen by the shadow maps only (its mesh on no layer of its own). */
export function actorCaster(): THREE.ShaderMaterial { const m = mat(VS, 'void main(){ gl_FragColor = vec4(1.0); }', { uniforms: { uL2Dir: L2U.uL2Dir, uL2T: L2U.uL2T }, defines: { CASTS: '' } }); m.name = 'actor shadow'; return look2Mat(m, { shared: false }); }
/** A ball that holds the body in any pose: three.js's own does not follow the joints, and to work it out would cost a pass over every point. */
export function heldBall(m: THREE.SkinnedMesh, height: number) {
  const b = new THREE.Sphere(new THREE.Vector3(0, height * 0.5, 0), height * 1.5); m.boundingSphere = b; m.geometry.boundingSphere = b.clone();
}
