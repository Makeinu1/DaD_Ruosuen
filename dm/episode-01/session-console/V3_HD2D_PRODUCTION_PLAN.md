# 第一話 DMコンソール v3.0｜HD-2D リビングワールド制作計画・必要資材・導入GitHub OSS一覧

> **背景の制作方式は未決**（2026-12-09時点）。pixelcore での002試作は未合格。以下は検討時点の案。

> **位置づけ**：2026-12-08 の実物A/B比較を経て確定した「200%の到達点」へ向けた制作台帳（PR #108 `feat/e01-dm-console-v3`）。
> 関連正本：[DMコンソール仕様書 v3.0](DM_CONSOLE_SPEC.md)／[美術設定集 v1.2](../stills/VISUAL_BIBLE.md)／[場面別原画仕様](../stills/SCENE_SPECS_PRUNED.md)

---

## 1. 確定した到達点（200%の設計ロック）

1. **壁（プロジェクター）：UI・文字・吹き出し完全ゼロの「HD-2D 生きた窓」**
   - **背景**：オクトパストラベラー式の **HD-2D ピクセルアート**（クリーンなドット絵＋3D/WebGL2の動的ライティング・空気遠近・被写界深度）。単純縮小ディザではなく、最初からドット絵として美しく読めるクラスタ＆ループアニメで組む。
   - **立ち絵**：会話の瞬間だけ、**既存の絵画調2D立ち絵（ベル・タッカー・ラウル＋Keshin2D呼吸／まばたき）**を挿絵としてそっと出し、会話が終われば背景へ引く。
2. **テーブル（物理の紙・モノ）**：A3携行図、洞窟バトルマップ、チクタク掲示板の張り紙3枚（`e01-04-bulletin-handouts-print.html`）、ラウルの花付きカード（`e01-07-card-print.html`）、40GP魔石の物理小道具（任意）。
3. **手元（DMコックピット）**：初心者DMの北極星（何もしなくても「▶ 次へ」だけで80点の空気が全自動進行、1ボタンで音＋光＋読み上げ1文カンペ完結、右ペイン3タブで「迷ったらこれだけ」＋地元PCパス＋PR #106＋NPC 3層開示）。
4. **一点集中の緩急（3つの特等席）**：全11場面を均等に作るのではなく、**①モグラの寝床（002） ②ファーストライト大空洞（023） ③地底湖の月光開花（010〜015）**の3箇所に200%の熱量を集中投下し、他場面は静かに「引く」。

---

## 2. これから作る必要がある資材一覧

### A. 優先度 S：3つの特等席（200%品質で仕上げる核心）

| 対象 | 作る資材 | 仕様・ポイント | 配置先 |
| --- | --- | --- | --- |
| **① モグラの寝床（002）** | HD-2D 背景＋動くスプライト／ループ動画 | クリーンなドット絵（320×180〜480×270基準）＋暖炉の炎8F・火の粉・歯車・談笑客の乾杯＆うなずき・湯気・吊りランタン。現代ライティング（暖色ブルーム＋扉外光）。 | `assets/v3-living/video/E01-ST-002.mp4`（またはThree.js/HD-2Dステージ） |
| **② ファーストライト大空洞（023）** | HD-2D 背景＋動く浮羽＆魔導船 | 3枚翼の直線浮羽が実際に回転＋翼帆船・ツインローター・飛行船が霞の3D奥行きを航行＋遠景PORT桟橋の灯り。水面・帆船は禁止。 | `assets/v3-living/video/E01-ST-023.mp4`（またはThree.js/HD-2Dステージ） |
| **③ 地底湖（010〜015）** | HD-2D 月光開花セット（固定カメラ対） | 暗視（無色）→ランタン→月光が動いて蕾が自然に開く変化を、固定カメラ＋水面反射シェーダー＋静寂の湖音で表現。 | `assets/v3-living/video/E01-ST-012.mp4` 等 |
| **④ 絵画調2D立ち絵（Keshin2D）** | ベル・タッカー・ラウル（＋任意で地図院・塔） | 既存の承認済み正面画（`bell-front.png`, `tucker-front.png`）を軸に、呼吸・まばたき＋表情3〜4差分（通常／笑顔／焦り／ニヤリ）。 | `local-assets/keshin2d/` ＆ PR #96 統合 |

