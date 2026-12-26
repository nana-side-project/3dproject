# What the new bodies can do, and what to add before they are finished

Read on 2026-12-24 (Rakko's files of 15:33, Kamemaru's of 15:31; both may still change). Nothing was rendered; I looked at the existing pictures.
Marks: **[read]** in the code, **[measured]** from the .glb files, **[worked out]** by arithmetic from those, **[estimate]** a guess to be tested.
Paths: `cast/`, `sunB/`, `wt-kit/`, `light-weight/` are in `WORK/`; `src/` and `docs/` in `REPO/`.

## 1. Settle these first; they decide how the parts are built

**A. Skin the bodies instead of adding loose parts.** [measured] None of the four files has a skin or a morph; every joint moves a rigid mesh. New Lantern is 24 draws, Rakko 21-23, sample Dot 20-23, Kamemaru 10. Doing section 3 with loose parts adds about 35 more, and each is drawn again in the near shadow; the ceiling is 400 for everything, shadows included (`light-weight/PLAN.md:47`).
One skinned mesh per material, robots with each vertex on one bone, animals with soft weights, gives roughly 6-8 draws a robot, 6-7 for Rakko and 1-2 for Kamemaru [estimate], with as many joints as we like. It also removes the seams the makers list as weak: Rakko's waist and seat, Kamemaru's shoulder.
Cost: `src/` has no skinning or morph code today [read: no match], and the residents' materials are hand-written (`src/robots/residents.ts:80-145`), so colour, shadow and any depth pass need it. Try it on one body first. If it fails, use loose parts and drop priority C of section 3.

**B. All of them are over the agreed size.** Agreed: 25,000 near / 8,000 / 2,000 / 800 shadow, same joints in all (`wt-kit/art/RULES.md:104`, `light-weight/PLAN.md:129`). Now: Dot 50,958 with hammer, Lantern 50,722, Rakko 43,897-46,497 drawn, Kamemaru 38,220. Cut and add joints in the same pass: joints added after thinning are done twice.

**C. One meaning for left and right.** Facing +z with y up, **+x is the body's left**. Rakko, Kamemaru and the sample Dot name it so. Lantern calls +x "right" (`JFootFR` at x +.398; `cast/lantern/FEATURES.md`, part names), and today's Dot code calls +x the right hand (`src/robots/models.ts:129`), so today's hammer is in the +x hand and the sample's in the -x hand. Name by the body: `L` = +x. Keep Dot's tool in the +x hand unless the owner says otherwise; the kit's `hand_l`/`hand_r` (`OBJECTS.md:536`) must say which x.

**D. The pose does not tell the ground.** `update()` gets walk, stride, look, act, task... (`src/robots/models.ts:10-20`) but no heights, and the root only takes position and heading (`residents.ts:4249`); only Kamemaru on the sea bottom tilts (`:4251-4257`). Feet on uneven ground need one more **read-only** input: the ground height under each foot. No model can do without it.

**E. No new random draws.** Making any three.js object draws an id from `Math.random`, and the residents' draws come after (`residents.ts:383-386`). So all joints and markers belong **inside the .glb**, loaded by `model-file.ts` which gives the chance back. Lantern's driver still makes 4 meshes while starting (`cast/lantern/src/lantern.js`, `mesh()`, `cursor`, `ray`): move them into the file. Do not add or drop `Math.random` calls in `update` (Dot's blink and glance `models.ts:191-193`, Kamemaru's blink `creatures.ts:628`); use `variant(key, n)` for new variety.

**F. Freeze the body numbers before swapping.** They are measured from the model (`residents.ts:1307-1316`); Kamemaru's radius would go .486 to .519, Lantern's height .834 to .789. New lids, toes and hands must not count either.
Also: `eye` is read back. A photo a resident takes saves the eye's place (`residents.ts:2920-2922`, `sense` `:4160-4164`), only when the camera is near. A more lively head therefore changes that saved number. Keep a still "eye for the record" beside the moving one, or accept it knowingly.

## 2. What the bodies must do, and what they can do now

