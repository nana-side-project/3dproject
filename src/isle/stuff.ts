// What things are made of, one row a stuff; and what follows from a piece's numbers alone: its weight, its thickness, what a cut leaves.
import type { Piece } from './types';

export interface Stuff { kgM3: number; soaks: number }   // soaks: the most water it takes, as a share of its dry weight (wood: left out of the trial)
export const STUFF: Readonly<Record<string, Stuff>> = {
  'branch-wood': { kgM3: 600, soaks: 0 }, 'drift-wood': { kgM3: 600, soaks: 0 }, 'pandan-leaf': { kgM3: 83, soaks: 1 },
  shell: { kgM3: 2700, soaks: 0 }, stone: { kgM3: 2400, soaks: 0 }, cord: { kgM3: 400, soaks: 0 } };
export const stuffOf = (x: Piece): Stuff => STUFF[x.stuff] ?? { kgM3: 600, soaks: 0 };

export const kg = (x: Piece) => (x.mg + x.water) / 1e6;
export const floats = (x: Piece) => x.shape !== 'cord' && stuffOf(x).kgM3 < 1000;
export const isLong = (x: Piece) => x.shape === 'rod';
/** How thick it lies, m. */
export const thick = (x: Piece) => (x.shape === 'rod' || x.shape === 'cord' ? Math.max(x.d0, x.d1) : x.d1);
/** How thick a rod is at x, metres from its middle. */
export const thickAt = (p: Piece, x: number) => p.d0 + (p.d1 - p.d0) * Math.max(0, Math.min(1, x / p.len + 0.5));
/** m3 of a rod that is d0 thick at one end and d1 at the other. */
export const volume = (len: number, d0: number, d1: number) => Math.PI / 12 * len * (d0 * d0 + d0 * d1 + d1 * d1);
/** cm2 of wood to be cut through there. */
export const areaAt = (p: Piece, x: number) => Math.PI / 4 * thickAt(p, x) ** 2 * 1e4;
/** `total` whole milligrams shared out by weight: whole ones, and none lost. */
export function shares(total: number, by: readonly number[]): number[] {
  const sum = by.reduce((a, b) => a + b, 0) || 1; let left = total; return by.map((b, i) => { const v = i === by.length - 1 ? left : Math.min(left, Math.round(total * b / sum)); left -= v; return v; });
}
