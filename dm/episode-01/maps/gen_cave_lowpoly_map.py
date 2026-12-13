"""Generate Python Low-Poly Cave MAP (DM annotated + Clean base for painting).
Strictly grounded in dm/episode-01/cave-dungeon-v01.md (E01-01).
"""
import os
import math
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
from scipy.spatial import Delaunay

plt.rcParams["font.family"] = "Noto Sans CJK JP"
plt.rcParams["axes.unicode_minus"] = False

OUT_DIR = "/working_dir/c_0235ef2e0b2b4805/artifacts/file_generation/ttl=63d/output"
os.makedirs(OUT_DIR, exist_ok=True)

GRID_LINES = [
    "####........####",  # row 1
    "##............##",  # row 2
    "#..............#",  # row 3
    "#..PP..........#",  # row 4
    "#..PP..........#",  # row 5
    "#..............#",  # row 6
    "#..........PP..#",  # row 7
    "#..........PP..#",  # row 8
    "#..~...........#",  # row 9
    "#..~.PP........#",  # row 10
    "#....PP........#",  # row 11
    "......P.......##",  # row 12 (A12 entrance)
    "......P......###",  # row 13 (A13 entrance)
    "###########..###",  # row 14 (L14-M14 lake exit)
]

ROWS = len(GRID_LINES)
COLS = len(GRID_LINES[0])


def build_lowpoly_terrain(seed=42):
    rng = np.random.default_rng(seed)
    pts = []
    for gx in np.linspace(-3.5, 18.5, 25):
        for gy in np.linspace(-3.0, 16.5, 23):
            pts.append([gx + rng.uniform(-0.22, 0.22), gy + rng.uniform(-0.22, 0.22)])
    pts = np.array(pts)
    tri = Delaunay(pts)

    def cell_type(x, y):
        c = int(math.floor(x))
        r = int(math.floor(14.0 - y))
        if c < 0 and r in (11, 12) and x >= -3.6:
            return "."
        if c in (11, 12) and r >= 14 and y >= -3.1:
            return "."
        if r == 2 and c == 15:
            return "crevice"
        if 0 <= r < ROWS and 0 <= c < COLS:
            return GRID_LINES[r][c]
        return "#"

    zs = np.zeros(len(pts))
    for i, (x, y) in enumerate(pts):
        ct = cell_type(x, y)
        slope = -0.025 * x + 0.03 * (y - 7.0)
        if ct == "#":
            dist_min = 99.0
            for dx in (-1.2, -0.6, 0.0, 0.6, 1.2):
                for dy in (-1.2, -0.6, 0.0, 0.6, 1.2):
                    if cell_type(x + dx, y + dy) in (".", "~"):
                        dist_min = min(dist_min, math.hypot(dx, dy))
            # Slightly lower front-south wall so camera sees clearly into the cave floor
            front_scale = 0.62 if y < 1.2 else 1.0
            if dist_min < 1.5:
                zs[i] = (2.0 + 1.6 * (dist_min / 1.5) + rng.uniform(-0.2, 0.3)) * front_scale
            else:
                zs[i] = (3.8 + rng.uniform(-0.35, 0.6)) * front_scale
        elif ct == "P":
            zs[i] = 3.2 + rng.uniform(-0.2, 0.35)
        elif ct == "~":
            zs[i] = 0.45 + slope + rng.uniform(0.05, 0.35)
        elif ct == "crevice":
            zs[i] = 1.2 + rng.uniform(-0.1, 0.2)
        else:
            zs[i] = 0.0 + slope + rng.uniform(-0.07, 0.07)

    return pts, zs, tri, cell_type


