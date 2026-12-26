# Dot and Lantern: every movement and act in the game today

Read from `REPO` at dd15c79. `R` = `src/robots/residents.ts`, `M` = `src/robots/models.ts`, `H` = `src/robots/house.ts`.
Marks: **[measured]** = today's `makeDot` posed off-screen by `measure.ts` in this folder, metres in Dot's own frame; **[calc]** = from the numbers in the code; everything else is read from the code. Nothing was watched on the running island. Frame rate not measured.

## 1. How an act reaches the body

| Step | Where | What it means for acting |
|---|---|---|
| A task has `kind, x, z, act, dur, t, arrived, data` | R:195 | Target, purpose and progress all exist |
| It walks there; "arrived" is anywhere within 0.6 m | R:3250 | It stops up to 0.6 m short of a point already outside the solid |
| At work: `walk = 0`, `act = task.act` | R:3816 | |
| Only fire, photo, review, watch/look, ask/give/tell and talk turn it to face something | R:3817-3820, 3757, 3582 | Bench, tree, plot, shelf, raft, hut slot: it works in the direction it walked in |
| **The result happens at the very end** (`done` when `t > dur`) | R:3869, 2780 | Everything pops at the last moment, after the acting |
| The model gets act, gait, night, wet, k (0..1), stride, look, key, elapsed, task kind, probe, beat | R:4277, M:10-20 | **Not passed: holding, target, progress of long work, battery, wear, weather, slope, outcome** |
| Lantern: `pick`, `hammer`, `chop`, `dig` are all turned into `work` | R:4261 | |
| Position: y of the ground, turned about y only | R:3459, 4249 | No tilt, no foot finds the ground |
| Models move only within 160 m of the camera | R:4246 | |

Who does what: only Dot and Rakko choose from the options list (`HABIT`, R:2106-2193), so husk, cord and sail work, though open to both robots (R:1998-2000), is in practice **Dot's**. Lantern goes by `decide` (R:1713-1811). Dot sleeps 21:30-5:48, Lantern 10:00-16:30 (R:1555). Lantern's star study (`study-*`) runs only with the `lanternStudy` option (R:316).

## 2. The causes behind most of it (mend these first)

1. **Hands do not reach the work.** Dot's hand is at most 0.52 forward and 0.94 up **[measured]**. The hut's beams are at 1.66 and its boards at 1.74 (R:334-338); the house's plates at 2.06, its ridge at 3.45 (H:49-50). Together with the 0.6 m stopping distance and no turning, contact is luck.
2. **Tools point the wrong way.** Aimed at the work, the hammer head is about 0.77 up in front of the face. The hoe head never gets below 0.57 above the ground, and the axe head never below 0.65 **[measured]**. Chop, dig and the unstaged swing run on the clock, not on `elapsed` (M:160): no first blow, no last blow, no contact. The left hand does not hold the shaft.
3. **One motion for everything.** `work` on Dot is always planing at a bench, `craftBeat` (M:154, 173-177). He "planes" the air to thatch, daub, lash, twist rope, haul the raft, lay stones, weave a sail, replant seagrass. Lantern's `work` is **no motion at all** except when drawing stars (M:423): standing for up to 4 h at the shelf (R:1719).
4. **The hammering comes before the piece is there.** 7 s of blows with the piece still at the chest, then it flies 1.4 s by itself in an arc into place (R:1753, 2854, 4775-4783). The held piece is drawn at 0.6 size and the flying one at full size: it jumps in size (R:4282, 359-363).
5. **Dot's feet slide.** The legs sweep 0.21 m while the body goes 0.45 m, so a planted foot slips about 54% **[calc, M:137, 159]**. Lantern's feet do hold on the level at full pace; its reach is multiplied by `walk`, so slowed by wear or starting and stopping they slip too (M:406-408).
6. **Feet go into the ground.** Soles at -0.14 to -0.16 when picking up, -0.10 digging, -0.07 sitting, -0.13 asleep **[measured]**. On a slope the soles stay on a flat plane.
7. **Loads have no weight.** Same speed, gait and lean with a log, stone, bundle or nothing. The speed must stay; lean, knee bend, sway and stiffness of the arms are free.
8. **What is held is not held.**
   - Dot's log is shown whenever `holding === 'wood'` (R:4279), but the arms lift only for `act === 'carry'`: in a talk, a pause or a wait the arms hang and the log floats at the chest.
   - **During `craft` there are two logs**: `holding` stays `wood` to the end, so one hangs at his chest while the other shrinks on the bench (R:4279, 4747-4751, 2849).
   - Stone, shell, grass, plank and finds hang at a fixed point (0, 0.50, 0.27) (R:1297). Dot's hands in the carry pose are at x ±0.24, y 0.53, z 0.30 **[measured]**: a 0.26 m stone has about 0.1 m of air on each side.
   - The log he lifts is another shape from the one that lay there (a plain cylinder, M:127, against `driftwoodGeo`, `items.ts`:38).
