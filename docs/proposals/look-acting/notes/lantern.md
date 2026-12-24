# Lantern: notes

## Decided (the design's defaults, or where the body asked for something else)

- **Joints**: names, markers and limits as in 5.2, `+x` = its left. One joint more in each leg, `JTurn*` between `JThigh*` and `JShin*`: the thigh turns about itself, so a knee can go out to the side and a front leg folded over the tray clears the face. At rest it is the identity, so a plain two-bone reach (up = `JThigh*`, lo = `JShin*`) also works.
- **Hips 15 mm further out** than on the approved body (feet where they were), thigh and shin 20 and 10 mm longer: the turned box clears the thighs and it can stand 12 cm taller.
- **Tilt**: the box leans at most .30 on its seat, any way, less when it is also turned (`LEAN` in `lantern-body.ts`); `art/objects/lantern/clear.py` finds no pose that cuts. The rest of a 20 degree bow comes from the cradle, which leans on its legs.
- **Tray**: three leaves under the cradle that slide out. A carried stone lies 10 cm further forward and 7 cm lower than before: `art/objects/lantern/stills/tray.jpg`, first picture, camera .5 m high.
- **Near level** 24,996 triangles, 5 materials. Lower levels: the Rakko worker's.

## Needs from other parts

- **Material (ground part)**: `glow` carries `_RING` (x: angle/pi, 0 up; y: height -1..1; z: radius; w: 1 ring, 2 dot) for a half-dark ring; the `dot` paint carries in the alpha of `COLOR_0` 1 less the share of the dial that may glow. Uniforms wanted for Lantern: `ring` 0..1, `up`, `low` (halves), `disc`. `art/objects/lantern/lab.js` has the few lines.
