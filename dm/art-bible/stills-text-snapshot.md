# 投影美術：既存Markdown集約

> 原本の採用・候補・制作仕様の区別を保持する参照用スナップショット。基準コミット `c403f49a558f46e04247674e18b2901e98a98387`。画像はリンク化。設定を変更しない。

---

## 出典：dm/episode-01/stills/README.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/README.md)

# E01-08A 投影静止画制作ハブ
> DM専用・SPOILER WARNING。Public GitHubでありアクセス制御ではない。Pages・プレイヤー向けAIの導線には追加しない。
2026-11-29 v0.5／A00制作基盤・A11群衆美術の文章統合を作者了承。A11は18点の作業参照を暫定採用、軽量WebP23点はGitHub登録・再取得照合済み。投影原画の採用・A08の美術v1確定は別工程。

## 読む順番
1. [style.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/style.md) — 変更してはいけない画風・色・構図・投影規約。
2. [asset-register.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/asset-register.json) — 素材と状態の唯一の正本（シーン指示、参照、表示条件、採用、原本とSHA-256も保持）。
3. [scene-briefs.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/scene-briefs.md) — 台帳の人間向け作画指示一覧。初期スナップショット。改訂時は台帳から同期生成する。
4. [production-tasks.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/production-tasks.md) — 依存関係、担当、品質ゲート、承認フロー。
5. [environment-bible.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md) / [JSON正本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.json) — 9場所・17共通部品の固定案、可変条件、設定画の指示。
6. [visual-development.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/visual-development.md) — 画風選択・基準原画5枚・001の構図候補・レビュー契約。
7. [crowd-bible.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.md) / [JSON正本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.json) — 28外見枠・9職業系統27パターン・組織別対応・18点の作業参照（A11）。
8. [reference-manifest.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/reference-manifest.json) — 軽量参照画のSHA-256と転送状態。実体は [references/](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/) に収録。
9. [review-and-cues.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/review-and-cues.md) — 卓上キュー、レビュー票、原本移管、投影テスト。

