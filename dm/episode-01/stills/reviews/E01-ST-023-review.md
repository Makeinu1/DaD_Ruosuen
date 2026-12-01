# E01-ST-023 原画QC

DM専用。作者の採用と投影実機検証は別工程。
参照コミット `c154fd4a53de19a5bbfbda8e97e3015ed191bb66`。美術正本 v1.2。

[制作プロンプト](../prompts/E01-ST-023.txt)

## 試行 1  Regenerate

- 原本 `E01-ST-023-r01.png`、1672×941、2,777,270 bytes。
- 原本 SHA-256 `436f6a5d048ef71936d436f4bd9d05f1fa39a7afe4ed9247787341eca5d69a7a`。
- 送信プロンプト SHA-256 `90d0db46a33ca5bb29b8035847bd729d44d7221a250115984a942d702e61b220`。
- 制作台帳プロンプト SHA-256 `90d0db46a33ca5bb29b8035847bd729d44d7221a250115984a942d702e61b220`。
- 5段階の明度分布  `[1.01, 19.08, 42.71, 36.21, 1.0]`%。明度0〜8は0.0%。
- 生成識別子 `exec-8a382edc-410b-4b32-9452-6f49203f4c8f`。
- 差戻し理由  空中PORT、船の3系統、前景の浮羽3枚は確認。背景の複数基が2枚翼にしか読めない。手前の乗客も仕様の中景点景限定から外れる。次回は副次的な人影・浮羽を画角から整理し、主浮羽1基の風景構図に絞る。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `dm/episode-01/stills/references/E01-ST-023-draft.webp`、元参照のSHA-256 `4fbb214ac5b47b1bbd84d4ddbeec1e68693fa4cf12b03640df88256571e05652`。
3. `dm/episode-01/stills/references/UG-P02-r02.webp`、元参照のSHA-256 `1716fb6de0ce5b7c705bbe1455e871526b7425fb33b8c51fa473408e9e95eb62`。
4. `dm/episode-01/stills/references/UG-PORT-04-r01.webp`、元参照のSHA-256 `6ec46879505368aa48b14c35ecb48a613bd26e190a79a440b29682edbd4f8f70`。

## 試行 2  Pass

