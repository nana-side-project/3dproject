# Facts about every object

`art/RULES.md` says how to work; this says what is known of each thing as it is in the code today: where it is made, what states it has, how many there are, and **which other code depends on its shape**. Read from the code on 2026-12-24 by an inventory that was only partly checked by a second reading: line numbers move, and the code is right where they differ. Notes such as "the sample" mean the approved sample in `docs/proposals/look-b-diorama`.

## ki-teriha

Lane A. テリハボク, grown (forest and beach edge). States: a, b. Frozen: top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk. Anchors, data: `trunk_base` `trunk_top` + radii in the note, copied from `userData.trunk`. Budget: 16000/4000/1000/400. Builder: src/ocean/forest.ts:33,85-90, src/ocean/shore.ts:318-352.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| a | -0.50645, -0.05546, -0.37737 | 0.48863, 1, 0.46146 | 5344 | `treeGeo(0,false,11)` in src/ocean/forest.ts |
| b | -0.41665, -0.05626, -0.41338 | 0.41368, 1, 0.34902 | 4416 | `treeGeo(0,false,101)` in src/ocean/forest.ts |

- Trunk line of a: from [0, -0.0552, 0] to [0.0013, 0.3764, 0.0034], radius 0.0304 to 0.0219
- Trunk line of b: from [0, -0.0529, 0] to [-0.0383, 0.3502, 0.0278], radius 0.0291 to 0.0209

**Forest tree: テリハボク (Calophyllum), grown**

- Where: treeGeo kind 0, src/ocean/forest.ts:33,85-90; two shapes built :227; placed by cellAt :248-261; drawn by fill :285
- States: 2 variants x near/far (lo) geometry; heights at least 2.2 m times 0.5-1.15, some short ones under the canopy; wind sway; ghosted when in front of the watched resident; standing or felled; topples when felled. No growth over time and no season exists. Can be felled to clear land, but never for fuel (residents.ts:926).
- How many: Measured from Dot's hut, high tier: near 60 (5,344 / 4,416 tris), far 616 (1,600 / 1,332). High counts include every direction (no frustum culling on this branch).
- What depends on its shape: Position, height and kind come from hash and the canopy map (forest.ts:235,253-260), not from the mesh. Solids use max(0.55, 0.058*h) (shore.ts:388); push radius 0.55 (forest.ts:368). Read from the shape: userData.trunk base, top and radii (forest.ts:144), used by climbing crabs through shore.ts:411. Freeze those numbers, unit height with the top at y=1, foot at y=-0.05, KINDS.wide, and variant order. The 300 filler Math.random draws at forest.ts:231 and the private id stream at :225 must stay.
- From the sample: adapt
- Difficulty: large

**Beach-edge trees of Dot's world (テリハボク and ハスノハギリ standing where the casuarinas would)**

- Where: src/ocean/shore.ts:318-352; shape from forest.shape :333
- States: near/far switch at 110 m, refilled every 15 m of camera travel; repack at a camera cut (:428); ghosting. Not in the forest cell list, so residents cannot fell them (standingNear reads forest cells only).
- How many: 340 in all: near 44, far 296 at hut. Same triangles as the forest shapes.
- What depends on its shape: Kind and variant from hash (:324). Solids use max(0.12, 0.03*s) (:368). The drawn trunk feeds crab climbing (:409-413). Re-using the new forest shapes covers them automatically, but if the trunk line changes crabs move differently: keep it frozen.
- From the sample: adapt
- Difficulty: small

## ki-hau

Lane A. オオハマボウ, grown. States: a, b. Frozen: top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk. Anchors, data: as above (first stem only). Budget: 16000/4000/1000/400. Builder: src/ocean/forest.ts:91-100.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| a | -0.70574, -0.06769, -0.71492 | 0.73693, 1, 0.60348 | 3328 | `treeGeo(1,false,18)` in src/ocean/forest.ts |
| b | -0.75897, -0.0676, -0.59054 | 0.78425, 1, 0.13118 | 3936 | `treeGeo(1,false,114)` in src/ocean/forest.ts |

- Trunk line of a: from [0, -0.0569, 0] to [-0.1249, 0.3237, -0.0987], radius 0.0250 to 0.0188
- Trunk line of b: from [0, -0.0559, 0] to [-0.2206, 0.2891, -0.0504], radius 0.0246 to 0.0185

**Forest tree: オオハマボウ (hau), grown**

- Where: treeGeo kind 1, src/ocean/forest.ts:91-100
- States: 2 variants x near/far; 2-3 sprawling trunks; toppling; the kind felled for fuel, so the one the island most often loses. Coppice regrowth from the stump is planned (comment residents.ts:924-927) but no code draws it.
- How many: High tier at hut: near 52 (3,328 / 3,936), far 411 (1,016 / 1,204)
- What depends on its shape: Same as テリハボク. fuelTree filters by kind === 1 within 60 m (residents.ts:931), so the kind index and the kindAt hash must be frozen. userData.trunk is the first stem only (:98).
- From the sample: new
- Difficulty: large

## ki-hasunoha

Lane A. ハスノハギリ, grown (forest and beach edge). States: a, b. Frozen: top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk. Anchors, data: as above. Budget: 16000/4000/1000/400. Builder: src/ocean/forest.ts:101-105, src/ocean/shore.ts:318-352.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| a | -0.37426, -0.04705, -0.25166 | 0.38793, 1, 0.38008 | 2776 | `treeGeo(2,false,25)` in src/ocean/forest.ts |
| b | -0.27465, -0.04617, -0.32133 | 0.29081, 1, 0.3135 | 2696 | `treeGeo(2,false,127)` in src/ocean/forest.ts |

- Trunk line of a: from [0, -0.0461, 0] to [0.0077, 0.521, 0.0257], radius 0.0213 to 0.0142
- Trunk line of b: from [0, -0.0448, 0] to [-0.0204, 0.5273, 0.0387], radius 0.0207 to 0.0138

**Forest tree: ハスノハギリ (Hernandia), grown**

- Where: treeGeo kind 2, src/ocean/forest.ts:101-105
- States: 2 variants x near/far; tall clean trunk, big bright leaves; toppling
- How many: High tier at hut: near 34 (2,776 / 2,696), far 312 (840 / 820)
- What depends on its shape: Same as テリハボク; userData.trunk frozen (climbable as a beach tree)
- From the sample: adapt
- Difficulty: medium

See also `ki-teriha`: Beach-edge trees of Dot's world (テリハボク and ハスノハギリ standing where the casuarinas would).

## ki-gajumaru

Lane A. ガジュマル, grown. States: a, b. Frozen: top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk (this kind has none). Anchors, data: none; no new collision for the hanging roots. Budget: 16000/4000/1000/400. Builder: src/ocean/forest.ts:106-118.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| a | -0.74945, -0.05984, -0.73443 | 0.75989, 1, 0.87579 | 5660 | `treeGeo(3,false,32)` in src/ocean/forest.ts |
| b | -0.86724, -0.06476, -0.78924 | 0.76065, 1, 0.8971 | 4812 | `treeGeo(3,false,140)` in src/ocean/forest.ts |

- Trunk line of a: none
- Trunk line of b: none

**Forest tree: ガジュマル (banyan), grown**

- Where: treeGeo kind 3, src/ocean/forest.ts:106-118
- States: 2 variants x near/far; fused fluted trunk, level limbs, aerial roots reaching the ground; toppling
- How many: High tier at hut: near 8 (5,660 / 4,812), far 71 (1,764 / 1,516)
- What depends on its shape: No userData.trunk is set for this kind. One solid of 0.55 m or more stands for the whole bundle, so aerial roots are walked through today; do not add collision for them.
- From the sample: new
- Difficulty: large

## wakagi

Lane A. Young trees, one of each kind; the hau one is also what Dot clears. States: teriha, hau, hasunoha, gajumaru. Frozen: unit height, as the grown ones; .9-3.2 m on the island, 2.7 m at the homestead. Anchors, data: none. Budget: 2000/500/150/100. Builder: src/ocean/forest.ts:228, src/robots/residents.ts:388-406, src/robots/residents.ts:389-406.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| teriha | -0.53578, -0.05732, -0.43241 | 0.46803, 1, 0.40574 | 1628 | `treeGeo(0,true,301)` in src/ocean/forest.ts |
| hau | -0.0242, -0.06989, -0.65334 | 0.78996, 1, 0.17113 | 792 | `treeGeo(1,true,302)` in src/ocean/forest.ts |
| hasunoha | -0.33968, -0.05173, -0.3108 | 0.40628, 1, 0.27129 | 780 | `treeGeo(2,true,303)` in src/ocean/forest.ts |
| gajumaru | -0.5962, -0.06214, -0.70569 | 0.77037, 1, 0.79384 | 1240 | `treeGeo(3,true,304)` in src/ocean/forest.ts |

**Forest saplings (undergrowth young trees of all 4 kinds)**

- Where: treeGeo young=true, src/ocean/forest.ts:228; placed :270
- States: one shape per kind x near/far; 0.9-3.2 m tall; shaded tint; vanish inside a felled tree's clearing (:287). They never grow.
- How many: High tier at hut: near 67, far 618; near 1,628 / 792 / 780 / 1,240 tris by kind, far 484 / 244 / 236 / 384
- What depends on its shape: No collision; vegH treats closed canopy as 1 m of growth whatever is drawn (shore.ts:390). Placement by hash.
- From the sample: adapt
- Difficulty: medium

**Homestead young trees (オオハマボウ saplings Dot clears)**

- Where: TREES, src/robots/residents.ts:388-406; geometry from T.plantLook.sapling, shore.ts:355-356
- States: standing (2.7 m), toppling 2.2 s and gone at 3.5 s (:4722-4728), then small stump. Down flags are saved (:3880, :3911). Only the first three may be chosen by a mind (:1964). Fallback look of trunk plus spheres when no shore (:398-400). Casuarina look when the world is Earth's.
- How many: 5 x 792 tris
- What depends on its shape: Position, 2.7 m height, label height and chop stand (+0.9,+0.3) are constants. sameDraws(10) and Math.random for dir (:396,:405) are part of the island's random order: the number of ids must stay exact.
- From the sample: adapt
- Difficulty: small

**Young trees Dot clears, and their stumps**

- Where: src/robots/residents.ts:389-406; fall animation :4720-4727
- States: Standing 2.7 m, falling over 2.2 s, then stump. Drawn with the forest's sapling shape, fallback of balls if the shore look is missing
- How many: 5; stump 28 triangles
- What depends on its shape: sameDraws(10) keeps the random stream aligned (:396): any change in number of three.js objects must keep this balance. Pivot at base. dir is a Math.random draw. Tree shape itself belongs to the plant area
- From the sample: adapt
- Difficulty: small

## kirikabu

Lane A. Stump left by a felled tree. States: teriha, hau, hasunoha, gajumaru, small. Frozen: r .17 top, .22 foot, h .28; both centred on their middle, along y (the island lifts them: .1, `small` .09); `small` r .10/.11, h .18. Anchors, data: none. Budget: 2000/500/100/80. Builder: src/robots/residents.ts:896-900, src/robots/residents.ts:896-913.

**Stumps**

- Where: Forest stump drawStump, src/robots/residents.ts:896-900; homestead stump :402
- States: One look for every kind and size: cylinder 0.17-0.22 m x 0.28 m (homestead 0.10-0.11 m x 0.18 m). Permanent; rebuilt from village.felled on load (:3913). No ageing or shoots today. The sample already has a felled-tree stump, but at the wide sample trunk's size.
- How many: 0 at start, one per felled tree for the life of the island, each its own Mesh and draw call (long-running islands accumulate them; make instanced). About 32 tris
- What depends on its shape: Not solid, not in vegH. Made lazily because three.js ids draw Math.random (:895): instancing must keep the same number of draws or lend a private stream. h and kind are saved, so the look can vary by them.
- From the sample: adapt
- Difficulty: small

**Forest tree coming down and permanent stumps**

- Where: src/robots/residents.ts:896-913 (drawStump, fallFrom), :4729-4732, restored on load :3913
- States: Falling 2.6 s then removed at 4 s; stump stays for ever. No sprouting stump is drawn although the text says the tree grows again (:1991); replanting is listed as work in progress in the task list
- How many: stumps: one per felled tree, unbounded over the island's life, each its own mesh of 32 triangles; should become instanced if made denser
- What depends on its shape: No collision registered for stumps. sameDraws(11) at :906. Each stump mesh draws ids. Stump size is fixed at radius 0.17-0.22 whatever the tree height
- From the sample: adapt
- Difficulty: small

## kusatobera

Lane A. クサトベラ shrub (made: the example). States: whole. Frozen: -.747..771 x -.684..755, top .669. Anchors, data: none. Budget: 8000/1500/250/200. Builder: src/ocean/shore.ts:613-625.

**クサトベラ (beach naupaka) shrub**

- Where: shrubGeo(false), src/ocean/shore.ts:613-625; placed :251
- States: one shape, scaled 1.4-2.4 m; wind; ghosted. No flowers or fruit today. The unmerged branch look/culling adds leaf thinning with distance.
- How many: 560 x 2,116 = 1,184,960 tris, all drawn. The sample shrub is 14,400 tris, so it needs near, middle and far shapes.
- What depends on its shape: vegH uses constants radius 0.55 and height 0.5 per size (:360), not the mesh. The ghost cylinder is measured from the bounding box (:294-296): camera look only, but freeze it. The placement loop draws from the sea's stream (:245-255): do not touch. The 52 filler Math.random draws (:259) and fineGeos private streams (:436) must stay.
- From the sample: adapt
- Difficulty: medium

## monpanoki

Lane A. モンパノキ, silver shrub-tree. States: whole. Frozen: -.665..595 x -.592..656, from y -.008 to .945. Anchors, data: none. Budget: 8000/1500/250/250. Builder: src/ocean/shore.ts:626-642.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.66502, -0.00778, -0.592 | 0.5946, 0.94506, 0.65618 | 5050 | `fineGeos().heliotrope` in src/ocean/shore.ts |

**モンパノキ (tree heliotrope)**

- Where: shrubGeo(true), src/ocean/shore.ts:626-642; placed :252
- States: one shape, 2.4-4 m; crooked trunk, silvery felted leaves; wind; ghosted
- How many: 120 x 5,050 = 606,000 tris, no far version
- What depends on its shape: vegH constants 0.5 and 0.75 (:360); ghost box as above; not in the solids list, so walkers avoid it through vegH only
- From the sample: new
- Difficulty: medium

## adan

Lane A. アダン on the beach, and the two cut for the sail. States: full, thinned, stripped. Frozen: trunk line: base (0,.12,0) top (.05,.42,0), radius .035 to .028; crown today 1.43 x .97 x 1.38, unit height. Anchors, data: `trunk_base` `trunk_top` `den` (at the root). Budget: 5000/1000/150/150. Builder: src/ocean/shore.ts:514-549,677.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| full | -0.63771, -0.00509, -0.68327 | 0.7968, 0.96642, 0.70144 | 714 | `fineGeos().pandanus` in src/ocean/shore.ts |

**アダン (screw pine) on the beach**

- Where: pandanusGeo, src/ocean/shore.ts:514-549; placed :250
- States: one shape, 2.6-4.2 m; prop roots, 2-3 heads, dead hanging leaves; wind; ghosted. No fruit drawn, although the guide mentions it (locations.ts flora).
- How many: 460 x 714 = 328,440 tris
- What depends on its shape: Solid 0.14*s (:369). TRUNK.pandanus base, top and radii (:507) are typed by hand to match the mesh and used for coconut crabs' climbing and den choice (eco/crabs.ts:61): the new trunk must follow that same line. vegH 0.38 and 1 (:361).
- From the sample: new
- Difficulty: medium

**Sail pandanus (two trees cut for the sail)**

- Where: pandanusCutGeo, src/ocean/shore.ts:677; drawn in src/robots/coir-look.ts:327,370; state from src/robots/worksite-looks.ts:72-75
- States: full, thinned, stripped (cut leaves leave stubs; do not grow back). Same tree in every state. Appears later, once the raft is whole (residents.ts:1412).
- How many: 2 trees (cap 4); 714 / 552 / 462 tris
- What depends on its shape: Size and turn come from the fixture id. Its site is chosen once by a search and saved (residents.ts:1413-1417). Separate from the beach list, so not in solids or vegH. Must share the beach アダン's new material and shape.
- From the sample: new
- Difficulty: small

**The two sail pandanus trees, cut in stages**

- Where: src/robots/coir-look.ts (fixture/pandanus-tree), shape src/ocean/shore.ts:677 pandanusCutGeo
- States: full, thinned, stripped (with stubs); stripped leaves do not grow back
- How many: 2; 714 / 552 / 462 triangles
- What depends on its shape: Scale 2.9-3.5 by id. Uses the plant material, so must be switched together with the beach pandanus. No solid registered here for them
- From the sample: new
- Difficulty: medium

## shitakusa