9. **Shallow water.** For a walker the ground counts as wet up to 5 cm above the water; its height is then "water top - 0.2" (R:3454-3461). Near the edge the body **drops up to 0.25 m into the sand**; at the deepest wading, 0.5 m (R:58), it hangs 0.3 m over the bottom. The act becomes `swim` (R:3772), which neither robot has: Dot walks on nothing and his held log loses the arms.
10. **No aftermath.** Success, failure ("gone", "blocked") and being interrupted all end the task the same way; the body goes straight to the next thing.

## 3. Moving and being, both robots

| Act | When, how long | Drawn now | Unnatural | World state acting can use |
|---|---|---|---|---|
| Walk on the level | Dot 0.6 m/s, Lantern 0.8 (R:189-191); turn rate 2.5/s, slower while turning (R:3336) | Dot: swinging legs, slight roll. Lantern: diagonal pairs, planted (M:403-413) | Dot slides; no start or stop step, no lean into a turn; turning on the spot swings feet fore and aft | `pos`, `head`, path points `r.path.pts`, `mo.stride`, `mo.gait` |
| Slope | Lantern goes round steep ground (R:3207) | Upright, flat soles | Uphill foot buried, downhill in the air | `G(x,z)` in front, behind, at each foot |
| Sand, forest floor, rock, pier deck | | All the same | No sinking, no prints, no lifting over plants | `T.landCover`, `T.vegH`, `onDeck` (R:750); at the pier's shore end the ground steps up to 1.01 (R:742-746) |
| Trying the footing | Lantern, 1.6 s; at most once every 4 m, where slope changes or something low lies ahead (R:3317-3335) | Light down, weight back, one fore foot feels (M:398-409) | The best gesture there is today; the foot does not land on the real height; "will do" and "will not do" look the same | `mo.probe`, slope `sa`, `mo.fails`, `mo.bad` |
| Tide over the shore | Walked through up to 0.5 m (R:3198) | See 2.9 | Sinks or floats, wades like walking | depth = `waterTop - G` |
| Swim | Neither robot swims | | None is needed: wading is | `swims: false` |
| Falling | **Does not exist in the simulation.** Height follows the ground at once | | A step down is instant | Never invent a fall. Only a soft catch of real height changes |
| Held up, gives up | `blocked` grows; over 20 it thinks again (R:3787). Wedged three times: moved up to 3 m (R:3802-3809) | Marches slowly or stands | Not readable; the move is a jump | `r.blocked`, `r.went` |
| Wait, wander, look at the sea | 20-200 s (R:1768-1776) | Stands, head sways on the clock | Sways the same whatever is there | nearest other, drift object, sea, weather |
| Explore (Lantern) | 30-90 s | Whole box turns to one side, the other, the point of interest (R:3411-3422) | Good. Feet never shift | `mo.poi`, `visited` |
| Star watch `think` (Lantern) | 400-1000 s on high ground (R:1802) | Box tipped back -0.25 | Motionless for a quarter of an hour | sky, cloud (`wxNow`), `r.task.t` |
| Charging | Dot under 30%: 600-1400 s in open ground (R:1708); offered under 60% (R:2001) | Plain standing | **Looks the same as idling**; the back panel is not turned to the sun | `battery`, `day`, sun direction |
| Low battery | Under 0.1 half pace (R:3298); Lantern never goes to charge, it rests by day | Nothing on the body | Only the text shows it | `r.battery` |
| Wear by rain, wind, salt | Slower over 0.3, a tenth over 0.9, until dry to 0.6 (R:467-505) | Only fewer steps | A dramatic true state, invisible | `r.wear`, `r.stuck`, `wearLv` |
| Rain, typhoon | Goes under a roof; stays while it lasts, and until dry (R:3662, 3688-3693) | `idle`; or `sleep` if it is bedtime | Does not hurry, brace, or look out at the rain | `wxNow.rain/gust/wind`, `roofCover` |
| Sleep | Whole night or day in 1200 s tasks (R:1704) | Dot: knees up, eyes thin, body -0.24. Lantern: legs fold, ring dims | Dot half crouches in the air with soles 0.13 underground, not on the bed though the house has one (inside point, H:135) | `hLevel`, `sleepTime` near |
| Waking | At the next decision | Eases out over about a second | No waking moment | time since `sleep` ended, battery risen |
| Light after dark | R:4231-4242 | Beam and pool of light sway | Not tied to the head; it leaves the antenna tip and the lamp behind | `lightK`, `mo.look` |

