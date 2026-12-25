# エピソード制作チェックリスト（Phase 0〜5）

## Phase 0：キャンペーン同期
- [ ] `campaign/party/roster.md` と `hooks-and-threads.md` が前話終了時の最新状態になっている
- [ ] `world/underground/atlas.json` との新規ID衝突がない

## Phase 1：企画・構造設計（`brief.md`）
- [ ] 街の導入がコンパクトで、主軸体験（探索・フリーマップ等）へ早く入れる
- [ ] 4PC全員に「ハッ！」とする個別フックを配置した
- [ ] 全シーンに想定分数と伸縮タグ（`required` / `expandable` / `cuttable`）を計画した
- [ ] 動画・新規3D・新規Keshin2Dを増やしていない（2D＋既存BGM再利用ベース）
- [ ] 桜井流 Critic 自己審査を実施した
- [ ] **（Gate ①）作者承認済み**（`autonomy:gate`）

## Phase 2：単一正本・台本・遭遇（`episode.json`）
- [ ] `node scripts/audit-episode.mjs episodes/<ep>/episode.json --render-review tmp/<ep>-review.html` が **0 errors**
- [ ] 音読台本に難読漢字が残っていない
- [ ] 本文の性別・種族・年齢描写と紐づく立ち絵IDが一致している
- [ ] 戦闘可能性がある遭遇すべてに `enemies` / `initial_layout` / `avoidance_condition` / `estimated_minutes` がある
- [ ] 戦闘導入が「回避できるかも」と誤解させない明確な敵意になっている
- [ ] クライマックス直後に `reflection_beat: true` の余韻会話シーンがある
- [ ] 依頼品に「なぜ街で買えないか」1行FAQと、物価比較による報酬相場がある
- [ ] 貴重品ギミックに段階ヒント＋安全弁がある
- [ ] **（Gate ②）1画面レビューHTMLを作者が確認・承認**

## Phase 3：アセット・印刷物（保存先は guides/storage-and-r2.md 参照）
- [ ] 新規2D静止画・立ち絵は `VISUAL_BIBLE` の10項目QCを通過し WebP 品質85 で軽量化済み
- [ ] 段階開示マップはエリア別分割印刷になっている（黒紙隠し禁止）
- [ ] 素材の保存＋SHA-256照合＋`media-manifest.json` 同期済み
- [ ] **（Gate ③）コンタクトシート＆試聴確認済み**

## Phase 4：本番前チェック
- [ ] コンソールの表示版数（commit SHA）が最新 `main` と一致（シークレットウィンドウで確認）
- [ ] 有線オーディオ（HDMI等）で音出し＋BGM無音からのワンクリック復帰を確認
- [ ] 撤収期限から逆算した昼休憩タイミングを決めた

## Phase 5：終了後クローズ
- [ ] `post-session.json` に実卓記録・踏破範囲・報告/秘匿・印象に残ったシーンを記入
- [ ] `campaign/party/hooks-and-threads.md` と `roster.md` を更新
- [ ] 確定した地下地理のみ `world/underground/atlas.json` に PR 提案
- [ ] 親 Issue をクローズ
