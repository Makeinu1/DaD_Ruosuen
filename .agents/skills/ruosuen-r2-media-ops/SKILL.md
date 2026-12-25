---
name: ruosuen-r2-media-ops
description: Cloudflare R2 binary asset governance, WebP/MP3 optimization, and media-manifest.json synchronization for DaD_Ruosuen. Use whenever adding, replacing, auditing, or handing off binary media (images, audio, video, PDFs) so GitHub stays lightweight (<30MB).
---

# ruosuen-r2-media-ops

## Golden Rules
- **GitHub holds text + manifests only.** Never commit files > 2 MB or forbidden extensions (`.mp4`, `.mov`, `.wav`, `.blend`, `.glb`, `.fbx`, `.psd`, `.zip`, `.part*`).
- **Cloudflare R2 (`ruosuen-assets`)** stores all campaign and episode binaries per `guides/storage-and-r2.md`.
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
4. **Upload & verify on R2**:
   - Since Cloudflare integration lives in the user's Gemini app (when no local `CLOUDFLARE_API_TOKEN` is configured), output a concise copy-paste handoff prompt listing exact `r2_key`, `source_path`, `sha256`, `bytes`, and `content_type`.
   - Once uploaded and verified, set `upload_status: "verified"` and ensure `r2_public_base_url` is populated.
5. **Run hygiene gate**:
   ```sh
   node scripts/verify-repo-hygiene.mjs
   ```
   Ensure zero errors on manifest integrity, file size limits, and forbidden extensions.
