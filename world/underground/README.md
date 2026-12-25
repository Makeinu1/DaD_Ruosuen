# 王立地図院 — 地下地理台帳 v0.3

王立地図院の識別子体系をそのまま運用する構造化正本です（規約：[`WORLD_POLICY.md`](../../WORLD_POLICY.md) §4）。

## 主要ファイル

- [`atlas.json`](atlas.json)：ネタバレを含まない採用・暫定採用地理（AREA 1 含む）
- [`area-design-guide.md`](area-design-guide.md)：AREA設計・採番・作図ガイド
- [`terminal-geography.md`](terminal-geography.md)：ターミナル立体地理設計 v0.5（地上〜HOME〜GATE）
- [`maps/area-1/area-1-institute-ja-r04.webp`](maps/area-1/area-1-institute-ja-r04.webp)：AREA 1 携行図 改訂04（軽量参照版）。印刷A3 PDF は `campaign/media-manifest.json`（`map:area1-r04-a3-pdf`）、旧r03は `Makeinu1/DaD_Ruosuen-ep01-archive` に保全。
- **DM専用補完台帳**：[`campaign/secrets/underground-atlas.json`](../../campaign/secrets/underground-atlas.json)（`world` からの直接参照禁止）
- **検証スクリプト**：[`scripts/verify-underground.mjs`](../../scripts/verify-underground.mjs) / [`tests/world/underground.test.mjs`](../../tests/world/underground.test.mjs)

## 必須ルール（要点）

1. ID体系：`AREA:` / `NODE:` / `SEGMENT:` / `ROUTE:` / `FACILITY:` / `REPORT:`（未採番のみ `tmp:<scope>:<name>`）。架空の番号や距離を捏造しない。
2. 変更時は `history[]` に追記し、旧ID・原報告を削除しない。
3. 発見・報告・測量登録・世界変化・訂正を別イベントとして記録する。
4. `world` から `dm`（`campaign/secrets/`）への参照は禁止。
5. 編集後は必ず以下を実行：

```sh
node scripts/verify-underground.mjs
node tests/world/underground.test.mjs
```

PRではマージベースとの並行変更競合チェック（`--target` / `--head` / `--merge-base`）がCIで自動実行されます。
