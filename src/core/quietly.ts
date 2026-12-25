import { mulberry32 } from './math';

/** Chance of its own for what only the picture needs: f run with Math.random drawing from elsewhere, and put back after,
 *  whatever f does. (three.js draws an id from Math.random for each thing it makes, and the residents draw theirs from the
 *  same: a target made anew when the window changed size gave them other days. f must be synchronous.) */
const own = mulberry32(0x71756965);
export function quietly<T>(f: () => T): T {
  const keep = Math.random; Math.random = own;
  try { return f(); } finally { Math.random = keep; }
}
