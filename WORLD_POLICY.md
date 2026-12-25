# 世界設定・正本・公開運用規約（v2）

**改訂：2026-12-24（第1話終了後 v2 一本化）｜対象：`Makeinu1/DaD_Ruosuen`**

## 1. 単一正本の原則（GitHub 一本化）

- レウナ世界／自由迷宮都市ルオスエンの**テキスト正本は本GitHubリポジトリのみ**に置く。
- 25 MiB 以下の配信メディア（BGM・声・静止画・PDF・マップ）は **Cloudflare Pages（`ruosuen-assets` / `https://ruosuen-assets.pages.dev`）**、25 MiB 超の動画正本・大型マスターは **Google Drive（`DaD_Ruosuen_Media/`、オーナー限定非公開）** を保管先とし、GitHub 側には SHA-256・バイト数・キー（R2互換 `r2_key`）・承認状態を記した `media-manifest.json` のみを保持する。
- **Notion はテキスト正本として廃止**（人間の一時的な走り書きに留め、LLMの参照元にしない）。
- `site/` は `world/` からプレイヤー向けに編集した公開表示層であり、第二の世界設定正本にしない。

## 2. 領域ごとの責任

| 領域 | 置くもの | 公開・参照境界 |
|---|---|---|
| `site/` | 公式GitHub Pages（5記事＋9場面ムービー＋`llms.txt`） | GitHub Actions で配信。`campaign/`・`episodes/` へのリンク禁止 |
| `world/` | 世界の骨格・歴史・魔石・組織・噂・公開NPC・地下地理台帳 | ネタバレなし。Pagesへは自動掲載しない |
| `campaign/` | 卓ルール、4PC正本・伏線、裏設定、継続NPC、美術正本、音楽台帳 | DM専用（Publicリポのため自主境界） |
| `episodes/` | `_template/`、凍結済み `ep01-winter-flower/`、第2話以降 `epXX-<slug>/` | 単話DM資料。`episode.json` が単一正本 |
| `guides/` | 制作パイプライン、Issue/PR運用、R2、Web・DMコンソール仕様 | 現行規約のみ（履歴日記を書かない） |
| `notes/` | 未承認の思いつき・自由メモ | 正式設定ではない。本番からの参照はCIで禁止 |

## 3. 設定の確度タグ（必須）

世界設定やシナリオ記載は、次の5状態を明確に区別する。

- **採用**：作者の承認を得た現行設定。
- **暫定採用**：当面の運用値。後から見直し可。
- **未決**：まだ決まっていない。AIの推測で埋めて公式化しない。
- **伝承・噂**：作中人物が語る知識。客観的真実を保証しない。
- **D&D卓限定**：ゲーム用の調整。世界法則そのものとは区別する。

## 4. 地下地理台帳のルール

- 構造化正本は [`world/underground/atlas.json`](world/underground/atlas.json)、DM補完は [`campaign/secrets/underground-atlas.json`](campaign/secrets/underground-atlas.json)。
- 王立地図院の識別子（`AREA` / `NODE` / `SEGMENT` / `ROUTE` / `FACILITY` / `REPORT`）を共用し、架空の番号や距離を創作しない。
- `world` から `dm`（`campaign/secrets/`）への参照は禁止。
- 発見・報告・測量登録・世界変化・訂正を区別し、過去ID・原報告を削除しない。変更後は `node scripts/verify-underground.mjs` と `node tests/world/underground.test.mjs` を必ず通す。

## 5. 公開境界とセキュリティ

- 本リポジトリは Public であり、フォルダ分離は技術的なアクセス制御ではない。創作上のネタバレ防止は自主的な運用ルールとして扱い、**過剰な秘匿処理は行わない**（ただし `site/` の公開導線にはDM資料を混ぜない）。
- **実生活の個人情報、メールアドレス、パスワード、APIキー、トークン、未許諾の商用データ**は絶対にコミットしない。
- プレイヤー支援AIへは `site/` と `site/llms.txt` に列挙された公開原稿5本のみを情報源とするよう案内する。

## 6. 変更フロー

1. 思いつきは `notes/`、正式提案は Issue / PR（[`guides/issue-pr-workflow.md`](guides/issue-pr-workflow.md) の Tier A/B/C に従う）。
2. 作者が採用した内容だけ `world/` または `campaign/` に反映する。
3. プレイヤー向け公開内容を変える場合のみ `site/` を同期し、`node scripts/sync-reader-release.mjs` と `node scripts/verify-public-sources.mjs` を実行する。
4. 旧版を現行本文に追記し続けない。過去履歴は Git 履歴（および第1話は `Makeinu1/DaD_Ruosuen-ep01-archive`）に任せる。
