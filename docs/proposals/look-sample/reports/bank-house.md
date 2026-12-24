# The hut, the house, the pier and the raft in the island (look 2)

Work in progress. This first part is the wiring plan: where today's shapes are made, moved, counted, coloured and measured, and how the new ones are put in their place without the island noticing.
Lines are those of `src/robots/residents.ts` (R) and `src/robots/house.ts` (H) on the day this was written.

## Where today's shapes are used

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

## The plan

1. **Today's meshes stay where they are, visible, moved and measured as before.** Once the new models are ready they are only no longer *drawn*: `layers.mask = 0` and `userData.record`, the mark the acting group uses for the residents' old bodies. `visible`, geometry, material and `raycast` are left alone.
2. **A follower of its own, `src/robots/built2.ts`**, looks once a frame at which of today's meshes are visible and where they are, and draws the new pieces there. It is told nothing by the residents and tells them nothing. The new meshes cannot be hit by a ray.
3. **A piece is known by its geometry.** Hands, bench and flight borrow the geometry of the place it belongs to, so one table (geometry to model and state) covers all of them, and one function gives the drawn model of a piece to whoever wants to hold it.
4. **Standing pieces are merged** by structure and material, again only when a piece comes or goes. The pieces' own shade is turned with them.
5. **The lattice is not drawn behind its clay.** Its old mesh stays visible: the door logic reads it.
6. **Everything made inside `quietIds`/`quietly`**, so that no id is drawn from the world's chance.
7. Until a model is there, or if one fails, today's shape of that structure stays.

## Whose are the pieces in the hands, on the bench and in flight

`look/bank-items` lists them too. Both layers go by `userData.record`: this one writes `'built'` and leaves alone any mesh that carries another mark, so a mesh is never drawn twice. It draws whatever has the geometry of a hut, house or pier piece; everything else in the hands is the other worker's.
