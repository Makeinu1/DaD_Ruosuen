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

| 枠 | キャラクター名 | 種族 / クラス / 背景 | 設定身長 / 投影高さ | パラメータ | 立ち絵状態 | 登録パス（800×1024 透過 WebP） |
|---|---|---|---|---|---|---|
| **PC #1** | **オリバ・グレイロック**（"四つ目のオリバ"） | ロックノーム（小型） / モンク Lv2 / 職人 | **102 cm / 58%**（フード込 112） | 整理済み | **カラー採用・登録済**（95.6 KB (97,860 B)） | `dm/episode-01/session-console/assets/portraits/pc_oliver.webp` |
| **PC #2** | **ロラン（Rolan）** | 人間（中型） / バーバリアン Lv2 / 衛兵 | **165 cm / 69%** | 整理済み（初期装備未入力） | **カラー採用・登録済**（91.0 KB (93,216 B)） | `dm/episode-01/session-console/assets/portraits/pc_rolan.webp` |
| **PC #3** | **遥か見**（英名: Farseek） | プラズモイド（小型選択） / アーティフィサー Lv2 / 賢者 | **85 cm / 52%**（荷・棒込 108） | 整理済み（設定確定・準備呪文確定） | **カラー採用・登録済**（124.2 KB (127,132 B)） | `dm/episode-01/session-console/assets/portraits/pc_farseek.webp` |
| **PC #4** | **グロム・ペイファースト（Grom Payfirst）** | オーク（中型） / クレリック Lv2 / 侍祭 | **198 cm / 82%** | 整理済み（設定・準備呪文確定） | **カラー採用・登録済**（100.8 KB (103,206 B)） | `dm/episode-01/session-console/assets/portraits/pc_04.webp` |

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

## 2. PC #2：ロラン（Rolan） `[シート整理済・初期装備確認待ち]`

### 基本プロフィール
- **名前**：ロラン（Rolan）
- **年齢 / 性別 / 種族**：青年（20 代前半目安） / 男性 / 人間（中型）
- **クラス / レベル / 背景**：バーバリアン Lv2（PHB 2024） / 衛兵（Guard）
- **出身・経歴**：
  - ルオスエンへ荷を運ぶ川船が最後に寄る小さな川沿いの町 **「ヴェルダの渡し」** 出身。街の外からやって来たばかり。
  - 荷役人と船頭が集まる町で、船頭たちに剣を教える道場に拾われて育つ。荷を守り、酔漢を叩き出し、気に入らぬ者には口より先に刃を向ける気質。
  - 町で剣を交えて唯一敵わなかった相手が、寡黙で誰よりも重い剣を振るう **兄弟子・ガルド**。
  - ガルドがルオスエンの地下へ潜る前に残した手紙を届けたのが兎人の配達員 **ベル**（時計をちらちら見ながら世話を焼いて去っていった）。その後、ガルドの便りは途絶えた。
  - 「あいつより自分が強いと分からせに行くだけだ。見つけたらまず一発殴る。心配などしていない」と強がりながら川船に乗ってルオスエンへ来た。

### D&D 2024 パラメータ（Lv2）

| 項目 | 数値 | 備考 |
|---|---|---|
| **能力値** | STR `16 (+3)` / DEX `14 (+2)` / CON `14 (+2)` / INT `8 (-1)` / WIS `12 (+1)` / CHA `11 (+0)` | — |
| **AC / HP / HD** | **AC 14**（鎧なし防御） / **Max HP 23** / HD `2d12` | 習熟ボーナス `+2` |
| **イニシアチブ / 移動** | **+4**（DEX `+2` ＋ Alert `+2`） / **30 ft.**（歩行） | *Initiative Swap* 可 |
| **セーヴ** | STR `+5`（習熟）, CON `+4`（習熟）, DEX `+2`, INT `-1`, WIS `+1`, CHA `+0` | **危険感知**：無力状態でなければ DEX セーヴ**有利** |
| **感覚 / 受動値** | **暗視なし** ／ 受動知覚 `13`・受動看破 `11`・受動捜査 `9` | パーティ唯一の暗視なし（光源連携要） |
| **主攻撃（装備追加後）** | 大剣（Greatsword）：**命中 +5 ／ `2d6+3` 斬撃**（激怒時 `2d6+5`／外しても `Graze` で 3 点） | ※シート上は装備未入力のため素手 `+5 / 4` のみ表示 |
| **主なクラス特徴** | **激怒（Rage）**（物理 3 種抵抗・STR 近接 `+2`）、**武器マスタリー**（大剣 `Graze`・大斧 `Cleave`）、**捨て身の攻撃（Reckless Attack）**、**危険感知** | 鎧なし防御 AC 14 |
| **種族特徴・特技** | **Resourceful**（大休憩ごとに英雄的インスピレーション獲得）、**Alert**（イニシアチブ `+PB`＆入れ替え）、**Tireless Reveler**（ABoH 8・2/小休憩：60 ft. 内の味方が英雄的インスピレーション消費時に自身も獲得） | — |
| **習熟技能** | 運動 `+5`、ペテン `+2`、知覚 `+3`、説得 `+2`、生存 `+3` | 5 技能習熟（Skillful 込） |
| **工具・言語・装備** | ゲーム道具（スリードラゴン・アンティ）／ 共通語・共通手話・ドワーフ語 | **装備・所持金すべて未入力（0 GP / 0 lb.）** |

