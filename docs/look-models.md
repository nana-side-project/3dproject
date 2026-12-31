# 作ったモデルを島に置く / Putting the made models on the island

The one way in is `src/render/models2.ts`. It draws the files in `public/models/` in the island's own look-2 light, haze, shadows and soft shade. It does nothing with look 1, headless, or with `?models=0`.

**Rule above all: today's shape stays.** Never remove or reshape it, never move an origin, a size, a trunk, a solid. You only say which model is *drawn* in its place. Until the file is here, or if it never comes, today's shape is drawn as ever.

## Three ways

```ts
import { swap, many, bank } from '../render/models2';
```

**1. One thing or a group**: `swap(old, {...})`. It follows `old` wherever it is put, turned, scaled, carried or hidden (`visible`).

```ts
const s = swap(benchGroup, { id: 'sagyodai' });                    // all meshes under it are no longer drawn
swap(mesh, { id: 'ita', state: 'board', hide: 'self' });           // only its own mesh; what hangs from it stays drawn
swap(log, { id: 'maruta', at: [0, 0.05, 0], scale: 1.1 });         // moved or sized in the old thing's own axes (or `at`: a Matrix4)
s.state('worn');   s.on(false);   s.again();   s.drop();
```

- `state(name)`: another state of the same model. The old one is drawn until the new one is ready.
- `on(false)`: today's shape again. `again()`: call it when the island has put more meshes under `old`. `drop()`: for good.
- Do not mind numbers: all swaps of one id and state share their draws, however many there are. Call `swap` once for each thing, when it is made. When `old` is thrown away, so is the swap.
- Do not call it on an `InstancedMesh`: that is `many`.

**2. An InstancedMesh of today's**: `many(old, {...})`. Every instance becomes a model. Go on filling `old` as before (`setMatrixAt`, `count`, `instanceMatrix.needsUpdate = true`); the change is noticed.

```ts
many(rocks, { id: 'iwa', state: (i, x, z) => 'abcd'[Math.floor(hash(x * 2.7, z) * 4) & 3], plant: true });
```

- `state` may be a function of the *place*. Never use `Math.random` or `R()`.
- `fit`: a Matrix4 put after each old matrix, if the shapes' axes differ.
- `plant: true`: only for things in the plants' lists (`T.cull.track`): they can be seen through, and `land-shadow.ts` gathers their shadows. Working example: `MADE` in `src/ocean/shore.ts`.

**3. The pieces themselves**: `bank(id, (m) => ...)`, for shoals, corals and residents whose own code moves the parts.

```ts
bank('sakana', (m) => { for (const p of m.states.chromis.near) { p.geo; p.stuff; p.part; } });
const mat = stuffMat(p.stuff, { raw: true, water: true, head: 'attribute float _afin; uniform float uSwim;', motion: 'p.x += sin(uTime * 9.0 + p.z * 5.0) * 0.02 * _afin;', uniforms: { uSwim } });   // models2-mat.ts
```

- Make three.js things only inside `quietly(() => ...)` (`src/render/model-file.ts`): anything else takes ids from the residents' dice.
- `raw: true` for an InstancedMesh of your own: its `instanceColor` then means what you want. You choose the levels yourself.
- `m.anchors`, `m.upto` (metres for near and mid) are the kit's.

- The bank's material on an InstancedMesh of your own, without `raw`: `instanceColor` is (seen through, in, out). In and out up to 1 are shares: count them up over half a second and a view at rest is never dotted (this is what `swap` and `many` do). Above 1.5 they are metres, blended over 16% of the distance: simpler, but a thing that stays in that band stays dotted.

**4. A model made here from the stuff of another**: `derive(id, from, make)` waits for the file `from` and registers what `make` returns under a new name, inside `quietly`. For a shape that depends on what the island has built: `src/robots/drywall2.ts` lays the stone wall this way, from the rock of `ishigaki`. Use a random row of your own (`mulberry32`), never the world's.

## Options (all three)

| Option | Does |
|---|---|
| `near`, `mid`, `end` | metres to which near and mid are used, and past which nothing is drawn. Default: the kit's own, and never. They are for the 60-degree lens; a long lens counts as nearer |
| `water: true` | under the sea, or at times under it: the reef's light, caustics and wetness (`reef-lit.ts`) |
| `tint` | a `THREE.Color` (linear) its colour is multiplied by. Each tint is a material and a draw of its own: a few, not hundreds |
| `motion`, `head`, `uniforms` | GLSL run before the thing is placed: change `p` (position) and `nrm`. The file's attributes are lower case (`_afin`, `_atip`) |
| `shadow: false` | it throws none |

