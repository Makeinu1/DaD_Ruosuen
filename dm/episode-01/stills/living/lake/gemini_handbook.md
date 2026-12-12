# Gemini で花びらの透過を作る（地底湖 015・あなたの作業）

番号の順に1枚ずつ進めてください（1〜3 の3枚）。添付はこのフォルダの番号の画像です。どれも 1672×941 の暗い単色の画面に、白い花びらが1枚だけあります。

010・015 には人も動く物も描かれていないので、背景板（B）は要りません。頼むのは花びらの透過だけです。

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する。
3. 下の指示文を、そのまま貼って送る（3枚とも同じ指示文で、添付画像だけが違います）。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（ダウンロードフォルダに入れば、Claude が順番と中身で見分けます）。

うまくいかないとき：
- 背景が白・黒・紺・市松模様で返ったら、透過になっていません。その1枚はやり直してください。
- 花びらが拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置に小さくあるのが正解です）。
- 花びらが丸くなったり、花や金色の粒が描き足されたりしたら、やり直してください。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。

---

## 1〜3. 花びら（上から見た形・横に傾いた形・反った形）
添付：`1_petal_flat.png` → `2_petal_side.png` → `3_petal_curl.png`（1枚ずつ別に送る）

```
Edit the newly attached image (one single slender white flower petal on a plain dark blue-grey background).
Output: the exact petal from the attached image — its lance shape tapering to a sharp point, its milky white to pale pearl colour, its fine lengthwise veins and its thin cool blue-grey shadow edge — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same petal, angle, curl, proportions, colours, lighting and painterly gouache style. Keep the thin translucent edges and the sharp tip.
The petal remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove the dark background: no background colour, no texture, no vignette, no drop shadow, no glow.
Absolute transparency only (transparent background, alpha channel). Do not add any other petals, flowers, leaves, fruit or golden dots.
```

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/lake/gemini-in/` に移し、分かる名前に付け替える（`T_petal_flat.png`・`T_petal_side.png`・`T_petal_curl.png`）。そのうえで1枚ずつ：

1. 本物の透過か：四隅のアルファが 0 で、透明の割合が十分にあるか（花びらは小さいので、透明が 98% 以上になるはず）。
   ```
   magick T_x.png -format '%[channels] corner=%[fx:p{0,0}.a] min=%[fx:minima.a] max=%[fx:maxima.a] transparent=%[fx:mean.a]\n' info:
   ```
2. 元の大きさに縮める。縮める前に透明な所の色を消す（縁に灰色が混ざらないように）。
   ```
   magick T_x.png -background black -alpha background -resize 1672x941\! T_x_1672.png
   ```
3. 元の絵（添付した番号の画像）と重ねて、位置のずれを測る。アルファが 16 以上の所だけで、差が 8% を超える画素の割合を出す。数% を超えたら、拡大・移動して返っている（やり直しを頼む）。
   ```
   magick T_x_1672.png -alpha extract -threshold 6% m.png
   magick <元.png> \( T_x_1672.png -background black -alpha remove \) -compose difference -composite -colorspace Gray -threshold 8% m.png -compose multiply -composite d.png
   # 割合 = mean(d) / mean(m)
   ```
   元の地は #202830 なので、差の比べでは黒を地にした重ね方の代わりに、`-background "#202830"` で地を戻してから差を取ると正しく測れる。
4. 暗い地（#202830）と明るい地（#C8D0D8）の両方に置いて、白いふち・暗いふちがないか見る。とくに、縁に元の紺色の地が細く残っていないか（水面に置くと黒い輪郭に見える）。
5. 部品は、花びらの外接の四角で切り出して小さな PNG にする（ページ側で動かすので画面全体は要らない）。回転の中心は花びらの真ん中。3枚とも同じ1枚の花びらの角度違いなので、大きさをそろえる（長さを左の上から見た形に合わせる）。
6. 使うときは WebP にして軽くする。
