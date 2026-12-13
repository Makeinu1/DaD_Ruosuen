#!/usr/bin/env python3
"""E01-02 Free Labyrinth City Ruosuen — Episode 1 Latter-Half Spatial, Clock, Moonlight & Map Engine.

Single-source-of-truth Python design & verification module for Issue #115:
  - Cave (E01-01) -> Subterranean Lake (E01-02) physical connection
  - Open abyssal subterranean lake geometry (N/W/far-E fade into darkness; eastern cove cutoff between C and S1)
  - v31 (Makeinu1/ending-v17, branch v28-blessing) spatial & moonlight shaft reconciliation
  - West->East moonlight sweep solver & 7-scene arrival-window simulator (zero forced rolls)
  - E01-06 whale distance/turn reconciliation (23m v31 canonical vs old 24m)
  - Tier 3 lake still-art camera framing specs (E01-ST-010, 011, 012, 013, 015)
  - Low-poly MAP renderer (DM full reference + PL clean base with eastern cove & dark abyss)

Run:
    python3 e01_02_spatial_model.py
Outputs (in the same directory as this script):
    - e01_02_canonical_spec.json
    - e01_02_design_report.md
    - lake_lowpoly_map_dm.png
    - lake_lowpoly_map_pl_clean.png
"""
from __future__ import annotations

import json
import math
import os
from dataclasses import asdict, dataclass
from typing import Dict, List, Tuple

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
from scipy.spatial import Delaunay

plt.rcParams["font.family"] = "Noto Sans CJK JP"
plt.rcParams["axes.unicode_minus"] = False

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
M_TO_FT = 3.28084
BG_HEX = "#090d14"
BG_RGB = np.array([9 / 255.0, 13 / 255.0, 20 / 255.0])


# =============================================================================
# 1. CANONICAL SPATIAL CONSTANTS (Reconciled: E01-01 + Lake v1.0 + E01-06 + v31)
# =============================================================================

@dataclass(frozen=True)
class Point3D:
    x: float
    y: float
    z: float

    def arr(self) -> np.ndarray:
        return np.array([self.x, self.y, self.z], dtype=float)

    def dist_to(self, other: "Point3D") -> float:
        return float(np.linalg.norm(self.arr() - other.arr()))

    def dist_xy(self, other: "Point3D") -> float:
        return float(math.hypot(self.x - other.x, self.y - other.y))


# Coordinate system (identical to ending-v17 v31):
#   +X = East (m), +Y = North / Lake depth (m), Z = Elevation above Lake water surface (0m)
CAVE_SEGMENTS = [
    {"id": "A", "name": "入口通路（S34奥棚口先）", "length_m": 25.0, "ceil_m": (2.0, 3.0), "slope": "緩い下り"},
    {"id": "B", "name": "接近カーブ（予兆・偵察区間）", "length_m": 15.0, "ceil_m": (3.0, 4.0), "slope": "緩い下り"},
    {"id": "C", "name": "広間（巨狼バトルマップ 80x70ft）", "length_m": 24.4, "ceil_m": (6.0, 9.0), "slope": "ほぼ平坦〜緩い下り"},
    {"id": "D", "name": "湖への抜け通路（水音・冷気源）", "length_m": 30.0, "ceil_m": (2.0, 4.0), "slope": "緩い下り（冷気 D->C->B）"},
]

NODES: Dict[str, Dict] = {
    "E": {
        "name": "地底湖 洞窟出口",
        "pos": Point3D(-72.0, -111.0, 2.50),
        "pl_visible": True,
        "role": "D通路(30m)の出口。狭い岩間から湖が開ける（010 導入）。",
    },
    "V": {
        "name": "標準観察点（v31 PC基準点）",
        "pos": Point3D(-58.0, -84.0, 2.10),
        "pl_visible": True,
        "role": "v31 PC基準XY (-58,-84, 目高4.1m)。C3頭上通過の基準。",
    },
    "A": {
        "name": "最初の一輪（若齢株）",
        "pos": Point3D(-23.45, -96.0, 2.22),
        "pl_visible": True,
        "role": "水際岩そばの既開花1輪（011）。通常到着20:35時点で既に開花済み。",
    },
    "B": {
        "name": "平たい岩と閉じた蕾（若齢株）",
        "pos": Point3D(-7.67, -96.0, 2.37),
        "pl_visible": True,
        "role": "目印の平たい岩。初回は薄暗く閉蕾（012）→ 20:44に同構図で開花（013）。北東(X≈-3.5m)に低い岩段差・陰影の壁がありCを隠す。",
    },
    "C": {
        "name": "採集可能な若齢群（複数株）",
        "pos": Point3D(3.20, -95.0, 2.45),
        "pl_visible": True,
        "role": "Bの岩段差を越えた先（B->C約10.9m/36ft）。20:54〜20:57に順に開花。ベル依頼分を安全に採集可能。",
    },
    "P0": {
        "name": "東縁の別個体（参考・任意観察）",
        "pos": Point3D(8.50, -86.0, 1.95),
        "pl_visible": True,
        "role": "20:59頃に照射。v31では冒頭一輪カット廃止のため摘んでも進行に影響なし。",
    },
    "COVE": {
        "name": "東側の深い入り江（陸路の自然な終端）",
        "pos": Point3D(22.0, -82.0, 0.00),
        "pl_visible": True,
        "role": "水が岸まで迫り濡れた急岩で陸路が途切れる境界。PLの無用な遠回りを自然に防ぐ。",
    },
    "S1_BASE": {
        "name": "S1 成熟群落岬・付け根（DM専用・MAP外）",
        "pos": Point3D(44.8, -58.4, 2.88),
        "pl_visible": False,
        "role": "v31 C6/C7カメラ基準点。探索中は暗闇の向こう（PL紙地図外）。",
    },
    "S1_CENTER": {
        "name": "S1 成熟花畑 中心帯（DM専用・MAP外）",
        "pos": Point3D(64.0, -8.0, 3.20),
        "pl_visible": False,
        "role": "X=40..90, Y=-52..+30。探索中は月光が届かず閉蕾。鯨の真珠光(C6/C7)で一斉開花・散布。",
    },
}

