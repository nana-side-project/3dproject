# 見た目2のカメラ / The camera of look 2

For the viewer team. Code: `src/live/cam2.ts` (one resident), `src/live/scene2.ts` (several at once), both pure; their use: `src/main.ts` (`cam2*`). Check: `scripts/cam2-check.ts`. Lab: `tools/lab/cam2-life.ts`, `tools/lab/cam2-film.cjs` (minutes of the page's own picture).

**With look off nothing changed: the same camera, the same rules, the same picture.** All of this is on only with `?look=2` and `?live`. `?look=2&cam2=0` gives look 2 with today's camera.

## Two cameras

Today's fleet (`fleet.ts`, `fixed.ts`, `watch.ts`, the director, the programme) runs on in look 2, untouched: who is on the air, when, by which camera number, and every pose it works out. The life reads *that* camera where it reads one (what is placed "out of sight", birds, fish). So the residents' life, their chance and the save cannot depend on the look. Whatever is not the picture (sightings, the day's log, whales, the director) takes the way the lens looks from `LIFE_FWD` (`src/render/common.ts`), never from `U.uCamFwd`, which is the rig's. What is made about the camera and draws ids for it (the forest's meshes: `src/ocean/forest.ts` `owed`) is counted from `camToday()`.

A second one, the *rig*, only moves the lens the picture is drawn with. It is set after today's camera has moved and is taken off again before the next frame. It draws no chance.

What follows from it:
- Sea life and birds that are placed "out of the picture" are placed out of *today's* picture. The rig may see one appear. (ADR 0010 §6 asks for the camera on the air. Here "the life never changes" was put first. If you want it the other way, it has to change with look off too.)
- The director's pause after a line follows today's camera, as with look off. Whether a bubble is shown, and where, follows the rig: that is the head the viewer sees.
- The programme decides *whom* to show, as before. The rig decides only from where.

The rig steps aside, and today's camera is on the air, for: the bridge and the sky camera, a resident's own eyes, the opening, a resident off on a crossing, the crab's close-up, and when there is nowhere good to stand. The crab's close-up only while today's lens is within 3 m of a crab that is out, in the open and looking at it, for ten seconds, and then not for 45 s: before, a night with crabs about was mostly today's lens on its way, in a wall or a bush.

## Where it stands

24 directions, three heights (0.95, 1.45, 2.1 m) and three lenses (3.5 m at 46°, 4.6 m at 40°, 5.4 m at 50°; 0.8 of that for the small ones). Kept from the fleet: sight of head, middle and feet; no more than 3 m of crown leaves between; clear of the ground, of trunks, posts, the house and the wood store.

What is left is weighed:

| for | against |
|---|---|
| the face, three quarters from the front best (1.9, and 1.1 against it when little of the face shows) | a wall of leaves behind (0.8) |
| the sea behind (1.1), the sky (0.5), the house (0.2) | leaves close before the lens (2.2) |
| light from the side (0.35) | bushes that must be left out of the picture (0.3 each) |
| a leaf at the picture's edge (0.35) | another resident right before the lens |
| the others in the picture | far off and wide |

Which way the face is turned is read from the body as it is drawn (its way, and a third of the head's turn), slowly averaged: at a bench it differs from the island's own number, and a glance must not move the camera. The hearth's roof and stone wall, and the house, are part of what the lens keeps clear of (`hearthSolids`, `wallSolids`, `houseSolids`). A roof across the foreground costs 2, a post near the lens 0.3 to 0.9.

The resident stands a sixth of the picture away from the middle, with the room on the side it faces.

**At a bench** (`act: 'work'`): just across it (`OVER`: 2.05 m off, 1.2 m up, 50°), past the boards heaped before it, so that body and legs show beside the stump (what the bench hides, `hid`, and a heap across the foot of the picture, `heap`, count against a place). Else nearer (3.5 m, or 2.6 m where a post stands behind that), from 1.45 m up rather than 0.95, and from the working hand's side, so that the hands show over the plank's edge. Not over a roof lower than the lens, and a post that would stand right before the lens counts against a place (0.3 each, 0.9 within 2 m of the lens).

**Changing.** A view is held for 14 s at least, and only a clearly better one takes its place. Not while a line is being said, unless it has gone on for 8 s. Up to 34° round it glides (3.4 s), if nothing is in the way; further round it is a cut (the 30° rule). When the resident is hidden it changes sooner. Its back turned to the lens: 2.5 s, once the view has stood 9 s. A leaf across its face, or one that has rolled onto its back since the cut (as after a dive), is mended after 1.5 s at any age of the view (`amiss`; a leaf after 3 s even while a line is said): the first view of the page may be chosen before the plants' models are there. The head turning at work does not move the camera.

**Moving.** Along with a walker the camera keeps its side of the face, going round at 20° a second at most. It is eased past trunks and posts, and is never inside one.

## Is the sea to be had behind them? (searched on the real ground, 24 directions, four heights)

| place | from a resident's height (1 to 4 m) | best found |
|---|---|---|
| bench | no sea to speak of: the wood stands between, the shore is 62 to 90 m off | 3.5 m, 0.95 m up, from the hut's side: the face over the plank, field and trees behind, a thread of sea at the right |
| fire | none | three quarters from the front, the four round the fire, the field and the hau trees behind |
| field | a thread of sea under the crowns | 3.5 m, 1.45 m up, the beds before it |
| house door | a thread of sea between the trees | 4.6 m, the tree and the open sand behind, the eave at the edge |
| beach | yes: a quarter of the picture | from the land, the sea and the sky behind |

A real band of sea shows about the house only from some 6 m up, looking to +z. A resident is then small and seen from above. So it is not used for residents.

**How it will stand there.** A resident at work looks down, and at another way than the island's number says. So the place is chosen before the cut for how its face stood the last time it was at that work (`cam2Stood`; the first time: down by half a radian at the bench). (For one just setting out this was tried, by the line to its goal and by its planned way, and left out: it was wrong more often than right.) The angle between face and lens is reckoned with the look down, so a worker is filmed from lower, and well inside the good angles, as the head sways by twenty degrees at work. The bench before its feet hides nothing that matters. One that has turned its back is left sooner than a view that is only less good.

**Posts and walls.** A post taller than the lens counts against a place anywhere in the picture as it is held (to 1.3 times the resident's distance), one within 2 m of the lens the most. One that stands only at the very edge is turned out of it: the lens goes up to a fifth of half the picture further round (`slip`). A stone wall across the foot of the picture counts up to 1.5. Between walls (the door) a place 2.5 m off is tried too.

## In the sea

A resident is in the water about a tenth of the day. Today's camera stays over the surface then, and all it shows is a dark back. The rig goes in with it (`cam2Sea` in main.ts, `Wet2` and the `water` world in cam2.ts):

- **Which side.** Under the water when its body is deep enough and the water leaves room for a lens (0.4 m off the floor, 0.52 m and the swell off the surface). Else just over the water. A dive is seen to begin and a rise to end (1.4 s, 2.4 s), then it is a **cut**: the lens never goes through the surface, and never comes within half a metre of it, where the whole picture would be drawn twice (`render/split.ts`).
- **Where.** Under: 2.5 to 3.8 m off at its own height, 46 to 50°, the horizon level. Afloat: 3 to 4.2 m off, 0.6 to 1 m over the water. The face first; then a reef behind it, none before the lens, open water; for one afloat the shore behind. Not over a bank of sand that hides the swimmer (measured on the floor as drawn, whose triangles stand up to a hand over the smooth ground). One on its back is seen from beside it: straight over its feet there is only its throat. In water too thin for a lens it is seen from over the surface, and `sea2.ts` is told where the swimmers are (`uS2Who`: round the body and round the head of each): what the sea does to its floor's colours (`grown`, the turquoise, the nets of light) would make a flat blue shape of them, without a face.
- **Corals and rocks** are solids for the rig alone: upright cylinders read once a cell from the drawn instances (`cam2Reef`).
- **What follows the lens under water**: exposure (at once, at the cut), haze, the water's sound, the bubbles' sound, the resident's lamp, which reef cells are drawn. **What keeps to today's camera**, because the life or its chance hangs on it: birds, meteors, idle chat, the crabs' fear of the lamp (`airToday`, `camToday()`). If you read the camera's height anywhere, choose which of the two you mean.
- One on the pier or the raft is filmed as on land.
- One afloat is now drawn riding the swell (`robots/acting/actor.ts`; only the drawing): from near by it was now under, now over the surface.

## Hanging leaves

Blades of the screw pines hang to a resident's chest: the beach's own trees, and the two whose leaves Dot cuts for the sail (`robots/coir-look.ts`: these were the ones across its face; they are in no list of plants, and Dot stands right among them). The blades reach past the cylinder by which a plant is left out of the picture, so one could hang across a face. The rig asks for each good place how much of the face they cover (`src/ocean/hanging.ts`, from the model's own points) and goes round them.

## Camera 07 (the raft)

A pose of its own too (`placing2(…, low)`): 4.6 to 6.4 m off, 1.15 to 2 m up, the sea behind it or beside it, nothing before it. The small plants near it are known only while a camera is near, so it is searched once more then. The pose kept in the browser stays today's. For a dawn or a sunset that today's camera has in its picture and the low one has not, today's is used.

The place is chosen knowing the ferns and broad leaves of the forest's edge (`T.lowPlants`), which are drawn only near a camera and are in no list of plants: chosen before they were there, one stood before the raft. Whatever still hides the raft's length is left out of the picture (`ghostAsk`).

**Dot's bench beside the raft** (residents.ts, `beachBench`) comes when the raft is begun, 4 to 12 m off it. Chosen without it, the lens stood 1.2 and 1.9 m from where Dot works at it, at two of five places tried. So the place is searched again when it stands (`placingRaft2`): the bench and the raft in one picture, Dot's face to the lens, if that is nearly as good a picture as the raft alone; else the raft alone, the lens at least 2.6 m from whoever works at the bench, and neither bench nor worker before the raft. Dot at work there is then in his own camera's picture. By night nobody works there.

## The shore from the sea: tried, and left out

A short look at the shore from the water makes one of the best pictures of the island. As the beginning of a scene it does not serve: from 12 to 27 m out, the search found a view with the scene's own person in it at only 2 of 53 places round the shore (trees, corals, shallow water), so it would hardly ever come; from further off the picture names somebody who is not in it. It wants a camera of its own in the programme (05, the sea: MULTICAM.md), not the rig.

## Several at once (`scene2.ts`)

Two of today's pictures showed several and none well: the gathering, small, from the house's camera, with backs in it; and the house with nobody to be seen. Both are now looked for as pictures of all who are there. The programme still decides that it is the gathering, or the house, and for how long.

**Round the fire.** 36 ways, 2.5 to 5.4 m off, 0.6 to 1.3 m up, lenses of 40 to 54°. Counted: how many faces show (within 45° in full, none past 85°), how large, whether the flames or another stands before them; one from the side, turned in to the fire, as a frame; the fire in the picture; sky. Against it: whoever is not in it (Dot the most); backs, the larger the more, a turtle's nearly twice; a body cut by the edge; posts; bushes to be left out; wood behind. Whoever is still on its way counts as sitting in its place, so that nobody sits down before the lens.

**About the house.** Whoever is within ten metres or so of it stands at one third, the house at the other. Its feet are in the picture, with some ground. A leaf or a branch at one side counts for it, one within an arm's length of the lens rules the place out. Whoever sleeps is no reason for a picture. When nothing found is worth it (nobody there, or only backs, or posts before everyone), camera 06's own wide picture stands as before.

**Held.** 24 s at least. It is left when the faces have gone for 6 s, or for one clearly better. By the fire another side is taken after 80 s, if it is nearly as good. Off the air the search goes on a little a frame (0.2 to 0.25 ms), so the cut finds its place. If they have moved since, all of it is done at the cut, once.

## The first picture after a cut

A far cut through the sky took the whole far shadow square in one frame. Now it is drawn for the place the way leads to while the lens is still on it, a part a frame, and taken up at the cut (`next`, `aheadOf` in `src/render/land-shadow.ts`). A cut nobody could foresee, straight across the island, still draws it at once.

## Camera 06 (the house)

With look 2 it has a pose and a lens of its own (`placeFixed2`), weighed as a picture: sea and sky, a tree at the side, no row of thin posts before the lens, the lens low (under about 3 m) and, if someone at the bench is in it, from the front. On the check's island that is from the north-east, 17 m off: the house in the middle, the big tree at the right, sky over the wood. It is looked for 0.3 ms a frame, again when the house has grown, and changes only while it is off the air. Until then today's pose is used. The pose kept in the browser is today's, unchanged. Cameras 08 and 09 stand as before.

**In to the one at work.** When someone works with its hands near the house, the whole is shown for 6 s and then the picture goes in to that one's own view, if it shows the face, until the shot or the work ends. A rest of its hands of up to 12 s, or a step aside, is no end. The programme, the number and the length of the shot stay as they are. The way in is to the best place for it as it works now. So it is whenever a resident's camera comes on the air: not where it stood while it only went by.

The flat ring on the ground where the watched one is heading (residents.ts `marker`) is not drawn in look 2: no light falls on it, and at night it was a pale stain in the picture.

## Plants left out before the lens

A bush close before the lens is not drawn (`src/ocean/ghost.ts`), but kept its full shadow: a black stain on the sand with nothing over it. With look 2 its shadow and its soft shade now thin with it, to broken flecks, as slowly as the plant itself goes. So nothing pops.

A tree's boughs reach past the upright cylinder it is kept as, and the lens stood among them. With look 2 the models' own points are asked as well (`branchBefore`): a bough or leaf within 0.8 m before the lens (1.2 m while it is left out), or wood across the line to the face. And the line goes to the face as it is *drawn* (`drawnAt`, main.ts): at the bench Dot walks to and fro, off the island's own number for him.

## What the page itself shows (`tools/lab/cam2-film.cjs`)

Four minutes each of the stream's own page, by its own choice, before this round (695b0c2a) and after. "Readable": a face in the picture within 70° of the lens and at least 7 % of its height large. The first twelve seconds are left out.

| | readable, share of time | longest stretch without | faces at once |
|---|---|---|---|
| Dot at the bench, noon | 71 % to 83 % (Dot's own shots within 70°: 94 % to 96 %) | 21.5 s to 12.5 s (within 70° at any size: 5.5 s) | |
| the gathering | 13 % to 100 % | 200 s to 0 s | 0.2 to 2.3 |
| about the house, noon | 45 % to 83 % | 75 s to 6.5 s | |
| about the house, evening | 30 % to 76 % | 75 s to 15.5 s | |
| one walking about | 67 % to 68 % | 12 s to 10 s | |

At the bench under the full moon it is 83 %, 9 s at the longest (382 draws, 1.96 M; no film of before). The film's wall clock hardly moves, so a line once begun lasts there till the end; in such a one the picture stayed on Dot's back for three minutes, until a line could hold a change off for 8 s only.

One walking about has gained nothing: it turns within seconds, and a cut each time would be worse. A quiet life: the tool sets who does what, not where the camera stands.

| draws, triangles a frame | before | after | most after a cut, after |
|---|---|---|---|
| bench | 387, 1.85 M | 386, 1.88 M | 434, 2.07 M |
| gathering | 401, 1.62 M | 319, 2.20 M | 468, 2.23 M |
| house, noon | 372, 1.70 M | 336, 1.67 M | 418, 2.28 M |
| house, evening | 391, 1.67 M | 352, 1.79 M | 385, 2.05 M |
| walking | 337, 1.78 M | 337, 1.80 M | 436, 2.53 M |

The gathering is heavier than before, by the plants near behind it. The tools used to draw twelve directions of the soft shade (`open2.ts`) in a frame, to be ready sooner; the page draws one. A frame after a cut counted so (980 draws, 3.6 M) was the tool's, not the page's. The film tool now counts as the page draws.

## Numbers

Two hours of the island's life in the life-guard's run (an evening hour and a day hour), the residents followed in turn a minute each, both cameras at once at 20 frames a second (`tools/lab/cam2-life.ts`):

| | today | look 2 |
|---|---|---|
| the face shows (within 100° of its front) | 0 % | 98 % |
| hidden (sight lines) | 0.8 % | 0.2 % |
| the lens inside a trunk | 3090 frames (2.6 min) | 0 |
| changes of place within a resident's minute, an hour | 4.5 | 29.6 (23 of the 59 because it would soon be hidden, 19 because it had turned its back, 13 for a better place, 4 glides) |
| jumps over 0.5 m in a frame that are no cut | 0 | 0 |
| jerks (over 1.2 m/s from a frame to the next), an hour | 3 | 4 |
| to and fro of the view, an hour | 1 | 2 |

**It changes place more often than today**: about once in two minutes. Today's stands still behind the resident's shoulder and shows its back.

Time: 0.67 ms a frame on the average here (the search has 0.35 ms a frame and one step more). A cut takes 0.4 ms as a rule, as the way has been found before; the very first one, with nothing read yet, up to 0.2 to 0.3 s. Measured on a loaded machine without a graphics card: no frame rate is claimed.

Draws and triangles are in the picture's own hands: a lens of 40 to 50° brings the plants' near shapes in sooner. In look 2 this is counted at 40 % (`lensZoom` in `src/ocean/plant-cull.ts`), or one bush close by would cost half as many triangles again. High tier, 960 x 540, before and after:

| | today's camera | look 2's |
|---|---|---|
| bench, noon | 344 draws, 1.78 M | 359, 2.04 M |
| field, noon | 324, 2.06 M | 316, 1.81 M |
| door, noon | 302, 1.51 M | 250, 1.88 M |
| fire, night | 335, 1.95 M | 356, 1.70 M |
| camera 06, noon | 398, 1.78 M | 305, 1.69 M |
| turtle in the bushes, noon | not taken | 265, 2.44 M |
| bench, evening | not taken | 366, 2.40 M |
