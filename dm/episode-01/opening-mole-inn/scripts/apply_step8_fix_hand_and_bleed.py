"""Step 8: Fix Tucker's left-hand skinning tear (excluding tail) & eliminate blue-grey UV gutter bleed."""

import argparse
import sys
from pathlib import Path

import bpy
import numpy as np

STEP8_CONFIG = {
    "uv_pad": {
        "erode_px": 2,
        "dilate_px": 24,
    },
}

HERE = Path(__file__).resolve().parent


def smooth(lo, hi, value):
    t = max(0.0, min(1.0, (value - lo) / (hi - lo)))
    return t * t * (3.0 - 2.0 * t)


def fix_tucker_hand_weights(tucker):
    mesh = tucker.data
    center = -0.033
    vg_by_name = {g.name: g for g in tucker.vertex_groups}
    all_groups = list(tucker.vertex_groups)

    for v in mesh.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        xr = x - center
        ax = abs(xr)
        side = "L" if xr >= 0.0 else "R"

        tail_vg = vg_by_name.get("tail")
        tail_w = next((g.weight for g in v.groups if tail_vg and g.group == tail_vg.index), 0.0)
        if ax > 0.175 and 0.350 < z < 0.640 and y < -0.020 and tail_w < 0.10:
            fa_w = smooth(0.172, 0.205, ax)
            arm_w = 1.0 - fa_w
            for g in all_groups:
                g.remove([v.index])
            if fa_w > 1e-4:
                vg_by_name[f"forearm.{side}"].add([v.index], fa_w, "REPLACE")
            if arm_w > 1e-4:
                vg_by_name[f"arm.{side}"].add([v.index], arm_w, "REPLACE")


def rasterize_uv_mask(obj, w, h):
    mesh = obj.data
    mesh.calc_loop_triangles()
    uv_layer = mesh.uv_layers[0].data
    mask = np.zeros((h, w), dtype=bool)
    for tri in mesh.loop_triangles:
        uvs = [uv_layer[li].uv for li in tri.loops]
        xs = np.array([uv[0] * (w - 1) for uv in uvs], dtype=np.float32)
        ys = np.array([uv[1] * (h - 1) for uv in uvs], dtype=np.float32)
        x0, x1 = max(0, int(np.floor(xs.min()))), min(w - 1, int(np.ceil(xs.max())))
        y0, y1 = max(0, int(np.floor(ys.min()))), min(h - 1, int(np.ceil(ys.max())))
        if x1 < x0 or y1 < y0:
            continue
        px, py = np.meshgrid(np.arange(x0, x1 + 1, dtype=np.float32), np.arange(y0, y1 + 1, dtype=np.float32))
        v0x, v0y = xs[2] - xs[0], ys[2] - ys[0]
        v1x, v1y = xs[1] - xs[0], ys[1] - ys[0]
        v2x, v2y = px - xs[0], py - ys[0]
        dot00, dot01, dot02 = v0x * v0x + v0y * v0y, v0x * v1x + v0y * v1y, v0x * v2x + v0y * v2y
        dot11, dot12 = v1x * v1x + v1y * v1y, v1x * v2x + v1y * v2y
        denom = dot00 * dot11 - dot01 * dot01
        if abs(denom) < 1e-8:
            continue
        inv_d = 1.0 / denom
        u = (dot11 * dot02 - dot01 * dot12) * inv_d
        v = (dot00 * dot12 - dot01 * dot02) * inv_d
        mask[y0 : y1 + 1, x0 : x1 + 1] |= (u >= -0.02) & (v >= -0.02) & (u + v <= 1.02)
    return mask


def erode_mask(mask, iterations=2):
    out = mask.copy()
    for _ in range(iterations):
        e = out.copy()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            e &= np.roll(np.roll(out, dy, axis=0), dx, axis=1)
        out = e
    return out


def dilate_rgb(rgb, fg_mask, iterations=24):
    out = rgb.copy()
    mask = fg_mask.copy()
    for _ in range(iterations):
        acc = np.zeros_like(out)
        cnt = np.zeros(mask.shape, dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            sm = np.roll(np.roll(mask, dy, axis=0), dx, axis=1)
            sc = np.roll(np.roll(out, dy, axis=0), dx, axis=1)
            acc += sc * sm[:, :, None]
            cnt += sm
        fill = (~mask) & (cnt > 0)
        if not np.any(fill):
            break
        out[fill] = acc[fill] / cnt[fill, None]
        mask[fill] = True
    return out


def clean_uv_gutter_bleed(obj):
    mat = obj.data.materials[0]
    tree = mat.node_tree
    tripo_tex = next(
        n for n in tree.nodes
        if n.type == "TEX_IMAGE"
        and n.image is not None
        and "conceptproj" not in n.image.name.lower()
        and "closed" not in n.image.name.lower()
    )
    img = tripo_tex.image
    w, h = img.size[0], img.size[1]
    px = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    rgb = px[:, :, :3]

    uv_mask = rasterize_uv_mask(obj, w, h)
    is_steel_blue = (
        (rgb[:, :, 2] - rgb[:, :, 0] > 0.045)
        & (rgb[:, :, 0] > 0.30) & (rgb[:, :, 0] < 0.65)
        & (rgb[:, :, 1] > 0.35) & (rgb[:, :, 1] < 0.70)
        & (rgb[:, :, 2] > 0.42) & (rgb[:, :, 2] < 0.78)
    )
    interior_safe = erode_mask(uv_mask, iterations=4)
    clean_seed = erode_mask(uv_mask, iterations=STEP8_CONFIG["uv_pad"]["erode_px"])
    clean_seed &= (interior_safe | (~is_steel_blue))
    px[:, :, :3] = dilate_rgb(rgb, clean_seed, iterations=STEP8_CONFIG["uv_pad"]["dilate_px"])

    new_name = f"{obj.name}_Step8_CleanAtlas"
    old = bpy.data.images.get(new_name)
    if old is not None:
        bpy.data.images.remove(old)
    new_img = bpy.data.images.new(new_name, width=w, height=h, alpha=False)
    new_img.pixels.foreach_set(np.clip(px, 0.0, 1.0).ravel())
    new_img.pack()
    tripo_tex.image = new_img


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=Path, default=HERE)
    args = parser.parse_args(argv)
    work = args.work_dir.resolve()

    fix_tucker_hand_weights(bpy.data.objects["Tucker"])
    clean_uv_gutter_bleed(bpy.data.objects["Tucker"])
    clean_uv_gutter_bleed(bpy.data.objects["Bell"])

    out_blend = work / "mole-inn-seated-look-step8.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))


if __name__ == "__main__":
    main()
