# ラッコ（R）の覚え書き

## 下の段の体（ドット・ランタン・カメマル）

関節と皮の割り当てを1つも動かさずに、頂点を抜くだけで段を作る道具。自分の体を書き出した後に1行：

```sh
node art/objects/rakko/levels.mjs public/models/dot.glb public/models/dot.glb art/objects/dot/entry.json
node art/objects/rakko/levels.mjs public/models/lantern.glb public/models/lantern.glb art/objects/lantern/entry.json
node art/objects/rakko/levels.mjs public/models/kamemaru.glb public/models/kamemaru.glb art/objects/kamemaru/entry.json
```

何度かけても同じ結果（古い下の段は捨てて作り直す）。`near` が 25,000 を超える体は `near` も 25,000 まで落とす（カメマル 38,924 → 24,629、ずれは 0.4 mm 以内）。枚数は `near=` `mid=` `far=` `shadow=` で変えられる。約1.5秒。

| 体 | near | mid（5 m から） | far（35 m から） | shadow | 書き出し |
|---|---|---|---|---|---|
| ドット | 24,622 | 7,975（2.6 mm） | 1,993（8.3 mm） | 430 | 1.40 MB |
| ランタン | 24,996 | 7,869（3.4 mm） | 1,991（9.4 mm） | 611 | 1.51 MB |
| カメマル | 24,629（0.4 mm） | 7,941（2.0 mm） | 1,996（7.5 mm） | 627 | 1.21 MB |
| ラッコ | 24,958 | 7,829 | 1,975 | 805 | 1.52 MB |

かっこは元の形からの最大のずれ。描く回数は段によらず元と同じ（影は1回）。関節を曲げた姿で 5 m と 35 m に並べて見比べた：`art/objects/rakko/stills/levels-others.jpg`。カメマルの far は、寄って見ると縁の甲板に暗い所が1つ残る。

`dot.glb` などは持ち主のファイルなので、ここからは書きかえていない。持ち主か、まとめる人が上の1行をかけてください。

## 決めたこと

- 歩幅は設計の .26 m ではなく .22 m。.26 では腰が 4 cm 沈み、腹が砂にもぐる。
- 立って物を持つ・食べる・ほおをこする時、腕（13.8 cm）が届かないので、肩が最大 3.4 cm 出て、頭が前へ下がる。前足だけが伸びることはない。
- 貝を割る振りは高さ 12 cm の真上ではなく、あごの下から腹の石まで約 16 cm の弧。真上だと前足が貝を離れる。
- 手首と足首の角度の制限はファイルから外した。90度を超える制限を3つの角で挟むと、1コマで半回転する（`Actor.within`）。

- 眠る時、前足はほお（`JHead` ±.056, −.060, .100）に置く。頭は少し起こして顔を水から出す。
- 渡した後は、体を向けかえるか .3 m 離れるまで立ったまま。すぐ四つんばいになると相手の足を突き抜ける。
- もぐる時、島は最初の瞬間から体を沈める。しりが最後に消えるように、逆立ちになるまで絵の側で水面に留める（最大 .42 m）。位置そのものは変えない。浮く時は胸まで（`under` が減るほど体を下げる）。
- 背骨と首の角度の制限を広げた（`JHip` は一周、`JHead` は前へ 1.9 まで）。水の上で丸まる姿勢が元の制限を超えていたため。
- 頭から底へもぐると、島の「底から .18 m」では頭が砂に入る。逆立ちの間だけ絵の側で底から離し、`p` .125 までに水平に戻す。
- 曲がる時に胸と腰を先に回さない。前足は砂に立っていて腕が短いので、先に回すと前足が滑る（T3 2,272 → 259）。
- 丸太を持つと後ろへ反って支える。小さな貝は胸に抱えて三本足で運ぶので、歩く間はほとんど見えない。

## 要望

- **index.ts（急ぎ）**：`look/acting-ground` の 170ffde4 で `acting-life-check.ts` が落ちる（乱数の数が変わる。住人のしたことは同じ）。原因は `load()` が3つのファイルを `Promise.all` で同時に読むこと：読み込み中に `Math.random` を差しかえる区間が重なり、島の乱数を飲みこむ。1つずつ `await` すると合格に戻ることを、手元の写しで確かめた。このため、その版はこの枝にまだ合流していない。
- **index.ts / stock**：同じ 170ffde4 が `models/rakko-ishi.glb`（`ownstone` `urchin` `crab` `clam` `half`、メートル）を読むようになった。細かい形が島で正しく出るかは、まだ見ていない。それより前の版では `Extra` の簡単な形で出る。
- **feet.ts**：振り向きの 6.42 秒と `a step up` で、ももと足首が1コマだけ速く回る（`rakko:turning about`、`rakko:a step up`）。
- **shared.ts（場面 `fetch`）**：運ぶ間の触れるずれが 1.4 cm（10場面とも）。自分の `collect` の場面では .4 cm なので、置き場所の与え方の違いらしい。原因は確かめていない。
- **film の世界**：`shore` で水に浮かず、`forage` の `under` もかからない。岸と、もぐる動きの確かめは `art/objects/rakko/lab/act.js` でしている。
- **art/kit/stage/material.js:43**：絵の無い材料（`rakko_skin`）でも `texture2D(map, …)` に置きかえるので、`art/make rakko` がエラーを1つ出す。ゲームの `acting/material.ts` では起きない。
- **talk.ts**：ラッコでは断る理由の名前が消える。`s.line.frame.why` から自分で描いているので、いまは困っていない。
- **film.cjs sheet**：黒い形で持ち物が隠れるので、「枝を運ぶ」がただ座る形に見える。
