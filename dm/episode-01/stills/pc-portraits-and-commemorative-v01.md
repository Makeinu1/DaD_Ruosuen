# 第一話 4PC FF9ガッシュ立ち絵 ＆ 終幕「今夜の戦利品入り記念画」構図・ChatGPT作画設計書 v0.2

> **DM専用・SPOILER WARNING**（Public GitHub リポジトリのためアクセス制御ではない。公式 Pages の `SECTIONS` / `llms.txt` / プレイヤー向け AI 導線には一切登録しない。[WORLD_POLICY.md](../../../WORLD_POLICY.md) §6 および `DECISIONS.md`（S6・2026-12-20 作者承認）に従い、創作上の PC 設定・呼称のみを扱い、実生活の個人情報・認証情報は一切記載しない）。
>
> **対象タスク**：Issue #283（L6-b・2026-12-20 作者承認／ユーザー指示により**本稿は構図設計・明暗計画・ChatGPT［GPT-Image］用プロンプト設計にとどめ、完成画は全 4 PC 確定後に ChatGPT で一括生成する**。本稿時点で画像は未生成であり、生成済みとは扱わない）。
> **準拠正本**：[VISUAL_BIBLE.md](VISUAL_BIBLE.md)（v1.2・FF9風単一ライン）、[epilogue-v01.md](../epilogue-v01.md)、[portrait-cast.md](../portrait-cast.md)、[DM_UX_PRINCIPLES.md](../session-console/DM_UX_PRINCIPLES.md)、[A10 上映版方針](../ending/current/v31-canonical-2026-12-11.md)、[OPENING_ART_BRIEF.md](../session-console/OPENING_ART_BRIEF.md)、[ruosuen-chatgpt-still-art](../../../.agents/skills/ruosuen-chatgpt-still-art/SKILL.md)、[illustration-composition](../../../.agents/skills/illustration-composition/SKILL.md)。

---

## 0. 現在地・スコープ・厳守境界

| 対象 | 現在の状態 | ChatGPT 生成タイミング | 将来の配置先（画像採用後・別PR） |
|---|---|---|---|
| **PC #1：オリバ・グレイロック** | **設定確定・構図／明暗／プロンプト設計完了** | 全 4 PC 確定後に ChatGPT で一括生成 | `dm/episode-01/session-console/assets/portraits/pc_oliver.webp` |
| **PC #2：ロラン** | **設定確定・構図／明暗／プロンプト設計完了** | 全 4 PC 確定後に ChatGPT で一括生成 | `dm/episode-01/session-console/assets/portraits/pc_rolan.webp` |
| **PC #3：未確定 PC 枠** | **キャラシート提出待ち**（対称記入枠・雛形完備） | PC #3 確定後に記入・生成 | `dm/episode-01/session-console/assets/portraits/pc_03.webp` |
| **PC #4：未確定 PC 枠** | **キャラシート提出待ち**（対称記入枠・雛形完備） | PC #4 確定後に記入・生成 | `dm/episode-01/session-console/assets/portraits/pc_04.webp` |
| **終幕記念画（`E01-ST-COMMEMORATIVE`）** | **3構図比較・5段階明暗・可変戦利品表・プロンプト設計完了** | 4 PC 立ち絵確定後（実卓結果の戦利品を反映） | ローカル卓上 `local-assets/commemorative/E01-ST-COMMEMORATIVE.webp` または承認後 `dm/episode-01/stills/commemorative/` |

### 絶対に越えない境界（Non-Goals）
1. **A10 上映映像（『空に降る雪』）は一切改変しない**：`v31-canonical-2026-12-11.md` の方針どおり、エンディング映像内に固定 PC 容姿や立ち絵を焼き込まない。PC たちの姿は「卓上の会話立ち絵」と「終幕後の記念画」に限定する。
2. **公開 Pages に一切出さない**：`docs/`、`players/`、`adventures/`、`llms.txt`、`assets/site.js`、`index.html` には登録・リンクしない。
3. **本ブランチに画像バイナリや未完成 UI を入れない**：`DM_UX_PRINCIPLES.md` §4.2（使わない UI・動かないボタンを置かない）および `illustration-composition`（合意前に完成画を急がない）に従い、コンソール配線・透過 WebP 追加は全 4 PC の ChatGPT 作画完了後の後続 PR で行う。
4. **未決設定・実在個人情報を持ち込まない**：PC #3・#4 の種族・職能・関係性を勝手に占有せず、ロランの兄弟子ガルドの生死・決着やラウルの三通の封筒の裏事情、プレイヤー実名などは一切描かない。

---

## 1. 桜井流の設計意図（なぜ作るか・何を守るか）

- **`#095 ほめてやれ!`**（報酬を超える祝福）：終幕を 30 秒の事務精算（GP 計算）だけで閉じず、「今日この 4 人が実際に持ち帰った戦利品」が宿の暖卓に並んだ 1 枚の記念画で初冒険の達成感を視覚的に称える。
- **`#129 タッチを合わせる` ／ `#136 アニメと実写が戦うような`**：既存の立ち絵（`bell_normal.webp`、`tucker_normal.webp`、`raul_normal.webp`、`map_scholar.webp`、`mob_explorer.webp`）と**5 軸すべて（彩度・描き込み量・頭身・茶系インク線幅・暖灯と冷影の比率）を完全に揃える**ことで、プロジェクター上で PC と NPC が並んでも世界観が分裂しないようにする。
- **`#241 キャラを立てるデザイン`**（シルエット優先）：全員を黒 1 色で塗り潰して 25% に縮小しても 1 秒で誰か判別できる固有シルエットを先に設計してから細部を乗せる（オリバ＝二重ルーペ“四つ目”＋丸みあるロックノーム体格＋革エプロン、ロラン＝広い肩幅＋川船旅マント＋背後の無骨な大剣柄）。
- **`#026 ゲーム性以外の面白さ`**：戦闘や探索の駆け引きだけでなく、「世界に自分たちの冒険者が確かに実在した」という物語・キャラクター愛着の喜びを、本番中の DM マルチタスクを一切増やさずに届ける。
- **`#212 色が薄れた世界`**：25% 縮小＋グレースケールで主役と明暗境界が読めるか（色だけに頼らない明度設計）を検品ゲートに組み込む。

---

## 2. タッチ・頭身・フレーミング統一規約（既存 NPC 立ち絵実測基準）

### 2.1 既存 NPC 立ち絵の実測ベンチマーク

ChatGPT で 4 PC 全員分を生成する際、以下の既存採用アセットを「絵柄・余白・尺度」の基準標本として固定する：

