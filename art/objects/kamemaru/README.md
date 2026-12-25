# Kamemaru: the acting body

One skinned mesh (`whole__near`), one material, 29 joints, one atlas. The approved shape and paint (`shape.py`, `paint.py`) are unchanged but for one plain sheet of skin under the flank. `rig.py`: joints, limits, skin, standing pose. `skin.py`: file and markers.
What was kept from today's turtle: `docs/proposals/look-acting/cast/kamemaru/FEATURES.md`.

- `art/make kamemaru --no-stills` (first time 1.5 minutes, after a change of joints 15 s) · pictures: `node art/objects/kamemaru/stills.mjs shots.json out.jpg 2`.
- The file stands: belly on the ground at y 0, blades flat on the sand, every joint at zero turn (the lids' own frames excepted). +x left, +z front.
- `JNeck > JNeckB > JNeckC > JHead`: `extras.limit` in radians, `extras.slide` in metres (the neck skin stretches). Head 20 cm up is these four together.
- `JFrontL > JWristL > JTipL`: y sweeps (left: + is back), z raises (left: + is up), x turns the blade. The right side is the mirror: y and z change sign.
- The lids: `JLidL/R` rotation x from 0 (open) to 1.64 (shut), `JLowL/R` from 0 to -1.08; they are bound shut and stand open in the file. Their skirts belong to `JHead`, so the skin is drawn out of the face. Nothing is painted on them: the dark line is the eye between the two. `JEyeL/R` carry the ball's scale 1, 1.1, 1 and go in 9.3 mm as it shuts (`SINK`); `JRimL/R` slide the rim into the face. The eye is made 1.38 times the approved one (`BIG` in `shape.py`), rim and lids with it: never enlarge `JEye` in the game, the lids' skirts would not follow.
- One blink in stages: `node art/objects/kamemaru/blink.mjs out.jpg 12 front,quarter,side` (also above, below, far; `smile` as the fourth word). The lids stay whole in the mid level (`mid=9200`, see `object.json`).
- `JThroat` slides down up to 1.8 cm for a breath. `JSprout > JStem > JLeafL/R`.
- The skin follows a field of the place at rest, the same for flank and limb, so the shoulder neither opens nor creases.
- `_AO`: xyz the open side (turn it with the skin if it is used), w how open. No vertex colours, no morphs.

## Acting: looking and measuring

All run the real `Actor` on the real joints (`skeleton.ts` reads them from the glb without a browser). Drawing is in software: how it looks, never how fast.

- `node art/objects/kamemaru/film.mjs out.jpg '[["crawl",[1,2,3],{"yaw":90}]]'` strips; `out.mp4 find '{"yaw":50}' 12 3` a film (to second 12, from second 3). Shared gaze, talk and reactions are in; `"deed":["rain",null]` plays one small deed.
- `art/objects/kamemaru/check.sh [scene]` the shared checks with his own flippers (`planted`) in place of the shared feet.
- `turning.ts scene from to every` where each blade is, moment by moment. `held.ts` the coconut on its way: place, speed, gap to snout and head. `crown.ts` heights of crown, head, belly. `range.ts` joints against their limits. `trace.ts` channels.
