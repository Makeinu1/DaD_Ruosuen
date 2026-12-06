# 第一話 オープニング新規静止画 要件・ChatGPT（GPT-Image）発注プロンプト集

> **DM専用・プレイヤー閲覧禁止**。PR #94（`feat/e01-dm-session-console`）の [OPENING_SPEC.md](OPENING_SPEC.md) に基づき、オープニング演出（タイトル画面 → 暗転プロローグ → 4人ヒアリング → ベル乱入）で新規制作する **計5枚**（タイトル背景1枚＋PCヒアリング用仮絵4枚）の要件と、ChatGPT（GPT-Image）へそのまま投入できる 5スロット形式プロンプトをまとめる。
>
> **準拠正本**：[VISUAL_BIBLE.md](../stills/VISUAL_BIBLE.md)（v1.2・FF9風単一ライン／完全無雪冬晴れ）、[SCENE_SPECS_PRUNED.md](../stills/SCENE_SPECS_PRUNED.md)（`E01-ST-001` / `E01-ST-002`）。

---

## 1. 新規制作アセット一覧（全5枚）

既存の投影静止画（`E01-ST-001` 年の瀬のルオスエン、`E01-ST-002` モグラの寝床 内観）とは役割が異なるため、以下 5 枚を新規制作する。PC 入り 4 枚は**仮絵（プロトタイプ検証・演出確認用）**として制作し、全 4 人の PC 設定・立ち絵が確定した段階で差し替えられる設計とする。

| ID | 想定ファイル名 | 用途・出番 | 状態 | 構図・演出上の必須要件 |
|---|---|---|---|---|
| **OP-00** | `OP-00-title-bg-r01.webp` | タイトル画面背景（`Roadwarden` 風UIを HTML/CSS で重ねる） | 本番候補 | 画面中央〜上部に**40%以上の静かな余白（冬の澄んだ空と薄い雲）**を確保し、HTML 側のタイトルロゴ『自由迷宮都市ルオスエン』と縦並びメニュー（「はじめから」等）を視認性高く載せられる構図。**絵の中に文字・UIは一切描かない**。手前〜下部にルオスエンの石造屋根・大断裂・アーチ橋の遠景を控えめに配置。 |
| **OP-PC-01** | `OP-PC-01-oliver-draft.webp` | ヒアリング 1人目：オリバ・グレイロック（地元店主・魔石鑑定士） | 仮絵 | モグラの寝床の席で、拡大鏡（四つ目）を掛けたロックノーム男性（130歳前後）が小さなクズ魔石を暖灯に透かして一息ついている。**背景の壁面に、チクタク掲示板から依頼票を外す作業中のタッカー（紳士狐人）**を小さく配置。 |
| **OP-PC-02** | `OP-PC-02-cartographer-draft.webp` | ヒアリング 2人目：プラズモイドの地図屋（地元店主・アーティフィサー） | 仮絵 | 添付ラフ準拠：青い半透明スライム状の体（内部に淡い黄色の粒）、大きな丸い黄色い単眼、茶色の長マント（裏地くすんだオレンジ）、背中に巻いた地図の束と道具瓶。テーブルに地図や測量具を広げて一息ついている。**背景の壁面に作業中のタッカー**。 |
| **OP-PC-03** | `OP-PC-03-traveler1-draft.webp` | ヒアリング 3人目：旅人 PC1（未確定枠） | 仮絵 | 厚手の冬旅マントと大きな荷物袋を傍らに置き、湯気の立つスープを前に一息つく旅人（本番キャラ未確定のため、フードや斜め後ろ姿で顔・種族を断定しすぎない）。**背景の壁面に作業中のタッカー**。 |
| **OP-PC-04** | `OP-PC-04-traveler2-draft.webp` | ヒアリング 4人目：旅人 PC2（未確定枠） | 仮絵 | 別の席（またはカウンター寄り）で温かい飲み物を手に、店内の様子や掲示板の方へ視線を向けている旅装の人物（こちらも顔立ちを伏せ気味の仮絵）。**背景の壁面に作業中のタッカー**。 |

