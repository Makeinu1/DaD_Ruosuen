// DM reference only. Match the active beat AND its visible shot, never an insert.
// Spoken text: main 93fb79ad, assets/{session,dm}.js, episode01-data.json,
// FULL_SESSION_DIRECTION_BLUEPRINT.md §§4,5,7,10 and ../epilogue-v01.md §通常進行.
const say = (speaker, text, tag = "") => ({ speaker, text, tag });
const scene = (text, tag) => say("語り", text, tag);

export function getLiveScriptCue(state, cur) {
  if (!cur || state.blackout || state.manualBlackout || state.pinnedMediaId ||
      state.projectionHold || state.skippedVisit) return null;
  const shot = state.picture || cur.mediaId;
  const beat = state.beatIndex || 0;
  const full = resolveExpanded(state, cur, shot, beat);
  if (full) return full;
  if (cur.chapter === "town" && beat === 0) {
    if (cur.cueId === "market" && shot === "E01-ST-027") return {
      id: "market-027", label: "買い物の声", title: "赤いチョークのわけ",
      note: "露店に寄って会話がひと息ついたときだけ。すでに話が始まっていれば返事から。",
      paragraphs: [
        say("客", "「おい、チョーク白しかねえのか？　赤もくれよ」"),
        say("客", "「白は前の連中の印と混ざってわけわかんなくなるんだ」", "赤を選ぶ理由を聞かれたら"),
        say("店の人", "「今年のうちに地下へ？　なら、灯と縄は足りてるかい？」", "店の人に声をかけたら")
      ],
      pause: "一行が話し始めたら聞き役に。買う品も在庫も決めない。"
    };
  }
  if (cur.chapter === "home" && (cur.mediaId === "E01-ST-023" || cur.mediaId === "E01-ST-024")) {
    if (shot !== "E01-ST-023") return null;
    if (state.art?.cue === "ship") return {
      id: "home-023-ship", label: "船の行方", title: "汽笛の余韻",
      note: "船を目で追う人がいたら。",
      paragraphs: [scene("右手から、船が一隻。"), scene("遠い汽笛が、岩壁に長く響きます。")],
      pause: "船の行方を追う間は待つ。"
    };
    return {
      id: "home-023", label: "大空洞の眺め", title: "岩壁の向こう",
      note: "視界が開くところ。絵に見入ったら最初の一言で止める。",
      paragraphs: [
        scene("そのとき、岩壁が、足元でふっと途切れます。"),
        scene("そこには、皆さんが先ほどまで歩いていた街の地下に、もう一つの巨大な世界が広がっていました。", "ひと呼吸待って"),
        scene("向こうの桟橋に、人がいます。……その足の下にも、まだ空間が続いています。")
      ],
      pause: "誰かが見つけたものや、気になったものを聞く。"
    };
  }
  if (cur.chapter === "home" && cur.mediaId === "E01-ST-004" && shot === cur.mediaId) return {
    id: "home-004", label: "二本の街道", title: "地下探索の出発点",
    note: "下のリフトを降りたら。地図を読む役は一行に。",
    paragraphs: [
      scene("さらに下の階層へ降りると、皆さんの目の前には二本の大きな街道が伸びています。"),
      scene("道の脇には、青白い灯りが点々と続いています。"),
      scene("ここが地下探索の出発点、GATEです。"),
      say("一行へ", "さて、どちらへ向かいましょうか？")
    ],
    pause: "一行が道を選ぶまで待つ。"
  };
  if (cur.chapter === "cave" && state.caveTab === "avoid" && state.picture === "E01-ST-008") {
    const clue = state.art?.clues;
    if (![1, 2, 3].includes(clue)) return null;
    const map = {
      1: {
        id: "cave-008-bone",
        label: "骨と抜け毛",
        title: "接近通路で足を止めたら",
        note: "今、見つけたものだけ。先に行動が出たら問いは省く。",
        paragraphs: [
          scene("濃い獣の臭い。噛み砕かれた骨に、太い灰色の毛が絡んでいます。"),
          scene("奥の闇から、ときどき苦しそうに咽せるような低い音が聞こえてきます。", "耳を澄ますなら（受動知覚12以上）"),
          say("一行へ", "「そのまま進みますか、それとも何か確かめますか？」")
        ]
      },
      2: {
        id: "cave-008-trace",
        label: "壁の痕跡",
        title: "壁と床に残る擦過痕",
        note: "革紐は街道 C15–26 の探索者の腰袋のものと繋がる伏線。",
        paragraphs: [
          scene("湿った岩壁に、肩の高さほどもある深い擦れ痕が長く続いています。"),
          scene("そのすぐ脇に、力任せに引き千切られた太い革紐が一本引っかかっています。"),
          say("一行へ", "「足跡を追って奥を覗きますか、それとも慎重に身構えますか？」")
        ]
      },
      3: {
        id: "cave-008-alcove",
        label: "Z2 伏線窪み",
        title: "南の窪みに残されたもの",
        note: "罠なしの安全な余白。探索のご褒美として「奥に何かがいる」予感を作る。",
        paragraphs: [
          scene("通路の南側、小さな窪みに引き裂かれた革袋が転がっています。"),
          scene("周りには乾いた干し肉の破片と、噛み砕かれた古い骨。岩床には太く深い爪痕が何本も刻まれています。"),
          scene("袋の中身は空っぽですが、脂と獣の強い匂いがまだわずかに残っています。", "よく調べれば")
        ]
      }
    };
    return { ...map[clue], pause: "何を確かめたいかを聞く。" };
  }
  if (cur.chapter === "return" && cur.cueId === "return" && beat === 2 && state.picture === "E01-ST-016") return {
    id: "return-016", label: "ベルの出迎え", title: "夜の西広場",
    note: "昼に発ち、夜に戻った時。夜景とベルの姿が揃ってから声をかける。",
    paragraphs: [
      scene("リフトの扉が開きます。外は、すっかり暗くなっています。"),
      scene("昼間に皆さんが出発した広場です。"),
      say("ベル", "「あっ、皆さん！　お帰りなさい！」", "時計から顔を上げて")
    ],
    pause: "ここで一行の返事を待つ。先に声がかかれば挨拶だけ。",
    more: {
      label: "どうして待っていたの？",
      paragraphs: [say("ベル", "「皆さんが出発した後で、あの辺りに大きな狼が出るって聞いて……。心配で、ずっと待っていたんです。」", "聞かれた時の台詞案")],
      pause: "何に出会ったかは一行から。"
    }
  };
  if (cur.chapter === "epilogue" && cur.cueId === "workshop" && beat === 0 &&
      shot === "E01-ST-017" && state.workshopStep === "story") return {
    id: "workshop-017-story", label: "ラウルの昔話", title: "昔の仲間と見たもの",
    note: "工房で昔の話になったら。花の受け渡しとは別に。",
    paragraphs: [
      say("ラウル", "「昔、あの湖でね。仲間と一緒に、白い花びらが空に舞い上がるのを見たんだ」"),
      say("ラウル", "「まるで、空に向かって雪が降っているみたいだったよ」")
    ],
    pause: "ここで黙って反応を待つ。",
    more: {
      label: "会話が始まらなければ一度だけ",
      paragraphs: [say("ラウル", "「どうだった？ 今年の湖は」", "一行が湖へ行った時だけ")],
      pause: "返答を強制しない。"
    }
  };
  return null;
}

