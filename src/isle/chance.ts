// Chance by key: a hash, not a stream. The same question has the same answer, whoever asks and however often. The isle uses it only for what a
// thing IS, when it is laid; whoever acts has keys of his own.

/** 0 <= chance < 1, for the n-th time something is asked of `id` for `purpose`. */
export function chance(seed: number, id: string, purpose: string, n = 0): number {
  let h = (0x811c9dc5 ^ seed) | 0;
  const s = `${id}\n${purpose}\n${n}`; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** Between a and b. */
export const between = (a: number, b: number, c: number) => a + (b - a) * c;
