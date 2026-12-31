// Look 2: how much of a face the blades hanging from the screw pines cover, for the stream's camera (live/cam2.ts). Their
// made models' long leaves reach well past the upright cylinder by which a plant is left out of the picture (ghost.ts), so a
// lens could stand clear by that reckoning with a blade across a resident's eyes. Read from the model's own points, once.
type P3 = { x: number; y: number; z: number };
export interface Hung { m: ArrayLike<number>; x: number; y: number; z: number }
const C = 0.02, FACE = 0.24;   // (a cell of the model, in its own size; the disc about the middle of the face, m)
/** The cells of a model that hold a leaf. pts: x, y, z of points of its leaves about C apart (models2.ts points). */
export function leafCells(pts: ArrayLike<number>) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let i = 0; i < pts.length; i += 3) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); z0 = Math.min(z0, pts[i + 2]); z1 = Math.max(z1, pts[i + 2]); }
  const X = Math.ceil((x1 - x0) / C) + 1, Y = Math.ceil((y1 - y0) / C) + 1, Z = Math.ceil((z1 - z0) / C) + 1, on = new Uint8Array(pts.length ? X * Y * Z : 0);
  for (let i = 0; i < pts.length; i += 3) on[(Math.floor((pts[i] - x0) / C) * Y + Math.floor((pts[i + 1] - y0) / C)) * Z + Math.floor((pts[i + 2] - z0) / C)] = 1;
  return { wide: pts.length ? Math.max(-x0, x1, -z0, z1) : 0, at(x: number, y: number, z: number) { const i = Math.floor((x - x0) / C), j = Math.floor((y - y0) / C), k = Math.floor((z - z0) / C); return i >= 0 && j >= 0 && k >= 0 && i < X && j < Y && k < Z && on[(i * Y + j) * Z + k] === 1; } };
}
/** How much (0..1) of a face at q the leaves of the plants cover, seen from p: nineteen lines to a disc about it. */
export function leafVeil(cells: ReturnType<typeof leafCells>, plants: readonly Hung[], p: P3, q: P3): number {
  const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, L = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz); if (L < 0.5 || h < 0.1 || !cells.wide) return 0;
  const by: Hung[] = []; for (const t of plants) { const k = Math.max(0, Math.min(1, ((t.x - p.x) * dx + (t.z - p.z) * dz) / (h * h))), r = cells.wide * Math.hypot(t.m[0], t.m[1], t.m[2]) + FACE; if ((p.x + dx * k - t.x) ** 2 + (p.z + dz * k - t.z) ** 2 < r * r) by.push(t); }
  if (!by.length) return 0; const sx = dz / h, sz = -dx / h; let hit = 0, all = 0;
  for (const [ring, n] of [[0, 1], [0.5, 6], [1, 12]]) for (let i = 0; i < n; i++) {
    all++; const a = i / n * Math.PI * 2, u = Math.cos(a) * ring * FACE, v = Math.sin(a) * ring * FACE, ex = dx + sx * u, ey = dy + v, ez = dz + sz * u;
    if (by.some((t) => {
      const m = t.m, W = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], H = m[4] * m[4] + m[5] * m[5] + m[6] * m[6], ax = p.x - m[12], ay = p.y - m[13], az = p.z - m[14], step = C * Math.sqrt(Math.min(W, H)) / L;
      const o = [(ax * m[0] + ay * m[1] + az * m[2]) / W, (ax * m[4] + ay * m[5] + az * m[6]) / H, (ax * m[8] + ay * m[9] + az * m[10]) / W], d = [(ex * m[0] + ey * m[1] + ez * m[2]) / W, (ex * m[4] + ey * m[5] + ez * m[6]) / H, (ex * m[8] + ey * m[9] + ez * m[10]) / W];
      for (let k = 0; k < 1 - 0.2 / L; k += step) if (cells.at(o[0] + d[0] * k, o[1] + d[1] * k, o[2] + d[2] * k)) return true; return false;
    })) hit++;
  }
  return hit / all;
}