| 基準アセット（リポジトリ内パス） | 寸法・形式 | 実測バウンディングボックス（余白） | 投影高さ / 彩度 | 本企画で借りる性質（コピー可） | コピー禁止事項 |
|---|---|---|---|---|---|
| `dm/episode-01/session-console/assets/portraits/bell_normal.webp` | `800×1024` sRGBA WebP | `657×1012+63+12`（上 12px / 下 0px） | `69%` / `100%` | **最優先スタイル標本**：マットな不透明ガッシュの筆致、紙目、控えめな暖茶インク線、革と布の経年質感、黒潰れしない影 | 兎人造形・配達鞄・懐中時計 |
| `dm/episode-01/session-console/assets/portraits/tucker_normal.webp` | `800×1024` sRGBA WebP | `613×1016+98+8`（上 8px / 下 0px） | `79%` / `100%` | **最優先スタイル標本**：落ち着いた彩度、暖灯ハイライトと冷スレート影の比率、衣装の布皺と細部密度 | 狐人造形・葡萄酒色ロングコート |
| `dm/episode-01/session-console/assets/portraits/map_scholar.webp` | `800×1024` sRGBA WebP | `762×997+19+27`（上 27px / 下 0px） | `58%` / `86%` | **ノーム頭身・腰下トリミング参照**：小柄種族の頭部ボリュームと手元の大きさ感 | ニルス本人の顔・口髭・水色ローブ・巻図・ディバイダ（オリバと完全差別化） |
| `dm/episode-01/session-console/assets/portraits/mob_explorer.webp` | `800×1024` sRGBA WebP | `757×1016+19+8`（上 8px / 下 0px） | `58%` / `86%` | **人間旅装フレーミング参照**：腰〜太もも上部の切り位置、厚手ウールと革帯の描き込み量 | フードで目元を隠すモブ演出（PC は必ず表情と瞳を明瞭に描く） |

### 2.2 全 4 PC 共通の 5 軸タッチロック（`VISUAL_BIBLE.md` §1.2 + 桜井 `#136`）

1. **画材・表面質感**：厚手水彩紙に描いた**マットな不透明ガッシュ＋水彩の重ね塗り**。焦げ茶〜セピアの控えめな手描きインク線を主役の輪郭だけに置く。艶のある CGI・プラスチック的な AI スムージング・油彩厚塗り・セルアニメ塗り・HDR ブルーム・光粒子を完全排除する。
2. **彩度と光源温度**：彩度は抑えめの中低彩度（土・革・藍鼠・錆茶・生成り）に揃え、左斜め上からの**柔らかな琥珀色の室内暖灯**を主光、右斜め後ろに**青灰（スレート系）の環境影**を置く。影を純黒 `#000000` に潰さず、中間調の筆致を残す。
3. **頭身と瞳の表現**：リアル 8 頭身や劇画調を避け、絵本的な親しみと構造整合を両立した**5〜6 頭身寄り（ノームは 3.5〜4.2 頭身相当のどっしりした体格）**に統一する。モブと異なり、PC は前髪や眼鏡反射で目を隠さず、**人格が伝わる温かい瞳と口元**を描く。
4. **フレーミングと背景抜き規格（後日コンソール導入時）**：
   - 生成時は **1 キャラ 1 枚（分割シート禁止）**、縦長 `3:4` または `4:5`、**100% 無地の純白 `#FFFFFF` 背景（床影・ビネット・額縁・背景小物・文字ゼロ）**。
   - 切り抜き位置は**腰下〜太もも上部で画面下端にぴったり接地**させ、上端に 12〜24px、左右にゆとりを残す。
   - 後日コンソールへ取り込む際は、**色汚染除去（un-premultiply / 白フチ除去）＋腕と胴の間隙や脚間隙の孤立白抜け除去**を経て、`800×1024` 透過 RGBA WebP（`cwebp -q 85 -alpha_q 100 -m 6`、`AGENTS.md` メディア規則準拠、原本 PNG はリポジトリ外に無改変保全して SHA-256・削減率を台帳記録）へ変換する。
   - 導入後のプロジェクター表示高さ目安：`pc_oliver` = `63%`（小柄なロックノーム）、`pc_rolan` = `75%`（大剣の柄込みで頭高がラウル `70%`・タッカー `79%` と調和）、PC #3/#4 は種族体格に準じて設定。いずれも彩度 `--color: 1`（モブ `0.86` より明瞭に前に出す）、`episode01-data.json` には `extended: true` で登録し本番初期ロード負荷と主役 NPC 欄への割り込みをゼロに保つ。

### 2.3 全 4 PC＋既存 NPC のシルエット・色相 非重複マトリクス

| キャラ | 種族・体格 | 主シルエットの核（黒塗り 1 秒判別） | 主色相（HEX 目安） | 視線・向き |
|---|---|---|---|---|
| ベル（既存） | 兎人・小柄 | 垂れ長い兎耳＋肩掛け郵便鞄＋懐中時計 | 青緑＋山吹＋茶 | 正面やや右 |
| タッカー（既存） | 狐人・長身細身 | 尖った狐耳＋長コート＋豊かな尾 | 葡萄酒＋焦茶 | 左〜やや右 |
| ラウル（既存） | 人間・58歳 | 白髪＋丸眼鏡＋胸に抱えた厚い古書 | 焦茶エプロン＋臙脂巻物 | 右斜め上 |
| ニルス（既存） | ノーム・初老 | 広がった白髪＋大口髭＋巻図 3 本＋ディバイダ | 淡青灰＋苔緑 | やや右 |
| **PC #1：オリバ** | **ロックノーム・約130歳・がっしり小柄** | **額上の二重ルーペ“四つ目”＋丸みある肩＋革エプロン＋両手で抱える原石** | **藍鼠 `#3E464D`＋栗革 `#655344`＋生成り布巻き `#C8BCA6`** | **正面〜わずかに右** |
| **PC #2：ロラン** | **人間・20代前半・肩幅広め** | **右肩越し（画面向かって左）に斜めへ突き出す無骨な大剣の柄＋厚手巻マフラー＋細身の鞘先** | **川スレート `#4F616A`＋錆茶マフラー `#8B4D3B`＋生成り `#CFC4AE`** | **正面〜わずかに左** |
| **PC #3（提出待ち）** | *未確定* | *オリバ（額上機器）／ロラン（背負い長柄）と重複しない頭頂・携行シルエットを選ぶ* | *推奨空き色相：深緑・琥珀・藍紫・黄土系など* | *PC #1/#2 と交互配置可* |
| **PC #4（提出待ち）** | *未確定* | *PC #1〜#3 と重複しない輪郭（杖・帽子・角・尾・外套形状などで差別化）* | *4 人並んだ時に色面が分離する配色* | *PC #1/#2 と交互配置可* |

---

## 3. 個別立ち絵：構図・明暗計画・ChatGPT（GPT-Image）プロンプト

> **ChatGPT 投入ルール（全 4 PC 共通）**：
> - 新しいチャットで **1 人につき 1 枚ずつ** 生成する（同一画像へのインプレース修正は **最大 2 回まで**。崩れたら新規チャットで 1 変数だけ変えて再生成する）。
> - AI ブースター禁止語（`masterpiece`, `4K`, `8K`, `ultra-detailed`, `highly detailed`, `epic`, `cinematic`, `magical`, `stunning`, `sharp focus`, `flawless`）は使用しない。
> - `[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]` は全 4 PC で一字一句変えずに固定する。

