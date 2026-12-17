# E01-08A 投影静止画制作ハブ
> DM専用・SPOILER WARNING。Public GitHubでありアクセス制御ではない。Pages・プレイヤー向けAIの導線には追加しない。
>
> **2026-12-17 現在地（投影30枠）**：第一話DMコンソールで実際に使用する現行投影30枠（HDピクセルA2 22枚＋工房C 1枚＋`projection/` 直配信7枚［012v・地底湖差分5枚・伽藍の塔空雪花スケッチ］）の唯一の照合先は **[E01_ASSET_MAP.md](../session-console/E01_ASSET_MAP.md)**、一覧閲覧は **[原画カタログ（dm/art-gallery）](../../art-gallery/README.md)**。下部の「素材台帳（初期スナップショット）」表は 2026-11-29〜12-01 制作時点の履歴であり、現行の採用・投影状態の上書きに使わない。

2026-11-29 v0.5／A00制作基盤・A11群衆美術の文章統合を作者了承。A11は18点の作業参照を暫定採用、軽量WebP23点はGitHub登録・再取得照合済み。投影原画の採用・A08の美術v1確定は別工程。

## 読む順番
0. **[VISUAL_BIBLE.md](VISUAL_BIBLE.md) — 【LLM・作画・QC単一正本 v1.2】FF9風画風定義・無雪冬晴れ・魔導船/浮羽の文字仕様・暫定NPC・即差戻し10項目を集約。作画・レビュー時は最優先で参照。**
0.5. **[SCENE_SPECS_PRUNED.md](SCENE_SPECS_PRUNED.md) — 【剪定済み16枚の言語仕様書】桜井流で剪定したTier 1（核9枚）・Tier 2（任意2枚）・Tier 3（地底湖5枚）のゲーム的意味・描く内容・禁止事項・参照資料。**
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
27素材枠（新規25・差分2）。2026-12-01 に [剪定16枚](SCENE_SPECS_PRUNED.md) へ絞り、カットした11枠は ID を残して状態を `retired` にした。作者指定により、既存画・映像フレームを直接投影する流用は廃止し、旧素材は参照専用とする。同じ画像を別用途で使う場合もIDは安定させる。直前の会話で合意した001〜022を維持し、補完023〜027を追番。投影順はIDでなく order。P0=体験の核、P1=場面を補強、P2=時間があれば。いずれも採用前。
湖関連の残る5枠（010〜013・015）はE01-09→E01-02の確定待ち。Bの前後は012/013（Cの照射前後だった014/026は剪定で012/013へ統合）。001のチャット試作は[作業参照](references/E01-ST-001-draft.webp)として収録。投影採用は未決。既存画像自体の公開採用と、今回の投影採用は別。
状態: planned / candidate / draft-unregistered / blocked / in-review / approved / transferred / projection-verified / retired。approvalは pending/approved/rejected。原本・派生・ハッシュが未登録の間はnull。採用後に実体を確認して更新する。

## 素材台帳（初期スナップショット）
正本JSONに変更を加えたらこの表とscene-briefs.mdを同期。順番は実際のプレイによって省略・再表示可。

