# E01-ST-017 原画QC

DM専用。作者の採用と投影実機検証は別工程。
参照コミット `c154fd4a53de19a5bbfbda8e97e3015ed191bb66`。美術正本 v1.2。

[制作プロンプト](../prompts/E01-ST-017.txt)

## 試行 1  Regenerate

- 原本 `E01-ST-017-r01.png`、1672×941、3,043,566 bytes。
- 原本 SHA-256 `d3909314da77e113dcb78ee35defe4b37ed7b54bfc0624a0631d85726f3062cb`。
- 送信プロンプト SHA-256 `5ed4bc7a755bead55ab43d60a4738ed6ac3fc5cd2f5c540823c429881dd969e8`。
- 制作台帳プロンプト SHA-256 `5ed4bc7a755bead55ab43d60a4738ed6ac3fc5cd2f5c540823c429881dd969e8`。
- 5段階の明度分布  `[3.3, 49.32, 35.69, 9.85, 1.83]`%。明度0〜8は0.0%。
- 生成識別子 `exec-1ed6527c-ec87-4fbe-b2ac-ec5ba1c481e3`。
- 差戻し理由  封筒3通、製本具、背嚢の見分けは良好。机中央に電球と現代的な金属デスクライトが描かれ、壁・天井の余白も不足。次回は光源の形式だけを工芸的な炎灯へ変更する。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `assets/ruosuen-walk-mole-inn-20261117.webp`、元参照のSHA-256 `365b5f4f1550317bb9f3c9388b99a78277f5f7bf5cb49ed83b244866459a6304`。

## 試行 2  Regenerate

- 原本 `E01-ST-017-r01.png`、1672×941、2,966,663 bytes。
- 原本 SHA-256 `ac498d8389c44724580feb3b520834545a570591c0e7140ef6c918e909a33339`。
- 送信プロンプト SHA-256 `2fce07262e2e9e40229b3de697e6815d88a3b2e853d77b8fb09186a9199bbf3f`。
- 制作台帳プロンプト SHA-256 `5ed4bc7a755bead55ab43d60a4738ed6ac3fc5cd2f5c540823c429881dd969e8`。
- 5段階の明度分布  `[3.2, 51.94, 30.97, 11.51, 2.37]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: Approved E01-ST-001 (Style Anchor). Inherit only matte opaque gouache brushwork, restrained thin brown ink contours, muted saturation, and the color of the shadows. Do not copy the layout, buildings, props, or people.
Image 2: assets/ruosuen-walk-mole-inn-20261117.webp — Use ONLY for the comfortable color of lamplight on timber and the patina of well-used wood. Ignore the inn architecture, flags, guests, and food.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Small, tidy bookbinding workshop and home of a 58-year-old retired adventurer and bookbinder (Raul), filled with warm wood, handmade paper, bookbinding tools, three sealed envelopes on the desk, and a worn leather backpack hanging on the wall.
Emotional read: Quiet human warmth, lived-in contentment, and gentle emotional landing after a grand underground journey.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Sturdy, well-used wooden workbench holding a wooden bookbinding press, linen thread, needles, bone folder, stacked cream paper sheets, a half-bound book, and three sealed paper envelopes in one easy-to-count row near the front edge, with visible blank wood gaps between them and three individually visible flap seams (addresses are abstract, unreadable dash marks). Show gentle dry-brush wood wear along the desk edge and soft paper creases.
Midground focus: Neat wooden bookshelves filled with bound volumes, bundled old letters tied with twine, and a **well-worn leather-and-canvas adventurer's backpack** hanging from a wooden peg on the wall beside a leather craftsman's apron.
Background crowd: Strictly empty of people (quiet stage for tabletop roleplay; do not fix Raul's pose or face).

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Intimate human eye level at 1.5m from the doorway looking slightly diagonally across the desk toward the bookshelf wall; cozy, grounded 3D room scale contrasting sharply with the huge caverns earlier.
Resting space: Keep at least 30% of the frame as calm warm-shadowed timber wall and soft ceiling planes.
Lighting & Palette: One small preindustrial brass-framed candle lantern on a side shelf with amber candlelight falling over the cream paper and honey-toned wood; the workbench stays free of tall light fixtures; palette anchored to #635343, #927353, #BE9B6E, and #F1E8D8.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, or HDR bloom.
LIGHTING: Warm light from a real candle wick in a small freestanding brass-and-glass lantern on the side shelf, with soft indoor shadow falloff and readable midtones. No bulbs, curved electric task lamps, wire or electric fixtures.
ABSENT: Zero white flowers or Kuusetsuka petals on the desk (flowers have not been gifted yet), zero readable names or words on the three envelopes, zero portraits of former party members, zero manastone workshop machinery or glowing crystals, zero characters occupying the room. Across the frame, omit readable text, logos, watermarks, UI, borders, unapproved flags, crests or religious symbols, and modern manufactured fixtures. Keep all depicted architecture, furniture and figures coherently supported, with no floating light particles, gratuitous oversized crystals, or lens flares.
CONTINUITY: Exactly three envelopes on the wooden workbench, bookbinding tools clearly readable as craft, and one worn leather/canvas backpack on the wall.
```

