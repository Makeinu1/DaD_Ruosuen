# ルオスエン地上都市マスモデル — 初期技術検証 v0.1

**未採用の作画用模型。正式な地理・建築設定ではない。** [都市再設計の検討記録](../ruosuen-city-redesign-20261214.md) と [設定正本](../../../world/underground/terminal-geography.md) を参照。Pages・DMコンソール・素材台帳への登録は行わない。

## 再生成

Python 3.13.5 / NumPy 2.3.5 / trimesh 4.11.1 / VTK 9.6.2 / Pillow 12.3.0 で実行確認。VTK の EGL オフスクリーン描画が可能な環境が必要（別OS・GPUでの動作は未検証）。仮想環境で以下を実行する。

```sh
cd notes/maps/massing
python -m pip install -r requirements.txt
python ruosuen_massing.py
python export_previews.py
```

- `ruosuen_massing.glb`：Blender の glTF インポート用。m単位、生成中は+X東・+Y北・Z上、GLB出力時にY-upへ変換。
- `birdseye.png` / `center.png` / `plan.png`：同一ジオメトリからの鳥瞰・中心部・真上のレンダー（1600×1200）。
- 同名WebP：閲覧用軽量版（最大1200×900、品質82、元PNGを保持）。画像・GLBはローカル生成物としてgitignore。今回の接続ではコンテナのバイナリをGitHubへ原本転送できず、生成コードと手順を保全する。GitHub上に画像・GLBがあるとは扱わない。

## 実行記録（2026-12-14）

固定乱数seed 149。一般建築3,405棟、107,360三角形。GLB 2,406,564 bytes。別作業フォルダへ元スクリプトをコピーして再実行し、GLB SHA-256が一致：
`253926602a3cd36ae954e3f42f8af88d8029627fd0ddaca8bf5e8250d0f48382`。
同一環境での再現確認であり、クリーン環境・異なるGPUでの完全一致を保証しない。VTK 9.6のSetCells非推奨警告あり、実行は成功。

| 閲覧画像 | 元PNG bytes | WebP bytes |
|---|---:|---:|
| birdseye | 273965 | 42800 |
| center | 181655 | 37532 |
| plan | 107837 | 44602 |

## 模型の範囲と未解決事項

断裂幅150m、HOME中心間290m、西広場80×120m、東広場90×160m、橋3本は検証用。両HOMEは内陸、河川は西外縁、摩天楼は矩形の積層量塊、伽藍は入口のみ。地下の深部は作らない。描画専用の暗い背景面はGLB内の床ではない。コード内の座標や一般建築の数は正式設定ではない。人口収容能力・地盤・橋の工学的成立性・個々の建築の内部整合は未検証。崖の南端、自然な河川曲線、街路の不規則さ、段丘、東西差、広場のアクセス、主要建築の識別性は今後改善する。一般建物の所有者、用途、住所、街区境界は決めない。未採用のAI鳥瞰を正式原画にしない。

次は地形・川・街路を改善し、地図院と商館の対面、HOMEの巻上機構、市場通り、摩天楼、橋の接続を同一モデルで確認。その後に美術化し、プレイヤー図を派生させる。

## v2 コンパクト立体ジオラマ模型（`ruosuen_massing_v2.py`・2026-12-14）

第12.1節の映え検証フィードバックと `world/underground/terminal-geography.md` 第11.6節（PR #171確定）に対応した軽量ジオラマ検証スクリプト。VTK/EGLやtrimesh不要で、NumPy＋OpenCV＋Pillowのみで `1600×1200` の3視点（`ruosuen-massing-v2-plan.png` / `ruosuen-massing-v2-birdseye.png` / `ruosuen-massing-v2-center.png`）を直接生成する。

- 径約1.0〜1.2kmの立体高密度コア（有機的クラスター配置の一般建築525棟＋外縁樹木145本、計44,616三角形）。
- 蛇行する150m大断裂（南端岩閉じ込み・北端 `y=950` クリップ済み）＞60m蛇行河川、中央主橋（20m）＋北補助橋（7m）、円形西広場（36m西HOME櫓・U字型王立地図院・途切れない商業弧）対 長方形東広場（40m東HOME櫓・125m縦長摩天楼）、張り出しリングの伽藍の塔、前庭・鐘楼付き星路教会を実装。
- 実行：`python ruosuen_massing_v2.py`（出力PNGはローカル生成物として未登録）。
