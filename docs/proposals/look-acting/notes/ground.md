# 地面（S-a）の覚え書き：ほかの人が使うもの

共有部分への要望は、落ちる場面を自分の `scripts/fixtures/acting/<名前>.ts` に足し、この文書の最後に1行。

## 使い方

- 契約：`src/robots/acting/types.ts`。`Added` より下は設計書にない取り決め。
- 名前：`src/robots/acting/rig.ts` の `SPEC` が、関節と印の正しい名前と、棒の体の寸法。足裏の印は、ドット `at_sole_l/r`、ほかの3人 `at_sole_fl/fr/hl/hr`。ランタンの花びらは `JToeAFL` … `JToeCFR`。`later` の名前は下の段の体で省ける。`rigOf(root, id)` は足りない名前を並べて止まる。
- 静止姿勢：足裏は y = 0、腕は垂らす。ラッコは四つんばい・もとの単位のまま（島で1.2倍）。カメマルは腹が砂に着く高さ（`JBody` は y .108）。
- 向き：+x が体の左、+z が前。pitch + は前へ倒す・下を見る、yaw + は左へ、roll + は左を上げる。
- 印の軸：y は握る棒に沿って親指へ、z は手のひら（足裏）から外へ。`Grip.out` は手のひらが向く側。下から支える時は上（0,1,0）。
- チャンネル：`BASE` が全員共通の先頭。自分のものは後ろに足す。0 はファイルの姿勢。
- 性格のファイル：`dot.ts` `lantern.ts` `rakko.ts` `kamemaru.ts` は `plain.ts` の仮の人。中身を置きかえる。`export const dot: Character` などの名前は変えない。
- 仕事と会話：`parts.ts` の `makeParts` を置きかえる。`Parts` の各層を `actor.ts` が順に呼ぶ。
- 手：`Hands.goals` を最後の層が読む。`claims` を真にした時だけ「触れている」として T1 が測る。`actor.miss[i]` は届かなかった距離。
- 体の助け：ドットは手の目標が遠いと腰と胸が自動で前へ出る（`Actor.help`）。
- 足：`Gait` の `inset`（歩く間の足の寄せ）、`heave`、`pace` を足した。

## 試験

`npx tsx --import ./scripts/node-assets.mjs scripts/acting-check.ts [dot|lantern|rakko|kame] [場面の名の一部] [-v]`
自分の場面は `scripts/fixtures/acting/dot.ts` などに `export const scenes: Scene[]`。`Scene` と小さな島は `shared.ts`。例外は `skip: { T1: '理由' }`。

## 変えたこと（新しい順）

- 2026-12-24 最初の契約。地面の層の試験はまだ落ちる（T1、T3、T4、T5、T7）。直しているところ。名前と型はこのまま使える。

## 要望


## 2026-12-24, 17:40 UTC: the checks move the real joints

- `acting-check.ts` now builds each body from its model file (`scripts/fixtures/acting/joints.ts`; `STICKS=1` for the old figure), so limits, lengths and marks are the drawn ones. Much that passed on sticks failed at first; most of the walking is repaired in the ground part.
- **Dot's feet**: his legs are .26 m, so a step is as long as they reach without a crouch (`Planter.longest`, about .45 m whatever `cycle` says); the heel comes up behind about the ball of the foot, the toes stay flat; an ankle at the end of its range keeps the sole's place and gives up its tilt.
- **Dot's elbows**: the bones bend about the file's own hinge; the forearm turns with the hand (`wring`, .6 of the turn), the elbow's side travels with the reach (`Actor.elbow`), so `Limb.pole` of an arm is not read any more. With your own search (`elbows` in dot.ts) in place of it: frames over T7 17,790 against 12,799, T5 on his arms 75,000 against 9,200. The search does not know that the forearm turns; it costs time and changes nothing now. Please take it out, or teach it `wring` and tell me.
- **No arm folds to nothing**: a hand asked for nearer to its own shoulder than the elbow's limit (.14 m for Dot) is held off ahead of it and the miss is told. Scenes that ask for that: `husk-beat`, `house-table`, `till`, `house-post`, `fibre-cord`, `fibre-split` (left hand, 4 to 13 cm from the shoulder).
- **A goal that leaps is caught up with** (5 m/s, 11 rad/s for Dot and Rakko, 9 Lantern, 3 Kamemaru). Told as a turn that passes through nothing (`along` shrinking to 0 and coming out the other side), it still looks wrong, only slower: `fetch 1 m ahead` 13.75 s, `craft` 11.8 s. For Jobs: blend `along`/`out` as one turn.
- **Rakko's paws** go where the bent back has its shoulders; four-footed bodies take their tilt from their own feet; a knee's side travels with the leg.
- **Lantern**: `leg()` with `JTurn*` is in `Actor.solve`; `reset` no longer makes the first step drag.
- For Rakko: the file's limit of `JHip` (x .6) is passed while it floats on its back (`groom`, `eat`): either `JBody` turns, or the limit goes. `JNeck` .7 to 1.19 and `JHead` 1.25 to 2.0 in `groom`, `eat crab`; `JChest`, `JWaist` in `shiver`.
- For Dot: knees fold to 2.8 rad kneeling and sitting (`lash`, limit 2.3), `JTips` open to .28 (limit .1), thighs far past their range in `twist`, `worn`, `fibre-yarn`.
- Ceilings of T7 for limbs that walk are set from the real lengths and the island's speeds: Dot's legs 18 rad/s, Rakko's 22, Kamemaru's flippers 5.5.

