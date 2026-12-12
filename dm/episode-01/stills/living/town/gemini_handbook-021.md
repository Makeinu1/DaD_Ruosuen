# Gemini で背景板と透過を作る（021 伽藍の塔・あなたの作業）

番号の順に1枚ずつ進めてください（0〜2 の3枚）。添付はこのフォルダの番号の画像です。どれも 1672×941 の画面全体のままです。

- `0_master.png`：正本（021_M_v1）。背景板を作る元
- `1_researcher_a.png`：正本と同じ絵。研究者が標本瓶を顔の前にかざして見る姿勢
- `2_researcher_b.png`：部品シート（021_K_researcher_b）。研究者が標本瓶を胸の前に下ろして見る姿勢

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（ダウンロードフォルダに入れば、Claude が順番と中身で見分けます）。

うまくいかないとき：
- 背景が白・黒・市松模様で返ったら、透過になっていません。その1枚はやり直してください（0 の背景板は不透明で正しい）。
- 研究者が拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置にあるのが正解です）。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。

---

## 0. まず：研究者を消した背景板（これだけは透過ではありません）
添付：`0_master.png`

```
添付画像の編集です。この塔の吹抜けの絵から、次のものだけを消してください。

消すもの：
- 左の、ガラス戸の標本棚と研究机のあいだに立っている研究者1人（オリーブ色の頭巾付きの肩掛け、生成りの袖、赤茶のスカート、肩掛けの革の鞄、手に持ったガラスの標本瓶、ブーツと床の影まで）

消した所は、後ろに隠れていた物を、同じ画風で自然に描き足してください：
- 標本棚の右の側板と木の枠（まっすぐ縦に続く）
- 研究者の後ろの、平らな石の柱と石の壁（切石の目地はまわりとつながるように）
- 研究机の左の脚と天板の左端
- 足もとの石の床

それ以外は一切変えないでください：カメラ、構図、画面の縦横比と大きさ、標本棚と中の瓶、研究机と机の上のすべての物（本、ルーペ、ランタンと炎、瓶、標本箱、帳面、ピンセット）、手すり、吹抜けの回廊と小さな灯と上の淡い光、右の平らな石壁、床、すべての物の位置と大きさ、色、光の当たり方、明るさ、筆致。新しい人物や物を描き足さないでください。花を描かないでください。
```

保存したら、ここで一度 Claude に「背景板を保存した」と伝えてください。元の絵と重ねてずれを確かめます。

---

## 1〜2. 研究者（正本の姿勢と、瓶を胸の前に下ろした姿勢）
2枚とも同じ指示文で、添付画像だけが違います。

添付：`1_researcher_a.png` → `2_researcher_b.png`（1枚ずつ別に送る）

```
Edit the newly attached image (a hand-painted underground tower with a deep vertical shaft; on the left, one young woman scholar stands in profile between a tall glass specimen cabinet and a wooden research table, holding a corked glass jar with a grey mineral cluster).
Output: the exact woman from the attached image, together with the glass jar she holds in her hands, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same person, pose, posture, proportions, angle, clothing, lighting, colors and painterly gouache style. Keep her dark hair in a bun, the hooded olive mantle with the patterned border, the cream sleeves, the rust-red skirt, the leather satchel with its strap and the rolled papers in it, and the boots identical. Keep the glass jar clear and see-through with its cork and the grey mineral cluster inside.
The woman remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no specimen cabinet, no jars in the cabinet, no stone pillar or wall, no research table, no books, no magnifier, no lantern, no jars on the table, no railing, no shaft or arcades, no floor, and no cast shadow under the boots.
Absolute transparency only (transparent background, alpha channel). Keep the space between the arms and the body transparent.
```

うまくいかないとき：
- 標本棚の縁や机の端まで一緒に残ったら、やり直してください（背景板にあるので、二重になります）。
- 手の標本瓶が消えたら、やり直してください（瓶は研究者と一緒に残すもの）。瓶の中が白い花のように変わっていたら、やり直してください。

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/town/gemini-in-021/` に移し、分かる名前に付け替える（`B_plate.png`、`T_researcher_a.png`・`T_researcher_b.png`）。そのうえで1枚ずつ：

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
   背景板（B）は、消した所（研究者の範囲：画面の x 0.13〜0.235、y 0.22〜0.90）の外で正本との差を取り、8% を超える画素が 1% 未満であることを確かめる。描き足した棚の側板・柱の目地・机の脚がまわりとつながっているかも目で見る。
4. 暗い地（#202830）と明るい地（#C8D0D8）の両方に置いて、白いふち・暗いふちがないか見る。ガラスの瓶は半透明でよい。
5. 2つの姿勢（a・b）で、ブーツとスカートの裾の位置が同じか比べる。ずれていたら、ブーツに合わせて平行移動で揃える。
6. 使うときは WebP にして軽くする。研究者の動きは、ロロの立ち絵が出ている間は止める（MOTION_town.md §3）。
