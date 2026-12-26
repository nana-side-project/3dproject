# Lane J, reef and sea floor

All nine objects are built, checked by the kit without a FAIL, and pushed to `look/j-reef`. **None is called finished**: two independent judges looked, and neither put any object level with the coconut sample. All nine are usable. Nothing is wired into the island yet.

Contact sheet: `j-reef.jpg` (under 4 m of blue water, each object at near / mid / far, the reef group on top).

## Objects

Triangles are near / mid / far / shadow.

| object | state of it | triangles | file | what is weak |
|---|---|---|---|---|
| sango-eda | usable | staghorn 6984/618/60/248, corymbose 6983/318/56/24, thicket 6995/618/88/248 | 891 KB | thicket far is sparse; corymbose mid has pointed fingers; reach in some height bands is wider than today's (staghorn .85, today .76) |
| sango-taku | usable | 1043/251/52/34 | 224 KB | turf is a picture on low hills, the rim has no real branchlets; the foot spreads below the plate |
| sango-katamari | usable, best of the lane | brain 2373/596/58/148, porites 2373/372/57/148 | 531 KB | the brain's valleys are only in the picture; porites is close to sand in colour |
| sango-yawaraka | usable; tree the weakest | fan-a 2562/563/59/183, fan-b 2596/575/59/197, leather 2400/540/45/162, finger 2876/449/50/186, tree 2975/579/50/58 | 834 KB | fans are plain spokes at far and thin edge-on; the tree's crown reaches lower and wider than today's |
| umi-iwa | usable | 1498/318/78/98; angular and slab mid 178; rubble 598/78/38/98 | 874 KB | straight crests on angular rocks; picture stretched or turning at a seam on steep sides; rubble is a small boulder; pits close up at mid |
| shako | usable | 525/193/44/48, four colours | 225 KB | straight edges and hard folds in the mantle within half a metre; no raised scales |
| isoginchaku | usable | 6896/972/59/98, three colours | 642 KB | outer tentacles kink; far is flat blades |
| namako-hitode | usable | cucumber 588/112, star 549/115 | 143 KB | a line where the star's arms meet; pinched end at mid; no shadow shape |
| umi-kakera | usable | stick 140/51, plate 118/46, bivalve 112/40, cone 110/42 | 103 KB | straight twigs, shells show corners within half a metre; no shadow shape |

**Very light far shapes:** every coral has one of at most 60 triangles, except the thicket at 88. At 60 it was either an empty ring or a solid hill.

## The reef group

54 corals with rocks, a clam and an anemone (68 things), triangles counted from the files:

| levels used | triangles |
|---|---|
| all near | 259,990 (corals alone 241,964) |
| by distance, near to 8 m, mid to 30 m | 86,724 |
| all mid | 28,919 |
| all far | 4,206 |

Near is still heavy: branching corals cost about 7000 each, as the table allows. The saving comes from the switch to mid, so **the switch distances matter more than any shape here**. The object files ask for 8 m and 30 m; the thicket would look better switching at about 12 m.

To draw it again: `python3 art/objects/sango-eda/reef/group.py out.json`, then `node art/objects/sango-eda/reef/shoot.mjs out.json out.jpg`; `sheet.py` in the same folder makes the contact sheet. The blue water there is my own test light, not the island's shader.

## What the judges said and what followed

- First judge, all nine: none finished; rough were taku, yawaraka and shako. Boxes, budgets, sources and inside-out faces passed. Mended since: the taku rim and foot, the clam, the tree coral, far shapes of corymbose, porites and anemone, quieter and more varied growth on the rocks, less sand on the cucumber.
- Second judge, the five most reworked: umi-iwa, taku and shako usable; yawaraka mixed with the tree rough; anemone rough. Mended since: the anemone's crown and column rebuilt, the tree's open branches and hard bunches, the clam's slit, colours that changed between levels.
- **The last versions of the anemone, clam, tree coral and litter plate were seen only by me**, not by a judge.

## Not proven

- Nothing was seen in the running island: sway, tints, seating on rock, flicker and level switching are untested there.
- Only software rendering was available, so there is no frame rate here.
- Rocks: upper faces stand .6 to 1.4 cm from today's on average at near, **not within the 2 cm asked for everywhere**: at sharp edges up to 6.5 cm at near and 5.5 cm at mid, 13 cm at far. Corals should be seated on today's hidden numbers, and some may float or sink a little at edges.
- The twelve rocks are those of the kayama sea (seed 57). Other seas throw other shapes, which these do not follow.

## For whoever wires it in

- `_ATIP` keeps today's meaning at every level. The far shapes do not always use its whole range: anemone to .95, finger .30 to .90.
- `aSeed` is not in the files: today it is one number a colony (an instance attribute), not one a vertex.
- Clam and anemone colours are ready as states, so leave their tint white. Corals are painted in their own two colours; how to tint them is in each `object.json` note.
- Isoginchaku and shako set `match: false`. The kit matches one mean colour over all materials, which tinted the shell and tentacles by the neighbour's colour.

## Where the table and the code disagreed

| table | code | what I did |
|---|---|---|
| umi-iwa has a "ledge" | no such shape: ledges are slab and angular rocks leaned on a wall | no ledge state |
| umi-kakera "plate" | no plate; `fragmentGeo(3)` was measured but (1) and (2) are placed | stick keeps the measured box, plate has the length of `fragmentGeo(2)` |
| aSeed listed as vertex data | per instance | left out |
| clam colours by tint | mantle and shell would tint together | four states |
| sea fan | a sheet cut out by the shader | a real net of strands |
| 26 anemones | the headless build places 2 | near level allowed 6896 |

- `mats.py` says one own material an object; several of mine use two and sango-yawaraka three, within each `object.json` limit.
- GitHub says on every push that the repository has moved to `nana-side-project/3dproject`. Pushes still arrive.
- The kit's comparison picture does not show umi-kakera: the pieces are too small beside the sample rock.

## Sources

All shapes and pictures are own work, drawn by `art/objects/sango-eda/pictures.py` and each `build.py`. No outside files were used.
