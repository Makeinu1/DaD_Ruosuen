# Gemini で背景板と透過を作る（001 年の瀬のルオスエン・あなたの作業）

番号の順に1枚ずつ進めてください（0〜8 の9枚）。添付はこのフォルダの番号の画像です。どれも 1672×941 の画面全体のままです。

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（ダウンロードフォルダに入れば、Claude が順番と中身で見分けます）。

うまくいかないとき：
- 背景が白・黒・市松模様で返ったら、透過になっていません。その1枚はやり直してください。
- 部品が拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置にあるのが正解です）。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。

---

## 0. まず：店先の男・荷車と引き手・赤い布庇を消した背景板（これだけは透過ではありません）
添付：`0_master.png`

```
添付画像の編集です。この冬の街の絵から、次のものだけを消してください。

消すもの：
- 左の小さな店の、半分上げた木の巻き上げ板の下の暗い戸口の前で、縄を掛けた木箱に手を掛けている、ベージュの作業着と帽子の男1人と、その木箱
- 右の曲がった石の欄干の前の、小さな二輪の木の手押し車（縄で縛った荷を載せたもの）と、それを引く灰茶色の外套と帽子の男1人、その足もとの影
- 左上の店の窓の上の、赤茶色の布の庇の、布の部分だけ

残すもの：布庇を支える木の腕木と、壁の鉄の金具、黒い鉄の外灯（消灯のまま）は残してください。駅舎の前を歩いている6人と、橋の左の端の小さな人たちも残してください。

消した所は、後ろに隠れていたものを同じ画風で自然に描き足してください：戸口の中は落ち着いた暗い茶色の闇と石の戸枠、足もとは石畳。手押し車の所は、明るい欄干の平らな石の面と石畳。布庇の所は、店の石の壁と窓の上の部分、木の腕木。

それ以外は一切変えないでください：カメラ、構図、画面の縦横比と大きさ、すべての物の位置と大きさ、色、光の当たり方、明るさ、筆致。新しい人物や物を描き足さないでください。雪、霜、灯りのついた外灯、文字は描かないでください。
```

保存したら、ここで一度 Claude に「背景板を保存した」と伝えてください。元の絵と重ねてずれを確かめます。

---

## 1〜2. 赤い布庇（正本の形と、風で少しふくらんだ形）
2枚とも同じ指示文で、添付画像だけが違います。

添付：`1_awning_a.png` → `2_awning_b.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted sunny winter street of a stone city; on the upper left a shop has a rust-red cloth awning above its window, held by wooden support arms).
Output: only the exact rust-red cloth of that awning from the attached image — the sloping fabric with its scalloped lower edge and its folds — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same shape, folds, worn fabric texture, colors, lighting and painterly gouache style.
The awning remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no wooden support arms, no iron brackets, no wall lantern, no stone wall, no shop window, no shutters, no sky, no street, no people, and no cast shadows.
Absolute transparency only (transparent background, alpha channel).
```

---

## 3〜5. 店先の男（3つの姿勢：かがんで箱に手を掛ける／箱を持ち上げる／箱を戸口の中へ運ぶ）
3枚とも同じ指示文で、添付画像だけが違います。

添付：`3_shop_1.png` → `4_shop_2.png` → `5_shop_3.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted sunny winter street of a stone city; in front of the dark open doorway of a small shop under a half-raised wooden roll shutter, a man in a beige work coat and cap is handling one roped wooden box).
Output: only the exact man from the attached image, together with the roped wooden box he is handling, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same man, pose, proportions, beige coat, belt, cap, boots, colors, lighting and painterly gouache style.
The man remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no dark doorway, no roll shutter, no stone door jambs, no stone wall, no shop window, no cobbles, no other people, and no cast shadows under the boots.
Absolute transparency only (transparent background, alpha channel). Keep the space between his arms and his body, and between his legs, transparent.
```

---

## 6〜7. 手押し車と引き手（正本の位置と、右へ少し進んだ位置）
2枚とも同じ指示文で、添付画像だけが違います。