</details>

- 生成識別子 `exec-495cd15a-66e3-424a-9234-0c1fd12976b4`。
- 変更した1変数  照明を机上電球から棚の小さなろうそくランタンへ
- 差戻し理由  電球は消え、封筒は3通。机と棚の接写に寄りすぎて、壁・天井の余白が30%未満。次回は扉から一歩引いた画角と家具の画面内占有だけを変更する。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `assets/ruosuen-walk-mole-inn-20261117.webp`、元参照のSHA-256 `365b5f4f1550317bb9f3c9388b99a78277f5f7bf5cb49ed83b244866459a6304`。

## 試行 3  Pass

- 原本 `E01-ST-017-r01.png`、1672×941、2,679,540 bytes。
- 原本 SHA-256 `2056b3bf3a092006f185b650d30d86b081436f22dd8f3f636b3c9c0bc7424c62`。
- 送信プロンプト SHA-256 `487224217b0c7f638b9b0f2ae071d681143ab5ba4203d674c4686f66fd31f69c`。
- 制作台帳プロンプト SHA-256 `5ed4bc7a755bead55ab43d60a4738ed6ac3fc5cd2f5c540823c429881dd969e8`。
- 5段階の明度分布  `[1.27, 44.13, 49.95, 4.1, 0.54]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: Approved E01-ST-001 (Style Anchor). Inherit only matte opaque gouache brushwork, restrained thin brown ink contours, muted saturation, and the color of the shadows. Do not copy the layout, buildings, props, or people.
Image 2: assets/ruosuen-walk-mole-inn-20261117.webp — Use ONLY for the comfortable color of lamplight on timber and the patina of well-used wood. Ignore the inn architecture, flags, guests, and food.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Small, tidy bookbinding workshop and home of a 58-year-old retired adventurer and bookbinder (Raul), filled with warm wood, handmade paper, bookbinding tools, three sealed envelopes on the desk, and a worn leather backpack hanging on the wall.
Emotional read: Quiet human warmth, lived-in contentment, and gentle emotional landing after a grand underground journey.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Sturdy, well-used wooden workbench holding a wooden bookbinding press, linen thread, needles, bone folder, stacked cream paper sheets, a half-bound book, and three sealed paper envelopes in one easy-to-count row near the front edge, with visible blank wood gaps between them and three individually visible flap seams (addresses are abstract, unreadable dash marks). Show gentle dry-brush wood wear along the desk edge and soft paper creases.
Midground focus: Neat wooden bookshelves filled with bound volumes, bundled old letters tied with twine, and a **well-worn leather-and-canvas adventurer's backpack** hanging from a wooden peg on the wall beside a leather craftsman's apron.
Background crowd: Strictly empty of people (quiet stage for tabletop roleplay; do not fix Raul's pose or face).

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Human eye level at 1.5m looking from just outside the room through its open doorway, at comfortable medium-wide distance. The workbench and its three papers sit in the lower third, small enough that a little floor and bench feet remain visible. A single slim bookshelf lives against the far left side with the backpack peg to its right.
Resting space: Keep more than one-third of the entire 16:9 image as uninterrupted low-contrast timber wall and a broad soft ceiling plane. Let the right half of the wall be beautifully bare, with a restrained wash and no additional shelves or scenery filling that quiet wall.
Lighting & Palette: One small preindustrial brass-framed candle lantern on a side shelf with amber candlelight falling over the cream paper and honey-toned wood; the workbench stays free of tall light fixtures; palette anchored to #635343, #927353, #BE9B6E, and #F1E8D8.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, or HDR bloom.
LIGHTING: Warm light from a real candle wick in a small freestanding brass-and-glass lantern on the side shelf, with soft indoor shadow falloff and readable midtones. No bulbs, curved electric task lamps, wire or electric fixtures.
ABSENT: Zero white flowers or Kuusetsuka petals on the desk (flowers have not been gifted yet), zero readable names or words on the three envelopes, zero portraits of former party members, zero manastone workshop machinery or glowing crystals, zero characters occupying the room. Across the frame, omit readable text, logos, watermarks, UI, borders, unapproved flags, crests or religious symbols, and modern manufactured fixtures. Keep all depicted architecture, furniture and figures coherently supported, with no floating light particles, gratuitous oversized crystals, or lens flares.
CONTINUITY: Exactly three envelopes on the wooden workbench, bookbinding tools clearly readable as craft, and one worn leather/canvas backpack on the wall.
```

