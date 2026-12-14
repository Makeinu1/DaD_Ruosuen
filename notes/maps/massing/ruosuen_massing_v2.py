"""Ruosuen v2 Sakurai-style Compact 3D Diorama City.
Pure NumPy + OpenCV flat-shaded 3D renderer (1600x1200, 2x supersampled, zero text).
"""
import math
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

OUT = Path(__file__).resolve().parent
RNG = np.random.default_rng(20261214)

# Warm-vs-Cool Sakurai diorama palette (RGB)
COL = {
    "ground":     (168, 165, 148),
    "hill":       (148, 155, 132),
    "rock":       (122, 118, 110),
    "cliff":      (86, 88, 86),
    "abyss":      (32, 37, 42),
    "water":      (94, 134, 150),
    "road":       (206, 198, 180),
    "plaza_w":    (226, 214, 192),  # warm limestone
    "plaza_e":    (184, 186, 182),  # cool heavy flagstone
    "plaza_c":    (214, 208, 194),  # church forecourt
    "wall_w":     (208, 194, 170),
    "roof_w":     (166, 112, 88),   # warm terracotta
    "roof_w2":    (142, 118, 102),
    "wall_e":     (184, 184, 178),
    "roof_e":     (108, 118, 124),  # cool slate
    "roof_e2":    (128, 130, 124),
    "stone":      (222, 214, 196),
    "stone_dark": (152, 148, 140),
    "wood":       (122, 96, 72),
    "iron":       (72, 78, 82),
    "market":     (194, 108, 74),   # warm terracotta awnings
    "market2":    (204, 164, 86),   # ochre awnings
    "tower":      (196, 192, 176),  # Matenro stone
    "tower_trim": (92, 104, 110),   # Matenro iron/balconies
    "garan":      (140, 136, 144),  # Garan slate-stone
    "garan_dark": (76, 78, 88),
    "church":     (228, 222, 208),  # Seiro pale stone
    "church_rf":  (116, 126, 136),
    "shaft":      (24, 28, 32),     # dark vertical shaft mouth
    "green":      (124, 142, 108),
    "green2":     (104, 124, 92),
}

G = {}  # layer -> list of (verts (N,3), faces (M,3))

def add_mesh(k, v, f):
    G.setdefault(k, []).append((np.asarray(v, np.float64), np.asarray(f, np.int64)))

def rot_z(pts, ang, cx=0.0, cy=0.0):
    c, s = math.cos(ang), math.sin(ang)
    x = pts[:, 0] - cx
    y = pts[:, 1] - cy
    out = pts.copy()
    out[:, 0] = cx + x * c - y * s
    out[:, 1] = cy + x * s + y * c
    return out

def box(k, x, y, z, w, d, h, ang=0.0):
    hw, hd = w / 2.0, d / 2.0
    v = np.array([
        [x-hw, y-hd, z],   [x+hw, y-hd, z],   [x+hw, y+hd, z],   [x-hw, y+hd, z],
        [x-hw, y-hd, z+h], [x+hw, y-hd, z+h], [x+hw, y+hd, z+h], [x-hw, y+hd, z+h],
    ], float)
    if ang != 0.0:
        v = rot_z(v, ang, x, y)
    f = np.array([
        [0,3,2],[0,2,1], [4,5,6],[4,6,7],
        [0,1,5],[0,5,4], [2,3,7],[2,7,6],
        [1,2,6],[1,6,5], [3,0,4],[3,4,7],
    ], int)
    add_mesh(k, v, f)

def gable_roof(k, x, y, z, w, d, h, ang=0.0):
    hw, hd = w / 2.0, d / 2.0
    v = np.array([
        [x-hw, y-hd, z], [x+hw, y-hd, z], [x+hw, y+hd, z], [x-hw, y+hd, z],
        [x, y-hd, z+h],  [x, y+hd, z+h],
    ], float)
    if ang != 0.0:
        v = rot_z(v, ang, x, y)
    f = np.array([
        [0,1,4], [3,5,2],
        [0,4,5], [0,5,3],
        [1,2,5], [1,5,4],
        [0,3,2], [0,2,1],
    ], int)
    add_mesh(k, v, f)

def cylinder(k, x, y, z, r_bot, r_top, h, segs=12, axis='z'):
    ang = np.linspace(0, 2*np.pi, segs, endpoint=False)
    ca, sa = np.cos(ang), np.sin(ang)
    if axis == 'z':
        bot = np.column_stack([x + r_bot*ca, y + r_bot*sa, np.full(segs, z)])
        top = np.column_stack([x + r_top*ca, y + r_top*sa, np.full(segs, z+h)])
        cb, ct = np.array([[x, y, z]]), np.array([[x, y, z+h]])
    else:  # horizontal wheel along X
        bot = np.column_stack([np.full(segs, x - h/2), y + r_bot*ca, z + r_bot*sa])
        top = np.column_stack([np.full(segs, x + h/2), y + r_top*ca, z + r_top*sa])
        cb, ct = np.array([[x - h/2, y, z]]), np.array([[x + h/2, y, z]])
    v = np.vstack([bot, top, cb, ct])
    ib, it = 2*segs, 2*segs + 1
    f = []
    for i in range(segs):
        j = (i + 1) % segs
        f.append([i, j, segs+j])
        f.append([i, segs+j, segs+i])
        f.append([ib, j, i])
        f.append([it, segs+i, segs+j])
    add_mesh(k, v, f)

def tree(x, y, z, r=6.5):
    k = "green" if RNG.random() < 0.6 else "green2"
    cylinder("wood", x, y, z, r*0.18, r*0.12, r*0.7, segs=6)
    cylinder(k, x, y, z + r*0.5, r, r*0.35, r*1.1, segs=7)