## 4. Dot at work

| Act (task) | When, how long | Tool or thing, where | Drawn now | Unnatural | World state acting can use |
|---|---|---|---|---|---|
| Pick up driftwood `gather` | Needs wood; 3.5 s (R:1753-1773) | Log 0.8 m on the sand | Looks, crouches, both hands out, tug; the log jumps to the hands at the end, then 0.8 s of lifting (M:146-151) | Best staged act. Hands reach a fixed spot, not the log's; soles buried; log changes shape | `data` = the item: `x, z, ry, s`; "gone" if another took it |
| Carry | On the way anywhere with something in hand (R:3772) | See 2.8 | Arms forward, log across | No weight, floats when he stops | `holding`; he is wider with a log, 0.38 (R:1317) |
| Shape a piece `craft` | At the bench, 45-75 s | Bench top 0.47, stand 0.6 in front (R:350, 377) | 2-4 strokes, a look along it, a shift; chips on each stroke; log shrinks, piece grows | No plane in the hand; hands at 0.48-0.60, 0.36-0.44 forward **[measured]**, so near the bench only if he stopped close and faced it; second log at the chest | `t/dur`, next piece `HUT[built]` |
| Fit a hut piece `place` | 24 pieces, 7 s each | Slot from the ground to 1.74 | Hammering in the air, then the piece flies | See 2.1, 2.2, 2.4 | `slotWorld(k)`, piece kind |
| Stand back and judge `review` | 40% after a piece, not within 3 min, 8-18 s (R:2858-2865) | | Head to one side and the other, dips, nods | Good: keep. A nod is always given | `data` = the piece, `k` |
| Put by / take a piece or log `stow, take, woodstow, woodtake` | 3 s | Ground beside the bench | One reach, crouched | Stack changes by itself | `village.spare`, `benchWood` |
| Fell a sapling `chop` | First three trees, 40-70 s | Axe | Steady swing on the clock | Axe misses, no chips, no shaking, no notch. The tree falls **after** he has turned to the next task, in a random direction, even his own (R:405, 4721-4727); two logs lie there before it lands (R:2881) | tree place, `t.dir` (fixed when the island is made), `t/dur` |
| Fell a forest tree `fell`, `fuel` | 60-90 s + 15 s a metre of height (R:937) | Axe | Same | Same; falls away from him, but stump and logs appear before it moves, and it vanishes 4 s later (R:3080-3084, 4729-4732) | `h`, kind, `data.fuel`; fall direction is known from where he stands |
| Till | 60-110 s | Hoe | Swing on the clock | Hoe never touches the soil; the plot turns brown at once at the end | plot `x, z`, `t/dur`, rows |
| Sow `plant` | 20-35 s | Nothing shown | Reach every 3 s, same spot | No seed, no move along the row, plant at once | four crop places (R:414) |
| Harvest, also early before a storm | 8 s | Nothing | Same reach | Fruit vanishes, nothing carried, no basket | `growth`, ripe or not, `stats.food` |
| Cut grass `cut` | 60-100 s in the open | No sickle | Reach every 3 s | Nothing is cut; a bundle appears at the end | place, `t/dur` |
| Twist rope `twist` (house) | 60-90 s = 10 m | No fibre, no rope | Planing | Nothing in the hands | `house.rope`, `t/dur` |
| House posts | 6, 60-90 s, `dig` | Hoe | See 2.2 | Post at the chest while digging, then flies | step kind, `houseLook.posts` |
| Beams, braces, rafters | 18, 30-50 s | Rope 2-3 m each | Planing on the ground, 1 m outside | **Building at height from the ground**: 2.06 to 3.45 up. No ladder in the world | piece's own place, rope used |
| Thatch, and repair after a storm | 8 courses, 50-80 s | Bundle | Planing; then the **whole ring of thatch**, 3.7 by 4.6 m, flies out of his hands (its shape is centred on the house, not on itself, R:362, H:82-97) | Worst pop on the island | course number, `house.lost` |
| Lattice, clay, floor, ridge, desk | 30-50 s; clay 90-140 s | Bamboo, 150 kg clay | Planing or hammering | Appears at once: made of several shapes, so it does not even fly (R:3058). Clay never in the hands | side of the house, `t/dur`, bamboo and clay left |
| Stone wall `wallfetch`, `wall` | 24 stones; 4 s and 40-70 s | Stone | Reach; planing | Held stone much smaller than the laid one (R:1092); appears in the wall | `wallStone(i)`, course 0-2, `pile` |
| Pier plank `deck` | 8, 8 s | Plank | Hammering, then it flies | Plank comes from behind his hammer | plank place, `posts` |
| Raft `lash` | 6 pieces, 30-50 s | Rope not shown | Planing | Log appears | `raft.parts`; the raft is drawn 1.2 m to +x of where he goes (R:817) |
| Haul the raft up | Storm warned or arriving, 40-70 s | Raft | Planing | **Does not pull; the raft jumps 45% of the way to the hut** (R:816, 2888) | `data.quick` = in a hurry, from and to places, `t/dur` |
| Weigh the roof down | 40-70 s | Poles, rope | Planing | Nothing appears | `house.weighed` |
| Husks into the pool / out | 4 s | Beside the pool, 1.8 m at most away (R:1385) | Reach | Reach is 0.5 | pool place, what lies there |
| Beat husks `husk-beat` | Up to 900 s a spell | Stone or mallet not shown | Planing | No blow, no husk, no fibre coming off | worksite looks, `t`; ends with words of what lies there |
| Cord: dry, take in, clear, hang a pot, take down | 3-5 s | Fibre, pot | Reach | Appears; pot under the eaves is over his head | site place; result words, "the cord broke" (R:3141) |
| Cord: sieve, twist, ply | Up to 900 s | Strands not in the hands | Planing | Three different handicrafts look the same | `data.op`, `data.use` |
| Lash the raft with own cord | 40 s | Cord | Planing | | done / blocked |
| Sail: cut leaves, dry, split, weave, cut the mast, clear | Up to 900 s; short ones 3-4 s | Pandanus, strips, mat 1.25 x 1.6 m, mast 2.5 m (`sail-look.ts`:87, 146) | Planing | Things change state by themselves; "weaving" is one fixed stage by design (`sail-look.ts`:89-91). Keep it so | `data.op`, tree place |
| Rig the raft | Up to 900 s | Mast, sail | Planing | Mast stands at once | `sailSea.rigged()` |
| Set out and come home | Judged at the raft, then away for hours of island time | Raft | Dot and raft **vanish and reappear** (R:3740-3745, 1234) | No push, no paddle, no waving off, no landing. Under sail the same | isle, `data.sail`, `started`; at home: reached or turned back, load brought, battery -0.4. At sea he is not on the island: keep that |
| Judged "not today" | At the raft | | Turns away | A true small scene: he looked and did not go | `voyageJudge().why`: wind, dark, battery, warning |
| Look for islands `chart` | 40 s at the beach | | Looks ahead | New island on the map: no sign | how many found, `data.reward` |
| Sink wood for a reef | 8 s | Log | Planing | Log vanishes; the reef lies up to 60 m off in the water | place |
| Replant seagrass | From the beach | Shoots not shown | Planing | | bed place |
| Find something washed up `find`, `shelve` | 6 s, then 4 s | Find | Longer pick-up | Does not turn it over; it appears on the shelf | `drift.kind`; its real name only |

