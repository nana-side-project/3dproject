# The model bank and the island's plants (look 2) — report

Branch `look/bank-core`. Look 2 only (`?look=2`). With look 2 off, nothing here is made, loaded or drawn.

![Dot's yard beside the sample](bank-core/light.jpg)
![Other places at noon](bank-core/places.jpg)

## What is there

- **The bank**: `src/render/models2.ts`, `models2-mat.ts`, guide in `docs/look-models.md`. `swap` puts a model in the place of one mesh or group, `many` in the place of a crowd. Each shared picture is kept once, materials are shared, and near / mid / far / shadow levels change by a short cross-fade in time (0.45 s, with slack), never by a jump. A view at rest shows no dot pattern on the plants.
- **While a file loads, or if it fails, today's drawing stays.** A model whose shaders are ready shows in the same frame.
- **Drawn with it here**: kusatobera, iwa, coconut, adan (whole, thinned, stripped), monpanoki, shitakusa, the four kinds of tree, saplings, stumps, the falling tree.
- **Merged in**: look/a-trees, bank-house, bank-items, bank-sea, reef-skip. 85 objects, 120.4 MB of files (51.2 MB if each picture were kept once).
- Trunks, felling, collisions and positions still read today's numbers.

## Counts

Whole frame, all passes and shadows, 1280x720, tier high, software drawing. **No frame rate was measured, on any machine.**

| Place | Draws | Triangles | Of these, the bank's |
|---|---|---|---|
| Home, noon, before (models off, before the merges) | 1255 | 2.30 M | – |
| Yard, noon, before | 1031 | 2.35 M | – |
| Home, noon | 621 | 1.73 M | 156 / 0.66 M |
| Yard, noon | 501 | 1.59 M | 152 / 0.83 M |
| Yard, evening | 523 | 2.21 M | 153 / 0.85 M |
| Yard, full moon | 527 | 1.74 M | 153 / 0.85 M |
| Yard, rain or no moon (no shadows) | 304 | 1.33 M | 154 / 0.85 M |
| Towards the sea, noon | 515 | 2.14 M | 104 / 0.75 M |
| Wood, noon | 490 | 2.18 M | 145 / 0.72 M |
| Reef edge, noon | 458 | 1.29 M | 109 / 0.58 M |

- Triangles: every place is under the 2.5 M peak. Three are over the 2.0 M aim (evening, sea, wood).
- **Draws: the aim of about 400 is not met with shadows on.** Most of what is left is the residents' old bodies, many small parts drawn once for the eye and again for each shadow. That is another branch's work.
- The bank's own shaders use at most 8 textures.
- Each number is one frame. They move by some tens as residents and animals move.

## The light around the house

Noon is near the sample: single leaves with veins, dappled shade, pale sand. Changed to bring things together:

- Leaves no longer glow by themselves under cloud and at night: light passes through them from the sky only when it is sunny.
- Their colours fade by 40 % at night, except in lamp light.
- In rain the land was darker than its sky. It keeps more light now: open sand went from 105/92/70 to 127/113/88, under a sky of 119/126/137. This also changes the ground and everything else on land in look 2.

## Faults found and put right

- **Shadow lists under one key.** Meshes made one by one with borrowed ids could get the same id, so the near shadow kept overwriting one crowd's list with another's. Found by `look2-check`.
- **Model files and the world's chance.** Under the life check's clock, a step of building the island could fall inside a file's loading and draw from the wrong stream. Files are now built in a turn of their own.
- **The residents' photographs.** Their framing is tried with rays against what is drawn, and is kept with the record. With the models a ray met trees it misses today. `src/ocean/ray-today.ts` now gives it today's shapes: 220 rays about the house, same hits at the same distances with look off and 2.
- From an independent review, two confirmed by running: a thing drawn anew showed today's shape for one frame; moving one stone took all stones like it out of the far shadow. From reading only: levels jumping in the waterline view, a first showing without prepared shaders, a hung download holding up the others. All were changed. The fixes for the review's points were covered by the general checks, not each by a test of its own.

## Checks

On the final code:

| Check | Result |
|---|---|
| `tsc`, `npm run build` | pass |
| `npm run check:fast` (110 checks) | pass |
| Shaders compile, look 2, both tiers, with and without finish | pass, at most 16 textures (the ground) |
| Shaders compile, look off, same | pass, at most 13 textures |
| `check:look`, look off against main | pass |
| `check:look:app`, look off against main | pass |
| `check:look:app`, look off against look 2 (`LATE=25,9`) | pass: chance, residents and save the same over 30 s on the island |
| Residents' photograph rays, look off against look 2 | the same (one merge earlier) |
| Flicker, yard at noon | **more than before**: 2.0 % of the picture, against 1.1 % with today's plants in look 2 (1280x720; strongly: 0.24 % against 0.17 %) |

About the life check between the looks: look 2 takes 9 more frames to load, so one phrase of the background music, which also draws chance, falls at another moment of the island's life. Run plainly, the check therefore reports a difference (the residents' positions are the same). This was so before the bank. With the page without look 2 held back by the same 9 frames (`LATE=25,9`, new), everything is the same. In the app, loading time differs between any two visits in the same way.

`plant-cull-check` was already failing on the base branch (its setup lacked the drawn ground). It is mended.

**Not done**: a real Windows GPU, the streaming PC with OBS, a run of days, a pixel comparison with look 2 off.

## What still looks wrong

- The residents are still the old bodies.
- Shrubs made see-through right in front of the camera look like washed-out leaves on the sand (see "towards the sea" and "wood"). It was so before.
- Trees beyond about 55 m look a little chunky, though their leaves are still single shapes.
- Leaf edges twinkle more when the camera moves: every leaf has an outline of its own now. The leaves' insides are quiet. It should be looked at on the stream itself.
- Rain does not make the sand look wet.
