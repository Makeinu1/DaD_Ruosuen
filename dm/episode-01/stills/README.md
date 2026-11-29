# E01-08A 投影静止画制作ハブ
> DM専用・SPOILER WARNING。Public GitHubでありアクセス制御ではない。Pages・プレイヤー向けAIの導線には追加しない。
2026-11-28 v0.4／作者合意の制作対象を整理した設計案。今回のタスクは **E01-08A-A00（制作仕様・管理基盤の登録）**。本PRのマージ・基準原画採用は別の作者判断。新規画像制作は本PRの対象外。

## 読む順番
1. [style.md](style.md) — 変更してはいけない画風・色・構図・投影規約。
2. [asset-register.json](asset-register.json) — 素材と状態の唯一の正本（シーン指示、参照、表示条件、採用、原本とSHA-256も保持）。
3. [scene-briefs.md](scene-briefs.md) — 台帳の人間向け作画指示一覧。初期スナップショット。改訂時は台帳から同期生成する。
4. [production-tasks.md](production-tasks.md) — 依存関係、担当、品質ゲート、承認フロー。
5. [environment-bible.md](environment-bible.md) / [JSON正本](environment-bible.json) — 9場所・17共通部品の固定案、可変条件、設定画の指示。
6. [visual-development.md](visual-development.md) — 画風選択・基準原画5枚・001の構図候補・レビュー契約。
7. [crowd-bible.md](crowd-bible.md) / [JSON正本](crowd-bible.json) — 28外見枠・8種族/群衆設定画・場面別キャスト案（A11）。
8. [reference-manifest.json](reference-manifest.json) — 23点の軽量参照画の予定ファイル・SHA-256（ローカル検証済、GitHub画像転送待ち）。
9. [review-and-cues.md](review-and-cues.md) — 卓上キュー、レビュー票、原本移管、投影テスト。

目的は第一話の体験を強めること。紙の探索地図・戦闘マップ・動くNPC・映像・カードは別工程。画像を増やしても卓上の切替を強制しない。
参照基準: main `434b17847b78c953703fcd175d9d853f5efa307a`（2026-11-28）。[世界規約](../../../WORLD_POLICY.md)、[既存美術規約](../../../DESIGN.md)、[第一話](../README.md)、[導入](../e01-04-town-preparation-v01.md)、[街道](../road-encounters.md)、[洞窟](../cave-dungeon-v01.md)、[湖](../lake-exploration-v01.md)、[鯨](../e01-06-whale-rulings-v01.md)、[終幕](../epilogue-v01.md)、[花](../ending/flower.md)、[映像現行入口](../ending/current/README.md)、[地下地理](../../../world/underground/README.md)。

ターミナル最新正本（PR #69）：[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/8899462088c7d6cd2b0924567c60ab98c1f30653/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/8899462088c7d6cd2b0924567c60ab98c1f30653/dm/episode-01/terminal-art-handoff.md)。素材ID・総数は維持、023の順を65へ変更。

## 台帳の見方
27素材枠（新規25・差分2）。作者指定により、既存画・映像フレームを直接投影する流用は廃止し、旧素材は参照専用とする。同じ画像を別用途で使う場合もIDは安定させる。直前の会話で合意した001〜022を維持し、補完023〜027を追番。投影順はIDでなく order。P0=体験の核、P1=場面を補強、P2=時間があれば。いずれも採用前。
湖関連010〜015および026はE01-09→E01-02の確定待ち。Cの照射前後は014/026、Bの前後は012/013。016は帰還の時刻と整合する新規画。001のチャット試作は未登録・未採用。既存画像自体の公開採用と、今回の投影採用は別。
状態: planned / candidate / draft-unregistered / blocked / in-review / approved / transferred / projection-verified / retired。approvalは pending/approved/rejected。原本・派生・ハッシュが未登録の間はnull。採用後に実体を確認して更新する。

## 素材台帳（初期スナップショット）
正本JSONに変更を加えたらこの表とscene-briefs.mdを同期。順番は実際のプレイによって省略・再表示可。

