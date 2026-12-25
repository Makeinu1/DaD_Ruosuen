# キャンペーン共通オーディオライブラリ（台帳参照）

第1話で完成・承認済みの卓用BGM・4ステム・効果音・声アンカーを**全話共通ライブラリ**として再利用します。保存先は[配信規約](../../guides/storage-and-r2.md)に従い、台帳は [`../media-manifest.json`](../media-manifest.json) を正本とします。

## 収録音源（台帳キー `campaign/audio/`）

| ID (`media-manifest.json`) | 用途 | 仕様・ループ |
|---|---|---|
| `bgm:waltz` | タイトル・静かな導入 | ステレオ MP3・全曲反復 |
| `bgm:theme` | 主題・帰還・エンディング | ステレオ MP3・全曲反復 |
| `bgm:plaza` (+ 4ステム) | 街・相談・酒場 | 115.37s ループ / −23 LUFS / 4ステム対応（会話帯域抜き可） |
| `bgm:underfield` (+ 4ステム) | 地下街道・探索 | 98.57s ループ / −22 LUFS / 4ステム対応 |
| `bgm:dungeon` | 洞窟・閉所・緊張探索 | 161.835s ループ / −22 LUFS / ステレオ |
| `bgm:duel` (+ 4ステム) | 戦闘・強敵 | 115.5s ループ / −21 LUFS / 4ステム（HP50%以下S4同期） |
| `bgm-bonus:the-quiet-road-r17a` | 静かな街道（予備） | 約4分・旧分割MP3結合済み |
| `bgm-bonus:the-citys-little-secrets-r12` | 街の小さな秘密（予備） | 約96秒・旧分割MP3結合済み |
| `foley:contacts` | 共通効果音15種（紙・木・足音・鯨・狼・魔石） | CC0-1.0 FLAC（24kHz mono） |
| `voice-anchor:*` | Irodori-TTS v5 固定声アンカー（女神・ベル・タッカー2種） | 128kbps mono MP3 |

関連技術データ：[`mix.json`](mix.json) / [`stems-manifest.json`](stems-manifest.json) / [`foley-sources.json`](foley-sources.json)。

## 第2話以降の音楽運用原則（再利用ファースト）

1. **既存6曲＋ボーナス2曲の再利用を最優先**し、毎話ゼロから作らない。
2. 新曲は「新しい主要バイオーム・固有ボス」など本当に必要な **1〜2曲のみ** 追加する。
3. 新曲・ループ設計の規約は [`.agents/skills/ruosuen-music-loop-direction/SKILL.md`](../../.agents/skills/ruosuen-music-loop-direction/SKILL.md) に一本化済み（旧Notionスキルへの依存なし）。
4. 卓上では有線オーディオ接続（HDMI等）＋事前音出し確認を行い、無音からのワンクリック復帰を備える。
