# episodes/_template/ — 新規エピソード作成テンプレート

第2話以降を立ち上げるときは、このフォルダを `episodes/epXX-<slug>/` へ複製します（手順詳細：[`guides/production-pipeline.md`](../../guides/production-pipeline.md)）。

| ファイル | 役割 | フェーズ |
|---|---|---|
| [`brief.md`](brief.md) | 企画書（目的・フリーマップ骨格・4PCフック・伸縮タイムテーブル・予算） | Phase 1 |
| [`episode.json`](episode.json) | **単一正本データ**（全シーン・台本・立ち絵・BGM・遭遇・戦闘・報酬） | Phase 2 |
| [`checklist.md`](checklist.md) | Phase 0〜5 のゲート・Critic自己監査・本番前チェックリスト | 全フェーズ |
| [`post-session.json`](post-session.json) | 実卓ログ・踏破結果・次話フック記録 | Phase 5 |

## 検証・1画面レビュー生成コマンド

```sh
node scripts/audit-episode.mjs episodes/epXX-<slug>/episode.json \
  --render-review tmp/epXX-review.html
```
