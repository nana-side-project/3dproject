# Rakko and Kamemaru: every movement and act in the game today

What this is: a survey for the new bodies' acting. Nothing in the repo was changed.
Short names: **C** = `src/robots/creatures.ts`, **R** = `src/robots/residents.ts`, **B** = `src/robots/body.ts`, **M** = `src/robots/models.ts`, **I** = `src/robots/items.ts`; new drivers: **nR** = `cast/rakko/src/rakko.ts`, **nK** = `cast/kamemaru/src/kame.js` (both still being worked on by others; read on 24 Dec).
Marks: *(read)* from the code; *(run)* measured by running today's models without drawing (`survey-animals-probe.mts` beside this file); *(seen)* from existing stills; *(judged)* my opinion. No act was watched in motion.

## 0. The ten things that matter most

1. **Nothing is held.** Rakko's shell, stone or 0.77 m log hangs from a point 4 cm above the sand under its chest while both forepaws walk (*run*). The pose never says that something is held: `Pose` has no `holding` (M:10-20, R:4277). The new driver closes the paws only for `eat`, `work`, `demo`, admire and show (nR, the `holdFood` call), so carrying is still empty-pawed.
2. **Building in the sea is drawn as cracking a clam.** `post`, `nest` and `ledge` are `work` in water, and every wet `work` is "on its back, hitting a clam on the chest stone" (C:172, C:190, C:266). There is no clam in its paws, and the log or sea stone it brought hangs in the middle of it.
3. **Fetching a sea stone never leaves the surface.** Only `forage` sets `under` (R:3843; reset at R:3767). `seastone` uses the `dive` act for 30-50 s with `under` 0, so Rakko points its nose down, then gropes "along the bottom", at the top of water 0.8-5 m deep. At the end a stone is in its paws.
4. **Kamemaru rises to breathe without one flipper stroke.** Only `swim` moves the flippers (C:610, C:617). Measured sweep while rising: 0.0 degrees; swimming: 69 degrees (*run*). It goes up 1.2-5 m in 14 s like a balloon. For the first half of the way up and the last half of the way down it is still in the grazing or sleeping pose in mid-water (`breathe` only when `up > 0.5`, R:3848).
5. **Kamemaru "swims the lagoon" on the spot** for 200-500 s: having arrived, it stays in place while `act` stays `swim` (R:1780, R:3816), so it strokes at full strength and goes nowhere.
6. **The water's edge is a switch, not a passage.** `act` becomes `swim` in the frame the ground is less than 5 cm above the water (R:3456, R:3772). Rakko's forelegs jump 74-98 degrees in one frame (*run*); Kamemaru, crawling along the bottom in water shallower than itself, is drawn swimming with 13 cm of its belly inside the sand (*run*: lowest point -0.132 m).
7. **Forelegs snap at nearly every change of act** (Rakko, *run*, one frame at 60/s): swim to walk 98, float to sleep 106, eat to dive 90, dive to eat 83, sit to walk 42 degrees. The arm angle is set, never eased (C:235-257).
8. **Feet slide.** Rakko's forepaw travels 0.115 m on the ground while the body covers 0.22 m (*run*; stride 0.44 m, C:166). About half of every step is a slide.
9. **Two animals' whole state is invisible.** Hunger, sleepiness, a chill, a weak dive, a rough sea, a caught or missed meal: the world knows all of these; the model is told none of them (section 5).
10. **Expression is too small for a stream.** At a 70 degree view and 1080 lines, 1 m is about 77 px at 10 m, 154 at 5 m, 39 at 20 m. Rakko's blink is about 2 px at 10 m; the only sign that it speaks, a 0.14 rad lift of the head for under a second (C:230, M:26-29), moves the nose 2-3 px. Act with the whole body line, head height, paws against the pale belly, feet in the air. The face is only for close shots.

## 1. Rakko: acts

Land speed 0.35 m/s, swim 0.9 m/s, scale 1.2 (R:192). It lies at the still water's top, not on the drawn waves (R:3455-3461). It leans with no slope ashore (only yaw: R:4249). A task counts as reached within 0.6 m (R:3250): **the thing is up to 0.6 m ahead of the root, while the paws rest at 0.25 m. The missing 0.3 m must come from the act: a lean, a stretch, one last paw step of the drawn body.**

