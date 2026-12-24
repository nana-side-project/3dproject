# What inner state can honestly drive expression and gesture

Read from the code of `REPO` at dd15c79. Nothing was run. Times worked out from constants are marked (calc).
R = `src/robots/residents.ts`, M = `src/robots/models.ts`, C = `src/robots/creatures.ts`, B = `src/robots/body.ts`, A = `src/robots/agent/agent.ts`.

## 1. In short

1. **There is no mood in the world, and the project has decided there shall be none.** No field holds joy, sadness, fear, loneliness or comfort. The owner's decisions of 2026-10-04 (`docs/adr/0004-resident-agency.md:124-126`, `:133-136`) say a resident may only show world values, purposes, guesses and results, and "no acting human" at all; `src/journal/write.ts:26` lists the banned feeling words. The new wish (rich expression, empathy) fits if every gesture is a *body or attention* sign of a held value. Smiles, tears, hearts, trembling with fear do not fit. If the owner wants those too, that is a change of a written decision: ask, do not assume.
2. **The world holds far more than the bodies show.** The model is told only act, task name, progress, look target, speaking or listening, night, wet, what is eaten (`M:10-20`, passed at `R:4277`). It is never told hunger, sleepiness, charge, wear, a result, a guess, thinking, a storm, a refusal or trust. A starving otter and a full one are drawn alike.
3. **The live screen makes it worse.** The small numbers ("+5 おなか", "落とした") go into `#bubbles` (`R:4327`), and `#bubbles` is hidden on the live page (`src/live/live.css:11`). There, hunger is only words in the status line. The body is the missing channel.
4. **The richest honest sources**: attention (what it looks at), thinking, results, sleepiness and hunger, wear, the meaning of what is being said.
5. **Seven places where today's picture already says something untrue** (section 4).

## 2. The states

"Drawn" = visible in the body today. Real time throughout; the island calendar runs 13.04 times as fast (`src/world/island-time.ts:10`), so 1 island hour = 4 min 36 s.

### Body