### 4枚共通の演出・継続性ロック
1. **背景タッカーの一貫性**：`OP-PC-01`〜`04` の 4 枚すべてで、中景〜遠景の壁面にある**チクタク掲示板の前で依頼票を外している紳士狐人タッカー**を必ず映り込ませる（4人目の語りが終わった瞬間のベル乱入への伏線）。タッカーは前景を奪わず、中景奥の生活動線に収める。
2. **1枚1PCのスポットライト**：各フレームの主役は対象 PC 1名のみ。他の PC 同士はまだ合流前の空気を保ち、前景に別 PC を描かない。
3. **仮絵の差し替えやすさ**：`session-console/local-assets/op-stills/`（または `assets/`）に上記ファイル名で差し替えるだけで本番絵へ移行できるようにする。
4. **HTML アニメーションとの分業**：タイトル画面の「流れる雲・横切る鳥・メニューのホバー／選択」は HTML/CSS/Canvas 側で重ねるため、静止画自体は落ち着いた 16:9 一枚絵として仕上げる。

---

## 2. ChatGPT（GPT-Image）投入手順（参照画像チェーン）

すべての生成で、以下の順序でリファレンス画像を添付し、新しいチャットで 1 枚ずつ生成する（同一画像へのインプレース修正は **最大 2 回まで**。崩れたら新規チャットで 1 変数だけ変更する）。

1. **Image 1（Style Anchor）**：`dm/episode-01/stills/projection/E01-ST-001-r01.webp`
   * コピーするもの：マットな不透明ガッシュの筆致、控えめな茶インク線、落ち着いた彩度、黒潰れしない影の深みのみ。
   * 無視するもの：構図・建物配置・人物。
2. **Image 2（場所リファレンス、`OP-PC-01`〜`04` のみ）**：`dm/episode-01/stills/projection/E01-ST-002-r01.webp`
   * コピーするもの：モグラの寝床の木梁・石壁・暖炉の琥珀光・チクタク掲示板の雰囲気と家具の質感。
   * 無視するもの：前景の客の配置。
3. **Image 3（キャラリファレンス、該当枚のみ）**：
   * `OP-PC-01`〜`04` の背景タッカー用：タッカー三面図（`洗練された紳士狐タッカー.png` 等、服装と狐人のシルエットのみ参照）。
   * `OP-PC-02` のプラズモイド用：プレイヤー提供のラフイラスト（青い体＋黄色の粒＋大きな黄色い単眼＋茶マント＋背中の巻物と道具瓶のシルエットを忠実に踏襲し、画風のみ Image 1 のマットなガッシュに馴染ませる）。

---

## 3. ChatGPT（GPT-Image）用プロンプト（5スロット形式）

> **注意**：`[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]` は全 5 枚で一字一句変更せず固定する。AI ブースター禁止語（`masterpiece`, `4K`, `8K`, `ultra-detailed`, `highly detailed`, `epic`, `cinematic`, `magical`, `stunning`, `sharp focus`, `flawless`）は使用しない。

### 3.1 `OP-00` タイトル画面用ベース一枚絵

添付参照：Image 1 = `E01-ST-001-r01.webp`（筆致・彩度・ガッシュ質感のみ参照、建物配置はコピーしない）

```text
[1. SCENE & GOAL]
16:9 full-bleed tabletop projection background illustration for a fantasy RPG title screen.
Scene: Wide scenic vista of Free Labyrinth City Ruosuen on a crisp, clear winter morning, framed with a wide open sky in the upper half to leave clean breathing room for an external game title overlay.
Emotional read: Quiet anticipation, nostalgic warmth, and the calm before a new adventure begins.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Lower third only—weathered stone ridge, dry-brush wear on low stone rooftops and timber eaves, muted winter scrub and a narrow cobblestone path winding downward.
Midground focus (2-3 figures max): Tiny distant silhouettes of two winter-coated travelers walking along a far ridge path toward the stone arch bridge spanning the Great Rift.
Background crowd: No detailed crowd; only simplified distant stone towers, gabled roofs, and a faint skyline of the eastern craft district across the cleft, keeping visual density strictly in the lower 45% of the frame.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Wide elevated vista from the western rim looking across the stone city and Great Rift toward distant hills, 35mm natural perspective, grounded architectural silhouettes with coherent scale.
Resting space: Keep the upper 50% to 55% of the frame as quiet, flat layered color planes of crisp pale winter sky and soft warm-tinted cumulus cloud banks with zero micro-detail so overlaid title typography remains effortless to read.
Lighting & Palette: Crisp sunny winter morning around 10 AM, low angled natural sunlight (#6F777D, #C6CFD1, #D8C6A5, #B78E59). Shadows retain cool slate blue-gray with readable midtones and no crushed blacks.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: Clear sunny winter day, all outdoor street lamps strictly OFF.
ABSENT: Zero snow, zero frost, zero snowfall, zero flying airships in the surface sky, zero ocean below the city, zero readable text/titles/logos/UI/menus/borders, zero unapproved crests or religious symbols.
CONTINUITY: Match the matte gouache brushwork and muted winter palette of Image 1 (E01-ST-001) without copying its street layout. Keep the center-upper sky completely uncluttered for external title text placement.
```

