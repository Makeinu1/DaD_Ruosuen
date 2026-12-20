# 第一話 プレイヤーキャラクター一覧・パラメータ＆立ち絵台帳 v0.1

> **DM専用・SPOILER WARNING**（Public GitHub リポジトリのためアクセス制御ではない。公式 Pages の `SECTIONS` / `llms.txt` / プレイヤー向け AI 導線には一切登録しない。[WORLD_POLICY.md](../../WORLD_POLICY.md) §6 に従い、創作キャラクターとしての設定・D&D データ・立ち絵仕様のみを記録し、プレイヤーの実名やアカウント ID 等の実生活情報は一切記載しない）。
>
> **関連 Issue / PR**：#119（全 4 PC 確定後の最終調整）／ #283（4 PC 立ち絵・終幕記念画）／ PR #289（`stills/pc-portraits-and-commemorative-v01.md`）

---

## 0. パーティ概要・立ち絵登録台帳

### 立ち絵テイスト統一ルール（2026-12-20 更新）
- **画風ベース**：**世界樹の迷宮系**（繊細で柔らかな茶〜セピアの手描きインク主線、紙目テクスチャを残した淡く透明感のある水彩・マットガッシュ彩色、クラシックな国産ダンジョン RPG 立ち絵風の愛嬌と構造美を両立したデフォルメ頭身）。
- **出力・登録仕様**：
  - ChatGPT（GPT-Image）で **1 キャラ 1 枚・全身立ち絵・純白 `#FFFFFF` 無地背景（床影・文字・枠なし）** で生成。
  - 採用後、透過処理（白フチ除去）＋ `800×1024` sRGBA WebP 軽量化（`cwebp -q 85 -alpha_q 100 -m 6`）を実施し、本 PR ブランチ（`docs/e01-pc-roster-and-portraits`）へ登録する。

| 枠 | キャラクター名 | 種族 / クラス / 背景 | 身長目安（種族平均基準） | パラメータ | 立ち絵状態 | 配置予定パス |
|---|---|---|---|---|---|---|
| **PC #1** | **オリバ・グレイロック**（"四つ目のオリバ"） | ロックノーム（小型） / モンク Lv2 / 職人 | **約 102 cm**（平均 90〜120） | 整理済み | ChatGPT 作画待ち（プロンプト済） | `dm/episode-01/session-console/assets/portraits/pc_oliver.webp` |
| **PC #2** | **ロラン（Rolan）** | 人間（中型） / バーバリアン Lv2 | **約 176〜180 cm**（青年標準〜やや高め） | シート待ち（設定整理済） | ChatGPT 作画待ち（仮プロンプト済） | `dm/episode-01/session-console/assets/portraits/pc_rolan.webp` |
| **PC #3** | **ファルシーク（Farseek）** | プラズモイド（小型選択） / アーティフィサー Lv2 / 賢者 | **約 85 cm**（荷込み約 105） | 整理済み（要確認点あり） | ChatGPT 作画待ち（プロンプト済） | `dm/episode-01/session-console/assets/portraits/pc_farseek.webp` |
| **PC #4** | **オーククレリックさん**（仮名：`OrcCleric-San`） | オーク（中型） / クレリック Lv2 / 侍祭 | **約 188 cm**（平均 180〜210） | 整理済み（準備呪文待ち） | 本名・外見確定待ち（仮プロンプト済） | `dm/episode-01/session-console/assets/portraits/pc_04.webp` |

---

## 1. PC #1：オリバ・グレイロック（"四つ目のオリバ"）

