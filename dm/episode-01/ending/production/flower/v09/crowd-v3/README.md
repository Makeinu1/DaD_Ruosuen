# FL-01 v0.9 Crowd V3 | 群生用静的LOD資産

DM専用・プレイヤー閲覧禁止。2026-11-29、作者がV3のGitHub登録・PR・マージを承認。形態・生態の正本は [flower.md](../../../../flower.md)、原画は [v0.9制作台帳](../README.md)、近接撮影用は [Hero V5](../hero-v5/README.md)（PR #72）。世界設定は変更しない。

## 資産

| 種別 | 開花状態 | LOD数 | メッシュ数 |
|---|---|---:|---:|
| P0 若齢花 | closed / opening / open | 3 | 9 |
| S1 成熟花 | closed / opening / open / partial / spent | 3 | 15 |

各状態は共通の根元原点を持つ独立静的メッシュ。LOD1 1,936–2,368、LOD2 426–523、LOD3 196–270三角面/株。V5の姿勢から花弁・葉を格子再サンプリング、幼蕾を簡略化、ゼロ面積面を除去。LOD3は当初の目標150を超えるが、花冠のシルエットを優先した。成熟花の離脱済み花弁・果実は株メッシュに含めない。閉花は暗褐色、開花は白色を維持し、個体差・向き・密度の値は撮影試験用で生態設定ではない。

- [P0 Blender](FL01_Crowd_V3_P0.blend) / [S1 Blender](FL01_Crowd_V3_S1.blend)
- [比較レンダー](LOD_comparison_front.jpg) / [480株試験](Crowd_480_preview_front.jpg)
- [三角面・状態別QA](crowd_qa.json) / [原本ハッシュ台帳](manifest.json)

![480株群生試験](Crowd_480_preview_front.jpg)

## 再生成

Blender 5.3.0で生成・検証。作業ディレクトリを別途作り、`../hero-v5/` の `FL01_v09_Hero_V5_P0.blend` と `FL01_v09_Hero_V5_S1.blend` をその直下にコピーし、`crowd_v3/` サブディレクトリを作る。生成コードは入力ディレクトリ内の `crowd_v3` に書き出す。元ファイルやGitHub原本に上書きしないため、空の作業コピーで実行すること。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python build_crowd_v3.py -- /path/to/work
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python review_crowd_v3.py -- /path/to/work/crowd_v3
```

両Pythonスクリプトは原本のまま。レビュー用blendはプレビュー出力のローカルパスを保持し、上記スクリプトから再生成可能なのでGitHubには登録しない。V1/V2の試作は現行採用資産としない。

## QA / 残課題

- 24資産をBlenderで再読込。P0 9、S1 15、ゼロ面積三角面0、外部ライブラリ0、ファイル参照なし、テクスチャ各5枚内蔵。スクリプト構文チェック済み。
- 480株、15種類の共有メッシュ、展開356,541三角面のEEVEE静止画を生成済み。現実の分布や本番カメラ・照明・性能を保証する試験ではない。
- V5入力2点のSHA-256はPR #72の原本と一致。既存Hero V5、設定、Pages、旧GLB・FlowerFieldは変更しない。
- 連続開花・散布体の専用軽量モデル・動的LOD・自然な岩棚配置・本編6,777株負荷試験・映像差し替えは未実装。群生試験で花の向きや分布を仮定している。現時点で本編統合済みとはしない。

## 本編への組み込み試験（2026-11-30）

`render_cut.py` に `--set flower_model=crowd_v3`（任意で `--set flower_lod=1|2|3`、既定2）を付けると、R13 の花畑（`FlowerField`、6,777株）が旧 `fl01_open.glb` の代わりに本資産の S1 成熟花を使う。散った花弁の数に応じて open／partial／partial／spent を出し分け、株の高さは旧モデルにそろえる（7.5 cm）。花弁はこれまでどおり弱く光り（`flower_emit`）、付いている果実だけ淡い金に光る。標準は旧モデルのまま。

R13 の比較：`R13_0036_fl01_vs_crowdv3.png`（左が旧、右が Crowd V3 LOD2）。葉と株の量が増えて、花畑が植物の群生として読める。描画時間はほぼ変わらない（PC、EEVEE、960×540）。
