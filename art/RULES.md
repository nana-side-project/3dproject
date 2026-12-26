# How to remake one object

作業者向けの手順書です。これと `art/OBJECTS.md` だけで、1つの物を1人で作れます。
You need this file, your object's entry in `art/OBJECTS.md`, and nothing from any other machine.

確認用の画と動画（`art/objects/*/stills`、`docs/proposals/look-*` の画）は main には置かず、見た目の枝 `look/release` に残しています。
Review stills and films (`art/objects/*/stills`, pictures under `docs/proposals/look-*`) are not on main: they are kept on the branch `look/release`.

## The bar

The owner approved one sample scene and wants every object of the island at that quality. This is it. Look at both pictures before you begin and again before you commit:

![the sample, late morning](pictures/sample.jpg)
![the sample, close](pictures/sample-close.jpg)

What makes it good, and what your object must have too:

- **No razor edges and no perfect shapes.** Every made edge is rounded (`bevel`), every pole bends a little, no two boards match.
- **Material you can name.** Grain, bark plates, fibre, glaze: from the shared pictures, at the right size (a grain line is millimetres wide).
- **Joints that would hold.** Poles touch, and rope goes round both (`bind`). Nothing floats or passes through.

  ![helpers: poles, lashings, thatch](pictures/helpers.jpg)
  ![a lashing, close](pictures/joint.jpg)
- **Soft shade in the hollows** from the kit's own light tracing, and wear: rubbed edges, dirt low down (`wear`).
- **Leaves as shapes, not a green ball**: whole rosettes, young and old leaves, gaps you can see into.
- **Lively, clear colour.** Not grey, not neon. The sample's palette is in `art/kit/mats.py`.

Three finished examples to copy from: `art/objects/coconut` (a solid thing, two states), `art/objects/kusatobera` (a plant) and `art/objects/iwa` (stone: shaped fine, then thinned to every level).

## Begin

```sh
bash art/setup.sh                 # once a machine: about 2 minutes
art/make coconut                  # proves your machine works; compare with art/objects/coconut/stills
```

1. Take an id nobody has from the table below. Read its entry in `art/OBJECTS.md`, then **the builder's code** at the line given. The table is a guide; where code and table disagree, the code is right, and say so in your commit.
2. Make `art/objects/<id>/object.json` and `build.py` (next section). Measure today's shape with `art/make --old <id>` (it reads `old` in your `object.json`, so write `id` and `old` first): that prints the real box to freeze.
3. `art/make <id> --fast --no-stills` while you shape it (seconds), `--only=close` or `--only=compare` to look, then `art/make <id>` for everything.
4. Judge your pictures (below), change, repeat. Expect many rounds; the first is never good enough.
5. Commit your one folder and its `.glb`.

| Command | Does | Time seen on a busy 4-lane machine |
|---|---|---|
| `art/make <id>` | build, checks, light, `.glb`, `entry.json`, all stills | 2 to 3 min |
| `art/make <id> --fast --no-stills` | the same without pictures, coarser light | 1 to 10 s |
| `art/make <id> --only=close` | one still: `times`, `compare`, `levels`, `close`, `turn` | 10 to 60 s each |
| `art/make <id> --only=levels --states=c,d` | the same stills of other states (`times`, `compare`, `close` show the first, `levels` three, `turn` four): kept in the cache | 20 to 60 s each |
| `art/make --old <id>` | size and triangles of today's shape | 2 s |
| `art/make --swatches [names]` | the shared materials on a ball, a bar and a plate | 1 to 4 min |
| `art/make --shot '<json>' <id> out.jpg` | a picture of your own; the fields are listed at `shoot` in `art/kit/stage/stage.js` | 10 to 20 s |
| `art/make --list` | every object: triangles, bytes, what is over | 1 s |

## The folder

```
art/objects/<id>/object.json   what it is, what is frozen, its budget      you write
art/objects/<id>/build.py      the shape, in Python with Blender's bpy      you write
art/objects/<id>/entry.json    its line of the manifest                     made by art/make
art/objects/<id>/stills/*.jpg  times, compare, levels                       made by art/make
art/.cache/stills/<id>/*.jpg   close, turn (large, not committed)           made by art/make
public/models/<id>.glb         the result                                   made by art/make
```

`object.json`, all fields:

| Field | Meaning |
|---|---|
| `id`, `lane`, `name`, `builder`, `note` | id = folder name: small letters, digits, `-` |
| `states` | one entry a state. `frozen`: `min`, `max` and/or `size` in island axes, `tol` in metres; `null` for an axis that is free. `triangles` to override a budget; `without: ["far"]` where a level is not wanted |
| `old` | how to call today's shape: `from` (source file), `get` (an expression using what that file exports or defines), `tint` (its flat colour). If the shape is made inside a function (most of `residents.ts`), write `old.js` in your folder (copy the lines, `export` nothing), `from`: `art/objects/<id>/old.js`, `get`: `make()`; for a simple one, `get`: `new THREE.CylinderGeometry(...)` with `from` any file that imports THREE |
| `triangles` | budget for `near`, `mid`, `far`, `shadow` |
| `upto` | metres to which near and mid are used |
| `materials` | how many materials at most: each is a draw call |
| `textures` | `{ "mine": 512 }`: picture size in pixels, for a material of your own only. A shared picture keeps the size in `mats.py` everywhere, or it cannot be shared |
| `bytes` | largest `.glb`, shared pictures not counted (default 1,000,000) |
| `anchors`, `needs` | named places, `at` and `turn` (degrees); `needs` lists those that must exist |
| `sway` | `"plant"` for anything the wind moves |
| `shade` | `"part"` when the parts move against each other (residents) or are built one by one: each is shaded only by itself |
| `stage` | for the pictures: `scale` (as the island scales it), `rest: "lie"`, `sample` (a sample prop to stand beside), `dress`, `cam`, `close` |
| `sources` | every picture and shape: `own`, or name, licence, address |