### 基本プロフィール
- **名前**：オリバ・グレイロック（あだ名："四つ目のオリバ"）
- **年齢 / 性別 / 種族**：130 歳前後 / 男性 / ロックノーム（小型）
- **クラス / レベル / 背景**：モンク Lv2 / 職人（Artisan）
- **生業**：ルオスエンで個人店を営む魔石鑑定士（Magemologist／メイジェモロジスト）。クズ魔石や出所不明の魔石・魔導具を鑑定し、闇ブローカーへの仲介や魔導具加工を行う。
- **経歴・背景要点**：
  - 100 年ほど前、迷宮に挑む武術家の父親に連れられてルオスエンへ来訪。父は技師のもとへオリバを預けたまま迷宮へ潜り帰らぬ人となった。オリバ自身はこれまで一度も迷宮に潜ったことがないが、深部産魔石から父の痕跡（声）を探している。
  - 半世紀以上前、摩天楼の魔石加工技師時代に「魔石には死者の魂が封じられている（波長の合うマナを送ると微かな声のようなものが返る）」と主張し異端扱いで追放。以後は独立して鑑定・研究を継続。
  - **タッカー**：70〜80 年来の仕事上の付き合い。出所不明品の鑑定・加工を暗黙の了解で請け負う。
  - **ベル**：配達をよく依頼する相手。いつも急いでいるのを不思議がりつつ、明るく良い人と思っている。

### D&D 2024 パラメータ（Lv2）

| 項目 | 数値 | 備考 |
|---|---|---|
| **能力値** | STR `8 (-1)` / DEX `17 (+3)` / CON `12 (+1)` / INT `14 (+2)` / WIS `14 (+2)` / CHA `10 (+0)` | — |
| **AC / HP / HD** | **AC 15**（鎧なし防御） / **Max HP 15** / HD `2d8` | 習熟ボーナス `+2` |
| **イニシアチブ / 移動** | **+3** / **40 ft.**（歩行） | 装甲なし移動 +10 ft. 込 |
| **セーヴ** | STR `+1`（習熟）, DEX `+5`（習熟）, CON `+1`, INT `+2`, WIS `+2`, CHA `+0` | **ノームの狡知**：INT / WIS / CHA セーヴ有利 |
| **感覚 / 受動値** | 暗視 60 ft. ／ 受動知覚 `12`・受動看破 `14`・受動捜査 `14` | — |
| **主攻撃** | 素手攻撃（DEX）：**命中 +5 ／ `1d6+3` 殴打**（間合い 5 ft.） | 組み付き・突き飛ばし DC `13`（DEX） |
| **気（Focus）** | **2 点**（小休憩・大休憩回復）／ 気セーヴ DC `12` | 疾風連打・堅忍防御・風歩 |
| **主な特徴・特技** | 武術、超常の新陳代謝（1/大休憩：イニシアチブ時に気全回復＋`1d6+2` HP）、小型ぜんまい仕掛け（最大 3 個・8 時間）、**Crafter**（非魔法購入 20% 割引・Fast Crafting） | 呪文（INT）：《メンディング》《プレスティディジテイション》 |
| **習熟技能** | 歴史 `+4`、看破 `+4`、捜査 `+4`、説得 `+2` | 未習熟主要：軽業・手先の早業・隠密 `+3` |
| **工具・言語** | 工具 5 種（錬金術師・大工・宝石細工・革細工・細工師）／ 共通語・共通手話・ノーム語 | 所持金：**43 GP** |

### DM 確認・裁定メモ（#119 連携）
- **戦闘フレーバー武器**：父譲りの武術ベース＋自作ガラクタ魔導具（ジェットハンマー、爆竹箱、催涙ガス噴射器など）を織り交ぜる演出は、データ上 **「素手攻撃（`1d6+3` 殴打・追加状態異常や範囲効果なし）」の純フレーバー** として許可。
- **装備重複・積載量**：STR 8（積載上限 `120 lb.`）に対しシート上 `137.5 lb.`（Rations×10・Torch×10・Rope・Tinderbox・Waterskin が 2 セット重複登録）。セッション前に重複パックを整理推奨。
- **巨狼戦の注意点**：手数（毎 R 2〜3 発）と機動力（40 ft.＋BA 離脱/早足）は優秀だが HP 15 のため巨狼の噛みつき（通常最大 15・クリティカル 27）の直撃に注意。

### 立ち絵仕様＆ChatGPT（GPT-Image）投入プロンプト

