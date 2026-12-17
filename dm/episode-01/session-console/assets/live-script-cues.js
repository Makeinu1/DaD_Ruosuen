// DM reference only. Match the active beat AND its visible shot, never an insert.
// Spoken text: main 93fb79ad, assets/{session,dm}.js, episode01-data.json,
// FULL_SESSION_DIRECTION_BLUEPRINT.md §§4,5,7,10 and ../epilogue-v01.md §通常進行.
const say = (speaker, text, tag = "") => ({ speaker, text, tag });
const scene = (text, tag) => say("語り", text, tag);

export function getLiveScriptCue(state, cur) {
  if (!cur || state.blackout || state.manualBlackout || state.pinnedMediaId ||
      state.projectionHold || state.skippedVisit) return null;
  const shot = state.picture || cur.mediaId;
  const beat = state.beatIndex;
  if (cur.chapter === "town" && beat === 0) {
    if (cur.cueId === "inn" && shot === "E01-ST-002") return {
      id: "inn-002", label: "ベルの頼み", title: "ベルが届けたいもの",
      note: "掛け合いが終わり、話を聞いてくれたら。報酬は一行全体の額。",
      paragraphs: [
        say("ベル", "「私、毎年、お花を添えた年始のお便りを届けているんです。今年はその方がお花を採りに行けないそうで……。私が勝手にお手伝いしようと思ったんです！ 空雪花という花で、地下の湖のほとりにたくさん咲いているそうです」"),
        say("ベル", "「花便りに使えるくらい、持ち帰っていただけませんか？ 私から金貨十枚お支払いします。少ししか採れなくても、使えるお花なら五枚です！」")
      ],
      pause: "引き受けると決めず、質問や返事を待つ。"
    };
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
    if (shot === "E01-ST-024") return {
      id: "home-024", label: "降車後の係員", title: "扉の向こうは中央広場",
      note: "かごを降りてから。広場を描写済みなら係員の声だけ。",
      paragraphs: [
        scene("扉が開くと、すぐそこに食堂の灯り。"),
        scene("荷車が行き交う広場の真ん中に、大きな石がひとつ。"),
        say("係員", "「ポートはもう閉まっていますよ。地下探索でしたら、下のゲートへどうぞ。」", "地下探索へ向かう一行に")
      ],
      pause: "誰に声をかけるか、どこへ向かうかを待つ。"
    };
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
    note: "昼に発ち、夜に戻った時。夜景を先に見せ、ベルは手動で。",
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