### DM 確認・裁定メモ（#119・#264 連携）
- **要確認 1（初期装備・所持金が未入力）**：シート 2 ページ目の装備・所持金欄が完全に空（`0 lb. / 0 GP`）のため、武器欄に大剣が入っていません。セッション前にバーバリアン＋衛兵の初期装備（大剣・手斧・探検家パック・所持金等）を入力してもらうと当日スムーズです。
- **承認済（特技 `Tireless Reveler` / `ABoH 8`）**：*Astarion's Book of Hungers* 出典のオリジン特技（60 ft. 内の視認できる味方が英雄的インスピレーションを消費した際、未所持なら自身も獲得・PB 回/小休憩）。DM 許可済み。
- **暗視なし＆光源連携**：パーティ 4 人の中でロランだけ暗視なし（オリバ 60 ft.・遥か見 60 ft.・グロム 120 ft.）。洞窟・地底湖では松明やグロムの *Light* 連携が活きます。
- **既存シナリオ整合＆巨狼戦（#119・4PC 出揃い）**：ヴェルダの渡し・ベルの配達圏・ドルガン改名（PR #277）・ロラン向け語りかけ（PR #278）と完全整合済み。HP 23＋激怒物理半減（実質 HP 46 相当）＋大剣 `Graze` が揃ったことで、4 人パーティの実戦検証を経て、巨狼戦は **強3（AC 14 / HP 85 / +6 噛みつき×2［別対象優先］＋血みどろ時リアクション噛みつき 1 回）** へ確定引き上げ済み（#119）。

### 立ち絵方針＆ChatGPT（GPT-Image）仮プロンプト（シート・外見詳細前の暫定案）
- **配色差別化**：オリバ（灰紫）・遥か見（空色＋茶）・グロム（アイボリー＋深緑）と被らない **川スレート（くすんだ藍鼠）＋錆赤の厚手巻きマフラー＋生成りシャツ＆焦茶革装備**。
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

## 3. PC #3：遥か見（Farseek） `[設定確定・シート整理済]`

### 基本プロフィール
- **名前**：遥か見（表示名：`遥か見`／D&D Beyond 英名：`Farseek`）
- **種族 / サイズ / 種別 / 性別**：プラズモイド / 小型（Small） / ウーズ（Ooze） / 性別なし（どことなく少年っぽさを感じさせる言動と振る舞い）
- **クラス / レベル / 背景**：アーティフィサー Lv2（EFotA 2024 版） / 賢者（Sage）
- **出自・性格**：魔石によって自我を得たらしき粘体の冒険者。好奇心が強く明るい。魔石から生まれたとされる自身の生まれに強い興味を持っている。
- **「先生」との関係**：3 年ほど前に迷宮内で彷徨っていたところを発見され、言葉・基礎教養・いくつかのまじないを身につけさせてくれた「先生」の下で、普段は使い勝手の良い下働き・お使いとして勤めている。課せられた無理難題をこなすうちに技術と能力が身に付き、頻繁にお使いをこなすため街には顔見知りの住人も多い。（※**「先生」の正体・所属は未確定・相談中**）
- **迷宮への動機**：タッカーからの紹介で迷宮近く（あるいは迷宮内）の仕事をしたことをきっかけに迷宮へ頻繁に出入りするようになった。ただし荒事にはあまり慣れておらず、**安全に迷宮へ潜れる環境をこっそり探している**。
- **ベル・タッカーとの関係**：
  - **ベル**：「先生」へ手紙を届けに来た際、「先生」が返事を書いている間にお茶を出してもてなす間柄。普段は他愛のないお喋りをしており、たまに街や迷宮の噂を聞くこともある。
  - **タッカー**：能力を見抜いて仕事を斡旋し、迷宮へ潜るきっかけをくれた**恩人**。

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
| **Lv1 呪文** | **準備済み 3 種**：*Faerie Fire*（集中・DEX 13）・*Feather Fall*（リアクション）・*Sanctuary*（BA・WIS 13） ＋ *Frost Nova*（WoW・Magic Initiate 1/大休憩無料） | 2026-12-21 D&D Beyond 画面にて準備済み確認完了 |

