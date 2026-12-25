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

## 第2話の台本をロックする前に

Phase 1の直後に[試遊と品質判断](../../guides/rehearsal.md)を実施し、15〜30分の範囲で操作と裁定を確認してからPhase 2の全編執筆へ進む。

schema_version 1.1 はシーンを地点として扱う。route.start から各 exits のIDへ一方向に進む。戻れる道は逆方向も書く。再訪文は revisit に置く。route.climax の次は必ず route.end の余韻。3地点は required。テンプレートの80分は記入例で、240分目標に対する不足警告は意図したもの。フックの pc 表記はオリバ、ロラン、遥か見、グロムに揃える。既存の1.0は旧検査を維持する。
