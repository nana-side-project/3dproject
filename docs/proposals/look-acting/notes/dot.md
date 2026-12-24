# Dot: notes

Files: `src/robots/acting/dot.ts`, `scripts/fixtures/acting/dot.ts`, `art/objects/{dot,dot-dogu}`, `public/models/{dot,dot-dogu}.glb`.

## Decided here (design defaults taken where nothing else is said)

- The tool is always in his left hand (+x), the thing on the ground or bench held by the right. The hands take the handle slanting, as far as a wrist can.
- His own poses bring the hips along: `reach.low` is 0, the ground layer's help is not used. A tool gives way to what he can reach, and the body goes along by the least effort; the body leads the tool by .17 s.
- He goes down, kneels or sits only once his feet stand; a hand claims to touch .32 s after it came there.
- Axe .06 and hoe .15 m longer than first drawn: he reaches the ground with a straight back. His `dot-dogu` differs from the kit of look/b-beach in the naming of hammer and mallet; the one here is final.
- Hips sit deeper in the pelvis for the length of leg, the antenna is 1 cm shorter; height 1.177 as before.
- Posts and beams stand to his left, so that his face stays clear.
- At the bench the log takes the length and thickness of the next part stroke by stroke (a log is .84 m, a beam 1.9 m: in the world one is made of the other). Nothing changes between two pictures when he lifts it.
- Loads: he leans against them, sinks at each step, sways late; with one on the shoulder the free arm stands out. The walking speed is the island's own.
- Thinking: the design has the head 30 degrees down. With the look at what lies near it came to 60, his face was gone and strangers saw sorrow; it is now 13 at most, tilted 8, hand to the screen's edge.
- `wornclear`: hand to hand about 1.25 m; his arms do not give the 1.6 of the table. `first` has no half step and there is no deed of a foot: there is no channel for feet.
- Joint limits, wider than first told and looked at in pictures: elbow 2.5, shoulder 1.4 / 1.5 about itself, ankle 1.05.
- A tool goes round his head with the hands on it (`round`): before, hammer, axe and hoe passed 5 to 16 cm into it.
- Lower levels of the body come from the Rakko worker.

## Needs from other parts (each with a scene that shows it)

Ground:
1. (Settled: first and last steps, the check on the real body, his own elbow search taken out. His wrists now turn about what they hold as `Actor.elbow` and `wring` lay the arm.)
2. Channels for where a foot stands (wider in a storm, a foot that tries the ground). `dot:storm`.
3. As soon as a hand's `w` leaves 0 the arm is laid by `elbow`, wherever the channels had it: the upper arm turns up to 22 degrees about itself in one frame. T7, `says-ask` .85 s, `event-gone` 2.88 s, `idle` 23.2 s. Wanted: blended over `w`.
3b. `nearest * 1.02` lets a knee fold .03 past its limit (T5, every kneeling scene).

Jobs and props:
4. The film page draws the glass before his screen opaque white: it wants `opacity .1` for the material `glass` and a dark base for `face` (as `material.ts` has them). Any `dot:` film.
5. The shared scene host's `slot` always says `shown: false`: `*logs`, `*shake`, `gap` can not be seen there. `dot:deed-near`.
6. `deedOf` is one map for all actors and outlives them: a deed of the last scene is still told in the next.
7. `load` gets no props; `useStage` stands in for it.

7b. His reactions are over too soon to be read: strangers saw a twitch in `dot:event-gone` (.9 s), and could not tell what worked from an ordinary finish. Wanted: `LONG.dot` [.7, 1.4, 2.2].
7c. What he thinks about is in the picture only after he has thought (`think-new` 11.6 s): the look at it should come before the hand goes to the screen.

Island:
8. `s.data.item` for `gather`, so that it is surely the log he lifts; a `bench` slot.
9. Shapes wanted in the stock: board, short beam, stake, husk, fruit, clay, cane (stood in for by scaled ones, table `FORM`).
