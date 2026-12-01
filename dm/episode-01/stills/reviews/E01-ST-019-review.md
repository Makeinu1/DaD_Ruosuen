# E01-ST-019 原画QC

DM専用。作者の採用と投影実機検証は別工程。
参照コミット `c154fd4a53de19a5bbfbda8e97e3015ed191bb66`。美術正本 v1.2。

[制作プロンプト](../prompts/E01-ST-019.txt)

## 試行 1  Regenerate

- 原本 `E01-ST-019-r01.png`、1672×941、3,052,957 bytes。
- 原本 SHA-256 `b07b56e81f54d0efa6516a2bb0a04cc0f0e4ef3c58e2730c857229d19ecd87a6`。
- 送信プロンプト SHA-256 `65cd572e67bb0136fd2b3dee4a384620d422a8a6b84712e56bfb3e9d70b91855`。
- 制作台帳プロンプト SHA-256 `65cd572e67bb0136fd2b3dee4a384620d422a8a6b84712e56bfb3e9d70b91855`。
- 5段階の明度分布  `[0.42, 34.68, 41.9, 17.99, 5.01]`%。明度0〜8は0.0%。
- 生成識別子 `exec-79161230-82f3-4e2f-ae13-1aef2a352fcb`。
- 差戻し理由  地図と巻図棚、水平のホール、灯具は良好。左窓の外に白く積もった屋根が見え、無雪ルールに抵触。壁と床の閑静部も不足。次回は、屋外を画角外にした高窓の光の扱いだけ調整。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `assets/ruosuen-walk-maps-20261117.webp`、元参照のSHA-256 `0889e7f74bb7c3bcef1b9cd67ab70dfa410b9410f484323314a106808265d7aa`。
3. `dm/episode-01/stills/references/JOB-04-r01.webp`、元参照のSHA-256 `da2d121dc70eadc406391180d812ddc727c35ec05781e5f776632fc4e470b3aa`。

## 試行 2  Regenerate

- 原本 `E01-ST-019-r01.png`、1672×941、3,223,965 bytes。
- 原本 SHA-256 `6fc3c56ec59d03df469a2e267ea368811e0aa4489500537a6658e464251a04c3`。
- 送信プロンプト SHA-256 `a5894e94ab41b6fa26a7f69d6a954a35880b5c782f6df917bad8fa9507779b94`。
- 制作台帳プロンプト SHA-256 `65cd572e67bb0136fd2b3dee4a384620d422a8a6b84712e56bfb3e9d70b91855`。
- 5段階の明度分布  `[1.9, 27.43, 44.43, 23.66, 2.58]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: Approved E01-ST-001 (Style Anchor). Inherit only matte opaque gouache brushwork, restrained thin brown ink contours, muted saturation, and the color of the shadows. Do not copy the layout, buildings, props, or people.
Image 2: assets/ruosuen-walk-maps-20261117.webp — Use ONLY the scroll-storage joinery, an interior stone arch, and wood drafting surfaces. Disregard the foreground staff, outdoor cavern through the arch, any sample labels or legible map marks, and the reference frame.
Image 3: dm/episode-01/stills/references/JOB-04-r01.webp — Reference for scholar/archivist muted slate-olive garments.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Working interior hall of the Royal Cartographic Institute, combining a foreground wooden drafting table covered with rolled maps and measuring tools with deep stone-arched aisles of neatly stored map scrolls.
Emotional read: Practical public institution built on generations of careful measurement and shared knowledge.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Large worn oak drafting table with unrolled parchment maps (purely abstract contour lines, zero readable labels), brass dividers, wooden straightedge, inkwell, and weighted paper stones; visible brush texture on the table corner and rolled paper edges.
Midground focus (1-2 figures max): One or two quiet archivists in muted slate-blue and olive scholar robes sorting rolled maps at a far shelf (optionally an elderly gnome silhouette in round spectacles seen at mid-distance without blocking the desk).
Background crowd: Mostly empty, quiet working library atmosphere.
Keep any visible nonhuman face anatomically appropriate, with clothing and furniture fitted to the body.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Eye level at 1.55m looking past the foreground worktable down a deep stone-arched hall lined with cubbyhole scroll shelves.
Resting space: Keep at least 30% of the frame as quiet stone vaulting and soft shadowed floor planes.
Lighting & Palette: Cool clear winter daylight descends from high arched clerestory openings above the frame; the viewer sees a broad, uninterrupted wash of pale cool light across tall interior limestone and open floor, and sees no exteriors through any window. Small amber candles inside portable wrought-iron glass lanterns balance the cool light; palette anchored to #65717E, #666E55, #B7AA90, and #80665A.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, or HDR bloom.
LIGHTING: Natural winter window light plus small candle lanterns in iron and glass. Exclude bulbs and modern task lights.
ABSENT: Zero readable map text or place names, zero unapproved royal crests or banners, zero ornate throne-room luxury, zero modern office furniture. Across the frame, omit readable text, logos, watermarks, UI, borders, unapproved flags, crests or religious symbols, and modern manufactured fixtures. Keep all depicted architecture, furniture and figures coherently supported, with no floating light particles, gratuitous oversized crystals, or lens flares.
CONTINUITY: Lived-in working archive, not a palace; horizontal breadth of map storage and drafting tables.
```