`build.py` has one function, `build(o)`:

```python
from helpers import *
def build(o):
    o.shape('whole', 'near');   ...make meshes...
    o.shape('whole', 'mid');    ...fewer...
    o.shape('whole', 'far');    ...a few...
    o.shape('whole', 'shadow'); ...only the outline...
    o.fit('whole')              # onto the frozen box; refuses to stretch more than 25%
```

Read the one-line descriptions in `art/kit/helpers.py` and `art/kit/lib.py`: bevel, wear, pipe, culm (bamboo), rope, lash, bind, thatch, rosettes, blob, lighter (a coarser copy; `smooth=180` for stone, clay and skin, or thinning leaves razor folds), tuck (the shadow shape drawn in under the near one), lathe, rbox, tube, leaves.

**Leaves people stand beside** (near level) come from `art/kit/leaf.py`: `fine` (a curved outline, a midrib bent as an arc, blades cupped to both sides, normals of the true surface; `kr=(k,r)`: k points a side, r on the midrib, 2(k+r) triangles), `spirals` (rosettes of them, by how much of each leaf is seen) and `petal`. A new outline goes into `EDGE`; trees use them through `dress(..., curved=(least bend, most, cup, wave))` in `ki-teriha/grow.py`.

## Rules that are checked

**Axes and origin.** In `build.py` you work in Blender's axes: z up, front towards **-y**. The file and everything in `object.json` use the island's: **x right, y up, z towards the front**. So Blender (x, y, z) = island (x, z, -y) and a point of the island (x, y, z) is (x, -z, y) in Blender. Metres. **The origin stays exactly where today's shape has it** (table: "on the ground", "centred", "in its middle"); the island's code places, turns and stacks things by it.

**Frozen sizes.** The residents live by numbers measured from today's shapes. `make` fails if a frozen side is off by more than `tol` (mid 4 times, far 8 times that). If a box is not in the table, measure it and freeze it. Never "improve" a proportion that is frozen; put the beauty inside the box.

**Levels.** `near`, `mid`, `far` and `shadow` (never seen, only casts, one mesh a part). The shadow shape must lie just inside near, or it throws black patches on the thing itself: call `tuck(o, state)` after `o.fit` for anything solid; it may be up to 6% smaller than the frozen box. Mid and far are matched to near's mean colour by the kit. They must keep near's outline and mass: look at `levels.jpg`, bottom row, at the real distance. Things under 30 cm may leave out `far` if the island would not draw them there.

| Kind | near | mid | far | shadow |
|---|---|---|---|---|
| Resident | 25,000 | 8,000 | 2,000 | 800 |
| Tree | 12,000 to 16,000 (to 12 m) | 4,000 (to 35 m) | 1,000 (to 85 m) | 400 |
| Naupaka | 8,000 (to 8 m) | 1,500 (to 45 m) | 250 | 200 |
| Pandanus | 5,000 (to 12 m) | 1,000 (to 45 m) | 150 | 150 |
| Silver shrub-tree | 8,000 (to 12 m) | 1,500 (to 45 m) | 250 | 250 |
| Young tree | 2,000 (to 12 m) | 500 (to 35 m) | 150 | 100 |
| Undergrowth | 300 | 80 | none | none |
| Tool, vessel | 1,000 to 5,000 | 300 to 1,000 | 100 | 100 |

A budget is a ceiling. Spend triangles where the outline shows; let the picture do the rest.

**Materials and pictures.** Use the shared ones in `art/kit/mats.py`; everything made of the same thing then shares one picture. At most 4 materials an object, fewer is better. A material of your own only if none fits: `mats.extra(...)` in your `build.py`, pictures in your folder. The shared pictures (named `rock_d.png@768` and so on) are kept once for all files, so do not save on them. All land models together are to stay under 40 MB to load and 600 MB on the graphics card: aim for under 1 MB a file without shared pictures, a small thing under 0.3 MB (`art/make` prints both).

**States.** One glTF node a state, in the order of `object.json`. The names in the table are proposals from the plan; keep them so that whoever wires the object finds them.

**Parts.** Whatever the island turns, tints or hides by itself gets `o.shape(state, lod, part='arm_l')`. If an anchor of the same name exists, the part's own origin is put there, so a rotation turns it about the joint. Keep today's joint positions exactly.

