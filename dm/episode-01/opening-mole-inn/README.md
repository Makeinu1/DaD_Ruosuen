# 第一話オープニング『モグラの寝床』ベル＆タッカー Lookdev 確定記録

2026-11-29 時点の着席ショット（`mole-inn-seated-look`）におけるベル・タッカーの Blender 5.3.0 Lookdev 確定仕様・再現スクリプト・バイナリ台帳をまとめる。

## 既存3Dメッシュ改修 v01（2026-12-02 作者承認）

会話用のベルとタッカーの編集マスター、三面図・表情の比較、002背景での検証は[既存3Dメッシュ改修 v01](npc-bell-tucker-3d/README.md)に収録。以下は2026-11-29の着席ショットの制作記録。

## 確定ルックの要約（QA 判定：`SHIP`）

`blender-skills` および `style-cinematography-director` の基準に基づき、Tripo H2.5 生成モデル特有の「粘土感」「複数視点投影による顔の滲み・ブレ」「左手のスキニング破綻」「青灰色UV余白の漏れ」「背景と矛盾する照明」を段階的に解消した。

1. **原画正面プロジェクション（`scripts/apply_lookdev_step5_proj.py`）**:
   - 承認済み正面原画（`bell-original.png` / `tucker-original.png`、1086×1448）を3Dメッシュへ位置合わせし、継ぎ目のない専用 UV（`UV_Front`）から正面投影。
   - 側面〜背面は法線角度で既存テクスチャへ滑らかにフェードさせ、既存のまばたき切替（`Blink` ドライバー）を維持。
   - 部位別の PBR 分離（毛皮 `Roughness 0.85 / Sheen 0.42`、布 `0.79 / 0.20`、革 `0.54`、真鍮金属 `Metallic 0.86 / Roughness 0.28`、瞳クリアコート）。
2. **タッカー顔面・腕・白背景の個別調律（`scripts/apply_tucker_polish_step6.py`）**:
   - 非線形ワープを使わない純粋な線形 UV 校正（`su=1.1950`, `sv=0.8962`, `uc=0.5105`, `v0=0.0645`）で目・鼻・片笑いを 3D メッシュへ一致。
   - 腕・手（`arm.L/R`, `forearm.L/R`）を投影マスクから除外して革手袋の誤投影を防止。
   - 原画の非背景アルファマスクを焼き込んで投影係数に乗算し、耳縁・頬毛先の紙の白飛びを防止。
3. **背景光源一致ライティング（`scripts/apply_lighting_step7.py`）**:
   - カメラ手前右の強いキーライトを撤去し、酒場背景の物理光源に一致する **右奥ランタン（`440W`, 黄金色）**・**左奥暖炉（`460W`, 橙色, `visible_glossy=False`）**・**手前の柔らかな酒場間接光（`320W`, `size=3.2m`）**・**卓上バウンス（`24W`）** に組み替え、`AgX - Medium High Contrast`（64サンプル）で出力。
4. **左手スキニング修復＆青灰色UV余白の完全除去（`scripts/apply_step8_fix_hand_and_bleed.py`, `scripts/apply_step8_2_tucker_clean.py`）**:
   - タッカーの左手首〜指先の頂点ウェイトを `forearm.L / R` へ再割り当て（`y < -0.02` かつ `tail < 0.10` で尻尾の巻き込みを防止）。
   - 両キャラの元アトラスを実際のUV三角形でラスタライズし、青灰色のUV余白を隣接色で 24px 膨張パディング。さらにタッカーのアトラス内部（耳の付け根・顎下）に残った寒色グレー（3.92%）を暖色インペイントで除去。

## バイナリ成果物台帳（Google Drive 正本）

大容量 `.blend` および確認用 PNG は Google Drive `Ruosuen_Render/mole-inn-lookdev-ab/` に保存済み。

| ファイル名 | サイズ (bytes) | SHA-256 | Google Drive |
| --- | ---: | --- | --- |
| `after-step8-2-bg.png`（確定ルック・背景合成） | 1,468,168 | `2e2624e3be9626d2f4f4fdd5e7544e7a6531ec8a29feaca1c82b8c6187171e84` | [Drive](https://drive.google.com/file/d/1fKXsco_sZyiz_bQ0okYhTLf8083WvFbX/view?usp=drivesdk) |
| `ab-tucker-bluefix-step8-2.png`（タッカー顔・青灰色除去前後） | 205,686 | `58c6a90d6793abdf10a770b44c32d171bc552500c1491127ce2da758d196b2b3` | [Drive](https://drive.google.com/file/d/1POQIw8aXALXg19xnFHHEH6UA3GbHUU1j/view?usp=drivesdk) |
| `ab-tucker-hand-step8.png`（タッカー左手・尻尾修復比較） | 166,650 | `4cf5c5aed0362a85139573d69fbb7d6f621abccaf90a67abf167a32a9a97770e` | [Drive](https://drive.google.com/file/d/1mfCid0mgS_ElY9bEQDL3EhH0mBG9AlV6/view?usp=drivesdk) |
| `mole-inn-seated-look-final.blend`（確定版 `.blend`） | 24,730,795 | `ea01b49e7dfda8a113cfc1147013e1d8851c1fae83aad292a400beea9fb0c35d` | [Drive](https://drive.google.com/file/d/1L08ZIXGJJd8t3eo9P9C4LVpmh0kuMb_D/view?usp=drivesdk) |

## 再現順序（Blender 5.3.0 / Windows）

作業フォルダに `mole-inn-seated-look.blend`、`bell-original.png`、`tucker-original.png`、`seated-background.png` を配置し、順に実行する。

```powershell
blender --background mole-inn-seated-look.blend --python scripts/apply_lookdev_step5_proj.py
blender --background mole-inn-seated-look-step5.blend --python scripts/apply_tucker_polish_step6.py
blender --background mole-inn-seated-look-step6-2.blend --python scripts/apply_lighting_step7.py
blender --background mole-inn-seated-look-step7.blend --python scripts/apply_step8_fix_hand_and_bleed.py
blender --background mole-inn-seated-look-step8.blend --python scripts/apply_step8_2_tucker_clean.py
```

## 2026-11-29時点の次工程

- 本番の `bell-expressions.blend` / `tucker-expressions.blend` への確定 Lookdev 移植（およびベルの待機時閉じ口ドライバー追加）。
- Three.js / ADV 組み込み用の 2048px PBR ベイク済み最新 GLB 書き出し。
