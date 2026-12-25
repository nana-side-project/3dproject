ANSWER
STATUS: a cause that fits is found and reproduced by placing Dot by hand. It is not proven to be main's own case. Main's note (PR #222, 2026-12-25 00:51 UTC) gives only "about 11 minutes, while examining the new body motion, no reproduction steps".

CAUSE: two bugs in main 803b807.
1. False "no way" (src/robots/path.ts, findPath). It uses squares of 1-4 m, tests only their centres and never cuts a corner. In a narrow gap near the start or the goal, a real way can fall between the squares. Every failing pair I re-tested has a way when the grid is shifted half a square or the squares are halved.
2. The wait never ends (residents.ts:3219-3223). noteNoWay rewrites w.t on every refusal. During a gathering 'fire' is given again every step (3668) and refused every second, so the 10 minutes keep restarting. One miss lasts until 21:00 (126 min) or 9:30 (39 min).

REPRODUCE (in the checkout, under a minute; the script is a probe, not in the repo):
AT=-58.8,-165.6 HR=18.89975 MIN=130 npx tsx --import ./scripts/node-assets.mjs scripts/zz-circle-repro.ts
-> 126.3 min standing. HR=8.8497 MIN=60 -> 39.0 min. Other starts: 87.32,-117.61 (林の幹の間) and 2.62,-105.55 (波打ち際).

HOW RARE:
- Natural runs: 0 of 364 trips to the fire, about 91 of them Dot's.
- Places Dot really visited: 0 of 6,036; 0 of 18,108 when moved up to 0.6 m; 0 of 6,036 on a half-built 48 h island.
- The hut, house, wall and pier are not the cause.
- The search bug itself is not rare in other work: in one 240 h run Dot was refused 14 times in about 3 days on the way to one beach (-91.51,-207.26) that can be reached. That is a better reason for the fix than the circle.

THE 11 MINUTES: not explained. NO_WAY_MS (10 min) does not fit, because the wait never runs out during a gathering. Ask main for Dot's x,z, the world clock, whether Dot was placed or the time jumped, and r.mo.noWay, r.went, r.goal and r.task at that moment.

FIX (one PR; it changes how residents walk, not the look):
A. findPath gets two optional arguments, shift=[0,0] and fine=1: C *= fine; x0 and z0 minus shift*C; W and H enlarged by the shift. In move(), only when the whole existing chain returns null, try again with costFor(BODY[r.id], r.sp.swims ? swimCost : edgeCost), using half-size squares and the shifts (0.5,0), (0,0.5), (0.5,0.5). Keep both kinds; each finds ways the other misses.
   Order: the prototype tries the shifts first. I suggest half-size first. In the five natural far-goal cases timed it succeeded in about 130-270 ms, while failed shifts cost about 150 ms each. When the start is boxed in, every try costs almost nothing. This order is inferred from timings, not run.
B. In noteNoWay: if (!failed || clockMs - w.t > NO_WAY_MS) w.t = clockMs; if (failed) w.n++;
   Side effect: a place set aside for an hour is now counted from the search, not from the last refusal.
A is the cure; B alone still leaves Dot standing 126 min. B limits the damage of any miss that remains.

TESTED with A+B only, in the scratch copy: 7 Dot starts, the morning case and four starts with something in hand all walk at once; Lantern (ランタン) and Kame (カメマル) starts at most 1.0 min; no-way-check, nav-check and water-check pass.

BEFORE MERGE: write it without the environment switches; add the three starts to no-way-check as "sits at the fire within 10 minutes"; measure the longest frame for a far place that truly cannot be reached (extra tries may add 0.5 s or more, at most once per 10 minutes per place); run typecheck, check:fast, wood-stall-check and the resident fingerprint. Residents will now reach places they used to give up on, so a run's later course will change.

SEPARATE BUG: カメマル swings beside driftwood at about (113.3,-76.7) for 8-9 min on the way to the fire, until its 30-minute task limit ends. It has a way, so it is not this bug. Give it its own PR.

日本語の要点：ドットが輪の時間に「道がない」まま立ち続ける状態は、失敗する場所に置けば再現できます（夜は約126分、朝は39分）。原因は二つです。(1) 道探しのマス目が狭いすき間を見落とす。(2) 断るたびに10分の待ち時間が最初に戻り、集まりが終わるまで解けない。直し方は、見つからない時だけ細かいマス目とずらしたマス目で探し直すことと、断っただけでは待ち時間を延ばさないことです。自然な試走では364回中0回で、本体が見た「約11分」が同じ原因かは確かめられていません。本体には、その時のドットの位置、島の時刻、ドットを置いたり時刻を飛ばしたりしたかを聞く必要があります。

MISSED
[
 "Main's own words were available: 3dproject PR #222 comment of 2026-12-25 00:51 UTC says it was seen while examining the new body motion for the unmerged ?look=2 work. The answer said it found no record, having looked only in docs/. It points to a test set-up as a possible source.",
 "Repeated natural false failures: 14 refusals for Dot in the rand5 run to (-91.51,-207.26), where a way of 190-204 m exists. This is the strongest natural evidence for fix A.",
 "Failures come in two kinds: start boxed in (0-1 ms, costs nothing to retry) and goal end not reachable on the grid (150-215 ms for each search). The order of the retries matters for the second kind.",
 "Frame cost of fix A on long walks: roughly 0.7 s extra in one frame in the prototype's order for one natural pair. Only a 30 m case had been measured.",
 "Fix B also changes set-aside: the hour is counted from the search or the first note, no longer from the last refusal.",
 "A+B change the residents' later course outside gatherings, so the fingerprint and wood-stall checks and a science review are needed. The answer called it only 'no change of look'.",
 "Kame's standstill ends exactly at the 30-minute task limit (19:24:00), which explains its length.",
 "Still open: half-size squares keep the 160,000 limit, and by my arithmetic the grid of a long walk (dist over about 160 m) can hold about 290,000 squares or more, so on very long walks the half-size try may stop early. The shifted tries do not have this problem to the same degree."
]

NOTEST
[
 "Main's actual case: its clock time, Dot's position and the island state were not available, so I cannot confirm it was this bug or say why it was 11 minutes.",
 "I did not see Dot freeze this way naturally during a gathering (0 in about 91 Dot trips); the reproductions put Dot on a failing spot by hand.",
 "How a resident comes to be on one of these spots just as a gathering starts, and how often. One-minute sampling can miss short stops in tight places.",
 "Probe coverage: the position probes used the fully built island. The unfinished stages (hut only, house frame, pier part built) were covered only by the natural runs, in which no wall stone was ever laid. I did not test felled trees, saplings, field stages or a held plank separately.",
 "Residents already asleep, in a typhoon, or out on a crossing at gathering time were not tested.",
 "The fixes were tried only in a scratch copy with environment switches. Not run: typecheck of a clean version, check:fast, check:slow, browser checks. The one natural run on the fixed copy (seed 4, 100 h, 36 trips, no standstill, all three trial changes on) is too short to prove a rate.",
 "The time cost of the extra searches over a long run was not measured, only the walled-off case in no-way-check.",
 "Whether half-size squares stay inside the 160,000-square budget on the longest walks: my grid comparison used a raised limit of 3,000,000. The scratch-copy fix kept 160,000 and worked for the starts tried.",
 "The right fix for カメマル's to-and-fro beside driftwood: my trial change works on it but breaks no-way-check part 5."
]

VERDICTS
{"claim": "1. Reproduced: Dot put at (-58.8,-165.6) gets 'no way' at once and stands 126.3 min in the evening, 39.0 min in the morning; same at other starts", "verdict": "holds", "why": "Re-run with zz-circle-repro.ts: 126.3 min (HR=18.89975), 39.0 min (HR=8.8497), (87.32,-117.61) 127.0, (2.62,-105.55) 126.0, (-60.9,-167.7) 126.2. (-52.5,-160) not re-run on main as it is, but the grid script confirms it is inside a rock. 1.1 m away, at (-57.7,-165.6), Dot arrives in 5.5 min. Dot is placed by hand in all of these; none is a natural occurrence."}
{"claim": "2. The 10-minute refusal renews itself every second, so it never expires during a gathering", "verdict": "holds", "why": "Code: residents.ts:3222 sets w.t on every call; 3273 refuses and sets blocked=99; the give-up at 3794 calls noteNoWay(..., true); 3668 gives 'fire' again on the next step. Measured: the note ends at n 7560, t 20:59:59. This holds while 'fire' is re-given at intervals shorter than 10 minutes. Outside gatherings, setAside usually brings other work."}
{"claim": "3. The stale note alone freezes Dot where the way is clear", "verdict": "holds", "why": "zz-circle-poison.ts at (90,-140): 126.0 min on main; 10.0 min and then it walks in the fixed copy. The note was planted by hand. For this to happen naturally, Dot must first fail and then be moved, and it stands still while failing, so it is a real weakness but not shown to happen."}
{"claim": "4. The failed searches are false; a way exists and depends on where the grid falls", "verdict": "holds", "why": "Re-ran zz-circle-grid.ts on the 8 seat starts and 4 of the natural pairs: each gets a way from a shift or half-size squares. 0.25 m squares also find one, except from (-52.5,-160), which is inside a rock. The two methods do miss different cases, as claimed."}
{"claim": "5. findPath's limits; at most of the failing starts the start was boxed in", "verdict": "holds", "why": "path.ts matches: C, margin, 160,000, no cutting a corner. The 8 failing seat starts fail in 0-1 ms. But this covers only the seat starts. In the natural failures toward (-91.51,-207.26) and (-59.34,-167.04) it is the goal end that cannot be reached: each search runs 150-215 ms, and the wide one about 490-580 ms, before giving up."}
{"claim": "6. Rare: 0/3,721, 1/11,218, 1/3,316 and 8/318", "verdict": "holds", "why": "The output files show 1/11,218 and 1/3,316. My own grid round the beach gave 3/192 (1.6%), against their 2.5%; same order. I did not re-run the 15 m grid."}
{"claim": "7. From places really visited: Dot 0/6,036, Lantern 2/2,086, Rakko 0/2,114, Kame 2/1,904", "verdict": "holds", "why": "The output files agree. I widened the Dot test: 18,108 starts jittered by up to 0.6 m round every visited place, all built, 0 failures; the same 6,036 places on a saved 48 h island (18 hut pieces, no house, no pier), 0 failures. The Lantern and Kame example starts do stand the full 60 min tested."}
{"claim": "8. Five natural runs: 364 trips, no 'no way' in a gathering, one standstill over 5 min", "verdict": "holds", "why": "END lines add up to 68x3 + 80x2 = 364; Dot 17x3 + 20x2 = 91; no NOWAY line carries MEET; one STALL line (Kame, 8.8 min). Logs read, not re-run."}
{"claim": "9. The same false failure happens to Dot naturally outside gatherings (one case, 21:05)", "verdict": "overstated", "why": "The case is real, but 'the' case understates how common the search bug is and overstates the link to the circle. From the logged position (-58.5,-166.686), Dot walks to the seat normally: the grid falls differently for another destination. The stronger evidence was missed: in the rand5 run Dot failed 14 times over about 3 days from near home to one beach (-91.51,-207.26), n reaching 16, though ways of 190-204 m exist."}
{"claim": "10. A+B cure all reproduced starts, keep no-way-check green, at little cost when there is no way", "verdict": "overstated", "why": "The cure holds, and I closed the FIX_P gap: with only A+B on, all 7 Dot starts, the morning case and four starts with drift, plank or wood in hand had 0.0 min standing; Lantern 0.0 and 1.0, Kame 0.1. no-way-check 'all ok', nav-check PASS, water-check PASS. 'Little cost' was measured only on a place 30 m away. On a long walk each failed extra search takes about 150 ms, so in the proposed order (three shifts, then half squares) the pair (80.2,-78.2) to (-59.34,-167.04) adds about 0.7 s in one frame on top of the roughly 1 s spent now."}
{"claim": "11. The timestamp fix alone does not free a Dot that has not moved", "verdict": "holds", "why": "FIX_T=1 without FIX_G: 126.3 and 127.0 min at two starts."}
{"claim": "12. Kame's natural 8.8 min standstill is a different bug", "verdict": "holds", "why": "Re-run from the saved state gives 8.0 min near (113.3,-76.7). Status says 焚き火へ向かっている, it has a path and no noWay note. It ends at 19:24:00, exactly when the task's 30-minute limit runs out. So a standstill of roughly this length can come from this cause, but it is not 'no way', so it does not match main's report."}
{"claim": "13. The tide is not a cause today", "verdict": "holds", "why": "seaLevel() returns 0. The four sea-level output files each show 2/65."}
{"claim": "14. What Dot carries did not change the result at the failing beach", "verdict": "holds", "why": "Re-measured on another grid: 3/192 for empty hands, drift and wood alike. A held plank was not compared on main."}
{"claim": "15. Main's 11 minutes was probably the last part of a gathering, or the part they watched", "verdict": "unverified", "why": "An inference with nothing behind it. Main's message (3dproject PR #222, 2026-12-25 00:51 UTC) says only that it was seen while 'examining the new body motion' (新しい体の動きを調べていて), about 11 minutes, no steps to reproduce. That suggests a motion test in the unmerged ?look=2 work, where Dot may have been placed or the time jumped, or the watching simply lasted 11 minutes. main 803b807 has no 11-minute limit for 'no way' to the seat."}