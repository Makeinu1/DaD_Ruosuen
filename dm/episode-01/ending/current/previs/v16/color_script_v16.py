"""v16 colour script (stage 2 of the 200-point plan): one column per cut - background, key light, accent, and the
film's brightness / warmth curve. The numbers here are the targets the look stages (3-5) and the grade aim for.

  python3 color_script_v16.py  -> color_script_v16.png (and .webp)

Rules the script encodes:
  * the film starts cold and dark; the first warm colour is the whale kindling in the moonlight (S5), the first
    pink is the bloom (S7); the climax (S8) is the brightest, warmest, most saturated moment
  * the moon stays the one cool silver light all through; the whale's warmth is given back to it in S11
  * the end (S12) is cool again but not where it started: higher in value, with pink left in the snow
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
# cut, film s, background, key, accent, value 0..1 (mean scene brightness target), warmth -1..1, note
CS = [
    ('S1', 0.0, '#07090f', '#8ea7bf', '#c9d8e6', 0.10, -0.8, '地の底。月の柱と光る水だけ'),
    ('S2', 6.0, '#05070b', '#6f879d', '#aebfcf', 0.07, -0.8, '黒い水、背が銀を割る'),
    ('S3', 10.0, '#06080d', '#7d95ab', '#d7e2ec', 0.09, -0.7, '巨大な影、レンズの水滴だけが光る'),
    ('S4', 25.5, '#0a0d14', '#9fb6cb', '#3a4656', 0.16, -0.6, '影の鯨が銀の柱へ向かう'),
    ('S5', 30.5, '#0b0e15', '#a9bfd3', '#fff0d8', 0.22, 0.1, '月に触れ、初めての暖色が灯る'),
    ('S6', 40.5, '#0d0f12', '#fff0d8', '#b8c9a8', 0.26, 0.4, '暖かい光が蕾の野を渡る'),
    ('S7', 46.5, '#0c0d10', '#ffeede', '#f3c4cf', 0.24, 0.5, '開花、初めての桜色'),
    ('S8', 56.5, '#11121a', '#fff3e2', '#f2c46a', 0.42, 0.7, '頂点: 白く温かい鯨・舞う花吹雪・金の脈'),
    ('S9', 69.5, '#0c0f17', '#b4c8da', '#f6d3da', 0.28, 0.2, '引き: 銀の柱と小さく温かい鯨'),
    ('S10', 75.5, '#0a1020', '#c8d6e6', '#f8dbe1', 0.30, 0.1, '見上げ: 逆光の花びらの筒、その先の夜空'),
    ('S11', 80.5, '#070b16', '#e6eef6', '#fff2df', 0.26, -0.2, '月へ帰り、暖かさを月に返す'),
    ('S12', 88.5, '#090d16', '#a8bccf', '#f0d4dc', 0.18, -0.4, '余韻: 冷たい夜、雪に桜色が残る'),
]
END = 97.5


def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def main():
    W, H = 1800, 760
    im = Image.new('RGB', (W, H), (18, 18, 20)); d = ImageDraw.Draw(im)
    fnt = ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 15)
    big = ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 20)
    x0, x1, top = 20, W - 20, 50
    d.text((x0, 14), 'エンディング『空に降る雪』 色の設計図 v16（幅＝尺）', fill=(230, 230, 230), font=big)
    sx = lambda t: x0 + (x1 - x0) * t / END
    for i, (cut, t0, bg, key, acc, val, warm, note) in enumerate(CS):
        t1 = CS[i + 1][1] if i + 1 < len(CS) else END
        a, b = int(sx(t0)), int(sx(t1)) - 2
        # the frame: background with the key light as a soft vertical glow and the accent as a spot
        h = 300
        for y in range(h):
            for_k = max(0.0, 1 - abs(y - h * 0.45) / (h * 0.45)) * val * 1.6
            c = tuple(int(rgb(bg)[j] * (1 - min(1, for_k)) + rgb(key)[j] * min(1, for_k)) for j in range(3))
            d.line([(a, top + y), (b, top + y)], fill=c)
        cx, cy, r = (a + b) // 2, top + int(h * 0.45), max(4, int((b - a) * 0.12))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgb(acc))
        d.text((a + 4, top + 4), cut, fill=(240, 240, 240), font=fnt)
        # swatches
        for k, col in enumerate((bg, key, acc)):
            d.rectangle([a, top + h + 8 + k * 26, b, top + h + 30 + k * 26], fill=rgb(col))
        # note, wrapped by characters
        n = max(1, (b - a) // 15); lines = [note[j:j + n] for j in range(0, len(note), n)]
        for k, ln in enumerate(lines[:6]):
            d.text((a + 2, top + h + 96 + k * 18), ln, fill=(210, 210, 210), font=fnt)
    # curves: value (white) and warmth (orange above / blue below the mid line)
    cy0, ch = 640, 90
    d.line([(x0, cy0), (x1, cy0)], fill=(70, 70, 70))
    pv, pw = [], []
    for i, (cut, t0, *_rest) in enumerate(CS):
        t1 = CS[i + 1][1] if i + 1 < len(CS) else END
        xm = sx((t0 + t1) / 2); val, warm = _rest[3], _rest[4]
        pv.append((xm, cy0 + ch / 2 - val * ch * 2)); pw.append((xm, cy0 - warm * ch / 2))
    d.line(pv, fill=(240, 240, 240), width=3); d.line(pw, fill=(240, 150, 70), width=3)
    d.text((x0, cy0 + ch / 2 + 8), '白線＝画面の明るさ（目標）  橙線＝暖かさ（上が暖色、下が寒色）', fill=(200, 200, 200), font=fnt)
    im.save(HERE / 'color_script_v16.png'); im.save(HERE / 'color_script_v16.webp', quality=88)


if __name__ == '__main__':
    main()