// Only offer the current scene's reading; never disclose a later shot or a declined visit.
function resolveExpanded(state, cur, shot, beat) {
  const image = shot?.replace(/^E01-ST-/, "");
  if (cur.chapter === "op") {
    if (cur.opCue === 0 || !Array.isArray(cur.speeches)) return null;
    const pc = cur.opCue >= 2 && cur.opCue <= 5;
    return {id: "op-spoken-" + cur.opCue, label: pc ? "自己紹介の問い" : "生読みの控え",
      title: cur.title, note: pc ? "PCが話す時間。人物の行動を代わりに決めない。" : "生読みを選んだ時だけ。録音の上に読み重ねない。",
      paragraphs: pc ? [say("一行へ", "いま、あなたはこの宿でどんなふうに過ごしていますか？")] :
        cur.speeches.flatMap(s => (s.lines || []).map(text => say(s.speaker, text))),
      pause: pc ? "本人の言葉を待つ。" : "反応が始まったら声を止める。"};
  }
  if (cur.chapter === "town") {
    if (cur.cueId === "garland_tower" && image === "tower-flower-sketch") return editions["tower-sketch"];
    if (shot !== cur.mediaId) return null;
    const groups = {inn: ["inn-002", "inn-buy", "inn-leave"], map_hall: ["map-look", "map-join"],
      garland_tower: ["tower-visit", "tower-report"], church: ["church"]};
    return editions[groups[cur.cueId]?.[beat]];
  }
  if (cur.chapter === "home") {
    if (shot !== cur.mediaId) return null;
    return editions[({"029":"west-day","003":"home-descent","024":"home-024"})[image]];
  }
  if (cur.chapter === "road" && shot === cur.mediaId) {
    const sec = image === "005" ? "A" : state.roadSec === "C" ? "C" : "B";
    if (image === "005" || image === "006") return editions["road-"+sec];
  }
  if (cur.chapter === "cave") {
    if (image === "008" && state.caveTab === "avoid" && [1,2,3].includes(state.art?.clues)) return null;
    return editions[({"007v":"cave-entry","008":"cave-passage","009v":state.caveTab === "combat" ? "wolf-combat" : "wolf-seen","012v":"cave-exit"})[image]];
  }
  if (cur.chapter === "lake") return editions[cur.beats?.[beat]?.title?.includes("水面の異変") ? "lake-shadow" : "lake-"+image];
  if (cur.chapter === "whale") {
    if (beat === 0) return editions["whale-approach"];
    if (beat === 1) return editions["whale-"+state.whaleLink];
  }
  if (cur.chapter === "return") {
    if (image === "006") return editions["return-road"];
    if (["010","015"].includes(image)) return editions["return-still"];
  }
  if (cur.chapter === "epilogue" && cur.cueId === "workshop" && image === "017") {
    if (beat === 1) return editions["workshop-settle"];
    if (state.workshopStep === "receive" && state.flower === "none") return null;
    if (["door","receive","write","gift"].includes(state.workshopStep)) return editions["workshop-"+state.workshopStep];
  }
  return null;
}