---

### 3.2 `OP-PC-01` オリバ・グレイロック（仮絵・背景に作業中のタッカー）

添付参照：Image 1 = `E01-ST-001-r01.webp`（筆致・彩度）、Image 2 = `E01-ST-002-r01.webp`（モグラの寝床の内装・暖灯・掲示板の空気）、Image 3 = タッカー参照画像（背景の狐人の服装とシルエットのみ）

```text
[1. SCENE & GOAL]
16:9 full-bleed tabletop projection character-introduction still inside the Mole Inn (モグラの寝床) at year-end.
Scene: A rock gnome mana-stone appraiser seated quietly at a weathered wooden table in the foreground-left, inspecting a small rough mana-stone shard under warm lantern light, while a gentleman foxfolk broker works at the wall job board in the background.
Emotional read: Quiet craftsmanship, lived-in warmth, and a calm moment right before an unexpected interruption.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Heavy worn oak table edge with dry-brush grain wear, a brass tabletop lantern, a ceramic mug of warm broth, and small jeweler's cloth. Seated on the left-midground is Oliver Graylock—a stout, small-statured rock gnome man around 130 years old in sturdy dark wool and leather artisan clothes, wearing a distinctive brass-and-leather multi-lens jeweler's loupe visor ("Four-Eyes") over his eyes—gently turning a dull, raw mana-stone fragment in his weathered hands as if listening to it.
Midground focus (2-3 figures max): In the right-midground background along the timber-and-stone wall, a slender, well-dressed gentleman foxfolk (Tucker, matching Image 3's coat and silhouette) stands beside the large wooden "Tick-Tock" job board, calmly unpinning old paper notices one by one at year-end.
Background crowd: 3-4 faceless silhouettes of bundled winter patrons and travelers resting near the distant stone hearth in muted wool coats, painted as simplified color masses.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Warm human eye-level seated perspective (35-50mm), clear depth separation between Oliver in the left foreground-midground and Tucker at the right background job board, coherent floor footing and scale for both gnome and foxfolk.
Resting space: Keep at least 30% of the frame as quiet shadowed timber wall, broad ceiling beams, and soft warm haze around the upper corners with minimal texture.
Lighting & Palette: Warm amber practical light from the hearth and square hanging lanterns (#544033, #8C6846, #B68A52, #E7B777). Shadows retain warm brown and muted slate hues with readable midtones and no crushed blacks.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating magic sparkles around the mana-stone.
LIGHTING: Warm indoor hearth and lantern light only; no blinding neon glow from the raw stone.
ABSENT: Zero readable text on the job board or papers, zero modern metal furniture or bar stools, zero captions/UI/frames, zero other party members in the foreground.
CONTINUITY: Match Image 1 brushwork and Image 2 Mole Inn wood-and-stone interior. Keep the gnome's proportions storybook-stylized and grounded on his chair, and keep Tucker clearly recognizable in the right background working at the job board.
```

---

### 3.3 `OP-PC-02` プラズモイドの地図屋（仮絵・背景に作業中のタッカー）

添付参照：Image 1 = `E01-ST-001-r01.webp`（筆致・彩度）、Image 2 = `E01-ST-002-r01.webp`（モグラの寝床の内装）、Image 3 = プレイヤー提供のプラズモイドラフ画像（造形・配色・単眼・マント・背中の巻物と瓶のみ忠実参照）、Image 4 = タッカー参照画像（背景の狐人の服装とシルエットのみ）

