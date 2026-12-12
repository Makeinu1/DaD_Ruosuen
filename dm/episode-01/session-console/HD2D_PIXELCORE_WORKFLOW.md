# ルオスエン HD-2D 背景制作ワークフロー（`pixelcore` → DMコンソール v3.0 統合）

> **背景の制作方式は未決**（2026-12-09時点）。pixelcore での002試作は未合格。以下は検討時点の案。

> **目的**：既存の採用原画（`VISUAL_BIBLE.md` v1.2）や場面仕様から、**単純縮小ではない本物の HD-2D ピクセルアート（6〜8秒の完全シームレスループ動画）**を再現性高く制作し、DMコンソール v3.0（UIゼロのプロジェクター＋絵画調2D立ち絵＋3層空間音響）へ迷わず組み込むための標準手順。
> **対象**：3つの特等席（`002 モグラの寝床`・`023 ファーストライト大空洞`・`010〜015 地底湖`）および必要に応じた追加場面。

---

## 0. 絶対ルール（制作前に必ず守る4原則）

1. **既存原画を貼り付けない・縮小ディザ変換しない**（`pixelcore` Law 2 & 3）：採用原画は「レイアウト・明暗・色温度・主光の正本（Anchor）」として計測にのみ使い、描画は `pixelcore` の深度プレーン＋無照明材質＋計算2Dライトで1ピクセルずつネイティブに組む。
2. **プロジェクター画面は UI・文字・吹き出し完全ゼロ**：画面内は風景と光と他者の営みだけに純化し、会話時のみ絵画調2D立ち絵（Keshin2D）を挿絵として重ねる。
3. **箱と光が通るまで描き込まない**：Step 3〜4（ブロックアウト＋`albedo/normal/light/occluder` テストストリップ）で空間と光の回り方を証明してから、Step 5 の質感・人物へ進む。
4. **3つの特等席へ200%の熱量を集中する**：全11枚を均等に作らず、特等席3場面を最優先で仕上げ、他場面は現行静止画＋環境音で「引く」。

---

## 1. Phase 0：初回環境セットアップ（Mac / Windows 共通）

`pixelcore` の自動スクリーンショット計測・録画スクリプト（`round.mjs` / `shot.mjs` / `record.mjs`）は **Node.js 22 以上**（グローバル `WebSocket`）・Chrome/Chromium・`ffmpeg` が必要です。

```bash
# 1. Node 22+・Chrome・ffmpeg の確認
node -v        # v22.x 以上
ffmpeg -version

# 2. pixelcore スキルの導入（グローバル or リポジトリ配下）
npx skills add xikhar/pixelcore -g

# 3. 初回セルフテスト（全項目 ok を確認）
export S="$HOME/.agents/skills/pixelcore"   # 環境に合わせてパス調整
node "$S/scripts/selftest.mjs"
```

---

## 2. Phase 1：入力選定 ＆ 6要素分解（目安 10〜15分）

1. **プロジェクト初期化**（基本サイズ `480x270`＝16:9・1920×1080のちょうど1/4整数倍）：
   ```bash
   node "$S/scripts/new-project.mjs" work_e01_002 --kind loop --size 480x270
   cd work_e01_002
   export PX_PORT=8600
   node "$S/scripts/round.mjs" --start --budget 90 --kind loop
   node "$S/scripts/serve.mjs" --port "$PX_PORT" --detach
   ```
2. **`DECISIONS.md` と `brief.json` の作成**：
   - `DECISIONS.md` に `Deliverable: loop`・`Anchor: <参照原画またはスタイルアンカー>`・6要素（`PLANES / SHAPES / FORMS / MATERIALS / LIGHT / MOTION`）を数値で記入。
   - `brief.json` を作成し、参照原画の構図と色温度を3〜4層の深度プレーン（`fore` 10〜20%・`play` 主役・`mid` 8%以上）へ配置。
3. **プラン生成 ＆ 整合チェック（警告0・エラー0必須）**：
   ```bash
   node "$S/scripts/refkit.mjs" plan --brief brief.json --out plan.json --sheet shots/plan.png
   node "$S/scripts/refkit.mjs" plan-check plan.json
   ```

---

## 3. Phase 2：ブロックアウト ＆ 計算ライト証明（Step 3〜4）

```bash
# 6ビュー同時確認（final / prelut / albedo / normal / light / occluder）
node "$S/scripts/shot.mjs" index.html --out shots/first.png \
  --view final,prelut,albedo,normal,light,occluder --scale 2
```

- **合格基準**：
  - `light` ビューだけで部屋の立体構造と主光・局所灯の役割が読めること。
  - `prelut` と `final` を比べて、暖灯の周囲に汚いカラーバンド（リング）が出ていないこと（広い壁面の光は `soft: true` や混合ランプ `mixRamps` で滑らかにする）。
  - 影が黒潰れしていないこと（`fill.near` は `0.34〜0.45` 目安）。

---

## 4. Phase 3：質感・人物・共有原因モーション（Step 5〜7）