Lane A. Undergrowth: ferns and seedlings. States: a, b, c (today one: more are safe if chosen by hash). Frozen: .35-.8 m tall when scaled from unit height. Anchors, data: none. Budget: 300/80/-/-. Builder: src/ocean/forest.ts:150-175.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.72837, 0, -0.92318 | 0.82881, 0.61615, 0.86936 | 400 | `shrubGeo()` in src/ocean/forest.ts |

**Undergrowth clump (ferns and seedlings on the forest floor)**

- Where: shrubGeo, src/ocean/forest.ts:150-175; placed :271
- States: one shape, no far version (:229); 0.35-0.8 m tall; cleared with felled trees
- How many: High tier at hut: 127 near + 1,310 far x 400 tris = about 575,000 tris. The largest easy saving.
- What depends on its shape: none beyond placement by hash; no collision
- From the sample: new
- Difficulty: medium

## adan-ha

Lane A. Cut pandanus leaves, split strips, scrap. States: fresh, drying, dry, strips, scrap. Frozen: lies flat, long along x; boxes measured (the island scales the rows). Anchors, data: none. Budget: 1000/300/60/60. Builder: src/robots/sail-look.ts:32,54,70.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| fresh | -0.55, -0.00098, -0.16545 | 0.73815, 0.029, 0.16755 | 336 | `leavesGeo('fresh')` in src/robots/sail-look.ts |
| dry | -0.55, -0.00098, -0.15974 | 0.83073, 0.024, 0.16143 | 336 | `leavesGeo('dry')` in src/robots/sail-look.ts |
| strips | -0.50828, 0.002, -0.2193 | 0.50828, 0.0095, 0.21707 | 480 | `stripsGeo()` in src/robots/sail-look.ts |
| scrap | -0.21946, 0.002, -0.28521 | 0.24894, 0.01311, 0.26575 | 300 | `scrapGeo()` in src/robots/sail-look.ts |

**Cut pandanus leaves, strips and leaf scrap**

- Where: src/robots/sail-look.ts:32,54,70; laid out in src/robots/coir-look.ts:320-322
- States: leaves fresh, drying, dry; strips dry; scrap dry. Appear only during sail making.
- How many: up to 12 of each kind and look; 336 / 480 / 300 tris
- What depends on its shape: Row widths and depths are constants WIDE and DEEP (coir-look.ts:289-296). State is read from the ledger. Built inside quiet() so no world random draws are used.
- From the sample: new
- Difficulty: small

**Pandanus leaves, split strips and scrap for the sail**

- Where: src/robots/sail-look.ts leavesGeo, stripsGeo, scrapGeo
- States: leaves fresh, drying, dry; strips dry; scrap dry
- How many: a few bundles, cap 12 per look; 336, 480, 300 triangles
- What depends on its shape: Row widths WIDE and DEEP in coir-look.ts set the layout under the hut's back eaves; keep sizes. Small differences come from the item id, not Math.random
- From the sample: new
- Difficulty: small

## ryuboku

Lane B. Big driftwood on the high-tide line (never picked up). States: whole. Frozen: -.557..502 along x, y -.049..188, z -.115..124; straight; solid along x -.5..5; root plate at x = -.5. Anchors, data: none. Budget: 4000/1000/100/100. Builder: src/ocean/shore.ts:646-654.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.55657, -0.04884, -0.11464 | 0.5018, 0.1875, 0.12352 | 84 | `fineGeos().drift` in src/ocean/shore.ts |

**Driftwood along the high-tide line (scenery logs)**

- Where: driftGeo, src/ocean/shore.ts:646-654; placed :253
- States: one shape, 1.6-4.5 m long, thickness 0.45 of scale; root plate at one end. Static, cannot be picked up.
- How many: 101 x 84 tris (sample log: 4,312)
- What depends on its shape: A row of solid discs along local x from -0.5 to 0.5, root plate at k=0 (:370-374), all by constants. The new log must lie on the same straight line and thickness, with branches kept low. Fixture on branch look/fingerprint counts 1,765 driftwood discs.
- From the sample: adapt
- Difficulty: small

**Beach driftwood and shore rocks**

- Where: src/ocean/shore.ts, about :238-275; solids about :367-373
- States: One look; no growth states found
- How many: Caps in code: driftwood up to 160, rocks up to 260
- What depends on its shape: Solids are computed from their sizes: FREEZE positions, sizes and random draws. Overlaps the land inventory, so make sure it is counted once
- From the sample: adapt
- Difficulty: small

## maruta

Lane B. Loose driftwood log: lying, across the arms, on the bench, beside it. States: whole. Frozen: the shape itself .8529 x .1347 x .1172 along x (measured); lying, the island scales it by .8 to 1.25; in the arms by .8. Anchors, data: `grip`. Budget: 2000/500/100/80. Builder: src/robots/items.ts:38, src/robots/residents.ts:431-438, src/render/common.ts:200, src/robots/items.ts:29-108, src/robots/residents.ts:1467.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.4301, -0.04499, -0.043 | 0.42285, 0.08969, 0.07422 | 136 | `driftwoodGeo()` in src/robots/items.ts |

**Loose driftwood logs (gathered by Dot, and logs from felled trees)**

- Where: driftwoodGeo, src/robots/items.ts:38; drawn :111-119; same mesh carried (residents.ts:4286), on the workbench (:4750) and beside it (:1117-1127)
- States: lying, carried across the arms (scale 0.8), shrinking on the bench as it is shaped, up to 6 set beside the bench. A fresh log from a felled tree uses the same bleached driftwood look.
- How many: 8 washed up at most by the sea, plus 2-3 per felled tree; mesh cap 64; 136 tris
- What depends on its shape: Carried size is frozen on branch look/fingerprint (0.68 x 0.11 x 0.09 m). Lies along x. Item kind, place and scale are saved. To show green logs apart would need extra saved data: out of scope.
- From the sample: adapt
- Difficulty: small

**Fire pit: stone ring, sticks, flames, sparks and firelight**

- Where: src/robots/residents.ts:431-438; animated :4734-4743; light U.uFire read in src/render/common.ts:200
- States: Unlit all day; lit 19.4-21.1 h, and whenever pot firing or oil boiling runs; strength 0 to about 2. No embers, ash or charred wood state exists now
- How many: 9 stones x 36 triangles, 3 sticks x 24, 5 additive flame cones, up to 16 sparks
- What depends on its shape: Solid radius 0.45 (:1335), seats at 1.7 m, PIT used for pier and drift search. Sparks consume Math.random each frame when burning (:4740), keep identical. The new sun-and-probe lighting must accept this one moving warm light at night; the sample has no fire. The night crab host also reads uFire (src/eco/crab-host.ts:48)
- From the sample: new
- Difficulty: large

**Loose driftwood, shells, stones, coconuts to gather**

- Where: src/robots/items.ts:29-108 shapes, makeItems :110; placed src/robots/residents.ts:1467
- States: Appear, are carried and vanish; driftwood also left by felled trees. No variants, one shape per kind
- How many: starting targets 8 wood, 16 shells, 12 stones, 6 coconuts; cap 64 each; triangles 136, 180, 180, 264 (counted)
- What depends on its shape: Positions, yaw and size come from Math.random in add(): never touch. Lifts per kind (:134) assume present thickness. Same geometry is used in hands, on the bench and as bench driftwood. No collision for these
- From the sample: adapt
- Difficulty: small

## iwa

Lane B. Raised limestone rocks on beach and land. States: a, b, c, d. Frozen: -1.044..1.089 x -.932..880, from y -.2 to .61; solid radius 1.05, top .7 (unit scale). Anchors, data: none. Budget: 3000/600/120/100. Builder: src/ocean/shore.ts:655-672.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -1.04437, -0.2, -0.93213 | 1.08852, 0.60967, 0.88007 | 320 | `fineGeos().rock` in src/ocean/shore.ts |

**Beach and land rocks (raised limestone)**

