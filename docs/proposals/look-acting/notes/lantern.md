# Lantern: notes

## Decided (the design's defaults, or where the body asked for something else)

- **Joints**: names, markers and limits as in 5.2, `+x` = its left. One joint more in each leg, `JTurn*` between `JThigh*` and `JShin*`: the thigh turns about itself, so a knee can go out to the side and a front leg folded over the tray clears the face. At rest it is the identity, so a plain two-bone reach (up = `JThigh*`, lo = `JShin*`) also works.
- **Hips 15 mm further out** than on the approved body (feet where they were), thigh and shin 20 and 10 mm longer: the turned box clears the thighs and it can stand 12 cm taller.
- **Tilt**: the box leans at most .30 on its seat, any way, less when it is also turned (`LEAN` in `lantern-body.ts`); `art/objects/lantern/clear.py` finds no pose that cuts. The rest of a 20 degree bow comes from the cradle, which leans on its legs.
- **Tray**: three leaves under the cradle that slide out. A carried stone lies 10 cm further forward and 7 cm lower than before: `art/objects/lantern/stills/tray.jpg`, first picture, camera .5 m high.
- **Near level** 24,996 triangles, 5 materials. Lower levels: the Rakko worker's.

## Needs from other parts

- **Material (ground part)**: `glow` carries `_RING` (x: angle/pi, 0 up; y: height -1..1; z: radius; w: 1 ring, 2 dot) for a half-dark ring; the `dot` paint carries in the alpha of `COLOR_0` 1 less the share of the dial that may glow. Uniforms wanted for Lantern: `ring` 0..1, `up`, `low` (halves), `disc`. `art/objects/lantern/lab.js` has the few lines.

## 地面（S-a）への要望

- **腕になる前足の解き方**：`actor.ts` の `solve` は前足の付け根を目標の向きに回すので、仕事中の足が輪の前を横切り、足も常に真下しか向けない。`src/robots/acting/lantern-body.ts` の `leg(n, i, x, y, z, pole, sole)` を使ってほしい（ももの回し `JTurn*` まで使い、`pole` 1 で膝を外へ逃がす。入力は `JBody` の座標での足首と足裏の向き、戻り値は届かなかった長さ）。`pole` は手の目標の `w` × .75 を、約 .15 秒の遅れ2段でなめらかにしたもの（そのままだと、放した時にひざが1コマで回る）。足首の向きも同じだけならす。そのまま入れられる形は `art/objects/lantern/reach.js`。棒の体には `JTurn*` がないので、`rig.ts` の行にも足すか、ない時は今のままに。落ちる場面：`pick stone`（足が輪を隠す。`film.mjs "pick stone" --view front`、`?plain` で今の形）。
- **坂での足裏**：足先を `restEnd` で立てているので、坂でも足裏が水平のまま（10度で縁が 8 mm 浮く・刺さる）。上の `leg` は足裏の向きをそのまま受ける。落ちる場面：`pick nut slope`。
- **歩き出し**：`Planter.reset` の直後（`idle` が 0）に歩き出すと「setting off」の処理に入らず、残った足が 30 cm 後ろに引かれて体が 23 cm 沈む。`reset` で `idle` を大きな値にすれば直る。場面：`after the walk`（T7、.42 s）。
- **傾いた体の足裏**：`restEnd` で立てた足は体と一緒に傾くので、体を傾けると足裏が 7 mm 滑る。上の `leg` で直る。場面：`sign stuck`（T3）。
- **風の日の足幅**：嵐では足を 6 cm 広げたい（設計 2.2）。`Planter` に「立つ時の広がり」がない。いまは姿勢だけで表している。場面：`sign storm`。

## 仕事と会話（S-b）への要望

- いまの約束で動いている：`gesture` は行為の名前でも動作の名前でも受ける、`react` の `age` は起きてからの秒、小さなしぐさは `deed(...)`、物は `props.it`。
- **視線の上下**：`gaze.ts` は下を見る時に `eyeY` を足すが、ドットとランタンの体では `eyeY` は上が +。見る先が低いほど点が上へ動く。`eyeY` の2つの項の符号を逆に。場面：`sign gone`（床の1点を見るのに点が上がる）。
- **形の登録**：ランタンだけが使う小物は `src/robots/acting/lantern-things.ts` の `THINGS`（名前）と `shape(name)`。島の `useStock` の `names` と `lib.shape` に入れてほしい。石板は `public/models/lantern-slate.glb`（鍵 `lantern-slate`）。星 `s0..s5` と線 `l0..l4` は、番号が `chart.stars`・`chart.lines`（`lantern-jobs.ts`）より小さいものだけ見せる。
- `Snap.data` にほしい名前：`fetch` は `n`（拾う物の番号）と `kind`、`lab` は `op`（soak / knead / coil / watch）と `share`、`pit` は `share`（`pitDug` の割合）、`stackwood` は `n`。

## 島の絵（気づいたこと）

- 積み石：島の `buildCairns` は 22 cm ごとに置くので、上の段ほど石の間に最大 10 cm の隙間があく。演技では下の石に触れる高さに置くため、終わりに島の石へ替わる時に少し上がって見える。段の高さを石の大きさに合わせれば消える。
