"""Step 8.2: Inpaint residual cool-grey / steel-blue crevice stains in Tucker's fallback atlas."""

import argparse
import sys
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent


def erode_mask(mask, iterations=2):
    out = mask.copy()
    for _ in range(iterations):
        e = out.copy()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            e &= np.roll(np.roll(out, dy, axis=0), dx, axis=1)
        out = e
    return out


def dilate_rgb(rgb, valid_mask, iterations=48):
    out = rgb.copy()
    mask = valid_mask.copy()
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


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=Path, default=HERE)
    args = parser.parse_args(argv)
    work = args.work_dir.resolve()

    tucker = bpy.data.objects["Tucker"]
    tree = tucker.data.materials[0].node_tree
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

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    is_cool_grey_stain = ((r - b) < 0.085) & (luma >= 0.16) & (luma <= 0.70)
    valid_mask = erode_mask(~is_cool_grey_stain, iterations=2)
    px[:, :, :3] = dilate_rgb(rgb, valid_mask, iterations=48)

    new_name = "Tucker_Step8_3_WarmClean"
    old = bpy.data.images.get(new_name)
    if old is not None:
        bpy.data.images.remove(old)
    new_img = bpy.data.images.new(new_name, width=w, height=h, alpha=False)
    new_img.pixels.foreach_set(np.clip(px, 0.0, 1.0).ravel())
    new_img.pack()
    tripo_tex.image = new_img

    side_hsv = tree.nodes.get("LD6_SideFurMatch")
    if side_hsv is not None:
        side_hsv.inputs["Hue"].default_value = 0.515
        side_hsv.inputs["Saturation"].default_value = 1.26

    out_blend = work / "mole-inn-seated-look-final.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))


if __name__ == "__main__":
    main()
