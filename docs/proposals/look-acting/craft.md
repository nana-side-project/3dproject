# Craft: how to bring the four to life at 5 to 20 m

How to act, for whoever writes the drivers. What each resident really feels or does is another part's work; here are the techniques, the order to build them in, and how to add them without touching the island's decisions.

Marks: **[ran]** worked out by running `craft-test.mjs` beside this file. **[read]** seen in the code or the cited source. **[judged]** animator's judgement: a starting value to tune by eye. Nothing here was watched in motion on the island, and nothing was timed on the streaming PC.

Paths: `src/...` is `REPO/src/...`. `cast/...` and `sunB/...` are in `WORK/`.

## 1. In short

1. At 10 m a head is about 20 to 35 pixels wide and an eye 4 to 5. **The body acts; the face only confirms.** Work first on feet, hands, weight and where the whole head points.
2. **The feet are the biggest fault today.** Dot's bearing foot slides 24 cm over the ground in each 45 cm step [ran, from `src/robots/models.ts:137,159`]. Lantern alone has planted feet (`models.ts:375`), and only when going straight.
3. **The hands are the next.** What is picked up lies on the ground until the task ends and then appears in the arms (`src/robots/residents.ts:2799`, `:4281`). The hand must be on the thing while it is still the world's, and the thing must travel with the hand once it is the resident's.
4. The world already tells the model almost enough: act, time in it, progress, target of the gaze, distance walked, beats of talk (`models.ts:10`). Seven more fields, all read only, are enough for everything below (section 4).
5. It is cheap: about 0.03 to 0.05 ms of sums an update for all four on this machine [ran, added up], no new draw calls, no skinning.
6. There are **six traps** where drawing would change the island (section 3). The worst: Dot's and Kamemaru's blinks take numbers from the island's shared dice, so "improving" them changes the residents' lives.

## 2. What can be seen

A 1080-line picture, pixels per metre [ran]:

| | 5 m | 10 m | 15 m | 20 m |
|---|---|---|---|---|
| usual lens, 70 degrees (`src/main.ts:131`) | 154 | 77 | 51 | 39 |
| 50 degrees (a proposal in `light-weight/PLAN.md`) | 232 | 116 | 77 | 58 |

| Thing (size) | at 5 m | at 10 m | at 20 m | So |
|---|---|---|---|---|
| Dot's eye (7 cm) | 11 px | 5 | 3 | a blink reads to about 10 m |
| Lantern's ring (22 cm) | 34 | 17 | 9 | **the best face at a distance**: its size, light and direction read to 20 m |
| Rakko's eye (about 5 cm) | 8 | 4 | 2 | reads near only; use head, arms, body |
| Kamemaru's eye (about 6 cm) | 10 | 5 | 2 | as Dot |
| A nod of 0.24 rad (Dot today, `models.ts:206`): front edge moves about 7 cm | 11 | 5 | 3 | lost at 20 m |

Working rules [judged]:

- **Main gesture: 15 cm or 25 degrees of something large, or a changed outline.** Below 6 px of travel, do not count on it being seen.
- **Hold it.** At 30 pictures a second a pose needs 4 to 6 frames of stillness to be read. Small robots that never stop moving look nervous, not alive.
- **Test: fill the resident with black at 15 m and hide the object.** Can you say what it is doing? If not, change the pose, not the detail.
- Do not make acting larger when the camera is far. The camera cuts between lenses, so the size would jump, and it would make a resident's pose depend on the viewer. Design for 12 m, check at 5.

## 3. Traps: where drawing would change the island