## 5. Lantern at work

All of this is `work` = a still, breathing box looking 0.6 m ahead (R:3434, 4261). Today things float before its face (R:1297); the new body carries them on the fold-out slate as a tray (`cast/lantern/FEATURES.md`, driver l.46-48), which is the right idea but has only one pose.

| Act (task) | When, how long | Thing, where | Unnatural | World state acting can use |
|---|---|---|---|---|
| Fetch a stone | 3 s (R:1803-1805) | Stone on the ground | Jumps from ground to face or tray. **It has no hand: how it gets the stone up must be decided** (kneel and scoop with the slate, or a fore foot) | item `x, z, s` |
| Fetch a coconut | 3 s, up to 200 m away | | Same | same |
| Stack a cairn | 5 s a stone, 4 stones | Stone | Appears in the pile | `data[2]` = stones so far, place R:3171 |
| Pier base stone | 6 s, from the shore | Stone | Flies up to 10 m out by itself (R:1724) | target base |
| Coconut to the shelf `store` | 3 s | | Vanishes. One in seven is bad and is left (R:3030): the same look | bad or not is known **only at the end**: never show it before |
| Rain catcher | 20 s | Bamboo, leaves | Appears whole | `t/dur` |
| Clay pit `pit` | About 4,000 s **[calc, `clay-pit.ts`:39-45]**, in spells | Hole 0.5 m wide, 0.25 deep | No digging; pit appears whole. **Progress is kept**: `village.pitDug` (R:3841) | `pitDug`, so the hole could grow truthfully |
| Make a tool | 900-2400 s (`fired-pot-assembly.ts`:104-108) | Bamboo | Appears | recipe, `t/dur` |
| Stack firewood, join pots, wick | 60 s + 20 a pile; 60-120 s; 600-900 s | | Changes at once | lot counts |
| Pottery: soak, knead, coil a pot, dish or jar | Hand work in the science core, only while it stays there (R:1719, `process-catalog.ts`:142, 252-269) | Clay, at the shelf | No clay on view until a finished pot is there; no turning, no coils | run state `elapsedMs / durationMs` (`pottery.ts`:57); the vessel's form |
| Pot fire | Stays by it | Fire place, pot glows by its temperature (R:875-879) | Fire is good; **Lantern stands at the shelf, not at the fire** | `kilnC` for light and heat on the scene. Do not let Lantern show more than its own look said |
| Boil oil, charcoal | Stays | Pot, steam | Same place error | the run's observations as they come |
| Coconut milk, tar, bamboo tube | Hand work | | No motion | run progress |
| Put to dry, set a gauge, light the lamp | 12 s | | Appears | entry, place |
| Read the gauge | Every 3 island hours, from wherever it is (R:2629) | Gauge | It never goes to look; adding a walk would change the simulation. Leave it | last reading, once it is in the diary |
| Star study: observe 40, draw 55, explore 30, rest 45, share 20 s (`lantern-study.ts`:10) | Only with the option on | Slate, fine light | **The only finished work act** (M:423-441). The slate appears open at full size in one frame | `elapsed` |

