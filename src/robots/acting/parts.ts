// What the jobs-and-talk part plugs into every actor: hands, props, gaze, talk, reactions, slow state, deeds. A stand-in
// until hands.ts, gaze.ts, talk.ts, react.ts, state.ts, deeds.ts and props.ts are there. This file belongs to that part.
import type { MakeParts } from './types';
import { plainParts } from './plain';

export const makeParts: MakeParts = plainParts;
