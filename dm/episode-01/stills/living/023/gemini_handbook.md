# Gemini で背景板と透過を作る（023 ファーストライト大空洞・あなたの作業）

番号の順に1枚ずつ進めてください（0〜7 の8枚）。添付はこのフォルダの番号の画像です。どれも 1672×941 の画面全体のままです。

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（ダウンロードフォルダに入れば、Claude が順番と中身で見分けます）。

うまくいかないとき：
- 背景が白・黒・市松模様で返ったら、透過になっていません。その1枚はやり直してください。
- 部品が拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置に小さくあるのが正解です）。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。

---

## 0. まず：浮羽の翼と点景の3人を消した背景板（これだけは透過ではありません）
添付：`0_master.png`

```
添付画像の編集です。この大空洞の絵から、次のものだけを消してください。

消すもの：
- 左の木の床版の先、柵で囲んだ円形の張り出しの上に立っている装置の、3枚の縦長の木の翼（斜めの白い帯のある板）、翼を中心の軸につなぐ上下2組の水平の腕、そして縦の中心の軸とその上の丸い頭
- 木の床版の上にいる小さな人3人（アーチの前の1人、広場の1人、枝の床版の円形の張り出しの手前の1人）

残すもの：中心の軸の足もとの、八角形の石と鉄の土台（台形の台座）はそのまま残してください。円形の張り出しの柵、床版、ランタン、木箱と袋、石のアーチも残してください。

消した所は、後ろに隠れていた霞と、遠くの岩壁と、床版の板と柵を、同じ画風で自然に描き足してください。

それ以外は一切変えないでください：カメラ、構図、画面の縦横比と大きさ、すべての物の位置と大きさ、色、光の当たり方、明るさ、筆致。右の霞の空間には何も描き足さないでください。新しい人物や物を描き足さないでください。
```

保存したら、ここで一度 Claude に「背景板を保存した」と伝えてください。元の絵と重ねてずれを確かめます。

---

## 1〜3. 浮羽（翼・腕・軸だけ。3枚の角度）
3枚とも同じ指示文で、添付画像だけが違います。

添付：`1_rotor_a0.png` → `2_rotor_a40.png` → `3_rotor_a80.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a vast hand-painted underground cavern with a small vertical-axis rotor standing on a round railed platform at the end of a wooden deck on the left).
Output: the exact rotor from the attached image — its three tall thick wooden blades with diagonal white stripes, the two sets of horizontal arms (upper and lower), and the vertical central mast with its round cap — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same blade angles, shapes, proportions, colors, lighting and painterly gouache style. Keep the iron bands, plank seams and white stripes identical.
The rotor remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no octagonal stone base, no round platform, no railing or fence, no lamp post, no wooden deck, no people, no rock walls, no haze, no cavern, no railing at the bottom, and no cast shadows.
Absolute transparency only (transparent background, alpha channel). Keep the spaces between the blades, the arms and the mast transparent.
```

---

## 4. 魔導船（S から）
添付：`4_ship.png`

```
Edit the newly attached image (a vast hand-painted underground cavern with one wooden magic airship flying in the haze on the right).
Output: the exact airship from the attached image — its slender wooden hull with green panels and iron and brass bands, the open deck with its railing and small lanterns, the lantern hanging under the bow, the two iron truss towers with their horizontal three-blade rotors inside thin brass rings, and the small stern propeller — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same ship, angle, proportions, colors, lighting and painterly gouache style.
The ship remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no haze, no rock walls, no side tunnels, no jetties or scaffolds, no wooden decks, no rotor on the left, no people, no railing at the bottom, and no cast shadows.
Absolute transparency only (transparent background, alpha channel). Keep the spaces inside the brass rings, between the rotor blades, between the truss legs of the towers and between the railing posts transparent.
```

---

## 5. 遠い小舟
添付：`5_skiff.png`

小舟はとても小さい（右の奥、横 45px ほど）。拡大されて返りやすいので、位置と大きさを特に確かめてください。

```
Edit the newly attached image (a vast hand-painted underground cavern; a tiny distant skiff with one small lamp floats in the haze in front of the far right cavern wall, a little left of the lit scaffolds on that wall).
Output: only that exact tiny skiff from the attached image — its small wooden hull, its short mast with the tiny rotor ring, and its single small lamp — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same tiny size, faded colors, softness and painterly style.
The skiff remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no haze, no rock walls, no side tunnels, no jetties or scaffolds or their lamps, no wooden decks, no rotor, no people, no railing at the bottom, and no cast shadows.
Absolute transparency only (transparent background, alpha channel). Keep the space between the mast and the rotor ring transparent.
```

---

## 6〜7. 点景の3人（正本の姿勢と、歩く次の一歩）
2枚とも同じ指示文で、添付画像だけが違います。人がとても小さいので、画面全体のまま頼みます（切り分けは Claude がします）。

添付：`6_walkers_base.png` → `7_walkers_step.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a vast hand-painted underground cavern; on the wooden decks on the left there are three tiny people in long muted coats: one in front of the stone arch, one on the deck plaza near the lanterns, one on the branch deck near the round platform).
Output: only those exact three tiny people from the attached image, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same three figures, poses, strides, sizes, coat colors, lighting and painterly style.
Each person remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no wooden decks or planks, no railings, no lamp posts or lanterns, no crates or sacks, no stone arch, no rotor or its base, no rock walls, no haze, no railing at the bottom, and no cast shadows under the feet.
Absolute transparency only (transparent background, alpha channel). Keep the space between the legs transparent.
```

うまくいかないとき：
- 床版・柵・ランタンまで一緒に残ったら、やり直してください（背景板に床版があるので、二重になります）。
- 3人のうち1人が抜けている程度なら、そのまま保存して大丈夫です（Claude が確かめて、必要なら頼み直します）。

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/023/gemini-in/` に移し、分かる名前に付け替える（`B_plate.png`、`T_rotor_a0.png`・`T_rotor_a40.png`・`T_rotor_a80.png`、`T_ship.png`、`T_skiff.png`、`T_walkers_base.png`・`T_walkers_step.png`）。そのうえで1枚ずつ：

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
   背景板（B）は、消した所（浮羽の翼・腕・軸、3人）の外で正本との差を取り、8% を超える画素が 1% 未満であることを確かめる。翼の後ろに描き足された霞と、八角錐台の土台が残っているかも目で見る。
4. 暗い地（#202830）と明るい地（#C8D0D8）の両方に置いて、白いふち・暗いふちがないか見る。
5. 浮羽の3枚（0°・40°・80°）は、軸の位置が3枚で同じか（軸の頭の画素の位置を比べる）。ずれていたら、軸に合わせて平行移動で揃える。
6. 点景の2枚は、Claude が人ごとに3つに切り分ける。
7. 使うときは WebP にして軽くする。
