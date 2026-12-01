# E01-ST-001 原画QC

DM専用。作者の採用と投影実機検証は別工程。
参照コミット `c154fd4a53de19a5bbfbda8e97e3015ed191bb66`。美術正本 v1.2。

[制作プロンプト](../prompts/E01-ST-001.txt)

## 試行 1  Regenerate

- 原本 `E01-ST-001-r01.png`、1672×941、3,253,020 bytes。
- 原本 SHA-256 `3c63edaed3e1f3024b61088770c9764b38e71d3826b1673dbed14c03cacf3a18`。
- 送信プロンプト SHA-256 `97154b8b7755b2f6ebb72bbb840022f1b1394c1777247c54910c81f5c5a6aa9f`。
- 制作台帳プロンプト SHA-256 `97154b8b7755b2f6ebb72bbb840022f1b1394c1777247c54910c81f5c5a6aa9f`。
- 5段階の明度分布  `[0.4, 14.4, 39.55, 37.34, 8.31]`%。明度0〜8は0.0%。
- 差戻し理由  塔頂に十字形の意匠。紙の縁取り。広い明暗面が不足し、主役3人が前に出過ぎている。雪に見える白い箇所の材質が曖昧。次回は余白の配置だけ変更。

### 実際の参照順

1. `assets/ruosuen-first-adventure-b.webp`、元参照のSHA-256 `2af1827b79c2c7a1aad84cc20bc5f0d8677f1ef50b15be9ad27da730ad3fa0ee`。
2. `dm/episode-01/stills/references/LOC-01-r04.webp`、元参照のSHA-256 `372771cbacbff3852d110c7ee85430de6a4d118561564a7772b0437d5392e5df`。
3. `dm/episode-01/stills/references/COST-04-r01.webp`、元参照のSHA-256 `617f4271cb583ef09190b12f110ad1d99ca8edecce987db4e414f4f2c52f839c`。

## 試行 2  Regenerate

