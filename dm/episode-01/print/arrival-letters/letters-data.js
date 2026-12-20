// Auto-generated from letters-data.json by sync-data.mjs — do not edit by hand.
window.RUOSUEN_ARRIVAL_LETTERS = {
  "schemaVersion": "1.0",
  "episode": "第一話「ある年の瀬、ルオスエンにて」",
  "kitTitle": "開演72時間前・4PC非対称「到着便」キット（DM専用）",
  "issueRef": "#282",
  "updatedAt": "2026-12-20",
  "spoilerPolicy": "DM専用。各プレイヤーへは自分の宛先1通のみを個別送付し、他PCの文面や本キットのファイル自体は共有しない。第一話の核心ネタバレ語を一切含まない。",
  "symmetryRules": {
    "minLines": 3,
    "maxLines": 4,
    "minChars": 110,
    "maxChars": 160,
    "maxSpreadChars": 30
  },
  "forbiddenSpoilers": [
    "洞窟",
    "巨狼",
    "はぐれ狼",
    "月の石",
    "月光石",
    "地底湖",
    "空雪花",
    "年渡の鯨",
    "鯨",
    "ラウル",
    "九聖獣",
    "S34",
    "リヴ"
  ],
  "activeSlots": [
    {
      "slotId": "pc1",
      "slotLabel": "PC #1",
      "status": "confirmed",
      "statusBadge": "確定・送付可",
      "pcName": "オリバ・グレイロック",
      "pcRole": "ロックノーム／モンク・魔石鑑定士",
      "recipient": "オリバ・グレイロック 殿",
      "sender": "タッカー（チクタク掲示板／モグラの寝床）",
      "deliveryContext": "年の瀬の昼下がり、工房の扉口に差し込まれていた折りメモ",
      "emblem": "loupe",
      "lines": [
        "四つ目の旦那、年の瀬の帳簿は片づいたかい。",
        "市場で妙な噂を拾ったよ。摩天楼の若手が、近ごろ「微かに音が鳴る魔石」をこっそり買い集めてるらしいぜ。",
        "それに、モグラの寝床の方にも面白そうな年の瀬の引き合いが転がり込みそうな気配なんだ。",
        "掲示板を畳む前に、温かい煮込みがてら顔を出してみないかい。"
      ],
      "dmHookNote": "PR #278（オリバ向け街の噂・タッカーの軽口）と接続。背景の秘密や本編の核心には触れず、鑑定士の好奇心だけを刺激する。"
    },
    {
      "slotId": "pc2",
      "slotLabel": "PC #2",
      "status": "confirmed",
      "statusBadge": "確定・送付可",
      "pcName": "ロラン",
      "pcRole": "人間／バーバリアン（ヴェルダの渡し出身）",
      "recipient": "ロラン 殿",
      "sender": "ベル（配達員／ヴェルダの渡しの川船宿に預けられた伝言）",
      "deliveryContext": "定期川船の出航間際、船宿の帳場に託されていた短い走り書き",
      "emblem": "river",
      "lines": [
        "ロランさんへ。川船の時刻が迫ってしまい、船宿に伝言を預けますね！",
        "ルオスエンの河港に着いたら、大昇降機の櫓を目印に西広場へ。すぐ脇が『モグラの寝床』です。",
        "それと、ガルドさんはたしかに街の地下の門へ向かった、という話を耳にしました。",
        "年の瀬は冷えますから、着いたら温かい煮込みで一息ついてくださいね。"
      ],
      "dmHookNote": "PR #277（ヴェルダの渡し・ベルの川船配達圏）＆ PR #278（宿でのベル再会台詞・地下ターミナル目撃証言）と接続。ガルドの安否や本編の探索痕跡は先出ししない。"
    },
    {
      "slotId": "pc3",
      "slotLabel": "PC #3",
      "status": "awaiting_pc_sheet",
      "statusBadge": "【未確定・PC提出後に確定】",
      "pcName": "【未確定・PC提出後に確定】PC #3",
      "pcRole": "シート提出待ち（未占有5組織から選択して5分で確定）",
      "defaultTemplateKey": "cartographers",
      "dmHookNote": "PC #3 のシート提出後、縁のある組織テンプレートを選び、recipient / sender / lines を差し替えて status を confirmed に更新する。"
    },
    {
      "slotId": "pc4",
      "slotLabel": "PC #4",
      "status": "awaiting_pc_sheet",
      "statusBadge": "【未確定・PC提出後に確定】",
      "pcName": "【未確定・PC提出後に確定】PC #4",
      "pcRole": "シート提出待ち（未占有5組織から選択して5分で確定）",
      "defaultTemplateKey": "garan",
      "dmHookNote": "PC #4 のシート提出後、縁のある組織テンプレートを選び、recipient / sender / lines を差し替えて status を confirmed に更新する。"
    }
  ],
  "unoccupiedFactionTemplates": [
    {
      "key": "cartographers",
      "faction": "王立地図院",
      "status": "template_awaiting_pc_sheet",
      "statusBadge": "【未確定・PC提出後に確定】",
      "recipient": "[PC名] 殿",
      "sender": "王立地図院の顔馴染み（測量士／窓口係）",
      "deliveryContext": "西広場の窓口で図面の端に添えられていた走り書きメモ",
      "emblem": "compass",
      "lines": [
        "[PC名]へ。年の瀬の図面整理は済んだか。窓口もそろそろ仕事納めだ。",
        "さっき戻った灯守が、浅層の道沿いで古い枝道の手触りが以前と違うと呟いていた。",
        "まだ噂の域だが、生きた道筋の話なら酒場のほうが早耳が揃うものだ。",
        "気が向いたら、帰りにモグラの寝床で温かい煮込みでもつついていけよ。"
      ],
      "customizationGuide": "[PC名] を実PC名へ置換。地図院に未加入の独立地図屋なら差出人を「地図院の顔馴染み」のままにし、会員なら「同僚の測量士」へ微調整する。"
    },
    {
      "key": "garan",
      "faction": "伽藍の塔",
      "status": "template_awaiting_pc_sheet",
      "statusBadge": "【未確定・PC提出後に確定】",
      "recipient": "[PC名] 様",
      "sender": "伽藍の塔の顔馴染み（同輩の学徒／研究助手）",
      "deliveryContext": "西岸の崖縁テラスから戻る際に手渡された折紙メモ",
      "emblem": "spire",
      "lines": [
        "[PC名]さん、年の瀬の整理は進みましたか。塔がまた少し下へ伸びた気さえします。",
        "昨日戻った探索者が、浅層で珍しい地下の植生や生き物の気配を見たと話していましたよ。",
        "写本だけでは確かめられませんし、生の話が集まるのはやはり酒場です。",
        "ひと息つくついでに、モグラの寝床で温かいものでもいかがですか。"
      ],
      "customizationGuide": "[PC名] を実PC名へ置換。魔術研究・魔導具・地下生態のいずれに関心があるかに応じ、2行目の「植生や生き物」を「古い魔導具の噂」等へ入れ替えても可。"
    },
    {
      "key": "seiro",
      "faction": "星路教会",
      "status": "template_awaiting_pc_sheet",
      "statusBadge": "【未確定・PC提出後に確定】",
      "recipient": "[PC名] 様",
      "sender": "星路教会の顔馴染み（年越しの支度をする信徒／先輩巡礼者）",
      "deliveryContext": "東岸・南街道口の会堂前で旅支度の合間に託された短い書付",
      "emblem": "starpath",
      "lines": [
        "[PC名]さん、年の瀬は冷えますね。教会は年明けの巡礼支度で慌ただしくしています。",
        "そのせいか、市場では地下用の薬や探索道具がすっかり品薄になっていると聞きました。",
        "星路を辿る旅でなくとも、確かな支度と良き道連れは何よりの灯りになります。",
        "お時間があれば、モグラの寝床で温かい食事でもとっていってくださいね。"
      ],
      "customizationGuide": "[PC名] を実PC名へ置換。年末市場の品薄（世界フレーバー）と自然に接続。信徒でなく縁者・旅人の場合は「教会」を「星路の会堂」と柔らかめに調整。"
    },
    {
      "key": "quentha",
      "faction": "クェンサ",
      "status": "template_awaiting_pc_sheet",
      "statusBadge": "【未確定・PC提出後に確定】",
      "recipient": "[PC名] 宛",
      "sender": "クェンサ筋の顔馴染み（路地裏の取り次ぎ役）",
      "deliveryContext": "人通りの少ない石段の脇で、封蝋なしの厚紙に挟まれて渡された覚え書き",
      "emblem": "knot",
      "lines": [
        "[PC名]、年の瀬の路地は慌ただしいな。衛兵も裏の顔役も、年越し前は揉め事を嫌う。",
        "近ごろ浅層まわりで、出所の知れない品や妙な景気の話がちらほら流れているらしい。",
        "表の窓口より、モグラの寝床の片隅のほうが街の風の向きは早く読めるものだ。",
        "首を突っ込む義理はないが、冷える前に煮込みでも引っ掛けていくといい。"
      ],
      "customizationGuide": "[PC名] を実PC名へ置換。裏社会への帰属を強制せず「顔が利く／噂を拾える距離感」に留める。モグラ商館の指輪やリヴには一切触れない。"
    },
    {
      "key": "ryukotsutei",
      "faction": "竜骨亭",
      "status": "template_awaiting_pc_sheet",
      "statusBadge": "【未確定・PC提出後に確定】",
      "recipient": "[PC名] へ",
      "sender": "竜骨亭の顔馴染み（船匠仲間／桟橋の荷役係）",
      "deliveryContext": "船材の切れ端と一緒に工具袋の隅へ挟まれていた無骨な走り書き",
      "emblem": "keel",
      "lines": [
        "[PC名]、年の瀬の帰省便で桟橋は大忙しだ。魔導船の整備もそろそろ仕事納めだな。",
        "年末は地下へ下りる昇降機の最終便も気ぜわしい。街の下へ出るなら時刻だけは気をつけな。",
        "桟橋の連中も、浅層まわりの景気話や仕事の噂でけっこう賑わっていたぜ。",
        "手が空いたら、モグラの寝床で温かい煮込みでも食って一息入れなよ。"
      ],
      "customizationGuide": "[PC名] を実PC名へ置換。船大工・運航員・帰省船の客など背景に合わせて差出人を微調整する。PORT やドルガンの名は現地・任意登場まで温存。"
    }
  ]
};