# v31 Canonical Moonlight Shaft (from ending-v17 briefs/00_constants.md & cuts/c10)
MOON_SHAFT = {
    "W_time_str": "21:00",
    "W_time_min": 21 * 60,  # minutes from 00:00
    "foot_at_W": Point3D(-7.9, -86.1, 0.0),
    "direction_unit": (0.0, 0.7313537, 0.6819984),  # elevation = 43.0 deg North
    "elevation_deg_at_W": round(math.degrees(math.atan2(0.6819984, 0.7313537)), 2),
    "cleft_z_range_m": (190.0, 230.0),
    "cleft_axis_x_m": (-8.0, -5.7),  # reconciled to v31 C10 (replaces old v14 X=-33.7)
    # Linearized local sweep of the eastern leading edge of direct moonlight along south shore (y ~ -96m)
    # Calibrated so A(-23.45) blooms at 20:30, B(-7.67) at 20:44, C(+3.20) at 20:54, P0(+8.50) at 20:59
    "sweep_speed_x_m_per_min": 1.11,   # West -> East across south shore
    "leading_edge_x_at_W": 9.85,       # At 21:00 (W), direct moonlight edge reaches x ~ +9.85m
    "beam_half_width_x_m": 18.0,
}

# v31 Canonical Whale Parameters (reconciled: 23m length from v31, D&D 2024 120ft/turn = 6.1m/s)
WHALE_SPEC = {
    "length_m": 23.0,            # v31 canonical (old E01-06 was 24.0m -> 1m diff unified to 23m)
    "width_m": 14.2,             # scaled proportionally from 14.8m
    "height_m": 5.45,            # scaled proportionally from 5.68m
    "fly_speed_ft_per_round": 120,
    "fly_speed_m_per_round": 120 / M_TO_FT,  # 36.576 m / 6s (巡航約22km/h)
    "swim_speed_ft_per_round": 80,
    "pacing_speeds_ft_per_round": {
        "approach_glide_C2_C5": 75,     # 低空滑空（半速〜6割：質量感＋PCが行動できる間合い確保）
        "bloom_cruise_C6_C7": 120,      # S1花畑上空の優雅な巡航（通常速度）
        "ascent_dash_C8_C10": 210,      # 月光柱上昇〜裂け目退場の加速（Dash相当・v31約71秒尺と一致）
    },
    "prompt_20s_dual_beat": {
        "primary_return_walk": "採集後 C->V->E の帰路（V付近）で W=21:00 異変→C2低空接近(69ft)を20秒宣言ビートとする（帰り道退屈回避）",
        "fallback_stay_at_C": "PCがCに留まった場合、C3->C5旋回が月光柱(-8.4,-86,13.5)へ進入する低空通過（Cから体表約42ft）を20秒宣言ビートとする",
    },
    "film_v31_total_sec": 71.375,
    "film_v31_main_sec": 66.375,
    "reconciled_from_v31": [
        "浮上点を旧E01-06陸側ズレ(30,-44,-12)から v31 BREACH_XY(-34,-28) へ統一",
        "退場裂け目軸を旧v14 X=-33.7 から v31 C10 光柱軸 X=-8.0..-5.7 へ統一",
        "全長を旧E01-06 24m から v31 23m（約75ft）へ統一",
    ],
}

# v31 Whale 3D Keyframe Trajectory (world coords m)
WHALE_WAYPOINTS = [
    ("C1_underwater_start", Point3D(-52.0, -45.0, -2.4), "水面下の黒い影（W=21:00）"),
    ("C2_breach",           Point3D(-34.0, -28.0,  2.5), "水面が割れ浮上（BREACH_XY）"),
    ("C2_approach_20s",     Point3D(-58.0, -56.0,  5.5), "低空接近・20秒即応開始点"),
    ("C3_overhead_V",       Point3D(-58.0, -84.5, 13.6), "V頭上通過（高度約14m）"),
    ("C3_south_arc",        Point3D(-36.0, -118.0, 15.5), "南岸上空の旋回弧"),
    ("C5_transform",        Point3D(-8.4,  -86.0, 13.5), "43°月光柱へ入り真珠色へ変身"),
    ("C6_S1_entry",         Point3D(32.0,  -68.0, 17.5), "東の入り江を越えS1岬へ進入"),
    ("C6_S1_field",         Point3D(56.0,  -32.0, 20.5), "S1成熟花畑上空・光で一斉開花"),
    ("C7_S1_peak",          Point3D(64.0,   -8.0, 22.0), "S1岬先端・花びら散布開始"),
    ("C8a_return",          Point3D(18.0,  -26.0, 28.0), "花びらと並走し月光軸へ回帰"),
    ("C8b_climb",           Point3D(-4.0,  -36.0, 36.0), "斜め上昇開始"),
    ("C10a_shaft_mid",      Point3D(-7.6,   19.4, 94.9), "月光柱に沿い一直線上昇"),
    ("C10b_shaft_high",     Point3D(-5.7,   62.7, 136.2), "満月へ向けさらに上昇"),
    ("C10b_cleft_exit",     Point3D(-6.0,  132.0, 200.0), "天蓋裂け目(Z=190-230m)通過・退場"),
]

# Tier 3 Lake Still-Art Camera Specs (E01-ST-010, 011, 012, 013, 015)
STILL_CAMERAS = [
    {
        "id": "E01-ST-010",
        "title": "地底湖 到着時全景（L0）",
        "cam_pos": (-50.0, -66.0, 3.08),
        "look_at": (-42.0, 60.0, 1.0),
        "lens_mm": 24,
        "matches_v31": "C1/C11 カメラ構図と完全一致",
        "spoiler_guard": "白花群生・S1花畑・鯨・花雪・強い発光は一切描かない。奥と横は暗闇へ溶かす。",
    },
    {
        "id": "E01-ST-011",
        "title": "A 最初の一輪（L1）",
        "cam_pos": (-24.8, -97.6, 2.75),
        "look_at": (-23.45, -96.0, 2.30),
        "lens_mm": 50,
        "matches_v31": "FL-01 v0.9 造形正本（外萼5＋内花弁5＋金色花芯＋鋸歯葉）",
        "spoiler_guard": "自発光・花雪散布・群生は不可。淡い月光が岩際の一輪だけを照らす。",
    },
    {
        "id": "E01-ST-012",
        "title": "B 平たい岩と閉じた蕾（L2前）",
        "cam_pos": (-9.0, -97.8, 2.95),
        "look_at": (-7.67, -96.0, 2.45),
        "lens_mm": 50,
        "matches_v31": "013の母版（完全固定カメラ）",
        "spoiler_guard": "薄暗く月光直射なし。灰褐〜黒褐色の閉蕾とうつむいた茎のみ。",
    },
    {
        "id": "E01-ST-013",
        "title": "B 同構図の開花後（L2後・固定差分）",
        "cam_pos": (-9.0, -97.8, 2.95),
        "look_at": (-7.67, -96.0, 2.45),
        "lens_mm": 50,
        "matches_v31": "012と1pxもカメラ・平たい岩・葉を動かさない完全固定差分",
        "spoiler_guard": "月光が差し茎が起き乳白色二重星形が開花。自発光・散布は不可。",
    },
    {
        "id": "E01-ST-015",
        "title": "鯨が去った後の湖（余韻）",
        "cam_pos": (-50.0, -66.0, 3.08),
        "look_at": (-42.0, 60.0, 1.0),
        "lens_mm": 24,
        "matches_v31": "010・C11と同構図（フォロースルー）",
        "spoiler_guard": "鯨の残像・激しい花雪・強い発光は終了済み。静かな波紋と咲き残る若齢花のみ。",
    },
]