|ID|順|場面|優先|制作種別|状態|採用|
|---|---:|---|---|---|---|---|
|E01-ST-001|10|年の瀬のルオスエン|P0|new|in-review|pending|
|E01-ST-002|20|モグラの寝床 内観|P0|new|in-review|pending|
|E01-ST-019|30|王立地図院 内部全景|P1|new|in-review|pending|
|E01-ST-020|31|地図院 閲覧・作業空間|P1|new|retired|pending|
|E01-ST-021|40|伽藍の塔 導入景|P1|new|in-review|pending|
|E01-ST-022|41|伽藍の塔 研究・閲覧室|P1|new|retired|pending|
|E01-ST-027|50|年末市場|P2|new|retired|pending|
|E01-ST-003|60|HOME 地下への降下|P0|new|in-review|pending|
|E01-ST-023|65|ファーストライト大空洞|P0|new|in-review|pending|
|E01-ST-024|70|ターミナル 活動圏|P1|new|retired|pending|
|E01-ST-004|80|GATE 探索の出入口|P0|new|in-review|pending|
|E01-ST-005|100|アルデン大街道 R3|P0|new|in-review|pending|
|E01-ST-006|110|R65 前半 人通りの減少|P0|new|in-review|pending|
|E01-ST-025|120|R65 後半 文明の外縁|P0|new|retired|pending|
|E01-ST-007|130|未整備横道の先の洞窟入口|P0|new|retired|pending|
|E01-ST-008|140|洞窟内の狭い接近通路|P0|new|in-review|pending|
|E01-ST-009|150|はぐれ狼の棲む広間|P1|new|retired|pending|
|E01-ST-010|160|地底湖 到着時全景|P0|new|in-review|pending|
|E01-ST-011|170|A 最初の一輪|P0|new|in-review|approved|
|E01-ST-012|180|B 閉じた蕾|P0|new|in-review|approved|
|E01-ST-013|190|B 同構図の開花後|P0|delta|in-review|pending|
|E01-ST-014|200|C 月光が届く直前|P0|new|retired|pending|
|E01-ST-026|210|C 月光で開いた若齢花|P0|delta|retired|pending|
|E01-ST-015|220|鯨が去った後の湖|P0|new|in-review|approved|
|E01-ST-016|230|地上への帰還|P1|new|retired|pending|
|E01-ST-017|240|ラウルの製本工房兼自宅|P0|new|in-review|pending|
|E01-ST-018|250|花便りの作業机|P2|new|retired|pending|

## 2026-11-29 美術開発の区切り
A11の詳細な採用判断と差戻し箇所は [群衆美術バイブルの最終節](crowd-bible.md) を参照。都市景観の試作5点とA11の作業参照18点を [references/](references/) に収録。[reference-manifest.json](reference-manifest.json) に再取得照合済みのSHA-256を記録。最新の花の設定は [FL-01 v0.9](../ending/flower.md) を優先し、湖7枠の依存待ちは維持。次はA01の構図比較と基準原画候補001→002→023→005→017、A08へ。

## 2026-11-29 地下交通美術開発

[地下交通美術設定](underground-transport-bible.md)にA03の制作記録を集約。PORT単独全景と地下側GATEの青白いランタン版は作者採用。ターミナル全景 [UG-TERMINAL-01-r01](../../art-archive/references-old-drafts/UG-TERMINAL-01-r01.webp) は空間設定の候補、[E01-ST-023-draft](../../art-archive/references-old-drafts/E01-ST-023-draft.webp) と [E01-ST-024-draft](../../art-archive/references-old-drafts/E01-ST-024-draft.webp) は投影候補（アーカイブ移管済み）。A08の画風確認・投影機での実機確認と、E01-ST-003／004の原画制作は後続。

[参照画転送台帳](reference-manifest.json)に軽量WebP40点を収録。B-02・C-02・C-03の採用造形も原寸WebPに軽量化して登録済み。C-04白鳥型は不採用。

A04のR3は、茶褐色の苔、点在する光苔、敷石補修、局所灯を示す[A04-R3-r01](references/A04-R3-r01.webp)を作者採用。E01-ST-005の投影原画とは別の作画参照。

