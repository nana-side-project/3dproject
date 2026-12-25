DECISIONS: place, height, storm, shape

Q6. HEIGHT, KEEP OR LOSE
- The bench stands on ground of 1.6 m or more (centre), with no ground under 1.45 m within 0.8 m. Main's upper limit (tideTop + 1.5 m) is fine. Do not use 1.36 m.
- Why: in today's world 1.36 m is already dry (sea level 0; storm foam ends at 0.73 m, wet sand at 1.11 m). The limit is for the day ADR 0009's tide is switched on. In three simulated start dates the foam line then reached 1.41 m, its faint edge about 1.53 m.
- 1.6 m is not a guarantee. Highest tide and largest wave together put faint foam at up to 1.64 m and wet-looking sand at up to about 2.0 m. Check the picture again when the tide goes in.
- KEEP the bench. No storm takes it in this version, so no wood count changes and nothing vanishes.
- Reason for the design notes: the raft lies loose and floats; the bench's posts are set in the ground. Do not give "it is higher than the raft" as the reason. A raft hauled up lies at about 1.6-2.0 m, sometimes above the bench, and still loses a quarter of its pieces if hauled in a hurry.
- Never say 「波が届かない」「台風でも壊れない」「安全な場所」. Allowed once Dot has gone there and looked: 「浜の作業台は、残っていた」.
- If a loss is ever added, the same number of pieces must lie on the shore again and the bench stage must fall by that number.

PLACING RULE: accept main's search, with these changes
1. Height as above.
2. MUST: limit the walk from bench to raft to 40 m, measured with findPath. Straight distance is not enough. Main's own third example, (-28,-154.2) for the raft at (-35,-144), has a thicket between and a walk of about 135 m. Without the limit 30 of 180 places had a walk over 40 m, up to 162 m. With it, 179 of 180 raft positions still had a place. If none is found, make no bench, as the document says.
3. MUST: fix the raft's place first. At the new start village.raft.x is still NaN, because it is set only at the first lash. When hut done + island found + pieces lacking first becomes true, call raftAt() once, save the place, then search. raftAt() uses Math.random, so do not call it before that moment.
4. Test the way with the body carrying wood (r 0.38).
5. Good to have: 2 m clear of the line from the raft to its hauled-up place. This is for looks; the raft does not slide along that line in the code.
Drop the tree condition if no place fits. With 1.6 m and the walk limit, 119 of 180 places had a tree.

WOOD FOR THE BENCH: main must decide this before building
- At the new start there are often not three driftwood pieces. Six seeds had 2, 4, 8, 2, 6 and 2 lying on the beach. The sea brings no more while 8 or more pieces of wood lie about, and felled logs count in that 8. In five of six seeds 15-17 logs lay near the house.
- Under main's rule "take wood to the shore only if that saves 15 m", only 1 of the 4 seeds tested had three such pieces. The bench would usually not be ready for the first raft, which is not what the owner decided.
- So for the bench's own three pieces, drop the 15 m rule. Use the nearest driftwood first, then logs already lying about. Fell no tree for it. Keep the 15 m rule for choosing where to shape raft pieces.
- Wording: if a felled log may be used, write 「木」, not 「流木」, unless the piece really came from the beach.

START AND DELAY
- The start (hut done, island found, pieces lacking) is sound once change 3 is in. The reason 「流木は浜に着き、筏も浜にある」 is true. Do not add that all raft wood comes from the beach.
- By habit the first raft is whole at 07:15-08:04 on day 3, and Dot sets off at about 11:35 (six seeds). There are 3.5-4.3 hours of slack, so a 2-hour delay is acceptable. The pass mark should be: the first voyage still leaves on the same day. The last departure for the near island is about 17:15.
- Compare 120 h before and after for 3 or more seeds, and also report the hour the bench was finished and where its three pieces came from.

Q5. SHAPE AND TIME
- Volume is enough. One log split gives two half-rounds about 7.6 cm wide; with a 3-4 cm gap the top is about 18-19 cm. Call them 「半割り」, not planks.
- The document's legs (halves about 0.4 m long) leave nothing to set in the sand, and that bench would tip under light shaving.
- Better with the same three pieces:
  1/3: one whole log set upright in the sand, about 0.45 m showing.
  2/3: a second one about 0.55 m away.
  3/3: the third log split and laid across both in notches.
- Pieces are 0.64-1.0 m long, so a short one goes in only about 0.2 m. Draw one standard bench. Give no depth, strength or load in words. It suits light shaving, not heavy chopping.
- Raft poles (1.4 m) are longer than the bench (0.8 m) and hang over about 0.3 m at each end. That is fine: Dot shapes one end, then moves the pole along.
- "Same time as at the house" is a fair assumption. Never say faster or better.
- One driftwood holds about 1/7 of the wood in one raft pole. The world counts 1 log = 1 piece at the house too, so this does not block the PR. Do not show a thin log growing into a thick pole, and never say the amounts match. Do not feature pier planks here; they are drawn far bigger than the bench.
- Main must draw the log and piece on the shore bench. The house bench stops updating them once the hut is done.

Q7. TREE, RAIN, DARK, STORM
- Choosing a spot by a tree without a stated reason is fine. The diary must not claim shade, shelter or comfort.
- テリハボク and ハスノハギリ are the beach trees already in this world and suit the shore. Say 「浜の林の木」 or the species name; do not claim "certainly native".
- Rain, dark, wear, sleep and typhoon: same rules as the house bench. A worn robot goes under a roof in rain only if the roof is within 120 m; at a farther bench it keeps working.
- Leave nothing at the bench. A half-built bench keeps its stage.

Q9. No save item until the first post stands: right. The raft's place already has its own saved field.

OUR EARLIER ANSWER
- Still holds: ground 1.6 m; keep the bench in storms; never call it safe; leave nothing there; walking saved is small; hauling the raft up early matters more than the bench.
- Withdrawn: waiting for two storms, a finished pier and a whole raft; the fixed (73,-88) place and its 20 m limit; the shade-hours and sight-line tests; the 4 m of rope; no work in rain or dark; carrying the top home; the `??=` save default.

MEASURED, READ, INFERRED
- Measured: placing (180 raft positions, 3 world seeds; scripts/zz-shore-vplace-sites.ts), walks, wood lying about and first-voyage times (6 seeds, habit only, one start date; out/shore-vplace-raft.jsonl).
- Read in code: storm losses, foam formula, wood supply, rain rule.
- Inferred: all strength figures.

NOT ESTABLISHED
- No run with a finished bench. The 40 m limit is our choice, not a found threshold.
- Real run-up on a Yaeyama beach, the look on screen, and behaviour with a real AI mind.

