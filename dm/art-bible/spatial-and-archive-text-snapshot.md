# 美術資料補遺 — 空間・原画来歴・旧制作記録

> 2026-11-30、基準 c403f49a558f46e04247674e18b2901e98a98387。原文収録。履歴・旧仕様・未承認の提案を含む。湖の座標・鯨の発光・撮影尺は現行制作入口と矛盾する場合には使用しない。相対参照は出典ファイル基準。

---

## dm/episode-01/ending/production/spatial/README.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/spatial/README.md)

# ENV-02 地底湖空間設計｜移植台帳

> **現行参照（2026-11-29）**：映像上の空間・月光・鯨動線は[v14.10プリヴィズ](../../current/previs/v14-director-rebuild/README.md)。卓上の精密地形・照射・時計はE01-09完成後のE01-02で確定。本台帳の旧局所Q=(45,66,85)座標とV7天井185mは履歴であり、現在の一つの較正済み地形として扱わない。


**DM専用／プレイヤー閲覧禁止。** 2026-11-20、移植工程02。設計値は制作上の仮値であり、世界設定の追加確定ではない。

## 2026-11-21当時のV7空間更新（旧モデルの検証履歴）

2026-11-21 の Gate ①〜⑤ 検証により、`ENV-02 v0.4` の広域寸法（空洞 450×620–700m・湖面 300×500m・固定光軸 `Q→P0`・退場用岩岬 `R1/R2`）を継承しつつ、以下を**当時のV7用3Dモデル**（[`v7_layout_master.json`](../../video-pipeline/v7_blender_cycles/v7_layout_master.json)）として記録した。**現行の3D較正済み空間ではなく**、旧Q座標との不一致は[空間設定の最新整理](../../v8/cavern-moonlight-current.md)で再検討中：

- **100% 完全閉鎖の地下空洞（横穴ゼロ）**：元々広い地下空洞に渓谷が形成され水が溜まった地形。側壁から外空へ抜ける横穴・トンネル開口は一切作らない。
- **頭上の縦長「峡谷型」天井裂け目**：天井最高部 185–190m を縦長に割る切り立った峡谷状の裂け目から、満月と星空が直接望め、柔らかい体積月光が岸辺の `P0` へ降り注ぐ。
- **黒曜石のような鏡面湖（`Z=0`）**：満月・岩壁・発光した鯨・逆さ雪を対称に映し出す低粗度の暗色水面。

## 正本の優先順位（2026-11-20 移植時点の記録）

前セッション移植時点の地形正本は **ENV-02 v0.4（QG1較正済み）**、旧撮影正本は CAM-02 v0.3。先行する v0.1〜v0.3 は設計履歴として保存する。**2026-11-21当時のV7実装**では上記の更新を優先していた。現在の地底湖・月光軸は未較正であり[新しい空間設定](../../v8/cavern-moonlight-current.md)から再検討する。

- [ENV02_地底湖_美術設定_v01.md](ENV02_地底湖_美術設定_v01.md) — 共通ランドマーク、画角別判定、作画運用。
- [ENV02_v02_設計仕様.md](ENV02_v02_設計仕様.md) — 広域水域・到着視点・可視範囲の検討経緯。
- [ENV02_v02_広域設計.json](ENV02_v02_広域設計.json) — v0.2提案座標、広域外郭、仮の照明可視判定。JSON構文確認済み。
- [QG2最終判定](../QG2_最終判定_制作基準.md) — 現行の各種資料の優先順位と検証範囲。

## 引き継ぐべき制約

座標系X右・Y奥・Z上、湖面Z=0。Q=(45,66,85)、P0=(3,-37,1.25)、P1=(5.2,-37,1.25)。局所水域は196×132m、広域水域案は約300×500m、空洞制作範囲は約450×700m。Qは85m、奥の天井は150–200m案。R1/R2で奥と鯨の退場を遮り、T1段丘とS1近岸群落を共通参照する。P0の若齢花とP1の成熟花は別株。固定月光軸Q→P0を移動させない。

v0.4のQG1可視範囲図は、到着O 4.7%、48秒A 16.3%、57秒A 10.9%を示す。これは1m格子と三角形メッシュとの線分交差、月光65m・鯨光140mの仮条件による診断であり、物理照明・画角・暗視・反射を含む実視認率ではない。v0.2の旧数値とは区別する。

D1の原画ではCAM-02 v0.3の投影、固定月光のみ、閉花群落、全身水面下という条件を継承する。A01/A04/A05の背景残差はQG4に残す。ここでは新規作画・再設計を行わない。

## 原文の移植・実体の登録状況

元ライブラリ内のファイル名を保持する。取得したMarkdown本文に末尾LFを1つ補い、元メタデータのUTF-8バイト数と一致させた。JSONは取得本文のまま元容量と一致。原ファイルのSHA-256は未取得なので、バイト完全一致をハッシュで証明したものではない。

| 元ファイル名 | バイト数 | 状態 |
|---|---:|---|
| ENV02_地底湖_美術設定_v01.md | 4335 | 本文移植 |
| ENV02_v02_設計仕様.md | 3999 | 本文移植 |
| ENV02_v02_広域設計.json | 6586 | 本文移植 |
| Ruosuen_撮影設計シート_v01.pdf | 3413673 | 原本未転送 |
| Ruosuen_撮影設計_編集用素材_v01.zip | 169226 | 原本未転送 |
| ENV02_QG1_制作資料.zip | 2789537 | 原本未転送 |
| ENV02_v04_QG1_制作資料.zip | 6264067 | 現行正本・原本未転送 |
| ENV02_地底湖_共通地形マスター.png | 1099955 | 原本未転送 |
| ENV02_地底湖_視点別投影.png | 278205 | 原本未転送 |
| ENV02_v02_DM_地形設計.png | 336755 | 原本未転送 |
| ENV02_v02_DM_高さ設計.png | 159220 | 原本未転送 |
| ENV02_v02_DM_可視範囲.png | 314547 | 原本未転送 |
| ENV02_QG1_地形群落配置.png | 286934 | 原本未転送 |
| ENV02_QG1_共通3D投影.png | 133802 | 原本未転送 |
| ENV02_QG1_更新可視範囲.png | 228874 | 原本未転送 |
| ENV02_QG1_月光軸断面.png | 126579 | 原本未転送 |
| ENV02_QG1_OA照合.png | 1496612 | 原本未転送 |
| QG1_O_A_採用画_月光軸比較.png | 1260222 | 原本未転送 |
| QG1_OA_較正比較.png | 1303323 | 原本未転送 |
| QG1_FH_地形投影.png | 48664 | 原本未転送 |
| QG1_v04_OA比較.png | 1303139 | 原本未転送 |
| QG1_v04_FH再投影.png | 81928 | 原本未転送 |
| QG1_v04_可視範囲.png | 229325 | 原本未転送 |
| QG1_final_camera_comparison.png | 1362591 | 原本未転送 |
| ルオスエン裂け目形状設計資料.png | 2619082 | 原本未転送 |
| Ruosuen_月光軸_A-B-C照合図.png | 871639 | 原本未転送 |

同名の(1)/(2)/(3)やURLエンコード名のファイルは別のライブラリ記録として存在する。容量一致だけで同一画像と断定せず、原本取得後にハッシュを照合し、重複であれば同一の保管先に集約する。ZIP内部の座標、メッシュ、コード、個別ファイルはアーカイブ取得後に目録化する。

**ブロッカー：** ファイル取得環境からPDF・ZIP・PNGの原本バイトを取得できない（原本の利用権限／転送経路が未確立）。画像の表示・閲覧には成功しているが、その表示用参照を原本の代わりに保存しない。ZIP・PDF・PNGは再生成せず、元ファイルを用いて移植を完了する。現時点でENV-02移植の完了判定は不可。

公開Pagesへ掲載しない。リポジトリは公開であり注意書きはアクセス制限ではない。