# --- 1. GEOLOGICAL RIFT & RIVER FUNCTIONS ---
def rift_cx(y):
    return 46.0 * math.sin(y / 270.0 + 0.35) + 15.0 * math.sin(y / 110.0)

def rift_half_w(y):
    # Full 75m half-width (150m total) across the city, tapering smoothly to rocky closure at y=-570
    if y >= -350.0:
        wiggle = 6.0 * math.sin(y / 85.0)
        return 75.0 + wiggle
    if y <= -575.0:
        return 0.0
    t = (y - (-575.0)) / (225.0)  # 0 at -575, 1 at -350
    smooth = t * t * (3.0 - 2.0 * t)
    return 75.0 * smooth

def rift_edge(y, side):
    return rift_cx(y) + side * rift_half_w(y)

def river_cx(y):
    # Sinuous 60m-wide river curving past the western edge of Old Town
    return -595.0 + 36.0 * math.sin(y / 250.0 - 0.55) + 14.0 * math.cos(y / 125.0)

def zground(x, y):
    # Flat central Dual-Hub plateau, descending smoothly to western river terrace, gentle hills at outer margins
    rc = river_cx(y)
    # River valley depression (-18m at river bank)
    d_riv = x - rc
    riv_drop = -18.0 * math.exp(-((d_riv) / 145.0) ** 2)
    # Slight terraced rise north and rolling outer hills
    r_core = math.hypot(x / 620.0, y / 480.0)
    hill_w = max(0.0, min(1.0, (r_core - 0.85) / 0.75))
    hills = hill_w * (16.0 + 10.0 * math.sin(x / 210.0 + 0.4) * math.cos(y / 190.0) + max(0.0, y / 600.0) * 14.0)
    # Gentle south slope toward coastal road
    south_slope = -7.0 * max(0.0, (-y - 260.0) / 500.0)
    # Keep central hubs very flat
    hub_flat = max(0.0, min(1.0, (math.hypot(x / 310.0, y / 230.0) - 0.7) / 0.5))
    return float(riv_drop + (hills + south_slope) * hub_flat)

# --- 2. TERRAIN & CHASM MESH ---
def build_terrain():
    ys = np.linspace(-950.0, 950.0, 115)
    ts = np.linspace(0.0, 1.0, 48)
    for side in (-1, 1):
        v = []
        for y in ys:
            e = rift_edge(y, side)
            outer = 1250.0 * side
            for t in ts:
                # denser sampling near the rift edge
                u = t ** 1.35
                x = e * (1.0 - u) + outer * u
                z = zground(x, y)
                # Carve river bed cleanly on west side
                if side == -1:
                    dr = abs(x - river_cx(y))
                    if dr < 52.0:
                        z = min(z, -28.0) if dr < 36.0 else z - 10.0 * (1.0 - (dr - 36.0) / 16.0)
                v.append((x, y, z))
        n = len(ts)
        f_g, f_h = [], []
        for j in range(len(ys) - 1):
            for i in range(n - 1):
                q = j * n + i
                cx_t = 0.25 * (v[q][0] + v[q+1][0] + v[q+n][0] + v[q+n+1][0])
                cy_t = 0.25 * (v[q][1] + v[q+1][1] + v[q+n][1] + v[q+n+1][1])
                rad = math.hypot(cx_t / 660.0, cy_t / 520.0)
                target_f = f_h if rad > 1.02 else f_g
                if side == 1:
                    target_f.extend([(q, q+1, q+n+1), (q, q+n+1, q+n)])
                else:
                    target_f.extend([(q, q+n+1, q+1), (q, q+n, q+n+1)])
        if f_g: add_mesh("ground", v, f_g)
        if f_h: add_mesh("hill", v, f_h)

        # Fractured overhanging cliff wall along open rift (y >= -575)
        ys_r = [y for y in ys if y >= -575.0]
        vc = []
        for y in ys_r:
            hw = rift_half_w(y)
            x = rift_cx(y) + side * hw
            z = zground(x, y)
            depth_scale = min(1.0, hw / 55.0)
            vc.extend([
                (x, y, z),
                (x + side * 4.0 * depth_scale, y, z - 38.0 * depth_scale),
                (x + side * 26.0 * depth_scale, y, z - 98.0 * depth_scale),
                (x + side * 80.0 * depth_scale, y, z - 195.0 * depth_scale),
            ])
        fc = []
        for j in range(len(ys_r) - 1):
            for i in range(3):
                q = j * 4 + i
                if side == 1:
                    fc.extend([(q, q+1, q+5), (q, q+5, q+4)])
                else:
                    fc.extend([(q, q+5, q+1), (q, q+4, q+5)])
        add_mesh("cliff", vc, fc)

    # Abyss dark floor inside chasm (clipped to y=950 so it never overhangs the north horizon)
    ys_a = np.linspace(-565.0, 950.0, 75)
    va = []
    for y in ys_a:
        cx = rift_cx(y)
        hw = max(12.0, rift_half_w(y) + 35.0)
        va.append((cx - hw, y, -260.0))
        va.append((cx + hw, y, -260.0))
    fa = []
    for j in range(len(ys_a) - 1):
        q = j * 2
        fa.extend([(q, q+1, q+3), (q, q+3, q+2)])
    add_mesh("abyss", va, fa)

    # Sinuous 60m-wide Western River ribbon (cleanly above carved -28m bed)
    ys_w = np.linspace(-950.0, 950.0, 110)
    vw = []
    for y in ys_w:
        rx = river_cx(y)
        vw.append((rx - 32.0, y, -21.5))
        vw.append((rx + 32.0, y, -21.5))
    fw = []
    for j in range(len(ys_w) - 1):
        q = j * 2
        fw.extend([(q, q+1, q+3), (q, q+3, q+2)])
    add_mesh("water", vw, fw)

    # Craggy rocky outcrops around southern rift closure & rim
    for y in np.linspace(-590, -470, 9):
        for s in (-1, 1):
            rx = rift_edge(y, s) + s * RNG.uniform(4, 22)
            rz = zground(rx, y)
            box("rock", rx, y, rz - 2, RNG.uniform(12, 26), RNG.uniform(12, 24), RNG.uniform(5, 13), RNG.uniform(0, 3.14))

