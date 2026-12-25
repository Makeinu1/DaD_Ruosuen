# DM専用 地下地理補完台帳ガイド

`world/underground/README.md` の共通規約 v0.3 に従い、[`underground-atlas.json`](underground-atlas.json) を [`../../world/underground/atlas.json`](../../world/underground/atlas.json) と一体で検証します。

- `world` 側の確定事実を重複登録しない。
- `world` から本ファイル（`campaign/secrets/`）への直接参照は禁止（`verify-underground.mjs` で検査）。
- セッション終了後の原記録は各話フォルダ（`episodes/epXX/post-session.json` 等）に残し、確定した地理変化だけを PR で台帳へ昇格させる。

## 第1話 携行図（AREA 1 改訂04）での秘匿境界（参考記録）
- S34（奥棚口）だけを目立たせない。
- 未確認開口の先の通路・地底湖・洞窟内部・巨狼・空雪花・年渡の鯨・天井大断裂の輪郭はプレイヤー配布図に自動掲載しない。