def shade_lowpoly_faces(pts, zs, simplices, cell_type):
    light_dir = np.array([-0.45, -0.35, 0.82])
    light_dir /= np.linalg.norm(light_dir)

    verts, colors = [], []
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

        cx, cy, cz = (p0 + p1 + p2) / 3.0
        ct = cell_type(cx, cy)
        diff = max(0.0, float(np.dot(n, light_dir)))
        shade = 0.40 + 0.60 * diff

        if cz > 1.5:
            base = np.array([0.40, 0.39, 0.36]) if ct == "P" else np.array([0.24, 0.27, 0.33])
        elif ct == "~":
            base = np.array([0.50, 0.44, 0.36])
        else:
            lake_t = np.clip((cx - 6.0) / 10.0 * (1.0 - cy / 14.0), 0.0, 1.0)
            entr_t = np.clip(1.0 - math.hypot(cx - 0.5, cy - 2.0) / 6.0, 0.0, 1.0)
            base = np.array([0.36, 0.37, 0.40])
            base = base * (1.0 - 0.28 * lake_t) + np.array([0.26, 0.37, 0.46]) * (0.28 * lake_t)
            base = base * (1.0 - 0.35 * entr_t) + np.array([0.66, 0.53, 0.36]) * (0.35 * entr_t)

        verts.append([p0, p1, p2])
        colors.append((*np.clip(base * shade, 0.06, 0.95), 1.0))
    return verts, colors


def draw_pillar_blocks(ax3d, zorder=2):
    clusters = [
        (4.0, 10.0, 1.02, 1.02, 4.8),
        (12.0, 7.0, 1.02, 1.02, 5.0),
        (6.0, 4.0, 1.02, 1.02, 4.4),
        (6.5, 2.0, 0.54, 1.02, 4.0),
    ]
    light_dir = np.array([-0.45, -0.35, 0.82])
    light_dir /= np.linalg.norm(light_dir)

    for cx, cy, rx, ry, h in clusters:
        angs = np.linspace(0, 2 * np.pi, 7)[:-1] + 0.3
        bot = np.array([[cx + rx * np.cos(a), cy + ry * np.sin(a), 0.0] for a in angs])
        mid = np.array([[cx + rx * 0.85 * np.cos(a + 0.12), cy + ry * 0.85 * np.sin(a + 0.12), h * 0.55] for a in angs])
        top = np.array([[cx + rx * 0.64 * np.cos(a - 0.08), cy + ry * 0.64 * np.sin(a - 0.08), h] for a in angs])
        faces, fcols = [], []
        base = np.array([0.50, 0.48, 0.43])
        for i in range(6):
            j = (i + 1) % 6
            for tri_v in (
                [bot[i], bot[j], mid[j]],
                [bot[i], mid[j], mid[i]],
                [mid[i], mid[j], top[j]],
                [mid[i], top[j], top[i]],
            ):
                p0, p1, p2 = tri_v
                n = np.cross(p1 - p0, p2 - p0)
                n = n / (np.linalg.norm(n) + 1e-6)
                sh = 0.38 + 0.62 * max(0.0, float(np.dot(n, light_dir)))
                faces.append(tri_v)
                fcols.append((*np.clip(base * sh, 0.08, 0.94), 1.0))
        faces.append(list(top))
        fcols.append((*np.clip(base * 0.95, 0.08, 0.94), 1.0))
        poly = Poly3DCollection(faces, facecolors=fcols, edgecolors="#1c1f24", linewidths=0.45, zorder=zorder)
        ax3d.add_collection3d(poly)


