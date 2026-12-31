// Plants seen through (viewer design D27, screens/CAMERA.md §3; the owner's choice, plan 1): a plant that stands
// between the camera and the resident it is watching is drawn faint, the whole of it, trunk and leaves — never a part
// of it cut away, as the tube cut through the leaves did (render/common.ts cutSight). About a third as strong, its
// colour a little washed and a little bluer, so it is still there and reads as stepped aside for the camera. It comes
// in over 0.4 s and goes over 0.8 s; which plants are in the way is worked out again every 0.3 s.
//  - Drawn: each plant's own amount (0 drawn as it is .. 1 seen through) rides on its instance colour's red
//    (InstancedMesh.instanceColor, set here), so the shared geometries carry nothing new; anything drawn with the
//    same material but not through these meshes (a resident's felled tree, a young casuarina) is never faint.
//  - Faint by coverage: with the scene multisampled (uA2C), the alpha goes to coverage; without it, a fixed fine
//    screen of pixels is left out (the lightest tier).
//  - The look only: no plant is moved or taken away, nothing is saved, no random draws.
import * as THREE from 'three';
import { paintStand } from './plant-cull';
import { LOOK2 } from '../render/look';
import { FILM } from '../live/film';

/** In a plant's vertex shader: its amount, from its instance colour (0 when it has none). */
export const GHOST_VS = /* glsl */ `
varying float vGh;
void ghostVs(){
  #ifdef USE_INSTANCING_COLOR
  vGh = instanceColor.r;
  #else
  vGh = 0.0;
  #endif
}`;
/** In a plant's fragment shader: ghostCut(cover) before anything is drawn (left out where it is seen through and the
 *  scene is not multisampled); ghostCol(col) on the colour; ghostA(alpha) on the alpha. */
export const GHOST_FS = LOOK2 ? /* glsl */ `
// (look 2: such a plant is left out altogether, and its shadow and soft shade thin with it: land-shadow.ts, open2.ts. Drawn at a third, leaves of true shapes and colours close to the lens
// read as pale leaves lying on the sand. It goes, and comes back, pixel by pixel on a fine even screen, in its own colour throughout)
varying float vGh;
bool ghostCut(){ return vGh > 0.0 && 1.0 - vGh <= fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }
vec3 ghostCol(vec3 col){ return col; }
float ghostA(float a){ return a; }` : /* glsl */ `
varying float vGh;
const float GHOST_A = 0.3;   // (how strong a plant seen through is drawn)
float ghostAlpha(){ return 1.0 - (1.0 - GHOST_A) * vGh; }
// (a 4x4 ordered screen: a pixel is drawn while the plant's strength is above its place in it)
float ghostScreen(){
  vec2 q = mod(floor(gl_FragCoord.xy), 4.0);
  float b = mod(q.x + 2.0 * q.y, 4.0) * 4.0 + mod(floor(q.x * 0.5) + 2.0 * floor(q.y * 0.5), 4.0);
  return (b + 0.5) / 16.0;
}
bool ghostCut(){ return uA2C < 0.5 && vGh > 0.0 && ghostAlpha() < ghostScreen(); }
vec3 ghostCol(vec3 col){
  vec3 g = vec3(dot(col, vec3(0.3, 0.5, 0.2)));
  return mix(col, mix(g, col, 0.6) * vec3(0.92, 0.97, 1.08), vGh);   // (a little washed, a little bluer)
}
float ghostA(float a){ return a * mix(1.0, ghostAlpha(), uA2C); }`;

/** One plant that may be seen through: its mesh and instance, and the upright cylinder it fills. */
export interface GhostPlant { mesh: THREE.InstancedMesh; i: number; key: string; x: number; z: number; y0: number; y1: number; r: number; g: number; t: number; /** (look 2) how long it has been out of the way (s) */ off?: number; /** (look 2) Whether the plant as it is really drawn, whose branches reach past that cylinder, has one before the eye. held: it is left out now. */ reaches?: (eye: THREE.Vector3, pts: THREE.Vector3[], held: boolean) => boolean }

const IN_S = 0.4, OUT_S = 0.8, EVERY = 0.3, NEAR_CAM = 1.2, BACK_S = 4;