| act (task) | when, how long | object: where held or touched | drawn now | what looks wrong | what the sim offers |
|---|---|---|---|---|---|
| **walk** ashore | on the way to any land task (R:3772) | none | diagonal swing of the forepaws 0.5 rad, body bob 2 cm, head level, hind feet paddle (C:214, C:242, C:261) | feet slide; no roll of the big seat, tail dead; no slope; same walk full or starving | `stride`, `walk`, `look` (a point 3 s ahead on its path), slope from the ground map |
| **carry** shell / log / stone | after collect, gather, seastone, to the pile, Dot, pier or stone heap | `hand` at height 0.04 m; log 0.77 m across under the chest | exactly the walk | item grazes or cuts the sand (stone, log), paws ignore it, no weight | `r.holding` (not in the pose) |
| **swim** travelling | any wet task on the way | item stays at `hand` under the chest | belly down, feet stroke together, forepaws tucked, tail wave (C:193, C:255, C:260-263) | always belly down, always at the surface; a carried log hangs below | `walk`, distance left, `holding`, turn rate |
| **collect** a shell | 3 s; idle habit or own choice (R:1820, R:2058) | shell on the sand up to 0.6 m ahead; `tk.data.x,z` is its exact place | stop, nose down 0.3-0.9 s, right paw at 1.0, left at 1.6, drawn in 2.4-2.9 (C:225, C:237) | paws close on air: the shell lies on the sand until 3.0 s, then is suddenly at the chest (R:2990-2992) | exact spot; the moment of taking is fixed at `dur` |
| **gather** a log | 3.5 s (R:1729, R:2009) | log 0.85 m x its own size | generic `pick`: head down, both forelegs -0.6 rad (C:219, C:242) | none of the shell's stages (only `collect` and `pile` are staged, C:180); log pops into place | as above; `ry`, `s` of the log |
| **give** to Dot | walks up to 1.2 m, 2.5 s (R:2052, R:3756, R:2969-2978) | the log | generic `pick`: nose to the ground | hands over by looking at its feet; the log jumps 1 m into Dot's arms at the end | the other's place; both turn to face; `hand-over` line follows |
| **pile** a shell | 3 s, at its own heap beside home (R:1354, R:2997) | shell to the next place on the heap (known: `pileAt(n)`) | paws put down to 1.5 s, one nudge at 1.7-2.3 s (C:238), nose down | good idea; but the shell stays at `hand` until 3.0 s, so the nudge pushes nothing; it lands elsewhere | the next place, the count |
| **stonedrop** | 3 s, stone heap on the beach (R:1147, R:3112) | sea stone 0.26 m (0.31 as held) | generic `pick` | no weight, no set-down | heap count |
| **show** a find | 5.5 s, only when it has no mind of its own; the menu no longer offers it (R:1917, R:2993, R:3392) | shell held out at chest | up on its haunches, offer 0.4-1.1 s, back 4.3-5.2 s, look down at 2.6 s (C:184, C:228, C:240) | best staged act there is, but practically unused; its parts suit **give** | `shownBy`, partner's place |
| **admire** | **never**: no code makes this task (only read at R:3433, C:181) | - | - | dead branch | - |
| **photo, say, tell, ask answer** | 1.5-3 s `look`/stand (R:2046-2056) | whatever it holds; no camera is drawn | stands; its cracking stone appears on the sand under its belly | see "stone" below | `look` target only in talk; for `photo` the body turns (R:3818) |
| **wander, idle** | 20-90 s (R:1822, R:2085) | none | stands, head swings +-0.35 rad on a clock (C:221) | long dead stand on all fours; no breath, no sniff, no sit | `glance` at others every 8-25 s (R:3437) |
| **sit** at the gathering | 8.85-9.5 h and 18.9-21 h, up to 2 h (R:303, R:506-511, R:3672) | what it held on arrival | cat-like sit, paws together, breathing torso (C:185-216, C:241) | the only act with breath; two hours with one clock-driven sway | who speaks, fire lit or not (R:440), `beat` |
| **dive** for food (`forage`) | 35-75 s, x0.6 when weak (R:1656); up to 10 a meal, or 4 empty (R:2902, R:2910) | food in paws from 80% on (R:4263) | nose down 60 degrees to 12% (4-9 s); level; one paw probes at a time, pause and look round every 5.4 s; nose up 60 degrees from 86% (C:197, C:224, C:243-247; *run*) | best sequence in the game. Missing: the arch of the back that starts it, feet leaving the water last, fur bubbles, tucking food under the arm, urgency when weak; it stays in one spot on the bottom | `k`, `under`, `data.prey` and `data.weak` **known from the start** (must not show before 80%), patch contents |
| **eat** urchin / crab | urchin 50-100 s, crab 70-130 s (R:2899) | on the chest, to the mouth every 2.9 s | on its back, food turns on a clock, jaw 9 rad/s (C:218, C:251, C:269-271) | a metronome for up to 130 s; the crab is eaten like the urchin; food vanishes whole at the end; no crumbs, no roll to clean the chest. The jaw is under fur, so chewing cannot be seen | `elapsed`, `key`, `food`, how full it is |
| **crack a clam** (`work` + clam) | 60-120 s (R:2899) | clam on the stone on its chest | 6.2 s rounds: 2-3 blows 0.55 s apart, look, turn, mouth, chew (C:172-177, C:249, C:272) | good. The blow is small (0.45 rad, 5 cm); shell never opens; in the new body the paws only touch the stone's edge (cast FEATURES, "Known weak points") | `elapsed`, `key` |
| **groom** | after eating 60-150 s; by habit 90-200 s; `shiver` 600-1200 s (R:1650, R:1817, R:1625) | its own fur | rocks +-63 degrees on its back, both paws rubbing at one speed (C:201, C:253; *run* 117-243 degrees) | "rolling over and over" is in the comment, but it never goes round; one rhythm for everything, and a chill looks the same as a wash | `task` (`groom` or `shiver`), `elapsed`, what it ate |
| **float** | 300-600 s (R:1816) | its stone lies on its chest | on its back, bob 1.2 cm, feet move, head swings (C:201, C:205, C:254) | paws on chest and still head: a log for 10 minutes; ignores waves | sea roughness `roughK` (R:487), nest shelter (R:1076) |
| **nap, sleep, doze** | nap 600-1500 s, night 21.5-5.8 h, doze 900-1800 s (R:1555, R:1612, R:1667, R:2041) | none | paws over the eyes, eyes shut, slow bob (C:250, C:277) | no drifting off, no waking; paws arrive in one frame; dozing off by accident looks like a planned nap | `sleepy` falling, `task`, `elapsed`, `dur` |
| **post** (pier) | 8 s (R:1725, R:3001) | log, then it flies to its place (`launch`, R:357) | clam cracking on its back (*run*: roll 179, stone shown) | see top list | the post's exact place (R:716-731) |
| **nest / ledge** | 6 s each, 10 and 6 stones (R:1145-1146) | sea stone, at the surface | clam cracking on its back | it never goes down to put it | place of the next stone |
| **seastone** | 30-50 s (R:1143) | stone appears at the end | bottom search, at the surface | see top list | water depth, `elapsed` |
| **talk** | 2.4 s + 0.09 s a character per line (R:3586) | keeps what it holds | ashore stands; afloat on its back; head lifts at the start of a line, nods 0.6 s after another's (C:230) | speaking and silence look alike after 0.85 s; no approach, no leave-taking | `beat`, partner, bond stage, first meeting or not |
| **recheck** | 1.6 s before going back to work (R:3682-3684) | none | stands or floats, looks at the place | good hook for "where was I" | `mo.why`, `mo.look` |
| **fumble** | sleepiness > 0.75 while walking with something (R:1615-1620) | the thing is on the ground at once | nothing drawn | it simply is not carried any more | the event; the place |

