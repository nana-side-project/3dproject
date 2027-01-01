// The camera while one is in the body: three metres behind and a metre and a half up, farther back with a long piece in the hands. It looks where the
// hand that steers looks (host.ts Sight); with none, it comes round by itself behind the way the body goes. It never goes under the ground nor behind
// a screen of leaves of one's own. Written onto the page's camera; it asks nothing and nobody is told of it.
import type { PerspectiveCamera } from 'three';
import type { Isle, Land, V3 } from '../isle/types';
import { along } from './look';

const SIDE = [0.45, 0.45, 1.05] as const;   // m: it looks past the body's right shoulder, or the body would hide the very place the hand means: with free hands, with something in them, at long work. (Not more while one aims: what is a step before the feet would have to be looked at far aslant, and what is laid there would lie aslant)
/** 0 free, 1 something in them, 2 at long work. */
export const handsOf = (isle: Isle, who: string): 0 | 1 | 2 => (/^(dig|pack|cut|point|tie|press)$/.test(isle.deeds[who]?.act.do ?? '') ? 2 : isle.bodies[who].hold || isle.bodies[who].drags ? 1 : 0);
const turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
export function makeEyeCam(land: Land) {
  let yaw = 0, pitch = -0.2, dist = 3, near = 3, x = 0, y = 0, z = 0, side: number = SIDE[0], first = true;
  return {
    get yaw() { return yaw; },
    /** p: where the body is drawn; head: its heading; long: the longest of what it holds (m). */
    put(cam: PerspectiveCamera, p: V3, tall: number, head: number, long: number, walking: number, look: { yaw: number; pitch: number } | null, isle: Isle, dt: number, hands: 0 | 1 | 2) {
      const k = (v: number) => (first ? 1 : 1 - Math.exp(-dt * v));
      if (look) { yaw = look.yaw; pitch = Math.max(-1.3, Math.min(1.2, look.pitch)); } else { yaw = first ? head : turnTo(yaw, head, k(0.9) * walking); pitch += (-0.2 - pitch) * k(2); }
      side += (SIDE[hands] - side) * k(1.6); dist += (2.95 + Math.max(0, Math.min(3, long - 1.2)) * 0.7 - dist) * k(3); x += (p[0] - x) * k(22); z += (p[2] - z) * k(22); y += (p[1] - y) * k(9);
      // (about a point over its shoulder; lower as one looks down at the sand before one's feet, higher as one looks at the top of a post)
      const h = y + Math.max(0.5, tall * (0.64 + 0.42 * Math.max(0, Math.min(1, (pitch + 0.9) / 0.8)))), cp = Math.cos(pitch), way: V3 = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp]; let free = dist;
      for (const q of Object.values(isle.pieces)) if (q.shape === 'bundle' && q.at.on === 'work' && Math.hypot(q.at.pose.p[0] - x, q.at.pose.p[2] - z) < 6) { const c = q.at.pose.p, u = along(q.at.pose.q); for (let d = 0.5; d < free; d += 0.12) { const e = [x - way[0] * d - c[0], h - way[1] * d - c[1], z - way[2] * d - c[2]]; const a = Math.abs(e[0] * u[0] + e[1] * u[1] + e[2] * u[2]); if (a < q.len / 2 && Math.hypot(e[0], e[1], e[2]) < 0.36) { free = Math.max(0.7, d - 0.25); break; } } }
      near += (free - near) * k(free < near ? 12 : 2); const sx = -Math.cos(yaw) * side, sz = Math.sin(yaw) * side; let cx = x + sx - way[0] * near, cy = h - way[1] * near, cz = z + sz - way[2] * near; cy = Math.max(cy, land.h(cx, cz) + 0.22);
      cam.position.set(cx, cy, cz); const ax = x + sx + way[0] * 2 - cx, ay = h + way[1] * 2 - cy, az = z + sz + way[2] * 2 - cz; cam.rotation.set(Math.atan2(ay, Math.hypot(ax, az)), Math.atan2(-ax, -az), 0, 'YXZ'); first = false;
    },
  };
}
