# Lane A, second round: saplings and grown trees

Five objects: wakagi (four kinds), ki-gajumaru, ki-hasunoha, ki-hau, ki-teriha. Before and after: `a-wakagi.jpg` beside this file.
All pictures come from software rendering. **No frame rate was measured**; wind, flicker and the look in the island itself were not tested.

| object | first round | now | state | triangles near / mid / far / shadow (largest state) | budget | file, without the shared pictures |
|---|---|---|---|---|---|---|
| wakagi teriha | 4.5 | 7 | usable | 2990 / 896 / 296 / 116 | 3000 / 900 / 300 / 120 | 2.89 MB, 0.94 MB (all four) |
| wakagi hau | 4 | 6.5 | usable | 2989 / 896 / 296 / 116 | same | |
| wakagi hasunoha | 5 | 7.5 | usable | 2892 / 794 / 296 / 116 | same | |
| wakagi gajumaru | 3 | 5.5 | usable, only just; changed since | 2992 / 895 / 296 / 116 | same | |
| ki-gajumaru | 4 | 6 | usable | 15988 / 3993 / 996 / 396 | 16000 / 4000 / 1000 / 400 | 3.54 MB, 2.09 MB |
| ki-hasunoha | 6 | 7.5 | usable | 15982 / 3993 / 996 / 396 | same | 3.45 MB, 2.01 MB |
| ki-hau | 5 | 6.5 | usable | 15985 / 3993 / 996 / 396 | same | 3.51 MB, 2.07 MB |
| ki-teriha | 6 | 7.5 | usable | 15990 / 3992 / 996 / 396 | same | 3.54 MB, 2.09 MB |

Both scores, of 10, come from an independent judge who saw both versions side by side as A and B, without being told which was newer: the fourth judge for the saplings and ki-gajumaru, the third for the other three. The new version was preferred on all eight, clearly on every one. **None is finished** in the judges' words. They mark lower than the first round's judges did, so compare the two columns with each other and not with `a-trees.md`.

Changed after the scores and checked **by me only**:
- sapling gajumaru: a more compact, denser head, and its two pillar roots moved. They hung from the tips of side shoots by mistake, now from the boughs.
- ki-hau: flowers at mid are a little smaller.

## What is better
- **One list of leaves for every level.** Each leaf has one fixed place, ranked so that any first part of the list is spread evenly. A coarser level draws the first part of the same list, a little larger. Near to mid is now barely visible on ki-hasunoha and ki-teriha.
- **More and smaller leaves**, paid for by plainer wood. Near: gajumaru about 2870, hasunoha 1890, hau 2110, teriha 2790; saplings 300 to 600.
- **Saplings are plants of their own kind**: teriha a straight leader with boughs in pairs, hau an arching stem with shoots along its back, hasunoha a pale pole with leaves in storeys, gajumaru a short stem parting low, with first hanging roots.
- Leaves sit on their twigs; hau and hasunoha leaves near by have drawn stalks. Rounder leaf ends. Flowers and fruit have stalks or sit in the leaves.
- **A branch of ki-hau (b, mid) ended in mid-air** beside its stem, in the first round too. Limbs now start on the parent as it is drawn at each level.

## What is still weak
- Corners show on leaves under 3 m, most on both gajumaru. Leaves are still larger than life: a grown gajumaru leaf is about 22 cm, a real one 4 to 10 cm.
- Far levels are single triangles. The change at 35 m can be seen on ki-hau, ki-gajumaru and the saplings, most on the sapling gajumaru, whose far crown is loose triangles.
- ki-gajumaru: a few leaves hang with no twig to be seen, and from some sides there are large gaps between the top of the crown and its lower ring.
- Hau: some branches bend at sharp elbows. The flowers are gone at far.
- ki-teriha: one bare twig and a few leaves above the crown whose stalks cannot be seen. ki-hasunoha: a leaf hangs low at the left; the stalk joining inside the blade does not read, because the shared leaf picture has other veins.
- The sapling teriha has thin parts that break into dots when seen edge-on: look at it first in the flicker test.
- `art/make` notes small open rims on the wood (10 to 27 a tree, 2 a sapling). The code leaves branches open at the foot, where they start inside their parent. I saw no hole in the pictures, but did not check each rim, and did not count them in the first round.

## White flash in low sun: cause and proposed change (art/kit untouched)
The leaf material lets direct sunlight mirror fully at grazing angles (`specularF90` stays at 1). At low sun a leaf seen edge-on then turns white. With direct specular switched off the white leaves vanished; switching off the sky reflection or the light through the leaf did not change them.

In `art/kit/stage/material.js`, just before the line `if (leaf) { // light through thin leaves…`:

```js
if (leaf) f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=.18;')
```

Tried on a copy of the stage only: at 7:20, 9:40 and 17:20 on ki-teriha and at 17:20 on the sapling gajumaru the flash was gone, with less grey sheen by day. The island's own copy of the material needs the same line. Not tried on other leaves (kusatobera and the like), nor on Windows.

## Decisions
- wakagi budget raised to 3000 / 900 / 300 / 120 in its `object.json`, as the task allowed. `art/OBJECTS.md` still shows the old figure.
- Own file limit of the four grown trees raised from 2.0 to 2.3 MB: more leaves need more points.
- Names, states, levels, boxes, trunk lines and anchors are as they were.
- gajumaru leaves carry a midrib again. An earlier judge had found it too bright, the later one missed it; without it leaves read as cut card.
- `ki-teriha/grow.py` is also used by kirikabu and oogata-gyo. A trial build of both passes with the same triangle counts; their files were put back and not changed.

## Judges
Four, each fresh and blind, from pictures only: one on the first new saplings, one on the first new grown trees, one on everything after mending, one on the saplings and ki-gajumaru after a second mending. Mended from their lists: leaves afloat, pole-like hanging roots, comb-like hau shoots, flat flowers, plain stem feet, the floating hau branch, the sapling gajumaru's bare pole, the sapling hau's angular foot, oversized fruit, black undersides, square teriha flowers, thin far trunk. Left: see "still weak".

## Sources
Shapes are own work. Bark and leaf pictures are the same as in the first round (`a-trees.md`); nothing new was brought in. Leaf shape and habit come from general botanical knowledge, not from a checked source.
