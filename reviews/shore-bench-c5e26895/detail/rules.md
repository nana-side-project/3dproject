OVERALL (key: vrules; corrected after a trial build and re-reading)
The new start works. Line numbers are src/robots/residents.ts at 803b807 unless a file is named. "Trial" means a rough shore bench in a separate copy, habit only, 5 islands: three begun at 08:00, one at 14:00, one at 20:00. Each trial was compared with the same saved moment without a bench.

DECISIONS
1. Start: hut done, island found (not reached), raft's place already settled, 3 or more pieces lacking after counting spares.
2. The bench's own three logs: any log. No 15 m rule.
3. Raft pieces, once the bench stands: always shape them at the shore bench. Drop the 15 m rule here too. With it the bench stood finished but unused in the first raft on one island of three.
4. Delay: accept up to 2 h for "raft whole", and the first crossing must leave on the same day as without the bench.
5. Save nothing until the first leg stands: safe, accepted.
6. No "fitting step" is required first. We withdraw that condition.
7. Fix the wrong "pier plank" status first, in its own commit.

WHAT THE TRIAL SHOWED (measured)
- The bench reached 3/3 during the first raft building on all 5 islands.
- With decision 3, all 5 remaining first-raft pieces were shaped there on all 5 islands. After the 101 h storm (three islands run that far), 3, 3 and 2 replacement pieces were too.
- Raft whole later by 0.14-1.02 h.
- First crossing later by 0.02-0.14 h on the three 08:00 islands, 0.95 h on the 14:00 island, and not at all on the 20:00 island. Always the same day.
- Always using the shore bench for raft pieces is almost free. The extra walk can never exceed twice the bench-to-raft distance. With the bench 5 m from the raft it was at most about 9 m a piece, often a saving. At main's 8-13 m the limit is 16-26 m.

WHEN IT COMES
- By habit the island is found at about 06:30 on the third calendar day: 46.5 h after an 08:00 start, 40.6 h after 14:00, 58.1 h after 20:00. The island calendar always begins on the same date, so this does not depend on the real date.
- The hut can be later (14:00 start: 42.7 h). The start is whichever comes last.
- Spare time before the crossing is not always 4 h. From 08:00 the raft is whole at 47.3-48.1 h and the boat leaves at about 51.6 h, because the sky is cloudy until about 11:30. From 14:00 it leaves the moment the raft is whole, so there every minute of delay counts.
- It does not come in every life. In all four random-mind runs the raft was already whole when the hut was finished. The real AI mind was not run.

Q1 Reason: accepted.
- Say 「筏のそばの浜に、筏の部材を削る台を作る」.
- Do not say it saves walking, gives shade, is safe, or fits pieces to the raft.
- Do not say it is because driftwood comes there. At the start most logs lying about were cut logs near the house on seeds 1, 2 and 4 (15/16, 15/18, 15/17 above the tideline). Seed 3 was the opposite: 8 of 10 were driftwood.
- Write 「流木」 only for driftwood, 「木」 otherwise.

Q2 Exact condition for the first leg, all true:
1. r.id === 'dot' && r.stats.built >= HUT.length
2. Object.keys(village.map.seen).length > 0 (do not test map.reached)
3. Number.isFinite(village.raft.x)
4. RAFT_N - village.raft.parts - village.spare - (r.holding === 'piece' ? 1 : 0) >= 3
5. !storm() && !prepActive() && !village.raft.hauled && !voyaging
6. a site is found
After the first leg, 4 becomes >= 1. Ready only with r.holding === 'wood'.
Condition 3 means the first piece is shaped at the house and lashed as today, then the bench is made. Do not call raftAt() to get the place sooner: it draws random numbers and moves the raft.

Cases:
- Raft finished midway: the legs stay, resume when a piece is lacking.
- Storm or night midway: the log stays in hand, no leg is counted.
- Raft hauled, at sea, or storm preparation: not offered. A false alarm can hold it back up to 48 h; accepted.
- No site: nothing offered, said or saved; do not search again at every decision.
- Raft place never moves once set. Hauling only changes where it is drawn.

Q3 Spares at the house that cover the lack: do not start. The habit takes a spare first (2176).

Q4 Raft pieces, and pier planks only as a by-product.
- While the pier is being built, shaping gives a plank even when the raft is short (2848).
- For planks keep the "15 m shorter" rule.
- Never start or continue the bench for planks.
- The 11/7 request (planks set down by the bench) stays a separate PR, at the house bench only. No conflict.