/** Gives the mesh an instance colour (red: the amount seen through), all 0, if it has none. */
export function ghostable(mesh: THREE.InstancedMesh) {
  if (!mesh.instanceColor || mesh.instanceColor.count < mesh.instanceMatrix.count) {
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3), 3);
  }
  return mesh;
}

/** Whether the plant is in the way of the eye: on the line from it to any of the points (and short of them), or right
 *  in front of the eye (within 1.2 m: cut by the near plane, it would show its inside). */
export function inTheWay(p: GhostPlant, eye: THREE.Vector3, pts: THREE.Vector3[]) {
  const ex = eye.x - p.x, ez = eye.z - p.z;
  if (ex * ex + ez * ez < (p.r + NEAR_CAM) ** 2 && eye.y > p.y0 - NEAR_CAM && eye.y < p.y1 + NEAR_CAM) return true;
  for (const q of pts) {
    const dx = q.x - eye.x, dz = q.z - eye.z, L2 = dx * dx + dz * dz;
    const t = L2 > 1e-6 ? Math.min(1, Math.max(0, -(ex * dx + ez * dz) / L2)) : 0;
    if (t > 0.97) continue;   // (at the point itself or beyond it: not in front of it)
    const cx = ex + dx * t, cz = ez + dz * t, y = eye.y + (q.y - eye.y) * t;
    if (cx * cx + cz * cz < p.r * p.r && y > p.y0 && y < p.y1) return true;
  }
  return false;
}

const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
/** Whether a plant drawn as `shape` (points in its own axes) by the matrix M has a branch or a leaf within `arm` metres before the eye, or a
 *  branch across the line to the first two of the points (head and middle). */
export function branchBefore(shape: { wood: Float32Array; leaf: Float32Array }, M: ArrayLike<number>, eye: THREE.Vector3, pts: THREE.Vector3[], arm: number) {
  const w = Math.hypot(M[0], M[1], M[2]), h = Math.hypot(M[4], M[5], M[6]), into = (p: THREE.Vector3, o: THREE.Vector3) => { const x = p.x - M[12], y = p.y - M[13], z = p.z - M[14]; return o.set((x * M[0] + y * M[1] + z * M[2]) / w, (x * M[4] + y * M[5] + z * M[6]) / h, (x * M[8] + y * M[9] + z * M[10]) / w); };   // (its axes, in metres)
  into(eye, _e); if (Math.hypot(_e.x, _e.z) > w + 6 || _e.y > h * 1.1 + 1) return false; const q = pts.length ? into(pts[0], _a).sub(_e).normalize() : null;
  for (const L of [shape.wood, shape.leaf]) for (let i = 0; i < L.length; i += 3) { const x = L[i] * w - _e.x, y = L[i + 1] * h - _e.y, z = L[i + 2] * w - _e.z; if (x * x + y * y + z * z < arm * arm && (!q || x * q.x + y * q.y + z * q.z > 0)) return true; }
  for (const p of pts.slice(0, 2)) {
    into(p, _d).sub(_e); const l = _d.length(); if (l < 0.6) continue; _d.divideScalar(l);
    for (let L = shape.wood, i = 0; i < L.length; i += 3) { const x = L[i] * w - _e.x, y = L[i + 1] * h - _e.y, z = L[i + 2] * w - _e.z, t = x * _d.x + y * _d.y + z * _d.z; if (t > 0 && t < l - 0.4 && x * x + y * y + z * z - t * t < 0.02) return true; }
  }
  return false;
}

/** The plants of a sea that may be seen through, and how much each is now.
 *  hold (?film=1): from cut to cut as they are. Which are left out is settled at the cut, once; none goes or comes back in the
 *  picture, whoever sways. (Those laid out anew in the first two frames, after a cut to another part of the island, are settled with them.) */