</details>

- 生成識別子 `exec-70cc6b4d-a0eb-44ea-9797-3dcc1ea709dd`。
- 変更した1変数  扉越しの引き画と、壁と天井を広く残すフレーミング
- 生成  ChatGPT Image（Codex 内蔵 ImageGen）。
- 480×270の縮小・グレースケールと原寸を確認。休ませる区画 35.06%（必要 30%）。
- 休ませる区画の計測ポリゴン `[[[252, 35], [460, 33], [460, 210], [401, 211], [388, 197], [374, 186], [361, 177], [334, 169], [314, 168], [291, 173], [282, 166], [252, 164], [248, 143], [246, 122], [245, 87], [255, 71]], [[140, 1], [462, 0], [460, 22], [449, 31], [416, 33], [351, 30], [291, 33], [255, 31], [232, 36], [197, 32], [162, 29], [143, 22]], [[380, 225], [406, 225], [431, 227], [461, 224], [461, 269], [389, 269], [382, 258], [380, 244]]]`。
- 視認性の所見  480×270で三通を個別に数えられ、圧締具と使い込んだ背嚢が見える。壁の大きな面が少ない色数を保ち、グレーでは明るい紙を暖灯と別に読める。扉の柱は実景の木組みで、無人の作業場を卓で演じる余地がある。
- 7項目  主題とプレイ価値 2 / 筆致・画風・色 2 / 光源・尺度・接地 2 / 設定・地形 2 / 前後連続性 2 / 投影視認性 2 / 情報開示・自由度 2。
- 原本クロップ `[4, 2, 1668, 938]`。投影版は 1920×1080、sRGB、WebP 品質85。
- 投影版 295,808 bytes、削減率 88.96%。
- 投影版 SHA-256 `71597153f4254a17f4a914f235b4621c0ddff32a2bee8ce9a8296a10fc95ba79`。原本はリポジトリ外に保全。

### 即差戻し項目の確認

1. 地上の雪・霜・降雪と昼間の点灯  N/A 室内。
2. 地下PORT・大空洞の水面・水辺・通常帆船  N/A 港・船・水面なし。
3. 現代工業製品  OK 棚のガラス灯はろうそく灯。圧締具は木製で、糸・針・へら・紙束に工業製品なし。
4. 可読文字・看板・ロゴ・透かし・枠  OK 机上の3通に宛名の短い痕跡はあるが文字は判読不能。透かし・ロゴ・装飾枠なし。
5. 未承認の紋章・旗・宗教記号  OK 封蝋は小さな無紋の押し跡。旗、紋章、宗教記号なし。
6. 浮羽の位置と三枚翼・禁止船型  N/A 浮羽・船なし。
7. 人物・獣人の顔と描画様式  N/A 場を占有する人物なし。
8. 空雪花の造形・発光、鯨・花雪の先出し  N/A 贈る前の花は描かず、鯨・花雪もなし。
9. 無根拠の発光要素・構造・パースの破綻  OK 床と卓脚、卓上道具、棚板、壁の背嚢が接地・固定。照明は棚の小さなろうそくのみで、大結晶・粒子・フレアなし。
10. 012/013のカメラ・岩・葉・水位の固定  N/A 固定比較対の対象外。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `assets/ruosuen-walk-mole-inn-20261117.webp`、元参照のSHA-256 `365b5f4f1550317bb9f3c9388b99a78277f5f7bf5cb49ed83b244866459a6304`。
