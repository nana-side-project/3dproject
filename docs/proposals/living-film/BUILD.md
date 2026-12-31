# Builders' part: the matter at the centre
For `design-ja.md` (the owner's text). Code read at main `ccf42b6c`. Line numbers are of that commit.
Marks: **[M]** measured; **[M-j]** measured by the judge for this document; **[R]** read in code; **[J]** judgement / starting value; **[M-c]** measured by the critic afterwards; **[N]** to be written.
Sources: `redesign/{mind,days,camera,eyes,craft}/note.md`, `design-film.md` (F), `design-creature.md` (C). Judge's tools and pictures: `redesign/judge/`. Critic's tools, runs and the text before mending: `redesign/critic/`.
Most life figures are from habits only or a stand-in chooser; real minds only from the journals of 10-11 (older code). Without a key in the browser all four live by habit [R `mind.ts:10, 82`]; with one, only Dot and Rakko think.

## 1. The merge: what was decided and why

| Question | Decision | Why |
|---|---|---|
| Spine | F's: the *matter* record + storyteller / shot plan / lens, waiting ahead, the lock | It has its own ceiling measured, so its targets can be met: one ideal camera sees at most 70-76 % of land deeds whole, filling 17-23 % of the hour [M] |
| Grammar | C's: cut on the gaze, face → seen → face → deed → result → face | F's six pictures order *sizes*; C's rule gives the *reason* for each cut, which is the owner's "judging and thinking" |
| Is stage 1 camera only? | No. Camera + **two** small life pieces, in the film's copy only | The camera alone cannot fill four fifths of the hour. Both pieces are cheap and one is tested (section 2) |
| `weigh` hold in stage 1 (C had it) | Moved to stage 3 | HABIT and `decide()` mostly draw by dice (`residents.ts:1746-`, `2151-2234`). There is no score gap to read, so a hold now would be faked hesitation |
| Record's name and fields | One `Matter`; C's `evidence` + F's `inWay`, `next` | Two names for one thing |
| Text of a thought | C's: after the deed | Guess first, then learn |
| Status, trial line, next | Off the picture (both), under the flag only | A name only, on a new thread. **Reverses D26, D29 and D31** (status, trial, chapter + way, next: always on). Needs the owner's yes before the public page. Chapter and way stay, shown on change |
| World share | 15 % in stage 1, 20-25 % after, chosen by sky state (both). C's "other half of a look" + F's four joins | |
| Dusk | -25 min to end of afterglow (~+40 at most), *returned to* | F stopped at +25; C held to +40. End by light, not clock |
| Repeated failure | Both: lower weight when repeated, higher when the creature changes its way | |
| AI budget | Hard cap in yen (15,000 a month, all uses); start at 120 calls a day for all four | F 104, C 150. **This is fewer per head than before:** trial 1 made 146 calls in 16.7 h for two (~210 a day; `docs/rehearsal/CYCLES.md` l.61). See Cost |
| Fireside | Its low, near stands kept; the single 90-min picture not | Largest block with all four together (15-24 % of the day's picture), so it must not be left out of the plan |
| Dropped | C's stage-1 `small light` passage and 5-sequence set; F's "each leads once in 90 min" (a quota); F's chapter plate at quarter hours; F's 60 % "want to answer in 20 min" target (not definable before `Matter`) | |

Correction to C: lost replies are 283 of 839 = **34 %**, not 40 %.

## 2. New facts found while judging (neither design had them)

1. **A resident is drawn only within 160 m of today's drone** [R `residents.ts:4420-4421`, `near = hypot(r.pos - cam) < 160`]. This is why C's under-water still had no Rakko. A lens that goes far from `drone.pos` films an empty place. Shore and plants also hang on `camera.position` and `camToday()` (`main.ts:4166`). So: moving the lens to another thread means moving the drone there (`fleetCut`, `main.ts:485-526`), and a far figure must be under 160 m from the drone.
2. **A far change of subject costs 3-5 s of sky bridge.** Calling `shore.repack(pos)` early does **not** help as it stands [R `shore.ts:442-444, 561, 570`]: it moves the one packing point, and the next frame's `update(cam)` packs back round the camera on air, being more than 15 m away. It does not strip plants (all stay drawn; the coarse shape far off), and it covers the beach trees only, not `forest`. So for a straight far cut: a second packing point held until the cut, or both packed in the cut's own frame. Cost of that frame **not measured**. Keep the bridge as fallback and count how often it shows.
3. **Reef memory: rule A was not enough; use rule C** [M-j, M-c]. 28 h from the saved grown island, habits only, 2 seeds. Per 24 h:

   | seed | rule | dives | catches | cold | bouts → empty (28 h) | next bout at the same reef after an empty one |
   |---|---|---|---|---|---|---|
   | 1 | today | 399 | 35 | 5.1 | 107 → 78 | 75 of 78 |
   | 1 | A | 113 | 35 | 0.9 | 28 → 10 | 8 of 10 |
   | 1 | **C** | 62 | 33 | 0.9 | 18 → 3 | 0 of 3 |
   | 4 | today | 290 | 34 | 3.4 | 78 → 52 | 49 of 52 |
   | 4 | A | 169 | 35 | 1.7 | 44 → 25 | **22 of 25** |
   | 4 | **C** | 68 | 33 | 1.7 | 20 → 3 | 0 of 3 |

   Rule A: a known reef whose last bout had 4 or more misses is out for 100 min; if all are out, the one left longest. It sits in `bestPatch`, which is only used by the body when very hungry (> 0.8) and in the mindless path. The habit takes the **first** `eat:` option (`has('eat:')`, l.2160), offered in the order of `body.known` (l.1970), so it kept going back to reef D. Rule C puts the offers in the same order as `bestPatch`. Patch: `critic/reef-C-from-main.diff` (`critic/wt`, env `REEF=C`). With a real mind the order of offers is only a hint: give it each reef's last result in the label.
   Dives fall to 7-9 % of the time (was 23-29 %). By day (6:00-21:00) **no bout ended empty in either life**, so the crisis is gone, not rarer: its matter must come from tide, season and unequal reefs, in the same stage. Not tested: more seeds, real minds, a new island, typhoon weather.
   Switched on at 15:00 after a day under today's rule: last empty bout at D 15:00, then 4 catches at another reef by 15:12 (seed 1, E) and 15:11 (seed 4, C). That is what part 3 of the film can show (`critic/go2.sh`, `critic/wt2`, env `FROM`).
4. **Stills** [M-j], 960x540, residents placed by hand (`judge/pic/*.jpg`, `judge/pic/b/*.jpg`):
   - Rakko under water at patches 2 and 3: body, face and fur draw well. The floor in those directions is bare white sand; from the surface at patch 3 coral and rock are in view. Search the bottom stand for reef in frame.
   - Rakko floating at 0.35 m above water, 1.7 m off: body, light and reef very good, but taken from the head's side, so **the face is upside down**. Stand on the feet's side or beside it.
   - Dot at 40 m through a 14° lens on open beach: ~1/6 of the height, read at once. C lost it at 83 m / 38°.
   - Faces near: Dot at the bench and Kamemaru hold. Rakko's face was seen only from some way off under water; its near land still and Lantern's are blocked by or run into other bodies placed on the same spot (`creature/sheet.jpg`). So two of four are shown to hold, not four.
   - Dot's face at the bench at 1-1.5 m: holds. In 2 of 3 the log hides the working hand, so score the *visible hand*, not only the point.
   - The whole island: at 1.2 m over the sea a thin band; from 45 m (`isle-low`) and 150 m (`isle-noon`, above `SKY_MAX`) it reads as an island with sea and horizon. Nobody can be in such a picture today (over 160 m from the drone: fact 1); at night the lamps show.
   - **Fault:** afterglow, lens at 1.1 m at the waterline: a solid blue wedge over the lower right quarter, and large leaves hanging in the air near the lens. Cause **not looked into**. Until then no lens in the band around the water's edge at that height; the +0.3 m floor (`main.ts:1126`) did not apply to my hand-set lens.
5. **Painting is slow:** 24 painted frames took 84 s, **3.5 s a frame** at 960x540 on this shared machine [M-j]. 8 min at 12 fps = 5,760 frames ≈ 5.6 h. So plan the film with unpainted steps, check at one still per 2 s, and paint once.
6. **Une is not refused in silence** [R]. The offer says since 10/09 that the raft reaches about 4 km and this is too far; Dot's own goals quote it and turn to the sail. But `voyageHour` and `voyageJudge` (l.1267, 1275) refuse beyond `RAFT_KM` whether or not a sail is rigged, so the work on the sail can never pay. Mend: with a sail rigged, let the science side's range decide; or have the finished sail tried and found short once, and remembered.
7. **The life is not wholly blind to the camera** [R]. Fish are kept round the camera (`eco/ecosystem.ts:57-69`, `eco/shoal.ts:117`), and Kamemaru stops for a fish it sees (`T.nearFish`, `residents.ts:4026-4041`). A drone that travels otherwise can change its pauses and diary. So the check "life with film on = off" holds only with the same drone path, or needs those fish made the world's.
8. Sun and day length keep the **real** date; only the calendar, plants and weather run 13 times as fast. A new island begins on island June 1st.
9. Deeds of one tick: "outcome due" is known, but `forage()` (~`residents.ts:1698-1704`) decides `data.prey` when the dive **begins**. The storyteller must never read it.

## 3. Interfaces

### 3.1 Storyteller — `src/live/story.ts` [N]
Same return as `makeDirector` (`{tick, event, trial, sightOn, sightOver, sightAired}`), same ctx, so `live.ts` swaps it by the flag.
```ts
interface Thread {
  id: string; who: string[];                       // 'work:rakko-wood', 'food:patch#3', 'sky:dusk'
  about: { x: number; y: number; z: number; r: number } | null;
  phase: 'notice' | 'weigh' | 'go' | 'try' | 'outcome' | 'after' | 'rest';
  due: number;                                     // s to the answer: path / speed + deed left
  stake: number; tries: number; changed: boolean;  // changed: another way than last time
  seen: { place: boolean; face: boolean; object: boolean; deed: boolean; outcome: boolean; after: boolean };
}
```
Stage 1 derives it from readable state: `task.kind/x/z/arrived/dur/t`, `path`, `holding`, `mo.bout {patch,tries,got}`, `mo.look`, `mo.why`, goal and steps, `talk`, `body`. Stage 3 reads `Matter`. Forbidden inputs: `task.data.prey`, any drawn-ahead result, `Math.random`.

Weight = stake (body danger > promise to another > thing being built > gathering > leisure) × nearness of the answer (peak 90 to 10 s before) × beats already shown × time since last with it; × 0.5 for each same-way repeat; × 2 when `changed`.
Two threads at most. Appointments: leave only if back 5-10 s before `due`.
**Lock** from 15 s before a taken-up deed to the end of `after`; only body danger, an island first or a chapter's end break it, and a spoken line ends first.
A waiting lens: 10 s past `due` with no arrival → say why with a picture (the creature elsewhere) and close the thread.
Log each cut in the `?rehearsal` cam line: thread, phase, size, join, reason.

### 3.2 Shot plan — `src/live/shots.ts` [N]
```ts
type Size = 'island' | 'place' | 'figure' | 'face' | 'hands' | 'seen';
interface Shot { size: Size; who?: string; about?: Vec3; ahead?: { x; z; head; kind }; min: number; max: number; until: 'gaze'|'enter'|'leave'|'outcome'|'after'|'time'; }
```
| Size | share of height | distance, lens | aim |
|---|---|---|---|
| island | - | 100-400 m, low; top is `SKY_MAX=120` | light and one thread |
| place | 5-15 % | 15-40 m, or 40-100 m at 12-20° on open beach | the space it will enter |
| figure | 40-60 % | 3.5-5.4 m, as now | body |
| face | ≥ 70 % | 0.9-1.6 m, 30-36° | `drawnFace(id)`, `at_look` |
| hands | work fills it | 0.7-1.4 m | `at_hand_r/l`, `at_paw_r/l` + the thing |
| seen | no body | from beside its eye, along the drawn gaze | `mo.look` / `about` |

Rules: neighbours differ by ≥ 1.5 size steps or ≥ 30°; no return to a picture just left unless it changed; cut on gaze, entry, exit, outcome. Lengths [J]: face 4-12, seen 4-8, hands 6-15, deed whole, place 10-40, island 40-120 s. None good enough → the next larger size, never a bad close one. Still camera unless the subject, or one slow move under 3°/s, asks for it.

### 3.3 Lens — `cam2.ts`, `scene2.ts`
`Search` (scoring has no term for size or for the thing looked at [R]) gets `size`, `about`, `ahead`. Constants there now: `LENS`, `NEARER/OVER/TIGHT` (l.38-43), HOLD=14, GLIDE_S=3.4. Reuse `placing2()/placeFixed2` and `Stage2.ahead()` (search off the air, a slice a frame). `scene2` gets `Ask.kind:'two'` in stage 3. Hook: `cam2Take` (`main.ts:324-354`); its water exit (`cam2.air` false when ground < -0.45) needs the surface stand of stage 1 (≥ 0.35 m over the water, 1.5-2.5 m from the floating body).

### 3.4 World pictures — `src/live/sky2.ts` [N], replaces `sightTimes`' clocks as *triggers*
Input: sun height and azimuth, cloud, rain front, tide, moon. Stands: *low sea* (off the beach, sea and horizon), *beach at eye height*, *ridge* 8-20 m over ground with horizon in frame, *offshore* 200-400 m out at 10-45 m. Each asked with a join: `lookedUp | hangsOn | between | over`; no join, no picture. Goal: the whole island, with sea and horizon, at least once an hour (today never); if no join has come, the end of a thread is one. Count as *world* only a picture whose subject is island, sea or sky (a resident under 15 % of the height). Four kept frames, saved poses never searched again.

### 3.5 Matter — `src/robots/matter.ts` [N, stage 3, science]
```ts
interface Matter {
  id: string; about: { kind: 'patch'|'thing'|'friend'|'place'|'sky'|'work'; id?: string };
  want: string; inWay?: string; next?: string;     // the mind's words, or a key by habit
  tries: { at: number; what: string; where?: string; outcome: Outcome; fact?: string }[];   // last 5, WORLD writes
  state: 'open'|'waiting'|'settled'|'given-up'; until?: number; since: number;
}
```
At most 3 a resident; saved as an optional field (old saves load). Born of a need crossing its mark (`body.ts`), work begun, a result, something seen or heard, a promise. `Agent.result` in `agent.ts` stops clearing meaning: `goal.steps=[]` stays, but the try is written and the next choice must be one of again / elsewhere / another way / ask / wait / let go.

## 4. Stage 1: `?film=1`, about two days [J]
One day was too little: two new modules, new search sizes, dusk, Rakko's stands, the span search and 5-6 h of painting. **Day 1: Dot and the dusk (A1-A4, A6, B2). Day 2: Rakko (A5, B1).** Day 1 can be shown alone.

**A. Viewer side** (no world change)
1. `story.ts`, `shots.ts`; flag in `live.ts` where `makeDirector` is made.
2. `Search` sizes: `face`, `figure`, `place`, `seen` first; `hands` with a visible-hand test; `ahead` for bench, slot, wood and reef.
3. Journeys by their two ends; far cuts as in fact 2 (bridge as fallback; a second packing point only if time allows).
4. Dusk by light with 3-5 stands; one offshore stand 45-110 m up that holds the whole island and the horizon; the low-sea stand only if the blue wedge (section 2) is understood.
5. Rakko: the surface stand, and one bottom stand waiting at `mo.bout.patch`, with coral or rock in frame. The drone goes along (fact 1).
6. Screen: `.trial`, status and next hidden under the flag; name 5 s at a new thread. `ponder` by habit never starts a shot (today rank 1, `director.ts:72-84`). A line leaves the screen after its reading time.

**B. Life prototype, in the film's copy only, marked as such**
1. Reef rule **C** (section 2, fact 3): `bestPatch` *and* the order of the `eat:` offers. Not rule A.
2. After-hold: a short task on the pattern of `review` (`l.2979-2987`): stand, look at the result, 5-12 s, after success and failure. It must *be* a task: the `recheck` hold (`l.3840-3842`) needs `r.task`, and at an outcome there is none. Its random numbers must come from its own source, so that the rest of the day differs only by the time it takes.

**Order if short:** drop the bottom stand, then the low-sea stand, then hands. Never: seen → face, waiting ahead, the lock, the after, the dusk past the sun, **the whole island from offshore** (half of what the owner asked for).

**The film (960x540 at 12 fps, silent; no time squeezed inside a part).** Day 1, ~8 min: (1) new island, day 1, unbroken, ~6 min: Dot reaches the wood Rakko told it of (16:06:02 in the logs), carries, shapes, fits the ninth piece (16:11:12), and the after; (2) dusk, three pieces of ~40 s with the hour shown, from before the sun is down to the end of colour, one of them the whole island. Day 2, ~4 min: (3) grown island, Rakko's afternoon with rule C switched on at 15:00: an empty bout at D, the way, the other reef, the catch, in two or three pieces with the hour shown. The whole takes 12 min of island time, so it cannot run unbroken in 4.
The 9-minute chain plus Rakko plus a dusk never fitted in 8 min of real time; an edited 8 min would have shown a pace the live page cannot have.
First run unpainted and find the span; with the after-hold the chain may not come again as logged, so then choose another span and say how many hours were looked through. Cut only by the storyteller itself: no hand editing inside a part. Tell with it: start island, hours searched, no minds, two prototypes and when the memory was switched on, no sound, and that judging, hesitation and care are not in it yet.
**Numbers for stage 1 come from an unpainted run of at least 6 h, not from the chosen 12 minutes.**

**Appear-in-sight danger:** `eco/unseen.ts` judges from today's camera, not from the rig. Add the drawn camera's frame as a second "in sight" test, or keep the drone within the same view. Must be done before anything goes public.

**Checks:** existing `scripts/{cam2,director,live-director,fleet-director,sights}-check.ts`, `docs/check-frames.md`; the life-guard fingerprint with the flag on (part B off) = off; part B on: the same life with camera on and off, the drone's path held the same (fact 7); new `scripts/story-check.ts` on `days/out/*.jsonl.gz` (lock, appointments, no A-B-A-B, forbidden inputs); shot log to the table of section 6.

## 5. Later stages

**Stage 2, small true repairs (days; science).**
- Reef rule C for good, with a new source of need beside it (tide, season, unequal reefs); diary line when leaving a reef; more seeds, 5 days, new island and typhoon.
- `checkThought` (`brain.ts`): cut long text, drop extra keys, drop only an unknown option id if one valid stays. Still refuse unreadable replies. The records keep only "form not usable" (280 of 283), not why: log the reason first; how many can be saved is unknown.
- `tell` / `give` go to where the friend is likely to be, and give up early (214 of 250 fail [M]).
- Deed lengths [J, s]: gather 3.5 → 8-20; place 7 → 25-50; pile 3 → 8-15; give 2.5 → 12-25; harvest 8 → 20-40; reef 8 → 30-40 (`l.2059-2104`, `1798-1860`, `2919`). Matching parts in `acting/`. Science corrects, then 5-day runs.
- After-hold for all four. `une`: fact 6, by the owner's answer. Fireside: change of side during the talk, faces of those who listen, fire, hands, the dark behind; one speaker's line must not block it. Last fire line cleared after its time (5,221 s [M]). Shell laying broken off 198 times in 2 days [M]: find the loop.

**Longer deeds are partly for the eye.** Say so, and keep them honest: same on and off air, with their cost in time and body.

**Stage 3, the matter (about a week; science).** One standing want on the grown island already here (mending the roof after real wind and rain): in two lives of a day nothing there changed by one piece, and waiting for stage 4 would leave the feeling in place. Talk at the fire takes up matters and answers what was said. `matter.ts`; `observe()` (`l.1884`) adds what a friend's body shows, sky, sea and changed places, by range, light and sight line; strong notice stops 2-6 s, at most one in ~90 s; `weigh` 2-12 s from a real score gap or a real wait, never from dice; options scored by learnt values (`agent/values.ts` exists) so the gap is real; mind's reply:
`{ matter, because, do: id[], rather_than, stop_if, say? }` — given: body, 3 matters with tries, friends as last seen, sky, 3-5 own episodes, ≤ 14 options with own record. The body looks at `rather_than` and `do[0]` while weighing. Talk takes up a matter; `scene2` `two`; contact sounds from acting's contacts (`audio.ts`: I found no foot or work sounds, read in part).
**Stage 4.** HABIT and options for `kame` and `lantern` (only `rakko` and `dot` have them, `l.2151`), minds on (`config.ts`), one-at-a-time queue, 120 a day for all; bottom rig; the "nothing appears" rule at the cut under water; wear and mending by real weather; season's work; night.
**Stage 5.** Whole days watched; sail; the crossing filmed (resident hidden at sea today, `l.3898`); the kept frames over four weeks.

**Cost.** Unit price in the old journals: $14.21 / 839 = $0.017 a call over all days, $0.013 from 10/26; both hold the diary posts and the models of the time [M]. Trial 1 on the live page: 146 calls (Sonnet 75, Haiku 71), 563k in, 71k out in 16.7 h = about $0.009 a call at `config.ts` prices if tokens split evenly [calculated], about 210 calls a day for **two**.
120 × 30 × 150 yen: 7,000-9,200 yen a month; × 1.5 for longer questions 10,500-13,800. Journal posts and anything else on the same 15,000 come on top. Prices and the rate are assumptions; check against a bill.
120 for four is ~30 each, one thought in half an hour awake, against ~105 each in trial 1. The owner's rule also says not to save so hard that it gets dull (`CLAUDE.md`). So stop by yen, not by count, and raise to ~180 once the true price allows (at $0.009 × 1.5: ~11,000 yen; at $0.017 × 1.5 it would be over). Inner words on screen: 3 an hour at most, not 4-6.

**Kept:** cam2's search, seeing-past and light; scene2; fleet and drone beneath; bubbles; look 2 and acting; clock; ADR 0004-0007, 0010 §5-6; the logs. **Replaced:** `rank()` and `TURN_S/P1_HOLD/REST_MAX/WORK_TURN/ALT_S` (`director.ts:38-39, 72-84`), sights' clock, `skyCamPose` round and dawn (`main.ts:405-425`). **Removed after acceptance:** 35 s alternation, the round, status/trial/next on the picture. Update `docs/look-camera.md` when merged.
**Science reviews:** all of 2-4 touching residents, world, saves, clock or body cost, acting where deed time changes; stage 1 part B before it goes to main.
**Never touch:** clock, tide, astronomy, weather and growth rates.

## 6. Judging

By eye first: 10 min, no text or sound, to someone new. What did each want? Did it get it? Where do they live? Then: stop before three outcomes, "what will it do?"; four moving silhouettes, "who?"; "was anything arranged for you?"; ten random 5-min starts, 7 wanted on. The owner: at which second does the unease remain?

| | today [M] | stage 1 | 3-4 |
|---|---|---|---|
| taken-up deeds, 15 s before to end of after | not counted | 85 % | 90 % |
| all land deeds whole (ceiling 70-76 %; read beside the row above, which can be met by taking up few) | 34 % of deeds, start and end | 45 % | 55 % |
| land shots on the way | 72 % | < 40 % | < 30 % |
| same-distance neighbours | 179 / 228 | < 15 % | < 10 % |
| face or hands, time | about none in own shots | ≥ 12 % | 15-25 % |
| gaze turn followed by what is seen | not counted | ≥ 50 % | ≥ 60 % |
| island, sea, sky as subject | 3.7 % at most, by timetable | 15 % | 20-25 % |
| whole island in frame | never | 1 an hour | ≥ 1 an hour |
| same two pictures alternating | 10 of 17 cuts at noon | 0 | 0 |
| rig waits in vain | - | report | < 15 % |
| Rakko cold a day (grown, habit) | 5.1 / 3.4 by seed | 0.9 / 1.7 (rule C) | ≤ 1 |
| next bout at a reef just found empty | 124 of 130 | 0 of 6 | ~0 |
| near another outside the ring | 0-7 % | - | 12-20 % |
| replies lost to form | 34 % | - | < 5 % |
| life, camera on = off (same drone path) | not measured here | same | same |
Guard: pieces a day, food, sleep, battery stay in the calibrated bounds. Holds: same distribution on and off air. All targets are [J]. Do not steer by "something happens" share, cut count, or face shown alone.

## 7. Risks and what was not looked at
- Mannerism of the seven beats; a camera always first looks scripted (keep the waits in vain); slower economy; close faults (feet, hands through wood); bareness offshore; popping at the reef; care staying rare with homes 200-400 m apart; minds answering in one formula.
- Not looked at: motion of any new picture; real minds; storm, season change; sound; phones; English page; speed on a real machine; cost of the wider search; cause of the blue wedge; whether `reef:sea` is ever chosen with the reason known.
- The hour in `design-ja.md` is an example composed of possible events. It is set on day 1 of a new island (island June, real mid-October, sunset 18:15 [calculated]): by habit the hut is done by noon of day 2, so day 2 could not have held it. Weather and tide were not checked.
- Not mended here, for the builders: `eco/unseen.ts` and the rig; whether the after-hold and longer deeds break the calibrated days; whether seven beats become a habit of their own.


## 8. The owner's decisions, 2026-12-31 (they bind every stage; where they differ from the text above, they win)
1. Text: fine as long as it is not a nuisance. So text is NOT all taken away: quiet and brief, only when it changes. What a creature is about (the trial / matter line) may stand small for a few seconds when a new thread begins and its result once at the end; name with it; chapter and way on change. Nothing stands always but the AI notice and the small date. Never over a face, hands or the thing looked at; no camera number, no "thinking", no list of what comes next.
2. Shots 4 s to 2 min, up to the face: yes.
3. Sights by light, not by clock; no noon round: yes. (Photos the residents took are shown at the fire or in "today's island".)
4. One AI budget of 15,000 yen a month shared by all four, hard cap: yes.
5. Large changes within the first four public weeks: allowed.
6. With the sail rigged, the far isle can be reached: yes. How far is for science to say.
7. Night (built in stage 4; replaces D24, no small window): one picture only. The night island leads: stars, moonlit sea, the dark island from offshore, Lantern's small light moving in it. When Lantern takes something up (stars, tide marks, notebook) go to it and stay to the end. Now and then the sleepers' breath, the reef by night, Rakko if it wakes; at dawn the first one to rise. Quiet at base, slower changes than by day, about 2-3 high points a night, only from what truly happens (none is staged; a night without any is allowed). Nothing special asked for by the owner yet.