- 原本 `E01-ST-023-r01.png`、1672×941、2,655,375 bytes。
- 原本 SHA-256 `f86663b7fdf06233d682f918902c5915c88b2871c88cc458b84941a138a7ca4c`。
- 送信プロンプト SHA-256 `786fc361720cfa32b8a3f229443c1176cd1719b9373e85a52a60114c91dc146c`。
- 制作台帳プロンプト SHA-256 `90d0db46a33ca5bb29b8035847bd729d44d7221a250115984a942d702e61b220`。
- 5段階の明度分布  `[0.43, 17.88, 28.14, 52.13, 1.43]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: Approved E01-ST-001 (Style Anchor). Inherit only matte opaque gouache brushwork, restrained thin brown ink contours, muted saturation, and the color of the shadows. Do not copy the layout, buildings, props, or people.
Image 2: dm/episode-01/stills/references/E01-ST-023-draft.webp — Use ONLY for the dramatic opening composition where the cliff face breaks away from the descending lift to reveal vast cavern depth. Exclude any water-like plane, incorrect rotor designs, oversupported deck tips, letterforms, and all ship silhouettes in that draft.
Image 3: dm/episode-01/stills/references/UG-P02-r02.webp — Use strictly for the cantilevered timber-and-iron TREE decks with vertical-axis 3-blade straight-wing Ukibane mounted ON TOP of the decks and open air space underneath. Use three straight vertical blades at 120-degree intervals. On the foremost rotor, offset all three blade silhouettes from the central mast at distinct screen x coordinates; all three full boards and the clear gaps between them can be counted at a glance. Distant secondary rotors can be outside the crop. Use the reference boards and bracket assembly only, excluding the sample-sheet border and large distant viaducts.
Image 4: dm/episode-01/stills/references/UG-PORT-04-r01.webp — Use for airborne mooring piers and approved A/B/C airship silhouettes (strictly no water surface anywhere). Exclude any visual cues for an ordinary water port, unapproved crests, and swan-shaped craft.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: The breathtaking moment the descending HOME lift clears the rock shaft and the vast First Light Great Cavern opens up, revealing cantilevered TREE decks topped with 3-blade vertical-axis Ukibane and airborne magic airships gliding through misty open air.
Emotional read: Sudden awe, breathtaking scale, and wonder ("release" after the narrow shaft).

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Near timber railing of the descending HOME lift and the jagged edge of the cliff wall parting to the left, with dry-brush grain on the weathered railing and rough stone overhang.
Midground focus: Boldly cantilevered timber-and-iron slab decks (TREE) extending from the left cliff wall into empty air, with deep open air clearly visible beneath. Carry the decks into the rock with credible compact brackets near the cliff and masonry arch exits; the slender spurs cantilever from those attachments. Mounted cleanly ON TOP of the deck spurs are vertical-axis 3-blade straight-wing Ukibane (three vertical wooden blades with diagonal white stripes held 120 degrees apart by upper/lower arms on a central mast rising from an octagonal truncated-stone-and-iron base, fenced off from walkways).
Background elements: Vast subterranean cavern (roughly 500m wide by 900m long) receding in cool atmospheric haze, distant rock tunnels, airborne PORT piers along the cliff walls, and scattered approved airships in mid-air: Type A with elongated gas cells carrying suspended wooden hulls, Type B with two fore-and-aft trussed towers carrying separate ring-guarded horizontal three-blade rotors, and Type C with hinged canvas wings and a swallow tail. Reserve the vertical three-blade form for deck-mounted Ukibane. Tiny human silhouettes on the midground TREE deck provide scale.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Slightly downward human vantage from the open lift platform; compose one demonstration rotor and a clean cliff-framed reveal with a coherent 3D perspective. The very near frame contains only the bare lift railing and the receding rough wall. The only visible Ukibane is the clearly readable three-blade one on the primary left TREE deck. Any other TREE wings and rotors are outside the view or hidden completely by rock, and the only people within the shot are tiny silhouettes on the middle-distance decks. The airships still occupy distinct open distances.
Resting space: Stage three broad values: near railing and rock in dark slate, deck branches and piers in the middle value, and pale upper haze in the light value. Keep at least 40% of the frame as open misty cavern air and simplified pale blue-slate atmospheric distance so ships and decks breathe.
Lighting & Palette: Soft natural daylight filtering down from the high surface chasm above, creating layered cool blue-slate depth, punctuated by tiny warm amber lanterns on piers and ships; palette anchored to #293C50, #506878, #7995A4, and #DBB77B.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating magic particles.
LIGHTING: Natural cavern air haze from above plus tiny localized warm lanterns; no glowing white spheres or harsh god-rays.
ABSENT: Zero water surface, zero lake, zero sea, zero normal sailboats, zero swan-shaped C-04 airships, zero Ukibane mounted underneath decks, zero 2-blade or windmill propellers, zero massive diagonal support pillars under deck tips, zero modern station signage or readable text. Across the frame, omit readable text, logos, watermarks, UI, borders, unapproved flags, crests or religious symbols, and modern manufactured fixtures. Keep all depicted architecture, furniture and figures coherently supported, with no floating light particles, gratuitous oversized crystals, or lens flares.
CONTINUITY: Airborne ships are held by lines to the cliffside PORT piers in open air; decks are partial branches leaving vast open air below; Ukibane have exactly 3 vertical straight blades on top of decks.
```

</details>

