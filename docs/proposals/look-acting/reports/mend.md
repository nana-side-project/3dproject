# Mending the acting: report

Branch `look/acting-mend`. Films: [show/](show/README.md) (all 12 taken again, `all.mp4` renewed).

## What is better

1. **Handing over.** Giver and taker hold the thing at the same time; it no longer crosses the air untouched or jumps. The taker looks at it, then at the giver, and nods a little (Dot's face changes); the giver sees it taken. When and whether anything is given is still the island's own decision.
2. **Rakko on land and at the water's edge.** Wading and swimming pass into each other without a leap; the upright walk steps; it moves clear of whoever stands near before going to four feet.
3. **Rakko in the sea.** The roll is slower and goes head first. Faint rings and a few drops (`wake.ts`, look 2 only), chewing. On its back it lies deeper, the tail under water.
4. **Necks.** The shake is mended in `gaze.ts` itself; the ways round it in the residents' files are gone. `shake-probe.ts` finds none over all scenes but one small one (below).
5. **Dot.** Face and hands stay readable in the crouch; effort and content show a little when it lifts; the tool is seen coming from its back; shavings, and a pause every few strokes to look along the wood. It waves wider.
6. **Kamemaru.** Closed eyes are one gentle line; the neck bows and narrows as it rises; the coconut rolls over the head and rocks in its hollow; the body lies in the sand instead of over it.
7. **Lantern.** A small toe on each petal closes round the stone; it probes out to its own side, legs uncrossed.

## Seen on the island (look 2)

`tools/lab/acting/day.cjs` (new) photographs every new job a resident comes to, from two sides, in its own day or (`JOBS=1`) with real jobs given one after another near where the island has them. Seen: gathering, planting, harvesting, cord, carrying, finding (Dot); fetching, carrying, looking, charging, stacking wood, resting (Lantern); gathering, collecting, carrying, showing, giving, foraging (Rakko); grazing, basking, carrying a find (Kamemaru).

- Found and mended: **wood or a sea find handed to Lantern was not drawn at all.** It now lies on the tray.
- Found and mended: **at the real bench Dot stood 1.3 m off, and the plane worked with no hand on it.** The bench is solid on the island (on the film's stage it is not), no free place was found at the working distance, and Dot stayed where the island had stopped it. Now it stands at the bench. Where nothing is free at the usual distance, the drawn body now stands a little further off instead of staying behind (`stance.ts`).
- Rakko eating an urchin on the real sea, and Dot at the bench: seen and right.
- Not photographed on the island: Lantern setting a stone on the cairn (the island sent it to sleep each time), a find put on the shelf, a stone laid on the wall. Those are seen in the films or the fixtures only. In what was seen, no other thing was missing or wrong and no foot sunk or floating.

## What is still weak

- Rakko picks a shell up under its chin, unseen, and the shell is hard to make out in its paws or on four feet.
- The wood on the bench does not change its shape; in some strokes the plane still overlaps the lower edge of Dot's face.
- Lantern's probing has no visible reason. Kamemaru leaves no track in the sand, and with a low sun can still seem to hover.
- While the coconut passes over the head it looks a little stuck to it.
- `acting-check` is a diagnostic that reported many failures before this work and still does. Before → after, in failures by test:
  - Dot (376 runs): T1 25 → 28, others the same (T5 217, T7 232, T12 39, T3 11, T6 3). New: a hand 2.5 to 4.2 cm off its grip for a moment at the deck and the house table. At one moment of beating husk the miss, there before, varies between 4 and 12 cm.
  - Lantern: the same.
  - Rakko (236 runs): T1 76 → 80 (2.0 to 2.2 cm, the limit being 2, as it lets go in the hand-over), T4 9 → 10, T3 12 → 13; T5 146 → 143, T12 16 → 15.
  - Kamemaru (176 runs): T3 57 → 62 (flippers sliding 1 to 2 cm more often), T5 10 → 12, T12 5 → 3.
- `shake-probe`: Dot, Lantern, Kamemaru none; Rakko one small reversal (6 degrees, once, at the end of a meal on its back).

## Checks

On the final code:

| Check | Result |
|---|---|
| `npx tsc --noEmit` | passed |
| `npm run build` | passed |
| `npm run check:fast` | passed, 111 of 111 |
| `scripts/acting-life-check.ts` | passed: life, chance and save the same with and without the new bodies |
| `npm run check:look` | passed: a new island the same to the byte, an island well on the same over 5.5 h (against `origin/main`) |
| `LOOK=2 npm run check:look` | passed, the same way |
| `scripts/acting-check.ts`, `art/objects/kamemaru/check.sh` | not passing, as before this work; numbers above |

Not checked: a real GPU (drawing here is in software, so nothing is said about speed or how it looks there); `check:slow`; `check:browser`. No GLSL was changed, so `shader-check.mjs` was not run.

## Files outside `src/robots/acting`

- `art/objects/kamemaru/` (`paint.py`, `entry.json`) and `public/models/kamemaru.glb`: the eyelids.
- `art/objects/lantern/` (`build.py`, `entry.json`) and `public/models/lantern.glb` (1.48 to 1.52 MB): the toes.
- `tools/lab/acting/`: films and their cameras, `day.cjs`, and the small probes `give-probe`, `rakko-probe`, `shake-probe`, `wake-probe`.
- `src/robots/residents.ts`: one line, `free` (read by the acting layer only): Dot may stand close to the bench.
- `docs/proposals/look-acting/reports/`.

Not touched: `src/main.ts`, `src/science/`, and the sea, ground, sky and light files.