- **参照画像**：プレイヤー提供のバストアップアイコンを Image 1 として添付。
- **固定モチーフ**：織り柄入りダスティパープルの深めフードマント（ベージュゴールド縁取り・真鍮留め具）、銀灰の無造作な短髪、落ち着いたダークブラウンの瞳、左目のチェーン付き真鍮モノクル、右手の真鍮ルーペ、左手の淡く紫に光る多面体魔石。
- **全身拡張要素**：マントの下に濃いスレート色の職人チュニック＋革ベルト・工具ポーチ、腰回りに小型ジェットハンマーや真鍮シリンダー／爆竹箱などの自作ガラクタ魔導具、動きやすい裾折り返しズボンと使い込んだ革ブーツ。

```text
[TASK]
Create a full-body standing character portrait (立ち絵) of this male Rock Gnome Monk & Magic-Stone Appraiser ("Four-Eyed Oliva") in a classic Japanese dungeon-crawler fantasy RPG character illustration style (Etrian Odyssey / Yuji Himukai inspired aesthetic).

[REFERENCE LOCK — IMAGE 1]
Keep his exact face, expression, tousled silver-grey hair, dark brown eyes, brass monocle with hanging chain on his left eye, brass magnifying loupe held in his right hand, softly glowing faceted purple magic stone held in his left hand, and his deep dusty-purple hooded cloak with subtle woven damask pattern, warm beige-gold trim, and round brass clasp exactly faithful to Image 1.

[FULL-BODY DESIGN & POSE]
- Proportions: Compact, sturdy Rock Gnome (~3.5 heads tall, charming stylized RPG proportions, small stature clearly readable).
- Pose: Full-body standing three-quarter view facing slightly right, knees relaxed in an agile stance, leaning slightly forward as he closely examines the glowing violet stone in his left hand through the brass loupe in his right hand, with a focused, slightly wry artisan expression.
- Lower outfit under the cloak: Practical dark-slate cloth craftsman tunic cinched with a worn brown leather utility belt, stitched tool pouches, and compact handmade brass-and-wood mechanical gadgets tucked neatly at his hip (a miniature spring-loaded brass jet-hammer head and a small brass canister/firecracker box, subtle and believable without cluttering the silhouette). Sturdy rolled-cuff earth-toned trousers and worn brown leather artisan boots.

[ART STYLE & RENDERING]
- Delicate, clean warm-brown / sepia hand-drawn ink outlines.
- Soft, airy watercolor and matte gouache coloring with subtle cold-press watercolor paper grain texture across the illustration.
- Gentle warm top-left lighting with soft slate-cool shadows (no harsh pitch-black shadows).
- Crisp, readable silhouette and charming storybook-fantasy RPG clarity.

[BACKGROUND & CONSTRAINTS]
- 100% flat pure solid white background (#FFFFFF) for clean cutout.
- Full body from top of hood to bottom of boots completely inside the frame with comfortable white margins on all sides.
- No cast shadow on the floor, no background scenery, no text, no borders, no watermark, no glossy 3D/CGI rendering, no heavy oil paint, no dramatic lens flare or particle bursts.
```

---

## 2. PC #2：ロラン（Rolan） `[設定整理済・シート待ち]`

### 基本プロフィール
- **名前**：ロラン（Rolan）
- **年齢 / 性別 / 種族**：青年（20 代前半目安） / 男性 / 人間（中型）
- **クラス / レベル**：バーバリアン（Lv2 想定・キャラシート提出待ち）
- **出身・経歴**：
  - ルオスエンへ荷を運ぶ川船が最後に寄る小さな川沿いの町 **「ヴェルダの渡し」** 出身。街の外からやって来たばかり。
  - 荷役人と船頭が集まる町で、船頭たちに剣を教える道場に拾われて育つ。荷を守り、酔漢を叩き出し、気に入らぬ者には口より先に刃を向ける気質。
  - 町で剣を交えて唯一敵わなかった相手が、寡黙で誰よりも重い剣を振るう **兄弟子・ガルド**。
  - ガルドがルオスエンの地下へ潜る前に残した手紙を届けたのが兎人の配達員 **ベル**（時計をちらちら見ながら世話を焼いて去っていった）。その後、ガルドの便りは途絶えた。
  - 「あいつより自分が強いと分からせに行くだけだ。見つけたらまず一発殴る。心配などしていない」と強がりながら川船に乗ってルオスエンへ来た。

