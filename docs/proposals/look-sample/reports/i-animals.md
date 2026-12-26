# Lane I (and the sea turtle and octopus of lane J): the animals

Branch `look/i-animals`. Pictures: [i-animals.jpg](i-animals.jpg); for each object `art/objects/<id>/stills/` and, for all but the burrows, `poses.jpg`.

The state in the table is the word of an independent judge (an agent that built none of it and was not told the maker's opinion), over six looks, not the maker's. "Finished" is said of the model, not of its place in the island. The first look found none finished and two rough; what it found was mended each time. Not every object was looked at again each time: the turtle was last judged in the second look, the octopus in the fourth, both crabs' and the birds' last words are from the fifth and sixth. The den was changed once more after the last look.

| object | state | triangles near / mid / far / shadow | budget | file |
|---|---|---|---|---|
| umigame, green turtle | finished | 11084 / 2354 / 318 / 197 | 12000 / 3000 / 500 / - | 933 KB |
| yashigani, coconut crab | finished | 2786 / 631 / - / 48 | 2800 / 700 / - / 60 | 383 KB |
| tako, day octopus | finished | 11702 / 1929 / 264 / 196 | 12000 / 3000 / 400 / - | 998 KB |
| tsunomegani, horned ghost crab | finished | 1680 / 386 / - / 40 | 1700 / 400 / - / 40 | 261 KB |
| ajisashi, black-naped and roseate tern (each) | finished | 2008 / 358 / 87 / 59 | 2500 / 600 / 120 / 60 | 312 KB |
| katsuodori, brown booby | finished | 2008 / 370 / 87 / 59 | 2500 / 600 / 120 / 60 | 205 KB |
| kani-ana, ghost crab's burrow and coconut crab's den (each) | ghost burrow finished, **den usable** | 198 / 56 / - / - | 200 / 60 / - / - | 17 KB of its own, 3.57 MB with the shared sand |

## What was checked

- Every build passes the kit's own checks: frozen sizes, triangles, file size, holes. The turtle keeps small open rims at the ends of its plastron and at the roots of its fore flippers, inside the shell.
- **Movement, crabs, birds, octopus:** `art/objects/_animals/pose.mjs` takes the vertex shader out of `src/` as it stands, runs it on the vertices of the new file and draws the result. It also compares every number a vertex carries with today's range, part by part, at every level: none lies outside.
- **Movement, turtle:** its flippers are separate parts, turned by the angles `src/eco/animals.ts` uses (`parts.mjs`).
- **Not checked:** anything in the island itself; movement in time (only still poses were drawn); flicker; frame rate (only software drawing was at hand); shadows of a moving animal; colours the island gives each animal on top (coconut crab's purple to rust, octopus's camouflage, alarm and ink).

## What is weak

Weakest first, in the judge's order.

- **Den (kani-ana):** at the last look one faint ridge ran from the rim, and its slope was a paler, smoother patch than the sand round it. The slope's light was changed after that and looks closer to the beach; nobody but the maker has judged it. Both burrows are shallow seen from straight above.
- **Brown booby:** the face sits on the bill like a sleeve, with a small step under the jaw. Folded and in shade, its wing is nearly black; the shader gives that light, so look at it in the island.
- **Terns:** a small raised lip of face above the bill; no glint in the eyes. Folded, pale strips show beside the rump. On both birds the feathers are painted, only their tips are cut.
- **Ghost crab:** a hard corner at the front of the shell; at mid the elbow of the large claw is jagged underneath, from about 15 cm. Bristles are only painted.
- **Coconut crab:** the legs meet the body as blunt stubs, seen only close up; the claws' teeth are low.
- **Octopus:** suckers are mostly picture. The skin's lip stands a little past the arms when they are gathered in the den. The file is 2 KB under the limit.
- **Turtle:** the edge of the beak is a visible line from the side; the lids are separate rings; the plastron is plain.

## Where the table and the code disagree

- **Crab legs cross** in today's code, against its own comment. Here they do not.
- **Coconut crab:** the third pair of walking legs is as long as the others today; it is short here, as in life. The fifth, hidden pair is not made.
- **Far level of the crabs** is "-" in the table: the island folds the legs beyond 5 m instead. Mid must do for that.
- **Terns:** one shape today for two species with different markings. The file has a second state, `roseate`, with the same body and numbers.
- **Burrows** are flat darkenings multiplied over the sand today. Here they are ordinary solid shapes in the shared sand.
- **Octopus size:** the table's box (y 0 to 1) is a stick the arms are stored as, not the animal. The size frozen here is today's shape as its shader lays it. The shadow has no budget in the table; 300 was taken.
- **Octopus eyes** look back and down today, against their own comment, because the body frame's `up` points down. Here they stand high and look ahead.
- **Turtle:** the fore flippers are bent up slightly and the hind ones point further back than today's. Decided by the maker, from life.

## What the island must do to use them

- **Burrows:** scale y as well as x and z, tilt them to the slope, and draw them as ordinary meshes, not multiplied.
- **Birds:** go on drawing both faces with the normal turned to the eye, not by `gl_FrontFacing`: a folded wing lies inside out, as today.
- **Crab shadows** are thin sheets: cast from both sides.
- **Turtle:** the left flippers are already mirrored, so `scale.x` stays 1. Barnacles and the colour seed of each turtle are not in the file; keep the random draws.
- **Octopus web:** two sheets on one place, front faces only.

## Faults of today's own code, seen on the way

- **Octopus arms tear** when half gathered (spread about .5). Counted with `pose.mjs tako --tear`: 130 of the 13216 triangles of today's own mesh, 16 of the new one's 11702. The likely cause is that an arm's frame, built from a fixed "up", turns over where the arm passes the vertical; carrying the frame along the arm should mend it. That repair has not been tried.
- **Octopus web** at full spread divides by nothing at its root (`src/eco/octopus.ts:171`). The new web starts just off that point.
- **Turtle's fore flipper** goes through the shell's rim at the top of the stroke, today as with the new one.

## Sources

Shapes and pictures are own work, made by code. The burrows use the kit's shared sand. Anatomy and markings were checked against encyclopedia pages and research-grade photographs, looked at only; each `object.json` names them.
