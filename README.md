# レウナ世界と自由迷宮都市ルオスエン | DaD_Ruosuen (v2)

> **プレイヤーの皆さんへ**：冒険を初見で楽しむため、参加に使う資料は **[公式GitHub Pages](https://makeinu1.github.io/DaD_Ruosuen/)** だけをご覧ください（公開原稿のAI向け一覧：[`llms.txt`](https://makeinu1.github.io/DaD_Ruosuen/llms.txt)）。`campaign/`・`episodes/` にはDM用情報が含まれます。

**D&D 2024年版・4人パーティー**による、自由迷宮都市ルオスエン（世界名：レウナ）を舞台にした短編連作キャンペーンのリポジトリです。第1話終了後（2026-12-24）に、**LLMが自律的に企画・台本・監査・制作を進められる v2 構成**へ全面整理しました。

## ディレクトリ構成

| パス | 役割 | 編集・参照ルール |
|---|---|---|
| [`AGENTS.md`](AGENTS.md) | **全LLMの入口**（絶対ルール・作業別ルーティング） | 最初にここだけ読む |
| [`WORLD_POLICY.md`](WORLD_POLICY.md) | 正本・確度タグ・公開境界の規約 | 世界設定変更時に参照 |
| [`site/`](site/index.html) | **プレイヤー向け公式GitHub Pages**（Actionsで配信） | URL不変。`campaign/` 等へリンク禁止 |
| [`world/`](world/README.md) | 永続的な世界設定正本（01〜06・公開NPC・地下地理台帳） | ネタバレなし・自動公開しない |
| [`campaign/`](campaign/README.md) | キャンペーン横断DM資産（4PC・伏線・裏設定・美術・音楽・設計原則） | 第2話以降も共通利用 |
| [`episodes/`](episodes/_template/README.md) | 単話パッケージ（`_template/` と凍結済み `ep01-winter-flower/`） | 1話1フォルダ・単一正本 `episode.json` |
| [`guides/`](guides/production-pipeline.md) | 現行の制作・運用規約（追記日記なし） | Issue/PR自律判断・メディア配信・Web・コンソール仕様 |
| [`scripts/`](scripts/) / [`tests/`](tests/) | 検証・衛生ガード・台本自動レビュー・テスト | 依存なし（Node.js 22標準） |
| [`.agents/skills/`](.agents/skills/) | 厳選＋自律制作コア4スキル | GitHubに完全一本化 |
| [`notes/`](notes/README.md) | 未承認の自由メモ帳 | 本番コードからの参照はCIで禁止 |

## ストレージと履歴保全

- **GitHub（本リポジトリ）**：テキスト正本・コード・マニフェスト（`<= 2 MB/ファイル`）。
- **Cloudflare Pages（`ruosuen-assets`）**：25 MiB 以下の配信メディア（BGM/ステム・音声・立ち絵/投影原画・印刷PDF等、`https://ruosuen-assets.pages.dev`）。
- **Google Drive（`DaD_Ruosuen_Media/`・非公開）**：25 MiB 超の動画正本・大型マスター（台帳：`campaign/media-manifest.json`・`episodes/*/media-manifest.json`、R2互換 `r2_key` 維持）。
- **Private アーカイブ**：第1話までの全Git履歴・Blender/3D原本・旧試作は `Makeinu1/DaD_Ruosuen-ep01-archive`（タグ `ep01-final-2026-12-24` / コミット `8fac2e8`）に完全保全済み。

## クイックスタート

- **第2話を作る**：[`guides/production-pipeline.md`](guides/production-pipeline.md) を開き、`episodes/_template/` を複製。
- **Issue / PR を判断する**：[`guides/issue-pr-workflow.md`](guides/issue-pr-workflow.md) に従い自律度（Tier A/B/C）で処理。
- **ローカル検査**：`node scripts/verify-repo-hygiene.mjs`
