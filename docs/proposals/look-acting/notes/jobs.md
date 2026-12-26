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

## First judging (2026-12-24): what a stranger saw

Someone who had not read the design got only pictures: eleven strips in black, the same in colour from 8 m, four sheets. Told right: the hand-over, foraging, diving, the circle, the cairn, the coconut, fitting the beam, that the empty paws were a failure. Nobody was called sad in colour except Dot after a failure ("a bit dejected"; its head hung too low, corrected in the stand-in). What it found, by whose file it is in:

- **Dot**: every load looks weightless (log, beam, pole: no strain, an ordinary walk); at the bench the pale stick changes at once into a thicker, longer pole; tools are there and gone between two frames. No gestures, reactions, thinking or small deeds of his own yet: the films use plain ones from `tools/lab/acting/page/dolls.ts` (`plainGesture`, `plainReact`), on the island he shows none. In the long watch he is the only one with no deed at all, and stands up to 60 s.
- **Rakko**: drops through the other's legs after giving; stands out of the water to the hips after coming up (empty paws, about 43 to 45 s); in black, sitting up looks the same whether it asks, refuses, notices or thinks (1 15 10 13 5), and afloat asleep / weak / resting (8 14 19).
- **Lantern**: the stone sticks to the foot without a grip; idle, listening, asking are one shape (8 10 9 6 16); sun and low charge (2 13).
- **Kamemaru**: the coconut lies on the slope of the shell with nothing to hold it, and at 7 to 9 s is inside the face; idle and looking far are one shape (1 3 9 12), so are 7 10 16 and picking up / asleep (2 14 15).

## Long watch

`node --import tsx tools/lab/acting/long-watch.mts 1` (one island hour of all four, under a minute; `TIME=16:00`). At 9, 11, 16 and 19 h: no deed over 6 an hour, no signature over 2, none again within 4 minutes. On the island itself Dot sometimes wants to join the circle and finds no way, and asks again at every step (`noway` 30 times a second, from the life check's save at 9 h without warm-up): not touched here; a setback at the same place is now shown once in five minutes.

- For the ground part: `scripts/check-manifest.mjs` lacks `acting-check.ts` and `acting-life-check.ts`, so `npm run check:list` and `check:fast` stop at once ("Invalid check manifest").
- For the ground part: Rakko's and Kamemaru's things were drawn twice on the island (`Extra` in index.ts and `held.ts`). `Extra` keeps the drawing; `held.ts` only keeps the place for the hand-over and draws in films (`drawHolds`).

## Second judging (2026-12-24, 17:40 UTC): another stranger, the newer state

Nobody was called sad, scared, proud or lonely. Told right in black: 8 of 11 acts (hand-over, circle, picking up and working at a table, coconut, shell, cairn, both thinking films as thinking); wrong: raising the beam read as a failed push, twice. Still seen, by file:

- **Dot**: loads "look weightless", the log lies on the shoulder with no hand on it at some moments (beam films 0.5 to 2.5 s; dot-log 36 s); at the bench the bent pale stick is a straight brown pole between 17.5 and 19.9 s, and twice as long when he leaves; an ordinary and a confirmed beam were told apart only side by side ("it lingers a bit longer"): the nod could be larger or come with a look up along the beam.
- **Lantern**: the round foot touches the stone only on top, "glued" (4.5, 8.6 s); the stone hangs half off the tray (5.5 to 7.5 s). One shape: 3/14, 8/10/16, 2/13, 4/11.
- **Kamemaru**: the coconut should roll off the slope of the shell; from ground to back in one jump (9 to 10.7 s). One shape: 1/3, 2/15, 7/9/10/12/16, 8/13.
- **Rakko**: stands to the hips out of the water like a post (42 to 44 s), tail and feet still when it dives (54 to 56 s); leans so far forward when it brings the log that it should tip over; the shell cannot be seen while carried. One shape: 7/9/11, 10/15, 1/5/13, 8/19, 16/17.
- **Jobs (this part)**, done since: thinking no longer stands frozen (eyes and weight go over between the glances); the beam is filmed from the front; nobody walks through his own heap.

## Third judging, small (17:50 UTC): boxes, and the two beams' ends

All four told as boxes (92 to 98%), mostly by outline. The confirmed beam is told from the ordinary one (90%) since Dot looks first and nods then. New for the characters: Lantern's top stone seems to float over the lower one (gap, 10 to 15 s) and a front foot stands in the big rock (7.4 s); Kamemaru's nut sits half sunk behind the head; Dot's squat has the head far in front of the feet (4.7 s), and one forearm sticks out stiff while he walks off. For the ground part: Dot seems to hover while facing the camera, a gap between feet and shadow.
