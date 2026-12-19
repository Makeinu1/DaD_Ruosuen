// Local cue finder and offline A/B player. Node 22+, no packages or network.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { FOLEY } from "../dm/episode-01/session-console/assets/foley.js";

const read = (path, encoding) => readFileSync(new URL(path, import.meta.url), encoding);
const assets = "../dm/episode-01/session-console/assets/";
const ledger = JSON.parse(read(assets + "foley/sources.json", "utf8"));

// Sound descriptions, not scene triggers. A prompt only searches the existing vocabulary.
const soundsById = {
  hallSteps: ["石の床を歩く", "硬い靴音を三歩。少しずつ遠ざかります。", "石 石畳 石床 硬い 堅い 廊下 靴 ブーツ 足音 足取り 歩 かつかつ コツコツ footsteps stone boots hard"],
  gravelSteps: ["砂利を踏む", "砂を踏む左右の音を交互に重ねた三歩です。", "砂 砂利 砂地 小石 じゃり ざくざく ザクザク 足音 足取り 歩 踏 footsteps gravel sand grit"],
  floorboard: ["床板がきしむ", "木の短いきしみを、低い音に合わせます。", "木 木製 板 床 きし 軋 軋み きぃ creak wood floor board squeak"],
  mug: ["ジョッキを置く", "底が木の卓に当たる、一度の短い衝撃です。", "木 机 卓 テーブル 器 杯 酒 コップ マグ カップ ジョッキ 置く 置い ことん コトン cup table wood thud"],
  page: ["ページをめくる", "紙が一枚、指先から離れる音です。", "紙 本 書類 手紙 手渡し 受け渡し ページ 頁 めく 捲 パラ ぱら paper leaf turn flip book"],
  fold: ["紙を折る", "二度の細かなこすれに、薄い紙の音を重ねます。", "紙 折 折る 折り 折っ 畳む たたむ 折り紙 paper folding"],
  crease: ["折り目をつける", "紙を押さえ、少し間を置いてもう一度なぞります。", "紙 厚紙 製本 折り目 折れ目 折り筋 押さ なぞる paper binding press"],
  cloth: ["布がこすれる", "柔らかな衣ずれが短く続きます。", "布 衣 服 外套 マント 布地 布ずれ 衣擦れ 衣ずれ こす 擦 ばさっ fabric rustle cloak"],
  chain: ["鎖が動く", "金属の輪が続けて鳴り、最後に留め具が当たります。", "鎖 くさり クサリ チェーン じゃら ジャラ 金属 鉄 引く 動く 昇降機の鎖 links metal rattle"],
  grate: ["鉄格子を閉める", "金具がかみ合う音に、重い扉の響きが続きます。", "格子 鉄格子 柵 扉 門 ドア 閉ま 閉め 開け 錠 金属 金具 鉄 ガシャン gate door metal latch"],
  pulley: ["滑車が回る", "歯車のような細かい音に、木のきしみを重ねます。", "滑車 歯車 ロープ 縄 巻き上げ 昇降機 リフト 回転 回る 機械 木 wheel gear lift rope"],
  lantern: ["ランタンが揺れる", "小さな金具が触れる、高い音です。", "ランプ ランタン 灯 灯り 明かり 揺れ 揺ら 金属 金具 ちりん 小さな金具 lamp light metal jingle"],
  whale: ["鯨の低い遠鳴り", "実録ザトウクジラの鳴き声を緩やかに落とし、地底湖の響きへ馴染ませます。", "鯨 クジラ くじら 遠鳴り 地底湖 年渡 海獣 鳴き声 低い whale humpback call lake"],
  growl: ["巨狼の低い唸り声", "96kHz録音の犬科の唸りを低く落とし、大型獣の喉鳴りを作ります。", "狼 オオカミ 巨狼 唸り 唸る 威嚇 獣 喉 洞窟 wolf growl snarl beast"],
  manastone: ["魔石が転がる", "硬い石の落下音に結晶の短い響きと転がり音を重ねます。", "魔石 石 結晶 吐き出し 落とす 転がる ころがる コロン ゴトン 鉱石 manastone gem stone crystal roll drop"]
};
const cues = Object.entries(soundsById).map(([id, [title, description, words]]) => {
  const recipe = FOLEY[id];
  const groups = new Set(recipe.steps || recipe.layers.map(layer => layer[0]));
  const clips = ledger.clips.filter(clip => groups.has(clip.group));
  return { id, title, description, words, recipe, clips };
});

export function search(query, catalog = cues) {
  const q = query.normalize("NFKC").trim().toLowerCase();
  if (!q) return catalog;
  const tokens = new Set(q.split(/[^a-z0-9]+/));
  function score({ id, title, words }) {
    if (q === id.toLowerCase() || q === title) return 1000;
    let total = 0;
    for (const word of new Set([id.toLowerCase(), title, ...words.split(" ")])) {
      if (/^[a-z]/.test(word) ? tokens.has(word) : q.includes(word)) total += 1 + word.length;
    }
    return total;
  }
  return catalog.map(cue => [cue, score(cue)]).filter(([, n]) => n)
    .sort((a, b) => b[1] - a[1]).map(([cue]) => cue);
}

export function preview() {
  const player = read(assets + "ambience.js", "utf8");
  const dependency = 'import { FOLEY, loadFoley } from "./foley.js";';
  if (!player.includes(dependency)) throw new Error("Update the offline player's imports");
  // Single inline module for file://. No local server, CDN, second implementation or remote fetch.
  const data = JSON.stringify({ cues, packs: ledger.packs, license: ledger.license,
    audio: ledger.audio, clips: ledger.clips, flac: read(assets + "foley/contacts.flac", "base64") });
  const module = [
    "const library = " + data.replaceAll("<", "\\u003c") + ";",
    "const cues = library.cues;", search.toString(), read(assets + "foley.js", "utf8"),
    player.replace(dependency, "")
  ].join("\n");
  return read("foley-preview.html", "utf8").replace("/* AUDIO_MODULE */", () => module);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args[0] === "--html") {
    const out = args[1] || "sfx.html";
    writeFileSync(out, preview());
    console.log(out);
  } else {
    const json = args[0] === "--json";
    if (json) args.shift();
    const matches = search(args.join(" "));
    if (json) {
      console.log(JSON.stringify(matches.map(({ words, ...cue }) => ({
        ...cue, sources: Object.fromEntries(cue.clips.map(c => [c.pack, ledger.packs[c.pack]]))
      })), null, 2));
    } else {
      for (const cue of matches) console.log([cue.id, cue.title, cue.description].join("\t"));
      if (!matches.length) console.log("該当なし。引数なしで全件を表示します。");
    }
  }
}
