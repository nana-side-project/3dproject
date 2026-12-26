# Low plants (lane A) and fibre and sail (lane H)

Branch `look/a-shrubs`. Ten objects. Pictures: `a-shrubs.jpg` beside this file; per object `art/objects/<id>/stills/`.

An independent agent judged all ten without seeing the maker's opinion: 2 finished (ho, hobashira), 7 usable, 1 rough (shitakusa). It found no broken rule on triangles, frozen sizes, bytes or materials. Nine objects were changed afterwards. **The grades below are the maker's own, given after those changes; nobody independent has judged the changed versions.** The judge's grade is beside them.

| object | grade now | judge, before the changes | triangles near/mid/far/shadow (largest state) | KB, all / without shared pictures |
|---|---|---|---|---|
| adan | finished | usable, close to finished | 4992 / 841 / 147 / 142 | 1717 / 724 |
| monpanoki | usable | usable, close to finished | 7826 / 1476 / 239 / 239 | 1903 / 459 |
| shitakusa | usable; fern at mid distance rough | rough | 287 / 70 / - / - | 1109 / 97 |
| adan-ha | usable | usable | 798 / 232 / 48 / 48 | 1030 / 304 |
| ho | finished | finished | 2992 / 504 / 56 / 44 | 2324 / 653 |
| hobashira | finished | finished | 1798 / 348 / 40 / 24 | 890 / 127 |
| nawa | usable, close to finished | usable | 2478 / 440 / 56 / 38 | 687 / 491 |
| yashi-seni | usable, close to finished | usable | 2476 / 296 / 56 / 22 | 626 / 430 |
| yashi-gara | usable | usable | 1968 / 380 / 42 / 36 | 516 / 320 |
| tataki-dai | usable, close to finished | usable, close to finished | 1491 / 292 / 52 / 22 | 2194 / 121 |

## Changed after the judging

- adan: the fruit was open between its keys, now closed; hanging leaves curve instead of folding at one point; leaf stubs smaller and ragged.
- monpanoki: mid level has a twig to every whorl. shitakusa: ferns have a rib, leaflets joined along it.
- adan-ha: cut ends uneven, leaves fanned. ho: thinner edge on the spread mats.
- nawa: mid level keeps the twist, worn places thinner and hairier, broken ends fuller.
- yashi-seni: the lying dry hank is finer locks and more loose fibre. yashi-gara: grained, ribbed rind. tataki-dai: grey end grain.

## Weak

- shitakusa: at 80 triangles without cut-out leaves the fern's mid level is plain blades; it reads as a strap-leaved plant and the change at 12 m can be seen. A frond picture with cut-out edges, or a larger budget, would mend it. Seedling and taro leaves are 4 to 6 cornered.
- monpanoki: leaves are angular within about 5 m; far level is large triangles.
- adan-ha: the tie round the strips is a band without a knot; the scrap is straight and square-cut.
- ho: the tear is neat; the cords of the rolled mat almost vanish from near to mid.
- hobashira: the splinters of the break start from one clean ring. nawa: far level is a plain ridge.
- yashi-seni: `wet-hung` splits into two lobes at mid distance; hung hanks bend over the pole in facets.
- yashi-gara: the underside of `beaten` still looks somewhat like carved wood.
- tataki-dai: the beaten place on the board is faint; the lashing stands a little off the wood.

## Not proven

- No frame rate: only software rendering was available. Wind and flicker were not looked at, nor anything inside the game itself.
- Hanks on the rack were not seen together (the stage shows one object). Measured from the build script: 8 of 2340 points (wet) and 13 of 2340 (dry) lie inside the pole, by at most 3.5 mm.
- True undersides were not seen. The kit's "small open rim" notes were taken as ends inside other shapes or open wisps.

## Where the table and the code disagreed, and what was decided

- The beach adan and the adan cut for the sail have different sizes today. Both are now the beach tree: `full`, `thinned`, `stripped`.
- adan's fruit, monpanoki's flower sprays and shitakusa `c` (young クワズイモ) are new. a, b and c must be chosen by the place hash, never by a new random draw.
- ho `furled`: today's roll overlaps the mast (mast at x -.1). The new one is wound round it.
- Spread mats are up to about .03 m high (today .014 to .022), so that bumpy sand does not come through.
- `drying` leaves were missing from the measured table. Measured: min -.55, -.001, -.174, max .848, .026, .182.
- The note under the pandanus leaves about "3 tubes x 32 triangles, 1 cone" belongs to another object.
- The rack's .985 m includes .08 m in the sand.

## Sources

Every shape is own work, made by `build.py`. Pictures are the kit's own, but for the sail's weave, made by `art/objects/ho/tex.py`. Nothing was downloaded.
