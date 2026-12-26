# Rakko, remodelled at the quality of the sample Dot

Rakko is a real sea otter in the game, not a robot (`voices.ts`, `creatures.ts`, the owner's notes). So the
"construction" is an animal's: layered fur, webbed feet, claws, pads, a wet nose, a kelp scarf. No panel seams.

Files: `out/rakko.glb` (model), `src/rakko.ts` (driver, same `Robot` interface), `build/rakko.py` (builds the model),
`build/port.py` (makes the driver from the game's own `update()`), `build/renders.sh` (every picture), `build/gap.js` (measures paw to food),
`page/` (the sample's beach with Rakko in it).

## Features

| feature | state |
|---|---|
| dark brown coat, cream face from under the eyes down throat and belly | kept; brown is lighter and warmer than 3a281b, because the fur throws its own shadows; edge between the two is now broken fur |
| no mouth, no cheeks (owner's wish) | kept |
| big black nose, broad above, narrowing down, slightly proud | kept; nostrils, a groove and a pebbled wet skin added |
| small, wide-set, drooping eyes with a glint | kept; a small upper lid added; the eye looks brown from inside |
| three-lock tuft | kept; three dark locks standing clear of the fur, on a slightly flatter skull so the height stays the same |
| small round ears, five whiskers a side | kept; whiskers now rise from dark pads and droop |
| kelp scarf, knot on its left, two loose ends | kept; now two ruffled blades with a stalk and small floats; it is much wider than the old ring; the loose ends sway (new) |
| mitten paws | kept; claws and pads added; each paw now turns at the wrist (new nodes pawL, pawR) and grips what it holds |
| webbed hind feet | kept; 5 toes with claws and pleated web (old: 4 toes) |
| flat paddle tail, big round seat | kept; furred |
| its own stone with a white line | kept; white vein; moved (see joints) |
| urchin, crab, clam, or a found shell in the paws | kept; urchin, crab and clam remodelled; a found shell still hangs on `hand` |
| head | scale 1.18 -> 1.19 |
| light, carried load | none, as before: `light` and `carry` are not returned |

## Height (metres, at the island's scale of 1.2, top above the root)

| pose | old | new |
|---|---|---|
| on all fours | 0.419 | 0.419 |
| sitting up | 0.926 | 0.927 |

The seat goes 0.066 below the root when sitting (old 0.044), so it presses about 2 cm deeper into the sand.

## Joints (unscaled, body frame unless said; +z is the nose, y is up)

| part name | parent | old | new |
|---|---|---|---|
| body | Rakko | 0, .18, 0 | same |
| head | body | 0, .02, .31 | same |
| jaw | head | 0, -.034, .100 | 0, -.040, .119 (on the new surface) |
| eyeL / eyeR | head | +-.054, .043, .122 | +-.071, .051, .163 (on the new surface) |
| eye (gaze point) | head | 0, .044, .150 | 0, .052, .178 |
| armL / armR | body | +-.072, -.070, .210 | +-.074, -.070, .210 |
| pawL / pawR | armL / armR | part of the arm | 0, -.096, -.006 (the heel of the paw) |
| thighL / thighR | body | +-.110, -.045, -.255 | same |
| footL / footR | body | +-.110, -.080, -.300 | same |
| rump (shown only sitting) | body | 0, -.050, -.290 | same |
| tail | body | 0, -.010, -.365 | same |
| stone | body | 0, -.155, .060 | 0, -.150, .128 (nearer the paws) |
| hand | body | 0, -.150, .140 | same |
| food > urchin, crab, clam | hand | 0, 0, 0 | 0, -.043, .035 |
| scarf | body | ring at z .235 | node at 0, 0, 0; blades at z .232 |
| scarfEnd1 / scarfEnd2 | body | fixed | .099, -.114, .263 / .098, -.121, .266, moving |
| torso | body | part of body | 0, 0, 0 |

The old head's inner positions are before its own 1.18 scale. Mesh names are `<part>_<material>`; materials are
`rakko_fur`, `_nose`, `_skin`, `_wet`, `_kelp`, `_hard`. `_AO` is a custom vertex attribute (how open each point is);
other viewers ignore it.

## Acts

`build/port.py` copies the game's `update()` for the otter word for word. Changes made on purpose:

- the two loose kelp ends sway;
- each paw is laid on its own side of the food, and the arm is turned and reached out so that the wrist gets there
  (the arm's fur stretches up to 1.25 times, and the shoulder follows up to 5.5 cm, under the kelp);
- eating on its back: the food goes to its mouth, wherever the head is, and the paws go with it; it bends its head to it;
- cracking a clam: both paws hold the clam through lift, blow, look, turn and mouth; the lift is 4.5 cm (old: into the belly);
- a crab is rocked in the paws, not spun (its legs would sweep through them);
- showing or admiring a found shell: the shell is held in both paws in front of the chest (old: `hand` stood behind the
  paws when showing, and inside the neck when admiring); the stone stays lower on the belly meanwhile.

Paw to food, measured by `build/gap.js` (nearest points, unscaled model millimetres):

| moment | to left paw | to right paw | to the face |
|---|---|---|---|
| urchin, resting / raised | 1.7 / 0.0 | 0.0 / 1.0 | 102 / 0.0 |
| crab, resting / raised | 0.2 / 0.6 | 0.0 / 0.1 | 91 / 0.1 |
| clam, resting / raised | 0.3 / 0.4 | 0.0 / 0.7 | 119 / 0.0 |
| cracking a clam, 7 moments of a round | 0.3 to 0.4 | 0.2 to 0.4 | 0.6 at the mouth |

Seen in stills with the finished model: idle, sit, walk, collect, pile, show, admire, sleep, groom, dive, swim, float,
eat, work (crab and clam), demo, and night. Not seen: the nod and cue beats while talking, and any act in motion.
The shell in show and admire was a stand-in, not the game's own.

## Cost

| | triangles | draws |
|---|---|---|
| sample Dot | 50,958 | about 23 meshes |
| new Rakko, whole file | 50,375 | 26 meshes |
| new Rakko, drawn in a pose | 43,897 to 46,497 | 21 to 23 |
| old Rakko, drawn in a pose | 15,680 to 16,064 | 48 to 49 |

The drawn counts are without the shadow pass. No frame rate was measured.

The fur is now cut out strand by strand at the tips (alpha test at .5: `_d` texture alpha times vertex alpha). That costs
no triangles, but the graphics card must test each point of the fur. The effect on speed was not measured.

## Known weak points

- Very close, separate locks can still be seen, more like thick bristles than soft down.
- The fur does not look wet in the water.
- Sitting, the belly fur still ends in a visible hem above the seat; the seat is now furred all round.
- On its back, seen from the feet, the face is hidden behind the chin.
- In moonlight from behind it is almost a black shape.

## Sources

Shape, fur, skin, kelp and food: all made here by `build/`; nothing downloaded. The beach is the sample's own
(`page/CREDITS.txt`: one CC0 bark texture from Poly Haven, three.js and the meshopt decoder under MIT).