| State | Where | Who | How it changes | Drawn today | Honest sign | A lie |
|---|---|---|---|---|---|---|
| Hunger 0..1 | `R:218`, rates `B:34-38`, `R:3639`; own mark `learn.eatAt` `B:69-72` | animals | continuous. Full to "eat now" (0.5) Rakko about 2.4 h idle, 1.1 h diving; Kamemaru (0.45) about 5.8 h (calc). Falls at a step when a meal ends: `R:2907` by 0.12-0.2; grazing slowly `R:3646` | **no**. Status words only (`R:4296`), Kamemaru 0.6 speed over 0.8 (`R:3298`) | over its own mark: quicker looks toward the food place *if that is its task*, shorter pauses, slower limbs; once eaten, licking paws, a slow blink | belly clutching, begging, sadness; "delicious" (no taste exists); any sign before its own mark |
| Weak dives (hunger > 0.75) | `B:24`, `R:1644`, `data.weak` `R:1656` | Rakko | known to the world as the dive begins; told to it at the bout's end | shorter dive only | after surfacing: heavier breath, longer float. Only after | showing it knows before the dive ends |
| Chill (hunger > 0.92) | `R:1622-1625`, task `shiver` | Rakko | at most once in 40 min, lasts 10-20 min | drawn as plain grooming (`act 'groom'`) | whole body shiver between grooming strokes | shivering for cold weather or fear |
| Too hungry to move (> 0.95) | `R:1682`, task `rest`, act `bask` | Kamemaru | at most once in 6 h, lasts 1.5-2.5 h | **wrong**: contented basking, eyes shut (`C:611,629`) | flat, neck down on the sand, eyes open, slow blink | basking pose |
| Sleepiness 0..1 | `R:3641`, `B:37`; own mark `learn.sleepAt` | animals | awake: 0 to 0.65 in about 10 h; asleep: 1 to 0 in 2.5 h (calc) | **no** | over its mark: lids half down, slow long blinks, head sinking and catching, yawn (Kamemaru can open no mouth: a long neck stretch instead) | yawning by the clock at night; "bored"; any of it on the robots |
| Drops things (> 0.75) | `R:1615-1620` | animals | rare: about one in 4 min of carrying ashore while that sleepy | item vanishes from paws to sand | paws open, a stop, look down at the thing. `troubled` event is the cue | a clumsy drop as comedy without the event |
| Dozes off (> 0.93) | `R:1609-1612`, task `doze` | animals | rare, 15-30 min | as ordinary sleep | nodding, waking, nodding (first 5 s) | – |
| Own marks learnt | `B:81-95` | animals | a step of 0.04 a trouble, 0.01 back a day | no | none: too slow to act. Use only as the threshold for the two rows above | a "wiser" look |
| Charge 0..1 | `R:3634` | robots | idle in full day: empty to full 1.5 h; busy at night: full to empty 6 h (calc). Marks the world uses: 0.6 (sea crossing), 0.3 (Dot goes to charge `R:1708`), 0.1 (half speed `R:3298`) | **no** (half speed under 0.1) | under 0.3: Dot's tip lamp and eyes dimmer, blinks slower; Lantern's ring dimmer. Charging: panel turned to the sun, light coming up in steps with the value | tired, sad or sleepy robot; "power restored, happy"; light by night while the body says nothing of charge |
| Wear 0..1, stuck | `R:488-505`, levels at 0.3, 0.6, 0.9; slows `R:486`, work slows `R:3821` | robots | rises only in rain, wind over 10 m/s or a typhoon; 0 to 0.9 in under 52 min of typhoon, 0.9 to 0.6 in 28 min under a roof (calc). Level crossings are noted | speed only. **Arm rhythm at the bench does not slow** though the work does | over 0.3: small hitch at each joint, slower ease; over 0.6 stiff arc; stuck: creeping, joints half bent; level back to 0: one full stretch of each limb | wincing, pain; limping from a wound; showing water *inside* a part |
| Asleep | `R:1555` hours, `r.act === 'sleep'` | all | by the clock: 21:30-5:48; Lantern 10:00-16:30; animals nap | **yes**, all four | keep. Add settling and waking (2-3 s inside the act) | dreams, snore marks, twitching as if dreaming |
| Breath | `R:3846`, `act 'breathe'` | Kamemaru | every 7 min feeding, 40 min asleep | yes | keep; nostrils do not exist on the model | panting from effort |
| Heat / cool felt | `R:2614` words only | – | – | no | **leave undrawn**: words for the diary; the link of heat to the gauge is something Lantern may find for itself (`R:2670-2672`, `:2681`) | fanning, sweating, huddling |

### Mind