**Its stone.** Shown whenever the act is `idle`, `float` or `look`, ashore too (C:266): on land a flat stone lies on the sand under its belly (*run*: -0.1 to 6 cm), and goes when it walks. The new body keeps the rule (joint at -.150). Real otters keep it in the armpit pouch; so should it.

## 2. Kamemaru: acts

Land 0.22 m/s, swim 0.6 m/s, both x0.6 when hunger > 0.8 (R:190, R:3298). No `hand`: held things hang at (0, 0.5, 0.27) (R:1297).

| act (task) | when, how long | object | drawn now | what looks wrong | what the sim offers |
|---|---|---|---|---|---|
| **crawl** | any land task, also to the gathering near the hut | - | both fore-flippers together, one heave a metre = 4.5 s; hind flippers in turn; body lifts 4 cm (C:588, C:614-620) | glides at one even speed though it only pushes half the time; old model pushed on the wrong half (new driver mended it); no breath stops, no sand moved, no slope ashore (slope only on the bottom, R:4251) | `stride`, slope, `hunger` (slow = tired) |
| **swim** travelling | any wet task on the way | - | both fore-flippers like wings, 3.9 s a beat, 1.2 m under the top (C:614, R:3472) | beat is on the clock, not the speed; never banks; never breathes on a long way | speed, turn rate, height change |
| **swim** the lagoon | 200-500 s (R:1780) | fish it identifies | same, on the spot | see top list | next fish near (`nearFish`, only used while grazing, R:3853) |
| **graze** | 2400-4200 s, a breath every 420 s (R:1694, R:3846) | seagrass, no blades drawn in its beak | mouthfuls of 4-8 s: look to the next patch, neck down, 2-4 tugs, head up to swallow (C:593-606, C:621-623) | the best act it has. The body never moves to a new patch in up to 70 min; flippers never brace or sweep; `elapsed` restarts after every breath and fish | `elapsed`, `key`, grass left in the bed, hunger falling, `data.empty` |
| **watch a fish** | 5-15 s, then 120-300 s none (R:3853-3866) | fish within 6-10 m | grazing stops; body tips up 17 degrees (*run*), as for a breath; head follows | body rears off the sand because `look` in water counts as "up" (C:613); only the neck should rise | `r.seen` (name, place, how long) |
| **breathe** | 46 s in each 420: up 14 s, top 18 s, down 12 s (R:3847) | - | nose up 17 degrees; on the surface one head lift of about 2 s (C:608-609, C:622) | no strokes, wrong pose in mid-water, one breath in 18 s and then a wait; no puff of spray | `bottom`; direction of travel is not given, but follows from its change |
| **sleep** by night | tasks of 1800 s, 21.5-5.8 h (R:1676) | under its ledge once found (R:1063) | on the bottom, eyes shut, head down, flippers down (C:611-623) | the breath is set for every 2400 s, and each task ends at 1800 s, so **it never comes up all night**, although the status line speaks of breaths (R:4057). Timing is the simulation's: to be reported, not acted round | `bottom`, swell |
| **shelter** in a typhoon | until it is over (R:3691) | - | asleep **at the surface** with its head out: only `graze` and `sleep` go down (R:3844) | the comment says animals keep low. Again a matter for the simulation | - |
| **bask** | 300-600 s, 10-16.5 h (R:1698); `rest` when starving 5400-9000 s (R:1682) | - | eyes shut, neck low (C:617-622) | stillness is right, but with no breath at all it reads as a stopped model; starving looks the same as sunning | `data.why` = sleepy, task `rest`, sun |
| **sit** at the gathering | as Rakko | - | shell let down 2 cm, head up (C:612, C:619, C:625) | hardly differs from standing | `beat`, fire, `stage` |
| **watch the sea / survey / inspect** | 300-600, 60-120, 120-300 s (R:1722, R:1735, R:1779) | pier line; the sea | stands, neck swings on a clock (C:623) | `survey` is its one job in the common work and nothing is measured | pier place and piles (R:716-731) |
| **find** a sea find | 6 s, first come of all without a mind (R:1711, R:3007) | coconut, pumice, bone or sea bean on the sand, up to 0.6 m ahead: that is under its chin | nothing: `pick` is not known to it | then the thing stands on nothing at 0.5 m over the shell's front (shell there 0.37 m): sea bean floats 10 cm up, bone stands on end | `drift.x,z`, kind |
| **carry, shelve** | to the shelf by the hut, 4 s `work` (R:2489) | same | plain crawl, then stands | shelf board is at 0.55 m, its beak at about 0.2 m | place on the shelf |
| **talk** | as Rakko; nod after 1.3 s (C:625) | - | one small nod | fits it; too small beyond 5 m | `beat` |