def render_cave_dm(pts, zs, tri, cell_type):
    fig = plt.figure(figsize=(18.5, 10.8), dpi=140, facecolor="#14171c")
    gs = fig.add_gridspec(2, 2, width_ratios=[1.15, 1.0], height_ratios=[1.45, 0.65],
                          wspace=0.14, hspace=0.24, left=0.03, right=0.97, top=0.88, bottom=0.06)

    fig.suptitle("第一話 洞窟MAP（E01-01 ローポリ基準図 / DM・整合確認用）",
                 color="#edf0f5", fontsize=17, fontweight="bold", y=0.968)
    fig.text(0.5, 0.926, "広間 80×70ft（16×14マス・5ft/マス）｜西入口 A12–13 → 南東湖出口 L14–M14 → D通路30m → 地底湖入口 E(-72,-111)",
             color="#9aa8b8", fontsize=10.5, ha="center")

    # 1. Left: 3/4 Low-Poly 3D View (explicit zorder so overlays always render on top!)
    ax3d = fig.add_subplot(gs[:, 0], projection="3d", facecolor="#14171c")
    ax3d.computed_zorder = False
    verts, colors = shade_lowpoly_faces(pts, zs, tri.simplices, cell_type)
    mesh = Poly3DCollection(verts, facecolors=colors, edgecolors="#181c22", linewidths=0.26, zorder=1)
    ax3d.add_collection3d(mesh)
    draw_pillar_blocks(ax3d, zorder=2)

    pill = dict(boxstyle="round,pad=0.28", facecolor="#11161d", edgecolor="#3b4859", alpha=0.88, lw=0.8)

    # Cold airflow route D -> C -> B
    ax3d.plot([12.0, 10.5, 5.5, 1.0, -2.5], [-2.0, 1.4, 1.5, 2.0, 2.0], [0.8, 0.8, 0.8, 0.8, 0.8],
              color="#7ec8e3", linestyle="--", linewidth=2.4, alpha=0.95, zorder=8)

    # Wolf initial (I5-J6 -> x=9.0, y=9.0)
    ax3d.scatter([9.0], [9.0], [1.2], s=260, c="#e05252", edgecolors="#ffffff", linewidths=1.6, depthshade=False, zorder=12)
    ax3d.plot([9.0, 9.0], [9.0, 9.0], [1.2, 5.6], color="#ff9b96", lw=1.2, zorder=11)
    ax3d.text(9.0, 9.0, 6.0, "巨狼 初期位置 (I5–J6)\n暗視60ft圏 / HP52", color="#ffb3ae", fontsize=9.2,
              ha="center", fontweight="bold", bbox=pill, zorder=20)

    # NE escape crevice
    ax3d.scatter([14.8], [11.5], [1.4], s=140, c="#f0ad4e", marker="^", edgecolors="#ffffff", linewidths=1.2, depthshade=False, zorder=12)
    ax3d.plot([14.8, 14.8], [11.5, 11.5], [1.4, 5.4], color="#ffd180", lw=1.1, zorder=11)
    ax3d.text(14.5, 11.8, 5.8, "北東の細い裂け目\n(狼の逃走口)", color="#ffd180", fontsize=8.8,
              ha="center", fontweight="bold", bbox=pill, zorder=20)

    # PC entrance
    ax3d.scatter([1.5, 2.5, 1.5, 2.5], [2.5, 2.5, 1.5, 1.5], [0.8]*4, s=75, c="#5bc0de", edgecolors="#ffffff", linewidths=1.0, depthshade=False, zorder=12)
    ax3d.text(-1.8, 2.3, 4.6, "西入口 A12–13\n(B接近15mから)", color="#9be7ff", fontsize=9.0,
              ha="center", fontweight="bold", bbox=pill, zorder=20)

    # Lake exit
    ax3d.scatter([12.0], [-1.0], [0.8], s=150, c="#66bb6a", marker="v", edgecolors="#ffffff", linewidths=1.2, depthshade=False, zorder=12)
    ax3d.text(12.2, -2.2, 4.0, "南東 湖出口 L14–M14\n(D通路30m → 湖E)", color="#a5e8a8", fontsize=9.0,
              ha="center", fontweight="bold", bbox=pill, zorder=20)

    ax3d.text(5.5, -0.5, 1.8, "← 冷気（D→C→B / 南壁沿いは風下）", color="#9be7ff", fontsize=8.4,
              ha="center", bbox=pill, zorder=20)

    ax3d.set_xlim(-3.5, 17.5)
    ax3d.set_ylim(-3.2, 15.5)
    ax3d.set_zlim(-0.5, 8.2)
    ax3d.set_box_aspect([21, 18.7, 7.8])
    ax3d.view_init(elev=38, azim=-118)
    ax3d.set_axis_off()
    ax3d.set_title("3/4 鳥瞰ローポリ立体（岩壁・岩柱・瓦礫・気流）", color="#dce3ec", fontsize=12, pad=2)

    # 2. Top-Right: Top-Down 5ft Grid Blueprint
    ax2d = fig.add_subplot(gs[0, 1], facecolor="#1b2028")
    for r in range(ROWS):
        for c in range(COLS):
            ch = GRID_LINES[r][c]
            y = ROWS - 1 - r
            fc = {"#": "#262b34", "P": "#6b655c", "~": "#7d6b52"}.get(ch, "#3d424b")
            ax2d.add_patch(Rectangle((c, y), 1, 1, facecolor=fc, edgecolor="#222730", linewidth=0.7))
            if ch == "P":
                ax2d.text(c + 0.5, y + 0.5, "P", color="#f0eadf", fontsize=8, ha="center", va="center", fontweight="bold")
            elif ch == "~":
                ax2d.text(c + 0.5, y + 0.5, "~", color="#f5e3c6", fontsize=10, ha="center", va="center", fontweight="bold")

    ax2d.add_patch(Rectangle((8, 8), 2, 2, facecolor="#d9534f", alpha=0.58, edgecolor="#ff9b96", linewidth=1.8))
    ax2d.text(9.0, 9.0, "巨狼\n2×2", color="#ffffff", fontsize=8.5, ha="center", va="center", fontweight="bold")
    ax2d.add_patch(Rectangle((11, 10), 2, 2, facecolor="none", edgecolor="#f0ad4e", linestyle="--", linewidth=1.5))
    ax2d.text(12.0, 11.0, "寝床\nL3–M4", color="#ffd180", fontsize=7.5, ha="center", va="center")
    ax2d.annotate("裂け目", xy=(14.9, 11.5), xytext=(13.1, 12.6),
                  arrowprops=dict(arrowstyle="->", color="#ffd180", lw=1.4),
                  color="#ffd180", fontsize=8, fontweight="bold")

    for px, py in [(1.5, 2.5), (2.5, 2.5), (1.5, 1.5), (2.5, 1.5)]:
        ax2d.plot(px, py, "o", color="#5bc0de", markersize=6.5, markeredgecolor="#ffffff", markeredgewidth=0.9)
    ax2d.text(2.0, 0.5, "PC例 B12–C13", color="#9be7ff", fontsize=7.8, ha="center")

    ax2d.annotate("西入口\nA12–13", xy=(0.1, 2.0), xytext=(-2.3, 2.0),
                  arrowprops=dict(arrowstyle="->", color="#9be7ff", lw=2.0),
                  color="#9be7ff", fontsize=8.5, va="center", ha="center", fontweight="bold")
    ax2d.annotate("湖出口 L14–M14\n(D通路30m)", xy=(12.0, -1.3), xytext=(12.0, 0.2),
                  arrowprops=dict(arrowstyle="->", color="#a5e8a8", lw=2.0),
                  color="#a5e8a8", fontsize=8.5, ha="center", va="bottom", fontweight="bold")

    ax2d.plot([0.5, 4.5, 9.5, 12.0], [2.0, 1.5, 1.5, 0.0], color="#7ec8e3", linestyle=":", linewidth=2.0)

    ax2d.set_xlim(-3.2, 16.5)
    ax2d.set_ylim(-1.8, 14.5)
    ax2d.set_aspect("equal")
    ax2d.set_xticks([i + 0.5 for i in range(COLS)])
    ax2d.set_xticklabels([chr(ord("A") + i) for i in range(COLS)], color="#b8c4d4", fontsize=8.5)
    ax2d.set_yticks([ROWS - 1 - r + 0.5 for r in range(ROWS)])
    ax2d.set_yticklabels([str(r + 1) for r in range(ROWS)], color="#b8c4d4", fontsize=8.5)
    ax2d.tick_params(length=0)
    for sp in ax2d.spines.values():
        sp.set_visible(False)
    ax2d.set_title("トップダウン 5ft グリッド設計図（A–P × 1–14）", color="#dce3ec", fontsize=11.5, pad=6)

    # 3. Bottom-Right: Longitudinal Cross-Section
    axp = fig.add_subplot(gs[1, 1], facecolor="#1b2028")
    dist = np.array([0, 25, 40, 44, 60, 64.4, 94.4, 105])
    floor = np.array([6.0, 4.8, 4.0, 3.7, 3.2, 3.0, 2.5, 2.1])
    ceil = np.array([8.5, 7.6, 7.5, 11.5, 11.2, 6.2, 5.5, 16.0])

    axp.fill_between(dist, floor, ceil, color="#313946", alpha=0.85)
    axp.fill_between(dist, 0, floor, color="#1f232a")
    axp.plot(dist, floor, color="#c8b698", linewidth=2.0)
    axp.plot(dist, ceil, color="#7d8ea3", linewidth=1.8)

    segs = [
        (0, 25, "A 入口\n25m / 天井2–3m"),
        (25, 40, "B 接近\n15m / 3–4m"),
        (40, 64.4, "C 広間（戦闘）\n80ft(24m) / 天井6–9m"),
        (64.4, 94.4, "D 湖への通路\n30m / 天井2–4m"),
        (94.4, 105, "湖E\nZ=2.5m"),
    ]
    for x0, x1, lbl in segs:
        axp.axvline(x0, color="#495466", linestyle="--", linewidth=0.9)
        axp.text((x0 + x1) / 2, 14.3, lbl, color="#d2dbe6", fontsize=8.0, ha="center", va="top")

    axp.annotate("", xy=(28, 5.6), xytext=(92, 3.8),
                 arrowprops=dict(arrowstyle="->", color="#7ec8e3", lw=1.6, ls="--"))
    axp.text(60, 5.3, "湿った冷気（湖側 D→C→B）", color="#9be7ff", fontsize=8.0, ha="center")

    axp.set_xlim(0, 105)
    axp.set_ylim(0.5, 15.5)
    axp.set_xlabel("総歩行距離 (m)  ※緩い下り・必須遊泳/垂直降下なし", color="#9aa8b8", fontsize=8.8)
    axp.set_ylabel("標高目安 (m)", color="#9aa8b8", fontsize=8.8)
    axp.tick_params(colors="#9aa8b8", labelsize=8)
    for sp in ("top", "right"):
        axp.spines[sp].set_visible(False)
    for sp in ("bottom", "left"):
        axp.spines[sp].set_color("#495466")
    axp.set_title("縦断面プロフィール（S34奥棚口 → 洞窟A〜D → 地底湖入口E）", color="#dce3ec", fontsize=11, pad=6)

    out_path = os.path.join(OUT_DIR, "cave_lowpoly_map_dm.png")
    fig.savefig(out_path, dpi=140, facecolor=fig.get_facecolor())
    plt.close(fig)
    print("Wrote:", out_path)


