# Gemini で背景板と透過を作る（003 HOME 地下への降下・あなたの作業）

番号の順に1枚ずつ進めてください（0〜10 のうち、7 と 9 は使わないので10回）。添付はこのフォルダの番号の画像です。どれも 1672×941 の画面全体のままです。

岩壁の帯（`003_X_rockwall.png`）は Gemini に頼みません。ページ側で背景板の後ろに置いて、上へ流します。

## 1枚ごとの手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの番号の画像を1枚添付する（0b だけは、0 で保存した背景板を添付する）。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい（Claude が順番と中身で見分けます）。

うまくいかないとき：
- 透過を頼んだのに、背景が白・黒・市松模様で返ったら、透過になっていません。その1枚はやり直してください。
- 部品が拡大されたり、中央に寄せられたり、位置がずれたりしたら、やり直してください（横長の画面の中の、元と同じ位置にあるのが正解です）。
- 続けて3回断られたら、その日はやめて、翌日に続きから頼んでください。

---

## 0. 背景板（通常）：人・ランタン・歯車を消した昇降床（透過ではありません）
添付：`0_master.png`

```
添付画像の編集です。この昇降機の絵から、次のものだけを消してください。

消すもの：
- 手すりの前に立つ乗客2人（左のバラ色の外套の女性と、右のフード付きの茶色い外套で背中に丸めた寝具を負った男性）
- 仕切り板の前に立つ機関士（赤茶の頭巾と革の前掛けの男性）と、彼が持つシャベル
- 上の梁から下がる吊りランタン2つと、その短い鎖
- 右の巻胴の横にある、歯のついた大きな車輪（歯車）。巻胴とロープの巻きは残す

消した所は、後ろに隠れていたものを同じ画風で自然に描き足してください：乗客の後ろは平らな岩壁と暗い木の手すり、機関士の後ろは木の仕切り板と床板、ランタンの後ろは岩壁、歯車の後ろは暗い単色と巻胴の鉄の枠。

それ以外は一切変えないでください：カメラ、構図、画面の縦横比と大きさ、すべての物の位置と大きさ、色、光の当たり方、明るさ、筆致。魔石屑の木箱、炉とその青い窓、左の暗い溝、柱、吊索、梁は残してください。新しい人物や物を描き足さないでください。
```

保存したら、ここで一度 Claude に「背景板を保存した」と伝えてください。元の絵と重ねてずれを確かめます。

---

## 0b. 背景板（岩壁を透過）：0 の背景板から、岩壁の見える所だけを透明にする
添付：**0 で保存した背景板**（このフォルダの画像ではありません）

```
Edit the newly attached image (a hand-painted wooden elevator platform inside a narrow rock shaft; no people, no lanterns).
Output: the same image with ONLY the natural rock wall made completely transparent (alpha channel). The rock wall is every area of wet dark slate-blue rock: beyond the railing, above the wooden plank partition, between and outside the timber frame posts, and above and below the top crossbeam, including the thin pale light slit just under the beam.
Keep everything else fully opaque and exactly as it is, at the EXACT original pixel coordinates and scale: the timber frame posts, the top crossbeam, the hanging ropes, the dark counterweight channel with its guide boards, the railing with its brass balls, the wooden plank partition, the crate of mineral scraps, the iron furnace and its blue window, the winding drum and its frame, and the floor planks.
Keep the identical framing and aspect ratio (do not re-center, enlarge or crop). Keep the gaps between the railing posts and rails transparent where rock showed through them.
Absolute transparency only for the rock (alpha channel). No white, black or checkerboard background.
```

うまくいかないとき：
- 手すりの横木の間の岩が残ったら、そのままで大丈夫です（Claude が直します）。
- 手すりや柱の一部まで消えたら、やり直してください。

---

## 1〜3. 機関士（3つの姿勢）
3枚とも同じ指示文で、添付画像だけが違います。

添付：`1_eng_1.png`（シャベルを持って立つ）→ `2_eng_2.png`（箱からすくう）→ `3_eng_3.png`（炉の口へ入れる）。1枚ずつ別に送る。

```
Edit the newly attached image (a hand-painted wooden elevator platform in a narrow rock shaft; an engineer in a red-brown head scarf and leather apron stands in front of a wooden plank partition, holding a shovel, next to a crate of mineral scraps and an iron furnace).
Output: the exact engineer from the attached image — his body, clothes, gloves and the whole shovel including any scraps on its blade — meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same pose, proportions, colors, lighting and painterly gouache style.
The engineer remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no partition, no crate or mineral scraps in the crate, no furnace, no drum or gear, no passengers, no railing, no lanterns, no rock, no floor, and no cast shadows.
Absolute transparency only (transparent background, alpha channel). Keep the space between his legs and between his arms and the shovel handle transparent.
```

---

## 4〜5. 乗客2人（2つの姿勢）
2枚とも同じ指示文で、添付画像だけが違います。2人を1枚で頼みます（人ごとの切り分けは Claude がします）。

添付：`4_pass_a.png`（手すりにもたれる）→ `5_pass_b.png`（左がのぞく・右が荷を直す）

```
Edit the newly attached image (a hand-painted wooden elevator platform in a narrow rock shaft; two passengers stand apart at a dark wooden railing, seen from the back: a young woman in a rose travelling coat with a satchel on the left, and a man in a hooded brown cloak with a bedroll on his back on the right).
Output: only those exact two passengers from the attached image, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same two figures, poses, sizes, clothes, colors, lighting and painterly style.
Each person remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no railing (also where their hands rest on it or where it passes in front of their legs), no rock, no ropes or posts, no engineer, no lanterns, no partition, no floor, and no cast shadows under the feet.
Absolute transparency only (transparent background, alpha channel). Keep the space between the two people and between their legs transparent.
```

