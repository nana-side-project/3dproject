# way-and-fish 002f6165: the reviewers' reports (English)

---

Accept as is. There is no blocker, and nothing on Kayama needs changing. The code matches our specification except on A. troschelii (Galapagos only): bar 5 is drawn as black as the others, and the faint tail-base mark is missing. The STRI page confirms that mark in words. A one-line fix is given below; it has not been rendered. The five bars, the tail streaks, the yellow back and the titan triggerfish's eye wedge agree with published text. The triggerfish's yellow cheek, pale chin and lip streak rest here on earlier readings plus photographs read by eye. All pat 25 users set 'edge' explicitly, and no pat 6 or pat 10 species is affected. I found no shader rule broken (read, not compiled by me). In a small calculation the bars hold at small sizes.

- [minor, new] A. troschelii (panamicsergeant): bar 5 is full strength and the faint bar on the tail base is not drawn.
  - Evidence: READ: src/ocean/models.ts PAT == 25, `b5 = ... abs(z - (far ? -0.327 : -0.402))`, goes into `bars` at full weight, and nothing is drawn at -.403 when far. Our spec said '-0.327 (weaker), and a faint mark at -.403'. Source: STRI, https://biogeodb.stri.si.edu/sftep/en/thefishes/species/1622, 'Whitish or pale silvery green with 5 black bars on side and additional, less distinct, bar across caudal peduncle; back usually bright yellow.' BY EYE in our two saved photos (out/fish/g1.png): four strong bars, a weaker fifth near .89 SL, and in one photo a faint mark near .98. Scenario: a Galapagos fish seen close up shows five equal bars and a bare white tail stock. Main 803b807 was worse (4 bars, one through the eye).
  - Fix: Replace the b5 line with: `float b5 = far ? max(0.6 * (1.0 - smoothstep(0.020 - aw, 0.020 + aw, abs(z + 0.327))), 0.4 * (1.0 - smoothstep(0.018 - aw, 0.018 + aw, abs(z + 0.403)))) : 1.0 - smoothstep(0.020 - aw, 0.020 + aw, abs(z + 0.402));`. The strengths 0.6 and 0.4 and the half-width .018 are my judgement by eye. Not compiled or rendered. The species note ('黒い横帯5本') stays true.

