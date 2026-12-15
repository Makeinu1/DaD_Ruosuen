# DMコンソール UX比較試作 v1

> DM専用・ネタバレ注意。**試作であり本番用ではない。** 世界設定・裁定・UI最終版として採用しない。Public GitHubなので実際の秘密・非公開PC情報を格納しない。

## 再開点
- [Issue #195](https://github.com/Makeinu1/DaD_Ruosuen/issues/195)
- [全編演出設計図 v1.1](../../session-console/FULL_SESSION_DIRECTION_BLUEPRINT.md)
- [元の比較試作HTML](ruosuen_dm_ux_wireframe.html)（2026-12-15、23,057 bytes、Git blob a65cb9d7b8a7ddd734385500e2ea147714c516d4、SHA-256 0c2896e2730cf64ecaf813f06a3e1d87a8c9aba6dae98f84dda3d08c56f0992b）
- ブラウザでHTMLを直接開く。依存ライブラリ・外部機器・音声・投影同期なし。既存本番コンソールとは独立。公開メニューやllms.txtへ登録しない。

## 次セッション
作者は試作v1を暫定了承し、専用スレッドでさらに磨くことを指定。**本ファイルを起点に、既存v1の操作体験を批評し、改善を反復する。** 最初から捨てて作り直すことや直ちに本番へ統合することを前提にしない。v1の原本はコミット履歴で保持。主画面の常設Q&Aなしは暫定基準。全場面の情報予算・操作の明快さ、進行／参照の分離、自由RP、状態保持、緊急停止、明示公開を磨く。
- [UX usability](https://app.notion.com/p/4370691fc97a810da62af925d490812f)
- [UX research](https://app.notion.com/p/4370691fc97a8151b695f7093146fa67)
- [Frontend design](https://app.notion.com/p/4370691fc97a816e9bece5b71cbd3c1c)
- [Web design guidelines](https://app.notion.com/p/4370691fc97a81289f7ce5477a9b5706)
- [桜井スキル](https://app.notion.com/p/4230691fc97a81bcb907d5ea44f7056a)

## 検証範囲
前回の試作に対するChromium/Playwright試験は#195の記録を参照。6場面・検索・HP入力/Undo・タイマー・緊急停止・明示公開等の模擬動作であり、本番の投影音響・実世界状態・実測ユーザビリティは未検証。今回の保全PRは原本のバイト同一性を確認し、本番コードや正本を変更しない。
#185（開幕）、#117（音響・統合QA）、#159（分岐）、#119（PC依存）の責任境界を保持。最終設計と実装マージは作者承認後。
