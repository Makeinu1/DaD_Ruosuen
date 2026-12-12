# Gemini で背景板と透過を作る（005 アルデン大街道 R3・あなたの作業）

番号の順に1枚ずつ進めてください（0〜6 の7枚）。添付はこのフォルダの番号の画像です。どれも 1672×941 の画面全体のままです。

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（ダウンロードフォルダに入れば、Claude が順番と中身で見分けます）。

うまくいかないとき：
- 背景が白・黒・市松模様で返ったら、透過になっていません。その1枚はやり直してください。
- 人物が拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置に小さくあるのが正解です）。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。
- 灯守の刈り込みの道具は、「刃物」と書くと断られることがあります（Codex で一度断られた）。指示文では「小さな手入れの道具」と書いています。

---

## 0. まず：灯守と、奥へ歩く旅人2人を消した背景板（これだけは透過ではありません）
添付：`0_master.png`

**縁石に腰掛けて休む2人は動かないので、背景板に残します**（消しません）。灯守の横の革の鞄も残します。

```
添付画像の編集です。この地下の街道の絵から、次のものだけを消してください。

消すもの：
- 左の縁石のそばにひざまずいている、フードをかぶった茶色の作業着の人（灯守）1人。手に持っている小さな手入れの道具も一緒に消す
- 道の奥を向こうへ歩いている旅人2人（小さな角のある背の高い人と、木の背負子を背負った背の低い人）

残すもの：縁石に腰掛けて休んでいる2人とその荷物、灯守のそばの地面に置かれた茶色の革の鞄、縁石の上の短い柱のランタンは、そのまま残してください。

消した所は、後ろに隠れていた縁石、暗い大空洞、締め固めた土の路面を、同じ画風で自然に描き足してください。

それ以外は一切変えないでください：カメラ、構図、画面の縦横比と大きさ、すべての物の位置と大きさ、色、光の当たり方、明るさ、筆致。道の上と右の車線には何も描き足さないでください。新しい人物や物を描き足さないでください。
```

保存したら、ここで一度 Claude に「背景板を保存した」と伝えてください。元の絵と重ねてずれを確かめます。

---

## 1〜3. 灯守（3つの姿勢）
3枚とも同じ指示文で、添付画像だけが違います。

添付：`1_keeper_a.png`（苔を刈る）→ `2_keeper_b.png`（刈った苔を腰の袋へ入れる）→ `3_keeper_c.png`（両手で縁石を押さえて直す）（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted underground road in a dark cavern; on the left a hooded road keeper in a patched brown work coat kneels at a low stone curb, tending the moss).
Output: the exact hooded road keeper from the attached image, together with whatever he holds in his gloved hands and the small pouches on his belt, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same character, pose, posture, proportions, angle, clothing, lighting, colors and painterly gouache style.
Keep the brown hood (the face stays hidden), the fur trim, the leather belt pouches, the gloves and the boots identical.
The character remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no stone curb, no lantern or lantern post, no leather bag on the ground, no sitting travellers or their packs, no walking travellers, no road, no rock wall, no dark cavern, and no cast shadows on the ground.
Absolute transparency only (transparent background, alpha channel). Keep the space between the arms and the body transparent.
```

うまくいかないとき：
- 地面の革の鞄が一緒に残ったら、やり直してください（鞄は背景板に残してあるので、二重になります）。

---

## 4〜5. 奥へ歩く旅人2人（正本と、一歩進んだ姿）
2枚とも同じ指示文で、添付画像だけが違います。人が小さいので、2人まとめて画面全体のまま頼みます（切り分けは Claude がします）。

添付：`4_travelerA_a.png` → `5_travelerA_b.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted underground road in a dark cavern; in the middle distance two travellers walk away from the viewer along the road: a tall one with small curved horns, a long coat and a shoulder bag, and a short stocky one carrying a wooden frame pack).
Output: only those exact two walking travellers from the attached image, with their bags and the frame pack, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same two figures, poses, strides, sizes, coat colors, lighting and painterly style.
Each person remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no road, no flat stones, no stone curb, no sitting travellers or their packs, no kneeling road keeper, no leather bag, no lanterns or lantern posts, no rock wall, no dark cavern, and no cast shadows under the feet.
Absolute transparency only (transparent background, alpha channel). Keep the space between the two travellers and between the legs transparent.
```

---

## 6. 奥から来る旅人 B
添付：`6_travelerB.png`

```
Edit the newly attached image (a hand-painted underground road in a dark cavern; on the right side of the road, in the light of a wall lantern, one hooded traveller in a long pale grey-green cloak with a small bedroll and a walking staff walks toward the right, seen in side profile).
Output: only that exact hooded traveller from the attached image, with the bedroll and the walking staff, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same character, pose, stride, proportions, angle, clothing, lighting, colors and painterly gouache style. The face stays hidden inside the hood.
The character remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no road, no flat stones, no rock wall, no rock spur, no lanterns or brackets, no other travellers, no kneeling road keeper, no stone curb, no dark cavern, and no cast shadow under the feet.
Absolute transparency only (transparent background, alpha channel). Keep the space between the legs and between the staff and the body transparent.
```

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/road/gemini-in-005/` に移し、名前を付け替える（`B_plate.png`、`T_keeper_a.png`・`T_keeper_b.png`・`T_keeper_c.png`、`T_travelerA_a.png`・`T_travelerA_b.png`、`T_travelerB.png`）。そのうえで1枚ずつ：

