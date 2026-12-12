# Gemini で背景板と透過を作る（004 NODE:GATE 分岐・正本 004_M_v2・あなたの作業）

番号の順に1枚ずつ進めてください（0〜6 の7枚）。添付はこのフォルダの番号の画像です。どれも 1672×941 の画面全体のままです。

| 番号 | 添付 | 作るもの |
|---|---|---|
| 0 | `0_master.png` | B 背景板（探索者と R3 の人影3人を消す。昇降床は残す）※透過ではない |
| 1 | `1_explorer_1.png` | T 探索者（正本の姿勢） |
| 2 | `2_explorer_2.png` | T 探索者（紐を締める） |
| 3 | `3_explorer_3.png` | T 探索者（背負い直して R3 を向く） |
| 4 | `4_r3walk_a.png` | T R3 の人影3人（正本の姿勢） |
| 5 | `5_r3walk_b.png` | T R3 の人影3人（一歩進んだ姿） |
| 6 | `6_platform.png` | T 大きな昇降床の端と吊り索（床・手すり・横木・灯＋上の縁までの2本の綱。案内の柱は入れない） |

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（ダウンロードフォルダに入れば、Claude が順番と中身で見分けます）。

うまくいかないとき：
- 背景が白・黒・市松模様で返ったら、透過になっていません。その1枚はやり直してください。
- 人や部品が拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置に小さくあるのが正解です）。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。

---

## 0. まず：探索者と R3 の人影3人を消した背景板（これだけは透過ではありません）
添付：`0_master.png`

```
添付画像の編集です。この地下の分岐の絵から、次のものだけを消してください。

消すもの：
- 左の石の踊り場に立っている、フードをかぶった茶色の外套の旅人1人（背嚢・腰の小さな革袋・長靴も含む。昇降機の太い木の柱の右に立っている）
- 左の道の奥、青白いランタンの柱の手前を、こちらに背を向けて奥へ歩いている小さな人3人

残すもの：左端の大きな昇降機（板の床と鋲を打った黒い鉄の縁、真鍮の玉の付いた暗い木の手すり、横木、吊りランタン、太い吊り索、鉄の当て板の付いた太い木の柱）、左の道の縄の柵とランタンの柱、中央の大きな岩、右の道の壁のランタン、石積みの棚と鉱山軌道は、すべてそのまま残してください。

消した所は、後ろに隠れていた暗く平らな岩壁と、踊り場の石と道の床、左の道の路面と奥の暗いトンネルを、同じ画風で自然に描き足してください。

それ以外は一切変えないでください：カメラ、構図、画面の縦横比と大きさ、すべての物の位置と大きさ、色、光の当たり方、明るさ、筆致。新しい人物や物を描き足さないでください。
```

保存したら、ここで一度 Claude に「背景板を保存した」と伝えてください。元の絵と重ねてずれを確かめます。

---

## 1〜3. 探索者（3つの姿勢）
3枚とも同じ指示文で、添付画像だけが違います。

添付：`1_explorer_1.png` → `2_explorer_2.png` → `3_explorer_3.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted underground trailhead; on the stone landing at the left, a little right of a massive timber lift post, stands one hooded traveller in a long brown coat with a large backpack).
Output: the exact hooded traveller from the attached image — the brown hooded coat, the gloved hands, the large backpack with the rolled blanket on top and its straps, the small leather bag at the hip, the trousers and boots — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same person, pose, posture, proportions, angle, clothing, lighting, colors and painterly gouache style. The face stays hidden inside the hood.
The traveller remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no lift platform, no handrail, no timber posts or ropes, no crossbeam, no lanterns, no stone landing, no road, no rope fence, no rocks, no cavern walls, no other people, and no cast shadows under the boots.
Absolute transparency only (transparent background, alpha channel). Keep the space between the arms and the body and between the legs transparent.
```

---

## 4〜5. R3 の人影3人（正本の姿勢と、一歩進んだ姿）
2枚とも同じ指示文で、添付画像だけが違います。人がとても小さいので、画面全体のまま頼みます（3人に分けるのは Claude がします）。

添付：`4_r3walk_a.png` → `5_r3walk_b.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted underground trailhead; on the left road, a little left of a pale blue-white lantern on a wooden post, three small travellers in muted hooded coats with small packs walk away from the viewer into a dark tunnel).
Output: only those exact three small walkers from the attached image, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same three figures, poses, strides, sizes, coat colors, lighting and painterly style.
Each person remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no road surface, no rope fence or posts, no lantern or its post, no tunnel, no rocks, no moss, no lift, no traveller on the landing, and no cast shadows under the feet.
Absolute transparency only (transparent background, alpha channel). Keep the space between the legs and between the three people transparent.
```

