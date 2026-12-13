#!/usr/bin/env python3
"""Generate Python Low-Poly Cave MAP v2 (Plan C: Small Loop + South Lore Alcove + 6-Zone Fog-of-War).
Grounded in dm/episode-01/cave-dungeon-v01.md (E01-01) + Plan C expansion approved for Episode 1.

Outputs (saved in script directory as PNG, then compressed to WebP for repo):
  - cave_lowpoly_map_dm.png      (DM reference: 3/4 Low-Poly + 2D Blueprint + 6-Zone Fog-of-War boundaries)
  - cave_lowpoly_map_clean.png   (Clean painting base: 3/4 Low-Poly + Ortho Top-Down, zero text)
"""
import math
import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, FancyBboxPatch
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
from scipy.spatial import Delaunay

plt.rcParams["font.family"] = "Noto Sans CJK JP"
plt.rcParams["axes.unicode_minus"] = False

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
BG_HEX = "#11161e"


def dist_to_polyline(x: float, y: float, poly) -> float:
    best = 999.0
    for i in range(len(poly) - 1):
        x1, y1 = poly[i]
        x2, y2 = poly[i + 1]
        dx, dy = x2 - x1, y2 - y1
        l2 = dx * dx + dy * dy
        t = 0.0 if l2 < 1e-9 else max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / l2))
        best = min(best, math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)))
    return best


def eval_cave_cell(x: float, y: float):
    """Return (kind, base_z, fog_zone) at world (x, y) in meters.
    Plan C geometry:
      Zone 1: A Entrance Tunnel (25m, x=-34..-14)
      Zone 2: South Lore Alcove (8-10m dead-end shelter: victim's bag scraps & jerky clue)
      Zone 3: B Approach Curve (15m, x=-14..0, wolf tracks/breathing + north side-crack entrance)
      Zone 4: Narrow Eroded Side-Loop (18m, single-file climb) -> NW Rock Ledge (+2.5m)
      Zone 5: C Main Hall (80x70ft = 24.4x21.3m, 4 pillars, rubble, wolf, NE escape crevice)
      Zone 6: D Lake Exit Tunnel (30m south-east descent -> Lake E(-72,-111))
    """
    poly_A = [(-33, -8), (-23, -7), (-14, -6)]
    poly_B = [(-14, -6), (-7, -5.5), (0, -4.5)]
    poly_D = [(17, -9), (19, -15), (21, -22)]
    poly_loop = [(-13, -5.5), (-11, 2.5), (-5, 8.5), (1.5, 9.0)]
    poly_alcove = [(-18, -7), (-19, -12.5), (-16.2, -16.5)]

    dA = dist_to_polyline(x, y, poly_A)
    dB = dist_to_polyline(x, y, poly_B)
    dD = dist_to_polyline(x, y, poly_D)
    dL = dist_to_polyline(x, y, poly_loop)
    dAlc = dist_to_polyline(x, y, poly_alcove)

    # C Main Hall (80x70ft = 24.4 x 21.3m)
    in_hall = ((x - 12.2) / 12.2) ** 2 + ((y - 0.5) / 10.65) ** 2 <= 1.0
    # NW Rock Ledge inside C hall (+2.5m above floor, approx 8ft high)
    in_ledge = (0.0 <= x <= 7.2) and (5.8 <= y <= 10.6) and in_hall

    # 4 Pillar clusters inside C hall (matching cave-dungeon-v01.md)
    pillars = [(6.5, 3.2, 1.5), (17.2, 2.5, 1.6), (9.0, -3.5, 1.5), (10.5, -6.5, 1.1)]
    for px, py, pr in pillars:
        if math.hypot(x - px, y - py) <= pr:
            return "pillar", 4.7, 5

    # Rubble patch near west-south floor
    if 3.2 <= x <= 5.8 and -3.5 <= y <= -1.2:
        return "rubble", 2.05, 5

    # NE wolf escape crevice
    if 21.8 <= x <= 25.5 and 6.2 <= y <= 8.8:
        return "crevice", 2.1, 5

    if in_ledge:
        return "ledge", 3.9, 4

    if in_hall:
        z_floor = 1.6 - 0.02 * x + 0.02 * y
        return "floor", z_floor, 5

    if dA <= 2.3:
        t = np.clip((x + 33.0) / 19.0, 0.0, 1.0)
        return "floor", 3.6 - 1.2 * t, 1

    if dB <= 2.2:
        t = np.clip((x + 14.0) / 14.0, 0.0, 1.0)
        return "floor", 2.4 - 0.7 * t, 3

    if dD <= 2.1:
        t = np.clip((-9.0 - y) / 13.0, 0.0, 1.0)
        return "lake_exit", 1.3 - 1.1 * t, 6

    if dL <= 1.45:
        t = np.clip((y + 5.5) / 14.5, 0.0, 1.0)
        return "side_loop", 2.5 + 1.4 * t, 4

    if dAlc <= 1.85 or math.hypot(x + 15.8, y + 16.8) <= 2.9:
        return "alcove", 2.8, 2

    return "wall", 6.2, 0