- 原本 `E01-ST-001-r01.png`、1672×941、3,088,016 bytes。
- 原本 SHA-256 `6944784afec6f4f7d49a84fcafd28d5d377fb9d65ba28bd3a56ca342cdbac2ce`。
- 送信プロンプト SHA-256 `6429d30093bbde85128c5f3964c8a1af6c5e5efe9a02569300b5cdf2d671f48a`。
- 制作台帳プロンプト SHA-256 `6429d30093bbde85128c5f3964c8a1af6c5e5efe9a02569300b5cdf2d671f48a`。
- 5段階の明度分布  `[0.2, 13.04, 40.45, 40.69, 5.63]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: assets/ruosuen-first-adventure-b.webp — Use ONLY for matte gouache paint feel, restrained ink contour weight, and selective detail. Do not copy its layout or characters.
Image 2: dm/episode-01/stills/references/LOC-01-r04.webp — Use ONLY for limestone masonry, pitched terracotta/slate roofs, arched windows with wooden shutters, stone arch bridges, wooden handcart, and the stone station-style surface HOME entrance. Strictly IGNORE and REMOVE all snow and frost shown in Image 2.
Image 3: dm/episode-01/stills/references/COST-04-r01.webp — Use ONLY for multi-species winter wool/leather coat variety. Keep crowd density lower than Image 3 and strictly IGNORE the hanging cage in its background.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Clear, snow-free sunny winter day in the stone city of Ruosuen built along both cliffs of a 150-meter-wide Great Chasm, showing everyday year-end bustle.
Emotional read: Crisp winter air, lived-in warmth, and quiet anticipation before a journey.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Cobblestone west-bank street with a weathered limestone parapet on the right, wooden crates tied with hemp rope, a two-wheeled wooden handcart, and a stone storefront with rolled-up muted rust-red canvas awning; show dry-brush wear along the near parapet edge and slight uneven sag in the fabric awning. Bare deciduous branches hint at winter.
Midground focus (2-3 figures max): Two or three multi-species residents (such as a dwarf, human, and beastfolk in thick layered winter wool coats and scarves) packing travel parcels and closing a shopfront, drawn in slightly stylized storybook proportions that harmonize with 3D characters. Preserve true nonhuman muzzle or beak anatomy whenever a beastfolk face is visible; vary stature, garment length and layers, and the tools or bundles people carry.
Background crowd: Six to ten faceless midground silhouettes crossing the street and the stone arch bridge, communicating varied heights, horns, ears, and muted winter coat color blocks; tiny paint strokes for distant pedestrians on the far east bank.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Human eye level at 1.6m on the west-bank old town street, looking diagonally across the chasm toward the east bank with natural 35-50mm perspective and 3D-buildable architectural support. In the midground, a stone station-style HOME lift entrance with a broad semicircular stone arch and timber colonnade sits near the cliff edge, with multi-arch stone bridges spanning the chasm to the east-bank workshop district and the distant silhouette of the Matenrou tower.
Resting space: Use a bold three-mass layout: preserve an uninterrupted plain, pale dusty-blue winter sky across the upper right, with an unobtrusive distant city silhouette of compact simple roof masses entirely below it. Reserve another large quiet, cool shadowed wall or cliff plane below. These two low-information planes together occupy at least 42% at thumbnail size, and run directly to the frame edges. Concentrate small strokes and figures into a single compact middle-distance group along the left-hand street.
Lighting & Palette: Low, clear 10 a.m. winter sunlight casting crisp cool-slate shadows; palette anchored to #6F777D, #C6CFD1, #D8C6A5, and #B78E59. All outdoor wrought-iron street lanterns are strictly unlit in broad daylight.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: Clear sunny winter daytime; every outdoor street lamp is completely OFF.
ABSENT: Zero snow, zero frost, zero snowflakes, zero underground cavern panorama, zero flying airships above the surface city, zero ocean beneath the town, zero readable text/signage/logos/frames, zero unapproved flags, crests or religious symbols; zero modern street equipment, giant crystals, floating light particles, or depiction of the ending reveal.
CONTINUITY: Chasm spans roughly 150m between limestone cliffs connected by grounded semicircular stone arch bridges with springings seated visibly in limestone and realistic masonry abutments; dry winter streets with bare trees only. Keep all figures, equipment and parapets on coherent walkable planes.
```

</details>

- 変更した1変数  余白の配置
- 差戻し理由  空の余白は増えたが、静かな低密度面が35%未満。外周に紙の縁取り、塔頂に明瞭な十字形意匠。前景を占有する人物も継続。次回は参照画像2の採取箇所のみ変更。

### 実際の参照順

1. `assets/ruosuen-first-adventure-b.webp`、元参照のSHA-256 `2af1827b79c2c7a1aad84cc20bc5f0d8677f1ef50b15be9ad27da730ad3fa0ee`。
2. `dm/episode-01/stills/references/LOC-01-r04.webp`、元参照のSHA-256 `372771cbacbff3852d110c7ee85430de6a4d118561564a7772b0437d5392e5df`。
3. `dm/episode-01/stills/references/COST-04-r01.webp`、元参照のSHA-256 `617f4271cb583ef09190b12f110ad1d99ca8edecce987db4e414f4f2c52f839c`。

## 試行 3  Regenerate