---

## dm/episode-01/ending/production/spatial/ENV02_v02_設計仕様.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/spatial/ENV02_v02_%E8%A8%AD%E8%A8%88%E4%BB%95%E6%A7%98.md)

# ENV-02 v0.2 地底湖再設計（DM専用・提案）
2026-11-19。制作上の寸法であり世界設定の確定ではない。地形全体、PCの視線、照明、PCが得た情報、映画の画角を区別する。

## 継承と変更
現行ENV-02 v0.1、撮影設計編集用ZIPのspatial_master.json/camera_keyframes.csv、H_route_v03.csv、採用A01を参照。旧196×132m楕円を局所水域として残し、北側（+Y）に多角形の水域を接続する。湖全体の外郭はX=-145..155,Y=-32..468（約300×500m）、空洞外郭X=-225..225,Y=-105..595（約450×700m）。外接箱R1/R2を水域から除いた面積は約11.38万m²。水域は連結し空洞外郭内に収まることを平面上で確認。T1の詳細は未決、既存座標の段丘を旧局所域の岸のように見える岩場として残す。外郭はDM用の作業範囲であり、さらに先への接続を否定しない。水深・奥の生態は未決。高さ設計図の水面下の色帯は水域の記号で、水深を表さない。

座標系はX右、Y奥、Z上、湖面Z=0。Q(45,66,85)、P0(3,-37,1.25)、P1(5.2,-37,1.25)、既存R1/R2外接箱、花岸S1、T1の点列、白鯨24mと現行遊泳経路を維持する。天井の局所Qは85m、奥の最高部は150–200m案。到着O=(-14,-70,4)（眼の高さ、地盤Z2.4m案）、映像A=(-14,-62,4)は既存値。入口通路はY=-105からOへ開く案（実際に通行する通路幅4〜6m案、外郭の14m幅は岩壁を含む作業領域）。Oから湖の手前縁までは約38m、Aまでは8m、P0水平距離約37m。通行可能な岩棚・斜面の細部と高低差は未設計。PCの移動先・採集行動は固定しない。

## 可視範囲の設計
到着：洞口から開けた岩棚、月光を受けた岸、水面の一部、断片的な地形。遠方は闇と奥行きの気配。探索：S1に近づき、個別PCの暗視・携帯光源・魔法・行動を適用。白鯨発光：手前の空間と奥の水面の一部が広がる。退場：鯨は発光を保つがR1/R2と距離で手前の光が弱まる。DM全体図をプレイヤーに提示しない。到達時美術と映画Aは別の視点で、映画IはPCの視点・行動ではない。Iから未知の先を映さない。

## 検証条件・結果
水面Z0.1を1mグリッドでサンプル。R1/R2の点間線分と外接箱交差で観察点からの遮蔽・光源からの遮蔽を近似。月光着地点から18/65m（水平）、白鯨から65/140m（3D距離）を明瞭/微弱の仮しきい値とする。光量・見える距離の設定やD&Dルールではなく絵の比較用。月光の反射と散乱を距離で簡略化し、他の岩の遮蔽・PC暗視・携帯光源・透視画角は未計算。水面サンプル113652点のうち、照明条件と視線を満たす候補は到着Oで5342、48秒Aで27203、57秒Aで13833（約4.7/23.9/12.2%）；全視野の水面に対するモデル結果であり、実際の視認面積ではない。48秒の鯨光からA/P0/P1への線分はR1/R2に遮られず、57秒以降は遮られる。60秒の遠方水面に弱い光の候補が残るため、終幕A05の光量まで戻るかはCAM-02/LGT-02で検証する。鯨の全身クリアランス、正確な光反射、天井メッシュ、Iのカメラは未検証。

## 次工程
到着視点Oを基準に狭い洞口からの見上げ・巨大な暗い空間を描いたプレイヤー用ラフを作る。Aの採用画は形状・構図の拘束条件として維持し、T1の向こう側が奥へ続いて見えるかを確認する。HとIは同一地形ブロックアウトの透視投影で検証する。A02/A03の鯨の位置と照明、Fの光の伝播も再投影する。

添付：ENV02_v02_DM_地形設計.png、ENV02_v02_DM_可視範囲.png、ENV02_v02_DM_高さ設計.png、ENV02_v02_広域設計.json。GitHub同期は別スレッド。旧正本・原画は上書きしない。


---

## dm/episode-01/ending/production/spatial/ENV02_地底湖_美術設定_v01.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/spatial/ENV02_%E5%9C%B0%E5%BA%95%E6%B9%96_%E7%BE%8E%E8%A1%93%E8%A8%AD%E5%AE%9A_v01.md)

# ENV-02｜地底湖・多方向美術設定 v0.1
2026-11-19／DM専用。改版方針は作者承認済み。本資料の識別ID・対応候補は制作設計案。世界設定の新規確定ではない。

## 正本・継承範囲
- 空間座標：`Ruosuen_撮影設計_編集用素材_v01.zip` 内 `spatial_master.json` と `camera_keyframes.csv`。X右、Y奥、Z上、湖面Z=0。すべて撮影用仮m。
- 白鯨：38秒以前は既存軌道、38秒以降は承認済み `Ruosuen_H_route_v03.csv`。旧JSONの38秒以降の経路、Hカメラは履歴。
- Aの構図：`CAM_A01_閉花改訂.png`、A04/A05の差分、`Ruosuen_camera_A_differential_spec_v10.md`。背景を再生成しない。
- 新11カット案：D1の前進、Fの発光後ティルトダウン、Hの44–48.5秒、Iの48.5–51.5秒を採用。新D1/Fの詳細、Iの位置はCAM-02で検証。既存の空間座標は未変更。

## 共通ランドマーク（制作ID）
| ID | 対象 | 座標・形状 | 作画ルール |
|---|---|---|---|
| Q | 天井の裂け目 | (45,66,85) | 開口位置を固定。形状は採用裂け目図参照。月の円盤はBのみ。 |
| P0 | 直射照射位置 | (3,-37,1.25) | 月光軸の終点。Cの基準花。Aの可視花との同一性は未解決。 |
| P1 | Gの成熟花 | (5.2,-37,1.25) | P0からX方向2.2m。別の株。 |
| R1 | 主遮蔽岩壁 | X43–125、Y48–58、Z0–78 | 張り出した壁。白鯨は壁に入らず、向こう側の空間へ去る。外接箱は撮影上の近似。 |
| R2 | 奥の遮蔽体 | X46–53、Y78–128、Z0–82 | 奥の地形を隠す。原画への詳細形状の対応は未確定。 |
| T1 | 遠岸の段丘 | 元JSONのfar_terraces | 左奥・遠岸の層状岩場の候補。角度が異なっても新地形に置換しない。高さ未定。 |
| S1 | 群落・近岸岩棚 | 元JSONのflower_banks | 点列は群落位置のガイド。個々の株・岩の3D形状は未確定。 |
| L0 | 湖 | 中心(0,34)、半径98/66、Z0 | 水面は同じ高さ。湖・洞窟の輪郭は仮設計を継承。 |

## 画角別の判定
36×20.25mmの16:9ピンホール投影、左上起点の百分率。
| カメラ | Q | P0 | P1 | 注意 |
|---|---|---|---|---|
| A 24mm | 65.9,11.0 | 81.4,89.0 | 86.4,88.8 | 原画の裂け目・照射位置と概ね一致。R1/R2の外接箱と原画輪郭の対応は未確定。 |
| F 28mm・旧固定 | 59.6,4.3 | 89.6,100.7 | 97.8,100.1 | 花は下端外。発光後のティルトダウンで照射される場所を見せる設計が必要。 |
| H 35mm・44s | 107.1,-95.6 | -58.3,88.2 | -60.5,88.2 | Q/P0/P1は画外。R1は右端側。視点を変えても月や群落を都合よく追加しない。 |
| H 35mm・48s | 画外 | 画外 | 画外 | パン−65→−51°でR1が画面右側へ入る。背景静止は不可。 |
| I | 未検証 | 未検証 | 未検証 | CAM-02で斜め後方並走の位置・焦点距離、岩壁回避、H→I→Aを検証。 |

