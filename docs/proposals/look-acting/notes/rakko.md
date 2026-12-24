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

## 要望