|ID|順|場面|優先|制作種別|状態|採用|
|---|---:|---|---|---|---|---|
|E01-ST-001|10|年の瀬のルオスエン|P0|new|draft-unregistered|pending|
|E01-ST-002|20|モグラの寝床 内観|P0|new|planned|pending|
|E01-ST-019|30|王立地図院 内部全景|P1|new|planned|pending|
|E01-ST-020|31|地図院 閲覧・作業空間|P1|new|planned|pending|
|E01-ST-021|40|伽藍の塔 導入景|P1|new|planned|pending|
|E01-ST-022|41|伽藍の塔 研究・閲覧室|P1|new|planned|pending|
|E01-ST-027|50|年末市場|P2|new|planned|pending|
|E01-ST-003|60|HOME 地下への降下|P0|new|planned|pending|
|E01-ST-023|65|ファーストライト大空洞|P0|new|planned|pending|
|E01-ST-024|70|ターミナル 活動圏|P1|new|planned|pending|
|E01-ST-004|80|GATE 探索の出入口|P0|new|planned|pending|
|E01-ST-005|100|アルデン大街道 R3|P0|new|planned|pending|
|E01-ST-006|110|R65 前半 人通りの減少|P0|new|planned|pending|
|E01-ST-025|120|R65 後半 文明の外縁|P0|new|planned|pending|
|E01-ST-007|130|未整備横道の先の洞窟入口|P0|new|planned|pending|
|E01-ST-008|140|洞窟内の狭い接近通路|P0|new|planned|pending|
|E01-ST-009|150|はぐれ狼の棲む広間|P1|new|planned|pending|
|E01-ST-010|160|地底湖 到着時全景|P0|new|blocked|pending|
|E01-ST-011|170|A 最初の一輪|P0|new|blocked|pending|
|E01-ST-012|180|B 閉じた蕾|P0|new|blocked|pending|
|E01-ST-013|190|B 同構図の開花後|P0|delta|blocked|pending|
|E01-ST-014|200|C 月光が届く直前|P0|new|blocked|pending|
|E01-ST-026|210|C 月光で開いた若齢花|P0|delta|blocked|pending|
|E01-ST-015|220|鯨が去った後の湖|P0|new|blocked|pending|
|E01-ST-016|230|地上への帰還|P1|new|planned|pending|
|E01-ST-017|240|ラウルの製本工房兼自宅|P0|new|planned|pending|
|E01-ST-018|250|花便りの作業机|P2|new|planned|pending|

## 2026-11-29 美術開発の区切り・作者了承
A11の18点（種族5、基本服1、職業服9、仕立て1、家具1、群衆1）は作業参照として暫定採用。COST-04の実景は作者「いいね。すごい良い」。個別の世界設定・投影素材の採用とは別。種族と職業は独立。施設では既存JOBと組織別対応表を用い、不足する意匠だけ追加。世界整合待ちSP-25/26は引き続き保留。正式な制服・紋章・種族身体規格・人口比は定めない。
- COST-04：買物、荷造り、帰郷、会話、遠近の群衆を同一画面に統合。服の差と生活行為が読める。人物が主題の見本なので、001では都市を主役とし人物の密度を下げる。背景の吊り籠はHOMEの正式形状ではない。
- JOB-08右上の十字形アクセサリーは未承認の宗教意匠で参照対象外。RACE-07の昼の外灯・白い植物や背景形状は設定として引き継がない。各画の人物や道具は参照であり、同一人物を原画へコピーしない。毛皮・刺繍・似た顔の反復を実景で抑える。
- [reference-manifest.json](reference-manifest.json)に23点の軽量WebP（旧都市試作5点を含む）を記録。元寸法維持、品質85、PNG原本不変。合計69,105,374→7,691,436 bytes。ローカルで全画像の読み込み・SHA-256を確認。現環境の認証済みバイナリ転送経路がないため全画像のremote_statusはpending。実体のないURLや正式referenceを設定しない。原本とは区別。後続PRでreferences/に軽量画像を登録し、再取得で全ハッシュ照合後に状態更新する。
- A11の追加設定画制作はここで止め、A01の001の構図比較・原画制作へ進む。A11の登録完了条件は未達。A08の5枚比較とv1美術ロック、投影原画27枠の採用、実機検証はこれから。