- Where: rockGeo, src/ocean/shore.ts:655-672; placed :254
- States: one shape, 0.4-1.4 scale; uniform tint, no wet band at the tide
- How many: 178 x 320 tris (sample's 4 rocks total 4,160)
- What depends on its shape: Solid radius 1.05*s, top 0.7*s (:367); vegH 0.85 and 0.5 (:361). New rocks must fill that footprint: about 1.1 wide, 0.55 squash, bottom at -0.2. Several variants are safe if chosen by hash, not by R().
- From the sample: adapt
- Difficulty: small

## ishi

Lane B. Loose stone; three round the pot. States: whole. Frozen: .26412 x .14019 x .22186. Anchors, data: `grip`. Budget: 2000/500/100/80. Builder: src/robots/items.ts:57, src/robots/residents.ts:1278-1280, src/robots/residents.ts:854-858, :883, src/robots/items.ts:29-108, src/robots/residents.ts:1467.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.13212, -0.05824, -0.10624 | 0.132, 0.08195, 0.11562 | 180 | `stoneGeo()` in src/robots/items.ts |

**Loose stones, and cairns**

- Where: stoneGeo, src/robots/items.ts:57; cairns src/robots/residents.ts:1278-1280
- States: lying, carried, stacked stone by stone into cairns (dodecahedra, not the same stone)
- How many: 12 at most x 180 tris; cairns up to 60 instances
- What depends on its shape: Carried size frozen (0.26 x 0.14 x 0.22 m). Cairn stone radius 0.16 fixes the stacking.
- From the sample: adapt
- Difficulty: small

**Oil boiling: cook pot on three stones with steam**

- Where: src/robots/residents.ts:854-858, :883
- States: Shown while p31x runs and no pot firing; 3 rising steam puffs
- How many: 3 stones x 36, pot 196, 3 translucent balls
- What depends on its shape: None for simulation. Steam reads the run flag only. Overdraw of better smoke or steam matters on the GTX 1660 SUPER
- From the sample: new
- Difficulty: small

See also `maruta`: Loose driftwood, shells, stones, coconuts to gather.

## tsumi-ishi

Lane B. Flat stone of a cairn. States: a, b, c. Frozen: radius .16; stacks every .22 m at scale 1, .8, .6, .4: flat top and bottom. Anchors, data: none. Budget: 800/250/40/30. Builder: src/robots/items.ts:57, src/robots/residents.ts:1278-1280.

See also `ishi`: Loose stones, and cairns.

**Lantern's cairns**

- Where: src/robots/residents.ts:1278-1280, buildCairns :3168-3176
- States: Each grows 1-4 stones; up to 12 or so cairns
- How many: up to 60 instanced stones x 36 triangles
- What depends on its shape: No collision. Stacking step 0.22 m and scale 1, 0.8, 0.6, 0.4 fixed; flat stones needed or they float
- From the sample: adapt
- Difficulty: small

## kai

Lane B. Shell: lying, held, and on Rakko's pile. States: top (loose), pile. Frozen: .12153 x .06964 x .06736; `pile` half dome r .05, flat side down. Anchors, data: `grip`. Budget: 1500/300/40/30. Builder: src/robots/items.ts:50, src/robots/residents.ts:1276-1277.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| top | -0.06913, -0.00776, -0.03368 | 0.0524, 0.06188, 0.03368 | 180 | `shellGeo()` in src/robots/items.ts |

**Loose shells**

- Where: shellGeo, src/robots/items.ts:50; Rakko's pile uses a second shape, src/robots/residents.ts:1276-1277
- States: lying, carried, on Rakko's pile (half-sphere, not the same shell). One shape for all.
- How many: 16 at most x 180 tris; pile up to 80 instances of a 7x5 half-sphere
- What depends on its shape: Carried size frozen (0.12 x 0.07 x 0.07 m); pile spots from pileAt (:1354)
- From the sample: new
- Difficulty: small

**Rakko's shell pile**

- Where: src/robots/residents.ts:1276-1277, buildPile :3162-3167
- States: Grows 0-80 shells in a spiral, layered every 12
- How many: up to 80 instanced, 63 triangles each
- What depends on its shape: No collision. A different shell shape from the ones gathered (half domes versus top shells); choose one family
- From the sample: new
- Difficulty: small

## coconut

Lane B. ヤシの実 (made: the example): lying, held, three in the store, sea find. States: whole, find. Frozen: whole .298 x .19681 x .21392; find .24 x .24 x .22825; centre at the origin. Anchors, data: `grip` `stalk`. Budget: 2000/500/100/80. Builder: src/robots/items.ts:75, src/robots/residents.ts:764,793.

**Coconuts on the beach**

- Where: coconutGeo, src/robots/items.ts:75; limits src/robots/residents.ts:1472; shelf copy :793; a separate drift find 'ヤシの実' is a plain sphere :764
- States: lying, carried, on the shelf in threes, drift find (needs the same new look). There is no coconut palm on the island, in code or in the look.
- How many: 6 at most x 264 tris
- What depends on its shape: Carried size frozen (0.30 x 0.20 x 0.21 m); centre raised 0.1 m when lying (:111). The sample coconut (1,928 tris with its cap) needs scaling to it.
- From the sample: as is
- Difficulty: small

**Sea-washed find on the beach**

- Where: src/robots/residents.ts:763-771; tickDrift :1265-1274
- States: One of 4 kinds at a time, lying, then carried, then shelved
- How many: 0-1
- What depends on its shape: Position, rotation and choice draw Math.random. Lift 0.06 assumes the present sizes (radius about 0.1). Geometry and material are swapped on one mesh and on r.held, so multi-part models need a wrapper
- From the sample: adapt
- Difficulty: small

See also `maruta`: Loose driftwood, shells, stones, coconuts to gather.

## hyochaku

Lane B. Other sea finds. States: pumice, bone, seabean. Frozen: pumice .18683 all ways; bone .1 x .3 x .1 (stands along y); sea bean .16 x .072 x .12934; centre at the origin. Anchors, data: `grip`. Budget: 1500/400/80/60. Builder: src/robots/residents.ts:772-776, src/robots/residents.ts:763-771, src/robots/residents.ts:1293-1297, 4278-4287.

**Shelf by the hut with sea finds**

- Where: src/robots/residents.ts:772-776; drawShelf :1264
- States: Shelf always there; four finds (coconut, pumice, bone, sea bean) appear once treasured
- How many: shelf 3 meshes about 60 triangles; 4 items
- What depends on its shape: Two solids radius 0.2 at x +/-0.3 (:1333). Top at 0.55 m, items at 0.66 m. Lots with location 'shelf' are not drawn here but on the ground store
- From the sample: adapt
- Difficulty: small

See also `coconut`: Sea-washed find on the beach.

**Things held in front of the body (generic held item)**

- Where: src/robots/residents.ts:1293-1297, 4278-4287; geometry sources: items.ts, house and hut pieces, DRIFT
- States: Nine kinds: driftwood (non-Dot), shell, stone, coconut, shaped hut piece (takes the shape of the next hut piece, 0.6 size), pier plank, thatch-grass bundle, washed-up find (4 kinds: coconut, pumice, bone, sea bean). Hidden once at the bench crafting.
- How many: up to 4 at once; driftwood 136, shell 180, stone 180, coconut 264 triangles; the others are simple primitives
- What depends on its shape: Held geometry is shared with the lying items and hut parts, so replacing one replaces both. World position of the held mesh starts the piece's flight into place (359-363). Robots hold at a fixed (0, 0.5, 0.27), not in the hands; Rakko uses its hand node; Kamemaru has none. Per-item grip offsets are needed. The held Mesh objects also draw ids at build.
- From the sample: adapt
- Difficulty: medium

## takigi

Lane B. Firewood: one log of the pile and the heap; a bundle of five in the store. States: log, bundle. Frozen: log 1.0 long, r .06/.07, along y as today's cylinder; bundle .9 long along x. Anchors, data: none. Budget: 800/250/40/30. Builder: src/robots/residents.ts:794, src/robots/residents.ts:849-852, src/robots/residents.ts:783-795, src/robots/residents.ts:842-848.

**Firewood from felled trees (branches), as a plant product**

- Where: shelf bundle src/robots/residents.ts:794; stacked logs :846-847; lot made when felling :3082
- States: bundle on the shelf; up to 15 logs under the woodpile roof; no visible green versus dry difference. Shared with the living-things area; list once.
- How many: 5 sticks per bundle; 15 stacked logs
- What depends on its shape: Visible count follows stock; log positions constant. Moisture must not be shown unless the residents already know it (plan.md, stage 7).
- From the sample: adapt
- Difficulty: small

**Pot fired in the open: fuel heaped round a glowing pot**

- Where: makeCraft src/robots/residents.ts:849-852; craftTick :876-882
- States: Heap shown only while process p13y runs; pot colour and a glow sphere follow fire temperature from dull red to yellow. There is no built kiln on the island: this open fire is the kiln
- How many: 1 pot 196 triangles, 9 logs x 28, 1 glow ball
- What depends on its shape: No collision beyond the pit. Pot colour is driven through material.uniforms.uCol (:881), so a new material must keep a tint and emissive hook. Heap does not shrink as it burns
- From the sample: new
- Difficulty: medium

**Ground store of materials: clay lump, bamboo, reeds, limestone, coconuts, firewood, ash, coconut milk, oil jar**

- Where: STORE_LOOK src/robots/residents.ts:783-795, storeG :777
- States: Present or absent by material only; never by amount. Clay and bamboo are there from the first load (:4870)
- How many: one group per kind; coconuts 3 x 264 triangles, bamboo 4 x 24, firewood 5 x 24, others 1-2 small shapes
- What depends on its shape: No collision. Same id-draw issue as above. Store sits at atHut(2.4, -1.5), pieces up to 1.6 m long so spacing 0.6 x 0.5 overlaps already
- From the sample: adapt
- Difficulty: medium

**Firewood pile with leaf roof**

- Where: makeCraft src/robots/residents.ts:842-848; :872-873
- States: Roof and posts once eq:firewood_stack is made; logs 0-15 by mass, one per 3 kg
- How many: 4 posts, 1 roof slab, 15 logs x 28 triangles
- What depends on its shape: No collision at all, so residents can walk through it; keep footprint 1.5 x 1.1 m. The whole craft group is created lazily, which draws ids at that moment
- From the sample: adapt
- Difficulty: small

## dot

Lane C. Dot: body with all moving parts, antenna, face. States: whole (parts, see the facts). Frozen: r .18983, height 1.1770, step .38841, foot 0; eye (0,.87,.17); hips (+-.1,.36), shoulders (+-.22,.64), head .86; front +z. Anchors, data: one per joint, same name as the part; `hand_l` `hand_r` `eye` `held` (0,.5,.27). Budget: 25000/8000/2000/800. Builder: src/robots/models.ts:108-210, src/robots/residents.ts:165-171, src/robots/models.ts:126-127, 185, src/robots/residents.ts:4279, src/robots/residents.ts.

**Dot (robot body)**

- Where: makeDot, src/robots/models.ts:108-210; colours in mats(), src/robots/residents.ts:165-171
- States: Idle glance, walk, wave, talk cue and nod, look, sleep, sit at fire, carry (load lifted from the ground), pick (gather/find once; sow/harvest repeated), work at bench (plane strokes, stop and look, shift stance), hammer, chop, dig, standing back to review, raft and house work. Blink, narrow sleeping eyes, wide or narrow mouth, antenna tip glowing and dimming. No dirt, wear or damage look exists, although wear is simulated (weathering, residents.ts:488).
- How many: 1; 19,538 triangles in 41 meshes (16,518 in 34 visible at rest)
- What depends on its shape: Frozen body numbers above. Keep joint pivots: hips (±0.1, 0.36), shoulders (±0.22, 0.64), head 0.86, eye node (0, 0.01, 0.17) on the head, stride 0.9 m per cycle, limb lengths. craftBeat and hammerBeat (models.ts:33-65) time the shavings, and each stroke makes Math.random draws (residents.ts:4754-4757), so timing is fixed. Sample Dot's head is larger, so its proportions must be fitted to height 1.177. Sample has only work and walk poses; every other act must be rigged to the existing pose code.
- From the sample: adapt
- Difficulty: large

**Dot carrying a log (both arms)**

- Where: src/robots/models.ts:126-127, 185; visibility overridden at src/robots/residents.ts:4279
- States: Held low then lifted to the chest at pick-up; also shown whenever Dot holds wood, whatever the act
- How many: 1; a 0.7 m, 8-sided cylinder
- What depends on its shape: Its width sets the wider body: frozen constant 0.38 (residents.ts:1317). Dot's arms are posed to it, so keep 0.7 m and its place (0, 0.32-0.5, 0.26-0.36).
- From the sample: adapt
- Difficulty: small

**Soft shade under a resident on the seabed**

- Where: src/robots/residents.ts, about :3178-3180
- States: Shown only when settled on the bottom
- How many: One plane per resident
- What depends on its shape: None
- From the sample: adapt
- Difficulty: small

## dot-dogu

Lane C. Hammer, axe, hoe. States: hammer, axe, hoe. Frozen: handle lengths .2, .34, .5 along z, r .012; handle centred at z = .35 of its length; heads at that + .1, .15, .24: .05 x .05 x .1; .02 x .1 x .08, .04 up; .12 x .012 x .07, .03 down. Anchors, data: `grip` at the origin. Budget: 2500/500/80/60. Builder: src/robots/models.ts:128-133, src/robots/models.ts.

**Dot's hand tools: hammer, axe, hoe**

- Where: src/robots/models.ts:128-133, shown at 186
- States: One at a time: hammer for fitting pieces, axe for young and grown trees, hoe/digging for the field, house posts and clay pit. No saw, plane, knife or trowel mesh exists: planing, weaving, twisting rope and plastering are done with empty hands.
- How many: 1 each, 2 meshes each; all three together are part of Dot's hidden 3,020 triangles
- What depends on its shape: None in the simulation. Hang from the right hand; length and grip must meet the swing angles. Adding tools for planing etc. would be a look addition needing the owner's agreement.
- From the sample: adapt
- Difficulty: small

**Dot's tools (hammer, axe, hoe) and the driftwood log in Dot's arms**

- Where: src/robots/models.ts makeDot, tool() and carry (around :126-134)
- States: Shown by act: hammer, chop, dig, carry. No plane is drawn although Dot's motion at the bench is planing
- How many: 1 each; hammer and hoe and axe 996 triangles each (rounded-box heads), log 32
- What depends on its shape: Hidden at start so not in the body measured for collision (residents.ts:1307-1316); any new tool must also start hidden. Carrying a log widens the body to 0.38 by code. Hand anchor is the right forearm end; sample has a hammer in a different arm rig
- From the sample: adapt
- Difficulty: small

## sagyodai

Lane C. Workbench: stump and plank. States: whole. Frozen: plank top at y .495, 1.1 x .05 x .3; stump r .22/.26, h .45; origin on the ground. Anchors, data: `top` (0,.53,0). Budget: 5000/1000/100/100. Builder: src/robots/residents.ts:346-353.

**Workbench (stump and plank) with the log being shaped, the shaped piece and flying chips**

- Where: src/robots/residents.ts:346-353 bench; :364-366 chips; animated :4744-4775
- States: Bench always present, even before the hut. During craft the log shrinks along x while the piece grows, with chips at the end of each plane stroke. Chips need a small loose shape
- How many: 1 bench, 48 triangles; log 136; up to 24 instanced chips of 12
- What depends on its shape: Freeze local place (-2.3, 0, 1.3), top height 0.47-0.53, length 1.1 m. Three hard-coded solids of radius 0.27/0.18/0.18 (:1332). benchStand and several worksites derive from it. Chips draw Math.random (:4757) while Dot is visible, keep the number and order of draws
- From the sample: adapt
- Difficulty: small

## ita

Lane C. Shaped board, and the curl of a shaving. States: board, chip. Frozen: board .9 x .06 x .14; chip .025 x .012 x .018, centred. Anchors, data: `grip`. Budget: 1200/300/30/20. Builder: src/robots/residents.ts:1107-1115, src/robots/residents.ts:346-353.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| board | -0.45, -0.03, -0.07 | 0.45, 0.03, 0.07 | 12 | `new THREE.BoxGeometry(.9,.06,.14)` in src/robots/items.ts |

**Shaped boards put by, and driftwood set down, beside the bench**

- Where: drawSpare src/robots/residents.ts:1107-1115; drawBenchWood :1118-1127
- States: Counts 0..12 boards (3 per layer), 0..6 driftwood logs drawn; both rebuilt on every change
- How many: up to 12 x 12 triangles; up to 6 x 136
- What depends on its shape: No collision. Every rebuild creates new Mesh objects, which draw Math.random ids, so number of objects created must stay the same or be made outside the world's stream. benchWoodDrawn check (:4847) counts children
- From the sample: adapt
- Difficulty: small

See also `sagyodai`: Workbench (stump and plank) with the log being shaped, the shaped piece and flying chips.

## lantern

Lane D. Lantern: box, ring face, eye dot, four legs, under-lamp. States: whole (parts). Frozen: r .3741, height .83389, step .27518; eye (0,.59,.22); thigh .22, shin .4, hips (+-.2,.48). Anchors, data: one per joint; `eye` `lamp` `held` (0,.5,.27). Budget: 25000/8000/2000/800. Builder: src/robots/models.ts:324-444, src/robots/models.ts:330-336, 414-422, 442.

**Lantern (robot body)**

- Where: makeLantern, src/robots/models.ts:324-444
- States: Walk with feet planted, try the footing with one fore foot, look, think (face tipped to the sky), work, sit by the fire, sleep (legs folded, ring dim), talk cue. No head: the whole box turns. Pick, hammer, chop and dig are all shown as 'work' (residents.ts:4262).
- How many: 1; 15,550 triangles in 33 meshes (15,360 in 26 visible)
- What depends on its shape: Frozen body numbers above. The legs are solved from fixed lengths (thigh 0.22, shin 0.4, hip at ±0.2, 0.48, stride 0.6 m; lines 379-413): keep them or feet slide. Eye node (0, 0.11, 0.22) on the box. It has no arms, so carried things float in front of it (see held items).
- From the sample: new
- Difficulty: large

**Lantern's ring-of-light face, eye dot and under-lamp**

- Where: src/robots/models.ts:330-336, 414-422, 442
- States: Ring pulses faster when thinking, brightens when talking, dims asleep; eye dot slides with its gaze; lamp disc lit at night unless asleep
- How many: 1 each
- What depends on its shape: None. The ring needs its own emissive material because its colour changes every frame.
- From the sample: adapt
- Difficulty: small

## lantern-slate

Lane D. Its fold-out recording slate (last: hardly ever seen). States: folded, open. Frozen: `open`: frame .29 x .018 x .27, its near edge at the hinge (z 0 to .27), face .265 x .244 on top; hinge bar .24 long, r .012, at (0,.39,.22) of the body. No folded shape exists today. Anchors, data: `hinge`. Budget: 2000/500/100/80. Builder: src/robots/models.ts:337-366, 423-441, src/robots/models.ts.

**Lantern's fold-out recording slate (star study)**

- Where: src/robots/models.ts:337-366, 423-441
- States: Folds out only during task 'study-draw'; six marks and lines appear one by one, a cursor and a fine ray of light. That task belongs to the separate lantern-study review mode (options.lanternStudy, residents.ts:313-316), so it is not seen on the normal stream.
- How many: 1, hidden otherwise
- What depends on its shape: Marks are progressive draw ranges of 24 and 6 vertices; the ray is placed from the box and slate transforms. Low priority.
- From the sample: new
- Difficulty: small

**Lantern's fold-out recording slate (nearest thing to a book)**

- Where: src/robots/models.ts makeLantern, group 'lantern-study-slate' (about :338-367)
- States: Only while drawing in the study prototype (task study-draw, page opened with ?lantern-study, src/ocean/build.ts:516); marks and lines appear, thin light ray
- How many: 1
- What depends on its shape: Animated by draw ranges and matrices, keep the pieces. Not part of the normal stream
- From the sample: new
- Difficulty: small

## rakko

Lane E. Rakko: sea otter, kelp scarf, tuft. No mouth, no cheeks, big black nose, drooping eyes, round seat, scarf low. States: whole, sit (the sitting rump). Frozen: r .38974, height .42605, step .10651 at its scale of 1.2; eye (0,.0863,.5844). Anchors, data: one per joint; `eye` `hand` (0,-.18,.168). Budget: 25000/8000/2000/800. Builder: src/robots/creatures.ts:75-279.

**Rakko (sea otter with kelp scarf, tuft, white-banded stone)**

- Where: makeSeaOtter, src/robots/creatures.ts:75-279, chosen look at 636; colours in cmats(), residents.ts:149-164
- States: Ashore: waddle, pick up a shell, set it on the pile, admire it, show it to a friend, sit up like a cat at the fire (a separate rump shape appears, body shortens), sleep. In water: swim, float on back, dive (head down, feel along the bottom, come up), eat, crack a clam in 6 s rounds, groom by rolling, sleep with paws over eyes. Jaw, whiskers, blink, glint in the eyes. No wet fur look exists.
- How many: 1; 18,660 triangles in 63 meshes (17,276 in 61 visible); drawn at scale 1.2
- What depends on its shape: Frozen body numbers above (measured lying level, with the stone showing). Eye node (0, 0.044, 0.15), hand node (0, -0.15, 0.14) where held things attach, height ashore computed from pitch (lines 214-216), waddle 0.44 m per cycle. The same builder makes the wild otters of another sea (src/eco/lobos-otters.ts:44) and a guide thumbnail (src/ui/thumbs.ts:80): split the resident off first. Owner's fixed points: no mouth, no cheeks, big black nose, drooping eyes, round seat, scarf low on the neck.
- From the sample: new
- Difficulty: large

## rakko-ishi

Lane E. Its banded stone. States: whole. Frozen: .1 x .052 x .084 with a pale band round it, standing out to x +-.0485; centred. Anchors, data: `grip`. Budget: 1000/250/40/30. Builder: src/robots/creatures.ts:155-157.

**Rakko's food and stone: urchin, crab, clam, banded stone**

- Where: foods() src/robots/creatures.ts:51-70; stone 155-157; shown 265-275; chosen at residents.ts:4263-4264
- States: Appears at the end of a dive (last fifth) and while eating; clam is turned and struck on the stone. No opened, half-eaten or broken-shell variant exists.
- How many: 1 each, one shown at a time
- What depends on its shape: Which food is shown is the world's catch (src/robots/body.ts); looks only here. Keep sizes for paws and mouth.
- From the sample: new
- Difficulty: small

**Rakko's banded stone and food (urchin, crab, clam) in the paws**

- Where: src/robots/creatures.ts:51-70 foods, :155-160 and :266-268
- States: food changes by what is eaten; stone out for cracking or held
- How many: 1 set
- What depends on its shape: The stone is visible at rest and may be part of the measured body size; freeze BODY numbers first. Owner's character trait, keep band
- From the sample: new
- Difficulty: small

## uni

Lane E. Sea urchin (food). States: whole. Frozen: test r .032, spines to 1.55 of it, .8 flat. Anchors, data: `grip`. Budget: 2000/400/60/40. Builder: src/robots/creatures.ts:51-70, src/robots/creatures.ts:57, src/robots/residents.ts.

See also `rakko-ishi`: Rakko's food and stone: urchin, crab, clam, banded stone.

**Things the residents handle in the water: urchin, crab, clam prey, and husks from the tide pool**

- Where: src/robots/creatures.ts:57 and :327; prey and tasks in src/robots/residents.ts; husks src/robots/coir-look.ts (sets for soaked and beaten husks, wet and dry)
- States: Held, opened or eaten on the back; husk wet or dry
- How many: A few at a time
- What depends on its shape: Hand and belly anchors. Wet or dry comes from the science state and must stay readable
- From the sample: new
- Difficulty: small

## kani-esa

Lane E. Red rock crab (food). States: whole. Frozen: shell .08 x .032 x .064, legs to about x .072. Anchors, data: `grip`. Budget: 2000/400/60/40. Builder: src/robots/creatures.ts:51-70, src/robots/creatures.ts:57, src/robots/residents.ts.

See also `rakko-ishi`: Rakko's food and stone: urchin, crab, clam, banded stone.

See also `uni`: Things the residents handle in the water: urchin, crab, clam prey, and husks from the tide pool.

## nimaigai

Lane E. Clam (food). States: whole. Frozen: two halves .068 x .024 x .056, at y +-.008. Anchors, data: `grip`. Budget: 1200/300/40/30. Builder: src/robots/creatures.ts:51-70, src/robots/creatures.ts:57, src/robots/residents.ts.

See also `rakko-ishi`: Rakko's food and stone: urchin, crab, clam, banded stone.

See also `uni`: Things the residents handle in the water: urchin, crab, clam prey, and husks from the tide pool.

## kamemaru

Lane F. Kamemaru: green turtle, straight face, red cheeks, two-leaf sprout; no brows. States: whole (parts). Frozen: r .48576, height .54041, step .1351; eye (0,.155,.69). Anchors, data: one per flipper, head, sprout; `eye`. Budget: 25000/8000/2000/800. Builder: src/robots/creatures.ts:536-632.

**Kamemaru (green turtle, straight face, red cheeks, two-leaf sprout)**

- Where: makeChibiTurtle('kame'), src/robots/creatures.ts:536-632, chosen at 636; shell pattern softScutes in residents.ts:113-126
- States: Heaves over sand with both flippers, basks, rests at the fire (shell lowered), sleeps on the bottom, swims, grazes seagrass in mouthfuls, rises and breathes, looks, slow nod. Sprout sways; blink. Lies along the slope of the sea floor (residents.ts:4250-4257).
- How many: 1; 13,600 triangles in 17 meshes
- What depends on its shape: Frozen body numbers above; height also decides when it lifts off the sand (residents.ts:3471) and it settles 0.075 m above the bottom (3483). Eye node (0, 0.015, 0.12). Heave 1.0 m per cycle. Blink draws Math.random (creatures.ts:628). Keep expression, red cheeks, sprout, no brows.
- From the sample: new
- Difficulty: large

## koya-hashira

Lane G. Hut post (parts 0-3). States: a, b. Frozen: 1.7 long, r .05 top .06 foot, along y, centred; carried .07019 x 1.02 x .06843 at .6. Anchors, data: `grip`. Budget: 800/250/40/30. Builder: src/robots/residents.ts:327-343.

**Hut (Dot's first shelter): 4 posts, 4 beams, 10 roof slats, 6 fence stakes**

- Where: src/robots/residents.ts:327-343 (HUT array); revealed one by one via launch :358, place task :2851, settle bump :4789
- States: 24 separate parts shown in fixed order as stats.built rises 0..24; each also appears as an outline before it is fitted, lying on the bench at 0.55 scale, in Dot's hands at 0.6 scale, and flying into place with a small scale bump. No damage or decay state. A roof counts from part 18
- How many: 1 hut, 24 meshes, 472 triangles in all (computed: post 28, beam and stake 24, slat 12)
- What depends on its shape: Freeze: part count and order, each part's origin/position/rotation, hut position and yaw 0.4 (:328), many sites are placed by atHut(). Solids use mesh.visible and world position with hard-coded radii (posts 0.07, stakes 0.05, beams and slats none), :1331. slotWorld/slotStand (:372) read the mesh matrix. lying() (:369) tests geometry.type === 'CylinderGeometry' to turn a part along the bench, so an imported geometry would lie wrongly unless this becomes a stored flag. Under-roof radius is 1.3 m in code
- From the sample: adapt
- Difficulty: medium

## koya-keta

Lane G. Hut beam (parts 4-7). States: long (1.9), short (1.5). Frozen: r .045, along y, centred (the island turns it). Anchors, data: `grip`. Budget: 800/250/40/30. Builder: src/robots/residents.ts:327-343.

See also `koya-hashira`: Hut (Dot's first shelter): 4 posts, 4 beams, 10 roof slats, 6 fence stakes.

## koya-yane

Lane G. Hut roof slat (parts 8-17). States: a, b. Frozen: 2.1 x .04 x .17, centred. Anchors, data: `grip`. Budget: 800/250/40/30. Builder: src/robots/residents.ts:327-343.

See also `koya-hashira`: Hut (Dot's first shelter): 4 posts, 4 beams, 10 roof slats, 6 fence stakes.

## koya-kui

Lane G. Hut fence stake (parts 18-23). States: whole. Frozen: .7 long, r .035/.04, along y, centred. Anchors, data: `grip`. Budget: 800/250/40/30. Builder: src/robots/residents.ts:327-343.

See also `koya-hashira`: Hut (Dot's first shelter): 4 posts, 4 beams, 10 roof slats, 6 fence stakes.

## ie-hashira

Lane G. House post (0-5). States: whole. Frozen: r .07 (foot .077), from y -.35 to 2.15 in the house; centred, along y. Anchors, data: none. Budget: 800/250/40/30. Builder: src/robots/house.ts:62-80, src/robots/residents.ts:948-953.

Measured from today's shape:

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.07507, -1.25, -0.06937 | 0.07507, 1.25, 0.077 | 28 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[0].geometry` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

**House, posts and frame (6 posts, 6 plates/ties/ridge steps, 4 braces, 8 rafters)**

- Where: src/robots/house.ts:62-80; steps :21-31; shown by drawHouse src/robots/residents.ts:948-953; placed :444-455
- States: 24 build steps in order: posts, beams, braces, rafters. Lashings are only words now, no rope is drawn; adding rope at joints is a look-only gain
- How many: 1 house, 26 meshes, 728 triangles (counted)
- What depends on its shape: parts.length must equal HOUSE_N 42 or it throws (house.ts:131). Freeze HW 1.35, HD 1.8, EAVE 2.1, OVER 0.5, posts[], door, inside (all read by placement, standing spots, shelter). Post solids radius 0.08 appear per visible part (residents.ts:1340). Eave height is about 1.6 m at the edge, residents walk beneath
- From the sample: adapt
- Difficulty: medium

## ie-keta

Lane G. Plates, ties, ridge with its two king posts (6-11). States: plate, tie, ridge. Frozen: radius at the top end, the foot 1.1 times that; plate r .06 l 3.7 and tie r .055 l 2.8, along y, centred; ridge in the house's own space: r .05 l .9 along z at y 3.45, king posts r .04 at z +-.45 from y 2.14. Anchors, data: none. Budget: 1500/400/60/40. Builder: src/robots/house.ts:62-80, src/robots/residents.ts:948-953.

Measured from today's shape:

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| plate | -0.06435, -1.85, -0.05946 | 0.06435, 1.85, 0.066 | 28 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[6].geometry` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| tie | -0.05898, -1.4, -0.05451 | 0.05898, 1.4, 0.0605 | 28 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[8].geometry` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| ridge (house space) | -0.05362, 2.14, -0.48964 | 0.05362, 3.49955, 0.494 | 84 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[11]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

See also `ie-hashira`: House, posts and frame (6 posts, 6 plates/ties/ridge steps, 4 braces, 8 rafters).

## ie-sujikai

Lane G. House brace (12-15). States: whole. Frozen: r .035 (foot .0385), l 1.2021 (.85 rise, .85 run), along y, centred. Anchors, data: none. Budget: 800/250/40/30. Builder: src/robots/house.ts:62-80, src/robots/residents.ts:948-953.

Measured from today's shape:

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.03753, -0.60104, -0.03469 | 0.03753, 0.60104, 0.0385 | 28 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[12].geometry` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

See also `ie-hashira`: House, posts and frame (6 posts, 6 plates/ties/ridge steps, 4 braces, 8 rafters).

## ie-taruki

Lane G. Rafters (16-23). States: hip, side, end. Frozen: r .035 (foot .0385, the eave end), along y, centred; lengths hip 3.2043, side and end 2.6163. Anchors, data: none. Budget: 800/250/40/30. Builder: src/robots/house.ts:62-80, src/robots/residents.ts:948-953.

Measured from today's shape:

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| hip | -0.03753, -1.60215, -0.03469 | 0.03753, 1.60215, 0.0385 | 28 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[16].geometry` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| side | -0.03753, -1.30815, -0.03469 | 0.03753, 1.30815, 0.0385 | 28 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[20].geometry` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| end | -0.03753, -1.30815, -0.03469 | 0.03753, 1.30815, 0.0385 | 28 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[22].geometry` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

See also `ie-hashira`: House, posts and frame (6 posts, 6 plates/ties/ridge steps, 4 braces, 8 rafters).

## ie-kaya

Lane G. Thatched roof, 8 courses and the cap (24-31). States: k0 to k7. Frozen: each course its own state, in the house's own space; measured boxes in the facts: k0 from y 1.512, k7 to y 3.75; a neat edge when the course above is gone; the underside is seen. Anchors, data: none. Budget: each 2500/600/60/40. Builder: src/robots/house.ts:82-102, src/robots/residents.ts:950, :1174.

Measured from today's shape (in the house's own space):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| k0 | -1.87775, 1.51225, -2.32775 | 1.87775, 2.05125, 2.32775 | 16 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[24]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| k1 | -1.702, 1.688, -2.152 | 1.702, 2.2825, 2.152 | 16 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[25]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| k2 | -1.47075, 1.91925, -1.92075 | 1.47075, 2.51375, 1.92075 | 16 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[26]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| k3 | -1.2395, 2.1505, -1.6895 | 1.2395, 2.745, 1.6895 | 16 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[27]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| k4 | -1.00825, 2.38175, -1.45825 | 1.00825, 2.97625, 1.45825 | 16 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[28]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| k5 | -0.777, 2.613, -1.227 | 0.777, 3.2075, 1.227 | 16 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[29]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| k6 | -0.54575, 2.84425, -0.99575 | 0.54575, 3.43875, 0.99575 | 16 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[30]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| k7 | -0.3145, 3.0755, -0.7645 | 0.3145, 3.75, 0.7645 | 24 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[31]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

**House thatched roof (8 courses and ridge cap)**

- Where: src/robots/house.ts:82-102; loss logic src/robots/residents.ts:950, :1174
- States: 8 courses laid from the eaves up; typhoon hides 1-3 of the courses at a time (up to 8), counted by h.lost starting from course index ROOF_N-lost, i.e. the topmost ones; relaid later. Needs a tidy open edge at every course and an underside seen from inside. A weighed-down roof changes only words, nothing is drawn
- How many: 8 meshes, 136 triangles in all, flat faces
- What depends on its shape: Freeze the 8-part split, outer envelope and eave line. No collision with the roof. Double-sided material needed. Fixed camera 06 and line-of-sight use terrain and solids, not this mesh
- From the sample: new
- Difficulty: large

## ie-kabeshita

Lane G. Bamboo lattice, 4 walls (32-35). States: back, right, front, left. Frozen: walls at x +-1.35, z +-1.8; to y 2.05; rods r .012; door on the front .9 x 1.45. Anchors, data: none. Budget: each 4000/800/60/40. Builder: src/robots/house.ts:104-128.

Measured from today's shape (in the house's own space):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| back | -1.35, 0, -1.81189 | 1.35, 2.05, -1.7868 | 560 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[32]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| right | 1.33713, 0, -1.8 | 1.36287, 2.05, 1.8 | 560 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[33]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| front | -1.35, 0, 1.78811 | 1.35, 2.05, 1.8132 | 560 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[34]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| left | -1.36287, 0, -1.8 | -1.33713, 2.05, 1.8 | 560 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[35]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

**House walls: bamboo lattice, then clay daub, with doorway**

- Where: src/robots/house.ts:104-128
- States: 4 lattice panels in order, then 4 daub panels over them; front has door 0.9 m wide by 1.45 m high. The lattice stays inside the clay. No door leaf or window exists
- How many: lattice 80 rods, 2240 triangles; daub 6 slabs, 72
- What depends on its shape: wallDots (:135) become invisible posts of radius 0.12 from the moment each lattice panel is visible, doorway left open (residents.ts:1341). Freeze wall lines, doorway and order of sides
- From the sample: new
- Difficulty: medium

## ie-kabe

Lane G. Clay daub over it, 4 walls (36-39). States: back, right, front, left. Frozen: slabs .07 thick, y -.1 to 2.1, same door. Anchors, data: none. Budget: each 1500/300/40/30. Builder: src/robots/house.ts:104-128.

Measured from today's shape (in the house's own space):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| back | -1.35, -0.1, -1.835 | 1.35, 2.1, -1.765 | 12 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[36]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| right | 1.315, -0.1, -1.8 | 1.385, 2.1, 1.8 | 12 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[37]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| front | -1.35, -0.1, 1.765 | 1.35, 2.1, 1.835 | 36 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[38]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |
| left | -1.385, -0.1, -1.8 | -1.315, 2.1, 1.8 | 12 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[39]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

See also `ie-kabeshita`: House walls: bamboo lattice, then clay daub, with doorway.

## ie-yuka

Lane G. Raised bamboo floor (40). States: whole. Frozen: in the house's own space: 16 poles r .04 l 2.4 at y .32, z -1.6 to -.325; four legs. Anchors, data: none. Budget: 4000/800/80/60. Builder: src/robots/house.ts:129-134.

Measured from today's shape (in the house's own space):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -1.2, -0.08, -1.64 | 1.2, 0.35464, -0.285 | 480 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[40]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

**House interior: raised bamboo sleeping floor and Lantern's work table**

- Where: src/robots/house.ts:129-134
- States: One step each, the last two steps. Table is bare: no tools, papers or books are drawn on it
- How many: floor 20 meshes 480 triangles; table 5 meshes 108
- What depends on its shape: No collision is registered for either, so the visual must keep its present size to avoid residents visibly passing through more than now. inside point (0.5, 0.5)
- From the sample: adapt
- Difficulty: small

## ie-dai

Lane G. Lantern's work table (41). States: whole. Frozen: in the house's own space: top .9 x .05 x .5 at (-.8, .75, 1.3), legs r .025 at +-.38, +-.2 of that. Anchors, data: `top`. Budget: 1500/400/60/40. Builder: src/robots/house.ts:129-134.

Measured from today's shape (in the house's own space):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -1.25, -0.005, 1.05 | -0.35, 0.775, 1.55 | 108 | `makeHouseLook({ wood: M, wood2: M, mk: () => M }).parts[41]` in src/robots/house.ts (M: new THREE.MeshBasicMaterial()) |

See also `ie-yuka`: House interior: raised bamboo sleeping floor and Lantern's work table.

## takezao

Lane G. Bamboo: the yard's 6 poles, the store's 4. States: yard, store. Frozen: yard 2.2 long, store 1.6 long, r .035, along x, as piled today. Anchors, data: none. Budget: 2500/600/80/60. Builder: src/robots/residents.ts:459-462, src/robots/residents.ts:783-795.

**House building yard: bamboo poles and clay heap**

- Where: src/robots/residents.ts:459-462; sizes drawHouse :951-952
- States: Hidden at zero stock; bamboo group scales 0.6-1.1 with poles in stock, clay 0.5-1.3 with kilos
- How many: 6 poles x 24 triangles; 1 heap about 100
- What depends on its shape: No collision. Scaling the group stretches texture and thickness; a count of poles would look better but must only read the same numbers
- From the sample: new
- Difficulty: small

See also `takigi`: Ground store of materials: clay lump, bamboo, reeds, limestone, coconuts, firewood, ash, coconut milk, oil jar.

## tsuchi

Lane G. Heap of clay in the yard; lump in the store. States: heap, lump. Frozen: heap r .45, .4 flat; lump r .22, .55 flat. Anchors, data: none. Budget: 1500/400/60/40. Builder: src/robots/residents.ts:459-462, src/robots/residents.ts:783-795.

See also `takezao`: House building yard: bamboo poles and clay heap.

See also `takigi`: Ground store of materials: clay lump, bamboo, reeds, limestone, coconuts, firewood, ash, coconut milk, oil jar.

## tana

Lane G. Shelf by the hut. States: whole. Frozen: top .9 x .05 x .3 at y .55; legs at x +-.4. Anchors, data: `find0` to `find3`: x -.3 + .2 i, y .66. Budget: 2000/500/60/40. Builder: src/robots/residents.ts:772-776.

See also `hyochaku`: Shelf by the hut with sea finds.

## sanbashi-ishi

Lane G. Pier: base stone. States: a, b. Frozen: r .26; origin in its middle. Anchors, data: none. Budget: 1200/300/60/40. Builder: src/robots/residents.ts:707-727, src/robots/residents.ts.

**Pier: 4 base stones, 4 posts, 8 deck planks**

- Where: src/robots/residents.ts:707-727
- States: none, surveyed (outlines), then stones, posts and planks each one by one, done. Carried parts fly from the hands into place
- How many: 16 meshes: stones 36, posts 28, planks 12 triangles
- What depends on its shape: Walking height is code: deck 1.01 m, half width 0.6, length 1.2 m per plank (G() :744); plank top must stay at 1.01. Post length depends on the seabed at each spot. Pile solids radius 0.09 (post) or 0.26 (stone) read mesh.position (:1334), so origins must stay. Wet and tide-line tint needed
- From the sample: adapt
- Difficulty: medium

**Residents' pier**

- Where: src/robots/residents.ts, about :716-727
- States: None, planned (ghost), base stones, posts, planks one by one, finished
- How many: 4 stones, 4 posts, 8 planks
- What depends on its shape: FREEZE deck height (about 0.98), post positions and number of parts: standing and mooring use the numbers. Every stage must read clearly on stream
- From the sample: new
- Difficulty: medium

## sanbashi-hashira

Lane G. Pier: post. States: whole. Frozen: r .07 top .08 foot; UNIT length along y, centred (the island stretches it to the sea floor): picture must bear it. Anchors, data: none. Budget: 800/250/40/30. Builder: src/robots/residents.ts:707-727, src/robots/residents.ts.

See also `sanbashi-ishi`: Pier: 4 base stones, 4 posts, 8 deck planks.

See also `sanbashi-ishi`: Residents' pier.

## sanbashi-ita

Lane G. Pier: deck board. States: a, b. Frozen: 1.15 x .06 x 1.3, centred; carried .575 x .06 x .39. Anchors, data: `grip`. Budget: 800/250/40/30. Builder: src/robots/residents.ts:707-727, src/robots/residents.ts.

See also `sanbashi-ishi`: Pier: 4 base stones, 4 posts, 8 deck planks.

See also `sanbashi-ishi`: Residents' pier.

## ikada

Lane G. Raft log, with its rope. States: log0 to log5. Frozen: 1.4 long, r .07/.08, along x at y .08, z -.35 + .14 i; deck height .16; rope only where a neighbour is. Anchors, data: none. Budget: each 1500/300/40/30. Builder: src/robots/residents.ts:800-826, src/robots/residents.ts, src/robots/sail-look.ts.

**Raft (6 logs)**

- Where: src/robots/residents.ts:800-826
- States: 0-6 logs; losing logs after a typhoon; on the shore or hauled 45% toward the hut; absent while at sea. The voyage itself is not drawn: Dot and the raft are hidden (:3740). Rope lashing is not drawn on it
- How many: 1 raft, 6 x 28 triangles
- What depends on its shape: No collision. Deck height 0.16 is copied in src/robots/coir-look.ts (RAFT_DECK) for mast and sail; logs run along world x. Lab stand-in raft in coir-look repeats the shape. Position draws random numbers in spot() on first laying, keep
- From the sample: adapt
- Difficulty: small

**Residents' raft with mast and sail**

- Where: src/robots/residents.ts, about :801-824; sail src/robots/sail-look.ts
- States: 0 to 6 logs, hauled up, away at sea, lost in a storm; mast and sail added later
- How many: 1 raft of 6 logs
- What depends on its shape: Log count is shown one by one from village.raft.parts; keep seat and deck height
- From the sample: new
- Difficulty: medium

## ishigaki

Lane G. Coral stone: wall, beach pile, Rakko's ring, Kamemaru's ledge. States: a, b, c, d. Frozen: r .24 before the island's own stretching (.6 to 2 upwards) and turning: no up or down. Anchors, data: none. Budget: 1200/300/60/40. Builder: src/robots/residents.ts:1056-1060, src/robots/residents.ts:1096-1105.

**Stone wall south-east of the house, and the stone pile on the beach**

- Where: src/robots/residents.ts:1056-1060 wallStone, drawWall :1088-1095, stoneMesh :1083
- States: 0-24 stones, three courses of eight, laid one by one; beach pile 0-8 stones drawn
- How many: up to 32 meshes x 36 triangles
- What depends on its shape: First course gives solids of radius 0.34 at each stone (:1342); stone origins and course height 0.4 frozen. Shapes vary by hash(i), not random. Rebuilt every change with new Mesh objects, drawing ids
- From the sample: adapt
- Difficulty: medium

**Rakko's ring of stones in the shallows, and stones round Kamemaru's ledge**

- Where: drawNest src/robots/residents.ts:1096-1105; drawLedge :1128-1141
- States: nest 0-10 stones with an entrance gap; ledge 0-6, reset when Kamemaru moves home (:4525). The ledge rock itself is only existing seabed, not a mesh
- How many: up to 16 x 36 triangles
- What depends on its shape: Nest stones are stretched vertically to reach 0.15 m above mean sea; a new stone model must take that stretch or be stacked. No solids. Seen above and below water, so both the air and the water light paths
- From the sample: adapt
- Difficulty: small

## tsubo

Lane H. Round pot: wet clay, dry, fired, cooking pot (soot), sherds, small jar of oil. States: green, dry, fired, cook, sherds, oil. Frozen: r .17, height .27, mouth r .12, on the ground; sherds within r .15; oil at .45. Anchors, data: `mouth` (0,.27,0) `cord`. Budget: 2500/600/100/80. Builder: src/robots/residents.ts:849-852, src/robots/residents.ts:854-858, :883, src/robots/residents.ts:859, src/robots/residents.ts:778-785, src/robots/residents.ts:783-795.

See also `takigi`: Pot fired in the open: fuel heaped round a glowing pot.

See also `ishi`: Oil boiling: cook pot on three stones with steam.

**Cook pot standing idle by the shelf**

- Where: src/robots/residents.ts:859, visible :874
- States: Exists once equipment eq:cook_pot is made; hidden while boiling. When hung by a cord under the eaves the pot is not drawn hanging, only the cord lot lies at site:cord-hang (src/robots/worksite-looks.ts readWorksiteLooks)
- How many: 1, 196 triangles
- What depends on its shape: No collision. Shares potGeo profile with every pot
- From the sample: new
- Difficulty: small

**Pots on the ground store: green, dry, fired, and sherds**

- Where: STORE_LOOK src/robots/residents.ts:778-785, drawStore :796-799
- States: green (dark wet clay), dry, fired, broken pieces. One mesh stands for all lots of a material. Dish, cook-pot and sealed jar forms all use the same round pot, so they cannot be told apart now
- How many: 0-1 of each kind; pot 196 triangles; 5 sherd boxes
- What depends on its shape: drawStore creates new geometry-carrying groups, meshes and materials on every call, each drawing Math.random ids; this is the most delicate look in the area. Grid slot is list order. Do not show hidden quality (cracks, porosity) that residents have not learnt
- From the sample: new
- Difficulty: medium

See also `takigi`: Ground store of materials: clay lump, bamboo, reeds, limestone, coconuts, firewood, ash, coconut milk, oil jar.

## abura-zara

Lane H. Oil lamp dish. States: whole. Frozen: r .09 top .06 foot, h .04; needs a small foot or stand of its own height as it hangs at .75 today. Anchors, data: `wick` (.05,.08,0). Budget: 1500/300/40/30. Builder: src/robots/residents.ts:2428-2448.

**Oil lamp dish with flame and halo**

- Where: drawLamp, lampTick src/robots/residents.ts:2428-2448
- States: Dish once made; flame and two halo sprites while p40x_oil_lamp runs
- How many: 1 dish, 1 flame ball, 2 sprites
- What depends on its shape: Hovers 0.75 m over the ground in the hut at (0.9, -0.9); the comment says it is on the hut's shelf board, but no such board exists in the HUT parts, so a support is needed for close views. The flame lights nothing (no shader light). Night use of the house camera depends on a lit lamp (src/main.ts:263)
- From the sample: new
- Difficulty: small

## kamado

Lane H. Fire pit: ring of nine stones, sticks. States: ring, sticks. Frozen: stones r .11 on a ring of .45; sticks .6 long; solid r .45. Anchors, data: `flame` (0,.1,0): foot of the flames, which reach y .6; the fire's light is at y .5. Budget: 4000/1000/120/100. Builder: src/robots/residents.ts:431-438, src/render/common.ts:200.

See also `maruta`: Fire pit: stone ring, sticks, flames, sparks and firelight.

## noyaki

Lane H. Fuel heaped round the pot. States: heap. Frozen: nine logs on r .22 leaning in, height about .6; room for the pot (r .19, h .30). Anchors, data: `pot` (0,0,0). Budget: 3000/700/100/80. Builder: src/robots/residents.ts:849-852.

See also `takigi`: Pot fired in the open: fuel heaped round a glowing pot.

## ashi

Lane H. Reeds, thatch bundle, tied. States: reed, thatch. Frozen: reed 1.3 long r .09 along x at y .09; thatch .24 x .9 x .24 along y, centred. Anchors, data: `grip`. Budget: 2000/500/60/40. Builder: src/robots/residents.ts:783-795, src/robots/residents.ts:463,4283, src/robots/residents.ts:4279-4286.

See also `takigi`: Ground store of materials: clay lump, bamboo, reeds, limestone, coconuts, firewood, ash, coconut milk, oil jar.

**Cut grass bundle for thatch**

- Where: src/robots/residents.ts:463,4283; cut step :3157
- States: carried in the hands only; the grass it is cut from is not drawn and leaves no mark
- How many: 1, cylinder of about 32 tris
- What depends on its shape: Carried size frozen on look/fingerprint (0.24 x 0.9 x 0.24 m). Must match the new thatch colour.
- From the sample: new
- Difficulty: small

**Things carried in the hands: shaped piece, plank, thatch bundle, stone, shell, coconut, sea find, and the piece flying into place**

- Where: src/robots/residents.ts:4279-4286 held mesh; :1297 anchor; grassGeo :463; flyer :356
- States: One mesh per resident whose geometry and material are swapped
- How many: 4 held meshes, 1 flyer
- What depends on its shape: Excluded by name from body measuring (:1313). One geometry plus one material only, so multi-material models need an adapted holder. Lantern and others without a hand float them at (0, 0.5, 0.27); needs a fix to look right close up
- From the sample: adapt
- Difficulty: medium

## sekkai

Lane H. Limestone lump; heap of ash; half shell of coconut milk. States: stone, ash, milk. Frozen: stone r .18 at y .12; ash r .12, .3 flat; milk half ball r .1, surface at y .095. Anchors, data: none. Budget: 1500/400/60/40. Builder: src/robots/residents.ts:783-795.

See also `takigi`: Ground store of materials: clay lump, bamboo, reeds, limestone, coconuts, firewood, ash, coconut milk, oil jar.

## makigoya

Lane H. Roof over the woodpile. States: whole. Frozen: posts 1.25 at (+-.6, +-.4); roof 1.5 x 1.1 at y 1.27, tilted .12; room for 15 logs. Anchors, data: none. Budget: 4000/900/100/80. Builder: src/robots/residents.ts:842-848.

See also `takigi`: Firewood pile with leaf roof.

## hamasasage

Lane H. The field's crop in look 2, decided: ハマササゲ (*Vigna marina*). It takes the place of `sakumotsu`, which look 2 no longer draws. States: sown, g12, g25, g37, g50, g60, g75, g88, g100, dry-young, dry. True size in every state: the island must not scale it. Fills a square of ±.298 about its foot, so that four of them, turned by quarter turns, stay in the plot's 1.15 m. Which state at which growth: `CROP` in src/robots/things2-table.ts. Anchors, data: none.

## sakumotsu

No longer drawn: see `hamasasage`. Lane H. The field's crop: which plant was for the owner to say (question 3 of the plan). States: seedling, leafy, flowering, ripe. Frozen: within r .25, height about .3 at full size; the fruit a part named `fruit`. Anchors, data: none. Budget: 2500/500/60/60. Builder: src/robots/residents.ts:412-418,422-427, src/robots/residents.ts:407-428.

**Crops (unnamed plant with one orange fruit)**

- Where: src/robots/residents.ts:412-418,422-427; materials :381
- States: Growth 0 to 1 over a day and a half of island time, today just scale 0.25 to 1; fruit appears only at 1. Needs seedling, leafy, flowering or swelling, and ripe stages, plus storm-flattened if wanted (flattened crops now simply vanish). Early harvest possible from 0.6 (:1746,:2889).
- How many: 4 per plot, 24 in all; a few dozen tris each (two low spheres)
- What depends on its shape: Growth is a pure read of the clock, so stages can be chosen from it with no logic change. Fruit must stay hidden until 1 because residents act on ripeness. The named child 'fruit' is read (:427). Species is never named in the code read: ask the owner before drawing a recognisable crop.
- From the sample: new
- Difficulty: medium

**Field: tilled soil plots and crops with fruit**

- Where: src/robots/residents.ts:407-428
- States: Per plot: wild (nothing), tilled soil, sown plants growing in scale 0.25 to 1 over 36 island hours, fruit shown at ripe; harvest returns to soil, a typhoon flattens. No wilted or young leaf stage exists; staged shapes can be chosen from the same growth value
- How many: 6 plots, 1 soil box (12 triangles) and 4 plants each: 24 plants, leaf ball and one fruit
- What depends on its shape: Child named 'fruit' is looked up. Plot positions and size 1.15 m frozen, plot spacing used for tasks and for forbidding grass cutting within 1.5 m (:981). The crop species is not named in this code, so its botanical shape is an open choice for the owner
- From the sample: new
- Difficulty: medium

## hatake

Lane H. Tilled soil of one plot. States: tilled, sown. Frozen: 1.15 x 1.15, about .05 high; must bear a gentle slope. Anchors, data: none. Budget: 2000/400/40/-. Builder: src/robots/residents.ts:408-420, src/robots/residents.ts:407-428.

**Field plots (soil)**

- Where: PLOTS, src/robots/residents.ts:408-420; drawField :423-429
- States: 0 wild (nothing drawn), 1 tilled (brown slab 1.15 m square), 2 sown. A typhoon flattens it back to 1 (:1179), harvest returns to 1 (:2890). No wet, half-dug or flattened look exists.
- How many: 6 plots x 12 tris
- What depends on its shape: Position, spacing and stand point (+0.8 x) are constants; state saved (:3880,:3912). Plots sit at one height and hut rotation, so furrows must tolerate a slope. No solids. Object ids made here draw Math.random: keep their number.
- From the sample: new
- Difficulty: small

See also `sakumotsu`: Field: tilled soil plots and crops with fruit.

## nendo-ike

Lane H. Clay soaking pit. States: whole. Frozen: r .25 (plan 50 cm) before scaling; rim .06; water at y .01 a part named `water`. Anchors, data: none. Budget: 2000/400/60/-. Builder: src/robots/residents.ts:2282-2292.

**Clay soaking pit under the hut roof**

- Where: drawPit src/robots/residents.ts:2282-2292
- States: Absent, then rim and muddy water disc. Dry, settled or full states exist in the science but are not drawn
- How many: 1; torus rim 240 triangles, disc 20
- What depends on its shape: Radius comes from clayPit.diameterCm (plan 50 cm, src/world/process-catalog.ts:29) so new model must scale to it. No collision; terrain is not dug, it is a decal
- From the sample: new
- Difficulty: small

## amauke

Lane H. Rain catcher: leaf funnel over three bamboo tubes. States: whole. Frozen: tubes r .07 h .7 at x -.16, 0, .16; funnel r .5, y .775 to 1.125. Anchors, data: `funnel`. Budget: 3000/700/100/80. Builder: src/robots/residents.ts:556-561.

**Rain catcher (leaf funnel over bamboo tubes)**

- Where: src/robots/residents.ts:556-561
- States: Hidden until built; the water level it holds is not shown
- How many: 3 tubes x 32 triangles, 1 cone
- What depends on its shape: Catching area and capacity are constants (0.8 m2, 20 L), not read from the mesh. No collision
- From the sample: new
- Difficulty: small

## nawa

Lane H. Yarn and rope, coiled. States: fuzzy, smooth, rope, frayed, broken. Frozen: flat coil: yarn .24 x .17, rope .31 x .26; one size whatever its length (the island scales it). Anchors, data: none. Budget: 2500/500/60/40. Builder: src/robots/coir-look.ts:127.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| yarn | -0.11567, 0.00011, -0.08519 | 0.12476, 0.00889, 0.08635 | 1960 | `strandGeo(false,'body',false,false)` in src/robots/coir-look.ts |
| rope | -0.17506, 0.00023, -0.12875 | 0.13374, 0.01777, 0.13093 | 1960 | `strandGeo(true,'body',false,false)` in src/robots/coir-look.ts |
| broken rope | -0.17506, 0.00023, -0.12875 | 0.13374, 0.01777, 0.13093 | 1862 | `strandGeo(true,'body',false,true)` in src/robots/coir-look.ts |

**Yarn and rope coils**

- Where: src/robots/coir-look.ts strandGeo
- States: yarn fuzzy, smooth; rope smooth, frayed, broken in two. Also the same coil on the raft and at the hanging place
- How many: cap 12 per look; 1960 body, 136-280 fuzz triangles
- What depends on its shape: Same coil size whatever the true length: length is hidden, so do not scale it. Plies are drawn in the shader
- From the sample: new
- Difficulty: small

## yashi-seni

Lane H. Coir bundles. States: wet, dry, wet-hung, dry-hung. Frozen: lying .42 long along x; hung ones from y .034 down to -.19, bent over y 0 (the island scales them). Anchors, data: `hang`. Budget: 2500/300/60/40. Builder: src/robots/coir-look.ts:40,175.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| wet | -0.20957, 0.00279, -0.05149 | 0.21411, 0.02712, 0.0529 | 1296 | `bundleGeo(false)` in src/robots/coir-look.ts |
| dry | -0.20968, -0.00451, -0.12123 | 0.20434, 0.06752, 0.10833 | 1296 | `bundleGeo(true)` in src/robots/coir-look.ts |
| wet-hung | -0.03624, -0.18883, -0.04414 | 0.03669, 0.03399, 0.04238 | 2592 | `hungGeo(false)` in src/robots/coir-look.ts |
| dry-hung | -0.08588, -0.1899, -0.10253 | 0.07395, 0.03379, 0.09677 | 2592 | `hungGeo(true)` in src/robots/coir-look.ts |

**Coir fibre bundles, on the ground and hung**

- Where: src/robots/coir-look.ts bundleGeo, hungGeo
- States: wet, dry; lying or hung over the rack pole; near and far versions switched at 3.5 m in the vertex shader
- How many: cap 12 per look; 1296 near / 252 far, hung 2592 / 504
- What depends on its shape: Thin ribbons shimmer: existing far version exists for that, keep an equivalent. Host mesh of sets['fiber-bundle/wet'][0] carries the onBeforeRender hook that refreshes all worksites, so do not drop it
- From the sample: new
- Difficulty: medium

## yashi-gara

Lane H. Coconut husks, soaked and beaten. States: soaked-wet, soaked-dry, beaten-wet, beaten-dry. Frozen: both .2417 x .05 x .105, long along x (the island scales them). Anchors, data: none. Budget: 2000/500/60/40. Builder: src/robots/coir-look.ts:74.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| soaked | -0.12087, 0.0035, -0.05259 | 0.12087, 0.05475, 0.05259 | 656 | `huskGeo(false)` in src/robots/coir-look.ts |
| beaten | -0.12087, 0, -0.05259 | 0.12087, 0.04921, 0.05259 | 656 | `huskGeo(true)` in src/robots/coir-look.ts |

**Coconut husks: soaked and beaten**

- Where: src/robots/coir-look.ts huskGeo
- States: wet-husk wet/dry, partial-husk wet/dry, with loose fringe near the camera only
- How many: cap 12 per look; 656 triangles, 656 plus 320 beaten
- What depends on its shape: Placed at the tide pool site, bench site and on the board. No numbers may be readable from the look
- From the sample: new
- Difficulty: small

See also `uni`: Things the residents handle in the water: urchin, crab, clam prey, and husks from the tide pool.

## tataki-dai

Lane H. Beating board, drying rack. States: board, rack. Frozen: board .6 x .28, top at y .067; rack 1.2 wide, .985 tall, pole at y .85 with .8 free (the island scales it). Anchors, data: `on`. Budget: 1500/400/60/40. Builder: src/robots/coir-look.ts:212,218.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| board | -0.3, -0.0075, -0.14 | 0.3, 0.06661, 0.14 | 108 | `boardGeo()` in src/robots/coir-look.ts |
| rack | -0.6, -0.08039, -0.04168 | 0.6, 0.90524, 0.04168 | 168 | `rackGeo()` in src/robots/coir-look.ts |

**Husk beating board and fibre drying rack**

- Where: src/robots/coir-look.ts boardGeo, rackGeo
- States: Each appears once first used; things lie on or hang from them
- How many: 1 each; 108 and 168 triangles
- What depends on its shape: Board top 0.067 m, rack pole 0.85 m and 0.8 m usable span are in the ON table. No collision registered
- From the sample: adapt
- Difficulty: small

## ho

Lane H. Sail mat. States: weaving, done, torn, furled. Frozen: 1.25 (x) x 1.6 (z) spread; `done` is the roll, 1.25 x .15 x .15; furled stands along y. Anchors, data: `tie`. Budget: 3000/700/80/60. Builder: src/robots/sail-look.ts:92.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| weaving | -0.7652, -0.00199, -0.8 | 0.74844, 0.01391, 0.9077 | 1968 | `matGeo('weaving')` in src/robots/sail-look.ts |
| done | -0.625, 0, -0.075 | 0.625, 0.15, 0.075 | 1000 | `matGeo('done')` in src/robots/sail-look.ts |
| torn | -0.625, -0.002, -0.8 | 0.625, 0.02233, 0.8 | 1614 | `matGeo('torn')` in src/robots/sail-look.ts |

**Sail mat**

- Where: src/robots/sail-look.ts matGeo; drawn by src/robots/coir-look.ts makeCoirLook, aboard()
- States: weaving (62% woven with loose strips), done (rolled and tied), torn (rip and frayed edge); furled upright on the rigged raft. An unfurled set sail is never shown
- How many: usually 1, cap 12; 1968 / 1000 / 1614 triangles
- What depends on its shape: Size 1.25 x 1.6 m from SAIL_SIZE. Drawn inside quiet() so it draws no world random numbers: the safe pattern to copy. Stage of weaving must stay one fixed picture, since progress is a hidden number
- From the sample: new
- Difficulty: medium

See also `ikada`: Residents' raft with mast and sail.

## hobashira

Lane H. Bamboo mast. States: cut, broken. Frozen: 2.5 long along x, centred. Anchors, data: none. Budget: 2000/400/40/30. Builder: src/robots/sail-look.ts:163.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| cut | -1.25, -0.0025, -0.03101 | 1.25, 0.0625, 0.033 | 1134 | `mastGeo('cut')` in src/robots/sail-look.ts |
| broken | -1.25, -0.0025, -0.03101 | 1.24026, 0.0625, 0.57658 | 1134 | `mastGeo('broken')` in src/robots/sail-look.ts |

**Bamboo mast**

- Where: src/robots/sail-look.ts mastGeo; src/robots/coir-look.ts aboard()
- States: cut (whole), broken (two splintered pieces); lying by the bench, lying aboard, stood upright when rigged
- How many: usually 1; 1134 triangles
- What depends on its shape: Length 2.5 m; turned about its own middle when stood; no collision. No stay ropes are drawn
- From the sample: new
- Difficulty: small

See also `ikada`: Residents' raft with mast and sail.

## tsunomegani

Lane I. Horned ghost crab. States: whole. Frozen: body .045 wide, .15 across the legs; feet at y 0, front +z; burrow depth .06. Anchors, data: data of today's shader: part, leg, root, tip. Budget: 1700/400/-/40. Builder: src/ocean/crab.ts:88,103-137.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.07526, 0.00033, -0.019 | 0.07523, 0.04202, 0.0388 | 1688 | `ghostGeo()` in src/ocean/crab.ts |

**Horned ghost crab**

- Where: geometry src/ocean/crab.ts:103-137, material 176-, drawing 230-262; life src/eco/crabs.ts:50-; attached at src/ocean/build.ts:539
- States: Night only: comes up out of its burrow, stands, runs sideways, eyes up or laid down, flees lights and sinks. Fewer on cold or rainy nights. Legs fold when farther than 5 m.
- How many: up to 14 lives, at most 16 drawn; 1,688 triangles each, body about 4.5 cm wide
- What depends on its shape: Life positions do not read the mesh and use their own fixed random stream, not the island's. Keep feet at y 0, head +z, burrow depth 0.06, and per-vertex part, leg, root and tip data for the movement shader, or replace them together. Geometry is built inside quiet() so no island draws are used: keep that.
- From the sample: new
- Difficulty: medium

**Night beach crabs, coconut crab and burrows**

- Where: makeCrabLook src/ocean/crab.ts:230, makeBurrowLook :267; behaviour src/eco/crab-host.ts
- States: Night only; walk, stop, hide; open burrows
- How many: 16 slots each at 1,688 and 2,744 triangles; 24 burrow slots at 2 triangles
- What depends on its shape: Legs posed by attributes; feet at height 0. At the edge of this area: check it is not counted twice with land animals
- From the sample: new
- Difficulty: medium

## yashigani

Lane I. Coconut crab. States: whole. Frozen: shell .10, .50 across the legs; feet at y 0; den depth .17. Anchors, data: same. Budget: 2800/700/-/60. Builder: src/ocean/crab.ts:119,141-170.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.25108, 0.00022, -0.079 | 0.25108, 0.10125, 0.26017 | 2744 | `coconutGeo()` in src/ocean/crab.ts |

**Coconut crab**

- Where: geometry src/ocean/crab.ts:141-170; life src/eco/crabs.ts:78-83, climbing 155-168 and onTrunk
- States: Later at night: out of its den at a pandanus root, nose up; walks slowly; climbs up and down the trunk; goes back at a light or before dawn. Colours vary from purple-brown to rust.
- How many: up to 2; 2,744 triangles each, shell about 10 cm
- What depends on its shape: Climbing follows the DRAWN pandanus trunk line (foot, top, radii from ocean/shore.ts trunks): new pandanus must keep or export the same trunk lines. Keep feet at y 0 and den depth 0.17.
- From the sample: new
- Difficulty: medium

See also `tsunomegani`: Night beach crabs, coconut crab and burrows.

## kani-ana

Lane I. Burrow mouths of both crabs, the den at the foot of a pandanus. States: ghost, coconut. Frozen: today a flat darkening of the sand: mouth about .04 across, thrown sand to z .11; `coconut` is drawn at 3 times that by the island (mouth about .14), without thrown sand; both in the unit size, .85 to 1.15 by burrow; origin in the middle of the mouth. Anchors, data: none. Budget: 200/60/-/-. Builder: src/ocean/crab.ts:264-311.

**Burrow mouths and dens**

- Where: src/ocean/crab.ts:264-311 (makeBurrowLook); positions src/eco/crabs.ts
- States: Always there, day and night: ghost-crab hole with thrown-out sand; coconut-crab den three times larger, no thrown sand. Fades with distance (9-14 m, dens three times that).
- How many: up to 14 + 2; one plane of 2 triangles each
- What depends on its shape: Positions fixed by land height and open sand. A flat darkening of the sand: must be redone to match the new sand material.
- From the sample: new
- Difficulty: small

**Coconut crab den at the foot of a pandanus**

- Where: makeBurrowLook, src/ocean/crab.ts:267-300; called for in src/eco/crabs.ts:153
- States: ghost crab burrow (4 cm, with thrown-out sand) and coconut crab den (14 cm, by day too); fades out at 9-14 m
- How many: up to 24 flat decals of 2 tris
- What depends on its shape: Multiplied over the sand, so it changes with the new sand; positions come from the pandanus trunk line
- From the sample: new
- Difficulty: small

## ajisashi

Lane I. Black-naped and roseate tern (one shape). States: whole. Frozen: wing span 1, front +z. Anchors, data: wing, fold, tail, feet data. Budget: 2500/600/120/60. Builder: src/ocean/seabird.ts:38-43,89.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.5, -0.02824, -0.2671 | 0.5, 0.03176, 0.152 | 2480 | `seabirdGeometry('tern')` in src/ocean/seabird.ts |

**Black-naped terns and roseate terns**

- Where: src/ocean/seabird.ts:68- (form 38-43, geometry), flight src/eco/birds.ts:64-; list in src/data/locations.ts, birds of 'kayama' (line 416 onward), attached at src/ocean/build.ts:963
- States: Glide, flap in bursts, bank, hover over water, dip and snatch, take-off run, land. Neither rests on water by design (rest 0). No perched-on-land, nesting or seasonal version exists, though the notes describe summer breeding. A caught fish: I saw a 'carrying' state but found no fish mesh for it.
- How many: 12 + 8; one shared tern shape, 2,480 triangles each, spans 0.62 and 0.76 m
- What depends on its shape: Flight does not read the mesh, but uses the shared random stream R() for placing: change nothing in birds.ts. Wingspan 1, head +z, and the per-vertex wing, fold, tail and feet data drive all poses in the shader. Shape is shared with the other seas.
- From the sample: new
- Difficulty: medium

**Seabirds: black-naped tern, roseate tern, brown booby**

- Where: src/eco/birds.ts:71; model src/ocean/seabird.ts; list src/data/locations.ts, about :434-437
- States: Fly, glide, plunge, rest on the water, carry fish
- How many: 12, 8 and 3; 2,480 triangles each
- What depends on its shape: Wings fold in the shader (aK, aFold, aFly, aFly2); resting height uses the swell
- From the sample: new
- Difficulty: medium

## katsuodori

Lane I. Brown booby. States: whole. Frozen: wing span 1; the folded shape is the data `aFold`. Anchors, data: same. Budget: 2500/600/120/60. Builder: src/ocean/seabird.ts:32-37,89.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.5, -0.037, -0.3227 | 0.5, 0.0386, 0.204 | 2480 | `seabirdGeometry('booby')` in src/ocean/seabird.ts |

**Brown booby**

- Where: src/ocean/seabird.ts:32-37 (form); flight src/eco/birds.ts; list in src/data/locations.ts, birds of 'kayama'
- States: Soar, plunge with wings swept back, chase under water, pop up, rest on the water with folded wings, take off running
- How many: 3; 2,480 triangles each, span 1.4 m
- What depends on its shape: As the terns. The folded resting shape is separate per-vertex data (aFold) and must be remade.
- From the sample: new
- Difficulty: medium

See also `ajisashi`: Seabirds: black-naped tern, roseate tern, brown booby.

## sango-eda

Lane J. Branching corals. States: staghorn, corymbose, thicket. Frozen: stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json`. Anchors, data: aTip, aSeed, colour where it sways. Budget: near 7000; mid as today's light one. Builder: src/ocean/models.ts:37,371-381.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| staghorn, light | -0.60767, -0.03169, -0.51427 | 0.42787, 0.94073, 0.71189 | 620 | `CORAL_GEO.branch[0]` in src/ocean/models.ts |
| corymbose, light | -0.5, 0, -0.47553 | 0.5, 0.28243, 0.47553 | 320 | `CORAL_GEO.branch[1]` in src/ocean/models.ts |
| thicket, light | -0.8236, -0.02891, -0.84416 | 0.78668, 0.58117, 0.92914 | 651 | `CORAL_GEO.branch[2]` in src/ocean/models.ts |
| staghorn, near | -0.791, -0.02314, -0.76637 | 0.57502, 0.94065, 0.67693 | 7329 | `CORAL_GEO_HI.branch[0]` in src/ocean/models.ts |
| corymbose, near | -0.5, 0, -0.5 | 0.5, 0.3223, 0.5 | 7360 | `CORAL_GEO_HI.branch[1]` in src/ocean/models.ts |
| thicket, near | -0.82201, -0.02457, -0.77445 | 0.89452, 0.51451, 0.86706 | 9750 | `CORAL_GEO_HI.branch[2]` in src/ocean/models.ts |

**Branching corals (staghorn, corymbose, thicket)**

- Where: CORAL_GEO.branch and CORAL_GEO_HI.branch, src/ocean/models.ts, about :371-381; placement src/ocean/build.ts, about :389-475
- States: Two detail levels, swapped by distance; five colour sets plus thicket colours; exposed and wet at low tide. No growth or bleaching states found. More are added as the camera moves
- How many: First build: 724, 1,305 and 4,499. Low detail 620, 320 and 651 triangles; high 7,329, 7,360 and 9,750
- What depends on its shape: FREEZE coralTop (build.ts:172), used by fitUnder :191 and clearOfRocks :635, and profileOf/bodyOf (src/ocean/substrate.ts): they read the geometry itself to decide placement. Keep the old geometry as hidden numbers. High detail is already heavy: cap new triangle counts
- From the sample: new
- Difficulty: large

## sango-taku

Lane J. Table coral. States: table. Frozen: stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json`. Anchors, data: aTip, aSeed, colour where it sways. Budget: near 1056; mid as today's light one. Builder: src/ocean/models.ts:67,173.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| table, light | -1.06642, 0, -0.96857 | 1.03366, 0.545, 1.03839 | 252 | `CORAL_GEO.table[0]` in src/ocean/models.ts |
| table, near | -1.06449, 0, -0.9997 | 1.05676, 0.54406, 1.07867 | 1056 | `CORAL_GEO_HI.table[0]` in src/ocean/models.ts |

**Table coral**

- Where: CORAL_GEO.table, src/ocean/models.ts, about :373
- States: Two detail levels; exposed and wet at low tide
- How many: 371 in the first build; 252 low, 1,056 high
- What depends on its shape: Same frozen numbers as branching corals; its wide plate matters for overlap and for fish shelter
- From the sample: new
- Difficulty: medium

## sango-katamari

Lane J. Massive corals. States: brain, porites. Frozen: stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json`. Anchors, data: aTip, aSeed, colour where it sways. Budget: near 2400; mid as today's light one. Builder: src/ocean/models.ts:81,188,202.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| brain, light | -1.01743, 0, -0.98752 | 1.02782, 0.73141, 1.02607 | 598 | `CORAL_GEO.brain[0]` in src/ocean/models.ts |
| porites, light | -0.89095, 0, -1.21607 | 1.10261, 1.01998, 1.16305 | 374 | `CORAL_GEO.brain[1]` in src/ocean/models.ts |
| brain, near | -1.02008, 0, -1.00242 | 1.03308, 0.73227, 1.04007 | 2408 | `CORAL_GEO_HI.brain[0]` in src/ocean/models.ts |
| porites, near | -0.89087, 0, -1.24301 | 1.12675, 1.03686, 1.15939 | 2408 | `CORAL_GEO_HI.brain[1]` in src/ocean/models.ts |

**Massive corals (brain dome, Porites / microatoll)**

- Where: CORAL_GEO.brain, src/ocean/models.ts, about :373
- States: Two detail levels; exposed and wet at low tide
- How many: 444 domes and 292 Porites; low 598 and 374, high 2,408 each
- What depends on its shape: Same frozen numbers as branching corals
- From the sample: new
- Difficulty: medium

## sango-yawaraka

Lane J. Soft corals. States: fan-a, fan-b, leather, finger, tree. Frozen: stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json`. Anchors, data: aTip, aSeed, colour where it sways. Budget: near 3000; mid as today's light one. Builder: src/ocean/models.ts:220,243,261,275.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| fan a | -0.98536, 0, -0.05 | 1.01988, 1.15929, 0.07482 | 600 | `CORAL_GEO.fan[0]` in src/ocean/models.ts |
| fan b | -0.97098, 0, -0.05 | 1.03175, 1.18329, 0.07774 | 600 | `CORAL_GEO.fan[1]` in src/ocean/models.ts |
| leather | -0.53183, 0, -0.54512 | 0.57933, 0.62637, 0.57434 | 1008 | `CORAL_GEO.mushroom[0]` in src/ocean/models.ts |
| finger | -0.4, 0, -0.43382 | 0.40178, 0.45597, 0.45127 | 3168 | `CORAL_GEO.mushroom[1]` in src/ocean/models.ts |
| tree | -0.09528, 0, -0.13251 | 0.41217, 0.80373, 0.38179 | 3102 | `CORAL_GEO.mushroom[2]` in src/ocean/models.ts |

**Soft corals (leather, finger leather, tree type)**

- Where: CORAL_GEO.mushroom, src/ocean/models.ts, about :374
- States: Sway with current and swell; one detail level only
- How many: 139, 129 and 34; 1,008, 3,168 and 3,102 triangles
- What depends on its shape: Same frozen numbers. Keep the aTip, aSeed and colour attributes for the sway
- From the sample: new
- Difficulty: medium

## isoginchaku

Lane J. Sea anemone. States: whole. Frozen: stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json`. Anchors, data: aTip, aSeed, colour where it sways. Budget: near 9000, less is better; mid as today's light one. Builder: src/ocean/models.ts:332.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.45451, 0, -0.41617 | 0.46136, 0.39808, 0.43638 | 9160 | `CORAL_GEO.anemone[0]` in src/ocean/models.ts |

**Sea anemones**

- Where: src/ocean/build.ts, about :480-491; geometry anemoneGeo, src/ocean/models.ts
- States: Tentacles curl and breathe
- How many: The site asks for 26, but the headless build placed only 2; 9,160 triangles each
- What depends on its shape: FREEZE the clownfish anchor (ground height + 0.28 x size) and placement
- From the sample: new
- Difficulty: small

## shako

Lane J. Giant clam. States: whole (4 mantle colours by tint). Frozen: stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json`. Anchors, data: aTip, aSeed, colour where it sways. Budget: near 530; mid as today's light one. Builder: src/ocean/models.ts:353.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.5, -0.09, -0.28422 | 0.5, 0.246, 0.28422 | 528 | `CORAL_GEO.clam[0]` in src/ocean/models.ts |

**Giant clams (small, set in rock)**

- Where: CORAL_GEO.clam, src/ocean/models.ts, about :374; sizes 0.2-0.34, src/data/locations.ts (kayama)
- States: Four mantle colours; no opening or closing seen in the shader lines read
- How many: 283; 528 triangles
- What depends on its shape: Same placement numbers as corals
- From the sample: new
- Difficulty: small

## umi-iwa

Lane J. Undersea rocks. States: boulder, angular, slab, pinnacle, pitted, rubble, ledge. Frozen: today's rocks stay as unseen numbers: keep within 2 cm of their outline where corals sit. Anchors, data: none. Budget: near 1500; mid 320, 180, 80 as today. Builder: src/ocean/build.ts:1057.

**Underwater rocks (boulder, angular, slab, pinnacle, pitted, rubble, ledges)**

- Where: rockPrototype, src/ocean/build.ts:1057; placement about :770-945
- States: Submerged, exposed and wet at low tide; more added as the camera moves
- How many: About 2,200 in the first build: 939 at 320 triangles, 881 at 180, 380 at 80
- What depends on its shape: FREEZE the old shapes: rockTop (build.ts:626) casts rays on the rock geometry to seat corals, and footprints feed T.top for fish, turtles, residents and drone. Keep old rocks as hidden colliders and make the new ones stay close to the same outline. The sample's rocks are shore rocks
- From the sample: adapt
- Difficulty: large

## umi-kakera

Lane J. Broken coral, bivalve and cone shells on the sea floor. States: stick, plate, bivalve, cone. Frozen: as measured. Anchors, data: none. Budget: 150/60/-/-. Builder: src/ocean/build.ts:1102-1121.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| stick | -0.10038, -0.00435, -0.05248 | 0.12861, 0.08293, 0.02193 | 176 | `fragmentGeo(3)` in src/ocean/build.ts |
| bivalve | -0.025, 0, -0.021 | 0.025, 0.00974, 0.021 | 176 | `bivalveGeo()` in src/ocean/build.ts |
| cone | -0.0275, -0.00112, -0.018 | 0.0275, 0.03312, 0.018 | 60 | `coneShellGeo()` in src/ocean/build.ts |

**Seabed litter: broken coral, bivalve shells, cone shells**

- Where: src/ocean/build.ts, about :560-625; shapes about :1105-1140
- States: One look each
- How many: 2,345 and 1,800 coral pieces (136 and 156 triangles), 900 bivalves (176), 600 cones (60)
- What depends on its shape: No collision found; FREEZE the order of random draws in placement
- From the sample: new
- Difficulty: small

## namako-hitode

Lane J. Sea cucumber, blue starfish. States: cucumber, star. Frozen: as measured. Anchors, data: none. Budget: 600/120/-/-. Builder: src/ocean/build.ts:1122-1138.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| cucumber | -0.165, 0.005, -0.05827 | 0.165, 0.071, 0.03542 | 260 | `cucumberGeo(3)` in src/ocean/build.ts |
| star | -0.10852, 0, -0.12758 | 0.13414, 0.028, 0.12758 | 116 | `starfishGeo()` in src/ocean/build.ts |

**Sea cucumbers and blue starfish**

- Where: src/ocean/build.ts, about :560-625
- States: One look each, still
- How many: 90 at 260 triangles; 70 at 116
- What depends on its shape: No collision found; keep random draws
- From the sample: new
- Difficulty: small

## sakana

Lane J. Reef fish, 14 kinds; the mucus cocoon of the sleeping parrotfish. States: one a kind, cocoon. Frozen: each its length and axis. Anchors, data: aFin aSwim aBend aAge aHide. Budget: 2900/356/-/-. Builder: src/ocean/models.ts:825,908, src/eco/fish.ts:122.

**Reef fish (14 species): clownfish, green chromis, humbug, scissortail sergeant, sergeant major, Moorish idol, threadfin butterflyfish, bannerfish, striped large-eye bream, five-lined cardinalfish, soldierfish, yellowfin goatfish, blue-barred parrotfish, emperor angelfish**

- Where: src/eco/fish.ts, src/eco/shoal.ts; geometry src/ocean/models.ts, about :825 and :909; finer near copy src/ocean/bony.ts; species src/data/locations.ts:436-446 and :828
- States: Swim, turn, hide, day and night habits, age variation; parrotfish has a mucus cocoon at night (cocoon mesh, up to 12, 396 triangles)
- How many: Chromis 360, cardinalfish 96, humbug 81, sergeant major 80, large-eye bream 78, scissortail 70, goatfish 66, soldierfish 21, others 2-12. About 356 triangles far, about 2,900 for up to 16 near
- What depends on its shape: Movement runs on the CPU and in the shader through aFin, aSwim, aBend, aAge and aHide: a new body must carry the same attributes, length and axis. Patterns are per species
- From the sample: new
- Difficulty: large

## oogata-gyo

Lane J. Triggerfish, grouper, reef shark, barracuda, remora. States: one a kind. Frozen: length, outline (the remora sits on them). Anchors, data: as the fish. Budget: 7500/1500/300/-. Builder: src/ocean/bony.ts:272, src/ocean/models.ts:628, src/eco/riders.ts:17.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| reef shark | -0.27996, -0.10546, -0.7908 | 0.27996, 0.18197, 0.47 | 3541 | `sharkGeometry('reef')` in src/ocean/models.ts |

**Large fish: titan triggerfish, coral grouper, blacktip reef shark, great barracuda, and the remora**

- Where: src/ocean/bony.ts and src/ocean/models.ts (sharks are lofted there); placement src/eco/fish.ts; remora src/eco/riders.ts:72
- States: Roam, hunt, hide; remora may ride a turtle or a shark
- How many: 1, 2, 4 and 1; 7,280, 7,646, 3,541 and 7,332 triangles. Remora: 3 slots, 356 triangles
- What depends on its shape: Same swim attributes; the remora's seat depends on the host's body, so keep host size and outline
- From the sample: new
- Difficulty: medium

## utsubo

Lane J. Moray with the mouth of its hole, sea kraits. States: moray, krait, krait2, hole. Frozen: moray, straight: 1 long along y, .0242 x .028; `hole` flat, x +-1.8 by y +-1.5 with a ragged edge, facing z (the island scales it by .075 of the moray's length); kraits: see the code. Anchors, data: aS aA aM. Budget: 2400/600/-/-. Builder: src/eco/critters.ts:261.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| moray (straight) | -0.01212, 0, -0.014 | 0.01212, 1, 0.014 | 132 | `eelGeo()` in src/ocean/models.ts |

**Moray and sea snakes (white-mouth moray, banded sea krait, a second sea krait)**

- Where: src/eco/critters.ts:261; species src/data/locations.ts:717
- States: Moray in its hole with moving mouth; snakes swim and come up
- How many: Asked for: 4 morays, 2 and 1 snakes. The headless build gave 3 animals in 2 meshes, 2,410 triangles each; which species these were was not checked
- What depends on its shape: Body is bent in the shader (aS, aA, aM); moray holes are found from T.drawn, which must be frozen
- From the sample: new
- Difficulty: medium

## madara-ei

Lane J. Spotted eagle ray. States: whole. Frozen: 2 across in the file, tail to z -2.66; the island scales it to 1.3-2.2 m. Anchors, data: aPart aUp aRay. Budget: 9000/2000/300/-. Builder: src/eco/eaglerays.ts:21, src/ocean/eagleray.ts.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -1, -0.05794, -2.66 | 1, 0.11248, 0.55 | 13136 | `EAGLERAY_GEO` in src/ocean/eagleray.ts |

**Spotted eagle rays**

- Where: src/eco/eaglerays.ts:21; geometry src/ocean/eagleray.ts; spec src/data/locations.ts:745
- States: Fly in small lines, flap, turn
- How many: 2 groups of 1-3 (14 slots), 13,136 triangles each
- What depends on its shape: Shader needs aPart, aUp, aRay; spans 1.3-2.2 m used in spacing
- From the sample: new
- Difficulty: medium

## manta

Lane J. Manta. States: whole. Frozen: as measured. Anchors, data: its wing and mouth data. Budget: 9000/2000/300/-. Builder: src/eco/events.ts:139, src/data/locations.ts:449, src/eco/events.ts:425-447, src/ocean/manta.ts.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -1, -0.059, -1.15 | 1, 0.112, 0.467 | 11686 | `MANTA_GEO` in src/ocean/manta.ts |

**Reef manta pass (rare)**

- Where: src/eco/events.ts:139 and about :455-478; mantaPass src/data/locations.ts:449
- States: Chance 0.3-0.5 by month; two or three in a line in February to April
- How many: 1 mesh made at start; 11,686 triangles
- What depends on its shape: Wing beat and mouth fins posed by attributes; path and timing are logic
- From the sample: new
- Difficulty: medium

**Manta passing outside the reef (seen from above or by lamp)**

- Where: src/eco/events.ts:425-447; geometry src/ocean/manta.ts via models.ts:1880
- States: Seasonal: some days, daylight only; February to April sometimes 2-3 in a line. Not resident here (kayama has no animals.manta).
- How many: 1-3, not counted for triangles
- What depends on its shape: Its own passing line; uses R(). Under-water look: stage 8.
- From the sample: new
- Difficulty: medium

## umigame

Lane J. Green turtle of the lagoon. States: whole (flippers apart). Frozen: 1.6 x .33 x 1.37 with flippers spread; rests at .065 of its size. Anchors, data: one per flipper; the remora's seat. Budget: 12000/3000/500/-. Builder: src/ocean/models.ts:1602,1862.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.8, -0.073, -0.62 | 0.8, 0.25673, 0.75 | 12879 | `(t => t.group ?? t.g ?? t.root ?? t.mesh ?? Object.values(t).find(v => v && v.isObject3D))(makeTurtle('green'))` in src/ocean/models.ts |

**Green turtles**

- Where: makeTurtle, src/ocean/models.ts, about :1862; behaviour src/eco/animals.ts; made at src/ocean/build.ts:946
- States: Travel, graze, rest under ledges, rise to breathe; soft shade on the sand
- How many: 2; body 10,564 triangles plus flippers of 360 each
- What depends on its shape: Separate flipper parts are posed by code; keep pivots, size and the remora's seat
- From the sample: new
- Difficulty: medium

**Wild green turtles of the lagoon**

- Where: makeTurtle, src/ocean/models.ts:1862-1876; behaviour src/eco/animals.ts:60-; added at src/ocean/build.ts:946; count 2 in kayama's animals in src/data/locations.ts
- States: Travel, graze, breathe at the surface, rest under coral, flee the camera. Random barnacles per animal. They never come ashore: no hauling out, nesting or hatchlings in the code I read.
- How many: 2; 12,144 triangles, 6 meshes each (barnacle count varies)
- What depends on its shape: Size, barnacle seed and start time draw random numbers while building (models.ts:1869, 1875; build.ts:946): keep the draws. Resting height uses 0.065 x size. Mostly seen under water, so belongs with stage 8; shares its builder with the other seas.
- From the sample: new
- Difficulty: medium

## tako

Lane J. Day octopus. States: whole. Frozen: as measured. Anchors, data: aPart aArm aT. Budget: 12000/3000/400/-. Builder: src/eco/octopus.ts:23,225-233.

Measured from today's shape (its own units, before the island scales it):

| state | min x, y, z | max x, y, z | triangles today | how |
|---|---|---|---|---|
| whole | -0.22366, 0, -0.46315 | 0.21872, 1, 0.15026 | 13216 | `octopusGeometry()` in src/eco/octopus.ts |

**Day octopus**

- Where: src/eco/octopus.ts:225-233
- States: Colour and texture changes, den, walking, jetting, ink
- How many: 1; 13,216 triangles
- What depends on its shape: Eight arms are posed in the shader (aPart, aArm, aT); keep these attributes
- From the sample: new
- Difficulty: medium

# Everything else on the island

Not given out in the lanes; kept here so that nothing is lost.

**Shared rule for all four residents: collision body, seeing height, saved photo eye, random draws**

- Where: src/robots/residents.ts:1301-1317 (BODY measured from the drawn model); used at 806, 1841, 3229, 3279-3283, 3471, 3806; eye 4152-4166; photo record 2920-2922; model build 1282-1300
- States: Measured once at start, in the un-posed state, visible meshes only (light beam and held item left out). Dot carrying a log widens to r 0.38 (line 1317).
- How many: 4 residents, 67,348 triangles in 154 meshes including hidden parts (my own count from the kits; excludes the beam cone and the item held)
- What depends on its shape: FREEZE as numbers before any mesh changes (measured by running the kits with the same box rule): dot r 0.1898, height 1.1770, step 0.3884; lantern r 0.3741, height 0.8339, step 0.2752; kame r 0.4858, height 0.5404, step 0.1351; rakko (scale 1.2) r 0.3897, height 0.4260, step 0.1065. These drive paths, obstacle checks, standing spots, what a resident sees (eye at height x 0.85, line 1841) and Kamemaru's lift into the water (3471). The model's own eye node feeds sense(): point of view, plant see-through, and the eye position SAVED in photo records, so eye-node positions must stay. Building each model also consumes Math.random through three.js ids: 464 (dot), 384 (lantern), 524 (rakko), 184 (kame) draws, materials excluded. Dot and Kamemaru also draw Math.random while blinking or glancing when the camera is within 160 m. New models must reproduce these draws (the repo already does this with sameDraws, 383-386) or the island's days change.
- From the sample: new
- Difficulty: medium

**Residents' night lights: cones and ground pools**

- Where: src/robots/residents.ts:173-184, 1294-1296, 4229-4242; ground pool in residentLights(), src/render/common.ts:177-187
- States: Fade in after dark for the two robots only, off while asleep; Lantern's moves to the next foothold when testing the ground. Kamemaru and Rakko have cone meshes and colours but are always off (line 4233).
- How many: 4 open cones (20 sides), 2 ever visible; 4 light slots in the shader
- What depends on its shape: The light positions, strengths and radii also frighten the crabs (src/eco/crab-host.ts), so change only how they are shaded, not the uLights/uLightR values. Beam is excluded from the body measurement by being additive: keep excluded.
- From the sample: new
- Difficulty: medium

**Soft shade under Kamemaru on the sea floor**

- Where: src/robots/residents.ts:3178-3180, 4258-4260
- States: Only when settled under water; made for all four but shown only for Kamemaru
- How many: 4 planes (2 triangles each), 1 ever visible
- What depends on its shape: None. Remove only if real shadows reach under water, which the plan does not cover before stage 8.
- From the sample: new
- Difficulty: small

**Work effects tied to Dot's movements: shavings, flying piece, outline of the next piece, log turning into a piece on the bench**

- Where: src/robots/residents.ts:352-368, 4745-4787
- States: Shavings at each plane stroke; a finished piece lifts from the hands into place with a small bump; pale wireframe of the next hut piece
- How many: up to 24 shavings; 1 each of the rest
- What depends on its shape: Shavings draw Math.random per stroke and only when Dot is drawn: keep count, order and condition. They read hut-part geometry type ('CylinderGeometry', line 368) to lay pieces flat: a replaced mesh breaks this test, so store the orientation instead.
- From the sample: adapt
- Difficulty: small

**Aiming ring on the ground for the watched resident**

- Where: src/robots/residents.ts:4365-4367, 4789-4799
- States: Shown while the watched one walks to certain tasks; coloured per resident; pulses
- How many: 1 ring
- What depends on its shape: None. A screen aid rather than an island object: keep, restyle or hide is the owner's choice.
- From the sample: new
- Difficulty: small

**Filming drone with number tag**

- Where: makeDrone, src/ocean/drone.ts:38-; placed src/main.ts:1395-1430; number set at 1414
- States: Propellers spin with speed, lamp lit; tag number 01-04 for the watched resident, 13 otherwise. Shown only in the 'drone in frame' view.
- How many: 1; 5,430 triangles in 4 meshes
- What depends on its shape: The lamp position is computed from the model (0, 0.02, 0.24) and the lamp frightens crabs (crab-host.ts:62). Not an island object, but visible: ask whether it is in scope.
- From the sample: new
- Difficulty: small

**Forest tree coming down (felling animation)**

- Where: fallFrom, src/robots/residents.ts:902-912; animation :4729-4732
- States: rigid fall about the foot 2.6 s, removed after 4 s; logs then appear along the fall (:3081). Always uses variant 0 of the kind, turned to a fixed angle (forest.ts:313), so a felled variant-1 tree changes shape as it starts to fall. No lying trunk remains.
- How many: 1 at a time, 2,776-5,660 tris
- What depends on its shape: sameDraws(11) (:906) must stay. Skipped entirely when catching up fast (:3080). Needs the high shape loaded even when the tree stood in the far cells.
- From the sample: adapt
- Difficulty: medium

**Forest from afar: canopy surface and its clearings**

- Where: src/ocean/shore.ts:154-222; stepping aside for near trees :174, uNear set :419
- States: solid leaf skin beyond the tree radius (50/60/70/85/100 m by tier, main.ts:3981); opened over felled ground (last 16 clearings only, :381, so older holes close again when seen from afar); opened above a watched resident (uCut); wind; seen from beneath
- How many: 2 meshes: 46,832 + 76,388 tris
- What depends on its shape: T.over reads top() (:225), which the drones and camera use to stay above trees (live/fleet.ts:43,100; main.ts:292,1201,1290), and forest tree heights read top() too (forest.ts:259). Freeze top() and crowns(); change only the shader or a separate draw mesh. Colours must match the new trees at the seam. The sample has nothing at this scale.
- From the sample: new
- Difficulty: large

**モクマオウ (casuarina), Earth's Kayama only**

- Where: casuarinaGeo, src/ocean/shore.ts:478-502; skipped in Dot's world :290
- States: one shape, 7-12 m; hanging twig curtains; wind; ghosted. Never seen in the residents' world; only in the nature sea of the same island.
- How many: 340 x 6,588 = about 2.24 M tris, no far version (Earth's Kayama)
- What depends on its shape: Solid max(0.12, 0.03*s) (:368); TRUNK.casuarina (:508) for crabs; vegH 0.05 and 9 (:361)
- From the sample: new
- Difficulty: medium

**Ground: coral sand, and wet sand with the swash line**

- Where: LAND_FLOOR landAlbedo/landRelief, src/ocean/shore.ts:38-127; applied in src/ocean/build.ts:302-341; outer island grid :343-360
- States: dry sand with ripples and painted shell bits; wet, darker band by the tide; foam lace with waves; blend to seabed; shade dapples under trees. No footprints exist.
- How many: One floor mesh of 352,800 tris (seabed 264,526, dry land 84,192, shore blend 4,082) plus the outer grid of 447,536
- What depends on its shape: Shader only. Heights (loc.f, T.drawn build.ts:345) decide where items and feet rest and must be frozen: no displacement. Detail must fade with pixel size (:66-70) or it twinkles on stream. Shared with the seabed through tide height. The sample sand is a small baked 61,472-tri patch, so only its texture recipe carries over. Branch look/light is already editing this shader.
- From the sample: adapt
- Difficulty: large

**Ground: grassland and little flowers (painted only)**

- Where: grass part of landAlbedo, src/ocean/shore.ts:82-87
- States: green and dry patches, sandy gaps, dotted flowers. No blade geometry on land anywhere (the blades in ocean/scenery.ts are seagrass).
- How many: none (texture). The sample's 3D tufts would be a new scatter, so it needs a camera-near ring and a budget.
- What depends on its shape: Any new tufts must be drawn from hash or a private stream, add no solids or vegH, and keep off plots, paths, hut, house and cleared ground so work stays visible. The plan says plants and counts stay as they are, so ask the owner whether added tufts are wanted.
- From the sample: adapt
- Difficulty: medium

**Ground: forest floor (leaf litter, soil, roots) (painted only)**

- Where: litter part of landAlbedo, src/ocean/shore.ts:88-95,101
- States: brown litter with odd green leaves, root lines, dapples. It follows the baked cover map, so ground cleared by felling still shows forest litter and forest shade (canW from the texture, not from clearings).
- How many: none (texture); sample has 46 loose leaves for one small stage
- What depends on its shape: landCover returns open ground after felling (:226) while the shader does not: a look fix only, leave landCover alone. 3D leaves would be new scatter, near camera only.
- From the sample: adapt
- Difficulty: medium

**Ground: bare grey limestone (painted only)**

- Where: rock part of landAlbedo, src/ocean/shore.ts:96-98
- States: pitted grey with dark hollows
- How many: none (texture)
- What depends on its shape: Terrain heights frozen; must match the colour of the new land rocks
- From the sample: adapt
- Difficulty: small

**Beach vine グンバイヒルガオ (in the guide, not drawn)**

- Where: Listed as flora in src/data/locations.ts:468; no builder found in src/ocean or src/robots
- States: Would be new: runners, leaves, pink flowers. The sample shows it, so the owner may expect it.
- How many: 0 today; sample's 3 runners are a separate small object
- What depends on its shape: Adding it is an addition, not a remake: needs an owner yes. No solids, no vegH, private random stream.
- From the sample: adapt
- Difficulty: medium

**Planned, not in code: charcoal grove and regrowth from stumps**

- Where: docs/proposals/grove-2026-10-29/README.md; comments src/robots/residents.ts:924-931; fuel flag saved :3084
- States: Seedling, young, grown and coppiced オオハマボウ, planted in an 18 m square north of the house. Design the new hau shape as growth stages now so it can be reused.
- How many: proposal: at most about 32 at a time
- What depends on its shape: No code yet, so none. If it lands while the look is remade, both touch forest.ts and residents.ts.
- From the sample: new
- Difficulty: medium

**Blue wireframe outlines: next hut part, and the pier's missing parts**

- Where: src/robots/residents.ts:354-355, :4761-4763 (hut); :721-727 (pier)
- States: Hut outline pulses only while Dot holds wood or a piece; pier outlines vanish one by one as parts are set
- How many: 1 hut outline; 16 pier outlines (4 stones, 4 posts, 8 planks)
- What depends on its shape: Reuse the real part's geometry as wireframe: a dense new model would become a solid tangle of lines, so needs a separate low outline shape or a new effect. Pier child order (0-3 bases, 4-7 posts, 8-15 planks) is relied on
- From the sample: new
- Difficulty: small

**Watch marker ring under the target of the resident being followed**

- Where: src/robots/residents.ts:4366, :4791-4799
- States: On while the watched one heads for certain tasks; pulses
- How many: 1 ring, 80 triangles
- What depends on its shape: Interface mark, not an island object; decide whether the new look keeps it. No simulation use
- From the sample: new
- Difficulty: small

**Made things with no model at all today: weather pot, test barometer, tar retort, drying rack for pots, vessel stand, coconut tools, tar brush, bamboo tubes, wicks, prepared and settled clay, water, tar, charcoal, sunk driftwood reef**

- Where: Equipment kinds in src/world/process-catalog.ts:106-291, tools list src/science/step/fired-pot-assembly.ts:103-108; no entry in STORE_LOOK src/robots/residents.ts:783-795; reef only pushes data :2825-2832
- States: They exist in the ledger and are talked about, but nothing appears. Two separate names: the 'drying rack' for pots is not the fibre rack that is drawn
- How many: 0 drawn
- What depends on its shape: Adding a model is new content rather than a remake: owner to decide. It must read only existence, never hidden values, must add no collision and no random draws. Showing the weather pot and retort would make chapter work visible
- From the sample: new
- Difficulty: medium

**Named in the request but not existing as objects: baskets, signs, books, a built kiln, doors**

- Where: Searched src/robots, src/ui, src/journal for basket, sign, book words; 'book' is only the web diary panel (src/ui/diary.ts:50), kiln is the open pit fire (src/robots/residents.ts:849)
- States: none
- How many: 0
- What depends on its shape: Nothing to remake; any addition would be new content
- From the sample: new
- Difficulty: small

**Sea surface seen from above**

- Where: seaTop, src/ocean/air.ts:105 (disc DISC and swell trains just above it; swellAt :78, surfaceAt :90)
- States: Calm to stormy (uWave 0.45-2.4, set at main.ts:1657), whitecaps above about 1.2, rain roughening, night sheen, sun and moon glitter, tide height, foam and boil patches
- How many: 1 mesh, 65,088 triangles (measured in a headless build), out to about 70 km
- What depends on its shape: FREEZE the swell trains, swellAt and surfaceAt: the CPU copies carry the camera, resting birds and floating residents. Also freeze tide height uSeaH and the reach map (src/render/sea-reach.ts, src/ocean/water.ts). Colour, normals, reflection and foam are free. The sample's own 7 waves cannot replace these
- From the sample: adapt
- Difficulty: large

**Sea surface seen from below**

- Where: surface, src/ocean/scenery.ts:19
- States: Snell window, ripples, rain rings, foam, stars at night, storm
- How many: 1 plane, 2 triangles; all look is in the shader
- What depends on its shape: Must agree with the sea top's swell and tide height. The sample has nothing under water
- From the sample: new
- Difficulty: medium

**Waterline across the lens (half in, half out view)**

- Where: src/render/split.ts:19-34
- States: Only while the camera is at the surface
- How many: Screen pass, no mesh
- What depends on its shape: Uses the same swell formula; keep it in step with the sea top
- From the sample: new
- Difficulty: small

**Deep-water backing disc (abyss)**

- Where: src/ocean/air.ts:211
- States: Darkens with night and weather
- How many: 1 mesh, 65,088 triangles, same disc as the sea top
- What depends on its shape: None beyond following the sea. A candidate for a much coarser mesh to win back performance
- From the sample: adapt
- Difficulty: small

**Foam patches and boil on the sea**

- Where: seaFoam, src/render/common.ts:225; fed from main.ts about :3843
- States: Fades out after a splash or breach
- How many: 3 patch slots in the shader
- What depends on its shape: Position and life come from the splash logic; look only. The breach animals that mostly feed it do not live on this island
- From the sample: adapt
- Difficulty: small

**Shoreline: run-up line, wet sand, foam lace at the beach, foam at the reef edge**

- Where: landAlbedo in src/ocean/shore.ts, about :118-131; land floor material in src/ocean/build.ts, about :385-415
- States: Moves with tide and waves; wet sand left behind; storm run-up
- How many: Part of the ground shader; the ground meshes are 352,800 and 447,536 triangles
- What depends on its shape: FREEZE the ground height and tide height: residents walk, wade and find shore spots by them (residents.ts walkCost). The sample's foam lines are separate strips; here they must be computed from height and tide so they follow the sea
- From the sample: adapt
- Difficulty: medium

**Reef and rock standing out of the water at low tide (wet and drying)**

- Where: src/render/reef-lit.ts and src/ocean/wet.ts
- States: Under water, just emerged and wet, dried (about 45 min), at each low tide
- How many: Shader state shared by all corals, rocks and seabed
- What depends on its shape: Wet height follows the tide; every new coral or rock material must keep this input
- From the sample: adapt
- Difficulty: medium

**Sky dome with sun and moon discs**

- Where: sky, src/ocean/scenery.ts:12; skyAir, src/render/common.ts:247
- States: All hours and seasons, moon phase, overcast, storm, moonless night, haze; aurora code exists but is off at this latitude
- How many: 1 sphere, 960 triangles, follows the camera
- What depends on its shape: FREEZE sun and moon directions and phase. The same sky function is used for reflections and distance haze, so a new sky must feed those too. The sample redraws its panorama only when time or weather changes; here clouds move continuously
- From the sample: adapt
- Difficulty: medium

**Clouds**

- Where: cloudAt, src/render/common.ts:240; CPU copy src/render/cloud.ts
- States: Clear to fully overcast, storm, moving with time, lit by day, dusk and moon
- How many: Shader only, no mesh
- What depends on its shape: The CPU copy decides how much cloud veils the moon, and so moonlight. Change both together, or keep the old function for the veil and accept a mismatch. The sample's heaped clouds at the horizon are the target look
- From the sample: adapt
- Difficulty: medium

**Stars, planets and Milky Way**

- Where: stars src/ocean/air.ts:238; planetPts :248; Milky Way in skyAir, src/render/common.ts, about :262-272
- States: Night only, dimmed by moon, cloud and twilight
- How many: About 5,000 points from public/stars.bin; 5 planet points
- What depends on its shape: FREEZE star positions: Lantern's star study uses the same catalogue (src/robots/lantern-sky.ts). Only size and glow may change. The sample has only a few stars, so its version is not a substitute
- From the sample: adapt
- Difficulty: small

**Meteors**

- Where: src/ocean/meteors.ts:50
- States: Occasional; more during annual showers; a lasting train on bright ones
- How many: Pool of 8 quads
- What depends on its shape: Timing and direction are logic and are logged; keep them, and keep the number of random draws
- From the sample: new
- Difficulty: small

**Lightning (bolt and glow in cloud)**

- Where: src/render/common.ts, about :314-322; driver main.ts, about :3872-3889
- States: Storm only
- How many: Shader only
- What depends on its shape: Timing drawn at random in the driver; keep it
- From the sample: new
- Difficulty: small

**Rain in the air**

- Where: rain, src/ocean/air.ts:282; strength main.ts:1656
- States: Light to heavy, slanted by wind, only above water
- How many: 2,400 streaks as line segments
- What depends on its shape: None found; look only. Rings on the sea seen from above would be a new effect: today only the view from below shows them
- From the sample: new
- Difficulty: small

**Haze, distance air, storm murk**

- Where: fogAir :328 and fogWater :345, src/render/common.ts; murk main.ts:1581
- States: Clear, humid, rain, murky water after rain and waves
- How many: Shader only, applied to everything
- What depends on its shape: Every new material must go through these functions, otherwise it will not sit in the scene
- From the sample: adapt
- Difficulty: small

**Far islands on the horizon**

- Where: src/ocean/horizon.ts:100; data public/land/horizon_near_*, horizon_far_*, horizon.json
- States: Hazed by weather; day, dusk and night; hidden when the camera is under water
- How many: 2 meshes, 46,832 and 76,388 triangles (measured)
- What depends on its shape: FREEZE outlines and bearings: real survey data. Residents note islands on the horizon by bearing (residents.ts, about :2820) and cross to them. It keeps its own random stream; keep that
- From the sample: adapt
- Difficulty: medium

**Splash, bubbles and mist**

- Where: spray, src/ocean/splash.ts:20; splashAt :65, bigSplash :75, streamAt :97, bubblesAt :101
- States: Droplets, bubbles, mist. Used by diving birds and the drone's opening dive
- How many: Pool of 4,200 points
- What depends on its shape: Uses the shared random stream: keep the number of draws. No call for swimming residents was found, so splashes round them would be an addition
- From the sample: new
- Difficulty: small

**Light shafts under water**

- Where: shafts, src/ocean/scenery.ts:105; volumetric version src/render/post.ts, about :95-140
- States: Follow sun and moon and cloud
- How many: 140 triangles, or a screen pass at the higher quality tiers
- What depends on its shape: None; watch cost on the streaming PC
- From the sample: new
- Difficulty: small

**Light net on the seabed (caustics) and water colour**

- Where: caustic, src/render/common.ts:109; fogWater :345
- States: Sun height, waves, murk
- How many: Shader only, on all underwater materials
- What depends on its shape: None in logic; shared by every underwater material
- From the sample: adapt
- Difficulty: small

**Floating specks and night glow in the water**

- Where: snow, src/ocean/scenery.ts:158
- States: Day specks, plankton blooms, glow at night
- How many: 2,600 points
- What depends on its shape: Density read from the plankton model; look only
- From the sample: new
- Difficulty: small

**Seabed and lagoon floor (sand, reef rock, reef slope)**

- Where: src/ocean/build.ts, about :345-437; textures src/render/surface.ts
- States: Under water, exposed at low tide, storm murk
- How many: Inner mesh 352,800 triangles, outer land and lagoon mesh 447,536 (measured)
- What depends on its shape: FREEZE the height function loc.f and T.drawn: swimming, walking, water kinds and placement all read them. Material only. The sample's lagoon gives colours from above but nothing for a close underwater view
- From the sample: new
- Difficulty: medium

**Coral spawning (one night a year)**

- Where: src/eco/events.ts:401; timing src/eco/spawn.ts:62
- States: Appears near the full moon of its season only
- How many: 14,000 points
- What depends on its shape: Timing frozen; look only
- From the sample: new
- Difficulty: small

**Gap: sunken-wood reef, Rakko's feeding patches and Kamemaru's seagrass beds**

- Where: src/robots/residents.ts:1568-1578 (created), :2820-2843 (sinking wood, replanting), :4124 (storm damage)
- States: Stock grows and falls, storm damage, replanted. These exist as data; no mesh for them was found by searching main, ocean and eco code
- How many: Up to 8 patches at start plus up to 3 made by Dot, and up to 5 beds; nothing drawn as far as found
- What depends on its shape: Position and stock are logic and saved: a new look may only read them. Optional addition for the owner to decide, not a remake. The seagrass mesh in src/ocean/scenery.ts:265 is not used on this sea
- From the sample: new
- Difficulty: medium
