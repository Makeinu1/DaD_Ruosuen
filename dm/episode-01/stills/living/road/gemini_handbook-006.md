# Gemini で透過を作る（006 R65 文明の外縁・あなたの作業）

006 は正本（`006_M_v2.png`）に人がいないので、**背景板は要りません**（正本がそのまま背景板です）。透過は遠くの1人だけ、1枚です。

## 手順
1. Gemini の左のメニューの「画像」を押して、新しいチャットを開く。断られるときは、透過がうまくいったチャットの続きで、新しい画像を添付して送る。
2. このフォルダの `1_walker.png` を添付する（1672×941 の画面全体のまま）。
3. 下の指示文を、そのまま貼って送る。
4. 出てきた画像の右上のダウンロードボタン（フルサイズ）で保存する。ファイル名は変えなくてよい。

うまくいかないとき：
- 背景が白・黒・市松模様で返ったら、透過になっていません。やり直してください。
- 人がとても小さく暗い（縦 70px ほど、道の奥の真ん中）。拡大されたり、中央に寄せられたり、明るく描き直されたりしやすいので、位置と大きさと暗さを特に確かめてください。
- 続けて3回断られたら、その日はやめて、翌日に頼んでください。

## 1. 遠くの1人（後ろ姿）
添付：`1_walker.png`

```
Edit the newly attached image (a dim hand-painted underground road between two rock walls, lit by two wall lanterns; one tiny dark explorer with a hooded coat and a backpack with a rolled blanket walks away from the viewer in the middle of the far road).
Output: only that exact tiny explorer from the attached image, with the backpack and blanket roll, meticulously isolated and cut out on a completely transparent background with an alpha channel.
Keep the exact same tiny size, pose, stride, dim colors, soft lighting and painterly style; the figure stays a dark, dim silhouette, seen from behind.
The figure remains in the exact same position and scale on the canvas, with identical framing and aspect ratio (do not re-center, enlarge or crop). Keep every element at its EXACT original pixel coordinates and scale.
Completely remove all background elements: no road, no flat stone patch, no rock walls, no crack in the rock, no lanterns or brackets, no boundary stone, no moss or grass, no ceiling, no darkness, and no cast shadow under the feet.
Absolute transparency only (transparent background, alpha channel). Keep the space between the legs transparent.
```

## 全部が終わったら
Claude に「保存した」と伝えてください。

### 取り込みと確かめ方（Claude 用）
ダウンロードフォルダから `stills-work/road/gemini-in-006/T_walker.png` に移す。`stills-work/road/for-gemini-005/手順.md` の「取り込みと重ね合わせの確かめ方」の 1〜4 と同じ（四隅のアルファ 0、1672×941 に縮める、`1_walker.png` と重ねてずれ、暗い地と明るい地でふち）。人の位置は x≈871〜899・y≈480〜549。

### 部品の使い方（MOTION_road.md §2.2 #4）
- 70〜120 秒に1回。灯と灯の間の暗がり (0.50,0.56) あたりで現れ、45〜60 秒かけて奥へ。大きさ 1.0→0.45、(0.552,0.492) の暗がりで消える。割れ目（x≈0.59）の方へは動かさない
- 部品の正本の位置は x≈0.52〜0.54・y≈0.51〜0.58（現れる所の少し先）。始めは少し大きく、手前寄りに置いてから縮める
- ふだんは無人