## What you get without asking

- Near, mid and far by each instance's own distance, with 6% of slack; a change is a cross-fade of about half a second, so nothing jumps and a view at rest shows no screen. After a cut the right level is there at once.
- Only what the camera sees is drawn; shadows come from lists of everything, whichever way the camera looks. Things that have stood still for 2 s go into the shadows that are kept from frame to frame; carried things do not.
- Each shared picture once over the network, decoded once, and among the bank's models once on the graphics card (the residents' bodies and tools, which their own code reads, put up their own: three of the pictures are there two or three times). Shaders are made ready and pictures sent up before the model is first shown.
- The wind, for files with sway. Soft shade from the file's own, and from what stands about.

## One weather, one shadow, one kept ground

- A shader of look 2 takes rain from `s2Wet()` and overcast from `s2Cloud()` (src/render/sky2.ts), never from `uRain` / `uCloud`: those jump, these ease, and ground, models, reef and sea change together.
- The near shadow square is read and filled only `NEAR2` metres along the light (src/render/light2.ts): beyond that the far square stands in. A larger number draws the island into it when the sun is low.
- In the first frame after a cut only what throws its shadow into the view is drawn into the far square; the rest follows over eight frames (`REST_IN`, src/render/land-shadow.ts). About the house that frame went from up to 3.1 M triangles to 2.5 M at most.
- Nothing small is laid where the residents live: `keptOff()` (src/robots/residents.ts) gives floors, plots, fire and ways, main.ts hands it to the shore every 128 frames.
- The reef files' brightness is made up in one table, `NOW` in src/render/reef2.ts (now/first of docs/proposals/look-sample/reports/j-reef2.md). A file made again: change its number there.

## What is fetched, and when

- **Each picture once.** The files in `public/models/` hold shapes only; their pictures lie in `public/models/tex/`, one file a picture, named after what is in it (`rope_n-1024.f57cda2e.webp`), and the `.glb` names them. `src/render/model-file.ts` fetches and decodes them before it builds, once for the page. It takes that one form of outside picture (or pictures inside) and refuses any other.
- `art/make <id>` does it for the object it made, the residents' bodies too (`art/objects/rakko/levels.mjs`, run after it, leaves the pictures where they are). **Files from elsewhere** (another branch, a tool of one's own, `art/kit/pack.mjs` by hand) may come with their pictures inside: put or merge them into `public/models/` as they are, then `node art/kit/manifest.mjs --manifest`, which moves the pictures out (`art/kit/share.mjs`), writes the new sizes into `art/objects/*/entry.json`, drops pictures no file names any more, and writes the manifest. Run again it changes nothing. In a merge conflict take either side of `manifest.json` and `entry.json`, the wanted side of the `.glb`, and run it. `scripts/look-files-check.ts` (in `check:fast`) fails if it was forgotten.
- **First the residents' bodies and tools** (`modelsFirst`), then the scenery, two files at a time in the order it asked. All are asked for up to four times. Each resident is built when its own body and things are here: a file that will not come keeps nobody else waiting.
- **What the residents build** (the hut, the house, the pier, the raft) is fetched when a first piece of it is shown, or takes shape on the bench: before the rest of the queue. Until it is in, today's shape is drawn. So `built2.settled` is also true while nothing is built.

## Do not

- No mirrored placing (a negative scale): faces turn inside out. The kit has separate states for that (`side_r`).
- Do not change `old.layers`, and do not read `old.layers` to know if a thing is there.
- Do not add textures to these shaders without counting (sixteen a shader on Windows): `models2-look.cjs` prints it.
- A file only the residents' new bodies read (src/robots/acting) says `"bank": false` in its `object.json`: `manifest.json` gives its size and `"own": true`, and the bank does not serve it. Such code asks by `modelFile(id)` (src/render/models2.ts), never by an address of its own: a file asked for by two is then fetched once.
- After adding or remaking a file: `node art/kit/manifest.mjs --manifest`. The bank reads `public/models/manifest.json`. Conflicts in that file: make it again, never merge by hand.

## Look and check

```sh
npx vite build && npx vite preview --port 4174 --host 127.0.0.1 &
NODE_PATH=$(npm root -g) ONLY=home,yard OUT=/tmp/look node tools/lab/models2-look.cjs
#   AT='bench:61,-143,4,1.6,0.8'   looking at x,z from 4 m back, 1.6 m up, yaw .8     TIME=18:20 WX=rain
#   EXTRA='&models=0' today's shapes in the same light       EXTRA='&models=iwa,adan' only those files
```