def build_mesh(seed: int = 7):
    rng = np.random.default_rng(seed)
    xs = np.linspace(-36, 28, 52)
    ys = np.linspace(-25, 16, 38)
    pts = np.array([[x + rng.uniform(-0.30, 0.30), y + rng.uniform(-0.30, 0.30)] for x in xs for y in ys])
    tri = Delaunay(pts)

    zs = np.zeros(len(pts))
    for i, (x, y) in enumerate(pts):
        k, z0, _ = eval_cave_cell(x, y)
        if k == "wall":
            front_cut = 0.54 if y < -11.0 else (0.74 if y < -4.0 else 1.0)
            zs[i] = (z0 + rng.uniform(-0.35, 0.55)) * front_cut
        elif k == "pillar":
            zs[i] = z0 + rng.uniform(-0.2, 0.35)
        elif k == "rubble":
            zs[i] = z0 + rng.uniform(0.05, 0.35)
        else:
            zs[i] = z0 + rng.uniform(-0.08, 0.08)
    return pts, zs, tri


def shade_mesh(pts, zs, simplices, clean: bool = False):
    ldir = np.array([-0.42, -0.36, 0.83])
    ldir /= np.linalg.norm(ldir)
    verts, cols = [], []
    for s in simplices:
        p0 = np.array([pts[s[0], 0], pts[s[0], 1], zs[s[0]]])
        p1 = np.array([pts[s[1], 0], pts[s[1], 1], zs[s[1]]])
        p2 = np.array([pts[s[2], 0], pts[s[2], 1], zs[s[2]]])
        n = np.cross(p1 - p0, p2 - p0)
        nm = np.linalg.norm(n)
        if nm < 1e-6:
            continue
        n /= nm
        if n[2] < 0:
            n = -n
        cx, cy, _ = (p0 + p1 + p2) / 3.0
        k, _, _ = eval_cave_cell(cx, cy)
        sh = 0.40 + 0.60 * max(0.0, float(np.dot(n, ldir)))

        if k == "wall":
            base = np.array([0.20, 0.24, 0.30])
        elif k == "pillar":
            base = np.array([0.52, 0.49, 0.44])
        elif k == "rubble":
            base = np.array([0.54, 0.46, 0.38])
        elif k == "ledge":
            base = np.array([0.52, 0.49, 0.42]) if clean else np.array([0.64, 0.55, 0.36])
        elif k == "side_loop":
            base = np.array([0.40, 0.43, 0.42]) if clean else np.array([0.48, 0.57, 0.40])
        elif k == "alcove":
            base = np.array([0.42, 0.39, 0.38]) if clean else np.array([0.64, 0.44, 0.46])
        elif k == "lake_exit":
            base = np.array([0.24, 0.44, 0.56])
        elif k == "crevice":
            base = np.array([0.42, 0.38, 0.34]) if clean else np.array([0.56, 0.42, 0.25])
        else:
            base = np.array([0.38, 0.40, 0.44])
        verts.append([p0, p1, p2])
        cols.append((*np.clip(base * sh, 0.05, 0.96), 1.0))
    return verts, cols