| State | Where | Who | How it changes | Drawn today | Honest sign | A lie |
|---|---|---|---|---|---|---|
| Really thinking (an answer is awaited) | `A:34`, `A:86-101`; `agentOf(r)?.thinking` | **Dot and Rakko only** (minds on: `src/robots/agent/config.ts:18-22`) | at turning points; at least 20 s (Dot) or 60 s (Rakko) apart; lasts up to 12 / 8 s | **no**: task `ponder` has act `look`, for which Dot has no pose. It "looks frozen": the owner's own finding R-021 | already designed: `docs/proposals/viewer-design-2026-10-16/screens/VOICE.md` section 5: Dot head down, hands still, a tilt every 4 s; Rakko on its back, paws together, turning slowly; Kamemaru neck up, slow blink; Lantern slow light, 3 s | gear marks, light bulb before an answer; the same pose when nothing is awaited (`R:2734` uses `ponder` for 1 s after a refusal by the world) |
| Why it stopped to think | `A:26`: 'はじめて見るもの' `A:56`, 'うまくいかなかった' `A:165`, '話を聞いた' `A:70`, asked `A:73`, storm `R:4120` | Dot, Rakko | at each turning point; **emptied as thinking begins** (`A:99`), so copy it the moment before | no | direction of the look: to the new thing, to its empty hands, to the one who told it | puzzlement with no cause |
| Goal and its kind | `A:119` self/asked/habit | Dot, Rakko | minutes to an hour | screen line only | on a new own goal: chin up, body turns to the way it will go | determination face; any sign for `habit` goals (not a trial: `A:136`) |
| Result of a try | `r.tried` `R:223`, set `R:2771`: confirmed, refuted, done, not-yet, steps-done, failed | Dot, Rakko | a few an hour at most | screen line for 12 s (`src/live/live.ts:292`); body nothing | done / confirmed: one firm nod, look back at the thing; refuted / failed: a stop of the hands, head tilt, look again at the place; not-yet: look at work, then on | triumph, fist, slump, shame. `steps-done` is **not** success (nothing was checked, `A:171-181`) |
| Any step's outcome | `Outcome` `src/robots/agent/types.ts:10`, `R:2739-2745` | Dot, Rakko (tasks with `opt`) | every few minutes | no | gone: looks at the empty spot, left and right; no way / blocked: looks along the obstacle; interrupted: lifts head to the cause (rain, storm, bedtime) | treating `interrupted` as failure |
| Guess "guessed / confirmed / refuted" | `A:125-132`, `types.ts:15-19` | Dot, Rakko | rare, hours to days | no | as result, once, at the time | looking sure of what is only a guess |
| Gauge guess: testing, held, doubted; alarm on | `R:202-203`, `R:590-674` | Lantern | a read every so often; alarm rare; judged a day of the island (1.8 h) after | no | at a reading: the eye dot on the gauge, still. Alarm: ring turned to the gauge, then to the sea. hit / miss note: one slow pulse; status change: longer | ring in warning red (says "danger" as fact); **any reaction to the storm or heat before Lantern's own note exists** |
| Swell guess | `village.swellGuess` `R:4586-4602` | Kamemaru | alarm at once on noticing a long swell; then right or wrong within 3.7 h | no | neck up, long still look out to sea at the notice | sensing a storm: it saw waves |
| First sight of a new kind of thing | `A:53-61` `struck` | Dot, Rakko | rare | it only stops | quick turn of head, a held look of 1.5 s, step toward if it goes | repeated "wow" at known kinds. **This is the only curiosity the world really holds** besides Lantern's `study.interest` (0..1, three star topics, `src/robots/lantern-study.ts:246,254`), which moves by 0.025 and only when the study is on: too slow to act |
| Trust in another's word | `R:3592`, `talkUse` `R:225,2199` | Dot, Rakko | a step when told something true or false | no | how long it holds its look on that speaker, how early it nods. Subtle | friendship, affection, dislike |

### Work and hands

| State | Where | How it changes | Drawn today | Honest sign | A lie |
|---|---|---|---|---|---|
| Progress of the doing | `tk.t / tk.dur` as `k` `R:4262` | continuous | Dot's review, Rakko's dive | first and last tenth: look over the place, look at the thing made | effort growing toward the end |
| Finished piece | `done()` `R:2780`; Dot stands back `R:2861-2865` (4 in 10, at most every 3 min) | minutes | yes for Dot (`review`): the best acting there is now | same idea, short, for the others, inside the time given | pride; clapping; "satisfied" is a word to drop from the nod |
| First of its kind on the island | `src/world/milestones.ts:7-32`, `R:1507-1512` | tens in all | screen card, no body | the one who did it: a longer look at it; others near who can see it: turn to look | group cheer. Those asleep, away or out of sight must not react |
| Watching over a process | task `lab` `R:4016`; seen things `R:2650-2665` | minutes | Lantern as plain work | lean in at each noted observation (boils, thickens, felt by touch) | reacting between observations, or to what is inside the pot. Run results are the world's until the run ends (`R:2690`) |
| Waiting for something | shelter `R:3661-3691`, `rest` for night `R:1791`, driftwood watch `R:1773` | minutes to hours | idle sway | look to what is awaited: the sky, the sea, the tideline; weight shift | impatience: nothing counts time as unpleasant |
| Held up on the way | `r.blocked`, `r.went` `R:233,3355,3787` | seconds; over 1.5 s the status says so, gives up at 20 s | stands still | looks at what blocks, one way and the other, takes half a step | anger |
| Footing being tried | `mo.probe` | Lantern, seconds | yes, good | keep | – |
| Idle | `task` null or `wander`, `look`, `float` | half a minute to minutes | clock sway on all four, a glance at one near every 8-25 s (`R:3437`) | keep small; vary by the seeded key | whistling, dancing, sighing |

### Others

