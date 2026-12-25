# 第2話以降 標準制作パイプライン（Phase 0〜5）

目的：**LLMがほぼ自律的に高品質な1話を組み上げ、作者は最小限の判断ゲートだけで承認できる生産ライン**。

## 制作スコープの上限（作者決定 2026-12-24）

- **既存資産以上の 3D / Blender 動画 / 新規 Keshin2D リグは作らない。**
- 標準構成：**印刷地下地図（エリア別分割）＋ 2D静止画 ＋ 2D立ち絵（差分最小）＋ 既存BGMライブラリ再利用（＋必要時のみ新曲1〜2曲）＋ `episode.json` 単一正本**。

## 6フェーズ直列ゲート（後工程の前に前工程をロック）

```text
Phase 0: キャンペーン同期
  └ roster.md / hooks-and-threads.md / world/underground/atlas.json を照合

Phase 1: 企画・構造設計（episodes/epXX/brief.md）
  └ 探索主軸＋コンパクト導入＋4PC個別フック配置＋伸縮タグ時間配分＋アセット予算
  └ ★ 桜井流 Critic 自己審査・修正
  ──▶ [Gate ①: 企画承認]（L1では作者確認。L3では自動通過可）

Phase 2: 台本・遭遇・戦闘の単一正本生成（episodes/epXX/episode.json）
  └ 全シーン・音読台本・Q&A・安全弁ヒント・遭遇・戦闘・余韻ビートを一括執筆
  └ ★ node scripts/audit-episode.mjs ... --render-review で自動監査＆1画面HTML生成
  ──▶ [Gate ②: 1画面レビューHTML確認]（2画面往復禁止）

Phase 3: 美術・地図・音響バッチ制作（保存先は guides/storage-and-r2.md に従う）
  └ VISUAL_BIBLE（テキスト＋最小アンカー）準拠で2D静止画・立ち絵・分割マップを作成
  └ WebP品質85軽量化＋10項目QC＋素材の保存＋SHA-256照合＋media-manifest.json更新
  ──▶ [Gate ③: コンタクトシート＆試聴確認]

Phase 4: DMコンソール流し込み・ビルド・E2E確認
  └ 汎用DMエンジン（apps/dm-console/、第2話以降に構築）へ episode.json を投入
  └ 版数（commit SHA）表示・キャッシュバスティング・有線音出し・シークレット確認
  ──▶ [Gate ④: 本番前最終チェック]

Phase 5: 実卓 → クローズ・次話接続
  └ post-session.json に実卓記録・感想・踏破範囲を記録
  └ hooks-and-threads.md / roster.md / world/underground/atlas.json を更新
```

## 自律レベル（運用しながら引き上げ）

| レベル | 作者の役割 | LLMの役割 |
|---|---|---|
| **L1（初期・現在）** | Gate ①〜④で要点判断 | 各Phaseの生成・自動監査・Critic修正・PR整理 |
| **L2（安定後）** | Gate ①企画＋Gate ②1画面レビューのみ | Phase 3〜4のバッチ生成・台帳同期・CI通過まで自律完了 |
| **L3（目標）** | 気になったPRへのコメント＋本番プレイのみ | 企画〜監査〜ビルド〜デプロイまでほぼ全自動 |

## 第1話からの鉄則（再発防止）

- **前工程を動かしながら後工程を並行制作しない**（台本ロック後にアセット生成）。
- **「街の長い会話」より「地下のフリーマップ／ポイントクロール探索」**を主軸にする。
- **時間伸縮タグ**（`required` / `expandable` / `cuttable`）と **余韻のPC会話ビート** を必須化する。
- **戦闘はHP膨張させず**、複数体・地形・セーヴ・撤退ラインで2〜3Rの中に判断変化を作る。
