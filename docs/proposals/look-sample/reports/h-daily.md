# Lane h-daily: daily life, pier, raft and wall

18 objects are built: **5 finished, 13 usable, 0 rough.** `sakumotsu` was left alone, as asked. All 18 pass the kit's checks (frozen sizes, holes, triangles, materials, bytes), and a last rebuild gave the same files byte for byte.

![contact sheet](h-daily.jpg)

"Finished" is the word of an independent judge, not mine. "Usable" means good at the distance a viewer sees it, with a known fault close up or at a level change.

## Objects

Triangles are near/mid/far/shadow. Size is the whole `.glb` / without the pictures the kit shares between objects.

| Object | State | Triangles | KB | What is weak or unproven |
|---|---|---|---|---|
| kamado | usable | ring 3971/952/96/90<br>sticks 2220/552/84/48 | 2631 / 209 | The support stones under the pot are another lane's `iwa`; they look foreign here and two sticks run through them. Ring stones go blocky at far. |
| tsubo | finished | green, dry, fired, cook 2300/480/81/56<br>sherds 2324/572/100/80<br>oil 2440/492/87/56 | 868 / 416 | Smoke clouds are faint, and far has a closed, paler mouth. 416 KB without shared pictures: inside its 700 KB budget, over the 0.3 MB aim. |
| abura-zara | usable | whole 1487/212/35/24<br>stand 1294/380/44/44 | 1772 / 110 | The oil is opaque. The mid wick is two bits of rope without its clay rest. |
| tana | finished | 1946/480/56/40 | 1960 / 83 | Rope corners are angular close up. |
| takezao | usable | yard 2132/528/48/48<br>store 2048/368/32/32 | 1895 / 188 | Pole mouths show 9 to 12 sides close up. Far is a plain step. |
| tsuchi | usable | heap 1486/390/50/40<br>lump 1488/340/54/38 | 295 / 93 | The far heap is still smoother than mid. Rim slightly angular on the sand. |
| makigoya | usable | 3988/734/60/60 | 2500 / 188 | The roof edge looks sawn. Battens are square splits. Room for 15 logs was not tested. |
| noyaki | finished | 2942/696/78/72 | 2338 / 128 | The dry litter is stiff. Built narrower than today on purpose (see below). |
| amauke | usable | 2932/696/69/76 | 2582 / 148 | Leaf tips are cut straight and the hoop is a polygon close up. Far has no hoop. |
| nendo-ike | finished | 1832/308/48/– | 501 / 56 | Far loses the dark hollow. Rim .090 high against .082 today. |
| hatake | usable | tilled, sown 1864/280/30/– | 358 / 100 | Watered spots of `sown` vanish at mid. Not drawn on a slope. |
| ashi | usable | reed 1999/324/56/12<br>thatch 1788/456/49/24 | 2431 / 214 | Second judge: rough, for the far shapes. I redrew the far thatch and recoloured the far reed; nobody has judged them again. |
| sekkai | usable | stone 1500/380/–/38<br>ash 1154/228/–/21<br>milk 1288/264/–/28 | 1373 / 117 | The stone stands on a narrow foot. The milk is flat white. |
| sanbashi-ishi | usable | a, b 1180/290/58/38 | 635 / 72 | The post hollow is jagged inside; the post hides most of it. |
| sanbashi-hashira | finished | 748/220/24/20 | 971 / 38 | Plain and very straight. The island stretches it, so the tide line is not true. |
| sanbashi-ita | usable | a, b 756/108/12/12 | 2918 / 103 | Second judge disliked the ropes; I then replaced them with one long rope a pole that ties every board. Not judged again. |
| ikada | usable | log0 716/156/28/20<br>log1, log2, log3, log4, log5 1316/300/28/20 | 2192 / 315 | Mid was too pale; mended after the judging. Logs bend in angles close up. 315 KB without shared pictures. |
| ishigaki | usable | a, b, c, d 1180/290/58/38 | 706 / 143 | Second judge: rough, only because the shadow shape stood out of the stone. Mended, no black patches in the new stills; not judged again. Gaps in the wall come from the test stacking. |

Night stills lit by their own fire: `kamado/stills/night.jpg` (the same scene is in `tsubo`), `noyaki/stills/night.jpg`, and `abura-zara/stills/night.jpg` lit by its wick. The assembled pier (`sanbashi-ita/stills/together.jpg`) and raft (`ikada/stills/together.jpg`) use the positions in `src/robots/residents.ts`.

## How they were judged

Two agents, one after the other, judged all 18 without seeing my opinion.

| Round | Finished | Usable | Rough |
|---|---|---|---|
| First | 3 | 11 | 4 |
| Second, after fixing what the first found | 5 | 11 | 2 |

After the second round I changed ishigaki, sanbashi-ishi, ashi, ikada, amauke, makigoya, tsuchi, hatake and sanbashi-ita again. I looked at the new pictures myself, but no one else has. That is why the two former "rough" ones are listed as usable and none was raised to finished.

## To know when wiring them in

- **tsuchi heap:** the model is already flat. `residents.ts:952` still scales its height by `0.4 * c`; use `c`, or the heap is crushed.
- **noyaki:** the pot fits inside at scale 1.1 with 1 mm to spare. A larger pot would cut into the logs.
- **abura-zara:** has an extra state, `stand`, which today's code does not know.
- **kamado:** the sticks reach .56 from the middle (today .29), across the ring.
- **hatake:** the bed is .055 high (today .035), so its furrows do not sink into the sand.

## Where the table and the code disagreed

- **kamado:** today's three sticks all lie on one line, because the `k * 2.1` turn is round the stick's own axis. I laid them as a star and did not keep the old box.
- **abura-zara:** the table puts it on the hut's shelf board. There is no such board, so it got its own stand.
- **tana:** stands on two posts only. I dug them in.
- **makigoya:** today the posts on the high side stop short of the roof and those on the low side stick through it. Here all four carry it.
- **noyaki:** the table says the logs lean in. In the code they lean out, with their feet through the pot. I leaned them in, so the pile is .35 wide each way instead of .45; the height is kept.
- **amauke:** today's funnel hangs in the air. I added poles, a hoop and a split cane into the tubes.
- **nendo-ike:** the ground is not dug there, so the pond has a raised rim. Its water is .002 higher.
- **sanbashi-ita:** today's pieces overlap by .1 m at one height.
- **ikada:** today no rope is drawn. The new rope lies .007 above deck height.
- **Raw clay:** the kit's `clay` picture is daub with straw, so tsuchi has its own.

## Sources

Pictures of my own, each made by a `paint.py` beside it: ash (kamado, also used by sekkai), clay (tsuchi, tsubo; also used by abura-zara and nendo-ike) and soil (hatake). All others are the kit's, with the CC0 photographs it lists. All shapes are my own.

## Not checked

- Nothing has been seen inside the island: real slopes, water, wind, residents' hands, or levels changing while the camera moves.
- Speed. Only software rendering was available, so there is no frame rate here.
- Flicker, which has its own tool in the repository.
- hatake on a slope, and ishigaki stretched to twice its size as the island does in places.

The remote answered every push with "repository moved" (now under `nana-side-project`). The pushes arrived.