目的は第一話の体験を強めること。紙の探索地図・戦闘マップ・動くNPC・映像・カードは別工程。画像を増やしても卓上の切替を強制しない。
参照基準: main `434b17847b78c953703fcd175d9d853f5efa307a`（2026-11-28）。[世界規約](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/WORLD_POLICY.md)、[既存美術規約](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/DESIGN.md)、[第一話](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/README.md)、[導入](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-04-town-preparation-v01.md)、[街道](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/road-encounters.md)、[洞窟](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/cave-dungeon-v01.md)、[湖](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[鯨](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-06-whale-rulings-v01.md)、[終幕](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/epilogue-v01.md)、[花](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[映像現行入口](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/current/README.md)、[地下地理](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/README.md)。

ターミナル現行正本（v0.5）：[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)。素材ID・総数は維持、023の順を65へ変更。

## 台帳の見方
27素材枠（新規25・差分2）。作者指定により、既存画・映像フレームを直接投影する流用は廃止し、旧素材は参照専用とする。同じ画像を別用途で使う場合もIDは安定させる。直前の会話で合意した001〜022を維持し、補完023〜027を追番。投影順はIDでなく order。P0=体験の核、P1=場面を補強、P2=時間があれば。いずれも採用前。
湖関連010〜015および026はE01-09→E01-02の確定待ち。Cの照射前後は014/026、Bの前後は012/013。016は帰還の時刻と整合する新規画。001のチャット試作は[作業参照](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/E01-ST-001-draft.webp)として収録。投影採用は未決。既存画像自体の公開採用と、今回の投影採用は別。
状態: planned / candidate / draft-unregistered / blocked / in-review / approved / transferred / projection-verified / retired。approvalは pending/approved/rejected。原本・派生・ハッシュが未登録の間はnull。採用後に実体を確認して更新する。

## 素材台帳（初期スナップショット）
正本JSONに変更を加えたらこの表とscene-briefs.mdを同期。順番は実際のプレイによって省略・再表示可。

|ID|順|場面|優先|制作種別|状態|採用|
|---|---:|---|---|---|---|---|
|E01-ST-001|10|年の瀬のルオスエン|P0|new|draft-unregistered|pending|
|E01-ST-002|20|モグラの寝床 内観|P0|new|planned|pending|
|E01-ST-019|30|王立地図院 内部全景|P1|new|planned|pending|
|E01-ST-020|31|地図院 閲覧・作業空間|P1|new|planned|pending|
|E01-ST-021|40|伽藍の塔 導入景|P1|new|planned|pending|
|E01-ST-022|41|伽藍の塔 研究・閲覧室|P1|new|planned|pending|
|E01-ST-027|50|年末市場|P2|new|planned|pending|
|E01-ST-003|60|HOME 地下への降下|P0|new|planned|pending|
|E01-ST-023|65|ファーストライト大空洞|P0|new|candidate|pending|
|E01-ST-024|70|ターミナル 活動圏|P1|new|candidate|pending|
|E01-ST-004|80|GATE 探索の出入口|P0|new|planned|pending|
|E01-ST-005|100|アルデン大街道 R3|P0|new|planned|pending|
|E01-ST-006|110|R65 前半 人通りの減少|P0|new|planned|pending|
|E01-ST-025|120|R65 後半 文明の外縁|P0|new|planned|pending|
|E01-ST-007|130|未整備横道の先の洞窟入口|P0|new|planned|pending|
|E01-ST-008|140|洞窟内の狭い接近通路|P0|new|planned|pending|
|E01-ST-009|150|はぐれ狼の棲む広間|P1|new|planned|pending|
|E01-ST-010|160|地底湖 到着時全景|P0|new|blocked|pending|
|E01-ST-011|170|A 最初の一輪|P0|new|blocked|pending|
|E01-ST-012|180|B 閉じた蕾|P0|new|blocked|pending|
|E01-ST-013|190|B 同構図の開花後|P0|delta|blocked|pending|
|E01-ST-014|200|C 月光が届く直前|P0|new|blocked|pending|
|E01-ST-026|210|C 月光で開いた若齢花|P0|delta|blocked|pending|
|E01-ST-015|220|鯨が去った後の湖|P0|new|blocked|pending|
|E01-ST-016|230|地上への帰還|P1|new|planned|pending|
|E01-ST-017|240|ラウルの製本工房兼自宅|P0|new|planned|pending|
|E01-ST-018|250|花便りの作業机|P2|new|planned|pending|

## 2026-11-29 美術開発の区切り
A11の詳細な採用判断と差戻し箇所は [群衆美術バイブルの最終節](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.md) を参照。都市景観の試作5点とA11の作業参照18点を [references/](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/) に収録。[reference-manifest.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/reference-manifest.json) に再取得照合済みのSHA-256を記録。最新の花の設定は [FL-01 v0.9](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md) を優先し、湖7枠の依存待ちは維持。次はA01の構図比較と基準原画候補001→002→023→005→017、A08へ。

## 2026-11-29 地下交通美術開発

[地下交通美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/underground-transport-bible.md)にA03の制作記録を集約。PORT単独全景と地下側GATEの青白いランタン版は作者採用。ターミナル全景 [UG-TERMINAL-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-TERMINAL-01-r01.webp) は空間設定の候補、[E01-ST-023-draft](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/E01-ST-023-draft.webp) と [E01-ST-024-draft](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/E01-ST-024-draft.webp) は投影候補。A08の画風確認・投影機での実機確認と、E01-ST-003／004の原画制作は後続。

[参照画転送台帳](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/reference-manifest.json)に軽量WebP40点を収録。B-02・C-02・C-03の採用造形も原寸WebPに軽量化して登録済み。C-04白鳥型は不採用。

A04のR3は、茶褐色の苔、点在する光苔、敷石補修、局所灯を示す[A04-R3-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A04-R3-r01.webp)を作者採用。E01-ST-005の投影原画とは別の作画参照。

ターミナルと街道の採用参照・区間差・一枚ずつの制作入口は[投影制作への引き継ぎ](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md#地下交通街道の投影制作への引き継ぎ)を参照。


---

## 出典：dm/episode-01/stills/style.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/style.md)

# 投影美術デザインライン v0.5
> 作者承認待ち。世界設定を新たに決定しない。既存DESIGN.mdの古典的幻想画と11/17街歩きシリーズを卓用に適用する。色値は作画用目安で世界設定や測光値ではない。

## 1. 美術の核
「人々が暮らす、未知に満ちた世界」。人間の生活と尺度のある巨大自然、地下への期待、静寂、帰還の幸福。主題は一枚一つ。静止画のために行動を止めない。
### 固定スタイルブロック（全プロンプトの冒頭に同文で挿入、v0.1）
> Classical hand-painted fantasy environment illustration, opaque gouache and restrained ink-like brushwork, believable stone, timber, fabric and organic forms, selective detail, atmospheric depth with clear foreground, middle ground and distant masses. Human-scale eye-level staging unless the approved shot requires otherwise. Muted earth and slate tones, warm amber practical lights against cool natural shadows; source-motivated illumination, readable midtones, no crushed blacks. Full-bleed landscape 16:9, no captions, UI, logos, decorative border, excessive bloom, generic floating particles, glossy CGI or photoreal finish. Preserve the approved reference identities and scene-specific locks; do not invent new canon.

日本語補足：画面全体を均一に精密にせず、面の筆致と主題の選択的描写。人・建築・動植物の構造と接地は自然に。既存の淡彩・夜景の特性を尊重し、既存画は参照専用。投影採用版はすべて今回の共通ラインで新規作画または母版差分制作する。旧画や動画フレームを直接採用しない。スタイルブロック変更は版を上げ、全採用素材への影響を確認。

## 2. 基準原画・参照階層
- 画風候補：assets/ruosuen-walk-mole-inn-20261117.webp（温暖室内、筆致）、assets/ruosuen-walk-labyrinth-panorama-20261117.webp（地下の尺度、空気遠近）、assets/reuna-turn-10.webp（地上、都市構造）、assets/ruosuen-street-night-oil.webp（同一都市の昼夜対）、assets/ruosuen-first-adventure-b.webp（年末の生活とガッシュ/インク）。
- A01/A03/A04/A07で001→002→023→005→017を順次基準原画候補にし、五枚を並べて作者が画風をロックする（生成前の暫定規約と最終承認を分ける）。既存の基準を優先して1枚ずつ進める。
- 参照画像は「画風」「形状・空間」「構図」「編集母版」の役割を明示する。画像名だけでなくリポジトリ相対パス、コミット、必要ならハッシュを記録。古い原画の採用歴は現行カメラ・地形の承認と同一ではない。
- 環境キット（A01〜A07で必要なものだけ先行承認）：街の石壁・屋根・橋・灯具、地図院の机と器具、塔のアーチ・標本棚、HOME/GATE/TERMINALの共通工法、街道の路面・光苔・補助灯、洞窟の岩質、湖の岩/葉/FL-01、ラウルの製本道具と机。反復する建築は簡単な形状図・材質見本・人尺度をセットにする。未知の機構は描かず隠す。地図・映像が必要な場合はその担当の形状を参照し、こちらで公式化しない。

## 3. カラースクリプト（sRGB HEXの目安）
|場面|暗部・中間・暖色/主光|狙い|
|---|---|---|
|地上|#6F777D #C6CFD1 #D8C6A5 #B78E59|親近感、時刻に依存しない日常|
|室内|#544033 #8C6846 #B68A52 #E7B777|暖灯、食卓・仕事|
|地下文明|#293C50 #506878 #7995A4 #DBB77B|冷気と人工灯、巨大さ|
|街道|#303C40 #4E605D #77877B #8A9774|自然と灯守の植栽|
|洞窟|#303238 #4A4944 #857662 #BD9B63|閉塞、光源に応じた暖冷|
|湖|#242E42 #46556C #697E92 #DFE3DD|静寂、淡い月光と乳白色の二重星形|
|映画（参照のみ）|白・淡桜・淡金＋暗い岩壁|強い光と花雪を静止画で先取りしない|
|ラウル宅|#635343 #927353 #BE9B6E #F1E8D8|紙・木の温もり|
光は物体の色だけでなく光源色・反射・遮蔽で描写。地下を一律に青くしない。色だけで重要な手掛かりを伝えない。

## 4. 構図・空間のロック
各新規母版につき独立した3案の明暗サムネイル（3〜5階調）→主題・視点・最も明るい領域・進行方向・前中遠景・余白を比較→一案承認。新規画は独立案、修正は選択済み母版を参照。前後シーンを並べ、同じ方向・ランドマーク・人尺度を検査。必要な施設・湖だけ簡易3D/平面ブロックアウトを参照し、独自座標を確定しない。視点は実際にPCが立てる場所、接写は調査が成立したとき。地上昼夜、B、C、工房の対は背景配置を保持。湖の対は固定カメラと変化マスクを記録、同じ岩/葉/根元/画角/水位を維持。差分の外はピクセル比較を行い、物理的に必要な光・影以外の変化は不合格。

## 5. 画像の禁止事項・技術仕様
文字・透かし・ロゴ・UI・枠・誤認しやすい文字地図なし。例外は正本で明示された物理的な刻字（024のROUTE ZERO記念碑）のみ、視認可能なら正確な文字。既存の紋章は既存参照の範囲のみ。未承認の祭礼・降雪・鉄道網・機構・地形・NPC/PC外見・敵の位置・未発見の手掛かり・鯨/花雪の先出しは禁止。描いたものを新設定として扱わない。
原則16:9、原本は生成時の解像度・形式・バイトを保持。投影版は1920×1080 sRGB PNGを目標（機材に応じた派生は別ファイル、アップスケールを原本と呼ばない）。既存3:2画は構図参照に限定し、新規16:9画として制作。プロジェクターの実機で暗部、色、階調、文字なしの状態、客席から主題が判別できるか検査。画面に余分な光源・粒子を入れず映画との差を作る。

## 6. 実制作の画風判断（作画監督案）
既存画の画像実体を比較した結果、第一話の冒頭画Bは平面的で大きな筆面、都市昼景は奥行きと石造の細部、宿は人物・道具の高密度、地下パノラマは霞と小さな光源で距離を表現する。これらは同じ密度ではない。今回の主参照は「冒頭画B」のガッシュ面と選択的描写、補助参照は都市昼景の空間と宿の物質感、大空洞の遠近。旧画を混ぜた平均画像を目指さない。
- 表面：マットな不透明絵具、筆の向きが形を説明する。画面全体に同じ紙目・汚れ・シャープネスを重ねない。油彩の厚塗り/写真/セル塗りを混ぜない。輪郭は主題に限定し、遠景は色面でまとめる。
- 明暗：影は無彩色の黒でなく固有色と環境光を残す。まず明暗3〜5段階。主役の境界は離れた席から読めるようにする。室内は光源と物の反射、地下は小さな人工灯と空気の奥行き。全ての灯を同じ白い発光球にしない。
- 密度：近景の材質、中景の行為・進行方向、遠景の大形を分担。建物ごとの窓や岩の割れ目を全部等しく精密に描かない。人は目的のある生活行為を持ち、人物の顔を主題にしない場合は簡略化。異種族は既存D&D世界観の範囲にとどめる。
- カメラ：地上/宿は目線高で過度な広角歪みを避ける。大空洞だけ大きな見下ろしや見上げを許すが立てる場所から。街道は歩行者目線、洞窟は近い壁の圧迫、花は観察に合わせた近景。巨大景の次に巨大景を連発しない。017は人間的な小空間を最後の主役にする。
- 色：既存色票は目安、全体に同一のLUT・青かぶりを強制しない。光源を暖色、影を冷色にする原則は場面条件で反転可。地下側NODE:GATE（E01-ST-004）は採用済みの青白いランタンを局所光とし、淡い青緑の光苔と、弱い上方の反射光を分ける。ほかの地下施設と街道全域の灯色はこの画で固定しない。[地下側GATE設定画](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp)。雪や紅葉を季節の証拠にしない。開花白は葉・岩の明暗差で読み、桜色/淡金色の強い光や花雪は映画に温存。
- 禁止例：無目的な細密描写、画面中央の巨大結晶、漂う粒子、強いレンズフレア、無根拠の光柱、根拠なく宙に浮く地上石橋、重力の異なる家具、架空の標識文字、現代工業部品、過剰な左右対称、PCの固定容姿。
- 美術基準原画が確定するまではv0.5を仮ロック。文書承認と画像承認を分ける。5枚が並んだ時点で基準の矛盾だけ直しv1を承認。基準原画ごとの画風の違いを新しい画風に昇格させない。

## 7. 冬の日中とターミナル（2026-11-29 作者指示）
地上は冬の年末の日常。日中の街灯は消灯、必要な室内・日陰の作業灯のみ。厚手の外套、帰郷客、荷造り、店じまい、冬の淡い日差し。積雪・祭礼は未承認。地表の裂け目約150m、東西HOME各一基、北側寄りの滝は交通から離す。地上景で地下全貌を先出ししない。地下は広場-150m、PORT-200m、GATE層-265m、別の下行昇降機でNODE:GATE -345m。局所空洞最大幅約500m・南北約900m。岩壁から板状床版を伸ばし部分結合、上方の浮羽、下層に開放空域。浮羽は浮遊魔法効率化で推進・空力揚力ではない。地上からの自然光と必要な作業灯を対比。Blender検証は省略、概念断面・平面図と視点で整合確認。[ターミナル立体地理v0.5](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[美術引き継ぎ](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)。

## 8. 種族と群衆（2026-11-29 作者了承）
[crowd-bible.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.md) / [JSON正本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.json)を参照。人間中心の背景にせず、多種族の日常を生活行為と体格差、共通都市文化の服飾で描く。一枚ごとに全種族を入れない。職業・善悪・国籍・衣装を種族に固定しない。無名人物は既存NPCやPCを複製せず、同一種族でも3軸以上の差を出す。世界整合待ちの種族は保留。冬の日中は消灯・冬服、家具と通路は異なる体格に合わせる。背景画は主題を奪わない密度、設定画は共通ガッシュで全身と尺度を確認。人口比率ではなく画面上の試作配分。

服飾追加：COST-01〜04に従い、共通部品GAR、職業JOB、体形FITを組み合わせる。全員に同じ外套・毛皮・刺繍・マフラー・鞄を付けない。服の丈・層・素材・摩耗と手元の仕事道具で個性を付ける。色票は参考、制服・紋章・出自を新設しない。衣服の基準参照と種族の造形参照を分ける。

組織別服飾：crowd-bibleのorganization_visualsを作画前に参照し、同じ都市の衣服文化を保ちながら職能・道具・仕立てで組織の違いを表現。星路教会の聖職服はJOB-09の試案とし、未決の教義・階級・紋章は描かない。

## 9. 2026-11-29 最新設定との同期
FL-01 v0.9：乳白〜真珠色の尖った二重星形（外側の花弁状の萼5＋内側の真の花弁5）、金色粒状の花芯。閉蕾の外面は灰褐〜黒褐、葉は最新正本。若齢花は非発光・非散布。成熟S1の内花弁＋対応小果実だけが離脱し、果実だけ淡金白色微光。外萼は散布後も残る。 [空雪花の正本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md) と [v0.9制作台帳](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md) を優先。地底湖7素材は依存待ちのまま。A11の18点は作業参照として暫定採用、[群衆美術バイブル](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.md)の最終節に制約と差戻し箇所を集約。基準原画5枚でv1確定する。


---

## 出典：dm/episode-01/stills/visual-development.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/visual-development.md)

# ビジュアル開発・基準原画の制作順 v0.1
> DM専用、2026-11-28。A00の作画前開発案。全画像未承認。画像生成は含まない。
## 監督の判断
既存画4点を目視（冒頭B、都市昼景、宿、大空洞の800px派生）。世界の造形は昼景/宿/大空洞を参照、筆面と省略は冒頭Bを主参照。投影用はその間の描写密度に揃え、絵本の縁はなくす。方向性は (A) 平面的な風俗ガッシュ、(B) ガッシュ主体で奥行きと材質を選択的に描く、(C) 精密な夜景幻想画。**Bを監督の提案**とする。Aは壮大さの立体感を失いやすく、Cは描き込みが卓の視線を散らし、画ごとの密度ぶれも増える。映画とは別媒体で同じ世界、映画の白・桜・金の最大発光は温存。
## 5枚のゴールデンイメージ
|順|素材|先に承認するキット|画風検証|前の画から引き継ぐもの|
|---|---|---|---|---|
|1|001 都市|LOC-01 / PR-01〜04|昼の石、木、布、生活する人物、遠景の省略|既存昼夜都市の構造、冒頭Bの筆面|
|2|002 宿|LOC-02 / PR-05,06|室内の暖灯、生活道具、会話を妨げない余白|001の石・木・一般灯の筆致|
|3|023 大空洞|LOC-05 / PR-09〜11|巨大さ、人工物と岩盤、空気遠近|001の建築材質、002の灯具|
|4|005 R3街道|LOC-06 / PR-12|歩行者目線、施工と自然、控えめな光苔|023の岩・人工灯、001の石材|
|5|017 ラウル宅|LOC-09 / PR-15〜17|小さな室内、紙の質感、生活と余韻|002の木・暖灯、全体の筆致|

場所ごとの設定画は[environment-bible.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)に従う。基準候補の制作は一枚ずつ。設定画承認→3案の明暗ラフ→選択した案の原画→レビュー→次の基準候補。先行5枚は「個別の基準候補として採用」しても全体ロックまでは暫定。A08で同サイズ・同背景の比較シートに並べ、筆致、輪郭密度、光の現実感、尺度、空気遠近、場面固有の色の差をチェック。合わない1枚を直し、全5枚を同色調に塗り直さない。
## 001 作画前の構図比較（文章によるラフ設計、画像は未生成）
A：街路と谷を斜めに望む。既存都市昼夜対に近い目線。左の石造店舗・荷造り、中景の橋と小さな人、右の断裂と対岸を大形で分ける。明るい石橋が視線を奥へ導く。長所：都市の固有性・016との連続性。短所：生活の細部が多いと谷の印象が弱い。
B：市場の横方向。布庇と荷をまとめる人が手前、奥の隙間に巨大な橋。長所：年末の生活感。短所：001の都市紹介と027が重複し、断裂の尺度が弱い。
C：高い街路のテラスから下方の橋を望む。近景に手すりと荷物、遠景の都市の層。長所：都市の大きさ。短所：023の地下大景と同じ演出になり、年末の生活が遠くなる。
**推奨A**。実際の3〜5階調ラフを次のA01で作り、作者選択後に原画化。Aの構図を採用済みとは扱わない。001と016の都市ランドマークは同じ形状を維持する。冬の日中・年の瀬は作者指定。特定の祭礼・積雪は未承認。
## プロンプト・レビューの共通契約
1. 固定styleブロック（版を明示）。2. 場面の体験・主題。3. 視点・前中遠景・光源・材質。4. LOC/PRの固定と可変、シナリオの表示条件。5. 参照を画風/形状/構図/編集母版に区別。6. 禁止事項と16:9。モデル固有のパラメータは実際のツールに従う。
レビュー時は、元の意図、実際の見え方、原因（構図/光/形状/参照競合/モデル制約）、一つの修正内容、維持する条件、比較方法を残す。原画承認前にGitHub原本転送を行わない。設定画や構図ラフは承認されたものを参照資料として管理し、原画27枚に追加カウントしない。
## 残課題と作者の判断
Bの方向性、基準候補5枚の順序、環境キットの形状案を承認するか。詳細な光源位置、屋根・照明・道具の実デザイン、実際の3案ラフ、色票と原画の一致、実機明度はこれから。LOC-08は映画と地図確定までは画像も幾何も作らない。未決世界設定の承認は別タスク。紙地図・戦闘マップ・NPC・映像はここで設計しない。

## 2026-11-28 地方地図の照合（作者指示）
参照実体を目視、世界正本の採用節を確認：[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)。
南北の大断裂、東西両岸市街と複数の石造アーチ橋、西から来る大河の南流（別の河口港・海へ）と断裂への滝、北へ続き南で閉じる断裂を世界正本に従い維持。西岸の旧市街・河港、東岸の工房街・摩天楼は作者承認の地方地図第一案。広域図の橋・塔は誇張した地図記号であり、実寸・視野・正確な配置は未決。
001/016の基準構図は西岸の旧市街側から東岸へ斜めに望む案を優先。石造アーチ橋は両岸に接続し、遠景には東岸の摩天楼を識別可能なシルエットで置く案。塔の正確な高さ・様式・位置は未決。滝と河港は同じ地理に属するが実際の視野に入る場合のみ。広域図を一枚の風景に詰め込まない。
海を市街の直下に描かない。川の全量を断裂へ落とさない。地上の日常的な魔導船飛行、地上河港と地下PORTの同高度化、伽藍の塔を地上の高塔とする描写を禁止。地図の正確な縮尺・橋数・街区境界・塔の詳細・地下水系を確定しない。
LOC-01設定画r01（旧試作・未採用、軽量版登録済み）は石・木・窓・灯具・荷物の造形候補には使えるが、都市の方位、東岸の摩天楼、西岸河港・滝の位置関係が未検証。風景部分を都市形状の正本として扱わない。次のA01は地理を簡易ブロックアウトで確認し、必要なら設定画の都市部分のみ改訂してから001の独立3案へ。広域地図の文字ルール（Ruosuenのみ）は地図専用であり、投影静止画には文字を入れない。

## 2026-11-29 ターミナル同期・冬の設定画修正方針
[ターミナル立体地理v0.5](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[美術引き継ぎ](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)。設定画r01→r02（地方地図）→r03（冬・消灯）は未採用の旧試作として軽量版を登録済み。r04ではr03の構図・石造・屋根・布・荷物を維持、日中の屋外灯は消灯。西岸街路に地上HOMEの乗降場を追加、東HOMEは視野内のみ。俯瞰では両岸HOMEと約150mの裂け目、北側寄りの滝と交通の分離。HOME外観は石造公共建築と控えめな荷役用開口の提案、駆動は隠す。地下全貌は温存。積雪は未承認、霜程度と冬服・荷造りで表現。023は003直後の視界開放、024は中央広場、004は下側NODE:GATE。総素材数不変。

## 2026-11-29 LOC-01 r04 作者採用と001構図比較
作者「OKです次に進めて。色合いとか気をつけてね」：LOC-01 r04の美術方向・地上HOMEの意匠を採用。地理座標の確定ではない。原本PNG 1672×941、ローカルSHA-256 175d60d239e9b66b3ad529c6ed4f6ac76ae5a08c9e125df2f48e7114a5804228。原本PNGは別途保全し、[軽量設定画](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/LOC-01-r04.webp)は登録・再取得照合済み。背景美術台帳で採用済みの作画参照として管理する。
001構図ラフ：独立3案A/B/C、共通の冬の色設計。石材は黄土・温灰、影は青灰、空は淡い冬の青、布と荷物の鈍い赤褐色をアクセントにする。彩度の高い青・橙の対比、画面全体の青かぶり、強い白飛び・黒つぶれは避ける。冬服・閉店・帰郷の荷で年末を示す。霜は控えめ、降雪は断定しない。屋外街灯は消灯。HOMEと摩天楼、橋はr04の造形を参照、ラフは構図比較用で採用原画ではない。A=街路と谷を斜め、B=市場横方向、C=高所テラス。監督推奨A。選択後にフルブリード16:9原画化。


---

## 出典：dm/episode-01/stills/environment-bible.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)

# 背景・小道具美術設定 v0.5
> 2026-11-28／DM専用／作画上の提案。世界設定正本ではない。構造化正本は [environment-bible.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.json)。本ページは同期表示。画の具体形状は設定画承認後にロックし、未決設定は作者判断を経ずに世界へ追加しない。既存画は参照のみ。
## 場所の設計
### LOC-01 地上・断裂都市
- 素材：E01-ST-001 / E01-ST-016 / E01-ST-027／部品：PR-01 / PR-02 / PR-03 / PR-04 / PR-09
- 正本からの制約：大断裂両岸に石造の街、複数層の橋。地上の自然光と日常の往来。 南北の大断裂、東西両岸市街と複数の石造アーチ橋、西から来る大河の南流（別の河口港・海へ）と断裂への滝、北へ続き南で閉じる断裂を世界正本に従い維持。西岸の旧市街・河港、東岸の工房街・摩天楼は作者承認の地方地図第一案。広域図の橋・塔は誇張した地図記号であり、実寸・視野・正確な配置は未決。 地表の裂け目幅約150m、東西各一基のHOME（地上乗降場）を基本配置。滝は主要街区北側寄り、昇降路・船の航行空間から離す。正確な座標・実寸・機構詳細は未決。HOMEの採用造形は地下交通美術設定参照。 冬の年末の日常。
- 作画ロック案：既存昼夜対の街路・手すり・対岸とアーチ橋の配置を基に同一のランドマークを固定。石灰色・黄土の石、鈍い赤褐色の布、木・鉄。屋根形状は既存参照に基づく。 001/016の基準構図は西岸の旧市街側から東岸へ斜めに望む案を優先。石造アーチ橋は両岸に接続し、遠景には東岸の摩天楼を識別可能なシルエットで置く案。塔の正確な高さ・様式・位置は未決。滝と河港は同じ地理に属するが実際の視野に入る場合のみ。広域図を一枚の風景に詰め込まない。 冬の日中。屋外の街灯は消灯し、必要な室内・日陰の作業灯のみ。厚手の外套、帰郷客、荷造り・店じまい、冬の淡い日差し。積雪・祭礼は未承認。 西HOME乗降場を街路の中景候補、東HOMEは視野に入る場合のみ。地上から地下全貌を見せない。
- 可変：時刻、影、店の営業、荷造り、通行人は可変。001と016の画角を可能なら固定、帰還時刻に応じる。027は同じ材質の別視点。
- 未決・禁止：地上の港の位置、積雪、実在する紋章の新設、建物の正確な寸法は決めない。 海を市街の直下に描かない。川の全量を断裂へ落とさない。地上の日常的な魔導船飛行、地上河港と地下PORTの同高度化、伽藍の塔を地上の高塔とする描写を禁止。地図の正確な縮尺・橋数・街区境界・塔の詳細・地下水系を確定しない。
- 設定画の発注：街路の断面、欄干と橋、窓・屋根・石壁の材質、荷造り・通行人の尺度を確認する。[LOC-01-r04](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/LOC-01-r04.webp)の地上HOME意匠と美術方向を採用参照とし、地上HOME可視部をLOC-05と共通化する。地理座標と001/016の投影原画は別途確認する。
- 参照：[assets/reuna-turn-10.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/reuna-turn-10.webp)、[assets/ruosuen-street-night-oil.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-street-night-oil.webp)、[assets/ruosuen-street-market-gouache.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-street-market-gouache.webp)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)
- 状態：地上HOMEの意匠と美術方向を作者採用。軽量設定画を登録・照合済み。

### LOC-02 モグラの寝床
- 素材：E01-ST-002／部品：PR-02 / PR-05 / PR-06
- 正本からの制約：依頼の出会い、食事と帰省支度。チクタク掲示板。
- 作画ロック案：梁・石アーチ・長卓・暖炉、掲示板を同じ空間内の別領域に置く。室内は焦げ茶と黄土。人が歩く通路と会話用の余白を確保。
- 可変：食器・客数・荷物、掲示板の紙の枚数。NPCは別素材、前景を占有しない。
- 未決・禁止：客の身元や固定PC、掲示板の読める依頼内容、内部階数や宿の位置は未確定。
- 設定画の発注：室内の主要な壁・梁・炉・掲示板・机を配置した簡易レイアウト、素材の接合と照明位置。
- 参照：[assets/ruosuen-walk-mole-inn-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-mole-inn-20261117.webp)、[dm/episode-01/e01-04-town-preparation-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-04-town-preparation-v01.md)
- 状態：planned（未承認）

### LOC-03 王立地図院
- 素材：E01-ST-019 / E01-ST-020／部品：PR-02 / PR-07
- 正本からの制約：測量・記録・主要道の開拓。公共性と仕事の継承。
- 作画ロック案：石造・木の作業机、整然とした巻図と書棚。使い込まれた器具。受付または閲覧室への動線。豪華な王宮でなく長年使う実務機関。
- 可変：職員・開いている図・作業途中の道具。019は空間、020は調査の作業距離。
- 未決・禁止：法的権限・紋章・具体的な設置階・秘蔵図の内容を創作しない。
- 設定画の発注：同じアーチ・机・棚の断面、器具の尺度、019/020の視点と接続。
- 参照：[assets/ruosuen-walk-maps-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-maps-20261117.webp)、[world/05_ルオスエンの主要組織.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)
- 状態：planned（未承認）

### LOC-04 伽藍の塔
- 素材：E01-ST-021 / E01-ST-022／部品：PR-02 / PR-08
- 正本からの制約：地下へ日々伸びる逆さの塔。魔術・生態系の研究。
- 作画ロック案：垂直方向の構造と層状のアーチ、実務の研究机、標本の保管。大景では塔の縦の伸び、内部は書棚・容器・観察道具を主役に。地図院とは縦方向・研究物で差別化。
- 可変：研究者・開いた書物・照明。022の可視標本は04の開示条件に従う。
- 未決・禁止：伸長原理・速度・高さ、立地、閉蕾と月光の答え、鯨を明示しない。
- 設定画の発注：外部シルエットと内部アーチの共通要素、棚・標本容器、光源位置。
- 参照：[assets/ruosuen-walk-tower-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-tower-20261117.webp)、[world/05_ルオスエンの主要組織.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)
- 状態：planned（未承認）

### LOC-05 HOME・ターミナル・GATE・大空洞
- 素材：E01-ST-003 / E01-ST-024 / E01-ST-004 / E01-ST-023／部品：PR-02 / PR-09 / PR-10 / PR-11
- 正本からの制約：HOME=東西各一基の大昇降機。ターミナル=AREA1の地上接続部の局所活動圏。地表0m→広場層-150m→PORT層-200m→GATE層-265m→別の下行昇降機でNODE:GATE -345m。局所空洞最大幅約500m・南北約900m（AREA全体ではない）。東西TREEが岩壁から板状床版を伸ばし一部結合、中央最大結合部が広場。浮羽は床版の上、直線翼縦軸型で浮遊魔法を効率化する回転翼で推進・空力揚力ではない。全面床にしない。 中央広場にROUTE ZERO記念碑。PORTは浮いた係留船・倉庫・修理工房・横穴航路。GATE層は待機・通過階、R3/R7共通端点は下行後のNODE:GATE。
- 作画ロック案：地上HOMEはLOC-01と形状共有。岩壁側に店舗・作業場、開放側に通路・手すり。板状床版の枝、部分結合、上方の浮羽、下層の開放空域。003=下降、023=到着直前の全景、024=中央広場の歩行者目線、004=下行後の徒歩入口。自然光と作業灯、交通・物流・探索特化。現代駅意匠や観光市場にしない。 地下側NODE:GATEの採用美術（[A03-GATE-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp)、2026-11-29）。青白いランタンの局所光と淡い青緑の光苔を併用し、上方からの光は弱い反射光に抑える。R3/R7の歩行面はどちらも明瞭にし、R7側の鉱山軌道（FACILITY:10）は奥の岩壁寄りで歩行面と分離する。
- 可変：人流・荷役・帰郷客・出航待ち、係留船・照明。PORTは視野内の遠景でよく立寄り不要。
- 未決・禁止：HOME座標・機関詳細、浮羽数/速度/支持詳細、船の隙間・実寸・航行数・横穴数・地上台帳XY変換は未決。Blender実寸検証は作者指示で省略。地上河港と地下PORT、GATE層とNODE:GATEを混同しない。滝は交通設備から離す。ROUTE ZEROは記念碑で現役ROUTEや測量原点ではない。
- 設定画の発注：正本の概念断面・平面図で高さと視点確認（Blenderなし）。東西HOME、板状床版、上方の浮羽、中央広場、PORT空域、GATE層と下行機・NODE:GATEの形状と人尺度。
- 参照：[assets/ruosuen-walk-labyrinth-panorama-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-labyrinth-panorama-20261117.webp)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[world/underground/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/README.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)
- 状態：planned（未承認）

### LOC-06 地下街道 R3/R65
- 素材：E01-ST-005 / E01-ST-006 / E01-ST-025／部品：PR-02 / PR-10 / PR-12
- 正本からの制約：灯守の道づくり、R3→R65前半→後半はいずれも整備済み。光苔・光草は景観の試作方針。
- 作画ロック案：同じ石・補修痕・路肩の植物・分岐や橋の補助灯。舗装は均一な近代道路にせず地形に馴染ませる。進むごとに自然岩壁と地形が画面を占める。 R3への出だしは、地下側NODE:GATE（[A03-GATE-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp)）で採用した石の路面・路肩の光苔・局所灯と連続させる。 [A04-R3-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A04-R3-r01.webp) を作者採用。GATE寄りの採用見本では、締め固めた路面に部分的な敷石補修、石の際に茶褐色の低い苔と短い枯れ草を置く。湿った継ぎ目の少量の光苔はほのかに光り、青白い補助灯は必要箇所の足元だけを照らす。灯色は街道全域に一律適用しない。
- 可変：005は人・往来、006は人がまばら、025は少数または遠景のみ。幅や明度の変化は連続的、光苔は道の縁の柔らかな光。
- 未決・禁止：R65を未整備・廃道にしない。R65の番号表示を絵の文字にしない。軌道は採用位置以外に描かない。S34への正解を露骨に示さない。
- 設定画の発注：路面・路肩・灯具の三面見本、3区間の明暗/人工物密度の小さな比較図。
- 参照：[world/05_ルオスエンの主要組織.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)、[world/underground/atlas.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/atlas.json)、[dm/episode-01/road-encounters.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/road-encounters.md)
- 状態：R3の施工・植生・灯具の見本を作者採用。街道各区間の投影原画は後続。

### LOC-07 洞窟 A/B/C
- 素材：E01-ST-007 / E01-ST-008 / E01-ST-009／部品：PR-13
- 正本からの制約：A入口天井2〜3m、B接近3〜4m、C広間6〜9m、単一路で緩い下り。
- 作画ロック案：同じ岩質・割れ目・湿度感を保つ。Aは外縁から自然開口、Bは狭い視野、Cは広間と岩柱。視点は実際に立てる位置。
- 可変：PC光源による見える範囲、痕跡の開示、戦闘中の表示。光は画面全域を均一に照らさない。
- 未決・禁止：別ルート・旧クモ・採掘横穴なし。狼の初期位置はE01-01を参照して状況に応じ調整。討伐報酬は小粒魔石1個（画に固定表示しない）。湖への具体接続は未決。
- 設定画の発注：A/B/C断面と岩質の見本、広間の岩柱の配置照合。地図の新規制作は対象外。
- 参照：[dm/episode-01/cave-dungeon-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/cave-dungeon-v01.md)、[dm/episode-01/cave-battle-player-v02.svg](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/cave-battle-player-v02.svg)
- 状態：planned（未承認）

### LOC-08 地底湖
- 素材：E01-ST-010 / E01-ST-011 / E01-ST-012 / E01-ST-013 / E01-ST-014 / E01-ST-026 / E01-ST-015／部品：PR-13 / PR-14
- 正本からの制約：FL-01 v0.9、最新湖探索台本。若齢花と成熟S1を区別。E01-09→E01-02の確定後のみ実制作。
- 作画ロック案：最終映像・確定湖地形・同じ岩と葉の形を優先。B/ Cの母版はカメラと株位置を固定。青灰の水・岩・白い花。 FL-01 v0.9：乳白〜真珠色の尖った二重星形（外側の花弁状の萼5＋内側の真の花弁5）、金色粒状の花芯。閉蕾の外面は灰褐〜黒褐、葉は最新正本。若齢花は非発光・非散布。成熟S1の内花弁＋対応小果実だけが離脱し、果実だけ淡金白色微光。外萼は散布後も残る。
- 可変：採集、閉蕾・開花、実際の月光・影・残花。012→013、014→026の状態差は別々の対。
- 未決・禁止：湖の形状、座標、照射、距離をここで確定しない。鯨、花雪、発光を先に見せない。
- 設定画の発注：依存確定後、実形状とFL-01設定画を取得、カメラ投影と変化マスクを作成。現時点では保留。
- 参照：[dm/episode-01/lake-exploration-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/current/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/current/README.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 状態：blocked（未承認）

### LOC-09 ラウルの家
- 素材：E01-ST-017 / E01-ST-018／部品：PR-02 / PR-15 / PR-16 / PR-17
- 正本からの制約：58歳の製本・紙製品の職人、古い背嚢、昔の仲間の手紙、三通の封筒。
- 作画ロック案：小さく整えられた仕事場。木机・紙・製本道具・本・背嚢。机に三通の封筒、同じ机を018で近くから見る。落ち着いた暖灯。
- 可変：紙の状態、花の有無と数、手紙を書く段階、ラウルの在室は演技に委ねる。
- 未決・禁止：魔石加工場ではない。仲間の名や容姿、宛名を読める文字、未取得の花を先に描かない。
- 設定画の発注：机と棚の簡易配置・封筒三通・製本の道具・背嚢、017/018の画面上の対応。
- 参照：[dm/episode-01/epilogue-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/epilogue-v01.md)、[assets/ruosuen-walk-mole-inn-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-mole-inn-20261117.webp)
- 状態：planned（未承認）

## 共通小道具キット
|ID|対象|固定する要素（案）|可変|使用場所|
|---|---|---|---|---|
|PR-01|地上の石壁・橋・欄干|石の積み方と橋のアーチ、欄干の笠石の形|汚れ・影・植物、補修跡|LOC-01|
|PR-02|木と鉄の一般照明|可視の灯具本体・支持・光の回り方。温かい一般灯と冷光の魔石灯は別の参考形 地上屋外昼は消灯。地下は必要な作業灯。|点灯・消灯、強さ。動力は断定しない|LOC-01 / LOC-02 / LOC-03 / LOC-04 / LOC-05 / LOC-06 / LOC-09|
|PR-03|地上の窓・屋根・布庇|既存の石造と木の建具、鈍い色の布|営業時間、庇の巻き上げ、影|LOC-01|
|PR-04|荷造りの小物|木箱・布袋・紐・包みの構造と人尺度|個数・位置・荷車|LOC-01|
|PR-05|宿の長卓・食器・炉|使用感のある木、金属杯、素朴な食器、炉の位置|食事・人数|LOC-02|
|PR-06|チクタク掲示板|掲示板であることと紙を留める箇所。仕掛けの詳細は未決|依頼票の残数、剥がした跡。文字なし|LOC-02|
|PR-07|地図院の測量・記録道具|定規・コンパス様道具・巻図・平机の候補。既存画の材質|紙の位置、作業状態。測量方式は未決|LOC-03|
|PR-08|塔の研究・標本道具|棚・容器・研究机・書物の形。花の形態はFL-01のみ|閲覧・保管状態、開示条件|LOC-04|
|PR-09|昇降機の可視部|東西HOMEの共通意匠、木・金属の昇降床、案内軌条、吊索・釣合錘・固定巻上機。低純度魔石をシャベル投入する専任機関士。乗客視点では機関室が視野内にある場合のみ。下行昇降機は別設備。|位置、乗客、荷|LOC-01 / LOC-05|
|PR-10|地下の足場・道標・補助灯|岩壁から大きく張り出す板状床版・TREE部分結合・細い連絡橋・上方の直線翼縦軸型浮羽・補助灯。浮羽は浮遊魔法の効率化、床下に付けない。|配置は台帳と視野に従う|LOC-05 / LOC-06|
|PR-11|GATEの閾|GATE層の待機場と中央下行昇降機、80m下のNODE:GATE徒歩入口を区別。R3/R7は下側。 下側NODE:GATEの青白い局所灯・淡い青緑の光苔・両側の歩行面・R7側の路外鉱山軌道を採用参照に合わせる。 [地下側採用画](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp)。|通行者、刻々の光、見え方。上側待機場と下行設備の詳細は未決。|LOC-05|
|PR-12|街道路肩の光苔・光草|低く地表に沿うシルエット、控えめな発光の試作案。強烈なネオンや巨大結晶は描かない。R3の採用見本では茶褐色の低い苔を主体とし、淡く光る苔は湿った石の継ぎ目に点在させる。 [A04-R3-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A04-R3-r01.webp)。|密度、可視光。生態・照度は未確定|LOC-06|
|PR-13|自然岩・岩柱|地域ごとの岩質、割れ目・重力方向。洞窟と湖は別ロック|水濡れ、影、視認。地質は確定しない|LOC-07 / LOC-08|
|PR-14|空雪花 FL-01|FL-01 v0.9：乳白〜真珠色の尖った二重星形（外側の花弁状の萼5＋内側の真の花弁5）、金色粒状の花芯。閉蕾の外面は灰褐〜黒褐、葉は最新正本。若齢花は非発光・非散布。成熟S1の内花弁＋対応小果実だけが離脱し、果実だけ淡金白色微光。外萼は散布後も残る。|閉蕾/開花/採集。成熟群落と混同不可|LOC-08|
|PR-15|製本道具|木の圧締具・糸・針・紙束・本・へらの候補。職業が読める配置|使用途中の状態|LOC-09|
|PR-16|三通の封筒と机|三通・同じ机の位置関係、紙・木の質感。書かれた宛名は画面で判読不能|開封・花の有無、実際の進行|LOC-09|
|PR-17|古い背嚢と手紙|使い込まれた革/布の背嚢、保管された手紙。仲間の姿は描かない|机や壁の配置は017の承認時に固定|LOC-09|

## 設定画の作り方
場所ごとに一枚の簡易設定資料（形状・材質・人尺度・主光源・前後カットで再使用するランドマーク）。小物を17枚個別に量産しない。同一場所内の小道具をまとめ、必要な箇所のみ独立した形状図を作る。設定資料は投影用27枚に数えない。固定形状と可変状態を記録し、同じ場所を新しいプロンプトだけで再発明しない。既存の花の正本・地理・映像の設定を再発明しない。LOC-08は依存確定まで保留。
承認時はID、版、実際の参照画像/パス、承認日、変更理由をJSONに登録。固定形状変更時は使用素材の再検査を行う。画像の新しい意匠は卓の美術上の採用であり、世界設定の公式化とは別。

## 2026-11-29 地下交通美術追加
[地下交通美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/underground-transport-bible.md)をLOC-05・PR-09/10/11の造形詳細・船型・参照画の基準として参照。HOME/浮羽/A・B・Cの作業参照7枚は作者了承、UG-01は地形のみ参考。初回参照8点はGitHubに登録・照合済み。023は空洞の広さと多数の船の往来を主役とする。投影原画の完成・採用ではない。


---

## 出典：dm/episode-01/stills/crowd-bible.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.md)

# 種族・群衆美術バイブル v0.4
2026-11-29／E01-08A-A11。作者了承の制作方向。外見28枠（混合系譜2を含む）、設定画8枠、投影27素材とは別。これは背景美術の候補台帳であり、世界人口統計・種族の出自・PC選択制限・固有NPC採用ではない。各設定画は別途承認し、世界設定正本は変更しない。ジェナシ・アアシマールは世界法則の照合待ちで背景採用保留。
正本：[crowd-bible.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.json)。
## 参照
[種族と信仰](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/docs/06_%E7%A8%AE%E6%97%8F%E3%81%A8%E4%BF%A1%E4%BB%B0.md)、[決定事項](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/DECISIONS.md)、[ベル](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/npcs/bell.md)、[タッカー](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/npcs/tucker.md)、[主要組織](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)、[ロロ案（ゴブリン市民登場承認）](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/npcs/lolo.md)、[既存街角アートの人物識別規約](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E8%A1%97%E8%A7%92%E3%82%A2%E3%83%BC%E3%83%88_%E9%80%A3%E4%BD%9C%E8%A8%AD%E8%A8%88%E3%81%A8%E4%BA%BA%E7%89%A9%E8%AD%98%E5%88%A5_2026-11-17.md)。main 2e5a991。種族名は識別用。D&D2024を基本とし、追加資料・独自系譜のルールはDMと別途調整。
## 種族・系譜
|ID|外見枠|作画上の頻度群|既存根拠・扱い|設定画|造形アンカー案|
|---|---|---|---|---|---|
|SP-01|ヒューマン|日常|確定登場（ラウル）|RACE-01|人間的な輪郭、成人の尺度。肌・髪・年齢・体格の幅|
|SP-02|エルフ|日常|確定登場（古き森・クェンサの歴史素案）|RACE-01|尖った耳、長めの線。体格や老いの描き方は個人差|
|SP-03|ドワーフ|日常|既存配役案（既存街角配役・マルタ案）|RACE-01|小柄で厚みのある体格。髭は必須ではない|
|SP-04|ハーフリング|日常|既存配役案（既存街角配役・マーロウ案）|RACE-01|低身長の成人、成人の顔・手・所作|
|SP-05|ノーム|日常|既存配役案（既存街角配役・ニルス案）|RACE-01|小柄、耳・顔・手の個体差。ハーフリングとの造形差|
|SP-06|オーク|日常|既存配役案（既存街角配役）|RACE-01|下顎の牙、筋肉と骨格。肌色・体格・年齢に幅|
|SP-07|ドラゴンボーン|特色|既存配役案（竜骨亭命名の契機・ガルド案）|RACE-02|竜の頭部、鱗。角・鱗色・顔の差。尾は自動付与しない|
|SP-08|ティーフリング|特色|既存配役案（既存街角配役・ヴィクトル案）|RACE-02|角、尾など。角形・髪・肌の幅。紫色固定不可|
|SP-09|ゴライアス|特色|既存配役案（既存街角配役）|RACE-05|長身で大柄。人の尺度との比較、巨人そのものではない|
|SP-10|ゴブリン|特色|市民登場承認（ロロ案の市民登場承認注記）|RACE-02|小柄で大きな耳。成人の表情と衣服、戦闘的な記号を必須にしない|
|SP-11|ホブゴブリン|特色|今回の美術候補（追加候補）|RACE-02|人型の成人、特徴的な耳や顔。軍装固定不可|
|SP-12|コボルド|特色|今回の美術候補（追加候補、旧ポッケ不採用と別）|RACE-02|小型の爬虫類的二足歩行。竜人との体格差|
|SP-13|ハレンゴン（兎人）|獣人系|確定登場（ベル（ハレンゴン想定））|RACE-03|兎の頭・耳・毛。ベルの顔や服を複製しない|
|SP-14|狐人|獣人系|確定登場（タッカー。ヴァルピンは候補）|RACE-03|狐の頭・尾・毛。タッカーの服と容姿を複製しない|
|SP-15|タバクシー（猫人）|獣人系|今回の美術候補（追加候補）|RACE-03|猫科の頭部、毛柄、尾。多様な猫科輪郭|
|SP-16|ケンク（烏人）|獣人系|今回の美術候補（追加候補）|RACE-04|烏様の頭・嘴・羽毛、手を使う二足歩行|
|SP-17|トートル（亀人）|獣人系|今回の美術候補（追加候補）|RACE-04|甲羅と爬虫類の頭、衣服・荷の取り付けを甲羅に合わせる|
|SP-18|リザードフォーク（蜥蜴人）|獣人系|今回の美術候補（追加候補）|RACE-04|蜥蜴様の頭と鱗、体型をドラゴンボーンと区別|
|SP-19|犬人・狼人|獣人系|今回の美術候補（レウナ独自候補）|RACE-03|犬科の頭・耳・毛・尾。狐人との輪郭差。狼男の変身設定ではない|
|SP-20|熊人|獣人系|今回の美術候補（レウナ独自候補）|RACE-03|丸い耳、大きい胴、厚みのある手足。成人として描く|
|SP-21|ファーボルグ|珍しい|今回の美術候補（追加候補）|RACE-05|長身、特徴的な顔・耳、服装で個性|
|SP-22|ミノタウロス|珍しい|今回の美術候補（追加候補）|RACE-05|牛の頭部、角、大柄な体格。角・通路幅に注意|
|SP-23|バグベア|珍しい|今回の美術候補（追加候補）|RACE-05|長い腕、毛深い大柄な成人。凶暴さを前提にしない|
|SP-24|アーラコクラ|珍しい|今回の美術候補（追加候補）|RACE-04|鳥の頭部と翼、手・腕・翼の接続は設定画で統一。飛行能力は未決|
|SP-25|ジェナシ|珍しい|世界整合待ち（宇宙観・マナと要照合）|RACE-05|元素を思わせる肌・髪等の控えめな表現候補。発光・浮遊を既定にしない|
|SP-26|アアシマール|珍しい|世界整合待ち（神々・創世と要照合）|RACE-05|人型の控えめな特徴候補。光輪・神の実在証明を描かない|
|SP-27|ハーフエルフ|混合系譜|既存配役案（シルヴァ案、2024独立種族扱いは別）|RACE-01|人間とエルフ双方の特徴の個体差。単一の中間顔を固定しない|
|SP-28|ハーフオーク|混合系譜|既存配役案（バルク案、2024独立種族扱いは別）|RACE-01|人間・オーク双方の特徴の個体差。牙や体格の固定なし|
## 設定画タスク
|ID|対象|作画指示|依存・備考|状態|
|---|---|---|---|---|
|RACE-01|基本人型の体格比較：SP-01〜06、27/28は補助比較|同一地面・同一縮尺、成人、前向き全身、無地の背景。人間を尺度に低身長・中型・大柄を比較。混合系譜は別枠、数値身長未決。|基準6人の先行ラフ→必要に応じ混合系譜の補足|planned|
|RACE-02|竜人・角・牙：SP-07/08/10/11/12|頭部と全身、角・鱗・耳・尾の個体差。ゴブリンとコボルドの成人、衣服を共有文化に適合。|01の人尺度|planned|
|RACE-03|哺乳類系獣人：SP-13/14/15/19/20|兎・狐・猫・犬科・熊の頭/耳/尾/手足と衣服。ベル・タッカーの個性を複製しない。FF9的なシルエット差を活かし背景はガッシュで統一。|01、ベル・タッカー採用画|planned|
|RACE-04|鳥人・爬虫類：SP-16/17/18/24|嘴・甲羅・鱗・翼と手足の構造。ケンクとアーラコクラの差、甲羅用の荷紐。翼や尾が服を貫通しない。|01/02の尺度|planned|
|RACE-05|大型・珍しい種族：SP-09/21/22/23（25/26保留）|大柄な成人の比較。角・腕・身長差、扉と人尺度。ジェナシ/アアシマールは出自が確定するまで生成・背景採用しない。|01/02の尺度|planned|
|RACE-06|冬服：横断|同じ都市文化の外套・手袋・頭巾・靴、耳・角・尾・翼・甲羅に合わせた裁断。職業と種族を固定しない。 COST-01〜03に分解。9職業系統27パターンを各職業3例で設計し、種族対応は独立したFIT差分。|01〜05の必要な造形|planned|
|RACE-07|家具・生活道具：横断|座面・足台・食器・高さ違いのカウンター、HOMEの広い入口、尾/甲羅の余裕、荷運び。既存LOC/PRの造形と統合。|01〜06、LOC-01/02/05|planned|
|RACE-08|群衆の作画見本：横断|冬の日中の街路、帰郷客、店じまい、運搬、会話。複数身長・種族・年代が同じ暮らしの一場面に自然に混在。背景で種族図鑑・冒険者全員集合にしない。 COST-04に統合し、職業服と種族の組み合わせを実景で検証。|01〜07の必要な見本|planned|
各設定画は一枚ずつレビュー。中立背景、全身・共通の地面、自然な比率、実用衣服、共通のガッシュ筆致。ラベルが必要なら制作資料に限り後付け、投影画は共通styleに従う。実寸・指の本数・耳尾翼などの造形は承認済み個別資料を優先、未決なら設定画で提案。既存のベル・タッカーを変更しない。
## 群衆の演出
- 人間が画面の約4割は都市群衆の試作目安。残りを人型・獣人・特徴的種族に配分し、場面の人数・行動・距離で調整。人口比率・身分・民族の分布を数値設定しない。少人数カットでは比率を無理に守らない。
- 一枚ごとに全種族を詰め込まない。無名人物ごとに姿勢、年齢、体格、耳/角/毛色、職業、服のうち少なくとも3軸を変える。種族を職業・性格・悪役・国籍と固定対応させない。既存の赤鱗竜人＋紫角人物＋白ひげ学者の組を反復しない。
- 低身長の成人は子供の顔・比率にしない。体格に合う家具・足台・カウンター・通路・衣服を自然に混ぜる。角・耳・尾・翼・甲羅の貫通、手足の破綻を避ける。見える範囲だけ詳細を描く。
- 旅客・職人・住民が目的ある動作をし、視線をカメラに集めない。冬の日中は屋外灯消灯、荷造り・帰郷・仕事納め。色・光・筆致はstyle v0.4系列を継承。種族の顔や衣装を明るい色で目立たせすぎない。
- 既存の採用NPCは個別正本を尊重。無名の背景キャストを特定NPC・PCとして扱わない。種族の描写は宇宙論や出自の確定を意味しない。
## 場面別キャスト例
|素材ID末尾|例（固定配役ではない）|演出・制約|
|---|---|---|
|001|人間の店主、兎人の旅客、ドワーフの家族、猫人の客、ゴブリンの荷造り、遠景のオーク・狐人・ハーフリング|帰郷支度・街の往来。主役は都市。ベル・タッカーに似せない。|
|002|オークの店員、ハーフリングの客、エルフの旅客、人間・ノームの相席、ドラゴンボーンの客|宿の会話空間。ベル・タッカーは別素材、固定NPCを勝手に描かない。|
|019/020|ドワーフの測量士、ゴブリンの書記、エルフの閲覧者、人間の運搬係|閲覧・記録。二枚の同一場所は必要時だけ人物を共有。|
|021/022|ティーフリングの学徒、ノームの閲覧者、オークの研究員、人間の助手|研究・資料。空雪花の答えは描かない。|
|027|猫人の店員、人間の買物客、コボルドの客、ドワーフの運搬係、兎人の家族|年末の買物。希少種は無理に加えない。|
|003/023/024/004|狐人の荷主、ゴライアスの旅客、ドラゴンボーンの船員、ハーフリングの係員、ゴブリンの旅客、人間・他種族|移動・荷捌き。場所ごとに異なる人物、同じ旅客が実際に続く場合のみ連続。|
|005/006/025|人間・エルフ・オーク・獣人等の少人数の旅客、街道維持者|人影を順次減らす。未承認のPC外見を置かない。|
|016|001と同じ市街の生活。別の帰郷客、店の閉まり具合や灯火は時刻に従う|同一顔の群衆をコピーしない。|
|017/018|ラウルは独立NPC、背景は原則無人|家の余韻を群衆で壊さない。|
## 完了条件
A11で8設定画の必要範囲を制作・作者承認、原本を転送Skillで登録し、台帳の状態と参照を更新。001の最終群衆原画前にRACE-01/02/03/06/07/08の採用基準を確認。04/05は登場させる素材より先に確定し、全28枠を無理に出さない。残る世界整合待ちは保留可。新規種族設定・居住地・信仰・人口・法制度は別の世界設定承認が必要。設定画を27枚の投影素材に追加しない。

## 服飾バイブル（v0.1、2026-11-29）
作者了承の服装・職業別設計方針。具体的な衣服・配役・色は監督提案。RACE-01〜05の試作は同系統の外套・毛皮・マフラー・鞄が反復しているため、種族の造形参照と衣服の参照を分離する。服装＝共通部品＋職業機能＋体形差分＋個人差。色は目安で制服ではない。既存NPCの承認衣装は変更しない。

### 共通部品
|ID|対象|設計|
|---|---|---|
|GAR-01|肌着・下衣|無染色の布、袖と裾の重なり。露出させる必要なし|
|GAR-02|上衣・ベスト|長短・身幅・袖の形。屋内着の差|
|GAR-03|ズボン・スカート|仕事・動き・個人の好みに応じる|
|GAR-04|外套・ケープ・ショール|短丈/膝丈/長丈、防寒の厚さ。毛皮は一部に限定|
|GAR-05|靴・脚絆|作業靴、旅靴、屋内靴、足の形に応じた型|
|GAR-06|手袋・袖当て|手仕事の可動域と防寒を両立|
|GAR-07|頭巾・帽子・マフラー|耳・角の可動域を尊重。全員に付けない|
|GAR-08|鞄・荷紐・前掛け|手仕事や体格に合う固定方法、肩や翼を邪魔しない|

### 職業・生活役割キット
各JOBを一枚の設定画で3例、合計9枚・27パターン。成人の全身、種族を混ぜ、同じ種族でも別職業の服装を検証。配色は厳格な制服色でなく画面調和の目安。服装・手元・道具で識別し、新しい組織紋章を創作しない。
#### JOB-01 物流・交通
- 色票：#686D69 / #8E8068 / #A58A62 / #535958
- 場面：E01-ST-001 / E01-ST-003 / E01-ST-023 / E01-ST-024 / E01-ST-027
- JOB-01-01 荷役人：短めの上着、厚い手袋、丈夫なズボン、荷役用革ベルト。道具：荷縄・運搬具。
- JOB-01-02 船員：防風襟または頭巾、肩の動きを確保。道具：船の仕事に合う道具。
- JOB-01-03 運送・配達員：軽い外衣、手が空く鞄や荷紐。道具：荷物・伝票。

#### JOB-02 商業・接客
- 色票：#876A50 / #C4AC88 / #7C604D / #788377
- 場面：E01-ST-001 / E01-ST-002 / E01-ST-024 / E01-ST-027
- JOB-02-01 市場商人：巻き前掛け、袖をまくれる上衣。道具：商品・財布。
- JOB-02-02 商館の商人：整ったベストと外出コート。道具：帳簿・鞄。
- JOB-02-03 酒場・食堂の店員：洗える前掛け、腕を動かしやすい屋内着。道具：布巾・食器。

#### JOB-03 工房・職人
- 色票：#655344 / #92775D / #B7AD97 / #535451
- 場面：E01-ST-001 / E01-ST-016 / E01-ST-017 / E01-ST-018 / E01-ST-024
- JOB-03-01 金属加工職人：短い作業上着、丈夫な革前掛け。道具：金属加工道具。
- JOB-03-02 製本・裁縫職人：袖のまとまる上衣、厚布の前掛け。道具：紙・糸・裁縫道具。
- JOB-03-03 魔石加工職人：粉じんに配慮した実務着・道具差し。道具：石粉・加工道具。

#### JOB-04 学問・記録
- 色票：#65717E / #666E55 / #B7AA90 / #80665A
- 場面：E01-ST-019 / E01-ST-020 / E01-ST-021 / E01-ST-022
- JOB-04-01 地図技師：歩行・計測できる上着、図面ケース。道具：図面・定規。
- JOB-04-02 研究員：実務的研究着、短い肩掛け。道具：標本箱・ノート。
- JOB-04-03 書記・学徒：細身の長衣またはベスト、筆記具。道具：紙束・筆記具。

#### JOB-05 旅・冒険
- 色票：#52636B / #8B5946 / #807C61 / #B5A18A
- 場面：E01-ST-001 / E01-ST-002 / E01-ST-003 / E01-ST-023 / E01-ST-024 / E01-ST-004 / E01-ST-005 / E01-ST-006 / E01-ST-025 / E01-ST-016
- JOB-05-01 帰郷する旅客：冬の外套、旅行鞄・包み。道具：土産・包み。
- JOB-05-02 冒険者：実用的重ね着・背嚢、必要な装備だけ。道具：探索道具。
- JOB-05-03 巡礼者：素朴な旅装、杖と荷、宗教紋章は未決。道具：旅の杖。

#### JOB-06 地下開拓
- 色票：#4B514C / #6D776B / #91805A / #AA9375
- 場面：E01-ST-004 / E01-ST-005 / E01-ST-006 / E01-ST-025 / E01-ST-024
- JOB-06-01 灯守：補強衣、補助灯、保守工具。道具：保守工具。
- JOB-06-02 地下作業員：防塵布、丈夫な靴、屈伸しやすい作業着。道具：作業工具。
- JOB-06-03 測量・探索員：動きやすい外衣、測量具・記録具。道具：測量具。

#### JOB-07 一般市民
- 色票：#A77662 / #8B917C / #C6B9A2 / #798B9B
- 場面：E01-ST-001 / E01-ST-002 / E01-ST-016 / E01-ST-027 / E01-ST-003 / E01-ST-024
- JOB-07-01 日常着：素朴な上衣、ズボンまたはスカート。道具：日用品。
- JOB-07-02 外出着：ショール、短い外套、買物袋。道具：買物袋。
- JOB-07-03 上質なよそ行き：良い仕立てと生地、少量の装飾。道具：小さな鞄。

#### JOB-08 公共・施設職
- 色票：#495D65 / #817C68 / #AA9B7D / #635A50
- 場面：E01-ST-001 / E01-ST-003 / E01-ST-004 / E01-ST-024 / E01-ST-019 / E01-ST-020
- JOB-08-01 衛兵：機能的なベルトと実務上必要な防具、威圧的にしない。道具：巡回用装備（未決）。
- JOB-08-02 交通施設係員：整った上着・動きやすい靴。道具：荷役・案内道具。
- JOB-08-03 受付・案内係：屋内向けの軽い上衣・帳面。道具：帳簿。

### 体形への適合差分
|ID|対象|設計|
|---|---|---|
|FIT-01|小型・大型体格|丈・身幅・袖・留め具を調整。成人の比率を保つ|
|FIT-02|耳・角|開口・前開き・紐留め、角や耳を布で貫通させない|
|FIT-03|尾|背面スリットまたは留め具、尾の根元と動きの余裕|
|FIT-04|翼|背面開口と側面固定、翼と腕が別の場合の肩・袖を保持。飛行能力は決めない|
|FIT-05|甲羅|前・側面固定、甲羅の上に無理な背嚢を付けない|
|FIT-06|手足・毛皮・鱗|指・爪・足形に対応する履物や手袋、必要に応じ開口。指本数は個別正本優先|

### 制作順（A11内、既存RACEと重複しない）
|ID|対象|作画指示|依存|親枠|
|---|---|---|---|---|
|COST-01|冬の基本服|GAR-01〜08の部品見本。着衣済み成人・上衣/下衣/外套の重ね方、丈・厚み・修繕・装飾の差を1枚|RACE-01〜05試作|RACE-06|
|COST-02|職業服キット|JOB-01〜09、各1設定画3パターン、順次制作。各画で種族を混ぜ、同職業別種族・同種族別職業の比較を通す|COST-01|RACE-06|
|COST-03|種族対応差分|FIT-01〜06を正面・側背面の必要箇所で比較。職業衣服の形状を体格に合わせる|COST-01/02、RACE-01〜05|RACE-06|
|COST-04|群衆サンプル|5〜8人の自然な冬の街路。仕事・買物・帰郷の行為、同じ顔・服の反復なし。RACE-07家具との整合|COST-01〜03、RACE-07|RACE-08|
RACE-07家具・生活道具はCOST-04前に確認。設定画は投影素材ではなく、数を27枠に加算しない。最初にCOST-01を生成、次にJOB-01〜09を順次生成。形状と個体差を評価してからCOST-03、RACE-07、COST-04へ。設定画採用と原本転送は別途承認。職業・衣服・組織の世界設定は未確定。

### 2026-11-29 COST-01 r01 暫定採用
作者「うん、いいね。一旦これで行こうか」。冬服の共通部品・材質・丈・重ね着・装飾量の基準として採用。職業別の服飾と体形差分は次工程で検証。原本 `COST-01-r01.png`（1672×941、2,858,889 bytes、SHA-256 `0a6ad2535e6c443d3d64afb7aef87263ee5023d66d1401125d4d4843ebf05ec0`）はローカル実体で照合済み。GitHubへの認証済み原本転送経路が現環境で利用できないため転送保留。JSONのcreative_reviewに採用判断を記録し、正式な原本参照・転送状態はリモート検証後に更新する。次はCOST-02/JOB-01（物流・交通）から。PRは未マージ。

### 2026-11-29 JOB-01 r01 暫定採用
作者「いいんじゃないかな。」。物流・交通の荷役人、船員、配達員の職業服を参照基準とする。種族と職業は固定しない。短丈と防風・補強・運搬用具を引き継ぎ、次のJOB-02では屋内着・前掛け・商人の仕立てで差を出す。原本 `JOB-01-r01.png`（1672×941、2,872,833 bytes、SHA-256 `8a0331246fa2fa95ac04e71a64f5efc62c21352a54cb97c471fca646d048bebd`）のローカル実体を確認。原本のGitHub転送は認証経路の制約により保留、creative_reviewのみに採用判断を記録。PRは未マージ。

## 2026-11-29 聖職服追加・組織別服飾監査（作者提案）
JOB-09（信仰・聖職）を制作候補として追加し、COST-02は9系統27例へ。投影27枠は変更なし。星路教会の教義・聖職階級・紋章・実際の儀礼は未決で、下記は服飾用途の案。既存の一般巡礼者はJOB-05。
- JOB-09-01 教会の聖職者（美術候補）：落ち着いた長衣と肩掛け、屋内向けの軽い重ね着。書物・日常の持ち物。
- JOB-09-02 巡礼を支える聖職者（美術候補）：歩行用の短めの長衣、防寒着、丈夫な靴。旅の杖・荷物。
- JOB-09-03 儀礼用聖職服（美術候補）：整った長衣と重ね布、控えめな装飾。儀礼の具体的道具は未決。

[主要六組織の正本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)と照合。組織ごとに新しい制服セットを量産せず、既存JOBの形・素材・道具に必要な差分を重ねる。色は目安、固定制服や組織章ではない。
|組織|JOB参照|暫定色票|美術上の差|
|---|---|---|---|
|王立地図院|JOB-04 / JOB-06 / JOB-08|#596B78 / #8B806A / #C3B59C|歴史・堅実・使い込まれた記録と施工道具|
|伽藍の塔|JOB-04 / JOB-03 / JOB-08|#6E7162 / #77788B / #D0C2AA|研究分野別の衣服・標本・筆記具|
|星路教会|JOB-05 / JOB-09|#394B65 / #D8D0BC / #A0A7AF|静謐・巡礼・素朴な衣服。教義や儀礼は未決|
|摩天楼|JOB-03 / JOB-04 / JOB-02|#41494B / #A78B63 / #BCB7A8|技術・精度・機能性。魔石を通常の宝石と同一視しない|
|竜骨亭|JOB-01 / JOB-03 / JOB-08|#536970 / #8A6247 / #AFA58D|船大工・操縦士・船員の道具差。地上飛行なし|
|モグラ商館|JOB-02 / JOB-05 / JOB-08|#86634B / #9B8B68 / #74816A|交易・契約・探索者支援。宿の従業員と商館の役割を混同しない|
|白頭鷲商館|JOB-01 / JOB-02|未指定|外部交易・河川舟運。主要六組織とは別の追加商館|
|クェンサ|JOB-02 / JOB-05 / JOB-07|未指定|通常の市民服を使用。悪役制服や固定の種族を創作しない|
施設原画前に組織別の職能と可視道具を照合し、不足した差分だけ作る。JOB-08→JOB-09→COST-03→RACE-07→COST-04。JOB-09の作画と組織色票は未承認。世界正本・宗教制度・制服・運営主体は変更しない。

### 2026-11-29 JOB-09 / COST-03 r01 暫定採用
- JOB-09：作者「OK素晴らしい」。聖職服の暫定美術基準。教義・階級・紋章を確定しない。 原本 JOB-09-r01.png（1671×941、3118515 bytes、SHA-256 7bd90816861863ceab26c1f91041061d7e71bbef75419145565b58cb299c2972）をローカル照合。GitHub原本転送は未完了。
- COST-03：作者「OK」。FIT-01〜06の衣服構造を暫定参照。個別種族の身体正本優先。 原本 COST-03-r01.png（1672×941、3246082 bytes、SHA-256 e4a3fa117115f3f71a8455fc4fce745fcbaaf66d2bc515d7c4f58dbc6c5f6b55）をローカル照合。GitHub原本転送は未完了。
この時点の次工程はRACE-07（家具・生活道具）。作業参照の登録状態は次節を参照。

## 2026-11-29 美術開発の区切り・作者了承
A11の18点（種族5、基本服1、職業服9、仕立て1、家具1、群衆1）は作業参照として暫定採用。COST-04の実景は作者「いいね。すごい良い」。個別の世界設定・投影素材の採用とは別。種族と職業は独立。施設では既存JOBと組織別対応表を用い、不足する意匠だけ追加。世界整合待ちSP-25/26は引き続き保留。正式な制服・紋章・種族身体規格・人口比は定めない。
- COST-04：買物、荷造り、帰郷、会話、遠近の群衆を同一画面に統合。服の差と生活行為が読める。人物が主題の見本なので、001では都市を主役とし人物の密度を下げる。背景の吊り籠はHOMEの正式形状ではない。
- JOB-08右上の十字形アクセサリーは未承認の宗教意匠で参照対象外。RACE-07の昼の外灯・白い植物や背景形状は設定として引き継がない。各画の人物や道具は参照であり、同一人物を原画へコピーしない。毛皮・刺繍・似た顔の反復を実景で抑える。
- [reference-manifest.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/reference-manifest.json)に23点の軽量WebP（旧都市試作5点を含む）を記録。元寸法維持、品質85、PNG原本不変。合計69,105,374→7,691,436 bytes。軽量画像を [references/](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/) に収録。GitHubから再取得した実体の容量とSHA-256を照合し、台帳に転送状態を記録。
- A11の追加設定画制作はここで止め、A01の001の構図比較・原画制作へ進む。A11の軽量作業参照18点は登録・再取得照合済み。A08の5枚比較とv1美術ロック、投影原画27枠の採用、実機検証はこれから。


---

## 出典：dm/episode-01/stills/underground-transport-bible.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/underground-transport-bible.md)

# 地下交通・魔導工学美術設定 v0.3
2026-11-29 作者確認／DM制作資料。世界正本は[ターミナル立体地理 v0.5](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)と[マナ・魔石・迷宮と社会](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)。画像の造形承認と世界物理の採用を区別。

## 1. 景観
巨大な自然の中に築かれた文明。地下へ降りるほど世界が広くなる。HOME下降中の視界制限から023で広大な空洞と多数の魔導船の往来という二重の驚き。近景の人・手すり、中景の大小の船・枝状床版、遠景の岩壁・横穴・小さな船影。船や建物で全面を埋めない。働く多種族には日常、冒険者には非日常。数十隻は構図案で統計ではない。
地表0m、広場-150m、PORT-200m、GATE層-265m、別の下行機でNODE:GATE-345m。局所幅約500m・南北約900m。R3/R7は下側。ROUTE ZEROは記念碑。食堂・酒場・補給売店・荷捌き。観光市場にしない。PORTは浮いた係留船・岩壁側倉庫・修理工房・渡し板・縄・港側荷役設備・中央航行空域。地上へ船を通さない。PCのPORT立寄りは不要。

## 2. HOME
採用：低純度魔石をシャベルで投入する専任機関士、物理機構と魔導動力の併用、年末の通常営業終了。木・鉄・石、釣合錘・吊索・案内軌条・滑車・固定巻上機・歯車・制動、開放的な昇降床。魔石屑の木箱、シャベル、手袋、計器、操作レバー、油差し、控えめな反応光。蒸気機関車的労働感だが燃焼・煤・大量の煙は描かない。使用済み魔石は物体として残る。機関士（焚き手は俗称候補）・運転士・乗降係。年末最終便・片付け・停止の情景。機関詳細・当直・例外運行・運営主体・人数・燃料収支・積載・実寸は未決。GATE下行設備は別。

## 3. 浮羽とTREE
直線翼縦軸型、三枚の縦長翼・中心軸・上下連結腕・軸受け・土台（採用参照の造形）。床版上方の浮遊魔法効率化、空力揚力・風力発電ではない。岩壁近くは物理支持、空洞へ長く枝状に張り出す床版、先端寄りの浮羽、下方の大きな空隙。先端まで巨大な斜材・支柱で支持する絵に戻さない。歩行空間と回転範囲を分離。正確な寸法・速度・保守・供給は未決。

## 4. 魔導船
共通：地下高マナ環境のみ、高運航費、高価値貨物・高額旅客。木造船・金属骨格・魔導具。不要な雨除け屋根・甲板上の大型クレーンを標準装備にしない。船内客室・必要な機器覆いは可。装飾より構造美、用途・年代・塗装・使用痕の差。FF6/9/14は造形参考で設定移植ではない。
| 系統 | 採用造形 | 派生・用途 |
|---|---|---|
| A 浮揚体型 | 流線形浮揚体、吊り下げ木造船体、開放甲板、船尾推進翼 | 大型貨物・国際旅客・高速連絡・旧式運搬の4造形 |
| B 二本マスト回転翼型 | B-01 r05およびB-02長胴貨物型。B-01基準：前後二本の機関柱（後方やや高い）、水平環状三枚翼、回転範囲非干渉、船底骨格に接続、細身船体、小型船尾推進器、木地・深緑・黒鉄・真鍮 | B-01旅客貨物兼用、B-02長胴貨物（造形採用）。旧B r01〜r04は不採用 |
| C 翼帆型 | C-01燕型、C-02マンタ型、C-03飛魚型。布張りの左右翼・関節・分岐尾翼、細身船体、開放甲板 | 燕型の連絡・探索、マンタ型の中型旅客、飛魚型の高速連絡（用途は候補）。C-04白鳥型は不採用 |
船の魔導作用・浮揚体内部・実寸・積載・速度・航路適合性は未決。多面図は工学検証済みではない。A貨物参照画のクレーンは標準装備の根拠にしない。

## 5. 参照画
画像7点は作者の造形承認済み、1点は地形のみ参考。投影原画ではない。WebP品質85・原寸。旧B案や上屋付き旧A等は対象外。GitHubに登録した8点を再取得し、SHA-256とGit blob SHAを照合済み。[転送台帳](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/reference-manifest.json)。
| ID | 内容 | 状態 |
|---|---|---|
| [UG-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-01-r01.webp) | 旧全景 | 地形のみ参考、設備・船は更新 |
| [UG-P01-r02](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P01-r02.webp) | HOME昇降機構 | 採用 |
| [UG-P01b-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P01b-r01.webp) | 機関室・焚き手 | 採用 |
| [UG-P02-r02](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P02-r02.webp) | 浮羽・張出TREE | 採用 |
| [UG-P04-A-base-r02](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P04-A-base-r02.webp) | 屋根なし浮揚体型 | 採用 |
| [UG-P04-A-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P04-A-r01.webp) | A4船型比較 | 採用 |
| [UG-P04-B01-r05](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P04-B01-r05.webp) | 二本マスト回転翼 | 採用 |
| [UG-P04-C01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P04-C01-r01.webp) | 翼帆型燕型 | 採用 |

## 6. 次工程
A03の全景・広場・GATEの制作状況は第8〜10節を参照。次はA04のR3で街道設備と光苔・光草を試し、R65前半／後半へ引き継ぐ。E01-ST-003／004の原画とA08の基準画比較、投影機での実機確認は後続。27投影枠を維持する。施設と船の工学検証は未実施。

## 7. 派生船の採否（2026-11-29）
| ID | 作者判断 | 造形・留意点 |
|---|---|---|
| [UG-P04-C02-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P04-C02-r01.webp) | 採用 | 幅広い曲線翼帆、木造船体、開放甲板、生成り・藍・真鍮。 |
| [UG-P04-C03-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P04-C03-r01.webp) | 採用 | 初回の単独飛魚型設定画。細身の船首・大小の翼帆、軽快な連絡艇。後続の再描画・比較図は置換しない。 |
| C-04 白鳥型 | 不採用 | 単独再設計を含め却下。PORT・全景には描かない。 |
| [UG-P04-B02-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-P04-B02-r01.webp) | 採用 | 低く長い貨物船体、前後二本の回転翼マスト、実用的な金属補強・荷役甲板。図中の荷役クレーンは当該船の意匠であり標準装備化しない。翼枚数と回転範囲は図面間の整合を後日確認する。 |

上記は作者による造形の採否。設定画内の数値・積載量・定員・寸法・用途の細部、機構の工学的成立は未確定。採用3点の軽量WebPを[参照画転送台帳](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/reference-manifest.json)に登録し、GitHubから再取得して照合済み。A03-GATE-01は制作タスク表で管理。

## 8. PORT全景（UG-PORT-04）

2026-11-29 作者採用。[UG-PORT-04-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-PORT-04-r01.webp) をPORT単独の全景参照とする。岩壁側の連絡通路からPORTを見下ろす構図で、三枚の直線翼を持つ浮羽、二手に張り出すTREEとその下の空隙、採用9船型の係留・航行、岩壁側の荷役・修理工房を描く。ターミナル全体とE01-ST-023の候補は第9節。投影の実機確認は未実施。

**設備と運用。** 船は浮遊したまま係留索・係船柱・巻上機・緩衝材で桟橋に留める。木と鉄の可動渡し板を使い、翼帆型には空域に張り出す桟橋と翼の余裕を持たせる。岩壁固定クレーンと桟橋の小型旋回クレーンから、仮置き床・台車・計量・帳場を経て、岩壁の倉庫や貨物昇降機へつなぐ。修理工房は大小を混ぜ、浮いたまま上下左右に手が届く立体足場と、浮遊を止めた船体を受ける台を置く。食堂・酒場・補給店は岩壁寄り。中央は航行空域として空け、高度差をつけた船が横穴へ向かう。船の実寸、航行間隔、工学規格は未決。

**画面の採否。** 三枚翼の浮羽はデッキ上で背景の空気に抜き、桟橋の先端下に支柱を通さない。手前に帰郷客、荷役や帳場の異なる体格・種族、中・遠景にA/B/C船型を配した。ガッシュの大きな明暗と必要箇所の灯りを基準とし、旧PORT全景の構図は引き継いでいない。

[画像：UG-PORT-04 PORT全景](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-PORT-04-r01.webp)

## 9. ターミナルの全景と投影候補

| 作画 | 視点・役割 | 確認状況 |
|---|---|---|
| [UG-TERMINAL-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/UG-TERMINAL-01-r01.webp) ターミナル全景 | GATE層の足場から見上げる、立体地理確認用。上段に両岸HOMEが着く広場、中段にPORT、足元に別の下行昇降機を配置。板状の人工床版と自然岩盤を木組みと色面で区別し、各層の間の空隙を見せる。 | 過去の絵を画像参照に使わず、文章設定から描き起こした候補。見上げなので広場面は細く、NODE:GATEは画面外。 |
| [E01-ST-023-draft](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/E01-ST-023-draft.webp) ファーストライト大空洞 | 下降中のHOMEから、手前の狭い岩壁が途切れて容積が開く瞬間。左から木組みのTREEを張り出させ、空洞の奥行きと異なる船型の往来を先に見せる。 | 作者の了承を得た候補。023の基準原画候補として保持し、投影採用と実機確認は別工程。 |
| [E01-ST-024-draft](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/E01-ST-024-draft.webp) ROUTE ZERO中央広場 | HOMEを降りた人の目線。左に荷捌きと食堂、中央に記念碑、右に落ち合う帰郷客を置き、多種族の日常と歩行導線を読ませる。PORTは右下遠景のみ。 | 作者の好評を得た候補。物理的な刻字「ROUTE ZERO」を確認。遠景の浮羽は三枚目が軸と重なるため、翼数の造形資料には第5節の浮羽設定画を使う。 |

三画とも新規構図。全景は地理の理解、023は下降中の視界の開放、024は降車後の人間尺度を担う。卓上の表示順は003→023→024→004。広場-150m、PORT-200m、GATE層-265m、NODE:GATE-345mを維持する。画面の見かけの距離や建物位置から精密座標は確定しない。

## 10. 地下側NODE:GATEの照明・分岐

2026-11-29 作者採用。[A03-GATE-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp) はGATE層から別の昇降機で80m下った徒歩街道入口の美術参照。地上HOMEと上側GATE層の待機場は画面外。左端で降車し、自然岩を挟んだ二本の道のどちらも同程度に読める構図。画面左をR3、右をR7とした。

- **照明。** 上方の白い明部を弱い反射光に落とし、青白いランタンが足元と近くの岩だけを照らす。ランタンの光の間に暗がりを残し、道端と敷石の隙間に淡い青緑の光苔を不規則に増やした。強い天井光の初稿と琥珀色ランタンの比較版を経て、この青白い版を作者採用。光苔の生態や光量の物理仕様、他区間の灯色は未決。
- **軌道。** R7の鉱山軌道（FACILITY:10）だけを右奥の岩壁寄りに、歩行面から離して描く。R3の旧軌道（FACILITY:11）はN103より先の残存区間。車両、動力、運行状態、乗車条件は未決。出典は[地下地理台帳](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/atlas.json)と[携行図・改訂03](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/maps/area-1/area-1-institute-ja-r03.svg)。
- **接続。** R3に進むときは、GATEから石の路面、路肩の光苔、局所灯の使い方をつなげる。投影用E01-ST-004の原画制作と実機確認は後続。

[画像：地下側NODE:GATE 青白いランタンと光苔](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp)


---

## 出典：dm/episode-01/stills/scene-briefs.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/scene-briefs.md)

# シーン別作画指示（台帳の初期表示）
> DM専用。正本は asset-register.json。作画前に style.md と参照実体を確認する。以下は発注の核で、カメラ/施設の細部はサムネイル・形状見本で承認する。P0もプレイヤーの行動に反して表示しない。
## E01-ST-001 — 年の瀬のルオスエン
- P0／new／draft-unregistered／投影順 10／E01-08A-A01
- 美術設定：LOC-01／PR-01、PR-02、PR-03、PR-04、PR-09（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：開始前〜導入
- 作画指示：生活の終わりと旅の始まり。既存の都市昼夜対と同じ建物・橋の配置を優先。目線高の街路、手前に荷造りと店じまい、中景に橋、遠景に断裂両岸の家。冬の日中。屋外の街灯は消灯し、必要な室内・日陰の作業灯のみ。厚手の外套、帰郷客、荷造り・店じまい、冬の淡い日差し。積雪・祭礼は未承認。試作WebPはreferencesに収録。投影採用は未決。 001/016の基準構図は西岸の旧市街側から東岸へ斜めに望む案を優先。石造アーチ橋は両岸に接続し、遠景には東岸の摩天楼を識別可能なシルエットで置く案。塔の正確な高さ・様式・位置は未決。滝と河港は同じ地理に属するが実際の視野に入る場合のみ。広域図を一枚の風景に詰め込まない。 海を市街の直下に描かない。川の全量を断裂へ落とさない。地上の日常的な魔導船飛行、地上河港と地下PORTの同高度化、伽藍の塔を地上の高塔とする描写を禁止。地図の正確な縮尺・橋数・街区境界・塔の詳細・地下水系を確定しない。 地表の裂け目幅約150m、東西各一基のHOME（地上乗降場）を基本配置。滝は主要街区北側寄り、昇降路・船の航行空間から離す。正確な座標・外形・機構は未決。 VIEW-01。西HOMEを中景候補、対岸HOMEは視野内のみ。地下全貌は温存。
- 参照：[DESIGN.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/DESIGN.md)、[assets/reuna-turn-10.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/reuna-turn-10.webp)、[assets/ruosuen-first-adventure-b.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-first-adventure-b.webp)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-002 — モグラの寝床 内観
- P0／new／planned／投影順 20／E01-08A-A01
- 美術設定：LOC-02／PR-02、PR-05、PR-06（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：PCが店内で開始／ベルとの会話
- 作画指示：木梁・石壁・暖炉・食卓、帰省支度。既存画の空間と生活感を参照し、今回の美術ラインで新規制作。掲示板は文字なし、ベル・タッカーは別素材。会話を邪魔しない焦点と明度。
- 参照：[assets/ruosuen-walk-mole-inn-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-mole-inn-20261117.webp)、[dm/episode-01/e01-04-town-preparation-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-04-town-preparation-v01.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-019 — 王立地図院 内部全景
- P1／new／planned／投影順 30／E01-08A-A02
- 美術設定：LOC-03／PR-02、PR-07（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：訪問した場合、入室時
- 作画指示：受付から見える広い作業室、石造アーチ、収納棚、測量道具。公共性・地道な仕事を見せ、豪華宮殿や新紋章にしない。020と同じ建物キット。
- 参照：[world/05_ルオスエンの主要組織.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)、[assets/ruosuen-walk-maps-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-maps-20261117.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-020 — 地図院 閲覧・作業空間
- P1／new／planned／投影順 31／E01-08A-A02
- 美術設定：LOC-03／PR-02、PR-07（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：資料を実際に閲覧する時
- 作画指示：既存画の机・地図・職員・測量器具を形状と生活感の参照として新規制作。紙地図の正本を置き換えず、読める偽地図や文字を手掛かりにしない。019と同じ建築・器具。
- 参照：[assets/ruosuen-walk-maps-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-maps-20261117.webp)、[dm/episode-01/e01-04-town-preparation-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-04-town-preparation-v01.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-021 — 伽藍の塔 導入景
- P1／new／planned／投影順 40／E01-08A-A02
- 美術設定：LOC-04／PR-02、PR-08（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：塔に立ち寄った場合
- 作画指示：既存画の巨大な下方へ延びる研究施設、橋・棚・骨格標本などを空間参照とし、新規制作。眺望位置と現行設定を照合。022と建築キットを共有。 地上の摩天楼（東岸・上へ）と伽藍の塔（地下・下へ）を混同しない。
- 参照：[assets/ruosuen-walk-tower-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-tower-20261117.webp)、[world/05_ルオスエンの主要組織.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-022 — 伽藍の塔 研究・閲覧室
- P1／new／planned／投影順 41／E01-08A-A02
- 美術設定：LOC-04／PR-02、PR-08（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：閲覧契約・調査時
- 作画指示：書棚・標本棚・研究机、暖灯と地下の冷光。職業的な研究の場。空雪花の閉蕾・月光の答え・鯨を先に見せない。標本は具体的な情報開示に従う。
- 参照：[dm/episode-01/e01-04-town-preparation-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-04-town-preparation-v01.md)、[assets/ruosuen-walk-tower-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-tower-20261117.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-027 — 年末市場
- P2／new／planned／投影順 50／E01-08A-A02
- 美術設定：LOC-01／PR-01、PR-02、PR-03、PR-04、PR-09（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：買物希望時のみ
- 作画指示：既存市場画の店・荷車・生活物資を参照し年末の荷造り・店じまいの新規画を制作。月視薬完成品の存在を示さない。未承認の祭礼・降雪を描かない。 西岸旧市街・河港と東岸工房街の位置関係を参照し、地上に海や飛行魔導船を描かない。市場の厳密な場所は未決。 冬の日中。屋外の街灯は消灯し、必要な室内・日陰の作業灯のみ。厚手の外套、帰郷客、荷造り・店じまい、冬の淡い日差し。積雪・祭礼は未承認。
- 参照：[assets/ruosuen-street-market-gouache.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-street-market-gouache.webp)、[dm/episode-01/e01-04-town-preparation-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-04-town-preparation-v01.md)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-003 — HOME 地下への降下
- P0／new／planned／投影順 60／E01-08A-A03
- 美術設定：LOC-05／PR-02、PR-09、PR-10、PR-11（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：実際に昇降機に乗った時
- 作画指示：VIEW-02前半：HOME下降中。手前に手すり・人・荷、近い不規則な岩壁と視界の限られた昇降路を歩行者の目線で描く。明かりや足場の一端は視野に入ってよい。巨大空洞と船の往来の初開示は023に留保する。駆動詳細は未決。
- 参照：[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[world/underground/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/README.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-023 — ファーストライト大空洞
- P0／new／candidate／投影順 65／E01-08A-A03
- 美術設定：LOC-05／PR-02、PR-09、PR-10、PR-11（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：HOME下降終盤〜広場到着で大空洞を視認した時
- 作画指示：VIEW-02/03間：下降終盤または広場到着直前の全景。局所空洞最大幅約500m・南北約900m、TREEと部分結合の広場、下層PORT桟橋・係留船・開放空域を視野内で描く。上方の浮羽、自然光と人工灯。AREA1全体を局所空洞と同一視しない。地上船・湖の光柱なし。
- 参照：[assets/ruosuen-walk-labyrinth-panorama-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-labyrinth-panorama-20261117.webp)、[world/underground/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/README.md)、[DESIGN.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/DESIGN.md)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)、[E01-ST-023-draft](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/E01-ST-023-draft.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-024 — ターミナル 活動圏
- P1／new／candidate／投影順 70／E01-08A-A03
- 美術設定：LOC-05／PR-02、PR-09、PR-10、PR-11（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：広場層に降車して中央広場を視認した時
- 作画指示：VIEW-03：広場層-150mの歩行者目線。中央最大結合部とROUTE ZERO記念碑。待ち合わせ、乗換、積荷整理、帰郷客・船員。岩壁側の補給店・食堂・酒場、開放側の通路。現代駅・観光市場・一般住宅にしない。刻字が見える場合だけ正確にROUTE ZERO（物理的刻字のみ）。PORTは遠景のみ、立寄り不要。
- 参照：[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[assets/ruosuen-walk-labyrinth-panorama-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-labyrinth-panorama-20261117.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)、[E01-ST-024-draft](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/E01-ST-024-draft.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-004 — GATE 探索の出入口
- P0／new／planned／投影順 80／E01-08A-A03
- 美術設定：LOC-05／PR-02、PR-09、PR-10、PR-11（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：GATE層から別の下行昇降機でNODE:GATEに到着した時
- 作画指示：VIEW-05：GATE層-265mの待機場から別の下行昇降機で80m下のNODE:GATE -345mへ。画の主視点は下側NODE:GATE、R3/R7共通端点と徒歩の閾。上側待機場は見える範囲のみ。巨大封印扉、新通行資格、番号文字なし。 青白いランタンの局所光と淡い青緑の光苔を併用し、上方からの光は弱い反射光に抑える。R3/R7の歩行面はどちらも明瞭にし、R7側の鉱山軌道（FACILITY:10）は奥の岩壁寄りで歩行面と分離する。
- 参照：[world/underground/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/README.md)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[dm/episode-01/e01-04-town-preparation-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-04-town-preparation-v01.md)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)、[A03-GATE-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-005 — アルデン大街道 R3
- P0／new／planned／投影順 100／E01-08A-A04
- 美術設定：LOC-06／PR-02、PR-10、PR-12（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：R3を歩き始めた時
- 作画指示：広い歩行路、灯守が整えた路肩の光苔・光草、分岐や橋の補助灯、遠くの往来。地面から見た自然と施工の対比。NODE:GATEからN103までのR3・S2逆方向に軌道は描かない。 GATE寄りの採用見本では、締め固めた路面に部分的な敷石補修、石の際に茶褐色の低い苔と短い枯れ草を置く。湿った継ぎ目の少量の光苔はほのかに光り、青白い補助灯は必要箇所の足元だけを照らす。灯色は街道全域に一律適用しない。
- 参照：[dm/episode-01/road-encounters.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/road-encounters.md)、[world/05_ルオスエンの主要組織.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/05_%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E3%81%AE%E4%B8%BB%E8%A6%81%E7%B5%84%E7%B9%94.md)、[world/underground/atlas.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/atlas.json)、[A04-R3-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A04-R3-r01.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-006 — R65 前半 人通りの減少
- P0／new／planned／投影順 110／E01-08A-A04
- 美術設定：LOC-06／PR-02、PR-10、PR-12（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：R65 S11に進んだ時
- 作画指示：整備された路面を維持しつつ人影・灯具を減らす。自然岩壁が近づく。R3と同じ道路素材・灯火の形。無人未踏路にしない。
- 参照：[dm/episode-01/road-encounters.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/road-encounters.md)、[world/underground/atlas.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/atlas.json)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-025 — R65 後半 文明の外縁
- P0／new／planned／投影順 120／E01-08A-A04
- 美術設定：LOC-06／PR-02、PR-10、PR-12（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：R65 S12を進んだ時
- 作画指示：整備は続くが下りと岩壁が強まり人影は少ない。遠景の人工灯は点在。S34への分岐を絵だけで正解に誘導しない。地形の詳細は台帳以上に固定しない。
- 参照：[dm/episode-01/road-encounters.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/road-encounters.md)、[world/underground/atlas.json](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/atlas.json)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-007 — 未整備横道の先の洞窟入口
- P0／new／planned／投影順 130／E01-08A-A05
- 美術設定：LOC-07／PR-13（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：S34候補の先で実際に開口を確認
- 作画指示：整備の終わった岩の道と自然開口、天井2〜3mのAを想定。歩いて入れる幅・緩い下り。接続は候補のため周囲の固有地形を断定しない。
- 参照：[dm/episode-01/cave-dungeon-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/cave-dungeon-v01.md)、[dm/episode-01/road-encounters.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/road-encounters.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-008 — 洞窟内の狭い接近通路
- P0／new／planned／投影順 140／E01-08A-A05
- 美術設定：LOC-07／PR-13（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：Bで痕跡を認識できる時
- 作画指示：低い目線の狭い通路、天井3〜4m、毛や骨は認識条件に従い控えめに。狼本体は描かない。携行光は実際のPCの光源条件に従い、暗部を完全黒にしない。
- 参照：[dm/episode-01/cave-dungeon-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/cave-dungeon-v01.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-009 — はぐれ狼の棲む広間
- P1／new／planned／投影順 150／E01-08A-A05
- 美術設定：LOC-07／PR-13（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：C広間を視認／戦闘に入った時
- 作画指示：約80×70ft・天井6〜9m、岩柱・瓦礫・出口の位置関係はE01-01を参照。固定狼・魔石・PCを描かない環境背景。戦闘位置を静止画で裁定しない。
- 参照：[dm/episode-01/cave-dungeon-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/cave-dungeon-v01.md)、[dm/episode-01/cave-battle-player-v02.svg](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/cave-battle-player-v02.svg)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-010 — 地底湖 到着時全景
- P0／new／blocked／投影順 160／E01-08A-A06
- 美術設定：LOC-08／PR-13、PR-14（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：湖岸に出て視認できた時
- 作画指示：閉塞から解放。入口から見える岸と水面、暗い奥行き、閉花株を自然に配置。最終映画と同じ地形を参照。白花の大群落や鯨は見せない。 FL-01 v0.9の最新採用図と状態定義を参照。旧v0.8造形は使用しない。
- 参照：[dm/episode-01/lake-exploration-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[dm/episode-01/ending/current/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/current/README.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-011 — A 最初の一輪
- P0／new／blocked／投影順 170／E01-08A-A06
- 美術設定：LOC-08／PR-13、PR-14（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：Aを探索し開花株を発見
- 作画指示：若齢の乳白色の二重星形（外萼5＋内花弁5）・金色粒状中心、幅広い深緑の鋸歯葉と岩。接写だが葉と周囲を覚えられる構図。花は自発光しない。早着・遅着は実際の状態優先。 FL-01 v0.9の最新採用図と状態定義を参照。旧v0.8造形は使用しない。
- 参照：[dm/episode-01/lake-exploration-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-012 — B 閉じた蕾
- P0／new／blocked／投影順 180／E01-08A-A06
- 美術設定：LOC-08／PR-13、PR-14（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：Bを観察し閉蕾が見える時
- 作画指示：平たい岩を目印、灰褐色のうつむく蕾とAに似た葉。岩の形・株数・固定カメラ・地形を013に固定。白い蕾や矢印なし。 FL-01 v0.9の最新採用図と状態定義を参照。旧v0.8造形は使用しない。
- 参照：[dm/episode-01/lake-exploration-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-013 — B 同構図の開花後
- P0／delta／blocked／投影順 190／E01-08A-A06
- 美術設定：LOC-08／PR-13、PR-14（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：開花時刻後にBを再視認した時
- 作画指示：012の母版から該当若齢花の茎・萼・花弁と物理的な照明変化だけ編集。岩・背景・株の根元・画角を維持。未観察なら『さっきと違う』と強制しない。 FL-01 v0.9の最新採用図と状態定義を参照。旧v0.8造形は使用しない。
- 参照：[dm/episode-01/lake-exploration-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-014 — C 月光が届く直前
- P0／new／blocked／投影順 200／E01-08A-A06
- 美術設定：LOC-08／PR-13、PR-14（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：Cで実際に照射前を観察
- 作画指示：影の移動、月光の縁と閉蕾。原因を説明する記号なし。026との固定母版。S1成熟群落の開花を描かない。 FL-01 v0.9の最新採用図と状態定義を参照。旧v0.8造形は使用しない。
- 参照：[dm/episode-01/lake-exploration-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-026 — C 月光で開いた若齢花
- P0／delta／blocked／投影順 210／E01-08A-A06
- 美術設定：LOC-08／PR-13、PR-14（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：C照射後、開花を視認した時
- 作画指示：014の同構図で自然開花を示す。変えるのは実際に照射された株と光・影のみ。粒子・発光・広範囲一斉開花なし。採集量を絵で固定しない。 FL-01 v0.9の最新採用図と状態定義を参照。旧v0.8造形は使用しない。
- 参照：[dm/episode-01/lake-exploration-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/lake-exploration-v01.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-015 — 鯨が去った後の湖
- P0／new／blocked／投影順 220／E01-08A-A06
- 美術設定：LOC-08／PR-13、PR-14（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：今日の鯨の退場を実際に経験し、余韻を描写する時
- 作画指示：最終映像の静かな終端フレームを空間・光・状態の参照とし、今回の静止画の筆致で新規制作。花の残存は実際の結果に従い、今日の現象不成立の場合は010等を使用。過去上映C/Dを現在の現象と混同しない。 FL-01 v0.9の最新採用図と状態定義を参照。旧v0.8造形は使用しない。
- 参照：[dm/episode-01/return-journey-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/return-journey-v01.md)、[dm/episode-01/e01-06-whale-rulings-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/e01-06-whale-rulings-v01.md)、[dm/episode-01/ending/current/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/current/README.md)、[dm/episode-01/ending/flower.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/flower.md)、[dm/episode-01/ending/production/flower/v09/README.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/ending/production/flower/v09/README.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-016 — 地上への帰還
- P1／new／planned／投影順 230／E01-08A-A01
- 美術設定：LOC-01／PR-01、PR-02、PR-03、PR-04、PR-09（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：地上に戻った時
- 作画指示：既存の同一視点の昼夜対を都市形状の参考にして新規制作。001と建築配置を揃える。帰還時刻が未確定なら時間帯を断定せず、必要に応じ同母版の光差分を別途作者承認。時刻が合わない場合は002へ直行して省略。 001/016の基準構図は西岸の旧市街側から東岸へ斜めに望む案を優先。石造アーチ橋は両岸に接続し、遠景には東岸の摩天楼を識別可能なシルエットで置く案。塔の正確な高さ・様式・位置は未決。滝と河港は同じ地理に属するが実際の視野に入る場合のみ。広域図を一枚の風景に詰め込まない。 海を市街の直下に描かない。川の全量を断裂へ落とさない。地上の日常的な魔導船飛行、地上河港と地下PORTの同高度化、伽藍の塔を地上の高塔とする描写を禁止。地図の正確な縮尺・橋数・街区境界・塔の詳細・地下水系を確定しない。 地表の裂け目幅約150m、東西各一基のHOME（地上乗降場）を基本配置。滝は主要街区北側寄り、昇降路・船の航行空間から離す。正確な座標・外形・機構は未決。 冬の帰還。実際の時間で点灯を調整、001とHOME外形・位置を維持。
- 参照：[assets/ruosuen-street-night-oil.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-street-night-oil.webp)、[assets/reuna-turn-10.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/reuna-turn-10.webp)、[dm/episode-01/return-journey-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/return-journey-v01.md)、[world/02_マナ・魔石・迷宮と社会.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/02_%E3%83%9E%E3%83%8A%E3%83%BB%E9%AD%94%E7%9F%B3%E3%83%BB%E8%BF%B7%E5%AE%AE%E3%81%A8%E7%A4%BE%E4%BC%9A.md)、[notes/ルオスエン地方地図_第一ラフ作図仕様_2026-11-22.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/%E3%83%AB%E3%82%AA%E3%82%B9%E3%82%A8%E3%83%B3%E5%9C%B0%E6%96%B9%E5%9C%B0%E5%9B%B3_%E7%AC%AC%E4%B8%80%E3%83%A9%E3%83%95%E4%BD%9C%E5%9B%B3%E4%BB%95%E6%A7%98_2026-11-22.md)、[notes/maps/ruosuen-regional-map-20261122-v1.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/notes/maps/ruosuen-regional-map-20261122-v1.webp)、[world/underground/terminal-geography.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[dm/episode-01/terminal-art-handoff.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-017 — ラウルの製本工房兼自宅
- P0／new／planned／投影順 240／E01-08A-A07
- 美術設定：LOC-09／PR-02、PR-15、PR-16、PR-17（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：訪問して入室した時
- 作画指示：こぢんまりした暖かな工房。製本プレス・紙・糸・本、古い背嚢と手紙、机に三通の封筒。魔石工房の流用禁止。ラウルは別の人物演技で、背景に固定しない。
- 参照：[dm/episode-01/epilogue-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/epilogue-v01.md)、[assets/ruosuen-walk-mole-inn-20261117.webp](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/assets/ruosuen-walk-mole-inn-20261117.webp)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。

## E01-ST-018 — 花便りの作業机
- P2／new／planned／投影順 250／E01-08A-A07
- 美術設定：LOC-09／PR-02、PR-15、PR-16、PR-17（[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)）
- 表示条件：実際に便りを準備する場面だけ
- 作画指示：017と同じ机・三通の封筒・道具の位置。花は受け取った事実と量に合う場合のみ、基本は花なしの机。実物カード配布を優先し不要なら017を保持。
- 参照：[dm/episode-01/epilogue-v01.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/epilogue-v01.md)
- 合格条件：共通style・表示条件・上記ロックに適合し、前後の場面と対比または連続性が読める。未決の地理・設備は担当資料を優先。


---

## 出典：dm/episode-01/stills/production-tasks.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/production-tasks.md)

# E01-08A 制作タスクと品質ゲート
> DM専用。各タスクは別スレッド・専用ブランチ/PR可。作者の承認なくマージしない。タスクID・素材IDは固定。担当者の実名は未割当、ここでは役割を定義。

|ID（E01-08A-）|タスク|依存|完了条件|現在|
|---|---|---|---|---|
|A00|制作ハブ・仕様・台帳・QA登録|最新main、各担当資料|本PR、27件の台帳・指示・規約・9場所/17部品の美術設定・ビジュアル開発・タスク・レビューが整合|main統合済み（#68）|
|A11|種族・群衆美術設定|A00の暫定style・既存種族資料|RACE-01〜08（RACE-06/08の内訳COST-01〜04）、必要範囲の原画承認・登録、群衆の作画基準|設定画18点作画・暫定参照採用済／軽量WebP登録・照合済み|
|A01|地上基準・宿・帰還|A00承認、群衆最終画はA11の該当基準|001・002・016、昼夜連続性、原画候補001/002|進行中（LOC-01 r04の美術方向・地上HOME意匠を作者採用、設定画は登録済み）|
|A04|街道基準と3段階|A00、001/002/023の暫定基準|005→006→025、同じ施工キット、原画候補005|美術資料引き継ぎ済み（R3見本採用、005/006/025の投影原画は別工程）|
|A07|ラウル宅・机|A00、001/002/023/005の暫定基準、07|017→018、同じ小物、原画候補017|未着手|
|A08|美術ロック（監督）|A01の001/002、A03の023、A04の005、A07の017候補|5枚比較でstyle v1と環境キットを作者承認、他画の互換を確認|未着手|
|A02|任意訪問 地図院・塔・市場|A08、04|019/020、021/022、027、各訪問の見た目と情報開示の整合|未着手|
|A03|HOME・TERMINAL・GATE・大空洞|023候補はA00・001/002の暫定基準・地理台帳、残りはA08後|003→023→024→004、原画候補023、v0.5断面・VIEWキーと人尺度を照合。未決機構は隠す。採用設備参照を使用|美術資料引き継ぎ済み（投影原画は別工程）|
|A05|洞窟3段階|A08、01|007→008→009、地形・視認条件を照合|未着手|
|A06|湖探索の差分・映像接続|A08、E01-09完成→E01-02確定、06|010/011/012/013/014/026/015、固定対2組、早遅・上映例外照合|依存待ち|
|A09|原本管理・投影用パッケージ|各素材の作者承認|原本検証、派生、台帳更新、リポジトリに登録|未着手（逐次可）|
|A10|全編投影リハーサル・引継ぎ|A09、E01-10/11と照合|実機で視認、キュー、分岐、誤表示防止、残課題の記録|未着手|

A01/A03/A04/A07では基準候補以外の最終画をA08より先に量産しない。A08後に残りを仕上げる（表のA08依存は各タスクの基準候補サブ成果のみで循環しない）。P2は効果が薄ければ作者と合意してretiredにできる。既存画は参照専用、全投影採用版を新作・差分で制作。

## 品質ゲート（アートディレクターが管理）
- QG0 設定監査：最新mainの世界・シナリオと参照画像を開く。未決・旧版・採用済みを分類、台帳のロックと表示条件を更新。
- QG1 基準：必要な形状/環境見本、style固定、先行5枚の比較。各素材のlocation_id/prop_idsに従い、環境設定はenvironment-bible.jsonを正本とする。基準がロックされるまでは量産しない。
- QG2 構図：独立3案の明暗ラフ、意図・カメラ・主題・前後比較。作者が方向を選ぶ。差分画は承認された一つの母版のみ。
- QG3 原画：一枚ずつ制作。構図・形状・参照の役割を明示。変更1変数ずつ、変更したくない要素をロック。前の採用画と画風を照合。評価票でPass/Targeted fix/Regenerate/Blocked。作者が個別採用。
- QG4 連続性・技術：サムネイル/原寸/グレースケール、投影暗部、前後並列、B/C差分マスク。ネタバレ・誤った物理位置は一件でも差戻し。
- QG5 原本登録：Python転送Skill、再DLハッシュ一致、原本と派生を分離。作者のPR承認。
- QG6 卓上リハ：画像切替、任意訪問スキップ、早着・遅着・失敗・撤退、映画例外と帰還、オフライン・停電後再開。実機未実施を合格扱いしない。

## 使用Skillと今回の具体的な反映
- [桜井式 企画](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/.agents/skills/sakurai/references/planning.md)・[グラフィック](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/.agents/skills/sakurai/references/graphics.md)：プレイ時間を優先、主役・光・尺度、不要な絵は表示しない、低品質画面でも検証。Notion [桜井式](https://app.notion.com/p/4230691fc97a81bcb907d5ea44f7056a)は非公式要約であり本人の個別判断と称さない。
- [illustration-composition](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/.agents/skills/illustration-composition/SKILL.md)：目的→独立3案→明暗と視線→個別承認。
- [gemini-consistent-image](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/.agents/skills/gemini-consistent-image/SKILL.md)・[brief contract](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/.agents/skills/gemini-consistent-image/references/banana-brief-contract.md)：style固定、環境キット、役割付き参照、逐次制作、変更差分レビュー。モデル固有の制限は使用時のツール仕様に従う。外部エージェント依頼票はGuide例外に従う。
- [cinematic-camera-continuity](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/.agents/skills/cinematic-camera-continuity/SKILL.md)：前後のカメラ・空間・進行方向、同構図比較。静止画に不要な動画仕様は適用しない。
- [原本転送](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/tools/github-original-transfer/SKILL.md)：実体取得、SHA-256とGit Blob検証、Draft PR。画像未取得時に転送済みとしない。

## スレッド起動テンプレート
「E01-08A-Axxを担当。Notion Agent Operating Guideと最新mainの dm/episode-01/stills/README.md、style.md、asset-register.json、担当のシーン指示、environment-bible.md/JSON、visual-development.md、関連する世界・シナリオ正本、上記Skillを読む。既存素材を実際に見て、QG0/QG1を確認し、まず構図とロックを言語化。承認後に一枚ずつ制作・比較・修正し、採用前に登録しない。成果は台帳に更新し専用PR、作者指示なくマージしない。未決は担当へ連絡。プレイヤーPagesには掲載しない。」

## 2026-11-28 Skill棚卸し・適用ルーティング
Notion登録済みSkillとGitHub内の既存Skillを照合。新規インストール不要。手順の重複を増やさず以下を工程に組み込む。Notion Skillは登録済み本文を参照し、付属スクリプトや未取得の参考ファイルは必要時に検査して取得。外部コードの自動実行はしない。

|工程|主Skill|補助Skill|成果|
|---|---|---|---|
|QG0・QG1|[style-cinematography-director](https://app.notion.com/p/41c0691fc97a8191b7c0e8c128660aff)|sakurai、[character-location-prop-bible](https://app.notion.com/p/41c0691fc97a81cf933eeb2eb7118173)|style、場所・部品の安定IDと設定画、時刻・状態の可変条件を分離|
|QG2|illustration-composition|[shotlist-and-visual-breakdown](https://app.notion.com/p/41c0691fc97a81e1ad39d95f5e85a7c9)、cinematic-camera-continuity|3案の構図比較、主題、前後と空間の整合|
|QG3|[cinematic-image-prompting](https://app.notion.com/p/41c0691fc97a811cb42bd31d41030646)|gemini-consistent-image（Gemini使用時・他モデルは適応）、character-location-prop-bible|役割付き参照・固定style・一枚ずつ制作|
|QG4|[prompt-iteration-and-diagnostics](https://app.notion.com/p/41c0691fc97a81958dc0ffde34c66458)|sakurai、cinematic-camera-continuity|意図/結果/原因/変更一つ/維持する条件/次の検査の修正記録|
|QG5・6|原本転送Skill|sakurai|原本検証、投影実機での階調・視認性・切替検証|

補足：director-skillsは全体のルーター、Blender/previs系は湖など必要な場合だけ利用（ターミナルは作者指示でBlender検証省略）。ai-image-prompts-skillは探索用の補助であり今回の固定美術ラインの代わりにしない。実機投影は汎用の新Skillよりこのプロジェクト固有のチェックリストで管理する。基準候補5枚の順は001→002→023→005→017。各キットについて安定ID、固定形状・材質・人尺度、可変の時刻・小物位置・物語状態、参照元と採否、変更履歴を記録する。

## A00 ビジュアル開発の成果（v0.3）
[背景美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/environment-bible.md)の9場所・17部品のIDと[ビジュアル開発](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/visual-development.md)の5基準原画を追加。設定画は必要な場所のキット単位で制作し、27枚の投影原画に含めない。A01の最初の作業はLOC-01の簡易形状/材質見本と001の3案明暗ラフ。現段階の完了は文章設計・台帳登録、作画・正式美術ロック・実機確認ではない。

A01追加ゲート（作者指示・2026-11-28）：地方地図の採用画像・作図仕様・世界正本を実際に確認し、LOC-01の方位と都市ランドマークを照合。既存設定画r01は部品候補のみ。001/016の共通視点を決める前に都市地理の簡易配置を確認し、画角の妥当性を評価する。広域地図の記号を測量図扱いしない。

A03追加ゲート（PR #69）：[ターミナル立体地理v0.5](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)、[美術引き継ぎ](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md)、[地下交通美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/underground-transport-bible.md)を必須参照。023の表示順を65へ（003→023→024→004）。VIEW-04は023/024から見えるPORTの遠景とし、追加必須素材なし。LOC-01とLOC-05はPR-09共有。当時の造形承認待ちは後段A03設備設定で更新。広場・PORT・GATEの詳細は引き続き未決。世界正本・台帳座標は変更しない。

A11追加：2026-11-29作者了承。[種族・群衆バイブル](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.md)とJSONを参照。種族の見た目は設定画で順次承認。群衆を描くA01/A02/A03/A04では該当RACEを参照しQG3で人物識別を確認。原画は従来27枠のまま。世界整合待ちのSP-25/26は描かない。既存Skill character-location-prop-bible、style-cinematography-director、prompt-iteration-and-diagnosticsを使用。

A11服飾追加：作者了承により[crowd-bible.md](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/crowd-bible.md) v0.2にGAR-01〜08、JOB-01〜09（27例）、FIT-01〜06、COST-01〜04を追加。COST-01→JOB-01〜09→COST-03→RACE-07→COST-04。RACE-06/08のサブ工程であり別の台帳や投影IDを増やさない。職業と種族を独立させ、服装の反復をQG3/4で確認。既存NPC衣装・世界設定は変更しない。

A11追加：星路教会の服飾不足を補うJOB-09（信仰・聖職、3例）を制作候補に追加。COST-02は9系統27例。各施設の構成員はcrowd-bible.jsonのorganization_visualsで既存JOBを照合し、原画時に不足する意匠のみ補う。色票・教義・制服・階級の確定ではない。

2026-11-29 区切り：A11の作画を終了し、作業参照として採用。軽量WebP23点（A11の18点と都市試作5点）をGitHubに登録し、[参照画台帳](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/reference-manifest.json)のSHA-256と再取得データを照合済み。A01の001構図3案→基準候補001→002→023→005→017→A08へ進む。A08・投影原画の完成を意味しない。

2026-11-29 A03制作整理：[地下交通美術設定](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/underground-transport-bible.md)に設備・採用9船型・作画5点と判断理由を集約。PORT全景と地下側GATEは作者採用。ターミナル全景、023、024は候補。A04のR3で街道設備と路肩の植生の見本を作者採用。次はE01-ST-005の基準候補を制作し、R65前半・後半へつなぐ。003・004は原画待ち。地理・27投影枠・A08依存を維持。

### A03-GATE-01 — GATE周辺（地下世界側）のビジュアル設定
- 状態：2026-11-29 作者が地下側GATEの美術設定画 [A03-GATE-01-r01](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/references/A03-GATE-01-r01.webp) の青白いランタン版を採用。E01-ST-004の投影原画制作・実機確認は後続。A03のサブ工程とし、投影素材ID・27枠は維持。
- 実施順：B/C派生船・PORT/TERMINAL全景の美術開発後、004の原画制作前。A04のR3街道基準とも照合する。
- 検討：GATE下行設備から地下側の出入口、地形・人工構造と自然岩盤の境界、交通導線・人尺度、照明・光苔/光草、案内表示、働く人々・探索者、R3へ出た際の景観の連続性。既存地理・台帳・高低差を維持し、未決の設備や運用は提案として区別する。
- 完了条件：地下側GATEの設定画と構図方針を作者レビュー・承認し、environment-bible・004の作画指示・R3の接続に反映、参照画を転送台帳に登録。投影原画採用とは別工程。

2026-11-29 作者指示：全画像PRは[メディア資産規則](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/AGENTS.md#media-assets-mandatory-author-dm-maintenance)に従い、軽量化を必須とする。

2026-11-29 作画引き継ぎ：[ターミナル地理・背景美術引き継ぎ](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/terminal-art-handoff.md#地下交通街道の投影制作への引き継ぎ)に採用参照、R3→R65の描き分け、各投影カットの役割を集約。この整理の完了は美術資料まで。既存の投影採否とA08の確認条件を維持する。


---

## 出典：dm/episode-01/stills/review-and-cues.md

[原本](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/dm/episode-01/stills/review-and-cues.md)

# 投影キュー・検査・原本管理 v0.1
> DM専用。実機検証前。順序はasset-register.jsonのorder、分岐と表示条件が優先。IDは画面に出さない。

## 卓上オペレーション
- 開始前001→開始002。任意訪問019/020・021/022・027は実際の訪問時だけ。必要な会話を中断してまで切り替えない。
- 出発003→023（視界開放）→024（広場・必要時）→004（別昇降機で下行後のNODE:GATE）→005→006→025→007→008→009（見えた場合のみ）。隣接カットを省略してもよい。D100遭遇ごとの専用画像は制作しない。戦闘のルールや位置は別工程のマップに従う。
- 湖010→011（発見時）→012（観察時）→013（再視認時）→014/026（照射前後を見た時）。早着、遅着、B未訪問、全判定失敗でも実際の世界状態を優先。必要なら010のまま口頭補足し、画像で現象を強制しない。
- 鯨：20秒即応と通常裁定を行い、E01-06のA/B/C/Dの条件に従い同一映像を再生。鯨静止画を先出ししない。今日の退場が成立して見えた場合に015。C/Dは過去の上映で、今日の湖に015を強制しない。
- 帰路は既知の安全路を省略、必要時005などを再表示。016は時刻に合う時だけ。ベルの待つ002へ、タッカーの帰還演技は追加しない。017、018は訪問・花便り準備が成立した場合のみ。カードの現物が主役の時は017のままでよい。
- ローカルのDM専用操作画面で任意IDへ直接移動、前/次、画像保持、黒画面、動画開始/一時停止/終了→適切な静止画復帰を用意する（実装は別）。投影画面にファイル一覧・次のサムネイル・通知・ネタバレを出さない。自動送りしない。画像がなくても口頭で進める。

## 1枚のレビュー票（各候補のreview記録にコピー）
素材ID／版／参照コミット／style版／担当／生成ツール・モデル（わかる範囲）／実際に使った参照のパス・役割／最終プロンプト／母版ID・差分マスク／変更理由／原本ファイル名・寸法・SHA-256／状態。
判定（各0=不合格、1=要修正、2=合格）：
1. 主役と感情・プレイ上の価値 2. 画風/筆致/色 3. 光源・尺度・接地 4. 設定・地形 5. 前後の連続性 6. 投影視認性 7. 情報開示・プレイヤー自由。
原画候補は全項目2を目標、4/5（固定対）/7に不合格があれば必ず差戻し。他項目は監督の理由付き修正または例外承認。実機投影はQG6で記録。総合点だけで合格にしない。判定：Pass/Targeted fix/Regenerate/Blocked。作者の採用の言葉・日付・PR、次の変更一つを記録。
比較：新旧を同サイズで並列、25%縮小とグレースケール、原寸で手足・背景・アーティファクト、B/Cの非変更領域差分。監督が確認し、作者は画の印象と体験を判断すればよい。A08で001/002/023/005/017の並列コンタクトシートを作り、各章追加後にも全景を同一サイズで並べる。

## 保存・転送
予定ディレクトリ originals/、projection/、references/、reviews/（実体追加時に作成）。素材IDをファイル名先頭にする: E01-ST-001-r01.png 等。元の形式を変更しない。projection/E01-ST-001-r01-1080p.png のように派生を分ける。既存画は参照専用、投影用の採用原本は新規制作・差分制作する。旧素材は重複登録しない。台帳で採用版を指す。古い採用はGit履歴で保持、未採用案は必要な比較記録のみ。
原本は承認後に [転送Skill](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/tools/github-original-transfer/SKILL.md) を利用し、実ファイル取得→plan→upload（専用branch/Draft PR）→独立再取得SHA-256・Git blob検証。トークン、PC個人情報を保存しない。未登録の生成IDは原本URLではない。採用と転送の完了を別々に記録。PagesのSECTIONS/llms.txt/公開assetsは変更しない。
投影テスト記録：機材と解像度、部屋の明るさ、最遠席、暗部で岩・通路・葉が判別可能か、花の差分が色覚に依存しないか、動画復帰、ネット切断時の再生、操作ミス・切替実測、改善点。目標は操作1回で表示、投影のための会話中断なし。現状は未実測。

## 色・明度の技術検査（v0.3 仮基準）
- まず sRGB の原本/投影版を同じ背景・同じ表示サイズで比較。原本を上書きせず、派生の色補正パラメータ・版・前後を保存。モニター上の色票だけで実機を保証しない。
- 1920×1080の投影版を25%縮小（480×270）とグレースケールで確認。主題・道の輪郭・岩/葉の違いが明確か。必要なら暗部の分離を上げる。暗い洞窟を昼のように持ち上げず、非可視領域を手掛かりとして露出しない。
- 実機は同じ照明・投影設定で暗部階調のテスト画像（黒～明灰、灰色/色票、細部見本）を出し、最遠席で識別できる段階を記録。機材が未確定なので画一の輝度閾値は設定しない。場面間の明度ジャンプ、色かぶり、花の前後差を確認。見えない場合は口頭情報を保証し、修正は派生に限る。
- 固定比較対は母版の寸法、カメラ、岩/葉の位置を同一にし、編集マスク外の画像差を確認。実際に生じる光影の変化は別マスクで明示。画面全体を再生成した場合は比較対として不合格。基準原画5枚と各章のコンタクトシートを保存。

[ターミナル立体地理v0.5](https://github.com/Makeinu1/DaD_Ruosuen/blob/c403f49a558f46e04247674e18b2901e98a98387/world/underground/terminal-geography.md)の検査：地上HOME東西二基、幅と高さの基準、北側の滝と交通分離、上方の浮羽、部分床版、ROUTE ZEROの物理刻字、PORT非必須経由、GATE層とNODE:GATEの高度差。003は狭い昇降路、023で巨大空洞と船の往来を初開示。地上昼の不要な灯火、地上船飛行、現代駅意匠は差戻し。精密座標・航路クリアランスは未検証。