**Anchors.** Places other things hold on to: `grip`, `eye`, `mouth`, `wick`. In the file they are nodes `at_<name>` under `anchors`, in island axes.

**Sway.** `"sway": "plant"` writes `_SWAY` for each vertex: x how freely a leaf flutters, y its phase, z how far the plant as a whole bends there, w the leaf's rank from 0 to 1, so the page can thin leaves out in order. `leaves` and `rosettes` fill it; for your own pieces pass `sway=` to `add`.

**Numbers a shader already reads** (fins, wings, legs, corals' tips): pass `data={'_AFIN': values}` to `add`. `aFin` becomes `_AFIN` in the file; the meaning and range stay as in today's code. For these, meshes at different levels must carry the same numbers.

**Light.** Never paint sun or sun-shadow into colours or pictures: the sun moves. `_AO` and `_NB`, traced by the kit, hold only how open a point is to the sky and what colour its neighbours give back. Lamps and flames are `glow` material; the island lights them.

**Things built up on the island** (hut, house, pier, raft, wall) are separate pieces: number, order and origin stay. Use `"shade": "part"`, so no piece carries the shade of a neighbour that is not there yet.

**File.** One `.glb`, meshopt, and its WebP pictures, which `art/make` puts into `public/models/tex/`, each once for all files (`art/kit/share.mjs`). No Draco, no KTX2, no other outside files. `src/render/model-file.ts` refuses others, because loading must not take a number from the world's dice. Never read `Math.random` or a clock in anything the island runs.

**Sources.** CC0 or your own work only, written in `sources`. Original design: no known character, brand or logo. Dot, Lantern, Rakko and Kamemaru are the island's own; keep their faces and marks as `art/OBJECTS.md` says.

**Do not touch** `src/`, above all `src/science`; other people's folders; `art/kit` (if the kit lacks something, solve it in your folder and say so in the commit). Do not teach by looks what the residents have not found out yet: no hint of an unknown property in a model.

## Judge your own pictures

Open all five pictures at full size. Write down three things that are worse than the sample, mend them, look again. Commit when you cannot find three.

- `compare.jpg`: today's shape beside yours. Same thing, same place, same size? Is yours clearly better?
- Lines beginning `note:` or `FAIL` that `art/make` prints: a "small open rim" is usually a hole.
- `close.jpg`: is every edge soft, does each material read, is any picture stretched, smeared or repeated? Are there holes, grey or black faces?
- `times.jpg`: morning, late morning, evening, overcast. In the evening the sunny side must turn warm, in overcast it must not look flat. Beside the sample's prop, is it too bright, too grey, too green?
- Black patches in the picture `near + shadow shape`: the shadow shape stands proud of near (`tuck`).
- `levels.jpg`: top row, all levels at one distance; bottom row, near and mid, then mid and far, at the real distance. Would you see the change? Does the shadow of `shadow` match near's?
- `turn.jpg`: all sides, also those nobody looks at. Things the residents carry are seen from below.

The pictures are drawn by software: they judge looks, never speed. Do not claim a frame rate. They are still pictures: flicker and wind have to be judged in the island.

## Commit without clashing

- One object, one folder, one commit: `git add art/objects/<id> public/models/<id>.glb public/models/tex` and nothing else. Never `git add -A`.
- `entry.json` and `stills/` are made by `art/make`; never edit them by hand. There is no shared list to edit: `public/models/manifest.json` is generated from the folders by `art/make --manifest`, only by the one who puts the lanes together.
- Work on your own branch, `look/<lane>-<name>`, from the branch this kit is on. Two people never take the same id; two lanes never touch the same file, so branches merge without conflict.
- Nothing over 10 MB. `art/.gitignore` already keeps `.venv`, `.cache` and `node_modules` out.
- No personal details, machine paths or names of tools' makers in files.
- Message: what it is, triangles near/mid/far/shadow, size of the file, what is still weak.

## Who makes what

91 objects, three of them made. The plan counted about 82 rows; some rows are several separate shapes, and some shapes serve several rows, so the number of folders differs. Sizes in metres, island axes, `+-` for both sides. Budget: near/mid/far/shadow. Most boxes were also **measured** and stand in `art/OBJECTS.md`; where a rounded number here differs from a measured one, the measured one counts. "As today: measure" means nobody has yet: do it with `--old` first and freeze it. The rest was read from the code and partly checked: look at the code before you trust it. `art/model-sizes.json` is the list of numbers the island's own check compares (copied from branch look/fingerprint): residents, held things, solids, tree trunks, corals.

Lanes C, D, E and F (the residents) show the owner pictures of the shape before anything goes into the island. `sakumotsu` waits for the owner to say which plant it is.

### Lane A: plants

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `ki-teriha` | テリハボク, grown (forest and beach edge) | src/ocean/forest.ts:33,85-90, src/ocean/shore.ts:318-352 | a, b | top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk | `trunk_base` `trunk_top` + radii in the note, copied from `userData.trunk` | 16000/4000/1000/400 |
| `ki-hau` | オオハマボウ, grown | src/ocean/forest.ts:91-100 | a, b | top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk | as above (first stem only) | 16000/4000/1000/400 |
| `ki-hasunoha` | ハスノハギリ, grown (forest and beach edge) | src/ocean/forest.ts:101-105, src/ocean/shore.ts:318-352 | a, b | top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk | as above | 16000/4000/1000/400 |
| `ki-gajumaru` | ガジュマル, grown | src/ocean/forest.ts:106-118 | a, b | top at y 1, foot at y -.05 (unit height; the island scales by 2.2 m or more); 2 shapes `a` `b` in this order; line of the first trunk (this kind has none) | none; no new collision for the hanging roots | 16000/4000/1000/400 |
| `wakagi` | Young trees, one of each kind; the hau one is also what Dot clears | src/ocean/forest.ts:228, src/robots/residents.ts:388-406, src/robots/residents.ts:389-406 | teriha, hau, hasunoha, gajumaru | unit height, as the grown ones; .9-3.2 m on the island, 2.7 m at the homestead | none | 2000/500/150/100 |
| `kirikabu` | Stump left by a felled tree | src/robots/residents.ts:896-900, src/robots/residents.ts:896-913 | teriha, hau, hasunoha, gajumaru, small | r .17 top, .22 foot, h .28; both centred on their middle, along y (the island lifts them: .1, `small` .09); `small` r .10/.11, h .18 | none | 2000/500/100/80 |
| `kusatobera` | クサトベラ shrub (made: the example) | src/ocean/shore.ts:613-625 | whole | -.747..771 x -.684..755, top .669 | none | 8000/1500/250/200 |
| `monpanoki` | モンパノキ, silver shrub-tree | src/ocean/shore.ts:626-642 | whole | -.665..595 x -.592..656, from y -.008 to .945 | none | 8000/1500/250/250 |
| `adan` | アダン on the beach, and the two cut for the sail | src/ocean/shore.ts:514-549,677 | full, thinned, stripped | trunk line: base (0,.12,0) top (.05,.42,0), radius .035 to .028; crown today 1.43 x .97 x 1.38, unit height | `trunk_base` `trunk_top` `den` (at the root) | 5000/1000/150/150 |
| `shitakusa` | Undergrowth: ferns and seedlings | src/ocean/forest.ts:150-175 | a, b, c (today one: more are safe if chosen by hash) | .35-.8 m tall when scaled from unit height | none | 300/80/-/- |
| `adan-ha` | Cut pandanus leaves, split strips, scrap | src/robots/sail-look.ts:32,54,70 | fresh, drying, dry, strips, scrap | lies flat, long along x; boxes measured (the island scales the rows) | none | 1000/300/60/60 |

### Lane B: things on the beach

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `ryuboku` | Big driftwood on the high-tide line (never picked up) | src/ocean/shore.ts:646-654 | whole | -.557..502 along x, y -.049..188, z -.115..124; straight; solid along x -.5..5; root plate at x = -.5 | none | 4000/1000/100/100 |
| `maruta` | Loose driftwood log: lying, across the arms, on the bench, beside it | src/robots/items.ts:38, src/robots/residents.ts:431-438, src/render/common.ts:200, src/robots/items.ts:29-108, src/robots/residents.ts:1467 | whole | the shape itself .8529 x .1347 x .1172 along x (measured); lying, the island scales it by .8 to 1.25; in the arms by .8 | `grip` | 2000/500/100/80 |
| `iwa` | Raised limestone rocks on beach and land (made: the example) | src/ocean/shore.ts:655-672 | a, b, c, d | -1.044..1.089 x -.932..880, from y -.2 to .61; solid radius 1.05, top .7 (unit scale) | none | 3000/600/120/100 |
| `ishi` | Loose stone; three round the pot | src/robots/items.ts:57, src/robots/residents.ts:1278-1280, src/robots/residents.ts:854-858, :883, src/robots/items.ts:29-108, src/robots/residents.ts:1467 | whole | .26412 x .14019 x .22186 | `grip` | 2000/500/100/80 |
| `tsumi-ishi` | Flat stone of a cairn | src/robots/items.ts:57, src/robots/residents.ts:1278-1280 | a, b, c | radius .16; stacks every .22 m at scale 1, .8, .6, .4: flat top and bottom | none | 800/250/40/30 |
| `kai` | Shell: lying, held, and on Rakko's pile | src/robots/items.ts:50, src/robots/residents.ts:1276-1277 | top (loose), pile | .12153 x .06964 x .06736; `pile` half dome r .05, flat side down | `grip` | 1500/300/40/30 |
| `coconut` | ヤシの実 (made: the example): lying, held, three in the store, sea find | src/robots/items.ts:75, src/robots/residents.ts:764,793 | whole, find | whole .298 x .19681 x .21392; find .24 x .24 x .22825; centre at the origin | `grip` `stalk` | 2000/500/100/80 |
| `hyochaku` | Other sea finds | src/robots/residents.ts:772-776, src/robots/residents.ts:763-771, src/robots/residents.ts:1293-1297, 4278-4287 | pumice, bone, seabean | pumice .18683 all ways; bone .1 x .3 x .1 (stands along y); sea bean .16 x .072 x .12934; centre at the origin | `grip` | 1500/400/80/60 |
| `takigi` | Firewood: one log of the pile and the heap; a bundle of five in the store | src/robots/residents.ts:794, src/robots/residents.ts:849-852, src/robots/residents.ts:783-795, src/robots/residents.ts:842-848 | log, bundle | log 1.0 long, r .06/.07, along y as today's cylinder; bundle .9 long along x | none | 800/250/40/30 |

### Lane C: Dot

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `dot` | Dot: body with all moving parts, antenna, face | src/robots/models.ts:108-210, src/robots/residents.ts:165-171, src/robots/models.ts:126-127, 185, src/robots/residents.ts:4279, src/robots/residents.ts | whole (parts, see the facts) | r .18983, height 1.1770, step .38841, foot 0; eye (0,.87,.17); hips (+-.1,.36), shoulders (+-.22,.64), head .86; front +z | one per joint, same name as the part; `hand_l` `hand_r` `eye` `held` (0,.5,.27) | 25000/8000/2000/800 |
| `dot-dogu` | Hammer, axe, hoe | src/robots/models.ts:128-133, src/robots/models.ts | hammer, axe, hoe | handle lengths .2, .34, .5 along z, r .012; handle centred at z = .35 of its length; heads at that + .1, .15, .24: .05 x .05 x .1; .02 x .1 x .08, .04 up; .12 x .012 x .07, .03 down | `grip` at the origin | 2500/500/80/60 |
| `sagyodai` | Workbench: stump and plank | src/robots/residents.ts:346-353 | whole | plank top at y .495, 1.1 x .05 x .3; stump r .22/.26, h .45; origin on the ground | `top` (0,.53,0) | 5000/1000/100/100 |
| `ita` | Shaped board, and the curl of a shaving | src/robots/residents.ts:1107-1115, src/robots/residents.ts:346-353 | board, chip | board .9 x .06 x .14; chip .025 x .012 x .018, centred | `grip` | 1200/300/30/20 |

### Lane D: Lantern

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `lantern` | Lantern: box, ring face, eye dot, four legs, under-lamp | src/robots/models.ts:324-444, src/robots/models.ts:330-336, 414-422, 442 | whole (parts) | r .3741, height .83389, step .27518; eye (0,.59,.22); thigh .22, shin .4, hips (+-.2,.48) | one per joint; `eye` `lamp` `held` (0,.5,.27) | 25000/8000/2000/800 |
| `lantern-slate` | Its fold-out recording slate (last: hardly ever seen) | src/robots/models.ts:337-366, 423-441, src/robots/models.ts | folded, open | `open`: frame .29 x .018 x .27, its near edge at the hinge (z 0 to .27), face .265 x .244 on top; hinge bar .24 long, r .012, at (0,.39,.22) of the body. No folded shape exists today | `hinge` | 2000/500/100/80 |

### Lane E: Rakko and food

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `rakko` | Rakko: sea otter, kelp scarf, tuft. No mouth, no cheeks, big black nose, drooping eyes, round seat, scarf low | src/robots/creatures.ts:75-279 | whole, sit (the sitting rump) | r .38974, height .42605, step .10651 at its scale of 1.2; eye (0,.0863,.5844) | one per joint; `eye` `hand` (0,-.18,.168) | 25000/8000/2000/800 |
| `rakko-ishi` | Its banded stone | src/robots/creatures.ts:155-157 | whole | .1 x .052 x .084 with a pale band round it, standing out to x +-.0485; centred | `grip` | 1000/250/40/30 |
| `uni` | Sea urchin (food) | src/robots/creatures.ts:51-70, src/robots/creatures.ts:57, src/robots/residents.ts | whole | test r .032, spines to 1.55 of it, .8 flat | `grip` | 2000/400/60/40 |
| `kani-esa` | Red rock crab (food) | src/robots/creatures.ts:51-70, src/robots/creatures.ts:57, src/robots/residents.ts | whole | shell .08 x .032 x .064, legs to about x .072 | `grip` | 2000/400/60/40 |
| `nimaigai` | Clam (food) | src/robots/creatures.ts:51-70, src/robots/creatures.ts:57, src/robots/residents.ts | whole | two halves .068 x .024 x .056, at y +-.008 | `grip` | 1200/300/40/30 |

### Lane F: Kamemaru

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `kamemaru` | Kamemaru: green turtle, straight face, red cheeks, two-leaf sprout; no brows | src/robots/creatures.ts:536-632 | whole (parts) | r .48576, height .54041, step .1351; eye (0,.155,.69) | one per flipper, head, sprout; `eye` | 25000/8000/2000/800 |

### Lane G: buildings

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `koya-hashira` | Hut post (parts 0-3) | src/robots/residents.ts:327-343 | a, b | 1.7 long, r .05 top .06 foot, along y, centred; carried .07019 x 1.02 x .06843 at .6 | `grip` | 800/250/40/30 |
| `koya-keta` | Hut beam (parts 4-7) | src/robots/residents.ts:327-343 | long (1.9), short (1.5) | r .045, along y, centred (the island turns it) | `grip` | 800/250/40/30 |
| `koya-yane` | Hut roof slat (parts 8-17) | src/robots/residents.ts:327-343 | a, b | 2.1 x .04 x .17, centred | `grip` | 800/250/40/30 |
| `koya-kui` | Hut fence stake (parts 18-23) | src/robots/residents.ts:327-343 | whole | .7 long, r .035/.04, along y, centred | `grip` | 800/250/40/30 |
| `ie-hashira` | House post (0-5) | src/robots/house.ts:62-80, src/robots/residents.ts:948-953 | whole | r .07 (foot .077), from y -.35 to 2.15 in the house; centred, along y | none | 800/250/40/30 |
| `ie-keta` | Plates, ties, ridge with its two king posts (6-11) | src/robots/house.ts:62-80, src/robots/residents.ts:948-953 | plate, tie, ridge | radius at the top end, the foot 1.1 times that; plate r .06 l 3.7 and tie r .055 l 2.8, along y, centred; ridge in the house's own space: r .05 l .9 along z at y 3.45, king posts r .04 at z +-.45 from y 2.14 | none | 1500/400/60/40 |
| `ie-sujikai` | House brace (12-15) | src/robots/house.ts:62-80, src/robots/residents.ts:948-953 | whole | r .035 (foot .0385), l 1.2021 (.85 rise, .85 run), along y, centred | none | 800/250/40/30 |
| `ie-taruki` | Rafters (16-23) | src/robots/house.ts:62-80, src/robots/residents.ts:948-953 | hip, side, end | r .035 (foot .0385, the eave end), along y, centred; lengths hip 3.2043, side and end 2.6163 | none | 800/250/40/30 |
| `ie-kaya` | Thatched roof, 8 courses and the cap (24-31) | src/robots/house.ts:82-102, src/robots/residents.ts:950, :1174 | k0 to k7 | each course its own state, in the house's own space; measured boxes in the facts: k0 from y 1.512, k7 to y 3.75; a neat edge when the course above is gone; the underside is seen | none | each 2500/600/60/40 |
| `ie-kabeshita` | Bamboo lattice, 4 walls (32-35) | src/robots/house.ts:104-128 | back, right, front, left | walls at x +-1.35, z +-1.8; to y 2.05; rods r .012; door on the front .9 x 1.45 | none | each 4000/800/60/40 |
| `ie-kabe` | Clay daub over it, 4 walls (36-39) | src/robots/house.ts:104-128 | back, right, front, left | slabs .07 thick, y -.1 to 2.1, same door | none | each 1500/300/40/30 |
| `ie-yuka` | Raised bamboo floor (40) | src/robots/house.ts:129-134 | whole | in the house's own space: 16 poles r .04 l 2.4 at y .32, z -1.6 to -.325; four legs | none | 4000/800/80/60 |
| `ie-dai` | Lantern's work table (41) | src/robots/house.ts:129-134 | whole | in the house's own space: top .9 x .05 x .5 at (-.8, .75, 1.3), legs r .025 at +-.38, +-.2 of that | `top` | 1500/400/60/40 |
| `takezao` | Bamboo: the yard's 6 poles, the store's 4 | src/robots/residents.ts:459-462, src/robots/residents.ts:783-795 | yard, store | yard 2.2 long, store 1.6 long, r .035, along x, as piled today | none | 2500/600/80/60 |
| `tsuchi` | Heap of clay in the yard; lump in the store | src/robots/residents.ts:459-462, src/robots/residents.ts:783-795 | heap, lump | heap r .45, .4 flat; lump r .22, .55 flat | none | 1500/400/60/40 |
| `tana` | Shelf by the hut | src/robots/residents.ts:772-776 | whole | top .9 x .05 x .3 at y .55; legs at x +-.4 | `find0` to `find3`: x -.3 + .2 i, y .66 | 2000/500/60/40 |
| `sanbashi-ishi` | Pier: base stone | src/robots/residents.ts:707-727, src/robots/residents.ts | a, b | r .26; origin in its middle | none | 1200/300/60/40 |
| `sanbashi-hashira` | Pier: post | src/robots/residents.ts:707-727, src/robots/residents.ts | whole | r .07 top .08 foot; UNIT length along y, centred (the island stretches it to the sea floor): picture must bear it | none | 800/250/40/30 |
| `sanbashi-ita` | Pier: deck board | src/robots/residents.ts:707-727, src/robots/residents.ts | a, b | 1.15 x .06 x 1.3, centred; carried .575 x .06 x .39 | `grip` | 800/250/40/30 |
| `ikada` | Raft log, with its rope | src/robots/residents.ts:800-826, src/robots/residents.ts, src/robots/sail-look.ts | log0 to log5 | 1.4 long, r .07/.08, along x at y .08, z -.35 + .14 i; deck height .16; rope only where a neighbour is | none | each 1500/300/40/30 |
| `ishigaki` | Coral stone: wall, beach pile, Rakko's ring, Kamemaru's ledge | src/robots/residents.ts:1056-1060, src/robots/residents.ts:1096-1105 | a, b, c, d | r .24 before the island's own stretching (.6 to 2 upwards) and turning: no up or down | none | 1200/300/60/40 |

### Lane H: things of daily life

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `tsubo` | Round pot: wet clay, dry, fired, cooking pot (soot), sherds, small jar of oil | src/robots/residents.ts:849-852, src/robots/residents.ts:854-858, :883, src/robots/residents.ts:859, src/robots/residents.ts:778-785, src/robots/residents.ts:783-795 | green, dry, fired, cook, sherds, oil | r .17, height .27, mouth r .12, on the ground; sherds within r .15; oil at .45 | `mouth` (0,.27,0) `cord` | 2500/600/100/80 |
| `abura-zara` | Oil lamp dish | src/robots/residents.ts:2428-2448 | whole | r .09 top .06 foot, h .04; needs a small foot or stand of its own height as it hangs at .75 today | `wick` (.05,.08,0) | 1500/300/40/30 |
| `kamado` | Fire pit: ring of nine stones, sticks | src/robots/residents.ts:431-438, src/render/common.ts:200 | ring, sticks | stones r .11 on a ring of .45; sticks .6 long; solid r .45 | `flame` (0,.1,0): foot of the flames, which reach y .6; the fire's light is at y .5 | 4000/1000/120/100 |
| `noyaki` | Fuel heaped round the pot | src/robots/residents.ts:849-852 | heap | nine logs on r .22 leaning in, height about .6; room for the pot (r .19, h .30) | `pot` (0,0,0) | 3000/700/100/80 |
| `ashi` | Reeds, thatch bundle, tied | src/robots/residents.ts:783-795, src/robots/residents.ts:463,4283, src/robots/residents.ts:4279-4286 | reed, thatch | reed 1.3 long r .09 along x at y .09; thatch .24 x .9 x .24 along y, centred | `grip` | 2000/500/60/40 |
| `sekkai` | Limestone lump; heap of ash; half shell of coconut milk | src/robots/residents.ts:783-795 | stone, ash, milk | stone r .18 at y .12; ash r .12, .3 flat; milk half ball r .1, surface at y .095 | none | 1500/400/60/40 |
| `makigoya` | Roof over the woodpile | src/robots/residents.ts:842-848 | whole | posts 1.25 at (+-.6, +-.4); roof 1.5 x 1.1 at y 1.27, tilted .12; room for 15 logs | none | 4000/900/100/80 |
| `sakumotsu` | The field's crop: which plant is for the owner to say (question 3 of the plan) | src/robots/residents.ts:412-418,422-427, src/robots/residents.ts:407-428 | seedling, leafy, flowering, ripe | within r .25, height about .3 at full size; the fruit a part named `fruit` | none | 2500/500/60/60 |
| `hatake` | Tilled soil of one plot | src/robots/residents.ts:408-420, src/robots/residents.ts:407-428 | tilled, sown | 1.15 x 1.15, about .05 high; must bear a gentle slope | none | 2000/400/40/- |
| `nendo-ike` | Clay soaking pit | src/robots/residents.ts:2282-2292 | whole | r .25 (plan 50 cm) before scaling; rim .06; water at y .01 a part named `water` | none | 2000/400/60/- |
| `amauke` | Rain catcher: leaf funnel over three bamboo tubes | src/robots/residents.ts:556-561 | whole | tubes r .07 h .7 at x -.16, 0, .16; funnel r .5, y .775 to 1.125 | `funnel` | 3000/700/100/80 |
| `nawa` | Yarn and rope, coiled | src/robots/coir-look.ts:127 | fuzzy, smooth, rope, frayed, broken | flat coil: yarn .24 x .17, rope .31 x .26; one size whatever its length (the island scales it) | none | 2500/500/60/40 |
| `yashi-seni` | Coir bundles | src/robots/coir-look.ts:40,175 | wet, dry, wet-hung, dry-hung | lying .42 long along x; hung ones from y .034 down to -.19, bent over y 0 (the island scales them) | `hang` | 2500/300/60/40 |
| `yashi-gara` | Coconut husks, soaked and beaten | src/robots/coir-look.ts:74 | soaked-wet, soaked-dry, beaten-wet, beaten-dry | both .2417 x .05 x .105, long along x (the island scales them) | none | 2000/500/60/40 |
| `tataki-dai` | Beating board, drying rack | src/robots/coir-look.ts:212,218 | board, rack | board .6 x .28, top at y .067; rack 1.2 wide, .985 tall, pole at y .85 with .8 free (the island scales it) | `on` | 1500/400/60/40 |
| `ho` | Sail mat | src/robots/sail-look.ts:92 | weaving, done, torn, furled | 1.25 (x) x 1.6 (z) spread; `done` is the roll, 1.25 x .15 x .15; furled stands along y | `tie` | 3000/700/80/60 |
| `hobashira` | Bamboo mast | src/robots/sail-look.ts:163 | cut, broken | 2.5 long along x, centred | none | 2000/400/40/30 |

### Lane I: land animals

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `tsunomegani` | Horned ghost crab | src/ocean/crab.ts:88,103-137 | whole | body .045 wide, .15 across the legs; feet at y 0, front +z; burrow depth .06 | data of today's shader: part, leg, root, tip | 1700/400/-/40 |
| `yashigani` | Coconut crab | src/ocean/crab.ts:119,141-170 | whole | shell .10, .50 across the legs; feet at y 0; den depth .17 | same | 2800/700/-/60 |
| `kani-ana` | Burrow mouths of both crabs, the den at the foot of a pandanus | src/ocean/crab.ts:264-311 | ghost, coconut | today a flat darkening of the sand: mouth about .04 across, thrown sand to z .11; `coconut` is drawn at 3 times that by the island (mouth about .14), without thrown sand; both in the unit size, .85 to 1.15 by burrow; origin in the middle of the mouth | none | 200/60/-/- |
| `ajisashi` | Black-naped and roseate tern (one shape) | src/ocean/seabird.ts:38-43,89 | whole | wing span 1, front +z | wing, fold, tail, feet data | 2500/600/120/60 |
| `katsuodori` | Brown booby | src/ocean/seabird.ts:32-37,89 | whole | wing span 1; the folded shape is the data `aFold` | same | 2500/600/120/60 |

### Lane J: under the sea

| id | what | today's builder | states | frozen size, origin | anchors, data | budget |
|---|---|---|---|---|---|---|
| `sango-eda` | Branching corals | src/ocean/models.ts:37,371-381 | staghorn, corymbose, thicket | stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json` | aTip, aSeed, colour where it sways | near 7000; mid as today's light one |
| `sango-taku` | Table coral | src/ocean/models.ts:67,173 | table | stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json` | aTip, aSeed, colour where it sways | near 1056; mid as today's light one |
| `sango-katamari` | Massive corals | src/ocean/models.ts:81,188,202 | brain, porites | stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json` | aTip, aSeed, colour where it sways | near 2400; mid as today's light one |
| `sango-yawaraka` | Soft corals | src/ocean/models.ts:220,243,261,275 | fan-a, fan-b, leather, finger, tree | stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json` | aTip, aSeed, colour where it sways | near 3000; mid as today's light one |
| `isoginchaku` | Sea anemone | src/ocean/models.ts:332 | whole | stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json` | aTip, aSeed, colour where it sways | near 9000, less is better; mid as today's light one |
| `shako` | Giant clam | src/ocean/models.ts:353 | whole (4 mantle colours by tint) | stay inside today's outline; low, height and reach of every coral in `art/model-sizes.json` | aTip, aSeed, colour where it sways | near 530; mid as today's light one |
| `umi-iwa` | Undersea rocks | src/ocean/build.ts:1057 | boulder, angular, slab, pinnacle, pitted, rubble, ledge | today's rocks stay as unseen numbers: keep within 2 cm of their outline where corals sit | none | near 1500; mid 320, 180, 80 as today |
| `umi-kakera` | Broken coral, bivalve and cone shells on the sea floor | src/ocean/build.ts:1102-1121 | stick, plate, bivalve, cone | as measured | none | 150/60/-/- |
| `namako-hitode` | Sea cucumber, blue starfish | src/ocean/build.ts:1122-1138 | cucumber, star | as measured | none | 600/120/-/- |
| `sakana` | Reef fish, 14 kinds; the mucus cocoon of the sleeping parrotfish | src/ocean/models.ts:825,908, src/eco/fish.ts:122 | one a kind, cocoon | each its length and axis | aFin aSwim aBend aAge aHide | 2900/356/-/- |
| `oogata-gyo` | Triggerfish, grouper, reef shark, barracuda, remora | src/ocean/bony.ts:272, src/ocean/models.ts:628, src/eco/riders.ts:17 | one a kind | length, outline (the remora sits on them) | as the fish | 7500/1500/300/- |
| `utsubo` | Moray with the mouth of its hole, sea kraits | src/eco/critters.ts:261 | moray, krait, krait2, hole | moray, straight: 1 long along y, .0242 x .028; `hole` flat, x +-1.8 by y +-1.5 with a ragged edge, facing z (the island scales it by .075 of the moray's length); kraits: see the code | aS aA aM | 2400/600/-/- |
| `madara-ei` | Spotted eagle ray | src/eco/eaglerays.ts:21, src/ocean/eagleray.ts | whole | 2 across in the file, tail to z -2.66; the island scales it to 1.3-2.2 m | aPart aUp aRay | 9000/2000/300/- |
| `manta` | Manta | src/eco/events.ts:139, src/data/locations.ts:449, src/eco/events.ts:425-447, src/ocean/manta.ts | whole | as measured | its wing and mouth data | 9000/2000/300/- |
| `umigame` | Green turtle of the lagoon | src/ocean/models.ts:1602,1862 | whole (flippers apart) | 1.6 x .33 x 1.37 with flippers spread; rests at .065 of its size | one per flipper; the remora's seat | 12000/3000/500/- |
| `tako` | Day octopus | src/eco/octopus.ts:23,225-233 | whole | as measured | aPart aArm aT | 12000/3000/400/- |

Not in these lanes, because they are not separate models or need a decision first: light, sky, sea, ground, forest seen from afar and weather; marks and outlines; the filming drone; the felling movement (it uses the grown trees); モクマオウ (not on this island); グンバイヒルガオ, the weather pot and other things with no model today, the seagrass beds and the charcoal grove. They are listed at the end of `art/OBJECTS.md`.
