# Issue / PR 自律運用ガイド（LLM向け判断基準）

LLMエージェント（ChatGPT / Claude / Gemini）が**作者の指示待ちで止まらず、安全かつ自律的に Issue・PR・ラベル・クローズを判断するための規約**です。

## 1. Issue を作るか、直接 PR を出すか

```text
作業の依頼・課題が発生した
  ├── 複数ステップ／Phaseをまたぐ、または作者の方向性判断が先に必要
  │     └──▶ Issue を作成（1エピソード＝親Issue 1枚）
  ├── 既存 Issue のタスクの一部／結果報告
  │     └──▶ 既存 Issue にコメント（または PR に Closes/Refs #N）
  └── 1コミット〜1PRで完結する明確な修正（誤字・リンク切れ・テスト・衛生修正）
        └──▶ Issue 不要。直接ブランチ→PR作成
```

## 2. 4種類の Issue テンプレート

| テンプレート | ラベル | 用途 |
|---|---|---|
| `episode.yml` | `type:episode` | 1エピソードの親Issue（Phase 0〜5 進捗を一元管理） |
| `assets.yml` | `type:assets` | 2D静止画・立ち絵・BGM・印刷マップのバッチ制作／R2移管 |
| `world.yml` | `type:world` | 世界設定・地下地理台帳・公開Pagesの変更提案 |
| `tooling.yml` | `type:tooling` | DMコンソール v4・検証スクリプト・CI・スキル改善 |

## 3. 標準ラベル体系

- **種別**：`type:episode` / `type:assets` / `type:world` / `type:tooling`
- **フェーズ**：`phase:brief` / `phase:script` / `phase:assets` / `phase:review`
- **自律度**：`autonomy:auto` / `autonomy:gate` / `autonomy:approval`
- **保留／終了後**：`post-session`

旧ラベル（`P0-12/23必須`, `P1-演出強化`）は廃止済み。

## 4. 自律判断 3 段階マトリクス（最重要）

LLMは変更内容から自律度ラベルを**自分で判定**し、対応する振る舞いをとる。

| Tier | ラベル | 該当する作業 | LLMの自律行動 |
|---|---|---|---|
| **Tier A** | `autonomy:auto` | 誤字脱字、壊れた相対リンク修正、ドキュメント整形、既存テスト/CIの軽微な不具合修正、R2マニフェストの検証・ステータス更新、テンプレート整備 | **質問なしで最後まで実装 → 全CI通過確認 → Ready PR化**。作者は目視のみまたは自動マージ可。 |
| **Tier B** | `autonomy:gate` | エピソード Phase 1〜3 成果物（`brief.md` / `episode.json` / アセットバッチ）、DMコンソール機能実装、スキル新設・更新、暫定設定案 | **Critic 自己審査と自動監査スクリプト（`audit-episode.mjs` 等）を必ず先に通す** → 不合格箇所を自己修正 → PR本文に「判断サマリー（最大3問）＋監査結果＋1画面レビューHTML参照」を載せて作者確認待ち。 |
| **Tier C** | `autonomy:approval` | `world/` 確定設定の変更、`site/`（公式Pages公開内容）の変更、リポジトリ構造・CIポリシー・公開境界の変更、削除・履歴操作 | **勝手に確定／マージしない。** 変更理由・影響範囲・リスク・ロールバック方法をPRに明記し、必ず作者の明示承認を待つ。 |

> **迷ったら 1 段厳しい Tier を選ぶ**（A か B で迷えば B、B か C で迷えば C）。

## 5. ブランチ命名規則

- `epXX/<slug>`（例：`ep02/brief`, `ep02/script-draft`）
- `assets/<slug>`（例：`assets/ep02-stills-batch01`）
- `world/<slug>`（例：`world/area2-atlas`）
- `site/<slug>`（例：`site/ep02-teaser`）
- `engine/<slug>`（例：`engine/dm-console-v4`）
- `chore/<slug>`（例：`chore/fix-broken-links`）

## 6. PR 本文の必須フォーマット（レビュー負荷削減）

作者が 2 画面を往復せずに 1 分で判断できるよう、PR 本文には必ず以下を含める：

1. **Tier / 種別**：`autonomy:auto|gate|approval`、`Closes #N`
2. **変更要点**：3行以内
3. **自動検証結果**：実際に実行したコマンドと結果（未実行は「未実行」と明記）
4. **作者が判断すべき質問（最大3点）**：Tier A なら「なし」
5. **レビュー素材**：`episode.json` 変更時は 1画面レビューHTML の生成コマンド／確認要点、画像変更時はコンタクトシート要点と前後bytes

## 7. 衛生・クローズ判断基準

- **1 PR ＝ 1 目的**。関係ない整形や他エピソードの変更を混ぜない。
- 代替 PR を出したときは旧 PR に理由を書いて自分でクローズする。
- 親 Issue のチェックリストが全完了したら（または中止決定されたら）、結果リンクと要約コメントを添えてクローズする。
- 「検証していないのに合格と書く」「作者未承認なのに採用済みにする」は絶対禁止。
