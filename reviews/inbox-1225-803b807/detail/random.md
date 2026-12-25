ANSWER
SHORT ANSWER
Yes, wrap post.ts in quietly(). It is safe and breaks no rule. "The later course differs from today" is no objection, because a browser island has no fixed course: Math.random starts differently at every page load, and the save holds no random state.
But it removes only one of many disturbances. The lasting fix is a random stream that belongs to the residents and is saved with them. Even that does not make the course independent of the screen, because the fish they see and the frame length still reach it.

MEASURED
- One uuid = 4 draws; one WebGLRenderTarget = 16.
- Post.setSize draws 0 / 48 / 64 / 80 / 96 at low / lite / medium / high / ultra, also when the size is unchanged. Changing quality rebuilds the mips twice (low->medium 88 + 64). Low <-> any other tier adds 24.
- PiP and split screen draw 0.
- One extra uuid at hour 1 shows at minute 90. After hour 2 about 42-48% of resident-minutes have another task, much the same as between two different seeds (46%). Tested with seeds 7 and 8.
- With the extra draws taken from another generator, 12 h are identical (both seeds).
- With an own stream, extra uuids and a near/far camera give identical 12 h, once blink, glance, chooseLook and work shavings are kept off that stream.
- With the same own stream, fish seen vs none seen gives a different course for all four from minute 106. This was a probe with a stand-in T.nearFish.

WHAT ELSE DRAWS DURING PLAY
- Coral blocks filled in round the drone (finite; again as it moves).
- Riders, chat timer, lightning, splashes, meteors, director, guide pictures.
- Sound: about 926,000 draws once when it is switched on, then few.
- Inside R.update: model blink and glance and chooseLook (only within 160 m of the camera), sparks, shavings, meshes made on demand.

WHAT TO DO
Step 0 (now, small): in Post.setSize keep the mips and call setSize on them; make new ones only when the bloom count changes. Wrap what still creates objects, including the main target in setTier, in quietly(). quietly() must be synchronous and restore in finally.

Step 1 (one PR, src/robots only): the residents' own stream.
- A small generator with a readable 32-bit state, passed as makeResidents(..., { rng }).
- Use it for every draw that decides something: rr, pickOne, spot, decide, byHabit, photoHabit, items, dive, makePatch, amounts, durations. Do not swap the global during R.update, since meshes are made in there.
- Leave plain Math.random for what is only seen: blink, glance, chooseLook, sparks, shavings, uuids.
- Kamemaru's fish watching (residents.ts:3850-3866) uses rr for how long it looks and when it next looks. Take these from a separate stream so fish do not shift the shared one. This removes the random-number leak only: stopping to look still changes what it does. The seen fish also enter its diary. Removing that needs fish that belong to the world, which is a separate decision.
- Save it as the optional field `rng: { v: 1, s: <uint32> }` in seaglass.residents.v1. Old saves load without it, and older code ignores it. Restore it in load(), before the catch-up loop.
- If the field is missing, take the seed from Math.random(), for old saves as well as new islands. Do NOT use crypto: checks that load a save and seed Math.random would stop being repeatable.
- Saving the state does not replay a course. The save is written every 20 s and holds no current task, and catch-up depends on how long the page was closed. The gain is protection from visual code.

Step 2 (same PR): checks.
- nav, mind, social, trial and storm-watch checks set Math.random again AFTER building the residents, so that changes to models do not move the seed. A seed taken inside makeResidents would undo that. Pass { rng } in those checks, or add a test-only reseed.
- Expect checks tied to a lucky seed to need re-running (no-way, wood-stall, trial).
- firewood-fixture: record draws and hash of the residents' stream separately from Math.random's. Write old and new values in the PR; the value changes once, on purpose. Let crabs-check and sea-level-check also count the new stream.
- New fast check: same seed, near vs 3 km camera, plus 64 extra Math.random draws, must give the same trace.

Step 3 (later, separate): remove sameDraws, the filler loops and the copies of quiet(), after checking seeded picture comparisons.

LIMITS TO STATE
- The course still depends on frame length: 1 s vs 0.5 s steps part at minute 1.
- In the browser dt is capped at 0.05 s while the clock runs on, so slow or hidden pages give residents fewer lived seconds. A fixed step would be a separate decision, with the shared-world server.
- AI answers (ドット and ラッコ) are not repeatable either.

COMPARING ISLANDS
One seed before against one seed after proves nothing. Use several seeds per side.