What really gets held [read, `residents.ts:4278-4286`]: driftwood (.68 x .11), hut piece (post 1.02 x .07), plank (.575 x .06 x .39), grass bundle (.24 x .9 x .24), stone (.26 x .14 x .22), coconut (.30 x .20 x .21), shell (.12), sea find (.16-.30). It hangs at a fixed point (0, .5, .27), not in hands (`:1297`); on Rakko it hangs from `hand` and so is drawn 1.2 times larger.

| | Dot (sample) | Lantern | Rakko | Kamemaru |
|---|---|---|---|---|
| Two-handed grip | No. Fingers are one lump with the forearm, frozen: one hand pinches a peg, the other a hammer. The hammer **head** is part of the forearm mesh | Cannot grip. A tray that appears when needed | Yes for urchin, crab, clam (`cast/rakko/src/rakko.ts`, `holdFood`); sizes known only for those, a carried stone or log would sink into the paws | No hands, no holding point |
| Reach | .33 + hand = .39 from a shoulder at .58. Ground: only squatting and leaning. **Up: .97, its own head is 1.14 high**; a raised arm must go round a head .26 wide each side | A foot reaches .61 from the hip: from the ground to 1.09 | .12 m arm, up to about .21 with fur stretch and shoulder slide. Not its own ears or top of head | Flipper .31, one stiff blade |
| Pole, bundle, board | Log .11 thick is more than the fingers close on: must lie on forearms and open palms | Only what lies on the .29 x .27 tray; a .68 log or .9 bundle overhangs | Hug to the chest, upright | Only on the shell |
| Bowl, rope | Needs wrist turn; no wrist joint | Tray only | Bowl between paws; rope no | No |
| Eyes, head, body | Eyes slide, head turns; no waist | Dot in ring, then whole box; box limited to -.30..+.27 rad, never tipped sideways | Eyes fixed; head on one joint; body one stiff piece | Neck x, y; head only z |
| Lids | Eyes squashed flat | None | Eyeball squashed to 12% behind a fixed lid fold | **Real lid, any amount** (0..1): half lids are free |
| Feet on uneven ground | Ankle exists, but the leg is .210 long for .202 needed: **reserve 8 mm**, foot stays planted .11 m a step | Solved per foot, but on flat ground only. Reserve .108 standing, **.027 at the end of a stride**; a 10 degree slope needs .07 | Thigh not driven, no knee; feet slide | Blade cannot lie flat while the shoulder is raised |

Size on a 1080p picture [worked out], pixels at 5 / 10 / 20 m with a 40 degree lens (at 60 degrees take two thirds):

| Dot's eye | Dot's screen | Dot's antenna tip | Lantern's ring | Lantern's dot | Rakko's eye | Rakko's paw | Rakko's ear | Kamemaru's eye | flipper | sprout |
|---|---|---|---|---|---|---|---|---|---|---|
| 19/9/5 | 107/53/27 | 12/6/3 | 68/34/17 | 11/5/3 | 17/8/4 | 21/11/5 | 12/6/3 | 10/5/2 | 104/52/26 | 40/20/10 |

So lids, ears and fingers read to about 8 m; past that only head, neck, arms, posture, ring and sprout do. Spend joints there first.

## 3. Parts to add

Costs are [estimate]. "Loose" is extra draws if A is refused; skinned, nearly all are 0. A = needed for the work itself, B = expression that reads at 10-20 m, C = close shots.

### Dot (needs a real re-export; the sample is one frozen pose)