### DM 確認・裁定メモ（#119 連携）
- **既存シナリオとの整合（済）**：ヴェルダの渡し・ベルの配達圏・船大工ドルガン改名（PR #277）、およびロラン向け「語りかけ」（PR #278）と完全整合済み。ガルドの生死は第一話では未確定のまま維持する。
- **パーティ構成上の役割（4 人バランス完璧）**：前衛物理タンク＆火力（バーバリアン）として、遊撃（オリバ）・知識＆補助タンク（ファルシーク）・回復＆支援タンク（オーククレリックさん）と役割が綺麗に噛み合う。シート受領後に HP・AC・武器マスタリー（大剣 Graze 等）・暗視の有無（人間は標準で暗視なしのため松明／*Light* 連携）を確認して `#119` の巨狼戦を最終検証する。

### 立ち絵方針＆ChatGPT（GPT-Image）仮プロンプト（シート・外見詳細前の暫定案）
- **配色差別化**：オリバ（灰紫）・ファルシーク（空色＋茶）・オーククレリックさん（アイボリー＋深緑）と被らない **川スレート（くすんだ藍鼠）＋錆赤の厚手巻きマフラー＋生成りシャツ＆焦茶革装備**。
- **シルエットの核**：引き締まった青年戦士の肩幅、右肩に担いだ無骨で重い両手剣（大剣）、無造作に巻いた錆赤のマフラー。

```text
[TASK]
Create a full-body standing character portrait (立ち絵) of a young male Human Barbarian swordsman ("Rolan") from a riverboat ferry town, in a classic Japanese dungeon-crawler fantasy RPG character illustration style (Etrian Odyssey / Yuji Himukai inspired aesthetic), matching the exact art style of a party alongside a stylized Rock Gnome Monk, a cute Plasmoid Artificer, and a sturdy Orc Cleric.

[CHARACTER DESIGN & POSE]
- Species & Proportions: Lean, broad-shouldered young Human man in his early 20s (~5.2 heads tall, expressive stylized RPG proportions—athletic and slightly shorter than a tall Orc, clearly taller than Gnome/Plasmoid teammates). Messy dark brown-black short hair, determined sharp eyes with a hint of stubborn warmth, slight confident smirk or fierce focused brow.
- Outfit & Gear: Practical river-traveler and dockside-dojo swordsman attire—rolled-sleeve off-white coarse linen shirt under a worn muted river-slate blue-grey sleeveless vest/tunic, a thick weathered rust-red wool scarf loosely wrapped around his neck with tails fluttering slightly, sturdy dark brown leather belt with brass buckle, leather bracers/hand wraps on his forearms from sword training, durable earth-grey travel trousers, a small travel pouch and waterskin at his hip, and scuffed heavy brown leather traveler's boots.
- Weapon & Pose: Full-body standing three-quarter view facing slightly left in a grounded, ready stance, resting a heavy, unadorned, battle-worn steel greatsword casually over his right shoulder with one hand gripping the leather-wrapped hilt, while his other hand rests loosely near his belt.

[ART STYLE & RENDERING]
- Delicate, clean warm-brown / sepia hand-drawn ink outlines.
- Soft, airy watercolor and matte gouache coloring with subtle cold-press watercolor paper grain texture across the illustration.
- Gentle warm top-left lighting with soft slate-cool shadows (no harsh pitch-black shadows).
- Crisp, readable silhouette and charming storybook-fantasy RPG clarity.

[BACKGROUND & CONSTRAINTS]
- 100% flat pure solid white background (#FFFFFF) for clean cutout.
- Full body from the top of his head and greatsword tip to the bottom of his boots completely inside the frame with comfortable white margins on all sides.
- No cast shadow on the floor, no background scenery, no text, no borders, no watermark, no glossy 3D/CGI rendering, no heavy oil paint, no dramatic lens flare or particle bursts.
```

---

## 3. PC #3：ファルシーク（Farseek） `[シート整理済・立ち絵設計済]`

