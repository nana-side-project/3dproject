# Kamemaru (カメマル): what was kept, what changed

"Current" is what the island draws today: `creatureKit(...).makeKame` = `makeChibiTurtle('kame')` in `src/robots/creatures.ts`.
`src/robots/models.ts` also holds an older solar-shelled robot `makeKame`; nothing uses it, and it was not the model here.

Kamemaru is an **animal**, an old green turtle ("本物のアオウミガメ（生き物）", `src/robots/voices.ts`), not a robot. So the sample Dot's
quality is carried over as real turtle construction (separate raised scutes with bevels and gaps, scale plates, belly plates, a neck with folds),
not as bolts and panels.

## Features

| Feature | Now | New | |
|---|---|---|---|
| Straight face, no brows | two black dots, one level line | the same, eyes are glossy balls in a ring; each has a real lid that comes down to blink, sleep and bask (it used to be squashed flat) | kept, detailed |
| Red cheeks | flat round discs | round matt pads, softly domed, same place and size (radius 3.0 -> 3.2 cm) | kept |
| Two-leaf sprout on the crown | stem, and leaves floating 4 cm above it | one plant: stem, two leaves with veins, growing from a pinch of moss | kept, joined up |
| Brown shell, quiet scutes, 5 along the middle and 4 each side | painted lines on a smooth dome | the same 5 + 8 as separate raised plates, faint growth rings, mottling, rubbed edges, a few old scratches; matt, no gloss coat | kept, now built |
| Edge of the shell | plain band | 24 edge scutes, the edge lifting over the neck | new detail |
| Cream rim | smooth ring | ring with fine joints | kept |
| Cream belly | smooth ellipsoid | flatter belly with plate joints | kept |
| Blue-green skin | one flat colour | the same colour, paler under chin and flippers; matt; scale plates on crown, nape and flippers, very fine skin scales on the face | kept, detailed |
| Big round head | ellipsoid 30 x 27 x 29 cm | same size, short blunt snout, full cheeks, flatter behind so it clears the shell | shape refined |
| Fore-flippers | short ovals | a rounded upper arm with skin folds that flattens into a longer curved blade: reach from the middle 53 -> 59 cm | changed |
| Where the limbs leave the body | flippers pushed into the rim | the skin between rim and belly is one sheet that swells into shoulders, hips and tail root, with folds; the limbs come out below the rim | new detail |
| Hind flippers | small ovals | small curved paddles on rounded thighs | changed |
| Old age | only in the text | two soft creases under each eye, old scratches | added |
| Tail | none | a short ringed tail, wide at the root | added |
| Nostrils, claw, barnacles, spectacles, moving jaw | none on the current model | none | unchanged |

Colours (sRGB, painted): shell 744a30 with 956a48 and 523727 (was 6e4529) · skin 69a287, plates 4d8069, pale cfe0bd (was 679c82) · rim f0e3c0 (was f1e2b8) · belly e3d09c (was e2cf9a) · cheeks c94a3e (was d8423a) · sprout 5fa03c / 86b254 (was 5d9a3e) · eyes 140f0d (was 1e130d).

## Size (metres, scale 1; his left is +x, forward +z)

| | Now | New |
|---|---|---|
| Height standing, sand to leaf tips | **0.550** | **0.550** |
| Whole model at rest, x | -0.533 .. 0.533 | -0.586 .. 0.586 |
| y | -0.110 .. 0.430 | -0.110 .. 0.442 |
| z | -0.504 .. 0.716 | -0.538 .. 0.751 |
| Point between the eyes at rest | 0, 0.155, 0.690 | 0, 0.159, 0.714 |

## Joints (at rest, from the root)

