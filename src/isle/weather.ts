// What the sky does to things and bodies, once a second: rain wets what drinks it, wind and sun dry it, water lifts what has come to float; and what
// reaches a body, in fifths (world-build.md 5.4): nobody gets a finer number than a wet back tells. It is asked of the hold by the body's own size
// (what lies flat about its feet keeps nothing off, and is not asked).
import type { BodyState, Felt, Piece, V3 } from './types';
import type { Core } from './core';
import { AT_WORK, DRY, SKY_FAST, STEPS } from './limits';
import { water } from './book';
import { half, wayOf } from './turns';
import { layFree } from './hands';
import { stuffOf } from './stuff';
import { swims } from './walk';

/** m2 of it that is open to the sky. */
const open = (x: Piece) => x.len * Math.max(x.d0, x.shape === 'bundle' ? 0 : x.d1);
function wetting(w: Core, x: Piece) {
  const most = Math.round(x.mg * stuffOf(x).soaks); if (!most) return; const was = Math.floor(4 * x.water / most), hours = SKY_FAST / 3600, { rainMmH, windMs } = w.sky;
  if (x.at.on === 'afloat') water(w.isle, x, most - x.water, 'sea');
  else if (rainMmH > 0) water(w.isle, x, Math.min(most - x.water, rainMmH * hours * open(x) * 1e6), 'rain');
  else if (x.water) water(w.isle, x, -(DRY.still + DRY.wind * windMs * AT_WORK.wind) * hours * open(x) * 1e6, 'dried');
  if (Math.floor(4 * x.water / most) !== was) { w.tell('wetted', [x.id], x.at.pose.p, undefined, x.water / most); if (x.at.on === 'work') w.soaked.add(x.id); }
}
/** The body as it stands or lies, in squares one behind the other (a lying one is longer than wide). */
function felt(w: Core, b: BodyState): Felt {
  const s = b.spec, wide = 2 * s.r, n = b.lies ? Math.max(1, Math.min(3, Math.round(s.long / wide))) : 1, size: V3 = b.lies ? [wide, s.low, s.long / n] : [wide, s.tall, wide], r = { rain: 0, wind: 0, sun: 0 }, near = w.near(b.p, 6).filter((x) => x.at.pose.p[1] + half(x) * Math.abs(wayOf(x.at.pose)[1]) > b.p[1] + 0.15), sky = { ...w.sky, windMs: w.sky.windMs * AT_WORK.wind, gustMs: w.sky.gustMs * AT_WORK.gust };
  for (let k = 0; k < n; k++) { const d = (k - (n - 1) / 2) * s.long / n, f = w.hold.felt([b.p[0] + Math.sin(b.head) * d, b.p[1], b.p[2] + Math.cos(b.head) * d], size, near, w.land, sky); r.rain += f.rain / n; r.wind += f.wind / n; r.sun += f.sun / n; }
  const fifth = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 5) / 5; return { rain: fifth(r.rain), wind: fifth(r.wind), sun: fifth(r.sun) };
}
export function weather(w: Core) {
  if (w.isle.tick % STEPS) return;
  for (const x of w.pieces()) {
    wetting(w, x); if (x.at.on !== 'ground' && x.at.on !== 'afloat') continue; const up = w.afloat(x);
    if (up || x.at.on === 'afloat') { const pose = x.at.pose, h = w.land.h(pose.p[0], pose.p[2]); layFree(w, x, up ? pose : { p: [pose.p[0], h + (half(x) ? Math.max(x.d0, x.d1) : x.d1) / 2, pose.p[2]], q: pose.q }); }
  }
  for (const id in w.isle.bodies) { const b = w.isle.bodies[id]; b.felt = felt(w, b); if (swims(w, b) || w.land.water(b.p[0], b.p[2]) > 0.1 || (w.sky.rainMmH > 0 && b.felt.rain > 0)) b.wet = true; else if (w.isle.tick % (60 * STEPS) === 0) b.wet = false; }
}