def render_dm(pts, zs, tri):
    verts, cols = shade_mesh(pts, zs, tri.simplices, clean=False)
    pill = dict(boxstyle="round,pad=0.25", facecolor="#0e141d", edgecolor="#485d75", alpha=0.90, lw=0.85)

    fig = plt.figure(figsize=(19.2, 11.2), dpi=140, facecolor=BG_HEX)
    gs = fig.add_gridspec(2, 2, width_ratios=[1.22, 1.0], height_ratios=[1.35, 0.72],
                          wspace=0.12, hspace=0.22, left=0.03, right=0.97, top=0.885, bottom=0.06)

    fig.suptitle("第一話 洞窟ダンジョンMAP v2（案C：小ループ＋南の伏線窪み＋6段階黒塗り開示 / DM用）",
                 color="#f0f4fa", fontsize=16.0, fontweight="bold", y=0.968)
    fig.text(0.5, 0.928, "目安 35〜45分｜A入口(25m)→南の伏線窪み(8–10m)→B接近(15m)＋北の浸食脇道(18m→+2.5m岩棚)→C広間(80×70ft)→D湖通路(30m)",
             color="#98aec4", fontsize=10.0, ha="center")

    # Left: 3/4 Low-Poly 3D
    ax3d = fig.add_subplot(gs[:, 0], projection="3d", facecolor=BG_HEX)
    ax3d.computed_zorder = False
    ax3d.add_collection3d(Poly3DCollection(verts, facecolors=cols, edgecolors="#161b23", linewidths=0.22, zorder=1))

    # Routes
    ax3d.plot([-32, -22, -14, -6, 1, 8, 17, 19, 21],
              [-8, -7, -6, -5.5, -4.5, -5.5, -9, -15, -21],
              [4.0, 3.2, 2.7, 2.3, 2.0, 1.9, 1.7, 1.1, 0.6],
              color="#7ec8e3", lw=2.3, ls="--", alpha=0.94, zorder=8)
    ax3d.plot([-13, -11, -5, 2.8], [-5.5, 2.5, 8.5, 8.5], [2.9, 3.4, 4.1, 4.3],
              color="#a8e063", lw=2.6, alpha=0.96, zorder=9)
    ax3d.plot([-18, -19, -16.2], [-7, -12.5, -16.5], [3.1, 3.2, 3.2],
              color="#ff9a9e", lw=2.5, alpha=0.96, zorder=9)

    # Callouts (zero overlap)
    ax3d.scatter([14.5], [3.5], [2.2], s=180, c="#e05252", edgecolors="#ffffff", lw=1.4, depthshade=False, zorder=14)
    ax3d.plot([14.5, 20.5], [3.5, 6.2], [2.2, 7.8], color="#ff9b96", lw=1.2, zorder=13)
    ax3d.text(21.5, 6.6, 8.4, "Zone 5：C広間 巨狼 (HP52)\n80×70ft / 胃痛でうずくまる", color="#ffb3ae", fontsize=8.4, ha="center", fontweight="bold", bbox=pill, zorder=22)

    ax3d.scatter([3.5], [8.4], [4.3], s=115, c="#f5d78e", edgecolors="#101824", lw=1.1, depthshade=False, zorder=14)
    ax3d.plot([3.5, -2.5], [8.4, 11.5], [4.3, 9.2], color="#f5d78e", lw=1.1, zorder=13)
    ax3d.text(-4.5, 12.2, 9.8, "Zone 4終端：北西岩棚 (+2.5m)\n安全観察・餌投げ・高所射撃", color="#ffe8a3", fontsize=8.3, ha="center", fontweight="bold", bbox=pill, zorder=22)

    ax3d.text(-20.0, 4.5, 7.0, "Zone 4：細い浸食脇道(18m)\n1列移動・小ループ", color="#c5f28c", fontsize=8.1, ha="center", fontweight="bold", bbox=pill, zorder=22)

    ax3d.scatter([-15.8], [-16.8], [3.3], s=110, c="#ff8a8a", edgecolors="#ffffff", lw=1.1, depthshade=False, zorder=14)
    ax3d.plot([-15.8, -16.8], [-16.8, -18.5], [3.3, 6.6], color="#ff9a9e", lw=1.1, zorder=13)
    ax3d.text(-18.5, -19.8, 7.2, "Zone 2：南の伏線窪み(8–10m)\n革袋片・干し肉・爪痕（罠なし）", color="#ffb3b8", fontsize=8.1, ha="center", fontweight="bold", bbox=pill, zorder=22)

    ax3d.text(-30.0, -8.0, 7.6, "Zone 1：A入口(25m)\n明かり・隊列確認", color="#9be7ff", fontsize=8.2, ha="center", fontweight="bold", bbox=pill, zorder=22)
    ax3d.text(21.5, -21.0, 5.2, "Zone 6：D湖通路(30m)\n冷気・水音 → 地底湖E", color="#8be0ff", fontsize=8.2, ha="center", fontweight="bold", bbox=pill, zorder=22)

    ax3d.set_xlim(-35, 27); ax3d.set_ylim(-24, 15); ax3d.set_zlim(0, 12.2)
    ax3d.set_box_aspect([62, 39, 14.5], zoom=1.20)
    ax3d.view_init(elev=35, azim=-110)
    ax3d.set_axis_off()
    ax3d.set_title("3/4 鳥瞰ローポリ立体（高低差・小ループ・伏線窪み）", color="#dce6f2", fontsize=11.8, pad=2)

    # Top-Right: 2D Blueprint with 6 Fog-of-War Zone overlays
    ax2d = fig.add_subplot(gs[0, 1], facecolor="#0d1219")
    gx = np.linspace(-35, 27, 220); gy = np.linspace(-24, 15, 150)
    GX, GY = np.meshgrid(gx, gy)
    img = np.zeros((*GX.shape, 3), dtype=np.float32)
    z_grid = np.zeros(GX.shape, dtype=int)
    palette = {
        "wall": (0.10, 0.13, 0.17), "floor": (0.31, 0.34, 0.39), "pillar": (0.56, 0.52, 0.46),
        "rubble": (0.54, 0.45, 0.36), "ledge": (0.64, 0.55, 0.34), "side_loop": (0.42, 0.54, 0.34),
        "alcove": (0.62, 0.38, 0.42), "lake_exit": (0.20, 0.42, 0.56), "crevice": (0.52, 0.38, 0.22),
    }
    for iy in range(GX.shape[0]):
        for ix in range(GX.shape[1]):
            k, _, fz = eval_cave_cell(float(GX[iy, ix]), float(GY[iy, ix]))
            img[iy, ix] = palette[k]
            z_grid[iy, ix] = fz
    ax2d.imshow(img, origin="lower", extent=[-35, 27, -24, 15], aspect="equal", zorder=0)

    # Zone boundary lines (black fog cutlines)
    for cut_x, y1, y2 in [(-14.0, -9.0, -3.0), (0.0, -7.5, -1.5)]:
        ax2d.plot([cut_x, cut_x], [y1, y2], color="#ffd166", ls=":", lw=1.6, zorder=6)
    ax2d.plot([-21.0, -15.5], [-9.2, -9.2], color="#ffd166", ls=":", lw=1.6, zorder=6)
    ax2d.plot([-15.0, -9.5], [-3.2, -3.2], color="#ffd166", ls=":", lw=1.6, zorder=6)
    ax2d.plot([14.5, 20.5], [-9.8, -9.8], color="#ffd166", ls=":", lw=1.6, zorder=6)

    # Zone badges
    badge = dict(boxstyle="round,pad=0.20", facecolor="#0d131c", edgecolor="#ffd166", alpha=0.92, lw=0.9)
    for tx, ty, txt in [
        (-25.0, -7.2, "Z1 入口"),
        (-16.0, -17.0, "Z2 伏線窪み"),
        (-7.0, -5.8, "Z3 B接近"),
        (-6.5, 8.6, "Z4 脇道→岩棚"),
        (12.5, -1.5, "Z5 C広間(80×70ft)"),
        (20.5, -17.5, "Z6 D湖通路"),
    ]:
        ax2d.text(tx, ty, txt, color="#ffe8a3", fontsize=7.6, ha="center", va="center", fontweight="bold", bbox=badge, zorder=10)

    ax2d.scatter([14.5], [3.5], s=75, c="#e05252", edgecolors="#ffffff", lw=1.0, zorder=9)
    ax2d.text(14.5, 5.8, "巨狼", color="#ffb3ae", fontsize=7.6, ha="center", fontweight="bold", zorder=10)
    ax2d.text(23.8, 7.6, "逃走裂け目", color="#ffd180", fontsize=6.8, ha="center", fontweight="bold", zorder=10)

    ax2d.set_xlim(-35, 27); ax2d.set_ylim(-24, 15)
    ax2d.grid(True, color="#1f2936", ls=":", lw=0.5)
    ax2d.set_xlabel("X (m)  黄点線＝黒塗り（フォグ）の開示区切りライン", color="#98aec4", fontsize=8.2)
    ax2d.set_ylabel("Y (m)", color="#98aec4", fontsize=8.2)
    ax2d.tick_params(colors="#98aec4", labelsize=7.6)
    ax2d.set_title("2D 平面図＆黒塗り開示6ブロック（Z1〜Z6）", color="#dce6f2", fontsize=11.0, pad=6)

    # Bottom-Right: 6-Zone Fog-of-War Operation Table
    ax_tbl = fig.add_subplot(gs[1, 1], facecolor="#0c121b")
    ax_tbl.axis("off")
    ax_tbl.set_title("黒塗り（段階開示）DM運用ガイド（オフライン紙・投影共通）", color="#dce6f2", fontsize=10.8, pad=4)
    rows_txt = [
        ("Z1", "A 入口 (25m)", "最初から開示。明かり・隊列・慎重進行かを確認。"),
        ("Z2", "南の伏線窪み (8–10m)", "A終端で覗いたら開示。破れた革袋・干し肉・爪痕（罠なし3–5分）。"),
        ("Z3", "B 接近カーブ (15m)", "抜け毛・骨・荒い息遣い。北の細い脇道入口と正面本道の2択を提示。"),
        ("Z4", "浸食脇道→北西岩棚", "脇道選択で開示。+2.5m高台から狼を安全観察・餌投げ・先手射撃可。"),
        ("Z5", "C 広間 (80×70ft)", "正面または岩棚から覗いた瞬間に全面開示（バトルマップへ切替可）。"),
        ("Z6", "D 湖通路 (30m)", "戦闘/回避後に開示。冷気・水音 → 地底湖MAPへ切替。"),
    ]
    y_pos = 0.88
    for zid, zname, zdesc in rows_txt:
        ax_tbl.text(0.01, y_pos, zid, color="#ffd166", fontsize=9.0, fontweight="bold", va="center", transform=ax_tbl.transAxes)
        ax_tbl.text(0.08, y_pos, zname, color="#dce6f2", fontsize=8.8, fontweight="bold", va="center", transform=ax_tbl.transAxes)
        ax_tbl.text(0.38, y_pos, zdesc, color="#a8bdd2", fontsize=8.4, va="center", transform=ax_tbl.transAxes)
        y_pos -= 0.155

    dm_path = os.path.join(OUT_DIR, "cave_lowpoly_map_dm.png")
    fig.savefig(dm_path, dpi=140, facecolor=fig.get_facecolor())
    plt.close(fig)
    return dm_path


