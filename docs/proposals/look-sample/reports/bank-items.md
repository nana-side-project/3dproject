# Beach things, tools, food, fibre and daily things on the island

What `?look=2` now draws in the place of today's shapes, how, what was checked, and what is not done. The plan made before the model bank was there: `bank-items-plan.md`.

![Above: today's shapes; below: the models, same place, same light](bank-items/yard.jpg)

## What is drawn

| Where | Models |
|---|---|
| lying about, in the hand, thrown, on the bench | maruta, kai `top`, ishi, coconut `whole`, ashi `thatch`; ita `chip` for the shavings |
| the sea's finds: beach, hand, shelf | coconut `find`, hyochaku `pumice`, `bone`, `seabean`; the shelf: tana |
| the yard | sagyodai, ita `board`, maruta by the bench, takezao `yard`, tsuchi `heap`, amauke, hatake `tilled` and `sown`, nendo-ike, ishigaki `a`-`d` (wall, heap, nest, ledge) |
| the fire and the pots | kamado `ring` and `sticks`, noyaki, makigoya, takigi `log`, three ishi and tsubo `cook`, tsubo `dry` then `fired` as the pot reddens |
| the store | tsubo `green`, `dry`, `fired`, `sherds`, `oil`; sekkai `milk`, `ash`, `stone`; tsuchi `lump`; takezao `store`; ashi `reed`; takigi `bundle`; coconut |
| fibre, rope, sail | yashi-seni, yashi-gara, nawa, tataki-dai, adan-ha, ho (all four), hobashira |
| laid out one by one | kai `pile`, tsumi-ishi (cairns), ryuboku (driftwood) |
| on the old bodies | dot-dogu `hammer`, `axe`, `hoe`; uni, kani-esa, nimaigai, rakko-ishi; the log held out |
| the lamp | abura-zara `whole` on its own `stand` |

Still as today: the crops (`sakumotsu`) and the weather pot, for which there is no model. The stumps are `kirikabu`, drawn by the bank's own worker. A plank or a pole in the hand is a piece of the pier, the hut or the house: `built2.ts` draws it. `hammer-cross` of dot-dogu is not used.

## How

- `src/robots/things2.ts`: the layer. Once a frame each of today's things is asked what it is, and the bank (`src/render/models2.ts`) draws that where it is. Today's meshes stay, moved, counted, shown and hidden by the same lines; they are only on no camera's layer, and only while every model for them is in.
- `src/robots/things2-table.ts`: which model stands for what, with the turns and shifts. `residents.ts` has one line at each place where a thing is made.
- `src/robots/things2-grips.ts`: where hands take hold.

What the wiring had to put right:

- **Cairns**: today's stones tip and hang apart. The flat ones lie on each other, turned about the upright only.
- **Axe**: turned half round about its handle on the old body, so that the edge meets the blow.
- **Mats, masts and leaves**: laid level, they were half under sloping sand. They are now tilted as the sand lies (not aboard the raft).
- **Store and finds**: today they are put at one height, over or in the sand. The models are let down or lifted to lie.
- **Stones in the sea** (nest, ledge) and what Rakko eats take the sea's light.

![The nest and the ledge under the sea: above today, below the models](bank-items/sea.jpg)

## For the hands

`T.things2.thing(kind)` gives `{ o, grips, shown(), drop() }`: an empty object to hang in a hand, in which the model is drawn, the same as lies about; `kind` is the resident's `holding` (`wood`, `stone`, `coconut`, `shell`, `grass`, `drift/bone` …) or a name of `HELD` (`jar`, `cord`, `axe` …). While `shown()` is false keep today's shape. `T.things2.model(geometry)` does the same from today's geometry.

`grips` has `grip_l`, `grip_r` (none for a thing for one hand) and, for tools, `at_work`, in the fields of the acting's `Grip`: `p` on the skin, `along`, `out` from the palm into the thing, `r`, `as`. **Tools have their handle along z and the head toward +z**, not along y as the acting's stand-ins have, and `p` is on the skin, not on the handle's middle. `node --import tsx tools/lab/grips.mjs` measures every point against the model: all within 4 mm (a tool's edge: 8 mm). They have not been tried with the new bodies: those are not on this branch.

## Counts

Draw calls and triangles of a whole frame, high tier, 640x360, noon, view at rest (`tools/lab/stage1-look.cjs`), everyone else's models drawn in both. Software drawing: **no frame rate was or can be said**.

| Place | Without these models | With them | Difference |
|---|---|---|---|
| by the house | 1,172 / 2,186,650 | 1,049 / 2,211,987 | -123 draws, +25,337 triangles |
| on the beach | 693 / 3,470,459 | 728 / 3,495,515 | +35 draws, +25,056 triangles |
| by the house, first frame after a cut | 1,381 / 2,173,951 | 1,246 / 2,195,331 | -135 draws, +21,380 triangles |

Taken before the last fixes and before the house's and the reef's models were merged. The stones and food in the sea's light are a material more, so a few draws more where they are in view. The pictures' memory was not measured.