### B. 優先度 A：空間音響・街の声・他場面の補完

| 対象 | 作る資材 | 仕様・ポイント | 配置先 |
| --- | --- | --- | --- |
| **実録環境音（追加場面）** | 地上街（001）・地図院（019）・伽藍の塔（021）・HOME昇降機（003）・街道R3/R65（005/006）・洞窟（008）・地底湖・ラウル宅（017） | `002`（宿ざわめき＋暖炉）と `023`（大空洞風）はPR #108で実装済み。残り場面もCC0実録素材＋空間残響（木造／石室／洞窟／湖）へ段階差し替え。 | `assets/v3-living/audio/*.mp3` |
| **街の人の声（追加ワンショット）** | 年末市場の掛け声、HOME機関士の号令、街道のすれ違い挨拶、ラウルの静かな一言（任意） | 1〜2秒の短い声のみ。会話の邪魔をしない距離EQ＋空間残響で処理。 | `assets/v3-living/audio/bark_*.mp3` |
| **他場面のHD-2D統一（任意・段階導入）** | 年末市場（新規）、001/003/004/005/006/008/017/019/021 のHD-2D版 | 3つの特等席で画風・パイプラインが固まってから横展開。 | `assets/v3-living/video/` |

### C. 優先度 B：オフライン卓の物理セット（部屋ごとルオスエンにする）

- **チクタク掲示板・隅の張り紙3枚**：`dm/episode-01/e01-04-bulletin-handouts-print.html`（PR #108で作成済み・A4印刷して切るだけ）
- **ラウルの花付きカード**：`dm/episode-01/e01-07-card-print.html`（既存）
- **A3物理携行図 ＆ 洞窟バトルマップ**：既存
- **部屋の照明＆小道具（推奨）**：宿＝暖色間接光／洞窟〜地底湖＝暗め＋プロジェクター光／洞窟40GP魔石用の小さなガラス石1粒

---

## 3. 導入・インストールすべき GitHub OSS / ツール一覧

制作環境（Mac / Windows）とブラウザ実行環境（DMコンソール）に分けて整理しています。

### ① HD-2D ピクセル背景・3D→ドット変換（最重要）