## 美術制作の運用
1. 背景は同じ地形IDを参照。地形・固定月光／移動する鯨とその照明／散布植物／花弁FXを分けて管理。岩壁の詳細な輪郭はAを美術基準として他方向で形状を補うが、座標・遮蔽の制約を変えない。
2. 背景美術の候補は生物・飛散体を除いた状態で制作し、まずF/Hの地形を照合。Hのパンは広めの背景素材等を利用する。新Iの美術はカメラ設計確定後。
3. QとP0を結ぶ固定光軸、R1/R2の位置は全ショットで共有。鯨の自発光と水面反射はLGT-02で別途設計する。
4. A01/A04/A05は維持。A02/A03の鯨・移動光・FXを更新する。P0の若齢花と終幕の全花散布はFL-01改版／CAM-02で矛盾を解消する。PC行動を固定しない。

## 検証限界
投影は外接箱と線・点による近似で、遮蔽を含む3Dレンダリングではない。R1/T1/S1とA01の詳細な造形対応は提案。Hの新背景美術、Iの座標・視界、岩壁表面と白鯨全身のクリアランス、月光と反射の照明計算は未検証。新たな洞窟構造、生態、寸法を世界設定に追加しない。GitHub同期は別スレッド。

添付：`ENV02_地底湖_共通地形マスター.png`、`ENV02_地底湖_視点別投影.png`。


---

## dm/episode-01/ending/production/whale/README.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/whale/README.md)

# WH-01 年渡の鯨｜制作基準引き継ぎ・原本移植台帳

> **現行参照（2026-11-29）**：[WH-01現行造形](../../v8/whale-setting-current.md)と[v14.10の運動・光・退場](../../current/previs/v14-director-rebuild/README.md)。このページはv2.0/v2.2移植記録であり、旧90秒・岩岬退場・旧配色は制作履歴。


**DM専用／プレイヤー閲覧禁止。** 2026-11-20、移植工程03。前セッションの設定画3点とQG2監査画像を再閲覧し、既存のQG2判定文書に基づいて要点を記録した移植用索引。原画像・GLBの代替ではなく、新たな設定・寸法・原画の承認でもない。

## 版の役割・優先順位

| 版 | 役割 | 参照時の注意 |
|---|---|---|
| WH-01 v2.0 | 美術正本・造形修正版 | 通常時と発光時、斜め方向の全身、目の詳細、人物との縮尺比較 |
| WH-01 v2.1 | 多方向の美術補助 | 側面・上面・下面・正面・後方。投影方向の違いを考慮する |
| WH-01 v2.2 | 共通縮尺・技術プロキシ | 同一3D形状の中立姿勢・非発光の正投影と参考斜視。カメラ投影・動作・衝突・遮蔽判定に用いる |

外観はv2.0を優先し、v2.2の簡略形状を新しい美術正本にしない。v2.0とv2.1では胸びれの見かけの比率が異なるが、投影方向も異なるため、その差だけで実寸を決定しない（QG2監査）。v2.2の寸法は撮影用仮値。

## v2.0 美術正本と旧V7制作仕様（移植履歴：演出・発光色・尺はv14.10を優先）

- 真珠白と濃紺の滑らかな体表。斑・瘤・突出した頭部の突起なし。**布・ベール衣・リボン状のまとわりつき装飾は一切不可（作者確定）。**
- 小さな背びれ、長く滑らかな胸びれ（縁にギザギザなし）、二葉の尾びれ、緩やかな腹部の溝。
- 小さな穏やかな暗い眼（月光を一点だけ宿す）。人間の表情や PC の反応・行動を固定しない。
- **3 段階クロマティック自発光（旧「銀白単色」から拡張・作者確定）**：
  - `Phase 0 (0–37s)`：未発光の濡れた濃紺肌。自ら光らない。
  - `Phase 1 (37–46s)`：月光接触により吻先から尾へ走る **氷青 × 銀白 × 紫（Ice-Cyan × Moon-Silver × Lavender-Violet）** の有機的発光波。
  - `Phase 2→3 (46–90s)`：立体階調を保った **真珠オパール薄膜発光**（氷青 → 白真珠 → 淡い桜桃 → シャンパンゴールドへ変化）。月光の外でも自発光を維持し、退場時は `R1/R2` による地形遮蔽と距離で見えなくなる（消灯させない）。
- **90 秒 V7 動作接続（旧 60 秒 MOT-01 から更新）**：`10–20s` 水面下の巨大な影＆波紋 → `20–26s` 静かな浮上＆手前岸辺（冒険者側）への接近 → `26–31.5s` **Cut 4 正面寄り 20° 睥睨ドアップ＆2.5s ホールド** → `31.5–37s` 優美な引き返し → `37–46s` 月光点火 → `46–66s` 真珠オパール飛翔 → `66–80s` 岩岬 `R1` 裏へ退場 C。
- v2.0 画像内にある説明文・成体推定サイズは美術資料の記載。生態の詳細や発光機構を追加確定しない。

## v2.2 技術図に記載された制作寸法

| 部位 | 仮寸法 (m) |
|---|---:|
| 全長 | 24.0 |
| 展開幅 | 14.8 |
| 胴最大幅 | 4.5 |
| 胴最大厚 | 4.44 |
| 尾びれ幅 | 9.0 |
| 胸びれ（片側・中心線） | 約8.6 |

[QG2最終判定（原文）](../QG2_最終判定_制作基準.md)ではGLBをtrimeshで読み、6部品それぞれが閉メッシュであること、モデル全体の境界寸法24.0×14.8×5.673mを確認した記録がある。胴最大厚4.44mとモデル全体のZ方向外接寸法5.673mは異なる指標である。各部品は重なる独立閉メッシュで、単一結合メッシュでもリグ付きの本番モデルでもない。ひれの節間、腹部の溝・口元などの美術細部はv2.0/v2.1を参照する。今回の移植ではGLBを取得できないため、QG2の検証を再実行したとは扱わない。

## 撮影との接続

MOT-01/CAM-02 v0.3の既存設計に従い、D1終端17秒でも全身は水面下（最高点は水面下1.38m以下の診断）。18.5秒に初出水、21.6秒に完全離水。Eで眼差し、Fで月光接触後に発光し、Gの開花へ接続。H→I→Aで同じ個体の姿勢・進行方向・尾の位相を維持する。58秒にAから全身が地形に遮蔽されるという診断を引き継ぐ。動作資料・統合試写の原本は工程07/08で扱う。新規作画や動作計算はこの工程では行わない。

## 原本の移植目録

| 元ライブラリファイル名 | バイト数 | 版・内容 | 状態 |
|---|---:|---|---|
| 年渡の鯨 設定画・月光増幅彩在线.png | 2006303 | v2.0美術正本 | 閲覧済・原本未転送 |
| 幻想海洋巨獣ホエール設計図.png | 1933982 | v2.1多方向図 | 閲覧済・原本未転送 |
| WH01_v22_orthographic.png | 433999 | v2.2共通縮尺技術図 | 閲覧済・原本未転送 |
| WH01_v22_制作資料.zip | 1405526 | v2.2技術プロキシ・制作資料 | 存在・容量確認、内部未取得 |
| QG2_reference_audit.jpg | 523803 | QG2横断監査（WH/FL/LGT/FX） | 閲覧済・原本未転送、共通参照 |

QG2_reference_audit(1).jpgも同容量で存在するが、元データのハッシュが取れていないため重複確定は保留する。旧WH-01原画は既存の[原画台帳](../../art-manifest.md)に従って工程10で移植する。旧版をv2.0の代わりに採用しない。