def render_clean(pts, zs, tri):
    verts, cols = shade_mesh(pts, zs, tri.simplices, clean=True)
    fig = plt.figure(figsize=(16.5, 7.6), dpi=130, facecolor=BG_HEX)
    gs = fig.add_gridspec(1, 2, width_ratios=[1.18, 1.0], wspace=0.02, left=0.01, right=0.99, top=0.97, bottom=0.03)

    ax1 = fig.add_subplot(gs[0, 0], projection="3d", facecolor=BG_HEX)
    ax1.add_collection3d(Poly3DCollection(verts, facecolors=cols, edgecolors="#161b23", linewidths=0.20))
    ax1.set_xlim(-35, 27); ax1.set_ylim(-24, 15); ax1.set_zlim(0, 11.5)
    ax1.set_box_aspect([62, 39, 14.0], zoom=1.20); ax1.view_init(elev=35, azim=-110); ax1.set_axis_off()

    ax2 = fig.add_subplot(gs[0, 1], projection="3d", facecolor=BG_HEX)
    ax2.add_collection3d(Poly3DCollection(verts, facecolors=cols, edgecolors="#161b23", linewidths=0.18))
    ax2.set_xlim(-35, 27); ax2.set_ylim(-24, 15); ax2.set_zlim(0, 11.5)
    ax2.set_box_aspect([62, 39, 12.0], zoom=1.18); ax2.view_init(elev=89.9, azim=-90); ax2.set_proj_type("ortho"); ax2.set_axis_off()

    clean_path = os.path.join(OUT_DIR, "cave_lowpoly_map_clean.png")
    fig.savefig(clean_path, dpi=130, facecolor=fig.get_facecolor())
    plt.close(fig)
    return clean_path


def main():
    pts, zs, tri = build_mesh(seed=7)
    p1 = render_dm(pts, zs, tri)
    p2 = render_clean(pts, zs, tri)
    print("Generated:", p1, p2)


if __name__ == "__main__":
    main()
