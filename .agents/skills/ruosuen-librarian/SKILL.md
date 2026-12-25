---
name: ruosuen-librarian
description: ルオスエンの文書・スキル棚卸し、規約変更の波及調査、資料統合、話数終了時の引き継ぎに使用。Use for repository housekeeping, cross-doc sync, and external skill vetting.
---

# ruosuen-librarian

制作（執筆・美術・音楽）とは別に、**正本の一貫性・更新漏れ・スキル保守・引き継ぎ**を担う軽量スキル。

## 手順
1. **正本と範囲を先に固定する**：`AGENTS.md`・`WORLD_POLICY.md`・`guides/issue-pr-workflow.md` を開き、調査のみか修正込みかを明確にする。対象ブランチ・基準SHA・未統合PRを区別する。
2. **主題ごとに正本を1つ確認する**：配信先・台帳＝`guides/storage-and-r2.md` と `media-manifest.json`、設定確度＝`WORLD_POLICY.md`、制作順＝`guides/production-pipeline.md`。実装と規約がズレていれば両方を引用し、未承認の方針変更は行わない。
3. **双方向の波及を追う**：変更語・旧名・英訳・旧パスで検索し、「手順書が参照する先」と「手順を呼び出すテンプレート／スキル／テスト」の両方向を照合する。互換キー（`r2_key` 等）や凍結記録（`episodes/ep01-winter-flower/`）は誤って書き換えない。
4. **優先順位と整理**：実行すると誤配信・進行不能になる指示を最優先で直し、見出しや表記の整合はその次にする。重複説明は正本リンクへ寄せ、削除・構造変更・公開境界変更は Tier C（`autonomy:approval`）として扱う。
5. **外部スキル探索の基準**：自作より先に既存・公開スキルを確認する。原典URL・固定コミット・ライセンス・実行権限/外部通信の有無を点検し、付属コードは無条件実行しない。同じ課題（第1話の失敗例・未使用課題）で比較し、改善が確認された技法だけを既存スキルやガイドへ統合する。
6. **話数終了時の引き継ぎ**：`post-session.json`／振り返りから、`campaign/party/roster.md`・`hooks-and-threads.md`・`world/underground/atlas.json` への反映漏れがないか照合する。観測と改善案を区別し、設定昇格は作者承認に従う。
7. **検証と報告**：変更後は `node scripts/verify-repo-hygiene.mjs` と対象テストを再実行する。差分がないのに報告書ファイルを増やさない。

## 出典・参考技法
- OpenAI [`docs-sync`](https://github.com/openai/openai-agents-python/blob/e5a888ceded8764b2186fd73dd65f072955cc588/.agents/skills/docs-sync/SKILL.md) (MIT)：対象版の固定と実装・文書の照合手順を参考。
- Anthropic [`skill-creator`](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/skill-creator/SKILL.md) (Apache-2.0)：基準版との比較評価を参考。
- 原文・コードの転載なし。実行結果の検証は `verification-before-completion` を継続利用。
