# 第一話終了後 公開運用ランブック（T+48h Living Atlas & ルオスエン瓦版キット）

> **SPOILER WARNING／DM専用・プレイヤー閲覧禁止（`WORLD_POLICY.md §6`）。**
>
> **【絶対禁止・セッション実施前凍結】**
> **第一話「ある年の瀬、ルオスエンにて」の実卓セッションが終了するまで、本キットの生成物を公式Pages（`index.html`・`assets/site.js`・`assets/reader-release.json`・`llms.txt`・`docs/**`・`players/**`・`adventures/**`）および `world/underground/atlas.json` へ絶対に反映しないこと。**
> 本ディレクトリ配下は「第一話終了後 48 時間以内（T+48h）に迷わず安全に公開反映するための事前準備キット」である。

---

## 0. 設計の意図（桜井原則との対応）

本キットは Issue #284（L6-c：霧が晴れる公式Pages＆ルオスエン瓦版）を、セッション終了後 48 時間以内に事故なく・ネタバレゼロで完遂するための運用一式である。

- **桜井氏の動画 #095（ほめてやれ!）**：単なるGP精算で終わらせず、王立地図院の記録にパーティー名と発見日が刻まれ、街角の『ルオスエン瓦版』が一行の働きを語り、公式Pagesの霧が晴れることで、世界の側からプレイヤーの行動を称える。
- **桜井氏の動画 #104（ノーリアクションを排除せよ）**：タッカー・王立地図院・伽藍の塔・星路教会・クェンサの5勢力それぞれに対し、「報告した／一部のみ伝えた／秘匿した／立ち寄らなかった」という選択すべてに世界の反応（または「まだ街は知らない」という沈黙の差分）を返す。
- **桜井氏の動画 #162（続編のありかた）**：第一話を「まだこの街で遊びたい」と思える温かい余韻で締めくくりつつ、第二話以降の核心ネタバレ（モグラ商館の指輪、九聖獣、リヴの正体とクェンサの客分、神核、月の石／月光石など）を一切先出しせず、次話の自然な導線だけを開く。

---

## 1. 同梱ファイル一覧

| ファイル | 役割 |
|---|---|
| `README.md`（本書） | T+48h 公開運用ランブック（手順・ゲート・コマンド一覧） |
| `outcome-schema.json` | 実卓結果JSON（`session-outcome`）の厳密スキーマ定義 |
| `session-outcome-template.json` | 実卓終了後にコピーして記入する結果入力テンプレート |
| `templates/living-atlas-patch-guide.md` | `world/underground/atlas.json` / `dm/underground/atlas.json` 更新規約と差分雛形 |
| `templates/kawaraban-template.md` | 『ルオスエン瓦版』選択連動テンプレート（5勢力＋狼＋鯨＋花便り分岐） |
| `templates/adventure-log-template.md` | `adventures/` 公開用プレイログ雛形（`最初の冒険.md` 準拠の章扉構造・L6-b記念絵枠付き） |
| `scripts/prepare-e01-post-session.mjs` | ドライラン生成＆ハード・ネタバレ検査 CLI（公開領域への自動書込み禁止） |
| `tests/post-session-kit.test.mjs` | 全開示・全秘匿・部分開示・第二話以降ネタバレ遮断・架空ID遮断・公開Pages無変更の自動テスト |

---

## 2. T+48h 公開運用手順

### Gate 0：セッション実施前の厳守事項
- セッション実施前に公式Pages・`world/underground/atlas.json` を更新しない。
- 本キットの検証は常にドライラン出力先（既定の一時ディレクトリまたはリポジトリ外の任意の作業フォルダ）で行う。

---

### Step 1（T+0h〜T+12h）：実卓記録の確定とPL公開同意の確認