```text
[1. SCENE & GOAL]
16:9 full-bleed tabletop projection character-introduction still inside the Mole Inn (モグラの寝床) at year-end.
Scene: An eccentric plasmoid cartographer-artificer seated at a wooden inn table in the foreground-left, unrolling hand-drawn maps and brass surveying tools, while a gentleman foxfolk broker works at the wall job board in the background.
Emotional read: Quirky local charm, scholarly focus, and cozy tavern familiarity where even an unusual resident belongs naturally.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Worn wooden table with dry-brush edge wear, a rolled parchment map weighted down by a brass compass and inkpot. Seated in the left-midground is the plasmoid cartographer matching Image 3: a compact, rounded blue translucent-looking slime body with pale yellow floating droplets inside, a single large round pale-yellow eye set in a soft grey-brown hood/head wrap, wearing a long weathered brown cloak with muted warm-orange lining, with bundled paper map scrolls and small dark tool flasks strapped behind their shoulders. They lean calmly over the map as if organizing year-end notes.
Midground focus (2-3 figures max): In the right-midground background along the wall, the gentleman foxfolk (Tucker, matching Image 4's coat and silhouette) stands at the wooden "Tick-Tock" job board, calmly taking down finished year-end notices.
Background crowd: 3-4 faceless silhouettes of winter tavern patrons near the distant hearth, unbothered and painted in muted flat color shapes.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Warm seated eye-level 35-50mm perspective, grounded contact of the plasmoid's cloak and body on the wooden bench, clear sightline past the table to Tucker at the right background job board.
Resting space: Keep at least 30% of the frame as quiet shadowed timber walls, stone arch curves, and soft warm upper-frame shadow with restrained detail.
Lighting & Palette: Warm amber tavern lantern and hearth lighting (#544033, #8C6846, #B68A52, #E7B777), allowing the plasmoid's muted slate-blue body and pale yellow eye to read gently in matte gouache without neon glow.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy plastic jelly shader, zero 3D render sheen, zero HDR bloom, zero glowing eye beam, zero cel-shading.
LIGHTING: Warm indoor hearth and lantern light only; render the plasmoid in soft opaque/semi-matte storybook gouache so it blends naturally with the room.
ABSENT: Zero readable text or letters on the map or job board, zero extra eyes or human facial features on the plasmoid, zero modern gadgets, zero captions/UI/frames.
CONTINUITY: Faithfully preserve Image 3's single round yellow eye, blue body with yellow spots, brown cloak with muted orange lining, and scrolls/bottles on the back, translated into Image 1's matte gouache style inside Image 2's Mole Inn with Tucker at the background board.
```

---

### 3.4 `OP-PC-03` 旅人 PC1（仮絵・背景に作業中のタッカー）

添付参照：Image 1 = `E01-ST-001-r01.webp`（筆致・彩度）、Image 2 = `E01-ST-002-r01.webp`（モグラの寝床の内装）、Image 3 = タッカー参照画像（背景の狐人のみ）

```text
[1. SCENE & GOAL]
16:9 full-bleed tabletop projection character-introduction placeholder still inside the Mole Inn (モグラの寝床) at year-end.
Scene: A newly arrived winter traveler resting at a wooden bench in the foreground-left with a steaming bowl of stew after a long journey, while a gentleman foxfolk broker works at the wall job board in the background.
Emotional read: Relief from the winter cold, quiet curiosity of a newcomer, and the warmth of a first meal in a new city.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Weathered wooden table with a steaming earthenware bowl of hearty stew, coarse bread, and a travel-worn leather pack resting on the floor beside the bench. Seen from a three-quarter rear angle in the left-midground is a newly arrived traveler in a heavy, dust-worn winter travel cloak with hood loosely draped around the shoulders, warming both hands near the bowl so their exact face and species remain open for player customization.
Midground focus (2-3 figures max): In the right-midground background along the wall, the gentleman foxfolk (Tucker, matching Image 3's coat and silhouette) stands at the wooden "Tick-Tock" job board, calmly removing finished year-end paper notices.
Background crowd: 3-4 faceless silhouettes of local patrons and departing travelers near the distant hearth in muted winter wool.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Seated eye-level 35-50mm perspective looking slightly past the traveler's shoulder toward the warm inn interior and the job board on the right wall, grounded footing and natural table scale.
Resting space: Keep at least 30% of the frame as quiet shadowed timber wall, broad wood beams, and calm warm shadow areas with no micro-clutter.
Lighting & Palette: Warm amber hearth and lantern light (#544033, #8C6846, #B68A52, #E7B777) catching the soft rising steam from the stew and the worn wool texture of the travel cloak.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: Warm indoor hearth and lantern light only.
ABSENT: Zero readable text on the job board, zero snow on the traveler's cloak (surface Ruosuen is snow-free clear winter), zero overly specific heroic armor or glowing weapons, zero captions/UI/frames.
CONTINUITY: Match Image 1 brushwork and Image 2 Mole Inn interior. Keep Tucker consistent in the right background working at the job board.
```