うまくいかないとき：
- 手すりが人と一緒に残ったら、やり直してください（背景板に手すりがあるので、二重になります）。

---

## 6. 吊りランタン2つ（正本の1枚だけ。2つとも6に入っている）
添付：`6_lantern_a.png`

**7（`7_lantern_b.png`）は使わない。** 傾きはページ側で鎖の付け根を支点に回す。

```
Edit the newly attached image (a hand-painted wooden elevator platform in a narrow rock shaft; two small iron-and-glass lanterns hang on short chains from the top crossbeam, one on the left and one near the center).
Output: only those exact two lanterns with their short chains from the attached image, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same tilt, shapes, sizes, warm glow, colors and painterly style.
Each lantern remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no crossbeam or its iron brackets, no rock, no ropes or posts, no people, no railing, no partition, no floor, and no glow halo on the rock behind.
Absolute transparency only (transparent background, alpha channel). Keep the gaps between the chain links transparent.
```

---

## 8. 歯車（正本の1枚だけ）
添付：`8_gear_a.png`

**9（`9_gear_b.png`）は使わない。** 回転はページ側で軸のまわりに回す。

```
Edit the newly attached image (a hand-painted wooden elevator platform; on the right a winding drum with rope coils and beside it one large toothed iron wheel with spokes).
Output: only that exact large toothed wheel — its rim, teeth, spokes and central hub — from the attached image, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same rotation angle, shape, size, colors, lighting and painterly style.
The wheel remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no drum or rope coils, no iron frame or base, no furnace, no posts, no rock, no floor, and no cast shadows.
Absolute transparency only (transparent background, alpha channel). Keep the spaces between the spokes transparent.
```

---

## 10. 釣合錘（事件の部品）
添付：`10_counterweight.png`

```
Edit the newly attached image (a hand-painted wooden elevator platform; on the far left, inside a tall dark recessed vertical channel, hangs a counterweight made of stacked dark stone blocks in a riveted iron frame on a thick rope).
Output: only that exact counterweight — the stone blocks, the iron frame and straps, and the rope above it up to the top crossbeam — from the attached image, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same shape, size, colors, dim lighting and painterly style.
The counterweight remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no channel walls or guide boards, no timber posts, no hanging ropes outside the channel, no railing, no lanterns, no rock, no people, no floor, and no cast shadows.
Absolute transparency only (transparent background, alpha channel).
```

---

## 全部が終わったら
Claude に「保存した」と伝えてください。そのあとは Claude が次の作業をします。

### 取り込みと重ね合わせの確かめ方（Claude 用）
ダウンロードフォルダから作業フォルダ `stills-work/003/gemini-in/` に移し、名前を付け替える：
`B_plate.png`、`B_plate_rockalpha.png`、`T_eng_1.png`・`T_eng_2.png`・`T_eng_3.png`、`T_pass_a.png`・`T_pass_b.png`、`T_lantern_a.png`、`T_gear_a.png`、`T_counterweight.png`。

そのうえで1枚ずつ確かめる（手順は 023 の `for-gemini/手順.md` の末尾と同じ）：
1. 本物の透過か：四隅のアルファが 0 で、透明の割合が十分にあるか。B_plate は不透明が正しい。B_plate_rockalpha は岩壁の所だけ透明。
2. 元の大きさ（1672×941）に縮める。縮める前に、透明な所の色を消しておく。
3. 番号の画像と重ねて位置のずれを測る（アルファ 16 以上の所で、差が 8% を超える画素の割合。数%を超えたら頼み直す）。
4. B_plate は、消した所（乗客・機関士・ランタンと鎖・歯車）の外で正本との差を取り、8% を超える画素が 1% 未満か。B_plate_rockalpha は、透明な所が `check_003_M_v3.png` の岩壁の所と合っているか、手すりの横木の間が透明か（残っていれば Claude が正本の岩の色で抜く）。
5. 暗い地（#202830）と明るい地（#C8D0D8）に置いて、白いふち・暗いふちがないか。
6. 歯車とランタンは1枚ずつ（7 と 9 は使わない）。ページ側で回すため、歯車の軸の中心と、ランタン2つの鎖の付け根の画素位置を測って記録する。
7. 乗客の2枚は、Claude が人ごとに切り分ける（左右の2人）。
8. 重ねる順（奥から）：岩壁の帯 X（上へ流す）→ 溝の奥の暗い単色の板（溝の形）→ 釣合錘（事件のときだけ上へ動かし、溝の形で切る）→ B_plate_rockalpha → 歯車 → 乗客 → 機関士 → ランタン。
   - 釣合錘が手すりの左端の奥を通るように、Claude が B_plate_rockalpha の溝の内側（案内板の内側）もコードで透明にする。溝の形のマスクは、正本 v3 と `003_K_counterweight.png` の差から作る。
9. 岩壁の帯 X：Codex の生成は 836×1881。Codex が勝手に 2 倍へ拡大し、上下の継ぎ目をなじませたものが `003_X_rockwall.png`（1672×3760）。拡大しない版が `003_X_rockwall_836.png`（836×1880、上下の端の行は一致）。生成そのままは `003_X_rockwall_raw_836x1881.png`（継ぎ目なじませ前）。どれを使うかは監督が決める。
10. 使うときは WebP にして軽くする。
