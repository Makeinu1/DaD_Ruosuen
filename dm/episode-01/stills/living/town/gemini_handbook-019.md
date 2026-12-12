# Gemini で背景板と透過を作る（019 王立地図院・あなたの作業）

番号の順に1枚ずつ進めてください（0〜2 の3枚）。添付はこのフォルダの番号の画像です。どれも 1672×941 の画面全体のままです。

- `0_master.png`：正本（019_M_v2）。背景板を作る元
- `1_clerk_a.png`：正本と同じ絵。職員が腕を上げて巻図を高い段へ差す姿勢
- `2_clerk_b.png`：部品シート（019_K_clerk_b）。職員が巻図を胸に抱えた姿勢

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（ダウンロードフォルダに入れば、Claude が順番と中身で見分けます）。

うまくいかないとき：
- 背景が白・黒・市松模様で返ったら、透過になっていません。その1枚はやり直してください（0 の背景板は不透明で正しい）。
- 職員が拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置にあるのが正解です）。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。

---

## 0. まず：職員を消した背景板（これだけは透過ではありません）
添付：`0_master.png`

```
添付画像の編集です。この地図院の閲覧室の絵から、次のものだけを消してください。

消すもの：
- 画面の中ほど、背の高い木の巻図棚の前に立っている職員1人（灰青の長い上衣、肩掛けの鞄、腕に抱えた巻図、上げた腕と手に持った巻図、足もとのブーツと床の影まで）

消した所は、後ろに隠れていた背の高い巻図棚（同じ大きさの四角い仕切りが縦横に並び、中は暗く、ところどころに巻図が少し入っている）と、その下の石の床を、同じ画風で自然に描き足してください。棚の仕切りの線は、まわりの仕切りとまっすぐにつながるようにしてください。

それ以外は一切変えないでください：カメラ、構図、画面の縦横比と大きさ、窓、低い巻図棚、机と机の上のすべての物（ランタン、インク壺と羽根ペン、巻図、本、広げた地図、定規、コンパス、石）、右の平らな石壁、右端のアーチ、床、すべての物の位置と大きさ、色、光の当たり方、明るさ、筆致。新しい人物や物を描き足さないでください。地図や棚に文字を描かないでください。
```

保存したら、ここで一度 Claude に「背景板を保存した」と伝えてください。元の絵と重ねてずれを確かめます。

---

## 1〜2. 職員（正本の姿勢と、巻図を胸に抱えた姿勢）
2枚とも同じ指示文で、添付画像だけが違います。

添付：`1_clerk_a.png` → `2_clerk_b.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted map archive reading hall; one clerk in a long slate-grey coat stands with his back to us in front of a tall dark wooden pigeonhole shelf in the middle of the picture).
Output: the exact clerk from the attached image, together with the rolled maps he holds, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same person, pose, posture, proportions, angle, clothing, lighting, colors and painterly gouache style. Keep his curly brown hair, the long slate-grey coat with the embroidered hem, the belt, the leather satchel and its strap, and the boots identical.
The clerk remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no pigeonhole shelf, no scrolls in the shelf, no stone wall, no windows, no low cabinet, no table, no lantern, no maps on the table, no arch, no floor, and no cast shadow under the boots.
Absolute transparency only (transparent background, alpha channel). Keep the space between the arm and the body and between the legs transparent.
```

うまくいかないとき：
- 棚の仕切りや床まで一緒に残ったら、やり直してください（背景板に棚があるので、二重になります）。
- 手に持つ巻図が消えたら、やり直してください（巻図は職員と一緒に残すもの）。

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/town/gemini-in-019/` に移し、分かる名前に付け替える（`B_plate.png`、`T_clerk_a.png`・`T_clerk_b.png`）。そのうえで1枚ずつ：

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
   背景板（B）は、消した所（職員の範囲：画面の x 0.50〜0.62、y 0.25〜0.73）の外で正本との差を取り、8% を超える画素が 1% 未満であることを確かめる。描き足した棚の仕切りがまわりとつながっているかも目で見る。
4. 暗い地（#202830）と明るい地（#C8D0D8）の両方に置いて、白いふち・暗いふちがないか見る。
5. 2つの姿勢（a・b）で、ブーツの位置が同じか比べる。ずれていたら、ブーツに合わせて平行移動で揃える。
6. 使うときは WebP にして軽くする。
