// The isle as one text, written between two steps, and read back. What the actors remember is theirs to keep beside it.
import type { Isle, LogRow, Piece } from './types';
import { openBook } from './book';
import { copy } from './turns';
import { ROWS } from './limits';

export const fresh = (seed: number, opening: readonly Piece[]): Isle => ({ v: 1, seed, tick: 0, next: 1, pieces: Object.fromEntries(opening.map((x) => [x.id, copy(x)])), joints: {}, holes: {}, bodies: {}, deeds: {}, due: [], taken: {}, book: openBook(opening) });
export const write = (isle: Isle) => JSON.stringify(isle);
/** A text that is no isle, or one of a later make, is refused: whoever opens it keeps the text and says so. */
export function read(text: string): Isle {
  const v = JSON.parse(text) as Isle; if (!v || typeof v !== 'object' || (v.v as number) !== 1) throw new Error(`an isle of make ${(v as any)?.v}, not 1`);
  for (const k of ['pieces', 'joints', 'holes', 'bodies', 'deeds', 'taken', 'book'] as const) if (!v[k] || typeof v[k] !== 'object') throw new Error(`an isle without ${k}`);
  if (!Array.isArray(v.due)) throw new Error('an isle without due'); return v;
}
/** What was asked and driven, the last rows of it. */
export class Log { rows: LogRow[] = []; add(row: LogRow) { this.rows.push(row); if (this.rows.length > ROWS * 1.1) this.rows.splice(0, this.rows.length - ROWS); } }