---

### 3.1 PC #1：オリバ・グレイロック（`pc_oliver`） `[設定確定]`

#### 感情と物語の一文（`illustration-composition` §1）
> **「百三十年の歳月を石と向き合ってきた職人が、名もなき原石の微かな響きに静かに耳を澄ませる、穏やかな凄みと親しみ。」**

#### 構図・姿勢・シルエット設計
- **視点・距離**：目線高（ノーム自身の目線に水平、見下ろさないことで威厳と対等な存在感を保つ）、35–50mm 相当の自然な歪みのない距離、腰下（道具袋のすぐ下）まで収める 3/4 立ち絵。
- **姿勢と視線誘導**：体幹をどっしり安定させた穏やかな半身（わずかに右向き）。両肘を軽く脇に寄せ、胸前で小さな無加工の青灰原石を両掌でそっと包む。**目線（二重ルーペと温かな瞳）→ 胸元の革エプロン金具 → 原石を扱う節くれだった手元**の三角形で視線が循環する。
- **5 段階明暗計画（Value 1 最暗〜Value 5 最明）**：
  - `Value 5（最明・画面 5% 以下）`：真鍮製二重ルーペの縁とレンズの鈍い反射、白髪の前髪縁。
  - `Value 4（明部）`：額・頬・鼻筋の暖灯側、生成りの襟元と手首の布巻き（モンクの鍛錬感）。
  - `Value 3（中間調・主面積）`：使い込んだ栗茶色の革エプロン正面、節くれだった手、白髪混じりの短髭。
  - `Value 2（暗部）`：藍鼠〜炭灰色の作務衣、革エプロンの脇影、腰の小型革袋。
  - `Value 1（最暗・黒潰れなし）`：エプロンの折り目奥、襟合わせの陰、濃い焦げ茶のインク輪郭線。
- **正本アンカー（`origin/docs/e01-world-pc-acceptance-274` / `origin/feat/e01-pc-callouts-envelopes-275` / `OPENING_ART_BRIEF.md` 整合）**：
  - 約 130 歳のロックノーム男性・モンク＆個人店の魔石鑑定士／職人。
  - 象徴意匠：**丸眼鏡の上にヒンジ固定された真鍮＆革の二重ルーペ“四つ目”**。
  - 衣装：藍鼠の作務衣風上衣＋前腕の生成り布巻き＋栗茶色の厚手革エプロン（真鍮バックル＋小型道具袋）。
  - 小道具：**一切発光しない**くすんだ青灰色の小さな原石魔石（内なるマナで微かな残響を聴く職人の所作）。
  - ニルス（`map_scholar.webp`）との差別化：巻図・ディバイダ・大きな口髭・水色ローブは一切使わず、整えた短い白髭・短髪・頑丈な肩・二重ルーペ・革エプロンで完全に別人として立てる。

#### 添付参照順序（ChatGPT）
1. **Image 1（Style Anchor）**：`dm/episode-01/session-console/assets/portraits/bell_normal.webp`（マットガッシュ筆致・茶系インク線・暖色光のみコピー）
2. **Image 2（Style Anchor）**：`dm/episode-01/session-console/assets/portraits/tucker_normal.webp`（落ち着いた彩度・革と布の質感のみコピー）
3. **Image 3（Gnome Crop Ref）**：`dm/episode-01/session-console/assets/portraits/map_scholar.webp`（小柄種族の腰下トリミングとキャンバス収まりのみ参照。顔・髭・服・小道具は一切コピーしない）

#### コピペ用 ChatGPT（GPT-Image）プロンプト（`pc_oliver`）
```text
[1. CHARACTER PORTRAIT GOAL]
Vertical 3:4 standing tabletop RPG character portrait for Free Labyrinth City Ruosuen.
Character: Oliver Greylock (オリバ・グレイロック) — a seasoned ~130-year-old male rock gnome monk and independent mana-stone lapidary artisan.
Emotional read: Quiet seasoned craftsmanship, perceptive warmth, and grounded calm.

[2. VISUAL ANCHORS, SILHOUETTE & VALUE HIERARCHY]
Build & Face: Compact, sturdy rock gnome build (dignified and strong-handed, never frail) with gently pointed gnome ears, warm weathered skin, an expressive nose, practical cropped silvery-grey hair, and a neatly trimmed short salt-and-pepper beard. Calm observant eyes with a gentle knowing half-smile.
Signature Silhouette ("Four-Eyes" Double Loupe): Wearing sturdy round brass spectacles fitted with a distinctive hinged brass-and-leather double jeweler's loupe visor flipped neatly over the brow above the lenses, creating an unmistakable four-lens silhouette.
Outfit & Palette: Dark slate-indigo artisan samue wrap tunic (#3E464D) with rolled practical sleeves and plain off-white cloth forearm wraps (#C8BCA6), layered under a weathered chestnut-brown heavy leather craftsman apron (#655344, #92775D) with brass shoulder buckles and a small leather tool pouch buckled at the waist.
Pose & Prop: Three-quarter waist-up to upper-thigh standing posture facing slightly right of center; holding a small, dull, unpolished raw bluish-grey stone pebble calmly between both weathered hands at chest height as if listening to its grain. Hands must have anatomically accurate five fingers each.
Value Plan: Reserve brightest highlights strictly for the brass double-loupe rim and warm forehead catchlight; keep midtones rich on skin, beard, and leather apron; anchor the lower silhouette with darker slate tunic and warm-brown shadow planes with readable texture and no crushed blacks.

[3. FRAMING, LIGHTING & BACKGROUND]
Camera & Framing: Neutral eye-level standing portrait centered cleanly inside a 3:4 vertical frame, bottom edge of the apron and tunic cleanly anchored to the lower border with modest breathing margins at top, left, and right—matching Image 3's crop balance without copying Image 3's character.
Lighting: Soft warm amber practical key light from upper-left with gentle cool slate shadows on the right edges and readable midtones.
Background: 100% pure solid flat white (#FFFFFF) seamless studio backdrop, completely clean and unshaded around the entire silhouette.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy character illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D portraits and stylized 3D/CG elements blend seamlessly. Matte opaque gouache on heavy textured paper, warm weathered wool, leather, brass, and linen; soft warm-brown ink contours limited to focal edges; muted earth and slate tones with warm amber key lighting and readable midtones, no crushed blacks.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, zero plastic AI sheen, zero photorealism, zero oil impasto, zero cel-shading, zero HDR bloom, zero glowing aura or floating magic sparkles around the stone.
ABSENT: Zero scrolls, zero drafting dividers, zero light-blue scholar robes (must look completely distinct from Image 3), zero background scenery, zero cast shadow on the white backdrop, zero floor plane, zero vignette, zero floating elements outside the figure, zero readable text/logos/frames, zero snow on clothes, zero modern cybernetic goggles, zero unapproved crests or religious symbols.
CONTINUITY: Copy ONLY the matte gouache paint texture, restrained brown ink line weight, and muted warm color harmony of Image 1 (bell_normal) and Image 2 (tucker_normal).
```

