// What the jobs-and-talk part plugs into every actor (DESIGN.md 1.4 layers 5 to 8, 1.6): hands, things, slow state, gaze,
// talk, reactions, small deeds, and which of them has the word. One sign at a time, in this order: held up or storm; sleep;
// speaking or listening; outcome; first sight; thinking; small deeds.
import { CH, type MakeParts, type Parts, type V3 } from './types';
import type { Body } from './rig';
import { JobHands } from './hands';
import { JobProps, agePassing } from './props';
import { State } from './state';
import { Gaze } from './gaze';
import { React } from './react';
import { Talk } from './talk';
import { Deeds } from './deeds';
import { clamp } from './math';

/** The parts with all their insides, for the film page and the tests. */
export interface JobParts extends Parts { hands: JobHands; props: JobProps; state: State; look: Gaze; react: React; talking: Talk; deeds: Deeds }
export const makeParts: MakeParts = (ch, rig, host): JobParts => {
  const props = new JobProps(rig as Body, host), hands = new JobHands(rig), state = new State(rig), gaze = new Gaze(ch, rig, host, props), react = new React(ch, gaze), talk = new Talk(ch, gaze), deeds = new Deeds(ch, host);
  hands.places = props; const work: V3 = { x: 0, y: 0, z: 0 }; let worked = false;
  return {
    hands, props, state, look: gaze, react, talking: talk, deeds,
    begin(s) {
      hands.begin(s.dt, s.jump); props.begin(s.dt); agePassing(s.id, s.dt); const tint = state.begin(s); talk.begin(s); react.begin(s, talk.busy);
      if (s.arrived && s.kind) { work.x = s.tx; work.y = host.ground(s.tx, s.tz) + 0.2; work.z = s.tz; worked = true; }
      const quiet = !s.kind || /^(wander|look|visit|study-pause|float|bask|watch|inspect|fire)$/.test(s.kind) || s.act === 'idle' || s.act === 'float' || s.act === 'bask';
      if (s.hidden) deeds.stop(s); else deeds.step(s, quiet && s.speed < 0.02 && !talk.busy && !react.now && s.thinking < 0 && !s.storm && s.act !== 'sleep', tint.slow);
      return tint;
    },
    gaze(s, c, tint) { gaze.apply(s, c, tint); },
    talk(s, c) {
      const said = talk.apply(s, c, hands); if (!said || react.now && !talk.busy) react.apply(s, c, hands); if (!talk.busy && !react.now) talk.thinking(s, c, hands, worked ? work : null);
      // what the arms fell short of last time, lent by the body (1.4: a goal out of reach moves the body first)
      const a = hands.short, z = clamp(a.z, -0.1, 0.16), y = clamp(a.y, -0.12, 0.05), x = clamp(a.x, -0.06, 0.06);
      c[CH.bodyX] += x; c[CH.bodyY] += y; if (s.id === 'dot') { c[CH.bodyZ] += z * 0.45; c[CH.bodyPitch] += z * 1.3; c[CH.chestPitch] -= Math.min(0, y) * 1.2; } else c[CH.bodyZ] += z;
    },
    rest(s, c) { ch.rest(s, c); },
    event(e) { react.event(e); },
  };
};
