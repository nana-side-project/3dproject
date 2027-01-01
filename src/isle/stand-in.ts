// STAND-IN for the hold, so that all may begin at once; gone when the true one is there (index.ts says which is in force). A thing touches what is
// within 10 cm of it and goes up or down to it, and EVERYTHING HOLDS: so nothing that stands here proves anything.
import type { Hold, Touch } from './types';
import { add, along, at3, between, endOf, half, poseOf, wayOf } from './turns';
import { thick } from './stuff';

export const standInHold: Hold = {
  lay(x, want, near, holes, land) {
    const u = wayOf(want), A = half(x), low: 0 | 1 = u[1] > 0 ? 0 : 1, foot = endOf(x, low, want), h = A && Math.abs(u[1]) > 0.7 ? holes.find((o) => Math.hypot(o.p[0] - foot[0], o.p[2] - foot[2]) < o.r + 0.1) : undefined;
    if (h) { const at = [h.p[0], h.p[1] - h.deep, h.p[2]] as const; return { pose: poseOf(along(add(at, u, low ? -A : A), u)), touches: [{ p: at3(h.p), n: [0, 1, 0], with: h.id, kind: 'earth' }] }; }
    const t = thick(x) / 2, ends = A ? [endOf(x, 0, want), endOf(x, 1, want)] : [want.p], ground = ends.map((p) => p[1] - t * Math.sqrt(1 - u[1] * u[1] * (A ? 1 : 0)) - land.h(p[0], p[2])), air = near.map((y) => between(x, y, want).gap), g = Math.min(...ground, ...air); if (g > 0.1) return null;
    const pose = poseOf({ p: [want.p[0], want.p[1] - g, want.p[2]], q: want.q }), touches: Touch[] = []; ends.forEach((p, i) => { if (ground[i] - g < 0.02) touches.push({ p: [p[0], land.h(p[0], p[2]), p[2]], n: [0, 1, 0], with: 'ground', kind: 'rest' }); });
    for (const y of near) { const c = between(x, y, pose); if (c.gap < 0.02) { const i = [0, 1].find((e) => y.ends[e] === 'fork' && Math.hypot(...add(c.b, endOf(y, e as 0 | 1), -1)) < 0.12); touches.push({ p: c.b, n: c.n, with: y.id, kind: i === undefined ? 'rest' : 'fork' }); } }
    return touches.length ? { pose, touches } : null;
  },
  settle: (_pieces, joints) => ({ use: Object.fromEntries(joints.map((j) => [j.id, 0])), gave: [], parted: [], free: [] }),
  fall: () => ({}),
  felt: () => ({ rain: 1, wind: 1, sun: 1, dry: Array<boolean>(64).fill(false) }),
};