**ブロッカー：** 上記5点の原本バイト取得が拒否された。画像の閲覧はできたがPNG/JPEGのバイト列の取得・転送は未完了。ZIP内部のGLB・コード等のファイル名、サイズ、ハッシュは取得後に照合する。元のZIPやモデルを再構築して原本と称することはしない。工程03は部分完了（基準引き継ぎ・原本目録のみ）。

公開Pagesには掲載しない。公開リポジトリ内の注意書きはアクセス制限ではない。


---

## dm/episode-01/ending/art-manifest.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/art-manifest.md)

# 原画・美術台帳（2026-11-19）

> **2026-11-29**：以下は旧原画の採否・来歴の台帳。FL-01 v0.3/v0.8や旧CUT03等は空雪花の現行造形として使用しない。現行の採用原画3点は [FL-01 v0.9制作台帳](production/flower/v09/README.md) を参照。旧原画の採用履歴は削除しない。

プレイヤー閲覧禁止。生成IDは会話上の識別子であり、画像のGitHub URLではない。既存原画は美術参照、撮影用の始点・終点は撮影設計後に確定する。

| 対象 | 生成ID・ファイル名 | 状態 |
|---|---|---|
| ラフ9コマ | 954f32ea-a3a4-42fc-a8e0-3b71db31a0c8 | 旧構成参考 |
| ENV-01 | b7c76649-5864-41ab-bb99-4f853fdf0f32 | 地底湖の採用候補、冒頭画要確認 |
| WH-01 | 4db106cb-f70b-46b4-9a7f-0157a63e9160 | 採用 |
| FL-01 v0.3 | 6d5bb4fa-8bd7-43af-bc32-508af7790459 | 若い花参照。成熟・散布図は旧案 |
| LGT-01 v0.3 | b89a9a1a-34ac-445a-921e-bad802e3cddd | 採用比較画（生成IDと元ファイル名を照合済み） |
| CUT02 | 38554075-0c2c-4ccd-96dc-70c3a6fe4fcc | 採用 |
| CUT03 | e32f8725-8c12-4440-bd54-8ed58af4a22d | 採用 |
| CUT04 | ae18d28a-8a15-4e1f-adff-391eed5a4eda | 採用 |
| CUT05 | 0756edb8-89e0-492f-a666-515f8c0057fc | 採用 |
| CUT06 | 78f18738-ae02-4640-8138-be036c49693f | 採用 |
| CUT07 START | 2808f7ae-eec0-48f6-b19c-ed73d34b1182 | 採用 |
| CUT07 END | 15a21dea-1713-4122-a06e-49b8dde87e4f | 採用 |
| CUT08 v0.2 | d8f1bcbf-00df-4a2a-824f-4e18d515ae49 | 採用・本物の花弁離脱 |
| CUT09 | d91a0363-1dec-47a5-89fc-45474e7badc5 | 採用 |
| CUT10 START | 35a895ef-28ae-492a-8aa0-58aedd7089bd | 候補・退場経路の再検証 |
| CUT10 END | CUT10_終端_月光減光.png | 採用・原画bc0c56b7-36e0-4739-8a54-e17a54f335a6を局所加工 |

旧稿：FL-01初稿・v0.2、CUT03初稿、CUT07比較画3枚、CUT08初稿、CUT10背景まで変わった中間稿は撮影原画にしない。

既存ローカルアーカイブ Ruosuen_art_archive_v01.zip は29枚（採用10・候補3・美術4・旧稿等12）とmanifest.csv、contact_sheet.jpg、READMEを収録。v0.1の分類は履歴。以下のv0.2を今後の登録用分類として優先する。公開assets/ではなくDM用フォルダ内に保管する。


## 後続の制作基準（2026-11-20）

最新のO/A01/A04/A05/B/Cの採用・流用条件とQG4中間監査は[撮影用原画台帳](production/keyframes/README.md)を参照。全11カットのCAM-02 v0.3はQG3 PASS、QG4はREWORK。A01は最新母版、A04/A05は個別美術採用済みだが固定背景差分として未合格。以下のv0.2旧29枚分類はアーカイブ登録用の履歴で、現行撮影原画の確定を意味しない。

## v0.2 登録用原画一覧（2026-11-19）

作者指示：原画実体を `images/` 配下に登録する。元の解像度・PNGデータのまま保存する。会話の画像メタデータと原画アーカイブを照合し、29枚の異なる画像を確認。登録用ZIP `Ruosuen_GitHub_DM_images_v02.zip` は会話添付として作成済み。**この時点ではPNG・一覧JPEG・CSVのGitHub転送未完了。以下は登録予定パスであり、実在するGitHubファイルへのリンクではない。**

| images/ 以下の登録予定パス | 内容・注意 |
|---|---|
| adopted/CUT02_KEY_moon.png | 月 |
| adopted/CUT03_KEY_flower.png | 一輪の空雪花 |
| adopted/CUT04_KEY_water_shadow.png | 水面の影 |
| adopted/CUT05_KEY_whale_emerges.png | 浮上 |
| adopted/CUT06_KEY_eye.png | 眼差し |
| adopted/CUT07_START.png | 発光前 |
| adopted/CUT07_END.png | 発光後 |
| adopted/CUT08_KEY_petal_release.png | 花弁・果実の散布 |
| adopted/CUT09_KEY_climax.png | 黄金の逆さ雪 |
| adopted/CUT10_END_moonlight_dimmed.png | 終端の採用版（局所加工） |
| reference/WH01_whale.png | 白鯨の造形基準 |
| reference/FL01_v03_young_flower_only.png | 若い花のみ参照可 |
| reference/LGT_v03_comparison_no_moon.png | 採用月光比較 b89a9a1a-34ac-445a-921e-bad802e3cddd |
| alternate/CUT01_END_matching_source_candidate.png | 終端の編集元・冒頭比較候補 |
| alternate/CUT01_ENV_opening_candidate.png | 夜色・構図を要確認 |
| alternate/CUT10_START_departure.png | 退場Cに沿って再検討 |
| deprecated/CUT03_first_draft.png | 花接写旧稿 |
| deprecated/CUT07_split_reject01.png | 分割画 e142043d-4c2c-4d3a-ad41-ceb75e1427eb |
| deprecated/CUT07_split_reject02.png | 分割画 f12977bf-9dae-4281-9408-230bb460de18 |
| deprecated/CUT07_split_reject03.png | 分割画 206d174e-8f51-4884-973d-9f9730280bc4 |
| deprecated/CUT08_separate_wings_rejected.png | 独立翼旧案 |
| deprecated/CUT10_END_before_dim.png | 減光前の中間版 |
| deprecated/CUT10_wrong_composition_buds.png | 背景変更不採用 |
| deprecated/CUT10_wrong_composition_no_flowers.png | 背景変更不採用 |
| deprecated/FL01_older_gold_wing_design.png | 旧植物設定 |
| deprecated/FL01_older_white_wing_design.png | 旧植物設定 |
| deprecated/LGT_v01_too_bright.png | 初稿 c5db4ed4-e835-4cf2-980f-5ac19af82782、昼光に見える |
| deprecated/LGT_v02_visible_moon_comparison.png | 中間稿 86a0f0d8-e187-489c-b764-21f9fee3ed96、画面内に月 |
| deprecated/storyboard_v01_9panels.png | 旧ラフ |
| contact-sheets/contact_sheet.jpg | 全29枚一覧 |
| manifest.csv | 29枚分の相対パス・元ファイル名・生成ID・解像度・SHA-256・バイト数 |
| README.md | 画像分類、警告、リンク一覧 |

採用10・設定参照3・候補3・旧稿13。CUT01は正式画未確定。撮影設計に基づく再制作が前提で、adoptedは撮影用原画の確定を意味しない。

## 原本転送進捗（2026-11-20）

旧29枚の原本は[転送進捗台帳](images/transfer-status.md)で個別管理する。登録数・未転送数は転送進捗台帳を正本とする。現行QG4の原画と混同しない。