---

### 3.2 PC #2：ロラン（`pc_rolan`） `[設定確定]`

#### 感情と物語の一文（`illustration-composition` §1）
> **「川船の町で鍛えたまっすぐな肩と無骨な大剣を背負い、まだ見ぬ迷宮と兄弟子の行方へ素朴に一歩を踏み出す若者の誠実さ。」**

#### 構図・姿勢・シルエット設計
- **視点・距離**：目線高（等身大の正面やや斜め）、35–50mm 相当の自然な距離、太もも上部まで収める 3/4 立ち絵。
- **姿勢と視線誘導**：肩幅の広さを素直に見せる自然体な立ち姿（わずかに左向き）。胸を斜めに横切る大剣の革帯と右肩越し（画面向かって左）にのぞく無骨な鉄柄がダイナミックな斜線を作り、**まっすぐな目元と素朴な微笑 → 錆茶のマフラーと革帯の斜線 → 背後の大剣の柄と頼もしい手元**へと視線が抜ける。
- **5 段階明暗計画（Value 1 最暗〜Value 5 最明）**：
  - `Value 5（最明・画面 5% 以下）`：大剣の鍛鉄柄頭・鍔縁の鈍い金属反射、粗織り生成りシャツの肩ハイライト。
  - `Value 4（明部）`：日焼けした健康的な頬と首筋、生成りシャツの胸元・袖の明部。
  - `Value 3（中間調・主面積）`：錆茶の厚手マフラー、川スレート色のウールベスト、革の前腕当てと腰袋。
  - `Value 2（暗部）`：濃い栗茶の短髪、濃い茶ズボン、背中の革鞘、ベスト脇の影。
  - `Value 1（最暗・黒潰れなし）`：マフラーの重なり奥、ベルト下の影、控えめな焦げ茶インク輪郭線。
- **正本アンカー（`origin/docs/e01-world-pc-acceptance-274` / `origin/feat/e01-pc-callouts-envelopes-275` 整合）**：
  - 20 代前半の人間男性・バーバリアン・**ヴェルダの渡し（Verda's Ferry：大河の川船中継集落・剣術道場）**出身。
  - 外見：川仕事と道場稽古で鍛えたたくましい体格だが、上半身裸や過剰な蛮族マンガ記号にせず、冬晴れのルオスエンに馴染む実用的な旅支度（粗織り生成りシャツ＋川スレート色の厚手ウールベスト＋錆茶の厚手旅マフラー＋革の前腕巻き＋頑丈な革ベルト＆腰袋）。
  - 象徴小道具：**背中に斜めに背負った、革巻き柄と無骨な鍛鉄クロスガードの実用的な大剣の柄**（兄弟子ガルドの太刀筋を受け継ぐ道具としての重み。リヴの華美な装飾鎧・青宝玉付き大剣と明確に差別化し、一切発光させない）。
  - 透過抜き時の注意点：両腕と胴の間隙および太もも間隙に孤立した白背景ができやすいため、後日 RGBA 変換時は外周だけでなく**腕・脚の内側ポケットも確実に透過抜き**する。

#### 添付参照順序（ChatGPT）
1. **Image 1（Style Anchor）**：`dm/episode-01/session-console/assets/portraits/bell_normal.webp`（マットガッシュ筆致・茶系インク線・暖色光のみコピー）
2. **Image 2（Style Anchor）**：`dm/episode-01/session-console/assets/portraits/tucker_normal.webp`（落ち着いた彩度・布と革の質感のみコピー）
3. **Image 3（Human Framing Ref）**：`dm/episode-01/session-console/assets/portraits/mob_explorer.webp`（人間立ち絵の腰〜太もも上部トリミングとウール／革の情報量のみ参照。性別・フード・顔隠しは一切コピーしない）
4. **Image 4（Optional PC Touch Lock — オリバ生成後）**：確定した `pc_oliver`（並んだ時の顔描き込み量と線幅を揃えるため）

#### コピペ用 ChatGPT（GPT-Image）プロンプト（`pc_rolan`）
```text
[1. CHARACTER PORTRAIT GOAL]
Vertical 3:4 standing tabletop RPG character portrait for Free Labyrinth City Ruosuen.
Character: Rolan (ロラン) — a young human male barbarian in his early 20s raised in the river-ferry dojo town of Verda's Ferry (ヴェルダの渡し).
Emotional read: Honest grit, down-to-earth warmth, and quiet readiness for his first labyrinth journey.

[2. VISUAL ANCHORS, SILHOUETTE & VALUE HIERARCHY]
Build & Face: Broad-shouldered, sturdy athletic build from river dock labor and dojo sword training (grounded and natural, never cartoonishly hyper-muscular). Warm sun-tanned complexion, sincere earnest brown eyes, an approachable determined half-smile, and tousled short dark chestnut-brown hair.
Signature Silhouette (Practical Greatsword & Travel Wrap): The plain, heavy leather-wrapped hilt and forged-iron crossguard of a practical, well-used greatsword strapped diagonally across his back, rising clearly behind his right shoulder (viewer's left), with the plain leather scabbard tip visible near his opposite hip.
Outfit & Palette: Practical layered winter river-travel clothing in muted earth, river-slate, and warm rust tones (#4F616A, #8B4D3B, #807C61, #CFC4AE): coarse woven oatmeal linen under-tunic, weathered slate-blue heavy wool sleeveless vest with brass buttons, rustic woven rust-earth winter scarf draped naturally around the neck and shoulder, sturdy wrapped dark-leather forearm bracers, a wide leather belt with a weathered travel pouch, and dark earth-brown trousers.
Pose: Three-quarter standing portrait from head to upper thighs, turned slightly left of center with relaxed strong arms at his sides and open posture. Both hands must show anatomically accurate five fingers.
Value Plan: Reserve brightest highlights for the dull iron sword pommel/crossguard edges and warm oatmeal sleeve light; keep midtones balanced across face, rust scarf, and slate vest; ground the lower body in darker earth trousers and warm-brown shadow planes with readable brushwork and zero crushed blacks.

[3. FRAMING, LIGHTING & BACKGROUND]
Camera & Framing: Neutral human eye-level standing portrait centered cleanly inside a 3:4 vertical frame, bottom edge of trousers cleanly anchored to the lower border, leaving clean headroom above both his hair and the greatsword pommel—matching Image 3's crop scale while showing his full uncovered face clearly.
Lighting: Soft warm amber practical key light from upper-left with gentle cool slate shadows along the right side and readable midtones.
Background: 100% pure solid flat white (#FFFFFF) seamless studio backdrop, completely clean and unshaded around the entire silhouette.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy character illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D portraits and stylized 3D/CG elements blend seamlessly. Matte opaque gouache on heavy textured paper, warm weathered wool, leather, brass, and linen; soft warm-brown ink contours limited to focal edges; muted earth and slate tones with warm amber key lighting and readable midtones, no crushed blacks.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, zero plastic AI sheen, zero photorealism, zero oil impasto, zero cel-shading, zero HDR bloom, zero glowing runes or radiant sword effects.
ABSENT: Zero bare chest or stereotypical horned/fur-loincloth savage tropes, zero ornate knight plate armor or jeweled sword filigree, zero hood hiding the eyes, zero snow on clothes, zero background scenery, zero cast shadow on the white backdrop, zero floor plane, zero vignette, zero floating elements, zero readable text/logos/frames, zero unapproved crests or religious symbols.
CONTINUITY: Copy ONLY the matte gouache brushwork, restrained brown ink contours, and muted warm color harmony of Image 1 (bell_normal) and Image 2 (tucker_normal), matching the exact portrait density of Oliver Greylock.
```