build_terrain()

# --- 3. KEY HUB COORDINATES ---
CX0 = rift_cx(0.0)
W_HUB = (CX0 - 220.0, 0.0)     # West Circular Plaza (~ -204, 0)
E_HUB = (CX0 + 235.0, 0.0)     # East Rectangular Plaza (~ +251, 0)
MAIN_BR_Y = -45.0
N_BR_Y = 320.0
GARAN_Y = 150.0
GARAN_POS = (rift_edge(GARAN_Y, -1) + 4.0, GARAN_Y)  # Jutting slightly OUT over west rim!
MATENRO_POS = (E_HUB[0] + 108.0, 108.0)              # NE behind East Plaza (~ +359, +108)
SEIRO_POS = (340.0, -360.0)                          # SE South Coastal Road entrance

# --- 4. ROADS & 2 BRIDGES ---
ROAD_SEGMENTS = []  # store (p1, p2, half_w) for building exclusion

def add_road(pts, width, k="road"):
    for p1, p2 in zip(pts, pts[1:]):
        ROAD_SEGMENTS.append((np.array(p1, float), np.array(p2, float), width / 2.0))
        d = np.array(p2, float) - np.array(p1, float)
        L = np.linalg.norm(d)
        if L < 1e-3: continue
        n = np.array([-d[1], d[0]]) / L * (width / 2.0)
        steps = max(2, int(L / 16.0))
        v = []
        for t in np.linspace(0.0, 1.0, steps + 1):
            p = np.array(p1, float) + d * t
            for s in (-1, 1):
                x, y = p + n * s
                v.append((x, y, zground(x, y) + 0.35))
        f = []
        for j in range(steps):
            f.extend([(2*j, 2*j+1, 2*j+3), (2*j, 2*j+3, 2*j+2)])
        add_mesh(k, v, f)

# 1) River Port -> West Plaza (curves cleanly into W side of circular plaza)
add_road([
    (river_cx(40) + 52, 40),
    (-455, 25),
    (-350, 10),
    (W_HUB[0] - 54, 0),
], 14.0)

# 2) West Plaza (east side) -> Main Monumental Bridge -> East Plaza (west side)
w_br_edge = rift_edge(MAIN_BR_Y, -1)
e_br_edge = rift_edge(MAIN_BR_Y, 1)
add_road([
    (W_HUB[0] + 52, -18),
    (W_HUB[0] + 95, MAIN_BR_Y),
    (w_br_edge + 2, MAIN_BR_Y),
], 16.0)
add_road([
    (e_br_edge - 2, MAIN_BR_Y),
    (E_HUB[0] - 95, MAIN_BR_Y),
    (E_HUB[0] - 58, -22),
], 16.0)

# 3) East Plaza (south side) -> curving South Coastal Road -> Seiro Church -> south exit
add_road([
    (E_HUB[0], -68),
    (E_HUB[0] + 15, -165),
    (295, -265),
    (SEIRO_POS[0] - 32, SEIRO_POS[1] + 22),
    (SEIRO_POS[0] + 10, SEIRO_POS[1] - 42),
    (430, -560),
    (520, -780),
], 15.0)

# 4) Secondary Northern Bridge Loop (slim 9m lanes)
nw_edge = rift_edge(N_BR_Y, -1)
ne_edge = rift_edge(N_BR_Y, 1)
add_road([
    (W_HUB[0] - 20, 62),
    (W_HUB[0] - 60, 185),
    (W_HUB[0] - 45, 310),
    (nw_edge + 2, N_BR_Y),
], 9.0)
add_road([
    (ne_edge - 2, N_BR_Y),
    (E_HUB[0] + 20, 315),
    (E_HUB[0] + 40, 185),
    (E_HUB[0] + 15, 72),
], 9.0)

# Riverfront quay road
add_road([
    (river_cx(-220) + 46, -220),
    (river_cx(-80) + 46, -80),
    (river_cx(60) + 46, 60),
    (river_cx(220) + 46, 220),
], 11.0)

def build_bridge(y, width, monumental=True):
    xl = rift_edge(y, -1) - 6.0
    xr = rift_edge(y, 1) + 6.0
    zl = zground(xl, y)
    zr = zground(xr, y)
    z = 0.5 * (zl + zr)
    cx = 0.5 * (xl + xr)
    span = xr - xl
    a = span / 2.0
    arch_drop = 42.0 if monumental else 26.0
    arch_thick = 6.0 if monumental else 3.5

    # Stone arch ring
    t = np.linspace(0, np.pi, 33)
    v = []
    for u in t:
        x = cx + a * math.cos(u)
        zz = z - arch_drop + (arch_drop - 5.0) * math.sin(u)
        for sy in (-1, 1):
            v.extend([(x, y + sy*width/2, zz), (x, y + sy*width/2, zz + arch_thick)])
    f = []
    for j in range(len(t) - 1):
        q = j * 4
        for a1, b1 in [(0,1),(2,3),(0,2),(1,3)]:
            f.extend([(q+a1, q+b1, q+4+b1), (q+a1, q+4+b1, q+4+a1)])
    add_mesh("stone_dark", v, f)

    # Spandrel pillars
    for x in np.linspace(xl + 10, xr - 10, 11 if monumental else 7):
        s_val = math.sqrt(max(0.0, 1.0 - ((x - cx) / a) ** 2))
        zz = z - arch_drop + (arch_drop - 5.0) * s_val
        box("stone", x, y, zz + arch_thick*0.7, 5.5 if monumental else 3.5, width*0.92, max(1.0, z - zz - arch_thick*0.7))

    # Bridge deck & parapets
    box("road", cx, y, z - 2.0, span + 10.0, width, 2.6)
    for sy in (-1, 1):
        box("stone", cx, y + sy*(width/2 - 0.8), z + 0.6, span + 10.0, 1.6, 2.2 if monumental else 1.5)

    # Monumental bridge gateway pylons / abutments
    if monumental:
        for sx in (xl + 3, xr - 3):
            for sy in (-1, 1):
                box("stone", sx, y + sy*(width/2 + 1.5), z - 10.0, 8.0, 5.5, 22.0)
                gable_roof("roof_e", sx, y + sy*(width/2 + 1.5), z + 12.0, 9.0, 6.5, 4.0)

