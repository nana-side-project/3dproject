# Leaves near the house

Branch `look/house-leaves`, from `look/whole` at 79395a55. Picture: `house-leaves.jpg` (before left, after right; noon, look 2, cut from the frames of `tools/lab/frames.cjs`). Per object: `art/objects/<id>/stills/`.

## What changed

- `art/kit/leaf.py` (new): a leaf as a true curved surface. Outline by species, midrib bent as an arc, cup, wave and twist, normals of the surface itself; petals and leaf whorls from the same code. A leaf costs 2(k+r) triangles.
- `kusatobera` (naupaka): spoon leaves in whorls, 150 whorls of 14; the middle is filled by more shoots and, at mid distance, a dim lump of leaves, so there is no hollow; half flowers have form.
- `ki-hau` (sea hibiscus): heart leaves with a new picture of our own (`yuuna`: ribs fanning from the foot), five overlapping petals, thinner stalks.
- `monpanoki` (tree heliotrope): curved spoon leaves in whorls. `wakagi`: only the sea hibiscus sapling. `ki-teriha`: near leaves curved, flowers as before.
- Leaf material: new `yuuna` entry. In `src/render/models2-mat.ts`, leaves in shade take a little sun through the leaves above them. **This reaches every made leaf in look 2, also plants not remade here.** No texture was added.
- `src/ocean/forest.ts`: sea hibiscus changes to its mid and far states sooner (near 14 to 8.5 m, mid 55 to 38 m); the other three trees 12 and 46 m. Drawing distance only: place, size and number are unchanged.

All shapes and pictures are our own; no outside asset was used.

## Triangles per state, before to after

| object | near | mid | far | shadow | reach near/mid, m |
|---|---|---|---|---|---|
| kusatobera whole | 7830 to 27410 | 1478 to 2630 | 180 | 116 | 8/45 to 6.5/32 |
| ki-hau a | 15985 to 41959 | 3991 to 5384 | 996 to 896 | 396 | 14/55 to 8.5/38 |
| ki-hau b | 15981 to 41967 | 3993 to 5384 | 996 to 896 | 396 | same |
| wakagi hau | 2989 to 6229 | 896 to 1794 | 296 | 116 | unchanged |
| monpanoki | 7826 to 17454 | 1476 to 2454 | 239 | 239 | 12/45 to 8/40 |
| ki-teriha a | 15986 to 23975 | 3992 | 996 | 396 | 14/55 to 12/46 |
| ki-teriha b | 15990 to 23976 | 3992 | 996 | 396 | same |

Files, KB: kusatobera 750 to 1530, ki-hau 3513 to 5429, wakagi 2888 to 3664, monpanoki 1903 to 2294, ki-teriha 3537 to 4047 (4.4 MB more to load in all).

## Whole frame (960x540, tier high), draws / million triangles

| frame | before | after |
|---|---|---|
| noon house | 388 / 2.10 | 394 / 2.07 |
| noon yard | 325 / 1.79 | 318 / 1.80 |
| noon bench | 359 / 1.59 | 358 / 1.58 |
| noon fire | 363 / 1.84 | 368 / 1.91 |
| noon field | 340 / 1.71 | 336 / 1.68 |
| noon shore | 188 / 1.29 | 215 / 1.63 |
| evening house | 404 / 2.42 | 403 / 2.45 |
| evening yard | 329 / 2.14 | 323 / 2.20 |
| night house | 407 / 2.18 | 404 / 2.18 |
| night yard | 331 / 1.92 | 325 / 1.95 |

The house stays over the 2.0 M aim (it was before) and under the 2.5 M peak; evening is the closest to the peak. The near shadow grew by about 25 to 80 k, paid back in the picture pass. The shore's rise is sea animals that happened to be in view in one run (`life2`, 318 k), not leaves.

## Weak

- Sea hibiscus leaves hanging right over the camera (top of the yard frame) are the mid state, since distance is measured to the foot of the tree; their corners show.
- Under about 1 m some outlines still show slight corners. The heart's notch is modest.
- Undersides and the shaded side of naupaka are lighter than before but still darker than the sample.
- `ki-teriha` (Calophyllum) keeps its old leaf picture and flat flowers. The shore creeper, grass, lotus and banyan were not remade.

## Checks

Run on the final code and models:

- `npx tsc --noEmit`, `npm run build`: pass.
- `scripts/shader-check.mjs`, off and `--look 2`, low and high: pass; at most 13 and 16 textures. The script's fixed Chromium path was missing here, so it was run with `CHROMIUM` set to the installed browser.
- `check:look` against 79395a55, off and then `LOOK=2`: pass; the island and the residents' life are the same.
- `check:fast`: 112 of 112 pass.
- Seen at full size: noon (six frames), evening and night (house, yard).

Not run: rain frames, `flicker.cjs` (finer leaf edges could shimmer), `check:look:app`, a real graphics card. Drawing here is software only, so no frame rate is known.