## 3. Between water and land (both)

*(read)* The swimmer plans a way through the edge (R:3257). Speed changes from land to swim where the ground is less than 10 cm above the water (R:3297), act and `wet` at 5 cm. Rakko's height then follows the water's top, with the body easing from 0.18 m above to about 5 cm below in roughly a second; in water shallower than its body it is therefore partly in the sand. Kamemaru's height is handled with care in the world (crawls on the bottom until the water is as deep as it is tall, then lifts over 30 cm more at 0.5 m/s at most, R:3463-3484), but the model only gets `wet: true`, so it swims in ankle-deep water.

**One number mends both: water depth over the ground at its feet, in body heights.** 0 to 0.3: wade or crawl, belly lifted; 0.3 to 1: half afloat, feet still touching (Rakko: forepaws walk, hind feet begin to trail; Kamemaru: ends of the flippers still press the sand); over 1: swim. The simulation has it (`h`, `W` in `placeY`); it only needs to be told to the model. After coming out: Rakko's real shake or paw-wipe, Kamemaru's stop with its head up for a breath. Both start at a moment the world holds (`wet` went false).

## 4. What real animals do

| point | real | today | source |
|---|---|---|---|
| Otter at the surface | travels on its back, paddling with the hind feet, tail helping; about 1.5 km/h (0.4 m/s) | always belly down at 0.9 m/s | [1] [2] |
| Otter in a hurry or under water | belly down, body waves up and down with both hind feet together; steady surface swimming only below 0.80 m/s, steady underwater 0.60-1.39 m/s | belly-down stroke right for its speed; at 0.9 m/s a real one would be **under** the surface, coming up now and then | [3] [4] |
| Dive | mostly 1-2 min, or 52-90 s; food goes into the loose skin under the forelegs, paws stay free | 35-75 s: fits; no pouch | [5] [2] [6] |
| Cracking | shell held between **both** paws, pressed from each side, struck fast and repeatedly until it gives, then teeth; then it eats on its back and **rolls to drop the bits** | 2-3 blows in a fixed 6.2 s round, no roll | [7] |
| Grooming | 11-48% of the day; squeezes water out, combs with claws, blows air into the fur, twists and rolls, beats the water with its feet; massages the fur after diving | one rub | [8] [9] [10] |
| Resting | on its back, head, arms and feet in the air | paws on chest, feet slightly up | [6] |
| Ashore | slow, clumsy, seldom more than a few metres from water; opposite fore and hind feet move together | diagonal swing is right; clumsiness missing. (The island's Rakko goes further inland by the owner's design) | [5] [6] [11] |
| Turtle swimming | beat 4.2 s; down 20%, sweep 19%, recovery 19%, up 28%, recovery 14% | 3.9 s: right; plain sine without the sweep and the rests | [12] |
| Turtle turning | uneven flippers; the inner one steers or brakes | none | [13] |
| Turtle crawling | fore-flippers together, on land as in water | right | [14] |
| Turtle feeding | presses flippers on the bottom to pull, holds food with both, sweeps one against it | head only | [15] |
| Turtle basking | almost still; **one breath every 219 s on average (50-635), the head lifted, often to one side; it moves right after a breath**; throws sand on its shell when hot | still, no breath | [16] |
| Turtle's neck and limbs | cannot be drawn into the shell | "drawn in asleep" exists only in the unused realistic turtle (C:382) | [17] |