1. **The shared dice in the blink.** Dot draws one number a blink and two a glance (`models.ts:191,193`); Kamemaru one a blink (`src/robots/creatures.ts:628`; kept in `cast/kamemaru/src/kame.js`). The residents' choices use the same `Math.random`. **Keep these three draws, with the same timers and order, and use or ignore what they give.** Rakko and Lantern draw none and must go on drawing none. (These draws already happen only when the camera is within 160 m, `residents.ts:4246`: the lives already depend a little on where the viewer looks. Removing that is a separate decision, not for the acting.)
2. **Making any three.js thing draws 4 numbers** for its id; a mesh with geometry and material 12 [ran, `three/src/math/MathUtils.js:17`]. Skeletons and animation clips too. Make nothing while running. What is made at loading must go through the guard of the branch `look/fingerprint`. Vectors, quaternions and matrices are free.
3. **A photograph keeps the eye's place.** `sense()` reads the drawn `eye` when the camera is near (`residents.ts:4158-4165`), and the photo record stores it (`:2920-2922`). So any change of head pose alters a saved number. Either ease the head to today's pose during the task `photo`, or keep a plain copy of today's `eye` sums for the record. **Someone must decide.**
4. **The body's size is measured from the model at birth** (`residents.ts:1304-1316`), and it decides the paths. New limbs or a new rest pose change it. Write the four old boxes down as constants before any new model goes in.
5. **Shared beats.** `craftBeat` also times Dot's shavings, which draw numbers (`residents.ts:4753-4757`). Its stroke count must stay the same function of `elapsed` and `key`. Reshape the motion between the strokes, not the strokes.
6. **Telling the outcome too early.** Rakko's dive already knows its catch when it begins (`residents.ts:1656`); the island shows it only after 80% (`:4263`). A driver must be given only what the resident knows by then. The same for work that will fail. The acting must react to a result, never foreshadow it.

Also: Kamemaru's `performance.now()` height wave (`residents.ts:3472`) and the `eye` node carry straight into the resident's own-view camera (`main.ts:3820`), so head jitter there becomes camera shake. Keep head noise under half a degree, and check with `tools/lab/pov.cjs`.

**How to prove it:** run the same seed with the old and new drivers, with the camera near, and compare the fingerprint of saves and the number of `Math.random` calls. Both must be equal.

## 4. What the world should hand over

`Pose` (`models.ts:10`) gains these, all copies, all optional, so the gallery still works:

| Field | From | For |
|---|---|---|
| `ground(x, z)` | `G` (`residents.ts:742`) | feet, hands on the ground. Call it once a footfall, not every frame |
| `at` | place and turn of the thing worked on, in the world | hands, gaze |
| `left` | `tk.dur - tk.t` when arrived | finishing gestures that end in time |
| `togo`, `turn` | metres to the goal, and the direction of the next bend of `r.path` | looking and leaning into a bend; slowing the upper body before a stop |
| `load` | kind of what it holds, and its two grip points (`grip` in the kit) | hands, weight |
| `state` | battery, wear; hunger, sleepiness; for the drained look | timing, posture (section 7) |
| `event` | kind and age in seconds of what has just really happened (piece fitted, dive empty, object gone, storm called) | reactions |

`t` is seconds since the page opened plus a number of its own, so two residents never move in step. `dt` is at most 0.05 (`main.ts:3757`).

When it comes back into view, or `t` has jumped by more than 0.25 s: set springs, feet and hands to their goals at once. The island has the same rule for distance walked (`residents.ts:4268`).

## 5. Ranked techniques

Order = life gained at 5 to 20 m for the work. Costs are one resident, one update, this machine, Node [ran], or added up from those.

| # | Technique | Gain far off | Work | Cost |
|---|---|---|---|---|
| 1 | Feet that stay where they are put | very high | medium | 2 to 5 µs |
| 2 | Hands on the thing; the thing goes with the hand | very high | large | 3 to 4 µs |
| 3 | Whole-body weight: lift, carry, put down, strike | very high | medium | under 1 µs |
| 4 | Gaze leads, body follows | high | small | under 1 µs |
| 5 | Springs with settling in place of plain easing | high | small | 0.05 to 0.07 µs each |
| 6 | Preparing and reacting to the result | high | medium | none |
| 7 | Timing as character | high | small once 1 to 5 are in | none |
| 8 | Layers: talk, look and react while working | medium to high | medium | under 1 µs |
| 9 | Resting without a loop; breathing | medium | small | 0.12 µs a noise |
| 10 | Soft parts that trail: antenna, scarf, sprout, tail | medium | small | 0.1 µs |
| 11 | Blinking tied to looking | low far, high near | small | none |
| 12 | Finger closing, fur stretch, sand marks | near only | later | - |

### 5.1 Feet that stay where they are put