---

## notes/世界と街歩きの画像制作_2026-11-16.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E4%B8%96%E7%95%8C%E3%81%A8%E8%A1%97%E6%AD%A9%E3%81%8D%E3%81%AE%E7%94%BB%E5%83%8F%E5%88%B6%E4%BD%9C_2026-11-16.md)

# 世界と街歩きの新作画 — 2026-11-16

Built-in image_gen を使用。採用版は assets/ のWebP。原画は生成時の保存先に保持。建築・人物・鉱石の色・灯具の機構は構想表現であり、新しい公式設定ではない。

## stone

配信画像：`assets/reuna-story-stone.webp`

原画識別子：`exec-fdcfaf62-bf24-41d7-9148-3ea6ce323347.png`

最終プロンプト：

Use case: illustration-story. Single landscape 1536x1024 oil painting for an original European/Mediterranean fantasy world's storybook, NOT Japanese: no Japanese roofs, kimono, obi, cherry blossoms. Mana stones are rough fuel minerals used in magical tools. A stocky dwarf craftswoman in plain linen rolled sleeves and leather apron fits a small irregular subtly luminous violet-blue mineral into a BRASS AND PLAIN CERAMIC WORK LAMP. On bench one assembled warm glowing lamp and one empty lamp make purpose clear. Naturally small dwarf proportions, older confident face, believable hands. Slightly distant elf customer in plain travel clothes; window shows a stone-and-timber European river town with carts. Warm amber versus deep mineral blue, visibly brushed traditional oil on canvas, rich painterly texture, natural daylight, grounded practical craft, intimate focus on hands and tool rather than glamour portrait. No jewelry, no modern electricity, no crystal balls, no text, runes, logos, watermarks, no collage, all important content in central upper 75%, quiet lower edge. Complete single illustrated scene.

## civilization

配信画像：`assets/reuna-story-civilization.webp`

原画識別子：`exec-af388ce0-75c9-410d-a1b4-2aa423a36c98.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Before an environmental upheaval, an old thriving mana-powered civilization. Expansive sunlit surface city beside a river, great stone bridges and workshops, fantastical timber-hulled cargo ships actually flying freely above rooftops under the OPEN BLUE SKY, no balloons or propellers. Foreground ordinary dock workers carry crates of rough mana minerals and luminous lamps illuminate work. A living connected civilization, not vanished ancient ruins or science fiction. Luminous golden-age oil painting, ochre limestone, azure, warm sunlight, atmosphere and rich brush texture.

## upheaval

配信画像：`assets/reuna-story-upheaval.webp`

原画識別子：`exec-d1f13ba2-58bd-420e-a364-29432eae9ed6.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. The Great Reflow, decades of environmental change culminating in a giant geological rupture. View from a formerly busy surface harbor: one old flying wooden ship now rests supported in a dry dock, dim lamps and exhausted mineral fuel, people still working and adapting, beyond the river a huge newly opened fissure cuts a ridge and exposes layered rock and the dark mouth of a gigantic underground void. No falling flying ships, no apocalypse, no worldwide extinction, no blood. Geological wonder and a turning age. Monumental Romantic oil painting, storm slate and old gold, broken sunlight, grounded geography, no magic laser cracks.

## threshold

配信画像：`assets/reuna-story-threshold.webp`

原画識別子：`exec-822112ce-5112-47a1-95d5-891e8699f8ca.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. After a great rupture, early explorers descend a newly accessible fracture into ANCIENT underground rock. View from behind a small diverse expedition carrying ropes and lamps, foreground narrow rough human-sized rocky foothold, beyond a breathtaking immense natural cavern with old violet mineral seams, underground river and tiered cliffs, no built grand ancient civilization, no floating islands. Their lamps are tiny against geology. Old strata newly reachable. Romantic gouache and oil, mineral violet, deep blue shadow and warm lamp points, vast scale.

## underground

配信画像：`assets/reuna-story-underground.webp`

原画識別子：`exec-4e4e874f-13df-4019-a509-d34976afee46.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Human civilization adapts to the mana-rich underground. A huge timber-hulled magical cargo ship visibly floats in MID AIR inside an immense natural cavern beneath a very clear rock ceiling, turning toward a recently built stone pier bolted into rock. Several much smaller people and carved work platforms show scale. Far below a river winds through geology, sparse distant settlement lights. Old shipbuilding technology reused, high-value mineral cargo in small crates, no waterborne main ship, no sky opening, no balloons, no propellers. Luminous teal gouache, tactile paint, amber lamps.

## dualport

配信画像：`assets/reuna-story-dualport.webp`

原画識別子：`exec-b94424e8-edae-4645-b44e-b5ecd1d6f6c4.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. The growth of Ruosuen from a river trading town into a city connecting two ports. An imaginative readable oblique cross-sectional LANDSCAPE: at upper left DAYLIGHT reaches a surface river quay with waterborne grain barges, old stone town and timber warehouses; central inhabited cliff with stairs, cranes, hoists and vertical load transfer; lower right a vast covered natural cavern with a rock ceiling and an AIRBORNE wooden magical cargo ship beside a cliff-side pier. Clear continuous landform; surface water boats and underground flying ship visibly distinct. NO underground ship in open surface sky, no diagram labels. Panoramic finely detailed gouache, warm limestone and cool cavern teal, convincing functional connection but not a precise city map.

## freedom

配信画像：`assets/reuna-story-freedom.webp`

原画識別子：`exec-79fd3987-33f7-40b4-b531-de99686b3b79.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. A free trading city's remembered history. Night in an immense underground air harbor, many wooden magical ships suspended motionless in MID AIR above deep darkness beneath a rocky ceiling, tense but peaceful silence. In foreground a human woman harbor clerk with simple ledger and several working residents overlook the harbor, no king or battle. At the quay edge an ordinary worn iron anchor silhouette hints at a city's legend, no magical beams or claimed causal power. Past conflict has paused, later negotiation will establish self government. Cinematic old master oil, muted midnight indigo and many amber lanterns, dignified mystery, never show an actual god or miracle mechanism.

## tavern

配信画像：`assets/ruosuen-walk-tavern.webp`

原画識別子：`exec-a50e8574-a3e8-4a56-9d31-4f56f4d269b7.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Ruosuen city walk, an INDEPENDENT tavern near an old trading house, not a guild office. Inviting view from doorway at human eye height: warm tables where an older orc woman, halfling traveler and human buyer discuss a small wrapped specimen and a folded sketch of a route; barkeep serves supper, a returning wet-cloaked dragonborn relaxes. Through an open side window see a separate bustling stone commercial house and market stalls, making the trading house and tavern distinct. Transparent watercolor on textured paper, warm amber, earthy red, twilight blue, lively believable social life, no identical heroic party posing, no quest board lettering, no paperwork bureaucracy dominating.

## maps

配信画像：`assets/ruosuen-walk-maps.webp`

原画識別子：`exec-6bf7a702-c296-4a0f-bb2b-ef53cd6ecbe3.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Seled Royal Cartographic Institute in a trading city whose former kingdom has fallen. Shared large worn mapping table: dragonborn surveyor unrolls a muddy field sketch, elderly elf compares it with an extensive unfinished underground map, young gnome uses dividers. Surveying rods, rope, archival map drawers, patched old stone windows, a weathered crown ornament quietly survives in the architecture. Show knowledge handed down and active measurement, no current monarch, no magical map UI, no readable letters or national flags. Beautiful copperplate etching with delicate hand-applied blue-gray and ochre watercolor, fine lines, tactile paper, bright work surface, distinct hands and instruments.

## shipyard

配信画像：`assets/ruosuen-walk-shipyard.webp`

