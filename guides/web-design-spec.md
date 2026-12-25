# 公式プレイヤーポータル（`site/`）設計・公開仕様

対象URL：**https://makeinu1.github.io/DaD_Ruosuen/**（GitHub Actions `deploy-pages.yml` で `site/` のみ配信）。

## 1. 構成とURL互換

- ソース配置：`site/index.html`, `site/llms.txt`, `site/assets/`, `site/docs/`, `site/players/`, `site/adventures/`。
- 現役公開記事は **5本**（`site/assets/site.js` の `SECTIONS` と `site/llms.txt` が常に同一順序）：
  1. `docs/04_自由迷宮都市と組織.md`（ルオスエンを歩く）
  2. `adventures/次の冒険.md`（この街で冒険する）
  3. `adventures/最初の冒険.md`（最初の冒険）
  4. `players/キャラクター作成ガイド.md`（キャラクターを考える）
  5. `docs/01_プレイヤー向け世界観.md`（世界を知る）
- 旧記事ブックマークは `site/assets/site.js` の `ROUTE_ALIASES` で統合先へリダイレクト維持。
- **二重管理禁止**：Pages用に別コピーを作らず、Markdown原稿を直接 fetch して描画する。

## 2. ビジュアル・タイポグラフィ不変条件

- 全5記事共通背景 `#030810`（洞窟黒）、本文色 `#d0dfe9`、見出し `#e3f8ff`、リンク `#80bbde`、明朝（Noto Serif JP）＋Cinzel。
- 本文 16px 以上、ヘッダーナビ 14px 以上、装飾ラベル 12px 以上。
- 単一グローバルヘッダー（PC/スマホ重複なし・キャラ作成ボタン常時表示・読書位置復元）。
- 全5記事で共通の章扉装飾（青白い菱形・装飾線・中央明朝章題・斜体Cinzel副題）。
- 冒頭コンセプトムービー：9場面（スクロール連動、逆スクロール可、reduced-motion・JSなしフォールバック維持）。
- 画風の役割分け：冒頭9場面＝夜景幻想画、街歩き＝ガッシュ＆インク風俗画、冒険＝依頼書・スケッチ、世界史＝銅版画記録画。

## 3. 画像ルール

- 現役WebPと `site/assets/responsive/`（800 / 1200px派生）は `site/` に同梱し単体完結。
- 公開記事に画像を追加・差し替えたら `python3 scripts/build-responsive-art.py` で派生生成し、`site/assets/site.js` の `RESPONSIVE_ART` を同期する。

## 4. 更新・公開前チェック（必須）

```sh
node scripts/sync-reader-release.mjs       # site/ 変更後に必ず実行（index.html + reader-release.json 同時コミット）
node scripts/sync-reader-release.mjs --check
node scripts/verify-public-sources.mjs
node --test tests/site/scroll-story.test.mjs
```

CI（`.github/workflows/verify-site.yml`）は Chromium / WebKit での章扉・キャッシュ回帰テストも自動実行する。
`site/` の変更は `guides/issue-pr-workflow.md` 上の **Tier C（`autonomy:approval`）** であり、作者承認後にマージして `deploy-pages.yml` で公開する。
