# 画風B「箱庭」の見本

オーナーが 2026-12-24 に気に入った見本（浜の木陰の作業台に立つドット）の元です。島の画面にはまだ入っていません。

**島の物をこの質で作り直す道具は [`art/`](../../../art/RULES.md) にあります。** 動かすのはそちらです。ここは見本そのものの記録です。

- `frames/`：ブラウザで動く見本の画。`contact-sheet.jpg` が一覧、ほかは朝・昼前・夕・曇り・夜・寄り・1日の移り変わり。
- `blender/`：形と質感と場面を作ったスクリプト（`tex.py` → `scene.py`。`sky.py` は最初の静止画の空だけに使った）。
- `realtime/src/`：ブラウザでの表示（時刻で動く空・海・光・陰）。`realtime/build/`：書き出し、頂点ごとの陰の計算（`trace.cpp`）、圧縮、撮影。
- `PLAN-draft.md`：島の物を作り直す進め方（検証で直した版）。採択された仕様ではない。

スクリプトの中の `WORK/` は、作った環境の作業場所を置き換えた印です。このままでは動きません。作り直せる物（.blend、.glb、色の表）は大きいので入れていません。

表示は、描画を計算だけで行う環境で撮った画です。速さは確かめていません。

## 素材

| 素材 | 利用条件 | 入手先 |
|---|---|---|
| japanese_camphor_bark（樹皮） | CC0 | https://polyhaven.com/a/japanese_camphor_bark |
| kloofendal_48d_partly_cloudy_puresky（最初の静止画の空だけ。動く版の空は式で作る） | CC0 | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky |
| そのほかの画像すべて | 自作（`blender/tex.py`） | なし |
| 色の仕上げの表（AgX） | Blender で計算した値 | `realtime/build/lut_sky.py` |
| three.js、meshoptimizer | MIT | npm |