def render_cave_clean(pts, zs, tri, cell_type):
    fig = plt.figure(figsize=(16, 7.5), dpi=130, facecolor="#12151a")
    gs = fig.add_gridspec(1, 2, width_ratios=[1.15, 1.0], wspace=0.04, left=0.02, right=0.98, top=0.96, bottom=0.04)

    verts, colors = shade_lowpoly_faces(pts, zs, tri.simplices, cell_type)

    ax3d = fig.add_subplot(gs[0, 0], projection="3d", facecolor="#12151a")
    ax3d.computed_zorder = False
    ax3d.add_collection3d(Poly3DCollection(verts, facecolors=colors, edgecolors="#15191f", linewidths=0.22, zorder=1))
    draw_pillar_blocks(ax3d, zorder=2)
    ax3d.set_xlim(-3.5, 17.5)
    ax3d.set_ylim(-3.0, 15.5)
    ax3d.set_zlim(-0.5, 7.5)
    ax3d.set_box_aspect([21, 18.5, 7.5])
    ax3d.view_init(elev=40, azim=-118)
    ax3d.set_axis_off()

    ax_top = fig.add_subplot(gs[0, 1], projection="3d", facecolor="#12151a")
    ax_top.computed_zorder = False
    ax_top.add_collection3d(Poly3DCollection(verts, facecolors=colors, edgecolors="#15191f", linewidths=0.22, zorder=1))
    draw_pillar_blocks(ax_top, zorder=2)
    ax_top.set_xlim(-2.5, 16.5)
    ax_top.set_ylim(-2.0, 14.5)
    ax_top.set_zlim(-0.5, 7.5)
    ax_top.set_box_aspect([19, 16.5, 6.0])
    ax_top.view_init(elev=89.9, azim=-90)
    ax_top.set_proj_type("ortho")
    ax_top.set_axis_off()

    out_path = os.path.join(OUT_DIR, "cave_lowpoly_map_clean.png")
    fig.savefig(out_path, dpi=130, facecolor=fig.get_facecolor())
    plt.close(fig)
    print("Wrote:", out_path)


if __name__ == "__main__":
    pts, zs, tri, cell_type = build_lowpoly_terrain()
    render_cave_dm(pts, zs, tri, cell_type)
    render_cave_clean(pts, zs, tri, cell_type)
