---
name: ruosuen-r2-media-ops
description: Binary asset governance for DaD_Ruosuen using Cloudflare Pages (<=25 MiB), Google Drive (>25 MiB private), WebP/MP3 optimization, and R2-compatible media-manifest.json synchronization. Use whenever adding, replacing, auditing, or handing off binary media (images, audio, video, PDFs) so GitHub stays lightweight (<30MB).
---

# ruosuen-r2-media-ops

## Golden Rules
- **GitHub holds text + manifests only.** Never commit files > 2 MB or forbidden extensions (`.mp4`, `.mov`, `.wav`, `.blend`, `.glb`, `.fbx`, `.psd`, `.zip`, `.part*`).
- **Cloudflare Pages (`ruosuen-assets` -> `https://ruosuen-assets.pages.dev`)** serves all campaign and episode web binaries `<= 25 MiB` (credit-card-free, unlimited bandwidth) per `guides/storage-and-r2.md`.
- **Google Drive (`DaD_Ruosuen_Media/`)** stores videos and large original masters `> 25 MiB` privately in structured folders mirroring repository paths (`campaign/`, `episodes/<ep>/video/`).
- **Public portal (`site/`)** keeps its small active WebP set directly inside `site/assets/` so GitHub Pages remains self-contained.

## Adding or Replacing Media
1. **Optimize first**:
   - Images -> WebP (start at quality 85; preserve readability/alpha/color; resize to display/projection needs).
   - Audio -> MP3 VBR from lossless WAV master (`-q:a 3` stereo, `-q:a 5` stems); never re-compress already-approved MP3s without checking degradation.
   - Do not modify or overwrite approved originals without explicit author approval.
2. **Compute deterministic metadata**:
   - Exact lowercase SHA-256 (64 hex chars), byte size, MIME `content_type`, and canonical `r2_key` (`campaign/...` or `episodes/epXX/...`).
3. **Update manifest**:
   - Add/update entry in `campaign/media-manifest.json` or `episodes/epXX/media-manifest.json` with `upload_status: "pending_r2_upload"`.
4. **Upload & verify**:
   - Files `<= 25 MiB`: deploy to Cloudflare Pages project `ruosuen-assets` (`https://ruosuen-assets.pages.dev`) with CORS + `Cache-Control: public, max-age=31536000, immutable` and verify live HTTP 200 + SHA-256.
   - Files `> 25 MiB` (videos / heavy masters): upload to Google Drive under `DaD_Ruosuen_Media/<scope>/<category>/` (private owner-only), verify round-trip SHA-256, and record `storage_backend: "google_drive"`, `gdrive_folder_path`, `gdrive_file_id`, `gdrive_web_view_link`, and `sharing: "private_owner_only"`.
   - Once uploaded and verified, set `upload_status: "verified"` and ensure `r2_public_base_url` is populated.
5. **Run hygiene gate**:
   ```sh
   node scripts/verify-repo-hygiene.mjs
   ```
   Ensure zero errors on manifest integrity, file size limits, and forbidden extensions.
