# Notes: weight, second round

Written on `look/acting-weight`. What was decided, and what is needed from code that is not this worker's.

## Where the mass comes from

- Dot: `massOf(R)` in `dot.ts`, `RIDE[kind].heavy` by the size of the item in hand.
- Lantern: `massOf(kind, size)` in `lantern-jobs.ts`.
- Rakko: `SIZE[kind][2]` in `rakko.ts`.
- Kamemaru: `massOf(s)` in `kamemaru.ts`, from the radius of the find.

Nothing else scales the weight. The speed of the feet is the island's; only the step under the load changes.

## Decisions

- A setback is a search: low on the knees with the face up, an open hand over the place, then a shake of the head if a try did not hold, or a look to each side if a thing is gone. A bow over the place was read as disappointment by 4 of 5.
- Rakko says no without getting up. If a reason follows (hungry, sleepy, not seen), it still gets up, because the reason needs its paws.
- Rakko thinks with its nose up. The gaze would bend the head down again, so `face` takes the extra pitch back while it is thinking.
- The free hand cannot reach the beam on Dot's other shoulder (14 cm short). Tried and taken out again.

## Needed from others

- **Film tool**: scenes with a partner for Rakko's `ask-help` and `refuse`. Alone they cannot be judged by meaning. Take frames no more than about 0.2 s apart for a shake of the head: at 0.65 s it does not show.
- **Film tool**: a fixture with its own `slope` seems to be drawn over flat ground, so Lantern looks as if floating. Not checked in the tool's code beyond the place where the ground is turned.
- **Film tool**: the raised beam hangs in the air in the fixture; a hut frame under it would stop that remark.
- **Ground**: the end of a job at 30 and at 60 updates a second still differs by 5 to 9 cm for Dot (`place-beam`, `place-post`, `place-stake`, `worn`).
