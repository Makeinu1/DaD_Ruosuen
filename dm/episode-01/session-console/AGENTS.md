# AGENTS.md — DM コンソール更新ルール（LLM 必読）

このディレクトリ（`dm/episode-01/session-console/`）または関連する正本（`dm/episode-01/*.md`、`dm/npcs/*.md`、`dm/episode-01/stills/projection/`、`dm/music/`）を更新するすべての LLM エージェントは、以下を厳守すること。

0. **設計の根幹を最優先で確認**：UI・台本・立ち絵・自動化・演出を変更する前に、必ず [`DM_UX_PRINCIPLES.md`](./DM_UX_PRINCIPLES.md)（事前準備のプレイバック、A/B/C/D ルール、本番マルチタスク排除）を読み、設計意図に反する変更をしない。
1. **正本は GitHub 上の一次資料**：台本・設定・静止画・BGM の正本を先に更新し、DM ツール側へ反映する（二重管理や独自改変をしない）。
2. **更新後は必ず品質ゲートを実行**：コミット前に以下を実行し、エラー 0 を確認する。
   ```bash
   python3 dm/episode-01/session-console/check_console.py --build
   python3 dm/episode-01/session-console/check_console.py --check
   ```
3. **ゴミを残さない**：旧試作・一時ファイル・未使用アセットを放置しない（`check_console.py --check` が未登録の孤立ファイルを検知して失敗する）。
4. **プロジェクターは観賞専用**：`projector.html` / `opening-stage.html` に本番操作を戻さない。すべての進行操作は `dm.html` で完結させる。
5. **UI の足し算をしない**：常時表示エリアに新しいボタンを増やす前に、右サイドの引き出しタブに収まらないか確認する（仕様正本：`DM_CONSOLE_SPEC.md`）。
