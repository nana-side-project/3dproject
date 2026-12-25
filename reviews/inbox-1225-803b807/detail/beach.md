ANSWER
RECOMMENDATION
Do not build a second bench to save carrying. Re-measured: choosing the shorter bench for every piece from the first hour saves only 162, 445, 1,401 and 1,107 m in 300 h (4-39 minutes, 0.1-0.7 % of Dot's walking). It would not repay its own three loads (about 183 m) within the first 300 h.
One honest reason can be made: a small place to fit and mend the raft (筏を合わせて直す場所). It becomes true only if main first adds a real fitting step at the raft. Without that step, recommend NOT building it. A picture alone is not Dot's reason.

(1) REASON (理由)
- True today: 台風のたびに筏の部材が2〜3本なくなり、浜で組み直している.
- Not true today: that shaping must be done there. Most repair wood is logs lying 13-21 m (median) from the HOUSE bench, and only 0, 6, 1 and 4 of the 12-14 repair pieces were driftwood.
- To make it true: rough shaping stays at the house bench. At the raft each piece is held against its neighbours, trimmed on the beach bench, then lashed. The pattern has a source, Hawaiian and not Yaeyama: a canoe was carved in the uplands, then "carried down to be completed in a hālau waʻa" (https://hawaii.edu/kawaihapai/?p=1723).
- Dot may say: 「筏に当ててみて、その場で削って合わせたい」. Dot must not say it saves walking, or that it wants shade.
- Weakness to tell the owner: the pieces are lost because the raft is not hauled up in time. A raft hauled beforehand loses nothing (stormOutcome). In all 4 runs, and in the review runs I looked at, this never once succeeded in a real storm. If that is improved, the bench has much less work. Main should look at the hauling separately.

(2) START (始める時期). All must hold:
- hut 24/24; pier 'done' and not pierShort();
- 「筏の部材」 lost in at least 2 separate storms; stormLog entries less than 24 h apart count as one (280.0 and 283.5 h are one storm with a lull);
- raft 6/6, not hauled up, not at sea;
- no prepActive(), storm or rain; daylight; hands free;
- a valid site within 20 m of village.raft.
If there is no site, nothing is built and nothing is said. By the logs this is first true at about 268-272 h in THREE of the four runs. The fourth raft (123,-70) has no site within 20 m, so it never starts there. The next storm comes about 8-11 h later, so building must be able to stop at any step and resume.

PLACE (場所)
Same fixed grid rule as proposed: ground 1.6 m or more, slope 0.12 or less, 1.6 m clear round it, shade 16 of 36 sampled hours, 5 or more open sight lines, nearest to the raft, ties by x then z; done once and saved. I got the same 40 cells and the same choice with four random seeds: (73,-88), ground 1.64 m, 11 m from mean sea level, 61 m on foot from the house bench. No tree is cut. Shade hours come from approximate crowns, so check them in the browser. Trees already felled must be excluded when the choice is made.

(3) JOBS (分担)
- Beach: fitting, trimming and lashing raft pieces only. A driftwood piece may also be shaped there if it was found nearer the beach bench on the way to the raft.
- House bench: all hut and house pieces (a beach bench makes those walks longer: 3,030 to 3,758 m for hut pieces in one run, 1,676 to 4,035 m for house pieces in another), pier planks, felled logs, rope, husk, cord, sail, spare and benchWood. Do not move the saved worksites.
- Raft mast: later, not now.

(4) RAIN, WAVES, NIGHT (雨・大波・夜)
- No tools, spare pieces or wood left there. No work there in rain, or when dayK is below 0.5.
- Storm warned: haul the raft first, then carry the top plank to the house bench.
- Storm not warned: in the first version leave the plank tied on and lose nothing. The world's own highest water is 1.11 m and the bench stands at 1.64 m, so "washed away" would contradict the world. Add a loss only when ADR 0009 gives the sea a storm level. Then the plank must reappear on the shore, and the lost raft pieces should follow the same rule: today their count simply drops and no wood appears.
- Never call the place safe. JMA's record for Ishigaki is 190 cm (31 July 1977, typhoon No. 5; https://www.data.jma.go.jp/kaiyou/db/tide/list2.html), above the bench (1.64 m) and also above the hut ground (1.78 m), before waves.

(5) OTHERS (ほかの住人)
Only Dot works there. Rakko may hand over driftwood by the existing ask/give. Lantern may visit. No new duties.

COST (材料)
- 3 wood units: 2 supports and 1 plank, about 27 kg by the code's raft-pole assumption (8.5 kg dry + 0.5 kg water each).
- 4 m of rope. village.house.rope grows only by 'twist' (+10 m), and by habit Dot twists only when a house step needs it. In both 'none' runs the house was never begun, so there may be no rope. Add one twist at the house bench as a visible first step when rope is under 4 m.
- Three trips of one piece each, three visible build steps.

SAVE AND CODE
- village.beachBench ??= { n: 0, at: null, plank: 'none' } with plank 'none' | 'beach' | 'house'. Keep all seaglass.* keys. The earlier default "plank: true" at n = 0 would claim a plank that was never made.
- Keep benchStand() for the house. Add beachStand(), and carry the chosen bench id in the task data so the action, drawing, status text and map label agree.
- Register the supports and top in solids. Draw no Math.random numbers for it, before or after it is built.
- Offer the AI options only when the world says ready.

ACCEPTANCE CHECKS
1. none and rand, 300 h, three seeds: never starts early; a two-part storm counts once; not built for a raft at (123,-70).
2. Before the start, the residents' fingerprint equals main.
3. Reloading gives the same site and step; an old save loads whole.
4. No rope at the start: Dot twists rope, does not stall, and rope never goes below 0.
5. A storm arriving at each build step: wood pieces before equal wood pieces after; building resumes.
6. Every piece fitted at the beach ends on the raft; no hut or house piece is made there.
7. nav-check with a piece in hand from the hut to the bench to the raft, including the haul path.
8. words-check: never says saving, safety or shade as the need.
9. No stock left there overnight; no work there in the dark or in rain.
10. Browser picture at the shaded hours; the picture must not change the start time.

MISSED
[
 "Prevention comes first: a raft hauled up beforehand loses nothing, but this never succeeded in a real storm, even when stormLog says warned = true (by kame). Dot either was not among those who knew or did not do it in time; I did not establish which. The bench treats the result, not the cause.",
 "The answer said Ishigaki's all-time highest tide was not found. JMA lists it: 190 cm, 1977-07-31 06:40, typhoon No. 5, period 1968-2025 (https://www.data.jma.go.jp/kaiyou/db/tide/list2.html). JMA notes that values before March 1997 were read from analogue records and may include traces. I read the figures from the page's table; that its unit is cm of 標高 comes from a search summary of the page. If so, it is 26 cm above the proposed site and 12 cm above the hut ground.",
 "The proposal to have an unwarned plank washed off contradicts the world's own highest water (1.11 m against ground at 1.64 m) and the answer's own statement that waves cannot reach the bench.",
 "Lost raft pieces already disappear: stormOutcome only lowers the count and puts no wood on the shore (only one ordinary drift find is triggered). A plank that reappears beside raft pieces that vanish would be inconsistent. It also bears on the question's rule that things do not vanish.",
 "Rope is not guaranteed: in both 'none' runs the house was never started, and habit twists rope only for a house step. The proposed start condition does not mention rope, so the build could stall.",
 "The timing of the saving is mixed: the bench would exist only after the second storm's repairs, so most of the early repairs cannot count for it.",
 "Counting stormLog entries counts one typhoon with a lull as two storms (280.0 and 283.5 h). A minimum gap is needed.",
 "The build window is short: the next storm comes 8-11 h after the start condition is met in these runs, so interruption and resuming need their own check.",
 "The suggested save default 'plank: true' with n = 0 states a plank that does not exist.",
 "Not established by me either: behaviour with the real AI mind, the state of the live island, true shade and view in the browser, wave run-up inside the reef, and any Yaeyama source for mending boats under beach trees."
]

NOTEST
[
 "Whether the live island already meets the start condition. I did not read its save; its stormLog, raft position and pier state must be looked up first.",
 "How high typhoon waves really run up inside Kayama-jima's reef. I found no measured run-up for Yaeyama reefs, so I cannot say that 1.64 m (or the hut's 1.78 m) stays dry. Ishigaki's all-time highest tide level was not found either.",
 "Any source for Yaeyama people working wood or mending boats under beach trees. Searches gave only Itoman workshops; that link should not be claimed.",
 "Behaviour with the real AI mind. Only 'none' and a random stand-in were run, two seeds each, and rand 1 and rand 2 were analysed at 296 h rather than 300 h.",
 "The bench itself was not prototyped. The saving is a recalculation of the same trips by another bench, not a run with a beach bench, and Dot's choices might change.",
 "True shade and the view as drawn. I used approximate crowns and plant heights; the picture at (73, -88) must be checked in the browser.",
 "How many metres of the sail, cord and husk trips a beach place would save. The time was logged (sail work about 16-21 h per run with the random mind) but not split by step; I left those jobs at the house because of the roof, the saved sites and the running records.",
 "Whether later clearings by Dot could remove the shading trees near the site. The rule should be judged once, at the time of building."
]

VERDICTS
{"claim": "1. Saving in distance is very small (162/443/1,402/1,084 m; 0.1-0.8 %)", "verdict": "holds", "why": "Re-ran zz-beach-saved.ts on the finished 300 h files: 162, 445, 1,401 and 1,107 m = 4, 12, 39 and 31 min = 0.1, 0.2, 0.7 and 0.5 % of all walking. The conclusion is unchanged. It is a recalculation on trips made without a beach bench. With the rand mind, pieces are matched to the wood they came from by a first-in-first-out guess over about 150 stowed pieces, so the rand figures are approximate."}
{"claim": "2. Raft repair is the one recurring shore job; each of 5 storms took 2-3 pieces; 12/14/14/12 replacements; carrying falls 1163->1076, 2631->2429, 1434->1005, 1637->1155 m", "verdict": "overstated", "why": "The losses are real: 2-3 pieces in all 5 stormLog entries of all 4 runs. Full 300 h data gives 12/14/14/13 repairs and rand 2 = 1741->1235 m. Three limits were left out. (a) 280.0 and 283.5 h are one weather event with a lull of about an hour (the typhoon flag is off from 280.0 to 281.1 h), so there are 4 events, not 5. (b) The losses happen because the raft is never hauled up in time. stormOutcome loses 0 pieces if it was hauled beforehand, half if left, a quarter if hauled in a hurry. In my 4 files and in the 4 of the 6 review files whose storm entries I printed, 筏 never appears under 'saved', even with warned=true. It was hauled in time only for a storm that did not come (121.5 h). If hauling improves, the need for the bench nearly disappears. (c) none-2 (raft at 123,-70) gets no bench under the answer's own rule, so its saving does not count."}
{"claim": "3. For hut and house pieces a beach bench makes carrying longer", "verdict": "holds", "why": "Reproduced: hut pieces 3030->3758 m (none 1), 2980->3589, 2967->3740, 2361->2854; house pieces 1676->4035 and 1302->3526 m. The shorter-bench choice saves at most 4 m on hut pieces."}
{"claim": "4. Of the repair pieces only 0, 6, 1, 4 were driftwood; the rest inland logs, typically 11-20 m from the house bench", "verdict": "holds", "why": "Reproduced exactly. Median log distance is 16, 13, 20 and 21 m from the house bench (10-90 %: 4-32 m). This is a strong argument against the bench: most repair wood starts beside the house bench and would pass it on the way to the beach."}
{"claim": "5. Driftwood ground height, distances, and median walk in hand 67-188 m / 112-320 s", "verdict": "overstated", "why": "Ground 0.2-1.0 m holds. Medians at 300 h: 79-118 m to the house bench, 56-105 m to the pier, 49-77 m to the raft. The '67-188 m' is for ALL wood including logs, not driftwood as the sentence implies. For driftwood alone I get medians of 121, 140, 204 and 204 m, or 202-348 s moving. For logs: 19, 18, 156 and 180 m."}
{"claim": "6. Hut (64,-147) 1.78 m; pier root (43,-86); raft spots of the four runs; 67-101 m on foot from the house bench", "verdict": "holds", "why": "Re-ran the site probe and a ground probe. Raft ground: 1.19, 1.40, 1.26 and 1.10 m; paths 77, 101, 67 and 67 m."}
{"claim": "7. 40 cells meet the rule; (73,-88) nearest for all four rafts; 54 % of raft spots within 20 m", "verdict": "holds", "why": "Reproduced, and the same 40 cells and (73,-88) came out with random seeds 2, 3 and 4, so the site does not depend on the seed. Distances 14.6, 7.3 and 8.2 m straight for three rafts, 53 m for the fourth. Shade is approximate: one crown radius (0.38 x height) for every tree, while the drawn kinds range from about 0.16 to 0.55 (median), so hours of shade are uncertain in both directions."}
{"claim": "8. No natural site above 2 m; ground 1.6-1.98 m from hut toward the sea", "verdict": "holds", "why": "My transect at x=64: 1.78 at the hut, 1.60 across the middle, 1.97 at z=-99, 1.49 at z=-87, below 0 by z=-75. Shown only for the shore strip searched, not for the whole island."}
{"claim": "9. In the world today no wave, surge or tide reaches the ground; planning top 1.11 m", "verdict": "holds", "why": "seaLevel() returns 0; RUN_UP_M = 0.2; tideTop printed 1.1088. However stormOutcome does remove raft pieces by rule, so the storm has an effect on the beach although the drawn water does not come up."}
{"claim": "10. Storms at 98-101, 266-267, 280-283.5, 291-293, then 670 h; waves to 6.5 m and 4.9-5.1 m", "verdict": "holds", "why": "Reproduced with the epoch argument: 97.6-101.2 h (6.52 m), 266.1-266.9 (2.24 m), 279.9-280.0 (4.88 m), 281.1-283.5 (5.06 m), 291.1-292.7 (2.02 m), 670.2-673.8 h. The 266 h and 291 h events have only about 2 m waves and 8-10 m/s wind, yet by the rule cost as much as the 6.5 m one. Without the argument the script gives a different calendar."}
{"claim": "11. Ishigaki highest tide 116 cm and +23 cm in 2021 typhoon No. 14 (preliminary)", "verdict": "holds", "why": "The PDF text says exactly this (標高, 速報値). It is a poor yardstick, though: see the missed items for the station record of 190 cm."}
{"claim": "12. KSBE page: covered canoe structure near the shoreline; nothing on building, repairing or shade", "verdict": "holds", "why": "Page re-read by a fetch tool, which reports the same. The answer missed a better source: https://hawaii.edu/kawaihapai/?p=1723 says 'The tree was cut down then carved in the uplands then carried down to be completed in a hālau waʻa'. This supports finishing a boat below, near the sea. It is Hawaiian, not Yaeyama."}
{"claim": "13. One bench position used by all bench jobs; husk, cord, sail sites fixed beside it and saved", "verdict": "holds", "why": "benchStand() at residents.ts:377 is used in taskFor for craft, stow, take, woodstow, woodtake and twist, and as the base of the husk, cord and sail worksites (about lines 1386-1425)."}
{"claim": "14. Existing storm behaviour; nothing touches spare, benchWood or loose driftwood", "verdict": "holds", "why": "Confirmed at residents.ts:1159-1200, 1742-1748, 3688-3692. It omits one rule at 4103-4111: a Dot awake and within 60 m of the raft hauls it in a hurry when the storm arrives, and then loses a quarter."}
{"claim": "15. Rand mind: 143-148 unused pieces, 76-80 trees felled", "verdict": "holds", "why": "Last rows: spare 148 and 143, felled 76 and 80. Stowing adds to village.spare with no limit. A random mind says little about the real AI."}
{"claim": "16. Two-loss rule starts at about 268-272 h in all four runs", "verdict": "wrong", "why": "The raft is whole again at 268.4, 268.7, 268.5 and 271.6 h, but the condition also needs a site within 20 m. The none-2 raft at (123,-70) has none (53 m), so that run never starts: three of four runs, not four. The finding also contradicts the answer's own text. The next storm comes at 279.9 h, about 8-11 h later, so building competes directly with getting ready; the condition does not require enough time to finish. The rope is also not guaranteed (see missed)."}
{"claim": "17. Build carrying 183 m against 87-482 m saved, so the honest ground is recurring repair at that place", "verdict": "overstated", "why": "The arithmetic mixes periods. The saving covers all repairs from the first storm, but the bench would exist only after the second storm's repairs (268-272 h), so in the first 300 h only repairs 7-14 fall under it, at most 8 or 9. It also counts the raft that gets no bench. For the three rafts with a site the upper figures are 87, 429 and 506 m for the whole run. In the first 300 h the bench probably does not repay its own carrying. The second sentence is a reason only if the fitting step is added; today the world has none, so it is a proposal and not a finding."}