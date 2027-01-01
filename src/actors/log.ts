// A life lived again from its log: an actor like any other, that asks and drives what somebody asked and drove, step for step. Given the same row of
// numbers it does not matter whose log it is: a person's, a habit's, a script's (the proof of that: scripts/isle-play-check.ts).
import type { Act, Actor, Drive, LogRow, Sky } from '../isle/types';

/** who: whose rows. from: the step at which the world it is given was opened; what was driven then goes on. */
export function played(log: readonly LogRow[], who: string, from = 0): Actor & { readonly done: boolean } {
  const rows = log.filter((r) => r[1] === who); let i = 0, drive: Drive = { go: 0, pace: 0, keep: false };
  for (; i < rows.length && rows[i][0] < from; i++) if (!('do' in rows[i][2])) drive = rows[i][2] as Drive;
  return { get done() { return i >= rows.length; }, step(door) { const now = door.view().tick; for (; i < rows.length && rows[i][0] <= now; i++) { const w = rows[i][2]; if ('do' in w) door.ask(w as Act); else drive = w as Drive; } door.drive(drive); } };
}
/** The sky as it was at each step of a log. */
export function skyOf(log: readonly LogRow[], first: Sky): (tick: number) => Sky { const rows = log.filter((r) => r[1] === ''); let i = 0, s = first; return (t) => { for (; i < rows.length && rows[i][0] <= t; i++) s = rows[i][2] as Sky; return s; }; }
