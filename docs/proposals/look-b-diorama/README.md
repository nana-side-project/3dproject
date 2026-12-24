# 画風B「箱庭」の見本

オーナーが 2026-12-24 に気に入った見本（浜の木陰の作業台に立つドット）の元です。島の画面にはまだ入っていません。

- `blender/`：形・質感・場面を作るスクリプト。`tex.py` → `sky.py` → `scene.py` の順に動かすと .blend と画ができます。
- `realtime/`：ブラウザで動かすための書き出しと表示。`export.py` → `pack.mjs`、表示は `main.js`。
- `frames/`：Blender の画とブラウザの画（どちらも仕上げの色調整あり）。
- `PLAN-draft.md`：作り替えの段階表の下書き。

スクリプト内のパスは作った環境の一時置き場のままです。.blend（約 85 MB）と .glb（約 20 MB）は、大きいので入れていません。

## 素材

| 素材 | 利用条件 | 入手先 |
|---|---|---|
| japanese_camphor_bark（樹皮） | CC0 | https://polyhaven.com/a/japanese_camphor_bark |
| kloofendal_48d_partly_cloudy_puresky（空） | CC0 | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky |
| そのほかの画像すべて | 自作（`blender/tex.py`） | なし |
