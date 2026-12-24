# Dot: notes

Files: `src/robots/acting/dot.ts`, `scripts/fixtures/acting/dot.ts`, `art/objects/{dot,dot-dogu}`, `public/models/{dot,dot-dogu}.glb`.

## Decided here (design defaults taken where nothing else is said)

- The tool is always in his left hand (+x), the thing on the ground or bench held by the right. The hands take the handle slanting, as far as a wrist can.
- His own poses bring the hips along: `reach.low` is 0, the ground layer's help is not used. A tool gives way to what he can reach, and the body goes along by the least effort; the body leads the tool by .17 s.
- He goes down, kneels or sits only once his feet stand; a hand claims to touch .17 s after it came there.
- Axe .06 and hoe .15 m longer than first drawn: he reaches the ground with a straight back. His `dot-dogu` differs from the kit of look/b-beach in the naming of hammer and mallet; the one here is final.
- Hips sit deeper in the pelvis for the length of leg, the antenna is 1 cm shorter; height 1.177 as before.
- Posts and beams stand to his left, so that his face stays clear.
- At the bench the log takes the length and thickness of the next part stroke by stroke (a log is .84 m, a beam 1.9 m: in the world one is made of the other). Nothing changes between two pictures when he lifts it.
- Loads: he leans against them, sinks at each step, sways late; with one on the shoulder the free arm stands out. The walking speed is the island's own.
- Thinking: the design has the head 30 degrees down. With the look at what lies near it came to 60, his face was gone and strangers saw sorrow; it is now 13 at most, tilted 8, hand to the screen's edge.
- `wornclear`: hand to hand about 1.25 m; his arms do not give the 1.6 of the table. `first` has no half step and there is no deed of a foot: there is no channel for feet.
- Lower levels of the body come from the Rakko worker.

## Needs from other parts (each with a scene that shows it)

Ground:
1. First and last steps of a walk at .7 m/s leave the bearing foot 20 to 30 cm behind; the hips drop, the knee turns fast (T5, T7, T12). `dot:gather`, `dot:worn` .5 s, `fetch 6 m ahead` 25.2 s. The plain stand-in shows it too.
2. Channels for where a foot stands (wider in a storm, a foot that tries the ground). `dot:storm`.
3. `Limb.pole` stays open to the character: his elbows are led by it.

Jobs and props:
4. The film page draws the glass before his screen opaque white: it wants `opacity .1` for the material `glass` and a dark base for `face` (as `material.ts` has them). Any `dot:` film.
5. The shared scene host's `slot` always says `shown: false`: `*logs`, `*shake`, `gap` can not be seen there. `dot:deed-near`.
6. `deedOf` is one map for all actors and outlives them: a deed of the last scene is still told in the next.
7. `load` gets no props; `useStage` stands in for it.

Island:
8. `s.data.item` for `gather`, so that it is surely the log he lifts; a `bench` slot.
9. Shapes wanted in the stock: board, short beam, stake, husk, fruit, clay, cane (stood in for by scaled ones, table `FORM`).
