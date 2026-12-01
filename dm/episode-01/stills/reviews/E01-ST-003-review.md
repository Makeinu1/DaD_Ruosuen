# E01-ST-003 原画QC

DM専用。作者の採用と投影実機検証は別工程。
参照コミット `c154fd4a53de19a5bbfbda8e97e3015ed191bb66`。美術正本 v1.2。

[制作プロンプト](../prompts/E01-ST-003.txt)

## 試行 1  Regenerate

- 原本 `E01-ST-003-r01.png`、1672×941、2,871,224 bytes。
- 原本 SHA-256 `0bb1e1bd7ecd2d93eddf19e658a8cfa6764bcb4b151efe20390355b218dcf155`。
- 送信プロンプト SHA-256 `51af8f229921561e084758b353838bf2b14c1e18006e32986d6f10759afa0856`。
- 制作台帳プロンプト SHA-256 `51af8f229921561e084758b353838bf2b14c1e18006e32986d6f10759afa0856`。
- 5段階の明度分布  `[0.35, 42.03, 47.29, 9.72, 0.61]`%。明度0〜8は0.0%。
- 生成識別子 `exec-84b68555-8833-46d1-b963-d99d7ada672c`。
- 差戻し理由  灰色の岩壁と霧の低密度面が35%に届かない。遠端に横柵のない板床が空中で切れ、右の乗客が柵の外の狭い側に立つように見える。次回は昇降床全体と竪穴を見せるカメラ距離・構図を変更。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `dm/episode-01/stills/references/UG-P01-r02.webp`、元参照のSHA-256 `b7d9ae0fadfaf6b47bb199d621cb0100ff761cfd480bb43c37f41f92986bd700`。
3. `dm/episode-01/stills/references/UG-P01b-r01.webp`、元参照のSHA-256 `084bd328b4c435f12617caa7b8637bd6487ed22d4fe400f8431ad04072780da3`。

## 試行 2  Pass

- 原本 `E01-ST-003-r01.png`、1672×941、2,740,441 bytes。
- 原本 SHA-256 `872b7416866ae6cfd44bf121a7a30f3591a67bce8e84b218c604dceebc752282`。
- 送信プロンプト SHA-256 `6ddd72599e825c5b07060f42a2d9e91dbaae85367371397235ef8349fa05db38`。
- 制作台帳プロンプト SHA-256 `51af8f229921561e084758b353838bf2b14c1e18006e32986d6f10759afa0856`。
- 5段階の明度分布  `[0.19, 25.77, 49.85, 23.19, 1.0]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: Approved E01-ST-001 (Style Anchor). Inherit only matte opaque gouache brushwork, restrained thin brown ink contours, muted saturation, and the color of the shadows. Do not copy the layout, buildings, props, or people.
Image 2: dm/episode-01/stills/references/UG-P01-r02.webp — Use ONLY the design of the timber-and-iron lift platform, solid guide rails, hoist cables, pulleys, and counterweights. Exclude the sample sheet perimeter, crowds, loading stations, airships, and open cavern. The platform is inside a single close rock shaft.
Image 3: dm/episode-01/stills/references/UG-P01b-r01.webp — Use for the manastone-shoveling engineer labor feel and subtle muted crystal reaction glow (strictly no fire, coal smoke, or soot).

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Descending inside the open timber-and-iron great lift HOME down a narrow vertical rock shaft, with visibility deliberately enclosed by cliff walls before the underground cavern opens.
Emotional read: Contained tension and rising anticipation ("squeeze" before the grand reveal).

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Heavy timber deck planks, weathered black-iron guardrails, thick braided hoist cables, riveted guide rails, and a wooden crate of low-grade manastone shards with a worn iron shovel and oil can; show subtle dry-brush scuffing on the timber rail and iron brackets.
Midground focus (2-3 figures max): One lift operator or engineer in heavy work gloves and muted slate-brown coat tending a mechanical brake lever beside a faint, contained mineral reaction light, plus one or two travelers seen from behind gripping the rail.
Background crowd: Minimal; at most one or two faceless passenger silhouettes further along the open platform.
Keep any visible nonhuman face anatomically appropriate, with clothing and furniture fitted to the body.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Eye level at 1.6m from the back half of the single descending lift, looking down and forward across its entire visibly connected deck. Use a slightly wider angle than a two-shot, so the deck is a small, complete shape in the lower third, all people stand on the shared timber boards inside a continuous waist-high perimeter guardrail across the far edge, and the cool shaft dominates above them. Damp stone shaft walls frame a narrow vertical corridor and hide the cavern.
Resting space: At least 42% of the whole image is intentionally low contrast and quiet: broad matte blue-gray rock planes and a single simple center mist wash, without small fissure marks or added lamps there.
Lighting & Palette: Narrow shaft of cool winter daylight filtering down from far above contrasted with one or two warm amber working lanterns on the lift frame; palette anchored to #293C50, #506878, #7995A4, and #DBB77B.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, or HDR lens flare.
LIGHTING: Subtle cool daylight from top and small amber work lanterns; muted reaction light only.
ABSENT: Zero fire, zero combustion flames, zero coal smoke, zero heavy soot, zero modern enclosed glass/steel elevator cab, zero premature reveal of the wide cavern or flying airships below, zero readable text or gauges. Across the frame, omit readable text, logos, watermarks, UI, borders, unapproved flags, crests or religious symbols, and modern manufactured fixtures. Keep all depicted architecture, furniture and figures coherently supported, with no floating light particles, gratuitous oversized crystals, or lens flares.
CONTINUITY: Open timber-iron mechanical lift with counterweights and guide rails; spent manastone remains solid physical gravel, not burned ash.
```