---

### 3.3 PC #3・PC #4 提出待ち 対称設計スロット（キャラシート受領後に 5 分で確定） `[提出待ち]`

> PC #3・PC #4 のキャラクターシート受領後、下の対称チェック表を埋めてから共通 5 スロット雛形へ差し込み、オリバ・ロランと同じ ChatGPT ラインで生成する。**実生活の個人情報（プレイヤー実名・連絡先等）は一切記入しない。**

#### PC #3 構図設計ワークシート（未確定）
| 項目 | 記入内容（提出後に確定） | 設計チェック基準 |
|---|---|---|
| **キャラ名・種族・性別・年齢感** | `（提出待ち ※既存仮枠のプラズモイド地図屋を採用する場合は添付ラフと整合）` | 頭身・体格をオリバ（ノーム）／ロラン（人間）と相対比較で決める |
| **感情と物語の一文** | `（例：「○○な人物が、△△する一瞬の表情」）` | 1 枚 1 主題。ポーズと表情の軸にする |
| **固有シルエットの核（1点）** | `（オリバの額上ルーペ／ロランの背負い大剣柄と被らない輪郭）` | 黒塗り 25% 縮小で 1 秒判別できるか（桜井 `#241`） |
| **主色相（2〜3色 HEX）** | `（推奨空き域：深緑・黄土・藍紫・暖灰など）` | オリバ（藍鼠×栗茶）・ロラン（川スレート×錆茶）と並べて分離するか |
| **5 段階明暗の主焦点** | `Value 5＝（顔周りの象徴小道具）／ Value 1-2＝（下衣・外套影）` | 顔と手元に明暗境界を集める |
| **非発光・無雪・個人情報ゼロ** | `[ ] 確認済` | `VISUAL_BIBLE.md` §1.6 / `WORLD_POLICY.md` §6 |

#### PC #4 構図設計ワークシート（未確定）
| 項目 | 記入内容（提出後に確定） | 設計チェック基準 |
|---|---|---|
| **キャラ名・種族・性別・年齢感** | `（提出待ち）` | 4 人並んだ時の体格差・年齢差のバランス確認 |
| **感情と物語の一文** | `（例：「○○な人物が、△△する一瞬の表情」）` | 1 枚 1 主題 |
| **固有シルエットの核（1点）** | `（PC #1〜#3 と重複しない輪郭）` | 黒塗り 25% 縮小で 1 秒判別できるか（桜井 `#241`） |
| **主色相（2〜3色 HEX）** | `（PC #1〜#3 と主色相をずらした 2〜3 色）` | 記念画で 4 人が重なっても色面が混ざらないか |
| **5 段階明暗の主焦点** | `Value 5＝（顔周りの象徴小道具）／ Value 1-2＝（下衣・外套影）` | 顔と手元に明暗境界を集める |
| **非発光・無雪・個人情報ゼロ** | `[ ] 確認済` | `VISUAL_BIBLE.md` §1.6 / `WORLD_POLICY.md` §6 |

#### PC #3 / PC #4 共通 コピペ用 ChatGPT（GPT-Image）プロンプト雛形

添付参照順序：
- **Image 1（Style Anchor）**：`dm/episode-01/session-console/assets/portraits/bell_normal.webp`
- **Image 2（Style Anchor）**：`dm/episode-01/session-console/assets/portraits/tucker_normal.webp`
- **Image 3（PC Touch Lock）**：確定した `pc_oliver` または `pc_rolan`（4 PC 間の線幅・彩度・腰下トリミングを完全一致させる）
- **Image 4（任意・プレイヤーラフがある場合のみ）**：プレイヤー提供ラフ（造形・配色のみ忠実参照し、画風は必ず Image 1–3 のマットガッシュへ翻訳する）

```text
[1. CHARACTER PORTRAIT GOAL]
Vertical 3:4 standing tabletop RPG character portrait for Free Labyrinth City Ruosuen.
Character: <PC NAME> — <SPECIES, GENDER, AGE FEEL, CLASS / OCCUPATION>.
Emotional read: <ONE CLEAR PERSONALITY TRAIT & MOMENT>.

[2. VISUAL ANCHORS, SILHOUETTE & VALUE HIERARCHY]
Build & Face: <Relative stature, distinct facial features, hair/ears/horns/tail/eye anatomy, approachable expressive gaze>.
Signature Silhouette Prop: <ONE unmistakable non-glowing practical item, headgear, or gear shape distinct from Oliver's double loupe and Rolan's back-slung greatsword>.
Outfit & Palette: <Layered weathered winter fantasy clothing fitting Ruosuen's low-tech craft world; 2-3 muted earth/slate/accent HEX anchors distinct from #3E464D and #8B4D3B>.
Pose: Three-quarter waist-up to upper-thigh standing posture with grounded weight and anatomically accurate hands.
Value Plan: Concentrate highest contrast and brightest highlight (Value 5, <=5% area) around the face and signature item; keep midtones rich across clothing; anchor lower edges in darker warm-brown/slate tones with zero crushed blacks.

[3. FRAMING, LIGHTING & BACKGROUND]
Camera & Framing: Neutral eye-level standing portrait centered cleanly inside a 3:4 vertical frame, bottom edge cleanly anchored to the lower border with modest headroom matching Image 3's crop balance.
Lighting: Soft warm amber practical key light from upper-left with gentle cool slate shadows and readable midtones.
Background: 100% pure solid flat white (#FFFFFF) seamless studio backdrop, completely clean and unshaded around the entire silhouette.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy character illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D portraits and stylized 3D/CG elements blend seamlessly. Matte opaque gouache on heavy textured paper, warm weathered wool, leather, brass, and linen; soft warm-brown ink contours limited to focal edges; muted earth and slate tones with warm amber key lighting and readable midtones, no crushed blacks.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, zero plastic AI sheen, zero photorealism, zero oil impasto, zero cel-shading, zero HDR bloom, zero glowing aura or floating magic particles.
ABSENT: Zero background scenery, zero cast shadow on the white backdrop, zero floor plane, zero vignette, zero floating elements, zero readable text/logos/frames, zero snow on clothes, zero unapproved crests or religious symbols, zero real-world names.
CONTINUITY: Match the exact matte gouache brushwork, restrained brown ink line weight, and muted warmth of Image 1 (bell_normal), Image 2 (tucker_normal), and Image 3 without copying their species, clothes, or props.
```

