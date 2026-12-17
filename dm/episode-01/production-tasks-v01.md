# 第一話 制作タスク一覧・スレッド起動プロンプト v0.3

> 2026-11-26 初版提案（履歴）。2026-11-29 作者指示によるPR整理で現在値を追記。2026-12-13 に映像の現在値を更新、2026-12-17 に全工程の現在値を同期。PR #56はmainに統合済み。各IDは固定し、追加時は末尾番号を使用。現在値は下記2026-12-17節を優先。各タスク別のPRで承認を取り、タスク実装とマージ済みを区別する。個別PRは本書の作成だけでは開設しない。

| ID | タスク | 優先 | 前提 | 成果物 |
|---|---|---|---|---|
| E01-01 | 洞窟ダンジョン・戦闘設計 | P0 | なし | 洞窟稿・図面・戦闘裁定・接続座標/距離/時間 |
| E01-02 | 地底湖の詳細地図・月光の設計 | P0 | 01・09（映像先行） | 地図・断面・作中時計・照射/動線整合検証 |
| E01-03 | 報酬・経済バランス | P0 | なし（01/02の成果条件確定後に最終照合） | 卓用報酬表・費用表・事前提示文・精算手順 |
| E01-04 | 導入・街での準備・情報収集 | P0 | 01・03 | 導入台本・情報開示表・携行図案内・準備チェック |
| E01-05 | 地下街道の遭遇表完成 | P0 | 01・03 | 完成D100表・裁定・確率/時間検証 |
| E01-06 | 年渡の鯨・特殊裁定 | P0 | 02 | DM裁定早見・接近図・例外ケース検証・映像接続条件 |
| E01-07 | 元冒険者・終幕・カード | P1 | 03・06 | 終幕台本・人物設定案/承認記録・カード原稿/制作指示 |
| E01-08 | 卓上・プロジェクター用素材 | P1 | 01・02・04・05・07 | 素材一覧・必要な画像/印刷物・再生/投影確認 |
| E01-09 | エンディング映像の完成 | P1 | 先行制作（06参照、02確定後に最終照合） | 監督レビュー・完成映像/参照先・上映仕様 |
| E01-10 | DM用統合進行マニュアル | P0 | 01〜07（08/09の素材仕様と照合） | DM早見表・詳細手順・時計/報酬チェック・素材キュー |
| E01-11 | 全編プレイテスト・完成監査 | 最終 | 01〜10 | テスト記録・不具合一覧・修正確認・完成判定 |

## 2026-11-26 作者指定：残作業の制作順序

**E01-09の上映版が完成。** E01-02では[完成映像の空間情報](ending/current/README.md)と採用済み探索七場面を照合し、地図・断面・時刻を確定する。矛盾は作者に確認し、02確定後に09/06の最終整合を確認する。

