# Jobs, hands, things, talk: notes

## For the character workers: what is there

- `handsOf(h)` (`hands.ts`): `to(side, target, u, arc, gap)` leads a hand to a target, u 0..1; targets are `onThing(key, grip)`, `inWorld(...)`, `onBody(...)`. `both`, `free`, `idle`, `busy`. Called every frame; a hand not asked for goes home by itself.
- `propsOf(p)` (`props.ts`): `it(key, shape)` gives a thing: `at` (lies in a frame), `goes(from, to, u, arc)`, `scaled` before, `turn` after. **The thing leads, the hands follow**: a thing held by two hands leads in the world or in `root`, only a one-hand thing may sit at a hand's marker.
- Keys: `held` the piece carried, `tool` the tool, `fork`, `hoist`. `veil(item)` hides the island's own copy while it is in the hands.
- Blocks (`jobs.ts`), each taking a `Doer` (`id, timing, carry(shape, s)`): `carry pick put swap` · `strike shove press scoop judge` for tools · `offer receive` for passing · `forkRaise ropeRaise` for the hut and the house. `burden(...)` leans the body for a weight.
- `along` of a grip runs toward the thumb; `out` is where the palm looks (from below: up).
- Gestures by name (`talk.ts`): greet ask yes no point look-round parts count ok not unknown give take relay beats still · reasons hungry sleepy full-hands not-seen busy · `think`.
- Small deeds: `character.deeds`; in `rest`, `deedOf(s.id)` says which one runs. A name beginning with `*` is a signature.

## Needs from the ground part

- `index.ts`: call `useStock(...)` before the first actor is made, and add `parts.props.group` to the scene.
- `Actor.help` leans and lowers Dot for any goal out of reach, also one above him, which takes him further from it. Until it knows, high goals are told in `root`.
- `kamemaru.glb` has no `at_sole_hl`, `at_sole_hr`; the film tool puts them in from the names' table.
