# 声優設計資料・音声再現ガイド（Irodori-TTS v5）v0.1

> **DM専用・プレイヤー閲覧禁止／SPOILER WARNING: DM only.**
> 2026-12-15 作者試作承認（第一話オープニング v9 マスター基準）。本資料は **女神ナレーター・ベル・タッカー** の3役について、**台詞が変わっても同一の声質・演技トーンを再現する** ための公式リファレンスである。公開 Pages・プレイヤー向け資料へは登録しない。

人物の正本：[ベル](../../world/npcs/bell.md)／[タッカー](../../world/npcs/tucker.md)／[ベル・タッカー演技ガイド](bell-tucker-roleplay.md)／[第一話オープニング音声](../../episodes/ep01-winter-flower/README.md)。

---

## 1. 共通エンジン・生成環境

| 項目 | 現行採用値 |
|---|---|
| TTS エンジン | [Aratako/Irodori-TTS](https://github.com/Aratako/Irodori-TTS)（v5, commit `671c62b`, MIT） |
| チェックポイント | `Aratako/Irodori-TTS-v5-Small`（Codec: `Aratako/Semantic-DACVAE-Japanese-32dim`） |
| エージェント用公式スキル | [`.agents/skills/irodori-tts/SKILL.md`](../../.agents/skills/irodori-tts/SKILL.md) |
| 検証済み実行環境 | Windows PC（NVIDIA GeForce RTX 3060 12GB / `torch 2.10.0+cu128` / Python 3.12.16） |
| 48kHz WAV 原本保管先 | Windows PC `C:\work\Irodori-TTS\voices\ruosuen\anchors_wav\`（および `opening_v9_wav\`） |
| リポジトリ格納用軽量版 | 128 kbps モノラル MP3（48 kHz）— 原本 WAV はローカル保全、PR には軽量 MP3 のみ格納 |

> [!NOTE]
> **声の一貫性の鉄則（`irodori-tts` 公式ルール）**：
> `voice_caption` だけでは生成ごとに別人の声になる。**必ず各役の固定アンカー音声を `ref_wav`（または `ref_wavs`）に指定し、`voice_caption` は渡さないこと**（同時指定はエラーになる）。また、1台詞につき **4〜6テイク生成して耳でベストテイクを厳選** すること。

---

## 2. 3役の声優設計（Voice Bible）

### ① 女神ナレーター（世界の語り手）

- **キャラクター像・演出意図**
  - この世界（レウナ）の女神が、これから物語を歩むプレイヤーたちに向かって優しく慈愛を込めて話しかける語り部。
  - ニュース読みのような事務的トーンを避け、冬の静けさと『モグラの寝床』の温もりを柔らかく包み込むように語る。
  - ベル（高めの元気な女性）ともタッカー（低めの落ち着いた男性）とも声域・空気感が明確に分離する。
- **固定ボイスアンカー**
  - 軽量 MP3（リポジトリ）：[`campaign/audio/../media-manifest.json#goddess_narrator_anchor.mp3`](../media-manifest.json#goddess_narrator_anchor.mp3)（8.60秒）
  - WAV 原本（Windows PC）：`C:\work\Irodori-TTS\voices\ruosuen\anchors_wav\goddess_narrator_anchor.wav`
- **推奨パラメータ（新台詞生成時）**
  - `cfg_scale_speaker`: `4.0`
  - `cfg_scale_style`: `5.5`
  - `cfg_scale_tag`: `5.0`
  - `duration_scale`: `1.05`
- **基本 Style Caption**
  > `この世界の女神が、これから旅立つプレイヤーへ優しく慈愛を込めて語りかけるような、穏やかで温かいナレーション。ゆったりと柔らかな余韻を残して語る。`
- **推奨タグ構成**
  - 全体を `<soft>[calm, gentle narrative tone] ... </soft>` で囲む。
  - 文節の区切りに `[pause]`、余韻を置きたい結びの直前に `[soft inhalation]<slow>...</slow>` を配置。
- **アンカー生成時の原 Voice Caption（参考記録・再現時は使わず `ref_wav` を使用）**
  - `A mature, low-mid feminine voice with a warm, serene, airy full resonance and a soft, smooth, lightly breathy texture.`

---

### ② ベル（兎人の配達員）

- **キャラクター像・演出意図**
  - 芯が通ってハキハキと前向きな頑張り屋の女性（『ズートピア』ジュディ・ホップス系の行動派の明るさ）。
  - 最大の魅力は **感情の「落差」**：人助けが好きで全力で駆け込む必死さ → 本当に困り果ててシュンと耳が垂れる切実さ → 相手へ真っ直ぐな好意を向けてパッと咲く笑顔。
  - **重要知見**：棒読みのニュートラルなアンカーを参照させると演技まで硬く下手になるため、**「困り顔 → パッと弾ける笑顔」の2面性を含む演技済みアンカー** を採用している。
- **固定ボイスアンカー**
  - 軽量 MP3（リポジトリ）：[`campaign/audio/../media-manifest.json#bell_anchor.mp3`](../media-manifest.json#bell_anchor.mp3)（14.40秒）
  - WAV 原本（Windows PC）：`C:\work\Irodori-TTS\voices\ruosuen\anchors_wav\bell_anchor.wav`
- **推奨パラメータ（新台詞生成時）**
  - `cfg_scale_speaker`: `2.8`（演技幅・落差を殺さないため低めに設定）
  - `cfg_scale_style`: `6.5`
  - `cfg_scale_tag`: `6.5`
  - `duration_scale`: 焦り・笑顔は `0.94〜0.96`、困り顔・説明は `1.00〜1.02`
- **感情別テンプレート（Style Caption ＋ タグ）**
  - **駆け込み・焦り**
    - タグ：`[breathless, urgent]<fast>...</fast>[quick inhale]...`（※短い台詞冒頭の `[panting]` はノイズ化しやすいので避ける）
    - Style：`真っ直ぐで頑張り屋な女性が、息を弾ませて全力で駆け込んできた必死の呼び止め。ハキハキと張りのある声で、切迫感と一生懸命さが溢れる生き生きとした演技。`
  - **驚き・困り果て（落差の谷）**
    - タグ：`[startled, breathy]えっ！？[brief pause]<soft>[worried, hesitant]……...</soft>`
    - Style：`普段は元気な頑張り屋が、一瞬凍りついてから急にシュンと肩を落とし、本当に困り果てて心細そうに声を落とす、ギャップがグッとくる自然な演技。`
  - **好意を向ける笑顔（落差の山）**
    - タグ：`[cheerful, energetic]...<emphasis>...</emphasis>！`（または `[cheerful, smiling tone]`）
    - Style：`落ち込んでいた表情から一転、パッと目が輝いて満面の笑顔が弾けるように、相手への真っ直ぐな好意と期待を込めて明るく呼びかける最高の笑顔の演技。`
  - **依頼説明・通常会話**
    - タグ：`[earnest, animated]` または `[cheerful, conversational]`
    - Style：`親しみのある敬語で、相手の目を見ながら一生懸命に事情を伝える、明るく誠実で生き生きとした話し方。`
- **アンカー生成時の原 Voice Caption（参考記録）**
  - `明るく張りのある、澄んだ高めの若い女性の声。芯が通ってハキハキと響き、軽やかでクリアな質感。`

---

### ③ タッカー（狐人の仲介商）

- **キャラクター像・演出意図**
  - 知的で洒落た、成熟した男性（30代後半〜40代前半の印象）。**自然で柔らかい低め〜中低音** で、わずかに乾いた響きがあるが、過度にガサガサさせず重苦しくもしない。
  - 交渉事に慣れた商売人であり、常に精神的な余裕がある。言葉を急がず、適度な間を取りながら、相手の反応を楽しむように話す。
  - 声には **微かな笑みと皮肉・ユーモア** が含まれているが、攻撃的にならず親しみやすさを残す。**芝居がかった悪役口調・大げさな含み笑いタグ（`[chuckle]` 多用）・アニメ的誇張を避け、自然な会話劇としての演技** を重視する。発声は軽やかに、語尾は柔らかく、抑揚は控えめに。
  - 普段は善意や優しさを商売という理屈と軽口で覆い隠しているが、**本当に真剣な場面では飾り気がなくなり、落ち着いた誠実な声** になる。
- **固定ボイスアンカー（2クリップ複数参照 `ref_wavs` を推奨）**
  - Primary（リポジトリ MP3）：[`campaign/audio/../media-manifest.json#tucker_anchor_primary.mp3`](../media-manifest.json#tucker_anchor_primary.mp3)（11.40秒・皮肉会話劇ベース）
  - Secondary（リポジトリ MP3）：[`campaign/audio/../media-manifest.json#tucker_anchor_secondary.mp3`](../media-manifest.json#tucker_anchor_secondary.mp3)（5.68秒・余裕の返しベース）
  - WAV 原本（Windows PC）：
    - `C:\work\Irodori-TTS\voices\ruosuen\anchors_wav\tucker_anchor_primary.wav`
    - `C:\work\Irodori-TTS\voices\ruosuen\anchors_wav\tucker_anchor_secondary.wav`
- **推奨パラメータ（新台詞生成時）**
  - `cfg_scale_speaker`: `3.4`
  - `cfg_scale_style`: `5.5〜5.8`
  - `cfg_scale_tag`: `5.0〜5.2`
  - `duration_scale`: `1.03〜1.04`（言葉を急がない余裕の間）
- **場面別テンプレート（Style Caption ＋ タグ）**
  - **独り言・一息つく余裕**
    - タグ：`[relaxed, conversational]...[brief pause]...`
    - Style：`自然な会話劇としての落ち着いた大人の演技。仕事を終えた静かな満足感と余裕を込め、発声は軽やかに、語尾は柔らかく、抑揚は控えめに呟く。`
  - **皮肉・ベルへの軽口**
    - タグ：`[wryly amused]...[brief pause]...`
    - Style：`相手の反応を楽しむように、微かな笑みと皮肉を効かせた自然な会話劇。攻撃的にならず親しみやすさを残し、言葉を急がず適度な間を取り、語尾は柔らかく抑揚は控えめに。`
  - **商談・冒険者への誘い**
    - タグ：`[amused, smiling tone]...[brief pause]...`
    - Style：`交渉事に慣れた商売人の精神的な余裕と、微かなユーモアが滲む自然な会話劇。語尾を柔らかく抜きながら、相手が思わず興味を引かれる親しみやすさと知性で軽く誘う。`
  - **真剣な場面（冗談が消えるとき）**
    - タグ：`[calm, earnest]` または `[serious, composed]`
    - Style：`普段の軽口や冗談を一切外し、飾り気のない落ち着いた誠実な声で真っ直ぐ語る、静かで芯のある会話劇の演技。`
- **アンカー生成時の原 Voice Caption（参考記録）**
  - `低めの音域を持つ、知的で成熟した大人の男性の声。わずかに乾いた響きを含む柔らかい低音で、過度に重すぎない滑らかな質感。`

---

## 3. 新しい台詞を再現生成する手順（コピペ用テンプレート）

### 3.1 Windows PC での実行コマンド
SSH 経由では `uv` のジャンクション解決が `os error 448` になる場合があるため、以下で直接 Python 3.12 と `.venv` を指定して実行する（ローカル PowerShell からは `uv run --no-sync python ...` でも可）：

```powershell
$env:PYTHONUTF8 = '1'
$env:PYTHONPATH = 'C:\work\Irodori-TTS\.venv\Lib\site-packages;C:\work\Irodori-TTS'
Set-Location C:\work\Irodori-TTS
& 'C:\Users\kiue2\AppData\Roaming\uv\python\cpython-3.12.16-windows-x86_64-none\python.exe' -u your_script.py
```

### 3.2 再現用 Python スクリプト雛形
```python
from pathlib import Path
from irodori_tts.inference_runtime import (
    InferenceRuntime, RuntimeKey, SamplingRequest, download_hf_checkpoint, save_wav
)

ANCHOR_DIR = Path(r"C:\work\Irodori-TTS\voices\ruosuen\anchors_wav")
OUT_DIR = Path(r"C:\work\Irodori-TTS\outputs\new_lines")
OUT_DIR.mkdir(parents=True, exist_ok=True)

checkpoint = download_hf_checkpoint("Aratako/Irodori-TTS-v5-Small")
runtime = InferenceRuntime.from_key(
    RuntimeKey(checkpoint=str(checkpoint), model_device="cuda", codec_device="cuda")
)

# 役ごとの既定プリセット（ref_wav / ref_wavs は WAV 原本を優先、無ければリポジトリの MP3 でも読込可）
PROFILES = {
    "goddess": dict(
        ref_wav=str(ANCHOR_DIR / "goddess_narrator_anchor.wav"),
        cfg_scale_speaker=4.0, cfg_scale_style=5.5, cfg_scale_tag=5.0, duration_scale=1.05,
    ),
    "bell": dict(
        ref_wav=str(ANCHOR_DIR / "bell_anchor.wav"),
        cfg_scale_speaker=2.8, cfg_scale_style=6.5, cfg_scale_tag=6.5, duration_scale=0.98,
    ),
    "tucker": dict(
        ref_wavs=[
            str(ANCHOR_DIR / "tucker_anchor_primary.wav"),
            str(ANCHOR_DIR / "tucker_anchor_secondary.wav"),
        ],
        cfg_scale_speaker=3.4, cfg_scale_style=5.5, cfg_scale_tag=5.0, duration_scale=1.04,
    ),
}

# 例：タッカーの新規台詞を 4 テイク収録してベストを選ぶ
req = SamplingRequest(
    text="[amused, smiling tone]それで、[brief pause]報酬はいくらだい？",
    style_caption="金に執着するのではなく、当然の確認事項として自然な余裕で尋ねる会話劇。語尾は柔らかく抑揚は控えめに。",
    num_candidates=4,
    seed=12345,
    **PROFILES["tucker"],
)
res = runtime.synthesize(req, log_fn=None)
for i, audio in enumerate(res.audios, start=1):
    save_wav(str(OUT_DIR / f"tucker_reward_t{i}.wav"), audio, res.sample_rate)
```

### 3.3 収録後の仕上げ（マスタリング基準）
1. 4〜6テイクを試聴し、**読み間違い・ノイズなし・感情の自然さ** で各行のベストテイクを選定。
2. 前後の無音エッジをトリム（前後 35ms パッド＋12ms フェードイン／アウト）し、アクティブ RMS を揃える（女神 `0.135`／ベル `0.145`／タッカー `0.148`、ピーク上限 `-1.0 dBFS`）。
3. 原本 48kHz WAV は Windows PC 側へ保全し、GitHub 格納用は `ffmpeg -i in.wav -ac 1 -ar 48000 -c:a libmp3lame -b:a 128k out.mp3` で軽量化して登録する。
4. 難読語・固有名詞（例：`空雪花` の読み等）は読み間違い防止のため、台本上でひらがな・カタカナ表記を確認してから生成する。

---

## 4. 音声資産台帳・原本保全記録（2026-12-15）

### 4.1 固定ボイスアンカー（`dm/npcs/../media-manifest.json#`）
| ファイル | 尺 | WAV原本 (bytes) | MP3 (bytes) | 削減率 | MP3 SHA-256（先頭16桁） | WAV原本 SHA-256（先頭16桁） |
|---|---:|---:|---:|---:|---|---|
| `goddess_narrator_anchor.mp3` | 8.60s | 825,644 | 138,668 | 83.2% | `7ff4b60e1de1e8fe` | `bcf1dc35cabdf6d6` |
| `bell_anchor.mp3` | 14.40s | 1,382,444 | 231,212 | 83.3% | `22e28f0372bb930b` | `1551b477caa2f180` |
| `tucker_anchor_primary.mp3` | 11.40s | 1,094,444 | 183,212 | 83.3% | `0abb09ad959c7d38` | `576b6433cf52b4a3` |
| `tucker_anchor_secondary.mp3` | 5.68s | 545,324 | 91,820 | 83.2% | `474fd683e781b077` | `423f3ff1eb645411` |

### 4.2 第一話オープニング v9 マスター音声（`dm/episode-01/opening-voice/`）
| ファイル | 担当・内容 | 尺 | WAV原本 (bytes) | MP3 (bytes) | 削減率 | MP3 SHA-256（先頭16桁） |
|---|---|---:|---:|---:|---:|---|
| `cue01_narration.mp3` | 女神ナレーター：暗転プロローグ | 26.66s | 2,559,590 | 427,436 | 83.3% | `260e5aef056ba70b` |
| `cue06_tucker.mp3` | タッカー：「さて。今年の仕事も〜」 | 3.46s | 332,216 | 56,492 | 83.0% | `2ddea6d4c60ab00b` |
| `cue07_bell.mp3` | ベル：「待って、待ってください！〜」 | 4.06s | 389,400 | 65,708 | 83.1% | `d7090bc168309b69` |
| `cue08_tucker.mp3` | タッカー：「おや、ベル。残念だが〜」 | 5.28s | 506,782 | 85,292 | 83.2% | `0916932ce72e3b3b` |
| `cue09_bell.mp3` | ベル：「えっ！？ ……どうしましょう〜」 | 6.02s | 578,358 | 97,580 | 83.1% | `c49b6fd15207714c` |
| `cue10_tucker.mp3` | タッカー：「おや、あんたら。仕事を〜」 | 5.79s | 556,330 | 93,740 | 83.2% | `5f5649a228ed90a4` |
| `cue10b_bell.mp3` | ベル：「よかったら、皆さんも！」 | 1.45s | 139,102 | 24,236 | 82.6% | `0facb7ae1120a32d` |
| `opening_full_master.mp3` | 通し試聴マスター（Cue 1→6〜10b） | 56.21s | 5,396,554 | 900,524 | 83.3% | `1e8917d6427085d9` |

- 全 MP3 ファイルは 48kHz モノラル 128kbps (`libmp3lame`) でエンコードし、転送後のサイズ・SHA-256 照合および試聴確認済み。
- 未圧縮 48kHz 16bit WAV 原本は Windows PC (`C:\work\Irodori-TTS\voices\ruosuen\`) に保全済み。
