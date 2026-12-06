#!/usr/bin/env python3
"""
承認済み既存原画（bell-front.png / tucker-front.png）のピクセルをそのままパーツ分割し、
rotejin/Keshin2D で即座に動く WebGL2 モデル（models/ruosuen_bell, models/ruosuen_tucker）を生成する。

- 原画の描き直しを行わず、承認済みの線・色・頭身を 100% 維持
- 背景・足元影を白フチゼロで透過抽出し、体・頭・耳（左右独立）・尾・スカーフを分割
- Keshin2D の座標系（横 3000・顔中心 x=1500・頭頂 y=111〜あご y=1167）と physics 定義へ自動変換
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent


def remove_cream_bg(src_path: Path, foot_shadow_y: int, foot_x_ranges: list[tuple[int, int]], sole_y: int) -> np.ndarray:
    """Extract clean RGBA foreground from cream-background character front PNG with zero halo."""
    im = Image.open(src_path).convert("RGB")
    arr = np.array(im, dtype=np.float32)
    h, w, _ = arr.shape

    # Sample background color from top corners (warm off-white ~250, 246, 242)
    corners = np.concatenate([
        arr[:20, :20].reshape(-1, 3),
        arr[:20, -20:].reshape(-1, 3),
        arr[-20:, :20].reshape(-1, 3),
        arr[-20:, -20:].reshape(-1, 3),
    ], axis=0)
    bg_col = np.median(corners, axis=0)

    dist = np.linalg.norm(arr - bg_col[None, None, :], axis=2)
    bg_cand = dist <= 14.0

    # Also mark faint floor shadow strip below feet (y >= foot_shadow_y) where pixels are soft warm wash
    # without dark brown ink outline (luma > 165)
    luma = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    floor_zone = np.zeros((h, w), dtype=bool)
    floor_zone[foot_shadow_y:, :] = True
    in_foot = np.zeros((h, w), dtype=bool)
    for fx0, fx1 in foot_x_ranges:
        in_foot[foot_shadow_y:sole_y, fx0:fx1] = True
    # Remove soft peach ground shadow strictly OUTSIDE foot columns, plus everything below sole_y
    bg_cand |= floor_zone & (~in_foot) & (dist < 110.0) & (luma > 135.0)
    below_soles = np.zeros((h, w), dtype=bool)
    below_soles[sole_y:, :] = True
    bg_cand |= below_soles

    # Flood fill from image borders
    seed = np.zeros((h, w), dtype=bool)
    seed[0, :] = bg_cand[0, :]
    seed[-1, :] = bg_cand[-1, :]
    seed[:, 0] = bg_cand[:, 0]
    seed[:, -1] = bg_cand[:, -1]
    border_bg = ndimage.binary_propagation(seed, mask=bg_cand)

    # Enclosed background pockets (between legs, watch chain, arm/body gaps)
    pure_bg = dist <= 10.0
    enclosed_cand = pure_bg & (~border_bg)
    labeled, num_feat = ndimage.label(enclosed_cand)
    enclosed_bg = np.zeros((h, w), dtype=bool)
    for lbl in range(1, num_feat + 1):
        comp = labeled == lbl
        if int(comp.sum()) >= 35:
            med_dist = float(np.median(dist[comp]))
            if med_dist <= 6.5:
                enclosed_bg |= comp
    if enclosed_bg.any():
        enclosed_bg = ndimage.binary_propagation(enclosed_bg, mask=bg_cand)

    bg_mask = border_bg | enclosed_bg

    # Keep only largest connected foreground component
    fg = ~bg_mask
    fg_lbl, fg_num = ndimage.label(fg)
    if fg_num > 1:
        sizes = ndimage.sum(fg, fg_lbl, range(1, fg_num + 1))
        main_lbl = int(np.argmax(sizes)) + 1
        bg_mask = fg_lbl != main_lbl

    # Anti-aliased alpha + color decontamination on 2px edge
    bg_d1 = ndimage.binary_dilation(bg_mask, iterations=1)
    bg_d2 = ndimage.binary_dilation(bg_mask, iterations=2)
    alpha = np.where(bg_mask, 0.0, 1.0).astype(np.float32)

    outer_1px = (~bg_mask) & bg_d1
    soft_a = np.clip((dist - 8.0) / 48.0, 0.0, 1.0)
    alpha[outer_1px] = np.minimum(alpha[outer_1px], soft_a[outer_1px])

    solid_core = (~bg_mask) & (~bg_d2) & (alpha > 0.98)
    _, nearest_idx = ndimage.distance_transform_edt(~solid_core, return_indices=True)
    decontam = arr[nearest_idx[0], nearest_idx[1]]

    out_rgb = arr.copy()
    semi = (alpha > 0.0) & (alpha < 0.995)
    out_rgb[semi | outer_1px] = decontam[semi | outer_1px]

    alpha_blur = cv2.GaussianBlur(alpha, (3, 3), 0.5)
    bzone = ndimage.binary_dilation(outer_1px, iterations=1)
    alpha[bzone] = np.minimum(alpha[bzone], alpha_blur[bzone])
    alpha[alpha < 0.04] = 0.0

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = np.clip(np.round(out_rgb), 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)
    return rgba


def poly_mask(h: int, w: int, pts: list[tuple[int, int]], feather: float = 0.0) -> np.ndarray:
    im = Image.new("L", (w, h), 0)
    ImageDraw.Draw(im).polygon(pts, fill=255)
    m = np.array(im, dtype=np.float32) / 255.0
    if feather > 0:
        m = cv2.GaussianBlur(m, (0, 0), feather)
    return m


def make_curve_flat(xa: int, xb: int, y_val: float) -> dict:
    n = max(2, xb - xa + 1)
    return {"xa": xa, "xb": xb, "Y": [round(y_val, 1)] * n}


def make_eye_curve(xa: int, xb: int, cy: float, ry: float) -> dict:
    n = max(2, xb - xa + 1)
    u, l, lash = [], [], []
    for i in range(n):
        t = (i / (n - 1)) * 2.0 - 1.0
        arch = math.sqrt(max(0.0, 1.0 - t * t))
        u.append(round(cy - ry * arch, 1))
        l.append(round(cy + ry * 0.75 * arch, 1))
        lash.append(round(cy - ry * arch, 1))
    return {
        "xa": xa,
        "xb": xb,
        "U": u,
        "L": l,
        "iris": [round((xa + xb) / 2.0, 1), round(cy, 1)],
        "lash": {"xa": xa, "xb": xb, "Y": lash},
    }


def save_layer(
    rgba_full: np.ndarray,
    mask_f: np.ndarray,
    scale: float,
    ox: float,
    oy: float,
    parts_dir: Path,
    layer_id: int,
    name: str,
    path: str,
) -> dict:
    """Crop masked region, scale to Keshin2D 3000-width space, save PNG, and return layer dict."""
    out = rgba_full.copy()
    out[:, :, 3] = np.clip(np.round(out[:, :, 3].astype(np.float32) * mask_f), 0, 255).astype(np.uint8)

    ys, xs = np.where(out[:, :, 3] > 6)
    if len(xs) == 0:
        # 4x4 transparent placeholder
        fname = f"L{layer_id:03d}.png"
        Image.new("RGBA", (4, 4), (0, 0, 0, 0)).save(parts_dir / fname)
        return {
            "id": layer_id, "name": name, "path": path, "src": fname,
            "x": 1498, "y": 1000, "w": 4, "h": 4,
            "opacity": 1.0, "blend": "normal", "clip": False, "hidden": False,
        }

    x0, x1 = max(0, int(xs.min()) - 2), min(out.shape[1], int(xs.max()) + 3)
    y0, y1 = max(0, int(ys.min()) - 2), min(out.shape[0], int(ys.max()) + 3)
    crop = Image.fromarray(out[y0:y1, x0:x1], mode="RGBA")

    # Map coordinates into Keshin2D space
    kx = int(round(x0 * scale + ox))
    ky = int(round(y0 * scale + oy))
    kw = max(4, int(round((x1 - x0) * scale)))
    kh = max(4, int(round((y1 - y0) * scale)))
    scaled = crop.resize((kw, kh), Image.Resampling.LANCZOS)

    fname = f"L{layer_id:03d}.png"
    scaled.save(parts_dir / fname)
    return {
        "id": layer_id, "name": name, "path": path, "src": fname,
        "x": kx, "y": ky, "w": kw, "h": kh,
        "opacity": 1.0, "blend": "normal", "clip": False, "hidden": False,
    }


def make_placeholder_layer(parts_dir: Path, layer_id: int, name: str, path: str, x: int = 1498, y: int = 1000) -> dict:
    fname = f"L{layer_id:03d}.png"
    Image.new("RGBA", (4, 4), (0, 0, 0, 0)).save(parts_dir / fname)
    return {
        "id": layer_id, "name": name, "path": path, "src": fname,
        "x": x, "y": y, "w": 4, "h": 4,
        "opacity": 1.0, "blend": "normal", "clip": False, "hidden": False,
    }


def build_character(
    char_id: str,
    src_png: Path,
    model_dir: Path,
    spec: dict,
) -> None:
    parts_dir = model_dir / "parts"
    parts_dir.mkdir(parents=True, exist_ok=True)
    for old in parts_dir.glob("*.png"):
        old.unlink()

    rgba = remove_cream_bg(src_png, spec["foot_shadow_y"], spec["foot_x_ranges"], spec["sole_y"])
    h, w, _ = rgba.shape

    # Coordinate transform: align face center cx -> 1500, head top..chin -> 111..1167
    head_h = spec["chin_y"] - spec["crown_y"]
    scale = 1056.0 / head_h
    ox = 1500.0 - spec["face_cx"] * scale
    oy = 111.0 - spec["crown_y"] * scale

    def to_k(pt: tuple[float, float]) -> list[float]:
        return [round(pt[0] * scale + ox, 1), round(pt[1] * scale + oy, 1)]

    # Build segmentation masks in source pixel space
    ear_r_m = poly_mask(h, w, spec["ear_r_poly"], feather=1.2)
    ear_l_m = poly_mask(h, w, spec["ear_l_poly"], feather=1.2)
    head_base_m = poly_mask(h, w, spec["head_poly"], feather=1.5)
    head_m = np.clip(head_base_m * (1.0 - ear_r_m) * (1.0 - ear_l_m), 0.0, 1.0)

    extra_body_masks = {}
    excl_from_body = np.zeros((h, w), dtype=np.float32)
    for ex in spec["body_extras"]:
        em = poly_mask(h, w, ex["poly"], feather=1.2)
        extra_body_masks[ex["name"]] = em
        excl_from_body = np.maximum(excl_from_body, em)

    # Body covers below jaw with a 24px upward overlap under head so pitching never shows a seam
    body_base_m = np.zeros((h, w), dtype=np.float32)
    body_base_m[spec["body_top_y"] :, :] = 1.0
    body_m = np.clip(body_base_m * (1.0 - excl_from_body) * (1.0 - ear_r_m) * (1.0 - ear_l_m), 0.0, 1.0)

    layers = []
    lid = 0

    # 1. Back body extras (tail, scarf)
    for ex in spec["body_extras"]:
        if ex.get("behind_body", True):
            layers.append(save_layer(rgba, extra_body_masks[ex["name"]], scale, ox, oy, parts_dir, lid, ex["name"], "上半身"))
            lid += 1

    # 2. Main body (シャツ)
    layers.append(save_layer(rgba, body_m, scale, ox, oy, parts_dir, lid, "シャツ", "上半身"))
    lid += 1

    # 3. Front body extras (if any)
    for ex in spec["body_extras"]:
        if not ex.get("behind_body", True):
            layers.append(save_layer(rgba, extra_body_masks[ex["name"]], scale, ox, oy, parts_dir, lid, ex["name"], "上半身"))
            lid += 1

    # 4. Animal ears (behind head contour slightly, or independent head physics)
    layers.append(save_layer(rgba, ear_r_m, scale, ox, oy, parts_dir, lid, spec["ear_r_name"], "頭/顔/輪郭"))
    lid += 1
    layers.append(save_layer(rgba, ear_l_m, scale, ox, oy, parts_dir, lid, spec["ear_l_name"], "頭/顔/輪郭"))
    lid += 1

    # 5. Head (輪郭ベース)
    layers.append(save_layer(rgba, head_m, scale, ox, oy, parts_dir, lid, "輪郭ベース", "頭/顔/輪郭"))
    lid += 1

    # 6. Minimal transparent placeholders for standard Keshin2D face hooks so avatar.js never errors
    for pname, ppath in [
        ("口内", "頭/顔/口"),
        ("舌", "頭/顔/口"),
        ("下唇線", "頭/顔/口"),
        ("リップ", "頭/顔/口"),
        ("白目R", "頭/顔/右目"),
        ("瞳ベースR", "頭/顔/右目"),
        ("アイライン線R", "頭/顔/右目"),
        ("白目L", "頭/顔/左目"),
        ("瞳ベースL", "頭/顔/左目"),
        ("アイライン線L", "頭/顔/左目"),
    ]:
        layers.append(make_placeholder_layer(parts_dir, lid, pname, ppath))
        lid += 1

    layer_by_name = {ly["name"]: ly for ly in layers}

    def rel_pivot(layer_name: str, src_pt: tuple[float, float]) -> list[float]:
        ly = layer_by_name[layer_name]
        kp = to_k(src_pt)
        px = (kp[0] - ly["x"]) / max(1.0, ly["w"])
        py = (kp[1] - ly["y"]) / max(1.0, ly["h"])
        return [round(max(0.0, min(1.0, px)), 3), round(max(0.0, min(1.0, py)), 3)]

    # Physics definitions (ears + tail/scarf)
    physics = [
        {
            "id": "earR",
            "label": spec["ear_r_name"],
            "type": "sprout",
            "layers": [spec["ear_r_name"]],
            "pivot": rel_pivot(spec["ear_r_name"], spec["ear_r_pivot"]),
            "frame": {"surf": "side", "z": 0.1, "zx": 0.25, "stand": False, "anchor": to_k(spec["ear_r_pivot"])},
            "gain": 1.1, "k": 85, "c": 7.0, "squash": 0.8, "max": 0.25, "grav": 0.12,
            "expr": {"困り": 9, "びっくり": -8, "笑顔": -4},
            "twitch": {"every": [4.5, 9.5], "kick": 0.9, "n": 2, "gap": 0.14},
        },
        {
            "id": "earL",
            "label": spec["ear_l_name"],
            "type": "sprout",
            "layers": [spec["ear_l_name"]],
            "pivot": rel_pivot(spec["ear_l_name"], spec["ear_l_pivot"]),
            "frame": {"surf": "side", "z": 0.1, "zx": 0.25, "stand": False, "anchor": to_k(spec["ear_l_pivot"])},
            "gain": 1.1, "k": 85, "c": 7.0, "squash": 0.8, "max": 0.25, "grav": 0.12,
            "expr": {"困り": -9, "びっくり": 8, "笑顔": 4},
            "twitch": {"every": [5.0, 10.5], "kick": -0.9, "n": 2, "gap": 0.14},
        },
    ]

    for ex in spec["body_extras"]:
        physics.append({
            "id": ex["id"],
            "label": ex["name"],
            "type": ex.get("phys_type", "pendulum"),
            "attach": "body",
            "layers": [ex["name"]],
            "pivot": rel_pivot(ex["name"], ex["pivot"]),
            "z": 18,
            "gain": ex.get("gain", 1.8),
            "k": ex.get("k", 65),
            "c": ex.get("c", 5.5),
            "max": 0.32,
        })

    # Compute full-body framing in Keshin2D space
    all_y0 = min(ly["y"] for ly in layers if ly["w"] > 4)
    all_y1 = max(ly["y"] + ly["h"] for ly in layers if ly["w"] > 4)
    total_h = all_y1 - all_y0
    cy = int(round((all_y0 + all_y1) / 2.0))
    # Keshin2D default viewport height at zoom=1.0 is ~2600px in model space; scale zoom so full body fits cleanly
    zoom = round(min(0.95, 2250.0 / max(1.0, total_h)), 3)

    # Curves (placed at actual eye/mouth coordinates for gaze/head orientation math)
    er = spec["eye_r_box"]
    el = spec["eye_l_box"]
    mb = spec["mouth_box"]
    er_k0, er_k1 = to_k((er[0], er[1])), to_k((er[2], er[3]))
    el_k0, el_k1 = to_k((el[0], el[1])), to_k((el[2], el[3]))
    mb_k0, mb_k1 = to_k((mb[0], mb[1])), to_k((mb[2], mb[3]))

    model = {
        "view": {"cx": 1500, "cy": cy, "zoom": zoom},
        "fit": {"s": round(scale, 6), "ox": round(ox, 1), "oy": round(oy, 1)},
        "size": [3000, max(6000, int(all_y1 + 200))],
        "yMax": int(all_y1 + 80),
        "neck": {"complete": True},
        "talkDemo": spec["talkDemo"],
        "tune": {
            "yawMax": 16, "upMax": 8, "downMax": 8, "rollMax": 16,
            "depth": 0.55, "sway": 1.6, "solid": 1, "faceFit": 0,
            "mouthFit": 0, "eyeFit": 0, "headTilt": 1, "turn": 0.4,
            "strand": 1, "fluff": 1, "exprLive": 1, "link": 1,
            "browBounce": 0, "bodyMove": 1, "lash": 0, "life": 1,
            "toon": 0, "bodyTwist": 0.7, "bodyTwistSpeed": 1.8,
            "shoulder": 1, "turnQ": 1, "stage": 1, "jaw": 0,
            "mouthTalk": 0, "lipLook": 0,
        },
        "params": {"mouthForm": 0.0, "mouthWidth": 1.0, "browShow": 0.0, "gazeY": 0.0},
        "curves": {
            "eyeR": make_eye_curve(int(er_k0[0]), int(er_k1[0]), (er_k0[1] + er_k1[1]) / 2.0, (er_k1[1] - er_k0[1]) / 2.0),
            "eyeL": make_eye_curve(int(el_k0[0]), int(el_k1[0]), (el_k0[1] + el_k1[1]) / 2.0, (el_k1[1] - el_k0[1]) / 2.0),
            "mouth": make_curve_flat(int(mb_k0[0]), int(mb_k1[0]), (mb_k0[1] + mb_k1[1]) / 2.0),
            "face": {"y0": 111, "R": 1056, "cx": 1500.0},
            "browR": make_curve_flat(int(er_k0[0]), int(er_k1[0]), er_k0[1] - 40),
            "browL": make_curve_flat(int(el_k0[0]), int(el_k1[0]), el_k0[1] - 40),
        },
        "layers": layers,
        "physics": physics,
        "rigidPins": [],
        "mouthVector": {},
        "mouthShapes": {},
        "eyeTune": {},
        "hairClumps": [],
        "hairRigid": [],
        "hands": [],
    }

    (model_dir / "model.json").write_text(json.dumps(model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[BUILD OK] {char_id}: {len(layers)} layers, {len(physics)} physics, view={model['view']} -> {model_dir}")


SPECS = {
    "ruosuen_bell": {
        "label": "ベル（ルオスエン）",
        "foot_shadow_y": 1345,
        "sole_y": 1398,
        "foot_x_ranges": [(282, 460), (618, 804)],
        "face_cx": 546,
        "crown_y": 85,
        "chin_y": 412,
        "body_top_y": 392,
        "head_poly": [(340, 15), (750, 15), (755, 390), (630, 418), (546, 424), (455, 418), (340, 390)],
        "ear_r_name": "兎耳右",
        "ear_r_poly": [(80, 95), (412, 118), (376, 215), (345, 325), (358, 415), (80, 505)],
        "ear_r_pivot": (388, 175),
        "ear_l_name": "兎耳左",
        "ear_l_poly": [(675, 118), (995, 95), (995, 505), (710, 415), (722, 325), (696, 215)],
        "ear_l_pivot": (686, 175),
        "body_extras": [
            {
                "id": "scarfTail",
                "name": "スカーフ",
                "behind_body": True,
                "poly": [(148, 495), (245, 466), (368, 462), (378, 505), (328, 558), (262, 638), (195, 612), (148, 578)],
                "pivot": (392, 488),
                "phys_type": "pendulum",
                "gain": 2.4, "k": 55, "c": 4.5,
            },
        ],
        "eye_r_box": (420, 245, 505, 325),
        "eye_l_box": (600, 245, 680, 325),
        "mouth_box": (505, 345, 595, 395),
        "talkDemo": "待って、待ってください！ まだ一件あるんです！ 自由迷宮都市ルオスエンの配達員、ベルです！",
    },
    "ruosuen_tucker": {
        "label": "タッカー（ルオスエン）",
        "foot_shadow_y": 1345,
        "sole_y": 1388,
        "foot_x_ranges": [(340, 492), (600, 738)],
        "face_cx": 548,
        "crown_y": 68,
        "chin_y": 308,
        "body_top_y": 288,
        "head_poly": [(350, 10), (725, 10), (725, 290), (635, 314), (548, 320), (460, 314), (350, 290)],
        "ear_r_name": "狐耳右",
        "ear_r_poly": [(365, 10), (508, 10), (502, 122), (398, 178), (362, 145)],
        "ear_r_pivot": (450, 140),
        "ear_l_name": "狐耳左",
        "ear_l_poly": [(582, 10), (715, 10), (712, 152), (668, 188), (582, 122)],
        "ear_l_pivot": (628, 140),
        "body_extras": [
            {
                "id": "foxTail",
                "name": "狐の尾",
                "behind_body": True,
                "poly": [(716, 748), (945, 765), (955, 1140), (775, 1278), (685, 1250), (758, 1095), (750, 960), (702, 815)],
                "pivot": (695, 790),
                "phys_type": "pendulum",
                "gain": 2.0, "k": 50, "c": 4.2,
            },
        ],
        "eye_r_box": (465, 195, 545, 238),
        "eye_l_box": (585, 195, 655, 238),
        "mouth_box": (515, 250, 615, 285),
        "talkDemo": "おや、あんたら。仕事を探しているのかい？ モグラの寝床の仲介役、タッカーだ。",
    },
}


def update_models_index(keshin_dir: Path) -> None:
    idx_path = keshin_dir / "models" / "index.json"
    data = json.loads(idx_path.read_text(encoding="utf-8")) if idx_path.exists() else {"models": []}
    existing = {m["name"]: m for m in data.get("models", [])}
    for cid, sp in SPECS.items():
        existing[cid] = {"name": cid, "label": sp["label"]}
    data["models"] = list(existing.values())
    idx_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="既存承認原画から Keshin2D 実行用モデルを生成する")
    parser.add_argument("--inputs-dir", type=Path, required=True, help="prepare_inputs.py の出力先")
    parser.add_argument("--keshin2d-dir", type=Path, required=True, help="Keshin2D ルートディレクトリ")
    args = parser.parse_args()

    kdir = args.keshin2d_dir.resolve()
    idir = args.inputs_dir.resolve()
    for cid, sp in SPECS.items():
        src_png = idir / cid / "src.png"
        if not src_png.exists():
            raise FileNotFoundError(f"正面原画が見つかりません: {src_png}")
        build_character(cid, src_png, kdir / "models" / cid, sp)
    update_models_index(kdir)
    print(f"[DONE] models/index.json 更新完了: {kdir / 'models' / 'index.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
