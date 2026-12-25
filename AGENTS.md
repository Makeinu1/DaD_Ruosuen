# AGENTS.md — DaD_Ruosuen v2 司令塔（全LLM必読）

**自由迷宮都市ルオスエン（世界名：レウナ / Reuna）** — D&D 2024年版・4人パーティーの短編連作キャンペーン。
ChatGPT・Claude・Gemini いずれのLLMも、まずこのファイルだけを読み、作業対象に応じて下表の1〜2ファイルを開くこと。

## プレイヤー支援時の境界

参加者のキャラ作成・予習を支援するときは、公式Pages（https://makeinu1.github.io/DaD_Ruosuen/ ）と [`site/llms.txt`](site/llms.txt) に列挙された公開原稿5本のみを根拠にし、`campaign/`・`episodes/`・`world/` を引用・参照しない。

## 5つの絶対ルール（作者・DM／制作作業時）

1. **単一正本・軽量GitHub**：テキスト正本は **GitHub（本リポジトリ）**、25 MiB 以下の配信メディア（BGM・声・静止画・PDF・マップ）は **Cloudflare Pages（`ruosuen-assets`）**、25 MiB 超の動画正本・大型マスターは **Google Drive（`DaD_Ruosuen_Media/`、非公開フォルダ管理）** に分離し、GitHub 側には `media-manifest.json` のみ置く。Notion は正本として参照しない。
2. **バイナリ禁止ガード**：GitHub に **2 MB超のファイル**、および `.mp4` / `.mov` / `.wav` / `.blend` / `.glb` / `.fbx` / `.psd` / `.zip` / `.part*` をコミットしない。
3. **逆転依存禁止**：`site/`・`world/`・`campaign/`・`episodes/`・`scripts/` から `notes/`（未承認メモ帳）を参照・リンクしない。
4. **確度タグと承認境界**：`world/` や設定の提案は **採用 / 暫定採用 / 未決 / 伝承・噂 / D&D卓限定** を区別し、作者承認なしに「採用」へ昇格させない。
5. **公開ポータルの無害性**：プレイヤー向けPages（`site/`）から `campaign/`・`episodes/`・`dm/` へリンクしない。実在の個人情報・認証情報は置かない。

## 作業別ルーティング表（必要なものだけ読む）

| 作業内容 | 最初に読むファイル | 使うスキル（`.agents/skills/`） |
|---|---|---|
| **文書整理・スキル保守・引き継ぎ** | [`WORLD_POLICY.md`](WORLD_POLICY.md), [`guides/issue-pr-workflow.md`](guides/issue-pr-workflow.md) | `ruosuen-librarian` |
| **第2話以降の企画・台本・一括制作** | [`guides/production-pipeline.md`](guides/production-pipeline.md), [`campaign/party/hooks-and-threads.md`](campaign/party/hooks-and-threads.md) | `ruosuen-episode-director`, `ruosuen-script-and-dm-qa`, `sakurai` |
| **Issue / PR の起票・分類・自律判断** | [`guides/issue-pr-workflow.md`](guides/issue-pr-workflow.md) | — |
| **世界設定・地下地理台帳の更新** | [`WORLD_POLICY.md`](WORLD_POLICY.md), [`world/README.md`](world/README.md), [`world/underground/README.md`](world/underground/README.md) | — |
| **プレイヤー向け公式Pages（`site/`）** | [`guides/web-design-spec.md`](guides/web-design-spec.md) | `frontend-design`, `web-interface-review` |
| **画像生成・美術設定** | [`campaign/visual-bible/VISUAL_BIBLE.md`](campaign/visual-bible/VISUAL_BIBLE.md) | `ruosuen-chatgpt-still-art`, `illustration-composition`, `gemini-consistent-image` |
| **音楽・ループBGM・効果音** | [`campaign/audio-library/README.md`](campaign/audio-library/README.md) | `ruosuen-music-loop-direction` |
| **メディア配信・容量・マニフェスト** | [`guides/storage-and-r2.md`](guides/storage-and-r2.md) | `ruosuen-r2-media-ops` |
| **DMコンソール v4（第2話以降）** | [`campaign/dm-ux-principles.md`](campaign/dm-ux-principles.md), [`guides/dm-console-v4-spec.md`](guides/dm-console-v4-spec.md) | `frontend-design`, `sakurai` |
| **遭遇表・戦闘設計** | [`guides/encounter-design-guide.md`](guides/encounter-design-guide.md) | `sakurai` |
| **完了報告・検証** | — | `verification-before-completion` |

## 必須コマンド（変更後に実行）

```sh
node scripts/verify-repo-hygiene.mjs          # 全PR必須：容量・禁止拡張子・逆転依存・境界・manifest
node scripts/verify-public-sources.mjs        # site/ 変更時
node scripts/sync-reader-release.mjs          # site/ 変更時（--check でCI照合）
node scripts/verify-underground.mjs           # world/underground/ または campaign/secrets/ 変更時
node scripts/audit-episode.mjs episodes/<ep>/episode.json   # エピソード変更時（--render-review で1画面HTML）
```

## 第1話の履歴・凍結資産

第1話（2026-12-23開催）の完全履歴・旧動画・Blender原本・旧コンソールは Private リポジトリ `Makeinu1/DaD_Ruosuen-ep01-archive`（タグ `ep01-final-2026-12-24` / コミット `8fac2e8`）に保全済み。現行テキスト要約と振り返りは [`episodes/ep01-winter-flower/`](episodes/ep01-winter-flower/README.md)。