### DM 確認・裁定メモ（#119 連携）
- **承認済（パートナー出典呪文 5 種）**：`ExEb`（*Aundair's Silent Sanctum*）、`FoEQ`（*Orien Step* / *Absorb Elements (FoEQ)*）、`WoW`（*Arcane Pulse* / *Frost Nova*）はいずれも DM 許可済み。特に *Frost Nova*（15 ft. 放射・CON DC 13・`2d6` 冷気＋1T 拘束・非集中）と *Orien Step*（BA 5 ft. テレポート）の組み合わせは強力なので DM 側で把握しておく。
- **確認済み（Lv1 準備呪文）**：*Faerie Fire*・*Feather Fall*・*Sanctuary* の 3 種を準備済み（＋ *Frost Nova*）。*Faerie Fire*（攻撃有利付与）と *Sanctuary*（危機回避）で巨狼戦の支援性能が非常に高い構成。
- **探索・シナリオ適性**：知識系 4 技能 `+5`・受動捜査 `15`・地図作成道具・地下共通語・`Wand of Magic Detection`・**息止め 1 時間**・10 ft. 偽足と、第一話の洞窟＆地底湖パートで強烈に光る構成。AC 17 で防御も厚く、「荒事に不慣れで安全に潜りたい」という性格と *Faerie Fire* / *Feather Fall* / *Sanctuary* の支援寄り構成が好相性。「先生」の設定は未確定（相談中）のまま第一話を回して問題なし。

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

## 4. PC #4：グロム・ペイファースト（Grom Payfirst） `[設定確定・立ち絵／三面図登録済]`

### 基本プロフィール
- **名前**：グロム・ペイファースト（Grom Payfirst）
- **種族 / サイズ / 性別**：オーク / 中型（Medium） / 男性
- **クラス / レベル / 背景**：クレリック Lv2（PHB 2024・神聖階位 **Thaumaturge**） / 侍祭（Acolyte）
- **属性 / 信仰**：Neutral Good（中立にして善） / **ワウキーン**（富・貨幣・交易の女神）
- **人物像・信条**：
  - 大柄で厳つい見た目のオークだが、**言葉遣いは丁寧で相手が誰であっても基本的に礼儀正しい**。聖職者でありながら商売人気質で、取引・契約・対価の取り決めを好む。
  - 「価値は交換されることで循環し、循環することで世界を豊かにする」という信念を持つ。金銭だけでなく、物品・情報・信用・約束など多様な価値を認める。
- **奇跡の解釈（交換によって引き出される奇跡）**：
  - 対価は奇跡を買う代金ではなく、**交換が成立した価値を手掛かりとして神の奇跡を呼び出す「索引」**。
  - 相手が価値を認めて自発的に差し出すもの（金銭・物品・情報・将来の約束・大切な品など）でなければ成立せず、奪ったものや本人が価値を認めないものでは交換にならない。対価の価値を正しく見極めることも重要な務め。
- **ルオスエンでの立場・タッカーとの接点**：
  - ルオスエンに来たばかりで街の事情にはまだ詳しくない。
  - 仕事の紹介・取引の仲介を行う **タッカー** と接点を持ち、治療・支援を必要とする者の紹介を依頼。紹介料や手数料を交渉する商売人同士として付き合っており、付き合いは浅いながら互いの能力を認めている。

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
| **Lv1 呪文** | **準備済み 5 種**：*Bane*（集中・CHA 13）・*Bless*（集中）・*Purify Food and Drink*（儀式）・*Sanctuary*（BA・WIS 13）・*Shield of Faith*（集中・BA） ＋ *Cure Wounds*（Magic Initiate 1/大休憩無料・`2d8+3`） | 2026-12-21 D&D Beyond 画面にて準備済み確認完了 |