</details>

- 生成識別子 `exec-3dd0f979-787d-4787-ba05-6c868a06992c`。
- 変更した1変数  高窓の採光を室内の面で受け、屋外を画角外に置く
- 差戻し理由  窓外の積雪は解消。石のアーチ・閲覧通路・地図作業は読めるが、密集した小物と連層のアーチで静かな影面は21.07%。次回は卓と書架の占有を抑え、石壁と床を大きな面として残す画角に変更する。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `assets/ruosuen-walk-maps-20261117.webp`、元参照のSHA-256 `0889e7f74bb7c3bcef1b9cd67ab70dfa410b9410f484323314a106808265d7aa`。
3. `dm/episode-01/stills/references/JOB-04-r01.webp`、元参照のSHA-256 `da2d121dc70eadc406391180d812ddc727c35ec05781e5f776632fc4e470b3aa`。

## 試行 3  Pass

- 原本 `E01-ST-019-r01.png`、1672×941、2,949,393 bytes。
- 原本 SHA-256 `eb5a2b93366bb6e5f2720d3c01bdb71312cefa59d84333a8a0c7afd8c7cd3ba4`。
- 送信プロンプト SHA-256 `39daa8af80b8ca6c38f6946f279f74fece861991601ac71bac178a84e98ace19`。
- 制作台帳プロンプト SHA-256 `65cd572e67bb0136fd2b3dee4a384620d422a8a6b84712e56bfb3e9d70b91855`。
- 5段階の明度分布  `[0.89, 22.77, 54.49, 21.42, 0.42]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: Approved E01-ST-001 (Style Anchor). Inherit only matte opaque gouache brushwork, restrained thin brown ink contours, muted saturation, and the color of the shadows. Do not copy the layout, buildings, props, or people.
Image 2: assets/ruosuen-walk-maps-20261117.webp — Use ONLY the scroll-storage joinery, an interior stone arch, and wood drafting surfaces. Disregard the foreground staff, outdoor cavern through the arch, any sample labels or legible map marks, and the reference frame.
Image 3: dm/episode-01/stills/references/JOB-04-r01.webp — Reference for scholar/archivist muted slate-olive garments.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Working interior hall of the Royal Cartographic Institute, combining a foreground wooden drafting table covered with rolled maps and measuring tools with deep stone-arched aisles of neatly stored map scrolls.
Emotional read: Practical public institution built on generations of careful measurement and shared knowledge.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Large worn oak drafting table with unrolled parchment maps (purely abstract contour lines, zero readable labels), brass dividers, wooden straightedge, inkwell, and weighted paper stones; visible brush texture on the table corner and rolled paper edges.
Midground focus (1-2 figures max): One or two quiet archivists in muted slate-blue and olive scholar robes sorting rolled maps at a far shelf (optionally an elderly gnome silhouette in round spectacles seen at mid-distance without blocking the desk).
Background crowd: Mostly empty, quiet working library atmosphere.
Keep any visible nonhuman face anatomically appropriate, with clothing and furniture fitted to the body.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Eye level at 1.55m, looking across the width of a deep low-vaulted chart hall. On the left, the foreground drafting bench is a small corner, with one single set of cubbies on that side. On the right, a long empty indoor walkway remains broad between two stone arches, with occasional small shelving well back. The two workers are small figures by the far bench and shelving.
Resting space: Make the empty right half of the room a large quiet light-gray upper stone wall and broad low-contrast dark stone floor, with just two widely spaced supports. These contiguous areas must cover more than 36% of the canvas; do not repeat shelves, lamps or furniture along that quiet side.
Lighting & Palette: Cool clear winter daylight descends from high arched clerestory openings above the frame; the viewer sees a broad, uninterrupted wash of pale cool light across tall interior limestone and open floor, and sees no exteriors through any window. Small amber candles inside portable wrought-iron glass lanterns balance the cool light; palette anchored to #65717E, #666E55, #B7AA90, and #80665A.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, or HDR bloom.
LIGHTING: Natural winter window light plus small candle lanterns in iron and glass. Exclude bulbs and modern task lights.
ABSENT: Zero readable map text or place names, zero unapproved royal crests or banners, zero ornate throne-room luxury, zero modern office furniture. Across the frame, omit readable text, logos, watermarks, UI, borders, unapproved flags, crests or religious symbols, and modern manufactured fixtures. Keep all depicted architecture, furniture and figures coherently supported, with no floating light particles, gratuitous oversized crystals, or lens flares.
CONTINUITY: Lived-in working archive, not a palace; horizontal breadth of map storage and drafting tables.
```