Written notes otherwise: neither robot is ever seen writing its diary; notes are made without an act. The slate exists only for the star study.

## 6. With others

| Act | When, how long | Drawn now | Unnatural | World state acting can use |
|---|---|---|---|---|
| Meeting | First time within 3.2 m; later within 14 m if talking has paid (R:3593-3611) | Walks over, `approach` | No noticing, no slowing | distance, `bond.stage`, `trust` |
| Talk | 2.4 s + 0.09 a letter, each line (R:3586); turns to face, 2/s | Dot waves through his whole first line; speaker one small lift of head, listener one nod (M:26, 206, 415) | Dot waves **with a log**, which then floats. Same nod for every line. Bodies turn with still feet | `beat`, `r.talk.stage`, what the line is |
| Ask, tell, say, answer | 1.5-3 s at 1.2 m | `look` | Yes and no look alike | `task.data.kind`, the answer |
| Handed a log by Rakko | 2.5 s | The log jumps from paws to Dot's arms (R:2972) | Dot does not reach out | `data.to`, moment of handing |
| Back to work after a talk | 1.6 s look at the job (R:3684) | Good | | `mo.recheck` |
| Fire and morning circle | From 18:54 to 21:00; 8:51 to 9:30; seats at 1.7 m (R:439, 506-511) | Both sit; look at the fire or the speaker | Four stay in one pose for two hours; Dot 0.07 in the ground; no warming, no stoking | `fireK`, speaker, wind, who is missing |
| Photo | 3 s, at 2.4-16 m by kind (R:286, 2042) | Turns and looks | Looks like any look | subject place |
| Glances | Every 8-25 s when idle (R:3435-3441) | Head turns | Good base | |

## 7. True states a face could show

All exist now; none is an invented feeling. Today the body gets only the `carry` pose, slower steps and the gaze from these; the rest never reach it.

