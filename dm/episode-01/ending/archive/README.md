# 第一話エンディング｜旧版アーカイブ索引

> DM専用・プレイヤー閲覧禁止。**ここにあるものは履歴であり、現行の作画・編集・撮影の指示ではない。** 現行制作は [エンディング入口](../README.md) と [制作ハブ](../current/README.md) から始める。旧版の数値・カメラ・カット番号を現行へ混ぜない。

## 収録している旧版（古い順）

| フォルダ・ファイル | 時期 | 内容 |
|---|---|---|
| `2026-11-19_*.md`／`2026-11-20_*.md`（下記） | 2026-11-19〜20 | 60秒版時代の演出意図書・ラフ絵コンテ・空雪花図鑑（Notionから移管） |
| [art-manifest.md](art-manifest.md)／[images/](images/transfer-status.md)／[exit-c-study.svg](exit-c-study.svg) | 2026-11-19〜20 | 旧原画の採否台帳と旧原画（60秒版時代） |
| [production/](production/README.md) | 2026-11-20〜21 | V7 時代の制作資産移植台帳（空間・鯨・照明・FX・カメラ・プリヴィズ・キーフレーム）。空雪花の現行モデルは [../production/flower/](../production/flower/v09/README.md) に残した |
| [v3-proposal/](v3-proposal/PROPOSAL.md)・[v3-pill-previs/](v3-pill-previs/README.md)・[v3-1-swimming-and-moon/](v3-1-swimming-and-moon/PROPOSAL_V3_1.md) | 2026-11 | v3 系の提案と Pill プリヴィズ |
| [v4-composition-study/](v4-composition-study/COMPOSITION_STUDY.md)・[v4-pill-previs/](v4-pill-previs/README.md) | 2026-11 | v4 の構図検討と 90秒・13カットのプリヴィズ |
| [v5-pill-previs/](v5-pill-previs/README.md)・[v5-gemini-production/](v5-gemini-production/README.md) | 2026-11 | v5 の 96秒プリヴィズと Gemini 制作キット |
| [v6-clay-previs/](v6-clay-previs/README.md)・[v7-clay-previs/](v7-clay-previs/README.md)・[video-pipeline/](video-pipeline/README.md) | 2026-11-21 | Blender クレイプリヴィズと V7.8 Cycles パイプライン |
| [v8/](v8/README.md) | 2026-11-21〜22 | 原画・技術検証・比較データ、原画原本と SHA 照合記録 |
| [2026-11-22-pre-v12/](2026-11-22-pre-v12/README.md) | 〜2026-11-22 | v8〜v11 のカット・空間・撮影文書 |
| [v12-v16/](v12-v16/README.md) | 2026-11-22〜12-01 | v12〜v14.10 の絵コンテ・ショット表・ローポリプリヴィズ、v15/v16 の制作と Omni 検証 |

## 2026-12-10 のフォルダ整理

旧版フォルダを `dm/episode-01/ending/` 直下からこのフォルダへ移した。ファイルの中身とバイトは変えていない。Markdown の相対リンクとリポジトリ内パスの記載は新しい位置へ書き換えた。固定コミットを指す GitHub URL は書き換えていない。

| 旧パス（`dm/episode-01/ending/`） | 新パス |
|---|---|
| `v3-*`、`v4-*`、`v5-*`、`v6-*`、`v7-*`、`v8/`、`video-pipeline/`、`images/` | `archive/` 直下の同名フォルダ |
| `production/`（`flower/` を除く） | `archive/production/` |
| `art-manifest.md`、`exit-c-study.svg` | `archive/` 直下 |
| `current/` の v12〜v16 資料（`previs/`、`production-v15/`、`production-v15-omni/`、`roughs/`、絵コンテ・ショット表・監査） | `archive/v12-v16/` |
| `v8/whale-setting-current.md` | `whale.md`（現行の正本として入口へ） |

原本検証（[画像軽量化記録](../../../media-lightweight-20261129.json) の `output_path`、`v8/keyframe-test/results/*/manifest.json` の現行パス、`.github/workflows/verify-original-media.yml`）も新しい位置に合わせた。固定コミットから取り出す比較用 variants のパスは旧位置のまま。

## 取り込まずに閉じた試作（2026-12-10）

ブランチは残っている。必要な部分だけ取り出して現行へ持ち込む。

| PR・ブランチ | 内容 | 閉じた理由 |
|---|---|---|
| [#86](https://github.com/Makeinu1/DaD_Ruosuen/pull/86)・`claude/project-thread-i979km` | v15 の本番描画（`render_cut.py`）で選べる鯨 WH-01 v21（琥珀の目、`wh01_v21_hero.glb`）と花 Crowd V3 の切替、v20/v21 比較、神殿遺跡 RU01 試作、資産の磨き込み計画（未承認） | v18 以降は別リポジトリの別パイプラインで制作しており、追加先の v15/v16 フォルダもアーカイブへ移したため。鯨の目の造形（作者承認済み）はこのブランチの `dm/episode-01/ending/current/production-v15/review/whale_v21/` を参照する |

## 60秒版時代の記録（2026-11-19〜20）

2026-11-21 に Notion の子ページから移管した資料。旧尺（60秒）・旧カット割り・旧案を現行仕様と混同しない。

- `2026-11-19_演出意図書_v0.1_60s.md`：Notion「第一話エンディングムービー｜演出意図書 v0.1（DM専用）」の移行アーカイブ。
- `2026-11-20_ラフ絵コンテ_QG1-QG4履歴_60s.md`：Notion「第一話エンディング｜9カット ラフ絵コンテ v0.1（DM専用）」（9→10→11カット変遷、QG1〜QG4品質ゲート監査・較正ログ）の移行アーカイブ。
- `2026-11-19_空雪花図鑑_Notion版履歴.md`：Notion「レウナ植物図鑑｜空雪花（形態・生態設定素案）」（v0.8統合本文＋v0.3〜v0.7履歴）の移行アーカイブ。

[整理前のこの索引（固定コミット）](https://github.com/Makeinu1/DaD_Ruosuen/blob/2ab45491850f19a8a5be267d7e6c85b073fc53d4/dm/episode-01/ending/archive/README.md)。