- 原本 `E01-ST-001-r01.png`、1672×941、3,053,017 bytes。
- 原本 SHA-256 `8a59372ba8e9797167db9d804c2eb0426cfe341d551d294478e437696ca95939`。
- 送信プロンプト SHA-256 `56dd8201cec3f7be57979774e17a2bf444f78a050ade135d13e21bf3341014e0`。
- 制作台帳プロンプト SHA-256 `97154b8b7755b2f6ebb72bbb840022f1b1394c1777247c54910c81f5c5a6aa9f`。
- 5段階の明度分布  `[0.13, 11.3, 40.45, 42.31, 5.81]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: assets/ruosuen-first-adventure-b.webp — Use ONLY for matte gouache paint feel, restrained ink contour weight, and selective detail. Do not copy its layout or characters.
Image 2: dm/episode-01/stills/references/LOC-01-r04.webp — Use ONLY the isolated asset and material studies in the bottom half for limestone masonry, pitched terracotta and slate roofs, arched shutters, masonry arches, the wooden handcart and the station arch. Disregard both complete landscape panels across the top half in their entirety, including their exact camera, layout, cross-shaped tower finial, illustration perimeter, surface snow and frost.
Image 3: dm/episode-01/stills/references/COST-04-r01.webp — Use ONLY for multi-species winter wool/leather coat variety. Keep crowd density lower than Image 3 and strictly IGNORE the hanging cage in its background.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Clear, snow-free sunny winter day in the stone city of Ruosuen built along both cliffs of a 150-meter-wide Great Chasm, showing everyday year-end bustle.
Emotional read: Crisp winter air, lived-in warmth, and quiet anticipation before a journey.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Cobblestone west-bank street with a weathered limestone parapet on the right, wooden crates tied with hemp rope, a two-wheeled wooden handcart, and a stone storefront with rolled-up muted rust-red canvas awning; show dry-brush wear along the near parapet edge and slight uneven sag in the fabric awning. Bare deciduous branches hint at winter.
Midground focus (2-3 figures max): Two or three multi-species residents (such as a dwarf, human, and beastfolk in thick layered winter wool coats and scarves) packing travel parcels and closing a shopfront, drawn in slightly stylized storybook proportions that harmonize with 3D characters. Preserve true nonhuman muzzle or beak anatomy whenever a beastfolk face is visible; vary stature, garment length and layers, and the tools or bundles people carry.
Background crowd: Six to ten faceless midground silhouettes crossing the street and the stone arch bridge, communicating varied heights, horns, ears, and muted winter coat color blocks; tiny paint strokes for distant pedestrians on the far east bank.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Human eye level at 1.6m on the west-bank old town street, looking diagonally across the chasm toward the east bank with natural 35-50mm perspective and 3D-buildable architectural support. In the midground, a stone station-style HOME lift entrance with a broad semicircular stone arch and timber colonnade sits near the cliff edge, with multi-arch stone bridges spanning the chasm to the east-bank workshop district and the distant silhouette of the Matenrou tower.
Resting space: Use a bold three-mass layout: preserve an uninterrupted plain, pale dusty-blue winter sky across the upper right, with an unobtrusive distant city silhouette of compact simple roof masses entirely below it. Reserve another large quiet, cool shadowed wall or cliff plane below. These two low-information planes together occupy at least 42% at thumbnail size, and run directly to the frame edges. Concentrate small strokes and figures into a single compact middle-distance group along the left-hand street.
Lighting & Palette: Low, clear 10 a.m. winter sunlight casting crisp cool-slate shadows; palette anchored to #6F777D, #C6CFD1, #D8C6A5, and #B78E59. All outdoor wrought-iron street lanterns are strictly unlit in broad daylight.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: Clear sunny winter daytime; every outdoor street lamp is completely OFF.
ABSENT: Zero snow, zero frost, zero snowflakes, zero underground cavern panorama, zero flying airships above the surface city, zero ocean beneath the town, zero readable text/signage/logos/frames, zero unapproved flags, crests or religious symbols; zero modern street equipment, giant crystals, floating light particles, or depiction of the ending reveal.
CONTINUITY: Chasm spans roughly 150m between limestone cliffs connected by grounded semicircular stone arch bridges with springings seated visibly in limestone and realistic masonry abutments; dry winter streets with bare trees only. Keep all figures, equipment and parapets on coherent walkable planes.
```

</details>

- 生成識別子 `exec-bfadfb3a-27ef-4071-a627-dbbd7aa4acd7`。
- 変更した1変数  参照画像2の利用範囲を下段の個別資料に限定
- 差戻し理由  フルブリードになり紙の縁は消えた。人物3人が中景指定より大きく手前に出ている。近景と遠景に細部が広く、静かな面35%を確保できない。参照画像2の旧全景に近い構図が残るため、次回は同じ参照元から個別造形部分だけを入力する。

