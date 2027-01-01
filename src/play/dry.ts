// The ground as the isle has it, in the island's own ground: open where a hole is dug, and dry where no rain comes down. Which points are dry is the
// isle's answer alone (hold.felt: down the wind's slope to the ground, 8 x 8 points to a tile; the wind at the work is 0.6 of the hour's, as the isle takes it); here it is only kept and shown, a quarter of a metre to a
// cell, about what has leaves over it. Ground that was wet before it had a roof dries slowly. No drop is drawn under a roof. The ground's shader gets
// this once, when the trial begins, and in no page without it; no picture of its own (the ground reads all it may), only numbers.
import * as THREE from 'three';
import { U } from '../render/common';
import { rain2Made } from '../ocean/rain2';
import { OPEN, openOf } from './shapes';
import type { Hold, Isle, Land, Sky } from '../isle/types';

const N = 32, C = 0.25, TILE = 8, PITS = 12, SLOW = 240;
const HEAD = /* glsl */ `
uniform highp uvec4 uIsleDry[64]; uniform vec4 uIsleAt; uniform vec4 uIslePit[${PITS}];   // (uIsleAt: its corner x, z; on; how high the roof is)
uint isleCell(ivec2 c){ if (min(c.x, c.y) < 0 || max(c.x, c.y) >= ${N}) return 127u; int i = c.y * ${N} + c.x; return (uIsleDry[i >> 4][(i >> 2) & 3] >> uint((i & 3) * 8)) & 255u; }
float isleWet(vec2 p){ if (uIsleAt.z < 0.5) return 1.0; vec2 q = (p - uIsleAt.xy) / ${C.toFixed(2)} - 0.5; q += (vec2(vn2(p * 7.0), vn2(p.yx * 7.0 + 5.0)) - 0.5) * 0.9; ivec2 c = ivec2(floor(q)); vec2 f = fract(q); f = f * f * (3.0 - 2.0 * f);
  vec4 w = vec4(isleCell(c) & 127u, isleCell(c + ivec2(1, 0)) & 127u, isleCell(c + ivec2(0, 1)) & 127u, isleCell(c + ivec2(1, 1)) & 127u) / 127.0; return mix(mix(w.x, w.y, f.x), mix(w.z, w.w, f.x), f.y); }
`, OLD = 'float s2Wet(){ return uS2On * smoothstep(0.05, 0.6, uS2Air.y); }';
export interface Dry { tick(dt: number, isle: Isle, sky: Sky): void; readonly cells: Uint8Array; readonly at: THREE.Vector4; readonly patched: string[] }
export function makeDry(group: THREE.Group, land: Land, felt: Hold['felt']): Dry {
  const bits = new Uint32Array(64 * 4), cells = new Uint8Array(bits.buffer), at = new THREE.Vector4(0, 0, 0, 0), pits = Array.from({ length: PITS }, () => new THREE.Vector4(0, 0, -1, 0)), uniforms = { uIsleDry: { value: bits }, uIsleAt: { value: at }, uIslePit: { value: pits } }, patched: string[] = [];
  const wet = new Float32Array(N * N).fill(1), dry = new Uint8Array(N * N); cells.fill(127);
  const seen = new Set<THREE.ShaderMaterial>(); group.traverse((o) => { const l = (o as THREE.Mesh).material; for (const m of Array.isArray(l) ? l : l ? [l] : []) if ((m as THREE.ShaderMaterial).fragmentShader?.includes('vec3 la = landAlbedo(vWp)')) seen.add(m as THREE.ShaderMaterial); });
  for (const m of seen) {
    let f = m.fragmentShader; const a = f.indexOf('void main(){'); if (a < 0) continue; f = f.slice(0, a) + f.slice(a).replace('void main(){', `void main(){ isleP = vWp.xz; for (int i = 0; i < ${PITS}; i++) { vec4 q = uIslePit[i]; if (q.z > 0.0 && distance(vWp.xz, q.xy) < q.z) discard; }`);
    if (f.includes(OLD)) f = f.replace(OLD, `vec2 isleP = vec2(0.0);${HEAD}float s2Wet(){ return uS2On * smoothstep(0.05, 0.6, uS2Air.y) * isleWet(isleP); }`); else f = f.replace('void main(){ isleP', `vec2 isleP;${HEAD}void main(){ isleP`);
    m.fragmentShader = f; Object.assign(m.uniforms, uniforms); m.needsUpdate = true; patched.push('ground');
  }
  for (const r of rain2Made) { const m = r.material as THREE.ShaderMaterial, end = 'if (vA < 0.004 || wp.y < uSeaH)', v = m.vertexShader; if (!v.includes(end) || v.includes('uIsleAt')) continue;
    m.vertexShader = v.replace('attribute vec2 aE;', HEAD + 'attribute vec2 aE;').replace(end, `if (uIsleAt.z > 0.5 && wp.y < uIsleAt.w && (isleCell(ivec2(floor((wp.xz - uIsleAt.xy) / ${C.toFixed(2)}))) & 128u) != 0u) vA = 0.0;\n       ${end}`); Object.assign(m.uniforms, uniforms); m.needsUpdate = true; patched.push('rain'); }
  let tile = 0, word = '', fresh = 0;
  return {
    cells, at, patched,
    tick(dt, isle, sky) {
      let i = 0; for (const h of Object.values(isle.holes)) if (i < PITS && openOf(h) > OPEN) pits[i++].set(h.p[0], h.p[2], h.r * 1.05, 0); for (; i < PITS; i++) pits[i].z = -1;
      const roof = Object.values(isle.pieces).filter((x) => x.shape !== 'cord' && x.at.on === 'work' && (x.shape === 'bundle' || x.at.pose.p[1] > land.h(x.at.pose.p[0], x.at.pose.p[2]) + 0.4)), leaves = roof.filter((x) => x.shape === 'bundle'); if (!leaves.length) { at.z = 0; return; }
      const mx = leaves.reduce((s, x) => s + x.at.pose.p[0], 0) / leaves.length, mz = leaves.reduce((s, x) => s + x.at.pose.p[2], 0) / leaves.length, ox = Math.round(mx - N * C / 2), oz = Math.round(mz - N * C / 2), raining = (U.uS2Air?.value as THREE.Vector4 | undefined)?.y ?? 0;
      if (!at.z || Math.abs(ox - at.x) > 1 || Math.abs(oz - at.y) > 1) { at.set(ox, oz, 1, 0); wet.fill(1); dry.fill(0); cells.fill(127); fresh = 0; } at.w = Math.max(...leaves.map((x) => x.at.pose.p[1])) + 0.15;
      const w = `${Math.round(sky.from * 10)},${Math.round(sky.windMs)},${roof.map((x) => x.id + x.at.pose.p).join()}`; if (w !== word) { word = w; fresh = 0; }
      if (fresh < 16) { const tx = tile % 4, tz = tile >> 2, cx = at.x + (tx + 0.5) * TILE * C, cz = at.y + (tz + 0.5) * TILE * C; tile = (tile + 1) % 16; fresh++;   // (one tile each picture, and again only when something has changed)
        const d = felt([cx, land.h(cx, cz), cz], [TILE * C, 0.02, TILE * C], roof, land, { ...sky, windMs: sky.windMs * 0.6, gustMs: sky.gustMs * 0.6, rainMmH: Math.max(1, sky.rainMmH) }).dry; for (let k = 0; k < 64; k++) { const a = (tz * TILE + (k & 7)) * N + tx * TILE + (k >> 3), v = d[k] ? 1 : 0; if (v && !dry[a] && raining < 0.02) wet[a] = 0; if (!v) wet[a] = 1; dry[a] = v; } }
      for (let a = 0; a < N * N; a++) { if (dry[a] && wet[a] > 0) wet[a] = raining < 0.02 ? 0 : Math.max(0, wet[a] - dt / SLOW); cells[a] = Math.round(wet[a] * 127) | (dry[a] << 7); }
    },
  };
}
