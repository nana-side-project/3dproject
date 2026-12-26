# shore

Key "shore", branch 60586d6a: no blocker, and I found no new fault in behaviour. My answers to main's questions: 1 yes (two logs), 2 yes (the 14:00 rule), 4 yes (begin although pieces are put by; now measured), 5 yes (raft place settled early), 6 yes (first piece lashed as it is).

Question 4, measured on five prepared islands, the bench offered against the same island with it set aside. Raft 6/6 came later by:
- raft 0/6 with 7 pieces put by: +0.10 to +0.62 h, middle +0.29
- raft 0/6 with 10 put by: +0.28 to +0.62 h (4 islands)
- raft 3/6 with 7 put by: 0 to +0.43 h, middle +0.20
- raft 0/6 with 0 or 3 put by: -0.26 to +0.33 h (2 islands each)

All are inside the line of 1 h middle and 2 h at most. Pieces from the store really are fitted at the beach bench: 1 to 5 of the 6.

Dot does not carry the top to and fro. In the dry, two shower patterns, a third at dt 1 s and 0.05 s, and two late-afternoon starts, there was at most one extra trip home. It never said "typhoon" in the rain.

In the merged checkout, both shore-bench-check and way-gap-check pass.

Small things to pass on:
- settling the raft's place is one long frame, once per island
- the legs are drawn standing on the sand, not dug in
- one sentence in the design about the 14:00 rule is not quite true
- the diary at the hut's bench still says driftwood for felled logs (as on main)

## Findings
- **ok** (new): Question 4 (begin although pieces are put by): accept. The delay is inside the agreed line, and pieces from the store are really fitted at the beach bench.
  - MEASURED with scripts/zz-r2-shore-spare.ts. Set-up: five saved islands (shore-timing-snap-none-1..5, 06:35 on the day the hut and the island map are both done), edited so a crossing is already made and the raft has a place; rope 0, dry weather, habit alone, dt 1 s. 'Off' = the same island and random seed with the bench's standing place marked as having no way. Raft 6/6 in hours, on / off. Raft 0/6 spare 7: 0.76/0.47, 0.88/0.78, 1.44/0.96, 2.07/1.45, 0.98/0.74 = +0.10 to +0.62, middle +0.29. Raft 0/6 spare 10: 0.75/0.47, 1.13/0.59, 1.41/1.06, 2.08/1.46 = +0.28 to +0.62 (4 islands). Raft 3/6 spare 7: 0.45/0.25, 0.56/0.36, 0.94/0.74, 1.48/1.05, 0.24/0.24 = 0 to +0.43, middle +0.20. Raft 0/6 spare 3 (2 islands): 0.82/0.64, 0.95/1.21. Raft 0/6 spare 0 (2 islands): 0.94/0.61, 1.28/1.44. Store pieces fitted, of 6 taken with spare 7: 4, 4, 5, 5, 1. On island 5 with 3/6 no bench was made and the raft was finished from the store (0.24 h both). No errors. READ: with no log known, habit goes straight on to 'take', so the raft does not wait for logs when pieces are at hand.
  - Fix: None. Tell main it is measured and can stay. The gain is that islands with a full store get a bench at all.
- **ok** (new): Question 1 (two logs): physically honest for holding a piece and shaving it lightly.
  - READ and reckoned by hand. One log 0.8 m x 8 cm sawn across and each half split gives four half-round legs 0.4 m long; one split gives two halves, about 0.18 x 0.8 m side by side. The wood balances exactly. The height of about 0.44 m fits. 4 m of rope is about 1 m a joint, two turns or so round a leg and the top: thin, but enough to keep a light top from sliding. There is no brace between the legs, so it would rock sideways under a hard push. The game says nothing about strength.
  - Fix: Accept two logs. Do not say sturdy, bears weight, does not wobble, faster than the hut's bench, safe from waves, or that it is for heavy cutting. 'Trim and fit' is the right size of claim.
- **minor** (new): The legs are drawn standing on the sand, not in it, and at step 1/2 four loose half-logs stand with nothing to hold them.
  - READ: in drawShoreBench the leg is 0.4 m long with its middle at y 0.19, so its lower end is about 1 cm under the ground. The diary at that step says 「作業台の脚を立てた（1/2）」.
  - Fix: Lower the legs (and the top) by some 5 cm so they are seen to be dug in. No new words are needed. Not a condition for merging.