RULES
No rule in CLAUDE.md or the ADRs forbids changing an existing island's future. Memories, relations and saves must stay, and they do. ADR 0009 and 0010 use an unchanged fingerprint as acceptance for their own work, so say plainly when this PR changes it.

FOR THE OWNER
「画面の大きさや画質を変える処理が、住人の行動を決める乱数も一緒に使っていました。直して問題ありません。島の先の出来事はもともと開くたびに変わるもので、記憶・関係・保存データはそのまま残ります。ただし、サンゴの読み込み・音・図鑑の絵・カメラとの距離も同じ乱数を使うため、画面の処理だけでは足りません。住人専用の乱数を持たせ、保存する方法をおすすめします。それでも、カメマルが見かけた魚や画面の動く速さの影響は残ります。これは別に決める事柄です。」

NOT ESTABLISHED
- The team's own quietly() was not seen.
- Real GPU rates at 60 frames/s were not measured.
- How often real fish pass Kamemaru in the browser was not measured.
- The own stream was imitated in probes, not implemented, and the check suite was not run with it.
- Probes ran 12 h, by habit only, without AI.

MISSED
[
 "Fish reach the residents. T.nearFish (src/ocean/build.ts:938) feeds Kamemaru's grazing (residents.ts:3853-3866) and the diary (1542-1551). My probe (scripts/zz-vrandom-run.ts, FISH=0/1) shows all four courses part from minute 106 even with an own stream. The answer's statement that the core stream 'does not reach the residents' is wrong.",
 "The seed rule was inconsistent and partly harmful: crypto for saves without rng would make checks that load a save and seed Math.random non-repeatable. Use Math.random() in both cases.",
 "At least nav, mind, social, trial and storm-watch checks re-seed Math.random after makeResidents. The claim that taking the seed from one Math.random() call at the start keeps the checks seeded without edits is only half true: their second seeding would no longer act on residents, and changes to models would move the seed again.",
 "Saving the generator state does not make a course repeatable: the save is every 20 s, holds no current task, and catch-up on load depends on time away.",
 "The browser caps dt at 0.05 s (main.ts:3757) while clock.ms runs on, a stronger dependence on frame rate than the step-length test shows.",
 "AI decisions for ドット and ラッコ are another unrepeatable source; the probes ran without AI.",
 "No baseline was given for the 42%: two unrelated seeds differ by 46% / 71%, so one extra uuid gives practically a different island.",
 "The audio count is a one-time buffer fill, and coral growth is a finite fill, so neither share describes a steady rate.",
 "photoHabit (residents.ts:2094-2102) also draws and must be on the residents' stream."
]

NOTEST
[
 "The team's own quietly() helper was not seen: it is not on main 803b807. I assumed it swaps Math.random and restores it, like coir-look.ts quiet().",
 "Draw rates on a real GPU at 60 frames/s: the browser measurement ran at about 5 frames/s in software, for under a minute per case, at tier lite only. The shares will differ on a real machine and as the drone moves.",
 "The probe used one seed, one start time and habits only (no AI). The percentages show that courses part, not a general rate.",
 "Whether some checks pass only because of today's seeds. I did not run the check suite with an own stream.",
 "Whether long-run outcomes (firsts reached, pots, house) shift on average. Only the individual course was compared, for 12 hours; no average shift is expected from an equally uniform generator, but that was not measured.",
 "The own-stream design itself is not implemented. The probe imitated it by swapping the global from outside, sorting draws by call stack."
]