### 実際の参照順

1. `assets/ruosuen-first-adventure-b.webp`、元参照のSHA-256 `2af1827b79c2c7a1aad84cc20bc5f0d8677f1ef50b15be9ad27da730ad3fa0ee`。
2. `dm/episode-01/stills/references/LOC-01-r04.webp`、元参照のSHA-256 `372771cbacbff3852d110c7ee85430de6a4d118561564a7772b0437d5392e5df`。
3. `dm/episode-01/stills/references/COST-04-r01.webp`、元参照のSHA-256 `617f4271cb583ef09190b12f110ad1d99ca8edecce987db4e414f4f2c52f839c`。

## 試行 4  Regenerate

- 原本 `E01-ST-001-r01.png`、1672×941、3,039,450 bytes。
- 原本 SHA-256 `1976d0f4a4eec294c4c11906f3ef61c1021d2ee0c077d86ee3c6a4428c1ff2e6`。
- 送信プロンプト SHA-256 `23d3a88ece797daf3f556a1945a8d9860f31c40f131a3b99a93fad14fc7d4f08`。
- 制作台帳プロンプト SHA-256 `97154b8b7755b2f6ebb72bbb840022f1b1394c1777247c54910c81f5c5a6aa9f`。
- 5段階の明度分布  `[0.15, 17.87, 39.49, 37.59, 4.89]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: assets/ruosuen-first-adventure-b.webp — Use ONLY for matte gouache paint feel, restrained ink contour weight, and selective detail. Do not copy its layout or characters.
Image 2: dm/episode-01/stills/references/LOC-01-r04.webp (isolated reference crop) — Use the separate asset studies for limestone masonry, pitched terracotta and slate roofs, arched shutters, masonry arches, the wooden handcart and the station arch. Disregard the sample sheet layout, any paper field, snow and frost.
Image 3: dm/episode-01/stills/references/COST-04-r01.webp — Use ONLY for multi-species winter wool/leather coat variety. Keep crowd density lower than Image 3 and strictly IGNORE the hanging cage in its background.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Clear, snow-free sunny winter day in the stone city of Ruosuen built along both cliffs of a 150-meter-wide Great Chasm, showing everyday year-end bustle.
Emotional read: Crisp winter air, lived-in warmth, and quiet anticipation before a journey.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Cobblestone west-bank street with a weathered limestone parapet on the right, wooden crates tied with hemp rope, a two-wheeled wooden handcart, and a stone storefront with rolled-up muted rust-red canvas awning; show dry-brush wear along the near parapet edge and slight uneven sag in the fabric awning. Bare deciduous branches hint at winter.
Midground focus (2-3 figures max): Two or three multi-species residents (such as a dwarf, human, and beastfolk in thick layered winter wool coats and scarves) packing travel parcels and closing a shopfront, drawn in slightly stylized storybook proportions that harmonize with 3D characters. Preserve true nonhuman muzzle or beak anatomy whenever a beastfolk face is visible; vary stature, garment length and layers, and the tools or bundles people carry.
Background crowd: Six to ten faceless midground silhouettes crossing the street and the stone arch bridge, communicating varied heights, horns, ears, and muted winter coat color blocks; tiny paint strokes for distant pedestrians on the far east bank.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Human eye level at 1.6m on the west-bank old town street, looking diagonally across the chasm toward the east bank with natural 35-50mm perspective and 3D-buildable architectural support. In the midground, a stone station-style HOME lift entrance with a broad semicircular stone arch and timber colonnade sits near the cliff edge, with multi-arch stone bridges spanning the chasm to the east-bank workshop district and the distant silhouette of the Matenrou tower.
Resting space: Use a bold three-mass layout: preserve an uninterrupted plain, pale dusty-blue winter sky across the upper right, with an unobtrusive distant city silhouette of compact simple roof masses entirely below it. Reserve another large quiet, cool shadowed wall or cliff plane below. These two low-information planes together occupy at least 42% at thumbnail size, and run directly to the frame edges. Concentrate small strokes and figures into a single compact middle-distance group along the left-hand street.
Lighting & Palette: Low, clear 10 a.m. winter sunlight casting crisp cool-slate shadows; palette anchored to #6F777D, #C6CFD1, #D8C6A5, and #B78E59. All outdoor wrought-iron street lanterns are strictly unlit in broad daylight.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: Clear sunny winter daytime; every outdoor street lamp is completely OFF.
ABSENT: Zero snow, zero frost, zero snowflakes, zero underground cavern panorama, zero flying airships above the surface city, zero ocean beneath the town, zero readable text/signage/logos/frames, zero unapproved flags, crests or religious symbols; zero modern street equipment, giant crystals, floating light particles, or depiction of the ending reveal.
CONTINUITY: Chasm spans roughly 150m between limestone cliffs connected by grounded semicircular stone arch bridges with springings seated visibly in limestone and realistic masonry abutments; dry winter streets with bare trees only. Keep all figures, equipment and parapets on coherent walkable planes.
```