- 生成識別子 `exec-2803a63d-5d83-40f6-b274-f658b9f206a6`。
- 変更した1変数  副次的な人影・浮羽を整理し、主浮羽1基を見せる構図
- 生成  ChatGPT Image（Codex 内蔵 ImageGen）。
- 480×270の縮小・グレースケールと原寸を確認。休ませる区画 40.24%（必要 40%）。
- 休ませる区画の計測ポリゴン `[[[152, 5], [182, 3], [208, 2], [216, 5], [214, 20], [202, 25], [183, 22], [180, 96], [172, 110], [157, 106], [151, 86], [139, 65], [120, 57], [118, 36], [139, 26]], [[224, 2], [479, 0], [460, 28], [441, 42], [432, 66], [413, 81], [396, 89], [379, 94], [359, 102], [345, 114], [337, 115], [310, 116], [298, 116], [286, 115], [285, 103], [269, 96], [249, 101], [236, 102], [231, 86], [248, 85], [250, 27]], [[112, 152], [143, 145], [186, 143], [221, 139], [262, 137], [290, 132], [294, 115], [319, 116], [320, 127], [331, 137], [350, 133], [356, 126], [361, 114], [377, 117], [369, 129], [367, 145], [394, 150], [415, 157], [425, 164], [397, 168], [374, 164], [335, 178], [299, 190], [280, 198], [282, 213], [325, 217], [351, 228], [380, 228], [398, 237], [393, 265], [316, 266], [298, 258], [271, 250], [251, 247], [235, 238], [204, 231], [184, 228], [151, 224], [127, 216], [111, 205], [107, 188], [119, 191], [143, 196], [169, 203], [187, 206], [222, 207], [252, 202], [261, 188], [262, 167], [233, 160], [201, 159], [183, 163], [167, 174], [153, 185], [138, 183], [115, 180]], [[385, 227], [420, 222], [427, 229], [439, 224], [433, 242], [426, 251], [420, 269], [395, 269], [393, 251]], [[256, 90], [263, 87], [275, 93], [269, 102], [264, 110], [254, 112]], [[277, 90], [297, 87], [304, 93], [294, 101], [288, 112], [279, 110]], [[111, 187], [135, 186], [142, 190], [162, 186], [171, 187], [172, 200], [146, 196], [112, 193]], [[139, 201], [163, 205], [178, 203], [194, 211], [220, 215], [226, 221], [243, 226], [253, 240], [227, 240], [203, 232], [182, 226], [161, 222], [143, 213]], [[398, 7], [473, 1], [466, 13], [448, 43], [448, 58], [440, 68], [434, 82], [411, 92], [423, 70], [429, 44]], [[45, 12], [83, 9], [106, 4], [130, 5], [111, 21], [91, 34], [83, 44], [71, 40], [51, 49], [39, 63], [31, 68], [35, 49]]]`。
- 視認性の所見  480×270でも前景のHOMEの柵、左から張り出すTREEと3枚翼、対岸に迫る遠い岩盤の順に読める。船の周りは暗い水面ではなく、岩壁から宙へ続く青灰色の大気遠近。003の閉じた縦穴から、同じ寒色と木の暖色を引き継いで視界の広さだけを大きく変える。
- 7項目  主題とプレイ価値 2 / 筆致・画風・色 2 / 光源・尺度・接地 2 / 設定・地形 2 / 前後連続性 2 / 投影視認性 2 / 情報開示・自由度 2。
- 原本クロップ `[4, 2, 1668, 938]`。投影版は 1920×1080、sRGB、WebP 品質85。
- 投影版 264,838 bytes、削減率 90.03%。
- 投影版 SHA-256 `410757c974d3c2abab137575f1b36a5daefd163ed96a7202346fa70f9422a9de`。原本はリポジトリ外に保全。

### 即差戻し項目の確認

1. 地上の雪・霜・降雪と昼間の点灯  N/A 大空洞の地下景。
2. 地下PORT・大空洞の水面・水辺・通常帆船  OK 下層の霧に水面・岸・反射はなし。船は空中、右の船は岸壁桟橋と索で繋がる。
3. 現代工業製品  OK 岩の開口部、木と鉄の床版、木の巻上げ、石と真鍮。近代設備や看板なし。
4. 可読文字・看板・ロゴ・透かし・枠  OK 可読文字・印章・透かし・装飾枠は見当たらない。
5. 未承認の紋章・旗・宗教記号  OK 白い斜線は浮羽の塗装で紋章・旗ではない。宗教記号もなし。
6. 浮羽の位置と三枚翼・禁止船型  OK 浮羽1基は床版上。支柱とは別に左右と奥中央の3枚の直線翼を確認。Aのガス嚢、Bの前後リング付き水平回転翼、Cの双翼と燕尾。白鳥型なし。
7. 人物・獣人の顔と描画様式  OK 人物は中景桟橋上の小さな点景。顔を読ませないマットな筆致。
8. 空雪花の造形・発光、鯨・花雪の先出し  N/A 空雪花・鯨・花雪なし。
9. 無根拠の発光要素・構造・パースの破綻  OK TREEは岩盤側の短いブラケット・根元に支持を集め、先端下部は開けている。船は接岸索・気嚢・翼に対応。光は桟橋の灯具に付随する。
10. 012/013のカメラ・岩・葉・水位の固定  N/A 固定比較対の対象外。

### 実際の参照順

1. `@E01-ST-001`、元参照のSHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
2. `dm/episode-01/stills/references/E01-ST-023-draft.webp`、元参照のSHA-256 `4fbb214ac5b47b1bbd84d4ddbeec1e68693fa4cf12b03640df88256571e05652`。
3. `dm/episode-01/stills/references/UG-P02-r02.webp`、元参照のSHA-256 `1716fb6de0ce5b7c705bbe1455e871526b7425fb33b8c51fa473408e9e95eb62`。
4. `dm/episode-01/stills/references/UG-PORT-04-r01.webp`、元参照のSHA-256 `6ec46879505368aa48b14c35ecb48a613bd26e190a79a440b29682edbd4f8f70`。