| | Add | For | Triangles | Loose |
|---|---|---|---|---|
| A | **Neutral pose** for arms, hands, legs, with no tool in the mesh. The sample is built from a posed list (`docs/proposals/look-b-diorama/blender/dot.py`, `pose['arms']`, `ham_head`) | every act but hammering | 0 | +1 hammer (the kit has its own) |
| A | **Longer legs**: hip back at the frozen .36, thigh + shin about .32, ankle .075: reserve .035, planted stance .29 m, so about .6 m a cycle. Torso and head lose about 7 cm to stay at 1.177 | feet that stop sliding; slopes | 0 | 0 |
| A | `JHandL/R` (pitch, yaw, **roll**), `JFingersL/R` + `JTipsL/R` (both fingers together), `JThumbL/R`. Five shapes: open, flat palm up, pinch (peg, cord), round 12-30 mm (handle), wide hook (log, bowl rim). Fingers 15% longer | all holding | +400 | +8 |
| A | `JChest` at the orange belt (bend .6, twist .5, side .2) | lifting, digging, chopping, looking under | +250 | +1 |
| B | `JAntenna` at the collar, a spring; rod, coil and tip are now split over two meshes | weight and stopping, at 10 m | 0 | 0 to +1 |
| B | Eyes: 3 shapes as morphs (wide, half from above, flat closed); mouth on **its own joint** (now drawn from the head's origin, so widening it moves it) | face at 5-8 m | 0 | 0 |
| C | `JNeck` below the head, so it can push forward without turning | peering at work | +60 | 0 to +1 |

Overhead: with this head and these arms it cannot work above about 1.0 m. Hut beams (posts 1.7) and house plates (2.15) stay out of reach; there the piece must be raised on open palms before it flies into place (`launch`, `residents.ts:359-363`) or pushed up with a pole.

### Lantern

| | Add | For | Triangles | Loose |
|---|---|---|---|---|
| A | **Front feet that become hands**: the orange sole opens into 3 petals (`JToeA/B/C`), closed looks as now. One lifted foot picks, turns, places on the tray; same shape on all four, moving only in front | stones, coconuts, shelf, husks, cord, lab work | +300 a foot, 1,200 for four | +6 |
| A | **A seat**: a skid ring (radius .12) round the lamp cage, so it can sit down fully (box .30 lower, today at most .22) and use **both** front feet. Standing it can spare only one: the balance point lies on the line between the other two feet, and the present shift back of .05 clears it by just .035 | two-handed work | +250 | 0 |
| A | **The tray's folded place** (`JSlate` slid flat under the cradle) and a lip or 2 pads. Now it pops out of nothing, once per carry | every load | +150 | 0 |
| A | Ankle sideways (z) as well as x; body tilt to the slope and lower hips. Driver only | reserve .027 at stride end | 0 | 0 |
| B | **Ring that can dim by part**: angle and height stored per vertex, one number for "how far shut from above", one for "from below", one for a bright spot. Gives blink, half shut, narrowed, pointing, without lids or brows; reads at 20 m | its whole face | 0 | 0 |
| B | Box may tip sideways (z +-.15) and the dot move up and down over the same .06 as sideways. Check the ball seat clears. Driver only | head on one side | 0 | 0 |
| C | `JHandleBack` or a small flap as a loose, swinging part | weight at a stop | 0 | +1 |

Choice for the owner: feet as hands (I recommend it: nothing new shows when it walks, and "no hands" stays true) or a pair of thin folding arms under the cradle (about 2,000 triangles, 8 loose draws; easier two-handed work, but a new feature on the body). Check early in one render that a front leg folded in to the tray clears the ring.

### Rakko

| | Add | For | Triangles | Loose |
|---|---|---|---|---|
| A | **Soft spine**: `JHip`, `JWaist`, `JChest` in one skinned body, taking in torso, rump and thighs | sitting without the seam, curling, hugging, rolling, standing to carry | **-2,400** (no rump) | -3 |
| A | `JKneeL/R` and a driven thigh, foot able to lie flat under the hips | waddling upright with a stone or log in its arms (it gathers both, `residents.ts:3092`, `:3001`) | +200 | +2 |
| A | `JElbowL/R`, arm 15% longer inside the fur, **paw that curls** (one bone for the toes) | holding stone, log, shell; washing its face | +200 | +4 |
| A | Points: `at_hug` (chest, upright), `at_belly` (on its back), `at_pouch` (under the left arm, for its own stone, which now appears and vanishes) | carrying, stowing | 0 | 0 |
| B | `JNeck` between chest and head, the scarf's upper edge weighted to it | looking round without turning the body | 0 | 0 |
| B | **Real upper lids** `JLidL/R`, turning down from the present fold (keep the droop), plus a small lower lid | blink, doze, narrowing; dark eye on dark fur reads only by the lid's paler edge | +300 | +2 |
| C | `JEarL/R` (now fused into the head fur): folded back under water, towards a voice | listening | 0 | +2 |
| C | `JWhiskL/R` forward and back; `JTail2`; a "wet" number that darkens and smooths the coat from the true wet state | searching the bottom, coming ashore | 0 | +3 |

No brows, mouth or cheeks added. Chewing stays the small chin flap.

### Kamemaru

| | Add | For | Triangles | Loose |
|---|---|---|---|---|
| A | **A carrying place on the shell**, `at_pack`, behind the sprout, tilted flat; plus `at_nose` in front. He can pick up a sea find (`residents.ts:1961`, `:2033`); with no hand it would float at (0, .5, .27), above his neck | the only things he holds | 0 | 0 |
| A | `JWristL/R` half way along each fore-flipper, skinned; shoulder skin weighted to the arm | blade flat on the sand while the shoulder pushes; wiping, patting, pointing, sweeping something up | +200 | +2 |
| A | `JNeck` slides (out .05, in .04) and `JHead` gets its own x and y; now only z | reaching, nodding, eyes then head then neck; reads at 20 m | +150 | 0 |
| B | `JLeafL/R` and a spring on `JSprout` | he has no brows and must not smile: the sprout shows weight, wind and a stop. As physics only, never as a mood | 0 | +2 |
| B | Half lids by the present lid (driver only) | sleepy, basking | 0 | 0 |
| C | A **small slit** at the middle of the mouth line, shut by default: breath at the surface, grazing. Straight line whenever shut. The list says no moving jaw, so ask the owner | biting grass, breathing | +150 | 0 |
| C | `JTail`, hind-flipper tips | crawl, steering | 0 | +3 |

He cannot lift anything on to his shell by himself. The world never says how it got there, so show nose or flipper nudging it, then it on his back, with no invented helper.

## 4. The same markers on all four

Empty nodes, no triangles or draws. Axes: **y along a held bar towards the thumb, z out of the palm**.

- Body: `at_hand_l`, `at_hand_r`, `at_carry` (both hands together), `at_look` (between the eyes), `at_eye_record` (still, see 1F), `at_foot_*` at the middle of each sole with its half length, `at_chest` (what a hug presses on). Keep today's names `eye`, `hand`, `carry`, `light` for the island.
- Pole vectors for elbows and knees, joint limits and rest lengths as data in the file, so the solver needs no typed numbers.
- **The objects need them too.** The kit gives one `grip` to `maruta`, `ita`, `koya-*`, `sanbashi-ita`, `ashi`, `ishi`, `coconut`; none to `tsubo`, `abura-zara`, `takezao`, `takigi`, `nawa`, `sekkai` (`wt-kit/art/RULES.md`, object table). Two hands need `grip_l`, `grip_r`, a thickness and a kind (bar, edge, underside, rim). Tell the object makers now.

## 5. Order of work

1. Skinning trial on Kamemaru (one material, 10 draws, smallest file), in the island's own material with shadow. Half of the rest depends on the answer.
2. Left/right names, neutral poses, markers, bone names: changes to files, no new shapes.
3. Rakko's and Kamemaru's makers, before they close: spine, knee, elbow, lids; wrist, neck, pack point.
4. Lantern: the owner's choice on hands, then petals, seat, folded tray, ring by part.
5. Dot: rebuild from `dot.py` with legs, hands, chest, antenna. The largest piece, and Dot does the most two-handed work.
6. Then thin all four to 25,000 and make the 8,000 / 2,000 / shadow shapes on the same bones. Fingers, toes and lids drop out at 8,000.

Net triangles for everything above [estimate]: Dot +700, Lantern +1,600, Rakko -1,700, Kamemaru +500: small beside the cut that section 1B asks for.

## 6. Not checked

No pose was run, so clearances (Lantern's leg against its ring, Dot's arm round its head, Rakko's paws on a stone) are arithmetic only. The balance of Lantern takes its weight as centred. Skinned draw counts, triangle costs and the cost of skinning on the streaming PC are guesses until the trial.
