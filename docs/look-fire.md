# 火と灯りの光（look 2）/ The fire and its light

`?look=2` だけに効きます。切のときは今までのままです。

| ファイル | すること |
|---|---|
| `src/render/fire2-light.ts` | 光の計算（GLSL とその値）。画像は使わない |
| `src/robots/fire2.ts` | 炎・火の粉・煙・湯気（1描画）、おき火（1描画）、灯皿の炎（1描画）。毎コマ、光の値を決める |

## 使い方（地面・草木・モデル・住人のシェーダー）

`COMMON`（`render/common.ts`）に入っているので、読み込みは要りません。

- `vec3 l2Lamps(vec3 A, vec3 wp, vec3 n)`：すべての灯りの反射光。`A` と答えは linear。新しい地面のシェーダーは、これを足すだけでよい。
- `vec3 fire2(vec3 wp, vec3 n)`：焚き火と灯皿だけの光（白い面、linear）。
- `lamp(alb, wp, n)`：表示色のままの古い呼び方。look 2 では中の火が `fire2` に替わる。

`l2Lamps` と `lamp` を両方足さないこと（火が2回になる）。

## ほかのブランチと合わせるとき：触った場所

| 場所 | 直したこと |
|---|---|
| `render/common.ts` | import 1行、`U` に `...F2U`、`residentLights` の前に `FIRE2`、その答えに `fire2Near`（火のそばでは手持ちの灯りを弱める）、`lamp` を look 2 では `lamp0` と呼んで火の項を外す、直後に `LAMPS2` |
| `render/light2.ts` `airLit2` | 灯りの2行（`lamp` と `lk`）を `vec3 lm = l2Lamps(A, wp, n);` に |
| `render/models2-mat.ts`、`robots/acting/material.ts` | 同じ |
| `render/sea2.ts` `look()` | 条件に `m.userData.overSea`（海の前に立つ炎と煙） |
| `main.ts` | 島に入り直すとき `fire2Out()` |
| `robots/residents.ts` | `makeFire2`、今の炎・火の粉・湯気・灯皿の炎を `hide`、`animateWork` で `update`、`fireFolk` |

合わせたあと `lamp(vec3(1.0)` を探し、`pow(lk, 1.6)` の式が残っていれば `l2Lamps` に替える。

## 決まりごと

- 影は最大10。住人4人と、火の近くの物6つ。平面で見た円柱（上は丸い）として計算する。形そのものの影ではない。草木は影を落とさない。
- ゆらぎは島の時計（`uTime`）だけで決まる。`Math.random` は使わない。
- 19:24 に小さく点き、20:33 から弱まり、21:06 に消える。おき火は夜のあいだに暗くなる。雨では低く、煙が増える。
- 今の炎と火の粉は計算を続け、描かないだけ（住人の乱数を変えないため）。
- 見る：`tools/lab/join-look.cjs`。土器焼きと油は `res.craftShow({ fireC: 780 })`、`res.craftShow({ boil: true })`。

## Lantern の道の灯り / Lantern's light on its way

- `cone2`（fire2-light.ts）は、Lantern の頭の先に向く暖かい円すいの光です。値は `src/robots/lamp2.ts` が毎コマ入れます。届くのは9 m。幹や柱は、近い順に10本までを平面の円として影にします（`solids` は読むだけ）。
- 前からある広い灯り（`uLights`）は、カニも読みます（src/eco/crab-host.ts）。場所・強さ・届く長さは変えないこと。変えてよいのは色（`uLightC`）だけ。
- 手間：円すいの外の点は数回の足し算で終わる。中の点だけが幹を回る（最大10）。画像は読まない。
- 夜の住人のふち（`l2Rim`、light2.ts）：月の光、月が無い夜は空の光。木の下では弱い（`occ`）。
