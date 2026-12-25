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
| the face, three quarters from the front best (1.5) | a wall of leaves behind (0.8) |
| the sea behind (1.1), the sky (0.5), the house (0.2) | leaves close before the lens (1.6) |
| light from the side (0.35) | bushes that must be left out of the picture (0.3 each) |
| a leaf at the picture's edge (0.35) | another resident right before the lens |
| the others in the picture | far off and wide |

The resident stands a sixth of the picture away from the middle, with the room on the side it faces.

**Changing.** A view is held for 14 s at least, and only a clearly better one takes its place. Never while a line is being said. Up to 34° round it glides (3.4 s), if nothing is in the way; further round it is a cut (the 30° rule). When the resident is hidden it changes sooner. The head turning at work does not move the camera.