Not found in a reliable source: blows per second when cracking; how long a turtle breath at the surface takes; whether its hind flippers move together or in turn when crawling; rests between crawling strokes. Do not state these as fact.

Sources: [1] https://aquariumofpacific.org/onlinelearningcenter/species/southern_sea_otter · [2] https://seaworld.org/animals/all-about/otters/adaptations/ · [3] Williams 1989 (abstract, via search) https://link.springer.com/doi/10.1007/BF00616753 · [4] Fish (via search) https://health-sciences.wcupa.edu/sciences-mathematics/biology/fFish/documents/2000PBZ-PlatToWhale.pdf · [5] https://www.adfg.alaska.gov/index.cfm?adfg=seaotter.main · [6] https://www.montereybayaquarium.org/animals/animals-a-to-z/sea-otter · [7] Haslam 2019 https://pmc.ncbi.nlm.nih.gov/articles/PMC6418163/ · [8] https://seaworld.org/animals/all-about/otters/behavior/ · [9] (via search) https://whc.vetmed.ucdavis.edu/node/1111 · [10] (via search) https://www.ifaw.org/uk/animals/sea-otters · [11] Tarasoff, thesis (via search) https://escholarship.mcgill.ca/downloads/4j03d056k · [12] https://pmc.ncbi.nlm.nih.gov/articles/PMC9622894 · [13] (via search) https://academic.oup.com/iob/article/8/1/obag017/8661871 · [14] (via search; file not opened) https://repository.kulib.kyoto-u.ac.jp/dspace/bitstream/2433/185127/1/13thseastar_059.pdf · [15] Fujii 2018 https://pmc.ncbi.nlm.nih.gov/articles/PMC5878658 · [16] 1977 field report, French Frigate Shoals (read in the original) https://swfsc-publications.fisheries.noaa.gov/publications/CR/1985/8595.PDF · [17] https://seaworld.org/animals/all-about/sea-turtles/adaptations/
"Via search" = I read the search tool's extract, not the page.