</details>

- 生成識別子 `exec-e632254e-668d-4e4f-bd5d-3b0f47de04db`。
- 変更した1変数  卓と書架の画面内占有を縮め、石壁と床を大きく確保
- 生成  ChatGPT Image（Codex 内蔵 ImageGen）。
- 480×270の縮小・グレースケールと原寸を確認。休ませる区画 31.79%（必要 30%）。
- 休ませる区画の計測ポリゴン `[[[305, 4], [397, 1], [415, 1], [419, 12], [432, 29], [434, 53], [434, 80], [433, 118], [432, 156], [426, 159], [401, 159], [382, 158], [366, 156], [341, 156], [321, 153], [306, 151], [300, 139], [300, 106], [301, 82], [303, 50]], [[234, 155], [259, 153], [268, 160], [310, 160], [333, 163], [350, 163], [372, 164], [400, 169], [425, 169], [479, 177], [479, 269], [356, 269], [352, 251], [348, 234], [350, 221], [355, 214], [352, 205], [343, 206], [332, 207], [324, 202], [312, 199], [291, 197], [281, 190], [263, 183], [252, 176], [236, 176], [220, 170], [210, 173], [203, 168], [204, 164], [217, 159]], [[152, 0], [202, 0], [224, 1], [242, 10], [261, 20], [279, 32], [284, 37], [283, 53], [274, 51], [257, 39], [242, 33], [219, 26], [205, 22], [188, 24], [180, 26], [166, 30], [152, 41], [138, 48], [134, 40], [137, 30]]]`。
- 視認性の所見  縮小でも作図卓、巻図棚、右へ開く平らな通路を判別。大きな石壁と低い床の面を連続させ、グレーで窓の光、暖灯、床の影を読み分けられる。机の測量器具を入口にして、空間を横方向へ読ませる。
- 7項目  主題とプレイ価値 2 / 筆致・画風・色 2 / 光源・尺度・接地 2 / 設定・地形 2 / 前後連続性 2 / 投影視認性 2 / 情報開示・自由度 2。
- 原本クロップ `[4, 2, 1668, 938]`。投影版は 1920×1080、sRGB、WebP 品質85。
- 投影版 369,286 bytes、削減率 87.48%。
- 投影版 SHA-256 `747616173575fe9fa78a36a74d1213d12667c53640a6f7f6907e944488341a0c`。原本はリポジトリ外に保全。

### 即差戻し項目の確認

1. 地上の雪・霜・降雪と昼間の点灯  N/A 室内。高窓に外の街や積雪なし。
2. 地下PORT・大空洞の水面・水辺・通常帆船  N/A 地図院の内観。PORT・船なし。
3. 現代工業製品  OK 木製平机と書架、石のアーチ、真鍮の測量具、紙・インク、ろうそく灯。現代設備なし。
4. 可読文字・看板・ロゴ・透かし・枠  OK 地図は地形等高線と筆線で、地名やラベルは読めない。画面枠、ロゴ、署名なし。
5. 未承認の紋章・旗・宗教記号  OK 旗・王家の紋章・宗教記号なし。
6. 浮羽の位置と三枚翼・禁止船型  N/A 浮羽・船なし。
7. 人物・獣人の顔と描画様式  OK 職員2人を中景に置き、顔と布は抑制した絵本調。
8. 空雪花の造形・発光、鯨・花雪の先出し  N/A 空雪花・鯨・花雪なし。
9. 無根拠の発光要素・構造・パースの破綻  OK アーチの柱脚、通路と卓脚、作業者の手と巻図の接点を確認。巨大結晶、光粒、フレアなし。
10. 012/013のカメラ・岩・葉・水位の固定  N/A 固定比較対の対象外。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `assets/ruosuen-walk-maps-20261117.webp`、元参照のSHA-256 `0889e7f74bb7c3bcef1b9cd67ab70dfa410b9410f484323314a106808265d7aa`。
3. `dm/episode-01/stills/references/JOB-04-r01.webp`、元参照のSHA-256 `da2d121dc70eadc406391180d812ddc727c35ec05781e5f776632fc4e470b3aa`。