原画識別子：`exec-dfce5c63-0f59-4bd1-81da-9534c44bea14.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Sokozora underground shipyard. Under a huge rock ceiling, a large partially built timber magical ship suspended in construction scaffolds and ropes, hull ribs exposed, a dwarf shipwright and tall goliath fit a curved beam together while halfling worker carries tools; farther away one completed ship is clearly floating in MID AIR inside the cavern. No water under construction ship, no balloons, no propellers, no surface sky; hand craftsmanship instead of steampunk machinery. Rich opaque teal gouache, amber lamps, expressive brushwork, immense roof, people actively building rather than posed.

## tower

配信画像：`assets/ruosuen-walk-tower.webp`

原画識別子：`exec-64cc0055-73f9-4acd-9d17-9efbe14469bb.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Garan, the inverse tower of magical education and research. A stone tower starts at a rocky ledge and extends DOWNWARD into a vast subterranean void, receding several stories beneath the viewers, clearly attached at its TOP, no upright spire skyline. Eye-level foreground open scholarly gallery with human and tiefling students comparing a strange geological sample and notes beside an older tutor; beyond the balustrade the inverse tower descends into dark cool haze, rooms and bridges lit sparsely. The tower's deepest end is unseen, not a revealed secret. Imaginative ink and luminous gouache concept painting, blue-violet, weathered stone, warm study lamps, grounded scale.

## church

配信画像：`assets/ruosuen-walk-church.webp`

