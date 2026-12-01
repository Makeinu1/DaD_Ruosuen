#!/usr/bin/env python3
"""Serial handoff and pixel QC for the Episode 1 projection stills."""

import argparse
import fcntl
import hashlib
import io
import json
import re
from pathlib import Path

from PIL import Image, ImageChops, ImageCms, ImageDraw, ImageOps

STILLS = Path(__file__).resolve().parent
REPO = STILLS.parents[2]
PROMPTS = STILLS / "prompts"
PROJECTION_SIZE = (1920, 1080)
PREVIEW_SIZE = (480, 270)
SRGB_PROFILE = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB"))
SRGB = SRGB_PROFILE.tobytes()
BANNED = re.compile(
    r"\b(?:masterpiece|4K|8K|ultra-detailed|highly detailed|epic|cinematic|"
    r"magical|stunning|sharp focus|flawless)\b", re.I
)
HARD_CHECKS = (
    "地上の雪・霜・降雪と昼間の点灯",
    "地下PORT・大空洞の水面・水辺・通常帆船",
    "現代工業製品",
    "可読文字・看板・ロゴ・透かし・枠",
    "未承認の紋章・旗・宗教記号",
    "浮羽の位置と三枚翼・禁止船型",
    "人物・獣人の顔と描画様式",
    "空雪花の造形・発光、鯨・花雪の先出し",
    "無根拠の発光要素・構造・パースの破綻",
    "012/013のカメラ・岩・葉・水位の固定",
)
FIGURES_REQUIRED = {"001", "002", "003", "004", "005", "019", "021", "023"}
RUBRIC = (
    "主題とプレイ価値", "筆致・画風・色", "光源・尺度・接地", "設定・地形",
    "前後連続性", "投影視認性", "情報開示・自由度",
)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def publish_files(files):
    staged = []
    try:
        for path, data in files.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            temporary = path.with_name(f".{path.name}.tmp")
            staged.append((temporary, path))
            temporary.write_bytes(data)
        for temporary, path in staged:
            temporary.replace(path)
    finally:
        for temporary, _ in staged:
            temporary.unlink(missing_ok=True)


def atomic_write(path, data):
    publish_files({path: data})


def write_text(path, content):
    atomic_write(path, content.encode("utf-8"))