1. 本物の透過か：四隅のアルファが 0 で、透明の割合が十分にあるか（背景板の B は不透明で正しい）。
   ```
   magick T_x.png -format '%[channels] corner=%[fx:p{0,0}.a] min=%[fx:minima.a] max=%[fx:maxima.a] transparent=%[fx:mean.a]\n' info:
   ```
2. 元の大きさに縮める。縮める前に透明な所の色を消す。
   ```
   magick T_x.png -background black -alpha background -resize 1672x941\! T_x_1672.png
   ```
3. 元の絵（添付した番号の画像）と重ねて、位置のずれを測る（`stills-work/023/for-gemini/手順.md` と同じ式）。アルファが 16 以上の所で、差が 8% を超える画素が数%を超えたら、拡大・移動して返っている（やり直しを頼む）。
   背景板（B）は、消した所（灯守 x≈205〜460・y≈500〜735、旅人 A x≈790〜915・y≈405〜540）の外で正本との差を取り、8% を超える画素が 1% 未満か。休む2人と革の鞄が残っているか、消した所に人の影が残っていないかも目で見る。
4. 暗い地（#202830）と明るい地（#C8D0D8）の両方に置いて、白いふち・暗いふちがないか見る。
5. 灯守の3枚は、膝と靴の位置が3枚で同じか比べる。ずれていたら平行移動で揃える。
6. 旅人 A の2枚は、Claude が人ごとに2つに切り分けるか、2人まとめて1つの部品として使う（MOTION_road.md §1.2 の #5）。
7. 使うときは WebP にして軽くする。

### 部品の使い方（MOTION_road.md §1.2）
- 灯守：K の a（正本）→ b → c を 0.6 秒でにじませ、各 4〜8 秒保つ。45〜90 秒に1回
- 旅人 A：a と b を交互に使い、右手前の岩の陰 (0.635,0.665) から奥 (0.485,0.50) へ縮めながら動かす。約 28 秒
- 旅人 B：奥 (0.525,0.474) の暗がりで現れ、右の車線を (0.685,0.645) の岩の陰へ。0.4→1.0 に大きくしながら約 22 秒。正本の位置は道の中ほど（x≈0.57〜0.60, y≈0.50〜0.64）
- 時々の動き（灯守・A・B）は同時に1つだけ