### DM 確認・裁定メモ（#119・#264 連携）
- **世界観との整合（良好）**：「対価＝奇跡を呼び出す索引」という解釈は、レウナ世界の「神の直接の神託はないが祈り・理念・法則で奇跡が動く」設定と非常に好相性。ワウキーンはレウナにも伝わる交易と循環の女神としてそのまま受け入れる。
- **DM 専用フック「対価の行方」（第二話以降向け温存推奨）**：ある依頼で冒険者を治療した対価として受け取った希少な魔石が、実は別人物へ届けられるはずだった品だと判明。仲介したタッカーは「取引自体は成立している」と主張し、本来の受取人は返却を求める――「本人に差し出す権利はあったのか？交換は本当に成立していたのか？」という信仰ジレンマ。第一話ではタッカーとの会話で 1 行だけ匂わせ、本解決は第二話以降へ温めるのが自然。
- **確認済み（Lv1 準備呪文）**：*Bane*・*Bless*・*Purify Food and Drink*・*Sanctuary*・*Shield of Faith* の 5 種を準備済み（すべて PHB 2024 コア・＋ *Cure Wounds* `2d8+3`）。
- **巨狼戦バランス（#119）**：AC 17・HP 17・**Relentless Endurance（HP 1 踏みとどまり）**・**Divine Spark ×2（`1d8+3` 回復）**・**Cure Wounds（無料1回＋Lv1枠3）**・*Spare the Dying*・**暗視 120 ft.** によりパーティ全体の生存力・視界を支える要。

### 立ち絵方針＆ChatGPT（GPT-Image）再作画プロンプト（グロム・ペイファースト仕様）
- **造形**：赤褐色の肌、頭頂部は禿頭、側頭部から続く黒いもみあげと顎ひげ、下顎の二本の牙。大柄で強面ながら、物腰の柔らかいワウキーンの聖職者。金貨と天秤を聖印に用いる。
- **配色差別化**：パーティ全体の配色分離（オリバ＝灰紫、ロラン＝川スレート＋錆赤、遥か見＝空色＋茶）を維持するため、**アイボリー＋深緑（セージ）＋くすんだアンティークゴールド**の衣装基調はそのまま引き継ぐ。
- **参照順**：[採用立ち絵](session-console/assets/portraits/pc_04.webp) と [三面図](stills/pc-reference-v01/pc_04-turnaround.webp) を必ず添付し、顔・肌・衣装・装備を合わせる。