| State | Source | Honest reading |
|---|---|---|
| Battery | `r.battery` | Dimmer light, slower eye. Same scale for both |
| Wear, stuck | `r.wear`, `r.stuck` | Stiff, uneven joints |
| Load | `holding` | Lean, bent knees |
| Weather on it | `wxNow`, `roofCover` | Turn from wind, low stance |
| Outcome of the last step | `report()` R:2739; `r.tried.result` R:2771 | A beat after success, "gone", "blocked": look at the thing or the empty spot, then on |
| What it is trying | `r.trial.active` R:2770 | Looks twice, slower, more careful |
| Attention | `mo.why`, `mo.look` | Eyes first, then head, then body |
| Called away (dark, storm, gathering) | `task` interrupted | A last look at the unfinished work |
| Known / new neighbour | `bond.stage` | Length of the look, not affection |

Not to show: lab numbers it has not measured, fibre or cord strength, a bad coconut before it is lifted, a storm nobody has read from a sign, the air pressure.

**What reads at stream distance** (1080p, camera 70 degrees `main.ts`:131, one number per pixel of today's shapes) **[calc]**:

| Distance | 1 m | Dot's eye | Dot's mouth width | Lantern's ring | Lantern's dot |
|---|---|---|---|---|---|
| 5 m | 154 px | 11 | 9 | 34 | 6 |
| 10 m | 77 px | 5 | 5 | 17 | 3 |
| 20 m | 39 px | 3 | 2 | 8 | 1.5 |

So beyond 10 m only the whole outline, head or box angle, arms and overall brightness carry meaning; faces are for the close shots. The mouth is 0.6 px high at 10 m.

## 8. Traps for whoever builds the acting

- **Random draws.** Today's Dot calls `Math.random` for blinks and glances while the camera is near (M:191, 193). New acting must not add calls, and removing or keeping these must be settled with the fingerprint check. three.js also draws ids for every new object (R:383-386): build props once, inside the same kind of guard as `coir-look.ts`:27.
- **The saved photo uses the drawn eye.** `sense` takes the model's `eye` (R:4152-4165) and `photo` stores it (R:2920-2922). Bigger head acting would change saved photo positions: during `photo` keep the head as it is now, or take that number from a still copy.
- **Body size is measured from the visible model** at start (R:1307-1316). Freeze the numbers, or a new prop or pose changes where they can walk.
- **`launch` and the reveal order are drawing only** (R:359), but `m.visible` of hut and house pieces is read by paths and collisions (R:1323-1338) and door logic (R:1009). Do not delay these flags to suit the acting; draw a stand-in instead. The stand-in may be placed while `task.t` runs, so contact comes *before* `done`; if the task is interrupted it must go back to the hands.
- **Turning to the work** must be done on the drawn body (a drawn heading that eases to the target), not on `r.head`: heading decides what they see (R:1839-1845) and how they set off.
- The gap to the target can be closed by a drawn step and lean of up to about 0.3 m; more needs a tool with reach. Position must not change.
- `craftBeat` and `hammerBeat` are shared with the chips (R:4753): new cycles need the same shared function.
- `mo.t` starts again when act or task changes; after a talk the act restarts from its opening (R:4273). Use `task.t` for progress and `mo.t` for the opening.

## 9. Order by what viewers gain

1. Pass more to the body: holding, target in its own frame, `t`, `dur`, battery, wear, wind, slope at the feet, last outcome. Drawn heading, foot placing, wading height.
2. Grip: hands placed on the thing by reach (both arms, tray for Lantern), in every act, also when standing and talking. One log at the bench.
3. Contact before result: piece set by the hands, then fastened; tool heads that land on `elapsed`, with chips, soil, a shaking tree; the feller watches it fall if the simulation leaves him there.
4. Split `work` into about eight families that share parts: strike, saw/plane, lash and twist, press and daub, coil and knead, pull, lay low, lay high. Lantern needs its own versions for a body with no hands.
5. Work at height: raise with a forked pole and look up, or draw a simple ladder or step at the slot. This is a new prop: ask before adding.
6. Quiet life: charging turned to the sun, true sleeping place, waking, shelter, two hours at the fire, setting out and landing.

## 10. Not known

- Nothing was watched moving on the island; the soles, hands and tool heights are from today's Dot only. The new Dot has only two sample motions (standing with the hammer, walking, `sunB/src/main.js`:194-207) and must be measured again.
- Whether the owner wants Lantern to lift with the slate, a fore foot, or a new small arm.
- How often each act is on the stream; durations here are the code's, not a log.