## 2026-12-24, 18:50 UTC: after an independent reading, and on the island

An independent reader looked for ways to break the ground part and found ten; all are repaired:

1. A hut piece drawn in place 1.4 s early changed Dot's paths, as the island's obstacles are made from `.visible`. The flying piece now stands still at its place instead (`fly.still`), and its mesh appears when it always did. `scripts/acting-launch-check.ts` holds this.
2. Hidden residents stayed among the people others look at. 3, 4. Things hidden while in hand stayed hidden when their holder went out of sight or failed. 5. The bench was empty in the eyes' view. 6. The flying piece was missing in the shadow pass. 7. A fault in a drawing could reach the island's own calls. 8. `turnedback` was never told. 9. Numbers of loose things could be given twice. 10. A `discard` stood before texture reads.

Added since:

- **Feet on the ground** (`soles.ts`): a soft dark under each sole and the trunk, one draw a resident; the shadow's foot now starts at the shoe. **The lamps' haze** has no edge any more.
- **The washed-up thing** (`find`): the one in hand is of the kind that lay there, and it is not drawn twice (`Land.veilFind`, `findLies`).
- **Own files are read one after another.** Two at once handed each other's lent chance back, and the island's own draws were lost: the long life check found it. Never call `loadModelFile` twice side by side.
- A step in the air when the island stops a resident is led to its new place (Dot, Lantern). Dot's arm eases from hanging to reaching, so the elbow no longer swings round in one frame.
- Storm: Dot and Lantern stand wider (`Actor.braced`).
- For films: `tools/lab/acting-live.mts` (`WHO`, `DO`, `THEN`, `TIME`, `WX`, `AT`, `SIDE` …). `WX` is only the viewer's sky: for the residents' own weather call `res.setWeather(...)` in `DO`.
- `scripts/shader-check.mjs --look 2` compiles the new look's shaders. Do not change files while it runs.

Left open: the jobs' share of a coil (Lantern) is the plain share of the time; Dot does not try the ground with a foot before a step.

From the others' lists, done: Kamemaru's fins lift once a stroke; he floats from half a metre of water on, as the island has it; his find goes by `thingAt`; a body seen anew stands where it would be by then (a shelf reached unseen); a slow step takes its time (Rakko turning about).

A second independent reading (what is drawn, nothing of the island's). Mended here: the spots under the feet stood up at the edge of the pier, the find shrank and snapped round in Dot's and Rakko's hands. Asked of others:

- **Lantern** (`lantern-jobs.ts`): `find` has no act and `FORM` has no `drift`: the washed-up thing vanishes, she walks with an empty tray, and `shelve` puts up a sea stone. Scene: `find` then `shelve` with `holding: 'drift'`.
- **Kamemaru** (`thingAt`): `M.pushed` is cleared only while drawn with `s.t < .5`; clear it on `s.jump` as well, or a thing reached unseen can lie up to 14 cm past its place on the shelf.
