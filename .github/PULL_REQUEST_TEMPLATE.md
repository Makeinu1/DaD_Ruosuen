## 1. Tier / 種別（`guides/issue-pr-workflow.md`）
- 自律度ラベル：`autonomy:auto` / `autonomy:gate` / `autonomy:approval`
- 関連 Issue：`Closes #` / `Refs #`

## 2. 変更要点（3行以内）
- 

## 3. 自動検証結果（未実行は明記）
- [ ] `node scripts/verify-repo-hygiene.mjs`
- [ ] （`site/` 変更時）`node scripts/sync-reader-release.mjs --check` & `node scripts/verify-public-sources.mjs`
- [ ] （`world/underground/` 変更時）`node scripts/verify-underground.mjs` & `node tests/world/underground.test.mjs`
- [ ] （エピソード変更時）`node scripts/audit-episode.mjs episodes/<ep>/episode.json`

## 4. 作者が判断すべき質問（最大3点・Tier Aは「なし」）
1. 

## 5. レビュー素材
- （1画面レビューHTML要点／画像コンタクトシート・前後bytes／台帳の `r2_key`）
