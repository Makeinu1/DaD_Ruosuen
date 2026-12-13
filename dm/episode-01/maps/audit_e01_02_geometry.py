#!/usr/bin/env python3
"""E01-02 / PR #152 independent spatial audit (DM only, not a second canon).

Run: python3 dm/episode-01/maps/audit_e01_02_geometry.py
Use --strict to return nonzero while geometric blockers remain.
Reads the existing candidate Python model, never rewrites its generated outputs.
Analytic height-field checks are NOT a full mesh or swept-body certification.
"""
import argparse
import ast
import importlib.util
import json
import math
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod

def polyline_length(points):
    return sum(math.dist(a, b) for a, b in zip(points, points[1:]))

def cave_centerlines(path):
    tree = ast.parse(path.read_text(encoding="utf-8"))
    return {node.targets[0].id.removeprefix("poly_"): ast.literal_eval(node.value)
            for node in ast.walk(tree)
            if isinstance(node, ast.Assign) and len(node.targets) == 1
            and isinstance(node.targets[0], ast.Name)
            and node.targets[0].id.startswith("poly_")}

def path_samples(points, step=.25):
    for a, b in zip(points, points[1:]):
        n = max(1, math.ceil(math.dist(a, b) / step))
        for i in range(n + 1):
            yield tuple(x + (y - x) * i / n for x, y in zip(a, b))

def audit():
    lake = load("e01_02_candidate", HERE.parent / "e01-02-spatial-model.py")
    lines = cave_centerlines(HERE / "gen_cave_lowpoly_map.py")
    expected = {s["id"]: s["length_m"] for s in lake.CAVE_SEGMENTS}
    expected.update(loop=18.0, alcove=10.0)
    findings = []
    def add(key, value, status, evidence):
        findings.append(dict(id=key, value=value, status=status, evidence=evidence))
    for name, points in lines.items():
        length = polyline_length(points)
        tolerance = 1.0 if name == "alcove" else 0.5
        add("cave_length_" + name, round(length, 3),
            "PASS" if abs(length - expected[name]) <= tolerance else "BLOCK",
            "Measured local XY centerline, target %.1f m; no Z or doorway correction." % expected[name])
    cave = load("e01_02_cave_candidate", HERE / "gen_cave_lowpoly_map.py")
    endpoint = lines["D"][-1]
    local_z = cave.eval_cave_cell(*endpoint)[1]
    e = lake.NODES["E"]["pos"]
    add("cave_lake_transform", {"local_D_end": [*endpoint, local_z],
        "lake_E": [e.x, e.y, e.z]}, "OPEN",
        "Need one explicit rigid local-to-lake transform and matching portal floor/ceiling. Values alone are not a connection.")
    for key, record in lake.NODES.items():
        p = record["pos"]
        z = float(lake.terrain_height(p.x, p.y))
        err = z - p.z
        add("ground_" + key, {"declared_z": p.z, "height_field_z": round(z, 3),
            "delta_m": round(err, 3)}, "PASS" if abs(err) <= .15 else "BLOCK",
            "Analytic surface only; final triangulation must also contain node vertices.")
    # Counterexample to the proposed natural walking cutoff: no claim of traversability
    # over the final mesh. It demonstrates absence of a continuous water barrier.
    c = lake.NODES["C"]["pos"]
    s = lake.NODES["S1_BASE"]["pos"]
    route = [(c.x, c.y), (c.x, -115.), (22., -115.), (s.x, -115.), (s.x, s.y)]
    margins = [float(lake.shoreline_y(x)) - y for x, y in path_samples(route)]
    add("cove_water_barrier", {"length_m": round(polyline_length(route), 2),
        "min_land_margin_m": round(min(margins), 3)}, "BLOCK" if min(margins)>0 else "OPEN",
        "All-land counterexample is not proof of safe passage; add a real southern rock wall/cliff or explicitly allow detour.")
    foot = lake.MOON_SHAFT["foot_at_W"]
    dx, dy, dz = lake.MOON_SHAFT["direction_unit"]
    p = next(pt for tag, pt, _ in lake.WHALE_WAYPOINTS if tag == "C5_transform")
    axis = (foot.x + (p.z-foot.z)*dx/dz, foot.y + (p.z-foot.z)*dy/dz)
    gap = math.dist(axis, (p.x, p.y))
    add("C5_axis_offset", {"axis_xy_at_center_z": [round(v, 3) for v in axis],
        "whale_xy": [p.x, p.y], "horizontal_offset_m": round(gap, 3)}, "OPEN",
        "Not a beam/body intersection test. Need aperture width, full swept body, and shot-to-world mapping.")
    top = lake.MOON_SHAFT["cleft_z_range_m"][1]
    end = lake.WHALE_WAYPOINTS[-1][1]
    add("exit_top", {"last_center_z": end.z, "roof_top_z": top}, "BLOCK" if end.z < top else "OPEN",
        "Center must cross roof top; whole-body clearance still requires oriented mesh sweep.")
    add("whale_length", {"candidate_m": lake.WHALE_SPEC["length_m"],
        "approved_model_rest_length_m": 23.9966, "approved_world_nominal_m": 24.0},
        "PASS" if abs(lake.WHALE_SPEC["length_m"] - 24.) < .05 else "BLOCK",
        "WH-01 + ending-v17 v28-blessing assets/wh01_v27_rig_spec.json. Recheck render-scale overrides before claiming exact film alignment.")
    add("moonlight_visibility", None, "OPEN",
        "Linear X-clock is not a ray test through a thick aperture; S1 full field and B->C occlusion need mesh tests.")
    add("whale_range", None, "OPEN",
        "Constant radius subtraction is not nearest surface distance for an oriented whale. Recompute on continuous path; retain DM adjudication.")
    add("still_cameras", None, "OPEN",
        "010 is arrival E, not mandatory C11 composition. Actual C11 camera (-50,-66,3), lens 36mm. 012/013 require fixed camera and pixel-mask check.")
    return findings

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    findings = audit()
    print(json.dumps({"status": "candidate audit, not approval", "checks": findings}, ensure_ascii=False, indent=2))
    return int(args.strict and any(f["status"] != "PASS" for f in findings))

if __name__ == "__main__":
    raise SystemExit(main())
