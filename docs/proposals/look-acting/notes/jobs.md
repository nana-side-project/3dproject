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

## For the ground part: a clamp that leaps (`actor.ts`, `within`)

Three clamped angles in a row leap by half a turn once a wrist passes 90 degrees; it shows as hand jumps of 10 to 28 cm when Dot folds the fork away or hauls the rope (`film.cjs beam-ordinary rope --trace`). Clamping the turn as one axis times its angle, each of the three parts within its range, takes the frames over 1 cm from 21% to 9% (fork) and from 22% to 14% (rope). For Dot only: Lantern's ankle ranges were tuned to the present clamp (its cairn goes from 0% to 20%, 2 cm at worst).

```ts
if (this.ch.id === 'dot') { const q = o.quaternion, m = q.w < 0 ? -1 : 1, n = Math.hypot(q.x, q.y, q.z); if (n < 1e-6) return; const a = 2 * Math.atan2(n, q.w * m) * m / n, vx = q.x * a, vy = q.y * a, vz = q.z * a;
  const x = clamp(vx, l.min.x, l.max.x), y = clamp(vy, l.min.y, l.max.y), z = clamp(vz, l.min.z, l.max.z); if (x === vx && y === vy && z === vz) return; const t = Math.hypot(x, y, z); if (t < 1e-6) { q.set(0, 0, 0, 1); return; } const k = Math.sin(t / 2) / t; q.set(x * k, y * k, z * k, Math.cos(t / 2)); return; }
```

## Pairs (3.5): how a thing goes over

Whoever plays `give` with `data.to` need do nothing: where its `held` thing is drawn is told to the other each update (`parts.ts`), and Dot and Rakko, standing with empty hands, reach for it 1.6 s before the change (`receive`). After the change the thing leaves from the giver's paws and comes to where the new owner carries it.

- For Rakko: after `give` it drops to all fours at once, through the legs of the one in front (`film.cjs give-log --strip --at 3 --from 9`, 9.8 to 10.2 s). Wanted: upright until it has turned away or walked .3 m.
- For Rakko: in black, `ask`, `refuse`, `notices` and `thinking` ashore are one shape (`film.cjs sheet rakko`, 1 5 10 15).
