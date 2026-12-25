// How much has gathered about the bench of what comes off the wood: it grows while he works there and is slowly blown away
// after (robots/things2-table.ts draws it, a piece at a time). The look only: the island knows nothing of it.
import { clamp } from './math';
const heap = () => ({
  /** 0 what always lies about a bench .. 1 a good day's work */ k: 0, seen: -9,
  /** Said while he is at it: t seconds into the job. */
  work(t: number, dt: number) { this.k = clamp(Math.max(this.k + dt / 40, Math.min(1, (t - 2) / 30))); this.seen = 0; },
  /** Once a frame. */
  rest(dt: number) { this.seen += dt; if (this.seen > 60) this.k = Math.max(0, this.k - dt / 900); },
});
export const litter = heap();
/** The same about his bench by the raft. */
export const shoreLitter = heap();
