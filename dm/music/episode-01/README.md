# 第一話 確定6曲 音源アーカイブ（原本保全）

> DM専用（ネタバレ注意）。プレイヤー向け Pages には掲載しません。

関連 Issue：#132（確定6曲の仕上げ）、#124（第一話 BGM 残作業）、#114（エンディング v31 同期）

## 概要
第一話で確定した全6曲の採用原曲 MP3 を、シームレスループ・`-18.0 LUFS` マスタリング前の原本保全として `1,880,064` バイト単位の分割バイナリ（`audio/*.mp3.part*`）で保管しています。既存 MP3 からの再圧縮による二重劣化を避けるため、無再エンコードで分割格納しています。

| # | シーン・役割 | ファイル名 | 尺 / SR / Bitrate | 原曲音圧 / Peak / LRA | 分割数 |
| :-: | :--- | :--- | :--- | :--- | :-: |
| 1 | タイトル待機 / 鯨エンディング（v31・71.375秒は #114 で同期版制作） | `01_The_Cobblestone_Waltz.mp3` | 151.032s / 48000 Hz / 175 kbps | -12.8 LUFS / 0.0 dBFS / LRA 11.8 | 2 |
| 2 | OP（PC自己紹介）/ エピローグ（ラウル） | `02_Ruosuen_Main_Theme_Cover_v1.mp3` | 217.128s / 48000 Hz / 182 kbps | -15.4 LUFS / -2.3 dBFS / LRA 3.5 | 3 |
| 3 | ベル駆け込み〜街中準備 | `03_Lanterns_at_the_Plaza.mp3` | 167.105s / 44100 Hz / 192 kbps | -11.9 LUFS / -0.1 dBFS / LRA 7.8 | 3 |
| 4 | 初光の大空洞〜地下街道 / 地底湖 | `04_Ruosen_UnderField.mp3` | 200.016s / 48000 Hz / 185 kbps | -14.5 LUFS / 0.0 dBFS / LRA 6.8 | 3 |
| 5 | 洞窟・地下ダンジョン（戦闘前） | `05_dungeon1.mp3` | 174.84s / 48000 Hz / 179 kbps | -15.1 LUFS / 0.1 dBFS / LRA 8.1 | 3 |
| 6 | 洞窟・遭遇戦闘（迷い込んだ大狼など） | `06_Baroque_Duel.mp3` | 170.832s / 48000 Hz / 170 kbps | -15.0 LUFS / 1.4 dBFS / LRA 6.1 | 2 |

## 復元コマンド（ローカル確認用）
```bash
cd dm/music/episode-01/audio
cat 01_The_Cobblestone_Waltz.mp3.part* > 01_The_Cobblestone_Waltz.mp3
cat 02_Ruosuen_Main_Theme_Cover_v1.mp3.part* > 02_Ruosuen_Main_Theme_Cover_v1.mp3
cat 03_Lanterns_at_the_Plaza.mp3.part* > 03_Lanterns_at_the_Plaza.mp3
cat 04_Ruosen_UnderField.mp3.part* > 04_Ruosen_UnderField.mp3
cat 05_dungeon1.mp3.part* > 05_dungeon1.mp3
cat 06_Baroque_Duel.mp3.part* > 06_Baroque_Duel.mp3
```
各ファイルの完全一致ハッシュは `manifest.json` を参照してください。