build_bridge(MAIN_BR_Y, 20.0, monumental=True)
build_bridge(N_BR_Y, 7.0, monumental=False)

# --- 5. ICONIC LANDMARKS ---
# A) WEST CENTRAL PLAZA (Circular/Octagonal, warm limestone, diam ~112m)
wx, wy = W_HUB
wz = zground(wx, wy)
cylinder("plaza_w", wx, wy, wz - 0.2, 56.0, 56.0, 0.7, segs=16)

# West HOME: passenger stone headhouse + 36m timber-iron winch gantry + dark 10m shaft mouth
box("stone", wx, wy + 2, wz + 0.5, 28.0, 24.0, 13.0)
gable_roof("roof_e", wx, wy + 2, wz + 13.5, 31.0, 26.0, 7.5)
# Semicircular arch entrance porch facing south
box("stone_dark", wx, wy - 11.0, wz + 0.5, 16.0, 4.0, 10.0)
# 36m timber-iron headframe gantry + pulley wheel
for dx in (-8.5, 8.5):
    for dy in (10.0, 20.0):
        box("wood", wx + dx, wy + dy, wz + 0.5, 2.6, 2.6, 36.0)
box("iron", wx, wy + 15.0, wz + 33.5, 22.0, 13.0, 3.0)
box("wood", wx, wy + 15.0, wz + 22.0, 20.0, 12.0, 1.8)
cylinder("iron", wx, wy + 15.0, wz + 31.0, 6.5, 6.5, 2.8, segs=14, axis='x')
# Visible dark 10m circular shaft mouth
cylinder("shaft", wx, wy + 15.0, wz + 0.55, 5.2, 5.2, 0.35, segs=16)

# Royal Cartographic Institute (North side of West Plaza, U-shaped civic hall facing South)
ix, iy = wx - 4.0, wy + 76.0
iz = zground(ix, iy)
box("stone", ix, iy + 8.0, iz, 56.0, 20.0, 22.0)         # main north spine
gable_roof("roof_e", ix, iy + 8.0, iz + 22.0, 58.0, 22.0, 8.0)
for s in (-1, 1):                                         # twin south-facing wings forming U-court
    box("stone", ix + s*21.0, iy - 9.0, iz, 14.0, 18.0, 18.0)
    gable_roof("roof_e", ix + s*21.0, iy - 9.0, iz + 18.0, 16.0, 20.0, 6.0)
box("plaza_w", ix, iy - 9.0, iz + 0.1, 28.0, 18.0, 0.5)   # formal forecourt

# Mole Inn (SW curve of West Plaza — unbroken commercial arc!)
mx, my = wx - 50.0, wy - 58.0
mz = zground(mx, my)
box("wall_w", mx, my, mz, 34.0, 22.0, 15.0, ang=0.35)
gable_roof("roof_w", mx, my, mz + 15.0, 36.0, 24.0, 7.5, ang=0.35)
box("wood", mx + 12.0, my + 8.0, mz, 14.0, 12.0, 11.0, ang=0.35)
gable_roof("roof_w", mx + 12.0, my + 8.0, mz + 11.0, 15.0, 13.0, 5.0, ang=0.35)

# Mole Trading House (South curve of West Plaza — wide trading hall)
tx, ty = wx + 2.0, wy - 78.0
tz = zground(tx, ty)
box("stone", tx, ty, tz, 48.0, 26.0, 16.0, ang=0.08)
gable_roof("roof_w", tx, ty, tz + 16.0, 51.0, 28.0, 9.0, ang=0.08)

# Curving Market Street (continuous row of 10 warm awninged stalls along SW-S commercial arc)
for i in range(10):
    a_deg = 195.0 + i * 13.5
    ar = math.radians(a_deg)
    kx = wx + 66.0 * math.cos(ar)
    ky = wy + 66.0 * math.sin(ar)
    kz = zground(kx, ky)
    mcol = "market" if i % 2 == 0 else "market2"
    box("wall_w", kx, ky, kz, 11.0, 7.0, 5.0, ang=ar + math.pi/2)
    box(mcol, kx, ky, kz + 5.0, 12.5, 8.5, 1.8, ang=ar + math.pi/2)

# B) EAST CENTRAL PLAZA (Rectangular 120x140m heavy-flagstone industrial yard)
ex, ey = E_HUB
ez = zground(ex, ey)
box("plaza_e", ex, ey, ez - 0.2, 120.0, 140.0, 0.7)

