# Lane A, trees: report

Six objects: ki-teriha, ki-hau, ki-hasunoha, ki-gajumaru, wakagi, kirikabu. Pictures: `a-trees.jpg` beside this file, and `stills/` in each object's folder.
All pictures come from software rendering. **No frame rate was measured**, and nothing was looked at in the island itself.

| object | state (judge's last score of 10) | triangles near / mid / far / shadow (largest state) | budget | file, without the shared pictures |
|---|---|---|---|---|
| ki-teriha | usable (7.5) | 15957 / 3992 / 990 / 396 | 16000 / 4000 / 1000 / 400 | 3.25 MB, 1.80 MB |
| ki-hau | usable (7) | 15870 / 3834 / 980 / 398 | same | 3.35 MB, 1.91 MB |
| ki-hasunoha | usable (7) | 14660 / 3774 / 950 / 322 | same | 3.10 MB, 1.66 MB |
| ki-gajumaru | usable (6.5) | 15780 / 3920 / 987 / 382 | same | 3.35 MB, 1.90 MB |
| wakagi (4 kinds) | rough (5) | 1863 / 492 / 144 / 92 | 2000 / 500 / 150 / 100 | 2.54 MB, 0.59 MB |
| kirikabu (5 states) | finished (9) | 1999 / 480 / 90 / 55 | 2000 / 500 / 100 / 80 | 2.52 MB, 0.41 MB |

The states are the independent judge's own words. finished = stands up beside the sample; usable = better than today, with a fault a viewer can find; rough = not to be put in yet.

## How to tell them apart
- **teriha** (Calophyllum inophyllum): one stout trunk with plated bark, dark dense dome, thick leaves in crosswise pairs, white flowers, round green fruit.
- **hau** (Hibiscus tiliaceus): several crooked stems from one foot, low open arch, heart leaves on long stalks, yellow flowers that turn orange.
- **hasunoha** (Hernandia nymphaeifolia): tall clean pale pole, storeys of large bright leaves, cream to coral fruit cups.
- **gajumaru** (Ficus microcarpa): short trunk of fused strands, wide flat crown, pillar roots and rusty hanging roots, small dark leaves without a bright rib, grey bark.

## What the independent judges found, and what was done
**First judge**, on the first finished versions, without any opinion of mine. Scores: kirikabu 8, hau 6.5, hasunoha 6.5, teriha 6, gajumaru 5.5, wakagi 4 (rough).

| finding | done |
|---|---|
| sapling far level is a different plant | one-triangle leaves, about twice as many, in tufts; still coarse, see below |
| leaves are hard polygons, hau leaves no hearts | true heart outline; 6 to 8 triangles on the outer leaves, paid for by plainer hidden twigs |
| gajumaru leaves too large, bright rib like teriha's | smaller, more of them, no rib; still larger than life |
| far level darker and blockier | one-triangle leaves, colour matched by eye |
| hau leaves and flowers hang in the air | leaf and flower stalks drawn |
| dark triangles on the teriha stump | the cut is sliced along its step; splinters lower |
| shadow shape stands outside the crown (hasunoha, sapling) | `settle` keeps it 3 % inside the near shape |
| one bark for all | gajumaru greyer and smoother, hasunoha greyer; still one photograph |
| bark source without address | written into every `object.json`; the file's checksum equals the one its publisher lists |
| some leaves turn white in low sun | **not done**: the shared leaf material does it, the approved kusatobera too; art/kit is not mine to change |

**Second judge**, a fresh one, on the mended versions. Scores: kirikabu 8.5, teriha 7, hau 7, hasunoha 6.5, gajumaru 6, wakagi 4 (rough). It looked once more after a round of mending; those are the scores in the table at the top.

| finding | done |
|---|---|
| sapling leaves are big flat plates | largest leaf down from 57-72 cm to 32-55 cm; still hard-edged at 2 to 3 m |
| sapling switches show | moved from 9 and 22 m to 12 and 35 m, as RULES.md allows; the far one still shows |
| gajumaru: striped leaves near, a yellow rib at mid | fine-veined leaf in both; still about 23 cm long |
| bare branch ends in mid-air | every limb now ends where its last branch leaves it |
| far trunks of gajumaru and hau too thin | thicker at the foot |
| teriha trunk plain at 12 m, hasunoha fruit gone at 12 m | fluting and fruit kept at mid |
| hau stump shoot like a sticker | a small stem with leaves up it |
| *second look:* collars where a limb goes over into its branch; jagged edge on a gajumaru root | mended **after** the scores, so checked by me only: the skin swelled round the uncut limb; hanging roots had an open top |
| trunk wider than the noted radius near the foot | left: the trunk line and its radius (the anchors) are as noted; the root flare stands outside them. See below |
| Hernandia should have its stalk joined well inside the blade and veins from that point | the stalk now ends inside the blade, but the shared hau leaf picture has other veins; needs a leaf picture of its own in art/kit |

Both judges measured every box, anchor, budget and shadow box as within the rules. After the last mending the triangle counts were checked by the build, and all files were decoded again: no bad normals, 9 triangles of no area in hau and hasunoha together (harmless; the approved coconut has 20).

## Weak or unproven
- Frame rate, wind, flicker (`tools/lab/flicker.cjs`), and the look in the island: not tested. The far leaves are single triangles, so flicker should be looked at first.
- Leaves are larger than life (a grown gajumaru leaf is about 23 cm, a real one 4 to 10 cm). True size needs several times the budget.
- Up close (under 3 m) leaves still show corners.
- A crab that climbs by the noted trunk radius would sit some centimetres inside the flared foot of teriha and hasunoha, up to about a sixth of the height. To be checked on the island when the trees are put in.
- With trunks hidden, hau and hasunoha crowns are hard to tell apart, and so are the young teriha and gajumaru.
- Several leaves flash white in low sun, on all of them.
- Saplings at far have about 100 leaves in 150 triangles: seen alone against the sea the change can be noticed even at 35 m. About 300 triangles should cure it (not tried).
- The grown trees are over the 1 MB aim for a file without shared pictures (1.7 to 1.9 MB). Their own limit was set to 2 MB. Most of it is leaf corners at the near level.
- Colour matching between levels is off (`"match": false`): it turned far trunks pink and mid levels too dark. The levels were matched by eye.
- Leaf shape, arrangement and bark of Hernandia and Ficus come from general botanical knowledge, not from a checked source. An Okinawan eye should look at them.

## Where the table and the code disagree
- Trunk radius: `forest.ts` writes .05 x .55 and then scales the shape to height 1; the table gives the figure after that.
- hau: the entry says foot at -.05, its measured box goes down to -.068, and its trunk line begins at -.057 / -.056. All of it lies under the ground.
- gajumaru has no trunk line in the code, so it has no trunk anchors. Its pillar roots are only looks: nobody bumps into them, neither today nor now.
- Stumps have one look today. `village.felled` keeps the kind of tree, so the state (teriha, hau, hasunoha, gajumaru) can be chosen from it.
- The island lifts stumps by .10 (.09 for the small one), so 4 cm of the foot stands in the ground. Today's small stump is seven-sided; the new one is round.

## Growing other trees with this
`art/objects/ki-teriha/grow.py`, for any builder: `sys.path.insert(0, '../ki-teriha')` (see `ki-hau/build.py`), then `from grow import *`.
1. Lay the trunk and the main limbs by hand (`limb`), and describe the crown as overlapping tufts (`crown`).
2. `Tree(...).join(...)` leads every shoot back to the nearest wood, so that branches fork and thin out as real ones do.
3. `wood` and `foliage` draw every level from the same tree: fewer shoots and larger leaves, so the outline stays.
4. `settle` eases the crown onto the frozen box, keeps the trunk line where it is and the shadow inside.

Things that cost time to learn: a fused or fluted trunk is one skin that swells over hidden strands (separate tubes flicker in each other); a steep colour change at an edge flashes when seen edge-on, so keep it gentle; a branch must start on the limb as drawn with few rings, not on the line it was planned on; and after a failed build the old pictures stay, so delete them before looking.

## Sources
Bark: "Japanese Camphor Bark", Charlotte Baglioni, Poly Haven, CC0, https://polyhaven.com/a/japanese_camphor_bark. Leaf and cut-face pictures: drawn by `art/kit/tex.py`. Shapes: own work.
