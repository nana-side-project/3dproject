// The bodies as rows of numbers: all the isle ever knows of one. Names are here and never in src/isle. What a row's numbers mean: isle/types.ts
// BodySpec; where they come from: docs of the trial (world-build.md 4). Bold there = as in the code today: walk, swim (robots/residents.ts
// SPECS), up, out (acting/plain.ts REACH). Measured on day 0 from the models the island has (the island's own sum, residents.ts BODY): r, tall,
// step; long and low from the same models: Dot laid on his back, Lantern with its legs folded (its box alone), Rakko and Kamemaru as they are, on
// their bellies. rideAt: the marks of acting/rig.ts (at_carry, at_tray, at_chest, at_nape), in the world's metres. The rest are ours to tune.
import type { BodySpec } from '../isle/types';

export type Who = 'newcomer' | 'dot' | 'rakko' | 'kame' | 'lantern';
export const BODIES: Readonly<Record<Who, Readonly<BodySpec>>> = {
  // (a plain wooden figure: nothing to measure yet; low is a guess until it is drawn)
  newcomer: { r: 0.2, tall: 1.1, step: 0.3, long: 1.1, low: 0.25, walk: 0.8, swim: 0.5, breath: 30, up: 1.05, out: 0.45, lift: 10, drag: 30, girth: 0.28, fine: 1, dig: 1, cut: 1, ride: 'arms', rideAt: [0, 0.48, 0.24] },
  dot: { r: 0.19, tall: 1.177, step: 0.388, long: 1.177, low: 0.373, walk: 0.6, swim: 0, breath: 0, up: 0.97, out: 0.41, lift: 12, drag: 30, girth: 0.28, fine: 1, dig: 1, cut: 1.2, ride: 'arms', rideAt: [0, 0.48, 0.24] },
  // (r: half the mean of its width, 0.43, and its length with the tail, 1.40, as the island has it: wide for going between posts, short for its length)
  rakko: { r: 0.39, tall: 0.426, step: 0.107, long: 1.402, low: 0.41, walk: 0.35, swim: 0.9, breath: 90, up: 0.7, out: 0.3, lift: 5, drag: 12, girth: 0.18, fine: 1.4, dig: 0.7, cut: 0.7, ride: 'chest', rideAt: [0, 0.06, 0.18] },
  kame: { r: 0.486, tall: 0.54, step: 0.135, long: 1.219, low: 0.54, walk: 0.22, swim: 0.6, breath: 420, up: 0.6, out: 0.8, lift: 8, drag: 70, girth: 0.3, fine: 0.5, dig: 2.5, cut: 0.7, ride: 'nape', rideAt: [0, 0.298, 0.42] },
  lantern: { r: 0.374, tall: 0.834, step: 0.275, long: 0.88, low: 0.42, walk: 0.8, swim: 0, breath: 0, up: 1.09, out: 0.61, lift: 10, drag: 25, girth: 0.45, fine: 0.9, dig: 0.6, cut: 1, ride: 'tray', rideAt: [0, 0.37, 0.4] },
};