# East HOME: heavy industrial cargo station + 40m winch gantry + dark 12m shaft mouth + jib cranes
box("stone_dark", ex, ey - 4.0, ez + 0.5, 34.0, 30.0, 14.0)
gable_roof("roof_e", ex, ey - 4.0, ez + 14.5, 36.0, 32.0, 6.5)
for dx in (-10.0, 10.0):
    for dy in (10.0, 22.0):
        box("iron", ex + dx, ey + dy, ez + 0.5, 3.0, 3.0, 40.0)
box("iron", ex, ey + 16.0, ez + 37.0, 25.0, 15.0, 3.5)
box("iron", ex, ey + 16.0, ez + 24.0, 23.0, 14.0, 2.0)
cylinder("wood", ex, ey + 16.0, ez + 34.0, 7.5, 7.5, 3.2, segs=14, axis='x')
cylinder("shaft", ex, ey + 16.0, ez + 0.55, 6.2, 6.2, 0.35, segs=16)

# Wooden jib cranes & cargo stacks on East Plaza
for cx_j, cy_j, ang_j in [(ex - 36, ey - 38, 0.4), (ex + 38, ey - 34, -0.5), (ex + 36, ey + 36, 0.2)]:
    box("wood", cx_j, cy_j, ez + 0.5, 3.0, 3.0, 18.0)
    box("wood", cx_j + 6.0*math.cos(ang_j), cy_j + 6.0*math.sin(ang_j), ez + 16.0, 16.0, 2.0, 2.0, ang=ang_j)
    box("wood", cx_j - 6.0, cy_j - 8.0, ez + 0.5, 12.0, 8.0, 4.5)

# Matenro: Slender 125m vertical sky-tower (44x44m base -> narrow stone/iron vertical tiers + asymmetric cantilevered balconies)
mt_x, mt_y = MATENRO_POS
mt_z = zground(mt_x, mt_y)
# Heavy base with wagon receiving arch
box("tower", mt_x, mt_y, mt_z, 44.0, 44.0, 26.0)
box("shaft", mt_x - 21.5, mt_y, mt_z, 3.0, 14.0, 12.0)  # raw-stone wagon arch facing East Plaza
box("tower_trim", mt_x, mt_y, mt_z + 26.0, 49.0, 49.0, 2.5)
# Vertical shaft tiers (slender tower, NOT a pyramid!)
tiers = [
    (32.0, 32.0, 32.0, ( 6.0, -4.0)),
    (25.0, 25.0, 30.0, (-5.0,  5.0)),
    (19.0, 19.0, 24.0, ( 4.0,  3.0)),
    (13.0, 13.0, 14.0, ( 0.0,  0.0)),
]
cz = mt_z + 28.5
for w, d, h, (bx_off, by_off) in tiers:
    box("tower", mt_x, mt_y, cz, w, d, h)
    # Corner stone pilasters
    for sx in (-1, 1):
        for sy in (-1, 1):
            box("stone", mt_x + sx*(w/2 - 1.5), mt_y + sy*(d/2 - 1.5), cz, 3.6, 3.6, h)
    cz += h
    # Asymmetric cantilevered balcony deck
    box("tower_trim", mt_x + bx_off, mt_y + by_off, cz, w + 12.0, d + 10.0, 2.4)
    cz += 2.4
# Top observation lantern crown
box("tower_trim", mt_x, mt_y, cz, 9.0, 9.0, 8.0)

# East Craft Workshops surrounding East Plaza (long industrial shed roofs, zero city walls)
workshops = [
    (ex + 82, ey - 45, 28, 48, 10, 0.0),
    (ex + 86, ey + 28, 30, 46, 11, 0.05),
    (ex - 28, ey + 96, 48, 24, 10, 0.0),
    (ex + 36, ey + 98, 46, 26, 10, -0.05),
    (ex + 62, ey - 102, 44, 24, 9, 0.12),
]
for x, y, w, d, h, a in workshops:
    z = zground(x, y)
    box("wall_e", x, y, z, w, d, h, ang=a)
    gable_roof("roof_e", x, y, z + h, w + 2, d + 2, 5.5, ang=a)

# C) GARAN TOWER (38m circular/octagonal cantilevered stone ring-terrace jutting OUT OVER west rim + inverted ribs plunging into chasm)
gx, gy = GARAN_POS
gz = zground(gx, gy)
# Cantilevered stone ring-terrace jutting out over the rift
cylinder("garan", gx, gy, gz - 3.0, 19.0, 19.5, 4.5, segs=12)
cylinder("stone", gx, gy, gz + 1.5, 15.5, 15.5, 1.5, segs=12)
# Arched circular pavilion crown on surface
cylinder("garan", gx, gy, gz + 3.0, 13.0, 12.0, 10.0, segs=12)
cylinder("garan_dark", gx, gy, gz + 13.0, 14.5, 8.5, 5.0, segs=12)
cylinder("shaft", gx, gy, gz + 18.05, 5.5, 5.5, 0.4, segs=12)  # central oculus
# Inverted tapered rings/ribs plunging -95m down into the dark chasm!
for depth, rad in [(20, 17.5), (42, 14.5), (65, 11.5), (88, 8.5)]:
    cylinder("garan_dark", gx + 6.0, gy, gz - depth, rad*0.85, rad, 18.0, segs=10)
    cylinder("garan", gx + 6.0, gy, gz - depth + 15.0, rad + 1.8, rad + 1.8, 3.0, segs=10)

# D) SEIRO CHURCH (SE South Coastal Road entrance: nave + 46m slender bell tower + walled pilgrim forecourt & cloister)
sx_c, sy_c = SEIRO_POS
sz_c = zground(sx_c, sy_c)
# Pilgrim forecourt & cloister wall
box("plaza_c", sx_c, sy_c, sz_c - 0.2, 76.0, 68.0, 0.7, ang=-0.22)
for ox, oy, ww, dd in [(0, 32, 76, 4), (0, -32, 76, 4), (36, 0, 4, 68), (-36, -16, 4, 32)]:
    p = rot_z(np.array([[sx_c+ox, sy_c+oy, sz_c]]), -0.22, sx_c, sy_c)[0]
    box("stone", p[0], p[1], sz_c, ww, dd, 4.5, ang=-0.22)
