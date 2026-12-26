# Beach objects, tools and otter's food: report

Branch `look/b-beach`, 2026-12-24. All 14 objects are made, one commit or more each, and pass `art/make` (frozen size, triangles, bytes, materials). Contact sheet: [b-beach.jpg](b-beach.jpg). Nothing in `src/` or `art/kit` was changed.

## First: a fault in the kit that touches every lane

**Bumps never show on three-sided materials** (`rock`, `soil`, `clay` and any own material with `tri`). In `art/kit/stage/material.js`, the line `if (m.normalMap) f = f.replace('#include <normal_fragment_maps>', ...)` runs before the `if (tri)` block and uses up the text that block wants to replace. The three-sided bumps are then never put in, and the ordinary code reads a mesh without uv, which gives a flat surface.

- Mending it: `if (m.normalMap && !tri)` on that line. Tried in a scratch copy only: pumice gets real holes, the urchin real knobs, the crab a grainy shell.
- After the mend, look at `rock`, `soil` and `clay` again. Three-sided projection needs the green channel the other way up from uv projection; I turned it for my own three pictures (pumice, urchin, crab). I did not check the kit's own.
- If the island's shader copies this file, it has the same fault.
- The contact sheet and stills show the kit as it is today, so without these bumps.

## Objects

Grades: *finished* = belongs beside the sample; *usable* = reads at once, faults seen close; *rough* = should not go in. Triangles are near/mid/far/shadow. KB is the whole file, in brackets without the kit's shared pictures.

| Object | Grade | Triangles | KB (own) | Weak or unproven |
|---|---|---|---|---|
| ryuboku, driftwood | finished | 3960/978/98/98 | 415 (149) | pale against the sand; root ends smooth like horns; far shape has a dark gap at the root, faint at 30 m |
| maruta, log | finished | 1980/490/76/76 | 1024 (91) | small smear at the branch stub |
| ishi, stone | finished | 1980/480/98/78 | 618 (54) | outline slightly angular from below; creamier than today's colour |
| sagyodai, bench | finished | 4600/864/62/56 | 2009 (137) | bark smears in the folds; dark patches vanish from mid to far |
| rakko-ishi, otter's stone | finished | 992/240/36/24 | 193 (193) | angular from below; vein hardly shows from behind |
| nimaigai, clam | finished | 1148/276/32/26 | 928 (38) | rim slightly angular; far shape up to 5 mm fatter |
| dot-dogu, Dot's tools | finished, narrowly | hammer 1358/251/32/28, axe 1100/224/32/32, hoe 1852/321/32/20, hammer-cross 1460/292/38/38 | 1432 (255) | the frozen hammer reads as a mallet (see below); far hoe blade is apart from its handle |
| ita, board and shaving | board finished, shaving usable | board 896/180/12/12, chip 96/24/12/12 | 986 (51) | shaving looks like paper: no grain, no thickness; board's grain kinks at the end edges |
| takigi, firewood | usable | log 756/220/16/16, bundle 780/210/40/28 | 1699 (94) | five much alike logs; far bundle is a little paler and shows a slit |
| kai, shells | usable | top 1490/294/36/26, pile 1328/300/38/26 | 981 (91) | whorls angular very close; red patches gone at 4 m, dark mouth gone at 14 m |
| hyochaku, sea finds | usable | pumice 1490/390/78/58, bone 1490/390/78/56, sea bean 1490/390/78/58 | 521 (278) | until the kit is mended, pumice holes look like painted spots |
| uni, urchin | usable | 1988/338/59/38 | 1061 (172) | spine roots are cut wedges; nearly black in the evening; far shape crude; knobs flat until the kit is mended |
| kani-esa, crab | usable | 1956/388/50/38 | 174 (174) | shell and legs faceted close up; plain belly; no eyes at mid; grain flat until the kit is mended |
| tsumi-ishi, cairn stones | usable | a, b, c each 790/240/40/30 | 644 (81) | thick, not flat (the frozen height forces much of it); the three look alike |

None is rough. The weakest is the crab, then the urchin.

Two independent judges looked. The first saw all 14 and found two rough; those and most other findings were mended. The second saw 11 of the mended ones (not maruta, ishi, nimaigai) and gave no rough. After that takigi, kai, hyochaku, uni and kani-esa were mended again; **only I have looked at those last versions**, so I left their grade at the judge's "usable".

## Where the table and the code disagree

- **tsumi-ishi**: `buildCairns` (`residents.ts:3168-3176`) sets stone k at .1 + .22k, scales it (s, .75s, s) and tips it k radians about x. Any flat-topped stone then floats and leans. A steady cairn needs a turn about y only and heights .075, .2235, .339, .4215 (as in the sheet). The box ±.16 × ±.115 × ±.155 is my reading of "radius .16, flat"; today's shape is ±.1495.
- **dot-dogu**: today's hammer head runs *along* the handle, so within the frozen size it can only be a mallet. The extra state `hammer-cross` is the sample's hammer: the owner's choice. The axe's edge points away from Dot's blow; turn it half round z when wiring. The table has the axe .012 thick, the code .0104.
- **ryuboku**: the island scales it (s, .45s, .45s); the table does not say so, and the shader does not correct the light for it.
- **ishi**: the three stones round the pot are plain dodecahedra of radius .09 (`residents.ts:856`); this stone at .7 fits.
- **maruta**: the log's centre runs through (0, 0, .035), not the origin.
- **takigi**: the table says .9 long; the heap uses the log at .7 (`residents.ts:852`) and the pile fifteen of the one log. The bundle's box is 5 mm off the code on each side, within tolerance.
- **kai**: Rakko's pile is another shape than the loose shell, and is scaled (1, .6, 1.3).
- **rakko-ishi**: today's white band lies wholly inside the stone and is never seen. The new one is a visible vein.
- **kani-esa**: four pairs of legs, not today's three. **uni**: the frozen box is today's measured size.

## Not checked

- Nothing was tried in the running island, in a resident's hands or in motion; no flicker test. Software rendering only, so nothing is said about frame rate.
- No app type check or build: `src/` is untouched.
- Saved data is not affected.

## For whoever puts the lanes together

- `sculpt.py` (ryuboku, maruta) and `plank()` (sagyodai, ita) exist twice because the kit was off limits; they belong in the kit.
- "Small open rim" notes from `art/make` on takigi and nimaigai are places where two meshes meet, not holes.
- Pictures are own work, except the bark photograph (Poly Haven, CC0). Sources are in each `object.json`.
- GitHub says the repository has moved to `nana-side-project/3dproject`; pushes to the old address still arrive.
