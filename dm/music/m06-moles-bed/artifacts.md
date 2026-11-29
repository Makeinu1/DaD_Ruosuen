# S14 原本台帳

2026-11-29、ローカルの実ファイルを読み、バイト数・SHA-256・Git Blob SHA-1を計算した。以下は転送に用いる照合値であり、GitHub上に存在することを意味しない。

| ファイル | bytes | SHA-256 | Git Blob SHA-1 |
| --- | ---: | --- | --- |
| S14_Moles_Bed.mid | 5883 | 1440be578ca4344c15db6139fcf9e8daf3cea5eba9c28cda5c16dc79172c8ba7 | 69d7dd0ab19fe85f75a9e69f4c10b2decc37837e |
| S14_Listening_loop.wav | 15876044 | dae20dab60794abb0bc45d256744fb1b2b6eaf63f2e598ac9f40fd4efdd33d9b | c29bd9de2c4f19405b534c0db45969a4b88bfb2c |
| S14_Table_loop.wav | 15876044 | 91d246164d77a26953760cde4d01d524409b073c899a8c30637977f851fda076 | f7399b9218840f88780d886a78d0b311462afc93 |
| S14_Listening_2min.mp3 | 2881453 | eedb251427ada07234bbd74d9a1fc1ce9874c81f005c2ab586bc2b51c42dd4d5 | 9c8a11f0bba0d57e3d5ffd1ea6c7849ae0d90bbc |
| S14_Table_2min.mp3 | 2881453 | 620e9ad95e69c06b1bee21a26fc39b15d150bf12ddd5b2cac2daf92a5c6bdc72 | 18ded93ae7a861eccbcd4e2d1a558e95aa41a80e |
| S14_Listening_10min.mp3 | 14401453 | 854fb72b7561b733233df9589871712ce83dc3f947ea155cab0a93f3aef54dab | 1965b3cb54b22f4974657bf7d0d17c487e33ed55 |
| S14_Table_10min.mp3 | 14401453 | 13ce7f3e8378e9783363f53ab513d124a05c9871557b6e6158942f80c5a5ca33 | 89ae2c5fd29b6e129df4c534c09f4d4677d4a0c0 |
| S14_Dialogue_AB.mp3 | 1177434 | 30e272cf97dde70b608b2f71916f4c35f5c3272071b8ef4b4f01b7d55959f95b | d4b184eb8e4007e1cd816094fd797eea297f8e02 |
| report.json | 2290 | 696bdc1f39aef40ba4b8dcda2039082559122ac96f70eecca054d25f9e16d962 | 318907f54079092169623837b11d175521dcdd84 |
| table_test.py | 4815 | d84800dc8c1d77cb96f0b02dba0335793649a6fe7dcb8d633c4c47bc2703518f | 779e2ae2fa878df79beefb499bf5d7699b64de63 |

## 転送方針
MIDI、両60秒WAV、2分MP3を優先。10分版は派生音源として必要性・リポジトリ容量を考慮し、再生成も可。A/B会話試験は参考。原本とblob SHAが一致し、ブランチ上のパスを確認してから登録済みとする。独立した再取得SHA-256は別段階。未登録ファイルには偽のリンクを作らない。

現在、バイナリ登録は未検証。テキストと検証資料を先行登録し、転送結果を確認して本欄を更新する。SF2バンク本体、既存商用曲や模倣用の参照資料、資格情報、個人情報は含めない。
