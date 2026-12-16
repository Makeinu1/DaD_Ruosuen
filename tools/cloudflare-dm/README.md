# DM専用 Cloudflare Workers 版（候補）

ローカル版の Python serve.py が公開する URL をビルド時に生成し、同一オリジンの Workers Static Assets で配信する。PC常時稼働は不要。GitHub Pages のプレイヤーサイトには変更を加えない。

## 初回（作者の Cloudflare アカウントで実施）
Node.js と Python 3.10+、Git が必要。リポジトリの信頼できるコミットをチェックアウトする。

```sh
cd tools/cloudflare-dm
python3 build.py
npx wrangler@4 login
npx wrangler@4 deploy
npx wrangler@4 secret put DM_ACCESS_PASSWORD
```

secret はパスワードマネージャーで生成した24文字以上のASCII英数字・ハイフン・アンダースコア（推奨32文字以上）を対話入力する。Git、チャット、コマンド引数、公開ログに書かない。Worker は secret 未設定時に全URLで503を返す。設定後、Wranglerが示したHTTPS URLの /dm.html を開き、ユーザー名 dm と設定したパスワードでログインする。実際のURLはアカウントに依存する。既に同名Workerがある場合は別名を設定し、上書きしない。

**公開前に必須：** Cloudflare設定で全パスがWorker経由（run_worker_first=true）であること、プレビューURLが無効であることを確認。未認証・誤パスワードで /dm.html、/projector.html、/api/assets、/data/episode01-data.json、/media/voice/ver4/OP-01 が全て拒否されることを実ブラウザで確認。認証済みで同URLが成功すること。可能なら Cloudflare Access も設定し、DMのメールアドレスに限定する。パスワード漏洩時は即時交換。Cloudflare側の設定・認証試験ができない場合は本番扱いしない。

## 更新
最新mainにこの構成が採用された後、ローカルで git pull --ff-only origin main を実行し、上記ディレクトリで python3 build.py と npx wrangler@4 deploy を実行する。/api/version でデプロイ元コミットを確認する。未承認PRを本番にデプロイしない。

## 検証
- python3 build.py
- node --test worker.test.mjs
- ローカル Wrangler で認証付き実ブラウザ二窓を確認し、Cloudflare上でも再実施。
- 語り6カット・掛け合い12本・T3無言、BGM6曲、公式2D、ラウル宅C、暗転・再接続・早期帰還、マップと裁定、音声停止・復帰を確認。
- 既存ローカル版の回帰テストを継続する。

## 制約
DM画面と投影画面は同一ブラウザプロファイル・同一HTTPSオリジンで開く。別端末間の同期は未実装。ローカル版とCloudflare版の保存データは別（ブラウザ内保存）。ネットワーク障害に備え、初卓ではローカル版を保持する。VLCで上映する映画本編、原本、音声アンカー、比較用音源、任意のローカル素材、PC個人情報は同梱しない。Workers Static Assetsは1ファイル25 MiB上限。外部映画は従来どおり手元で再生する。リポジトリ自体はPublicであり、Workerの認証はリポジトリを非公開にするものではない。

公式: https://developers.cloudflare.com/workers/static-assets/ 、https://developers.cloudflare.com/workers/static-assets/routing/worker-script/