| Node | Now | New | Moves |
|---|---|---|---|
| JBody | 0, 0, 0 | same | lift y, pitch x |
| JNeck | 0, 0.060, 0.440 | same | nod x, turn y |
| JHead | 0, 0.140, 0.570 | 0, 0.140, **0.598** | tilt z |
| JEyeR / JEyeL | -/+0.085, 0.155, 0.688 | -/+0.089, 0.158, 0.709 (middle of the ball, below the skin) | the mesh inside turns 2.25 rad and sinks 3 mm = blink, shut. The joint itself keeps its scale 1, 1.1, 1 |
| JEye | 0, 0.155, 0.690 | 0, 0.159, 0.714 | `Robot.eye` |
| JFrontR / JFrontL | -/+0.280, 0, 0.220 | -/+0.280, **-0.036**, 0.220 | x feather, y sweep, z raise; slides on the swimming upstroke |
| JBackR / JBackL | -/+0.180, -0.010, -0.360 | -/+**0.190, -0.034, -0.352** | x, y, z |
| JSprout | 0, 0.330, -0.020 (middle of the stem) | 0, **0.311**, -0.018 (foot of the stem) | sway x |

## Parts in `kamemaru.glb`

`Kamemaru` > `JBody` [`Body`] > `JNeck` [`Neck`] > `JHead` [`Head`] > `JEyeL` [`EyeL`], `JEyeR` [`EyeR`], `JEye`;
`JBody` > `JFrontL` [`FrontL`], `JFrontR` [`FrontR`], `JBackL` [`BackL`], `JBackR` [`BackR`], `JSprout` [`Sprout`]. Mesh names in brackets.

| | Triangles | Draws |
|---|---|---|
| Sample Dot, with hammer | 50,958 | 20 |
| **New Kamemaru** | **38,220** | **10** |
| Current Kamemaru | 13,600 | 17 |

Body 20,008 · Head 7,688 · Neck 1,980 · fore-flippers 1,916 each · hind flippers 1,196 each · Sprout 864 · eyes 728 each.
One material, three 2048 pictures (colour, normal, roughness with gloss coat), file 1.6 MB. The `_AO` attribute holds each part's own shade for the sample's lighting; other viewers ignore it.

## Robot interface and acts

| Member | |
|---|---|
| root, update | `src/kame.js`: the cycles of `makeChibiTurtle` moved over joint for joint, apart from the changes below |
| eye | `JEye` |
| hand, carry, light | he has none now and none was added. What he holds still hangs at 0, 0.5, 0.27 from the root, and his night glow is drawn by `residents.ts` from y 0.45 |

Acts his code answers to, all kept: demo, idle, walk, look, sit, sleep, bask, swim, graze (spells with bites and swallow), breathe, float, plus looking at things, talking and listening, blinking, and lying on the bottom. Other acts fall back to standing, as now.
Rendered: idle, walk, sit, sleep, bask, graze, swim, breathe, sleep on the bottom (`out/8-acts.png`). Run and measured but not rendered: demo, float, look, talking and listening.

Changed in the cycles, each marked NEW in `src/kame.js`:
1. Ashore the fore-flippers press down on the push and swing forward clear of the sand. It was the other way about.
2. Body height ashore 0.12 -> 0.108, so the belly rests on the sand.
3. Flippers laid down less (ashore .15 -> .05, on the bottom .30 -> .16), because they are longer and leave the body lower.
4. The sprout bends from its foot.
5. Swimming, the upstroke is 0.6 -> 0.44 rad and JFrontL/R slide out 4.5 cm and down 2.2 cm with it. Turned about a fixed joint, the flipper cut up through the rim of the shell.
6. Eyes shut by turning the ball so the lid faces out, not by squashing.

## To settle before it goes on the island

- `residents.ts` takes his body radius from the model's box, so his radius for walking round things grows from 0.486 to 0.519 m.
- The island uses its own shaders; colours were only judged in the sample's light.
- The skin round the shoulder does not stretch: the limb turns inside a fixed swelling. At the end of a stroke a hard crease shows where they meet.
- Stills are set 1.8 cm down into the sample's uneven sand, both models alike in the comparison.

## Sources

Modelled and painted by script for this project (`build/shape.py`, `build/bake.py`); no outside assets in `kamemaru.glb`. The beach, light and Dot in the stills are copies of the sample; see its `page/CREDITS.txt`.
Rebuild: `cd build && <python with numpy and pillow> bake.py 256`, then `bash build/all.sh`.