| State | Where | How it changes | Drawn today | Honest sign | A lie |
|---|---|---|---|---|---|
| Speaking / listening | `beatOf` `R:3384`, `talkBeat` `M:26-29` | a line lasts 2.4 s and 0.09 s a letter (`R:3586`) | one bump 0.85 s at the start; one nod. Remarks outside a talk (ask, offer, refuse, hand over, warn) **get none**: `beatOf` needs `r.talk` or the fire (`R:3385`) | light small moves for the length of the line; listener held look | mouth moving on Rakko (no mouth) or Kamemaru (a straight line) |
| **What is meant by the line** | `Frame.act` `src/robots/lumau/frames.ts:11-65`: about 45 meanings | each line | no; the act is thrown away when the words are made (`R:4380`, `:4227`) | best new source: refuse / forbid = head side to side; accept, noted = nod; tell-where, warn = turn or point the right way; hand-over = both arms out; tell-measure = small spaced beats; dont-know = open hands; order shelter = quick, toward the roof; relay = glance to the one quoted | a gesture that adds warmth the words lack |
| Whom it speaks to | `r.talk`, frame's `to`, fire speaker | each line | gaze in talk and at the fire; not for remarks | look at `to`, then the thing | eye contact with one asleep |
| Asked, accepted, refused, kept, failed | `R:2218-2256`, `:2230`; reason `R:2091` | a few a day | words only | refusal carries its true reason: hungry, sleepy, hands full, does not know: show that one | sulking, guilt |
| Who is near | positions; meeting under 14 m, talk under 3.2 m, at least 25 min apart (`R:3599-3603`) | continuous | glance | head follows one passing within its own view (`FOV`, range 40 m by day, 12 m by night: `R:1840-1844`) | looking at one behind it, behind a trunk, or in the dark beyond 12 m |
| How far two have come | `bonds.stage` 0-5 `R:211,3559` | once a meeting | no. Dot waves whenever it speaks first, at any stage (`R:3584`) | at stage 0 a full wave and a longer look, later a small raise of the hand | hugs or closeness by stage: it counts exchanges, not liking |
| Gathering | `R:3668`, `circleMorning` | twice a day, 8:51-9:30 and 18:54-21:00 | seated, each in its own way; fire lit only 19:24-21:06 (`R:440`) | custom: seat, turn to speaker | warming hands, cosy sway: ADR 0004:135 says it is not for warmth or fun |
| Fish it follows | `r.seen` `R:3853-3866` | 5-15 s, every 2-5 min | yes (Kamemaru) | keep | wanting to eat it (it eats grass) |

### Weather

| State | Where | How it changes | Drawn today | Honest sign | A lie |
|---|---|---|---|---|---|
| Typhoon now | `storm()` `R:466` | hours; `R:4100-4130` | shelter task; animals drawn **asleep** | low, braced to the wind, eyes open; robots under a roof look out | **fear.** No value of fear exists; what is counted is lost work and food (`R:4120`) |
| Told or guessed that one may come | `village.prepKnown` `R:1212-1213`, `lanternAlarm()` `R:635` | hours | no | only those in `prepKnown` look to the sea or sky at their preparing work | anyone else uneasy; any reaction to the replayed record's future |
| Rain, wind | `wxNow`, `wetNow()` `R:484` | minutes | no | leaning into wind over 10 m/s, drops shaken off once under a roof; both are physics | dislike of rain |
| Rough sea | `roughK()` `R:487` | hours | animals nap in a quiet place `R:1668` | ride the waves | – |

## 3. Traps: things the code knows and the resident does not

- **The dive is decided before it starts.** `forage()` draws the prey at `R:1655` and keeps it in `task.data.prey`. The picture may use it only from k > 0.8, as `R:4263` does. No hopeful or let-down swimming before.
- `tk.failed`, `run.status`, food left in a patch or bed, pressure and temperature numbers, the coming weather, sealed-in water, cracks: world facts. A resident reacts at its diary line, note or `report`, not before.
- `task.kind` can hold another's cause: `shelter` has `data.rain`, `data.worn` or neither (typhoon). Read the cause, not the name.
- Lantern and Kamemaru have **no agent** (`R:2193`): no goal, result, trust or thinking. Never play "thinking" on them for it. Lantern's `think` is watching stars (`R:2873`); its real mind-like states are the gauge guess and its processes.
- Dot's purpose is given without a reason (`docs/adr/0006`:20). Do not act out a reason such as longing for the horizon.

