// DM reference only. Match the active beat AND its visible shot, never an insert.
// Spoken text: main 93fb79ad, assets/{session,dm}.js, episode01-data.json,
// FULL_SESSION_DIRECTION_BLUEPRINT.md §§4,5,7,10 and ../epilogue-v01.md §通常進行.
const say = (speaker, text, tag = "") => ({ speaker, text, tag });
const scene = (text, tag) => say("語り", text, tag);

export function encounterOutcome(section, encounter) {
  return encounter && editions["result-" + section + encounter.lo];
}

export function encounterReply(section, encounter) {
  return encounter && editions["reply-" + section + encounter.lo];
}

// A was the legacy preset. In guided mode the DM first resolves the declaration.
export function pendingWhaleChoice(state) {
  return state.guided && !state.whaleSelected && !state.screened;
}

export function getLiveScriptCue(state, cur, {encounter, study, descending} = {}) {
  if (!cur || state.blackout || state.manualBlackout || state.pinnedMediaId ||
      state.projectionHold || state.skippedVisit) return null;
  const shot = state.picture || cur.mediaId;
  const beat = state.beatIndex || 0;
  if (cur.chapter === "cave") {
    if (state.rescue?.phase && state.rescue.phase !== "done")
      return shot === "E01-ST-009v" ? editions["rescue-" + state.rescue.phase] : null;
    if (state.wolfResult === "撤退" && shot !== "E01-ST-012v") return editions["wolf-withdraw"];
    if (shot === "E01-ST-009v") {
      if (state.rescue?.phase === "done") return null;
      const result = {吐き出し:"spit", 異物除去:"treated", 回避:"passed", 討伐:"fallen", 即死:"fallen"}[state.wolfResult];
      if (result && state.picture) return editions["wolf-" + result];
      if (!state.wolfResult && state.caveTab === "combat" && state.wolfHp > 0 && state.wolfHp <= state.wolfMaxHp / 2)
        return editions["wolf-wounded"];
    }
  }
  if (descending || (state.guided && cur.chapter === "home" && shot === "E01-ST-003")) {
    const source = editions["home-descent"];
    return {...source, id:descending ? "home-loop" : "home-boarding",
      paragraphs:[source.paragraphs[descending ? 1 : 0]]};
  }
  if (cur.chapter === "road" && encounter && shot === cur.mediaId) {
    const {title, range, read, readExtra, resolution} = encounter;
    const [first, ...extra] = readExtra?.length ? readExtra : [read];
    const outcomes = encounterOutcome(state.roadSec, encounter) || encounterReply(state.roadSec, encounter);
    const more = extra.map(line => scene(line));
    if (outcomes) more.push(...outcomes.paragraphs);
    return {
      id: "encounter-" + state.roadSec + "-" + range, label: title, title: state.roadSec + " " + range + "　" + title,
      paragraphs: [scene(first), ...(resolution ? [say("一行へ", resolution.ask)] : [])],
      pause: "反応を待つ。裁定・報酬は手元の遭遇カードで確認。",
      more: more.length ? {label: outcomes ? outcomes.title : "追加描写", paragraphs: more, pause:outcomes?.pause} : null
    };
  }
  if (state.guided && cur.cueId === "garland_tower" && !beat && shot === cur.mediaId) {
    const source = editions["tower-visit"];
    return study
      ? {...source, id: "tower-study", note: "", paragraphs: source.paragraphs.slice(1).map(p => ({...p, tag:""}))}
      : {...source, id: "tower-offer", title: "閲覧の相談", paragraphs: source.paragraphs.slice(0,1),
         pause: "返事を待つ。断ったら、標本は見せず行き先を選ぶ。"};
  }
  if (state.guided && cur.chapter === "cave" && shot === "E01-ST-009v") {
    if (state.wolfResult) return null; // Do not replay the first sighting after the outcome.
    if (!state.art?.wolf && state.caveTab !== "combat") return editions["wolf-hall"];
  }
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
        {...scene("そこには、皆さんが先ほどまで歩いていた街の地下に、もう一つの巨大な世界が広がっていました。", "ひと呼吸待って"), direction:true},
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
          say("一行へ", "そのまま進みますか、それとも何か確かめますか？")
        ]
      },
      2: {
        id: "cave-008-trace",
        label: "壁の痕跡",
        title: "壁と床に残る擦過痕",
        note: "革紐は街道 C15–26 の星路信徒の腰袋と繋がる伏線。",
        paragraphs: [
          scene("湿った岩壁に、肩の高さほどもある深い擦れ痕が長く続いています。"),
          scene("そのすぐ脇に、力任せに引き千切られた太い革紐が一本引っかかっています。"),
          say("一行へ", "足跡を追って奥を覗きますか、それとも慎重に身構えますか？")
        ]
      },
      3: {
        id: "cave-008-alcove",
        label: "Z2 伏線窪み",
        title: "南の窪みに残されたもの",
        note: "罠なしの安全な余白。C15–26 未遭遇でも星路教会の信徒の落とし物へ繋がるバックアップ伏線。",
        paragraphs: [
          scene("通路の南側、小さな窪みに引き裂かれた革袋が転がっています。"),
          scene("周りには乾いた干し肉の破片と、噛み砕かれた古い骨。岩床には太く深い爪痕が何本も刻まれています。"),
          scene("袋のそばに、ちぎれた星路教会の組み紐飾りと小さな留め具が落ちています。袋の中身は空っぽですが、脂と獣の強い匂いがまだわずかに残っています。", "よく調べれば")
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
      scene("昼間に皆さんが出発した広場です。", "昼にここから出発したら"),
      {...say("ベル", "「あっ、皆さん！　お帰りなさい！」", "時計から顔を上げて"), direction:true},
      scene("街の夜気に触れると、懐の青い石から震えも光もすっと消えています。オリバがそっと意識を向けてみても、もう二度と囁きは返ってきません。", "青い石を持ち帰ったオリバ向け（静かな幕引き）")
    ],
    pause: "ここで一行の返事を待つ。先に声がかかれば挨拶だけ。石は願いを果たし鯨と共に去った静かな終息。",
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
    const sec = state.roadSec || (image === "005" ? "A" : "B");
    if (image === "005" || image === "006") return editions["road-"+sec];
  }
  if (cur.chapter === "cave") {
    if (image === "008" && state.caveTab === "avoid" && [1,2,3].includes(state.art?.clues)) return null;
    return editions[({"007v":"cave-entry","008":"cave-passage","009v":state.caveTab === "combat" ? "wolf-combat" : "wolf-seen","012v":"cave-exit"})[image]];
  }
  if (cur.chapter === "lake") return editions[cur.beats?.[beat]?.title?.includes("水面の異変") ? "lake-shadow" : "lake-"+image];
  if (cur.chapter === "whale") {
    if (beat === 0) return editions["whale-approach"];
    if (beat === 1) return editions[pendingWhaleChoice(state) ? "whale-resolve" : "whale-"+state.whaleLink];
  }
  if (cur.chapter === "return") {
    if (image === "016" && beat === 2) {
      const response = {none:"none", kept:"kept", partial:"partial", paper:"delivered",few:"delivered",all:"delivered"}[state.flower];
      if (response) return editions["bell-" + response];
      if (state.latePickup) return editions["return-late-exit"];
    }
    if (image === "004") return editions["return-gate"];
    if (image === "024") return editions[state.latePickup ? "return-late" : "return-lift"];
    if (image === "029") return editions["return-day"];
    if (image === "006") return editions["return-road"];
    if (["010","015"].includes(image)) return editions["return-still"];
    if (state.guided && image !== "016") return editions["return-away"];
  }
  if (cur.chapter === "epilogue" && cur.cueId === "workshop" && image === "017") {
    if (beat === 1) return editions["workshop-settle"];
    if (state.workshopStep === "empty" && state.flower === "none") return editions["workshop-none"];
    if (state.workshopStep === "empty" && state.flower === "kept") return editions["workshop-empty"];
    if (state.workshopStep === "receive" && state.flower === "partial") return editions["workshop-partial"];
    if (state.workshopStep === "receive" && (["none","kept"].includes(state.flower) ||
        (state.guided && state.flower === "unknown"))) return null;
    if (["door","receive","write","gift"].includes(state.workshopStep)) return editions["workshop-"+state.workshopStep];
  }
  return null;
}