</details>

- 生成識別子 `exec-cd696a2b-9076-4e49-b5b7-b051cf2f1079`。
- 変更した1変数  参照画像2の下段だけを入力に使用
- 差戻し理由  橋と両岸の接続は改善。前景3人が画面高の3〜5割を占有し、中景3人の仕様と不一致。青空と奥の岩壁だけでは閑静部35%に届かない。屋外灯の白い箇所は判別困難。次回は人物の奥行き位置のみ変更。

### 実際の参照順

1. `assets/ruosuen-first-adventure-b.webp`、元参照のSHA-256 `2af1827b79c2c7a1aad84cc20bc5f0d8677f1ef50b15be9ad27da730ad3fa0ee`。
2. `dm/episode-01/stills/references/LOC-01-r04.webp`、元参照のSHA-256 `372771cbacbff3852d110c7ee85430de6a4d118561564a7772b0437d5392e5df`、使用した調整画像のSHA-256 `c300b02f8e7e6dd4b07b0b770fd634c3b06b12216f65f364eef497cf284f5703`。
3. `dm/episode-01/stills/references/COST-04-r01.webp`、元参照のSHA-256 `617f4271cb583ef09190b12f110ad1d99ca8edecce987db4e414f4f2c52f839c`。

## 試行 5  Pass

- 原本 `E01-ST-001-r01.png`、1672×941、2,958,468 bytes。
- 原本 SHA-256 `6f1ebef0e504edfc76e341340f43daad509aecb93102db19da9615470973d626`。
- 送信プロンプト SHA-256 `1d5e9836e99a0234dbd6b498d8e9b10b0198caf97dfcbb6ccf7a244c9f58eb12`。
- 制作台帳プロンプト SHA-256 `97154b8b7755b2f6ebb72bbb840022f1b1394c1777247c54910c81f5c5a6aa9f`。
- 5段階の明度分布  `[0.06, 11.68, 34.86, 45.93, 7.47]`%。明度0〜8は0.0%。

<details><summary>この試行で送信した改訂プロンプト</summary>