## 5. State the world holds and the model is not told

The pose today: act, walk, night, wet, k, food, stride, look, key, elapsed, task, bottom, beat (R:4277). All of the following can be read without changing a decision, a draw or a save.

| to add to the pose | where it is | honest use |
|---|---|---|
| `holding` | R `r.holding` | grip, weight, three-legged walk, swim on its back with the thing on the chest |
| `depth` (water over the ground, body heights) | `placeY`, R:3453-3484 | wading, half afloat, landing |
| `rise` (own height change, m/s) and `turn` (rad/s) | differences of `pos.y`, `head` | strokes going up, glide going down, banking, steering flipper |
| `slope` ahead and across | ground map, as already done on the bottom (R:4251-4256) | body follows the beach |
| `at` (the object's place in its own frame) | `task.data.x,z`, `pileAt(n)`, `posts[n]`, next nest stone | paws and nose go to the real spot |
| `dur` | `task.dur` | put-down and take exactly at the end; waking before the end |
| `hunger`, `sleepy` | R `r.hunger`, `r.sleepy`; marks in B: weak .75, cold .92, slow .8, stuck .95, fumble .75, doze .93 | slower head, lower carriage, droop of the lids, long blinks, yawning only as a body sign |
| `rough` | `roughK()` x `shelterK(r)` (R:487, R:1076) | rides and braces in swell, calm inside its ring of stones |
| `weak`, `got` | `task.data.weak`; `prey` **only once k > 0.8** | tired start of a weak dive; empty paws looked at when it comes up with nothing |
| `ev` (the last thing that happened to it, and seconds since) | `troubled()` kinds weak, cold, stuck, fumble, doze (R:1596); taken, laid down, given, received, dive empty | the short true reactions below |
| `other` (who, how far, what it is doing), `meet` (0 = first time) | `r.talk`, `bonds.stage`, `showTo` | approach, facing, parting |

**Limits.** `prey` and `weak` are drawn when the dive starts (R:1653-1656): the body must not know before it reaches the food. A dropped or lost thing shows only what happened (stop, look at the empty paws, look at the ground). No joy, sulk or thanks is held by the world, so none is played; bodily state and attention are. Bonds are counts of meetings and what paid, not love. Sand thrown on the shell when hot would show viewers that sand cools: leave it out or ask the owner. Kamemaru keeps its deadpan: everything through neck height, neck tilt, lids, flippers, shell attitude and the sprout. Rakko has no mouth: nose, head angle, paws, body roll, ears, whiskers, feet.

## 6. What to build, in order of worth

All durations fit inside today's spells (*judged*).

1. **Hold and carry.** Rakko ashore: shell pressed to the chest under one forearm, a three-legged hobble (the other three keep the stride); log gripped across the chest with both forearms, walking half raised on the hind feet in short steps, the seat swinging; stone hugged low with a stop every few strides. If the raised walk fails at 0.35 m/s, drag the log under one arm. Afloat: on its back, thing on the chest, paddling with the feet. Body numbers stay as they are, measured at rest (R:1307-1316).
2. **Take and lay down by contact.** The hands arrive at the object's real place, the visible thing moves with them, and the world's change falls on the last frame (`dur`). Collect: sniff, one paw pats, both close, up to the nose, turned once. Pile: lay, let go, nudge, a look along the heap. Give: **show**'s haunches and held-out paws, let go only as Dot's arms close.
3. **Own acts for sea work.** `post`: upright in the water, both arms round the post, pushes down three times. `nest`/`ledge`: tips over the stone, only the seat and feet above water, comes up and looks. `seastone`: needs `under`; ask the simulation side, since camera and "eye" read `pos.y`. Without it, draw a tail-up search that is honest at the surface.
4. **Ease every joint, and give each change its own passage**: roll over, look round, arch and dive, come up and shake the head, roll onto the back, food on the chest. Today's roll onto the back (114 degrees after 1 s, *run*) is a good length.
5. **Water's edge** with `depth` (section 3).
6. **Kamemaru's breath as one act**: head up from the grass, looks to the light, flippers press off, 2-3 strokes, glide, head out, breath, look round, tips over, glides down with flippers held out, settles in a small cloud of sand. Ashore, a head lift every 1 to 4 minutes, and its small movements just after.
7. **Stillness that lives**: breathing for both in every pose (today only Rakko's sit), one weight shift or paw change per 10-20 s picked by `key`, never one endless sine.
8. **Meals with a course**: urchin bitten open and scooped; crab legs first, held away from the face, then the shell; clam harder blows when `elapsed` grows, then open. The food gets smaller. After each, one full roll to clean the chest; the grooming that follows goes cheeks, forearms, belly, feet, with rolls right round.
9. **Body state across all acts**: hungry = lower and quicker head, nose searching; sleepy = slow lids, head sinks and catches itself; chilled (`shiver`) = curled tight, fast small rubs, feet out of the water; weak dive = second try to get under; Kamemaru starving (`rest`) = chin on the sand, one flipper left behind, against basking with neck out long.
10. **Meeting**: head up at 14 m (already chosen by the glance), stop, face, near; first meeting: Rakko rises on its haunches, Kamemaru stretches its neck and holds for 2 s. While speaking: Rakko's whole chest rises and one paw moves; Kamemaru's neck goes up for the whole line and comes down at its end. Listening: head tilt held, one nod.

**Read at distance** (70 degrees, 1080 lines; the camera's angle varies): Rakko on all fours is 32 px high at 10 m, sitting 71 px; Kamemaru 42 px. A gesture under 7 cm is under 5 px at 10 m. So a sign meant for 10 m must move at least 10 cm or change the outline: up on the haunches, feet out of the water, paws dark on the pale belly, neck up 10 cm, body roll.

**Cost**: all of this is joints and a few numbers, no new pictures. Sand puff, drips, ripples and bubbles are extra draws and belong under the budget in `light-weight/PLAN.md`; none exists for the residents in residents.ts today.

## 7. For the simulation side (not for acting)

- `seastone`, `nest`, `ledge`: `under` stays 0. - Kamemaru's sleep breath can never come (2400 s against tasks of 1800 s). - `shelter` leaves it asleep at the surface. - Arrived in `swim`, it does not move for 200-500 s. - `admire` is dead code, `show` nearly so. - Kamemaru cannot carry a stone (R:1054) but does carry sea finds to a shelf higher than its head.
- Until it has its nest or ledge, each night's sleep is cut into tasks (Rakko 1200 s, Kamemaru 1800 s) at a newly drawn place, so it wakes and swims off two or three times an hour (R:1667, R:1676).
Each changes positions or timing, so each needs the owner's word first.
