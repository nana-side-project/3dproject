# The hut, the house, the pier and the raft in the island (look 2)

**Done.** With `?look=2` the hut, the house, the pier (stones, posts, boards) and the raft are drawn with the new models at every stage of building, indoors too, and so are their pieces on the bench, in the hands and in flight. Without look 2 nothing changes.
The sail, the mast and its leaves are drawn by `look/bank-items` (`things2-table.ts`), which claimed them; they are not in this part.

## Pictures

From the real island in a browser, software drawing. The pictures show what is there, not how fast it runs. Made with `tools/lab/built-look.cjs`.

![Stages of the house](bank-house/stages.jpg)
Posts, frame, rafters, thatching, lattice, daubing, done, two courses blown off, and at the stream's distance.

![Evening, night, rain, indoors](bank-house/light.jpg)
Evening, night with the fire, rain; indoors at noon, at night with Dot's light, in rain; the roof from inside; stream distance in rain at evening; far.

![Pier, raft, hut, loose pieces](bank-house/pier-raft-pieces.jpg)
Pier in three stages, raft in two, the hut; a piece on the bench, in flight, in the hands.

![Today's shapes and the new ones](bank-house/today-new.jpg)
Left: today's shapes in the same new light (`&models=0`). Right: the new ones.

![The last build](bank-house/final.jpg)
The pushed version.

Some of the others were taken before the last merges of the trees and small things, so plants differ between them. The built things have not changed since in how they look.

## Counts

| | Pieces | Near: draws, triangles | Middle | Far | Shadow (1 draw) |
|---|---|---|---|---|---|
| House, whole | 38 drawn of 42 | 6, 45,752 | 6, 9,602 | 4, 1,026 | 806 |
| Hut | 24 | 4, 16,632 | 4, 3,712 | 2, 360 | 344 |
| Pier | 16 | 5, 13,760 | 4, 2,904 | 3, 424 | 328 |
| Raft | 6 | 3, 7,296 | 3, 1,656 | 1, 168 | 120 |

- For about half a second, while a thing changes its level, both levels are drawn (twice the draws of that thing).
- For about two seconds after a piece goes up or comes off, two shadow shapes are drawn instead of one.
- A piece on its way costs up to 4 draws of its own.
- Largest distance between a piece's box and today's: hut 7 cm, house 11 cm, pier 4 cm, raft 3 cm.
- When a piece goes up, the shapes are joined again: about 1.3 ms in Node on this machine (20 ms before the pieces were kept turned). No frame rate was measured; there is no graphics card here.

## How it works

`src/robots/built2.ts` looks once a frame at which of today's shapes are shown, and draws the new ones there. Today's stay shown, moved, measured and hit by rays; they are only not drawn. `built2-table.ts` says which model is which piece, `built2-merge.ts` joins them by material, `built2-island.ts` connects it to the model bank. While the models of a thing are not all in, or one fails, that whole thing stays as today.

For the hands: `residents.built2.piece(geometry)` gives the drawn model of a piece and `residents.built2.grips(geometry)` gives `grip_l` and `grip_r` (with `r` and `as`). Thatch, stones and raft logs have no grips (null). The acting group's bodies do not call these yet.

## Checks

All on the version that is pushed (only this report came after them).

| Check | Look off | Look 2 |
|---|---|---|
| Type check, build | pass | same build |
| `check:fast` | 110 of 110 pass (with `built2-check`) | - |
| `shader-check` | pass, at most 13 textures | pass, at most 16 |
| `check:look`, against `origin/main` | the same to the byte | the same |
| `check:look:app` | the same as `origin/main` over 30 s | the same as look off over 30 s |

- The last one was run with `LATE=25,9`. Look 2 needs 9 more frames to load, so the music, which draws from the same chance, starts at another moment. Without that setting the check fails, and it fails the same way on `look/bank-core` without this part. The only differences in the save were clock times, all exactly 9 frames apart.
- `shader-check` was run with `CHROMIUM=/opt/pw-browsers/chromium`, as the browser version written in the script is not installed here.

Not checked: a real graphics card, Windows, a frame rate, picture-in-picture and map cameras in the browser, a merge with the acting branches, `check:slow`. A roof being mended was checked by numbers, not watched. In the far picture the house is hidden behind the trees, so its far shape has only been checked by numbers.

## What the independent review found

| Found | Now |
|---|---|
| The whole house lost its far shadow for about 2 s each time a piece went up | Fixed: the old shadow stays until the new one is taken. Shown with the reviewer's own test, and in `built2-check` |
| After the acting layer took a mesh and gave it back, it kept today's look | Fixed, with a check. Not run with the branches merged |
| `piece()` gave a pier post of 1 m whatever its length, and unturned stones | Fixed, with a check |
| 26-32 ms in one frame when first coming near a finished house | Fixed for the usual case: pieces are turned beforehand, one a frame. In Node, on this busy machine: 28 ms before, 1-4 ms now; the dearest single frame of the preparing 7-12 ms. If the camera starts right beside the house, the work still falls in one frame |
| If someone uses the bank's `swap()` on the bench as a whole, the piece on it is drawn by nobody, or twice | Open, and no code does it today. Whoever swaps the bench must pass `hide` for the bench's own meshes only |
| Pier board: grips lie along its 1.15 m, the acting group takes the 1.30 m side | Open: theirs to choose |

## Known and left

- At the moment the models first replace today's shapes, the far shadow of a thing may be missing for up to 2 s.
- The small bump of 12 % as a piece lands is not drawn on the new pieces.
- A board in the hands is a little deeper than today's (0.65 m instead of 0.39 m), because it is made smaller, not squeezed. The piece on the bench starts at the log's length instead of from nothing.
- A tree heliotrope stands at the back of the house and its branches come through the wall into the room. It is plain to see indoors. It does so with today's shapes too; moving it would change the world.
- Indoors at night it is dark away from Dot's light: the lamp and fire light come from the new light, not from here.

## The wiring plan, as made before the work

Lines are those of `src/robots/residents.ts` (R) and `src/robots/house.ts` (H) on the day this was written.

### Where today's shapes are used

| What | Made | Shown by | Moved, coloured, borrowed | Measured by the simulation (must not change) |
|---|---|---|---|---|
| Hut, 24 pieces `HUT[0..23]` | R:340-355 | `visible`: load R:3922, `launch` R:371 and the end of the flight R:4794 | bump of 12% when it lands R:4797-4801 | `slotWorld`/`slotStand` R:382-387 (place of the mesh); solids key and list from `visible` R:1335-1339; count `stats.built` |
| Next piece on the bench `benchPiece` | R:364 | R:4759 | `lying` R:379: takes geometry and material of `HUT[next]`, turns a `CylinderGeometry` by 90 degrees; scale .55, x grows | nothing |
| Log on the bench `benchLog` | R:363 | R:4759 | shrinks R:4762 | nothing (small item: the other worker) |
| Piece in the hands `r.held` | R:1309 | R:4293 | `lying` R:4294, scale .6; plank R:4296 | left out of the measuring of bodies R:1325 |
| Piece in flight `flyer` | R:367 | R:4787-4794 | geometry and material of the piece R:373 | nothing |
| Outline of the next piece `ghost` | R:366 | R:4774 | geometry of `HUT[next]` | nothing; stays (a mark, not a thing) |
| House, 42 parts `houseLook.parts` | H:57-135 | `drawHouse` R:962 from `village.house.n` and `.lost` | flight R:3070, single meshes only (`instanceof THREE.Mesh`) | lattice's `visible` decides the way through the door R:1021, 1023; solids R:1335, 1346-1347; `posts`, `wallDots`, `door`, `inside` are numbers of H |
| Pier: stones, posts, boards | R:730-732 | `drawPier` R:736, `launch` R:3012-3015 | outlines `pierGhost` R:734 copy the geometry | solids R:1335; deck height 1.01 R:757 |
| Raft, 6 logs | R:814 | `drawRaft` R:833 | place R:825-835 | deck .16 is a number in `coir-look.ts:300` |
| Mast and sail | `sail-look.ts` | `coir-look.ts aboard()` :410 | instanced by kind | nothing |
| Ray casts | - | - | - | `shotHit` (main.ts:4178) walks everything visible and calls `raycast`; its answer is saved with a photograph |
| Shadows | - | - | casters are found by `material.userData.l2Cast` (land-shadow.ts) and again by open2.ts `gather` (how much sky a place sees) | - |

### The plan

1. **Today's meshes stay where they are, visible, moved and measured as before.** Once the new models are ready they are only no longer *drawn*: `layers.mask = 0` and `userData.record`, the mark the acting group uses for the residents' old bodies. `visible`, geometry, material and `raycast` are left alone.
2. **A follower of its own, `src/robots/built2.ts`**, looks once a frame at which of today's meshes are visible and where they are, and draws the new pieces there. It is told nothing by the residents and tells them nothing. The new meshes cannot be hit by a ray.
3. **A piece is known by its geometry.** Hands, bench and flight borrow the geometry of the place it belongs to, so one table (geometry to model and state) covers all of them, and one function gives the drawn model of a piece to whoever wants to hold it.
4. **Standing pieces are merged** by structure and material, again only when a piece comes or goes. The pieces' own shade is turned with them.
5. **The lattice is not drawn behind its clay.** Its old mesh stays visible: the door logic reads it.
6. **Everything made inside `quietIds`/`quietly`**, so that no id is drawn from the world's chance.
7. Until a model is there, or if one fails, today's shape of that structure stays.

### Whose are the pieces in the hands, on the bench and in flight

`look/bank-items` lists them too. Both layers go by `userData.record`: this one writes `'built'` and leaves alone any mesh that carries another mark, so a mesh is never drawn twice. It draws whatever has the geometry of a hut, house or pier piece; everything else in the hands is the other worker's.