// BEGIN generated from session-playback.md
const editions = {
  "inn-002": {"id":"inn-002","label":"ベルとタッカー","title":"花便りの依頼","paragraphs":[{"speaker":"ベル","text":"「あっ、そうだ。私、ベルといいます。この街でお手紙を届けています！」","tag":"初対面なら"},{"speaker":"タッカー","text":"「俺はタッカー。あの掲示板で、頼みたい人と腕の立つ人を引き合わせるのが仕事だよ」","tag":"初対面なら"},{"speaker":"タッカー","text":"「おや、“四つ目”の旦那、表の酒場とは珍しいね。近ごろ市場じゃ値がつかない変な石の噂もあるぜ」","tag":"オリバ向け（常連軽口・戦闘外）"},{"speaker":"タッカー","text":"「おっ、グロムさん。こないだの件はどうもな。そろそろ地下の最初の仕事を探してるなら、ちょうどいい話が転がり込んできたぜ」","tag":"グロム向け（仕事相手への挨拶・戦闘外）"},{"speaker":"ベル","text":"「オリバさん、先日はお荷物ありがとうございました！ ……あっ、いけない、川船の時間！ ……えっ、ヴェルダの渡しの道場のロランさん！？ 船の時間がギリギリでお返事待てなくて……！ ガルドさんの便り、最後はゲートへ向かう前でしたよ」","tag":"オリバ＆ロラン向け（時計ちら見・再会）"},{"speaker":"ベル","text":"「あっ、遥か見さんも！ この前は温かいお茶ありがとうございました！ お使いの帰りですか？」","tag":"遥か見向け（顔見知り・戦闘外）"},{"speaker":"ベル","text":"「私が毎年お預かりしている年始のお便りがあるんです。いつもお手紙を預けてくださる方が、封をする前に白い花を一輪添えていて……。でも今年は、もうご自分で採りに行けないそうなんです」","tag":""},{"speaker":"タッカー","text":"「それでベルが代わりに、ってわけか。頼まれたのかい？」","tag":""},{"speaker":"ベル","text":"「いいえ。私が、いつもの花便りを届けたいんです。空雪花という白い花で、地下の湖のほとりに咲いているそうです」","tag":""},{"speaker":"ベル","text":"「花便りに添えられるよう、持ち帰っていただけませんか？　私から皆さんに、合わせて金貨十枚、お支払いします」","tag":""},{"speaker":"ベル","text":"「大事なことって、お金じゃないと思うんです。配達員の本当の仕事は、誰かのちょっとした幸せを運ぶことですから。今年のお便りを届けられるなら、私にとってはそれだけの価値があるんです」","tag":"「なぜ自腹で？／見返りは？」と聞かれたら"}],"note":"OPの最後の台詞から。名乗りは初対面のときだけ。顔見知りなら依頼から入る。","pause":"願いを言い終えたら返事を待つ。花の持ち主の名・開く理由は先に言わない。少量しか持ち帰れなかった場合の部分達成5枚はDM裏裁定。"},
  "inn-buy": {"id":"inn-buy","label":"タッカーの買い付け","title":"花とは別の仕事","paragraphs":[{"speaker":"タッカー","text":"「おいおいベル、地下まで行かせるのに金貨十枚じゃ安すぎるだろ。冒険者だって命懸けなんだ、割に合わないよ」","tag":""},{"speaker":"タッカー","text":"「そうだ、ちょうど良い。俺からも依頼を上乗せよう。欲しいのは、君たちが見てきた『情報』だ」","tag":""},{"speaker":"タッカー","text":"「空雪花の群生している場所が分かれば金貨二十枚。ちゃんと辿り着ける地図まで付けてくれたら、さらに四十枚プラスで合計六十枚だ」","tag":""},{"speaker":"タッカー","text":"「それに、地下で何か珍しいものを見かけたりしたら、その話にもちゃんと値をつけて買うよ」","tag":""},{"speaker":"ベル","text":"「無理はしないでくださいね。私のお願いは、お花の方ですから」","tag":""},{"speaker":"タッカー","text":"「まあ、こういう小さな辻褄合わせを面倒くさがらずに拾っておくとね、不思議とあとでデカい仕事や良い縁に化けるもんなのさ。俺の経験則だよ。もちろん、空雪花の地図も薬草師連中に捌けるんで勘定はちゃんと合う」","tag":"「なぜそこまで乗る？／勘定は合うのか？」と聞かれたら"}],"note":"ベルの相談への反応から入る。依頼は個別に断れる。鯨の名称・金額は絶対に先出ししない。","pause":"まず依頼料の話に集中して返事を聞く。「珍しいものって何？」と聞かれた時だけ「湖のあたりで何か大きなものが動いた噂があるが正体は知らない」と返す。"},
  "inn-leave": {"id":"inn-leave","label":"依頼に必要なもの","title":"地下の地図と準備先","paragraphs":[{"speaker":"タッカー","text":"「よし、話がまとまったところで確認だ。あんたたち――地元の旦那方はともかく、ルオスエンの地下に潜ったことはあるかい？」","tag":""},{"speaker":"語り","text":"タッカーは卓上に、西の広場周辺の街の地図を広げます。","tag":"返事を聞いてから"},{"speaker":"タッカー","text":"「それで、肝心の『地下の湖のほとり』がどこにあるか……分かるかい？」","tag":""},{"speaker":"タッカー","text":"「だよな。まずは王立地図院へ行け。地下の地図と、湖までのルートはそこで聞ける。地下に潜るなら、あそこの会員登録は必須だ。リフト代もタダになるし、やっておいた方がいい」","tag":"返事を聞いてから"},{"speaker":"タッカー","text":"「今の時期は年末で割高なんだが、職員のニルスに俺の名前を出せば、うまく便宜を図ってくれるはずだ」","tag":""},{"speaker":"タッカー","text":"「空雪花そのものを見ておきたいなら伽藍の塔。灯りや縄が要るなら市場で揃えてから、西の広場のリフトに乗るといい」","tag":""},{"speaker":"タッカー","text":"「どうしても地図院に寄らずに行くってなら、せめて大まかな道順だけは書いてやるよ。ゲートから三番の街道、途中で六十五番へ折れて、レムナ谷を下りきった先、ゲート側へ折り返す短い踏み分け道だ。ただし地図なしだ、帰り道は気をつけな」","tag":"地図院に寄らず直行する場合"}],"note":"問いかけ → 西広場の地図提示 → 必要性の自覚 → 施設提案の順で進める。最終決定はPLの自由。","pause":"誰がどこへ行くか待つ。未登録のまま出発する選択も妨げず、地図院をスキップする場合のみタッカーが4行の道案内メモを手渡す。"},
  "map-look": {"id":"map-look","label":"地図院のニルス","title":"地下の地図とルート","paragraphs":[{"speaker":"語り","text":"地図台の脇で、丸眼鏡の男性技師が紙の重しをずらし、こちらへ顔を上げます。","tag":""},{"speaker":"ニルス","text":"「はい、私がニルスです。……おや、タッカーの紹介かい？　年末の駆け込みだな、任せなさい」","tag":"ニルスを訪ねて紹介を伝えたら"},{"speaker":"ニルス","text":"「地下の湖のほとり、だね。指をここに。ゲートから伸びる三番の街道、途中で六十五番へ折れて、レムナ谷を下りきった先、ゲート側へ折り返す短い踏み分け道がある」","tag":""},{"speaker":"ニルス","text":"「ただ、地図に線が引かれているのはここまでだ。行き止まりという意味じゃない。ここから先は、この図ではお約束できないということだよ」","tag":""},{"speaker":"ニルス","text":"「帰るときの目印にするなら、どこを選ぶかい？」","tag":""}],"note":"PLが「ニルスがいるか」「地下の地図・湖のほとりの場所が欲しい」と尋ねた流れで案内する。","pause":"照合は無判定。地図の紙面にない台帳番号・湖を指ささない。携行図とルートメモを渡す。"},
  "map-join": {"id":"map-join","label":"会員登録と割引","title":"携行図を持つか","paragraphs":[{"speaker":"ニルス","text":"「お一人の登録で携行図を一部お渡しするよ。道中は皆さんで広げて構わないし、会員証があればリフトの料金も無料になる」","tag":""},{"speaker":"ニルス","text":"「年末の駆け込み登録だと、今年と来年の分で合わせて金貨二十枚になるよ。会員証は今日から使ってくれ」","tag":"紹介を伝えず通常登録する場合"},{"speaker":"ニルス","text":"「年末だから通常は今年と来年の分で二十枚だが、タッカーの顔を立てて来年分の十枚だけでいいよ。会員証は今日から使ってくれ」","tag":"PCが自分からニルスに紹介を伝えた場合"},{"speaker":"ニルス","text":"「書き留めた目印があるんだね。それなら、地上と地下の帰り道をもう一度ご自分で確かめてからどうぞ」","tag":"登録しない場合"}],"pause":"誰が登録し誰が受け取るかを分けて記録。通常窓口では20枚。紹介を先回りせず、未登録でも出発可。"},
  "tower-visit": {"id":"tower-visit","label":"伽藍の塔の標本","title":"閲覧室の三つの記録","paragraphs":[{"speaker":"受付","text":"「空雪花でしたら、こちらに標本と過去の記録がございます。閲覧料は一組につき金貨五枚ですが……空雪花の情報、たとえば群生地の最新の様子などをあとでいただけたら、それで結構ですよ」","tag":""},{"speaker":"語り","text":"標本の花びらは、白い星を二つ重ねた形です。真ん中に金色の粒。幅の広い葉の縁には細かなぎざぎざ、その脇に、真珠のような蕾と小さな房がついています。","tag":"閲覧に合意してから"},{"speaker":"受付","text":"「この紙には『湖畔に多数』。次の人は『同じ湖で見つからず』。最後には『岸の一部でだけ開花』とあります。……どの報告も、その方が見て帰ってきた記録です」","tag":""},{"speaker":"受付","text":"「書き写しは自由ですよ。標本そのものは、ここに置いていってくださいね」","tag":""}],"note":"先に条件を提示。支払いか報告に合意したら資料を開く。断るなら閲覧せず出発できる。","pause":"何を見比べるか本人に任せる。仕組みの答えや現地の蕾を先に見せない。未発見でも正直な報告で履行扱い（DM裏ルール）。"},
  "tower-report": {"id":"tower-report","label":"観測報告の控え","title":"代表者の名前","paragraphs":[{"speaker":"受付","text":"「では、代表の方のお名前だけこちらに控えさせてください。戻られましたら、見たままの様子をお聞かせくださいね」","tag":""}],"pause":"支払済みなら契約は結ばない。未発見・翌朝報告でも履行扱い。控えを取るか、ほかの支度へ戻るか待つ。"},
  "tower-sketch": {"id":"tower-sketch","label":"標本を眺める","title":"花の輪郭","paragraphs":[{"speaker":"語り","text":"紙の上で、細い花びらが二重の星形に並んでいます。指先でたどると、花の脇の小さな蕾、ぎざぎざの葉まで描き分けてあります。","tag":""},{"speaker":"一行へ","text":"現地で見比べるなら、どの形を覚えておきますか？","tag":""}],"pause":"書き写し自由。標本を見ていない人に、見たことにはしない。"},
  "church": {"id":"church","label":"星路教会","title":"薄れた星図","paragraphs":[{"speaker":"語り","text":"通りから少し入ると、人声が遠くなります。奥の壁に細い線が残っています。線を目で追うと、途中で、塗りの剥げた所に行きあたります。","tag":""},{"speaker":"一行へ","text":"もう少し近くで見ますか。それとも、道へ戻りますか？","tag":""}],"pause":"じっくり調べた人にだけ星図の欠けを伝える。失われた星路の行き先は決めない。"},
  "west-day": {"id":"west-day","label":"西の広場の係員","title":"リフトに乗る前に","paragraphs":[{"speaker":"語り","text":"石畳の広場を横切ると、頭上で太い綱がきしみます。木と鉄を組んだ大きな巻き上げ機。その足元で、係員が乗り場を空けてくれます。","tag":""},{"speaker":"広場の係員","text":"「地下へお出かけですか。地図院の会員証をお持ちの方は無料、お持ちでない方はお一人金貨五枚です」","tag":""},{"speaker":"広場の係員","text":"「地上へ戻る最終便は夜の十時ですよ。お支度ができた方から、どうぞ」","tag":""},{"speaker":"語り","text":"広場の隅で荷運び同士が小声で話しています。「摩天楼の若い連中が最近、浅層の『微かに音が鳴る魔石』を不良品扱いで密かに買い集めて砕いてるらしいぜ」","tag":"オリバ向け（街の噂・1行）"}],"pause":"支度や料金の質問を待つ。既払い・復路の再徴収なしはDM裏ルール。一行が乗ると決めてから次へ。"},
  "home-descent": {"id":"home-descent","label":"リフトの降下","title":"地上の光が遠ざかる","paragraphs":[{"speaker":"語り","text":"格子の扉が閉まり、足の裏に短い震えが伝わります。広場で交わしていた人の声が頭上へ逃げて、代わりに歯車の重い響きが、近くなります。","tag":""},{"speaker":"語り","text":"岩壁のつなぎ目が、ゆっくり上へ流れていきます。籠はまだ、下り続けています。","tag":""}],"pause":"視界が開くまで下の広場や船を先に描かない。"},
  "home-024": {"id":"home-024","label":"中央広場の乗り換え","title":"地下のリフトはどちら？","paragraphs":[{"speaker":"語り","text":"扉が開きます。食堂の明かりと、荷車の輪が石を打つ音。広場の真ん中の大きな石には、数字がひとつ。「0」です。","tag":""},{"speaker":"ターミナルの係員","text":"「地下の街道へおいでなら、あちらのゲート行きリフトですよ」","tag":""},{"speaker":"ターミナルの係員","text":"「ポートは船の発着場で、今日はもう閉まっています。ゲートは下です」","tag":"船やポートを尋ねられたら"},{"speaker":"ターミナルの係員","text":"「そういや半月ほど前、バカみたいに重い大剣を背負った無口な男がここを降りたよ。浅層を素通りして奥へ抜ける隊商に混じって行ったな。――ピンピンしてたぜ」","tag":"ロラン向け（半月前の目撃・2行）"},{"speaker":"一行へ","text":"広場でもう少し見ていきますか、それとも下のリフトに乗りますか？","tag":""}],"pause":"乗ったらゲートへ。中央広場と地上の西広場を混同しない。ガルドは第一話で絶対に死なせず、決着もつけない。"},
  "road-A": {"id":"road-A","label":"アルデン大街道","title":"ゲートを背に","paragraphs":[{"speaker":"語り","text":"ゲートを背にすると、両側の光苔に縁取られた広い道が続きます。地上へ向かう人と何度もすれ違います。皆さんの前には、迷宮へ向かう道が開いています。","tag":""},{"speaker":"一行へ","text":"先頭を歩くのはどなたですか？　ここからの道で、何に出会うでしょう。","tag":""}],"pause":"往路AのD100を一度だけ。一度選んだ結果の初手と裁定は遭遇カードを使う。"},
  "road-B": {"id":"road-B","label":"六十五番への分岐","title":"人の列がほどける","paragraphs":[{"speaker":"語り","text":"三番の大きな道から六十五番へ折れると、足音がひとつ、またひとつ遠のきます。振り返ると、今曲がった角の向こうを、まだ何人もの灯りが横切っていきます。","tag":""},{"speaker":"一行へ","text":"この区間の道を確かめながら進むのは、どなたですか？","tag":""}],"pause":"往路Bを一度。Cの結果を前倒ししない。"},
  "road-C": {"id":"road-C","label":"街道の外縁","title":"短い踏み分け道","paragraphs":[{"speaker":"語り","text":"レムナ谷を過ぎると、整えられた道の脇に、生の岩肌が広がってきます。坂を下った先、ゲートの方へと折り返す細い踏み分け道があります。","tag":""},{"speaker":"一行へ","text":"メモと見比べますか？　どちらへ足を向けますか？","tag":""}],"pause":"往路Cを一度。S34はDM用の台帳番号。曲がり角の数で道を決めない。"},
  "cave-entry": {"id":"cave-entry","label":"洞窟の入口","title":"声が近くなる","paragraphs":[{"speaker":"語り","text":"踏み分け道が岩の口へ吸い込まれていきます。中から返ってくるのは、歩くたびに一つずつ近くなる、自分たちの靴音です。","tag":""},{"speaker":"一行へ","text":"先へ進む前に、灯りを誰が持つか、どんな順番で入るかを教えてください。","tag":""}],"pause":"光源・暗視と隊列を確認したら接近通路へ。まだ狼を見たことにしない。"},
  "cave-passage": {"id":"cave-passage","label":"接近通路","title":"足を止める余地","paragraphs":[{"speaker":"語り","text":"通路はひと折れして、その先が見えません。岩床が湿って、空気に獣の臭いが混じっています。","tag":""},{"speaker":"語り","text":"獣の荒い息の奥から、いつもの寂しい死者の残響とは違う「チィィ……」と澄んだ高音の共鳴がかすかに響いています。","tag":"オリバ向け（戦闘前の知覚・判定不要）"},{"speaker":"一行へ","text":"そのまま角を回りますか？　それとも、手前で何か確かめますか？","tag":""}],"pause":"手掛かりを調べたら該当する骨・擦過痕・窪みの台詞へ。調べる前に結果を読まない。戦闘ギミックは追加しない。"},
  "wolf-hall": {"id":"wolf-hall","label":"広間を見渡す","title":"岩柱の陰","paragraphs":[{"speaker":"語り","text":"通路の先で、壁が両側に遠のきます。広間の床から何本も岩柱が立っていて、柱の向こうはここからでは見通せません。","tag":""},{"speaker":"一行へ","text":"どこから、どんなふうに様子をうかがいますか？","tag":""}],"pause":"位置と明かりを確認。実際に姿を捉えたら巨狼を映す。気づかず通り抜けたら「湖への道」へ。"},
  "wolf-seen": {"id":"wolf-seen","label":"巨狼の広間","title":"岩柱の向こう","paragraphs":[{"speaker":"語り","text":"通路の先に、岩柱が何本も立つ広間があります。その間に、大きな毛の背中。こちらの灯りが届く範囲を、ひとまわり重い影が占めています。","tag":""},{"speaker":"語り","text":"巨狼は腹を冷たい床につけています。まだこちらを見てはいません。","tag":"慎重に見つけ、まだ気づかれていない場合"},{"speaker":"語り","text":"既にこちらを向いています。肩の毛を立て、喉の奥でぐうっと唸りました。","tag":"隠れておらず、既に見つかった場合"},{"speaker":"語り","text":"岩柱1に刻まれた深い真一文字の大剣斬跡と、巨狼の左肩に残る古い一閃の傷跡。止めを刺さず突進だけを押し戻した、兄弟子ガルドの太刀筋だと一目で分かります。","tag":"ロラン向け（戦闘前の発見・判定不要）"},{"speaker":"語り","text":"巨狼の咽せの奥から、いつもの寂しい死者の残響とは違う「チィィ……」と澄んだ高音の共鳴音が腹の魔石から響き、洞窟のさらに奥（Z6）へ呼応していることに気づきます。","tag":"オリバ向け（戦闘前の知覚・判定不要）"},{"speaker":"一行へ","text":"今どこにいますか。誰が、何をしますか？","tag":""}],"pause":"二つの状態は択一。視線・光源・音・匂いを確かめ、戦闘を先に開始しない。戦闘中の専用技・リアクション封じ等は入れない。"},
  "wolf-combat": {"id":"wolf-combat","label":"緊張が切れる","title":"手番の始まり","paragraphs":[{"speaker":"語り","text":"狼の足が岩床を掻きます。さっきまで間を隔てていた岩柱が、今度は距離と身を隠す場所の目印になります。","tag":""},{"speaker":"語り","text":"巨狼が低く身を沈め、後ろ足で岩床を強く掻いて一直線に睨みます。","tag":"突進（直線20ft）を狙う前の構え予告"},{"speaker":"一行へ","text":"それぞれ今いる場所を確かめましょう。行動の順を決めます。","tag":""}],"note":"北西岩棚+2.5m：飛び降り落下0ダメ・登攀移動2倍か〈運動〉DC10・縁半遮蔽。狼は岩棚とZ4に入れない（#190）ため岩柱1〜3の陰へ《荒ぶる足取り》で動く。","pause":"実際に戦闘になった場合だけ。撤退・交渉・治療への転換も宣言に応じて扱う。"},
  "wolf-wounded": {"id":"wolf-wounded","label":"巨狼の異変","title":"喉から響く音","paragraphs":[{"speaker":"語り","text":"巨狼は大きく咳き込み、苦しそうに喉を鳴らします。","tag":""},{"speaker":"一行へ","text":"その様子を見て、何か試しますか？","tag":""}],"pause":"HPが半分以下になった時の一言。魔石を先に明かさない。戦意も命中も変えない。"},
  "wolf-spit": {"id":"wolf-spit","label":"不屈の吐き出し","title":"岩床に落ちたもの","paragraphs":[{"speaker":"語り","text":"巨狼がよろめき、激しく咳き込みます。ゴトン、と硬いものが岩床に落ちました。","tag":""},{"speaker":"語り","text":"そこには、胃液と粘液にまみれた鶏卵ほどの汚れた塊が転がっています。","tag":"足元まで見えるなら"},{"speaker":"語り","text":"一見ただの汚い塊ですが、鑑定士の目を持つオリバだけは、粘液の下に魔石特有の整った輪郭があると気づきます。","tag":"オリバが石に目を留めたら（知覚／捜査／宝石細工師道具 DC10・有利）"},{"speaker":"語り","text":"ただの胃石にしては不自然なほど輪郭が整っていて、思わず布で拭いて確かめたくなります。","tag":"上記判定に失敗しても（見逃し防止）"},{"speaker":"語り","text":"粘液を拭い取ると、鶏卵ほどの暗い青い石が現れます。表面に牙傷はありますが核は無傷。松明やランタン、ライトの光に翳しても、石はまったく光りません。","tag":"汚れを拭ったら"},{"speaker":"一行へ","text":"狼は北東の裂け目の手前で一瞬だけ足を止め、こちらを振り返ります。追撃しますか？　それとも見逃して、足元の石を確かめますか？","tag":""}],"pause":"裂け目まで約20.6ftのため標準進行は手前（または岩柱2の陰）で1拍止める。リアクションの残りと追撃を確認。拾った人がいれば取得を記録する。内部仮称「月の石／月光石」「九聖獣」は口に出さない。"},
  "wolf-treated": {"id":"wolf-treated","label":"戦わず異物を取り出す","title":"大きな息","paragraphs":[{"speaker":"語り","text":"大きな体が一度、ぶるりと震えます。胃液と粘液にまみれた鶏卵ほどの硬い塊が岩床に転がりました。喉を鳴らしていた狼が、今度は深く息を吸います。","tag":""},{"speaker":"語り","text":"身を起こした狼は岩の裂け目へと姿を消しました。","tag":"実際に立ち去ったら"},{"speaker":"語り","text":"一見ただの汚い塊ですが、鑑定士の目を持つオリバだけは、粘液の下に魔石特有の整った輪郭があると気づきます。","tag":"オリバが石に目を留めたら（知覚／捜査／宝石細工師道具 DC10・有利）"},{"speaker":"語り","text":"ただの胃石にしては不自然なほど輪郭が整っていて、思わず布で拭いて確かめたくなります。","tag":"上記判定に失敗しても（見逃し防止）"},{"speaker":"語り","text":"粘液を拭い取ると、鶏卵ほどの暗い青い石が現れます。松明やランタン、ライトの光に翳しても、石はまったく光りません。","tag":"汚れを拭ったら"}],"pause":"危険が去ったことと、誰が石を拾ったかは別々に確認する。懐いたことにしない。内部仮称「月の石／月光石」「九聖獣」は口に出さない。"},
  "wolf-passed": {"id":"wolf-passed","label":"戦わず抜けたら","title":"奥へ続く道","paragraphs":[{"speaker":"語り","text":"岩柱の間を抜けると、さらに奥へと続く通路があります。巨狼の縄張りと抜け道を無傷で押さえました。タッカーが欲しがっていた道と地図の情報としても、文句なしの成果です。","tag":""},{"speaker":"一行へ","text":"この先へ進みますか？","tag":""}],"pause":"帰りに危険が残りそうなら場所をメモする。倒したことにしない。"},
  "wolf-fallen": {"id":"wolf-fallen","label":"巨狼を倒したら","title":"岩柱の間","paragraphs":[{"speaker":"語り","text":"巨狼の大きな体が、岩の上で動かなくなります。","tag":""},{"speaker":"一行へ","text":"まず何を確かめますか？","tag":""}],"pause":"攻撃をやめて安全を確認したら戦闘を終える。即死なら吐き出しを読まない。吐き出し済みなら足元の暗い青い石の取得を別に記録する。"},
  "wolf-withdraw": {"id":"wolf-withdraw","label":"接近通路に退いたら","title":"広間の外","paragraphs":[{"speaker":"語り","text":"狼は君たちを睨みつけていますが、広間の外へ積極的に追ってくる様子はありません。","tag":""},{"speaker":"一行へ","text":"ここで態勢を立て直しますか？　それとも、街に戻りますか？","tag":""}],"pause":"攻撃をやめて広間Cから通路Bへ離れた場合。救助、機会攻撃、死亡セーヴは広間内で処理。再挑戦でも残りHP・消耗・時計を引き継ぐ。"},
  "rescue-entry": {"id":"rescue-entry","label":"救援・一撃離脱","title":"広間に響く声","paragraphs":[{"speaker":"リヴ","text":"「……下がって」","tag":""},{"speaker":"語り","text":"岩を踏む重い足音。黒鉄の鎧をまとった剣士が、巨狼との間に割って入ります。","tag":""},{"speaker":"語り","text":"刀身に青い光を宿した大剣の一閃。圧倒的な力量差を悟った巨狼は身をひるがえし、北東の裂け目へと逃げ込みました。","tag":""},{"speaker":"リヴ","text":"「もう戻らないわ」","tag":""},{"speaker":"リヴ","text":"「……その重心のかけ方、少し前に門を降りた大剣の男に似ているわね。――無事だったわよ、彼。もっと奥へ降りていった」","tag":"ロラン向け（救援時のみ）"}],"pause":"ロールなしで戦闘終了。吐き出しがなければ魔石なし。死亡からの時間と、HP0の生存者の手番を止めずに確認する。"},
  "rescue-care": {"id":"rescue-care","label":"救援・救命","title":"誰に何を使う？","paragraphs":[{"speaker":"リヴ","text":"「立てる？　無理なら、そのままにしていて」","tag":""},{"speaker":"リヴ","text":"「気にしないで。いつか、君たちが誰かを助けてあげればいい」","tag":"費用を聞かれたら"}],"pause":"待てない人から手当てする。蘇生は一人だけ、死亡から1分以内に触れ、本人が望んだ時だけ。死亡が複数なら地上へ搬送し相談。"},
  "rescue-choice": {"id":"rescue-choice","label":"救援・一行の返事","title":"ラウルの昔の仲間","paragraphs":[{"speaker":"リヴ","text":"「ラウルに頼まれて来たの」","tag":""},{"speaker":"リヴ","text":"「……無事でよかった」","tag":"全員の無事を確認できたら"},{"speaker":"リヴ","text":"「街に戻るなら、途中まで送る。どうする？」","tag":""}],"pause":"返事を待つ。搬送が必要なら手段を先に相談する。花の所在や開き方を教えない。湖へ同行させない。"},
  "rescue-continue": {"id":"rescue-continue","label":"救援・探索を続ける","title":"剣士との別れ","paragraphs":[{"speaker":"リヴ","text":"「……まだ行くのね。分かった、止めないわ。同業者だもの」","tag":""},{"speaker":"リヴ","text":"「私は逃げた狼を追っておく。街道に降りてこないようにね。……よい冒険を」","tag":""}],"pause":"先に移動の可否と搬送の手配を確認。別れてから湖への通路を映す。"},
  "rescue-return": {"id":"rescue-return","label":"救援・引き返す","title":"街道までの同行","paragraphs":[{"speaker":"語り","text":"剣士は大剣を納めると、来た方へ向き直りました。","tag":""},{"speaker":"一行へ","text":"誰が誰を支えますか？　ここで持って帰るものを確かめましょう。","tag":""}],"pause":"送るのは安全な街道の合流点まで。その後リヴは狼を追う。搬送が必要なら地上で蘇生手段を相談する。"},
  "rescue-transport": {"id":"rescue-transport","label":"救援・行動できる人がいない","title":"地上での相談","paragraphs":[{"speaker":"語り","text":"剣士は大剣を納めると、一人ずつ、様子を確かめていきます。","tag":""},{"speaker":"卓外","text":"「ここでいったん区切って、街まで皆を運ぶ段取りと、地上で何ができるかを一緒に相談しましょう」","tag":""}],"pause":"全員搬送か安定化のみ。まだ回復できるなら処置に戻る。移動、目覚め、蘇生を勝手に成立させない。相談後は面会なしで区切れる。"},
  "cave-exit": {"id":"cave-exit","label":"湖への通路","title":"足音の先に","paragraphs":[{"speaker":"語り","text":"岩と岩の間の細い道を進むと、自分たちの足音に交じって、ずっと広い場所から返る響きが聞こえてきます。","tag":""},{"speaker":"一行へ","text":"通り抜けますか？　それとも、少し手前で待ちますか？","tag":""}],"pause":"実際に通れるようになってから読む。次の絵の花を先に見せない。"},
  "lake-010": {"id":"lake-010","label":"湖の全景","title":"水際で立ち止まる","paragraphs":[{"speaker":"語り","text":"狭い岩の間を抜けると、足音の響きが変わります。目の前には暗がりの奥まで続く湖。ずっと高い天井の裂け目から月の光が差し、水面を照らしています。","tag":""},{"speaker":"語り","text":"ここから見える岸には、白い花は見当たりません。","tag":""},{"speaker":"語り","text":"懐の暗い青い石がかすかに震え、オリバの耳にだけ、かすれた囁きが届きます。「光を、光あれ」――問いかけても、それ以上の返事はありません。","tag":"青い石を持つオリバ向け（花謎解き中 010〜010b・第1段階・一方通行／会話不可）"},{"speaker":"語り","text":"裂け目から差す本物の月光へ翳すと、青い石が光を吸い込み、手元だけに静かで淡い銀白色の光を宿します。オリバの耳にだけ、安堵したような囁きがもう一度だけ届きます。「光だ、あぁ暖かい光だ」","tag":"青い石を本物の月光に翳したら（第2段階・一方通行／会話不可）"},{"speaker":"一行へ","text":"さて、どこから調べますか？","tag":""}],"pause":"十分に見回せる位置で。休む・引き返す選択を認め、紙地図や遠い岸の答えを出さない。囁きは両方とも一方通行（会話不可）。石の光は手元だけの淡い銀白色（湖全体は照らさず、台座もなし）。内部仮称「月の石／月光石」「九聖獣」は口に出さない。"},
  "lake-011a": {"id":"lake-011a","label":"平たい岩","title":"暗い岸を調べる","paragraphs":[{"speaker":"語り","text":"平たい岩の向こうに、うつむいた草がまとまって生えています。薄暗いその場所に、白く開いたものはありません。","tag":""},{"speaker":"語り","text":"近くで見ると、茎は折れていません。ぎざぎざした葉の間に、大きな蕾と、もっと小さな粒の房があります。","tag":"手に取れるほど近くで調べたら"},{"speaker":"一行へ","text":"何を覚えておきますか？","tag":""}],"pause":"見た目の理由を答えない。暗視だけなら色は断定しない。"},
  "lake-011b": {"id":"lake-011b","label":"最初の一輪","title":"星を重ねた白い花","paragraphs":[{"speaker":"語り","text":"水際の岩のそばに、小さな白い花が一輪。尖った花びらが、二つの星を重ねたように開いています。中心には金色の粒が集まっています。","tag":""},{"speaker":"一行へ","text":"摘みますか。それとも、咲いていた場所をもう少し見ますか？","tag":""}],"pause":"視界・照明に応じて色を調整。十分に探せば無判定。実際に塔で標本を見た人にだけ、形が一致すると伝える。"},
  "lake-011": {"id":"lake-011","label":"同じ岩の再訪","title":"さっき無かった一輪","paragraphs":[{"speaker":"語り","text":"平たい岩のそばに、白い花が一輪見えます。","tag":""},{"speaker":"一行へ","text":"前にここを見たときと、何を見比べますか？","tag":"さっき調べた岩に戻ってきたら"}],"pause":"初回に見た状態を肯定する。開く瞬間を見ていない人には、その原因まで伝えない。"},
  "lake-010b": {"id":"lake-010b","label":"湖の光の位置","title":"岸を見渡す","paragraphs":[{"speaker":"語り","text":"顔を上げて湖を見渡すと、岩に映る影の縁が、さっき見た位置から少しずれています。水面の明るい所も、岸の方へ寄っています。","tag":""},{"speaker":"語り","text":"懐の暗い青い石が小さく震え、オリバの耳にだけ、かすれた囁きが届きます。「光を、光あれ」――問いかけても、それ以上の返事はありません。","tag":"青い石を持つオリバ向け（第1段階・未再生時・一方通行／会話不可）"},{"speaker":"語り","text":"裂け目の本物の月光へ石を翳すと、手元だけに静かで淡い銀白色の光が宿り、オリバの耳にだけ安堵したような囁きがもう一度だけ届きます。「光だ、あぁ暖かい光だ」","tag":"青い石を本物の月光に翳したら（第2段階・一方通行／会話不可）"},{"speaker":"一行へ","text":"ほかの株も、今どこに光が届いているか見ますか？","tag":""}],"pause":"仮説が出たら確かめ方を聞く。分かった事実に追加の判定を求めない。囁きは一方通行（会話不可）。石の光は手元だけ（湖全体は照らさず、台座もなし）。石を持たない一行は鏡・盾の反射や自然開花でそのまま進める。"},
  "lake-011c": {"id":"lake-011c","label":"十輪ほどの群れ","title":"どう包む？","paragraphs":[{"speaker":"語り","text":"足元の葉をかき分けると、一輪、また一輪。手の届く所に、開いた白い花が十輪ほどまとまって咲いています。その向こう、影の中の蕾はまだ閉じています。","tag":""},{"speaker":"語り","text":"光が届いた岸辺の一角には、お便り用に摘んでも自分たちの分までいくつか持ち帰れる余裕があります。","tag":""},{"speaker":"一行へ","text":"どの花を摘み、どんなふうに持ち帰りますか？","tag":""}],"pause":"生花・蕾・散った花びらを区別。数はその場で摘んだ分だけ。S1成熟群落とは分け、一面の群落には増やさない。一段落したら水面の異変へ（青い石があればオリバの手のひらで音もなく震え出す→水面の輪→20秒即応→A10無修正）。"},
  "lake-012": {"id":"lake-012","label":"蕾を観察する","title":"平たい岩の陰","paragraphs":[{"speaker":"語り","text":"平たい岩の際に、閉じた蕾があります。葉の上を照らす光は、まだ蕾に届いていません。","tag":""},{"speaker":"語り","text":"月光を宿した青い石を手元から蕾へ向けると、淡い銀白色の光がうつむいた蕾の縁にそっと届きます。","tag":"青い石の光を影の蕾へ向けたら（012b→013へ）"},{"speaker":"一行へ","text":"ここで少し待ちますか？　何を見ていましょう？","tag":""}],"pause":"待てば必要な時間を短く進める。青い石がなくても鏡・盾の反射や自然開花で開く。帰る人を引き留めない。"},
  "lake-012b": {"id":"lake-012b","label":"月光の縁","title":"光が触れる直前","paragraphs":[{"speaker":"語り","text":"岩から落ちる影が、少しずつ細ります。蕾のすぐ横まで、淡い月の光が届きます。","tag":""},{"speaker":"語り","text":"オリバの手元から伸びた淡い銀白色の光が、影の中の蕾の縁に静かに触れます。","tag":"青い石の光を向けている場合"},{"speaker":"一行へ","text":"何かしますか、それともそのまま見ていますか？","tag":""}],"pause":"今の絵ではまだ開花を告げない。予想したことと実際に見たことを分ける。"},
  "lake-013": {"id":"lake-013","label":"開花の近景","title":"二重の星が開く","paragraphs":[{"speaker":"語り","text":"狙いどおりです。差し込んだ月の光に触れた瞬間、うつむいていた蕾がゆっくり起き上がり、白い二重の星形に開きます。","tag":"青い石の光・鏡や盾の反射・蕾の移動で自力開花させた場合"},{"speaker":"語り","text":"岩に落ちていた影が少しずつずれていきます。やがて月光の縁が蕾に触れると、ひとりでに茎が起き上がり、白い花が静かに開きます。","tag":"待機・観察で自然に開花した場合"},{"speaker":"語り","text":"尖った白い花びらが、星を二つ重ねた形に広がっています。","tag":""},{"speaker":"語り","text":"月光が蕾に触れた瞬間、手元の魔石――あるいは湖畔の澄んだ気配が、いつもの寂しい死者の断片ではない柔らかな和音でかすかに共鳴します。","tag":"オリバ向け（月光の共鳴）"},{"speaker":"一行へ","text":"しばらく眺めますか？　それとも、花を摘みますか？","tag":""}],"pause":"自分で光っている花とは描かない。青い石の光・鏡や盾の反射・自然開花とも追加GPなし（#191）。その瞬間を見ていないなら、開いた後の形だけ伝える。"},
  "lake-shadow": {"id":"lake-shadow","label":"水面に変化","title":"影が横切る","paragraphs":[{"speaker":"語り","text":"採集を終えて岸が静まったころ、オリバの手のひらで青い石が音もなく震え出します。","tag":"青い石を持つオリバ向け（鯨の呼水）"},{"speaker":"語り","text":"岸が静まった、その時です。水面に輪が広がります。月の光の届く水の下を、大きな黒い影が横切りました。","tag":""},{"speaker":"一行へ","text":"今、どこから水面を見ていますか？","tag":""}],"pause":"台本進行では合図に合わせて遠鳴りを一度。青い石があれば手のひらの静かな震え→水面の輪→20秒即応→A10（81.25秒・無修正）へ自然につなぐ。石がなくても水面の輪から通常どおり入る。まだ20秒を始めない。実際に見聞きできる方向と、岸から退ける場所を明示する。"},
  "whale-approach": {"id":"whale-approach","label":"低空からの接近","title":"とっさの一手","paragraphs":[{"speaker":"語り","text":"水面が盛り上がり、大きな頭が浮かびます。鯨のような体を伝って湖へ水が流れ落ちるのに、体の方は沈みません。空を泳ぎながら、こちらの岸へ迫ってきます。","tag":""},{"speaker":"語り","text":"水際を越えたら、ちょうどあなたのいる方へ来そうです。","tag":"水際の観察地点Vで"},{"speaker":"語り","text":"そちらからは、岸の横手を通り過ぎるように見えます。","tag":"採集地点Cから見えるなら"},{"speaker":"一行へ","text":"今から二十秒。とっさに何をするか、決めてください。ダイスは、まだ振りません。","tag":""}],"pause":"接近時の仮目安はVで56ft、Cで198ft。実際の位置・高さ・視界・退路を確認後に一度だけ開始。質問で止め、無宣言を罰しない。"},
  "whale-resolve": {"id":"whale-resolve","label":"宣言の解決","title":"とっさの一手を拾う","paragraphs":[{"speaker":"語り","text":"頭から背中へ、水が筋を引いて流れ落ちます。ひれがゆっくりと空をかきます。","tag":"見る・記録する"},{"speaker":"一行へ","text":"どこまで下がりますか？　そこからも見ていたいですか？","tag":"退く・岩陰に隠れる"},{"speaker":"語り","text":"大粒のしずくが、ぱたぱたと落ちてきます。それで傷を負うことはありません。","tag":"盾・花をかばう・飛沫が届いたら"},{"speaker":"一行へ","text":"届くかどうか、まず、あなたの立っているところと狙う位置を確かめましょう。","tag":"射撃・呪文・触れる"},{"speaker":"一行へ","text":"そこから手を離すと落ちるかもしれません。どこから、どうやって飛び移りますか？","tag":"しがみつく・飛び乗る"}],"note":"見る、盾を構える、花を守る、普通に退くなら判定不要。距離や順番が効くときは全員と鯨のイニシアチブ。宣言順で解決しない。","pause":"通過と散布が成立して見えるならA、視界外ならB。成立しなければCかD。効果・追跡・騎乗を先に解決。映像は任意。"},
  "whale-A": {"id":"whale-A","label":"直接目撃","title":"上映への一言","paragraphs":[{"speaker":"語り","text":"鯨は頭を持ち上げ、岸の上を通り過ぎます。水滴が落ち、その大きな体が、月の光の方へ向かっていきます。","tag":""},{"speaker":"語り","text":"月光と鯨の遠鳴りに、手元の魔石（または湖畔の気配）が「寂しい死者の断片」ではない澄み渡る和音で共鳴します。――五十年前、摩天楼に笑い飛ばされたお前の耳は、間違っていなかった。","tag":"オリバ向け（余韻・2行）"}],"pause":"宣言結果を先に処理。実際に観察可能だった時だけAへつなぐ。"},
  "whale-B": {"id":"whale-B","label":"画面の視点を変える","title":"上映への一言","paragraphs":[{"speaker":"語り","text":"ここからは、皆さんのいる場所を少し離れます。あの湖では、こんな光景が広がっていました。","tag":""}],"pause":"場面は成立したがPCは視界外。映像を見たPLと目撃したPCを区別。"},
  "whale-C": {"id":"whale-C","label":"現在の湖で上映しない","title":"工房に話を預ける","paragraphs":[{"speaker":"一行へ","text":"ここで見聞きしたところまでを確かめましょう。このあと、どうしますか？","tag":""}],"pause":"現在の現象が不成立ならここで再現しない。面会できた工房で、ラウルの過去の記憶としてのみ接続。"},
  "whale-D": {"id":"whale-D","label":"作中の目撃なし","title":"卓外へ分ける","paragraphs":[{"speaker":"一行へ","text":"ここまでが、皆さんが今回体験した出来事です。","tag":""},{"speaker":"卓外","text":"「今日とは別に、かつての湖の光景をお見せできます。ご覧になりますか？」","tag":"終了後、希望する人だけ"}],"pause":"面会なし・帰還不能を含む。映像を作中の報告や報酬にしない。"},
  "return-still": {"id":"return-still","label":"静かな湖","title":"言葉を挟まない間","paragraphs":[{"speaker":"語り","text":"……湖には、また静けさが戻ってきます。","tag":""},{"speaker":"語り","text":"さっき舞い上がった白い花びらが、ほんのいくつか、かすかな光を帯びたまま、皆さんの足元や肩にふわりと落ちてきました。","tag":"散布と視認があった場合のみ"},{"speaker":"一行へ","text":"今、それぞれのキャラクターはどんな表情をしていますか？　ここでもう少し過ごしますか、それとも帰る支度をしますか？","tag":""}],"note":"映像終了後は心の中で3秒無音（PLの自然な感嘆を優先し、タイトルコールは入れない）。","pause":"3秒無音で待つ。散布と視認のあった場合だけ微光の花びら1文を読む（未散布・視界外では読まない）。直後に報酬や精算の話を挟まない。タイトルコールは入れない。"},
  "return-away": {"id":"return-away","label":"帰還の相談","title":"今いる場所から","paragraphs":[{"speaker":"一行へ","text":"出発する前に、ここで確かめておきたいことはありますか？","tag":""},{"speaker":"一行へ","text":"戻るとしたら、どの道を通りますか？","tag":""}],"pause":"帰還を選ぶまでは待つ。湖に着いたこと、何かを目にしたこと、安全に戻れることを前提にしない。"},
  "return-road": {"id":"return-road","label":"行きと同じ道","title":"帰路を歩く","paragraphs":[{"speaker":"一行へ","text":"帰りは、ここまで通ってきた道を戻りますか？","tag":""},{"speaker":"語り","text":"行きに目印にした岩や分かれ道が、今度は道の反対側に見えます。やがて整備された街道に戻り、前方に人の行き交う灯りが見えてきます。","tag":"実際に安全が確認できた部分だけ"}],"pause":"往路の未解決の危険を先に確認。既知の安全な街道でD100を振り直さない。"},
  "return-gate": {"id":"return-gate","label":"GATEに戻る","title":"見覚えのある分かれ道","paragraphs":[{"speaker":"語り","text":"しばらく歩くと、地下探索の出発点だったゲートに戻ってきました。行きに見た二本の道が、今度は後ろへ延びています。","tag":""},{"speaker":"一行へ","text":"ここから、そのまま地上へ戻りますか？","tag":""}],"pause":"寄り道や休憩の宣言を待つ。HOMEは復路無料。作中の時刻と最終便の状況を確かめる。"},
  "return-lift": {"id":"return-lift","label":"地下の乗り場","title":"地上へ","paragraphs":[{"speaker":"語り","text":"広場の向こうに、見覚えのあるリフトの扉があります。","tag":""},{"speaker":"語り","text":"皆さんが乗り込むと、扉が閉まります。リフトはゆっくりと上昇し、やがて停止します。","tag":"乗り込むことを選んだら"}],"pause":"最終便は22時。逃していれば「二人の迎え」。日中なら昼の西広場を選ぶ。行き先を聞くまで移動を決めない。"},
  "return-day": {"id":"return-day","label":"昼の帰着","title":"西の広場で","paragraphs":[{"speaker":"語り","text":"リフトの扉の向こうに、西の広場の明るさが戻ってきました。","tag":""},{"speaker":"語り","text":"街の空気に触れると、懐の青い石から震えも光もすっと消えています。オリバがそっと意識を向けてみても、もう二度と囁きは返ってきません。","tag":"青い石を持ち帰ったオリバ向け（静かな幕引き）"},{"speaker":"一行へ","text":"地上で、まずどこへ向かいますか？","tag":""}],"pause":"夜の描写や待っていた人を決めつけない。ベルと合流できた時だけ手渡しを確認する。石は願いを果たし鯨と共に去った静かな終息。"},
  "return-late": {"id":"return-late","label":"最終便のあと","title":"二人の迎え","paragraphs":[{"speaker":"語り","text":"最終便の時刻は過ぎています。けれど、向こうから近づいて来る灯りが二つ。見覚えのある二人が手を振っています。","tag":""},{"speaker":"ベル","text":"「あっ、皆さん！　よかった、会えました！」","tag":""},{"speaker":"タッカー","text":"「さあ、今夜のうちに上へ戻ろう。話はあとでも聞けるからね」","tag":""}],"pause":"22時の便を逃した時だけ。迎えはベルとタッカー。その夜に帰還。塔へは翌朝でも正直に報告すれば履行、買付も後日にできる。"},
  "return-late-exit": {"id":"return-late-exit","label":"夜間便の到着","title":"西の広場へ","paragraphs":[{"speaker":"語り","text":"リフトが止まり、扉が開きます。夜の広場の灯りが見えてきました。","tag":""},{"speaker":"ベル","text":"「ここまで来たら、もう地上です。少し休んで行きませんか？」","tag":""},{"speaker":"語り","text":"街の夜気に触れると、懐の青い石から震えも光もすっと消えています。オリバがそっと意識を向けてみても、もう二度と囁きは返ってきません。","tag":"青い石を持ち帰ったオリバ向け（静かな幕引き）"}],"pause":"ベルとタッカーは一緒に戻ってきた。もう一度出迎えない。報告と精算は翌日に回せる。石は願いを果たし鯨と共に去った静かな終息。"},
  "bell-none": {"id":"bell-none","label":"ベルへの返事","title":"花なしで帰還","paragraphs":[{"speaker":"ベル","text":"「皆さんが無事でよかったです」","tag":"無事を確かめてから"},{"speaker":"ベル","text":"「……その傷、どうしたんですか？」","tag":"実際に傷が見えたら"},{"speaker":"ベル","text":"「ラウルさんのところ、一緒に行きませんか？」","tag":""}],"pause":"責めない。無事を喜べる状況か先に確かめる。花の報酬は0GP。経路などの情報は別に扱う。"},
  "bell-kept": {"id":"bell-kept","label":"ベルへの返事","title":"渡さないと伝えたら","paragraphs":[{"speaker":"ベル","text":"「……そうですか。分かりました。今回は仕方ないですね」","tag":""},{"speaker":"ベル","text":"「ラウルさんのところ、一緒に行きませんか？」","tag":"それでも面会を勧めるなら"}],"pause":"引き留めない。知らない事情を追及しない。報酬は0GP。前渡しがあれば精算方法を相談する。"},
  "bell-partial": {"id":"bell-partial","label":"ベルへの返事","title":"使える花が少し","paragraphs":[{"speaker":"ベル","text":"「わっ、採ってきてくださったんですね！　ありがとうございます！」","tag":""},{"speaker":"ベル","text":"「ラウルさんのところ、一緒に行きませんか？」","tag":""},{"speaker":"ベル","text":"「分かりました！　お花は私からしっかりお届けしておきますね！」","tag":"面会せず、ベルに預けたら"}],"pause":"生花は便りに優先。一行に5GP。余剰を決めつけない。"},
  "bell-delivered": {"id":"bell-delivered","label":"ベルへの返事","title":"花便りに十分","paragraphs":[{"speaker":"ベル","text":"「……空雪花！　採れたんですね！」","tag":""},{"speaker":"ベル","text":"「ラウルさんのところ、一緒に行きませんか？」","tag":""},{"speaker":"ベル","text":"「分かりました！　お花は私からしっかりお届けしておきますね！」","tag":"面会せず、ベルに預けたら"}],"pause":"十分な生花なら一行に10GP。余った花を譲るかは本人に聞く。"},
  "workshop-door": {"id":"workshop-door","label":"ラウルの工房","title":"三通の封筒","paragraphs":[{"speaker":"ラウル","text":"「おや、ベル。今日は何か届く予定だったかな？」","tag":""},{"speaker":"ベル","text":"「今日は、お手紙じゃないんです！」","tag":""},{"speaker":"ラウル","text":"「ラウルだ。どうぞ、入ってくれ」","tag":""},{"speaker":"語り","text":"革の前掛けの男が、扉から一歩退いて皆さんを招きます。作業机には、宛名の違う三通の封筒が並んでいます。","tag":""}],"pause":"実際に会うことを選んだ場合だけ。贈る人、話す人をPCに任せ、ない花を見せない。三通の封筒は青い封蝋（リヴ）・星紋の封蝋（星路教会の旧仲間）・翼帆の封蝋（竜骨亭の旧仲間）だが、裏事情はPCが尋ねない限り先出ししない。"},
  "workshop-receive": {"id":"workshop-receive","label":"花を渡す","title":"作業の手が止まる","paragraphs":[{"speaker":"ラウル","text":"「……空雪花？」","tag":""},{"speaker":"語り","text":"ラウルは花を見て、それから皆さんの顔を見ます。","tag":""},{"speaker":"ラウル","text":"「今年は花なしで送るつもりだったんだが……参ったな。ありがとう」","tag":""},{"speaker":"ラウル","text":"「昔、一緒に潜っていた連中にね。毎年、この花を添えて便りを送っているんだ」","tag":""},{"speaker":"ラウル","text":"「……おい、まさか俺がまだガキの頃から街で石を見てる“四つ目”の旦那じゃないだろうな？　大先輩が若い連中と潜ってくれて嬉しいよ」","tag":"オリバ向け（130歳×ラウル58歳）"}],"pause":"生花を実際に渡した時のみ。花を持たない、または譲らないPCに言わせない。"},
  "workshop-partial": {"id":"workshop-partial","label":"一輪でも","title":"届けた花を見て","paragraphs":[{"speaker":"ラウル","text":"「おっ、ちゃんと届けてくれたのか。ありがとうな」","tag":""},{"speaker":"ラウル","text":"「昔、一緒に潜っていた連中にね。毎年、この花を添えて便りを送っているんだ」","tag":""},{"speaker":"ラウル","text":"「……おい、まさか俺がまだガキの頃から街で石を見てる“四つ目”の旦那じゃないだろうな？　大先輩が若い連中と潜ってくれて嬉しいよ」","tag":"オリバ向け（130歳×ラウル58歳）"}],"pause":"花はまず手紙に。余剰のない人には紙のカードを使う。"},
  "workshop-none": {"id":"workshop-none","label":"花なしで訪ねたら","title":"手紙は送れる","paragraphs":[{"speaker":"ラウル","text":"「わざわざ私のために行ってくれたんだな。ありがとう」","tag":"実際に花を探しに行ったと聞いたら"},{"speaker":"ラウル","text":"「今年は花なしだな。まあ、手紙は送れるさ」","tag":""}],"pause":"試みへの感謝。先に聞いた範囲で話し、紙のカードは任意。"},
  "workshop-empty": {"id":"workshop-empty","label":"花を渡さない場合","title":"足を運んだこと","paragraphs":[{"speaker":"ラウル","text":"「そうか。……話を聞かせてくれて、ありがとう」","tag":""}],"pause":"ベルの意思を尊重し、花を渡さない理由を深追いしない。昔話も紙のカードも任意。ここで挨拶をして精算してよい。"},
  "workshop-write": {"id":"workshop-write","label":"紙と花","title":"手紙に添えるもの","paragraphs":[{"speaker":"ラウル","text":"「……そうだ。ちょっと待っていてくれるかい？」","tag":""},{"speaker":"語り","text":"ラウルは作業台から厚紙を取り出し、角を揃えて丁寧に切ります。手元の小さな音だけが、しばらく工房に響きます。","tag":""},{"speaker":"ラウル","text":"「喧嘩別れじゃないさ。それぞれ自分の道を選んだだけだ。――離れていても、便りが途切れても、同じ空の下で元気にしてりゃそれでいい」","tag":"ロラン向け（ラウル＆ベル・反応強制なし）"},{"speaker":"ベル","text":"「……お手紙って、届かなくても、忘れたわけじゃないですからね」","tag":"ロラン向け（ラウル＆ベル・反応強制なし）"}],"pause":"あずかった余り花だけを紙帯で留める。余りがなければ紙だけ。押し花がその場ですぐできたとは言わない。ロランの反応や演技は強制しない。"},
  "workshop-gift": {"id":"workshop-gift","label":"手渡す","title":"よいお年を","paragraphs":[{"speaker":"ラウル","text":"「いつもは、昔の仲間に送るんだがね。今年は君たちにも」","tag":""},{"speaker":"ラウル","text":"「よいお年を」","tag":""},{"speaker":"ベル","text":"「また、お会いしましょうね！」","tag":""}],"pause":"渡すカードの実物に合わせる。読む間を置く。花がなければ試みへの感謝だけでもよい。"},
  "workshop-settle": {"id":"workshop-settle","label":"卓の精算","title":"実際に届けたもの","paragraphs":[{"speaker":"卓外","text":"最後に、今回持ち帰ったものと、どんな情報を誰に渡すかを確かめましょう。買い取ってほしいものだけ、教えてください。","tag":""},{"speaker":"卓外","text":"報酬の使い道の目安です。10GPで地図院の会員、25GPで登攀用具や酸・聖水、50GPで治癒のポーション、75GPでチェインメイル、100GPで余剰花を使った夜目薬の調合予約、200GPでスプリント鎧や上級治癒ポーションも視野に入ります。希望があればタッカーの紹介状も一通つけられますよ。","tag":"精算後の30秒ティーザー"}],"pause":"卓外の事務。前払い・現物を二重計上しない。ベルの花、タッカーの情報、実際に拾った暗い青い石の扱い（200GPで売却／記念品や第2話以降の加工素材として保管／任意で星路教会へ報告・返還も温かく迎えられる）を別々に確認し、はい／いいえをPCに任せる。"},
  "result-A92": {"id":"result-A92","label":"地下の釣り人","title":"竿を上げる","paragraphs":[{"speaker":"語り","text":"糸が、ぐんと引かれます。手繰り寄せると、小さな木の枠がひとつ。中は空っぽです。……よく見ると、枠の内側だけが濡れています。釣り人が「持っていくかい？」と笑います。","tag":"成功"},{"speaker":"語り","text":"一度だけ、手の中で竿がぐっとしなります。けれど、戻ってきた糸の先には、何もついていません。","tag":"失敗"}],"pause":"作中2分で一度だけ。工夫で無判定なら成功側へ。木枠を受け取るかは本人に聞く。"},
  "result-B38": {"id":"result-B38","label":"二枚の地図","title":"目印を照らし合わせる","paragraphs":[{"speaker":"測量者","text":"「この二股の岩と、足元の刻みか。……ああ、古い図でいうと、ここなんだ。助かったよ。君たちの観察として、名前を書いておいてもいいかな？」","tag":"成功"},{"speaker":"語り","text":"二枚を重ねても、古い図の目印がどれなのか、はっきりしません。新しい図の方では、今いる場所をちゃんと指せます。","tag":"失敗"}],"pause":"対応を指摘できたら無判定。正式登録ではない。"},
  "result-B58": {"id":"result-B58","label":"足跡の読み分け","title":"靴と爪の前後","paragraphs":[{"speaker":"語り","text":"しゃがんで横から見ると、靴底の溝を、小さな爪が切っています。先にここを通ったのは、靴を履いた方ですね。","tag":"成功"},{"speaker":"語り","text":"二つの跡が重なる所で、土が崩れています。どちらが先かまでは分かりませんが、それぞれが向かった方角はたどれます。","tag":"失敗"}],"pause":"初手は「靴跡と小さな爪跡が交差しています」。向きは無判定。新旧を調べる前に順序を明かさない。"},
  "result-B63": {"id":"result-B63","label":"二つの答え","title":"灯具を比べる","paragraphs":[{"speaker":"語り","text":"風の当たる方では、光が細かく揺れています。風を遮った方は、ほんの小さな揺れだけ。二人が同時に、手元の紙に書き込みます。","tag":"成功"},{"speaker":"語り","text":"同じように試したつもりでも、そのたびに揺れ方が少しずつ違います。どこまでが風のせいか、今のところは分かりません。","tag":"失敗"}],"pause":"実際に風を遮って比較できたら無判定。製品の性能は断定しない。"},
  "result-B81": {"id":"result-B81","label":"深さの違う水たまり","title":"中央を急いで渡る","paragraphs":[{"speaker":"語り","text":"靴の下に硬い手応えがあります。足場を外さず、向こう側まで渡れました。","tag":"成功"},{"speaker":"語り","text":"次の一歩が思ったより深く沈んで、ばしゃっと水が跳ねます。濡れましたが、向こう側へ抜けられます。","tag":"失敗"}],"pause":"乾いた端は無判定。中央を急いで失敗した場合だけ一行に1分。"},
  "result-B98": {"id":"result-B98","label":"荷運びの工具袋","title":"工具袋をどうするか","paragraphs":[{"speaker":"語り","text":"ラスト・モンスターです。鉄を好む生き物で、あの触角に触れられると、魔法のかかっていない金属の武器や鎧まで錆びるおそれがあります。","tag":"成功"},{"speaker":"語り","text":"名前までは思い出せませんが、あの触角がかすめた鉄くずが、目の前でぼろぼろに錆びていくのは見えます。","tag":"失敗"},{"speaker":"荷運び","text":"「それだ、その袋！　助かった、これで仕事を続けられるよ。よかったら、この松明を持っていってくれ」","tag":"回収"},{"speaker":"語り","text":"工具袋はまだ道端にあります。反対側には、あの生き物から十分に離れて通れる幅があります。","tag":"見送り"}],"pause":"成否は自然判定だけ。袋の回収、損害、戦闘を判定の成否で決めない。"},
  "result-C38": {"id":"result-C38","label":"巨大な脱皮殻","title":"裂け目を調べる","paragraphs":[{"speaker":"語り","text":"大きく裂けた所から奥をのぞいても、中は空っぽです。死骸というより、何かがここで脱ぎ捨てた殻のようです。","tag":"成功"},{"speaker":"語り","text":"裂け目も、その奥が空洞になっているのも分かります。それがどうしてこうなったのかは、まだ見分けがつきません。","tag":"失敗"}],"pause":"生き物の種類や現在地までは明かさない。"},
  "result-C44": {"id":"result-C44","label":"転がる水晶片","title":"透き通った小片","paragraphs":[{"speaker":"語り","text":"光を通してみると、見覚えのある形です。これは、ありふれた水晶ですね。","tag":"成功"},{"speaker":"語り","text":"光を通す、透き通った小さなかけらです。材質までは、ここでは見分けられません。","tag":"失敗"}],"pause":"記念に拾うだけなら判定不要。鑑定の成否で失わせない。"},
  "result-C56": {"id":"result-C56","label":"古い王国の痕跡","title":"岩の紋章","paragraphs":[{"speaker":"語り","text":"この輪郭に似た意匠を、セレド王国の頃のものに見た覚えがあります。これ自体が、その時代のものかどうかまでは分かりません。","tag":"成功"},{"speaker":"語り","text":"すり減った輪郭はたどれます。けれど、どの時代のものに似ているかまでは思い当たりません。","tag":"失敗"}],"pause":"形の写しは無判定。年代・用途・真贋を確定しない。"},
  "result-C79": {"id":"result-C79","label":"濡れた斜面","title":"中央を急いだ人へ","paragraphs":[{"speaker":"語り","text":"滑りかけた足が、岩のざらついた所で止まります。勢いを落とさず、そのまま渡り切れました。","tag":"成功"},{"speaker":"語り","text":"足がつるりと滑り、体を岩に打ちつけます。斜面の上で止まりましたが、起き上がるのに少しかかります。","tag":"失敗"}],"pause":"中央を急ぐ各人だけ。失敗者ごとに1d4打撃。一行の追加は何人失敗しても最大1分。端の迂回・安定策は別処理。"},
  "reply-A21": {"id":"reply-A21","label":"年越しの挨拶","title":"挨拶を返したら","paragraphs":[{"speaker":"帰還者","text":"「そっちは今からか！　じゃあ、もう一度言っとくよ。帰りも無事で、よいお年を！」","tag":""}],"pause":"すれ違いざまの一言で十分。"},
  "reply-A27": {"id":"reply-A27","label":"百年後のための道","title":"灯守に道を聞いたら","paragraphs":[{"speaker":"灯守","text":"「今いるのが、この太い三番な。ほら、ここで六十五番に折れる。……百年先にも誰かがここを通るんだと思うと、石一つだって、いい加減に据えられなくてな」","tag":""}],"pause":"図の上で分岐を示す。手伝いは求めない。"},
  "reply-A33": {"id":"reply-A33","label":"竜骨亭の船材","title":"荷を支えてくれたら","paragraphs":[{"speaker":"運搬人","text":"「そのまま、そのまま……よし、締まった！　手を貸してくれて助かったよ。これ、道中で使ってくれ」","tag":""},{"speaker":"語り","text":"荷車の脇から、松明を一本、抜いて渡してくれます。","tag":""}],"pause":"礼は一行に一本。船の航路や構造は決めない。"},
  "reply-A39": {"id":"reply-A39","label":"初めての地図","title":"地図の向きを教えたら","paragraphs":[{"speaker":"新人","text":"「あ、こっちか。……じゃあ、これが今通ってきた道で、この三番が、そこの道標の三番！　やっと足と地図がつながった」","tag":""}],"pause":"新人の紙を使う。PCの携行図はなくてもよい。"},
  "reply-A44": {"id":"reply-A44","label":"大遠征隊の契約","title":"遠征の支度を尋ねたら","paragraphs":[{"speaker":"隊長","text":"「モグラ商館が間に入ってくれた仕事でね。行き先？　街でもらう図は、そこまで届いちゃいないよ。日数を数えて食糧を積むだけで、ひと仕事だ」","tag":""}],"pause":"遠征の噂話まで。新しい仕事や地名を増やさない。"},
  "reply-A49": {"id":"reply-A49","label":"失われた星","title":"手帳に興味を示し、自分の旅を話したら","paragraphs":[{"speaker":"巡礼者","text":"「あなたにも探しているものがあるんですね。よろしければ、一つ。手帳を開くたびに、私が削ったものです」","tag":""},{"speaker":"語り","text":"手のひらに、小さな星の形をした木片がのっています。","tag":""}],"pause":"受け取るかは本人に。手帳と星の対応は巡礼者の推測。"},
  "reply-A54": {"id":"reply-A54","label":"ドラゴンボーンの歌","title":"歌に耳を傾けたら","paragraphs":[{"speaker":"語り","text":"低い声の最後の一音が、壁から戻ってきます。まだその音が消えないうちに、次の一節が、すっと重なります。","tag":""}],"pause":"一行が歌えば、その声も交えて一度だけ。"},
  "reply-A59": {"id":"reply-A59","label":"買い手のいない品","title":"大事にする理由を尋ねたら","paragraphs":[{"speaker":"帰還者","text":"「これを見つけた時、みんなで一斉にしゃがみ込んでさ。今でもこいつを見ると、その時の顔が浮かぶんだよ。……売れなくてよかったのかもな」","tag":""}],"pause":"記念品の話まで。用途や値段は分からない。"},
  "reply-A63": {"id":"reply-A63","label":"石を見る目","title":"二つの見本を比べたら","paragraphs":[{"speaker":"技師","text":"「まず、こいつで何をしたいかだ。中に何が混じってるか見て、選って、それから磨く。なに、磨いたって、中にあるものしか出てこないさ」","tag":""},{"speaker":"技師","text":"「……おや、その手つきと研磨治具、只者じゃないな。あんたみたいな職人がまだ街にいたとは、見上げたもんだ」","tag":"オリバ向け（研磨治具）"}],"pause":"見本は技師の手に戻す。普通の落ち石は別扱い。オリバが治具や手つきを見せた場合のみ敬意の一言を添える。"},
  "reply-A68": {"id":"reply-A68","label":"ガランの昼食","title":"研究暮らしを尋ねたら","paragraphs":[{"speaker":"魔法使い","text":"「ちょっとした発見だよ。手が一つ増えたら、昼飯を食いながら研究ができる。……で、研究に夢中になると、結局、昼飯が冷める」","tag":""}],"pause":"暮らしの話で止める。塔の仕組みは明かさない。"},
  "reply-A73": {"id":"reply-A73","label":"ミミックの戦利品","title":"箱の正体を尋ねたら","paragraphs":[{"speaker":"冒険者","text":"「鍵穴でも探そうと指を近づけたら、向こうが口を開けた。こっちがびっくりして飛びのいたら、仲間が後ろで大笑いだ。……ああ、もう死んでるよ」","tag":""}],"pause":"荷の揺れで蓋が鳴るだけ。戦闘は始まらない。"},
  "reply-A78": {"id":"reply-A78","label":"空を知らない船乗り","title":"空の思い出や夢を交わしたら","paragraphs":[{"speaker":"船乗り","text":"「そっか。……目を閉じると、今ちょっと浮かんだよ。これ、俺が削ったんだ。よかったら、あんたの見た空の下に連れていってくれないか」","tag":""}],"pause":"木の船は一つ。依頼にはしない。地上での飛行や新航路を約束しない。"},
  "reply-A82": {"id":"reply-A82","label":"石の散歩","title":"石のことを聞いたら","paragraphs":[{"speaker":"老人","text":"「ほら、こいつ、わしが休むと一緒に休んでくれるんだ」","tag":""},{"speaker":"語り","text":"老人が立ち止まると紐がゆるみ、石はその場で、ころりと横になります。","tag":""}],"pause":"普通の石。老人の真意を説明しない。"},
  "reply-A86": {"id":"reply-A86","label":"転がる小石","title":"足元を確かめたら","paragraphs":[{"speaker":"語り","text":"散らばっているのは、道のそこだけです。脇には、靴をしっかり置けるだけの幅があります。","tag":""}],"pause":"避けても片づけてもよい。余計な判定は挟まない。"},
  "reply-A89": {"id":"reply-A89","label":"破れた荷袋","title":"袋を直したら","paragraphs":[{"speaker":"荷主","text":"「そっと手を離すよ。……ああ、大丈夫だ！　これで豆を一粒ずつ拾わずに済む。礼に、このチョークを一本、もらってくれ」","tag":""}],"pause":"実際の修理方法に合わせる。礼は一行に一本。"},
  "reply-A95": {"id":"reply-A95","label":"破れた紙包み","title":"本人に届けたら","paragraphs":[{"speaker":"荷主","text":"「あった！　そこまで戻るところだったんです。ありがとうございます。よかったら、これ、道中の足しに」","tag":""},{"speaker":"語り","text":"両手で包みを受け取ってから、荷の中から一日分の保存食を取り出します。","tag":""}],"pause":"本人不在で灯守に預けた場合は礼を出さない。"},
  "reply-A98": {"id":"reply-A98","label":"帰還者の忠告","title":"理由を尋ねたら","paragraphs":[{"speaker":"冒険者","text":"「……頼む」","tag":""}],"pause":"返す言葉はこれだけ。何かが起きたと確定しない。"},
  "reply-B16": {"id":"reply-B16","label":"陽気な珍獣ハンター","title":"一つだけ話してもらう","paragraphs":[{"speaker":"ハンター","text":"「石造りの古い宿があったんだとさ。扉をとんとん。すると、ずるっ、ずるっ。……家ごと背負った、でっかいカタツムリだったって！」","tag":"カタツムリ"},{"speaker":"ハンター","text":"「星路教会じゃ、暗い地下の空を悠々と泳ぐ、でっかい鯨を探してるらしいぜ。本当にいるのかねえ！」","tag":"教会の噂"},{"speaker":"ハンター","text":"「光るキノコ畑を目印にして歩いてたやつが、三日も迷ったって話だ。そりゃそうさ。畑の下に、歩き回る大ガメがいたんだからな！」","tag":"大ガメ"},{"speaker":"ハンター","text":"「真っ暗な所で誰かが笑うと、向こうで、もっと楽しそうなやつが笑う。おんなじ声でな。笑い声をそっくりまねる鳥だってさ！」","tag":"鳥"},{"speaker":"ハンター","text":"「焚き火のそばに、小さなトカゲが一匹。火の粉をぱくっ、ぱくっ。鼻がむずむずして、くしゃみを一つ。今度は青い火花が散ったって！」","tag":"小トカゲ"}],"pause":"本人の持ち話。すべて伝聞。希望があればもう一つか、PCからの話へ。"},
  "reply-B21": {"id":"reply-B21","label":"来年の道","title":"灯守の仕事を尋ねたら","paragraphs":[{"speaker":"灯守","text":"「道を直すのも地図院の仕事。まだ道のない所に足を運ぶのも、俺たちの仕事だよ。……来年は、どこまで行けるかな」","tag":""}],"pause":"新しい道が既に通れるとは言わない。"},
  "reply-B27": {"id":"reply-B27","label":"帰りの採集人","title":"泥の場所を尋ねたら","paragraphs":[{"speaker":"採集人","text":"「こっちから歩いてきたんだ。ほら、この辺り。私が通った時は、足をつくと、じわっと水が浮いてきてね」","tag":""}],"pause":"S11で本人が通った箇所だけを指す。道全体には広げない。"},
  "reply-B33": {"id":"reply-B33","label":"灯守の予備紐","title":"紐を押さえたら","paragraphs":[{"speaker":"灯守","text":"「ありがとよ。大通りならすぐに繕いに来られるが、細い道の先まではなかなかね。印を残したい時にでも使いな」","tag":""},{"speaker":"語り","text":"結び目を軽く引いて確かめ、チョークを一本、差し出します。","tag":""}],"pause":"手を貸した場合だけ。新たな通行止めは作らない。"},
  "reply-B43": {"id":"reply-B43","label":"名前の残る道","title":"発見の夢を話したら","paragraphs":[{"speaker":"探索者","text":"「いつか誰かが地図を広げて、俺の名前を指でたどるんだ。……その人に会ったこともないのにさ。いいと思わないか？」","tag":""}],"pause":"本人の憧れ。命名の由来や顕彰は保証しない。"},
  "reply-B48": {"id":"reply-B48","label":"ゴブリンの探索者","title":"交換を相談するなら","paragraphs":[{"speaker":"探索者","text":"「飯を一日分、分けてもらえないか。こっちからは松明とチョークを一本ずつ。どうだい？」","tag":"現物"},{"speaker":"探索者","text":"「そっちはどこを通ってきた？　俺たちが通ったここの道、濡れてたよ。足を置く時に気をつけな」","tag":"通った道"},{"speaker":"探索者","text":"「そっか、そっちも要るもんな。じゃ、お互い気をつけてな」","tag":"折り合わなければ"}],"pause":"取引は任意。一行が聞けるのはS11の通行面。交換に合意した分だけ記録。"},
  "reply-B53": {"id":"reply-B53","label":"値段のつかない発見","title":"脚を数えたら","paragraphs":[{"speaker":"研究者","text":"「七本でしょう？　元から七本なのかは、私にも分からないんです。……ほら、もう一度、あの足元を見てください」","tag":""}],"pause":"見えた七本までは無判定。種や欠損を決めない。"},
  "reply-B68": {"id":"reply-B68","label":"年越しの贈り物","title":"小箱の相手を尋ねたら","paragraphs":[{"speaker":"探索者","text":"「去年は一緒に年を越してね。二人とも寝ちまって、起きたらもう朝でさ。今年は、せめてこいつだけでも間に合わせたくて」","tag":""}],"pause":"本人が運ぶ。一行に配達を頼まない。"},
  "reply-B73": {"id":"reply-B73","label":"歌う岩壁","title":"声を返したら","paragraphs":[{"speaker":"語り","text":"あなたの声が伸びていきます。同じ長さで、少し違う高さの音が重なります。歌うのをやめると、その音だけが、ほんの少し残ります。","tag":""}],"pause":"PCの歌い方を拾う。原因は決めない。"},
  "reply-B77": {"id":"reply-B77","label":"喋るネズミ","title":"食べ物の話に加わったら","paragraphs":[{"speaker":"ドルイド","text":"「道を歩く人が何を食べてるか、よく知ってるみたいだよ。どうやって知ったと思う？」","tag":"普通に声をかけたら"},{"speaker":"ネズミ","text":"「靴がいっぱい来ると、ぽろぽろ落ちる。パンのちっちゃいの。靴がいなくなってから食べる」","tag":"動物の言葉が分かるなら"}],"pause":"呪文などがなければネズミの言葉を直に聞かせない。身近な食べ物の話まで。"},
  "reply-B85": {"id":"reply-B85","label":"泥と道標","title":"泥を拭いたら","paragraphs":[{"speaker":"語り","text":"指の通った所から、石に刻まれた線が一本ずつつながります。隠れていた道標の数字が、今は、はっきり読めます。","tag":""}],"pause":"必要なら現在地の番号を添える。地図を持っているときだけ照合する。"},
  "reply-B89": {"id":"reply-B89","label":"石の魚","title":"岩壁を確かめたら","paragraphs":[{"speaker":"語り","text":"魚の形が、すいっと明かりの縁まで動きます。","tag":"灯りを当てたら"},{"speaker":"語り","text":"明かりを遮ると、さっき影がいた方へ、その形が戻っていきます。","tag":"灯りを遮ったら"},{"speaker":"語り","text":"手に触れるのは硬い岩です。","tag":"触れたら"},{"speaker":"語り","text":"この影の動きから、魔法の気配は感じられません。","tag":"ディテクト・マジックを使ったら"}],"pause":"周囲の別の魔法は通常どおり。現象の由来は決めない。"},
  "reply-B93": {"id":"reply-B93","label":"逆さの実験記録","title":"手帳を回したら","paragraphs":[{"speaker":"研究者","text":"「ああ、その向きなら読める。……読めるんだがね。昨日、こんな持ち方で書いたかなあ」","tag":""}],"pause":"文字の向きと本人の発言だけ。原因や塔との関係は断定しない。"},
  "reply-C15": {"id":"reply-C15","label":"腰袋を奪われた星路教会の信徒","title":"腰袋の行方を尋ねたら","paragraphs":[{"speaker":"星路の信徒","text":"「街道の端で少し腰を下ろした隙でした。干し肉と、亡くなった先輩から譲り受けた古い青い石が入っていたんです。それを仲間と奪い合うみたいに一息に呑んで、そこの短い脇道の奥へ消えました」","tag":""},{"speaker":"星路の信徒","text":"「あんな大きな獣の腹に入ってしまっては、もう諦めるしかありません。命があっただけでも感謝しないと。……もし取り戻せたら、それは星路の導きです。どうか、あなた方の好きにしてください」","tag":"返す必要があるか聞かれたら"},{"speaker":"星路の信徒","text":"「それと、そこの路面。私も足を滑らせかけたんです。気をつけて歩いてくださいね」","tag":"道の状態を聞かれたら"}],"pause":"狼はS34方面、滑りやすい箇所はS12。返却義務なし（任意で星路教会へ報告・返還すれば温かく迎えられる）。「月の石／月光石」「九聖獣」などの内部呼称・湖や鯨の情報は出さない。"},
  "reply-C27": {"id":"reply-C27","label":"道標の先","title":"管理の境を尋ねたら","paragraphs":[{"speaker":"灯守","text":"「こっちの道までは、俺たちが手を入れてる。ほら、この辺りから、岩を削った跡がなくなるだろう？　その先は、自分の目で確かめてくれ」","tag":""}],"pause":"N108を基準に今いる場所から示す。未整備区間の行き先は保証しない。"},
  "reply-C33": {"id":"reply-C33","label":"傷のない品","title":"包み方を教わったら","paragraphs":[{"speaker":"採集人","text":"「ほら、角が当たりそうな所に、もう一枚、布を折って挟む。歩くと荷物の中で動くからね。……これ、余った分。よかったら使って」","tag":""}],"pause":"余り布は一枚。一般的な保護法まで。花の保存効果は約束しない。"},
  "reply-C50": {"id":"reply-C50","label":"地底の渡り","title":"光の列を追ったら","paragraphs":[{"speaker":"語り","text":"ひとつずつ追っていると、前の光が曲がった所で、その後ろも、またその後ろも、すっと向きを変えていきます。","tag":""}],"pause":"見える間だけ。光の正体や目的地は分からない。"},
  "reply-C62": {"id":"reply-C62","label":"五人目の足音","title":"歩いてから止まったら","paragraphs":[{"speaker":"語り","text":"歩調を変えると、向こうの足音もそれに合います。ぴたりと止まると……こつん。あと一歩だけ、余分です。","tag":""}],"pause":"本人の実際の音に合わせる。姿や正体を足さない。"},
  "reply-C68": {"id":"reply-C68","label":"谷底の灯り","title":"光を目で追ったら","paragraphs":[{"speaker":"語り","text":"小さな光が、岩の縁をかすめて移動します。そこから先は手前の岩が重なって、もう見通せません。","tag":""}],"pause":"斜面下方に動く光だけ。谷底へ続く新しい道は示さない。"},
  "reply-C74": {"id":"reply-C74","label":"知らない星空","title":"同じ位置に戻ったら","paragraphs":[{"speaker":"語り","text":"ちょうど、そこです。亀裂の奥に、もう一度、細かい光の集まりが見えます。首をずらすと、すぐに手前の岩に隠れます。","tag":""}],"pause":"写すのは見えている点。人が通れる穴ではない。"},
  "reply-C84": {"id":"reply-C84","label":"落石の痕","title":"通れる幅を確かめたら","paragraphs":[{"speaker":"語り","text":"岩のかけらは路肩で止まっています。真ん中を一人ずつなら、砕けた石を踏まずに通れます。","tag":""}],"pause":"今の通行性だけ伝える。新たな落石を起こさない。"},
  "reply-C89": {"id":"reply-C89","label":"地下の拍手","title":"音のした方を見たら","paragraphs":[{"speaker":"語り","text":"見渡せる所には、手を打っている人の姿はありません。あれだけ重なって聞こえた音が、今は一つも聞こえません。","tag":""}],"pause":"原因は分からない。追跡は望んだときだけ。"},
  "reply-C93": {"id":"reply-C93","label":"地下の森","title":"形を描き留めたら","paragraphs":[{"speaker":"語り","text":"岩棚の輪郭をなぞると、その上から、不揃いな高さの影がいくつも突き出しています。一本ごとの葉の形までは、ここからは見分けられません。","tag":""}],"pause":"見える輪郭まで。花や新経路を確定しない。"},
  "reply-C96": {"id":"reply-C96","label":"名前を呼ぶ谷","title":"返事の有無を待ったら","paragraphs":[{"speaker":"語り","text":"しばらく耳を澄ませても、もう名前を呼ぶ声は聞こえません。","tag":""}],"pause":"返事をしてもしなくても同じ。発生源は不明。"},
  "reply-C98": {"id":"reply-C98","label":"眠るスタージ","title":"距離をどう取るか決めたら","paragraphs":[{"speaker":"語り","text":"岩陰の細い口吻は動きません。音を立てずに通るうちに、岩の陰に隠れて見えなくなります。","tag":"静かに反対側を通ったら"},{"speaker":"語り","text":"細い口吻が、くっとこちらを向きます。岩陰から、小さな翼が、ぱっと開きます。","tag":"近づいて刺激したら"}],"pause":"刺激や攻撃で戦闘。一匹だけ。付着したら自分か近くの仲間がアクションで外せると伝える。"}
};
// END generated from session-playback.md
