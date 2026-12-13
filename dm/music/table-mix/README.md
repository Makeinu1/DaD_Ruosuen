# 第一話　卓用BGMの更新手引き

[DMの操作と事前確認](../../episode-01/session-console/README.md#卓での音楽) ｜ [制作台帳](../README.md) ｜ [配信音源の実測値とSHA-256](mix.json)

## 卓で使うPCを更新する

1. セッションを終え、DM画面で作中記録を保存する。現在の版と起動ポートを控え、ブラウザの卓データは消さない。旧フォルダを残してサーバーを停止する。
2. リポジトリ全体の同じリビジョンを取得する。専用のクリーンなmainなら `git pull --ff-only`。ZIPなら新しいフォルダへ展開する。手元の映像や `local-assets` は別に保管し、必要分だけ移す。MP3だけの上書きは避ける。サーバー・画面・mix.json・音源で1組。
3. ルートで `python3 dm/episode-01/session-console/check_console.py --check`。問題があれば起動せずファイルを取り直す。再生だけならFFmpegやnpmは不要。
4. `python3 dm/episode-01/session-console/serve.py` を起動。以前と同じブラウザ、ホストとポートでDM画面を開き直す。標準は http://127.0.0.1:8765/dm.html 。投影窓も開き直す。復帰時の暗転を確認してから、音声解禁、手動切替、小声と消音を試す。
5. 不具合時は新しいサーバーを止め、旧フォルダから同じポートで再起動する。旧版と新版のファイルを混ぜない。

## 制作側で差し替える

4曲は作者が選んだ編曲とTableマスターを使う。WaltzとCoverは既存どおり全曲反復。元の6曲は `dm/music/episode-01` に保全。マスターWAVは制作機に別保管し、Listening版や音声付き見本は配信しない。

| ID | 編曲 | 初回秒 | 周期秒 | 反復 LUFS | 最大 dBTP | 音色の扱い |
|---|---|---:|---:|---:|---:|---|
| plaza | B | 153.92 | 115.37 | −23 | −10.6 | 1050 Hz −1.55 dB |
| underfield | C1b | 98.57 | 98.57 | −22 | −7.5 | 1150 Hz −0.85 dB、ラとミの余韻 |
| dungeon | D2g | 161.835 | 161.835 | −22 | −7.4 | 音量のみ、3打を残す |
| duel | 主題回帰A | 127.551 | 115.5 | −21 | −6.0 | 3200 Hz −2.35 dB、開始の合図は初回だけ |

- 入力は各IDの `<ID>/table.wav`（48 kHz、ステレオ、初回＋反復1回）と同じ親に置く `manifest.json`。各IDのオブジェクトに sampleRate、sha256、loopStartFrame（初回の長さ）、loopEndFrame（総フレーム数）を記す。承認されたWAVからの配信用変換であり、原曲MP3だけから編曲は復元できない。
- 制作環境はPython 3.12、NumPy 2.5.5、SoundFile 0.14.0、FFmpeg（libmp3lame・ebur128）。新しい編曲では publish.py の CUES の版名、余韻を残す秒数、目標LUFSを見直す。4曲をまとめて検査してから置換する。旧 rebuild.py はWaltzとCover専用。
- 出力はMP3 VBR q3。初回の後に余韻が落ち着く分だけ残し、同じ波形の区間内で前後50 msから圧縮後の段差が小さい点を選ぶ。両端を等しく移すので周期は変わらない。末尾はエンコーダ用の余白を含む。再生は先頭から始め、出力mix.jsonの [loopStartFrame, loopEndFrame) をWeb Audioで反復する。単体プレーヤーの全曲リピートでは確認できない。
- 目標との差0.25 LU以内、True Peak上限−1.5 dBTP、復号後の長さ、境界を検査。チェック後に変更一覧を確認し、既存2曲のハッシュを維持する。新しい版の実測値と試聴結果は本表・台帳・PRに記録する。

リポジトリのルートで実行する。MASTERS は承認済み入力の親ディレクトリに設定する。

```sh
python3 dm/music/table-mix/publish.py "$MASTERS"
python3 dm/episode-01/session-console/check_console.py --build
python3 dm/episode-01/session-console/check_console.py --check
python3 dm/episode-01/session-console/serve.py
```

別ターミナルで Playwright と Chromium を用意して以下を実行。ポートを変えた場合は RUOSUEN_CONSOLE_URL を指定する。

```sh
node tests/session-bgm.browser.cjs
node tests/session-console.browser.cjs
```

最後に実機で各曲を2周聴き、声の明瞭さ、戻りの拍、選曲中の暗転、タイトルと帰還への音量差を確認する。圧縮後の聴感や卓での聞き取りやすさは自動検査と分けて記録する。
