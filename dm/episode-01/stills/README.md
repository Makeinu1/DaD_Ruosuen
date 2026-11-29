# E01-08A 投影静止画制作ハブ
> DM専用・SPOILER WARNING。Public GitHubでありアクセス制御ではない。Pages・プレイヤー向けAIの導線には追加しない。
2026-11-29 v0.5／A00制作基盤・A11群衆美術の文章統合を作者了承。A11は18点の作業参照を暫定採用、軽量WebP23点はGitHub登録・再取得照合済み。投影原画の採用・A08の美術v1確定は別工程。

## 読む順番
1. [style.md](style.md) — 変更してはいけない画風・色・構図・投影規約。
2. [asset-register.json](asset-register.json) — 素材と状態の唯一の正本（シーン指示、参照、表示条件、採用、原本とSHA-256も保持）。
3. [scene-briefs.md](scene-briefs.md) — 台帳の人間向け作画指示一覧。初期スナップショット。改訂時は台帳から同期生成する。
4. [production-tasks.md](production-tasks.md) — 依存関係、担当、品質ゲート、承認フロー。
5. [environment-bible.md](environment-bible.md) / [JSON正本](environment-bible.json) — 9場所・17共通部品の固定案、可変条件、設定画の指示。
6. [visual-development.md](visual-development.md) — 画風選択・基準原画5枚・001の構図候補・レビュー契約。
7. [crowd-bible.md](crowd-bible.md) / [JSON正本](crowd-bible.json) — 28外見枠・9職業系統27パターン・組織別対応・18点の作業参照（A11）。
8. [reference-manifest.json](reference-manifest.json) — 軽量参照画のSHA-256と転送状態。実体は [references/](references/) に収録。
9. [review-and-cues.md](review-and-cues.md) — 卓上キュー、レビュー票、原本移管、投影テスト。

目的は第一話の体験を強めること。紙の探索地図・戦闘マップ・動くNPC・映像・カードは別工程。画像を増やしても卓上の切替を強制しない。
参照基準: main `434b17847b78c953703fcd175d9d853f5efa307a`（2026-11-28）。[世界規約](../../../WORLD_POLICY.md)、[既存美術規約](../../../DESIGN.md)、[第一話](../README.md)、[導入](../e01-04-town-preparation-v01.md)、[街道](../road-encounters.md)、[洞窟](../cave-dungeon-v01.md)、[湖](../lake-exploration-v01.md)、[鯨](../e01-06-whale-rulings-v01.md)、[終幕](../epilogue-v01.md)、[花](../ending/flower.md)、[映像現行入口](../ending/current/README.md)、[地下地理](../../../world/underground/README.md)。

ターミナル現行正本（v0.5）：[world/underground/terminal-geography.md](../../../world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](../terminal-art-handoff.md)。素材ID・総数は維持、023の順を65へ変更。

## 台帳の見方
27素材枠（新規25・差分2）。作者指定により、既存画・映像フレームを直接投影する流用は廃止し、旧素材は参照専用とする。同じ画像を別用途で使う場合もIDは安定させる。直前の会話で合意した001〜022を維持し、補完023〜027を追番。投影順はIDでなく order。P0=体験の核、P1=場面を補強、P2=時間があれば。採用・登録・実機検証は個別に管理する。
湖関連010〜015および026はE01-09→E01-02の確定待ち。Cの照射前後は014/026、Bの前後は012/013。016は帰還の時刻と整合する新規画。001のチャット試作は[作業参照](references/E01-ST-001-draft.webp)として収録。旧試作は参照専用。001-r04を作者採用。既存画像自体の公開採用と、今回の投影採用は別。
状態: planned / candidate / draft-unregistered / blocked / in-review / approved / transferred / projection-verified / retired。approvalは pending/approved/rejected。原本・派生・ハッシュが未登録の間はnull。採用後に実体を確認して更新する。

## 素材台帳（現行）
正本JSONに変更を加えたらこの表とscene-briefs.mdを同期。順番は実際のプレイによって省略・再表示可。