1. **原記録の保全（`dm/underground/README.md` 準拠）**
   - セッション中の事実（出発点、実際に通った区間・分岐、観測内容と伝聞の区別、誰に何を報告し何を秘匿したか、狼・花・鯨の実際の結果）を第一話のDMセッション原記録に追記する。
   - **過去の原記録を上書きしない**。未訪問の草案を観測済みに昇格させない。
2. **PL4名の公開同意・プライバシー確認（`WORLD_POLICY.md §6` 必須）**
   - 公式Pagesへ掲載する**パーティー名**と**架空のPC名**について、PL4名全員の公開同意（`pl_publish_consent: true`）を得る。
   - **プレイヤーの実名・SNSハンドル・連絡先・非公開PCシート設定などの個人情報は絶対に記録・コミットしない。**
3. **結果JSONの作成**
   - `dm/episode-01/post-session/session-outcome-template.json` をリポジトリ外の一時作業場所（例：`/tmp/e01-outcome.json`）へコピーし、実卓の事実を入力する。
   - 記録する `atlas_id` は必ず `world/underground/atlas.json` に実在する地図院識別子（例：`AREA:1`, `FACILITY:HOME`, `NODE:GATE`, `ROUTE:3`, `SEGMENT:2`, `NODE:103`, `ROUTE:65`, `SEGMENT:11`, `NODE:104`, `SEGMENT:12`, `NODE:108`, `SEGMENT:34`）のみを用いる。**未登録の洞窟・湖に架空の `NODE:` / `SEGMENT:` 番号や距離を創作してはならない**（`unregistered_observations` の `tmp:e01:...` 暫定キーを使用する）。
   - 各区画・観測について、**発見（`discovery_status`）／報告（`report_status`）／登録（`registration_status`）** を明確に分離して記入する。
   - 5勢力（`tucker`, `cartographers`, `garan`, `seiro`, `quentha`）それぞれの報告状態を `"reported"` / `"partial"` / `"kept_secret"` / `"not_visited"` で明示する。
   - L6-b の4PC集合記念イラストを公開プレイログへ載せる場合は、事前に `AGENTS.md` メディア規定に従い WebP 軽量化（品質85起点、寸法・前後bytes・削減率・原本保全を記録）したうえで `assets/<filename>.webp` を指定する（未用意なら `null`）。

---

### Step 2（T+12h〜T+24h）：ドライラン生成＆ハード・ネタバレ検査

結果JSONから候補原稿と台帳差分計画を**ドライラン領域**へ生成する（公開ディレクトリへの出力はCLI側で物理的にブロックされる）：

```sh
node scripts/prepare-e01-post-session.mjs \
  --outcome /tmp/e01-outcome.json \
  --out /tmp/e01-post-session-staging
```

CLIは以下を自動検証し、1件でも違反があれば非ゼロ終了して公開候補を出力しない：
1. **スキーマ＆論理整合チェック**：必須項目・5勢力キー・`whale_seen: false` なのに `whale_disclosed: "reported"` などの矛盾を拒否。
2. **PL同意ゲート**：`pl_publish_consent !== true` の場合、公開候補の生成を停止（DM内部下書き確認のみ行う場合は `--allow-no-consent-dm-draft` を明示指定）。
3. **地図院ID実在チェック**：`world/underground/atlas.json` を読み取り専用で参照し、実在しない `atlas_id`・`anchor_atlas_id` や不正な `tmp:` 形式を即座に拒否。
4. **ハード・ネタバレブロックリスト検査**：
   - **第二話以降のDM秘匿語句（常時禁止）**：`モグラ商館の指輪`, `Ring of Mind Shielding`, `精神遮蔽の指輪`, `九聖獣`, `リヴ`, `Liv`, `クェンサの客分`, `神核`, `月の石`, `月光石`, `ムーンストーン`, `moonstone`, `真月石`, `dm/` へのリンク。
   - **実卓の `kept_secret` / `not_visited` 動的ブロック**：秘匿された区画ID（例：`SEGMENT:34` / `S34`）、秘匿された鯨・狼・湖／群生地・勢力報告・`secret_keywords`・`extra_secret_terms` が1文字でも公開候補へ漏れた場合は即時失敗。