### 基本プロフィール
- **名前**：ファルシーク（Farseek）
- **種族 / サイズ / 種別**：プラズモイド / 小型（Small） / ウーズ（Ooze）
- **クラス / レベル / 背景**：アーティフィサー Lv2（EFotA 2024 版） / 賢者（Sage）
- **生業**：地図屋（独立した地図屋を営む想定／詳細背景は今後確認）

### D&D 2024 パラメータ（Lv2）

| 項目 | 数値 | 備考 |
|---|---|---|
| **能力値** | STR `8 (-1)` / DEX `14 (+2)` / CON `14 (+2)` / INT `17 (+3)` / WIS `10 (+0)` / CHA `12 (+1)` | — |
| **AC / HP / HD** | **AC 17**（鋲付き革鎧 `12+2` ＋ `Shield, +1`） / **Max HP 17** / HD `2d8` | 習熟ボーナス `+2` |
| **イニシアチブ / 移動** | **+2** / **30 ft.**（歩行） | — |
| **セーヴ** | CON `+4`（習熟）, INT `+5`（習熟）, STR `-1`, DEX `+2`, WIS `+0`, CHA `+1` | **耐性**：酸・毒 ／ 毒状態セーヴ**有利** |
| **感覚 / 受動値** | 暗視 60 ft. ／ 受動知覚 `10`・受動看破 `10`・受動捜査 `15` | — |
| **呪文発動** | 発動能力 INT ／ **呪文セーヴ DC 13** ／ **呪文攻撃 +5** ／ Lv1 枠 **2** | 触媒：細工師道具・盗賊道具・複製ワンド等 |
| **主なクラス特徴** | **Tinker's Magic**（3/大休憩：細工師道具で日用品を1アクション生成＋《メンディング》常時準備）、**Replicate Magic Item**（設計図 4 種習得・同時維持 2 個：`Shield, +1`、`Wand of Magic Detection`、`Bag of Holding`、`Goggles of Night`） | 現在装備：`Shield, +1`・`Wand of Magic Detection` |
| **種族特徴・特技** | **不定形**（装備なしなら 1 インチ隙間通過・組み付き判定有利）、**息止め 1 時間**、**Shape Self**（BA で 10 ft. 偽足伸縮・10 lb. までの小物操作）、**Magic Initiate (Wizard)**（INT） | — |
| **習熟技能** | 魔法学 `+5`、歴史 `+5`、捜査 `+5`、自然 `+5` | 知識系 4 技能すべて `+5` |
| **工具・言語** | 書道道具・地図作成道具・盗賊道具・細工師道具 ／ 共通語・地下共通語 | 所持金：**66 GP** ／ 重量：`86 / 120 lb.`（適正） |
| **初級呪文** | *Mending*（常時準備）、*Mind Sliver*（INT 13・60 ft.）、*Aundair's Silent Sanctum*（ExEb）、*Orien Step*（FoEQ）、*Arcane Pulse*（WoW） | ※一部パートナー／サードパーティ出典あり（下記確認） |
| **Lv1 呪文** | *Frost Nova*（WoW・Magic Initiate 1/大休憩無料）＋ アーティフィサー Lv1 呪文（※シート上は未チェックのため準備呪文の確定待ち） | 候補に *Cure Wounds*・*Faerie Fire*・*Grease*・*Detect Magic* 等 |

### DM 確認・裁定メモ（#119 連携）
- **要確認 1（パートナー／サードパーティ呪文の許可範囲）**：シート上に D&D 2024 コア外のパートナー出典呪文が含まれています（`ExEb`: *Aundair's Silent Sanctum*、`FoEQ`: *Orien Step* / *Absorb Elements (FoEQ)*、`WoW`: *Arcane Pulse* / *Frost Nova*）。卓として許可するか、PHB 2024 準拠へ差し替えるか事前に一言確認しておくと当日スムーズです。
- **要確認 2（Lv1 準備呪文の選択）**：アーティフィサー Lv1 呪文欄に準備チェック（`P`）がまだ入っていません。特に *Cure Wounds*（回復）・*Faerie Fire*（巨狼への有利付与）・*Grease*（足止め）のどれを準備するかで巨狼戦（`#119`）の生存性が大きく変わります。
- **探索・シナリオ適性**：知識系 4 技能 `+5`・受動捜査 `15`・地図作成道具・地下共通語・`Wand of Magic Detection`・**息止め 1 時間**・10 ft. 偽足と、第一話の洞窟＆地底湖パートで強烈に光る構成。AC 17 で前衛寄りにも立てます。王立地図院（ニルス）との距離感を確認すると導入がより滑らか。

