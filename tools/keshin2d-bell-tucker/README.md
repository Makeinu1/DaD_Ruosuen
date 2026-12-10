# ベル＆タッカー 既存原画・三面図 × Keshin2D 連携キット

> **2026-12-10 注記**：このキットの「クイック生成」は今の Keshin2D では表示できないことを [#111](https://github.com/Makeinu1/DaD_Ruosuen/pull/111) で確認した（[検証結果](../portrait-motion-lab/README.md)）。ベルとタッカーの動く立ち絵の現行は [`tools/portrait-motion-lab/`](../portrait-motion-lab/README.md)。入力の正面原画は、閉じた PR #66 のブランチ `prototype/vector-avator-bell-tucker` にある。

`Makeinu1/DaD_Ruosuen` にある**承認済みの既存原画 PNG**と**2D 三面図**をそのまま使い、[rotejin/Keshin2D](https://github.com/rotejin/Keshin2D) で可動 2D モデル（`ruosuen_bell` / `ruosuen_tucker`）を生成し、`dm/episode-01/session-console/opening-stage.html` へ透過連携するための手順書・スクリプト集です。

## 使用する既存正本素材（新規描き直しなし）

| キャラ | 正面原画（Keshin2D 主入力 `src.png`） | 2D 三面図（側面・背面・造形補助） |
|---|---|---|
| **ベル** (`ruosuen_bell`) | `prototype/vector-avator-bell-tucker:world/npcs/art/avatar-fronts/bell-front.png`（`1086×1448` RGBA） | `dm/episode-01/opening-mole-inn/npc-bell-tucker-3d/review/bell-turnaround-reference-comparison.webp`（上段 3 コマ） |
| **タッカー** (`ruosuen_tucker`) | `prototype/vector-avator-bell-tucker:world/npcs/art/avatar-fronts/tucker-front.png`（`1086×1448` RGBA） | `dm/episode-01/opening-mole-inn/npc-bell-tucker-3d/review/tucker-turnaround-reference-comparison.webp`（上段 3 コマ） |

※ 造形ロックは `dm/episode-01/stills/VISUAL_BIBLE.md`（v1.2）に準拠（完全な兎顔・狐人顔の維持、人間顔化禁止、ケモ耳独立物理）。

## 手順 1：Windows ローカルで入力素材を抽出

```bash
# 1) Keshin2D をローカルへ取得（未取得の場合）
git clone https://github.com/rotejin/Keshin2D.git C:\work\Keshin2D

# 2) DaD_Ruosuen ルートで既存正面原画＋三面図を抽出し、Keshin2D 側 char.json を同期
python tools/keshin2d-bell-tucker/prepare_inputs.py --keshin2d-dir C:\work\Keshin2D
```

抽出先（既定：`dm/episode-01/session-console/local-assets/keshin2d-inputs/`、`.gitignore` 対象）に以下が生成されます。
- `ruosuen_bell/src.png`, `bell_turnaround_3view.png`, `bell_ref_{front,right_side,back}.png`
- `ruosuen_tucker/src.png`, `tucker_turnaround_3view.png`, `tucker_ref_{front,right_side,back}.png`

## 手順 2：Keshin2D `partsgen` でモデル生成（Windows）

`C:\work\Keshin2D\partsgen\README.md` に従って環境構築（`.venv` / `install-upscaler` / `pipeline.py check`）後、`partsgen/MASTER_PROMPT.md` の画像パスとキャラ名を `prepare_inputs.py` の出力値へ差し替えて実行します。

- キャラ名：`ruosuen_bell` / `ruosuen_tucker`
- **重要**：獣人キャラのため、段階 0〜1 で `VISUAL_BIBLE.md` の「完全な兎顔・狐人顔（人間顔化禁止）」「人の耳を作らずケモ耳を `extras.layers`＋`extras.physics` で独立揺れ物化」を明記してください（`chars/ruosuen_*/char.json` に初期メモを格納済み）。
- 出力先：`C:\work\Keshin2D\models\ruosuen_bell\` および `C:\work\Keshin2D\models\ruosuen_tucker\`

## 手順 3：オープニングステージ（`opening-stage.html`）との連携

`dm/episode-01/session-console/opening-stage.html` と `serve.py` は以下の 2 通りの Keshin2D 連携に対応しています（Keshin2D が無い環境では自動的に従来の `op-sprites/` へフォールバックします）。

### 方法 A：同一オリジン同梱（最も簡単・CORS なし）
`C:\work\Keshin2D` のランタイム一式（`index.html`, `js/`, `vendor/`, `hands/`, `models/ruosuen_bell/`, `models/ruosuen_tucker/`）を以下へコピーまたはジャンクション接続します。

```text
dm/episode-01/session-console/local-assets/keshin2d/
```

`python3 dm/episode-01/session-console/serve.py` を起動すると `/api/assets` が自動検出し、`opening-stage.html` 上のタッカーとベルが透過 Keshin2D アバターで表示されます。

### 方法 B：Keshin2D ローカルサーバーへ直接接続（Cue 連動で表情・演技をリアルタイム制御）
Keshin2D サーバーを起動した状態で、`opening-stage.html` にクエリパラメータを付けて開きます。

```text
# タッカーとベルを別ポートで起動した場合（各キャラへ独立して expr/act 合図を送信）
http://127.0.0.1:8765/opening-stage.html?keshin2d=http://127.0.0.1:8770&keshin2dBell=http://127.0.0.1:8771&tuckerModel=ruosuen_tucker&bellModel=ruosuen_bell
```

Cue 6〜10 の進行に合わせて、表情・演技の合図（`expr:笑顔`、`expr:びっくり`、`expr:困り` 等）が自動送信されます。

## クイック生成（Codex 不要・既存原画ピクセルそのまま分割）

Windows の Codex CLI を使わず、承認済み正面原画 PNG（`bell-front.png` / `tucker-front.png`）のピクセルをそのまま体・頭・左右の耳・尾・スカーフへ透過分割して `Keshin2D` モデルを即座に生成することもできます。

```bash
python tools/keshin2d-bell-tucker/prepare_inputs.py
python tools/keshin2d-bell-tucker/build_keshin2d_models.py \
  --inputs-dir dm/episode-01/session-console/local-assets/keshin2d-inputs \
  --keshin2d-dir dm/episode-01/session-console/local-assets/keshin2d
```
