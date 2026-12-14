# 第一話・卓用印刷の試し刷りセット

> DM用。配布は各場面で個別に。終幕カードはプレイヤーに先渡ししない。

[#154](https://github.com/Makeinu1/DaD_Ruosuen/issues/154) のうち、花見本と狼の広間の試し刷りを先行。以下はPDF上の寸法・掲載内容の確認まで。実際の印刷・駒の配置・最終採用は未確認。

| 用途 | 印刷原稿 | 出すタイミング／注意 |
| --- | --- | --- |
| 空雪花の標本 | [A4 PDF](flower-specimen-a4.pdf)／[HTML生成元](../e01-04-flower-specimen-print.html) | 伽藍の塔で標本を閲覧したとき。外枠で切るとA5。50 mm確認線で実寸を確認。開花条件・採集地点・鯨は掲載しない。 |
| 洞窟の探索 | [案Cの既存A2 PDF](https://github.com/Makeinu1/DaD_Ruosuen/blob/13b369963e415d6a6b5465ab2ec345e424c7514b/dm/episode-01/maps/cave-plan-c-a2-print.pdf) | 既存の試作を変更せず参照。印刷時の明暗差を最初に確認。未探索部分は不透明な紙で覆い、見えた分だけ開ける。全面を最初に見せない。 |
| 狼の広間の戦闘 | [A2 PDF](cave-hall-a2.pdf)／[HTML生成元](../e01-01-cave-hall-a2-print.html) | 戦闘を選んだときだけ。視認後に狼の駒を置く。１マス＝5 ft／25.4 mm、2マス目安線＝50.8 mm。縮小・拡大なし。 |
| 終幕 | [既存A4原稿](../e01-07-card-print.html) | 1ページ目は実物の花を添える台紙、2ページ目は花の絵入り。実際の採集・譲渡に合わせて使い分ける。 |

## 再生成と由来

- 標本は既存の設定画 [FL-01 v0.9](../ending/production/flower/v09/FL01_v09_bloom.png) を、HTMLの窓で表示。原画を置換しない。ChromiumでA4・背景あり・ヘッダーフッターなしで出力。配布PDFは240dpiのRGB画像へ再圧縮（3,274,704バイト→214,723バイト）。
- 戦闘図は [#152の固定コミット](https://github.com/Makeinu1/DaD_Ruosuen/blob/13b369963e415d6a6b5465ab2ec345e424c7514b/dm/episode-01/cave-battle-player-v03.svg) のv0.3グリッドをそのまま使い、上・下の作業用表記だけを印刷範囲から外した。ChromiumでCSSページ寸法（A2横）を優先、背景あり・ヘッダーフッターなしで出力。224マスのPDF寸法を25.4 mmで照合済み。地形・段差・配置を変更しない。
- 湖の図、DM用全体図、実寸試し刷り・駒の確認はこの先行セットの完了扱いにしない。
