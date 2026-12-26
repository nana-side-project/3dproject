// The islands on the horizon as look 2 draws them (render/look.ts; ocean/horizon.ts has their true shapes, colours and
// places): wooded slopes with their folds and gullies, a pale line of beach, the sea's own haze lying thicker about their
// feet, and the air between worked out as light, so what is far goes pale and blue and not merely grey. The fine grain of
// it is let go where a pixel would no longer hold it. No textures.
export const FAR2 = /* glsl */ `
vec2 farRelief(vec2 p, float f, float k){   // (the slope of one scale of folds: k 0 once too fine to see)
  float e = 0.35; float a = vn2(p * f), b = vn2(p * f + vec2(e, 0.0)), c = vn2(p * f + vec2(0.0, e)); return vec2(b - a, c - a) / e * k;
}
void main(){
  vec3 dir = normalize(vWp - uCamPos); vec2 p = vWp.xz; float d = vD, px = length(fwidth(p)), y = max(vWp.y - uSeaH, 0.0);   // (y: with the Earth's curve in it, near enough)
  // (seen so level, a pixel covers far more of the land's depth than of its breadth: the finer of the two is what shows)
  float pn = min(px, d * 0.0016);
  vec2 q = p + vec2(vn2(p * 0.004), vn2(p * 0.004 + 9.0)) * 120.0;
  vec2 g = farRelief(q, 0.0065, aaK(0.0065, pn)) * 0.95 + farRelief(q.yx + 31.0, 0.021, aaK(0.021, pn)).yx * 0.55 + farRelief(p + 7.0, 0.085, aaK(0.085, pn)) * 0.32;
  float hill = smoothstep(4.0, 40.0, y);
  vec3 n = normalize(normalize(vN) * vec3(1.6, 1.0, 1.6) - vec3(g.x, 0.0, g.y) * mix(0.35, 1.0, hill));
  float patchy = vn2(q * 0.011) * 0.6 + vn2(q * 0.034 + 5.0) * 0.4;
  vec3 alb = pow(vCol, vec3(1.15)) * 0.9; float l = dot(alb, vec3(0.3, 0.55, 0.15));
  alb = mix(vec3(l), alb, 0.82) * mix(0.72, 1.22, patchy);
  alb = mix(alb, vec3(0.80, 0.76, 0.66), (1.0 - smoothstep(1.2, 3.2, y)) * smoothstep(0.35, 0.65, vn2(p * 0.006 + 3.0)) * 0.75);   // (the beaches)
  vec3 col = l2Lin(airLit2(alb, n, vWp, 0.0, 1.0, mix(0.62, 1.0, smoothstep(0.15, 0.6, patchy))));
  // the air: the sea's haze thick below, thin above; it scatters blue first, so shade far off is blue before it is pale
  float t = d / min(uS2Air.x, 30000.0) * (0.80 + 0.95 * exp(-y / 45.0));
  vec3 T = exp(-t * vec3(0.80, 1.0, 1.28));
  vec3 air = l2Lin(skyAir(normalize(vec3(dir.x, max(dir.y, 0.0) * 0.4 + 0.035, dir.z)), -1.0)) * (1.0 - 0.15 * uS2Air.y);
  gl_FragColor = vec4(l2Enc(col * T + air * (1.0 - T)), 1.0);
}`;