# Church stone nave
box("church", sx_c + 8, sy_c + 4, sz_c + 0.5, 42.0, 22.0, 18.0, ang=-0.22)
gable_roof("church_rf", sx_c + 8, sy_c + 4, sz_c + 18.5, 44.0, 24.0, 9.5, ang=-0.22)
# Slender 46m stone bell tower
bt_p = rot_z(np.array([[sx_c - 14, sy_c + 12, sz_c]]), -0.22, sx_c, sy_c)[0]
box("church", bt_p[0], bt_p[1], sz_c + 0.5, 11.0, 11.0, 38.0, ang=-0.22)
cylinder("church_rf", bt_p[0], bt_p[1], sz_c + 38.5, 7.5, 0.5, 11.0, segs=4)

# E) RIVER PORT & BALD EAGLE TRADING HOUSE BRANCH (West Riverbank)
for py in (-110, -50, 10, 70, 130):
    rx = river_cx(py)
    pz = zground(rx + 42, py)
    box("wood", rx + 12, py, -19.5, 42.0, 8.0, 2.0)  # timber pier into river
    if py == 70:
        # Bald Eagle Trading House branch (prominent stone & timber hall)
        box("stone", rx + 72, py, pz, 38.0, 26.0, 15.0)
        gable_roof("roof_w", rx + 72, py, pz + 15.0, 40.0, 28.0, 7.5)
    else:
        box("wall_w", rx + 64, py, pz, 28.0, 18.0, 9.5)
        gable_roof("roof_w2", rx + 64, py, pz + 9.5, 30.0, 20.0, 4.5)

# --- 6. EXCLUSION ZONES & ORGANIC ~600-BUILDING URBAN GRAIN ---
EX_CIRCLES = [
    (wx, wy, 76.0),                # West Plaza + Market ring
    (ix, iy, 42.0),                # Royal Cartographic Institute
    (mx, my, 30.0),                # Mole Inn
    (tx, ty, 34.0),                # Mole Trading House
    (ex, ey, 88.0),                # East Plaza
    (mt_x, mt_y, 44.0),            # Matenro
    (gx, gy, 32.0),                # Garan Tower
    (sx_c, sy_c, 64.0),            # Seiro Church + breathing room!
]
EX_BOXES = [(x, y, w/2 + 10, d/2 + 10) for x, y, w, d, _, _ in workshops]

def pt_seg_dist(px, py, a, b):
    ab = b - a
    ap = np.array([px, py]) - a
    t = np.clip(np.dot(ap, ab) / max(1e-6, np.dot(ab, ab)), 0.0, 1.0)
    return float(np.linalg.norm(ap - t * ab))

def is_excluded(x, y, rad_b):
    # Keep clear of rift & rim
    hw = rift_half_w(y)
    if hw > 0 and abs(x - rift_cx(y)) < hw + rad_b + 14.0:
        return True
    # Keep clear of western river & port strip
    if x < river_cx(y) + 92.0:
        return True
    # Keep clear of bridges
    if abs(y - MAIN_BR_Y) < 26.0 and abs(x - rift_cx(y)) < 130.0:
        return True
    if abs(y - N_BR_Y) < 16.0 and abs(x - rift_cx(y)) < 110.0:
        return True
    # Landmarks & breathing pockets
    for cx, cy, r in EX_CIRCLES:
        if math.hypot(x - cx, y - cy) < r + rad_b:
            return True
    for bx, by, hx, hy in EX_BOXES:
        if abs(x - bx) < hx + rad_b and abs(y - by) < hy + rad_b:
            return True
    # Roads
    for a, b, rw in ROAD_SEGMENTS:
        if pt_seg_dist(x, y, a, b) < rw + rad_b + 3.0:
            return True
    return False

# Organic radial clustering (~580 buildings, 3-5 stories, NO uniform waffle grid!)
placed = []  # (x, y, r)
for attempt in range(4200):
    if len(placed) >= 610:
        break
    side = -1 if RNG.random() < 0.56 else 1
    # Bias density around West Old Town (river port <-> West Plaza) and East Craft District
    if side == -1:
        anchor_x = RNG.choice([wx - 65, wx - 180, -420.0, wx - 30])
        anchor_y = RNG.choice([0.0, -140.0, 140.0, 240.0, -240.0])
        x = anchor_x + RNG.normal(0, 125.0)
        y = anchor_y + RNG.normal(0, 155.0)
    else:
        anchor_x = RNG.choice([ex + 95, ex + 170, ex + 50, ex + 110])
        anchor_y = RNG.choice([0.0, -160.0, 160.0, 250.0, -210.0])
        x = anchor_x + RNG.normal(0, 130.0)
        y = anchor_y + RNG.normal(0, 165.0)

    # Compact ~1.2km core radial falloff
    r_norm = math.hypot(x / 610.0, y / 490.0)
    if r_norm > 1.08 or (r_norm > 0.72 and RNG.random() < (r_norm - 0.72) * 2.2):
        continue

    if side == -1:
        w = float(RNG.uniform(13.0, 22.0))
        d = float(RNG.uniform(12.0, 20.0))
        h = float(RNG.uniform(10.0, 17.5))  # 3-5 stories
    else:
        w = float(RNG.uniform(15.0, 26.0))
        d = float(RNG.uniform(13.0, 22.0))
        h = float(RNG.uniform(8.5, 15.0))

    rad_b = 0.5 * math.hypot(w, d)
    if is_excluded(x, y, rad_b):
        continue
    # Non-overlap check against already placed buildings
    if any(math.hypot(x - px, y - py) < (rad_b + pr) * 0.88 for px, py, pr in placed):
        continue

    placed.append((x, y, rad_b))
    z = zground(x, y)
    # Orient softly along local urban axis or slight organic jitter
    ang = float(RNG.uniform(-0.22, 0.22))
    if side == -1:
        wcol = "wall_w"
        rcol = "roof_w" if RNG.random() < 0.72 else "roof_w2"
    else:
        wcol = "wall_e"
        rcol = "roof_e" if RNG.random() < 0.70 else "roof_e2"
    box(wcol, x, y, z - 1.5, w, d, h + 1.5, ang=ang)
    gable_roof(rcol, x, y, z + h, w + 1.2, d + 1.2, float(RNG.uniform(3.2, 5.8)), ang=ang)