A foot has two states. **Down:** its place in the *world* is stored and does not change. **Up:** it moves from where it left to where the hip will be in the middle of the next step. The leg is then bent to reach it. This is the idea of planted footprints in Johansen's thesis on walking over any ground.

`class Foot` in `craft-test.mjs` does it in 15 lines: along a curve, a bearing foot moved 0.0 mm [ran]. It keeps the island's own distance walked (`stride`), so speed and place do not change; **only the length of a step changes.** Today's lengths cannot be kept with feet on the ground:

| | Speed (`residents.ts:189`) | A full cycle today | Proposed [judged from leg length] | Steps |
|---|---|---|---|---|
| Dot | 0.60 m/s | 0.90 m | 0.44 to 0.48 | 2.6 a second: a quick, eager patter |
| Lantern | 0.80 | 0.60 | keep | keep; lock in the world for turning |
| Rakko | 0.35 | 0.44 | 0.24 to 0.28 | waddle, 1.3 cycles a second |
| Kamemaru | 0.22 | 1.00 | 0.42 to 0.50 | one heave every 2 s |

- New Dot's leg is 21 cm from hip to ankle [ran], and the hip is 20 cm above the ankle. Standing tall it can hardly step at all. Drop the hips 1 to 1.5 cm when walking, and let the heel come up and the foot roll over the toe at the end of the step.
- If Dot's legs are made longer, as `survey-bodies.md` beside this file proposes, use about 0.6 m a cycle instead: calmer, and worth it. **Longer legs come before any tuning of the walk.**
- Dot's walk: hips drop as the weight arrives and rise over the standing foot (2 cm), sway 1.5 cm over that foot, shoulders turn against the hips by 6 degrees. That sway is what makes him heavy.
- Kamemaru moves both fore-flippers together; that is the real green turtle's crawl, as its even track shows. The island moves him smoothly, but a turtle goes heave, rest, heave. Let the shell run ahead of and behind the island's point by up to 5 cm inside each heave, zero on average. **This is a small drawn offset: ask before using it.**
- Turning on the spot: step length follows the *speed of the hip*, not the heading, or feet reach forward for nothing.
- On slopes and steps: one height for each footfall. Body height = the lowest foot's reach, eased 0.08 s. Tilt the body by 40% of the slope, the feet by all of it.
- The pier's deck lifts the root at once (`G`, `residents.ts:742-747`). Let the drawn body catch up in 0.2 s, feet first.

**Two-bone reach.** `twoBone()` in `craft-test.mjs` takes any bone offsets (the new models' bones are not straight down: Dot's shin starts at `[.011,-.092,.043]`), a target and the side the knee points to. Error inside the reach: 1e-16 m; no dice drawn; 1.2 µs a limb [ran]. Three details that prevent the usual ugliness:

- A fixed knee direction from the character, not from the current pose, or the knee flips when the leg is straight (Holden says the same).
- The last 6% of the reach is eased, so the knee never snaps straight. Asked for 20.5 cm of 21, it gives 0.2 cm less [ran].
- If the target is out of reach, move the *body* (drop the hips, lean) before stretching the arm. People do so, and it is the lean that reads at 15 m.

The joints must be plain nodes in the file (all four are). No skinning is needed.

### 5.2 Hands on things

For every kind of carry, one record: two grip points on the object, where it rides (chest, tray, paws), how wide the arms are. The kit already asks for `grip` anchors (`wt-kit/art/RULES.md`, "Anchors").

A pick-up, on the island's clock (a log: 3.5 s of `pick`, then `carry` begins and the resident sets off):

| Time | Hands and thing | Body |
|---|---|---|
| 0 to 0.4 | loose | looks at it, weight back a little |
| 0.4 to 1.1 | travel to 3 cm short of the grips, opening | hips down and back, feet planted |
| 1.1 to 1.5 | close on the grips. From here the hands' target is the **thing**, in the world | |
| 2.3 to 3.4 | a first try: hands pull, the thing does not move yet | arms straighten, hips drop 2 cm, chest leans back: **weight is seen here** |
| `carry`, 0 to 0.8 | the thing keeps the world place it had and closes the gap to the chest | knees first, then back; head last |