## 2026-12-17 制作状況（現在値）
やりかけの作業は GitHub Issue の[残作業一覧 #126](https://github.com/Makeinu1/DaD_Ruosuen/issues/126)（各作業の Issue へのリンク付き）で追跡する。設計・原本のマージと、全完了条件／実卓合格を区別する。採用値は各担当の最新mainの成果物を優先する。2026-11-29／2026-12-10時点の表はGit履歴に残す。空雪花はFL-01 v0.9（外萼5＋内花弁5）を使用し、旧五弁の外観を参照しない。

| ID | 現在値 | 残作業・依存 |
|---|---|---|
| E01-01 | [#61](https://github.com/Makeinu1/DaD_Ruosuen/pull/61) 洞窟・はぐれ狼設計、[#93](https://github.com/Makeinu1/DaD_Ruosuen/pull/93) 巨狼 v0.2、[#190](https://github.com/Makeinu1/DaD_Ruosuen/issues/190)/[#208](https://github.com/Makeinu1/DaD_Ruosuen/pull/208) 魔石200GP改訂、[#228](https://github.com/Makeinu1/DaD_Ruosuen/pull/228) 案C＋A2横1枚統合絵地図 r01（PL/DM PDF・[cave-dungeon-v01.md](cave-dungeon-v01.md)）統合済 | 実寸試し刷り・駒確認（`#154`）、4PC確定後の戦闘バランス（`#119`）、S34・湖接続の最終照合 |
| E01-02 | **2026-12-17 方針更新**：紙面の地底湖A2マップは制作せず（旧 Draft [#60](https://github.com/Makeinu1/DaD_Ruosuen/pull/60) は不採用・履歴扱い）、[#228](https://github.com/Makeinu1/DaD_Ruosuen/pull/228)/[#231](https://github.com/Makeinu1/DaD_Ruosuen/pull/231) で地底湖投影差分5枚（`010b`・`011a`・`011b`・`011c`・`012b`）を含む9段階投影進行へ統合済 | 詳細時刻・未確定の地理座標は自由メモ併用で実卓運用（未決裁定は `#159`） |
| E01-03 | [#59](https://github.com/Makeinu1/DaD_Ruosuen/pull/59) 報酬・費用設計、[#190](https://github.com/Makeinu1/DaD_Ruosuen/issues/190)/[#208](https://github.com/Makeinu1/DaD_Ruosuen/pull/208) 巨狼の魔石200GP・地図院紹介割引10GP・夜目薬在庫なし反映済 | 未決裁定（`#159`：前渡し・救援等）と4PC確定後の実卓精算確認 |
| E01-04 | [#62](https://github.com/Makeinu1/DaD_Ruosuen/pull/62) 導入・自由準備、[#227](https://github.com/Makeinu1/DaD_Ruosuen/pull/227) AREA 1 絵地図 改訂04（GATE 1・手描き淡彩）＋依頼メモ4行同期済 | 4PC確定後の導入・支給品調整（`#119`）、実卓確認 |
| E01-05 | [#63](https://github.com/Makeinu1/DaD_Ruosuen/pull/63) D100遭遇表全55枠、[#100](https://github.com/Makeinu1/DaD_Ruosuen/pull/100) 珍獣ハンター、[#189](https://github.com/Makeinu1/DaD_Ruosuen/issues/189) 6枠調整、[#201](https://github.com/Makeinu1/DaD_Ruosuen/pull/201) DMコンソール全55枠同期済 | 実卓での時間・資源記録 |
| E01-06 | [#64](https://github.com/Makeinu1/DaD_Ruosuen/pull/64) 鯨裁定・早見表統合済、DMコンソール20秒タイマー・A〜D上映導線実装済 | 4PC確定・機材リハーサル（`#117`）でのVLC切替確認 |
| E01-07 | [#65](https://github.com/Makeinu1/DaD_Ruosuen/pull/65) 終幕・カード設計、[#215](https://github.com/Makeinu1/DaD_Ruosuen/pull/215)/[#217](https://github.com/Makeinu1/DaD_Ruosuen/pull/217) ラウル工房C採用統合済 | 実物カード・造花の製作・印刷確認（`#154`）、実卓 |
| E01-08 | **投影31枠・印刷原稿一式をmain統合済**：[投影素材マップ](session-console/E01_ASSET_MAP.md)（HDピクセルA2 23枚＋工房C 1枚＋projection直配信7枚：012v・地底湖差分5枚［`#228`］・伽藍の塔空雪花スケッチ［`#229`］）、[印刷セット](print/README.md)（AREA 1 改訂04・洞窟案C A2 r01・標本A4・終幕カード・進行票）、[原画カタログ](../art-gallery/README.md)（`#233`） | 物理の試し刷り・駒サイズ確認（`#154`）、会場プロジェクターでの視認性リハーサル（`#117`） |
| E01-09 | [A10 上映版](ending/current/README.md)完成（音声込み81.25秒、1080p、24 fps、main登録済） | 実機投影・外部VLC切替・USB予備再生の確認（`#117`） |
| E01-10 | [DMコンソール v3.4 RC1](session-console/README.md)（[#110](https://github.com/Makeinu1/DaD_Ruosuen/pull/110)〜[#232](https://github.com/Makeinu1/DaD_Ruosuen/pull/232)）・[全編演出設計図 v1.1](session-console/FULL_SESSION_DIRECTION_BLUEPRINT.md)・[NPC情報開示早見表](npc-information-matrix-v01.md) 統合済。投影31枠・Ver.4音声・109 Q&A・実戦UX保護（`#195`/`#232`）・Cloudflare Pages（`ruosuen-opening`）配信対応済 | 実機リハーサル（`#117`）・4PCデータ投入（`#119`） |
| E01-11 | 全編完成監査未完了。[2026-12-07 シミュレーション卓](playtest-notes-20261207.md)の記録あり（実卓ではない） | 未決裁定（`#159`）、実PC・机上／実卓・機材リハーサル（`#117`/`#119`） |

補助制作（E01番号は増やさない）：
- 地下交通美術：B-02/C-02/C-03は造形承認済み・参照画登録済み（`stills/references/UG-P04-*-r01.webp`、2026-11-29）、C-04不採用・B-03制作中止。PORT全景→GATE周辺（A03-GATE-01）。最新の[地下交通美術設定](stills/underground-transport-bible.md)を参照。
- 動くNPC・開幕音声：[#111](https://github.com/Makeinu1/DaD_Ruosuen/pull/111) でベルとタッカーの動く立ち絵（[Keshin2D](../../tools/portrait-motion-lab/README.md)）を統合済み（肩・体幹フェーズ1は Draft [#226](https://github.com/Makeinu1/DaD_Ruosuen/pull/226) で確認中）。開幕音声は [Ver.4 正式音声](opening-voice/ver4/README.md) をコンソール統合済み（試聴・最終確認は `#185`）。#74の[モグラの寝床Lookdev](opening-mole-inn/README.md)は別成果として統合済み。実卓での投影・再生確認は未実施。
- 音楽：[音楽制作台帳](../music/README.md)。第一話は[卓用BGM 6曲構成](../music/table-mix/README.md)（うち街・地下街道・洞窟・戦闘の4曲を卓用Table版へ更新、WaltzとCoverは従来版継続）をコンソール統合済み。実機聴感・実卓は未確認。以下は過去の制作記録。#71はS14制作記録・共通エンジン計画（音声原本未転送、エンジン未実装）。#77は地下街道BGM R17-Aの作者採用・登録済み（MP3全体の独立再取得照合は未完）。街中探索BGMは[The City's Little Secrets R12](../music/the-citys-little-secrets/README.md)を作者採用・完成（軽量MP3・MIDI・ソース、圧縮版試聴・実卓未検証）。
- 画像PRは2026-11-29作者指示により軽量化必須、MP3も可能な範囲で圧縮。[AGENTS.mdのメディア資産規則](../../AGENTS.md#media-assets-mandatory-author-dm-maintenance)を適用する。原本保全・転送と投影／聴感採用を区別する。

設計・素材・DMコンソールの主要PRは `main` へ統合済み。残作業は [残作業一覧 #126](https://github.com/Makeinu1/DaD_Ruosuen/issues/126) を起点に、未決裁定・物理印刷・実機リハーサル・4PC確定後調整を進める。現在値は各成果の実物・mainを確認して更新し、旧記録はGit履歴で保持する。

## 共通運用

作業前にNotion Agent Operating Guide（https://app.notion.com/p/40f0691fc97a81f0bd7ac9dacddfa963）を読み、GitHub https://github.com/Makeinu1/DaD_Ruosuen の最新main、dm/episode-01/README.md、担当資料（full-session-review-v01.mdは初期監査履歴）を確認してください。桜井式Skills（Notion）を活用し、D&D2024・4人Lv2を前提に、プレイヤーの時間・自由・リスクとリターンを重視。承認済み設定を勝手に変えず、未決と提案を区別。まず現状監査と優先課題、次に具体案を示し作者と段階的に議論。担当外の変更は依存タスクへの連絡事項にする。成果は最新mainからタスクID入りの専用ブランチ/PRに登録し、作者の指示なしにマージしない。Public repoに非公開PC情報・秘密を入れず、DM資料をPagesに追加しない。最終報告に変更点、検証結果、残課題、次への引継ぎを明記。

資料の相対パスは原則 dm/episode-01/ 配下、world/・dm/で始まるものはリポジトリルートから。前提が未完でも準備は可能だが、未確定の値を採用扱いしない。03は先に案を出し01/02の成果条件と最終照合する。09を02より先に進め、映像の空間情報を02に引き継ぐ。02確定後に09/06の最終整合を検証する。P1も最終完成時に必要な成果物。各PRで担当正本と上位README・参照の整合を確認し、並行作業で衝突する場合は統合時に解消する（AGENTS.md）。各PRタイトルにIDを付す。


## 現行の再開指示（未完工程・2026-12-17）

- **未決裁定の整理（[#159](https://github.com/Makeinu1/DaD_Ruosuen/issues/159)）**：救援・前渡し・塔の期限・夜目薬調合など作者判断待ち項目を確定し、必要分を正本・コンソールへ同期。
- **物理印刷・実物配布物（[#154](https://github.com/Makeinu1/DaD_Ruosuen/issues/154)）**：[印刷セット](print/README.md)（AREA 1 改訂04 A3・洞窟案C 統合A2 r01・西広場地図A4・依頼メモ・標本予備・終幕花カード＋造花・進行票）の実寸試し刷りと駒・暗部確認。
- **開幕音声・立ち絵の最終確認（[#185](https://github.com/Makeinu1/DaD_Ruosuen/issues/185)・[#226](https://github.com/Makeinu1/DaD_Ruosuen/pull/226)）**：Ver.4 音声の実機聴感確認、Keshin2D 肩フェーズ1（PR #226）の採否確認。
- **機材・実機リハーサル（[#117](https://github.com/Makeinu1/DaD_Ruosuen/issues/117)）**：DMコンソール v3.4 RC1（ローカル / Cloudflare Pages `ruosuen-opening`）＋外部VLC（[A10 上映版](ending/current/README.md)・USB予備含む）の暗部・音量・黒画面切替・停止復帰を通し確認。
- **4PC確定後の最終調整（[#119](https://github.com/Makeinu1/DaD_Ruosuen/issues/119)）**：4名のキャラシート確定後に巨狼戦バランス（HP45〜52目安・事前支給品）・導入のフック・コンソールPC欄を更新。

[初版起動プロンプト・過去の計画](https://github.com/Makeinu1/DaD_Ruosuen/blob/424cb25ec820b346d2c1364f13c2f50aaadf7cd6/dm/episode-01/production-tasks-v01.md)。旧プロンプトをそのまま再実行しない。