export function makeGhosts(hold = FILM) {
  let fixed: GhostPlant[] = [];   // (the beach's, placed once)
  const moving = new Map<string, GhostPlant[]>();   // (those refilled as the camera goes: the forest's; Dot's world's beach trees)
  const live = new Set<GhostPlant>();   // (those not at rest at 0)
  let fresh = 0; let since = EVERY, held: (() => THREE.Vector3[]) | null | undefined;   // (held: LAB, the points as set by hand)
  const write = (p: GhostPlant) => { if (paintStand(p.mesh, p.i, p.g)) return; const c = p.mesh.instanceColor; if (c && p.i < c.count) { (c.array as Float32Array)[p.i * 3] = p.g; c.needsUpdate = true; } };
  return {
    /** The beach's plants (once, as built). */
    setFixed(list: GhostPlant[]) { fixed = list; },
    /** Drawn trees refilled as the camera goes (each time: the forest's, or `name`'s): those faint before keep how faint they were. */
    setMoving(list: GhostPlant[], name = 'forest') {
      const old = moving.get(name) ?? [];
      const was = new Map<string, GhostPlant>(); for (const p of old) if (p.g > 0 || p.t > 0) was.set(p.key, p);
      for (const p of old) live.delete(p);
      moving.set(name, list);
      for (const p of list) { const o = was.get(p.key); if (o) { p.g = o.g; p.t = o.t; live.add(p); } write(p); }
    },
    /** Each frame: which plants are in the way of the eye to the points (head, middle, feet of the one watched — asked
     *  for only when it is worked out again; none: all come back), and each eased toward it. */
    update(eye: THREE.Vector3, ask: (() => THREE.Vector3[]) | null, dt: number, now = false) {
      if (held !== undefined) ask = held;
      since += dt;
      if (hold && held === undefined && !now) { if (fresh <= 0) return; fresh--; now = true; since = EVERY; }
      if (since >= EVERY || (!ask && live.size && since > 0)) {
        since = 0;
        const pts = ask ? ask() : null;
        const reach = pts ? Math.max(...pts.map((q) => Math.hypot(q.x - eye.x, q.z - eye.z))) + 6 : 0;
        for (const list of [fixed, ...moving.values()]) for (const p of list) {
          const near = pts && Math.abs(p.x - eye.x) < reach && Math.abs(p.z - eye.z) < reach;
          const t = near && (inTheWay(p, eye, pts!) || p.reaches?.(eye, pts!, p.t === 1)) ? 1 : 0;
          // (look 2: one that has stepped aside comes back only once it has been out of the way for a while. Somebody swaying at its work had a bush by it come and go)
          if (LOOK2 && ask && !now && p.t === 1 && !t && near) { p.off = (p.off ?? 0) + EVERY; if (p.off < BACK_S) continue; } else p.off = 0;
          if (t !== p.t) { p.t = t; live.add(p); }
        }
      }
      for (const p of live) {
        if (hold && now) p.g = p.t; else p.g = p.t > p.g ? Math.min(p.t, p.g + dt / IN_S) : Math.max(p.t, p.g - dt / OUT_S);
        write(p);
        if (p.g === p.t && p.t === 0) live.delete(p);
      }
    },
    /** A cut (the drone fleet, ADR 0010): a new shot is not faded into — which plants are in the way is worked out again
     *  at once from where the camera now is, and each is at once as it should be (those in the old shot's way solid again). */
    cut(eye: THREE.Vector3, ask: (() => THREE.Vector3[]) | null) {
      fresh = 2; since = EVERY; this.update(eye, ask, 0, true);
      for (const p of live) { p.g = p.t; write(p); if (p.t === 0) live.delete(p); }
    },
    /** Those seen through now, or on their way, the most first. */
    thin(): GhostPlant[] { return live.size > 1 ? [...live].sort((a, b) => b.g - a.g || a.r - b.r) : [...live]; },
    /** All of them as they are kept here, list by list (a new list whenever one is filled again): for who looks for a way past them (live/cam2.ts). */
    all: (): readonly (readonly GhostPlant[])[] => [fixed, ...moving.values()],
    /** LAB: hold the points by hand (null: none; undefined: back to the camera's). */
    lab(pts: THREE.Vector3[] | null | undefined) { held = pts === undefined ? undefined : pts && (() => pts); since = EVERY; },
    /** LAB: the growing beach plant nearest (x, z), as it is held here. */
    nearest(x: number, z: number) { let b: GhostPlant | null = null, bd = Infinity; for (const p of fixed) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = p; } } return b && { x: b.x, z: b.z, y0: b.y0, y1: b.y1, r: b.r }; },
    /** How many plants are seen through (LAB). */
    get faint() { let n = 0; for (const p of live) if (p.g > 0.5) n++; return n; },
  };
}
export type Ghosts = ReturnType<typeof makeGhosts>;