- **Hand-over of the thing without a jump:** when the owner changes, note the difference between where it was and where it should be, and let only that difference fade (half-life 0.10 s). This is inertialization (Bollo; Holden). Use it for held things, tools appearing, and changes of act.
- The held thing swaps instantly at places like `residents.ts:2799`. The item in the world is hidden and `held` shown in the same update, so the noted difference makes it one movement.
- Rakko already lays each paw on its side of the food (`cast/rakko/src/rakko.ts`, `holdFood`): the right idea, take it as the pattern. Lantern carries on its slate-tray: let the box dip toward the thing, the tray slide under it, two front legs bend. Kamemaru has no hand and is mostly given nothing to carry; anything drawn in front of him must rest against his chest or be pushed.
- Tools: the *tool head* has the target (nail, trunk, soil), and the arm is found from it, with the second hand on the handle. Bend the blow so that the head arrives in the middle of the piece.

### 5.3 Weight

Viewers judge weight mainly by **how long the lift takes, above all its beginning** (Hamilton and others: lifts played at 75 to 125% of 0.88 s were judged lighter or heavier). So:

- Light thing (shell): lift starts at once, 0.35 s, one hand rises above its place and comes back.
- Heavy thing (log, stone): 0.3 s in which only the body moves, then 0.8 s of rise, starting slowly, no overshoot.
- Carrying: body leans against the load (Dot 6 to 8 degrees back), steps wider by 2 cm, less sway of the arms, the load itself swings 0.1 s late. Head free to look.
- Putting down: knees first; the thing slows just before the ground; hands stay 0.2 s, then let go; the body **rises** a little too high and settles. The relief is the most human moment of the whole job.
- Striking: raise 40%, still 10%, fall 12% and speeding up, recoil and rest. Move the hips first, then shoulder, then hand, each 0.05 s later. At contact stop dead for 2 frames; send the shock into head and antenna.

The speed of walking stays the island's. Weight is shown by the pose and by the kind of thing only: show no extra weight because something is wet, hollow or poor inside. That would tell what they have not found out.

### 5.4 Gaze leads