```text
[TASK]
Create a full-body standing character portrait (立ち絵) of a male Orc Cleric of Trade & Commerce ("Grom Payfirst", Neutral Good, Thaumaturge & Acolyte) in a classic Japanese dungeon-crawler fantasy RPG character illustration style (Etrian Odyssey / Yuji Himukai inspired aesthetic), matching the exact art style of a party alongside a stylized Rock Gnome Monk, a Human Barbarian, and a cute Plasmoid Artificer.

[CHARACTER DESIGN & POSE]
- Species & Physique: Tall, massive, heavily built Medium-sized Orc (~5.5 heads tall, expressive stylized RPG proportions—very broad powerful shoulders, thick neck, heavy chest and large weathered hands). Warm brick-red skin and two prominent ivory lower tusks.
- Face & Expression: Rugged, weathered, intimidating veteran face with a heavy prominent brow ridge, square chiseled jaw, broad nose, a bald crown with closely cropped charcoal hair at the sides and back, thick rugged dark sideburns, and a neat dark goatee/chin beard. Despite his tough, formidable appearance, his keen warm-amber eyes and calm, composed, slightly wry polite half-smile radiate courtesy, integrity, and quiet mercantile shrewdness (approachable and trustworthy rather than villainous).
- Outfit & Gear: A heavy, structured, tailored clerical long coat / hooded mantle in deep forest-sage green with muted antique-gold trim and warm ivory-cream lining, worn cleanly over a linked-steel chain shirt and a layered warm ivory acolyte tunic embroidered with subtle golden coin-and-starburst motifs. On his chest hangs a prominent antique-gold holy symbol pendant shaped like a balanced merchant's scale framed by a gold coin. Around his thick brown leather belt hang a compact brass pocket balance scale, a heavy stitched coin pouch, a scroll tube with calligraphy ink pouch, and a simple flanged steel mace. A sturdy iron-rimmed wooden round shield (with a subtle embossed brass coin/scale emblem at the boss) is strapped to his left arm. Heavy worn brown leather lace-up boots.
- Pose: Full-body standing three-quarter view facing slightly right in a grounded, dignified, courteous stance. His right hand carries a thick leather-bound ledger with brass fittings. His left arm holds the round shield, with the scales crest facing out.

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

---

## 5. 三面図（Front / Side / Back）＆遥か見完全スライム形態プロンプト

> **運用**：各キャラの採用カラー立ち絵を **Image 1** として添付し、横長（`16:9` または `3:2`）で 1 キャラずつ生成する。オープニング・エピローグ集合絵の背面／側面参照用。

### 設定画の確認用リンク（v01・仮登録）

立ち絵を参照して作成した 5 枚。三面図は左から正面・側面・背面。各シートの縮尺は個別で、集合時の身長差は §0 に従う。装備の細部・背面は確認待ち。コンソールの立ち絵は既存のまま。

| 参照画 | 集合絵に引き継ぐ点 |
| --- | --- |
| [PC #1 オリバ](stills/pc-reference-v01/pc_oliver-turnaround.webp) | 左目に鎖付き単眼鏡。右手にルーペ、左手に紫魔石。右腰に工具。 |
| [PC #2 ロラン](stills/pc-reference-v01/pc_rolan-turnaround.webp) | 左肩に錆赤の房、右腰に水筒とポーチ。大剣は [元の立ち絵](session-console/assets/portraits/pc_rolan.webp) を参照。 |
| [PC #3 遥か見](stills/pc-reference-v01/pc_farseek-turnaround.webp) | 単眼は仮面の金色レンズ。荷の左脇に赤い瓶、その下に青・紫の瓶。瓶の位置を見せるため、この側面のみ左向き。 |
| [PC #4 グロム・ペイファースト](stills/pc-reference-v01/pc_04-turnaround.webp) | 赤肌・もみあげ＆顎ひげの巨漢オーク。右手に帳簿、左腕に天秤紋章入り丸盾、胸に金貨天秤の聖印、腰に懐中天秤・金貨袋・巻物筒・メイス・インク瓶。深緑フードコート＋金縁。 |
| [PC #3 完全スライム形態で休憩](stills/pc-reference-v01/pc_farseek-rest.webp) | 顔・手足のない空色の体。仮面は畳んだマントの上、荷はその奥。冒頭の集合絵でのみ偽足 1 本を足す。 |

### 5.1 共通アートスタイル・制約（全 4 キャラ共通）
- 画風：世界樹の迷宮系（繊細な茶〜セピア主線＋紙目のある淡い水彩＆マットガッシュ）を Image 1 と完全一致させる。
- 構成：純白 `#FFFFFF` 無地背景、左から **Front（正面）／ Side（側面）／ Back（背面）** の 3 体横並び、頭頂・目・肩・腰・足元の高さを水平に完全一致。床影・文字・枠線・背景なし。

### 5.2 各キャラ追加指定（Image 1 添付＋共通ブロック併用）
- **PC #1 オリバ**：背面のダスティパープル深めフードの尖り・金縁マントのドレープ、側面の革ポーチ・小型ジェットハンマー・真鍮シリンダーの吊り位置を正確に描く。
- **PC #2 ロラン**：服と装備の構造を見せるため三面図では大剣を外した素手立ち（または腰に手を当てた自然立ち）にし、川スレート色ベストの背面・錆赤マフラーの結び目と垂れ・腰の水筒と革ポーチの位置を明確化。
- **PC #3 遥か見**：側面・背面で巨大なカーキ色地図リュック（巻物 4〜5 本・三叉測量ロッド・赤い薬瓶・青/紫インク瓶・パッチワーク）と茶色フードマント（サーモン裏地）のベルト構造・青いゼリー体の丸みを完全に整合させる。
- **PC #4 グロム・ペイファースト**：登録済み（`pc_04-turnaround.webp`・1536×1024・182.1 KB）。背面の深緑フード付きロングコート（金縁・腰ギャザー）、右脇の帳簿、左腕の木製鉄縁丸盾（天秤紋章）を統一。

### 5.3 遥か見「完全スライム形態で休憩」仕様
- Image 1（遥か見カラー立ち絵）を添付。*Shape Self* で手足を引っ込めたぷるんと丸い半透明空色スライム（内部に水色・黄色の気泡）が、外して傍らに置いた丸い黄金単眼仮面・折りたたんだ茶マント・地図リュックの横でのんびり休んでいる 1 枚。

---

## 6. オープニングとエピローグの4人集合絵

### 6.1 地下世界の小休止（オープニング・16:9）