---

## 4. 終幕「今夜の戦利品入り 4PC 記念画」（`E01-ST-COMMEMORATIVE`）構図ブループリント

### 4.1 感情と物語の一文（`illustration-composition` §1）
> **「初めて一緒に地下迷宮へ潜った 4 人が、年の瀬の『モグラの寝床』の暖灯の下へ無事に帰り着き、今夜手にした確かな証（戦利品）を卓上に並べて笑い合う、帰還の幸福。」**

- **配置文脈**：第一話終幕（[epilogue-v01.md](../epilogue-v01.md) §通常進行 6「カードの余韻のあとにモグラの寝床での食卓を一言だけ添えてもよい」）の余韻と `waltz` BGM、`Fin.` 表示に重ねる 16:9 フルブリードの一枚絵（**絵の中に `Fin.` や文字・額縁は描かない**）。
- **舞台正本**：`LOC-02`『モグラの寝床』（太い木梁・石造アーチ・使い込まれた厚板の長卓 `PR-05`・石造暖炉・角型真鍮ランタン `PR-02`）。

---

### 4.2 独立した 3 構図案の比較（`illustration-composition` §2 — 衣装替えではなく視点・距離・光構造を分離）

| 案 | 視点・画角・距離 | 大きな形と配置（前／中／遠景） | 最明部・視線誘導 | 強み | 欠点・リスク |
|---|---|---|---|---|---|
| **案 A（推奨・本命）**：<br>「向かい席の目線・暖卓の円環」 | **座り目線高（1.25m）・35–40mm・中距離**。長卓の反対側からわずかに斜めに 4 人を囲む | **前景**：手前縁の厚板木卓＋真鍮ランタン＋煮込み＋**今夜の戦利品**を中央手前に集約。<br>**中景**：左からオリバ・PC #3・PC #4・ロランの 4 人が弧を描いて座り、体格差（小柄なノームと広い肩の人間）が自然に並ぶ。<br>**遠景（35%余白）**：暗く落ち着いた木梁・石アーチ・遠い暖炉の霞と 2–3 人の無名客シルエット | **最明部**：卓中央の真鍮ランタン（画面 3–4%）が 4 人の顔と戦利品を下から暖かく照らす。<br>**視線**：ランタン → 卓上の戦利品（花・地図・魔石）→ 4 人の笑顔の円環 → 暗い右下の静かな余白（`Fin.` 配置域） | **4 人の表情と戦利品が 1 枚で同時に主役になる**。3D 空間として椅子・接地・体格比が破綻しにくく、プロジェクター遠見でも誰が誰か即読できる | 4 人が横並びになりすぎると記念写真っぽく硬くなりやすい → 前後・傾きのリズム（身を乗り出す／杯を挙げる）で崩す |
| **案 B（対案）**：<br>「暖炉越しの斜め引き・宿の情景寄り」 | **立ち目線高（1.6m）・50mm・やや引き**。店の通路側から斜め 45 度で長卓全体と店の奥行きを捉える | **前景**：右端に木柱とぼかしたジョッキの縁。<br>**中景**：斜め奥へ並ぶ長卓に 4 人が両側へ分かれて座り、遠景の壁にチクタク掲示板と小さなベル／タッカーの気配。<br>**遠景（40%余白）**：高い木梁と石造暖炉 | **最明部**：左奥の暖炉と卓上ランタンの二点光。<br>**視線**：前景柱の枠抜け → 斜めの卓上戦利品 → 4 人の掛け合い → 遠景暖炉 | 「ルオスエンの街の一部として暮らす 4 人」の生活感と奥行きが最も豊か | 卓を挟んで座るため手前側の 2 人が背中／横顔になり、**4 人全員の顔と戦利品を均等に見せにくい**（ご褒美の公平性で案 A に劣る） |
| **案 C（対案）**：<br>「卓上戦利品クローズアップ・斜め俯瞰」 | **高い斜め俯瞰（約 35 度）・35mm・近距離**。長卓の中央を見下ろす | **前景〜中景**：卓上の地図・空雪花カード・魔石・4 人の手と木ジョッキが画面の 65% を占有。<br>**奥縁**：4 人の上半身と笑顔を画面上辺に収める | **最明部**：地図の生成り紙面とランタンの円光。<br>**視線**：卓上の戦利品群 → 周囲を取り囲む 4 人の手 → 上辺の笑顔 | 実卓の戦利品（地図・花・石）のディテール描写力が最大。PC 容姿の破綻リスクが低い | 俯瞰はミニチュア感が出やすく（桜井 `#172`）、4 人の顔が小さく周辺に追いやられるため「4 人の冒険の記念画」としての愛着インパクトが弱い |

- **採択推奨**：**案 A（「向かい席の目線・暖卓の円環」）**を第一候補とする。4 人全員の顔と体格差が対等に映り、かつ手前中央の卓上に今夜の戦利品が集まるため、桜井 `#095 ほめてやれ!` の祝福力と `VISUAL_BIBLE.md` §1.2 の等身大空間整合を最も高く両立する。

---

### 4.3 案 A の 5 段階明暗計画・空間構造・カラースクリプト

```text
+-------------------------------------------------------------------+
| [Value 1-2: 35%以上の休ませる区画 — 暗い木梁・石壁・遠い暖炉霞]    |
|    (遠景：顔を描かない冬服の客2-3名、右奥に文字なしの掲示板気配)   |
|                                                                   |
|   [オリバ]       [PC #3]          [PC #4]          [ロラン]       |
|  (左・椅子)     (中左・前傾)     (中右・笑い)     (右・大剣脇立)  |
|   Value 3-4      Value 3-4        Value 3-4        Value 3-4      |
|  ================== 厚板の木卓 (前景・Value 2-3) ================ |
|    煮込み鉢   [★ランタン Value 5]  [戦利品：花/地図/魔石]  木杯   |
|                                            (右下：Fin.用静穏暗部) |
+-------------------------------------------------------------------+
```

- **カラースクリプト（`VISUAL_BIBLE.md` §1.5 室内・宿 厳守）**：
  - 暗部 `#544033`（遠景影に冷スレート `#2D3440` を少量混ぜて奥行きを分離、純黒禁止）
  - 中間 1 `#8C6846`（木卓・革・木梁）
  - 中間 2 `#B68A52`（衣服の暖灯側・紙・パン）
  - 暖色主光 `#E7B777`（卓上角型ランタンの灯り・画面占有 5% 以下）
- **明暗境界の集中（`illustration-composition` §3）**：
  - 最も強いコントラストとシャープな茶インク線を**「卓上の戦利品＋ 4 人の顔・手元」**に集中させる。
  - 背景の木梁・石壁・奥の客は輪郭線を省き、柔らかい色面に統合する（均一な AI 描き込みノイズを防止）。
  - **右下隅（幅 18% × 高さ 16% 程度）**は落ち着いた暗い木卓の影として空け、後日 DM コンソールが重ねる `Fin.` マークの可読性を損なわない。