| リポジトリ / ツール | 用途 | 導入先 | ライセンス |
| --- | --- | --- | --- |
| [Meowa-AI/HD2D-template-meowa](https://github.com/Meowa-AI/HD2D-template-meowa) | オクトパストラベラー式HD-2D（3D空間＋ドットキャラビルボード＋被写界深度＋動的ライト＋WebGL2/Cloudflare Pages出力）の設計リファレンス | 参照・テンプレート | OSS |
| [bukkbeek/GodotPixelRenderer](https://github.com/bukkbeek/GodotPixelRenderer) | Blenderで作った3Dモデル（`.glb`：浮羽・魔導船・宿ジオラマ等）をパレット制限・ディザ・輪郭線つきでクリーンなドット絵連番PNGへ書き出す | ローカル制作（Mac/Win） | MIT系 |
| [Orama-Interactive/Pixelorama](https://github.com/Orama-Interactive/Pixelorama) または [aseprite/aseprite](https://github.com/aseprite/aseprite) | ドット絵のクリーンアップ、4〜8フレームの炎・客・歯車スプライトシート作成 | ローカル制作（Mac/Win） | MIT / 商用 |
| [pixijs/filters](https://github.com/pixijs/filters) | ブラウザ上のHD-2D後処理（`GodrayFilter`・`ReflectionFilter`・`BloomFilter`・`TiltShiftFilter`） | コンソール（将来拡張） | MIT |

### ② 既存原画のレイヤー分解・シームレスループ化（補助・高速化）

| リポジトリ / ツール | 用途 | 導入先 | ライセンス |
| --- | --- | --- | --- |
| [dougalder/drift-studio](https://github.com/dougalder/drift-studio) | 単一HTML・WebGL2完結。炎・霧・水面だけ矢印で塗って建物や人物をFreezeし、完全シームレスMP4を書き出す | ブラウザ単体 | OSS |
| [facebookresearch/sam2](https://github.com/facebookresearch/sam2) ＋ [advimman/lama](https://github.com/advimman/lama) | 既存原画から動くオブジェクトだけ精密に切り抜き、抜いた裏側を元画風で自動補完 | ローカルGPU（Win） | Apache-2.0 |
| [sfumato-ai/tela](https://github.com/sfumato-ai/tela) | ComfyUI不要のC++20+CUDA単一バイナリ。1枚絵から始点＝終点の10秒シームレスループ動画（FL2VA）を生成 | ローカルGPU（Win） | MiniMax-H3 |

### ③ 3層空間音響・実録環境音・日本語の街の声

| リポジトリ / ツール | 用途 | 導入先 | ライセンス |
| --- | --- | --- | --- |
| [goldfire/howler.js](https://github.com/goldfire/howler.js) | 多層ループ・クロスフェード・3D空間定位の安定再生基盤（必要に応じ `ambience.js` へ導入） | コンソール（ブラウザ） | MIT |
| [remvze/moodist](https://github.com/remvze/moodist) | 84種のCC0/Pixabay実録環境音ソース＆多層プリセット設計の参照元 | 音源ソース参照 | MIT / CC0 |
| [biozal/ttrpg-sfx](https://github.com/biozal/ttrpg-sfx) | Apple Silicon（Macローカル）で酒場・市場・洞窟・森などのシームレス環境音＆SEを一括生成 | ローカル制作（Mac） | OSS |
| [resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox) または [VOICEVOX/voicevox](https://github.com/VOICEVOX/voicevox) | 1〜2秒の日本語掛け声・笑い声・咳払い（`[laugh]`/`[cough]`対応）の事前生成 | ローカル制作（Mac/Win） | MIT / LGPL等 |
| [resonance-audio/resonance-audio-web-sdk](https://github.com/resonance-audio/resonance-audio-web-sdk) | 部屋サイズ・壁材質（木造酒場／石室／大空洞）に応じたリアルタイム空間残響 | コンソール（将来拡張） | Apache-2.0 |

### ④ 立ち絵・卓上操作UX（任意・仕上げ）

| リポジトリ / ツール | 用途 | 導入先 | ライセンス |
| --- | --- | --- | --- |
| **Keshin2D**（既存導入済み `tools/keshin2d-bell-tucker/`） | 絵画調2D立ち絵（ベル・タッカー・ラウル）の呼吸・まばたき・微揺れ | 既存環境 | 既存 |
| [bitfocus/companion](https://github.com/bitfocus/companion)（任意） | Stream Deck や手元スマホを物理ボタン化し、画面を見ずに1タップで「世界のひと押し」を叩く | ローカル卓上（任意） | MIT |

---

## 4. 推奨の進行順（最短で200%へ到達する順番）

1. **Step 1（完了・本PR #108）**：初心者DMの北極星コックピット v3.0 ＋ 3層空間音響（宿・大空洞）＋ 動画プレート受け皿 ＋ 物理張り紙HTMLを `main` へマージ。
2. **Step 2（別スレッド）**：3つの特等席のうち筆頭の **『モグラの寝床（002）』** と **『ファーストライト大空洞（023）』** のクリーンなHD-2D背景（Blender→ドットレンダリング または 純粋ドット多層）を制作し、`assets/v3-living/video/` へ差し込む。
3. **Step 3**：**『地底湖（010〜015）』** のHD-2D月光開花セット＋他場面の実録環境音を追加。
4. **Step 4**：実機（PC＋プロジェクター＋スピーカー＋紙プロップ＋部屋照明）で30分の声出しドライランを行い、余計な要素を削ぎ落として本番完成。
