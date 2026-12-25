# ストレージとメディア配信運用規約（Cloudflare Pages ＋ Google Drive）

## 1. 役割分担（2026-12-25 作者承認：クレカ登録不要・完全無料構成）

| 基盤 | 役割 | 置くもの | 置かないもの |
|---|---|---|---|
| **GitHub (`DaD_Ruosuen`)** | **頭脳・テキスト正本・コード** | `world/`、`campaign/` テキスト、`episodes/` テキスト・`episode.json`、`site/`（現役公開のみ）、`scripts/`、`guides/`、`.agents/skills/`、**`media-manifest.json`** | `.mp4`、`.wav`、`.blend`、`.glb`、`.psd`、`.zip`、`.part*`、2 MB超のファイル |
| **Cloudflare Pages (`ruosuen-assets`)** | **Web メディア配信CDN（≤ 25 MiB）**<br>`https://ruosuen-assets.pages.dev` | BGM・4ステム・SE・声、投影静止画・立ち絵、印刷PDF、マップ、Visual Bible 基準画・参照画、keshin2d モデル（すべて 25 MiB 以下・無制限帯域・クレカ不要） | 25 MiB 超の動画ファイル、テキスト正本、個人情報 |
| **Google Drive (`DaD_Ruosuen_Media/`)** | **動画正本・大型マスター保管庫（> 25 MiB・非公開）** | 上映動画 MP4（61.19 MB 等）および今後の 25 MiB 超マスター資産（フォルダ階層を GitHub パス規約と統一） | テキスト正本、Web からの直接ストリーミング配信リンク |
| **GitHub Pages** | **プレイヤー公式ポータル** | `site/` のみを GitHub Actions（`deploy-pages.yml`）で配信。URL：`https://makeinu1.github.io/DaD_Ruosuen/` | `campaign/`・`episodes/`・`world/` |
| **Cloudflare Pages（アプリ）** | **DMコンソール配信** | 第1話凍結版（`ruosuen-opening`）、第2話以降の汎用コンソール v4 | プレイヤー公式ポータル |
| **Private GitHub (`DaD_Ruosuen-ep01-archive`)** | **第1話 完全冷凍アーカイブ** | 2026-12-24 以前の全コミット履歴・旧映像・Blender原本・旧コンソール | 新規開発 |

Notion はテキスト正本として廃止。Cloudflare R2 は将来必要になった場合に同一の `r2_key` 体系のまま移行できるようスキーマ互換を維持する。

## 2. メディア階層規約

### 2-1. Cloudflare Pages（`https://ruosuen-assets.pages.dev/`、25 MiB 以下）

```text
https://ruosuen-assets.pages.dev/
├── campaign/
│   ├── audio/bgm/                  # 共通BGM 6曲
│   ├── audio/bgm/stems/<track>/    # 4ステム 12本
│   ├── audio/bgm-bonus/            # 予備BGM 2曲（結合済み）
│   ├── audio/foley/                # contacts.flac
│   ├── audio/voice-anchors/        # Irodori-TTS 固定声アンカー 4本
│   ├── visual-bible/anchors/       # スタイル親画・ベル＆タッカー・ラウル基準画
│   ├── visual-bible/party/         # 4PC立ち絵＋三面図
│   ├── visual-bible/references/    # 美術参照画
│   ├── maps/                       # AREA 1 改訂04 / 広域図v3 / 西広場図
│   └── npcs/portraits/             # 共通NPC立ち絵
└── episodes/
    └── ep01/
        ├── stills/                 # hd-pixel-a2 / projection / approved-lake / workshop / title-living
        ├── opening-voice/ver4/     # 開幕Ver.4 音声 18本
        ├── print/                  # 印刷PDF一式
        ├── maps/                   # 洞窟案Cベースマップ
        ├── flower-v09/             # FL-01 v0.9 参照PNG
        └── keshin2d/models/        # ベル＆タッカー実行用モデル
```

### 2-2. Google Drive（`DaD_Ruosuen_Media/`、動画正本・25 MiB 超・非公開）

```text
DaD_Ruosuen_Media/
├── README.txt                      # 構成・SHA-256台帳メモ
├── campaign/                       # 今後の大型キャンペーン原本（>25 MiB）
└── episodes/
    └── ep01-winter-flower/
        └── video/
            └── Ruosuen-E01-A10-1080p-screening.mp4  # 61.19 MB（非公開・本人のみ）
```

## 3. `media-manifest.json` スキーマ

```json
{
  "schema_version": "1.0",
  "scope": "campaign",
  "storage_backend": "cloudflare_pages",
  "cloudflare_pages_project": "ruosuen-assets",
  "r2_bucket_suggested": "ruosuen-assets",
  "r2_public_base_url": "https://ruosuen-assets.pages.dev",
  "source_archive_repo": "Makeinu1/DaD_Ruosuen-ep01-archive",
  "source_commit": "<40-char SHA>",
  "assets": [
    {
      "id": "bgm:plaza",
      "category": "audio_bgm",
      "r2_key": "campaign/audio/bgm/plaza.mp3",
      "source_path": "dm/music/table-mix/plaza.mp3",
      "sha256": "<64-char lowercase hex>",
      "bytes": 3071468,
      "content_type": "audio/mpeg",
      "description": "...",
      "upload_status": "verified"
    }
  ]
}
```

- `upload_status`: `"pending_r2_upload"` → `"uploaded"` → `"verified"`（SHA-256 照合済み）。
- Google Drive に保管する 25 MiB 超の動画正本等には、該当アセット項目へ `storage_backend: "google_drive"`, `gdrive_folder_path`, `gdrive_file_id`, `gdrive_web_view_link`, `sharing: "private_owner_only"` を記録する。
- `source_parts[]`: 分割保管されていたMP3を結合してアップロードする項目に使用。
- 全PRで `scripts/verify-repo-hygiene.mjs` が ID・キーの一意性、SHA-256形式、サイズ>0 を自動検査する。

## 4. CORS & キャッシュ設定（Cloudflare Pages `_headers`）

- **Access-Control-Allow-Origin**：`*`（`https://makeinu1.github.io`, `https://*.pages.dev`, `http://127.0.0.1:*`, `http://localhost:*` からの `GET`/`HEAD` をすべて許可）
- **Access-Control-Allow-Methods**：`GET, HEAD, OPTIONS`
- **Access-Control-Allow-Headers**：`*`
- **Cache-Control**：`public, max-age=31536000, immutable`（内容を差し替える場合は必ずキー名またはクエリ版数を変える）。
- **robots.txt**：`Disallow: /` を配置し、クローラーの不要な巡回を抑止。

## 5. GitHub ハード制限（CI強制）

- 1ファイル **最大 2 MB（2,097,152 bytes）**。
- 禁止拡張子：`.mp4`, `.mov`, `.avi`, `.mkv`, `.wav`, `.aiff`, `.blend`, `.glb`, `.gltf`, `.fbx`, `.psd`, `.xcf`, `.zip`, `.tar.gz`, `.part00`〜`.part99`。