### 立ち絵仕様＆ChatGPT（GPT-Image）投入プロンプト

- **参照画像**：ラフスケッチ 2 枚を添付（Image 1：正面図・茶マント＆裏地サーモン色・肩越しの巻物＆道具／Image 2：斜め向き・丸い単眼仮面＋巨大な地図入りバックパック＋片手上げポーズ）。
- **固定モチーフ**：半透明の空色〜水色のゼリー状プラズモイド体（内部に淡い黄色・水色の気泡が浮遊）、丸くぽってりした二足立ちシルエット、頭部を覆う丸い単眼レンズ付き仮面（淡い灰白の殻＋中央に温かく光る黄金色の丸い単眼）、地図の巻物・測量用三叉ロッド・小型金属ベル／計測器が詰まった大きなカーキ色の旅リュック、茶色のマント（裏地サーモンピンク）。

```text
[TASK]
Create a full-body standing character portrait (立ち絵) of this cute, whimsical Plasmoid Artificer & Mapmaker ("Farseek") in a classic Japanese dungeon-crawler fantasy RPG character illustration style (Etrian Odyssey / Yuji Himukai inspired aesthetic), matching the exact art style of a party alongside a stylized Rock Gnome Monk.

[REFERENCE LOCK — IMAGES 1 & 2]
Synthesize the exact character design from Image 1 (front cloak and colors) and Image 2 (lively three-quarter pose, round single-eye faceplate, and overflowing mapmaker backpack):
- Body: Translucent sky-blue / cornflower-blue gelatinous slime-like Plasmoid body with soft glowing pale-yellow and cyan bubbles suspended inside, compact chubby two-legged blob silhouette (~2.5 to 3 heads tall, charming and friendly).
- Head/Mask: Round pale-ivory / weathered off-white domed mask or shell covering the upper head, featuring one large, softly glowing warm golden-yellow circular central eye/lens with a subtle warm amber-orange rim.
- Cloak & Gear: Worn earthy-brown traveler's cloak with a muted salmon-terracotta inner lining draped around the shoulders and back (from Image 1). Strapped securely across the body is a large, bulging tan-khaki canvas mapmaker's backpack (from Image 2) overflowing with rolled parchment and colored map scrolls (cream, muted yellow, sage green, dusty lavender), a dark-iron three-pronged surveying/artificer rod poking up behind the head, small alchemical/ink vials peeking out, and a compact pewter/brass domed bell or surveying compass case strapped to the pack's side.

[FULL-BODY POSE]
- Full-body three-quarter standing pose facing slightly left (similar to Image 2), cheerfully raising its translucent blue left pseudopod arm in a friendly wave while the other stubby blue arm holds onto the leather backpack strap.

[ART STYLE & RENDERING]
- Delicate, clean warm-brown / sepia hand-drawn ink outlines.
- Soft, airy watercolor and matte gouache coloring with subtle cold-press watercolor paper grain texture across the illustration, showing gentle translucency and inner bubbles in the blue gelatinous body.
- Gentle warm top-left lighting with soft slate-cool shadows (no harsh pitch-black shadows).
- Crisp, readable silhouette and charming storybook-fantasy RPG clarity.

[BACKGROUND & CONSTRAINTS]
- 100% flat pure solid white background (#FFFFFF) for clean cutout.
- Full body from the top of the surveying rod to the bottom of the two stubby blue feet completely inside the frame with comfortable white margins on all sides.
- No cast shadow on the floor, no background scenery, no text, no borders, no watermark, no glossy 3D/CGI rendering, no heavy oil paint, no dramatic lens flare or particle bursts.
```

---

## 4. PC #4：オーククレリックさん（仮名：`OrcCleric-San`） `[シート整理済・外見/本名待ち]`