添付：`6_cart_a.png` → `7_cart_b.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted sunny winter street of a stone city; in front of a curved stone parapet, a porter in a grey-brown coat and cap pulls a small two-wheeled wooden hand cart loaded with roped bundles).
Output: only the exact hand cart with its roped bundles and the porter pulling it from the attached image, as one group, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same cart, wheels, bundles, porter, pose, proportions, colors, lighting and painterly gouache style.
The group remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no stone parapet, no cobbles, no bridge, no chasm, no cliffs, no other people, and no cast shadows.
Absolute transparency only (transparent background, alpha channel). Keep the spaces between the wheel spokes, between the cart handles and between the porter's legs transparent.
```

---

## 8. 橋の上の小さな人影2人
人がとても小さい（高さ 15〜18px ほど）。拡大されて返りやすいので、位置と大きさを特に確かめてください。

添付：`8_bridge.png`

```
Edit the newly attached image (a hand-painted sunny winter street of a stone city; on the right part of the stone arch bridge over the chasm, two tiny distant people seen from behind walk along the bridge deck, far apart from each other, above the bridge railing).
Output: only those exact two tiny people on the right part of the bridge from the attached image, meticulously isolated and cut out on a completely transparent background with an alpha channel. Do not include the small figures at the left end of the bridge.
Keep the exact same tiny size, faded colors, softness and painterly style.
Each person remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no bridge, no railing, no railing posts, no cliffs, no east-bank houses, no sky, no other people, and no cast shadows.
Absolute transparency only (transparent background, alpha channel).
```

うまくいかないとき：
- 橋の欄干まで一緒に残ったら、やり直してください（背景板に欄干があるので、二重になります）。
- 1人が抜けている程度なら、そのまま保存して大丈夫です（Claude が確かめて、必要なら頼み直します）。

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/001/gemini-in/` に移し、分かる名前に付け替える（`B_plate.png`、`T_awning_a.png`・`T_awning_b.png`、`T_shop_1.png`・`T_shop_2.png`・`T_shop_3.png`、`T_cart_a.png`・`T_cart_b.png`、`T_bridge.png`）。そのうえで1枚ずつ：

1. 本物の透過か：四隅のアルファが 0 で、透明の割合が十分にあるか（背景板の B は不透明で正しい）。
   ```
   magick T_x.png -format '%[channels] corner=%[fx:p{0,0}.a] min=%[fx:minima.a] max=%[fx:maxima.a] transparent=%[fx:mean.a]\n' info:
   ```
2. 元の大きさに縮める。縮める前に透明な所の色を消す（縁に灰色が混ざらないように）。
   ```
   magick T_x.png -background black -alpha background -resize 1672x941\! T_x_1672.png
   ```
3. 元の絵（添付した番号の画像）と重ねて、位置のずれを測る。アルファが 16 以上の所だけで、差が 8% を超える画素の割合を出す。数%を超えたら、拡大・移動して返っている（やり直しを頼む）。
   ```
   magick T_x_1672.png -alpha extract -threshold 6% m.png
   magick <元.png> \( T_x_1672.png -background black -alpha remove \) -compose difference -composite -colorspace Gray -threshold 8% m.png -compose multiply -composite d.png
   # 割合 = mean(d) / mean(m)
   ```
   背景板（B）は、消した所（店先の男と木箱、手押し車と引き手、布庇の布）の外で正本との差を取り、8% を超える画素が 1% 未満であることを確かめる。布庇の腕木・金具・外灯が残っているか、戸口の闇と欄干の面が自然に描き足されているかも目で見る。
4. 暗い地（#202830）と明るい地（#C8D0D8）の両方に置いて、白いふち・暗いふちがないか見る。
5. 布庇の2枚は、上の付け根（壁に付く線）の位置が2枚で同じか。ずれていたら付け根に合わせて平行移動で揃える。
6. 店先の男の3枚は、足もとの位置が同じか（3枚目は戸口へ一歩入るので、少し奥でよい）。
7. 手押し車の2枚は、大きさが同じで、横に約 55px ずれているだけか（縦はそろっている）。
8. 使うときは WebP にして軽くする。
