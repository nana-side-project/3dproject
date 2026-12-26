# The film tool

`tools/lab/acting/film.cjs` draws a resident at work without the island: the real `Actor`, the real body from `public/models` and the resident's own character file. It makes strips (12 pictures side by side), black strips, mp4 films, a trace of hands, soles and things over time, and numbers.

```sh
node tools/lab/acting/film.cjs list                          # every film there is
node tools/lab/acting/film.cjs rakko:collect                 # strips at 5 and 12 m, black strip, film, trace, numbers
node tools/lab/acting/film.cjs 'dot:*' --trace               # numbers of all of Dot's scenes, a few seconds
node tools/lab/acting/film.cjs fork --strip --at 5 --n 12 --from 5 --upto 9
node tools/lab/acting/film.cjs give-log --film --at 10       # mp4, 30 frames a second
```

Files go to `tools/lab/acting/out/` (not in git) or to `--out <folder>`.

| Flag | |
|---|---|
| `--strip` `--shade` `--film` `--trace` | only these; with none of them, all |
| `--at 10` `--side 1.2` | distance in metres; the camera carried round by so many radians |
| `--n 12` `--from 5 --upto 9` `--frames 1,2.5,3` | which moments |
| `--fps 30` `--jobs 3` | frames a second of a film; pages drawing at once |
| `--stick` `--grey` | sticks instead of the real body; grey ones |
| `--doll` | a plain stand-in character instead of the resident's own file |
| `--why 3.5,4` | with `--trace`: what each hand was asked at these times, from which shoulder, and how far it missed |

The lens is the stream's (70 degrees, 1920 by 1080), cut around the resident.

## Scenes

- **Your own**: every scene in `scripts/fixtures/acting/<resident>.ts` is there as `<resident>:<name>` (spaces become `-`). Nothing else to do.
- **The owner's first films** (6.2) and those with two residents are in `tools/lab/acting/page/scenes.ts`: `cast` is one test scene per resident, `set` adds what stands around and what appears when a job ends.

As long as a character has neither signs nor small deeds, the owner's films use a plain stand-in for it.

## Reading the numbers

- `over1cm`: share of touching frames in which a hand is more than 1 cm from its grip. The limit is 5%, worst 2 cm.
- `slipMm`: furthest a sole that bears moved in one frame. Limit 5 mm.
- `jumpsCm`: largest second difference, as if at 60 frames a second. Limit 2.5 cm. The time stands behind the `@`: make a strip around it.
- `body`: `ok`, or what is missing in the file. A missing marker is put in for the film and named here.

The drawing is done in software: the tool says nothing about speed on the streaming PC.

## The confusion sheet

`node tools/lab/acting/film.cjs sheet rakko` (or `dot lantern kame`, several at once; about 5 s each) writes `sheet-rakko.jpg`: every state of one resident as a black shape, mixed and numbered, each from two sides, and `sheet-rakko-key.txt`: what each one is. `--n 8` mixes them another way. Which film at which second stands for a state is the table in `tools/lab/acting/page/sheets.ts`: a wrong second there is a line to change. Give the picture, never the key, to someone who has read none of this.

`--grey` draws any film with plain sticks and boxes in one colour ("which of the four is it?").

## Strips for a judge, and the long watch

`--blind` leaves the title off, so that a strip can be shown to someone who is to say what it is. Rename the files to numbers first.

`node --import tsx tools/lab/acting/long-watch.mts [hours]` goes through hours of the real island without drawing and tells for each of the four how the time was spent, which small deeds, reactions and lines were shown, and the longest stand without anything. `TIME=16:00`, `WX=`, `DT=`, `OUT=file.json`; `TAG=` when several run at once. It fails when a deed is shown too often.

## The films to show

`node tools/lab/acting/show/show.mjs` draws the residents on the kit's beach (`art/kit/stage`), with the real models of what they hold (taken from the objects' branch by its commit, see `OBJECTS` in the file), in twelve films written in `tools/lab/acting/show/films.js`. The movement is the real `Actor`, as everywhere.

| | |
|---|---|
| `list` | the films and what they show |
| `<film>`, `rakko*` or `all`, with `--strip --every .33 --from 2 --upto 4 --w 480 --cols 4` | a strip; about a minute for all |
| the same with `--film` | mp4, 1280 by 720, 30 a second; about half an hour for all twelve |
| the same with `--numbers` | missed hands, slipping soles, jumps |
| `<film> --trace --from 2 --upto 4 --who 0` | the head and neck of one of the cast, update by update, in seconds of the scene (to find a shake) |
| `<film> --strip --cam '{"p":[1,.6,3],"a":[0,.4,0],"f":48}' --shot 0 --tag -b` | the strip through another camera, to try one without changing the file |
| `--out <folder>` `--jobs 3` | where to, how many pages at once |

The films so made are masters (up to 12 MB). `node tools/lab/acting/show/fit.mjs <masters> <finished> 2.8` brings each under a size in two passes. `node tools/lab/acting/show/join.mjs <masters> <out.mp4>` makes the joined film with the names, a master too: its times (`PARTS`) follow the films, so look at them when a film changes. It needs `art/setup.sh` to have been run once.
