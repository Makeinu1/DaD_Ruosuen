# ルオスエン瓦版 選択連動テンプレート（第一話終了後・新春号外）

> **DM専用テンプレート（セッション実施前公開禁止）。**
> 本書は `scripts/prepare-e01-post-session.mjs` が実卓結果JSONから自動組み立てる際の文章基準であり、手動編集時のガイドも兼ねる。
>
> **設計基準**：
> - 桜井 `#095 ほめてやれ!`：報告・功績を街の声として具体的に称える（パーティー名・発見日・街の変化）。
> - 桜井 `#104 ノーリアクションを排除せよ`：5勢力への「報告／一部／秘匿／未訪問」すべてで記事の見え方が変わる。
> - 桜井 `#162 続編のありかた`：次の年・次の冒険への期待だけを残し、第二話以降の核心ネタバレ（モグラ商館の指輪、九聖獣、リヴ／クェンサの客分、神核、月の石／月光石）は**絶対に書かない**。

---

## 紙面構成（1本・短編瓦版）

```markdown
# ルオスエン瓦版 — {{kawaraban_issue_label}}

*RUOSUEN BROADSHEET — YEAR'S END*

> {{in_world_date}}（記録日：{{session_date}}）／西広場・大昇降機前 刷り立て一枚

## 地下街道の便り：<wbr>年の瀬の測量帳より

*DISPATCH FROM THE UNDERGROUND*

{{BLOCK_A_CARTOGRAPHERS}}

{{BLOCK_B_WOLF_SAFETY}}

## 街角の噂と、<wbr>新しい年の気配

*WHISPERS OF THE NEW YEAR*

{{BLOCK_C_SEIRO_AND_WHALE}}

{{BLOCK_D_CITY_ECHOES}}

---

{{BLOCK_E_NEXT_YEAR_HOOK}}
```

---

## 選択連動ブロック分岐仕様

### Block A：王立地図院・街道現況（`faction_reports.cartographers`）
- **`reported`**：
  - パーティー名（`{{party_name}}`）と観測日（`{{session_date}}`）を明記し、アルデン大街道（`ROUTE:3`）から `ROUTE:65` 方面の現況報告が王立地図院へ届いたことを伝える。
  - `SEGMENT:34` が `reported` の場合のみ「レムナ谷の先から折り返す無名横道（S34）周辺の最新所見が控え帳へ書き留められ、年明けの測量照合を待つ」旨を記す（測量完了・正式採番済みとは書かない）。
- **`partial`**：
  - `{{party_name}}` から `ROUTE:65` 沿いの通行現況が寄せられたことを短く報じる。秘匿された横道や奥の地形には一切触れない。
- **`kept_secret` / `not_visited`**：
  - 年末の王立地図院が今年の台帳を閉じ、アルデン大街道と65番街道の定例整備を終えて年越し支度に入った穏やかな光景を描く。新報告があったとは書かない。

### Block B：街道の安全・狼の動向（`wolf_report_status` × `wolf_outcome`）
- **`wolf_report_status === "reported"` かつ `wolf_outcome` が `defeated` / `driven_off` / `cured_and_left`**：
  - 65番街道の奥手で探索者を遠ざけていた大柄なはぐれ狼の騒動が、年越し前にようやく収まったと安堵の報を載せる。`cartographers` または `tucker` が `reported` なら `{{party_name}}` の働きとして讃える。
- **`wolf_report_status === "reported"` または `"partial"` で、`wolf_outcome` が `bypassed` / `retreated`**：
  - 門（GATE 1）の掲示に注意喚起が貼られたと伝える。65番街道の南手から外れた脇道に気の立った大狼が居座っているため、単独行動や無警戒の明かりを控えるよう呼びかける。
- **`wolf_report_status === "kept_secret"` / `"not_visited"`、または `wolf_outcome === "kept_secret"` / `"not_encountered"`**：
  - **狼に一切触れない**。代わりに、大昇降機（HOME）の年末最終便（22時）を逃さぬよう門番が提灯を揺らしている街角風景のみを載せる。

### Block C：星路教会・年明けの気配（`whale_seen` × `whale_disclosed` × `faction_reports.seiro`）
- **`whale_seen === true` かつ `whale_disclosed === "reported"` かつ `faction_reports.seiro === "reported"`**：
  - 星路教会の聖堂に年明け早々の静かな熱気が広がっていることを報じる。年の瀬の地下で「年渡の鯨」を目にしたという知らせを受け、教会では新春巡礼の灯り支度が早まったという（**「九聖獣」などの第二話以降の教義秘匿語句は絶対に使用しない**）。
- **`whale_seen === true` かつ `whale_disclosed` が `"reported"` または `"partial"` かつ `faction_reports.seiro !== "reported"`**：
  - モグラの寝床の湯気の向こうで交わされる小さな噂として描く。「年の瀬の地下で、空へ雪が舞うような景色と大きな影を見た者がいるらしい」——半信半疑の笑い声の傍らで、古参の探索者だけが杯を止めて聞き入っていたという。
- **上記以外（`!whale_seen` または `whale_disclosed === "kept_secret"` / `"not_applicable"`）**：
  - **鯨・巨大な影・空へ舞う雪に一切触れない**。星路教会が年の瀬の祈りと新春の巡礼支度を整え、河港と空中港から帰省客が旅立っていく穏やかな師走の街を描く。

### Block D：街の反響（`garan` / `tucker` / `flower_delivered` / `quentha`）
- **`garan === "reported"`**：伽藍の塔の書庫へ、冬の地下植物に関する生きた現地所見が新しく収められたと一行添える（`flower_location_status` が `kept_secret` の場合は群生地や地底湖の場所には触れない）。
- **`garan === "partial"`**：伽藍の塔の研究員が年末の整理の合間に「年明けにもう少し詳しい話を聞きたい」と書き残した旨を軽く添える。
- **`tucker === "reported"`**：モグラ商館のチクタク掲示板が年内の札を下ろしたあと、世話役のタッカーが上機嫌で来年の帳面に新しい頁を開いていたと伝える。
- **`flower_delivered === "full"` / `"partial"`**：西広場の配達員が年の瀬の鐘の前に白い花を添えた便りを抱えて駆けていったという、街角のほほえましい小景を添える（ラウルの個人事情や花付きカードの演出ネタバレは書かない）。
- **`quentha === "reported"` / `"partial"`**：裏通りの古い石畳でも、年の瀬の小さな働きぶりが静かに語り草になっていると一行だけ匂わせる（**リヴやクェンサの客分など第二話以降の秘匿設定は一切書かない**）。

### Block E：次の一年へ（共通結び・桜井 `#162`）
- 新しい年のルオスエンにまだ手つかずの道と仕事が待っていること、年の瀬をくぐり抜けた者たちの次の旅が楽しみであることを、2〜3文の余韻で結ぶ。
