# Lane J: fish and large animals

Branch `look/j-fish`. Five objects, 26 states. Contact sheet: [j-fish.jpg](j-fish.jpg) (grey pictures are in air, blue ones under water at the depth written; "today" is the island's present shape).

Marks are those of an independent agent that saw the files and pictures but not this lane's opinion. It judged three times, each time after mends. The triggerfish's teeth, two barracuda teeth and the ray's tail join were changed after the last judging and seen only by this lane.

## Table

Triangles are near / mid / far. No object has a shadow level; the table asks for none.

**No state is marked finished, and none rough: all 26 are usable.** The judge calls the blacktip shark the closest to finished, and says all five sets hold up well at normal viewing distance; what is left is mostly close-up work.

| Object | State | Mark | near | mid | far | File | Weak |
|---|---|---|---|---|---|---|---|
| sakana | ocellaris | usable | 2640 | 320 | 136 | 2.57 MB | far levels without pectoral and pelvic fins; pectorals a little flat; soft in very close views |
|  | chromis | usable | 2672 | 312 | 136 |  |  |
|  | mitsuji | usable | 2664 | 320 | 136 |  |  |
|  | sergeant | usable | 2720 | 320 | 136 |  |  |
|  | oyabiccha | usable | 2720 | 320 | 136 |  |  |
|  | idol | usable | 2740 | 352 | 152 |  |  |
|  | auriga | usable | 2728 | 352 | 152 |  |  |
|  | hatatate | usable | 2836 | 356 | 152 |  |  |
|  | nokogiri | usable | 2636 | 312 | 136 |  |  |
|  | yarai | usable | 2448 | 296 | 128 |  |  |
|  | akamatsukasa | usable | 2684 | 316 | 136 |  |  |
|  | akahimeji | usable | 2556 | 292 | 128 |  |  |
|  | hibudai | usable | 2580 | 308 | 136 |  |  |
|  | tatejima | usable | 2760 | 332 | 136 |  |  |
|  | cocoon | usable | 2552 | 320 | 100 |  |  |
| manta | whole | usable | 8318 | 1198 | 232 | 0.94 MB | needs one added shader line; mouth folds when wide open; edge of the lid under the eye |
| oogata-gyo | gomamongara | usable | 5060 | 1070 | 276 | 1.70 MB | black tip on the grouper's and barracuda's upper lip; grouper's far eye bent; fins keep one spread |
|  | suji-ara | usable | 5376 | 1030 | 272 |  |  |
|  | onikamasu | usable | 5652 | 998 | 256 |  |  |
|  | blacktip | usable | 5520 | 1090 | 232 |  |  |
|  | kobanzame | usable | 2816 | 344 | 136 |  |  |
| madara-ei | whole | usable | 8398 | 1626 | 260 | 0.83 MB | edge of the tail shows from above and below; mouth low relief; same spots on every ray |
| utsubo | moray | usable | 2248 | 402 | - | 1.46 MB | hole not tried on real reef; krait mouths painted; spots torn at the moray's jaw seam |
|  | krait | usable | 1990 | 422 | - |  |  |
|  | krait2 | usable | 1990 | 422 | - |  |  |
|  | hole | usable | 624 | 112 | - |  |  |


## What was mended after the judgings

- Manta: the eyes were buried in the front edge of the wing. They now stand clear of it.
- Moorish idol: the streamer was broken at mid distance and missing at far. Idol, threadfin butterflyfish and bannerfish now keep theirs at every level.
- All bony fish: the mouth was a flat, folded front. It is now a rounded snout with one lip line running round it.
- Titan triggerfish: its cone teeth looked broken. It now has a row of broad front teeth in each jaw.
- Grouper and barracuda: teeth lay on the lips. The grouper now shows none, the barracuda's sit inside the gape.
- Eagle ray: the tail was stuck on like a pipe, and the mouth and nose were drawn lines. Both are modelled now.
- Shark: stripes like fin rays removed; pectorals grey above, pale below.
- Moray: open nostril tubes, rounded white tail tip, lighter back fin. Hole: a raised lip with a wall, and a narrower frozen tolerance.

The judge first marked the hole rough because it looked like a flat card. That was the bench's fault: the island scales the hole's width by .075 of the moray's length but leaves its depth in metres. The bench now does the same. The kit's stills of the hole (`turn`, `levels`) still draw it unscaled and far too flat.

The cocoon was looked at in the first judging only; it has not changed since.

## What is weak or unproven

- **Not tried in the real app.** Everything was seen in this lane's own bench, which runs the island's vertex shaders word for word on the new meshes, and in the kit's stage. No frame rate was measured: only software drawing is available here.
- **Fins are two skins back to back.** Whoever wires them in must draw front sides only (`FrontSide`). Double-sided drawing makes the two skins fight along the rim.
- **Manta needs one added shader line.** Today's shader works out the disc from numbers and ignores the stored position. Without `p += position - disc(aU, aV, aSide)` the new relief and hooked wing tips are lost; it still works, but smoother.
- **One animal each for the rays.** Today `uSeed` gives each manta and eagle ray its own markings. The painted pictures have one set.
- **The moray's hole is opaque** and sinks into the rock at its rim. Today's is a see-through dark patch. It was not tried on the real reef.
- The kraits' mouths are painted, not cut. The grouper, barracuda and other bony fish cannot open their mouths beyond what today's shader does.
- Far levels of the small fish have no pectoral or pelvic fins. Pictures are soft in very close views.
- Reds and oranges turn olive or brown a few metres down. That is the island's own water light; today's shapes do the same.

## Decisions

- Small fish: this lane set the far limit itself, first 140, then 160 triangles, to keep the streamers.
- Remora: given its sucking disc, which today's shape (the plain barracuda) lacks.
- Idol and bannerfish, which share one shape today, have a shape each.
- The hole's tolerance is .2 (it reaches x 1.89, and its lip stands out about 3 cm), because the ragged edge of today's own hole goes past the size in the table.

## Where the table and the code disagreed

- `aSwim`, `aBend`, `aAge`, `aHide` and `aShade` are numbers per animal, not per vertex. Per vertex are `aFin` and `aB` (fish), `aPart`, `aSide`, `aU`, `aV`, `aCeph` (manta), `aPart`, `aUp` (eagle ray), `aS`, `aA` (moray, kraits), `aR` (hole). The new meshes carry the per-vertex ones.
- Moray: the table's box is that of `eelGeo()` (132 triangles, along y). The code draws `MORAY_GEO` (3860, along -z) and `SNAKE_GEO` (2410). The new ones follow the code.
- Hole: the table says x 1.8 and y 1.5; the edge really reaches about 2.1.
- Remora: the table names a remora; the code draws the barracuda shape upside down.
- Eagle ray: named only *Aetobatus*. The Indo-Pacific kind is *A. ocellatus*, and that is what was made.
- The kayama island uses 11 of the 14 small kinds. The cocoon is a unit ball scaled in code.
- Tail rays: today's `aB` counts them from -17 to 17, the new ones from 0. The vertex shader reads only the second number, so the movement is the same. A fragment shader that draws tail rays from the first number would need its count changed.

Markings on today's fish that look wrong (`src/science` was not touched):

- Sergeants have four bars, one through the eye. The real fish has five, all behind the head, and the new ones follow that.
- The titan triggerfish has a black bar from eye to mouth. The new one has a dark band from the eye down to the pectoral fin and a dark moustache over pale lips.

## Sources for the anatomy

All shapes and pictures are this lane's own work, made by the scripts in `art/objects/`. Nothing was copied in.

- Small fish: FishBase, Fishes of Australia, Australian Museum, *Fishes of the Andaman Sea* (National Museum of Nature and Science, Tokyo), FAO guides. The emperor angelfish's yellow tail is from general knowledge.
- Titan triggerfish: [FishBase 6026](https://www.fishbase.se/summary/6026) for fin counts, the groove before the eye and scaleless lips. The band from eye to pectoral and the fin colours are from general knowledge.
- Coral grouper: [FAO](https://www.fao.org/docrep/pdf/009/t0540e/t0540e41.pdf), [Australian Museum](https://australianmuseum.net.au/common-coral-trout-plectropomus-leopardus).
- Sharksucker: Florida Museum, Australian Museum, Animal Diversity Web.
- Blacktip reef shark: [FishBase 877](https://www.fishbase.se/summary/877), Australian Museum, Florida Museum. Its five gill slits are from general knowledge.
- Eagle ray: [FishBase 12600](https://www.fishbase.se/summary/12600), [Wikipedia](https://en.wikipedia.org/wiki/Aetobatus_ocellatus), Australian Museum.
- Moray: [Australian Museum](https://australian.museum/learn/animals/fishes/whitemouth-moray-gymnothorax-meleagris-shaw-nodder-1795/). Yellow-lipped krait: Animal Diversity Web, Wikipedia.
- No source was found for the great barracuda or the second krait (*Laticauda semifasciata*), and none was looked up for the manta while building it. These three rest on general knowledge and today's data.

## Checks

Run: full `art/make` for all five (builds, frozen sizes, triangle and file limits, no FAIL); swimming poses, turns, wing beats and open jaws under today's vertex shaders; mid and far levels; water light from 3 to 10 m; three independent judgings.

Not run: the app itself, frame rate, `npm run` checks (nothing outside `art/`, `public/models/` and this report was changed).

The kit prints a note, not a failure, about small open rims on most of these files. They are at tail tips and at the backs of mouths, and no hole was seen in the pictures.