### 基本プロフィール（確定待ち）
- **名前**：仮名 `OrcCleric-San`（本名・性別・外見・信仰／背景はプレイヤー確定待ち）
- **種族 / サイズ**：オーク / 中型（Medium）
- **クラス / レベル / 背景**：クレリック Lv2（PHB 2024・神聖階位 **Thaumaturge**） / 侍祭（Acolyte）

### D&D 2024 パラメータ（Lv2）

| 項目 | 数値 | 備考 |
|---|---|---|
| **能力値** | STR `8 (-1)` / DEX `14 (+2)` / CON `14 (+2)` / INT `10 (+0)` / WIS `16 (+3)` / CHA `12 (+1)` | — |
| **AC / HP / HD** | **AC 17**（チェイン・シャツ `13+2` ＋ 盾 `+2`） / **Max HP 17** / HD `2d8` | 習熟ボーナス `+2` |
| **イニシアチブ / 移動** | **+2** / **30 ft.**（歩行） | — |
| **セーヴ** | WIS `+5`（習熟）, CHA `+3`（習熟）, STR `-1`, DEX `+2`, CON `+2`, INT `+0` | — |
| **感覚 / 受動値** | **暗視 120 ft.** ／ 受動知覚 `13`・受動看破 `15`・受動捜査 `10` | 暗視距離が通常の 2 倍 |
| **呪文発動** | 発動能力 WIS ／ **呪文セーヴ DC 13** ／ **呪文攻撃 +5** ／ Lv1 枠 **3** | 聖印・祈祷書所持 |
| **主なクラス特徴** | **Thaumaturge**（初級呪文＋1、魔法学・宗教判定に `+WIS(+3)`）、**神性伝導（2/大休憩・小休憩で1回復・DC 13）**：**Divine Spark**（1A で `1d8+3` 回復または光輝/死霊ダメージ）・**Turn Undead** | 攻撃はメイス `+1 (1d6-1)` だが、実戦は初級呪文主力 |
| **種族特徴・特技** | **Adrenaline Rush**（2/小休憩・BA で早足＋一時的 HP 2）、**Relentless Endurance**（1/大休憩：HP 0 のとき HP 1 で踏みとどまる）、**Magic Initiate (Cleric)**（WIS：*Cure Wounds* 1/大休憩無料） | — |
| **習熟技能** | 看破 `+5`、医術 `+5`、宗教 `+5`、説得 `+3` | Thaumaturge 込で魔法学も `+3` |
| **工具・言語** | 書道道具 ／ 共通語・共通手話・オーク語 | 所持金：**15 GP** ／ 重量：`73 / 120 lb.`（適正） |
| **初級呪文（6種）** | *Toll the Dead*（WIS 13・60 ft.）、*Sacred Flame*（DEX 13・60 ft.）、*Guidance*、*Resistance*、*Light*、*Spare the Dying* | 6 種すべて PHB 2024 コア |
| **Lv1 呪文** | *Cure Wounds*（Magic Initiate で 1/大休憩無料）＋ クレリック Lv1 準備呪文 5 種（※シート上は未チェックのため準備呪文の確定待ち） | 候補に *Healing Word*・*Bless*・*Guiding Bolt* 等 |

### DM 確認・裁定メモ（#119・#264 連携）
- **世界観との整合（最重要）**：レウナ世界のクレリックは「神の直接の神託」や「長期死後の蘇生」に制限があるため（`DECISIONS.md` / `#264`）、信仰対象や力の由来（祈り・理念・星路や古来の伝承など）をプレイヤーと一言すり合わせておくとロールプレイが映えます（呪文スロットや回復・1 分以内の蘇生は通常どおり制限なし）。
- **Lv1 準備呪文の確定**：D&D Beyond 上で準備チェック（`P`）がまだ未選択（Lv2 クレリックは 5 種準備）。なお、リストにパートナー出典呪文も混ざっているため PHB 2024 範囲で選ぶかも併せて確認推奨。
- **巨狼戦バランス（#119 朗報）**：AC 17・HP 17・**Relentless Endurance（HP 1 踏みとどまり）**・**Divine Spark ×2（`1d8+3` 回復）**・**Cure Wounds（無料1回＋Lv1枠3）**・*Spare the Dying* と、パーティの生存力が一気に安定する強力なヒーラー兼タンク支援です。さらに **暗視 120 ft.** により洞窟・地底湖の視界確保でも大活躍します。

