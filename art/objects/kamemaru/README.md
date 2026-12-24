# Kamemaru: the acting body

One skinned mesh (`whole__near`), one material, 25 joints, one atlas. The approved shape and paint (`shape.py`, `paint.py`) are unchanged but for one plain sheet of skin under the flank. `rig.py`: joints, limits, skin, standing pose. `skin.py`: file and markers.
What was kept from today's turtle: `docs/proposals/look-acting/cast/kamemaru/FEATURES.md`.

- `art/make kamemaru --no-stills` (first time 1.5 minutes, after a change of joints 15 s) · pictures: `node art/objects/kamemaru/stills.mjs shots.json out.jpg 2`.
- The file stands: belly on the ground at y 0, blades flat on the sand, every joint at zero turn (the lids' own frames excepted). +x left, +z front.
- `JNeck > JNeckB > JNeckC > JHead`: `extras.limit` in radians, `extras.slide` in metres (the neck skin stretches). Head 20 cm up is these four together.
- `JFrontL > JWristL > JTipL`: y sweeps (left: + is back), z raises (left: + is up), x turns the blade. The right side is the mirror: y and z change sign.
- `JLidL/R`: rotation x from 0 (open) to 2.25 (shut), with a slide of -.003 along its own z. `JEyeL/R` carry the ball's scale 1, 1.1, 1.
- `JThroat` slides down up to 1.8 cm for a breath. `JSprout > JStem > JLeafL/R`.
- The skin follows a field of the place at rest, the same for flank and limb, so the shoulder neither opens nor creases.
- `_AO`: xyz the open side (turn it with the skin if it is used), w how open. No vertex colours, no morphs.
