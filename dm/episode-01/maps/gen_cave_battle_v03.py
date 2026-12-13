#!/usr/bin/env python3
"""Generate Cave C-Hall Battle Map v0.3 (Plan C: NW Rock Ledge +2.5m / 8ft).
Outputs:
  1. ../cave-battle-player-v03.svg  (Player-facing clean SVG, zero DM spoilers)
  2. cave-battle-a2-print.pdf       (Accea Bakurocho Self-Poster exact A2 594x420mm, 1 sq = 25.4mm = 1 inch = 5ft)
  3. Preview PNG in sandbox output for visual inspection
Also runs static 2x2 Large-creature reachability verification.
"""
from collections import deque
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Polygon

plt.rcParams["font.family"] = "Noto Sans CJK JP"
plt.rcParams["axes.unicode_minus"] = False

GRID_V03 = [
    "###LL.......####",  # row 1 (D1-E1 NW ledge)
    "LLLLL.........##",  # row 2 (A2 narrow side-loop entry, B2-E2 NW ledge)
    "#LLLL..........#",  # row 3 (B3-E3 NW ledge overlooking hall)
    "#..PP..........#",  # row 4
    "#..PP..........#",  # row 5
    "#..............#",  # row 6
    "#..........PP..#",  # row 7
    "#..........PP..#",  # row 8
    "#..~...........#",  # row 9
    "#..~.PP........#",  # row 10
    "#....PP........#",  # row 11
    "......P.......##",  # row 12 (A12 west main entrance)
    "......P......###",  # row 13 (A13 west main entrance)
    "###########..###",  # row 14 (L14-M14 lake exit)
]

ROWS = len(GRID_V03)
COLS = len(GRID_V03[0])


def verify_large_reachability():
    """Verify 2x2 Large wolf placement & reachability on main floor (excluding #, P, L)."""
    def can_stand(r, c):
        if r < 0 or c < 0 or r + 1 >= ROWS or c + 1 >= COLS:
            return False
        for dr in (0, 1):
            for dc in (0, 1):
                if GRID_V03[r + dr][c + dc] in ("#", "P", "L"):
                    return False
        return True

    valid = {(r, c) for r in range(ROWS) for c in range(COLS) if can_stand(r, c)}
    start = (4, 8)  # I5-J6 (0-indexed: row 4..5, col 8..9)
    assert start in valid, "Wolf start I5-J6 invalid!"
    seen = {start}
    q = deque([start])
    while q:
        r, c = q.popleft()
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nr, nc = r + dr, c + dc
            if (nr, nc) in valid and (nr, nc) not in seen:
                seen.add((nr, nc))
                q.append((nr, nc))
    nest_ok = (2, 11) in seen  # L3-M4 (row 2..3, col 11..12)
    print(f"[PASS] 2x2 Large Wolf valid placements: {len(valid)}, reachable from I5-J6: {len(seen)}, NE nest L3-M4 reachable: {nest_ok}")
    return len(valid), len(seen), nest_ok