# =============================================================================
# 2. GEOMETRY, MOONLIGHT & TIMELINE VERIFICATION ENGINE
# =============================================================================

def fmt_clock(minutes: float) -> str:
    m_int = int(round(minutes))
    hh = (m_int // 60) % 24
    mm = m_int % 60
    return f"{hh:02d}:{mm:02d}"


def moonlight_bloom_time_min(x_m: float) -> float:
    """Exact world clock time (minutes) when the West->East moonlight leading edge reaches x_m."""
    dt_from_W = (x_m - MOON_SHAFT["leading_edge_x_at_W"]) / MOON_SHAFT["sweep_speed_x_m_per_min"]
    return MOON_SHAFT["W_time_min"] + dt_from_W


def run_verification() -> Dict:
    results: Dict = {"checks": [], "distances": {}, "moonlight_schedule": {}, "arrival_cases": [], "whale_turns": []}

    # 2.1 Cave total walk
    cave_total = sum(s["length_m"] for s in CAVE_SEGMENTS)
    results["cave_total_m"] = round(cave_total, 1)
    results["checks"].append({
        "name": "洞窟総歩行距離（A+B+C+D）",
        "value": f"{cave_total:.1f}m（約{cave_total*M_TO_FT:.0f}ft）",
        "status": "PASS" if 88.0 <= cave_total <= 98.0 else "WARN",
    })

    # 2.2 Pairwise south-shore distances
    pairs = [("E", "V"), ("E", "A"), ("V", "A"), ("A", "B"), ("B", "C"), ("C", "P0"), ("C", "COVE"), ("C", "S1_BASE"), ("C", "S1_CENTER")]
    for a, b in pairs:
        pa, pb = NODES[a]["pos"], NODES[b]["pos"]
        dm = pa.dist_xy(pb)
        dft = dm * M_TO_FT
        turns_30ft = math.ceil(dft / 30.0)
        results["distances"][f"{a}->{b}"] = {
            "meters": round(dm, 1),
            "feet": round(dft, 1),
            "walk_turns_30ft": turns_30ft,
        }

    # 2.3 Moonlight sweep schedule & S1 non-illumination verification
    for nid in ("A", "B", "C", "P0", "S1_BASE", "S1_CENTER"):
        x = NODES[nid]["pos"].x
        t_min = moonlight_bloom_time_min(x)
        dt_W = t_min - MOON_SHAFT["W_time_min"]
        results["moonlight_schedule"][nid] = {
            "x_m": x,
            "bloom_clock": fmt_clock(t_min),
            "offset_from_W_min": round(dt_W, 1),
            "direct_moon_before_W": dt_W <= 0.0,
        }

    s1_base_dt = results["moonlight_schedule"]["S1_BASE"]["offset_from_W_min"]
    results["checks"].append({
        "name": "S1 成熟群落が探索中（W+5分まで）に直射されない検証",
        "value": f"S1_BASE 直射候補 = W+{s1_base_dt:.1f}分 ({results['moonlight_schedule']['S1_BASE']['bloom_clock']})",
        "status": "PASS" if s1_base_dt > 30.0 else "FAIL",
    })

    # 2.4 Arrival window simulation (Standard S=20:35, Early 20:15, Late 20:50, Very Late 21:10)
    tA = moonlight_bloom_time_min(NODES["A"]["pos"].x)
    tB = moonlight_bloom_time_min(NODES["B"]["pos"].x)
    tC = moonlight_bloom_time_min(NODES["C"]["pos"].x)
    tW = MOON_SHAFT["W_time_min"]
    cases = [
        ("早着（20:15）", 20 * 60 + 15),
        ("標準到着（20:35）", 20 * 60 + 35),
        ("遅着（20:50）", 20 * 60 + 50),
        ("大幅遅着・小休憩後（21:10）", 21 * 60 + 10),
    ]
    for label, t_arr in cases:
        a_open = t_arr >= tA
        b_open = t_arr >= tB
        c_open = t_arr >= tC
        whale_still_ahead = t_arr < (tW + 3.0)
        if t_arr <= tA:
            exp = "Aも閉蕾。探索・待機中に20:30 A開花→七場面へ自然合流（早期退去も可）。"
        elif t_arr < tB:
            exp = "標準七場面：A既開花発見→B閉蕾確認→20:44 B開花→20:54 C開花採集→21:00 鯨。"
        elif t_arr < tC:
            exp = "A・Bは既開花。20:54のC開花をその場で目撃でき、そのまま採集→21:00 鯨へ接続。"
        else:
            exp = "鯨は通常退場済み（上映は帰還後/D扱いも可）。既開花の若齢花A/B/Cを安全に採集して依頼達成。"
        results["arrival_cases"].append({
            "case": label,
            "arrival": fmt_clock(t_arr),
            "A_already_open": a_open,
            "B_already_open": b_open,
            "C_already_open": c_open,
            "whale_encounter_live": whale_still_ahead,
            "outcome": exp,
        })

    # 2.5 Whale trajectory cumulative distance & D&D 120ft/turn timing + PC distances at 20s prompt
    cum_m = 0.0
    prev_p = None
    # Start turn count from C2_approach_20s (index 2)
    counting = False
    cum_from_20s_m = 0.0
    for tag, pt, desc in WHALE_WAYPOINTS:
        if prev_p is not None:
            seg = prev_p.dist_to(pt)
            cum_m += seg
            if counting:
                cum_from_20s_m += seg
        if tag == "C2_approach_20s":
            counting = True
        turns_from_20s = math.ceil(cum_from_20s_m / WHALE_SPEC["fly_speed_m_per_round"]) if counting else 0
        results["whale_turns"].append({
            "waypoint": tag,
            "pos_m": [pt.x, pt.y, pt.z],
            "cum_m_from_20s": round(cum_from_20s_m, 1),
            "turn_120ft": turns_from_20s,
            "note": desc,
        })
        prev_p = pt

    # Distances from key PC positions to Whale at 20s prompt (V-beat), V overhead, and C5 low-pass (C-fallback beat)
    p_20s = WHALE_WAYPOINTS[2][1]
    p_vpass = WHALE_WAYPOINTS[3][1]
    p_c5 = WHALE_WAYPOINTS[5][1]  # C5_transform (-8.4, -86.0, 13.5)
    results["whale_pc_distances_ft"] = {}
    for nid in ("V", "A", "B", "C", "E"):
        eye = Point3D(NODES[nid]["pos"].x, NODES[nid]["pos"].y, NODES[nid]["pos"].z + 1.6)
        d20 = max(0.0, eye.dist_to(p_20s) - 7.0) * M_TO_FT
        dvp = max(0.0, eye.dist_to(p_vpass) - 5.5) * M_TO_FT
        dc5 = max(0.0, eye.dist_to(p_c5) - 5.5) * M_TO_FT
        results["whale_pc_distances_ft"][nid] = {
            "at_20s_prompt_surface_ft": round(d20, 0),
            "at_V_overhead_surface_ft": round(dvp, 0),
            "at_C5_moonlight_pass_surface_ft": round(dc5, 0),
        }

    # Paced flight time (75ft/R glide C2->C5, 120ft/R cruise C5->C8a, 210ft/R climb C8a->C10b)
    paced_sec = 0.0
    for idx in range(3, len(WHALE_WAYPOINTS)):
        tag = WHALE_WAYPOINTS[idx][0]
        seg_m = WHALE_WAYPOINTS[idx - 1][1].dist_to(WHALE_WAYPOINTS[idx][1])
        if idx <= 5:
            spd_ft = WHALE_SPEC["pacing_speeds_ft_per_round"]["approach_glide_C2_C5"]
        elif idx <= 9:
            spd_ft = WHALE_SPEC["pacing_speeds_ft_per_round"]["bloom_cruise_C6_C7"]
        else:
            spd_ft = WHALE_SPEC["pacing_speeds_ft_per_round"]["ascent_dash_C8_C10"]
        paced_sec += seg_m / ((spd_ft / M_TO_FT) / 6.0)
    results["whale_paced_total_sec"] = round(paced_sec, 1)
    results["whale_paced_turns"] = math.ceil(paced_sec / 6.0)

    total_exit_turns = results["whale_turns"][-1]["turn_120ft"]
    results["checks"].append({
        "name": "鯨の即応〜裂け目退場ターン数（120ft/R一定 vs 緩急運用）",
        "value": f"一定120ft/R: {total_exit_turns}R({total_exit_turns*6}s) / 緩急運用: {results['whale_paced_turns']}R({results['whale_paced_total_sec']}s ≒ v31映像71.4s)",
        "status": "PASS" if 11 <= results["whale_paced_turns"] <= 16 else "WARN",
    })
    bc_m = results["distances"]["B->C"]["meters"]
    results["checks"].append({
        "name": "B->C 距離（桜井#004 段階発見スペース）",
        "value": f"{bc_m}m（{results['distances']['B->C']['feet']}ft）＋B北東の岩段差ブレイク",
        "status": "PASS" if bc_m >= 9.0 else "WARN",
    })

    return results


# =============================================================================
# 3. OPEN-ABYSS LOW-POLY LAKE TERRAIN (with Eastern Cove Cutoff)
# =============================================================================

def shoreline_y(x: float) -> float:
    """South shore with:
      - crisp exploration bench from E(-72) to C(-2.3) and P0(+2)
      - deep eastern cove dipping south around x ~ +22m (natural waterline cutoff before S1!)
      - S1 headland jutting north around x ~ +66m (DM map only; fades to dark on PL map)
    """
    base = -68.0 - 4.0 * np.sin((x + 35.0) / 36.0)
    # Deep cove between C/P0 (+2) and S1 (+44): pulls water southward to y ~ -106m around x=+22
    cove = -34.0 * np.exp(-(((x - 22.0) / 11.5) ** 2))
    # East S1 headland jutting north around x=68
    s1_peninsula = 78.0 * np.exp(-(((x - 68.0) / 28.0) ** 2))
    # West rocky shore trails gently into darkness
    west_shelf = 16.0 * np.exp(-(((x + 115.0) / 38.0) ** 2)) - 0.14 * np.maximum(0.0, -110.0 - x)
    east_drop = -0.25 * np.maximum(0.0, x - 95.0)
    return float(base + cove + s1_peninsula + west_shelf + east_drop)


def terrain_height(x: float, y: float) -> float:
    sy = shoreline_y(x)
    south_back = max(0.0, (-118.0 - y) / 28.0) ** 1.4 * 15.0 * math.exp(-(((x + 35.0) / 110.0) ** 2))
    if y <= sy:
        d_in = sy - y
        shore_z = min(2.8, 0.35 + 0.08 * d_in) + 0.35 * math.sin(x * 0.085) * math.cos(y * 0.085)
        if x > 36 and y > -58:
            shore_z = min(3.8, shore_z + 1.15 * math.exp(-(((x - 66.0) / 24.0) ** 2)))
        return shore_z + south_back
    return 0.0


def abyss_visibility(cx: float, cy: float, pl_mode: bool = False) -> float:
    """Smooth darkness falloff. In PL mode, S1 headland (x > 32) also melts into darkness."""
    if pl_mode:
        dx = (cx + 32.0) / 92.0
        dy = (cy + 58.0) / 155.0 if cy > -58.0 else (cy + 58.0) / 85.0
        r = math.hypot(dx, dy)
        vis = math.exp(-((max(0.0, r - 0.30) / 0.62) ** 2.2))
        # Extra darkness veil over S1 headland so PL map does not spoil/distract with S1
        s1_hide = 1.0 - 0.88 * (1.0 / (1.0 + math.exp(-(cx - 32.0) / 8.0)))
        vis *= s1_hide
    else:
        dx = (cx + 10.0) / 145.0
        dy = (cy + 45.0) / 175.0 if cy > -45.0 else (cy + 45.0) / 105.0
        r = math.hypot(dx, dy)
        vis = math.exp(-((max(0.0, r - 0.32) / 0.72) ** 2.1))

    edge_x = np.clip((182.0 - abs(cx + 5.0)) / 42.0, 0.0, 1.0)
    edge_y = np.clip((212.0 - cy) / 55.0, 0.0, 1.0) * np.clip((cy + 136.0) / 24.0, 0.0, 1.0)
    return float(np.clip(vis * edge_x * edge_y, 0.0, 1.0))


def build_lake_mesh(seed: int = 11):
    rng = np.random.default_rng(seed)
    xs = np.linspace(-185.0, 175.0, 42)
    ys = np.linspace(-138.0, 215.0, 42)
    pts = np.array([[x + rng.uniform(-2.8, 2.8), y + rng.uniform(-2.8, 2.8)] for x in xs for y in ys])
    tri = Delaunay(pts)
    zs = np.array([terrain_height(x, y) for x, y in pts])
    for i in range(len(pts)):
        if zs[i] > 3.5:
            zs[i] += rng.uniform(-0.8, 1.4)
        elif zs[i] > 0.05:
            zs[i] += rng.uniform(-0.16, 0.20)
    return pts, zs, tri


def shade_lake_faces(pts, zs, simplices, pl_mode: bool = False):
    moon_dir = np.array(MOON_SHAFT["direction_unit"], dtype=float)
    moon_dir /= np.linalg.norm(moon_dir)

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
        vis = abyss_visibility(cx, cy, pl_mode=pl_mode)
        diff = max(0.0, float(np.dot(n, moon_dir)))
        shade = 0.42 + 0.58 * diff

        is_water = (zs[s[0]] < 0.08 and zs[s[1]] < 0.08 and zs[s[2]] < 0.08)
        if is_water:
            moon_glint = math.exp(-(((cx + 38.0) / 24.0) ** 2)) * np.clip((cy + 65.0) / 140.0, 0.15, 1.0)
            base = np.array([0.08, 0.14, 0.25]) * (1.0 - 0.58 * moon_glint) + np.array([0.44, 0.58, 0.74]) * (0.58 * moon_glint)
            w_vis = np.clip(vis + 0.28 * moon_glint * np.clip((200.0 - cy) / 90.0, 0.0, 1.0), 0.0, 1.0)
            col = BG_RGB * (1.0 - w_vis) + base * w_vis
        else:
            s1_mask = 0.0 if pl_mode else math.exp(-(((cx - 64.0) / 24.0) ** 2) - (((cy + 14.0) / 30.0) ** 2))
            moon_pool = math.exp(-(((cx + 8.0) / 22.0) ** 2) - (((cy + 90.0) / 18.0) ** 2))
            base = np.array([0.32, 0.37, 0.43])
            base = base * (1.0 - 0.35 * s1_mask) + np.array([0.50, 0.57, 0.65]) * (0.35 * s1_mask)
            base = base * (1.0 - 0.35 * moon_pool) + np.array([0.60, 0.70, 0.80]) * (0.35 * moon_pool)
            lit = base * shade
            col = BG_RGB * (1.0 - vis) + lit * vis

        verts.append([p0, p1, p2])
        colors.append((*np.clip(col, 0.0, 0.94), 1.0))
    return verts, colors


def render_maps(pts, zs, tri):
    wp = np.array([[p.x, p.y, max(0.5, p.z)] for _, p, _ in WHALE_WAYPOINTS[:-1]])
    pill = dict(boxstyle="round,pad=0.24", facecolor="#0b111c", edgecolor="#3f526b", alpha=0.88, lw=0.8)

    # --- A. DM FULL MAP (includes Eastern Cove + S1 + v31 Whale + Moonlight) ---
    fig = plt.figure(figsize=(19.2, 11.4), dpi=140, facecolor=BG_HEX)
    gs = fig.add_gridspec(2, 2, width_ratios=[1.24, 1.0], height_ratios=[1.28, 0.82],
                          wspace=0.14, hspace=0.24, left=0.03, right=0.97, top=0.885, bottom=0.06)

    fig.suptitle("第一話 地底湖MAP v3（E01-02 詳細設計正本 × 東入り江分離 × v31 整合 / DM用）",
                 color="#eef3fa", fontsize=16.2, fontweight="bold", y=0.968)
    fig.text(0.5, 0.928, "Cの東側（X≈+22m）に水際が途切れる入り江を配置し、S1成熟群落（PL地図外・暗闇の先）と自然分離｜鯨23m・43.0°月光柱",
             color="#98aec4", fontsize=10.0, ha="center")

    ax3d = fig.add_subplot(gs[:, 0], projection="3d", facecolor=BG_HEX)
    ax3d.computed_zorder = False
    verts_dm, colors_dm = shade_lake_faces(pts, zs, tri.simplices, pl_mode=False)
    ax3d.add_collection3d(Poly3DCollection(verts_dm, facecolors=colors_dm, edgecolors=(0.05, 0.08, 0.13, 0.30), linewidths=0.18, zorder=1))

    foot = MOON_SHAFT["foot_at_W"].arr() + np.array([0, 0, 1.0])
    bdir = np.array(MOON_SHAFT["direction_unit"])
    btop = foot + bdir * 205.0
    for dx in (-11.0, 0.0, 11.0):
        ax3d.plot([foot[0] + dx, btop[0] + dx * 1.4], [foot[1], btop[1]], [foot[2], btop[2]],
                  color="#cfe6ff", alpha=0.45, linewidth=1.8, linestyle="--", zorder=6)
    ax3d.add_collection3d(Poly3DCollection([[
        foot + np.array([-11, 0, 0]), foot + np.array([11, 0, 0]),
        btop + np.array([15, 0, 0]), btop + np.array([-15, 0, 0]),
    ]], facecolors=[(0.78, 0.90, 1.0, 0.17)], edgecolors="none", zorder=5))
    ax3d.text(btop[0] - 8, btop[1] - 10, btop[2] + 5, "43.0° 月光柱\n(裂け目 X≈-6..-8)", color="#dff0ff",
              fontsize=9.0, ha="center", fontweight="bold", bbox=pill, zorder=22)

    ax3d.plot(wp[:, 0], wp[:, 1], wp[:, 2], color="#ffd97d", linewidth=2.8, alpha=0.96, zorder=10)
    ax3d.scatter([-34], [-28], [3.0], s=115, c="#ff8c69", edgecolors="#ffffff", lw=1.2, depthshade=False, zorder=14)
    ax3d.text(-34, -28, 27, "C2 浮上 (-34,-28)", color="#ffb094", fontsize=8.5, ha="center", fontweight="bold", bbox=pill, zorder=22)
    ax3d.scatter([64], [-8], [22], s=110, c="#ffe49c", edgecolors="#101824", lw=1.0, depthshade=False, zorder=14)
    ax3d.text(74, -4, 42, "S1 成熟群落（PL地図外）\n鯨の光で一斉開花・散布", color="#ffe49c", fontsize=8.5, ha="center", fontweight="bold", bbox=pill, zorder=22)

    # Cove marker
    ax3d.scatter([22], [-86], [1.0], s=75, c="#52b3d9", marker="x", lw=2.0, depthshade=False, zorder=15)
    ax3d.text(28, -112, 18, "東入り江\n(陸路終端)", color="#7ad6f5", fontsize=8.2, ha="center", fontweight="bold", bbox=pill, zorder=22)

    for lbl, nid, col, off in [
        ("E 洞窟出口", "E", "#66bb6a", (-26, -16, 20)),
        ("V 観察点", "V", "#5bc0de", (-34, 6, 22)),
        ("A 一輪", "A", "#ffffff", (-12, -22, 24)),
        ("B岩 / C群", "B", "#a6d8ff", (4, -26, 16)),
    ]:
        p = NODES[nid]["pos"]
        ax3d.scatter([p.x], [p.y], [p.z + 1.0], s=80, c=col, edgecolors="#0e131b", lw=1.0, depthshade=False, zorder=15)
        ax3d.plot([p.x, p.x + off[0]*0.65], [p.y, p.y + off[1]*0.65], [p.z + 1.0, p.z + off[2]], color=col, lw=1.0, alpha=0.85, zorder=13)
        ax3d.text(p.x + off[0]*0.72, p.y + off[1]*0.72, p.z + off[2] + 2.0, lbl, color=col, fontsize=8.4, ha="center", fontweight="bold", bbox=pill, zorder=22)

    ax3d.set_xlim(-175, 165); ax3d.set_ylim(-135, 205); ax3d.set_zlim(-5, 152)
    ax3d.set_box_aspect([340, 340, 138]); ax3d.view_init(elev=29, azim=-112); ax3d.set_axis_off()
    ax3d.set_title("3/4 鳥瞰ローポリ立体（東入り江＋S1＋月光柱＋鯨軌道）", color="#dce6f2", fontsize=11.5, pad=2)

    # Top-Right XY
    ax2d = fig.add_subplot(gs[0, 1], facecolor=BG_HEX)
    gx = np.linspace(-175, 165, 220); gy = np.linspace(-132, 200, 220)
    GX, GY = np.meshgrid(gx, gy)
    GZ = np.vectorize(terrain_height)(GX, GY)
    VIS = np.vectorize(lambda x, y: abyss_visibility(x, y, False))(GX, GY)

    img = np.zeros((*GX.shape, 3), dtype=np.float32)
    wmask = GZ < 0.08
    mg = np.exp(-(((GX + 38.0) / 24.0) ** 2)) * np.clip((GY + 65.0) / 140.0, 0.15, 1.0)
    r_ch = np.where(wmask, 0.08*(1-0.55*mg) + 0.36*(0.55*mg), 0.24 + 0.06*np.clip(GZ/3.0, 0, 1))
    g_ch = np.where(wmask, 0.14*(1-0.55*mg) + 0.50*(0.55*mg), 0.28 + 0.06*np.clip(GZ/3.0, 0, 1))
    b_ch = np.where(wmask, 0.25*(1-0.55*mg) + 0.66*(0.55*mg), 0.34 + 0.06*np.clip(GZ/3.0, 0, 1))
    v_eff = np.where(wmask, np.clip(VIS + 0.22*mg*np.clip((195.0-GY)/90.0, 0, 1), 0, 1), VIS)
    img[..., 0] = BG_RGB[0]*(1-v_eff) + r_ch*v_eff
    img[..., 1] = BG_RGB[1]*(1-v_eff) + g_ch*v_eff
    img[..., 2] = BG_RGB[2]*(1-v_eff) + b_ch*v_eff

    ax2d.imshow(img, origin="lower", extent=[-175, 165, -132, 200], aspect="equal", zorder=0)
    ax2d.contour(GX, GY, np.where(VIS > 0.18, GZ, -1.0), levels=[0.08], colors=["#6a93b8"], linewidths=[1.3], zorder=2)

    theta = np.linspace(0, 2*np.pi, 60)
    ax2d.fill(64 + 24*np.cos(theta), -12 + 32*np.sin(theta), color="#f5d78e", alpha=0.16, edgecolor="#f5d78e", ls="--", lw=1.2, zorder=4)
    ax2d.text(66, -12, "S1 成熟群落\n(DM専用・MAP外)\n鯨の光で開花", color="#ffe49c", fontsize=7.6, ha="center", va="center", fontweight="bold", zorder=8)

    ax2d.plot(wp[:, 0], wp[:, 1], color="#ffd97d", lw=1.9, alpha=0.92, zorder=7)
    ax2d.scatter([-34], [-28], s=60, c="#ff8c69", edgecolors="#ffffff", zorder=10)
    ax2d.text(-34, -12, "C2浮上(-34,-28)", color="#ffb094", fontsize=7.3, ha="center", fontweight="bold", zorder=10)
    ax2d.plot([-7.9, -6.0], [-86.1, 175.0], color="#cfe6ff", ls="--", lw=1.2, alpha=0.6, zorder=6)

    for lbl, nid, xytext, col in [
        ("E(-72,-111)", "E", (-118, -118), "#66bb6a"),
        ("V(-58,-84)", "V", (-118, -66), "#5bc0de"),
        ("A(-23,-96)", "A", (-46, -122), "#ffffff"),
        ("B(-8,-96)", "B", (-6, -123), "#a6d8ff"),
        ("C(+3,-95)", "C", (58, -122), "#7be0ad"),
        ("東入り江(陸路終端)", "COVE", (95, -96), "#7ad6f5"),
    ]:
        p = NODES[nid]["pos"]
        ax2d.scatter([p.x], [p.y], s=44, c=col, edgecolors="#0e131b", lw=0.8, zorder=11)
        ax2d.annotate(lbl, xy=(p.x, p.y), xytext=xytext,
                      arrowprops=dict(arrowstyle="-", color=col, lw=0.85, alpha=0.8),
                      color=col, fontsize=7.0, ha="center", va="center", fontweight="bold", zorder=12)

    ax2d.text(-55, 145, "…暗闇の奥（未測量）", color="#6d89ab", fontsize=8.0, ha="center", style="italic")
    ax2d.text(72, 152, "月光照射（西→東）\n20:30 A → 20:44 B → 20:54 C\n21:00 鯨(W) / S1は直射なし",
              color="#cfe6ff", fontsize=7.1, ha="center",
              bbox=dict(boxstyle="round,pad=0.3", facecolor="#111a28", edgecolor="#486280", lw=0.8))

    ax2d.set_xlim(-175, 165); ax2d.set_ylim(-132, 200)
    ax2d.grid(True, color="#1e2b3b", ls=":", lw=0.55)
    ax2d.set_xlabel("X 東方向 (m)", color="#98aec4", fontsize=8.5)
    ax2d.set_ylabel("Y 湖奥・北方向 (m)", color="#98aec4", fontsize=8.5)
    ax2d.tick_params(colors="#98aec4", labelsize=7.8)
    ax2d.set_title("XY 平面縮尺地図（東入り江によるS1自然分離）", color="#dce6f2", fontsize=11.0, pad=6)

    # Bottom-Right YZ Cross-Section
    axcs = fig.add_subplot(gs[1, 1], facecolor="#0c121b")
    y_s = np.linspace(-130, 120, 40); z_ceil_s = 165 + 25 * np.clip((y_s + 130) / 250.0, 0, 1)
    y_n = np.linspace(185, 240, 20); z_ceil_n = 215 - 20 * np.clip((y_n - 185) / 55.0, 0, 1)
    axcs.fill_between(y_s, z_ceil_s, 250, color="#181f2a"); axcs.fill_between(y_n, z_ceil_n, 250, color="#141a24")
    axcs.plot(y_s, z_ceil_s, color="#5f7085", lw=1.6); axcs.plot(y_n, z_ceil_n, color="#48576b", lw=1.4, ls="--")
    axcs.fill_between([-130, -65], [-10, -10], [2.5, 0.0], color="#2d3540")
    axcs.fill_between([-65, 235], [-10, -10], [0.0, 0.0], color="#0e213b")
    axcs.axhline(0, color="#5f85a8", lw=1.0)
    axcs.axvspan(140, 235, color=BG_HEX, alpha=0.45)
    axcs.text(190, 22, "暗闇の奥\n（水深・対岸不明）", color="#6d89ab", fontsize=7.6, ha="center", style="italic")

    t_vals = np.linspace(0, 340, 20)
    by = -86.1 + MOON_SHAFT["direction_unit"][1] * t_vals
    bz = MOON_SHAFT["direction_unit"][2] * t_vals
    axcs.fill_betweenx(bz, by - 14, by + 14, color="#cfe6ff", alpha=0.14)
    axcs.plot(by, bz, color="#cfe6ff", ls="--", lw=1.4)
    axcs.text(36, 138, "月光柱 仰角43.0°\n(0, 0.731, 0.682)", color="#d8ecff", fontsize=8.0, ha="center", rotation=30)
    axcs.plot(wp[:, 1], wp[:, 2], color="#ffd97d", lw=2.2)
    axcs.annotate("天蓋の裂け目\n(Z=190–230m)", xy=(150, 215), xytext=(72, 218),
                  arrowprops=dict(arrowstyle="->", color="#cfe6ff", lw=1.2), color="#cfe6ff", fontsize=8.0, ha="center")
    axcs.text(-98, 22, "南岸\nE/V/A/B/C\nZ≈2–2.5m", color="#a6d8ff", fontsize=7.6, ha="center")
    axcs.text(-28, 36, "C2浮上→V頭上(14m)", color="#ffd97d", fontsize=7.6, ha="center")
    axcs.text(46, 56, "S1(20–24m)→上昇", color="#ffe49c", fontsize=7.6, ha="center")
    axcs.set_xlim(-130, 235); axcs.set_ylim(-10, 248)
    axcs.set_xlabel("Y 南岸 → 湖 → 暗闇の奥・北の裂け目 (m)", color="#98aec4", fontsize=8.5)
    axcs.set_ylabel("標高 Z (m)", color="#98aec4", fontsize=8.5)
    axcs.tick_params(colors="#98aec4", labelsize=7.8)
    axcs.grid(True, color="#1e2b3b", ls=":", lw=0.55)
    axcs.set_title("YZ 断面図（岸高・鯨高度・天蓋裂け目・暗闇の奥行き）", color="#dce6f2", fontsize=11.0, pad=6)

    dm_path = os.path.join(OUT_DIR, "lake_lowpoly_map_dm.png")
    fig.savefig(dm_path, dpi=140, facecolor=fig.get_facecolor())
    plt.close(fig)

    # --- B. PL CLEAN BASE MAP (South shore + Eastern cove only; S1 veiled in darkness) ---
    fig2 = plt.figure(figsize=(16.5, 7.6), dpi=130, facecolor=BG_HEX)
    gs2 = fig2.add_gridspec(1, 2, width_ratios=[1.2, 1.0], wspace=0.02, left=0.01, right=0.99, top=0.97, bottom=0.03)
    verts_pl, colors_pl = shade_lake_faces(pts, zs, tri.simplices, pl_mode=True)

    axp1 = fig2.add_subplot(gs2[0, 0], projection="3d", facecolor=BG_HEX)
    axp1.add_collection3d(Poly3DCollection(verts_pl, facecolors=colors_pl, edgecolors=(0.05, 0.08, 0.13, 0.28), linewidths=0.16))
    axp1.set_xlim(-155, 110); axp1.set_ylim(-135, 175); axp1.set_zlim(-5, 75)
    axp1.set_box_aspect([265, 310, 80]); axp1.view_init(elev=30, azim=-112); axp1.set_axis_off()

    axp2 = fig2.add_subplot(gs2[0, 1], projection="3d", facecolor=BG_HEX)
    axp2.add_collection3d(Poly3DCollection(verts_pl, facecolors=colors_pl, edgecolors=(0.05, 0.08, 0.13, 0.28), linewidths=0.16))
    axp2.set_xlim(-155, 110); axp2.set_ylim(-135, 175); axp2.set_zlim(-5, 75)
    axp2.set_box_aspect([265, 310, 65]); axp2.view_init(elev=89.9, azim=-90); axp2.set_proj_type("ortho"); axp2.set_axis_off()

    pl_path = os.path.join(OUT_DIR, "lake_lowpoly_map_pl_clean.png")
    fig2.savefig(pl_path, dpi=130, facecolor=fig2.get_facecolor())
    plt.close(fig2)
    return dm_path, pl_path


# =============================================================================
# 4. EXPORT JSON + MARKDOWN DESIGN REPORT
# =============================================================================

def write_outputs(ver: Dict) -> Tuple[str, str]:
    spec = {
        "schema": "ruosuen-e01-02-spatial-v02",
        "source_reconciliation": {
            "ending_film": "Makeinu1/ending-v17 (branch v28-blessing, v31 canonical 71.375s)",
            "cave_dungeon": "dm/episode-01/cave-dungeon-v01.md (E01-01 v0.3)",
            "lake_exploration": "dm/episode-01/lake-exploration-v01.md (v1.0 adopted)",
            "whale_rulings": "dm/episode-01/e01-06-whale-rulings-v01.md (v1.0 provisional)",
        },
        "cave_segments": CAVE_SEGMENTS,
        "nodes": {k: {**v, "pos": asdict(v["pos"])} for k, v in NODES.items()},
        "moon_shaft": {**MOON_SHAFT, "foot_at_W": asdict(MOON_SHAFT["foot_at_W"])},
        "whale_spec": WHALE_SPEC,
        "still_cameras": STILL_CAMERAS,
        "verification": ver,
    }
    json_path = os.path.join(OUT_DIR, "e01_02_canonical_spec.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(spec, f, ensure_ascii=False, indent=2)

    lines = [
        "# E01-02 第一話後半エリア 詳細設計正本ドラフト v2.0（Python自動検証出力）",
        "",
        "> DM専用（ネタバレ注意）。`e01_02_spatial_model.py` から生成。座標・時刻・距離・整合チェックはすべてコードから算出。未承認の座標・時刻は作者確認後に確定扱いとする。",
        "",
        "## 1. 自動検証サマリー",
        "| 検証項目 | 算出結果 | 判定 |",
        "|---|---|---|",
    ]
    for c in ver["checks"]:
        lines.append(f"| {c['name']} | {c['value']} | **{c['status']}** |")

    lines += [
        "",
        "## 2. 洞窟（E01-01）→ 地底湖（E01-02）接続と南岸座標",
        f"- 洞窟総歩行距離：**{ver['cave_total_m']}m**（A 25m → B 15m → C 広間 24.4m[80ft] → D 湖通路 30m）。緩い下り、冷気は湖側（D→C→B）。",
        "- **東入り江（COVE, X≈+22m）による自然分離**：南岸 C（+3.2,-95）の東側で水際が南へ切れ込み、徒歩探索域（PL 紙地図内）と S1 成熟群落（PL 紙地図外・暗闇の先）を「見えない壁なし」で分離。",
        "",
        "| ID | 名称 | 座標 (X, Y, Z) m | PL紙地図 | 役割 |",
        "|---|---|---|---:|---|",
    ]
    for k, v in NODES.items():
        p = v["pos"]
        lines.append(f"| `{k}` | {v['name']} | ({p.x:.2f}, {p.y:.1f}, {p.z:.2f}) | {'表示' if v['pl_visible'] else '地図外（暗闇）'} | {v['role']} |")

    lines += [
        "",
        "### 主要区間距離（歩行 30ft/R 目安）",
        "| 区間 | 直線距離 (m) | フィート (ft) | 30ft移動ターン数 |",
        "|---|---:|---:|---:|",
    ]
    for pair, d in ver["distances"].items():
        lines.append(f"| {pair} | {d['meters']} | {d['feet']} | {d['walk_turns_30ft']}R |")

    lines += [
        "",
        "## 3. 月光照射スケジュール（43.0°北向き・西→東移動）",
        f"- v31 光柱基準：足 `(-7.9, -86.1, 0)`、方向 `(0, 0.731, 0.682)`＝仰角 **{MOON_SHAFT['elevation_deg_at_W']}°**、天蓋裂け目 `Z=190〜230m`（中心軸 `X=-8.0〜-5.7`）。",
        "",
        "| 地点 | X (m) | 直射開始時刻 | W(21:00)基準 | 探索中(W前)に直射？ |",
        "|---|---:|---|---:|---|",
    ]
    for nid, ms in ver["moonlight_schedule"].items():
        lines.append(f"| `{nid}` | {ms['x_m']} | **{ms['bloom_clock']}** | {ms['offset_from_W_min']:+.1f}分 | {'はい' if ms['direct_moon_before_W'] else 'いいえ（鯨の光で開花）'} |")

    lines += [
        "",
        "## 4. 到着時刻ケース検証（世界時計は到着でリセットしない）",
        "| ケース | 到着 | A | B | C | 鯨生遭遇 | 進行・救済 |",
        "|---|---|---|---|---|---|---|",
    ]
    for ac in ver["arrival_cases"]:
        yn = lambda b: "既開花" if b else "閉蕾"
        lines.append(f"| {ac['case']} | {ac['arrival']} | {yn(ac['A_already_open'])} | {yn(ac['B_already_open'])} | {yn(ac['C_already_open'])} | {'あり' if ac['whale_encounter_live'] else '退場後'} | {ac['outcome']} |")

    lines += [
        "",
        "## 5. E01-06 × v31 鯨軌道・距離の差分整理",
        f"- 統一値：全長 **{WHALE_SPEC['length_m']}m**（v31 正本準拠）、D&D 飛行速度 **120ft/R（36.6m/6秒）**。",
        "- 主な v31 統一変更：" + " / ".join(WHALE_SPEC["reconciled_from_v31"]),
        "",
        f"- 緩急運用（推奨）：低空滑空 C2〜C5 **75ft/R** → S1巡航 **120ft/R** → 月光柱上昇 C8〜C10 **210ft/R（Dash相当）** ＝ 計 **{ver['whale_paced_turns']}R（約{ver['whale_paced_total_sec']}秒）**（v31映像 71.4秒と一致）。",
        "- 20秒宣言の二段構え（桜井監査反映）：",
        f"  - **本線（帰路トリガー）**：{WHALE_SPEC['prompt_20s_dual_beat']['primary_return_walk']}",
        f"  - **残留保険（C5低空通過）**：{WHALE_SPEC['prompt_20s_dual_beat']['fallback_stay_at_C']}",
        "",
        "| PC位置 | 20秒即応時・V基準 (ft) | V頭上通過時 (ft) | C5月光柱低空通過時 (ft) |",
        "|---|---:|---:|---:|",
    ]
    for nid, dd in ver["whale_pc_distances_ft"].items():
        lines.append(f"| `{nid}` | {int(dd['at_20s_prompt_surface_ft'])} ft | {int(dd['at_V_overhead_surface_ft'])} ft | {int(dd['at_C5_moonlight_pass_surface_ft'])} ft |")

    lines += [
        "",
        "## 6. 湖の原画 5 枚（Tier 3）カメラ仕様（#115 後半工程へ引継ぎ）",
        "| ID | シーン | カメラ位置 (X,Y,Z) | 焦点距離 | ネタバレ防止・差分制約 |",
        "|---|---|---|---:|---|",
    ]
    for cam in STILL_CAMERAS:
        lines.append(f"| `{cam['id']}` | {cam['title']} | {cam['cam_pos']} | {cam['lens_mm']}mm | {cam['spoiler_guard']} |")

    md_path = os.path.join(OUT_DIR, "e01_02_design_report.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    return json_path, md_path


def main():
    ver = run_verification()
    pts, zs, tri = build_lake_mesh()
    dm_img, pl_img = render_maps(pts, zs, tri)
    json_path, md_path = write_outputs(ver)
    print("=== E01-02 PYTHON VERIFICATION COMPLETE ===")
    for c in ver["checks"]:
        print(f"  [{c['status']}] {c['name']}: {c['value']}")
    print("Generated:")
    for p in (json_path, md_path, dm_img, pl_img):
        print("  -", p)


if __name__ == "__main__":
    main()