うまくいかないとき：
- 路面・縄柵・ランタンまで一緒に残ったら、やり直してください（背景板にあるので二重になります）。
- 3人のうち1人が抜けている程度なら、そのまま保存して大丈夫です（Claude が確かめて、必要なら頼み直します）。

---

## 6. 大きな昇降床の端と吊り索（上へ動かす部品）
添付：`6_platform.png`

昇降床の見えている端（板の床・鋲を打った鉄の縁・手すり・横木・吊りランタン）と、床から画面の上の縁までの太い吊り索2本を一緒に切り抜きます。鉄の当て板の付いた太い縦の柱（案内の柱）は入れません。こうすると、昇降床を上へ動かしても綱が上の縁まで途切れずについていきます。

```
Edit the newly attached image (a hand-painted underground trailhead; at the far left, the right end of a big open lift platform is visible: a dark plank floor with a riveted iron rim, a dark wooden handrail with a brass ball, a horizontal timber crossbeam with a pale blue-white lantern hanging from it, and two thick twisted ropes running up past the top edge, next to a massive fixed timber post with iron plates).
Output: only the moving lift platform parts from the attached image — the dark plank floor with its riveted blackened-iron rim, the dark wooden handrail with the brass ball, the horizontal timber crossbeam, the small pale blue-white lantern on its chain, and the two thick twisted ropes along their whole length from the top edge of the picture down to the platform — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same shapes, proportions, colors, lighting and painterly gouache style. The ropes must reach all the way to the top edge of the picture without a break.
These parts remain in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no massive vertical timber post with iron plates (the fixed post to the right of the ropes), no dark shaft, no rock walls, no stone landing, no hooded traveller, no road, no other lanterns, and no cast shadows.
Absolute transparency only (transparent background, alpha channel). Keep the spaces between the two ropes, between the handrail rails and under the crossbeam transparent.
```

うまくいかないとき：
- 鉄の当て板の付いた太い縦の柱まで残ったら、やり直してください。
- 綱が途中で切れていたり、上の縁まで届いていなかったら、やり直してください。
- 横木の右の端が柱に隠れて欠けていても、そのまま保存して大丈夫です（Claude が確かめます）。

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/004/gemini-in/` に移し、分かる名前に付け替える（`B_plate.png`、`T_explorer_1.png`〜`T_explorer_3.png`、`T_r3walk_a.png`・`T_r3walk_b.png`、`T_platform.png`）。そのうえで1枚ずつ：

1. 本物の透過か：四隅のアルファが 0 で、透明の割合が十分にあるか（背景板の B は不透明で正しい）。
   ```
   magick T_x.png -format '%[channels] corner=%[fx:p{0,0}.a] min=%[fx:minima.a] max=%[fx:maxima.a] transparent=%[fx:mean.a]\n' info:
   ```
2. 元の大きさに縮める。縮める前に透明な所の色を消す。
   ```
   magick T_x.png -background black -alpha background -resize 1672x941\! T_x_1672.png
   ```
3. 元の絵（添付した番号の画像）と重ねて、位置のずれを測る。アルファが 16 以上の所だけで、差が 8% を超える画素の割合を出す。数%を超えたら、拡大・移動して返っている（やり直しを頼む）。
   背景板（B）は、消した所（探索者 x 300〜440・y 400〜730、人影 x 425〜555・y 365〜470）の外で正本 `004_M_v2.png` との差を取り、8% を超える画素が 1% 未満であることを確かめる。
4. 暗い地（#202830）と明るい地（#C8D0D8）の両方に置いて、白いふち・暗いふちがないか見る。
5. 探索者の3枚は足の位置が同じか（靴の下端の画素で比べる）。昇降床の T は、案内の柱が入っていないか、綱が上の縁（y=0）まで届いているかを見る。
   - 合成：昇降床が上がる事件の土台は `004_S_nocage_v2.png`（床も綱もない竪穴、案内の柱は残る）。その上に昇降床と綱の T を重ね、竪穴の四角（x 0〜215）で切って上へ動かす。案内の柱は土台にあるので、T は柱の後ろを通る。探索者の T はいちばん上の層（柱との間は約 55px）。事件が終わったら土台の S だけを見せる。
6. 人影の2枚は、Claude が人ごとに3つに切り分ける。
7. 使うときは WebP にして軽くする。