|ID|順|場面|優先|制作種別|状態|採用|
|---|---:|---|---|---|---|---|
|E01-ST-001|10|年の瀬のルオスエン|P0|new|approved|approved|
|E01-ST-002|20|モグラの寝床 内観|P0|new|planned|pending|
|E01-ST-019|30|王立地図院 内部全景|P1|new|planned|pending|
|E01-ST-020|31|地図院 閲覧・作業空間|P1|new|planned|pending|
|E01-ST-021|40|伽藍の塔 導入景|P1|new|planned|pending|
|E01-ST-022|41|伽藍の塔 研究・閲覧室|P1|new|planned|pending|
|E01-ST-027|50|年末市場|P2|new|planned|pending|
|E01-ST-003|60|HOME 地下への降下|P0|new|candidate|pending|
|E01-ST-023|65|ファーストライト大空洞|P0|new|candidate|pending|
|E01-ST-024|70|ターミナル 活動圏|P1|new|candidate|pending|
|E01-ST-004|80|GATE 探索の出入口|P0|new|planned|pending|
|E01-ST-005|100|アルデン大街道 R3|P0|new|approved|approved|
|E01-ST-006|110|R65 前半 人通りの減少|P0|new|approved|approved|
|E01-ST-025|120|R65 後半 文明の外縁|P0|new|approved|approved|
|E01-ST-007|130|未整備横道の先の洞窟入口|P0|new|approved|approved|
|E01-ST-008|140|洞窟内の狭い接近通路|P0|new|blocked|pending|
|E01-ST-009|150|はぐれ狼の棲む広間|P1|new|blocked|pending|
|E01-ST-010|160|地底湖 到着時全景|P0|new|blocked|pending|
|E01-ST-011|170|A 最初の一輪|P0|new|blocked|pending|
|E01-ST-012|180|B 閉じた蕾|P0|new|blocked|pending|
|E01-ST-013|190|B 同構図の開花後|P0|delta|blocked|pending|
|E01-ST-014|200|C 月光が届く直前|P0|new|blocked|pending|
|E01-ST-026|210|C 月光で開いた若齢花|P0|delta|blocked|pending|
|E01-ST-015|220|鯨が去った後の湖|P0|new|blocked|pending|
|E01-ST-016|230|地上への帰還|P1|new|planned|pending|
|E01-ST-017|240|ラウルの製本工房兼自宅|P0|new|approved|approved|
|E01-ST-018|250|花便りの作業机|P2|new|planned|pending|

## 2026-11-29 美術開発の区切り
A11の詳細な採用判断と差戻し箇所は [群衆美術バイブルの最終節](crowd-bible.md) を参照。都市景観の試作5点とA11の作業参照18点を [references/](references/) に収録。[reference-manifest.json](reference-manifest.json) に再取得照合済みのSHA-256を記録。最新の花の設定は [FL-01 v0.9](../ending/flower.md) を優先し、湖7枠の依存待ちは維持。次はA01の構図比較と基準原画候補001→002→023→005→017、A08へ。

## 2026-11-29 地下交通美術開発

[地下交通美術設定](underground-transport-bible.md)にA03の制作記録を集約。PORT単独全景と地下側GATEの青白いランタン版は作者採用。ターミナル全景 [UG-TERMINAL-01-r01](references/UG-TERMINAL-01-r01.webp) は空間設定の候補、[E01-ST-023-draft](references/E01-ST-023-draft.webp) と [E01-ST-024-draft](references/E01-ST-024-draft.webp) は投影候補。A08の画風確認・投影機での実機確認と、E01-ST-003／004の原画制作は後続。

[参照画転送台帳](reference-manifest.json)に軽量WebP40点を収録。B-02・C-02・C-03の採用造形も原寸WebPに軽量化して登録済み。C-04白鳥型は不採用。

A04のR3は、茶褐色の苔、点在する光苔、敷石補修、局所灯を示す[A04-R3-r01](references/A04-R3-r01.webp)を作者採用。E01-ST-005の投影原画とは別の作画参照。

ターミナルと街道の採用参照・区間差・一枚ずつの制作入口は[投影制作への引き継ぎ](../terminal-art-handoff.md#地下交通街道の投影制作への引き継ぎ)を参照。

## 2026-11-30 投影原画第1便
[制作判断・カメラ・継承事項・残課題](reviews/batch01-20261130.md)／[原本・軽量版台帳](projection-manifest-batch01.json)。作者採用6枚、003候補1枚。WebP登録予定の7枚はローカル復号・Git Blob SHA一致、remote raw復号は未検証。原本PNGは別ZIP、実機投影未確認。002別チーム、008/009洞窟造形待ち、湖7枚待ち、018後回し。003採用判断は未決。023は第2便参照。A08の基準5枚の最終比較は未完。

## 2026-11-30 投影原画第2便（023）
[縦スクロール設計・原画採否](reviews/023-scroll-20261130.md)／[三原画の転送台帳](projection-manifest-023.json)。A/B採用、C仮決定。023は1投影枠のまま、三原画の合成・スクロール試作・最終採用・実機確認は未完。旧023候補は履歴参照。003は別の未採用候補。