def write_svg(svg_path: Path):
    cell = 40
    ox, oy = 40, 50
    w, h = 720, 660
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">',
        f'<rect width="{w}" height="{h}" fill="#faf7ef"/>',
        '<text x="360" y="28" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="bold" fill="#2c2924">Cavern Hall · 5 ft / square (v0.3 / Plan C)</text>',
    ]
    colors = {
        "#": "#49453e",
        ".": "#d4cbb8",
        "P": "#827764",
        "~": "#a99b82",
        "L": "#e5d7b4",  # Elevated NW rock ledge (+2.5m / ~8ft)
    }
    for r in range(ROWS):
        for c in range(COLS):
            ch = GRID_V03[r][c]
            x, y = ox + c * cell, oy + r * cell
            parts.append(f'<rect x="{x}" y="{y}" width="{cell}" height="{cell}" fill="{colors[ch]}" stroke="#918675" stroke-width="1"/>')
            if ch == "~":
                parts.append(f'<path d="M{x+8} {y+15} l10 -5 12 9 -6 12 -16 -3 Z" fill="#776b59"/>')
            elif ch == "L":
                # Subtle elevation rim indicator on drop-off edges (right or bottom touching floor)
                if c + 1 < COLS and GRID_V03[r][c + 1] == ".":
                    parts.append(f'<line x1="{x+cell-1}" y1="{y}" x2="{x+cell-1}" y2="{y+cell}" stroke="#6b5638" stroke-width="3.5" stroke-dasharray="5,3"/>')
                if r + 1 < ROWS and GRID_V03[r + 1][c] in (".", "P"):
                    parts.append(f'<line x1="{x}" y1="{y+cell-1}" x2="{x+cell}" y2="{y+cell-1}" stroke="#6b5638" stroke-width="3.5" stroke-dasharray="5,3"/>')

    # Ledge subtle label
    parts.append('<text x="150" y="114" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#5e4b2e">Ledge +8 ft</text>')

    for c in range(COLS):
        lbl = chr(ord("A") + c)
        parts.append(f'<text x="{ox + c*cell + cell/2:.0f}" y="44" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#3a352e">{lbl}</text>')
    for r in range(ROWS):
        parts.append(f'<text x="24" y="{oy + r*cell + 25:.0f}" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#3a352e">{r+1}</text>')

    parts.append('<text x="40" y="635" font-family="sans-serif" font-size="12.5" fill="#3a352e">Side Crack: A2 (+8 ft Ledge)  |  Main Entrance: A12–A13</text>')
    parts.append('<text x="515" y="635" font-family="sans-serif" font-size="12.5" fill="#3a352e">Lake Passage: L14–M14</text>')
    parts.append("</svg>")
    svg_path.write_text("\n".join(parts), encoding="utf-8")
    print("Saved SVG:", svg_path)