One 'craft:bench' option: accepted.
- Put the chosen bench in the task data. Status, diary, map mark, made count and drawing all read it.
- Use one function for "what will this become", shared by the status text and the result at 2848. This changes no behaviour. Moving the decision itself to the start of shaping could change today's lives.
- After a reload or an interruption the choice is made again. That is fine.

Q8 Others look, photograph and hand over wood only. Dot's observe() gets the bench from the first leg on.

Q9 Save: safe. We withdraw `beachBench ??=`.
- 803b807 carries an unknown village.shoreBench through load and save unchanged, including damaged values.
- So validate right after 3913: x, z, face finite; n an integer 1-3; made an integer >= 0; otherwise delete the field.
- Before the first leg the site may differ after a reload; harmless, nothing stands.

Q10 0.3 per finished leg: right size, at most three times.
- rewardFor (2752) pays by task kind, so a new kind gets 0 unless added there.
- Rewards do not steer the habits; they only feed what the mind is shown.
- Use a separate option id for building.

「始まるまで今と同じ」: what can prove it
1. Same seed against main: residents, items, village and random count equal until the option first appears.
2. Force "no site": the whole 120 h must be equal. Strongest check.
3. Raft whole, or spares cover the lack: equal for the whole run.
Compare against the commit that already has the status fix. After the start, compare outcomes only.
Existing checks run on the trial, all passing with the bench on: raft-habit (its course changes, its assertions still pass), bench-wood, no-way, firewood-habit, map, nav.

EARLIER ANSWER
Withdrawn: two storms, pier finished and raft 6/6 before starting; the fitting step; `??=`; "house only" for pier planks.
Still holds: never claim saved walking, shade or safety; hut and house pieces, rope, sail and spares stay at the house; benchStand() stays the house; nothing left at the shore bench; every stage can stop and resume; no random draws; solids registered.

TRAPS
1. 4745-4747: the log and shavings are drawn on the HOUSE bench for every 'craft'. Shaping at the shore would show a log on the empty house bench. Must follow the task's bench.
2. 803-808: raftAt() draws random numbers. Never call it from an option or the site search.
3. 4022 and src/ui/pov.ts:28: every raft piece after the hut is shown as a pier plank. 4062 says 「家に使う」 when a spare is taken for the raft.
4. 4175: the map mark lights the house bench for every 'craft'.
5. 1000, 1756, 2010, 2804: four places create 'craft'. 1000 (house pieces) must always give the house.
6. 1393, 1403, 1419: benchStand() also places the husk, cord and sail work. Do not change it.
7. 2179: the raft habit takes the first log in the list, not the nearest. The three bench logs need their own choice.
8. 3226, 3697: a bench with no way to it is set aside for an hour and the task becomes null. The chooser must then give the house (read, not reproduced).
9. 1321-1326: solids are rebuilt only when builtKey changes. Add the bench's stage and place.
10. agent/values.ts:14: one key keeps only the last label. Pass a fixed label for craft:bench.
11. 3907: clear r.stats.wood as well as r.holding when a leg uses the log.
12. An unset raft.x is saved as null. Test with Number.isFinite only.
13. 「ここで削った部材 N本」 is false if planks are counted. Use 「ここで削った木 N本」.

ACCEPTANCE CHECKS (most important first)
1. Habit only, 120 h, at least 3 seeds at 08:00 plus one island begun at 14:00: bench 3/3 in the first raft building, raft pieces shaped there, raft whole within 2 h of main, first crossing the same day.
2. Identical to main (with the status fix) until the start, and for the whole run with no site.
3. For every shaping, status, option, diary, map mark and the drawn log agree with where it is done and what comes out, including a storm rebuild that overlaps the pier.
4. Storm, night or reload during each leg: no log lost or doubled, hands not stuck.
5. Save: absent, 1, 3, damaged; round trip; through 803b807 and back.
6. Shore bench unreachable: uses the house, does not stand idle.
7. Not offered when spares cover the lack, or the raft is whole, hauled or at sea, or during storm preparation.
8. raft-habit, wood-stall, bench-wood, no-way, map, save-migration, status-labels, live-en, words, nav.

NOT ESTABLISHED
- The trial used a simpler site rule than main's (bench 5 m from the raft) and had no solids, wording or drawing.
- The real AI mind and the live island were not checked.
- wood-stall, save-migration, status-labels, live-en and words were not run on the trial.
- The full "no site = identical for 120 h" comparison was not run.