- [ok, new] (a) Apart from A. troschelii bar 5, the code matches the specification number by number.
  - Evidence: READ. Sergeant centres are .152/-.003/-.167/-.310/-.402 (spec's evenly stretched column .153/-.003/-.167/-.310/-.403) and half-widths .032/.039/.039/.032/.020. Bar 1 fades at y -.13 to -.09, bars 2-4 at -.24 to -.18, and bar 5 is full height. Tail streak is .045+.64*(-.43-z) with an edge at .018-.028 (middle .023), uEdge only. A. troschelii bars 1-4 are .158/.040/-.116/-.243. The colours, edge and bands in locations.ts 215, 794 and 801 match. The BONY == 8 block is the same as our fish.patch, including lip streak, wedge, cheek, chin, 60% tail stock, fins, c2 and c3.
  - Fix: None.

- [ok, new] (b) Sergeants: bar count, bar placement, tail streaks and yellow back agree with published descriptions.
  - Evidence: A. sexfasciatus, https://fishesofaustralia.net.au/home/species/308: 'five relatively narrow dark bars on the head and body', 'a broad dark streak along each caudal-fin lobe', and differs 'from A. vaigiensis in lacking yellow colour on the upper sides'. A. vaigiensis, https://www.fishbase.se/summary/6630: 'five broad bluish black bars the first just behind the head, the narrow fifth on caudal peduncle', 'dorsal part of body between the first and third dark bars often yellow', 'caudal fin without dark bands'. In the before/after picture (read by eye) bar 1 is behind the gill cover, the eye is clear, the yellow ends at bar 3, and only sexfasciatus has tail streaks with a pale outer margin. No source found gives bar positions as numbers; those remain readings by eye.
  - Fix: None.

- [ok, new] (b) Titan triggerfish: the head is right as far as I can check. The eye wedge is backed by text I read; the yellow cheek, pale chin and lip streak are not backed by any page I could open today.
  - Evidence: Australian Museum, https://australian.museum/learn/animals/fishes/titan-triggerfish-balistoides-viridescens-bloch-schneider-1801/: 'There is a black region with yellow spots covering the eyes and extending to the pectoral fin bases', 'The scales have dark centres', 'The dorsal and anal fins have black margins'. The Fishes of Australia page (species/762) and FishBase (summary/6026) gave no colour text. Cheek, chin and lip streak rest on the FAO, Yoron guide and Reef Life Survey texts read in our earlier review, plus the two photos in out/fish/g1.png, read by eye. Both photos show a yellow cheek, a paler chin, a dark wedge, a pale tail stock and yellow fins with a dark margin. The tail (dark base, yellow, black rear edge) is clearest in rb_3.
  - Fix: None.

- [ok, new] (c) No species uses pat 25 without 'edge', and no pat 6 or pat 10 species lost anything.
  - Evidence: MEASURED by listing every sea's species (scripts/zz-rv-fish-users.ts, out/zz-rv-fish-users.txt). Pat 25 is used only by sergeant (gbr, miyako, kayama; edge 1), oyabiccha (kayama, maldives, redsea; edge 0) and panamicsergeant (galapagos; edge 0). Model 'trigger' is used only by gomamongara (miyako, kayama, maldives, redsea, carnatic), always with c3. READ: the diff leaves the PAT == 6 branch and the final #else used by pat 10 untouched; hibudai and parrot (pat 10) have no lofted model, so the BONY == 8 change cannot reach them. moongara uses shape 'trigger' but pat 22 and no model, so it is unaffected.
  - Fix: None.

- [minor, new] (c) uEdge defaults to 1, so a future pat 25 species that omits 'edge' would silently get tail streaks.
  - Evidence: READ: src/ocean/models.ts:1618 `uEdge: sp.edge ?? 1`. No species is affected today. The default was already on main; pat 25 newly depends on it. The shader comment says 'uEdge 1: a dark streak' but does not say that 1 is the default.
  - Fix: Optional: add '(the default: write edge: 0 for the others)' to the PAT == 25 comment.

- [ok, new] (d) The shader follows the project rules.
  - Evidence: READ, not compiled by me. There is no return and no texture read in either new block. fwidth(z) is called once, outside any run-time branch, on a varying. The new names (far, at, ye, aw, b1-b5, bars, lobe; moY, moW, below, wx, wH, face, wedge, net) do not clash with the common code after them or with the BONY == 0 near-copy block. All are used, and uEyeP is still used by another branch. The author reports 100 of 100 shader combinations passing (10 seas x 5 tiers x finish on/off). Windows/Direct3D is untested by both of us. smoothstep with reversed edges appears in the new triggerfish lines; GLSL leaves this undefined, but the same file already did it on main.
  - Fix: None.

- [ok, new] (e) The species notes are still true with the new picture.
  - Evidence: READ in locations.ts. sergeant: '銀白色の体に黒い横帯' is true. oyabiccha: '黄色みのある背と黒い横帯5本' is now true; on main only 4 bars were drawn. panamicsergeant: '黄色い背に黒い横帯5本' is true and agrees with STRI. The gomamongara note does not describe markings. The BIG_FISH.md row was corrected to the new head pattern.
  - Fix: Optional: the sergeant note could name its identifying mark, 「黒い横帯5本と、尾びれの上下に走る黒い帯」.

- [ok, new] (f) The bars hold on low tiers and at a distance.
  - Evidence: MEASURED in a 1-D copy of the formula, not a render (scripts/zz-rv-fish-aa.ts, out/zz-rv-fish-aa.txt). Mean bar darkness along the flank is .360 at 200 to 20 pixels per model unit, the same as an ideal pixel average. It is .368 against .350 at 8 pixels and .395 against .331 at 3 pixels, so only a fish a few pixels long is slightly too dark. READ: the plain far copy uses the same PAT == 25 code as the near copy, and the triggerfish has one body at all distances. The tail streak has a fixed soft edge (.018-.028) and no fwidth, so it could shimmer when far away. The author's flicker table shows no increase for the sergeant (2.20/0.54 to 2.19/0.50 at usual distance). For the triggerfish it rises slightly close up (1.30/0.29 to 1.38/0.31).
  - Fix: None needed. If tail shimmer is ever seen, use `1.0 - smoothstep(0.023 - max(0.005, aw), 0.023 + max(0.005, aw), lobe)`.

---

Accept the fish change as it is. We found no blocker, and nothing at Kayama needs changing.

What we confirmed
- The code matches our specification for ロクセンスズメダイ, オヤビッチャ and ゴマモンガラ, number by number.
- The five bars, the tail streaks (ロクセンスズメダイ only), the yellow back (オヤビッチャ) and the ゴマモンガラ head agree with published descriptions:
  - Fishes of Australia, for the sergeants: https://fishesofaustralia.net.au/home/species/308
  - Australian Museum, for the dark eye area of ゴマモンガラ: https://australian.museum/learn/animals/fishes/titan-triggerfish-balistoides-viridescens-bloch-schneider-1801/
  - Our saved copy of the Reef Life Survey page, for its yellow cheek, light chin, moustache, white tail base and black tail margin.
- The exact bar positions are our own readings by eye from photographs. We found no published measurements.
- Every species that uses pattern 25 sets 'edge'. No species using pattern 6 or 10 changed, apart from the ones meant to.
- We found no broken shader rule when reading the code. The pattern 25 text also compiled on its own in a small test shader.
- The species notes are still true.

One small optional improvement, Galapagos only (A. troschelii, 'panamicsergeant')
- The Smithsonian page (https://biogeodb.stri.si.edu/sftep/en/thefishes/species/1622) describes '5 black bars on side and additional, less distinct, bar across caudal peduncle'. The five bars are drawn; the faint sixth mark at the tail base is not. Main did not have it either.
- Keep bar 5 at full strength. Our earlier specification called it 'weaker', but that is not supported by the text or by most of the photographs, so please ignore it.
- To add the mark, put this line straight after the b5 line:
  `if (far) b5 = max(b5, 0.4 * (1.0 - smoothstep(0.018 - aw, 0.018 + aw, abs(z + 0.403))));`
- The strength 0.4 and half-width .018 are judged by eye. We compiled the line and looked at it in a flat test drawing, not on the real fish in the water. This can wait for a later change.

Also optional
- Say in the pattern 25 comment that 'edge' defaults to 1, so other species must write edge: 0.
- Mention the tail streaks in the ロクセンスズメダイ note.

What we did not check
- The full game shaders: the 100-of-100 pass is the author's result.
- Windows/Direct3D.
- A real render of the Galapagos fish with its new bars.
- A picture at low quality or from far away. A calculation shows the average darkness of the bars stays about right until the fish is only a few pixels long. It does not prove that the bars stay separate or that the tail streaks never shimmer. The author's flicker table shows no increase except a slight one for ゴマモンガラ close up (1.30/0.29 to 1.38/0.31).

- Missed by the first reviewer: The reviewer's proposed line would make A. troschelii less accurate: it fades the fifth bar to 60%, although STRI says '5 black bars' and Reef Life Survey counts it among the dark bars. Only the faint tail-base mark should be added. Our own specification's 'weaker' for bar 5 came mainly from one photo and should be withdrawn.

- Missed by the first reviewer: The saved Reef Life Survey text for the triggerfish (out/fish/r_b.html) backs the yellow cheek, light chin, moustache, white tail base and black rear tail margin in words, so these do not rest on photographs alone.

- Missed by the first reviewer: Nobody has seen A. troschelii rendered with the new bars. The author's picture leaves it out, and our older render used the earlier shared bar positions. My flat drawing (/tmp/claude-0/s/787016586119/scratchpad/out/zz-rv-fishsk-flat.png, script /tmp/claude-0/s/787016586119/scratchpad/wf/scripts/zz-rv-fishsk-flat.cjs) shows five separate bars, the eye clear and yellow back to bar 5. It has no lighting, fins or real body mesh.

---

One new defect worth fixing, and otherwise the branch does what it says.

(a) The ordinary one-shot search is unchanged: 426 searches over 413 random pairs on the real island gave 0 differences from main.

(b) Fixed targets are fine; the search ends in one answer. Moving targets are not. For ask/give/tell/show/approach, the long search is thrown away every time the other resident has moved 0.25 m, so the asker can stand 'looking' for as long as the other keeps walking. This was measured: 177.6 s of standing with 387 searches begun when the probe was cut off. Main gives up in the first frame. The task's own time limit bounds it: 300 s for ask/give/tell, 25 s for show, 1800 s otherwise. Save/reload leaves no stale state.

(c) The hitch is much better than main. With all four searching at once, later frames are about 44 ms median and 97 ms worst on the loaded machine. The freeze that remains is the first frame's short searches: 2.5-3.3 s for four, against 6.6 s on main. A shared budget is optional, not required.

(d) The 640 m limit and the order of the tries are sensible, with two small remarks.

All timings were taken with other jobs running (load about 5-6), so read them as upper-side figures.

- [should-fix, new] A long search towards a moving resident is restarted each time the target moves 0.25 m, so the asker can stand 'looking' until the task's own time limit. On main it got its answer (a way or 'no way') in one frame.
  - Evidence: READ: residents.ts:3288 drops the search when the goal is over 0.25 m from S.tx/S.tz. The targets of ask/give/tell (3774-3782), show and approach (3790) are rewritten every frame from the other's position, and r.goal is recomputed past 0.25 m (3241). At 0.6 m/s that is a restart about every 0.4 s, while a long search needs about 1-17 s at 20 fps.
MEASURED (scripts/zz-rv-way-moving2.ts, dt 0.05, Lantern asks Dot, Dot walking to and fro):
- From the real spot (-58.8,-165.6), no rocks added: stood 35.6 s in one stretch, 78 searches begun, then got away.
- Dot walking inside a closed ring of rocks: still 'looking' after 177.6 s, 387 searches begun, moved 0.0 m. The probe was cut off there; the task's limit is 300 s.
- Main in both cases: 'no way' in the first frame.
- At 60 fps from the natural spot the first search finished in 0.4 s, so slow screens suffer most.
Limits: 300 s for ask/give/tell (3778), 25 s for show, 1800 s for approach (3814; that one only starts within 14 m).
  - Fix: While the task is the same (mo.forTask === the task the search was begun for) and the leg (via) is the same, do not drop the search because the target moved. Let it finish towards S.tx/S.tz, then set r.path and lastPlan, or note the no-way, with that target. The existing rule (target over 4 m off and 3 s old: plan again) then takes over. Keep the 0.25 m test only for a different task. I have not tried this fix.

- [ok, also on main] findPath's ordinary one-shot result is unchanged from main.
  - Evidence: MEASURED (scripts/zz-rv-way-same.ts): both path.ts files imported side by side on the built island, using its real walk cost, an edge cost and solids at body radii 0.25-0.75 m. 413 random pairs (45 under 20 m, 179 at 20-160 m, 188 at 160-640 m, 1 over 640 m) gave 426 searches, 20 of them with no way: 0 differences in the returned points. For 7 of the pairs with no way, one of the other grids did find one. READ: with fine=1 and shift=0 the grid, pop order and 160000 limit are the same.
  - Fix: None.

- [minor, new] All four searching at once: no later frame comes near the old freeze, and each gets its answer in 3.5-5.6 s at 60 fps, or 10.5-16.9 s at 20 fps. A shared budget is optional.
  - Evidence: MEASURED (scripts/zz-rv-way-four.ts, one rock-ringed target about 140-215 m off, machine loaded).
- One searcher: later frames p50 17 ms, max 31 ms, answer after 209 frames (3.48 s at 1/60, 10.45 s at 0.05).
- Four at once: p50 44 / 43 ms, p95 82 / 69 ms, max 97 / 91 ms (dt 1/60 / 0.05); 213-214 of 336 frames over 33 ms; the last answer after 337 frames.
- Main puts it all in one frame: 1.5 s for one, 6.6 s for four.
Four unreachable targets in the same frame should be rare, but the budget is per resident (3304), so the cost adds up.
  - Fix: Optional: divide SEARCH_FRAME / SEARCH_S by the number of residents with went === 'looking' in the last frame. The answer then comes up to four times later in that rare case, so do it only after the moving-target restart is fixed.

- [minor, also on main] The first frame of a failed search still holds the screen, because the short searches all run in that frame.
  - Evidence: MEASURED: first frame 626-676 ms for one resident and 2.5-3.3 s for four, against 1.5-1.8 s and 6.6 s on main (loaded machine). The report states this openly for one resident (0.40 s).
  - Fix: Not needed in this branch. Later, once one short search has failed, the remaining short tries could go into the same stepped searchAll list.

- [minor, new] 'looking' can outlive its task, so the status line can say 'looking for a way round' while the resident is walking or swimming.
  - Evidence: READ only, not reproduced. went === 'looking' is cleared at 3307 only when a plan is completed, or overwritten by another result; the reset for a new task (3794) does not touch it, and 3396 clears only 'blocked'. If the task changes mid-search and the next leg takes the straight house/pier branch (3268-3269) or the no-plan branch (3316, for example a swimmer to a target in the water from ground already awash), the label at 4054 stays until it arrives or is held up. Main has the same kind of leftover, but there it was not shown.
  - Fix: At 3794, where forTask changes, add: if (r.went === 'looking') r.went = undefined.

- [ok, new] Other readers and callers are safe while 'looking'.
  - Evidence: READ. move() has only the two callers at 3808-3809.
- blocked is not raised while looking, but tk.t still runs, so the 1800 s limit holds (3813-3815).
- Gathering, storm, rain, worn-out and bedtime all replace the task before move() is reached.
- Voyage, husk, cord and sail work begin only on tk.arrived.
- A talk over 60 s simply starts the search anew.
- The body does not move while looking, so the 0.5 m test and the via/target choice do not flip.
- save() (3907) writes neither mo nor went.
- A search kept across a task change is reused only for the same place, and its cost depends only on the resident, not the task.
- The 60 s clock test (3288) is safe at the largest time speed, x360, down to about 6 frames a second.
  - Fix: None.

- [minor, new] The 640 m limit and the order are sensible, but the reason given covers only the half-size grid; the three shifted grids are dropped past 640 m too.
  - Evidence: READ: at 640 m the cell size reaches its 4 m limit (path.ts, dist/160). By arithmetic, a half-size grid over a diagonal 640 m span is about 200k cells, over the 160000 limit, so the limit is right for that one. Shifted grids are the usual size and would still work (residents.ts:3301). Distances over 640 m were 1 of 413 random pairs, so little is lost. Trying the long way round first keeps main's behaviour, but a resident may take a long detour where a finer grid would find a near gap.
  - Fix: None needed. If touched, put the three shifted grids before the half-size one: by the report's own times they cost about 0.3 s each against 1.05-1.2 s, so an answer would often come sooner.

- [minor, also on main] The 'walker standing in the shallows wades back' try can never run.
  - Evidence: READ: it needs a non-swimmer with G < 0.2 at its feet (wf residents.ts:3301), but planning is entered only when G > 0.2 there, or for a swimmer (wf 3270). Main has the same condition (main residents.ts:3262 and 3283). Such a walker takes the straight, unplanned branch instead, which may be part of the water's-edge standing the report lists as remaining; I did not test that link.
  - Fix: Separate change: let a non-swimmer with G <= 0.2 at its feet and a dry target into the planning branch, then check it with the no-way, nav and water checks.

---

Keep commit 5bbe8c59. On the grid (2,724 same-point cases per variant, one-second steps, decks 0/1/4/8, with and without a plank) it only helps. Compared with the same branch without the line, 108 more cases arrive, none is lost, and none is more than 5 s slower. Trips to the deck go from 792/918 to 852/918, and the 60 five-minute timeouts go to 0. Nobody entered the water, and walking through solids did not get worse.

It has one new side effect. The "landing done" mark lasts for the whole task. If Dot is moved off the landing later, or the target it follows steps off the deck, the way back over the landing is no longer used, and Dot gives up in 13 of 162 forced cases that worked on main. This is rare in ordinary life, because someone has to be displaced or following a moving target. A one-line follow-up, forgetting the mark once more than 2.5 m from the landing, removed all 13 and kept every gain. It is a should-fix, not a blocker.

GRID, dt = 1 s (main 803b807 and the branch without the line give the same table for decks 1/4/8):
deck | main: arrived / gave up / 5-min timeout / >4 leg changes | wf 002f6165: same columns
0 (n 276) | 274 / 2 / 0 / 0 | 276 / 0 / 0 / 0
1 (n 752) | 610 / 86 / 56 / 80 (max 150 changes) | 680 / 72 / 0 / 4 (max 8)
4 (n 800) | 700 / 98 / 2 / 56 (max 146) | 718 / 82 / 0 / 4 (max 8)
8 (n 896) | 786 / 108 / 2 / 44 (max 146) | 806 / 90 / 0 / 6 (max 26)
Anyone in the water: 0 everywhere. Plank and no plank give the same arrivals.
GRID, dt = 0.1 s, plank, decks 1 and 8 (n 824): main 712 arrived, wf 718, none worse; >4 changes 8 -> 0.
PUSHED OFF after passing the landing (n 108): main and no-line 81 arrived, wf 98 (27 better, 10 worse), with the 2.5 m rule 108.
TARGET MOVES from deck to beach mid-walk (n 54): main 48, wf 51 (6 better, 3 worse), with the 2.5 m rule 54.

- [ok, new] The fix does what it says: the to-and-fro at the pier's landing is gone, and no grid case got worse.
  - Evidence: Measured with /tmp/claude-0/s/787016586119/scratchpad/wf/scripts/zz-rv-pier-grid.ts, copied to main's checkout, 2,724 cases per variant. 'Without the line' was emulated in the wf checkout by undoing the new push after each step. Fix against no line: 108 better, 0 worse, 0 slower by more than 5 s, 94 faster by more than 5 s. No case that arrived on main fails on wf. Trips to the deck: 60 timeouts -> 0, more than 4 leg changes 154 -> 0. At 0.1 s steps (824 cases, plank, decks 1 and 8): 6 better, 0 worse. For decks 1/4/8 main and the no-line branch give identical figures, so the gain there comes from this line and not from the new path search.
  - Fix: None. Keep the commit.

- [should-fix, new] The 'landing done' mark is never cleared while the task lives. If Dot is displaced off the landing afterwards, it no longer goes back by the landing. It presses against the pier's side and gives up where main arrived.
  - Evidence: src/robots/residents.ts ~3801-3806: viaDone is only pushed to, and the key is the same for going on and coming off. Measured by putting Dot elsewhere once past the landing: 10 of 108 cases arrive without the line and give up with it, while 27 go the other way. Example: deck 8, target the far end, put 3 m to the side at t = -1.8 -> main arrives in 32 s, wf gives up after 25 s at t = 1.6, side -1.0. Example: deck 4, put 12 m inland -> main 59 s, wf gives up at 108 s at t = 2.0, side -0.9. By reading: tasks resumed after a talk (keep, ~3578; resume, ~3703, within 20 min) are the same object and keep the mark. A talk leaves Dot where it stood, so that alone should rarely trigger it. main can already store the same lasting mark when move() reaches the landing itself; the new line makes it happen on every pass.
  - Fix: Before v0 is used, forget the pier landing's key once the resident is more than 2.5 m from it: const pl = pierLanding(); if (tk.viaDone && Math.hypot(r.pos.x - pl[0], r.pos.z - pl[1]) > 2.5) tk.viaDone = tk.viaDone.filter((k) => k !== pl.join()). Emulated in the probe: pushed 108/108 arrive, moving target 54/54, grid totals the same as the committed fix, 0 worse than without the line. 2.5 m still covers the older Lantern case in the comment there (stopped 1.7 m short).

- [should-fix, new] The same lasting mark affects a target that moves off the deck while the resident is on it (ask, give, tell, show and approach update tk.x/tk.z as they go).
  - Evidence: Measured by moving a survey task's target from the deck's end to the beach part way along: with the target going inland, 3 of 54 cases arrive on main and give up on wf (deck 4 twice, deck 8 once, ending at t = 1.2-1.4, side 0.5-0.6, the deck's edge). 6 deck-1 cases that timed out on main now arrive. The real ask/give tasks were not run; that they move their target is from reading ~3772-3790. Scenario: Dot walks out along the pier to hand something to someone, who walks back inland. Dot heads straight for them over the deck's edge, sticks and gives up.
  - Fix: The same one line as above; with it all 54 arrive.

- [ok, also on main] Going from the deck back to land is not made worse by the fix.
  - Evidence: Measured: trips to the beach or beside the pier (n 1,714, starts on and off the deck, deck 0 included) arrive 1,488 without the line and 1,536 with it, none lost; more than 4 leg changes 26 -> 14; nobody in the water. When someone comes off, the mark is set within 0.6 m of the landing or on its strip, where they already go straight on.
  - Fix: None.

- [ok, also on main] A tk.via left by the hut's door could only be marked done by mistake if the doorway and the pier's strip were within one step of each other, which the layout does not allow.
  - Evidence: Read, not run. tk.via is rewritten every step, so a door key survives only one step. The new line needs v0 null and onPierWay on the next step. The pier's root is about 65 m from the fire pit (pierAt.d = 67 printed by the probe, root at d - 2), and the pit is at the hut (residents.ts:435). The house's own site was not measured. After leaving the door, viaDoor ?? viaPier sets the landing's own key long before the strip is reached.
  - Fix: None needed.

- [minor, also on main] A target just beside the pier on its negative side (t = -0.5, 1.1 m off the line) is often not reached, and neither is the deck from a start on that side. Trunks and a rock stand at the pier's root.
  - Evidence: Measured on wf: 178 of the 1,714 beach-or-beside trips give up, all with the beside-the-pier target, almost all 'blocked' near t = -1.5, side -0.2. A further 66 of 918 deck trips give up from starts at side -0.7 to -2. main has 228 and 66 give-ups (plus 60 timeouts to the deck). Solids by the root: trunks of r 0.55 at (t, side) = (-0.65, -0.26) and (-1.34, -1.01), and a rock of r 0.49 at (-0.64, 0.09). onPierWay makes the walk straight, so it goes at the trunk instead of round it. No real task was seen to use this spot; it is a probe target.
  - Fix: Not for this branch. Later, clear trunks from the pier's root when the pier is planned, or go straight only where solids.along finds the line clear.

- [ok, also on main] No evidence of anyone walking through solids because of the fix.
  - Evidence: Measured with a 0.15 m body: steps overlapping a solid fall from 6,728 to 498 over the 1 s grid, because the to-and-fro beside the rock is gone. A traced deck-4 crossing overlaps only the low rock at the root, by 0.02-0.07 m, as Dot edges round it. main shows the same kind of overlap.
  - Fix: None.

---

The path work in this branch does what it says and can go in. One small new defect is worth fixing. An older fault, the same on main, matters more in daily life and should be fixed along with it.

(a) The ordinary search is unchanged. The first reviewer compared 426 searches between the two versions and found 0 differences. Reading the code agrees.

(b) Waiting while "looking" is safe when the target stands still. Every search ends in one answer, the task's own time limit still runs, and nothing is saved that could go stale. That part was read in the code, not simulated.

New defect, small and rare: when a resident is going to another one who is walking, the long search is dropped each time the other has moved 0.25 m.
- With Dot walking inside a ring of added rocks, Lantern started 108 searches in 49 s, still had no answer, and caused hitches of up to 165 ms. Main answers "no way" in the first frame.
- From the one real spot tried, it went wrong only at 20 frames a second (35.6 s standing), not at 30 or 60.
- Long searches are uncommon: none in 1338 random starts near the camp, and 4 in one 120-hour habit run made by someone else.
- Fix: let the search finish towards the place it was begun for, as long as the task and the leg are the same. Tried from a probe, the answer came after 1.2 to 8.9 s.

Older fault, the same on main: a resident going to another can stop at the end of its old way and stand there.
- The way is planned again only if the target is more than 4 m from where the way leads.
- With no rocks added, Lantern set out to ask Dot, and Dot walked 2, 3, 3.8 or 7 m and stopped. Lantern stood 2.5 to 4.1 m away until the 300 s limit and gave up. From a second starting point it always arrived.
- Fix: at the last point of a way, if the target is now more than 0.25 m from where that way was planned to, plan again. Tried from a probe, all four failing cases then arrived.
- Do this together with the first fix, because finishing a search for an old position leads into the same fault.

Both fixes were only imitated from probes. The real change still has to be written, and then nav, no-way, way-gap and circle run again.

(c) Cost is acceptable. With all four searching at once on a busy machine, later frames were about 44 ms in the middle and 97 ms at worst. Answers came in 3.5 to 5.6 s at 60 frames a second and 10.5 to 16.9 s at 20. A shared budget is not needed. The first frame still holds for about 0.6 s for one resident and 2.5 to 3.3 s for four, against 1.5 to 1.8 s and 6.6 s on main.

(d) The 640 m limit and the order of the tries are sensible. Dot and Lantern each really walked out through the real gap found by the new search, after looking for 1.2 s.

Two minor notes, both from reading only. The words "looking for a way round" can stay on after the task has changed; clearing them where a new task begins (residents.ts:3794) is enough. The try meant for a walker standing in the shallows can never run, on main as well; leave that for a separate change.

Not checked: storms, a rising tide, a low battery or a reload in the middle of a search; a real browser or Windows; and how often the older fault happens in ordinary life.

- Missed by the first reviewer: IMPORTANT, OLD (the same on main 803b807), reached with ordinary walking and no added rocks: a resident going to another one can stop at the end of its old way and stand there until the time limit. The way is planned again only when the target is more than 4 m from where the way leads (residents.ts:3279), and near the end it still aims at the last point of the old way (3315), so a target that moved 1-4 m and then stopped is never reached.

MEASURED (scripts/zz-rv-way-ver-stop.ts in both checkouts, dt 0.05): Lantern at (80.2,-78.2) asks Dot at (72,-120), and Dot walks a little and then stands still. When Dot walked 2, 3, 3.8 or 7 m, Lantern walked about 51 m, stood 2.5, 3.4, 4.1 or 3.2 m away, and gave up at 300 s, which is reported as '会えなかった'. When Dot walked 0, 1 or 5 m it arrived in 52-54 s. From a second start at (52,-125) all 7 cases arrived. The two checkouts printed identical lines. How often it happens in real life was not counted.

Smallest fix: when one point of the way is left, it is within 0.9 m, and the way's target is more than 0.25 m from the present one, drop r.path and lastPlan so the way is planned again. Emulated from a probe, all four failing cases then arrived in 54-63 s. The code change itself is not written, and nav, no-way and circle were not run with it.

- Missed by the first reviewer: Each restart of a moving-target search also reruns all the short searches, so it is a repeated hitch (worst 165 ms in my case, about twice a second) as well as standing. Finishing the search instead of dropping it removes both.
