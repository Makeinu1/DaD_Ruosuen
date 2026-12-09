# ベルとタッカーの Keshin2D モデルを作り直す材料

[../keshin2d/](../keshin2d/README.md) のモデルを、画像生成をやり直さずに作り直すための物です。

## 中身

| 場所 | 中身 |
|---|---|
| `<キャラ>/char.json` | Keshin2D の `partsgen/chars/<キャラ>/char.json`（位置・色の条件・揺れ物の設定） |
| `<キャラ>/prompts/` | キャラ専用の指示文（兎・狐の顔のまま描かせる。人の顔・人の歯にしない） |
| `<キャラ>/drawn/` | agy（Nano Banana 3）が描いた部品の絵（1 倍。3 倍の絵は `pipeline.py upscale` で作り直せます） |
| `<キャラ>/edited/` | 手で直した物（下の表） |
| `patches/keshin2d-ff2cfd9-ruosuen.patch` | Keshin2D（コミット `ff2cfd9`）の道具とエンジンに足した変更 |

手で直した物:

| ファイル | 置く場所（作業フォルダ） | 直したこと |
|---|---|---|
| `42_ear_l_placed.png`・`43_ear_r_placed.png` | 直下 | `04_back_hair_3x.png` を x=1536 で左右に切った耳（ベルは、付け根を頭の内側へ、耳の色で延ばした） |
| `12_nose.png` | `face/` | ベル: 透明（鼻は口のキーの中の 1 つだけにする）。タッカー: 暗い鼻の形だけを切り出した（まわりの毛の四角を外した） |
| `eye_crease.png`（タッカー） | `key/` | 二重の線の先の「＋」の切れ端を消した |

ベルの `drawn/30_iris_base.png` は、元の絵を横 0.86 倍にした物です（元の絵の瞳が縦長のため）。

## パッチで足した指定（どれも、書かなければ前と同じ）

- `build.py`: `tone_gmin`（肌の G の下限）・`tone_head_rmin`（頭の塗りの R の下限）・`tone_head_bexclude`（頭の塗りから外す B の範囲）。タッカーの橙の毛と、クリーム色のシャツのえりを分けるため。
- `build2.py`: `key_eye_white_sheet`（白目を、目のシートの開いた目の白目にする）・`hairShellZ` を `model.json` へ通す。
- `keyshape.py`: `--mouth-diff`（口を見分ける色の差の下限。既定 34）。
- `js/avatar.js`: `hairShellZ`（髪のレイヤーの奥行き）。

## 作り直す手順（あらまし）

1. Keshin2D `ff2cfd9` を取ってきて、パッチを当てる（`git apply`）。
2. `char.json` と `prompts/` を `partsgen/chars/<キャラ>/` へ、`drawn/` の絵を作業フォルダ（`KESHIN2D_WORK/<キャラ>/`）へ置き、元の絵を `src.png` として置く。
3. `pipeline.py upscale <キャラ>` → `pipeline.py face <キャラ>`。
4. `edited/` の物を、上の表の場所へ置く（`face` を走らせ直したら、`12_nose.png` を置き直す）。
5. 表情のシートをキーの形にする（`keyshape.py`）:
   - ベルの目: `--white-warm 40 --lash-rb 90 --lash-lum 125 --lash-fill 4000 --lower-rim 8`
   - ベルの口: 指定なし（終わったら `key/mouth_*.png` は、鼻が入ったままにする）
   - タッカーの目: `--white-warm 63 --lash-rb 80 --lash-fill 4000 --dark-static --lower-rim 8 --white-by-lash`
   - タッカーの口: 見本を `_mouthref_nohair_3x.png`（`01_base_nohair_3x.png` の口の線と、鼻から下りる線を塗りつぶした物。鼻は残す）にして `--mouth-diff 90`
6. タッカーの `key/eye_crease.png` を置き直し、`pipeline.py model <キャラ>`。

くわしい経緯は、この材料を入れた PR の本文に書いてあります。
