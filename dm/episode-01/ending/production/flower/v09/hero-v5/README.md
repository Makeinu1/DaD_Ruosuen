# FL-01 v0.9 Hero V5 | 近接撮影用モデル

DM専用・プレイヤー閲覧禁止。2026-11-29、作者の「ほぼ満足」およびGitHub登録・PR・マージ指示を受けて、近接撮影用の制作基準として保全。形態・生態の正本は [flower.md](../../../../flower.md)、外観の美術正本は [v0.9原画](../README.md)。本モデルは新しい世界設定を確定しない。

## 使用するモデル

- `FL01_v09_Hero_V5_P0.blend`：若齢花、423 objects、58,685 base mesh polygons、1–90 frames。開花のみ、散布なし。
- `FL01_v09_Hero_V5_S1.blend`：成熟花、428 objects、59,385 base mesh polygons、1–150 frames。実花弁と対応果実が離脱し、果実のみ微光。
- Blender 5.3.0で開けることを確認。各モデルにはテクスチャ5枚が内蔵され、外部ライブラリなし。フレーム時刻はレビュー用で、生物学的時間・本編の尺ではない。

![V5比較](FL01_v09_V5_review_grid.png)

[若齢接写](FL01_v09_V5_P0_macro.png) / [成熟開花](FL01_v09_V5_S1_f045.png) / [散布](FL01_v09_V5_S1_f110.png)。個別レンダーも比較・再検証用として保全。

## 再生成（V3を入力とする）

V3は履歴兼再生成の固定入力であって、現行採用モデルではない。V4の中間blendは生成できるため登録しない。V3以前のゼロからの生成ソースはこのパッケージに含まれない。元ファイルは [manifest.json](manifest.json) のサイズ・SHA-256・Git blob SHA-1で照合できる。

作業コピーに全ファイルを置き、既存V4/V5出力がない別ディレクトリで実行すること。生成スクリプトは同名blendがあれば停止する。検証スクリプトは同名PNGを再生成するため原本保全ディレクトリでは実行しない。

```sh
blender --background --python FL01_v09_V4_refinement.py -- FL01_v09_Hero_V3.blend
blender --background --python FL01_v09_V5_refinement.py -- .
blender --background --python FL01_v09_V5_validate.py -- .
```

## QA

- Blender別プロセスでV3、P0、S1の読込み、シーン、base mesh数、内蔵画像、外部ライブラリ0、外部ファイル参照なし、テキスト/音声/動画0を確認。
- V5検証スクリプトの非レンダー検査部分を実行：P0 90 frames、S1 150 frames、両方エラー0。葉の位置、P0非散布、S1果実と花弁の対応、離脱前非発光を確認。抽出フレームで外萼5枚。S1 f110は離脱/発光3、f150は5。
- V4/V5生成およびV5検証スクリプトはPython構文チェック済み。今回は再生成・再レンダーを実施していない。
- 開花全区間の器官干渉の目視、採用原画との最終照合、群生LOD・インスタンス化、旧GLB・FlowerField・散布体・既存本編カットへの差し替えは別工程。花径・生態の未確定項目を固定しない。
