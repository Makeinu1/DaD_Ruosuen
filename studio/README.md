# 専門家の選び方と保守

制作管理 M03 の入口は [ライブラリアン](../.agents/skills/ruosuen-studio-librarian/SKILL.md)。現在は試験中。作業別の起動先は [AGENTS.md](../AGENTS.md) を正本とし、実在するスキルは `node scripts/audit-studio.mjs` で列挙する。

## 既存資産を先に調べる
1. 同じ課題を扱う現行スキルと過去の制作例を探す。外部の公開スキルを比較し、足りない技法を専門資料で補う。独自開発は残った不足分に限る。
2. 原作者・原典URL・固定版・ライセンス・確認日・採否を残す。付属コード、外部送信、権限を点検。改変再配布時は許諾範囲と表示義務を確認する。
3. 一般技法、作品固有の制約、実卓の事例を分ける。原典更新時は採用した技法の差分だけ確認し、試験を再実行する。
4. 同じ入力とモデルで現行手順と候補を比較。例示に使わない新問も用意し、出力順を隠して見逃し、誤指摘、修正後の再発、読んだ資料数を記録。作者確認までは試験中。結果は関連PRに残す。

## M03 の調査記録（2026-12-25）
| 原典と固定版 | 利用条件 | 採用範囲と変更 |
|---|---|---|
| OpenAI [docs-sync](https://github.com/openai/openai-agents-python/blob/e5a888ceded8764b2186fd73dd65f072955cc588/.agents/skills/docs-sync/SKILL.md) | [MIT](https://github.com/openai/openai-agents-python/blob/e5a888ceded8764b2186fd73dd65f072955cc588/LICENSE) | 対象版の固定と実装・文書の照合を採用。英語SDK固有の公開手順を除き、実卓台帳やIssueテンプレートまで追う |
| Anthropic [skill-creator](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/skill-creator/SKILL.md) | [Apache-2.0](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/skill-creator/LICENSE.txt) | 基準版との比較と匿名評価を採用。自動並列実行や外部ツール導入は含めない |

原文・コードの転載なし。現行の verification-before-completion は実行結果の確認に継続利用。監査対象の選定と引き継ぎをM03が補う。

## 回帰試験
- 基準版 7e11aba の配信先移行を再現。音楽スキルと話数Issueの指示をともに発見し、互換キーと凍結済みシナリオを変更しない。
- 別の試験では作業コピーでスキルの参照名を一文字変える。欠落を報告し、旧名から新しいスキルを勝手に生成しない。
- 自動検査は入口、スキル名、旧配信指示の候補まで。意味的な矛盾や実機配信の確認は別途行う。
