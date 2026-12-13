#!/usr/bin/env python3
"""Generate Accea Bakurocho Self-Poster Print-Ready A2 PDFs (exact 594x420 mm, zero crop marks, zero spoilers).
1. cave-plan-c-a2-print.pdf : Plan C Cave Dungeon (Exploration + Zone-Combat combined, gridless, 6-zone fog friendly)
2. lake-pl-a2-print.pdf     : Subterranean Lake PL Map (South shore + Eastern Cove cutoff + Open Dark Abyss, S1 hidden)
"""
import importlib.util
import sys
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

A2_W_IN = 594.0 / 25.4  # 23.3858 in
A2_H_IN = 420.0 / 25.4  # 16.5354 in
HERE = Path(__file__).resolve().parent


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, str(path))
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


def render_cave_a2(cave_mod):
    pts, zs, tri = cave_mod.build_mesh(seed=7)
    verts, cols = cave_mod.shade_mesh(pts, zs, tri.simplices, clean=True)
    fig = plt.figure(figsize=(A2_W_IN, A2_H_IN), dpi=150, facecolor=cave_mod.BG_HEX)
    ax = fig.add_axes([0.0, 0.0, 1.0, 1.0], projection="3d", facecolor=cave_mod.BG_HEX)
    ax.add_collection3d(Poly3DCollection(verts, facecolors=cols, edgecolors="#161b23", linewidths=0.22))
    ax.set_xlim(-35, 27); ax.set_ylim(-24, 15); ax.set_zlim(0, 11.5)
    ax.set_box_aspect([62, 39, 10.0], zoom=1.34)
    ax.view_init(elev=89.9, azim=-90); ax.set_proj_type("ortho"); ax.set_axis_off()
    pdf_path = HERE / "cave-plan-c-a2-print.pdf"
    fig.savefig(pdf_path, format="pdf", facecolor=fig.get_facecolor())
    fig.savefig("/tmp/cave_plan_c_a2_preview.png", dpi=75, facecolor=fig.get_facecolor())
    plt.close(fig)
    print("Saved:", pdf_path, pdf_path.stat().st_size, "bytes")


def render_lake_a2(lake_mod):
    pts, zs, tri = lake_mod.build_lake_mesh(seed=11)
    verts, cols = lake_mod.shade_lake_faces(pts, zs, tri.simplices, pl_mode=True)
    fig = plt.figure(figsize=(A2_W_IN, A2_H_IN), dpi=150, facecolor=lake_mod.BG_HEX)
    ax = fig.add_axes([0.0, 0.0, 1.0, 1.0], projection="3d", facecolor=lake_mod.BG_HEX)
    ax.add_collection3d(Poly3DCollection(verts, facecolors=cols, edgecolors=(0.05, 0.08, 0.13, 0.25), linewidths=0.18))
    ax.set_xlim(-155, 110); ax.set_ylim(-135, 175); ax.set_zlim(-5, 75)
    ax.set_box_aspect([265, 200, 45], zoom=1.34)
    ax.view_init(elev=89.9, azim=-90); ax.set_proj_type("ortho"); ax.set_axis_off()
    pdf_path = HERE / "lake-pl-a2-print.pdf"
    fig.savefig(pdf_path, format="pdf", facecolor=fig.get_facecolor())
    fig.savefig("/tmp/lake_pl_a2_preview.png", dpi=75, facecolor=fig.get_facecolor())
    plt.close(fig)
    print("Saved:", pdf_path, pdf_path.stat().st_size, "bytes")


def main():
    cave_mod = load_module("cave_mod", HERE / "gen_cave_lowpoly_map.py")
    lake_mod = load_module("lake_mod", HERE.parent / "e01-02-spatial-model.py")
    render_cave_a2(cave_mod)
    render_lake_a2(lake_mod)


if __name__ == "__main__":
    main()
