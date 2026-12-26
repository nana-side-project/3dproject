# The pictures round Dot's house: report

Branch `look/house-work`, from `look/whole` 79395a55. Everything here is drawing with `?look=2`; the island decides as before.

![before (left), after (right); below: the sample, and the wall](house-work.jpg)

## What changed

1. **Dot at the bench (`craft`).** The stooped plane work is gone. He stands upright, a hammer in his right hand high beside his head, his left hand holding a wedge or a peg on the wood. Four blows to a peg: a slow rise, a stop, a fast fall with the shoulders behind it. Between bouts he hangs the hammer at his belt, takes the piece up, tilts it to his eye and rolls it. The parts follow the length of the island's own job. The log is opened first, then the straight piece gets its pegs. Tools used to be left-handed only; the act now says which hand has one (`has`, `acting/dot.ts`).
2. **What lies about.** Curls, board ends and pegs on the bench and at its foot (`dressLitter`, `things2-table.ts`). About a third is always there, the rest comes while he works and goes again over a quarter of an hour (`acting/litter.ts`). Not saved, not known to the island.
3. **Rope at the bench (`twist`).** He sat on the ground, hidden behind the bench. Now he stands at it, the strands taut from a peg in the plank, one hand twisting, one laying, and draws each length through to a coil.
4. **Kneeling jobs** (deck, house table, lashing and others): the back a little straighter and the chin up, the eyes doing more of the looking.
5. **The kitchen's stone wall** (`drywall2.ts`, new). The 24 stones of the island are drawn as one dry wall: faced stones on both sides, chinks, closed plumb ends, coping. Where the rain-catcher stands the wall is drawn low, with a hollow for its tubes. No thing of the world moved.
6. **Kamemaru's flippers.** The dark spot lay at the very tip and stuck out. It lies under the blade now, along it, and is fainter.
7. **Rakko's coat.** Warm brown in noon light, flank and hind feet too. The grey came from the light hair tips and the mirrored sky.

## Counts (1920x1080, tier high, software drawing)

| Frame | Before | After |
|---|---|---|
| ten, bench | 362 draws, 1.66 M triangles | 373, 1.70 M |
| ten, house | 386, 2.24 M | 394, 2.28 M |
| noon, bench | 356, 1.56 M | 369, 1.60 M |

The house frame at noon came to 393 draws in one run and 408 in a later one. At most 16 textures a shader. Nothing is said about frame rate: only software drawing exists here.

## Still weak

- From in front and from his left a bush of the island's covers the bench. The good view is from his right.
- Seen from there the wood lies end-on, and the hand with the peg is partly behind it and before the lower edge of his face.
- The driftwood is still thick and grey while he works on it, unlike the sample's squared block.
- At the deck his face is still mostly hidden from above. For one moment a hand is 2.6 cm (5.7 cm with uneven frames) off its grip.
- The rope work reads from in front (film). On the island, from his right, the peg stands before his hands, and at the long pull his face turns away.
- The curls are small and mostly behind the wood from the judged view.
- In shade under a blue sky Rakko's back is still cool.
- The wall's stones are a little soft at the edges and all of one rock.
- Films only, not seen on the island: the deck, the house table, lashing.

## Checks, on the final code

| Check | Result |
|---|---|
| `tsc --noEmit`, `npm run build` | passed |
| `shader-check.mjs`, off and `--look 2`, both tiers | passed |
| `check:look`, then `LOOK=2` (against `origin/main`) | passed, life, world and save the same |
| `acting-life-check`, `apart-check` | passed |
| `check:fast` | passed, 112 of 112 |
| `acting-check` (a diagnostic, failing before too) | Dot: T1 28 to 27, T5 217 to 218, T7 232 to 236, T12 39 to 38, T3 and T6 the same; four runs more (the new scene `twist-bench`) |

`shader-check.mjs` names a browser version that is not installed here; it was run with `CHROMIUM=/opt/pw-browsers/chromium`.
Not run: `check:slow` as a whole, `check:browser`, `flicker.cjs`, a real GPU.