- **minor** (new): Question 2 (not begun after 14:00 before the first crossing): the rule does what it says, and the game says nothing untrue.
  - READ: the test in shoreWanted is `!b && no island reached && localHour >= 14`, so once the first part stands the bench goes on after 14:00. A build step already set off on at 13:59 also finishes. After 14:00 the option is absent and nothing is said; a log in hand is shaped into a piece as ever, and rope already twisted stays in store. MEASURED by the branch's own check: wanted at 13:59:58, not at 14:00:01, wanted at 14:00:01 once an island is reached. The design's sentence is not quite right: if the raft is still short next morning, the bench is offered then, not only at the next mending.
  - Fix: Accept. In docs/proposals/shore-workplace.md, 「作業台は次の組み直しで作る」 should be 「次の朝も筏が足りなければその時、そうでなければ次の組み直しで作る」.
- **ok** (new): Question 5 (the raft's place settled early): sound. It makes one search on the island's chance, puts Math.random back, never moves an old raft, and does not lay the raft farther from home.
  - READ: Math.random is replaced only from the second try on and restored in `finally`; the seed is the island's clock in whole seconds, so 'decided from the island's clock' is honest; raftPlaced returns at once when raft.x is a number, so a saved place stays. MEASURED: shore-bench-check passes (no draws beyond the one search, same place twice). In 30 settlings of mine the distance from home was 52 to 109 m, middle 62. One search alone found a shore only 15 times in 30, at 53 to 126 m, middle 89. Room for the bench 30 of 30.
  - Fix: None. The order of draws changes on new islands only.
- **minor** (new): Settling the raft's place is one long frame, once in an island's life.
  - MEASURED on the busy machine (load about 6), 30 settlings, run twice: 19 ms at least, middle 85 and 103 ms, longest 319 and 488 ms. One search as on main, in the second run: middle 3 ms, longest 52 ms. It happens in one frame when the hut is up and an island has been seen. A real viewer's machine was not measured.
  - Fix: Can be left. If main wants it smooth: try one candidate a frame, keeping the first and the first open one between frames, and offer no bench until settled.
- **ok** (new): Question 6 (the first piece lashed as it is): right in every state I could see.
  - READ: fitWanted needs raft.parts > 0, and the option label, the first step ('offer' or 'lash') and the status all follow from it. With an empty raft the label is 「部材を筏に組む（1/6）」, the status 「部材を筏へ運んでいる」, the diary 「部材を筏に組んだ（1/6）」, and the map mark counts only pieces really trimmed. The mark's number is a running total over all mendings. MEASURED: check 4 gives first = lash, fitted 0; in my runs with the bench made before the second piece, exactly 5 were fitted.
  - Fix: None.
- **ok** (new): Dot does not carry the top to and fro in showers or towards dusk.
  - MEASURED with scripts/zz-r2-shore-top.ts and top2 (raft 3/6, top at home, habit alone). Dry: 1 trip. Rain 10 min an hour: 1 trip. 5 min in 20: one turn back home, then out again, in hand 5.6 min in all. 3 min in 10: the same, 3.4 min at dt 1 s and 5.3 min at dt 0.05. Started at 16:10 and 16:45: 1 trip, raft whole 25 min later. In rain it said 「天板を家へ運んでいる」 and never named a typhoon. READ: each shower that catches it on the way out costs at most one trip; once turned for home it goes all the way. The light goes only once a day, so dusk can cost at most one. A turn back caused by dusk itself was not seen in a run.
  - Fix: None.
- **minor**: A step can be broken off every two seconds by 「気になるものが見えた」 and begun again, filling the diary. It can hit the new top step, but it is main's fault, not the branch's.
  - MEASURED: in one of my runs 「天板を…戻す：途中でやめた（気になるものが見えた）」 came 26 times from 09:36:15, about 2 s apart (dt 1 s, prepared island). Saved earlier circle runs, which had no beach bench, show the same: Rakko 63 times running (circle-none7-48h), Dot 10 times running while going for driftwood (circle-fix4-24h). READ: the a.struck line at residents.ts:4473 clears the task while the agent's reason still holds 'はじめて', so it fires again at the next look.
  - Fix: Separate work, not in this branch: let 'struck' break off a step only once for one thing seen.
- **minor**: Driftwood is no longer said for felled logs in the new bench's own words, but the diary at the hut's bench still says it for raft pieces.
  - READ and MEASURED: the option label stays 「作業台で流木を部材に削る」 unless the beach bench is the one used, and that label goes into the diary; my runs show it. The status on the way is 「流木を作業台へ運んでいる」, while at the bench it now says 「木を部材に削っている」, so the words change within one job. All of these old words are also on main.
  - Fix: Optional: 「作業台で木を部材に削る」 and 「木を作業台へ運んでいる」 (with the English line in live/en.ts).
- **ok** (new): The save with the top in Dot's hands is sound.
  - READ: the hands are saved empty and the bench gets held: 1; on loading, the top is taken up again, or put at home if the hands are full by then; a broken bench record is dropped. MEASURED: check 6 passes for held, older-format, spoilt and half-made records, in the branch and in the merged checkout. Opening such a save in the main checkout was not done by me.
  - Fix: None.
- **ok**: Both branches together hold up on their two own checks.
  - MEASURED in the mg checkout (5da1e2cf): shore-bench-check, no failing line, 55 s; way-gap-check 'all ok', 54 s. READ: the merge changes only the walking code; the bench uses the same setAside as before, so a place is set aside only when it was really looked for.
  - Fix: After both are merged, main should still run wood-stall and raft-habit once on the result.

## Second check
- holds: Question 4: beginning although pieces are put by is inside the agreed line, and pieces from the store are really fitted — Checked against the saved output and rerun. With a new random seed, raft 0/6 and 7 put by on island 2: 0.82 h with the bench, 0.58 h without (+0.24), 2 store pieces fitted. The two 'spare 0' islands had no saved output, so I ran them again and got the same figures: 0.94/0.61 and 1.28/1.44. I also ran the case left out, raft 3/6 with nothing put by, on three islands: +0.22, +0.01 and +0.14 h. One correction: 'spare 10' has five islands, not four. On the fifth no bench was made and the delay was 0, so the range is 0 to +0.62 h, middle +0.35. These are dry, prepared islands begun at 06:35 with no rope.
- holds: Question 1: two logs are physically honest for holding a piece and shaving it lightly — The code matches: one log sawn across and each half split gives four legs, one split log gives the top, and 4 m of rope is used. The wood balances. Strength was judged by hand, not measured. The words must not claim strength.
- holds: The legs stand on the sand, not in it, and stand loose at step 1/2 — Read: leg middle at 0.19 m, length 0.4 m, so the end is about 1 cm under the ground at the centre. It is slightly worse than reported: the bench is not tilted with the ground, and the place may slope up to 0.12. At 0.29 m from the centre, that can leave the lower legs some 2 to 3 cm in the air. Not looked at on screen.
- holds: Question 2: the 14:00 rule does what it says, says nothing untrue, and one sentence in the design is not quite right — The code tests only for no bench part yet, no island reached and 14:00 or later. A bench already begun goes on, and the bench can be offered next morning. The branch's own check of this passes in the merged checkout. The rule lowers the risk of a lost crossing day but does not guarantee against it: a bench begun just before 14:00 is not stopped.
- holds: Question 5: the early raft place is sound (one search on the island's chance, Math.random put back, old rafts not moved) — Read: the first raftAt uses the island's chance, later ones a separate stream seeded from the island clock, put back in finally. It returns at once if the raft has a place. The distance figures match the saved output. I did not rerun them.
- holds: Settling the raft's place is one long frame, once in an island's life — The saved output shows a middle of 103 ms and a longest of 488 ms on a busy machine. The code would repeat it every ten minutes if no shore at all were found, but all 30 trials found one. A viewer's machine was not measured.
- holds: Question 6: the first piece lashed as it is, with right words in every state — fitWanted needs raft.parts > 0, and the option label and first step both use it. The merged check passes. With an empty store and an empty raft, exactly 5 pieces were fitted on both islands I ran.
- holds: Dot does not carry the top to and fro in showers or towards dusk — I reran the hardest case, showers of 3 minutes in 10: one turn home, then back to the beach, 5.3 minutes in hand, and no word of a typhoon. Each shower can cost at most one trip. Dusk was only read, not seen to turn it back.
- overstated: A step can be broken off every two seconds by 'something caught its eye'; the fault is main's — The code is identical on main, so it is not new, and the reported runs are plausible. But it does not come every time: my rerun of a shower case had none. It is also limited. The reason is cleared when the mind is next allowed to think: about 20 s when the mind answers, up to about 5 minutes when it does not (as with no key). The cost is a stalled walk and a full diary, not an endless loop.
- holds: The diary at the hut's bench still says driftwood for felled logs, as on main — Seen in my rerun: 「作業台で流木を部材に削る」. The status while carrying also still says driftwood. Old wording, not a fault of the branch.
- holds: The save with the top in Dot's hands is sound — Read: the hands are saved empty and the bench gets held: 1. On loading the top is taken up again, or put at home if the hands are full. The save checks pass in the merged checkout. Opening such a save in main was not run here.
- holds: Both branches together hold up on their own checks — I reran shore-bench-check in the merged checkout: 26 passes, 0 failures, 57 s. I did not rerun way-gap-check, so that pass rests on the reviewer.

## Missed by the first
- The bench is drawn level on ground that may slope up to 0.12, so the lower legs can hang 2 to 3 cm above the sand. Lowering the legs about 5 cm cures this too.
- Raft 3/6 with nothing put by had not been measured. Now run on three islands: +0.22, +0.01 and +0.14 h.
- The bench can be made for the sake of one last piece: island 5 with 7 put by lashed five pieces by 0.41 h, finished the bench at 0.88 h and fitted only one. The cost was 0.24 h. Acceptable, but main should know it.
- After the first crossing there is no hour limit on beginning, so a mending begun late in the afternoon may finish a little later that day. Read only; the effect on later crossings was not measured.

## Corrected answer
Branch 60586d6a: nothing found that should stop it. No new fault in behaviour; one small drawing fault.

**Question 1, two logs: yes.** One log makes four short legs, one makes the top, with 4 m of rope. That is honest for holding a piece and shaving it lightly. Do not say it is sturdy, bears weight, is safe from waves, or is faster than the hut's bench.

**Question 2, not begun after 14:00 before the first crossing: yes.** A bench already begun goes on after 14:00. The rule lowers the risk of losing a day but does not rule it out. One sentence in the design needs mending: if the raft is still short next morning, the bench is offered then, not only at the next mending.

**Question 4, begin although pieces are put by: yes, now measured.** We compared the same prepared islands with the bench offered and with it set aside (habit alone, dry, from 06:35, no rope in store). Raft 6/6 came later by:

| Raft | Pieces put by | Islands | Delay in hours |
|---|---|---|---|
| 0/6 | 7 | 5 | +0.10 to +0.62, middle +0.29 |
| 0/6 | 10 | 5 | 0 to +0.62, middle +0.35 |
| 3/6 | 7 | 5 | 0 to +0.43, middle +0.20 |
| 3/6 | 0 | 3 | +0.01 to +0.22 |
| 0/6 | 0 or 3 | 2 each | -0.26 to +0.33 |

All are inside the line (middle 1 h, at most 2 h). Pieces from the store really are fitted at the beach. In two of the cases on island 5 no bench was made, and in a third it was made for the last piece only. Islands that had lived through a real storm, and the effect on later crossings, were not measured.

**Question 5, the raft's place settled early: yes.** It makes one search on the island's chance, puts Math.random back, and never moves an old raft. In 30 trials it lay 52 to 109 m from home. Settling is one long frame, once: middle about 0.1 s and longest about 0.5 s on our busy machine. A viewer's machine was not measured.

**Question 6, the first piece lashed as it is: yes.** The words agree with what is done.

**The top in rain:** no carrying to and fro. In the showers we tried there was at most one turn home, and no word of a typhoon. Dusk was only read.

**Both branches merged:** shore-bench-check (26 passes) and way-gap-check pass. wood-stall and raft-habit should still be run once after merging.

**Small things, not conditions for merging:**
- The legs end about 1 cm under the sand at the centre. On sloping ground the lower ones can hang 2 to 3 cm in the air. Lower the legs and top about 5 cm. This was read from the code, not seen on screen.
- At the hut's bench the diary still says driftwood for felled logs, as on main.

**A separate fault, also on main:** when Dot or Rakko sees something new, the step in hand can be broken off about every two seconds until the mind next gets to think: some 20 s when it answers, up to about 5 minutes when it does not. It does not happen every time. Fix it apart from this branch: let one new thing break off a step only once.

Question 3 and the twelve-island timings are answered separately. A real AI mind was not tried.

## Not checked
- Question 3 (enough logs before beginning) and the twelve-island timings: left to the other person
- Question 4 with fewer islands than asked in some cases: spare 0 and 3 on two islands each, spare 10 on four; raft 3/6 with spare 0, 3 or 10 not run
- Question 4 on islands that had really lived through a storm: these were prepared ones, always dry, begun at 06:35, with rope 0 and no house work begun
- The effect on the next crossing after a storm, and the bench with a random or real AI mind
- A turn back with the top caused by dusk itself: read only
- A save with the top in hand opened in main 803b807: not run by me (main reports 26 hours)
- How the bench looks on screen, and the frame time on a real viewer's machine
- Shore-bench runs at dt 0.05 other than one shower case
- check:fast, wood-stall and raft-habit on the merged checkout