---

### 4.4 「今夜の戦利品」可変プロップ・チェックリスト（実卓結果連動・捏造禁止）

> **鉄則（[epilogue-v01.md](../epilogue-v01.md) / `VISUAL_BIBLE.md` §1.6 整合）**：実際にセッションで入手・保持していない品は**絶対に描かない**。生成直前に以下のチェックを入れ、ON の行だけを §4.5 プロンプトの `<TROPHY_SLOTS>` へ貼り付ける。

| チェック | 戦利品・小物 | 採用条件（実卓結果） | プロンプト追記アンカー（英語・そのまま挿入） | 禁止事項（Must-Not） |
|---|---|---|---|---|
| `[x]` 常設 | **モグラの寝床の暖卓・煮込み・角型ランタン** | 全分岐共通 | `a warm weathered brass square tabletop lantern (PR-02), steaming earthenware stew bowls, crusty bread, and wooden mugs resting on the thick worn oak table (PR-05)` | 現代食器・泡立つグラスジョッキ・読めるメニュー文字 |
| `[ ]` | **若齢の空雪花（FL-01 v0.9）＆ 無署名カード** | 生花を採集し、ラウルから花付きカードを受領した場合 | `one small young Sky-Snow Flower tied with a thin paper band onto a plain cream cardstock card: milky-white sharp double-star bloom (5 pointed outer sepals + 5 smaller inner petals), muted golden granular center, broad dark-green serrated leaves` | **自発光禁止**、贈答リボンを植物器官化しない、旧丸花弁禁止、読める文字・署名禁止 |
| `[ ]` | **紙カードのみ（花なし／余剰なし）** | 花なし帰還または余剰ゼロで紙カードのみ受領した場合 | `four small plain cream cardstock cards featuring a tiny sketched white star-flower motif (zero readable text) resting neatly near the lantern` | 採集していない生花を捏造しない、文字・署名禁止 |
| `[ ]` | **使い込んだ AREA 1 携行地図** | 王立地図院で入手、または手描き経路図を持ち帰った場合 | `a folded, travel-creased pale parchment underground route map partially unrolled on the oak table with faint charcoal trail sketches and a small brass compass` | 読める文字・地名・台帳番号（`S34`・`R65`・`ROUTE ZERO` 等）禁止 |
| `[ ]` | **巨狼の青い魔石（鶏卵大）** | 巨狼の魔石を取得し、**未売却で手元に残っている場合のみ** | `one hen's-egg-sized rough pale sky-blue mana-stone resting calmly on a folded jeweler's cloth near Oliver, showing only subtle matte translucency under the warm lantern light` | **ネオン発光・強いブルーム・漂う光粒子禁止**（200GP 売却済みなら入れず下の革金貨袋へ置換） |
| `[ ]` | **報酬の革金貨袋** | ベル報酬・タッカー買付・魔石売却等で報酬を受領した場合 | `a heavy tied worn-leather coin pouch resting casually beside the map` | 山積みの宝石箱化・現代硬貨 |
| `[ ]` | **今夜の印象小物（任意 1〜2 点まで）** | B98 工具袋、遭遇表の土産、PC #3/#4 の象徴小物など | `（実卓で印象に残った小物を 1〜2 点だけ簡潔に英語追記。卓上を過密にしない）` | 未登場アイテム・ネタバレ小物・個人情報 |

- **絶対混入禁止（全分岐共通）**：年渡の鯨（WH-01）の姿・花雪吹雪・リヴのクェンサ所属や三通の封筒の裏事情・読める文字／署名／日付・プレイヤー実名・地上の積雪。

---

### 4.5 参照画像チェーン ＆ コピペ用 ChatGPT（GPT-Image）プロンプト雛形（案 A）

全 4 PC の立ち絵が ChatGPT で完成したら、以下の固定順で画像を添付し、**新しいチャット**で生成する：

1. **Image 1（Style & Interior Anchor）**：`dm/episode-01/stills/hd-pixel-a2/002.webp`（コンソール配信名 `E01-ST-002-r01.webp`。モグラの寝床の木梁・石壁・暖炉の空気とマットガッシュ筆致のみ参照。既存の客配置は無視）
2. **Image 2（PC #1 Identity Lock）**：確定した `pc_oliver`（オリバの顔・二重ルーペ・作務衣＆革エプロンを厳守）
3. **Image 3（PC #2 Identity Lock）**：確定した `pc_rolan`（ロランの顔・体格・旅装・無骨な大剣柄を厳守）
4. **Image 4（PC #3 Identity Lock）**：確定した `pc_03`（PC #3 容姿を厳守）
5. **Image 5（PC #4 Identity Lock）**：確定した `pc_04`（PC #4 容姿を厳守）
6. **Image 6（花付き時のみ・FL-01 v0.9 Lock）**：`dm/episode-01/ending/production/flower/v09/FL01_v09_bloom.png`（尖った二重星形・外萼5＋内花弁5・深緑鋸歯葉の造形のみ参照、自発光させない）

