# ベルとタッカーの動く立ち絵（Keshin2D）

第一話の NPC、ベル（兎人）とタッカー（狐人）を、ブラウザで動く 2D の立ち絵にしたものです。
まばたき・口パク・23 の表情・顔の向き・耳の揺れが、兎と狐の顔のまま動きます。

- 動かす仕組み: [rotejin/Keshin2D](https://github.com/rotejin/Keshin2D)（MIT。版 0.2.0、コミット `ff2cfd9`）の画面の部分だけを同梱しています。ライセンスは [LICENSE](LICENSE) と [LICENSES/](LICENSES/)。
- 部品の絵: Antigravity CLI（agy）の画像生成（Nano Banana 3）で、承認済みの正面の原画から描き直したものです。作り直す材料は [../keshin2d-source/](../keshin2d-source/README.md)。
- 置いていない物: Web カメラ追従の MediaPipe（`vendor/`）と、手の絵（`hands/`）。どちらも、このモデルでは読み込まれません。画面の「カメラ」を押すと、読み込みに失敗します。

## 開き方

静的なファイルだけで動きます（サーバーの機能は要りません）。repo の中では、たとえば repo の直下で `python3 -m http.server` を起動して、次を開きます。

- ベル: `tools/portrait-motion-lab/keshin2d/index.html?model=ruosuen_bell`
- タッカー: `tools/portrait-motion-lab/keshin2d/index.html?model=ruosuen_tucker`

`model` を書かないと、ベルが開きます（同梱版の `js/avatar.js` だけ、既定を `kurage02` から `ruosuen_bell` に変えています）。

## URL の指定（よく使う物）

| 指定 | 例 | 内容 |
|---|---|---|
| `model` | `model=ruosuen_tucker` | `ruosuen_bell` か `ruosuen_tucker` |
| `ui` | `ui=0` | 操作パネルを出さない |
| `bg` | `bg=transparent` | 背景（`room`・`dark`・`white`・`green`・`transparent`） |
| `mode` | `mode=demo` | 動かし方（`mouse` = マウスの方を向く・`demo` = おまかせの約 14 秒のひとり芝居） |
| `exp` | `exp=びっくり` | 表情を指定して止める |
| `cx`・`cy`・`zoom` | `zoom=1.4&cy=800` | 表示の中心と大きさ |

ほかの指定は、Keshin2D の README の「URL の指定」と同じです。

表情の名前（23）: 通常・にこ・笑顔・照れ・怒り・びっくり・困り・ウインク・閉じ目・蔑む・青ざめ・闇・ω・てへ・わーい・にしし・にやり・ぽかん・ジト目・ぎゅっ・やったー・がーん・ぷんぷん。
操作パネルでは、数字キー 1〜8 で上の 8 つを切り替えられます。

外から表情を送る「合図（`cue=1`）」は、Keshin2D の `tools/serve.py`（この repo には入れていません）の上でだけ動きます。GitHub Pages のような静的な配信では使えません。

## 中身

| 場所 | 中身 |
|---|---|
| `index.html`・`remote.html`・`js/` | Keshin2D の画面（`js/avatar.js` に、下の変更あり） |
| `models/ruosuen_bell/`・`models/ruosuen_tucker/` | モデル（`model.json` と部品の絵 `parts/`。どちらも 87 パーツ） |
| `models/index.json` | 画面のモデル選びに出す 2 体 |

`js/avatar.js` は、元の Keshin2D から 2 か所だけ変えています。

- `hairShellZ`（モデルに書いたときだけ効く）: 髪のレイヤーの奥行きを置き換える。ベルの垂れ耳を後ろ髪の絵から作ったときに足しました（今のモデルは、耳を揺れ物に分けたので使っていません）。
- `model` を書かないときの既定を `ruosuen_bell` に。

## 作り方と確かめたこと

- 手順は Keshin2D の `partsgen/WORKFLOW.md` の段階 0〜7（キーの形の目と口）。Codex の代わりに agy を呼ぶ仲介を使いました。
- 69 の姿勢（23 表情・表情 × 横 30°と斜め上下・まばたきの途中・頭の 9 方向）を撮り、元の絵と同じ縮尺で並べて、粗を直しました（瞳の大きさと位置、白目、顔のしみ、鼻、えり、耳の付け根など）。
- 耳は左右を別々の揺れ物にしました（ベルは垂れてしなる `cloth`、タッカーは根元から立つ `sprout`）。実際の時間で録って数えた揺れは、根元 ±3〜4°、耳の先 ±6°前後、1.1 秒以内に止まります。表情で耳の向きが変わり、待機中は、ときどき耳がぴくっと動きます。

## 分かっている課題

- ベルの耳の、表情ごとの向きの変化は控えめです（ほぼ見えません）。
- タッカーの赤面は、橙の毛の上で、目の下の赤い帯のように見えます。青ざめ・がーんの色かぶせは、茶色っぽく見えます。
- タッカーの尻尾はありません（腰から上の範囲）。
- ベルが右上いっぱいを向くと、頭の毛の房の横に、小さな点が 1 つ見えます。
- 口パクデモ・おまかせの動きは、録画と止めた絵でしか確かめていません。