---

### 3.5 `OP-PC-04` 旅人 PC2（仮絵・背景に作業中のタッカー）

添付参照：Image 1 = `E01-ST-001-r01.webp`（筆致・彩度）、Image 2 = `E01-ST-002-r01.webp`（モグラの寝床の内装）、Image 3 = タッカー参照画像（背景の狐人のみ）

```text
[1. SCENE & GOAL]
16:9 full-bleed tabletop projection character-introduction placeholder still inside the Mole Inn (モグラの寝床) at year-end.
Scene: A second newly arrived traveler seated near the timber counter in the foreground-left with a warm mug, glancing curiously across the tavern toward the wall job board where a gentleman foxfolk broker is taking down the last notices.
Emotional read: Alert curiosity, quiet readiness for work in a labyrinth city, and the slight tension right before the tavern door bursts open.

[2. SUBJECT, ACTION & 3-TIER CROWD]
Foreground: Worn wooden counter edge with dry-brush wear, a pewter mug of warm spiced drink, and a compact leather satchel resting beside a travel cloak. Seen in three-quarter profile from slightly behind in the left-midground is a newly arrived traveler in practical layered winter wool and leather travel garb with a loose scarf and shoulder-draped hood (keeping specific facial features understated for placeholder flexibility), turned slightly toward the room as they observe the tavern and the job board.
Midground focus (2-3 figures max): In the right-midground background along the stone-and-timber wall, the gentleman foxfolk (Tucker, matching Image 3's coat and silhouette) stands at the "Tick-Tock" job board, reaching up to unpin one of the last remaining paper notices of the year.
Background crowd: 3-4 faceless silhouettes of tavern patrons chatting quietly near the warm hearth in muted winter coats.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Human eye-level 35-50mm perspective, placing the traveler in the left foreground-midground and leading the viewer's eye directly across the cozy room to Tucker at the right background job board (setting up the beat right before Bell bursts through the door).
Resting space: Keep at least 30% of the frame as quiet shadowed plaster-and-timber wall and soft warm upper shadows with simplified brushwork.
Lighting & Palette: Warm amber practical light from hanging lanterns and the hearth (#544033, #8C6846, #B68A52, #E7B777), balanced with cool muted slate shadows near the tavern entrance edge.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, photorealism, oil impasto, cel-shading, HDR bloom, or floating glow particles.
LIGHTING: Warm indoor hearth and lantern light only.
ABSENT: Zero readable text on the job board or tavern signs, zero snow on clothing (snow-free winter), zero modern bar taps or metal stools, zero captions/UI/frames.
CONTINUITY: Match Image 1 brushwork and Image 2 Mole Inn interior. Keep Tucker consistent in the right background removing one of the final notices on the job board.
```

---

## 4. 生成後の検品チェック（ChatGPT 出力時の即差戻し条件）

1. **タイトル絵（`OP-00`）**：
   * 画面中央〜上部に文字を載せる静かな余白（空・雲）が 40% 以上あるか。
   * **積雪・霜・降雪**が混入していないか（完全無雪冬晴れ厳守）。
   * 屋外街灯が消灯しているか、地上の空に飛行船が飛んでいないか。
   * 勝手にタイトル文字やメニューUIが描かれていないか。
2. **PC 仮絵 4 枚（`OP-PC-01`〜`04`）**：
   * **4 枚すべてに背景の作業中タッカー（掲示板から依頼票を外す狐人）**が無理なく収まっているか。
   * 掲示板や地図に読める文字・現代風の家具・プラスチック光沢（AI sheen）が出ていないか。
   * `OP-PC-01`（オリバ）：ロックノームの小柄な体格・拡大鏡（四つ目）・クズ魔石が過剰に光っていないか。
   * `OP-PC-02`（プラズモイド）：大きな黄色い単眼・青い体＋黄色の粒・茶マント＋オレンジ裏地・背中の巻物と道具瓶がラフと一致し、ゼリー光沢ではなくマットなガッシュに馴染んでいるか。
   * `OP-PC-03`・`04`（旅人仮絵）：服に雪が付いていないか、特定キャラに寄りすぎず仮絵として使えるか。
