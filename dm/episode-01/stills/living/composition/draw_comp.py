"""Composition overlay diagrams for living stills.

Usage: python3 draw_comp.py <scene-id> [...]
Draws bands, thirds, moving-object zones, paths and the brightness order
over the existing r01 painting (darkened), plus a 480x270 grayscale check.
All coordinates are fractions of the 16:9 frame.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageOps

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]  # dm/episode-01/stills
FONT = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
W, H = 1920, 1080

C = {
    "band": (0, 0, 0, 120), "third": (255, 255, 255, 90),
    "constant": (90, 200, 255, 255), "sometimes": (255, 200, 80, 255),
    "event": (255, 90, 90, 255), "keep": (180, 255, 160, 255),
    "rank": (255, 255, 255, 255),
}


def P(x, y):
    return (int(x * W), int(y * H))


def font(size):
    return ImageFont.truetype(FONT, size)


def label(d, xy, text, color, size=30, anchor="la"):
    d.text(P(*xy), text, font=font(size), fill=color, anchor=anchor,
           stroke_width=3, stroke_fill=(0, 0, 0, 255))


def draw(scene):
    s = SCENES[scene]
    base = Image.open(ROOT / "projection" / f"E01-ST-{s['base']}-r01.webp").convert("RGB")
    base = base.resize((W, H))
    under = ImageEnhance.Brightness(base).enhance(0.55).convert("RGBA")
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    # bands
    d.rectangle([P(0, 0.78), P(1, 1)], fill=C["band"])
    d.rectangle([P(0, 0), P(1, 0.18)], fill=(0, 0, 0, 60))
    label(d, (0.01, 0.80), "下の帯 22%：暗く・細部少なく・手前に家具を置かない（字幕／カード／立ち絵の腰）", C["rank"], 26)
    label(d, (0.01, 0.01), "上の帯：静か（動く物を置かない）", C["rank"], 26)
    for f in (1 / 3, 2 / 3):
        d.line([P(f, 0), P(f, 1)], fill=C["third"], width=2)
        d.line([P(0, f), P(1, f)], fill=C["third"], width=2)
    for kind, (x0, y0, x1, y1), text in s.get("zones", []):
        d.rectangle([P(x0, y0), P(x1, y1)], outline=C[kind], width=5)
        label(d, (x0 + 0.005, y0 + 0.005), text, C[kind], 24)
    for kind, pts, text, at in s.get("paths", []):
        d.line([P(*p) for p in pts], fill=C[kind], width=7)
        ex, ey = pts[-1]
        d.ellipse([P(ex - 0.008, ey - 0.014), P(ex + 0.008, ey + 0.014)], fill=C[kind])
        label(d, at, text, C[kind], 24)
    for n, (x, y) in enumerate(s.get("ranks", []), 1):
        d.ellipse([P(x - 0.022, y - 0.039), P(x + 0.022, y + 0.039)], outline=C["rank"], width=5)
        label(d, (x, y), str(n), C["rank"], 44, "mm")
    label(d, (0.99, 0.95), s["title"], C["rank"], 30, "ra")
    out = Image.alpha_composite(under, ov).convert("RGB")
    out.save(HERE / f"{scene}-composition.webp", quality=85)
    g = ImageOps.grayscale(base.resize((480, 270), Image.LANCZOS))
    g.save(HERE / f"{scene}-gray480-current.webp", quality=85)


# kind: constant=常に / sometimes=時々 / event=事件のときだけ / keep=空けておく所
SCENES = {
    "023": {
        "base": "023", "title": "023 大空洞：構図案 v1（下絵は r01）",
        "zones": [
            ("constant", (0.30, 0.22, 0.47, 0.52), "浮羽（3枚翼・回転）"),
            ("keep", (0.05, 0.40, 0.55, 0.60), "TREE 床版（左から張り出す・斜材なし）"),
            ("constant", (0.58, 0.18, 0.98, 0.36), "霞の流れ（ページ側）"),
            ("keep", (0.56, 0.42, 0.995, 0.76), "船の道（空けて描く）"),
        ],
        "paths": [
            ("event", [(1.00, 0.58), (0.80, 0.60), (0.62, 0.66)], "事件：近い船が右から入り、奥へ曲がって去る", (0.60, 0.70)),
            ("constant", [(0.98, 0.45), (0.70, 0.44)], "常に：遠い小舟がゆっくり横切る", (0.66, 0.38)),
        ],
        "ranks": [(0.70, 0.30), (0.18, 0.47), (0.92, 0.52)],
    },
    "003": {
        "base": "003", "title": "003 降下：構図案 v1（下絵は r01）",
        "zones": [
            ("constant", (0.24, 0.17, 0.76, 0.62), "手前の岩壁（縦長の帯を上へ流す）"),
            ("event", (0.04, 0.12, 0.17, 0.74), "釣合錘の溝"),
            ("keep", (0.24, 0.48, 0.46, 0.80), "乗客2人（離して・背中）"),
            ("sometimes", (0.56, 0.46, 0.70, 0.80), "機関士"),
            ("sometimes", (0.70, 0.62, 0.80, 0.78), "魔石屑の箱"),
            ("constant", (0.81, 0.46, 0.99, 0.78), "巻胴・歯車（回転）"),
        ],
        "paths": [
            ("event", [(0.105, 0.95), (0.105, 0.16)], "事件：釣合錘が上へすれ違う", (0.02, 0.76)),
            ("sometimes", [(0.75, 0.66), (0.63, 0.60), (0.83, 0.70)], "時々：箱→炉へ投入", (0.56, 0.40)),
        ],
        "ranks": [(0.50, 0.09), (0.20, 0.30), (0.765, 0.56)],
    },
}

if __name__ == "__main__":
    for sid in sys.argv[1:] or SCENES:
        draw(sid)
        print("wrote", sid)