```text
Image 1: assets/ruosuen-first-adventure-b.webp — Use ONLY for matte gouache paint feel, restrained ink contour weight, and selective detail. Do not copy its layout or characters.
Image 2: dm/episode-01/stills/references/LOC-01-r04.webp (isolated reference crop) — Use the separate asset studies for limestone masonry, pitched terracotta and slate roofs, arched shutters, masonry arches, the wooden handcart and the station arch. Disregard the sample sheet layout, any paper field, snow and frost.
Image 3: dm/episode-01/stills/references/COST-04-r01.webp — Use ONLY for multi-species winter wool/leather coat variety. Keep crowd density lower than Image 3 and strictly IGNORE the hanging cage in its background.

[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG.
Scene: Clear, snow-free sunny winter day in the stone city of Ruosuen built along both cliffs of a 150-meter-wide Great Chasm, showing everyday year-end bustle.
Emotional read: Crisp winter air, lived-in warmth, and quiet anticipation before a journey.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Cobblestone west-bank street with a weathered limestone parapet on the right, wooden crates tied with hemp rope, a two-wheeled wooden handcart, and a stone storefront with rolled-up muted rust-red canvas awning; show dry-brush wear along the near parapet edge and slight uneven sag in the fabric awning. Bare deciduous branches hint at winter.
Midground focus (2–3 figures max): The storefront nearest the camera is empty. Start the first focus residents well back in the middle distance beside the second stone facade, past the stationary unoccupied handcart. Each full-body figure occupies at most sixteen percent of the image height, with safe space around its feet and head; hands at work and silhouettes are readable at that distance. One dwarf sets down a bound parcel and one human and one animal-headed neighbor close the next shopfront. In the foreground there are only the road, parapet, cart and crates, with long simple unsmudged color planes.
Background crowd: Six to ten faceless midground silhouettes crossing the street and the stone arch bridge, communicating varied heights, horns, ears, and muted winter coat color blocks; tiny paint strokes for distant pedestrians on the far east bank.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Human eye level at 1.6m on the west-bank old town street, looking diagonally across the chasm toward the east bank with natural 35-50mm perspective and 3D-buildable architectural support. In the midground, a stone station-style HOME lift entrance with a broad semicircular stone arch and timber colonnade sits near the cliff edge, with multi-arch stone bridges spanning the chasm to the east-bank workshop district and the distant silhouette of the Matenrou tower.
Resting space: Use a bold three-mass layout: preserve an uninterrupted plain, pale dusty-blue winter sky across the upper right, with an unobtrusive distant city silhouette of compact simple roof masses entirely below it. Reserve another large quiet, cool shadowed wall or cliff plane below. These two low-information planes together occupy at least 42% at thumbnail size, and run directly to the frame edges. Concentrate small strokes and figures into a single compact middle-distance group along the left-hand street.
Lighting & Palette: Low, clear 10 a.m. winter sunlight casting crisp cool-slate shadows; palette anchored to #6F777D, #C6CFD1, #D8C6A5, and #B78E59. All outdoor wrought-iron street lanterns are strictly unlit in broad daylight.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: Clear sunny winter daytime; every outdoor street lamp is completely OFF.
ABSENT: Zero snow, zero frost, zero snowflakes, zero underground cavern panorama, zero flying airships above the surface city, zero ocean beneath the town, zero readable text/signage/logos/frames, zero unapproved flags, crests or religious symbols; zero modern street equipment, giant crystals, floating light particles, or depiction of the ending reveal.
CONTINUITY: Chasm spans roughly 150m between limestone cliffs connected by grounded semicircular stone arch bridges with springings seated visibly in limestone and realistic masonry abutments; dry winter streets with bare trees only. Keep all figures, equipment and parapets on coherent walkable planes.
```

</details>

