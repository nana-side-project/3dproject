// What the jobs-and-talk part plugs into every actor (DESIGN.md 1.4 layers 5 to 8, 1.6): hands, things, slow state, gaze,
// talk, reactions, small deeds, and which of them has the word. One sign at a time, in this order: held up or storm; sleep;
// speaking or listening; outcome; first sight; thinking; small deeds.
import { CH, type MakeParts, type Parts, type Snap, type V3 } from './types';
import type { Body } from './rig';
import { JobHands } from './hands';
import { JobProps, agePassing, forget, leavingOf, passOn, passed } from './props';
import { State } from './state';
import { Gaze } from './gaze';
import { React } from './react';
import { Talk } from './talk';
import { Deeds, deedOf } from './deeds';
import { rakkoDeed } from './rakko';
import { deed as lanternDeed } from './lantern';
import { deed as kameDeed } from './kamemaru';
import { dotGlad, useStage } from './dot';
import { receive, thanks } from './jobs';
import { Holds } from './held';
import { clamp, sm5 } from './math';

/** The parts with all their insides, for the film page and the tests. */
export interface JobParts extends Parts { hands: JobHands; props: JobProps; state: State; look: Gaze; react: React; talking: Talk; deeds: Deeds }
export const makeParts: MakeParts = (ch, rig, host): JobParts => {
  const props = new JobProps(rig as Body, host), hands = new JobHands(rig), state = new State(rig), gaze = new Gaze(ch, rig, host, props), react = new React(ch, gaze), talk = new Talk(ch, gaze), deeds = new Deeds(ch, host);
  if (ch.id === 'dot') useStage(props);   // (Dot draws what he carries himself)
  hands.places = props; const work: V3 = { x: 0, y: 0, z: 0 }; let worked = false; const turned = { b: 0, c: 0, t: 9 };
  // which of the island's lying things a job is about: told, or the nearest to where the job is; asked once a spell
  const holds = new Holds(rig as Body); let spell = -1, no = -1;
  const about = (s: Snap) => { if (s.spell !== spell) { spell = s.spell; no = Number(s.data.item ?? -1); if (no < 0 && s.kind && !s.holding) { let d = 0.6; for (let i = 0; i < 400; i++) { const it = host.item(i); if (!it) break; const e = Math.hypot(it.x - s.tx, it.z - s.tz); if (e < d) { d = e; no = i; } } } } return no; };
  const draw = props.update.bind(props); props.update = (s?: Snap) => { if (s && !s.hidden && (s.id === 'rakko' || s.id === 'kame')) { const n = about(s), it = n >= 0 ? host.item(n) : null; holds.show(s, hands, props, it, it ? n : -1, s.kind === 'shelve' ? host.slot('shelf', Math.max(0, s.findKind))?.at ?? null : null); } draw(s);
    // (given to another: where it is now is told, so that the other's hands can come to it)
    if (s && !s.hidden && s.kind === 'give' && s.arrived && s.holding && s.data.to) { const t = props.thing(s.id); if (t) passOn(s.data.to as never, { from: s.id, kind: s.holding, shape: props.shapeOf('held') || s.holding, size: 1, p: { ...t.p }, q: { ...t.q }, left: s.leftSeen, ready: s.p > 0.25 ? 1 : 0 }); }
  };
  return {
    hands, props, state, look: gaze, react, talking: talk, deeds,
    begin(s) {
      hands.begin(s.dt, s.jump); props.begin(s.dt); agePassing(s.id, s.dt); if (s.jump) forget(s.id); const tint = state.begin(s); talk.begin(s); react.begin(s, talk.busy);
      if (s.arrived && s.kind) { work.x = s.tx; work.y = host.ground(s.tx, s.tz) + 0.2; work.z = s.tz; worked = true; }
      const quiet = !s.kind || /^(wander|look|visit|study-pause|float|bask|watch|inspect|fire)$/.test(s.kind) || s.act === 'idle' || s.act === 'float' || s.act === 'bask';
      if (s.hidden) deeds.stop(s); else deeds.step(s, quiet && s.speed < 0.02 && !talk.busy && !react.now && s.thinking < 0 && !s.storm && s.act !== 'sleep', tint.slow);
      return tint;
    },
    gaze(s, c, tint) { gaze.apply(s, c, tint); },
    talk(s, c) {
      // (a small deed is drawn by its owner's own hand)
      const d = deedOf(s.id); if (d) { if (s.id === 'rakko') rakkoDeed(d.name, d.u, s, c, hands); else if (s.id === 'lantern') lanternDeed(d.name, d.t, d.at, s, c, hands); else if (s.id === 'kame') kameDeed(d.name, d.t, d.at, s, c); }
      const b0 = c[CH.bodyYaw], c0 = c[CH.chestYaw]; if (!s.holding && passed(s.id) && (s.id === 'dot' || s.id === 'rakko')) receive({ id: s.id, timing: ch.timing, carry: () => ({ spot: { on: '', p: work, q: { x: 0, y: 0, z: 0, w: 1 } }, grips: [], hands: 2, side: 1, shape: '', size: 1 }) } as never, s, c, hands, props);
      // (turned to the one who gave: it comes back in its own time)
      if (c[CH.bodyYaw] !== b0 || c[CH.chestYaw] !== c0) { turned.b = c[CH.bodyYaw] - b0; turned.c = c[CH.chestYaw] - c0; turned.t = 0; } else if (turned.t < 1.3) { turned.t = s.jump || s.speed > 0.05 ? turned.t + s.dt * 3 : turned.t + s.dt; const k = 1 - sm5(0.45, 1.3, turned.t); c[CH.bodyYaw] += turned.b * k; c[CH.chestYaw] += turned.c * k; }
      const said = talk.apply(s, c, hands); if (!said || react.now && !talk.busy) react.apply(s, c, hands); if (!talk.busy && !react.now) talk.thinking(s, c, hands, worked ? work : null);
      // (a thing has gone from one to the other: both see it go over, then each other's face)
      if (s.id === 'dot' || s.id === 'rakko') { const g = leavingOf(s.id), mine = !g && s.holding ? props.thing(s.id) : null, k = s.speed > 0.05 ? null : thanks(s.id, g ? g.p : mine ? { ...mine.p, y: mine.p.y + (s.id === 'dot' ? 0.12 : 0) } : null); if (k) { if (k.at) gaze.look(k.at, 0.99, k.thing ? 'given' : 'giver'); c[CH.headPitch] += 0.30 * k.nod; c[CH.neckPitch] += 0.08 * k.nod; if (s.id === 'dot') { c[CH.chestPitch] += 0.10 * k.nod; dotGlad(c, k.glad); } } }
      if (s.id === 'dot') hands.letGo();
      // what the arms fell short of last time, lent by the body (1.4: a goal out of reach moves the body first)
      const a = hands.short, z = clamp(a.z, -0.1, 0.16), y = clamp(a.y, -0.12, 0.05), x = clamp(a.x, -0.06, 0.06);
      c[CH.bodyX] += x; c[CH.bodyY] += y; if (s.id === 'dot') { c[CH.bodyZ] += z * 0.45; c[CH.bodyPitch] += z * 1.3; c[CH.chestPitch] -= Math.min(0, y) * 1.2; } else c[CH.bodyZ] += z;
    },
    rest(s, c) { ch.rest(s, c); },
    event(e) { if (/^(received|handed)$/.test(e.kind) && (ch.id === 'dot' || ch.id === 'rakko')) return; react.event(e); }   // (these two show it with the thing itself: thanks, above),
  };
};
