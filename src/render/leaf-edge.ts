// The true edge of a leaf, cut in the fragment shader: one text for the island (models2-mat.ts) and the kit's stage
// (art/kit/stage/material.js); the numbers are art/kit/leaf.py's (LE), which makes the leaves.
//  - Every leaf is a piece of its own, bent and hollow as it grew; only its outline is not in its points. So a leaf of two
//    triangles is as round as one of twenty, near and far, and what that saves goes into more and smaller leaves.
//  - The picture's coordinates say which leaf it is and where on it: 1 - v = kind + how far along it (0 foot, 1 tip), u the
//    column of the leaf picture and how far across. Kind 0: not cut (stalks, and all files made before).
//  - 1 naupaka, 2 テリハボク, 3 tree heliotrope, 4 ハスノハギリ, 5 ガジュマル, 6 オオハマボウ (a heart, its foot in the notch),
//    7 a fern's leaflet, 8 a leaf far off (one triangle, its corners taken off), 9 a frond far off, its leaflets in rows.
export const LEAF_EDGE = /* glsl */ `
const vec4 LE[7] = vec4[7](vec4(1.526, 1.55, 0.5, 0.030), vec4(1.232, 0.65, 0.65, 0.035), vec4(1.686, 1.45, 0.65, 0.030), vec4(1.03, 0.4, 0.7, 0.0), vec4(1.192, 0.6, 0.75, 0.035), vec4(0.93, 0.24, 0.74, 0.0), vec4(0.782, 0.25, 0.45, 0.0));
// p.x along the leaf, p.y across (-1..1 at the widest), p.z above 0 inside its edge
vec3 leafAt(vec2 uv){
  float y = 1.0 - uv.y, k = floor(y), t = clamp((y - k - 0.01) / 0.98, 0.0, 1.0), u = (fract(uv.x * 4.0) - 0.5) / 0.46, f;
  if (k < 0.5) return vec3(t, u, 1.0);
  if (k > 8.5) { float a = abs(u); f = max(0.44 * sqrt(max(0.0, 1.0 - a)) - abs(fract(t * 20.0 - a * 0.7) - 0.5), 0.05 - a); }
  else if (k > 7.5) f = 6.75 * t * ((1.0 - t) * (1.0 - t) - u * u) - 0.42;
  else {
    vec4 e = LE[int(k) - 1]; float q = 1.0 - t, h = 2.0 * (e.x * pow(max(t, 1e-4), e.y) * pow(max(q, 1e-4), e.z) + e.w * q * q * q * q * q * q);
    f = h * h - u * u; if (k == 6.0 && t < 0.115) f = min(f, abs(u) - 4.4 * (0.115 - t));
  }
  return vec3(t, u, f);
}
float leafCover(float f, float w){ return clamp(f / max(w, 1e-4) + 0.5, 0.0, 1.0); }   // (w: fwidth(f))
`;