- 生成識別子 `exec-4d4e0cd2-28f4-4459-8bbb-1a25f7606b45`。
- 変更した1変数  手前の人物をなくし、中景に3人を置く
- 生成  ChatGPT Image（Codex 内蔵 ImageGen）。
- 480×270の縮小・グレースケールと原寸を確認。休ませる区画 36.71%（必要 35%）。
- 休ませる区画の計測ポリゴン `[[[192, 0], [479, 0], [479, 81], [451, 87], [429, 90], [428, 75], [423, 67], [417, 68], [418, 89], [386, 96], [353, 104], [320, 114], [290, 115], [267, 101], [247, 91], [222, 84], [213, 77], [208, 59], [192, 48]], [[328, 173], [335, 161], [341, 154], [351, 155], [357, 162], [365, 157], [376, 149], [387, 146], [398, 158], [406, 155], [425, 145], [444, 142], [465, 137], [479, 136], [479, 219], [455, 213], [431, 206], [408, 199], [388, 198], [368, 195], [346, 193], [334, 189]], [[86, 255], [105, 249], [126, 226], [124, 212], [139, 200], [141, 191], [179, 188], [222, 179], [218, 200], [214, 218], [195, 230], [182, 248], [226, 254], [296, 255], [305, 265], [305, 269], [63, 269]], [[13, 60], [26, 65], [44, 73], [65, 82], [98, 93], [117, 99], [115, 108], [94, 103], [73, 97], [49, 90], [24, 79], [12, 75]], [[426, 232], [444, 238], [461, 241], [479, 244], [479, 269], [416, 269], [416, 253]]]`。
- 視認性の所見  480×270カラー・グレー・5階調では先に大断裂を跨ぐ橋とHOMEが読み取れ、2段目に荷造り・店じまいの3人が見える。空と岩壁、低コントラストの通り・欄干・庇で余白を確保。原寸で近景窓の室内の暖色と消灯した街灯の区別を確認。ペールブルー・石灰色・くすんだ煉瓦色と、黒潰れのない青灰の影を後続の画風基準に固定。
- 7項目  主題とプレイ価値 2 / 筆致・画風・色 2 / 光源・尺度・接地 2 / 設定・地形 2 / 前後連続性 2 / 投影視認性 2 / 情報開示・自由度 2。
- 原本クロップ `[4, 2, 1668, 938]`。投影版は 1920×1080、sRGB、WebP 品質85。
- 投影版 367,208 bytes、削減率 87.59%。
- 投影版 SHA-256 `0c3014c10aea2a75d27b98e90d74434bcea0b4b8099bd49550500d6c77f8204f`。原本はリポジトリ外に保全。

### 即差戻し項目の確認

1. 地上の雪・霜・降雪と昼間の点灯  OK 冬の地上は積雪・霜・降雪なし。屋外の鉄製ランタンに火芯・周辺光なし。
2. 地下PORT・大空洞の水面・水辺・通常帆船  N/A 地上の街路。地下PORT・大空洞は画面外。
3. 現代工業製品  OK 石畳と木・石・鍛鉄の道具が主体。近代設備や電線なし。
4. 可読文字・看板・ロゴ・透かし・枠  OK 文字・標識・透かし・ロゴ・紙縁なし。四辺で絵が連続する。
5. 未承認の紋章・旗・宗教記号  OK 旗・紋章・宗教的意匠なし。摩天楼は遠景の石質シルエット。
6. 浮羽の位置と三枚翼・禁止船型  N/A 地上の街路。浮羽・魔導船なし。
7. 人物・獣人の顔と描画様式  OK 中景の獣人の頭部形状、体格差、冬服を確認。ガッシュの塗りで写真・光沢CG調なし。
8. 空雪花の造形・発光、鯨・花雪の先出し  N/A 空雪花・鯨・花雪の非登場を確認。
9. 無根拠の発光要素・構造・パースの破綻  OK 半円アーチの橋脚と両岸接続、欄干の接地、歩行面と日影の方向を確認。大結晶・光粒・フレアなし。
10. 012/013のカメラ・岩・葉・水位の固定  N/A 固定比較対の対象外。

### 実際の参照順

1. `assets/ruosuen-first-adventure-b.webp`、元参照のSHA-256 `2af1827b79c2c7a1aad84cc20bc5f0d8677f1ef50b15be9ad27da730ad3fa0ee`。
2. `dm/episode-01/stills/references/LOC-01-r04.webp`、元参照のSHA-256 `372771cbacbff3852d110c7ee85430de6a4d118561564a7772b0437d5392e5df`、使用した調整画像のSHA-256 `c300b02f8e7e6dd4b07b0b770fd634c3b06b12216f65f364eef497cf284f5703`。
3. `dm/episode-01/stills/references/COST-04-r01.webp`、元参照のSHA-256 `617f4271cb583ef09190b12f110ad1d99ca8edecce987db4e414f4f2c52f839c`。
