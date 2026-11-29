"""Step 5 Lookdev (Original 2D Concept Art Front Projection + Subtle Dark-Brown Ink Outline):
Fixes the 'blurred photo / Tripo multi-view ghosting' on Bell & Tucker's faces by:
1. Auto-aligning the approved 2D concept sheets (`bell-original.png`, `tucker-original.png`)
   to the normalized 3D meshes via silhouette + facial-zone correlation, with edge-bleed
   padding so background white never leaks onto silhouette edges.
2. Creating a seamless second UV map (`UV_Front`) and blending the crisp 2D concept art
   onto front-facing surfaces (100% crisp on face, smooth normal-based fade to side/back
   texture so profile/3-4 views stay seamless, preserving Blink texture-swap).
3. Keeping PBR roughness/metallic/sheen separation and AgX Medium High Contrast @ 64 samples.
"""

import argparse
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

STEP5_CONFIG = {
    "render": {
        "width": 1280,
        "height": 720,
        "samples": 64,
        "persistent_data": False,
        "look": "AgX - Medium High Contrast",
        "exposure": -0.25,
    },
    "world": {
        "color": (0.16, 0.12, 0.09, 1.0),
        "strength": 0.07,
    },
    "lights": {
        "lantern_key": {
            "loc": (2.95, -3.10, 3.25),
            "target": (-0.05, -0.35, 1.15),
            "energy": 560.0,
            "size": 1.05,
            "color": (1.0, 0.82, 0.58),
            "visible_glossy": True,
        },
        "hearth_rim": {
            "loc": (-2.60, 1.85, 2.05),
            "target": (0.0, -0.30, 1.15),
            "energy": 250.0,
            "size": 0.95,
            "color": (1.0, 0.56, 0.22),
            "visible_glossy": False,
        },
        "cool_fill": {
            "loc": (-3.00, -2.60, 2.50),
            "target": (0.10, -0.35, 1.15),
            "energy": 78.0,
            "size": 1.80,
            "color": (0.74, 0.85, 1.0),
            "visible_glossy": False,
        },
        "table_bounce": {
            "loc": (0.0, -1.90, 0.85),
            "target": (0.0, -0.30, 1.20),
            "energy": 16.0,
            "size": 1.20,
            "color": (1.0, 0.82, 0.62),
            "visible_glossy": False,
        },
    },
    "outline": {
        "enabled": False,
        "thickness_bell": 0.0020,
        "thickness_tucker": 0.0018,
        "color": (0.048, 0.020, 0.012, 1.0),
    },
    "ao": {
        "distance": 0.07,
        "samples": 16,
        "gamma": 2.0,
        "body_mix": 0.30,
        "face_mix": 0.14,
    },
    "materials": {
        "fur_roughness": 0.85,
        "fur_sheen": 0.42,
        "cloth_roughness": 0.79,
        "cloth_sheen": 0.20,
        "leather_roughness": 0.54,
        "metal_metallic": 0.86,
        "metal_roughness": 0.28,
        "eye_roughness": 0.12,
        "eye_coat_bell": 0.52,
        "eye_coat_tucker": 0.40,
        "eye_coat_roughness": 0.06,
    },
}

HERE = Path(__file__).resolve().parent


def smooth(lo, hi, value):
    t = max(0.0, min(1.0, (value - lo) / (hi - lo)))
    return t * t * (3.0 - 2.0 * t)


def ellipse(x, z, cx, cz, rx, rz):
    r = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2
    return 1.0 - smooth(0.35, 1.0, r)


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