# Scattered trees in outer hills, riverbanks, and Seiro Church clearing (for diorama breathing room)
tree_count = 0
for _ in range(450):
    if tree_count >= 145:
        break
    x = float(RNG.uniform(-920, 920))
    y = float(RNG.uniform(-760, 760))
    hw = rift_half_w(y)
    if hw > 0 and abs(x - rift_cx(y)) < hw + 18.0:
        continue
    if abs(x - river_cx(y)) < 38.0:
        continue
    r_norm = math.hypot(x / 610.0, y / 490.0)
    near_church = math.hypot(x - sx_c, y - sy_c) < 120.0 and math.hypot(x - sx_c, y - sy_c) > 46.0
    if r_norm < 0.88 and not near_church:
        continue
    if any(math.hypot(x - px, y - py) < pr + 10.0 for px, py, pr in placed):
        continue
    if any(pt_seg_dist(x, y, a, b) < rw + 10.0 for a, b, rw in ROAD_SEGMENTS):
        continue
    tree(x, y, zground(x, y), float(RNG.uniform(6.0, 10.5)))
    tree_count += 1

# Concatenate layers
meshes = {}
for k, items in G.items():
    vs, fs = [], []
    off = 0
    for v, f in items:
        vs.append(v)
        fs.append(f + off)
        off += len(v)
    meshes[k] = (np.vstack(vs), np.vstack(fs))

total_tris = sum(len(f) for _, f in meshes.values())
print(f"V2 DIORAMA BUILT: generic_buildings={len(placed)}, trees={tree_count}, triangles={total_tris}")

# --- 7. RENDERER (Orthographic for plan, Mild Perspective for birdseye & center) ---
def cam_basis(pos, target, view_up=(0.0, 0.0, 1.0)):
    pos = np.array(pos, float)
    target = np.array(target, float)
    fwd = target - pos
    fwd /= np.linalg.norm(fwd)
    up_hint = np.array(view_up, float)
    if abs(np.dot(fwd, up_hint / np.linalg.norm(up_hint))) > 0.999:
        right = np.array([1.0, 0.0, 0.0])
        up = np.array([0.0, 1.0, 0.0])
    else:
        right = np.cross(fwd, up_hint)
        right /= np.linalg.norm(right)
        up = np.cross(right, fwd)
        up /= np.linalg.norm(up)
    return pos, target, right, up, fwd

def project(pts, mode, pos, target, param, W=1600, H=1200):
    pos, target, right, up, fwd = cam_basis(pos, target)
    if mode == "ortho":
        rel = pts - target
        u = rel @ right
        v = rel @ up
        depth = (pts - pos) @ fwd
        px_per_m = (H / 2.0) / param
        sx = W / 2.0 + u * px_per_m
        sy = H / 2.0 - v * px_per_m
        return sx, sy, depth
    else:
        # Perspective with vertical FOV in degrees
        rel = pts - pos
        u = rel @ right
        v = rel @ up
        depth = rel @ fwd
        f_len = (H / 2.0) / math.tan(math.radians(param / 2.0))
        safe_d = np.where(depth < 1.0, 1.0, depth)
        sx = W / 2.0 + (u / safe_d) * f_len
        sy = H / 2.0 - (v / safe_d) * f_len
        return sx, sy, depth

