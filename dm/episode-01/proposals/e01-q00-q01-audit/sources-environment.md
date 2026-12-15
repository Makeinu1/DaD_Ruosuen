# Q00/Q01 根拠・環境・手法

- 起点：[本番main caba583](https://github.com/Makeinu1/DaD_Ruosuen/tree/caba583cb2eb1ddb441f0f4f7a5bfe88549b94bf)、[Draft #197](https://github.com/Makeinu1/DaD_Ruosuen/pull/197)。作業前のremote SHA、試作HTML・READMEのblobを照合。前回の合格を流用しない。
- 添付要求仕様25章、Notion Agent Operating Guide 0.0.9、リポジトリAGENTS、第一話README・演出設計図、本番データ・投影台帳・分岐稿を確認。最新決定と既存データは区別。成果をNotion Memoriesに複製しない。
- [非公式・桜井政博のゲーム制作Skill](https://github.com/kociden/sakurai-skill/tree/main/skills/sakurai) 原典SKILL.mdのblobは 4b69e184a347c4f4efc222c7aab37369f521cd4a。関連 gameplay/planning/UI/graphics/motion/sound/tech を参照。リスクと見返り→準備と巨狼の取得条件、待ち→開幕と鯨、判定対象の強調→影と蕾、音の優先順位→台詞と静寂。本人の直接引用ではない。
- [UX Usability Foundations](https://github.com/hueyexe/frontend-agent-skills/tree/2841c079dd8a9c634882227194dc42e25227710d/ux-usability-foundations) の状態可視性と回復→接続と描画成功を分ける。[UX Research, Discovery & Testing](https://github.com/hueyexe/frontend-agent-skills/tree/2841c079dd8a9c634882227194dc42e25227710d/ux-research-discovery-testing) の観察と推論の分離→独立H・考察・人間の実測を分ける。
- [Frontend Design](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) の用途別階層→DMの状態・停止・残時間を常に見える位置へ。[Web Design Guidelines](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines) のフォーカス・キーボード→IMEの変換、戦闘数値入力、復帰の観察に適用。全項目適合は未判定。原典と適用は統合側も確認。各担当が個別全読したという意味ではない。

|環境|実確認|制約|
|---|---|---|
|Git/GitHub|remote版取得・ハッシュ再照合。|本番変更、mainマージは対象外。|
|ローカル|Pythonサーバーによる本番、静的HTMLの試作を別々に起動。|会場機・ユーザーPCではない。|
|Chromium 158 / Playwright|本番のDM・PL二窓は実操作。試作は遷移・閲覧・模擬投影を操作。|試作に本番相当の独立PL窓・音再生なし。|
|画像・モーション|表示24枠、480×270、開幕と静止差分。|全カットの遠席・プロジェクター、実機負荷は未評価。|
|音声・動画|ファイルとメタデータ、波形、HTML Audioの状態、外部再生入口。|実人の聴感、会場VLCの本編からの復帰・ミックスは未確認。|
|オフライン|localhostと素材の取得障害を試験。|ネット完全遮断・実機・全編の組み合わせなし。|
|自動テスト|固定mainでstrict 0エラー0警告、湖3件、地下アトラス検証、場面・分岐ほか。|挙動の自動合格は卓全体の合格ではない。|
