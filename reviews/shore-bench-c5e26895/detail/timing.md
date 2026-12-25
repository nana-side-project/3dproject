DECISION (timing)
The owner's start stands. The bench can be built during the first raft without harming chapter 1, on three conditions:
- Dot never searches or waits for wood for the bench.
- The bench is offered only after the raft's place is fixed, that is, after the first piece is lashed.
- Dot says 「流れ着いた木」 only of wood that really washed up.

Main's 2 h is acceptable as a worst case, but too loose as an average. Judge it on the time the raft becomes whole, not on the landing alone.
All times are hours of the residents' clock. The island calendar runs about 13 times faster, so main should write which one "2 島時間" means.

1. IS THE REASON TRUE? About half.
- True: driftwood does wash up. For wood washed up anywhere on the shore, a bench near the raft saves 63-96 m of walking on average, depending on where the raft is.
- Smaller in practice: for the driftwood Dot really used in the first raft, the saving was about 33 m (median, 17 pieces). For felled logs it was about 5 m.
- By habit, 35 of 72 first-raft pieces (12 islands) were driftwood. The rest were logs Dot had felled near the house. With the random mind it was 23 of 24.
- Only 15-35% of driftwood lands within 40 m of the raft.
- Dot may say, with real driftwood in hand and the way shorter: 「浜に流れ着いた木だから、筏のそばで削る」.
- Dot may not say: 「筏の木はみんな浜に着く」 or 「早くできる」.
- Today the world cannot tell the two apart: a felled log is also called 「流木」 (residents.ts:1859, 1939, 2802, 2881, 3081). Main must keep an origin mark on each log and save it. In old saves the origin is unknown, so call it only 「木」.

2. START (question 2)
Accept: hut done, island seen, 3 or more pieces short beyond spare. After the first leg stands, 1 or more short is enough. Add two things:
- The raft's place is already fixed. It has none until Dot sets out to lash the first piece, and choosing it draws Math.random (803-809, 1357). Asking for it earlier moved the raft to another beach. So the order is first piece, then bench. In our trials this cost no more than bench first.
- If spare is enough, do not start; use the spare. Spare was 0 at the start in all 12 habit islands.

Tell the owner: with the random mind, the raft was whole and the first crossing over BEFORE the hut was done in 4 of 4 islands. There the bench cannot start until a storm breaks the raft. The real AI mind was not tested.

3. HOW MUCH DELAY (same seed with and without the bench, trial copy)
| rule | runs | raft 6/6: median (range) | first landing: median (range) |
|---|---|---|---|
| never wait, after the first piece, 5 saved islands x 4 | 20 pairs | +0.10 h (-0.19 to +2.17) | 0.00 h (-0.35 to +1.67) |
| same rule, 7 new islands from the start | 7 pairs | +0.13 h (-0.27 to +0.42) | 0.00 h (-0.08 to +0.18) |
| never wait, bench may come first | 20 pairs | +0.23 h (-1.74 to +1.88) | +0.03 h (-0.38 to +0.75) |
| wait until 3 pieces are in the bench | 20 pairs | 5 pairs finished the raft 23-57 h late | 3 landed about 53 h late, 2 had not landed when the run ended |

Waiting is the real danger, not the 3 logs. New driftwood comes only while fewer than 8 pieces of wood of any kind lie on the island (1468), and felled logs count. In 6 of 12 islands 15-19 felled logs already lay there at the start, so no driftwood would come however long Dot waited.
Courses part after the first difference, so a single pair proves nothing.

4. WHY THE LANDING ALONE MISLEADS
- Dot leaves only between 9:30 and about 17:10, in clear weather. In 8 of 12 islands the raft was whole between 6:00 and 8:10 and then waited. A raft 1 to 3 h late hardly shows there.
- The opposite also happens. If the raft is whole after 15:00, a 30-minute delay pushes departure to another day in about 1 case in 5, and a 1-hour delay in about 1 in 3.

5. ACCEPTANCE RULE FOR MAIN
- Runs: 12 different seeds, each with and without the bench, 120 h, started at different hours (for example 08, 14 and 20, four each).
- Main measure: time from "hut done and island seen" to raft 6/6. Median of the paired differences at most +0.5 h; no pair above +2.5 h.
- First landing: median at most +0.5 h. If one pair is above +2 h, look at its raft time. Pass it only if the raft itself was within the limit and the day simply ran out.
- Hard fail: any run with the bench that does not finish raft and landing within 120 h when its partner did.
- Three seeds are not enough. On raft time they would show a steady 2 h delay (pairs spread by about 0.6 h), but not a rare stall. If 1 island in 5 stalls, 3 seeds miss it 51% of the time and 12 miss it 7%.
- Also run the random mind, to check that nothing sticks.
The limits are our judgement, set just above what the never-wait trials showed.

6. GUARDS TO BUILD IN
- Use only wood Dot already knows of, and only when the way by the shore bench is 15 m or more shorter. Otherwise carry on with the raft at once.
- A felled log may be used for the bench under the same 15 m rule, but call it 「切った木」, not 「流木」.
- Decide on the bench when the log is CHOSEN, not after it is picked up. The habit fixes its whole plan at that moment (2178-2179).
- When the raft reaches 6/6, stop at 1/3 or 2/3 and resume at the next rebuild. An unfinished bench must never hold back the crossing.

7. TELL THE OWNER
With the safe rule, the bench is often unfinished at the first crossing. It was whole in 11 of 20 repeated runs and 2 of 7 new islands, and shaped a first-raft piece in 7 of 20 and 2 of 7. In some islands not even one leg stood. After the first storm, 10 of 13 repair pieces were felled logs near the house. So viewers will see it being built more often than used.

8. OUR EARLIER ANSWER
- Withdraw: the start after two storms, and the conditions "raft 6/6" and "pier done".
- Correct: "less carrying cannot be the reason". It can, for one piece of real driftwood when the way is shorter. It is not a saving overall.
- Still holds: total walking saved is small; repair wood is mostly felled logs; hut and house pieces stay at the house bench; no Math.random when choosing the bench's place.

QUESTIONS 1, 6, 9
- (1) Yes, in the narrower wording above.
- (6) Not studied here.
- (9) Yes: no saved item until the first leg stands. Before that, do not choose or save a place for the raft either.

NOT ESTABLISHED
- The real AI mind, and before/after pairs with the random mind.
- Main's own code. Ours was a small trial without a solid bench, saving or words, and its place search left out some of the document's conditions.
- All runs used one weather year, and the test keeps batteries at 30% or more.