def write_json(path, data):
    write_text(path, json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def image_png(data):
    image = Image.open(io.BytesIO(data))
    require(image.format == "PNG" and not image.is_animated, "Expected a single PNG frame")
    image.load()
    return image


def webp_bytes(image):
    out = io.BytesIO()
    image.save(out, "WEBP", quality=85, method=6, icc_profile=SRGB)
    return out.getvalue()


def candidate_dir(store, scene_id, sha):
    return store / scene_id / sha


def original_path(store, scene_id, sha):
    return candidate_dir(store, scene_id, sha) / f"{scene_id}-r01.png"


def verified_original(store, scene_id, sha):
    path = original_path(store, scene_id, sha)
    require(digest(path.read_bytes()) == sha, f"Original SHA-256 changed for {scene_id}")
    return path


def validate_prompt(prompt, style_lock, reference_count):
    prompt = prompt.replace("\r\n", "\n")
    headings = list(re.finditer(r"^\[([1-5])\. [^\n]+\]$", prompt, flags=re.M))
    require([item.group(1) for item in headings] == list("12345"), "Expected five ordered prompt slots")
    require(
        prompt[headings[3].end():headings[4].start()].strip() == style_lock,
        "Slot 4 differs from the verbatim style lock",
    )
    require(not BANNED.search(prompt), "A prohibited prompt term is present")
    bindings = re.findall(r"^Image (\d+):", prompt[:headings[0].start()], re.M)
    require(bindings == [str(i + 1) for i in range(reference_count)], "Image binding order differs")


def references_for(scene, store, state):
    paths = []
    for reference in scene["references"]:
        if reference.startswith("@"):
            scene_id = reference[1:]
            sha = state.get(scene_id, {}).get("accepted")
            require(sha, f"Previous scene {scene_id} has no QC approval")
            path = verified_original(store, scene_id, sha)
        else:
            path = (REPO / reference).resolve()
            require(path.is_relative_to(REPO) and path.is_file(), f"Missing reference {reference}")
        paths.append(str(path))
    return paths


def next_scene(scenes, state):
    return next((scene for scene in scenes if not state.get(scene["id"], {}).get("accepted")), None)


def projection_crop(size, requested):
    width, height = size
    if requested:
        left, top, right, bottom = requested
        require(0 <= left < right <= width and 0 <= top < bottom <= height, "Crop is out of bounds")
        require((right - left) * 9 == (bottom - top) * 16, "Crop must be exactly 16:9")
        return tuple(requested)
    units = min(width // 16, height // 9)
    require(units > 0, "PNG is too small to fit a 16:9 crop")
    left, top = (width - 16 * units) // 2, (height - 9 * units) // 2
    return left, top, left + 16 * units, top + 9 * units


def proof_images(webp, folder):
    with Image.open(io.BytesIO(webp)) as encoded:
        require(
            encoded.format == "WEBP" and encoded.size == PROJECTION_SIZE and encoded.info.get("icc_profile") == SRGB,
            "Projection WebP failed size or profile verification",
        )
        preview = encoded.resize(PREVIEW_SIZE, Image.Resampling.LANCZOS)
    gray = ImageOps.grayscale(preview)
    five_value = gray.point([min(value // 51, 4) * 63 for value in range(256)])
    for name, image in {"color": preview, "grayscale": gray, "five-values": five_value}.items():
        image.save(folder / f"{name}-480x270.png")
    histogram = gray.histogram()
    pixel_count = preview.width * preview.height
    return {
        "five_luminance_bands_pct": [
            round(100 * sum(histogram[start:end]) / pixel_count, 2)
            for start, end in ((0, 51), (51, 102), (102, 153), (153, 204), (204, 256))
        ],
        "luma_0_to_8_pct": round(100 * sum(histogram[:9]) / pixel_count, 3),
        "luma_extrema": gray.getextrema(),
    }


def editable_mask(mask):
    if "A" in mask.getbands() or "transparency" in mask.info:
        editable = mask.convert("RGBA").getchannel("A").point(lambda x: 255 if x == 0 else 0)
    else:
        editable = mask.convert("L")
        require(editable.histogram()[0] + editable.histogram()[255] == mask.width * mask.height,
                "Grayscale mask must be binary")
    require(editable.getextrema() == (0, 255), "Mask needs both an editable and protected region")
    return editable


def outside_mask(base, candidate, editable):
    require(base.size == candidate.size == editable.size, "Baseplate, edit and mask dimensions differ")
    protected = ImageOps.invert(editable)
    diff = ImageChops.difference(base.convert("RGBA"), candidate.convert("RGBA"))
    changed = diff.getchannel("R")
    for channel in "GBA":
        changed = ImageChops.lighter(changed, diff.getchannel(channel))
    changed = changed.point(lambda x: 255 if x else 0)
    outside = ImageChops.multiply(changed, protected)
    return {
        "mask_editable_px": editable.histogram()[255],
        "protected_changed_px": outside.histogram()[255],
        "editable_changed_px": ImageChops.multiply(changed, editable).histogram()[255],
    }


def to_srgb(image):
    rgb = image.convert("RGB")
    if profile := image.info.get("icc_profile"):
        source = ImageCms.getOpenProfile(io.BytesIO(profile))
        return ImageCms.profileToProfile(rgb, source, SRGB_PROFILE)
    return rgb


def decoded_projection_delta(base_webp, edited_webp, editable):
    with Image.open(io.BytesIO(base_webp)) as base, Image.open(io.BytesIO(edited_webp)) as edited:
        require(base.format == edited.format == "WEBP" and base.size == edited.size == PROJECTION_SIZE,
                "Both projections must be 1920×1080 WebP images")
        return outside_mask(base, edited, editable)


def inspect(args, scene, manifest, state, stage):
    scene_id = scene["id"]
    png = args.png.read_bytes()
    sha = digest(png)
    attempts = stage["attempts"]
    last = attempts[-1] if attempts else None
    if last and last["decision"] == "pending":
        require(last["sha256"] == sha, "Resolve the current attempt before staging a different one")
        return last["metrics"]
    require(all(attempt["sha256"] != sha for attempt in attempts), "This exact PNG has already been reviewed")
    if last:
        require(args.change and args.change.strip(), "Record the single changed variable with --change")
    if args.edit:
        require(last and last["decision"] == "Targeted fix", "An edit requires a targeted-fix decision")
        previous_edit_count = last["edits_in_series"]
        require(previous_edit_count < 2, "The two-edit cap is reached. Regenerate in a new session")
    else:
        previous_edit_count = -1
    baseline_path = PROMPTS / f"{scene_id}.txt"
    baseline_prompt = baseline_path.read_bytes()
    executed_prompt = args.prompt.read_bytes() if args.prompt else baseline_prompt
    prompt = executed_prompt.decode("utf-8")
    validate_prompt(prompt, manifest["style_lock"], len(scene["references"]))
    references = references_for(scene, args.store, state)
    native = image_png(png)
    require(native.convert("RGBA").getchannel("A").getextrema() == (255, 255), "Projection original must be opaque")
    submitted_references = {}
    for number_text, reference_path in args.reference:
        number = int(number_text)
        require(1 <= number <= len(references) and number not in submitted_references,
                "Reference adjustment must name one existing image index")
        require(not scene["references"][number - 1].startswith("@"), "QC-locked image references cannot be adjusted")
        require(args.change, "Document the static reference adjustment with --change")
        adjusted = Path(reference_path).read_bytes()
        with Image.open(io.BytesIO(adjusted)) as image:
            require(image.format in ("PNG", "WEBP") and not image.is_animated,
                    "Adjusted references must be single-frame PNG or WebP")
            suffix = image.format.lower()
            image.verify()
        name = f"reference-{number:02d}.{suffix}"
        submitted_references[number] = (name, adjusted)
    metrics = {
        "sha256": sha,
        "original_bytes": len(png),
        "original_dimensions": native.size,
        "original_profile": "embedded ICC" if native.info.get("icc_profile") else "sRGB assumed",
        "prompt_sha256": digest(executed_prompt),
        "baseline_prompt_sha256": digest(baseline_prompt),
        "reference_sha256": [digest(Path(path).read_bytes()) for path in references],
    }
    rgb = to_srgb(native)
    if scene_id == "E01-ST-013":
        require(args.mask, "013 requires the actual edit mask via --mask")
        base_sha = state["E01-ST-012"]["accepted"]
        base_path = verified_original(args.store, "E01-ST-012", base_sha)
        base_metrics = state["E01-ST-012"]["attempts"][-1]["metrics"]
        base_crop = base_metrics["crop"]
        base_native = image_png(base_path.read_bytes())
        require(native.size == base_native.size, "013 must use the same native PNG dimensions as 012")
        crop = projection_crop(native.size, args.crop or base_crop)
        require(list(crop) == list(base_crop), "013 must use the same projection crop as 012")
        mask_data = args.mask.read_bytes()
        editable = editable_mask(image_png(mask_data))
        fixed_pair = outside_mask(base_native, native, editable)
        base_rgb = to_srgb(base_native)
        fixed_pair.update(
            base_sha256=base_sha, mask_sha256=digest(mask_data),
            srgb_native_protected_changed_px=outside_mask(base_rgb, rgb, editable)["protected_changed_px"],
        )
        metrics["fixed_pair"] = fixed_pair
    else:
        require(not args.mask, "--mask applies to E01-ST-013")
        crop = projection_crop(native.size, args.crop)
    projected = rgb.crop(crop).resize(PROJECTION_SIZE, Image.Resampling.LANCZOS)
    webp = webp_bytes(projected)
    if scene_id == "E01-ST-013":
        projected_mask = editable.crop(crop).resize(PROJECTION_SIZE, Image.Resampling.NEAREST)
        require(projected_mask.getextrema() == (0, 255), "Projection crop must retain both mask regions")
        base_projected = base_rgb.crop(crop).resize(PROJECTION_SIZE, Image.Resampling.LANCZOS)
        base_webp = (base_path.parent / "projection.webp").read_bytes()
        require(digest(base_webp) == base_metrics["projection_sha256"], "012 projection changed after QC")
        fixed_pair["unencoded_projection"] = outside_mask(base_projected, projected, projected_mask)
        fixed_pair["decoded_projection_webp"] = decoded_projection_delta(base_webp, webp, projected_mask)
    folder = candidate_dir(args.store, scene_id, sha)
    atomic_write(original_path(args.store, scene_id, sha), png)
    atomic_write(folder / "projection.webp", webp)
    atomic_write(folder / "prompt.txt", executed_prompt)
    if submitted_references:
        adjusted = []
        for number, (name, data) in sorted(submitted_references.items()):
            atomic_write(folder / name, data)
            adjusted.append({"image": number, "filename": name, "sha256": digest(data)})
        metrics["adjusted_references"] = adjusted
    if args.mask:
        atomic_write(folder / "edit-mask.png", mask_data)
    metrics.update(
        crop=crop,
        projection_bytes=len(webp),
        projection_sha256=digest(webp),
        reduction_pct=round(100 * (1 - len(webp) / len(png)), 2),
        **proof_images(webp, folder),
    )
    write_json(folder / "metrics.json", metrics)
    attempts.append({
        "sha256": sha,
        "decision": "pending",
        "edits_in_series": previous_edit_count + 1,
        "change": args.change,
        "generation_id": args.generation_id,
        "metrics": metrics,
    })
    return metrics


def quiet_coverage(polygons):
    mask = Image.new("L", PREVIEW_SIZE)
    draw = ImageDraw.Draw(mask)
    width, height = PREVIEW_SIZE
    for polygon in polygons:
        require(len(polygon) >= 3, "Each quiet region needs at least three vertices")
        require(
            all(len(point) == 2 and all(type(axis) is int for axis in point)
                and 0 <= point[0] < width and 0 <= point[1] < height for point in polygon),
            "Quiet region coordinates must be inside the 480×270 preview",
        )
        draw.polygon([tuple(point) for point in polygon], fill=255)
    return 100 * mask.histogram()[255] / (width * height)


def validated_qc(path, scene):
    qc = read_json(path)
    checks = qc.get("hard_checks", [])
    require(
        len(checks) == len(HARD_CHECKS) and all(
            isinstance(check, str) and re.match(r"^(?:OK|N/A)\b.+", check, re.S) for check in checks
        ), "Enter ten hard-check observations starting with OK or N/A",
    )
    scene_number = scene["id"].rsplit("-", 1)[-1]
    required = {3, 4, 5, 9}
    required.update({"001": {1}, "023": {2, 6}, "013": {10}}.get(scene_number, set()))
    if scene["tier"] == 3:
        required.add(8)
    figures_present = qc.get("figures_present", scene_number == "006")
    require(type(figures_present) is bool, "figures_present must be true or false")
    if scene_number in FIGURES_REQUIRED or figures_present:
        required.add(7)
    missing = [str(number) for number in sorted(required) if not re.match(r"^OK\b", checks[number - 1])]
    require(not missing, f"Applicable hard checks must start with OK: {', '.join(missing)}")
    require(qc.get("rubric") == [2] * len(RUBRIC), "All seven rubric scores must be 2")
    for name in ("notes", "generator"):
        require(isinstance(qc.get(name), str) and qc[name].strip(), f"Enter QC {name}")
    coverage = quiet_coverage(qc.get("quiet_polygons", []))
    require(coverage >= scene["quiet_min"], f"Quiet area {coverage:.2f}% is below {scene['quiet_min']}%")
    qc["quiet_area_pct"] = round(coverage, 2)
    return qc


def review_text(scene, attempts, base_commit, store):
    scene_id = scene["id"]
    lines = [
        f"# {scene_id} 原画QC", "",
        "DM専用。作者の採用と投影実機検証は別工程。",
        f"参照コミット `{base_commit}`。美術正本 v1.2。", "",
        f"[制作プロンプト](../prompts/{scene_id}.txt)", "",
    ]
    for index, attempt in enumerate(attempts, start=1):
        if attempt["decision"] == "pending":
            continue
        metrics = attempt["metrics"]
        dimensions = "×".join(map(str, metrics["original_dimensions"]))
        lines.extend([
            f"## 試行 {index}  {attempt['decision']}", "",
            f"- 原本 `{scene_id}-r01.png`、{dimensions}、{metrics['original_bytes']:,} bytes。",
            f"- 原本 SHA-256 `{attempt['sha256']}`。",
            f"- 送信プロンプト SHA-256 `{metrics['prompt_sha256']}`。",
            f"- 制作台帳プロンプト SHA-256 `{metrics.get('baseline_prompt_sha256', metrics['prompt_sha256'])}`。",
            f"- 5段階の明度分布  `{metrics['five_luminance_bands_pct']}`%。明度0〜8は{metrics['luma_0_to_8_pct']}%。",
        ])
        tracked_prompt = PROMPTS / f"{scene_id}.txt"
        if digest(tracked_prompt.read_bytes()) != metrics["prompt_sha256"]:
            prompt_path = candidate_dir(store, scene_id, attempt["sha256"]) / "prompt.txt"
            lines += ["", "<details><summary>この試行で送信した改訂プロンプト</summary>", "",
                      "```text", prompt_path.read_text(encoding="utf-8").strip(), "```", "", "</details>", ""]
        if attempt.get("generation_id"):
            lines.append(f"- 生成識別子 `{attempt['generation_id']}`。")
        if attempt.get("change"):
            lines.append(f"- 変更した1変数  {attempt['change']}")
        if attempt.get("notes"):
            lines.append(f"- 差戻し理由  {attempt['notes']}")
        if "qc" in attempt:
            qc = attempt["qc"]
            lines += [
                f"- 生成  {qc['generator']}。",
                f"- 480×270の縮小・グレースケールと原寸を確認。休ませる区画 {qc['quiet_area_pct']}%（必要 {scene['quiet_min']}%）。",
                f"- 休ませる区画の計測ポリゴン `{qc['quiet_polygons']}`。",
                f"- 視認性の所見  {qc['notes']}",
                f"- 7項目  {' / '.join(f'{label} {score}' for label, score in zip(RUBRIC, qc['rubric']))}。",
                f"- 原本クロップ `{list(metrics['crop'])}`。投影版は 1920×1080、sRGB、WebP 品質85。",
                f"- 投影版 {metrics['projection_bytes']:,} bytes、削減率 {metrics['reduction_pct']}%。",
                f"- 投影版 SHA-256 `{metrics['projection_sha256']}`。原本はリポジトリ外に保全。",
                "", "### 即差戻し項目の確認", "",
            ]
            lines += [f"{number}. {label}  {note}" for number, (label, note)
                      in enumerate(zip(HARD_CHECKS, qc["hard_checks"]), start=1)]
        lines += ["", "### 実際の参照順", ""]
        ref_hashes = metrics.get("reference_sha256")
        adjustments = {item["image"]: item for item in metrics.get("adjusted_references", [])}
        for number, item in enumerate(scene["references"], start=1):
            sha_label = f"、元参照のSHA-256 `{ref_hashes[number - 1]}`" if ref_hashes else ""
            if adjustment := adjustments.get(number):
                sha_label += f"、使用した調整画像のSHA-256 `{adjustment['sha256']}`"
            lines.append(f"{number}. `{item}`{sha_label}。")
        if "fixed_pair" in metrics:
            fixed_pair = metrics["fixed_pair"]
            lines += [
                "", "### 012/013の固定差分", "",
                f"- 原寸PNGのマスク外差分 {fixed_pair['protected_changed_px']} px。"
                f"マスク内差分 {fixed_pair['editable_changed_px']} px。",
                f"- 母版 SHA-256 `{fixed_pair['base_sha256']}`。",
                f"- 編集マスク SHA-256 `{fixed_pair['mask_sha256']}`。",
            ]
            if "decoded_projection_webp" in fixed_pair:
                raw_count = fixed_pair["srgb_native_protected_changed_px"]
                scaled_count = fixed_pair["unencoded_projection"]["protected_changed_px"]
                webp_count = fixed_pair["decoded_projection_webp"]["protected_changed_px"]
                lines += [
                    f"- 原寸のsRGB変換後のマスク外差分 {raw_count} px。投影寸法への拡縮直後は {scaled_count} px。",
                    f"- 品質85のWebPを復号した投影版のマスク外差分 {webp_count} px。",
                    "- 画素一致の合否は原寸PNGで判定する。投影版ではリサンプリングや非可逆圧縮で差が出る場合がある。",
                ]
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def register_updates(scene_id, metrics):
    register_path = STILLS / "asset-register.json"
    register = read_json(register_path)
    entries = [item for item in register["entries"] if item["id"] == scene_id]
    require(len(entries) == 1, f"Expected exactly one register entry for {scene_id}")
    entry = entries[0]
    require(entry["approval"] == "pending" and entry["revision"] in (0, 1),
            f"Existing author intake for {scene_id} requires reconciliation")
    require(entry["revision"] == 0 or entry["sha256"] == metrics["projection_sha256"],
            f"Existing registered revision for {scene_id} has a different hash")
    entry.update(
        status="in-review",
        revision=1,
        original=f"{scene_id}-r01.png",
        original_sha256=metrics["sha256"],
        original_bytes=metrics["original_bytes"],
        original_storage="local archive outside repository",
        projection=f"projection/{scene_id}-r01.webp",
        projection_bytes=metrics["projection_bytes"],
        projection_reduction_pct=metrics["reduction_pct"],
        sha256=metrics["projection_sha256"],
        sha256_target="projection WebP",
        review=f"reviews/{scene_id}-review.md",
    )
    readme = STILLS / "README.md"
    readme_pattern = rf"^(\|{scene_id}\|(?:[^|\n]+\|){{4}})[^|\n]+\|"
    readme_next, readme_count = re.subn(
        readme_pattern, r"\1in-review|", readme.read_text(encoding="utf-8"), flags=re.M
    )
    briefs = STILLS / "scene-briefs.md"
    brief_pattern = rf"(^## {scene_id} [^\n]+\n- [^／\n]+／[^／\n]+／)[^／\n]+(／投影順 )"
    briefs_next, brief_count = re.subn(
        brief_pattern, r"\1in-review\2", briefs.read_text(encoding="utf-8"), flags=re.M
    )
    require(readme_count == brief_count == 1, f"Expected exactly one display row for {scene_id}")
    return {
        register_path: (json.dumps(register, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
        readme: readme_next.encode("utf-8"),
        briefs: briefs_next.encode("utf-8"),
    }


def review(args, scene, stage, state, manifest):
    scene_id = scene["id"]
    require(bool(stage["attempts"]), "Inspect the candidate before reviewing it")
    attempt = stage["attempts"][-1]
    require(args.sha256 == attempt["sha256"], "Review only the current candidate's exact SHA-256")
    require(attempt["decision"] == "pending", "The current candidate has already been reviewed")
    if args.generation_id:
        require(attempt.get("generation_id") in (None, args.generation_id), "Generation ID changed for the staged PNG")
        attempt["generation_id"] = args.generation_id
    updates = {}
    if args.command == "reject":
        require(args.notes.strip(), "A rejection needs a reason")
        require(not args.targeted or attempt["edits_in_series"] < 2, "The two-edit cap is reached")
        attempt["decision"] = "Targeted fix" if args.targeted else "Regenerate"
        attempt["notes"] = args.notes
    else:
        metrics = attempt["metrics"]
        fixed_pair = metrics.get("fixed_pair")
        if fixed_pair:
            require(fixed_pair["protected_changed_px"] == 0, "Fixed pair changes pixels outside the mask")
            require(fixed_pair.get("srgb_native_protected_changed_px", 0) == 0,
                    "Fixed pair changes sRGB pixels outside the native mask")
            require(fixed_pair["editable_changed_px"] > 0, "Fixed pair has no changes inside the mask")
        qc = validated_qc(args.qc, scene)
        folder = candidate_dir(args.store, scene_id, args.sha256)
        verified_original(args.store, scene_id, args.sha256)
        if scene_id == "E01-ST-013":
            require(fixed_pair, "013 requires inspected fixed-pair evidence")
            require(fixed_pair["base_sha256"] == state["E01-ST-012"]["accepted"], "The accepted 012 baseplate changed")
            require(digest((folder / "edit-mask.png").read_bytes()) == fixed_pair["mask_sha256"],
                    "Fixed-pair edit mask changed after inspection")
        baseline_prompt = (PROMPTS / f"{scene_id}.txt").read_bytes()
        executed_prompt = (folder / "prompt.txt").read_bytes()
        require(digest(baseline_prompt) == metrics.get("baseline_prompt_sha256", metrics["prompt_sha256"]),
                "Tracked baseline prompt changed after inspection")
        require(digest(executed_prompt) == metrics["prompt_sha256"], "Executed prompt changed after inspection")
        validate_prompt(executed_prompt.decode("utf-8"), manifest["style_lock"], len(scene["references"]))
        references = references_for(scene, args.store, state)
        if metrics.get("reference_sha256"):
            require([digest(Path(path).read_bytes()) for path in references] == metrics["reference_sha256"],
                    "Ordered reference images changed after inspection")
        for adjusted in metrics.get("adjusted_references", []):
            require(digest((folder / adjusted["filename"]).read_bytes()) == adjusted["sha256"],
                    "Submitted reference adjustment changed after inspection")
        webp = (folder / "projection.webp").read_bytes()
        require(digest(webp) == metrics["projection_sha256"], "Inspected projection WebP changed")
        output = STILLS / "projection" / f"{scene_id}-r01.webp"
        require(not output.exists() or output.read_bytes() == webp, f"Refusing to overwrite {output.name}")
        updates = register_updates(scene_id, metrics)
        attempt.update(decision="Pass", qc=qc)
        stage["accepted"] = args.sha256
    base_commit = manifest.get("base_commit", "c154fd4a53de19a5bbfbda8e97e3015ed191bb66")
    report = review_text(scene, stage["attempts"], base_commit, args.store)
    updates[STILLS / "reviews" / f"{scene_id}-review.md"] = report.encode("utf-8")
    if args.command == "accept":
        updates[output] = webp
    publish_files(updates)
    return {"id": scene_id, "decision": attempt["decision"], "sha256": args.sha256}


def contact(scenes, state):
    selected = [scene["id"] for scene in scenes if scene["tier"] <= 2]
    require(all(state.get(scene_id, {}).get("accepted") for scene_id in selected),
            "The contact sheet needs QC approval for all Tier 1–2 stills")
    cell_width, image_height = PREVIEW_SIZE
    cell_height = image_height + 23
    cols = 3
    rows = (len(selected) + cols - 1) // cols
    sheet = Image.new("RGB", (cell_width * cols, cell_height * rows), "#20242a")
    draw = ImageDraw.Draw(sheet)
    for index, scene_id in enumerate(selected):
        metadata = state[scene_id]["attempts"][-1]["metrics"]
        path = STILLS / "projection" / f"{scene_id}-r01.webp"
        image_data = path.read_bytes()
        require(digest(image_data) == metadata["projection_sha256"], f"{path.name} changed after QC")
        with Image.open(io.BytesIO(image_data)) as image:
            x, y = index % cols * cell_width, index // cols * cell_height
            sheet.paste(image.resize(PREVIEW_SIZE, Image.Resampling.LANCZOS), (x, y))
            draw.text((x + 10, y + image_height + 5), scene_id, fill="#f0ece3")
    path = STILLS / "reviews" / "contact-sheet-tier1-2.webp"
    atomic_write(path, webp_bytes(sheet))
    return {"contact_sheet": str(path), "count": len(selected), "dimensions": sheet.size}


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--store", type=Path, required=True, help="Native PNG and QC archive outside the checkout")
    parser.add_argument("--tier3", action="store_true", help="Enable the lake only with explicit author direction")
    subs = parser.add_subparsers(dest="command", required=True)
    subs.add_parser("next", help="Show the next scene and its ordered reference paths")
    stage = subs.add_parser("inspect", help="Preserve a generated PNG and prepare pixel QC evidence")
    stage.add_argument("id")
    stage.add_argument("png", type=Path)
    stage.add_argument("--crop", nargs=4, type=int, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"))
    stage.add_argument("--mask", type=Path)
    stage.add_argument("--prompt", type=Path, help="Actual prompt if revised from the tracked prompt")
    stage.add_argument("--change", help="Single scene variable changed since the rejected attempt")
    stage.add_argument("--reference", action="append", nargs=2, default=[], metavar=("INDEX", "FILE"),
                       help="Actual static reference when an indexed source image was cropped")
    stage.add_argument("--generation-id", help="Identifier returned by the image generation tool")
    stage.add_argument("--edit", action="store_true", help="This is a local edit of the previous rejected attempt")
    reject = subs.add_parser("reject", help="Record a reviewed rejection for the current attempt")
    reject.add_argument("id")
    reject.add_argument("sha256")
    reject.add_argument("--notes", required=True)
    reject.add_argument("--generation-id")
    reject.add_argument("--targeted", action="store_true", help="One local defect with at least 80% of the review passing")
    accept = subs.add_parser("accept", help="Publish a projection asset after explicit pixel and visual QC")
    accept.add_argument("id")
    accept.add_argument("sha256")
    accept.add_argument("--qc", type=Path, required=True)
    accept.add_argument("--generation-id")
    subs.add_parser("contact", help="Build the comparison sheet of all accepted Tier 1–2 projections")
    return parser.parse_args()


def run(args):
    args.store = args.store.expanduser().resolve()
    require(not args.store.is_relative_to(REPO), "The original archive must be outside the repository")
    manifest = read_json(PROMPTS / "manifest.json")
    scenes = [scene for scene in manifest["scenes"] if args.tier3 or scene["tier"] <= 2]
    args.store.mkdir(parents=True, exist_ok=True)
    state_path = args.store / "state.json"
    with (args.store / ".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        state = read_json(state_path) if state_path.exists() else {}
        scene = next_scene(scenes, state)
        if args.command == "contact":
            return contact(scenes, state)
        if args.command == "next":
            if scene is None:
                return {"next": None, "tier3_enabled": args.tier3}
            prompt_path = PROMPTS / f"{scene['id']}.txt"
            validate_prompt(prompt_path.read_text(encoding="utf-8"), manifest["style_lock"], len(scene["references"]))
            return {
                **scene,
                "prompt_path": str(prompt_path),
                "references": references_for(scene, args.store, state),
                "pending_attempt": next((
                    item["sha256"] for item in state.get(scene["id"], {}).get("attempts", [])
                    if item["decision"] == "pending"
                ), None),
            }
        require(scene and scene["id"] == args.id, f"Serial gate: next scene is {scene['id'] if scene else 'none'}")
        stage = state.setdefault(args.id, {"attempts": []})
        if args.command == "inspect":
            metrics = inspect(args, scene, manifest, state, stage)
            result = {"id": args.id, "evidence_dir": str(candidate_dir(args.store, args.id, metrics["sha256"])), **metrics}
        else:
            result = review(args, scene, stage, state, manifest)
        write_json(state_path, state)
        return result


if __name__ == "__main__":
    try:
        print(json.dumps(run(arguments()), ensure_ascii=False, indent=2))
    except (OSError, ValueError, ImageCms.PyCMSError) as error:
        raise SystemExit(str(error)) from error