The whole look, place by place (home, the house from four sides, wood, beach, waterline, under water; noon, evening, rain, night), with draws and triangles by pass and what they come from: `tools/lab/whole-look.cjs` (its head says how; `live` stays on, so it says so when a timed sight has taken the camera).

The stream's own places (workbench, fire, field, shore, house, yard), the residents held at their work 2 to 6 m off: `tools/lab/frames.cjs` with `frames.json` (AT ten,noon,eve,night,moon,rain; SIZE 1920x1080; TOP 20 says what costs most; each line also counts the first frame after the cut). Judge the look here first, beside docs/proposals/look-sample.

The light itself (src/render/sky2.ts the sky's table by the sun's height, light2.ts what it gives the land, post.ts `film2` the finish of the island's air with look 2): `LOOK=2 npx tsx --import ./scripts/node-assets.mjs tools/lab/sky-steps.ts` prints in a second what the screen shows of sky, sunlit and shaded sand for every sun height, and the widest step between two; `… sky-light.ts` says that overcast is never brighter than clear. The finish is a softer film than the other seas have: light sand is to come out at about (212,178,150) by day and at sunset, not white, so give a material its real colour and do not darken it for the light. The sea mirrors a small sky drawn one frame in six: a tool that leaves frames unpainted must paint that one, or the sea turns black (frames.cjs does).

Tones that belong to the whole and not to one file (thatch, rock) are in TONE, src/render/models2-mat.ts. A heavy plant's far shape is halved once more further off (models2.ts `further`), and the shape that throws a near plant's shadow has half its leaves, larger (`fewer`): both are made from the file, nothing to add there.

The residents at their work, and what they hold: `tools/lab/join-look.cjs` (its head says how).

A plant between the camera and the resident it watches (src/ocean/ghost.ts) is with look 2 left out altogether: its leaves one by one, then in a moment its wood; it comes back only once it has been out of the way for four seconds. Its shadow breaks up and goes, and its soft shade lifts, at the same pace (land-shadow.ts `thinned`, open2.ts `open2Thin`): at full strength it read as a hole in the sand, and a few flecks left over as shadows of nothing.

In the page with `?debug`: `seaglass.models2()` says what has arrived and what is drawn, by name.

Checks before you push: `npx tsc --noEmit`, `npm run check:fast`, `npm run check:look` (and with `LOOK=2`), `npm run check:look:app`. The app's page with look 2 against the same page without:

```sh
QUERY='live&tier=high&draw=60' THEN='live&tier=high&draw=60&look=2' npm run check:look:app -- TWICE
```

`draw=60` is needed on both sides: without it the look-off page lowers its resolution when frames are slow, and the new targets take 80 draws of chance. Both looks load in the same number of frames now, so `LATE` is not needed (with it the check fails by itself); if the two frame counts printed ever differ, give it the difference.

## 家のまわりの地面 / The ground about the house (look 2)

- `src/ocean/yard2.ts` lays what gathers about Dot's home, in groups: half-sunk stones with grass at the foot, bleached branches, husks, creepers, drifts of shells and leaves, shoots round the stumps, low plants where the wood thins out. The places come from the place itself (a hash). It reads `keptOff` (residents.ts), the solids and the island's own things, and writes nothing the world knows. What is higher than a sole stands only within 0.6 m of something solid, or it is a tuft, a creeper or a low plant.
- The small things among them go into the draws of `src/ocean/ground-bits.ts` (`extra`), the models by `many`.
- `yardMap` (src/render/ground2.ts) paints four things into an eighth layer of the ground's own texture, since the ground's shader has all its sixteen: earth spilled about the plots, ways worn by feet, leaves gathered, ash about the fire. 46 m square, 4.5 cm a point, painted again only when they build, dig or fell.
- The dug plots are heaped by `soilLook` / `shapeSoil` (ground-bits.ts), each on the sand as it slopes there. The model `hatake` is no longer drawn.
- Rain: `g2Rain` (how wet, how much of a puddle) goes from the ground's colour to its light (`landLit`, shore.ts). Puddles stand where the walked sand's shapes lie lowest.
- LAB: `seaglass.cur.shore.yard.stats()` says how many of each, and how long laying and painting took.

## 森 / The forest (look 2)

- **From afar every tree is a crown of its own** (`src/ocean/crowns2.ts`): tufts of leaves over a dark lumpy dome, as wide and high as its kind grows, on a stick of a trunk, at the tree's own place (`forest.all()`, about 28,700). The old surface over the treetops (`canopyMesh`, shore.ts) stays for rays and the drone's ceiling and is on no layer. Domes grow inside the leaves between `CROWN.from` and `CROWN.full` metres, each at a distance of its own, and the made tree goes at `CROWN.end` (`end` in `forest.model`): change the three together, or a gap or a ring shows. From 72 to 170 m they part from the made trees on purpose (`fr`): some rise over the rest, some are low, paler or yellower, about one in twenty is a gap or a pale one, and the moon lies on the tops. Without it the wood was one carpet by day, one black slab at night. Tint per kind: `TINT` there. After changing a tree's leaves compare both in one picture from 50 m up. What is hidden behind the wood round the camera is left out as they are packed (`DEEP`, `ONE`, `TWO`): seen from inside the forest they had cost 0.9 M triangles. By moon and stars their green is half gone, as the made trees' is, and the moon lays its own colour on the upper leaves, as strong as it is: not a gain on the leaves' green, which made the far wood glow.
- **A plant's leaves are drawn only if its crown is in the picture** (`Draw.crown`, models2.ts): a trunk close by costs its wood alone. A plant's wood changes level by coverage and shows no dots (`cov`, models2-mat.ts); without multisampling the screen of dots is still there.
- **The shadow close by** (`leafShade`) is the middle level's leaves, half of them and larger, on the far level's wood.
- **Feet.** The acting bodies stand on the ground as drawn (`drawnFloor` in `src/robots/residents.ts`). Where a beach bulges, the smooth ground is up to 12 cm higher than its triangles, and they hovered.
- **The floor** (`src/ocean/woods2.ts`): the model `rinsho` (roots at every trunk, boughs, dead wood, twigs) and groups of `shitakusa`. Roots come from under the trunk and go under the soil, thin, at their ends; they lie on a plane, so where the ground falls away under it they are laid lower, and past 16 cm not at all. What is higher than a sole (`marota`) lies only between two trunks nobody can pass between: residents know nothing of any of it and walk through it. It is laid out as far as a fern is drawn (`R`), or one would stand there at once.
- `woodsMap` (ground2.ts) is the ground texture's ninth layer, 256 m square, a quarter of a metre a point, painted again when the camera has gone 72 m: 0 how near a worn way's middle, 1 how near a trunk, 2 under ferns, 3 free. The ways (`WAYS`, woods2.ts) join the places they live and gather at; they are a drawing, not a record of where anyone walked.
- LAB: `seaglass.cur.shore.crown2.stats`, `….woods.stats`.

## 当番の直しで決めたこと / Settled when the whole was mended (look 2)

- **Beside the house.** A plant given `lean: true` (the heliotrope) whose crown would reach the walls is drawn leaning from the house, its near side drawn in. Its place, and all that anyone knows of it, stay.
- **Coming and going.** Leaves appear and vanish one by one by their own number, each whole. A screen of dots over a bush close by read as a net.
- **Rain.** What lies open to the sky is darker and shines. A puddle shows the sky or the dark trees over it by how steeply it is seen, with the rings of the drops; it has no colour of its own.
- **A low sun.** The fine shadow square is widened and moved ahead of the camera (`uL2Deep`), so that posts and people throw their long shadows; what lies in the shade gets no orange from its neighbours.
- **The ground's map** (`ground2.ts`) is sent layer by layer only once the whole has been sent: before that a layer alone left the rest black.

## 光・空・天気・顔 / Light, sky, weather and faces (look 2)

- **Noon.** The sun is pale gold and strong, the shade a light, cool grey: `land2Sky`: the share of the sky (`sk`, light2.ts). Under a crown landLit (shore.ts) lets round, soft flecks of sun by (`g2Crown`), which the shadow map is too coarse for. Past 15 to 34 m the shade of clouds goes slowly over the woods (`l2Vis`). A little haze lies between near and far on the island too (`s2Haze`).
- **Low sun.** The table `KEYS` (sky2.ts) runs from gold at the sun to a peach away from it, and only a breath of rose overhead. After a change run `tools/lab/sky-steps.ts` (no step may be seen as the sun goes down) and `sky-light.ts` (an overcast is never brighter than a clear sky).
- **Rain.** `uS2Fin` opens the picture under a full overcast; wet sand is darker without turning brown. A puddle has a soaked margin and gives little of the sky back where it is looked at from above.
- **Rain on made things** (models2-mat.ts). Thatch, boards, posts and walls darken to about a third of their light and lose some of their yellow; it runs down upright faces too.
- **A lamp's haze** (`beamMat`, acting/soles.ts) takes the way its cone faces from the place on it, not from the cone's points: those gave it rays and a hard edge.
- **The sea.** Beyond some 10 m single points of sun come and go in the water below the sun or moon (sea2.ts), by the picture's own grid and the island's clock.
- **Dot at the bench** (`overBench`, acting/dot.ts): when his chin would come down to the work he lifts his head and looks with his eyes; hands and body stay as the job set them.
- **Kamemaru's lids** are turned to hang to the outside while half shut (`lidTurn.kind`). Rakko's brown is lifted by night only. Rakko eats, grooms and shivers upright on dry ground; on its back only where there is water.
- **Words on the live page** carry their own shade with look 2, round the letters and stronger the brighter or busier it is behind them (`--sh`: `sample`, src/live/live.ts; `#live.look2`, live.css). The haze behind them only softens and is never black: a black oval, however soft, shows on a plain sky and on sand.
- **Drops on a wet body** (acting/material.ts) are some ten pixels wide or not there: they fade by their size in the picture. At one or two pixels they were static on Dot's face.
- **No shadows under a full overcast**: `land-shadow.ts` leaves them out while the sun's light is under 0.008 in all. Whoever makes the sun (`sk`, light2.ts) stronger looks at that limit too: a little over it costs 60 to 90 draws in the rain, for nothing seen.
- **Where a body stands at its work** (acting/stance.ts): a place it can walk to straight from where the island stopped it, found again if it stopped elsewhere than was foreseen or cannot get on; round a post by the side that gives. It is drawn only, the island's place stays.

## 海の底とサンゴ礁 / Sea floor and reef (look 2)

- **Never turn a ground picture by an angle that varies with place.** It turns about the world's origin: 200 m from there a small change of angle draws it out into streaks. `SAND2` (surface.ts) pushes it to and fro by a few metres instead.
- **Shade under the water.** With the lens in the sea the shadow maps are drawn there too (main.ts); the corals about it throw theirs through `Reef2.shade()` (reef2.ts), by the files' own shadow shapes, into the near square only. `reef-lit.ts` reads them once for sun and nets of light.
- **Nets of light**: `reefNet` (reef-lit.ts), a hand or two wide over some metres of water. Three `caustic` a pixel under the water, one where the light tier runs. They need sand short of white: `sunny` takes the sunlit sand down while the lens is under water, and only then.
- **Fish for the picture** (school2.ts): chromis over branching corals, a few rounds of sergeants. None comes from nothing or goes before the lens (`scripts/school2-check.ts`). Chromis have their coral: past some forty metres (each colony between 36 and 46) they are down among its branches and rise as the lens comes nearer; at dusk they go down, colony by colony, and stay there whole till the morning; one down in there is left out only from 14 to 18 m on. One coral to a square of 6 m has them, by its place alone. Sergeants are there out to where the water has taken nine tenths of their contrast (76 m in the island's clear water, `stats.sight`), and by night keep low and slow. One right before the lens moves aside. Each place comes from its number and the time; no chance, nobody counts or eats them. A coral hemmed in by taller rocks has none, over lower neighbours they swim higher (`ring`): without it they swam through a brain coral. LAB: `seaglass.cur.school2.on`, `.stats`.
- **Shafts of light** (post.ts) begin some metres before the lens: one the lens stood in was milk over a resident two metres off.
- **The refraction** (sea2.ts) bends nothing in the outer eighth of the picture: past the edge there is nothing to read, and the last row came out as bars.
- **Reef that nobody can see.** For a lens in the air a colony under the sea goes once it covers under `FEW` points of the picture (reef2.ts; LAB: `seaglass.cur.reef2.few = 0` draws them all), each at its own distance, by the levels' own cross-fade. Seen steeply (from the sky) the same colony covers more and stays.
- **Far ground in fewer triangles** (`coarser`, reef-cull.ts): the same corners, fewer of them, blocks of two from `COARSE` 70 m, of four from 125 m. Rims keep all corners, so no gap; the water's edge is never coarsened, since sea2.ts lays the beach over those very triangles. They stand after the fine ones in the index: whoever walks a ground's index stops at `geometry.userData.fine`. LAB: `seaglass.cur.reef.coarse = false`.

## Chance in the published page

The build's minifier throws out a call whose value nobody uses, and `Math.random();` is one. A draw that is owed must be taken with `spend(n)` (`src/render/model-file.ts`). Only a built page shows the difference:

```
BUILT=1 QUERY='live&tier=high&draw=60' THEN='live&tier=high&draw=60&look=2' npm run check:look:app -- TWICE
```

## 畑のハマササゲ / The field's crop (look 2)

- `dressPlot` (src/robots/things2-table.ts) hangs a model of `hamasasage` (art/objects/hamasasage) on each of a plot's four places. The state comes from the plot's own growth (`CROP`), read only; the model is never scaled. A later state is the earlier one with more leaves, runners, flowers and pods. Its foot follows the earth as it is heaped (`earthAt`).
- After a storm the withered plant stands on the tilled plot till it is sown again. That is kept in `withered` (residents.ts), for the look only, not in the save: after a reload the plot is bare.
- LAB: `seaglass.cur.residents.fieldDev` sets the plots so far on for a picture: `for (const pl of F.PLOTS) { pl.s = 2; pl.at = seaglass.clock.ms - 0.6 * F.GROW; } F.draw()`.

## 葉の縁 / The edge of a leaf (look 2)

- Every leaf is a piece of its own, bent along and hollow across; its outline is not in its points but cut in the fragment shader (`src/render/leaf-edge.ts`, shared with the kit's stage). `held()` in `art/kit/leaf.py` makes such leaves of 12, 8, 4, 2 or 1 triangles; the numbers of the outlines stand in both files: change both.
- The picture's coordinates carry it: `1 - v` = kind + how far along the leaf. Kinds 1 to 7 are the plants' own leaves, 8 one triangle far off with its corners taken off, 9 a fern's frond as one band whose leaflets the shader cuts. 0: not cut (stalks, flowers, all older files). Only stuffs that let light through (`trans`) are looked at: bark tiles its picture over many units.
- What the round edge saves in triangles goes into more and smaller leaves. A plant's inside is filled with large dark leaves (`inside`, kusatobera), never with a closed lump: that shines like one.
- No two plants of a kind are quite the same green: by where each stands (`M_PLANT` in models2-mat.ts, no dice).
- While a plant's model is on its way nothing stands in its place, and then its leaves come out one by one. Today's shapes, dark lumps from afar, are drawn only if the model will not come (`Many`, models2.ts; `beside`: their far meshes).

## 朝夕の葉、遠くの夜 / Leaves at a low sun, the wood by night (look 2)

- Gold light on green at full strength is mustard. `l2LeafSun` / `l2LeafSky` (light2.ts) take some of the red out of a low sun for leaves alone, and give their shaded side more of the sky's cool. Whatever draws a leaf by itself uses both (`airLit2` with `trans`, `M_LEAF`).
- The wood's haze starts at 22 m and is dark by night (sky2.ts, the swaps in `SKY2_COMMON`): nearer or paler, it lifts the blacks and the wood is grey.

## 浜 / The shore (look 2)

- `src/ocean/tide2.ts` lays what the sea leaves: dried sea grass, shell grit, sticks along the last high tide's line (0.97 m), more thinly along an older one (1.24 m), grit at 0.74 m; and beside each log and rock what has caught there. The lines are heights, so they follow every bay. Places come from the place alone, never from the island's dice.
- Its small things are kinds of `ground-bits.ts` (`BitsWorld.kinds`), one draw each. Kinds with `tries: 0` are placed only by `extra`. Limestone chips and slabs (`shard`, `slab`) lie where the land's own map is stony (`rock`), such as beside the raft.
- A driftwood log lies along the slope as drawn (shore.ts); its solid is where it was.
- `iwa` is thinned with folds hard only past 108 degrees: at 62 every pit's wall was a fold and the stone looked cut from paper. Slabs stay under 0.19 m: larger ones show their flat faces.
- `M_TIDE` (models2-mat.ts, the stuff `rock` alone): wet up to where the sea stood a little while ago (`uWetH`), and a dark film at the foot, below about 0.8 m.
- `src/robots/prints2.ts`: hollows where drawn feet have stood on sand. One draw, at most 420, gone after 260 s or when the sea runs over them. Read off the drawn body after it is posed; nobody is told.
- Rakko's shells are heaped by `dressPiles` (things2-table.ts). How many there are comes from his own count, as before.
- The beds: ridges and furrows are in the shape (`heaped`, ground-bits.ts), crumbs in the shader, clods and the stones at the rim are laid by `yard2.ts` at the height of the bed there (`soilAt`).
