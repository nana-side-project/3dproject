# 見た目2のカメラ / The camera of look 2

For the viewer team. Code: `src/live/cam2.ts` (pure), its use: `src/main.ts` (`cam2*`). Check: `scripts/cam2-check.ts`. Lab: `tools/lab/cam2-life.ts`.

**With look off nothing changed: the same camera, the same rules, the same picture.** All of this is on only with `?look=2` and `?live`. `?look=2&cam2=0` gives look 2 with today's camera.

## Two cameras

Today's fleet (`fleet.ts`, `fixed.ts`, `watch.ts`, the director, the programme) runs on in look 2, untouched: who is on the air, when, by which camera number, and every pose it works out. The life reads *that* camera where it reads one (what is placed "out of sight", birds, fish). So the residents' life, their chance and the save cannot depend on the look.

A second one, the *rig*, only moves the lens the picture is drawn with. It is set after today's camera has moved and is taken off again before the next frame. It draws no chance.

What follows from it:
- Sea life and birds that are placed "out of the picture" are placed out of *today's* picture. The rig may see one appear. (ADR 0010 §6 asks for the camera on the air. Here "the life never changes" was put first. If you want it the other way, it has to change with look off too.)
- The director's pause after a line follows today's camera, as with look off. Whether a bubble is shown, and where, follows the rig: that is the head the viewer sees.
- The programme decides *whom* to show, as before. The rig decides only from where.

The rig steps aside, and today's camera is on the air, for: the bridge and the sky camera, a resident's own eyes, the opening, a resident in the water, the crab's close-up, and when there is nowhere good to stand.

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

Which way the face is turned is read from the body as it is drawn (its way, and a third of the head's turn), slowly averaged: at a bench it differs from the island's own number, and a glance must not move the camera. The hearth's roof and stone wall, and the house, are part of what the lens keeps clear of (`hearthSolids`, `wallSolids`, `houseSolids`). A roof across the foreground costs 2, a post near the lens 0.3 to 0.6.

The resident stands a sixth of the picture away from the middle, with the room on the side it faces.

**At a bench** (`act: 'work'`): nearer (3.5 m), from 1.45 m up rather than 0.95, and from the working hand's side, so that the hands show over the plank's edge. Not over a roof lower than the lens, and a post that would stand right before the lens counts against a place (0.3 each).

**At Dot's bench by the raft** (the task's `data.shore`): under trees, with the open sea past their trunks. The treetops' map (`T.over`, read from a photograph, a metre to a square) lays an even roof of leaves a metre up over that place, so that every way with the sea behind was thrown out before it was weighed. Within 8 m of him the leaves are judged by the trees that stand there instead (`leafy`: each crown from about two fifths of its height up). His own bench, knee high, may hide his feet. A tree at one side with the other side open counts more (0.8), leaves at one side less. Only there: elsewhere the map is used as before.

**Changing.** A view is held for 14 s at least, and only a clearly better one takes its place. Never while a line is being said. Up to 34° round it glides (3.4 s), if nothing is in the way; further round it is a cut (the 30° rule). When the resident is hidden it changes sooner. The head turning at work does not move the camera.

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

## Camera 06 (the house)

With look 2 it has a pose and a lens of its own (`placeFixed2`): 10 m off at 50° instead of 8.5 m at 70°, with the house, the hearth, the bench and the fire in the picture and sky over the roof. It is looked for 0.3 ms a frame, again when the house has grown, and changes only while it is off the air. Until then today's pose is used. The pose kept in the browser is today's, unchanged. Cameras 07 to 09 stand as before. What it gives up: today's shows a strip of sea and all six beds from higher up; this one has neither, and the fire is at the edge of the picture. In the lab's pictures only: on the live page it has not been seen on the air yet.

## Plants left out before the lens

A bush close before the lens is not drawn (`src/ocean/ghost.ts`), but kept its full shadow: a black stain on the sand with nothing over it. With look 2 its shadow and its soft shade now thin with it, to broken flecks, as slowly as the plant itself goes. So nothing pops.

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