def render_view(filename, mode, pos, target, param, W=1600, H=1200, ss=2):
    RW, RH = W * ss, H * ss
    # Warm pale parchment/sky backdrop RGB (236, 234, 224)
    bg_bgr = np.array([224, 234, 236], dtype=np.uint8)
    img = np.full((RH, RW, 3), bg_bgr, dtype=np.uint8)

    pos_a, _, right, up, fwd = cam_basis(pos, target)
    sun_dir = np.array([-0.55, -0.45, 0.70], float)
    sun_dir /= np.linalg.norm(sun_dir)
    fill_dir = np.array([0.4, 0.3, 0.85], float)
    fill_dir /= np.linalg.norm(fill_dir)

    all_p, all_d, all_c = [], [], []
    z_bias_map = {
        "abyss": 5000.0, "cliff": 2600.0,
        "ground": 1800.0, "hill": 1800.0, "water": 1500.0,
        "road": 1200.0, "plaza_w": 1100.0, "plaza_e": 1100.0, "plaza_c": 1100.0,
        "shaft": 900.0,
    }

    for k, (verts, faces) in meshes.items():
        sx, sy, dp = project(verts, mode, pos, target, param, RW, RH)
        v0, v1, v2 = verts[faces[:, 0]], verts[faces[:, 1]], verts[faces[:, 2]]
        normals = np.cross(v1 - v0, v2 - v0)
        nlen = np.linalg.norm(normals, axis=1, keepdims=True)
        normals = np.divide(normals, np.where(nlen == 0, 1.0, nlen))

        # Crisp directional sun + subtle sky fill + height AO for tactile diorama depth
        ndots = np.clip(normals @ sun_dir, 0.0, 1.0)
        ndotf = np.abs(normals @ fill_dir)
        cz = (v0[:, 2] + v1[:, 2] + v2[:, 2]) / 3.0
        ao = np.clip(0.88 + 0.12 * np.clip(cz / 35.0, -0.5, 1.2), 0.75, 1.05)
        shade = np.clip((0.40 + 0.48 * ndots + 0.16 * ndotf) * ao, 0.25, 1.08)

        base = np.array(COL[k], float)
        fcols = np.clip(base[None, :] * shade[:, None], 0, 255).astype(np.uint8)
        fdepths = (dp[faces[:, 0]] + dp[faces[:, 1]] + dp[faces[:, 2]]) / 3.0 + z_bias_map.get(k, 0.0)

        fx, fy = sx[faces], sy[faces]
        in_v = (dp[faces].min(axis=1) > 10.0) & (fx.max(axis=1) >= 0) & (fx.min(axis=1) <= RW) & (fy.max(axis=1) >= 0) & (fy.min(axis=1) <= RH)
        idx = np.nonzero(in_v)[0]
        if len(idx) == 0:
            continue
        all_p.append(np.stack([fx[idx], fy[idx]], axis=2))
        all_d.append(fdepths[idx])
        all_c.append(fcols[idx])

    P = np.concatenate(all_p, axis=0)
    D = np.concatenate(all_d, axis=0)
    C = np.concatenate(all_c, axis=0)
    order = np.argsort(-D)
    P = np.round(P[order]).astype(np.int32)
    C = C[order]

    for i in range(len(order)):
        c = C[i]
        cv2.fillConvexPoly(img, P[i], (int(c[2]), int(c[1]), int(c[0])), lineType=cv2.LINE_AA)

    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    out = Image.fromarray(rgb).resize((W, H), Image.Resampling.LANCZOS)
    p = OUT / filename
    out.save(p)
    print(f"Rendered {p} ({p.stat().st_size} bytes), drew {len(order)} tris")

VIEWS = [
    ("ruosuen-massing-v2-plan.png",     "ortho", (0, 0, 2500),       (0, -20, 0),    760.0),
    ("ruosuen-massing-v2-birdseye.png", "persp", (-210, -1420, 1280), (-15, -35, 0), 33.0),
    ("ruosuen-massing-v2-center.png",   "persp", (140, -680, 560),    (45, 25, 15),  34.0),
]
for fn, mode, pos, tgt, par in VIEWS:
    render_view(fn, mode, pos, tgt, par)

# --- 8. QUANTITATIVE METRICS ---
def box_corners(x, y, z, w, d, h):
    return np.array([(a, b, c) for a in (x-w/2, x+w/2) for b in (y-d/2, y+d/2) for c in (z, z+h)], float)

landmarks = {
    "150m Great Rift (at y=0)":      np.array([[rift_edge(0,-1),0,0],[rift_edge(0,1),0,0]], float),
    "West HOME (station+36m gantry)":box_corners(wx, wy+6, wz, 28, 36, 37),
    "West HOME Circular Plaza":      box_corners(wx, wy, wz, 112, 112, 1),
    "East HOME (station+40m gantry)":box_corners(ex, ey+5, ez, 34, 42, 41),
    "East HOME Rectangular Plaza":   box_corners(ex, ey, ez, 120, 140, 1),
    "Royal Cartographic Inst (U)":   box_corners(ix, iy, iz, 56, 38, 30),
    "Mole Inn":                      box_corners(mx, my, mz, 36, 26, 22),
    "Mole Trading House":            box_corners(tx, ty, tz, 48, 28, 25),
    "Market Street (10 stalls)":     box_corners(wx-25, wy-62, wz, 110, 35, 7),
    "Garan Tower (cantilever ring)": box_corners(gx, gy, gz-90, 38, 38, 108),
    "Matenro (125m vertical tower)": box_corners(mt_x, mt_y, mt_z, 49, 49, 130),
    "Seiro Church (nave+46m tower)": box_corners(sx_c, sy_c, sz_c, 76, 68, 50),
    "Bald Eagle Branch (River Port)":box_corners(river_cx(70)+72, 70, zground(river_cx(70)+72,70), 38, 26, 22),
    "60m Western River (at y=0)":    np.array([[river_cx(0)-30,0,-20],[river_cx(0)+30,0,-20]], float),
    "Main Stone Arch Bridge":        box_corners(rift_cx(MAIN_BR_Y), MAIN_BR_Y, -40, 165, 24, 56),
    "Typical Generic House":         box_corners(-340, 120, 0, 18, 16, 17),
}

print("\n=== V2 QUANTITATIVE SCREEN METRICS (1600x1200) ===")
for fn, mode, pos, tgt, par in VIEWS:
    sx_r, _, _ = project(landmarks["150m Great Rift (at y=0)"], mode, pos, tgt, par, 1600, 1200)
    rift_px = abs(sx_r[1] - sx_r[0])
    print(f"\n--- {fn} ({mode}, 150m Rift = {rift_px:.1f} px = {rift_px/16.0:.2f}% of 1600px width) ---")
    for name, pts in landmarks.items():
        if "Rift" in name: continue
        sx, sy, dp = project(pts, mode, pos, tgt, par, 1600, 1200)
        bw, bh = sx.max() - sx.min(), sy.max() - sy.min()
        in_f = (dp.min() > 10 and sx.max() >= 0 and sx.min() <= 1600 and sy.max() >= 0 and sy.min() <= 1200)
        print(f"  {name:34s}: {bw:6.1f} x {bh:6.1f} px  [{'IN' if in_f else 'OUT'}]")
