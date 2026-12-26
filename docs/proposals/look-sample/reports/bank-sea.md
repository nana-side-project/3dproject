# The reef, the sea animals, the birds and the crabs in the island (look 2)

Branch `look/bank-sea`. Everything here is seen only in the residents' island with `?look=2`. 

![In each pair today's shapes left, the new right. Rows: beach and waterline; under water 1 and 2; green turtle and octopus; eagle ray and manta; at 22:00, soldierfish and green turtle](bank-sea.jpg)

In each pair: today's shapes left, new right. Rows: beach, waterline; under water 1 and 2; green turtle, octopus; eagle ray, manta; at 22:00, soldierfish and green turtle.

**State:** wired, seen in the real island by day and night, and pushed. The heaviest views fell from 3.7 to 4.1 M triangles to 1.7 to 2.2 M, under water from 2.7 to 3.6 M to about 0.5 M. Three land views are still 0.1 to 0.3 M over the 2.0 M budget. The food items (crab, urchin, clam) and shore rocks belong to other branches.

## What is drawn now

| Things | Drawn by | Files |
|---|---|---|
| Corals, sea rocks, rubble, shells, sea cucumbers and stars, giant clams, anemones | `src/render/reef2.ts`, called by `src/ocean/reef-cull.ts` | sango-eda, sango-taku, sango-katamari, sango-yawaraka, shako, isoginchaku, umi-iwa, umi-kakera, namako-hitode |
| 18 kinds of fish, the parrotfish's cocoon, the remora | `src/render/life2.ts` | sakana, oogata-gyo |
| Eagle rays, the manta that passes by, moray and its hole, two sea kraits | `src/render/life2.ts` | madara-ei, manta, utsubo |
| Green turtles, octopus | `src/render/life2.ts` | umigame, tako |
| Black-naped and roseate terns, brown booby | `src/render/life2.ts` | ajisashi, katsuodori |
| Ghost crab, coconut crab, their holes | `src/render/life2.ts` | tsunomegani, yashigani, kani-ana |

All files come through the model bank (`models2.ts`), so pictures are shared. `src/render/pool2.ts` holds what the two new files share: one draw a shape, level and material for the whole island, filled with what the camera sees.

## Triangles and draws

A 640x360 view at noon in clear weather, tier high, whole frame, still camera. "Before" is look 2 before this work with the reef culling already on. The merged branch also holds the new plants, house and things, so "now" is not this lane's doing alone; the middle column is the same page with only this lane's things put back to today's shapes (where measured).

| View | Untouched build | Now, this lane at today's shapes | Now |
|---|---|---|---|
| Beach | 710 draws, 3.73 M | 745, 3.96 M | 213, 1.67 M |
| Forest edge | 799, 4.07 M | - | 317, 2.17 M |
| House (homestead) | 413, 2.52 M | - | 299, 2.10 M |
| Inside | 491, 3.15 M | - | 237, 2.26 M |
| Air, 47 m up | 256, 2.67 M | - | 223, 1.77 M |
| Air, 72 m up | - | - | 229, 1.85 M |
| Waterline | 302, 2.48 M | 333, 2.41 M | 277, 1.87 M |
| Under water 1 | 314, 2.67 M | 298, 2.49 M | 123, 0.52 M |
| Under water 2 | 287, 3.62 M | 278, 3.40 M | 104, 0.40 M |

Every view is under 400 draws and under the 2.5 M peak. **Forest edge, house and inside are still above the 2.0 M budget.** The reef is not what keeps them there: from land all of it is already in its lightest shapes (52 to 88 triangles a colony; 0.22 M in a view from the beach out to sea), and the animals cost 3 to 5 thousand. What is left is plants, house and shadows.

Counts only. Everything was drawn in software: nothing here says what frame rate the GTX 1660 SUPER will reach.

## Where today's shapes are used, and what became of each

| What | Made | Moved / coloured | Read by the simulation (left as it is) | In look 2 |
|---|---|---|---|---|
| Corals | `ocean/build.ts` `addInstanced`, from `CORAL_GEO` | sway in the shader; two tints each | `coralTop`, `fitUnder`, `clearOfRocks`, `settle` measure today's geometry; `obst.stamp` | cells are tagged (`reef2Tag`) and hidden from the camera only; matrices and tints copied into pools |
| Rocks | `placeRocks` | still | `rockTop` casts rays on today's shapes; fish hide behind them | same |
| Litter, clams, stars | `placeLitter` | still | nothing | same; a clam's or anemone's colour picks the nearest of the file's ready colours |
| Mounds past 200 m from the air | `ocean/reef-far.ts` | still | nothing | today's, kept |
| Small and large fish | `eco/fish.ts`, `ocean/models.ts` `fishMaterial` | `instanceMatrix`, `aSwim`, `aBend`; swim, turn, breath, pectorals, jaw in the vertex shader | matrices and sizes: hunting, riders, camera, captions | today's vertex shader word for word on the new shape; a new skin |
| Remora | `eco/riders.ts` | on its host's matrix | nothing | same |
| Eagle rays | `eco/eaglerays.ts` | `aRay` | group places | same |
| Manta passing by | `eco/events.ts` | uniforms an animal | places, `unseen` | same, plus the new relief carried on today's moving disc |
| Moray, hole, kraits | `eco/critters.ts` | `aM` | holes are chosen on today's ground | same |
| Turtles | `ocean/models.ts` `makeTurtle` | five meshes turned by `eco/animals.ts` | group places, remora's seat | each part follows its old one; the barnacles are not drawn |
| Octopus | `eco/octopus.ts` | uniforms | places | same; the picture is turned towards the colour of the rock it sits on and flushes red when alarmed |
| Birds | `eco/birds.ts`, `ocean/seabird.ts` | `aFly`, `aFly2` | places | same, lit by look 2's open air |
| Crabs and holes | `ocean/crab.ts`, `eco/crab-host.ts` | `aCr`, `aCr2` | the world's own numbers, not the meshes | same; their shadow is still cast by today's shape, which has nearly the same outline |
| Field guide pictures | `ui/thumbs.ts` | - | - | today's shapes, not changed |
| Rays cast by the camera (`main.ts`, meshes under 20000 corners) | - | - | saved with a photograph | the new meshes answer no ray |

Today's meshes stay in the scene, visible to everyone but the camera while it draws. If a file is missing or late, they are what is drawn.

## Decisions

- **Levels change in time, not in space**, as the bank's do: 6% of slack, then a cross-fade of 0.45 s.
- **From the air, what lies under the sea** goes to its light shapes at 0.3 of the usual distance.
- **Switch distances:** corals and rocks have their own by kind (`reef2.ts`); animals take the file's own `upto`.
- **Every shape is checked against the picture by itself**, and in the reef by 10 m squares hidden behind the ground.
- **Crab holes are multiplied onto the sand**, against the note in `i-animals.md`. Drawn as solid shapes in the shared sand they stood out as white, pebbly patches on this beach. Now the shape's own light and shade falls on whatever sand is there.
- **The octopus is lighter than its picture** by about a third, to sit with the reef as today's does.
- **The manta drawn is always the reef manta.** An oceanic one would stay as today; the island has none.

## Species errors in today's code

`src/science` was not touched.

- Sergeants (`sergeant`): today four bars, one through the eye. The real fish has five, behind the head.
- Titan triggerfish (`gomamongara`): today a black bar from eye to mouth, which the real fish does not have in that form.
- Ghost crab legs cross in today's shader, against its own comment.
- Coconut crab: today the third pair of walking legs is as long as the others; in life it is short.
- Octopus eyes look back and down today.

## The independent try to break it

A second agent read the code and drove the island. Found and mended:

1. At the waterline, where one camera draws a half from the water and a half from the air, the two halves shared one memory of levels and overwrote each other: about 100 of 730 shapes were always fading. Each half now has its own; measured again, none fade.
2. A crab's hole was darkened twice while its level changed. The two levels now multiply to one hole.
3. Sea stars and sea cucumbers were let go at 7 to 14 m from the air. The distance is now the same as under water (40 m by size).
4. The lab's test crabs (`?crablook`) stood still in look 2.

Found and left for the bank's owner: in `models2.ts` `fetchOne`, a file that fails keeps one of the two loading places through all its waits, so two missing files hold the others up for about 26 s (today's shapes are drawn meanwhile).

