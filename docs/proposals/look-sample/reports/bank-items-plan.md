# Beach things, tools, food, fibre and daily things on the island: the wiring plan

Written before the model bank (`src/render/models2.ts`) was there, from the code of 2026-12-24. What was done in the end, and what was not, is in `bank-items.md`.

## The way

Today's meshes stay where they are, moved, counted, shown and hidden by the same lines as ever: the residents, the solids, the checks and the ray casts go on reading them. With look 2, once a model file is in, they are put on no camera's layer (`layers.mask = 0`, `userData.record`, as the acting does with the old bodies) and the new model is drawn at the same place.

- **One list of what is worn** (`src/robots/things2.ts`): a mesh, or a group, and which model stands for it, with a fixed turn or shift where the two shapes have different axes. Each update it asks of every one: is it shown, and where. The place is worked out from position, turn and size up the parents, writing nothing back.
- **Instances**: all things of one shape, level and material are one draw, wherever they lie. The level is chosen for each thing by the distance to the nearest camera (`upto` of its `object.json`).
- **By shape**: `held`, `flyer`, `benchPiece`, `benchLog`, `driftMesh` change their geometry as they go, so the model is found from the geometry they have at the moment. That is also the function a hand asks.
- **Nothing drawn from the world's chance**: every three.js object is made inside `quietly()`.
- **While a file loads or fails**: that thing's old shape goes on being drawn; one thing's failure does not touch the others.
- **Acting**: a mesh whose `userData.record` is `true` is hidden by the acting and is passed over here (this layer writes `'worn'`).

## Every place

`R` = `src/robots/residents.ts`, `I` = `src/robots/items.ts`, `C` = `src/robots/coir-look.ts`. Moved / counted / coloured / measured: which code does it.

| Today's shape | Made | Moved, counted, coloured | Measured or read by | Model, state |
|---|---|---|---|---|
| loose log, shell, stone, coconut | I `GEO` | I `draw()`: place, turn, size, count | nobody reads the shape | maruta; kai `top`; ishi; coconut `whole` |
| the same in hand | R `r.held` | R in `update`: geometry by `holding`, .8 for a log | `launch()` takes its place for the flight | the same |
| bundle of grass in hand | R `grassGeo` | as above, laid on its side | - | ashi `thatch` |
| plank in hand | R `planks[0].geometry` at (.5, 1, .3) | as above | - | ita `board`, three side by side |
| hut piece in hand, on the bench, in flight | R `HUT[k].geometry` | `lying()` asks for a CylinderGeometry; `launch()`, `flyer` | the slot's place, `slotStand` | koya-hashira, -keta, -yane, -kui |
| sea finds: on the beach, in hand, on the shelf | R `DRIFT[i].geo` | `tickDrift`, `load`, `drawShelf` | acting `Land.shapes.finds` | coconut `find`; hyochaku `pumice`, `bone`, `seabean` |
| shelf | R `shelf` | fixed | solids: by numbers | tana |
| bench | R `bench` | fixed | solids: by numbers; chips' start | sagyodai |
| shavings | R `chipsM` | R, each frame | - | ita `chip` |
| spare boards | R `drawSpare` | made anew at each change | - | ita `board` |
| logs beside the bench | R `drawBenchWood` | made anew | - | maruta |
| Rakko's pile | R `pile` (80) | `buildPile`: (1, .6, 1.3) | acting `slot('pile')` | kai `pile` |
| cairns | R `cairns` (60) | `buildCairns`: tipped k radians, .22 apart | acting `slot('cairn')` | tsumi-ishi: turned about y only, at .075, .2235, .339, .4215 |
| fire's stones and sticks | R `pit` | fixed; flames its children | solids: by numbers; `U.uFire` | kamado `ring`, `sticks` (hidden under a pot fire) |
| woodpile: posts and roof / logs | R `makeCraft` | shown by the ledger; as many logs as wood | - | makigoya / takigi `log` |
| pot fire: logs / pot | R `makeCraft` | shown while it fires; the pot's colour by the heat | - | noyaki / tsubo `dry`, then `fired` |
| cook pot on three stones; idle | R `makeCraft` | shown by the ledger | - | ishi at .7, tsubo `cook` |
| what lies in the store | R `STORE_LOOK` | `drawStore` makes all anew | - | tsubo, sekkai, tsuchi `lump`, takezao `store`, ashi `reed`, coconut, takigi `bundle` |
| bamboo and clay by the house | R `yardBamboo`, `yardClay` | sized by what is left | - | takezao `yard`, tsuchi `heap` (not flattened again) |
| sea stones: wall, pile, nest, ledge | R `stoneMesh` | made anew | solids: by numbers | ishigaki, one of four by the stone's own number |
| clay pit | R `drawPit` | sized once | - | nendo-ike |
| lamp dish | R `drawLamp` | flame and glow its neighbours | - | abura-zara `whole`, `stand` |
| rain catcher | R `catchG` | shown | - | amauke |
| dug plots | R `PLOTS[].soil` (`soilLook`) | shown by `drawField` | - | hatake `tilled`, `sown` |
| husk, fibre, yarn, cord, board, rack | C `sets` | C `set`, `put` | - | yashi-gara, yashi-seni, nawa, tataki-dai |
| leaves, strips, scrap, mat, mast | C `sets` | C; upright on the raft by a quarter turn | - | adan-ha, ho (`furled` when upright), hobashira |
| Dot's tools, Rakko's food and stone | `models.ts`, `creatures.ts` | by the pose | BODY is measured from the old model | dot-dogu; uni, kani-esa, nimaigai, rakko-ishi: worn only while the old bodies are drawn |
| big driftwood | `src/ocean/shore.ts` `drift` | fixed, (s, .45 s, .45 s) | solids: a row of discs by numbers | ryuboku |

`C` lays its things out from a hook on one of its own meshes (`onBeforeRender` of the wet bundle). A mesh on no layer is never drawn, so that hook has to be called by hand once it is worn.

Not here: stumps (`kirikabu`), crops (`sakumotsu`) and the weather pot have no model yet; flames, glow, steam and outlines stay the island's own. The raft, pier, hut and house are drawn by `look/bank-house`; trees, bushes and rocks by `look/bank-core`; the reef and its litter by `look/bank-sea`.
