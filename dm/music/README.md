# ルオスエン音楽制作台帳

> 作者・DM用制作資料。プレイヤー向けPagesには掲載しない。Publicリポジトリでありアクセス制御ではない。

## 第一話 DMコンソール（2026-12-13）

作者承認の卓用4曲を採用。配信MP3の実機聴感・実卓での確認は別途。タイトルのWaltzと帰還等のCoverは既存版を継続。[卓での操作](../episode-01/session-console/README.md#卓での音楽) ／ [更新・検証手順](table-mix/README.md) ／ [ハッシュと実測値](table-mix/mix.json)

| 場面 | 選択した編曲 | 反復 | 意図 |
|---|---|---|---|
|街|Lanterns at the Plaza B|115.37秒|相談する声に余白を作る（4ステム対応）|
|地下街道|Ruosen UnderField C1b|98.57秒|冒頭の旋律と低いラ・ミの余韻を毎周残す（4ステム対応）|
|洞窟|dungeon_1 D2g|161.835秒|伴奏が消え、3打が冒頭へつながる（ステレオ維持）|
|戦闘|Baroque Duel 主題回帰A|115.5秒|開始の合図は初回のみ。強い2区間を省き主題へ戻る（4ステム・HP50%以下S4同期・吐き出しブレイク対応）|

### 動的4ステム拡張（2026-12-20・Issue #281）
- 作者承認済みの卓用ステレオ原本6曲（`table-mix/*.mp3` および `episode-01/audio/*.part*`）は**一切無改変**で保全しつつ、`plaza` / `underfield` / `duel` の3曲に位相同期4ステム（`s1_pad`, `s2_pulse`, `s3_melody`, `s4_tension`）を追加。
- 生成・検証手順、圧縮前後バイト数・削減率・LUFS/True Peak・SHA-256・来歴は [table-mix/README.md](table-mix/README.md) と [stems-manifest.json](table-mix/stems-manifest.json)、再生成スクリプトは [build_stems.py](table-mix/build_stems.py) を参照。実卓スピーカーでの最終聴感確認は別途実施。

## 以前の制作記録（2026-11-29）
| キュー | 用途 | 現在の版 | 状態 |
| --- | --- | --- | --- |
| M06 / Beyond the Ridge（モグラの寝床） | 開始前・休憩・街での会話・帰還 | S14 Listening / Table | 作者が試聴して高評価。採用候補・実卓検証未完了 |
| The Quiet Road | GATE→洞窟入口・地下街道探索 | R17-A（4分） | 作者採用済み。MP3分割保管・MIDI・制作ソース登録、全体再取得照合と実卓は未完了 |
| The City's Little Secrets（街の小さな秘密） | 受注後の街中探索・準備 | R12 — The Dancing City | 作者採用済み・完成。軽量MP3/MIDI/制作ソース登録、圧縮版試聴・実卓未検証 |

- [S14 楽曲仕様・制作履歴・検証](m06-moles-bed/README.md)
- [S14 原本台帳](m06-moles-bed/artifacts.md) — バイナリ原本未転送
- [The Quiet Road R17-A](the-quiet-road/README.md) / [原本台帳](the-quiet-road/manifest.json) — 復元手順・検証状況
- [The City's Little Secrets R12](the-citys-little-secrets/README.md) / [原本台帳](the-citys-little-secrets/manifest.json) / [制作振り返り](the-citys-little-secrets/retrospective.md)
- [制作振り返り・設計原則](retrospective-20261129.md)
- [音楽制作エンジン v1.0 実装計画](engine-v1-plan.md)

## サウンド方向
まだ見ぬ世界への憧れと、いつか帰る場所への郷愁。旋律の記憶性と場面に必要な余白を確保する。街中探索は温かさの一律適用ではなく、都会の怪しさ・知的な遊び・暗い好奇心と躍動を両立する。場面ごとに感情・編成・反復を選び、すべての曲を同じ形にしない。既存曲の旋律を転載・複製しない。

## 運用
各曲に唯一の現行版を設定し、MIDI/音符データ、独立した演奏設定、レンダラー、音響設定、音源出典・権利、実測レポート、試聴判断を残す。旧案は履歴として区別。共通手順は既存Notion Skillsが正本であり、ここではルオスエンでの実装と決定を記録する。未検証素材をPagesへ追加しない。Sunoは任意の比較手段で、完成条件ではない。

画像・音声のPR登録は[メディア資産規則](../../AGENTS.md#media-assets-mandatory-author-dm-maintenance)に従う。MP3は可能な範囲で軽量化し、再現性を検証する前に承認原本を失わない。