### 立ち絵方針＆ChatGPT（GPT-Image）仮プロンプト（強面・不敵系アレンジ暫定案）
- 仮アイコンの雰囲気（強面・不敵な笑み・かき上げた淡い金髪・仕立ての良いコート感）をオリジナルの世界樹の迷宮系オーク・クレリックへ落とし込んだ暫定プロンプト（著作権配慮のためプロンプト本文に既存作品名・キャラ名は入れない）。
- **配色差別化**：オリバ（灰紫）・ロラン（川スレート＋錆赤）・ファルシーク（空色＋茶）と被らない **アイボリーの仕立て良い聖職ロングコート＋深緑（セージ）の襟／裏地＋鈍い鉄のチェイン・シャツ＋落ち着いたオリーブ灰緑のオーク肌**。
- **ギャップ演出**：「見た目は完全に危険なフィクサー／強面兄貴なのに、聖印と祈祷書を携えて味方を癒やすクレリック」というコントラストを前面に出す。

```text
[TASK]
Create a full-body standing character portrait (立ち絵) of an intimidating yet sharply dressed male Orc Cleric & Acolyte (Thaumaturge) in a classic Japanese dungeon-crawler fantasy RPG character illustration style (Etrian Odyssey / Yuji Himukai inspired aesthetic), matching the exact art style of a party alongside a stylized Rock Gnome Monk, a Human Barbarian, and a cute Plasmoid Artificer.

[CHARACTER DESIGN & POSE]
- Species & Proportions: Tall, broad-shouldered, imposing Medium-sized Orc (~5.5 heads tall, expressive stylized RPG proportions—towering and reliable next to smaller teammates). Muted sage-olive skin, subtle sharp lower tusks, and wavy pale-blond / champagne-ash hair swept back cleanly from his forehead.
- Face & Expression: Chin tilted slightly downward, peering up with sharp, piercing, intense eyes beneath deeply furrowed brows and a confident, fearless, slightly menacing crooked smirk—looking like a dangerous, charismatic enforcer at first glance, creating an intriguing contrast with his holy vestments.
- Outfit & Gear: A sharp, structured, tailored long clerical coat in warm ivory-cream with wide deep forest-sage lapels, subtle muted gold-olive trim, and a high collar, worn smartly over a practical linked-steel chain shirt and dark vest. A warm brass pendant holy symbol (neutral geometric starburst/lantern emblem) hangs prominently on his chest. A sturdy iron-rimmed wooden heater shield is strapped to his left forearm, a simple flanged steel mace hangs ready at his dark leather belt alongside a thick leather-bound prayer book, a scroll tube for parchment, and a small calligraphy ink pouch. Scuffed dark-brown leather boots.
- Pose: Full-body standing three-quarter view facing slightly right in a relaxed, commanding stance—his right hand casually gripping the lapel of his tailored clerical coat or holding the thick prayer book against his side, while his left arm holds the shield steady with effortless poise.

[ART STYLE & RENDERING]
- Delicate, clean warm-brown / sepia hand-drawn ink outlines.
- Soft, airy watercolor and matte gouache coloring with subtle cold-press watercolor paper grain texture across the illustration.
- Gentle warm top-left lighting with soft slate-cool shadows (no harsh pitch-black shadows).
- Crisp, readable silhouette and charming storybook-fantasy RPG clarity.

[BACKGROUND & CONSTRAINTS]
- 100% flat pure solid white background (#FFFFFF) for clean cutout.
- Full body from the top of his head to the bottom of his boots completely inside the frame with comfortable white margins on all sides.
- No cast shadow on the floor, no background scenery, no text, no borders, no watermark, no glossy 3D/CGI rendering, no heavy oil paint, no dramatic lens flare or particle bursts.
```
