"""Step 6.2: Tucker Final Polish (Bell, Lighting & Tucker Face UV 100% LOCKED).
1. Exclude arms/forearms/hands from PROJ_MASK so gloves/left hand use clean 3D texture.
2. Bake foreground alpha mask into Tucker_ConceptProj (with 3px erosion + edge bleed) and
   multiply PROJ_MASK.R by ConceptProj.Alpha to prevent white paper BG bleed.
3. Reduce face Emission soft-wrap (0.07) and tune face value (0.82).
"""

import argparse
import sys
from pathlib import Path

import bpy
import numpy as np

TUCKER_STEP6_CONFIG = {
    "uv": {
        "mesh_head_xc": -0.0330,
        "mz0": 0.0,
        "su": 1.1950,
        "sv": 0.8962,
        "uc": 0.5105,
        "v0": 0.0645,
    },
    "shading": {
        "face_value": 0.82,
        "face_saturation": 1.08,
        "face_soft_wrap": 0.07,
        "body_value": 0.90,
        "body_ao_mix": 0.28,
        "face_ao_mix": 0.00,
        "eye_coat_tucker": 0.06,
        "eye_roughness": 0.26,
    },
}

HERE = Path(__file__).resolve().parent


def smooth(lo, hi, value):
    t = max(0.0, min(1.0, (value - lo) / (hi - lo)))
    return t * t * (3.0 - 2.0 * t)


def vgroup_weight(obj, v_index, names):
    total = 0.0
    for name in names:
        vg = obj.vertex_groups.get(name)
        if vg is None:
            continue
        for g in obj.data.vertices[v_index].groups:
            if g.group == vg.index:
                total += g.weight
                break
    return min(1.0, total)


def erode_mask(mask, iterations=2):
    out = mask.copy()
    for _ in range(iterations):
        e = out.copy()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            e &= np.roll(np.roll(out, dy, axis=0), dx, axis=1)
        out = e
    return out


def box_blur_2d_single(arr, radius=2):
    out = arr.copy()
    k = 2 * radius + 1
    for axis in (0, 1):
        pad_width = [(0, 0), (0, 0)]
        pad_width[axis] = (radius, radius)
        padded = np.pad(out, pad_width, mode="edge")
        zero_shape = list(padded.shape)
        zero_shape[axis] = 1
        csum = np.concatenate(
            [np.zeros(zero_shape, dtype=padded.dtype), np.cumsum(padded, axis=axis)],
            axis=axis,
        )
        if axis == 0:
            out = (csum[k:] - csum[:-k]) / k
        else:
            out = (csum[:, k:] - csum[:, :-k]) / k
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


def build_tucker_concept_with_alpha(work_dir):
    src = bpy.data.images.load(str(work_dir / "tucker-original.png"), check_existing=False)
    w, h = src.size[0], src.size[1]
    px = np.array(src.pixels[:], dtype=np.float32).reshape((h, w, 4))
    rgb = px[:, :, :3]
    bpy.data.images.remove(src)

    bg_col = np.median(rgb[-20:, :20, :].reshape(-1, 3), axis=0)
    diff = np.linalg.norm(rgb - bg_col[None, None, :], axis=2)
    fg = diff > 0.095
    fg_clean = erode_mask(fg, iterations=3)
    padded_rgb = dilate_rgb(rgb, fg_clean, iterations=28)
    alpha = box_blur_2d_single(fg_clean.astype(np.float32), radius=2)
    rgba = np.concatenate([padded_rgb, alpha[:, :, None]], axis=2)

    img_name = "Tucker_ConceptProj_Alpha"
    old = bpy.data.images.get(img_name)
    if old is not None:
        bpy.data.images.remove(old)
    out_img = bpy.data.images.new(img_name, width=w, height=h, alpha=True)
    out_img.pixels.foreach_set(np.clip(rgba, 0.0, 1.0).ravel())
    out_img.pack()
    return out_img


def rebuild_tucker_uv_and_masks(tucker):
    mesh = tucker.data
    ucfg = TUCKER_STEP6_CONFIG["uv"]
    uv_front = mesh.uv_layers.get("UV_Front") or mesh.uv_layers.new(name="UV_Front")
    uv_data = uv_front.data

    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            u = ucfg["uc"] + (v.x - ucfg["mesh_head_xc"]) * ucfg["su"]
            vv = ucfg["v0"] + (v.z - ucfg["mz0"]) * ucfg["sv"]
            uv_data[li].uv = (max(0.001, min(0.999, u)), max(0.001, min(0.999, vv)))

    attr_pr = mesh.color_attributes.get("PROJ_MASK") or mesh.color_attributes.new(
        name="PROJ_MASK", type="BYTE_COLOR", domain="POINT"
    )
    arm_groups = ("arm.L", "arm.R", "forearm.L", "forearm.R")
    for i, v in enumerate(mesh.vertices):
        x, y, z = v.co.x, v.co.y, v.co.z
        ny = v.normal.y
        arm_w = vgroup_weight(tucker, i, arm_groups)
        no_arm = 1.0 - smooth(0.04, 0.25, arm_w)
        tail_fur = smooth(0.030, 0.105, y) * (1.0 - smooth(0.450, 0.525, z))
        is_head = smooth(0.740, 0.785, z)

        front_head = smooth(-0.08, 0.24, -ny) * smooth(-0.08, 0.02, -y)
        front_body = smooth(0.20, 0.65, -ny) * smooth(-0.04, 0.08, -y) * (1.0 - tail_fur) * no_arm

        proj_w = front_body * (1.0 - is_head) * 0.85 + front_head * is_head
        face_zone = is_head * smooth(-0.04, 0.08, -y)
        attr_pr.data[i].color = (max(0.0, min(1.0, proj_w)), max(0.0, min(1.0, face_zone)), 0.0, 1.0)


