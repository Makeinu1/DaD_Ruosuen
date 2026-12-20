# 冒険の記録 公開用テンプレート（第一話プレイログ候補）

> **DM専用テンプレート（セッション実施前公開禁止）。**
> 採用・公開時の書式は [`adventures/最初の冒険.md`](../../../../adventures/最初の冒険.md) および `AGENTS.md`（Web architecture / Publishing）に厳密準拠する。
>
> **書式チェックリスト**：
> - 章扉（H2）は `## 日本語見出し`＋直下の単独イタリック英語大文字ラベル（`*CHAPTER ...*`）のみ。見出し内の `<wbr>` / `<br>` は自然な日本語語節境界のみ。
> - 記念イラスト（L6-b）を挿入する場合は、`assets/` 配下の WebP 軽量化済み画像のみ使用し、公開前に `python3 scripts/build-responsive-art.py` と `assets/site.js` の `RESPONSIVE_ART` 同期、および `node scripts/verify-public-sources.mjs` 合格を確認する。
> - 末尾の単独 Markdown リンクを唯一の次ページ導線にする（章扉の中へ移動しない）。
> - PL実名・個人情報・未訪問／`kept_secret` 事実・第二話以降ネタバレは絶対に含めない。

---

## 公開 Markdown 構造テンプレート

```markdown
# 第一話の記録

## 第一話<br>ある年の瀬、<wbr>ルオスエンにて

*CHAPTER I — PLAYLOG*

{{OPTIONAL_COMMEMORATIVE_ART_LINE}}

> **記録日**：{{session_date}}（作中：{{in_world_date}}）
>
> **一行**：{{party_name}}（{{pc_names_joined}}）

年の瀬、自由迷宮都市ルオスエン。

大昇降機の響きと帰省客のざわめきが残る街で、四人の冒険者がひとつの小さな頼み事から地下へ向かった。

{{SECTION_ROUTE_AND_DISCOVERIES}}

{{SECTION_HIGHLIGHTS}}

{{SECTION_RETURN_AND_ECHOES}}

## 新しい年へ、<wbr>次の<wbr>冒険へ

*THE JOURNEY CONTINUES*

年の瀬の小さな依頼は、四人がこの街で歩み始める最初の一歩になった。

明かりを直し、地図に新しい印を書き足した先で、次の冒険が静かに待っている。

[この街で冒険する](次の冒険.md)
```

---

## セクション別の秘匿・公開ガードルール

1. **`{{OPTIONAL_COMMEMORATIVE_ART_LINE}}`**
   - `optional_commemorative_art_path` が有効な `assets/*.webp` のときのみ `![{{party_name}}の記念画](../assets/<filename>.webp)` を出力する。
   - `null` の場合は既存公開画（例：`../assets/ruosuen-first-adventure-b.webp`）をそのまま使うか、画像行を省略して文章のみで整える（`dm/` 配下の未公開画像を絶対に参照しない）。
2. **`{{SECTION_ROUTE_AND_DISCOVERIES}}`**
   - `explored_zones` のうち、`discovery_status !== "not_visited"` かつ `report_status !== "kept_secret"` の区間のみを自然な日本語で列挙する。
   - 地図院の正式ID（例：`ROUTE:3`, `ROUTE:65`）を記す場合でも、`world/underground/atlas.json` に実在する名称・番号だけを使い、未測量距離や架空番号を書かない。
   - `SEGMENT:34` や洞窟・地底湖が `kept_secret` の場合は「既知の街道の先へ足を延ばした」程度の表現に留め、秘匿された地名・記号・発見内容を一切書かない。
3. **`{{SECTION_HIGHLIGHTS}}`**
   - `public_notes.highlights` に記入された卓の名場面（公開合意済みの範囲）を箇条書きではなく読み物として自然な段落に整える。
   - すべての文面は `scripts/prepare-e01-post-session.mjs` のハード・ネタバレ検査を通過しなければならない。
4. **`{{SECTION_RETURN_AND_ECHOES}}`**
   - `flower_delivered`（花便りの結末）、`wolf_outcome` × `wolf_report_status`、`whale_seen` × `whale_disclosed`、`faction_reports` の結果に応じて、**街と仲間に届いた確かな手応え**を2〜3段落で結ぶ。
   - プレイヤーが意図的に秘匿した事実は、公の記録であるプレイログにも書かず「四人の胸のうちに残された」ことさえ匂わせ過ぎない（秘匿キーワード完全不出現）。
