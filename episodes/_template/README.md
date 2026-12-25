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

schema_version 1.1 はシーンを地点として扱う。`route.start` から各 `exits` のIDへ進み、任意の `route.endings[]`（踏破帰還・早期撤収・時間切れ等）へ到達可能であることを検査する（`route.climax` は任意指定）。戻れる道は逆方向も書き、再訪文は `revisit` に置く。終端地点は `required` かつ `exits: []` で、少なくとも1つに `reflection_beat: true` を設定する。`party_pcs`（省略可）を指定したときだけ該当PCのフック存在を検査する。テンプレートの80分は記入例で、240分目標に対する不足警告は意図したもの。既存の 1.0 は旧検査を維持する。