def upgrade_tucker_shader_step6(tucker, proj_alpha_img):
    mat = tucker.data.materials[0]
    tree = mat.node_tree
    nodes = tree.nodes
    links = tree.links

    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    cfg = TUCKER_STEP6_CONFIG["shading"]

    proj_tex = nodes.get("LD5_ConceptProjTex")
    blend_proj = nodes.get("LD5_BlendConceptProj")
    sep_pr = nodes.get("LD5_SplitProj")
    if proj_tex is not None and blend_proj is not None and sep_pr is not None:
        proj_tex.image = proj_alpha_img
        for l in list(blend_proj.inputs["Factor"].links):
            links.remove(l)
        mul_alpha = nodes.new("ShaderNodeMath")
        mul_alpha.name = "LD6_ProjMaskXAlpha"
        mul_alpha.operation = "MULTIPLY"
        mul_alpha.location = (-860, 260)
        links.new(sep_pr.outputs["Red"], mul_alpha.inputs[0])
        links.new(proj_tex.outputs["Alpha"], mul_alpha.inputs[1])
        links.new(mul_alpha.outputs["Value"], blend_proj.inputs["Factor"])

    if blend_proj is not None and blend_proj.inputs["A"].is_linked:
        orig_tripo_sock = blend_proj.inputs["A"].links[0].from_socket
        links.remove(blend_proj.inputs["A"].links[0])
        side_hsv = nodes.new("ShaderNodeHueSaturation")
        side_hsv.name = "LD6_SideFurMatch"
        side_hsv.location = (-960, 420)
        side_hsv.inputs["Hue"].default_value = 0.512
        side_hsv.inputs["Saturation"].default_value = 1.22
        side_hsv.inputs["Value"].default_value = 0.86
        links.new(orig_tripo_sock, side_hsv.inputs["Color"])
        links.new(side_hsv.outputs["Color"], blend_proj.inputs["A"])

    ao_range = nodes.get("LD5_AOByFace")
    if ao_range is not None:
        ao_range.inputs["To Min"].default_value = cfg["body_ao_mix"]
        ao_range.inputs["To Max"].default_value = cfg["face_ao_mix"]

    tone_node = nodes.get("LD5_ToneAlign")
    if tone_node is not None and sep_pr is not None:
        val_map = nodes.new("ShaderNodeMapRange")
        val_map.name = "LD6_FaceVal"
        val_map.location = (-680, 200)
        val_map.inputs["To Min"].default_value = cfg["body_value"]
        val_map.inputs["To Max"].default_value = cfg["face_value"]
        links.new(sep_pr.outputs["Green"], val_map.inputs["Value"])
        links.new(val_map.outputs["Result"], tone_node.inputs["Value"])
        tone_node.inputs["Saturation"].default_value = cfg["face_saturation"]

    coat_mul = nodes.get("LD5_EyeCoatWeight")
    if coat_mul is not None:
        coat_mul.inputs[1].default_value = cfg["eye_coat_tucker"]
    r_eye = nodes.get("LD5_RoughEye")
    if r_eye is not None:
        r_eye.inputs["B"].default_value = cfg["eye_roughness"]

    em_col = bsdf.inputs.get("Emission Color") or bsdf.inputs.get("Emission")
    em_str = bsdf.inputs.get("Emission Strength")
    apply_ao = nodes.get("LD5_ApplyAO")
    if em_col is not None and em_str is not None and apply_ao is not None and sep_pr is not None:
        links.new(apply_ao.outputs["Result"], em_col)
        em_mul = nodes.new("ShaderNodeMath")
        em_mul.name = "LD6_FaceSoftWrap"
        em_mul.operation = "MULTIPLY"
        em_mul.location = (180, -520)
        links.new(sep_pr.outputs["Green"], em_mul.inputs[0])
        em_mul.inputs[1].default_value = cfg["face_soft_wrap"]
        links.new(em_mul.outputs["Value"], em_str)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=Path, default=HERE)
    args = parser.parse_args(argv)
    work = args.work_dir.resolve()

    tucker = bpy.data.objects["Tucker"]
    proj_alpha_img = build_tucker_concept_with_alpha(work)
    rebuild_tucker_uv_and_masks(tucker)
    upgrade_tucker_shader_step6(tucker, proj_alpha_img)

    out_blend = work / "mole-inn-seated-look-step6-2.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))


if __name__ == "__main__":
    main()