In daily work the eyes reach a thing 0.5 to 1 s before the hand, and leave for the next thing before the hand is done (Foulsham's review of Land and Hayhoe). For a sudden sight the eyes go first and the head 20 to 50 ms after; for an expected one the head starts about 0.1 s earlier than the eyes; head turns begin at shifts above 10 to 20 degrees (Ruhland and others).

- **Today it is the wrong way round.** Dot's eyes follow the already-smoothed head angle with a second smoothing (`models.ts:194`), so they arrive last. Drive eyes from the raw target.
- Order for Dot: eyes 0 s, head 0.05, chest 0.15 (a third of the angle), feet when above 40 degrees. Half-lives 0.03, 0.09, 0.16 s.
- Lantern: dot of the eye, then box, then legs shift. Kamemaru: head slowly, body never. Rakko: nose and head together, quickly; the whole front of the body follows.
- At 15 m a turn of the head reads, eyes do not. So for anything that matters turn the head at least 20 degrees, and add chest.
- At walking bends use `turn`: head into the bend 0.4 s before the body.
- At work: tool, then a glance to where the next piece goes 0.4 s before the hand stops, and back.
- Do not stare. After 3 to 6 s on another's face, look aside at something real (the fire, the hands, the sea) for 1 s, except in a line's first second. The target list is already real (`chooseLook`, `residents.ts:3397`); choose among those only. Tilt the head up or down to the other's true height.

### 5.5 Springs

`x += (goal - x) * dt * rate` starts at full speed and creeps in: soft, weightless, the same for everybody. Three tools, all exact, so the same at 60, 30 or 7 steps [ran]:

- **Even spring** (no overshoot; half-life 0.05 to 0.3 s): heads, bodies, heavy things.
- **Bouncy spring** (frequency 1.5 to 4 a second, damping 0.4 to 0.7): light and hanging things, light robots settling. At damping 0.45 it goes 20% too far, once [ran].
- **Fading difference** (5.2): changes of act.

Turns of several joints: springs on angles, clamped by the joint's limit, are enough here; no quaternion springs needed. A resident that stops should show it: feed the *change* of its walking speed into the chest (lean 4 to 8 degrees forward, back, still). The island starts and stops at once (`move`, `residents.ts:3250`, `:3298`), so this is what hides it.

### 5.6 Preparing, and reacting to the result

In a study of 273 viewers, a robot that showed forethought before acting was found more appealing and approachable, and people were surer of what it was doing (5.69 against 5.20 on the scale). One that reacted to success or failure was judged smarter and more confident (Takayama, Dooley and Ju). It did *not* make people name the action correctly more often, so the pose must do that.

The acting cannot delay the island. But preparation fits in:

- **Known in advance:** blows and strokes (a fixed schedule), the end of a task (`left`), bends (`turn`), arrival (`togo`). Prepare the last 0.5 s of a task: slow down, look along the finished thing.
- **Not known (a sudden start):** a counter-move of 0.12 s *while* the feet already go: chest back and down 3 cm, then forward. Small and fast; it still reads as intention.
- **Before touching:** a stop of 0.2 s with the gaze on the thing. This one pause is worth more than any later flourish.
- **After:** success, 0.6 to 1.0 s: look at the thing, let go, rise, one small sign of its own (section 6). Failure, 1.0 to 1.5 s: stillness for 0.4 s with the gaze on the empty place, a small drop of the body, look to where it might be, go on. Upper body only, as the island may already be walking it away.
- Not every time. Choose from `hk(key, n)` (`models.ts:21`): a full reaction one time in three, a small one otherwise.

### 5.7 Timing as character

Speeding up is read as arousal; curves and speed together carry some of pleasant or unpleasant, and the kind of body made no difference (Saerbeck and Bartneck). So the four can differ by timing alone, without inventing feelings. All values [judged]:

| | Dot | Lantern | Rakko | Kamemaru |
|---|---|---|---|---|
| In a word | earnest, a little too quick | careful, looks before it steps | nimble, handles everything | unhurried, one thing at a time |
| Delay before reacting | 0.15 s | 0.35 | 0.08 | 0.9 |
| Half-life of head | 0.09 | 0.18 | 0.06 | 0.45 |
| Overshoot | 10 to 15%, once | none | 5%, fast | none |
| Holds at the end of a move | 0.3 s | 0.8 | 0.15 | 1.5 |
| Path of a move | straight, then a correction | level arcs | small round loops | one long arc |
| At rest | shifts weight, checks hands | box still, eye travels | paws never quite still | still; breath only |
| Large sign for far off | whole body bobs, antenna whips | box tilts, ring swells once | rises on its haunches | neck out long, or drawn in |
| Must not | mouth acting beyond the small bar | nod like a head | mouth, cheeks | brows, smile, quick blink |

Today's delays for the nod (`talkBeat`: Dot 0.7 s, Rakko 0.6, Lantern 1.1, Kamemaru 1.3) already follow this order. Keep them.

Kamemaru's straight face is the strongest comic and moving thing you have: **never soften it.** Put feeling in how long he looks, and that he turns his whole neck to do so.

### 5.8 Layers

One finished pose, built up in a fixed order each update:

1. **Ground**: legs, hip height, from `stride` and feet.
2. **Act**: spine, arms, tool or hand targets, from `act`, `task`, `elapsed`, `k`.
3. **Load**: arms replaced, lean added.
4. **Gaze**: eyes, head, some chest. Limited by the act: at the moment of a blow 0.4, asleep 0.
5. **Talk and reaction**: added to head and chest, and one arm only if that hand is free.
6. **State**: scales timing and posture (section 7).
7. **Breath, trailing parts, blink.**
8. **Reach**: two-bone for legs and arms last, so hands and feet stay right whatever the layers above did.

Layers write to one plain list of numbers (about 25), not to the nodes; springs run on that list; then the nodes are set once. This is Perlin's *Improv* idea (small actions in groups, the front ones covering the back ones), and it lets every new gesture work while carrying or walking. Today each act writes the arms alone in one long `if` (`models.ts:163-183`), so nobody can greet with a log in the arms.

A free-hand rule: with both hands full, greet by lifting the chin and the load; with one full, wave the other; Lantern dips the box; Kamemaru raises his head and holds it.

Ready clips with `AnimationMixer` are not needed. They would bring fixed loops, files, and blending work, and the acts must bend to real targets anyway.

### 5.9 Resting without a loop

- No plain `sin(t)`: today's idles have constant rhythms (`Math.sin(t * 0.7)`, `models.ts:197`). Use smooth noise (`n1` in `craft-test.mjs`, 0.12 µs, no dice), two layers, about 0.15 and 0.4 a second, small.
- **Mostly still, sometimes a small deed.** Time is cut into spells of 6 to 20 s whose length and content come from `hk(seed, n)`. Never the same twice running: take `n`-th of a shuffled list. Four to six deeds each are enough. Game animators give the same advice: keep quirks out of the base loop, since repeats of a quirk are noticed first.
- A deed must be about something real: look at its own hand that has just worked, the joint that is worn (when `wear` is up), wind on the antenna, the fire, rain on the shell. No yawns unless `sleepy` is up.
- Shift of weight every 8 to 15 s: hips 2 cm over one foot, the other heel eases. On its own it takes away the look of a statue.
- **Breathing** belongs to the two animals. Rakko: chest 2 to 3% every 3 s, faster for 20 s after a dive; asleep slower and deeper. Kamemaru ashore: long stillness, then one visible breath, neck out and throat down; in the water only when the island says `breathe`. For the robots use working signs already theirs: Lantern's ring, Dot's antenna light.

### 5.10 Trailing parts

Antenna tip, kelp ends, sprout, tail, held grass: one bouncy spring each on two angles, driven by the acceleration of the part they sit on, plus the island's wind if handed over. Each layer 0.05 to 0.1 s behind the last. Limit the drive when the resident is set down elsewhere (section 4). One spring a part is enough at 5 m; no chains, no cloth.

### 5.11 Blinks

- People blink about 14 times a minute at rest, less when reading, more when talking, in irregular intervals, and often just as the gaze shifts (Ruhland and others; Doughty as cited in PMC3156585). Copy the pattern, not the number: more when talking, none during a blow, one with every head turn above 25 degrees, two in a row now and then.
- Shut 0.06 s, closed 0.04, open 0.12. At 30 pictures a second that is 6 frames; anything shorter may be missed.
- Dot and Kamemaru: keep the old timers as they are (trap 1), and add the blinks with a gaze shift from `hk`.
- Rakko's blink is `sin(t * 0.8 + 1) > 0.985` (`creatures.ts:277`): exactly every 7.9 s for ever. Replace with `hk`.
- Kamemaru: slow, 0.5 s, rare. I found no measured blink rate for sea turtles; this is character, not fact.
- Half-shut lids are the one near-view sign of sleepiness for the animals. Tie them to `sleepy`.

## 6. Parts the whole band shares

Twelve building blocks cover nearly all tasks in `residents.ts`; each resident has its own way for each. Build these, not eighty animations:

look, reach, take hold, lift, walk with, put down, strike, push and draw (plane, saw, rub), press and tie, scoop and pour, hold out and receive, step back and judge.

Two must be made **together for two bodies**: hold out and receive (`give`, `show`), and talk. The giver's hands stay until the receiver's have closed; both look at the thing, then at each other. The island changes the owner in one moment (`residents.ts:2972`), so the fading difference does the passing.

## 7. State shown by timing

Only from numbers the world holds. Change them slowly (over 30 s or more), and keep the resident readable at both ends [judged]:

| Real state | Shown as |
|---|---|
| battery low (robots) | longer holds, head 5 to 10 degrees lower, fewer deeds; Dot's antenna light slower |
| wear (rain, storm) | small stick and catch at one joint, more settling. The slowness itself is already the island's |
| hunger (animals) | more looking toward the water or the bed, fewer deeds at rest |
| sleepiness | lids, slower half-lives (up to 1.6 times), head sinks and comes back |
| rough sea, storm | lower, wider stance; gaze to the sea |
| trust in another's word (`residents.ts:3592`) | how long the look at that speaker is held, how early the nod comes. Not affection |

`survey-state.md` beside this file lists the states and the project's decision that residents have no moods. Where the two differ, it wins.

Not allowed: fear, love, sadness as labels; joy at something not yet known; a "clever" look before a finding. If a gesture cannot name its number or event, leave it out.

## 8. Cost

On this machine, Node, 200,000 runs each [ran]: even spring 0.07 µs, bouncy 0.05, noise 0.12, two-bone 1.2, world matrices of 30 parts 3.5.

One Dot: 4 limbs, 30 springs, 10 noises, one matrix pass: about 5 + 2 + 1 + 3.5 = 12 µs. Lantern the same. All four: about 0.04 ms an update, 60 updates a second. **Added up, not measured in the browser**; the budget in `light-weight/PLAN.md` is 10 ms of CPU a picture. Watch these instead:

- Making vectors in `update` (garbage). Make them once at the top.
- `ground()` every frame for every foot. Once a footfall, and once in the middle of the swing.
- Extra `updateMatrixWorld` passes. One before hands reach into the world; the renderer does its own.
- The nearest level only: beyond about 25 m skip fingers, breath, trailing parts, blinks. Keep feet, load and gaze. The island already stops all acting beyond 160 m.
- Nothing here adds a draw call. Eight kelp or finger parts of their own would.

## 9. Order of work

1. Pin the six traps with a test: same seed, same number of dice, same saves. Freeze the body boxes.
2. The list of numbers and its springs (5.5, 5.8), today's acts moved over with no visible change.
3. Feet for Dot and Rakko; world lock for Lantern; Kamemaru's shorter heave.
4. One full job for one resident: **Dot fetches a log and fits it at the hut.** Gaze, preparation, hands, weight, relief. Show the owner a 20 s film from 10 m before going on.
5. The same blocks for the others, giving between two, then talk while working.
6. Rest, trailing parts, blinks.
7. State.

## 10. How to judge

- Black figure at 15 m, sound off, five people: "What is it doing? What is it holding? Is it heavy?"
- All four as plain boxes doing the same reach: can you tell who is who by the timing?
- Film at 30 pictures a second. Mark any foot that moves while down; any hand more than 1 cm from its grip.
- Three minutes of rest without cuts: note every movement seen twice.
- Freeze any picture: is the pose balanced, the middle of the body over the feet, unless it is moving?
- Own-view camera of each: no shake.

## 11. Doubts

- The step lengths, delays and angles are my starting values.
- With today's sample legs, feet on the ground make Dot take 2.6 steps a second, as his legs are short and his speed is fixed. It should look eager; it may look hasty. Only a film can tell.
- The new models' paws and shoulders were still being changed. Rakko's and Kamemaru's shoulders do not stretch, so large reaches may open seams: Kamemaru's `FEATURES.md` reports a hard crease at the end of a stroke.
- Rakko's land walk: sources only call sea otters clumsy on land. I found no measured gait.
- Human findings on gaze, weight and blinks are applied here to a robot and to animals.

## Sources

Read in the paper or page itself:

- Takayama, Dooley, Ju 2011, *Expressing Thought*: https://www.wendyju.com/publications/151r-takayama.pdf
- Hamilton and others 2005, *Kinematic cues in perceptual weight judgement*: https://www.antoniahamilton.com/HamiltonJoyceFlanaganFrithWolpert_PsyRes2005.pdf
- Ruhland and others 2015, *A Review of Eye Gaze in Virtual Agents*: https://diglib.eg.org/xmlui/handle/10.1111/cgf12603
- Saerbeck, Bartneck 2010, *Attribution of Affect to Robot Motion*: https://www.bartneck.de/publications/2010/perceptionAffectElicitedRobotMotion/
- Foulsham, review of gaze in natural tasks: https://pmc.ncbi.nlm.nih.gov/articles/PMC4330286
- Perlin, Goldberg 1996, *Improv*: https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/perlin96.pdf
- Holden, springs: https://theorangeduck.com/page/spring-roll-call and two-joint reach: https://theorangeduck.com/page/simple-two-joint
- Blinking (14 a minute at rest, citing Doughty 2001): https://pmc.ncbi.nlm.nih.gov/articles/PMC3156585

Contents list or summary only:

- Johansen 2009, walking on uneven ground: https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf
- Bollo 2018, inertialization: https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions
- Rosen 2014, few keys and procedural motion: https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach
- Resting poses in games: https://www.gamesradar.com/deceptively-complex-art-doing-nothing-standing-around
- Green turtle's even track: https://sccf.org/2023/07/26/loggerhead-versus-green-sea-turtles/

No known character or film was used as a model for a movement. All of the code in `craft-test.mjs` is written for this.