## 4. Where today's picture is already untrue

1. Kamemaru too hungry to move: drawn basking, eyes shut (`R:1682`, `C:629`).
2. Animals in a typhoon: drawn asleep, while the status says they keep low (`R:3691`, `R:4014`). Their sleepiness does fall as in sleep, so eyes shut inside sleep hours is fine; outside them not.
3. Rakko's chill: plain grooming (`R:1625`), while the status in words says it warms itself (`R:4048`).
4. Dot and Rakko thinking: looks like stopping.
5. A worn robot at the bench: the work slows, the arms do not (`R:3821` against `mo.t` at `R:4273`, which runs at full speed).
6. Lantern's ring breathes at the same pace whatever it does, so its comment "breathes as it thinks" (`M:323`) reads as thought all day.
7. Dot's mouth widens when it waves (`M:195`): reads as a smile. Lines `C:526,560` speak of a "happy arc" and "little smile", but those faces are not the ones used.

## 5. What a driver would need, and must not touch

Add to `Pose`, filled at `R:4277`, never saved, never read back:
`hunger, sleepy` (with own marks), `charge, wear, stuck`, `thinking` (true only while an answer is awaited), `result {kind, age}`, `outcome {kind, age}`, `storm, wind {dir, speed}, rain, underRoof`, `say {act, age, length, to}`, `cause` (from `task.data`), `carrying`.

- **No time may be added.** A result comes as the task ends and the next begins at once. So reactions must be a layer over the next walk or work (head, eyes, ring), 0.6 to 2 s, not a stop.
- **Do not key anything on `elapsed` while pondering.** `ponder` is a new task every half second (`R:2731`), so `key` rises and `elapsed` returns to 0 each time (`R:4273`). Count from the first `ponder` frame instead.
- **Dice.** The bodies share `Math.random` with the world: today Dot draws at `M:191,193`, Kamemaru at `C:628`, idle glances at `R:3438`. Adding or removing one draw changes every later choice. New acting uses the seeded `variant(key, n)` (`M:21-23`). Rakko and Lantern draw none now; the new Kamemaru driver still draws once a blink, as the old one.
- Bodies are only moved within 160 m of the camera (`R:4246`), so an event can pass unseen: use its age, and skip it when old.
- One sign at a time, in this order: falling or held up; storm; sleep; speaking and listening; result; first sight; thinking; body level (hunger, sleep, charge, wear) as a slow tint on everything; idle.

## 6. What can be seen at 5 to 20 m

1080 lines, the live camera's usual 70 degrees (`src/main.ts:1383`): 154 px a metre at 5 m, 77 at 10 m, 39 at 20 m (calc). Sizes from today's models.

| Part | 5 m | 10 m | 20 m |
|---|---|---|---|
| Dot's head, 0.46 m wide | 71 px | 35 | 18 |
| Dot's eye, 7 cm | 11 | 5 | 3 |
| Lantern's ring, 22 cm | 34 | 17 | 8 |
| Rakko sitting up, 0.93 m | 143 | 71 | 36 |
| Kamemaru's cheek, 6 cm | 9 | 5 | 2 |

So eyes and lids carry to about 5-8 m only. From 10 m on, use the outline: head angle over 15 degrees, height of the body, arms away from the trunk, a stop in the walk, the brightness of Lantern's ring. Every state above needs one outline sign; the face only repeats it.

Outline tools by body: **Dot** head tilt and drop, arms, tip lamp, eye shape and brightness. **Lantern** height and tilt of the box, ring brightness and pace, eye dot, one raised foot. **Rakko** upright or down, head turn, paws, tail (the ears of the new model are not joints). **Kamemaru** neck length and angle, how flat it lies, flippers, lids; the sprout is ruled by wind and motion, so never by mood.

## 7. If only a few are done, in this order

1. Thinking, for Dot and Rakko (designed already, asked for by the owner).
2. The meaning of the line said, and gestures for remarks outside a talk.
3. Results and outcomes as a short layer.
4. Sleepy, hungry, low charge, worn: slow tint with one outline sign each.
5. Mend the seven untrue pictures.
6. Storm stance, wind lean, rain shaken off.
7. First sight, and looking at one passing.

Not checked: how often each really happens in a long run (no log was read), and how any of this looks in motion.