生成された4ファイルを目視確認する：
- `/tmp/e01-post-session-staging/kawaraban-e01-candidate.md`（ルオスエン瓦版 候補）
- `/tmp/e01-post-session-staging/adventure-log-e01-candidate.md`（公開プレイログ 候補）
- `/tmp/e01-post-session-staging/living-atlas-patch-plan.md`（地理台帳PR差分計画）
- `/tmp/e01-post-session-staging/spoiler-audit-report.json`（検査証跡）

手動で文言を推敲した場合は、公開配置前に必ずファイル単体監査を再実行する：

```sh
node scripts/prepare-e01-post-session.mjs \
  --outcome /tmp/e01-outcome.json \
  --audit-file /tmp/e01-post-session-staging/adventure-log-e01-candidate.md
```

---

### Step 3（T+24h〜T+36h）：作者承認と慎重な公開反映（実卓後PRのみ）

作者が目視承認し、`pl_publish_consent === true` を満たした項目だけを専用PRで反映する：

1. **地下地理台帳の更新（任意・承認分のみ）**
   - `templates/living-atlas-patch-guide.md` および `living-atlas-patch-plan.md` に従い、承認済みの `REPORT` 追加・履歴追記のみを `world/underground/atlas.json` へ反映する。
   - **未訪問・`kept_secret` の地点は絶対に霧を晴らさない**（`SEGMENT:34.to` は `null` のまま維持し、DM専用補完は `dm/underground/atlas.json` のみに置く）。
2. **公開プレイログ／瓦版の配置（承認分のみ）**
   - `adventures/` 配下へ承認済み Markdown を配置する（`WORLD_POLICY.md §5` に従い、Pages用に別コピーを作らずリポジトリの単一Markdownを正本とする）。
   - L6-b 4PC記念イラスト（WebP）を追加した場合は `assets/` へ配置後、レスポンシブ派生を生成して `assets/site.js` の `RESPONSIVE_ART` を同期する：
     ```sh
     python3 scripts/build-responsive-art.py
     ```
3. **公式Pages公開メニュー・AI案内・リリース指紋の同期（メニューへ載せる場合のみ）**
   - **作者承認がある場合のみ**、`assets/site.js` の `SECTIONS` を更新し、`llms.txt` の公開記事一覧を `SECTIONS` と同一順序で同期する（未承認で既存5記事メニューを無断拡張しない）。
   - `index.html`・`assets/site.js`・公開Markdownのいずれかを変更した場合は、必ずリリース指紋を同期し、`index.html` と `assets/reader-release.json` を同じコミットに含める：
     ```sh
     node scripts/sync-reader-release.mjs
     ```

---

### Step 4（T+36h〜T+48h）：公開前フル検証ゲートとプレイヤー共有

PR作成・マージ前に以下すべてを実行し、全合格を確認する：

```sh
node scripts/sync-reader-release.mjs --check
node scripts/verify-public-sources.mjs
node scripts/verify-underground.mjs
node --test tests/underground.test.mjs
node --test tests/post-session-kit.test.mjs
node --test tests/scroll-story.test.mjs
```

地理台帳を変更したPRでは、マージ結果上で並行変更・履歴不変チェックも実行する：

```sh
node scripts/verify-underground.mjs \
  --target <TARGET_SHA> --head <HEAD_SHA> --merge-base <MERGE_BASE_SHA>
```

ブラウザ実測テスト（ローカルサーバをポート `8819` で起動した状態で実行）：

```sh
node tests/navigation.browser.cjs
```

マージ後、GitHub Pages（`https://makeinu1.github.io/DaD_Ruosuen/`）のデプロイ完了と実表示・モバイル可読性を目視確認してから、4名のPLへ公式PagesのURLを案内する（`WORLD_POLICY.md §5`：デプロイ確認前に共有しない）。
