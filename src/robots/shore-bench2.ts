// Look 2: what Dot's bench by the raft has that no file of the bank gives: a log split in two for its top, with the edges it
// grew with, and four metres of rope wound over the top at each pair of legs. Made of the bank's own board and of the roof
// beam's lashing, bent to this shape. Drawing only: nothing here is read by the island, nothing draws its chance.
import * as THREE from 'three';
import { derive, type Model, type Piece, type State } from '../render/models2';

const LEVELS = ['near', 'mid', 'far', 'shadow'] as const;
/** Every shape of a state made anew (none of a level: what `of` gives for it). */
const each = (st: State, f: (g: THREE.BufferGeometry, l: string) => THREE.BufferGeometry | null): State => {
  const out = {} as State; for (const l of LEVELS) out[l] = st[l].map((p): Piece | null => { const geo = f(p.geo, l); return geo && { ...p, geo }; }).filter((p): p is Piece => !!p); return out;
};
const tidy = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
/** A board with the log's own edge: in and out along its length, bulging a little under, darker where the bark was. */
function riven(g0: THREE.BufferGeometry) {
  const g = g0.clone(), p = g.getAttribute('position'), c = g.getAttribute('color');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.min(1, Math.abs(z) / 0.07), s = z < 0 ? 0 : 2.1;
    const run = 0.007 * Math.sin(x * 9 + s) + 0.005 * Math.sin(x * 23 + s * 2) - 0.007 * Math.max(0, Math.abs(x) - 0.3) / 0.15;
    p.setZ(i, z + Math.sign(z) * e * e * (run + (y < 0 ? -0.012 : 0))); p.setY(i, y + (y > 0 ? 0.0025 : 0.005) * Math.sin(x * 14 + z * 40));
    if (c) { const k = (y < 0 ? 0.8 : 0.93) - 0.22 * Math.max(0, e - 0.75) * 4 * (y < 0.02 ? 1 : 0.6) + 0.05 * Math.sin(x * 31 + z * 90); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * 0.98, c.getZ(i) * k * 0.93); }
  }
  p.needsUpdate = true; if (c) c.needsUpdate = true; return tidy(g);
}
/** One of the beam's two lashings, wound about a flat top instead of a round pole: half `W` wide, half `T` thick, along x. */
function wound(g0: THREE.BufferGeometry, W: number, T: number, R: number): THREE.BufferGeometry | null {
  const p0 = g0.getAttribute('position'), ix = g0.index; if (!ix) return null; const keep: number[] = [];
  for (let t = 0; t < ix.count; t += 3) if ([0, 1, 2].every((k) => p0.getY(ix.getX(t + k)) > 0.5)) keep.push(ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)); if (!keep.length) return null;
  const g = g0.clone(), p = g.getAttribute('position'); g.setIndex(keep); let y0 = 0; for (const i of keep) y0 += p0.getY(i) / keep.length;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p0.getX(i), p0.getZ(i)), r = Math.hypot(p0.getX(i), p0.getZ(i)) - R, s = Math.sin(a), c = Math.cos(a), k = (Math.abs(s / T) ** 5 + Math.abs(c / W) ** 5) ** -0.2, d = Math.max(0.002, Math.min(0.03, r));   // (a box with worn corners)
    const nx = Math.sign(s) * Math.abs(s * k / T) ** 4 / T, nz = Math.sign(c) * Math.abs(c * k / W) ** 4 / W, l = Math.hypot(nx, nz) || 1;
    p.setXYZ(i, (p0.getY(i) - y0) * 0.9, s * k + nx / l * d, c * k + nz / l * d);
  }
  p.needsUpdate = true; g.computeVertexNormals(); return tidy(g);
}
let asked = false;
export function shoreModels() {
  if (asked) return; asked = true;
  derive('shore-ita', 'ita', (m: Model): Model => ({ ...m, id: 'shore-ita', states: { board: each(m.states.board, riven) } }));
  derive('shore-nawa', 'koya-keta', (m: Model): Model => {
    const st = m.states.long; let R = 1e9;   // (how far from the pole's middle the rope lies)
    const pieces = (l: 'near' | 'mid') => st[l].filter((p) => /rope/i.test(p.stuff.name));
    for (const p of pieces('near')) { const q = p.geo.getAttribute('position'); for (let i = 0; i < q.count; i++) if (q.getY(i) > 0.5) R = Math.min(R, Math.hypot(q.getX(i), q.getZ(i))); }
    const of = (l: 'near' | 'mid') => pieces(l).map((p): Piece | null => { const geo = wound(p.geo, 0.094, 0.034, R); return geo && { ...p, geo }; }).filter((p): p is Piece => !!p), mid = of('mid');
    return { ...m, id: 'shore-nawa', states: { tie: { near: of('near'), mid, far: mid, shadow: [] } } };
  });
}