原画識別子：`exec-ce9e9577-1597-4248-add0-3c3bdade6afd.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Seiro Church, a lived faith seeking a lost subterranean pilgrimage route. At an old stone church's threshold overlooking the descending cave path, an elderly halfling pilgrim shows a worn fragmentary route sketch to a young dragonborn traveler; human companion checks walking staff and provisions; inside a few quiet people rest or pray. Path fragments and many generations of journeys suggested by worn steps, simple lamps and cloth. No objectively visible god, no divine apparition or Christian cross or modern religious emblem, no miracle, no known final destination. Silver-gray and soft lilac oil painting, pearl daylight at doorway and amber interior, contemplative human warmth, textured brushwork.

## workshop

配信画像：`assets/ruosuen-walk-workshop.webp`

原画識別子：`exec-7d368181-7a76-48bb-a76c-0e4d620efeb3.png`

最終プロンプト：

Use case: illustration-story. One finished landscape 1536x1024 painting, a single unframed scene for a fantasy story website. No text, lettering, labels, logos, watermarks, panels or montage. Grounded high fantasy in an original diverse D&D world, European and Mediterranean stone and timber architecture, NOT Japanese architecture, no kimono, no modern technology. Art is imaginative concept expression, not an exact map. Strong storytelling, tiny humans alongside elves, dwarves, halflings, dragonborn and tieflings where appropriate, naturally integrated people with distinct ages and body types. Keep focal storytelling central and above lower quarter so web captions can sit below it. Shinsei mana-stone workshop, specialist appraisal and processing of FUEL MINERALS, not gemstone jewelry. Close but spacious craftsman's bench: tiefling appraiser with short curved horns checks rough cloudy blue-violet mineral against lamplight with a lens, a dwarf colleague carefully cuts an irregular sample, a dragonborn carrier waits with a battered practical sample case. Sorted rough fragments, ceramic dishes, lens, simple scales, extraction tools, used lamp housings make industrial purpose readable. Neither souls trapped in crystals nor magic multiplication. Rich hand-painted concept art, deep blue, warm copper and neutral stone, natural light, people absorbed in specific skilled work.



---

## notes/世界を知る_四場面の画像制作_2026-11-16.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E4%B8%96%E7%95%8C%E3%82%92%E7%9F%A5%E3%82%8B_%E5%9B%9B%E5%A0%B4%E9%9D%A2%E3%81%AE%E7%94%BB%E5%83%8F%E5%88%B6%E4%BD%9C_2026-11-16.md)

# 世界を知る — 四場面への再構成（2026-11-16）

内蔵 image_gen を使用。第一景は既存絵を過去の色調へ編集、第二景は同じ文明の港を大転流後へ再構成、第三景は新作。第四景は現在を描く既存の `assets/ruosuen-street-night-oil.webp` を使用。過去を示す彩度調整は画像自体に施し、拡大表示でも同じ表現になる。旧画像は保持する。

## civilization-past

保存画像：`assets/reuna-history-civilization-past.webp`

原画識別子：`exec-1e4017d2-d859-420a-b715-6f46af742f06.png`

入力画像：`assets/reuna-story-civilization.webp`

最終プロンプト：

Use case: lighting-weather / historical illustration edit. Edit the supplied fantasy civilization painting. Preserve its composition, architecture, river, flying magical wooden ships, mineral fuel lamps, people, and clear sense of prosperity. CHANGE THE HISTORICAL COLOR TREATMENT decisively: visibly low saturation, aged limestone, faded blue-gray sky, muted ochre and old warm silver, like a beautifully preserved historical oil painting in a chronicle. Reduce the original bright blues, purple crystals and red clothes enough that it unmistakably reads as the PAST, while retaining light, readable details and the warmth and abundance of a thriving civilization. Not pure grayscale and not heavy brown sepia; subtle pigment remains. No dark vignette, no paper border, no fake cracks, no text, date, caption or watermark. Landscape 1536x1024. Produce the entire picture.

## reflow

保存画像：`assets/reuna-history-reflow.webp`

原画識別子：`exec-0ebc1ae3-f511-4d02-ad8e-ea4c1d5e58a9.png`

入力画像：`assets/reuna-story-civilization.webp`

最終プロンプト：

Use case: illustration-story, create the AFTER counterpart to the supplied prosperous mana-powered civilization painting. Same original European/Mediterranean fantasy world, similar river harbor and recognizable stone towers and bridge, but after DECADES of the Great Reflow: the ground's mana and mineral fuel supply have dwindled, the society's old certainty has been lost. Main focal silhouette is a great magical wooden cargo ship now utterly GROUNDED in a strong timber cradle on the old elevated airship quay, sails furled and rigging slack. A second grounded hull far behind; no ships flying in the sky. Grand empty aerial landing platforms dominate an immense gray sky; former magical street lamps are cold and unlit. A few human, dwarf and dragonborn workers unload practical supplies onto small river boats and carts. Distant slopes have slipped and old stonework is weathered and repaired. People adapt and continue working, but the loss of the old civilization's power is tangible and monumental. This is a civilization-wide, slow historical turning, not a single explosion and not the extinction of all people. Painting composed around the enormous now-useless ship, deserted height, and tiny living people, with a clear bold focal image, not a busy collection of unrelated props. Restrained nearly monochrome slate gray, faded ochre, old silver, washed-out sky; traditional Romantic oil painting, rich visible brushwork, impressive cinematic scale. Not black, retain readable lights and shadows. NO major abyss fissure here (that is the next picture), NO fire apocalypse, meteors, laser cracks, falling airships, blood, Japanese buildings, steampunk balloons, propellers, text, dates, logos or watermark. A complete landscape 1536x1024.

## fracture

保存画像：`assets/reuna-history-fracture.webp`

原画識別子：`exec-91d2d75a-e6ba-4fab-ab90-f5f0f8b2d174.png`

最終プロンプト：

Use case: illustration-story. Create the central monumental painting for a fantasy world history page: THE GREAT RUPTURE AND THE SMALL RIVER PORT THAT WILL BECOME RUOSUEN. Single wide landscape 1536x1024, traditional Romantic geological oil painting, tangible brushwork and atmospheric depth. Elevated oblique view across a lived-in river valley AFTER an immense earthquake. A truly colossal natural geological fissure opens through the rock, high layered cliffs plunge into dark ancient caverns and the underground depths stretch far beyond sight. This giant opening is the MAIN SUBJECT, dramatically dwarfing everything humans built. At the upper LEFT EDGE on intact stable terrain, the broad surface river bends past a VERY SMALL humble medieval stone-and-timber river quay settlement with a handful of warehouses and tiny waterborne barges; clearly near the fissure but NOT a whole mature fantastical metropolis, no modern cliff city and no bridges spanning the new chasm. Tiny people with lamps on a safe rocky lookout establish scale and awareness of the new underground world. The river continues on the surface, not wholly swallowed into a waterfall. Visible rock strata, newly exposed old voids, imperfect scarred terrain; no giant carved ruins and no civilization that just spawned underground. This is the historical aftermath and the opening of possible paths, not an earthquake action scene. Historical low-saturation ash-gray and faded ochre surface, old silver light from sky, slight subtle mineral violet and cool blue deep within the opening guide the eye toward the unknown. Keep color very restrained so a later fully saturated present-day city image will contrast strongly. Awe and possibility amid world-changing geology. No divine beings, glowing magic fault lines, flames, ship in open sky, labels, text, maps, inset panels, watermark. Geography is an evocative concept illustration, not an exact city map.



---

## notes/都市の昼夜対_画像制作_2026-11-16.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E9%83%BD%E5%B8%82%E3%81%AE%E6%98%BC%E5%A4%9C%E5%AF%BE_%E7%94%BB%E5%83%8F%E5%88%B6%E4%BD%9C_2026-11-16.md)

# 大断裂の谷と街 — 昼夜対の画像制作

2026-11-16。作者の指示に基づき、組み込みのimage_genで制作。原画は生成時の作業領域に保持し、Pagesには元の色と寸法を保ったWebPを配信する。建築・旗・人物・精密な街区配置は絵づくりの表現であり、未決の世界設定を採用する記録ではない。

## 夜景

- 配信：`assets/ruosuen-street-night-oil.webp`（1672×941）
- 原画：`/workspace/generated_images/exec-caa5bb53-398d-4c3c-b7b2-3717d342960f.png`
- 参照：変更前の`assets/ruosuen-street-night-oil.webp`。従来版はGit履歴に残る。
- 制作指示の要旨：近景の商店と街路、中央から右奥へ続く石橋、大断裂の谷、重なる街並みの構図を維持。川港は描かない。露出した発光結晶を自然な岩肌に置換し、灯具も結晶形状を避ける。巨大王城を個別の商業・公共・居住建築が集まる街区へ変更。均一な白い建築、丸屋根、反復する尖塔を避け、多世代の石積み、漆喰、木造の増築、屋根に変化をつける。商店、酒場、工房、荷車、荷運び、住民、旅人を、月光と暖かな灯りの幻想画として描く。

## 昼景

- 配信：`assets/reuna-turn-10.webp`（1672×941）
- 原画：`/workspace/generated_images/exec-32137d42-6090-429a-a7f2-3e25187bc9fa.png`
- 参照：上記の修正後の夜景原画。
- 制作指示の要旨：同じ現在の都市、同じ視点を日中へ描き直す。商店の看板、日除け、旗、橋のアーチ、岩壁、高台の建物、荷揚げ設備の配置を保持。月を除き、青空と自然な日光、陰影で建物と地質の質感を見せる。灯具は消灯し、街路には日中の人と荷車の往来を描く。河港、飛行船、王宮、結晶は追加しない。別の歴史時代や朝夕にはしない。

圧縮はPillowのWebP、quality=90・method=6。原画の切り抜き、拡縮、色フィルターによる昼夜変換は行っていない。冒頭と世界史最終景のほか、同じ夜景を参照する既存の街角資料にも差し替えが反映される。


---

## notes/npcs/bell-tucker-player-art-20261125.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/npcs/bell-tucker-player-art-20261125.md)

# ベルとタッカー — プレイヤー向けNPC紹介画（2026-11-25）

**状態：新規制作・作者レビュー待ち。** 2026-11-20に承認された[キャラクターシート](../../world/npcs/art/README.md)を踏まえ、プレイヤー配布用に制作した別構図。キャラクターの容姿・時計・衣装の基準は従来の承認済みシートと人物票を優先する。

![プレイヤー向けベルとタッカー](../../assets/npc-bell-tucker-player-20261125.webp)

- 画像配置：`assets/npc-bell-tucker-player-20261125.webp`
- 用途：[キャラクター作成ガイド](../../players/キャラクター作成ガイド.md)内の紹介画
- 生成日：2026-11-25
- 生成ID：`cbb0d1cb-f2a4-46bb-bdd9-3b32df843e78`
- データ：1536 × 1024 px。WebP（品質95）。生成PNGは会話内原本。
- 意図：小柄なベルは時計を見て焦り、背の高いタッカーは同型の時計を余裕をもって眺める。配達鞄・手帳・衣装で職能と対比を示す。
- 注意：背景の建築・街区・掲示の内容、時計の装飾の由来、細かな衣装の意匠は新たな世界設定として確定しない。


---

## notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)

# ルオスエン地方地図 — 第一ラフ作図仕様（2026-11-22）

> 状態：**作図用の検討資料**。作者が既に合意した地理骨格と、配置未決の作画提案を明確に区別する。ここに書かれた仮配置・仮称・距離は世界設定として確定しない。
>
> 正本：採用済みの地理骨格は `world/02_マナ・魔石・迷宮と社会.md`、関連する都市・組織・歴史は `world/01_世界の骨格.md`、`world/05_ルオスエンの主要組織.md` を優先。今回の文章は地図制作者向けに再編した指示書であり、二つ目の世界設定正本ではない。
>
> このリポジトリはPublic。プレイヤーに公開する資料はPagesに選別して掲載する。地下の未公開詳細や第一話の地底湖の正確な位置を広域公開地図で開示しない。

## 1. 地図の役割と縮尺

- **関東地方程度の広さ**を俯瞰する広域の地勢・交易地図。東西約220km・南北約180kmは以前の検討で挙がった**仮寸法**であり、厳密な縮尺は未決。
- 中心都市は自由迷宮都市**ルオスエン（Ruosuen）**。周辺には山地・丘陵、森林、河川、平野、農村・地方都市、街道、南方の海岸を配置する。
- 地理的な説得力と、**「大断裂以前から続く普通の暮らし」と「大断裂が開いた新しい地下世界」**の対比を表現する。
- 地方全体の地図と都市の詳細図を混同しない。地図内の巨大橋や高塔は広域縮尺では**誇張した地図記号／挿絵**として扱う。

## 2. 大地形の骨格【作者合意】

1. **大断裂**は地図の中央近くを概ね南北に延びる。ルオスエンはその**比較的南側**に位置し、東西両岸に市街がある。
2. **北方**では大断裂が地方地図の上端を越えてなお遠く伸びる。地図の中で無理に終端を描かない。単純な定規直線ではなく、岩壁の屈曲、複雑な谷の縁を持たせる。
3. **南方**では都市からさほど遠くない範囲で、断裂がしだいに**浅く狭く**なり、最終的には東西の地面がつながる。終端周辺には局所的な崖・崩落地が残り得る。**断裂は海に達しない。** 正確な距離は未決。
4. 西から流れ込む**大河**はルオスエンの近郊で分岐する。**水運に使う流れ**は南へ曲がり、河口港を経て海へ注ぐ。**もう一方の流れ**は裂谷の縁から滝となって落下する。分岐の詳細・落水後の地下水系・流量は未決。
5. 地上の河港は**ルオスエン**にある。ルオスエンを海港にしない。海運と外部交易の河口港は南方に別途置く。

## 3. ルオスエンの都市景観【作者合意＋配置提案】

- 大断裂の**両岸に密集した屋根群**。崖上に石造建築、谷を結ぶ**複数の巨大な石造アーチ橋**。橋の正確な数・位置・名称は未決（作画上は3〜4本を目安にしてよい）。
- 地表側に河港と旧市街、断裂側に地下交易・荷役・昇降設備と関連街区がある。地表の大河と地下の魔導船空中港は**同じ高度に描かない**。
- **西岸に旧河港・古い市街、東岸に比較的新しい工房街と摩天楼**を置く配置が、直近の議論で作者に承認された**第一案**。厳密な街区境界や建造年代までは未決。
- **摩天楼**は魔石鑑定・加工、魔導具開発を担う経済・合理主義的な技術組織の象徴。東岸の高所に、市街から際立って高く、**天を目指す建築**として描く。周辺に荷役や工房の気配があってよい。
- **伽藍の塔**は地表から地下へ伸び続ける**逆さの塔**。摩天楼との象徴的対比（上へ／下へ）は重要だが、地上の摩天楼と同様の高塔として描かない。地上地図では場所を示す記号とし、地下形状は別図や断面図で見せる。
- 摩天楼の建築様式、絶対高さ、現在も増築中か、両塔の正確な対向位置は未決。公開挿絵に足場の描写があるが、恒久的な増築制度を新たに確定しない。

## 4. 周辺地形とランドマーク【配置候補／未決を含む】

### 北〜北東
- 大断裂は北の地図外へ続く。都市近傍を離れるほど自然の断崖と険しい地形が目立つ。
- **古きエルフの森**の地上に残った部分を置く有力案。大断裂で**森の一画・集落・岩盤ごと地下へ沈んだ**クェンサ成立史と対応させる。地上の森が不自然に欠けた輪郭を持つ景観は有力な美術案だが、地表の正確な欠損形状、地下の沈降先、森の地理的位置は未決。
- **北方の断裂調査所・王立地図院の測量標識**は新規候補であり、実在未確定。王立地図院の「灯守」が道を拓く理念との接続を検討できるが、現行の灯守の主な職域は地下。

### 西〜北西
- 大河の水源を支える**山地・丘陵**、支流、渓流、谷あいの村を配置する案。
- **旧セレド街道**を西からルオスエンへ通す。セレド王国時代の石橋、道標、関所・砦跡はランドマークの提案であり、所在地・実在は未決。
- ルオスエンよりも古い、王国時代からの地方町を一つ置く案。旧王国の首都や王城をこの地域に確定しない。

### 西〜南西・南
- 大河沿いに平野、麦畑、果樹園、農村、市場町を置き、ルオスエンに食料・木材・日用品を供給する現実的な後背地を示す。
- 大河の南流は舟運可能な幹線として描く。蛇行、支流、橋などで交通の説得力を出す。
- 南へ進むと大断裂の終端が現れ、東西の陸地がつながる。その周辺は橋を使わずに断裂を迂回する交通の候補地。宿場や南回り街道の実在は未決。
- 南方には**河口港と海**。海岸は地図の下方／南東端の一部に見える程度でもよい。ルオスエンとの距離、河口地形、河口港名は未決。

### 地表と地下の接点
- 大断裂に伴う**天窓**、地上から地下を望む箇所は存在し得るが、常に安全な出入口ではない。第一ラフでは1〜2か所の控えめな印で十分。
- 地下空中港、星路の聖跡、地下に沈んだエルフの森、第一話の地底湖・年渡の鯨の舞台などは、**地上の地方地図に正確な位置を描かない**。必要なら地下地図・DM用地図に分ける。

## 5. 交通路【既存事実と候補の区別】

- **地上の河川航路**：西の大河→ルオスエン河港→南方の河口港→海。既存の地上物流設定に対応。
- **西側の幹線街道**：旧セレド方面との接続を表現する提案。細部は未決。
- **南方街道**：平野・農村・市場町を経て河口港へ向かう提案。
- **北の断裂縁沿いの道**：調査・探索に使われる経路の候補。全線が整備済みであるとは描かない。
- **南端の迂回陸路**：断裂が閉じる場所で東西を結ぶ候補。通行の難易度は未決。
- 地下の高マナ空洞を通る**魔導船航路**は、地上の船や空を飛ぶ船として描かず、別地図で示す。

## 6. 作図時の情報の優先順位

**最優先／地図の骨格**
1. 南北の大断裂（北端は地図外、南端は都市より少し南で閉じる）
2. 両岸にまたがるルオスエン（密集屋根、崖、複数の巨大アーチ橋）
3. 西から来る大河と分岐（南方の舟運と断裂への滝）
4. 東岸の摩天楼
5. 南方の河口港と、海へ達する河川

**第二優先／地方の生活と歴史**
6. 古い森と沈降の痕跡（位置は仮）
7. 西〜北西の山地と支流
8. 農村地帯、地方町、街道
9. 旧セレド街道・遺構（存在を確定せず候補として）

**第三優先／地図を賑わせる小さな要素**
10. 測量拠点、巡礼宿、湖沼、峠、砦、農村の橋等（描画候補であり未決）

## 7. 描き方・禁止事項

### 地図内の文字表記【2026-11-22 作者指定・厳守】

- **地図上で文字によって表示する地名は、ルオスエンの `Ruosuen` ただ一つとする。**
- **地図に現れる文字はすべて英語（ラテンアルファベット）とし、日本語・漢字・仮名は一切入れない。**
- **大断裂、河川、滝、港町、森、摩天楼、伽藍の塔、街道、山脈、砦などには文字ラベルを付けない。** それぞれの違いは地形・建造物の造形・記号によって表現する。
- 地図内のタイトル、説明文、注釈、地名一覧、凡例の文字なども初稿では入れない。方位を示すなら文字を使わない方位記号で表す。
- `Ruosuen` は都市を正しく指す位置に、一度だけ、読みやすく記載する。ほかの場所に同じ名称を重ねたり、別綴りにしたりしない。
- これらは**画像そのものに表示する文字のルール**。制作指示書・検討資料の日本語は維持してよい。

- 地勢図と古典的な手描きファンタジー地図の中間。地形は読めるように、都市は象徴的なスカイラインで。
- ルオスエンが最も目立つが、摩天楼だけを巨大化し過ぎて街の両岸・橋・河川を隠さない。
- **南方まで大断裂を引っ張らない。断裂を海につなげない。**
- 西からの大河の**航行可能な南流を途切れさせない**。全量が大断裂に落ちる図にしない。
- 山・森・町をすべて大断裂由来の不思議な場所にはしない。普通の地上の生活圏が成立していることが重要。
- 地上で日常的に多数の魔導船が飛ぶ絵にはしない。現在の魔導船運航は高マナの**地下**に依存する。
- 五大国の国境、旧王国の現存、地上の天然高純度魔石鉱山等は根拠なく描かない。
- **表示する地名は `Ruosuen` のみ**。`Great Rift`、`Matenro` 等を含め、それ以外の地名・施設名・地形名は英語でも日本語でも記載しない。
- 第一話のDM専用の結末や地下湖の所在地は描き込まない。

## 8. 未決の検討順

1. ルオスエンから**断裂南端までの距離**と南端の地形。
2. 大河の分岐点・河港・滝・都市中心の相対位置と、舟運に必要な水量。
3. 摩天楼の絶対位置・塔の外形・竣工／建設継続状態と、伽藍の塔の地上側施設。
4. 古い森の位置と、断裂によって沈んだ区画の地上側の痕跡。
5. 主要街道・地方町・河口港の配置、人口圏と政治帰属。
6. 地図の正式な縮尺・他の地名の設定。**第一ラフ画像内の表示名は `Ruosuen` のみ**で固定し、その他の地名は設定が決まっても初稿ではラベルにしない。

## 9. 一文の画面指示

**北へ地方地図の外まで続く巨大な大断裂。その比較的南寄りで両岸に密集して栄える自由迷宮都市ルオスエンと、谷を渡す数本の壮大なアーチ橋。東岸の屋根群から天へ突き出す摩天楼。西から流れる大河は近郊で分岐し、一筋は大断裂へ滝となって落ち、主要な流れは南の平野と河口港を経て海へ向かう。断裂は都市の少し南で浅く狭まり、海に達する前に地面が閉じる。周囲には古い森、王国時代から続く道、農村、山地、生活する町々が広がる。**


