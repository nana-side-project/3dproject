// "A frame of posts and a beam stands", as it is meant in trial.md 9: measured here from the pieces and joints, never asked of the world.
import type { Hold, Isle, Land, Piece } from '../src/isle/types';
import { endOf, sky } from './isle-kit';

const DEG = 180 / Math.PI;
/** '' when a frame stands; else what is wrong with the nearest thing to one. top: how high the posts reach, m. */
export function frameStands(isle: Readonly<Isle>, land: Land, hold: Hold, top = 0.7): string {
  const J = Object.values(isle.joints), rods = Object.values(isle.pieces).filter((p) => p.shape === 'rod'), lean = (p: Piece) => { const a = endOf(p, 0), b = endOf(p, 1); return Math.asin(Math.min(1, Math.abs(b[1] - a[1]) / p.len)) * DEG; };
  if (J.some((j) => j.kind === 'hand')) return 'a hand is still on it';
  const posts = rods.filter((p) => J.some((j) => j.a === p.id && j.kind === 'earth' && isle.holes[j.b] && j.tight === 1)); if (posts.length < 2) return `${posts.length} posts in trodden earth`;
  const good = posts.filter((p) => { const a = endOf(p, 0), b = endOf(p, 1), t = a[1] > b[1] ? a : b; return lean(p) >= 70 && t[1] - land.h(t[0], t[2]) >= top; }); if (good.length < 2) return `${good.length} posts within 20 degrees of upright and ${top} m high`;
  const near = rods.filter((p) => !good.includes(p) && p.len >= 1.2 && lean(p) <= 15); if (!near.length) return 'no level pole of 1.2 m';
  const beam = near.find((p) => { const on = new Set(J.filter((j) => j.a === p.id || j.b === p.id).map((j) => (j.a === p.id ? j.b : j.a))); return on.size === 2 && [...on].every((id) => good.some((g) => g.id === id)); }); if (!beam) return 'no level pole held by two posts and by nothing else';
  const own = new Set([beam.id, ...J.filter((j) => j.a === beam.id || j.b === beam.id).flatMap((j) => [j.a, j.b])]);
  for (let k = 0; k < 8; k++) { const gone = hold.settle(Object.values(isle.pieces).filter((p) => p.at.on !== 'held'), J, sky(8, k * Math.PI / 4)).free.filter((id) => own.has(id)); if (gone.length) return `in 8 m/s from ${k * 45} degrees ${gone.join(', ')} would fall`; }
  return '';
}
/** What of the three rods cannot be traced to something laid: '' when all can. */
export const traced = (isle: Readonly<Isle>, laid: readonly Piece[]) => { const first = new Set([...laid.map((p) => p.id), ...laid.map((p) => p.from)]); return Object.values(isle.pieces).filter((p) => !first.has(p.id) && !first.has(p.from)).map((p) => `${p.id} from ${p.from}`).join(', '); };