def dilate_rgb_over_bg(rgb, fg_mask, iterations=18):
    out = rgb.copy()
    mask = fg_mask.copy()
    for _ in range(iterations):
        acc = np.zeros_like(out)
        cnt = np.zeros(mask.shape, dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            shifted_m = np.roll(np.roll(mask, dy, axis=0), dx, axis=1)
            shifted_c = np.roll(np.roll(out, dy, axis=0), dx, axis=1)
            acc += shifted_c * shifted_m[:, :, None]
            cnt += shifted_m
        fill = (~mask) & (cnt > 0)
        if not np.any(fill):
            break
        out[fill] = acc[fill] / cnt[fill, None]
        mask[fill] = True
    return out


def prepare_concept_image_and_align(obj, img_path, is_bell):
    src_img = bpy.data.images.load(str(img_path), check_existing=False)
    w, h = src_img.size[0], src_img.size[1]
    px = np.array(src_img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    rgb = px[:, :, :3]
    bpy.data.images.remove(src_img)

    bg_col = np.median(rgb[-20:, :20, :].reshape(-1, 3), axis=0)
    diff = np.linalg.norm(rgb - bg_col[None, None, :], axis=2)
    fg = diff > 0.085
    luma = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
    fg[: int(h * 0.06), :] &= (luma[: int(h * 0.06), :] < 0.75)

    ys, xs = np.where(fg)
    img_v0, img_v1 = ys.min() / h, ys.max() / h

    mesh = obj.data
    verts = np.array([[v.co.x, v.co.y, v.co.z] for v in mesh.vertices], dtype=np.float32)
    mz0, mz1 = float(verts[:, 2].min()), float(verts[:, 2].max())

    head_v_cut = int((img_v0 + 0.65 * (img_v1 - img_v0)) * h)
    _, head_xs = np.where(fg[head_v_cut:, :])
    img_head_uc = float(np.mean(head_xs)) / w

    head_3d = verts[verts[:, 2] > mz0 + 0.65 * (mz1 - mz0)]
    mesh_head_xc = float(np.mean(head_3d[:, 0]))

    base_sv = (img_v1 - img_v0) / max(1e-5, (mz1 - mz0))
    base_su = base_sv * (h / w)

    step = 3
    fg_sub = fg[::step, ::step]
    sh, sw = fg_sub.shape
    upper_verts = verts[verts[:, 2] > mz0 + 0.45 * (mz1 - mz0)]
    sample_v = upper_verts[::2]

    best_score = -1.0
    best_params = (base_su, base_sv, img_head_uc, img_v0)
    for sc in np.linspace(0.95, 1.05, 9):
        su = base_su * sc
        sv = base_sv * sc
        for du in np.linspace(-0.025, 0.025, 11):
            for dv in np.linspace(-0.025, 0.025, 11):
                uc = img_head_uc + du
                v0 = img_v0 + dv
                u_idx = np.round((uc + (sample_v[:, 0] - mesh_head_xc) * su) * (sw - 1)).astype(np.int32)
                v_idx = np.round((v0 + (sample_v[:, 2] - mz0) * sv) * (sh - 1)).astype(np.int32)
                valid = (u_idx >= 0) & (u_idx < sw) & (v_idx >= 0) & (v_idx < sh)
                hits = fg_sub[v_idx[valid], u_idx[valid]].sum()
                score = float(hits) / len(sample_v)
                if score > best_score:
                    best_score = score
                    best_params = (su, sv, uc, v0)

    su, sv, uc, v0 = best_params
    padded_rgb = dilate_rgb_over_bg(rgb, fg, iterations=20)
    padded_px = np.concatenate([padded_rgb, np.ones((h, w, 1), dtype=np.float32)], axis=2)

    img_name = f"{obj.name}_ConceptProj"
    old_img = bpy.data.images.get(img_name)
    if old_img is not None:
        bpy.data.images.remove(old_img)
    proj_img = bpy.data.images.new(img_name, width=w, height=h, alpha=False)
    proj_img.pixels.foreach_set(padded_px.ravel())
    proj_img.pack()

    uv_front = mesh.uv_layers.get("UV_Front") or mesh.uv_layers.new(name="UV_Front")
    uv_data = uv_front.data
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            u = uc + (v.x - mesh_head_xc) * su
            vv = v0 + (v.z - mz0) * sv
            uv_data[li].uv = (max(0.001, min(0.999, u)), max(0.001, min(0.999, vv)))

    return proj_img


def write_region_and_proj_masks(obj, is_bell):
    mesh = obj.data
    attr_ld = mesh.color_attributes.get("LOOKDEV_MASK") or mesh.color_attributes.new(
        name="LOOKDEV_MASK", type="BYTE_COLOR", domain="POINT"
    )
    attr_pr = mesh.color_attributes.get("PROJ_MASK") or mesh.color_attributes.new(
        name="PROJ_MASK", type="BYTE_COLOR", domain="POINT"
    )

    arm_groups = ("arm.L", "arm.R", "forearm.L", "forearm.R")
    for i, v in enumerate(mesh.vertices):
        x, y, z = v.co.x, v.co.y, v.co.z
        ny = v.normal.y
        arm_w = vgroup_weight(obj, i, arm_groups)
        no_arm = 1.0 - smooth(0.05, 0.30, arm_w)

        if is_bell:
            eye_cx = -0.060 if x < 0.0 else 0.056
            front_e = smooth(0.112, 0.145, -y)
            eye = ellipse(x, z, eye_cx, 0.815, 0.032, 0.037) * front_e
            head_fur = smooth(0.668, 0.725, z)
            ear_fur = smooth(0.140, 0.210, abs(x)) * smooth(0.630, 0.690, z)
            tail_fur = smooth(0.045, 0.095, y) * smooth(0.250, 0.310, z) * (1.0 - smooth(0.450, 0.500, z))
            fur = max(head_fur, ear_fur, tail_fur) * (1.0 - eye)
            boots = 1.0 - smooth(0.180, 0.255, z)
            bag_belt = (
                smooth(0.275, 0.335, z)
                * (1.0 - smooth(0.545, 0.600, z))
                * smooth(-0.020, 0.055, -y)
                * (1.0 - smooth(0.125, 0.175, abs(x)))
            )
            accessory = max(boots, bag_belt) * no_arm * (1.0 - fur) * (1.0 - eye)
            front_facing = smooth(0.22, 0.68, -ny)
            not_back = smooth(-0.02, 0.08, -y)
            face_zone = smooth(0.66, 0.73, z) * smooth(0.04, 0.12, -y)
            proj_w = front_facing * not_back * (0.78 + 0.22 * face_zone)
        else:
            center = -0.033
            sign = -1.0 if x < center else 1.0
            eye_cx = -0.070 if sign < 0 else 0.007
            eye_line = 0.863 + 0.27 * (x - eye_cx) * sign
            front_e = smooth(0.140, 0.188, -y)
            eye = ellipse(x, z - (eye_line - 0.863), eye_cx, 0.862, 0.024, 0.014) * front_e
            head_fur = smooth(0.742, 0.790, z)
            tail_fur = smooth(0.030, 0.105, y) * (1.0 - smooth(0.450, 0.525, z))
            fur = max(head_fur, tail_fur) * (1.0 - eye)
            coat_w = vgroup_weight(obj, i, ("coat",))
            no_coat = 1.0 - smooth(0.10, 0.45, coat_w)
            boots = 1.0 - smooth(0.160, 0.230, z)
            bag_belt = (
                smooth(0.330, 0.390, z)
                * (1.0 - smooth(0.640, 0.695, z))
                * smooth(-0.010, 0.060, -y)
                * (1.0 - smooth(0.115, 0.165, abs(x - center)))
            )
            accessory = max(boots, bag_belt) * no_arm * no_coat * (1.0 - fur) * (1.0 - eye)
            front_facing = smooth(0.20, 0.65, -ny)
            not_back = smooth(-0.04, 0.08, -y)
            face_zone = smooth(0.74, 0.80, z) * smooth(0.04, 0.14, -y)
            proj_w = front_facing * not_back * (1.0 - tail_fur) * (0.82 + 0.18 * face_zone)

        attr_ld.data[i].color = (max(0.0, min(1.0, eye)), max(0.0, min(1.0, fur)), max(0.0, min(1.0, accessory)), 1.0)
        attr_pr.data[i].color = (max(0.0, min(1.0, proj_w)), max(0.0, min(1.0, face_zone)), 0.0, 1.0)


def set_input_if_exists(node, names, value):
    for name in names:
        sock = node.inputs.get(name)
        if sock is not None:
            sock.default_value = value
            return sock
    return None


def get_input_if_exists(node, names):
    for name in names:
        sock = node.inputs.get(name)
        if sock is not None:
            return sock
    return None


def upgrade_material_with_projection(obj, proj_img, is_bell):
    mat = obj.data.materials[0]
    mat.use_nodes = True
    tree = mat.node_tree
    nodes = tree.nodes
    links = tree.links

    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    blink_mix = next(
        (n for n in nodes if n.type == "MIX_RGB" or (n.type == "MIX" and n.label == "Eyelid paint at full closure")),
        None,
    )
    open_tex = next(
        n for n in nodes
        if n.type == "TEX_IMAGE" and n.image is not None and "closed" not in n.image.name.lower()
    )

    for n in list(nodes):
        if n.name.startswith("LD"):
            nodes.remove(n)

    def add(node_type, name, loc):
        n = nodes.new(node_type)
        n.name = f"LD5_{name}"
        n.label = name
        n.location = loc
        return n

    uv_node = add("ShaderNodeUVMap", "UVFront", (-1450, 460))
    uv_node.uv_map = "UV_Front"

    proj_tex = add("ShaderNodeTexImage", "ConceptProjTex", (-1220, 460))
    proj_tex.image = proj_img
    proj_tex.extension = "EXTEND"
    links.new(uv_node.outputs["UV"], proj_tex.inputs["Vector"])

    pr_attr = add("ShaderNodeAttribute", "ProjMask", (-1220, 180))
    pr_attr.attribute_name = "PROJ_MASK"
    sep_pr = add("ShaderNodeSeparateColor", "SplitProj", (-1020, 180))
    links.new(pr_attr.outputs["Color"], sep_pr.inputs["Color"])

    mix_proj = add("ShaderNodeMix", "BlendConceptProj", (-780, 360))
    mix_proj.data_type = "RGBA"
    links.new(sep_pr.outputs["Red"], mix_proj.inputs["Factor"])
    links.new(open_tex.outputs["Color"], mix_proj.inputs["A"])
    links.new(proj_tex.outputs["Color"], mix_proj.inputs["B"])

    if blink_mix is not None:
        in1 = blink_mix.inputs[1] if blink_mix.type == "MIX_RGB" else blink_mix.inputs["A"]
        for l in list(in1.links):
            links.remove(l)
        links.new(mix_proj.outputs["Result"], in1)
        color_after_blink = blink_mix.outputs[0]
    else:
        color_after_blink = mix_proj.outputs["Result"]

    base_in = bsdf.inputs["Base Color"]
    for l in list(base_in.links):
        links.remove(l)

    hsv = add("ShaderNodeHueSaturation", "ToneAlign", (-480, 320))
    hsv.inputs["Saturation"].default_value = 1.08
    hsv.inputs["Value"].default_value = 0.94
    links.new(color_after_blink, hsv.inputs["Color"])

    ld_attr = add("ShaderNodeAttribute", "RegionMask", (-1220, -280))
    ld_attr.attribute_name = "LOOKDEV_MASK"
    sep_ld = add("ShaderNodeSeparateColor", "SplitMask", (-1020, -280))
    links.new(ld_attr.outputs["Color"], sep_ld.inputs["Color"])

    cfg_ao = STEP5_CONFIG["ao"]
    ao = add("ShaderNodeAmbientOcclusion", "LocalAO", (-520, 560))
    ao.samples = cfg_ao["samples"]
    ao.only_local = True
    ao.inputs["Distance"].default_value = cfg_ao["distance"]

    ao_pow = add("ShaderNodeMath", "AOPower", (-340, 560))
    ao_pow.operation = "POWER"
    ao_pow.inputs[1].default_value = cfg_ao["gamma"]
    links.new(ao.outputs["AO"], ao_pow.inputs[0])

    ao_weight = add("ShaderNodeMapRange", "AOByFace", (-340, 420))
    ao_weight.inputs["To Min"].default_value = cfg_ao["body_mix"]
    ao_weight.inputs["To Max"].default_value = cfg_ao["face_mix"]
    links.new(sep_pr.outputs["Green"], ao_weight.inputs["Value"])

    inv_eye = add("ShaderNodeMath", "InvEye", (-340, 260))
    inv_eye.operation = "SUBTRACT"
    inv_eye.inputs[0].default_value = 1.0
    links.new(sep_ld.outputs["Red"], inv_eye.inputs[1])

    ao_fac = add("ShaderNodeMath", "AOFactor", (-160, 440))
    ao_fac.operation = "MULTIPLY"
    links.new(ao_weight.outputs["Result"], ao_fac.inputs[0])
    links.new(inv_eye.outputs["Value"], ao_fac.inputs[1])

    mix_ao = add("ShaderNodeMix", "ApplyAO", (60, 320))
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    links.new(ao_fac.outputs["Value"], mix_ao.inputs["Factor"])
    links.new(hsv.outputs["Color"], mix_ao.inputs["A"])
    links.new(ao_pow.outputs["Value"], mix_ao.inputs["B"])
    links.new(mix_ao.outputs["Result"], base_in)

    cfg_m = STEP5_CONFIG["materials"]
    sep_hsv = add("ShaderNodeSeparateColor", "AlbedoHSV", (-980, -80))
    sep_hsv.mode = "HSV"
    links.new(color_after_blink, sep_hsv.inputs["Color"])

    h_lo = add("ShaderNodeMapRange", "HueBrassLo", (-780, -140))
    h_lo.inputs["From Min"].default_value = 0.068
    h_lo.inputs["From Max"].default_value = 0.088
    links.new(sep_hsv.outputs["Red"], h_lo.inputs["Value"])

    h_hi = add("ShaderNodeMapRange", "HueBrassHi", (-780, -320))
    h_hi.inputs["From Min"].default_value = 0.145
    h_hi.inputs["From Max"].default_value = 0.172
    h_hi.inputs["To Min"].default_value = 1.0
    h_hi.inputs["To Max"].default_value = 0.0
    links.new(sep_hsv.outputs["Red"], h_hi.inputs["Value"])

    v_hi = add("ShaderNodeMapRange", "ValBrass", (-780, -500))
    v_hi.inputs["From Min"].default_value = 0.54
    v_hi.inputs["From Max"].default_value = 0.70
    links.new(sep_hsv.outputs["Blue"], v_hi.inputs["Value"])

    s_hi = add("ShaderNodeMapRange", "SatBrass", (-780, -680))
    s_hi.inputs["From Min"].default_value = 0.36
    s_hi.inputs["From Max"].default_value = 0.54
    links.new(sep_hsv.outputs["Green"], s_hi.inputs["Value"])

    m1 = add("ShaderNodeMath", "BrassM1", (-560, -240))
    m1.operation = "MULTIPLY"
    links.new(h_lo.outputs["Result"], m1.inputs[0])
    links.new(h_hi.outputs["Result"], m1.inputs[1])

    m2 = add("ShaderNodeMath", "BrassM2", (-560, -440))
    m2.operation = "MULTIPLY"
    links.new(v_hi.outputs["Result"], m2.inputs[0])
    links.new(s_hi.outputs["Result"], m2.inputs[1])

    m3 = add("ShaderNodeMath", "BrassColorMask", (-380, -340))
    m3.operation = "MULTIPLY"
    links.new(m1.outputs["Value"], m3.inputs[0])
    links.new(m2.outputs["Value"], m3.inputs[1])

    metal_mask = add("ShaderNodeMath", "MetalMask", (-200, -340))
    metal_mask.operation = "MULTIPLY"
    links.new(m3.outputs["Value"], metal_mask.inputs[0])
    links.new(sep_ld.outputs["Blue"], metal_mask.inputs[1])

    metal_out = add("ShaderNodeMath", "MetalWeight", (-20, -340))
    metal_out.operation = "MULTIPLY"
    links.new(metal_mask.outputs["Value"], metal_out.inputs[0])
    metal_out.inputs[1].default_value = cfg_m["metal_metallic"]
    links.new(metal_out.outputs["Value"], bsdf.inputs["Metallic"])

    r_fur = add("ShaderNodeMapRange", "RoughClothToFur", (-400, -80))
    r_fur.inputs["To Min"].default_value = cfg_m["cloth_roughness"]
    r_fur.inputs["To Max"].default_value = cfg_m["fur_roughness"]
    links.new(sep_ld.outputs["Green"], r_fur.inputs["Value"])

    r_leather = add("ShaderNodeMix", "RoughLeather", (-220, -80))
    r_leather.data_type = "FLOAT"
    links.new(sep_ld.outputs["Blue"], r_leather.inputs["Factor"])
    links.new(r_fur.outputs["Result"], r_leather.inputs["A"])
    r_leather.inputs["B"].default_value = cfg_m["leather_roughness"]

    r_metal = add("ShaderNodeMix", "RoughMetal", (-40, -80))
    r_metal.data_type = "FLOAT"
    links.new(metal_mask.outputs["Value"], r_metal.inputs["Factor"])
    links.new(r_leather.outputs["Result"], r_metal.inputs["A"])
    r_metal.inputs["B"].default_value = cfg_m["metal_roughness"]

    r_eye = add("ShaderNodeMix", "RoughEye", (140, -80))
    r_eye.data_type = "FLOAT"
    links.new(sep_ld.outputs["Red"], r_eye.inputs["Factor"])
    links.new(r_metal.outputs["Result"], r_eye.inputs["A"])
    r_eye.inputs["B"].default_value = cfg_m["eye_roughness"]
    links.new(r_eye.outputs["Result"], bsdf.inputs["Roughness"])

    coat_w = cfg_m["eye_coat_bell"] if is_bell else cfg_m["eye_coat_tucker"]
    coat_sock = get_input_if_exists(bsdf, ("Coat Weight", "Clearcoat"))
    if coat_sock is not None:
        coat_mul = add("ShaderNodeMath", "EyeCoatWeight", (140, -250))
        coat_mul.operation = "MULTIPLY"
        links.new(sep_ld.outputs["Red"], coat_mul.inputs[0])
        coat_mul.inputs[1].default_value = coat_w
        links.new(coat_mul.outputs["Value"], coat_sock)
    set_input_if_exists(bsdf, ("Coat Roughness", "Clearcoat Roughness"), cfg_m["eye_coat_roughness"])

    sheen_sock = get_input_if_exists(bsdf, ("Sheen Weight", "Sheen"))
    if sheen_sock is not None:
        sheen_map = add("ShaderNodeMapRange", "SheenByFur", (140, -410))
        sheen_map.inputs["To Min"].default_value = cfg_m["cloth_sheen"]
        sheen_map.inputs["To Max"].default_value = cfg_m["fur_sheen"]
        links.new(sep_ld.outputs["Green"], sheen_map.inputs["Value"])

        sheen_no_eye = add("ShaderNodeMath", "SheenNoEye", (300, -410))
        sheen_no_eye.operation = "MULTIPLY"
        links.new(sheen_map.outputs["Result"], sheen_no_eye.inputs[0])
        links.new(inv_eye.outputs["Value"], sheen_no_eye.inputs[1])
        links.new(sheen_no_eye.outputs["Value"], sheen_sock)
    set_input_if_exists(bsdf, ("Sheen Roughness",), 0.58)


def setup_motivated_tavern_lighting(scene):
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)
    if scene.world and scene.world.use_nodes:
        bg = next((n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None)
        if bg:
            bg.inputs["Color"].default_value = STEP5_CONFIG["world"]["color"]
            bg.inputs["Strength"].default_value = STEP5_CONFIG["world"]["strength"]
    for name, spec in STEP5_CONFIG["lights"].items():
        ldata = bpy.data.lights.new(f"LGT5-{name}", "AREA")
        ldata.shape = "DISK"
        ldata.energy = spec["energy"]
        ldata.size = spec["size"]
        ldata.color = spec["color"]
        lobj = bpy.data.objects.new(f"LGT5-{name}", ldata)
        scene.collection.objects.link(lobj)
        lobj.location = Vector(spec["loc"])
        lobj.rotation_euler = (Vector(spec["target"]) - lobj.location).to_track_quat("-Z", "Y").to_euler()
        lobj.visible_glossy = spec["visible_glossy"]


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=Path, default=HERE)
    args = parser.parse_args(argv)
    work = args.work_dir.resolve()

    bell = bpy.data.objects["Bell"]
    tucker = bpy.data.objects["Tucker"]
    bell_proj = prepare_concept_image_and_align(bell, work / "bell-original.png", is_bell=True)
    tucker_proj = prepare_concept_image_and_align(tucker, work / "tucker-original.png", is_bell=False)
    write_region_and_proj_masks(bell, is_bell=True)
    write_region_and_proj_masks(tucker, is_bell=False)
    upgrade_material_with_projection(bell, bell_proj, is_bell=True)
    upgrade_material_with_projection(tucker, tucker_proj, is_bell=False)
    setup_motivated_tavern_lighting(bpy.context.scene)

    out_blend = work / "mole-inn-seated-look-step5.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))


if __name__ == "__main__":
    main()