VERDICTS
{"claim": "1. Post.setSize draws 0/48/64/80/96 at low/lite/medium/high/ultra, same when size unchanged; low->medium 88 + 64; PiP and Split 0", "verdict": "holds", "why": "I re-ran zz-random-post.ts and got the same numbers. post.ts setSize always disposes this.mips and makes them again. setQuality -> setTier (calls setSize), then resize() calls setSize again."}
{"claim": "2. three 0.186.1: uuid = 4 draws, render target = 16, RenderTarget.setSize makes no ids", "verdict": "holds", "why": "Read MathUtils.js and RenderTarget.js (constructor makes a Texture and clones it; setSize only changes image sizes and disposes). Probe: 4 / 16 / 8 / 0. The version is 0.186.1."}
{"claim": "3. Residents draw only from Math.random through a local rr/pickOne, not from the core/math stream", "verdict": "holds", "why": "residents.ts:23 imports only mulberry32; 289-290 define pickOne and rr. Counts confirmed: 40 lines (51 uses) of Math.random, 61 lines (69 uses) of rr(. But the added sentence that the core stream 'does not reach the residents' is wrong: it reaches them through the fish (see missed)."}
{"claim": "4. The app never seeds Math.random and the save has no random state, so a browser island has no reproducible course", "verdict": "holds", "why": "Every 'Math.random =' in src is a temporary swap that is restored. save() has no such field. ARCHITECTURE section 6 says 再現はしない. A fresh browser gave me other first values (0.073, 0.558)."}
{"claim": "5. A page cannot choose Math.random's seed (MDN)", "verdict": "holds", "why": "MDN says literally: 'The implementation selects the initial seed to the random number generation algorithm; it cannot be chosen or reset by the user.'"}
{"claim": "6. Extra draws mid-run change the course: first seen at minute 90; 42-44% task difference, 71% over 5 m apart", "verdict": "holds", "why": "Reproduced with seed 7 (minute 90, 42%, 71%) and with a new seed 8 (minute 90, 48%, 71%). Two unrelated seeds (7 vs 8) differ by 46% / 71%, so after one extra uuid the island is about as different as another island."}
{"claim": "7. With the draws taken from another generator (quietly pattern), the 12 h trace is identical", "verdict": "holds", "why": "Reproduced with seed 8: identical trace, 708853 draws in both."}
{"claim": "8. Camera position alone changes the course today, from minute 1", "verdict": "holds", "why": "The original traces compare as stated (50% task difference). residents.ts:4246 skips updateLook and model.update beyond 160 m, and blink, glance and chooseLook draw there."}
{"claim": "9. An own stream makes outside draws harmless; with chooseLook and animateWork also separated, near and far cameras give identical courses", "verdict": "overstated", "why": "Extra uuids and near/far camera were identical again with seed 8. But the probe never runs the fish. In the browser T.nearFish returns fish whose places depend on frames, camera and the core stream. With the same own stream, fish seen vs no fish seen parted at minute 106: Kamemaru first, then all four (37% task, 70% over 5 m). So the course is not free of the view while that link stays."}
{"claim": "10. Even with an own stream the course depends on step length", "verdict": "holds", "why": "The own2base vs own2half traces part at minute 1, 38% task difference. It also understates the browser: main.ts:3757 caps dt at 0.05 s while clock.ms runs on, so below 20 frames/s or in a hidden tab residents live fewer seconds than the clock shows."}
{"claim": "11. post.ts is a small part of outside draws (47 s: 4390 draws, corals 4144, post 96; sound on about 926,000)", "verdict": "overstated", "why": "My browser run gave the same shape: 3044 draws, corals 2740, post 96, riders 66, residents about 120; sound on 926,100. But the audio number is noise buffers filled once when sound starts, not a running source; phrases and bubbles afterwards were about 85 draws in 55 s. Corals are a finite fill of blocks within 190 m, paused once filled until the drone moves. Shares also do not measure harm, since one extra draw is enough. The right conclusion is 'post.ts is one of many sources'."}
{"claim": "12. The mips were rebuilt twice in the untouched run, without a resize", "verdict": "holds", "why": "I also saw 96 = 2 x 48 at lite. adaptScale is the likely trigger from the code (fps < 45 lowers renderScale); that remains an inference."}
{"claim": "13. The fingerprint tool hashes the global Math.random, so an own stream changes it once and must be recorded separately", "verdict": "holds", "why": "firewood-fixture.ts replaces Math.random with a counting, hashing mulberry32(11). It is not in package.json, .github or check-manifest.mjs. crabs-check and sea-level-check also count global draws; they would pass more easily but stop proving anything about residents unless they count the new stream."}
{"claim": "14. Visual code already carries many workarounds for the shared generator", "verdict": "holds", "why": "Confirmed: sameDraws (residents.ts:386), 300 filler draws in forest.ts, 52 in shore.ts, swaps in horizon.ts and shore.ts, quiet() in crab.ts and coir-look.ts."}
{"claim": "15. No rule in CLAUDE.md or the ADRs forbids changing an existing island's future course", "verdict": "holds", "why": "I found none either (searched for 乱数, seed, 再現; read ADR 0001). ADR 0009 and 0010 use an unchanged fingerprint as acceptance for their own visual or refactoring PRs, so a PR that changes it must say so. Saves, memories and relations are what must be kept."}