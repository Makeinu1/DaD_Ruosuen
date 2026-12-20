# Living Atlas 更新パッチガイド（第一話終了後専用）

> **DM専用（`WORLD_POLICY.md §4 / §6`・`world/underground/README.md` v0.3 準拠）。**
> **セッション実施前に `world/underground/atlas.json` および `dm/underground/atlas.json` を変更しないこと。**

---

## 1. 絶対原則（`world/underground/README.md` v0.3 との完全整合）

1. **4イベントの厳格な分離**
   - **PCの発見（`discovery_status`）**
   - **組織・地図院への報告（`report_status`）**
   - **地図院による測量・正式登録（`registration_status`）**
   - **作者による公式採用（`approval: "accepted"`）**
   - これらを絶対に混同しない。PCが踏破して報告しただけでは `certainty: "reported"` であり、測量済みの `"surveyed"` には昇格しない。
2. **番号・距離・標高の捏造禁止**
   - 既存IDは `world/underground/atlas.json` の実在レコードのみを参照する（第一話標準経路：`AREA:1`, `FACILITY:HOME`, `NODE:GATE`, `ROUTE:3`, `SEGMENT:2`, `NODE:103`, `ROUTE:65`, `SEGMENT:11`, `NODE:104`, `SEGMENT:12`, `NODE:108`, `SEGMENT:34`）。
   - `SEGMENT:34` の先（洞窟・地底湖）に**架空の `NODE:128` や `SEGMENT:44` を勝手に採番しない**。地図院の正式採番前は必ず暫定キー `tmp:e01:<target>`（`registration: "pending"`）を用いる。
   - 実測していない経路長・標高差は必ず `null` のまま保持する。
3. **履歴の追記専用・旧レコード不変**
   - 既存IDを削除・再利用しない。
   - `lifecycle: "retired"` のレコードは一切変更しない。
   - 既存 `REPORT` は不変。訂正や受領は新しい `REPORT` を追加し、`source` で元の記録へ紐づける。
   - 既存レコードを1箇所でも変更する場合は、`history` 配列の末尾へ `{ kind, at, reason, source }` を必ず追記する。
4. **単方向境界（`world/` → `dm/` 参照禁止）**
   - `world/underground/atlas.json` から `dm/underground/atlas.json` のIDを絶対に参照しない（`scripts/verify-underground.mjs` がエラーで遮断する）。

---

## 2. 霧（Fog of War）開示マトリクス

| 実卓の結果 | `world/underground/atlas.json`（公式台帳） | `dm/underground/atlas.json`（DM補完台帳） |
|---|---|---|
| **未訪問（`not_visited`）** | **変更なし**。霧はそのまま維持する。 | **変更なし**。未訪問の草案を観測済みにしない。 |
| **踏破したが秘匿（`kept_secret`）** | **霧を晴らさない**。`SEGMENT:34` は `to: null` を維持し、新規 `REPORT` も入れない。 | 必要時のみ `tmp:e01:...`（`registration: "pending"`）＋ `refines: "SEGMENT:34"` としてDM補完へ記録。`REPORT` は `reported_at: null`、`knowledge_holders: ["<party_name>"]`。 |
| **一部のみ報告（`partial`）** | **報告された事実だけ**を不変の `REPORT` として追加（例：`SEGMENT:34` 周辺の通行状況・狼の動向）。終端・湖が未開示なら `SEGMENT:34.to` は `null` のまま。 | 非公開の洞窟内部・地底湖のみを `dm/underground/atlas.json` 側へ分離保持する。 |
| **地図院へ詳細報告（`reported`）** | 報告者（`party_name`）・観測時点・報告時点を明記した `REPORT`（`certainty: "reported"`）を追加。作者承認がある場合のみ、`tmp:e01:...` で未測量接続候補を提案可（正式採番は最新 `main` 確認＋作者承認後）。 | DM専用背景（巨狼の魔石由来、年渡の鯨の生態、第二話以降の伏線など）は引き続き `dm/` のみに留める。 |

---

## 3. 準拠JSONスニペット（`scripts/verify-underground.mjs` v0.3 対応）

### 3.1 地図院への報告受領 `REPORT`（`world/underground/atlas.json` の `reports` へ追加する例）

```json
{
  "id": "tmp:e01:report-s34-cartographers",
  "name": null,
  "registration": "pending",
  "approval": "provisional",
  "lifecycle": "active",
  "source": "dm/episode-01/README.md#セッション終了後メモ",
  "history": [],
  "subjects": ["NODE:108", "SEGMENT:34"],
  "observer": "<party_name>",
  "observed_at": "<session_date>（第一話・年の瀬）",
  "reported_at": "<session_date>（帰還後・王立地図院窓口）",
  "knowledge_holders": ["<party_name>", "王立地図院"],
  "certainty": "reported",
  "claim": "ROUTE:65のNODE:108から分岐するSEGMENT:34の通行現況および先の地形に関する報告を受領。地図院による現地測量は未実施。"
}
```

### 3.2 既存レコードを更新するときの `history` 追記形式（必須）

```json
{
  "kind": "knowledge",
  "at": "<session_date>（第一話終了後）",
  "reason": "第一話実卓での観測報告を受領（詳細測量は未実施）",
  "source": "dm/episode-01/README.md#セッション終了後メモ"
}
```

※ `kind` に使える値は `world_change` / `correction` / `registration` / `survey` / `reorganization` / `knowledge` / `approval` の7種のみ。

### 3.3 秘匿された終端をDM補完台帳へ記録する形式（`dm/underground/atlas.json` 専用）

`world/underground/atlas.json` 側の `SEGMENT:34`（`from: "NODE:108", to: null`）を書き換えずに、DM側だけで終端を補完する場合：

```json
{
  "nodes": [
    {
      "id": "tmp:e01:s34-cave-mouth",
      "name": null,
      "registration": "pending",
      "approval": "provisional",
      "lifecycle": "active",
      "source": "dm/episode-01/cave-dungeon-v01.md",
      "history": [],
      "kind": "cave_entrance",
      "area": "AREA:1",
      "position": null
    }
  ],
  "segments": [
    {
      "id": "tmp:e01:s34-refinement",
      "name": null,
      "registration": "pending",
      "approval": "provisional",
      "lifecycle": "active",
      "source": "dm/episode-01/cave-dungeon-v01.md",
      "history": [],
      "from": "NODE:108",
      "to": "tmp:e01:s34-cave-mouth",
      "refines": "SEGMENT:34",
      "geometry": "unknown",
      "length_m": null,
      "elevation_change_m": null,
      "methods": [
        {
          "mode": "walk",
          "direction": "both",
          "state": "passable",
          "facility": null,
          "condition": null
        }
      ]
    }
  ]
}
```

---

## 4. 台帳PR作成前の必須チェックコマンド

```sh
node scripts/verify-underground.mjs
node --test tests/underground.test.mjs
# PRマージ結果の検査（変更履歴追記・旧ID不変・並行競合チェック）
node scripts/verify-underground.mjs \
  --target <TARGET_SHA> --head <HEAD_SHA> --merge-base <MERGE_BASE_SHA>
```

- 地理台帳の更新は**自動で公式Pagesへ公開されない**（`WORLD_POLICY.md §4`）。
- プレイヤー配布用の携行図（例：AREA 1 絵地図の次版）へ反映するかは、必ず作者が別途判断する。
