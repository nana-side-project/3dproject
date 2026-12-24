# The film tool

Films and strips of a resident's acting, on your own machine, without the island. Drawing here is software: the tool shows how a thing looks and counts what can be counted. It says nothing about frame rate.

```sh
node tools/lab/acting/film.cjs list                       # scenes
node tools/lab/acting/film.cjs dot fork                   # everything for one scene
node tools/lab/acting/film.cjs dot fork rope --film       # only the mp4 (30 pictures a second)
node tools/lab/acting/film.cjs - all --strip --at 8       # one strip from 8 m of every scene
```

Needs `npm ci`, the installed Chromium and `ffmpeg` (`apt-get install -y ffmpeg`). Results go to `tools/lab/acting/out/` (not in git); `--out dir` for elsewhere. Up to three scenes run side by side (`--jobs`).

| Flag | Makes |
|---|---|
| `--strip` | 12 pictures from 5 m and 12 m (`--at 8`: one strip from 8 m). `--frames 1.2,3,4.5` picks the moments; `--from`, `--upto`, `--n` spread them |
| `--shade` | the same from 15 m as a black shape, with the thing and the ground hidden: does the pose alone tell it? |
| `--film` | mp4, 10 m, the stream's 70° lens; the crop is drawn at twice the stream's pixels (`--zoom 1` for its true size) |
| `--trace` | height of hands, soles, head and held thing over time, touches marked; `-numbers.json` |
| `--side 90` | camera walked round by 90° | 
| `--slope 10` | ground rising 10° |
| `--hz 20` | steps a second of the island (60, 30, 20) |

`-numbers.json`: `handMissCm`, the worst gap between a hand and what it claims to touch, and when; `footSlipMm`, the most a standing sole moved in one step; `jumpsCm`, the worst second difference of each marker, scaled to 60 steps (T7 allows 2.5); `touch`, what each hand held and from when to when. These are hints while working. `scripts/acting-check.ts` decides.

## Adding a scene

In `tools/lab/acting/page/scenes.ts`: `add({ name, who, about, make(isle) })`. `make` lays things out (`isle.lay('wood', x, z, turn)`), gives each resident a list of steps with the island's own lengths (`{ kind: 'gather', act: 'pick', dur: 3.5, to: [x, z], gets: 'wood', end }`) and returns where to look from. `isle.ts` walks them as the island does: its speed, a stop .59 m short of the goal, the result on the last frame.

## Until the real actor is here

Bodies are sticks with the joint and marker names of DESIGN.md 5 (`page/stick.ts`), driven by a small stand-in actor (`page/mini.ts`). The order it calls things in is the one the real actor needs:

```
hands.begin(dt); props.begin(dt)
character.task / load / face / gesture / react   (channels, hands.to, props.thing)
springs; character.apply; legs; root.updateMatrixWorld(true)
props.settle(rig, root)       things that lead: lying, carried on the body, on their way, tools
hands.solve(rig, root, props) arms to the hands
props.after(rig, root)        what hangs on a hand, ropes, loose bits
```

`props.bind(rig, root, veil)` once, after the body is loaded.

## For the character files: how to write a job

- **The thing leads, the hands follow.** Say where the thing is (`props.thing('held', 'wood').goes(lying, carried, u)`), then put hands on its grips (`hands.both('held', grips)`). Never set an arm for a job.
- `u` comes from the job's clock (`pickClock`, `putClock`, `strokes`, `chapter` in `jobs.ts`). At `u = 1` the hand is exactly there, whatever the springs did.
- Use the key `'held'` for what the island says it holds, in every act, and nothing will ever jump between acts.
- Tools too: put the edge where it must land, hands on the tool's grips.
- `pick`, `put`, `carry`, `forkRaise`, `ropeRaise` are whole jobs already; they take a `Doer` (your channel table, timing, sizes, and `carry(kind)`: where a kind of thing rides). `stickDoer` in `page/stick.ts` is an example for all four.
- Channel names all four share: `CORE` in `jobs.ts`. Add your own after them.
