"""Step 7: Background-matched tavern lighting (models & materials 100% LOCKED from Step 6.2).
Matches physical light sources in seated-background.png:
- Back-right hanging lantern rim (behind Tucker)
- Back-left fireplace rim (behind Bell)
- Soft front tavern ambient bounce + subtle tabletop bounce
"""

import argparse
import sys
from pathlib import Path

import bpy
from mathutils import Vector

STEP7_LIGHT_CONFIG = {
    "render": {
        "look": "AgX - Medium High Contrast",
        "exposure": -0.12,
    },
    "world": {
        "color": (0.15, 0.11, 0.08, 1.0),
        "strength": 0.06,
    },
    "lights": {
        "lantern_back_right": {
            "loc": (1.45, 2.25, 2.15),
            "target": (0.20, -0.30, 1.15),
            "energy": 440.0,
            "size": 0.65,
            "color": (1.0, 0.72, 0.34),
            "visible_glossy": True,
        },
        "hearth_back_left": {
            "loc": (-1.95, 2.40, 1.65),
            "target": (-0.30, -0.30, 1.02),
            "energy": 460.0,
            "size": 0.90,
            "color": (1.0, 0.50, 0.18),
            "visible_glossy": False,
        },
        "front_room_bounce": {
            "loc": (0.0, -3.55, 2.35),
            "target": (0.0, -0.30, 1.12),
            "energy": 320.0,
            "size": 3.20,
            "color": (1.0, 0.87, 0.74),
            "visible_glossy": False,
        },
        "table_bounce": {
            "loc": (0.0, -1.65, 0.84),
            "target": (0.0, -0.30, 1.25),
            "energy": 24.0,
            "size": 1.60,
            "color": (1.0, 0.78, 0.52),
            "visible_glossy": False,
        },
    },
}

HERE = Path(__file__).resolve().parent


def setup_bg_matched_lighting(scene):
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)
    if scene.world and scene.world.use_nodes:
        bg = next((n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None)
        if bg:
            bg.inputs["Color"].default_value = STEP7_LIGHT_CONFIG["world"]["color"]
            bg.inputs["Strength"].default_value = STEP7_LIGHT_CONFIG["world"]["strength"]
    for name, spec in STEP7_LIGHT_CONFIG["lights"].items():
        ldata = bpy.data.lights.new(f"LGT7-{name}", "AREA")
        ldata.shape = "DISK"
        ldata.energy = spec["energy"]
        ldata.size = spec["size"]
        ldata.color = spec["color"]
        lobj = bpy.data.objects.new(f"LGT7-{name}", ldata)
        scene.collection.objects.link(lobj)
        lobj.location = Vector(spec["loc"])
        lobj.rotation_euler = (Vector(spec["target"]) - lobj.location).to_track_quat("-Z", "Y").to_euler()
        lobj.visible_glossy = spec["visible_glossy"]
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = STEP7_LIGHT_CONFIG["render"]["look"]
    scene.view_settings.exposure = STEP7_LIGHT_CONFIG["render"]["exposure"]


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=Path, default=HERE)
    args = parser.parse_args(argv)
    work = args.work_dir.resolve()

    setup_bg_matched_lighting(bpy.context.scene)
    out_blend = work / "mole-inn-seated-look-step7.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))


if __name__ == "__main__":
    main()