ターミナルと街道の採用参照・区間差・一枚ずつの制作入口は[投影制作への引き継ぎ](../terminal-art-handoff.md#地下交通街道の投影制作への引き継ぎ)を参照。

## 剪定16枚の直列制作と再開

[プロンプト台帳](prompts/manifest.json)の順で1枚ずつ進める。生成は ChatGPT Image / GPT-Image 側で行い、[実行スクリプト](run_stills.py)で実際の添付順と次のIDを取得する。Tier 1と2の11枚が通常の対象。地底湖の5枚は、E01-02の地形と時刻が確定し、作者が実行を指定した回でのみ `--tier3` を付ける。以下のコマンドは `dm/episode-01/stills/` から実行する。

```sh
uv run --with pillow python run_stills.py --store /path/outside/repo/ruosuen-stills next
uv run --with pillow python run_stills.py --store /path/outside/repo/ruosuen-stills inspect E01-ST-001 /path/to/generated.png
uv run --with pillow python run_stills.py --store /path/outside/repo/ruosuen-stills accept E01-ST-001 SHA256 --qc /path/to/review.json
```

- `next` が返す `prompt_path` と `references` を使う。参照の順序を保ち、`pending_attempt` があれば既存候補の判定を完了する。001の合格後は、その原本が画風親画に固定される。
- `inspect` は原本を無改変で保全し、WebPの投影候補、480×270のカラー・グレースケール・5段階の明度確認用画像を出力する。構図によってクロップの位置指定が必要な場合は `--crop LEFT TOP RIGHT BOTTOM` を使う。指定を省略した場合は中央で16:9に切り出す。
- QC JSON には `hard_checks`（[VISUAL_BIBLE §7.3](VISUAL_BIBLE.md#73-即差戻しトリガーauto-reject-checklist-10項目) と実行スクリプトの順で、各項目の観察を `OK` または `N/A` から始める10件。3・4・5・9は全場面、1は001、2・6は023、8は地底湖、10は013で `OK` が必須。人物のいる場面では7も `OK` とし、人物の描写が任意の006が無人なら `figures_present: false` を記録する）、`rubric`（§7.2順の7評価）、`quiet_polygons`（縮小色画像のピクセル座標）、`notes`（5段階明度と主題の視認性の所見）、`generator`（確認できた生成ツール名）を記録する。ポリゴン群は `[[[x,y],[x,y],[x,y]], …]` の形式で、重複を除外して面積を計測する。原寸で見るべき設定や描写は目視で評価する。合格時に投影WebP、レビュー票、台帳を同期する。
- 差戻しは `reject ID SHA256 --notes '理由'`。8割以上が適合し、1箇所だけ直す場合は `--targeted` を付け、次回の `inspect` では `--edit --change '変えた1変数'` と実際に送信した `--prompt /path/to/prompt.txt` を渡す。同一候補からの連続編集は2回まで。新規生成時の `inspect` は `--change` で変更点を記録する。生成側で確認できた識別子は `--generation-id`、参照画を切り出して送信した場合は `--reference INDEX FILE` で記録する。
- 013では012と同じ寸法とクロップを使う。実際に編集に使ったPNGの `--mask` を渡す。単チャンネルの二値マスクは白が編集領域、アルファ付きマスクは完全透明の部分が編集領域。原寸PNGのマスク外に1ピクセルでも差があれば合格できない。投影寸法への拡縮後と品質85のWebPを復号した後のマスク外差分は、原寸PNGの判定とそれぞれ別の計測値としてレビュー票に記録する。投影版ではリサンプリングや非可逆圧縮で差が出る場合がある。
- 11枚の合格後に、同じ `--store` で `contact` を実行し、比較シートで画風・明度・彩度の連続性を目視する。

### Tier 1・2の比較レビュー

[全11枚の比較シート](../../art-archive/reviews-old/contact-sheet-tier1-2.webp)をカラーとグレースケールで確認した。001のマットな筆触と淡い青灰色の影が後続にも残る。003から023への明度差は竪穴から大空洞へ視界が開く演出で、004から006では街道が段階的に暗くなる。008は携行灯の当たる岩だけを暖かくし、017で木と紙の暖色に戻る。019の水平の通路と021の下方へ続く吹抜けも縮小で区別できる。

11枚は制作QC合格、作者採用待ち。原本は1672×941のPNG、投影版は1920×1080のsRGB WebP（品質85）。原本29,961,952 bytesから投影版3,255,408 bytesへ縮小した（89.13%削減）。個別の判定、差戻し履歴、原本と投影版のSHA-256は[台帳](asset-register.json)と[レビュー票](reviews/)に記録。地底湖5枚分はプロンプトと実行手順を用意し、生成は行っていない。

## 2026-12-13 地底湖原画5枚の保全

[作者承認原画](approved-lake/) に010・011・012・013・015を収録。011・012・015は確定、010・013は暫定採用。作者承認と本番投影統合は別ゲートとし、`approved_artwork` に画像の採否とハッシュを記録する。保全時点では `status` / `approval` / `projection` とDMコンソールの参照は変更しなかった。013は012原本PNGの固定差分でマスク外変更0画素。015はv31 C11の終幕後、散った非発光の花びらを描く。#152の地形・戦闘裁定の変更をこの保全には含めない。

## 2026-12-13 DMコンソールへの地底湖原画統合

作者採用WebP5枚を同一バイトで投影用パスへ反映し、旧湖演出の合成を停止。台帳・RC台帳・素材マップ・カタログを同期。010/013は暫定採用を維持。012/013は固定差分原画をそのまま切替。015は現地で散布が成立したA/Bの帰還時のみ手動選択。HDピクセル化・新規モーションと実機確認は別工程。
