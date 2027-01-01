// The scripted player (redesign/world/trial.md 9): a frame of two forked posts and a pole, by asking alone and by what it sees alone. It is
// told nothing of the isle but its own row of numbers. With holes, pack or posts changed it does the same badly, to see that it then comes down.
import type { Actor, Door, SeenPiece, V3 } from '../isle/types';
import { bring, cutTo, nearest, pole, post, stands } from './build';
import { forkEnd, gapXZ, isFork, nearOf, pieceOf, reachAnd, wait, walk, type Steps } from './hand';

export interface ScriptWay { posts?: 1 | 2; holes?: boolean; pack?: boolean; /** how high the posts must reach, m */ top?: number }
const DEEP = 0.35;

function* go(door: Door, o: ScriptWay, say: (s: string) => void): Steps<string> {
  const s = door.view().me.spec, c = door.view().me.p, top = o.top ?? 0.7, high = Math.max(top + 0.03, s.up * 0.95), straight = (x: SeenPiece) => x.shape === 'rod' && !isFork(x) && Math.max(x.d0, x.d1) <= 0.07 && Math.min(x.d0, x.d1) >= 0.03;
  say('the edge'); const e = nearest(door.view(), (x) => !!x.edge)[0]; if (!e) return 'nothing with an edge to be seen'; let no = yield* bring(door, e.id, c); if (no) return `the edge: ${no}`;
  const forks: string[] = [], tried: string[] = [];
  const fits = (x: SeenPiece) => isFork(x) && x.shape === 'rod' && Math.max(x.d0, x.d1) >= 0.035 && x.len - DEEP >= top + 0.02;
  while (forks.length < (o.posts ?? 2)) {
    say(`fork ${forks.length + 1}`); const v = door.view(), all = nearest(v, fits, [...forks, ...tried]), x = all.find((q) => q.len - DEEP < high) ?? all[0]; if (!x) return `no fork for a post of ${top.toFixed(2)} m`;
    no = yield* bring(door, x.id, c, 0.5); if (no) { tried.push(x.id); continue; }
    if (x.len - DEEP >= high) { const out = { id: '' }; no = yield* cutTo(door, x.id, DEEP + (top + 0.02 + high) / 2, forkEnd(x), out); if (no) { tried.push(x.id); say(`cutting a fork: ${no}`); continue; } forks.push(out.id); } else forks.push(x.id);
  }
  say('the pole'); let beam = '';
  while (!beam) {
    const v = door.view(), all = nearest(v, (x) => straight(x) && x.len >= 1.6, tried), x = all.find((q) => q.len <= 1.9) ?? all[0]; if (!x) return 'no straight pole of 1.6 m';
    no = yield* bring(door, x.id, c, 0.5); if (no) { tried.push(x.id); continue; } beam = x.id; if (x.len > 1.9) { const out = { id: '' }; no = yield* cutTo(door, x.id, 1.7, x.d0 > x.d1 ? 0 : 1, out); if (no) { tried.push(x.id); beam = ''; say(`cutting the pole: ${no}`); continue; } beam = out.id; }
  }
  const len = pieceOf(door.view(), beam)!.len, wide = Math.min(1.4, len - 0.25);
  // where: near the middle, turned and moved until nothing lies where the holes will be
  let A: V3 | null = null, B: V3 = c, side: V3 = c;
  { const v = door.view(), clear = (p: V3) => v.ground(p[0], p[2]).soft > 0.5 && v.ground(p[0], p[2]).water <= 0 && v.pieces.every((x) => gapXZ(nearOf(x, p), p) > 0.3);
    for (const off of [1, 1.5, 2, 2.6]) for (let k = 0; k < 16 && !A; k++) { const t = k * Math.PI / 8, m: V3 = [c[0] + Math.sin(t) * off, 0, c[2] + Math.cos(t) * off], u = [Math.cos(t) * wide / 2, -Math.sin(t) * wide / 2], a: V3 = [m[0] - u[0], 0, m[2] - u[1]], b: V3 = [m[0] + u[0], 0, m[2] + u[1]]; if (clear(a) && clear(b) && clear(m)) { A = a; B = b; side = [m[0] - Math.sin(t), 0, m[2] - Math.cos(t)]; } } }
  if (!A) return 'no free place for two holes';
  const P = [A, B].slice(0, forks.length).map((at, i) => ({ id: forks[i], at, top: at, up: forkEnd(pieceOf(door.view(), forks[i])!) }));
  for (const [i, p] of P.entries()) {
    say(`post ${i + 1}`); no = yield* post(door, p.id, p.at, { deep: DEEP, up: p.up, along: [(B[0] - A[0]) / wide, 0, (B[2] - A[2]) / wide], hole: o.holes, pack: o.pack }, p); if (no) return `post ${i + 1}: ${no}`; yield* wait(door, 2);
    if (!stands(door.view(), p.id, p.up, p.top)) return `post ${i + 1} came down`;
  }
  say('the pole up'); no = yield* pole(door, beam, P[0], P[1] ?? null, B, side); if (no) return no;
  say('away from it'); const far: V3 = [side[0] + (side[0] - (A[0] + B[0]) / 2) * 2.2, 0, side[2] + (side[2] - (A[2] + B[2]) / 2) * 2.2]; yield* walk(door, far, 0.3); yield* wait(door, 60);
  const q = pieceOf(door.view(), beam); if (!q || q.at.on === 'ground') return 'the pole came down';
  say('a push'); yield* reachAnd(door, { do: 'push', id: beam, way: [side[0] > A[0] ? -1 : 1, 0, 0] }, () => { const w = door.view(), x = pieceOf(w, beam); return x ? nearOf(x, w.me.p) : null; }); yield* wait(door, 10);
  return 'a frame, as far as one can see';
}
/** The scripted player. done: it has nothing more to do; says: how far it is, or how it ended. */
export function script(o: ScriptWay = {}): Actor & { readonly done: boolean; readonly says: string } {
  const me = { done: false, says: '', step(door: Door) { run ??= go(door, o, (s) => { me.says = s; }); if (me.done) return door.drive({ go: door.view().me.head, pace: 0, keep: false }); const r = run.next(); if (r.done) { me.done = true; me.says = r.value; door.drive({ go: door.view().me.head, pace: 0, keep: false }); } } };
  let run: Steps<string> | null = null; return me;
}