</details>

- 生成識別子 `exec-31263a6a-64cd-43c4-9c79-9a9734db9b04`。
- 変更した1変数  昇降床全体と竪穴が読めるカメラ構図
- 生成  ChatGPT Image（Codex 内蔵 ImageGen）。
- 480×270の縮小・グレースケールと原寸を確認。休ませる区画 35.27%（必要 35%）。
- 休ませる区画の計測ポリゴン `[[[114, 16], [155, 6], [221, 0], [317, 1], [342, 12], [337, 26], [334, 62], [341, 76], [369, 77], [369, 110], [350, 117], [333, 134], [312, 130], [284, 136], [269, 163], [263, 181], [199, 182], [190, 169], [182, 151], [176, 141], [163, 134], [148, 135], [135, 145], [115, 144], [98, 173], [87, 180], [87, 76], [110, 73]], [[54, 31], [69, 27], [67, 46], [65, 99], [64, 150], [54, 155], [53, 106]], [[66, 165], [78, 168], [77, 223], [68, 216], [62, 195]], [[191, 190], [207, 190], [207, 201], [191, 202]], [[214, 190], [230, 190], [230, 201], [213, 201]], [[237, 190], [258, 189], [257, 201], [235, 201]], [[191, 206], [207, 206], [207, 221], [191, 219]], [[214, 206], [230, 205], [230, 220], [213, 220]], [[236, 205], [256, 205], [255, 218], [235, 220]], [[191, 226], [207, 225], [207, 235], [191, 235]], [[214, 225], [230, 225], [230, 236], [214, 236]], [[236, 225], [254, 223], [253, 236], [235, 236]], [[134, 245], [159, 244], [190, 245], [224, 241], [250, 242], [258, 248], [254, 269], [133, 269], [113, 264], [114, 251]]]`。
- 視認性の所見  縮小・グレースケールで竪穴の青灰の霧と地に足のついた開放乗床を確認。灯具2点の暖色と機関の小さな鉱石反応だけが局所的に明るい。岩壁で先の広がりを遮り、続く023の開放を温存する。
- 7項目  主題とプレイ価値 2 / 筆致・画風・色 2 / 光源・尺度・接地 2 / 設定・地形 2 / 前後連続性 2 / 投影視認性 2 / 情報開示・自由度 2。
- 原本クロップ `[4, 2, 1668, 938]`。投影版は 1920×1080、sRGB、WebP 品質85。
- 投影版 310,110 bytes、削減率 88.68%。
- 投影版 SHA-256 `55f09bcfc0349c986b596591019e533ce78bb9a53a63d8dc6280755d427fefa3`。原本はリポジトリ外に保全。

### 即差戻し項目の確認

1. 地上の雪・霜・降雪と昼間の点灯  N/A 地下の竪穴。
2. 地下PORT・大空洞の水面・水辺・通常帆船  N/A PORTや大空洞は画角外。
3. 現代工業製品  OK 木梁と黒鉄のレール、吊索、巻胴、石の釣合錘に限定。近代エレベーターや表示はない。
4. 可読文字・看板・ロゴ・透かし・枠  OK 可読文字・透かし・枠・計器表示は見当たらない。
5. 未承認の紋章・旗・宗教記号  OK 旗・紋章・宗教シンボルは見当たらない。
6. 浮羽の位置と三枚翼・禁止船型  N/A 浮羽・船の先出しなし。
7. 人物・獣人の顔と描画様式  OK 旅人は後ろ姿で、機関士は重みのある作業姿勢。光沢CGや写真調ではない。
8. 空雪花の造形・発光、鯨・花雪の先出し  N/A 空雪花・鯨・花雪なし。
9. 無根拠の発光要素・構造・パースの破綻  OK 柵内の共有木床に3人が接地し、巻胴・吊索・軌条と錘の位置関係が読める。鉱石は小さく、反応光は機関の窓内に収まる。粒子やフレアなし。
10. 012/013のカメラ・岩・葉・水位の固定  N/A 固定比較対の対象外。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `dm/episode-01/stills/references/UG-P01-r02.webp`、元参照のSHA-256 `b7d9ae0fadfaf6b47bb199d621cb0100ff761cfd480bb43c37f41f92986bd700`。
3. `dm/episode-01/stills/references/UG-P01b-r01.webp`、元参照のSHA-256 `084bd328b4c435f12617caa7b8637bd6487ed22d4fe400f8431ad04072780da3`。