// BEGIN generated from session-playback.md
const editions = {
  "inn-002": {"id":"inn-002","label":"ベルとタッカー","title":"花便りの依頼","paragraphs":[{"speaker":"ベル","text":"「あっ、そうだ。私、ベルといいます。この街でお手紙を届けています！」","tag":"初対面なら"},{"speaker":"タッカー","text":"「俺はタッカー。あの掲示板で、頼みたい人と腕の立つ人を引き合わせるのが仕事だよ」","tag":"初対面なら"},{"speaker":"ベル","text":"「私が毎年届けている年始のお便りがあって、開けると、花が一輪添えてあるんです。今年は、その方がお花を採りに行けないんだそうです」","tag":""},{"speaker":"タッカー","text":"「それでベルが代わりに、ってわけか。頼まれたのかい？」","tag":""},{"speaker":"ベル","text":"「いいえ。私が、いつものお便りを届けたいんです。空雪花という白い花で、地下の湖のほとりに、たくさん咲いているそうです」","tag":""},{"speaker":"ベル","text":"「花便りに添えられるよう、持ち帰っていただけませんか？　私から皆さんに、合わせて金貨十枚。少しでも、使えるお花があれば五枚、お支払いします」","tag":""}],"note":"OPの最後の台詞から。名乗りは初対面のときだけ。顔見知りなら依頼から入る。","pause":"願いを言い終えたら返事を待つ。花の持ち主の名、開く理由を先に言わない。"},
  "inn-buy": {"id":"inn-buy","label":"タッカーの買い付け","title":"花とは別の仕事","paragraphs":[{"speaker":"タッカー","text":"「ベルの花便りとは別口だ。俺にも買いたいものがある。……その顔、荷物を背負わされると思ったね？　欲しいのは、君たちの見てきた道だよ」","tag":""},{"speaker":"タッカー","text":"「道が今も通れたなら、一行に十枚。次の人が迷わず歩けるほど詳しければ二十枚だ。花の生える場所は二十枚、採れる条件まで分かれば四十枚でどうかな」","tag":""},{"speaker":"ベル","text":"「無理はしないでくださいね。私のお願いは、お花の方ですから」","tag":""},{"speaker":"タッカー","text":"「それぞれ高い方の値段に上がるって話だ。十と二十を足すわけじゃない。珍しいものを見たら、その話も聞かせてよ」","tag":"金額の確認があれば"},{"speaker":"タッカー","text":"「おっと、肝心の行き方だ。ゲートから三番の街道、途中で六十五番。レムナ谷を過ぎて下った先に、ゲートの方へ折り返す短い踏み分け道がある。ここから先は、自分の目で頼む」","tag":""},{"speaker":"語り","text":"タッカーは紙に四行ほど書きつけ、皆さんの方へ滑らせます。","tag":""}],"note":"ベルの相談に対する返事を聞いてから。依頼は個別に断れる。","pause":"受ける仕事と必要な情報を聞く。案内メモは登録を断っても渡す。"},
  "inn-leave": {"id":"inn-leave","label":"行き先を選ぶ","title":"広げた街の地図","paragraphs":[{"speaker":"語り","text":"ここが今いる宿、こちらがリフトのある西の広場です。皆さんは、出発前にどこか寄っていきますか？","tag":""},{"speaker":"タッカー","text":"「道のことなら王立地図院、花を見たいなら伽藍の塔だ。灯りや縄が要るなら市場だね。支度が済んでるなら、そのまま降りていい」","tag":"迷ったときだけ"},{"speaker":"タッカー","text":"「地図院にはミラって職員がいる。登録するつもりなら、彼女に俺の名を出してみな」","tag":"登録や値段の相談が出たとき"}],"note":"卓上に西の広場の地図を。気になる場所が既に決まっていたら、余計な候補を足さない。","pause":"地図を一巡させない。誰がどこへ行くか待つ。"},
  "map-look": {"id":"map-look","label":"男性学者の地図案内","title":"線が止まる所","paragraphs":[{"speaker":"語り","text":"地図台の脇で、男性の学者が紙にのせていた重しをずらし、皆さんの方へ地図を向けます。","tag":""},{"speaker":"地図院の学者","text":"「指をここに。ゲートから伸びる、三と書かれた太い線が見えますか。六十五へ折れたら、レムナ谷を過ぎ、下りきった先の短い枝を探してください」","tag":""},{"speaker":"地図院の学者","text":"「この先を指でなぞろうとしても、紙には線がありません。行き止まりという意味ではないんです。ここから先は、この図ではお約束できないということです」","tag":""},{"speaker":"地図院の学者","text":"「帰るときの目印にするなら、どこを選びますか？」","tag":""}],"pause":"照合は無判定。地図の紙面にない台帳番号・湖を指ささない。学者は紹介窓口のミラ本人ではない。"},
  "map-join": {"id":"map-join","label":"登録は任意","title":"携行図を持つか","paragraphs":[{"speaker":"地図院の学者","text":"「お一人の登録で、その方に一枚お渡しします。道中、皆さんで一枚を広げて見るのは構いません。会員の方はリフトの料金もかかりません」","tag":""},{"speaker":"窓口","text":"「年末ですから、通常は今年と来年の分でお一人二十枚です。今日ここで決めなくても大丈夫ですよ」","tag":""},{"speaker":"ミラ","text":"「タッカーさんから？　それなら来年の分、十枚だけいただきます。会員証は今回からお使いください」","tag":"PCがミラを訪ね、自分から紹介を伝えた場合だけ"},{"speaker":"地図院の学者","text":"「書き留めた目印があるんですね。では、地上と地下の帰り道を、もう一度ご自分で確かめてからどうぞ」","tag":"登録しない場合"}],"pause":"誰が登録し誰が受け取るかを分けて記録。割引を先回りしない。未登録でも出発可。"},
  "tower-visit": {"id":"tower-visit","label":"伽藍の塔の標本","title":"閲覧室の三つの記録","paragraphs":[{"speaker":"受付","text":"「空雪花でしたら、こちらに標本と採集記録があります。一組につき金貨五枚です。これから現地へいらっしゃるなら、戻ったあとの観測報告を代わりにお受けします」","tag":""},{"speaker":"語り","text":"標本の花びらは、白い星を二つ重ねた形です。真ん中に金色の粒。幅の広い葉の縁には細かなぎざぎざ、その脇に、真珠のような蕾と小さな房がついています。","tag":"閲覧に合意してから"},{"speaker":"受付","text":"「この紙には『湖畔に多数』。次の人は『同じ湖で見つからず』。最後には『岸の一部でだけ開花』とあります。……どの報告も、その方が見て帰ってきた記録です」","tag":""},{"speaker":"受付","text":"「書き写しておきますか？　標本そのものは、ここに置いていってくださいね」","tag":""}],"note":"先に条件を提示。支払いか報告に合意したら資料を開く。断るなら閲覧せず出発できる。","pause":"何を見比べるか本人に任せる。仕組みの答えや現地の蕾を先に見せない。"},
  "tower-report": {"id":"tower-report","label":"約束を確かめる","title":"見たことだけでよい","paragraphs":[{"speaker":"受付","text":"「観測報告の方でしたら、代表の方のお名前をこちらに。花が見つからなかったら、その場所で見つからなかった、と聞かせてください」","tag":""},{"speaker":"受付","text":"「咲いた花を必ず持ち帰れ、という話ではないんです。どこで何を見たか、いつ頃だったか。分かったところだけで結構です」","tag":""}],"pause":"支払済みなら契約は結ばない。控えを取るか、ほかの支度へ戻るか待つ。"},
  "tower-sketch": {"id":"tower-sketch","label":"標本を眺める","title":"花の輪郭","paragraphs":[{"speaker":"語り","text":"紙の上で、細い花びらが二重の星形に並んでいます。指先でたどると、花の脇の小さな蕾、ぎざぎざの葉まで描き分けてあります。","tag":""},{"speaker":"一行へ","text":"現地で見比べるなら、どの形を覚えておきますか？","tag":""}],"pause":"書き写し自由。標本を見ていない人に、見たことにはしない。"},
  "church": {"id":"church","label":"星路教会","title":"薄れた星図","paragraphs":[{"speaker":"語り","text":"通りから少し入ると、人声が遠くなります。奥の壁に細い線が残っています。線を目で追うと、途中で、塗りの剥げた所に行きあたります。","tag":""},{"speaker":"一行へ","text":"もう少し近くで見ますか。それとも、道へ戻りますか？","tag":""}],"pause":"じっくり調べた人にだけ星図の欠けを伝える。失われた星路の行き先は決めない。"},
  "west-day": {"id":"west-day","label":"西の広場の係員","title":"リフトに乗る前に","paragraphs":[{"speaker":"語り","text":"石畳の広場を横切ると、頭上で太い綱がきしみます。木と鉄を組んだ大きな巻き上げ機。その足元で、係員が乗り場を空けてくれます。","tag":""},{"speaker":"広場の係員","text":"「地下へお出かけですか。お荷物は手元へ。会員証をお持ちの方は、ここで見せてください」","tag":""},{"speaker":"広場の係員","text":"「会員の方は無料です。初めてお支払いになる方は、お一人金貨五枚。今日お戻りの時には、もう一度いただくことはありません」","tag":"運賃の確認が必要なら"},{"speaker":"広場の係員","text":"「地上へ戻る最終便は夜の十時です。お支度ができた方から、どうぞ」","tag":""}],"pause":"支度や料金の質問を待つ。未払いを勝手に精算せず、一行が乗ると決めてから次へ。"},
  "home-descent": {"id":"home-descent","label":"リフトの降下","title":"地上の光が遠ざかる","paragraphs":[{"speaker":"語り","text":"格子の扉が閉まり、足の裏に短い震えが伝わります。広場で交わしていた人の声が頭上へ逃げて、代わりに歯車の重い響きが、近くなります。","tag":""},{"speaker":"語り","text":"岩壁のつなぎ目が、ゆっくり上へ流れていきます。籠はまだ、下り続けています。","tag":""}],"pause":"視界が開くまで下の広場や船を先に描かない。"},
  "home-024": {"id":"home-024","label":"中央広場の乗り換え","title":"地下のリフトはどちら？","paragraphs":[{"speaker":"語り","text":"扉が開きます。食堂の明かりと、荷車の輪が石を打つ音。広場の真ん中の大きな石には、数字がひとつ。「0」です。","tag":""},{"speaker":"ターミナルの係員","text":"「いま下りてきたのがホームです。ここは乗り換えの広場。地下の街道へおいでなら、下のゲート行きのリフトですよ」","tag":""},{"speaker":"ターミナルの係員","text":"「ポートは船の発着場で、今日はもう閉まっています。ゲートはこちら。下りたら、そこで街道の番号を確かめてください」","tag":"船や行き先を尋ねられたら"},{"speaker":"一行へ","text":"広場でもう少し見ていきますか、それとも下のリフトに乗りますか？","tag":""}],"pause":"乗ったらゲートへ。中央広場と地上の西広場を混同しない。"},
  "road-A": {"id":"road-A","label":"アルデン大街道","title":"ゲートを背に","paragraphs":[{"speaker":"語り","text":"ゲートを背にすると、両側の光苔に縁取られた広い道が続きます。地上へ向かう人と何度もすれ違います。皆さんの前には、迷宮へ向かう道が開いています。","tag":""},{"speaker":"一行へ","text":"先頭を歩くのはどなたですか？　ここからの道で、何に出会うでしょう。","tag":""}],"pause":"往路AのD100を一度だけ。一度選んだ結果の初手と裁定は遭遇カードを使う。"},
  "road-B": {"id":"road-B","label":"六十五番への分岐","title":"人の列がほどける","paragraphs":[{"speaker":"語り","text":"三番の大きな道から六十五番へ折れると、足音がひとつ、またひとつ遠のきます。手元の地図に目を落とせば、今曲がった枝と、足元の道がつながります。","tag":""},{"speaker":"一行へ","text":"この区間の道を確かめながら進むのは、どなたですか？","tag":""}],"pause":"往路Bを一度。Cの結果を前倒ししない。"},
  "road-C": {"id":"road-C","label":"街道の外縁","title":"短い踏み分け道","paragraphs":[{"speaker":"語り","text":"レムナ谷を過ぎると、整えられた道の脇に、生の岩肌が広がってきます。坂を下った先、ゲートの方へと折り返す細い踏み分け道があります。","tag":""},{"speaker":"一行へ","text":"メモと見比べますか？　どちらへ足を向けますか？","tag":""}],"pause":"往路Cを一度。S34はDM用の台帳番号。曲がり角の数で道を決めない。"},
  "cave-entry": {"id":"cave-entry","label":"洞窟の入口","title":"声が近くなる","paragraphs":[{"speaker":"語り","text":"踏み分け道が岩の口へ吸い込まれていきます。中から返ってくるのは、歩くたびに一つずつ近くなる、自分たちの靴音です。","tag":""},{"speaker":"一行へ","text":"先へ進む前に、灯りを誰が持つか、どんな順番で入るかを教えてください。","tag":""}],"pause":"光源・暗視と隊列を確認したら接近通路へ。まだ狼を見たことにしない。"},
  "cave-passage": {"id":"cave-passage","label":"接近通路","title":"足を止める余地","paragraphs":[{"speaker":"語り","text":"通路はひと折れして、その先が見えません。岩床が湿って、空気に獣の臭いが混じっています。","tag":""},{"speaker":"一行へ","text":"そのまま角を回りますか？　それとも、手前で何か確かめますか？","tag":""}],"pause":"手掛かりを調べたら該当する骨・擦過痕・窪みの台詞へ。調べる前に結果を読まない。"},
  "wolf-seen": {"id":"wolf-seen","label":"巨狼の広間","title":"岩柱の向こう","paragraphs":[{"speaker":"語り","text":"通路の先に、岩柱が何本も立つ広間があります。その間に、大きな毛の背中。こちらの灯りが届く範囲を、ひとまわり重い影が占めています。","tag":""},{"speaker":"語り","text":"巨狼は腹を冷たい床につけています。まだこちらを見てはいません。","tag":"慎重に見つけ、まだ気づかれていない場合"},{"speaker":"語り","text":"既にこちらを向いています。肩の毛を立て、喉の奥でぐうっと唸りました。","tag":"隠れておらず、既に見つかった場合"},{"speaker":"一行へ","text":"今どこにいますか。誰が、何をしますか？","tag":""}],"pause":"二つの状態は択一。視線・光源・音・匂いを確かめ、戦闘を先に開始しない。"},
  "wolf-combat": {"id":"wolf-combat","label":"緊張が切れる","title":"手番の始まり","paragraphs":[{"speaker":"語り","text":"狼の足が岩床を掻きます。さっきまで間を隔てていた岩柱が、今度は距離と身を隠す場所の目印になります。","tag":""},{"speaker":"一行へ","text":"それぞれ今いる場所を確かめましょう。行動の順を決めます。","tag":""}],"pause":"実際に戦闘になった場合だけ。撤退・交渉・治療への転換も宣言に応じて扱う。"},
  "cave-exit": {"id":"cave-exit","label":"湖への通路","title":"足音の先に","paragraphs":[{"speaker":"語り","text":"岩と岩の間の細い道を進むと、自分たちの足音に交じって、ずっと広い場所から返る響きが聞こえてきます。","tag":""},{"speaker":"一行へ","text":"通り抜けますか？　それとも、少し手前で待ちますか？","tag":""}],"pause":"実際に通れるようになってから読む。次の絵の花を先に見せない。"},
  "lake-010": {"id":"lake-010","label":"湖の全景","title":"水際で立ち止まる","paragraphs":[{"speaker":"語り","text":"狭い岩の間を抜けると、足音の響きが変わります。目の前には暗がりの奥まで続く湖。ずっと高い天井の裂け目から月の光が差し、水面を照らしています。","tag":""},{"speaker":"語り","text":"ここから見える岸には、白い花は見当たりません。","tag":""},{"speaker":"一行へ","text":"さて、どこから調べますか？","tag":""}],"pause":"十分に見回せる位置で。休む・引き返す選択を認め、紙地図や遠い岸の答えを出さない。"},
  "lake-011a": {"id":"lake-011a","label":"平たい岩","title":"暗い岸を調べる","paragraphs":[{"speaker":"語り","text":"平たい岩の向こうに、うつむいた草がまとまって生えています。薄暗いその場所に、白く開いたものはありません。","tag":""},{"speaker":"語り","text":"近くで見ると、茎は折れていません。ぎざぎざした葉の間に、大きな蕾と、もっと小さな粒の房があります。","tag":"手に取れるほど近くで調べたら"},{"speaker":"一行へ","text":"何を覚えておきますか？","tag":""}],"pause":"見た目の理由を答えない。暗視だけなら色は断定しない。"},
  "lake-011b": {"id":"lake-011b","label":"最初の一輪","title":"星を重ねた白い花","paragraphs":[{"speaker":"語り","text":"水際の岩のそばに、小さな白い花が一輪。尖った花びらが、二つの星を重ねたように開いています。中心には金色の粒が集まっています。","tag":""},{"speaker":"一行へ","text":"摘みますか。それとも、咲いていた場所をもう少し見ますか？","tag":""}],"pause":"視界・照明に応じて色を調整。十分に探せば無判定。塔を訪ねていれば標本との一致も伝える。"},
  "lake-011": {"id":"lake-011","label":"同じ岩の再訪","title":"さっき無かった一輪","paragraphs":[{"speaker":"語り","text":"さっき調べた平たい岩です。同じ場所に、今は白い花が一輪見えます。","tag":""},{"speaker":"一行へ","text":"前にここを見たときと、何を見比べますか？","tag":""}],"pause":"初回に見た状態を肯定する。開く瞬間を見ていない人には、その原因まで伝えない。"},
  "lake-010b": {"id":"lake-010b","label":"湖の光の位置","title":"岸を見渡す","paragraphs":[{"speaker":"語り","text":"顔を上げて湖を見渡すと、岩に映る影の縁が、さっき見た位置から少しずれています。水面の明るい所も、岸の方へ寄っています。","tag":""},{"speaker":"一行へ","text":"ほかの株も、今どこに光が届いているか見ますか？","tag":""}],"pause":"仮説が出たら確かめ方を聞く。分かった事実に追加の判定を求めない。"},
  "lake-011c": {"id":"lake-011c","label":"五輪の群れ","title":"どう包む？","paragraphs":[{"speaker":"語り","text":"足元の葉をかき分けると、一輪、また一輪。手の届く所に、開いた白い花が五輪ほどまとまって咲いています。その向こう、影の中の蕾はまだ閉じています。","tag":""},{"speaker":"一行へ","text":"どの花を摘み、どんなふうに持ち帰りますか？","tag":""}],"pause":"生花・蕾・散った花びらを区別。数はその場で摘んだ分だけ。一面の群落に増やさない。"},
  "lake-012": {"id":"lake-012","label":"蕾を観察する","title":"平たい岩の陰","paragraphs":[{"speaker":"語り","text":"平たい岩の際に、閉じた蕾があります。葉の上を照らす光は、まだ蕾に届いていません。","tag":""},{"speaker":"一行へ","text":"ここで少し待ちますか？　何を見ていましょう？","tag":""}],"pause":"待てば必要な時間を短く進める。帰る人を引き留めない。"},
  "lake-012b": {"id":"lake-012b","label":"月光の縁","title":"光が触れる直前","paragraphs":[{"speaker":"語り","text":"岩から落ちる影が、少しずつ細ります。蕾のすぐ横まで、淡い月の光が届きます。","tag":""},{"speaker":"一行へ","text":"何かしますか、それともそのまま見ていますか？","tag":""}],"pause":"今の絵ではまだ開花を告げない。予想したことと実際に見たことを分ける。"},
  "lake-013": {"id":"lake-013","label":"開花の近景","title":"二重の星が開く","paragraphs":[{"speaker":"語り","text":"うつむいていた茎が、ゆっくり起き上がります。閉じていた外側が割れ、中から白い花びらが一枚ずつ開きます。先ほど見つけた、あの二重の星の形です。","tag":""},{"speaker":"一行へ","text":"ベルに伝えるとしたら、どんな場所で見た花だったと話しますか？","tag":""}],"pause":"自分で光っている花とは描かない。その瞬間を見ていないなら、開いた後の形だけ伝える。"},
  "lake-shadow": {"id":"lake-shadow","label":"水面に変化","title":"影が横切る","paragraphs":[{"speaker":"語り","text":"岸が静まった、その時です。水面に輪が広がります。月の光の届く水の下を、大きな黒い影が横切りました。","tag":""},{"speaker":"一行へ","text":"今、どこから水面を見ていますか？","tag":""}],"pause":"まだ20秒を始めない。実際に見聞きできる方向と、岸から退ける場所を明示する。"},
  "whale-approach": {"id":"whale-approach","label":"低空からの接近","title":"とっさの一手","paragraphs":[{"speaker":"語り","text":"水面が盛り上がり、大きな頭が浮かびます。鯨のような体を伝って湖へ水が流れ落ちるのに、体の方は沈みません。空を泳ぎながら、こちらの岸へ迫ってきます。","tag":""},{"speaker":"一行へ","text":"今から二十秒。とっさに何をするか、決めてください。ダイスは、まだ振りません。","tag":""}],"pause":"方向・距離と退路の質問に答えてから一度だけ開始。理解の質問なら止める。行動未宣言を罰しない。"},
  "whale-A": {"id":"whale-A","label":"直接目撃","title":"上映への一言","paragraphs":[{"speaker":"語り","text":"鯨は頭を持ち上げ、岸の上を通り過ぎます。水滴が落ち、その大きな体が、月の光の方へ向かっていきます。","tag":""}],"pause":"宣言結果を先に処理。実際に観察可能だった時だけAへつなぐ。"},
  "whale-B": {"id":"whale-B","label":"画面の視点を変える","title":"上映への一言","paragraphs":[{"speaker":"語り","text":"ここからは、皆さんのいる場所を少し離れます。あの湖では、こんな光景が広がっていました。","tag":""}],"pause":"場面は成立したがPCは視界外。映像を見たPLと目撃したPCを区別。"},
  "whale-C": {"id":"whale-C","label":"現在の湖で上映しない","title":"工房に話を預ける","paragraphs":[{"speaker":"一行へ","text":"ここで見聞きしたところまでを確かめましょう。このあと、どうしますか？","tag":""}],"pause":"現在の現象が不成立ならここで再現しない。面会できた工房で、ラウルの過去の記憶としてのみ接続。"},
  "whale-D": {"id":"whale-D","label":"作中の目撃なし","title":"卓外へ分ける","paragraphs":[{"speaker":"一行へ","text":"ここまでが、皆さんが今回体験した出来事です。","tag":""},{"speaker":"卓外","text":"「今日とは別に、かつての湖の光景をお見せできます。ご覧になりますか？」","tag":"終了後、希望する人だけ"}],"pause":"面会なし・帰還不能を含む。映像を作中の報告や報酬にしない。"},
  "return-still": {"id":"return-still","label":"静かな湖","title":"言葉を挟まない間","paragraphs":[{"speaker":"語り","text":"湖には、また静けさが戻ってきます。","tag":""},{"speaker":"一行へ","text":"ここでもう少し過ごしますか。それとも帰る支度をしますか？","tag":""}],"pause":"2〜5秒待つ。散布と視認のあった場合だけ岸の花びらを描写する。"},
  "return-road": {"id":"return-road","label":"行きと同じ道","title":"帰路を歩く","paragraphs":[{"speaker":"一行へ","text":"帰りは、ここまで通ってきた道を戻りますか？","tag":""},{"speaker":"語り","text":"行きに目印にした岩や分かれ道が、今度は道の反対側に見えます。やがて整備された街道に戻り、前方に人の行き交う灯りが見えてきます。","tag":"実際に安全が確認できた部分だけ"}],"pause":"往路の未解決の危険を先に確認。既知の安全な街道でD100を振り直さない。"},
  "workshop-door": {"id":"workshop-door","label":"ラウルの工房","title":"三通の封筒","paragraphs":[{"speaker":"ラウル","text":"「おや、ベル。今日は何か届く予定だったかな？」","tag":""},{"speaker":"ベル","text":"「今日は、お手紙じゃないんです！」","tag":""},{"speaker":"ラウル","text":"「ラウルだ。どうぞ、入ってくれ」。革の前掛けの男が、扉から一歩退いて皆さんを招きます。","tag":""},{"speaker":"語り","text":"作業机に、宛名の違う三通の封筒が並んでいます。","tag":""}],"pause":"実際に会うことを選んだ場合だけ。贈る人、話す人をPCに任せ、ない花を見せない。"},
  "workshop-receive": {"id":"workshop-receive","label":"花を渡す","title":"作業の手が止まる","paragraphs":[{"speaker":"ラウル","text":"「……空雪花？」。花を見て、それから皆さんの顔を見ます。「今年は花なしで送るつもりだったんだが……参ったな。ありがとう」","tag":""},{"speaker":"ラウル","text":"「昔、一緒に潜っていた連中にね。毎年、この花を添えて便りを送っているんだ」","tag":""}],"pause":"生花を実際に渡した時のみ。花を持たない、または譲らないPCに言わせない。"},
  "workshop-write": {"id":"workshop-write","label":"紙と花","title":"手紙に添えるもの","paragraphs":[{"speaker":"ラウル","text":"「……そうだ。ちょっと待っていてくれるかい？」","tag":""},{"speaker":"語り","text":"ラウルは作業台から厚紙を取り出し、角を揃えて丁寧に切ります。手元の小さな音だけが、しばらく工房に響きます。","tag":""}],"pause":"あずかった余り花だけを紙帯で留める。余りがなければ紙だけ。押し花がその場ですぐできたとは言わない。"},
  "workshop-gift": {"id":"workshop-gift","label":"手渡す","title":"よいお年を","paragraphs":[{"speaker":"ラウル","text":"「いつもは、昔の仲間に送るんだがね。今年は君たちにも」","tag":""},{"speaker":"ラウル","text":"「よいお年を」","tag":""},{"speaker":"ベル","text":"「また、お会いしましょうね！」","tag":""}],"pause":"渡すカードの実物に合わせる。読む間を置く。花がなければ試みへの感謝だけでもよい。"},
  "workshop-settle": {"id":"workshop-settle","label":"卓の精算","title":"実際に届けたもの","paragraphs":[{"speaker":"卓外","text":"最後に、今回持ち帰ったものと、どんな情報を誰に渡すかを確かめましょう。買い取ってほしいものだけ、教えてください。","tag":""}],"pause":"卓外の事務。前払い・現物を二重計上しない。ベルの花、タッカーの情報、実際に拾い売却に合意した魔石を別々に扱う。はい／いいえをPCに任せる。"}
};
// END generated from session-playback.md