1. **材質の描き込み（大きい面から順に）**：
   - 石壁（`courses`）、木床・木梁（`boards`）、掲示板（`panels`＋紙票 `tiles`）を `paintSurface` と `formPlane`（傾斜面の傾き）で整える。
   - 孤立1pxノイズ（speckle）を画面の1%未満に抑え、2px以上のクリーンなクラスタで表現する。
2. **人物・生きている営み**：
   - `references/characters.md` に従い、1×サイズでシルエットが読める大きさ（高さ14px以上）で配置し、2px以上の自然な仕草（うなずき・ジョッキ上げ・呼吸）を付ける。
3. **共有原因・整数ピクセルのシームレスモーション**：
   - ループ尺 `T = 8秒`（または `6秒`）に対し、**すべての周期が `T` を割り切る**ように設定する（例：歯車8秒・ランタン揺れ4秒・炎揺らぎ2秒・浮羽回転8秒）。
   - 1つの風／炎ドライバーを共有し、各パーツがバラバラの機械的なサイン波にならないようにする。

---

## 5. Phase 4：ルックデブ反復 ＆ 品質ゲート（Step 8〜9）

```bash
# 2〜3変更ごとにルックラウンドを実行し、4xクロップと定量診断を確認
node "$S/scripts/round.mjs"

# シームレスループ＆モーション品質チェック（始点＝終点の一致検証）
node "$S/scripts/record.mjs" index.html --out shots/chk.mp4 --seconds 8 --check

# 完成宣言 → ハンドオーバー許可を取得
node "$S/scripts/round.mjs" --complete
node "$S/scripts/round.mjs" --handover   # "HAND OVER: OK" を確認

# 本番シームレスループ動画の書き出し（480x270 → 整数4倍 1920x1080 へ最近傍拡大）
node "$S/scripts/record.mjs" index.html --out out/raw_loop.mp4 --seconds 8 --fps 25
ffmpeg -y -i out/raw_loop.mp4 -vf "scale=1920:1080:flags=neighbor" \
  -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart -an out/E01-ST-002.mp4
```

- **最重要ポイント**：拡大は必ず **`flags=neighbor`（最近傍・整数4倍）** を使い、ドットを1ピクセルも滲ませない。

---

## 6. Phase 5：DMコンソール v3.0 統合 ＆ 実卓ドライラン

1. **動画プレートの配置**：
   - 書き出した MP4 を `dm/episode-01/session-console/assets/v3-living/video/<mediaId>.mp4`（例：`E01-ST-002.mp4`, `E01-ST-023.mp4`）へ置く。
   - `projector.js`（v3.0）が自動で動画を検出し、UIゼロのままシームレスループ再生へ切り替える（未配置場面は現行静止画＋`living-bg.js` へ自動フォールバック）。
2. **品質ゲート検証（コミット前必須）**：
   - `check_console.py` の `ALLOWED_CONSOLE_FILES` へ追加した動画パスを登録し、以下で **警告0・エラー0** を確認する。
   ```bash
   python3 dm/episode-01/session-console/check_console.py --check --strict
   ```
3. **実機30分声出しドライラン（200%仕上げの引き算）**：
   - PC＋プロジェクター＋スピーカー＋紙プロップ（A3携行図・チクタク掲示板の張り紙3枚・花付きカード）＋部屋照明を揃え、声に出して通す。
   - 立ち絵（Keshin2D）の出し入れと「🌿 環境音主役」のバランスを確認し、邪魔な要素だけ削ぎ落として本番確定とする。

---

## 7. 3つの特等席・推奨設定早見表

| 場面 | `mediaId` | 参照原画 / アンカー | ループ尺 `T` | 動かす主役（各プレーン最低1つ） | 絶対禁止（Must-Not） |
| --- | --- | --- | --- | --- | --- |
| **① モグラの寝床** | `E01-ST-002` | `E01-ST-002-r01.webp`<br>`warm-interior-lamplight` | `8s` | 暖炉の炎＆火の粉、チクタク歯車回転、吊りランタン微揺れ、談笑客のうなずき＆ジョッキ、スープ湯気 | 掲示板の読める文字、窓の積雪、黒潰れ |
| **② ファーストライト大空洞** | `E01-ST-023` | `E01-ST-023-r01.webp`<br>`daylight-fog-layers`＋`cave-village-warm-windows` | `8s` | 3枚翼の直線浮羽回転、魔導船3隻の緩やかな航行、多層霞の漂い、遠景PORT桟橋の灯り明滅 | **水面・水辺・通常帆船**、床版先端の斜材支柱、2枚翼浮羽 |
| **③ 地底湖（月光開花）** | `E01-ST-012` / `013` | `SCENE_SPECS_PRUNED.md`<br>`dark-cave-single-warm-light` | `8s` | 湖面の微細な月光反射（`bakeReflection`）、静かな波紋、月光エッジの移動と蕾の開花差分 | 鯨の先出し、カメラの移動（012/013は完全固定対）、発光する若齢花 |
