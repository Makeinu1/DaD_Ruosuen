# 第一話エンディング『空に降る雪』｜現行入口

> DM専用・プレイヤー閲覧禁止。2026-12-11更新（v31 を正本に反映）。現行制作は **[制作ハブ](current/README.md)** から始める。

## このフォルダの構成

| 場所 | 内容 | 状態 |
|---|---|---|
| [current/](current/README.md) | 現行制作ハブ、[v31 正本](current/v31-canonical-2026-12-11.md)、v18〜v24 の来歴 | 現行 |
| [flower.md](flower.md) | 空雪花 FL-01 v0.9 の設定 | 現行の正本 |
| [whale.md](whale.md) | 年渡の鯨 WH-01 の造形基準 | 現行の正本 |
| [production/flower/](production/flower/v09/README.md) | 空雪花 v0.9 の採用原画・Hero V5・Crowd V3 | 現行のモデル参照 |
| [archive/](archive/README.md) | v3〜v16 の旧版、旧原画、旧制作台帳、60秒版時代の記録 | 履歴（現行の指示にしない） |

## 現在地（2026-12-11）

- **現行の正本**：[v31](current/v31-canonical-2026-12-11.md)。11カット、本編66.375秒（前後の黒を含めて71.375秒）。540p の通し版を 2026-12-10 に作者が承認した。
- **ピクチャーロック候補**：BGM に合わせて、カットを ±0.25〜0.5 秒動かす余地を残す。C11 の頭を約1秒詰める案は未適用（採ると全体は 70.375 秒）。
- **来歴**：v18（約76.7秒）、v20（79.5秒）、v24（71.125秒、[PR #107](https://github.com/Makeinu1/DaD_Ruosuen/pull/107)）は v31 の前段で、現行の尺・カット番号ではない。
- **未完了**：BGM 合わせとピクチャーロック、1080p 本番描画、音同期、プロジェクターでの実投影確認（[Issue #114](https://github.com/Makeinu1/DaD_Ruosuen/issues/114)）。シナリオ側の上映時間は「約71秒」とする。

## 制作の進め方（2026-12-11 時点の記録）

v31 までの記録から整理した現在の分担。分担を改めるときはこの節を更新する。

| 担当・場所 | 役割 |
|---|---|
| 作者 | 方向の決定、試聴版の承認、尺の確定、PR のマージ |
| 映像制作（Windows PC） | 制作コードは別リポジトリ `Makeinu1/ending-v17`（作業フォルダ `C:\VideoStudio\projects\ruosuen\ending-v17`）。現行ブランチは `v28-blessing`（[Makeinu1/ending-v17#2](https://github.com/Makeinu1/ending-v17/pull/2)）。尺・演出の正本は [v31 正本](current/v31-canonical-2026-12-11.md)、版ごとの指示と直しは同リポジトリの `briefs/v28-v31/` |
| Google Drive | 試聴版と監査シートの受け渡し場所（`Ruosuen_Render/gemini_qa_preview/`）。正本ではない |
| GitHub（このフォルダ） | 設定・試聴レビュー・判断の記録の正本 |
| Notion | 外部エージェントへの依頼票だけを置く（[Agent Operating Guide](https://app.notion.com/p/40f0691fc97a81f0bd7ac9dacddfa963) のルオスエン例外）。設定・プロンプト・結果は書かない |

2026-11-21 の分担表（Gemini が生成し Drive で受け渡す体制）は [履歴](archive/2026-11-22-pre-v12/v8/README-legacy.md) に残っている。現行の分担としては使わない。

目標は2026-12-23のオフライン卓での上映。エンドタイトル・文字なし、プロジェクター暗部安全基準（`p5 ≈ 20–35`）を維持する。上映A〜Dは同じ全編を使い、卓上で実際に起きた事実を上書きしない（[第一話DM設計](../README.md)）。動画完成後に原画類をまとめて整理し、現行採用原画と原本照合を保全する（[画像軽量化・保全記録](../../media-lightweight-20261129.md)）。

## 旧版について

旧版の数値・カメラ・カット番号を現行へ混ぜない。2026-12-10 に旧版フォルダを `archive/` へ移した。移動の対応表は [アーカイブ索引](archive/README.md) にある。[整理前の入口（固定コミット）](https://github.com/Makeinu1/DaD_Ruosuen/blob/424cb25ec820b346d2c1364f13c2f50aaadf7cd6/dm/episode-01/ending/README.md)。