[静止画（アニメーション非対応時）](session-console/assets/title-living/camp-4pc-v01.webp)　[投影用の動き](session-console/assets/title-living/title-living.js)

光苔の天井と幾重にも落ち込む谷を大きく見せる。左の焚き火を唯一の強い暖色光源とし、鍋の向こうでグロムが膝に開いた帳簿を読む。手前のオリバはルーペで紫魔石を鑑定。遥か見は仮面と荷を外して休み、偽足を一本だけ地図に伸ばす。ロランは大剣を岩に寝かせて崖先に座る。容姿は仮設定のため、全編で後ろ姿を守る。

- [人物なしの岩棚](session-console/assets/title-living/camp-empty.webp) に各人6枚の透過原画から場面に合う姿勢と部位を選んで重ねる。目立つ仕草は一人ずつ待機に戻るまで再生する。呼吸と気泡は仕草と独立した周期で重ね、音楽や竜の合図でリセットしない。焚き火、湯気、光苔、胞子、ワルツ、題字は独立して再生する。
- [オリバ](session-console/assets/title-living/cels-oliver.webp) は腰と足元を据えて約5秒で上体を小さく揺らす。ルーペで魔石を覗く間は揺れを抑え、ときどき瞬く。[グロム](session-console/assets/title-living/cels-priest.webp) は約7秒かけて肩を小さく上下させる。竜に気づくと低い眉の下で視線を先に動かし、顎を少し上げる。見上げても細い目と眉間の皺を保つ。片方の口角をわずかに緩め、顎を引いて帳簿に目を戻す。両手、帳簿、腰、靴は動かさない。
- [ロラン](session-console/assets/title-living/cels-rolan.webp) は岩に掌と腰をつけ、奥の脚を岩の裏に隠す。竜の出現に合わせて膝下を小さく振る。マフラーは結び目を固定し、普段から二本の布先に少しずつ遅れて風が伝わる。吹き抜ける風でふわりと持ち上がり、少し遅れて焚き火が揺れる。[遥か見](session-console/assets/title-living/cels-farseek.webp) は底面と偽足を岩に残し、約3秒で丸い背が膨らんで戻る。気泡の上昇と、ときおり立つ大きな波を別々に見せる。
- DM コンソールのキュー 0 で再生。「はじめから」で暗転して地上の遠景へ。単体の [試写画面](session-console/title-living.html) で風と竜を呼び出せる。終幕の背景は従来どおり。

### 6.2 エピローグ構図案（確認待ち）：「モグラの寝床・帰還の乾杯（16:9）」
- **舞台**：`E01-ST-002`（モグラの寝床）の木梁・石造暖炉・壁のチクタク掲示板が見える温かい長卓。
- **カメラ**：向かい席の目線高（プレイヤーが 5 人目として卓を囲む距離感）。右下隅に `Fin.` 用の暗部余白を確保。
- **4 人配置（左→右・身長差と色相を交互に配置）**：
  1. 左端（高）：**グロム・ペイファースト**（天秤の聖印を胸に、大きな木製ジョッキを高く掲げ、仲間へ礼儀正しく微笑む）
  2. 中央左（低）：**オリバ**（フードを少し緩め、小さなマグを掲げつつ卓上の戦利品に目を細める）
  3. 中央右（中）：**ロラン**（立ち上がらんばかりの勢いでジョッキを中央へ突き出し満面の笑み）
  4. 右端（極小・卓上または木箱の上）：**遥か見**（単眼を嬉しそうに輝かせ、両偽足で小さな杯を掲げて参加）
- **卓上（下中央・戦利品ゾーン）**：空雪花の小瓶・AREA 1 の手描き地図・青い魔石・革の金貨袋・湯気の立つシチューとパンを暖灯の輪の中に並べる。

**構図案**　[現行背景 E01-ST-002](stills/hd-pixel-a2/002.webp) に合わせ、左上に歯車付き掲示板、右上に石造暖炉、上辺に太い梁を残す。向かい席の目線から、グロムの高い乾杯、オリバの低いマグ、手前に迫るロランのジョッキ、右の木箱に乗った遥か見の小杯で弧を作る。顔と杯を重ねず、画面右下の幅 20% × 高さ 16% は卓の暗い木目だけにする。文字は後入れ。

卓上は今回の仮配置。実卓版では [記念画設計書 §4.4](stills/pc-portraits-and-commemorative-v01.md) に沿って入手・所持を確認し、残っている品を描く。