It could not break: an exception in the middle of a draw, missing files, the cull radius, disposal of the passing manta, 16 textures and 16 attributes, the world's chance during draws.

## Not seen, not known

- **The moray and its hole were never seen in the island.** No moray gets a place there in six tries: the search finds no steep enough face, in today's code too. The drawing is in place and compiles.
- Frame rate, video memory and real Windows (ANGLE, D3D11): software drawing only. One shader stands at exactly 16 textures.
- Leaving for another sea and coming back was not driven in a browser with look 2 on.
- Rays, manta and turtles have one marking each in the files, so individuals look alike.
- New triggerfish and snapper are darker than today's.

## Tools

`tools/lab/reef-look.cjs` (counts and pictures, `today` for this lane off), `tools/lab/reef2-close.cjs` and `tools/lab/life2-close.cjs` (each kind close up, new and today's).

## Checks

On the code of the last push, merged with the bank as it was at that time:

| Check | Result |
|---|---|
| `tsc`, `vite build` | pass |
| `npm run check:fast` | 110 of 110 |
| `shader-check`, look off and 2 (island, Kayama, GBR) | pass; at most 13 textures off, 16 in look 2. `--all` was not run |
| `check:look`, off and `LOOK=2`, against main | pass, both |
| `check:look:app`, off, against main | pass |
| `check:look:app`, look 2 | **does not pass as it is run; see below** |
| `reef-cull-check`, `appear-check`, `coral-depth-check` | pass |
| `flicker.cjs`, look 2, before and now | under water 0.46 % and 0.47 %; from the beach 1.23 % and 1.90 %. With this lane off in the same build the beach is 1.91 %: the rise is not from the reef or the animals |

### The app check in look 2

It passed before the last merge of the bank. Since then look 2 takes 9 frames more to load, and the check parts at second 3 by some 80 draws of chance, with every resident in the same place. Holding the other page back as long (`LATE=25,9`, argument `TWICE`) is not enough.

Every draw in those seconds was traced to its caller. The one difference that matters is in `post.ts`: the bloom's targets are made again whenever the picture's size changes, and three.js takes their ids from the world's chance. The check goes at 20 frames a second, so the app lowers its resolution (`renderScale` in `main.ts`), at a moment that hangs on when the island was entered. With that lowering switched off in a throwaway copy, for both looks, **the check passes: chance, residents and save the same over 30 s**.

So the look does not touch the residents, but **a slow moment, or a window made another size, changes the days of the residents today, on main as well.** The cure is to make those targets inside `quietly`. It was left alone here because it changes the stream of chance with look 2 off, which was to stay as it is.
