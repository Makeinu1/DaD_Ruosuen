# 汎用 DM コンソール v4 仕様（第2話以降で構築）

> 状態：**設計仕様**（ブラウザ版実装は第2話着手時に構築。第1話用コンソールは `Makeinu1/DaD_Ruosuen-ep01-archive` と Cloudflare Pages `ruosuen-opening` に凍結保全済み。先行試作として1人試遊CLI `apps/dm-console/rehearse.mjs`＋`demo.json` が稼働中）。

上位原則：[`campaign/dm-ux-principles.md`](../campaign/dm-ux-principles.md)。

## 1. 設計の柱（第1話からの大転換）

1. **エンジンとエピソードデータの完全分離**
   - エンジンはハードコードされたシナリオを持たない。任意の `episodes/epXX/episode.json` ＋ `media-manifest.json` を読み込んで動く。
   - 台本MarkdownとJSONの二重管理を廃止（`episode.json` が唯一の正本）。
2. **4つの自動変形モード**
   - `sequence`（演出・導入）
   - `roleplay`（会話・街・Q&A展開）
   - `exploration`（**第2話主軸**：地下フリーマップ／ポイントクロール・ノード選択・発見物チェック）
   - `combat`（複数体対応HP・行動変化/撤退ライン・Undo）
3. **1画面・縦スクロール全編レビューモード（必須）**
   - 2画面往復の事前確認を廃止し、全台本・立ち絵サムネ・敵データ・Q&A・安全弁・BGM名・伸縮タグ・想定分数を1画面で通し承認できるビューを標準搭載する（暫定実装は `scripts/audit-episode.mjs --render-review` で生成済み）。
4. **キャッシュバスティング＆版一致保証（Safari対策・必須）**
   - 画面上部に **ビルド版数（commit SHA）と最終更新日時** を常時表示。
   - 起動時に最新 `version.json` を `cache: 'no-store'` で確認し、不一致なら更新検知バナー＋旧 `localStorage` の安全なマイグレーション／リセット確認を表示。
   - 本番前チェックに「シークレットウィンドウでの版数確認」を組み込む。
5. **1クリック演出＆安全弁＆音響回復**
   - 重要シーンの読み上げ・段階ヒント・安全弁（貴重品を手放さなくても進める分岐）を1画面に配置。
   - BGM無音状態からのワンクリック復帰ボタンをヘッダーに常設。
   - 25 MiB以下はCloudflare Pagesから配信。大型原本は非公開Driveに保管し、必要なら事前にローカル再生を検証する。
6. **プロジェクターは観賞専用**
   - 操作UI・判定・メモを投影窓に一切出さない。緊急黒画面 `[B]`、消音 `[M]`、小声 `[D]` は引き続きサポート。
