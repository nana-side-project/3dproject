# Lane G: hut and house

All 13 objects are built, inside their budgets and pushed to `look/g-house`. Nine are finished, four usable, none rough.
The four usable ones are `ie-sujikai`, `ie-taruki`, `ie-kabe` and `koya-keta`.

- [house.jpg](g-house/house.jpg): the whole house beside today's, at several times of day and from several sides
- [stages.jpg](g-house/stages.jpg): stages of building, joints, inside, mid and far levels
- [hut.jpg](g-house/hut.jpg): the hut at three stages, beside today's
- [contact.jpg](g-house/contact.jpg): every object: today, new, the sample's bench

The sample scene has no house, so these were judged against its bench, tree and driftwood and against today's shapes.

## Objects

Triangles are those of the largest state. "Alone" is the file without the shared pictures, which are to be kept once for the island.

| Object | Verdict | States | near / mid / far / shadow | KB (alone) | Weak |
|---|---|---|---|---|---|
| `ie-kaya` roof | finished | 8 | 2490 / 591 / 50 / 40 | 2869 (1123) | rafter ends show as knots in the straw close up |
| `ie-hashira` posts | finished | 6 | 728 / 160 / 26 / 16 | 1099 (192) | plain |
| `ie-keta` plates, ties, ridge | finished | 6 | 1467 / 236 / 48 / 32 | 2131 (304) | ropes are three-sided, seen at arm's length |
| `ie-sujikai` braces | usable | 4 | 770 / 194 / 12 / 12 | 2010 (180) | once daubed, most of the brace is inside the clay, as today; its rope is cut off by the wall |
| `ie-taruki` rafters | usable | 8 | 729 / 184 / 16 / 16 | 2172 (346) | hip feet come a finger through the thatch, as the frozen lengths ask |
| `ie-kabeshita` lattice | finished | 4 | 2662 / 776 / 56 / 40 | 3091 (490) | light yellow in full sun |
| `ie-kabe` clay | usable | 4 | 1426 / 276 / 26 / 26 | 2587 (210) | flat in outline, cracks are picture; a faint dark patch over the door, behind the eave |
| `ie-yuka` bed | finished | 1 | 3824 / 760 / 66 / 60 | 2763 (189) | culms are six-sided |
| `ie-dai` table | finished | 1 | 1470 / 208 / 44 / 36 | 1902 (70) | ropes three-sided |
| `koya-hashira` hut posts | finished | 2 | 780 / 192 / 20 / 16 | 979 (68) | plain |
| `koya-keta` hut beams | usable | 2 | 700 / 122 / 16 / 16 | 1916 (84) | rope coarse close up |
| `koya-yane` hut slats | finished | 2 | 728 / 164 / 12 / 12 | 1918 (88) | paler than today's brown |
| `koya-kui` hut stakes | finished | 3 | 644 / 136 / 16 / 16 | 1005 (95) | plain |

All 42 house pieces together: about 55,000 triangles near, 12,600 mid, 1,250 far, in about 119 draws near if nothing is merged. Hut, 24 pieces: about 17,000 / 3,700 / 360, about 62 draws.
`ie-kaya` is over the general 1 MB aim by itself; its `object.json` allows 1.25 MB.

## Review

An agent that was not told the maker's opinion judged the assembled house, every piece, sizes, holes and budgets.
It confirmed boxes, origins, number, order and budgets, and found faults. Those mended afterwards:

- the bed's and stakes' shadow shapes (the bed darkened itself, the stakes' shadow was a third too thin);
- stake points standing above the sand, and six identical stakes (now three kinds);
- rafter ends coming through the thatch (now nearly hidden), and the open upper edge of a course while building;
- the far roof's thick steps;
- the clay's cracks coming back in rows, and a dark smudge over the door (much fainter now);
- the table's loose rail, torn-looking board ends, stiff rope tails.

The mended pieces were checked again by the maker (pictures, sizes, budgets, holes), not by a second independent review.
Left as they are: angular ropes, braces inside the clay, a small notch of rafter shadow on the front wall.

## For whoever wires it in

- **State of a part** = (part number - first part) modulo the number of states, in the order of `entry.json`. The ropes fit only in this order. `ie-hashira`, `ie-keta`, `ie-sujikai`, `ie-taruki` and `koya-kui` have more states than the table names; the first always keeps the table's name.
- **Hide the lattice (32-35) once its wall is daubed.** Thin bright lines otherwise show on the clay; today's shapes have them too.
- `residents.ts` `lying()` asks whether a geometry is a `CylinderGeometry`. Loaded shapes are not, so hut poles would lie wrongly on the bench unless this becomes a stored flag.
- `ie-kabe` has a material of its own, `claywall`: the shared clay picture laid by uv.
- `art/objects/_house/` holds what the pieces share. `assemble.mjs` draws any stage; `holes.mjs` looks for surfaces seen from the inside.

## Where table and code disagreed, or today's shape is odd

- The king posts hang in the air today (z +-.45). A short beam across the middle tie now carries them; it belongs to `ridge`.
- Crossing poles run through each other by the frozen numbers. Ropes cover it.
- Ropes stand outside the old pole boxes, so those axes are free in `object.json` and the bare pole is checked instead.
- Today's thatch courses overlap the wrong way for rain; each new one lies on the course below.
- Today the bed's culms rest on nothing. Two bearers were added.
- The hut's slats float up to about 4 cm over the beams. Each now has a tied cleat under both ends.
- Hut stakes are thicker at the foot than at the top. Kept.

## Not proven

- **Speed**: only software rendering was available, so no frame rate was measured.
- Flicker, wind, uneven ground, and the real island: everything was drawn on the kit's stage.
- Indoors: the stage lights rooms very darkly, today's shapes too, so bed and table were judged out of doors.
- Pieces lying on the bench, in the hands and in flight.

Pictures and shapes: own work, from the kit's own pictures.
