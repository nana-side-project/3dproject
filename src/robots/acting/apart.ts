// Nobody is drawn inside another. The island's life lets the four pass through one another, and lets two stand on one spot
// to work: that stays as it is (nothing here is told to it). Beside the place the stance has found, each drawn body steps
// out of the way of the others: the one that walks goes round the one that works, two that meet each keep to their right,
// and afterwards each comes back to its own place. The offset goes into the stance, so the feet take real steps for it.
export interface Body {
  id: string; bx: number; y: number; bz: number; head: number;   // where it would be drawn, and the way it faces
  vx: number; vz: number;                                         // how fast the island moves it
  half: number; r: number;                                        // half its length along its heading, and its half width
  ease: number;                                                   // how readily it gives way: at work hardly, walking at once
  jump: boolean; close: boolean;                                  // (close: it hands something over)
  px: number; pz: number; wx: number; wz: number;                 // the offset, and how fast that changes
  tx: number; tz: number;
}
export const body = (id: string): Body => ({ id, bx: 0, y: 0, bz: 0, head: 0, vx: 0, vz: 0, half: 0, r: 0.25, ease: 1, jump: true, close: false, px: 0, pz: 0, wx: 0, wz: 0, tx: 0, tz: 0 });
export const CAP = 0.9, FASTEST = 0.9, BACK = 0.35, MARGIN = 0.04;
const lim = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
/** The nearest points of the two bodies' middle lines, seen from above: their distance, and the way from b to a. */
const N = { d: 0, x: 0, z: 0 };
function between(a: Body, b: Body, ax: number, az: number, bx: number, bz: number) {
  const ux = Math.sin(a.head) * a.half, uz = Math.cos(a.head) * a.half, vx = Math.sin(b.head) * b.half, vz = Math.cos(b.head) * b.half; let s = 0, t = 0; const uu = ux * ux + uz * uz, vv = vx * vx + vz * vz, uv = ux * vx + uz * vz, wx = ax - bx, wz = az - bz;
  // (lines crossing are found by a few steps from one to the other: as near as this needs)
  for (let k = 0; k < 6; k++) { s = uu > 1e-6 ? lim((t * uv - (wx * ux + wz * uz)) / uu, -1, 1) : 0; t = vv > 1e-6 ? lim((s * uv + (wx * vx + wz * vz)) / vv, -1, 1) : 0; }
  let x = wx + ux * s - vx * t, z = wz + uz * s - vz * t; N.d = Math.hypot(x, z);
  if (N.d < 0.05) { const m = Math.hypot(wx, wz); if (m > 0.02) { x = wx / m; z = wz / m; } else { const k = a.id < b.id ? 1 : -1, h = a.id < b.id ? a.head : b.head; x = Math.cos(h) * k; z = -Math.sin(h) * k; } const q = Math.hypot(x, z); N.x = x / q; N.z = z / q; } else { N.x = x / N.d; N.z = z / N.d; }
}
/** How far two bodies are apart as drawn; below 0 they are in each other. */
export function gap(a: Body, b: Body) { between(a, b, a.bx + a.px, a.bz + a.pz, b.bx + b.px, b.bz + b.pz); return N.d - a.r - b.r; }

/** One step for all of them. `clear` says whether a body of that name may stand at x, z. */
export function apart(all: readonly Body[], dt: number, clear: (id: string, x: number, z: number) => boolean) {
  const at = (o: Body, x: number, z: number) => clear(o.id, o.bx + x, o.bz + z) || Math.hypot(x, z) < 0.25 && !clear(o.id, o.bx + o.px, o.bz + o.pz);
  const jumps = all.some((o) => o.jump); for (const o of all) { const p = Math.hypot(o.px, o.pz), k = o.jump ? 0 : Math.max(0, 1 - 0.12 / Math.max(p, 1e-6)); if (o.jump) o.px = o.pz = o.wx = o.wz = 0; o.tx = o.px * k; o.tz = o.pz * k; }
  for (let n = 0; n < (jumps ? 24 : 8); n++) { let any = false; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j]; if (Math.abs(a.y - b.y) > 0.6) continue;
    between(a, b, a.bx + a.tx, a.bz + a.tz, b.bx + b.tx, b.bz + b.tz);
    const near = Math.max(0, -((a.vx - b.vx) * N.x + (a.vz - b.vz) * N.z)), pen = (a.r + b.r) * (a.close || b.close ? 0.8 : 1) + MARGIN + 0.8 * near - N.d; if (pen <= 0.001) continue; any = true;
    const nx = N.x, nz = N.z, w = a.ease + b.ease;
    for (const [o, q, s] of [[a, a.ease / w, 1], [b, b.ease / w, -1]] as const) {
      let x = nx * s, z = nz * s; const v = Math.hypot(o.vx, o.vz);
      // (walking straight at it: not held back, but round it, by its own right hand)
      if (v > 0.05) { const on = -(x * o.vx + z * o.vz) / v; if (on > 0.5) { const rx = -o.vz / v, rz = o.vx / v, m = (on - 0.5) * 2.4, l0 = 1 / Math.hypot(x + rx * m, z + rz * m); x = (x + rx * m) * l0; z = (z + rz * m) * l0; } }
      let gx = o.tx + x * pen * q, gz = o.tz + z * pen * q; const m = Math.hypot(gx, gz); if (m > CAP) { gx *= CAP / m; gz *= CAP / m; }
      if (at(o, gx, gz)) { o.tx = gx; o.tz = gz; } else if (at(o, gx, o.tz)) o.tx = gx; else if (at(o, o.tx, gz)) o.tz = gz;
    }
  } if (!any) break; }
  for (const o of all) {
    if (o.jump) { o.px = o.tx; o.pz = o.tz; o.wx = o.wz = 0; continue; }
    let x = (o.tx - o.px) / 0.16, z = (o.tz - o.pz) / 0.16; const v = Math.hypot(x, z), home = Math.hypot(o.tx, o.tz) < Math.hypot(o.px, o.pz), top = home ? BACK : FASTEST; if (v > top) { x *= top / v; z *= top / v; }
    const k = 1 - Math.exp(-dt / 0.1); o.wx += (x - o.wx) * k; o.wz += (z - o.wz) * k; const gx = o.px + o.wx * dt, gz = o.pz + o.wz * dt;
    if (Math.hypot(gx, gz) < 0.004 && v < 0.02) { o.px = o.pz = o.wx = o.wz = 0; } else if (at(o, gx, gz)) { o.px = gx; o.pz = gz; } else { o.wx = o.wz = 0; o.px *= Math.exp(-dt * 1.5); o.pz *= Math.exp(-dt * 1.5); }
  }
}