def write_a2_pdf(pdf_path: Path, preview_png: Path):
    """Render exact A2 landscape (594 x 420 mm) PDF where 1 square = EXACTLY 1.000 inch (25.4 mm)."""
    A2_W_IN = 594.0 / 25.4  # 23.3858 in
    A2_H_IN = 420.0 / 25.4  # 16.5354 in

    fig = plt.figure(figsize=(A2_W_IN, A2_H_IN), dpi=150, facecolor="#14181f")
    # Place axes covering full page in exact inch coordinates [0..A2_W_IN, 0..A2_H_IN]
    ax = fig.add_axes([0, 0, 1, 1], facecolor="#14181f")
    ax.set_xlim(0, A2_W_IN)
    ax.set_ylim(0, A2_H_IN)
    ax.set_aspect("equal")
    ax.axis("off")

    # Center 16 x 14 inch grid on A2 sheet
    ox = (A2_W_IN - COLS) / 2.0  # ~3.69 in left/right margin
    oy = (A2_H_IN - ROWS) / 2.0  # ~1.27 in top/bottom margin

    # Outer subtle border frame
    ax.add_patch(Rectangle((0.45, 0.45), A2_W_IN - 0.9, A2_H_IN - 0.9, fill=False, edgecolor="#2c3747", lw=1.2))

    palette = {
        "#": "#232832",
        ".": "#484e57",
        "P": "#7a7265",
        "~": "#6d604c",
        "L": "#8a7b58",  # Elevated NW rock ledge (+2.5m / 8ft)
    }

    for r in range(ROWS):
        for c in range(COLS):
            ch = GRID_V03[r][c]
            x = ox + c
            y = oy + (ROWS - 1 - r)
            ax.add_patch(Rectangle((x, y), 1.0, 1.0, facecolor=palette[ch], edgecolor="#2e3540" if ch == "#" else "#6d7682", lw=0.75))
            if ch == "~":
                ax.add_patch(Polygon([(x+0.18, y+0.35), (x+0.46, y+0.20), (x+0.80, y+0.42), (x+0.62, y+0.78), (x+0.24, y+0.70)],
                                     facecolor="#4e4334", edgecolor="#9b8a70", lw=0.6))
            elif ch == "P":
                ax.add_patch(Rectangle((x+0.12, y+0.12), 0.76, 0.76, facecolor="#635c51", edgecolor="#9d9382", lw=0.8))
            elif ch == "L":
                if c + 1 < COLS and GRID_V03[r][c + 1] == ".":
                    ax.plot([x+0.98, x+0.98], [y, y+1.0], color="#f0d9a0", lw=2.4, ls="--")
                if r + 1 < ROWS and GRID_V03[r + 1][c] in (".", "P"):
                    ax.plot([x, x+1.0], [y+0.02, y+0.02], color="#f0d9a0", lw=2.4, ls="--")

    # Subtle player-safe labels (no wolf/nest spoilers!)
    ax.text(ox + 2.7, oy + 12.15, "岩棚 (+2.5m / 8ft)", color="#fff3cf", fontsize=11, ha="center", va="center", fontweight="bold")
    ax.text(ox - 0.35, oy + 12.5, "細い脇道\n(A2) →", color="#b8e994", fontsize=10.5, ha="right", va="center", fontweight="bold")
    ax.text(ox - 0.35, oy + 2.0, "本道 入口\n(A12–13) →", color="#9be7ff", fontsize=11, ha="right", va="center", fontweight="bold")
    ax.text(ox + 12.0, oy - 0.45, "↓ 湖への通路 (L14–M14)", color="#8be0ff", fontsize=11, ha="center", va="top", fontweight="bold")

    # Grid coordinates (A-P, 1-14)
    for c in range(COLS):
        ax.text(ox + c + 0.5, oy + ROWS + 0.22, chr(ord("A") + c), color="#98aec4", fontsize=10, ha="center", va="bottom", fontweight="bold")
    for r in range(ROWS):
        ax.text(ox - 0.22, oy + (ROWS - 1 - r) + 0.5, str(r + 1), color="#98aec4", fontsize=10, ha="right", va="center", fontweight="bold")

    # Title & scale verification bar (exact 1 inch = 25.4 mm = 5 ft)
    ax.text(A2_W_IN / 2.0, A2_H_IN - 0.72, "第一話 洞窟広間 バトルマップ v0.3（実寸 A2：1マス ＝ 25.4mm ＝ 1インチ ＝ 5ft）",
            color="#e6edf5", fontsize=14, ha="center", va="center", fontweight="bold")
    # 2-inch (50.8mm) ruler bar in bottom-left margin to verify print scaling
    rx, ry = 0.85, 0.85
    ax.plot([rx, rx + 2.0], [ry, ry], color="#ffd166", lw=2.2)
    for dx in (0.0, 1.0, 2.0):
        ax.plot([rx + dx, rx + dx], [ry - 0.12, ry + 0.12], color="#ffd166", lw=1.6)
    ax.text(rx + 1.0, ry + 0.22, "スケール確認：2マス = 50.8mm (10ft)", color="#ffd166", fontsize=9.5, ha="center")

    fig.savefig(pdf_path, format="pdf", facecolor=fig.get_facecolor())
    fig.savefig(preview_png, dpi=90, facecolor=fig.get_facecolor())
    plt.close(fig)
    print("Saved A2 Print PDF:", pdf_path)


def main():
    verify_large_reachability()
    here = Path(__file__).resolve().parent
    write_svg(here.parent / "cave-battle-player-v03.svg")
    preview = Path("/working_dir/c_0235ef2e0b2b4805/artifacts/file_generation/ttl=63d/output/cave_battle_a2_preview.png")
    write_a2_pdf(here / "cave-battle-a2-print.pdf", preview)


if __name__ == "__main__":
    main()
