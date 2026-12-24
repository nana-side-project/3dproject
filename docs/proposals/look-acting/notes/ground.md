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

