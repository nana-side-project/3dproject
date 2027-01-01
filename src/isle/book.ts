// The book: what the isle opened with, what came and what went. In the pieces there is always open + in - out, per stuff, in whole milligrams;
// whoever changes a piece's mg or water does it by these, or moves it from one piece to another.
import type { Book, Flow, Isle, Piece } from './types';
import { STEPS } from './limits';

export function openBook(pieces: readonly Piece[]): Book {
  const open: Record<string, number> = {}; for (const x of pieces) { open[x.stuff] = (open[x.stuff] ?? 0) + x.mg; if (x.water) open.water = (open.water ?? 0) + x.water; }
  return { open, in: [], out: [] };
}
/** What came or went is written down; one row for a minute of the same, so that an hour of rain is sixty rows and not thousands. */
function write(list: Flow[], row: Flow) {
  for (let i = list.length - 1; i >= 0 && i > list.length - 8; i--) { const f = list[i]; if (f.stuff === row.stuff && f.why === row.why && row.tick - f.tick < 60 * STEPS) { f.mg += row.mg; return; } }
  list.push(row);
}
/** Water into a piece (mg > 0) by rain or sea, or out of it into the air. */
export function water(isle: Isle, x: Piece, mg: number, why: 'rain' | 'sea' | 'dried') {
  const v = Math.max(-x.water, Math.round(mg)); if (!v) return;
  x.water += v; write(v > 0 ? isle.book.in : isle.book.out, { tick: isle.tick, stuff: 'water', mg: Math.abs(v), why });
}