```text
[1. SCENE & GOAL]
16:9 full-bleed tabletop projection closing commemorative illustration for a fantasy RPG campaign ("Free Labyrinth City Ruosuen — Episode 1").
Scene: Four newly bonded adventurers gathered warmly around a thick oak tavern table inside the Mole Inn (モグラの寝床) on a quiet winter night after returning safely from their first underground expedition, smiling together beside the tangible keepsakes from tonight's adventure.
Emotional read: Quiet triumph, lived-in warmth, genuine camaraderie, and the cozy relief of coming home together.

[2. SUBJECT, ACTION & TONIGHT'S TROPHIES]
Foreground table (focal keepsakes with located hand-painted imperfections, e.g. dry-brush grain wear on the oak edge and faint wax creases on paper): Heavy worn oak tavern table holding <INSERT CHECKED TROPHY_SLOTS FROM SECTION 4.4 HERE>.
Midground focus (the 4 companions seated in a gentle arc facing across the table, strictly matching Images 2-5 with varied relaxed postures so they feel natural rather than stiffly posed):
- Far left: Oliver Greylock (strictly matching Image 2—stout ~130-year-old rock gnome monk-artisan with his hinged brass double-loupe visor "Four-Eyes", dark slate-indigo samue tunic, cloth wrist wraps, and weathered brown leather apron), seated comfortably on a sturdy wooden chair scaled to his stature, leaning slightly forward with a warm quiet smile near the table keepsakes.
- Center-left: <PC #3 NAME & BRIEF STRICTLY MATCHING IMAGE 4—natural seated posture, leaning in warmly or resting a hand near the map/mug>.
- Center-right: <PC #4 NAME & BRIEF STRICTLY MATCHING IMAGE 5—warm relaxed smile, raising a wooden mug or admiring tonight's keepsakes>.
- Far right: Rolan (strictly matching Image 3—broad-shouldered young human river-town barbarian in oatmeal tunic, slate-blue wool vest, rust-earth scarf, and leather forearm wraps, with his plain iron-and-leather greatsword leaning safely against the wooden bench behind him), smiling earnestly with a wooden mug in hand.
Background crowd: Sparse, unhurried year-end tavern life—2 to 3 tiny faceless silhouettes of bundled winter patrons near the distant stone hearth painted as simplified flat color masses; an understated glimpse of the wooden job board covered in tiny unintelligible paper slips on the far wall.

[3. SPATIAL LAYOUT, CAMERA & LIGHTING]
Camera: Seated eye-level perspective (1.25m height, natural 35-40mm lens) from across the near edge of the oak table so all four companions' faces, relative heights (compact rock gnome Oliver clearly scaled beside broad-shouldered human Rolan), grounded chairs, and tabletop trophies read coherently as a real 3D room.
Resting space: Keep at least 35% of the frame as quiet shadowed timber rafters, weathered stone arch planes, and soft warm hearth haze across the upper frame, and keep the lower-right table shadow calm and uncluttered for an external console "Fin." overlay.
Value & Lighting Plan: Warm amber practical light radiating from the single square tabletop brass lantern (<=5% of frame area, Value 5) and distant hearth (#544033, #8C6846, #B68A52, #E7B777), concentrating crisp contrast on the tabletop keepsakes and the four faces while allowing the rafters and distant walls to settle into soft cool-slate shadows (#2D3440) with readable midtones and zero crushed blacks.

[4. MEDIUM, BRUSHWORK & STYLE LOCK (VERBATIM)]
Classical hand-painted fantasy environment illustration inspired by nostalgic storybook gouache and restrained ink brushwork, designed so 2D backgrounds and stylized 3D/CG elements blend seamlessly. Strict spatial truth with believable perspective, grounded footing, coherent architectural support, and human-scale eye-level staging unless the shot requires otherwise. Warm weathered stone, timber, brass, and fabric; selective detail, atmospheric depth with clear foreground, middle ground, and distant masses. Muted earth and slate tones with warm amber practical lights against cool natural shadows; readable midtones, no crushed blacks. Painted with matte opaque gouache on heavy paper, dry-brush texture on select foreground edges, soft brown ink contours limited to focal subjects, and simplified flat color shapes in the distance.

[5. CONSTRAINTS (HARD LOCKS)]
MEDIUM: Matte hand-painted gouache only; zero glossy CGI, zero plastic AI sheen, zero photorealism, zero oil impasto, zero cel-shading, zero HDR bloom, zero floating magic sparkles or glowing dust particles.
LIGHTING: Warm indoor tavern hearth and brass lantern light only; zero neon glow on the mana-stone or Sky-Snow Flower.
ABSENT: Zero readable text, letters, numbers, signatures, or dates on the map, cards, or job board; zero "Fin." text baked into the image; zero decorative frame or photo border; zero snow inside or outside windows; zero whale imagery or snowfall petals; zero unapproved crests or religious symbols; zero real-world names.
CONTINUITY: Match Image 1's Mole Inn timber-and-stone interior and brushwork, preserve each adventurer's exact appearance and relative scale from Images 2-5, and match Image 6's double-star FL-01 v0.9 flower silhouette if a flower is included.
```

---

## 5. 生成後 QC・軽量化・後日コンソール導入手順（全 4 PC 完成後）

### 5.1 生成直後の pixel QC ルーブリック（`VISUAL_BIBLE.md` §7.2–7.3 + `illustration-composition` §4）

ChatGPT 出力を受け取ったら、以下の 5 点を確認する。**同一画像への連続修正は最大 2 回まで**（プラスチック光沢劣化を防ぐため、構図やタッチがズレたら新規チャットで 1 変数だけ変更して描き直す）：

1. **25% 縮小・グレースケール検品（桜井 `#212`・`#241`）**：縮小・白黒化しても、立ち絵は黒シルエット 1 秒判別、記念画は「卓上の戦利品＋ 4 人の笑顔」が迷わず主役として読めるか。
2. **タッチ統一検品（桜井 `#129`・`#136`）**：`bell_normal.webp` / `tucker_normal.webp` と暗い背景（`#0B0F17`）上で並べ、彩度・インク線・マットガッシュ筆致・頭身が同じ世界の絵に馴染むか。
3. **解剖・接地・空間整合検品**：5 本指、左右の目と二重ルーペの整合、椅子とテーブルへの自然な接地、ノームと人間の体格差に「絵の嘘」がないか。
4. **即差戻しチェック（1 つでも該当で不合格）**：
   - 読める文字／署名／`Fin.` の勝手な焼き込み
   - 魔石や空雪花の自発光・漂う光粒子・AI プラスチック光沢
   - 地上の積雪、鯨や花吹雪の先出し、未入手戦利品の捏造
   - 立ち絵における白背景上の落ち影・枠・他キャラの混入
5. **透過抜き・白フチ検品（立ち絵 4 枚）**：暗背景（`#000000` / `#0B0F17`）と明背景（`#F4EFE6`）の両方で 200% 拡大確認し、外周と腕・脚の内側ポケットに**白フチ・抜き残しゼロ**であること。

### 5.2 軽量化・原本保全・導入チェックリスト（`AGENTS.md` Media Assets 規則）
1. **原本保全**：ChatGPT 出力の未加工原本 PNG は改変せずリポジトリ外のローカルアーカイブへ保全し、ファイルサイズ（bytes）・SHA-256・寸法を台帳へ記録する。
2. **軽量 WebP 生成**：
   - 立ち絵 4 枚：`800×1024` 透過 RGBA WebP（`cwebp -q 85 -alpha_q 100 -m 6`、白フチ除去＋乗算済みアルファ Lanczos リサイズ）。
   - 終幕記念画：`1920×1080`（または `1672×941`）16:9 WebP（`cwebp -q 85 -m 6`）。
3. **後日コンソール組み込み時の安全設計（`DM_UX_PRINCIPLES.md` §4.2 準拠）**：
   - 立ち絵 4 枚は `dm/episode-01/session-console/assets/portraits/` へ配置し、`episode01-data.json` の `portraits` へ `extended: true` で登録（主役 NPC 欄を汚さず初期ロード負荷ゼロ）。
   - 終幕記念画は実ファイルが存在する時のみ終幕 Beat 2（30 秒事務精算）に `記念画でFin.` ボタンを表示し、未配置時はボタン自体を描画せず（不動 UI ゼロ）、万一の読込失敗時は標準 `E01-FIN`（`/assets/title-living/plate.webp`）へ自動フォールバックする設計とする。
   - 登録 PR 本文に形式・寸法・圧縮前後 bytes・削減率・画質確認・原本保全状況を記載し、`python3 dm/episode-01/session-console/check_console.py --build && ... --check --strict`、`node dm/episode-01/session-console/portraits.browser.cjs`、`node tests/extended-portraits.browser.cjs`、`node scripts/verify-public-sources.mjs` の全通過を確認する。
