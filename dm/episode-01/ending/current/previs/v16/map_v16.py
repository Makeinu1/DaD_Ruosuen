"""v16 map (gate D review, step 2): the whale's one route seen from above and from the side, where each cut's camera
stands and which way the whale crosses its screen, the path time no camera sees, the moon's light - so the film's
screen direction and the moon can be decided on one sheet.   python3 map_v16.py OUT.png"""
import sys, math
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import v16_cuts as vc            # noqa: E402
import check_v16 as ck           # noqa: E402
vr, w = vc.vr, vc.w
for f in ('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',):
    if Path(f).exists():
        fm.fontManager.addfont(f); plt.rcParams['font.family'] = fm.FontProperties(fname=f).get_name()

COL = {'S1': '#4c72b0', 'S2': '#4c72b0', 'S3': '#dd8452', 'S4': '#55a868', 'S5': '#55a868', 'S6': '#c44e52',
       'S7': '#c44e52', 'S8': '#8172b3', 'S9': '#937860', 'S10': '#da8bc3', 'S11': '#da8bc3', 'S12': '#da8bc3', 'S13': '#8c8c8c'}


def main(out):
    T = np.arange(0.0, 168.0, 0.25); P = np.array([vr.frame(t)[0] for t in T])
    fig, (ax, bx) = plt.subplots(1, 2, figsize=(19, 9.5), gridspec_kw=dict(width_ratios=[1.25, 1]))
    sx = np.array([s[0] for s in w.SHORE]); sy = np.array([s[1] for s in w.SHORE])
    ax.plot(sx, sy, color='#999', lw=1, ls='--'); ax.text(sx[0], sy[0] + 4, '岸（冒険者の側）', color='#777', fontsize=9)
    ax.plot(P[:, 0], P[:, 1], color='#ccc', lw=1.2, zorder=1)
    for t in range(0, 168, 10):
        p = vr.frame(float(t))[0]; ax.plot(*p[:2], 'k.', ms=3); ax.text(p[0] + 2, p[1] + 2, f'{t}', fontsize=7, color='#666')
    names = ck.order()
    for c in names:
        s0, s1, t0 = vc.CUTS[c][:3]; t1 = t0 + (s1 - s0)
        tt = np.arange(t0, t1, 0.25); Q = np.array([vr.frame(t)[0] for t in tt])
        ax.plot(Q[:, 0], Q[:, 1], color=COL[c], lw=4, zorder=3, solid_capstyle='round')
        bx.plot(Q[:, 1], Q[:, 2], color=COL[c], lw=4, zorder=3)
        tm = t0 + (s1 - s0) / 2; p, f, lens = vc.CUTS[c][4](tm); f = vc.unit(f)
        ax.plot(p[0], p[1], 'o', color=COL[c], ms=7, mec='k', zorder=4)
        hf = math.atan(18.0 / lens); L = 22
        for sgn in (-1, 1):
            a = math.atan2(f[1], f[0]) + sgn * hf
            ax.plot([p[0], p[0] + L * math.cos(a)], [p[1], p[1] + L * math.sin(a)], color=COL[c], lw=0.8)
        st = ck.state(c, tm); arrow = ''
        if st['sx'] is not None and st['on']:
            arrow = '←' if st['sx'] < -0.02 else ('→' if st['sx'] > 0.02 else '・')
        ax.annotate(f'{c} {arrow}', (p[0], p[1]), xytext=(6, -12), textcoords='offset points', fontsize=10,
                    color=COL[c], weight='bold')
        bx.annotate(c, (Q[len(Q) // 2, 1], Q[len(Q) // 2, 2]), xytext=(5, 5), textcoords='offset points', fontsize=9, color=COL[c])
    # unseen path time across cuts
    for A, B in zip(names, names[1:]):
        ta, tb = ck.t_out(A), ck.t_in(B)
        if tb - ta > 0.5:
            tt = np.arange(ta, tb, 0.25); Q = np.array([vr.frame(t)[0] for t in tt])
            ax.plot(Q[:, 0], Q[:, 1], color='#e00', lw=1.5, ls=':', zorder=2)
            bx.plot(Q[:, 1], Q[:, 2], color='#e00', lw=1.5, ls=':', zorder=2)
            m = Q[len(Q) // 2]; ax.text(m[0], m[1], f'見えない{tb - ta:.0f}秒', color='#e00', fontsize=8)
    # the moon: the beam's direction, and the disc as built
    md = np.asarray(w.MOON_DIR, float); foot = np.array([-7.9, -86.1, 0.0])
    ax.plot(*foot[:2], marker='*', color='#d4b000', ms=16, mec='k'); ax.text(foot[0] + 3, foot[1] - 8, '月光の柱の足元', fontsize=9)
    ax.annotate('', xy=(foot[0] + md[0] * 120, foot[1] + md[1] * 120), xytext=tuple(foot[:2]),
                arrowprops=dict(arrowstyle='->', color='#d4b000', lw=2))
    ax.text(foot[0] + 2, foot[1] + 60, '月の方角（光の柱）\n北・仰角43°', color='#a08000', fontsize=9)
    ax.plot(vc.MOON_P[0], vc.MOON_P[1], 'o', color='#ffe680', ms=14, mec='#a08000')
    ax.text(vc.MOON_P[0] + 6, vc.MOON_P[1], '今の月の円板\n（高さ255m、経路の終点の上）', fontsize=9, color='#a08000')
    ex = vr.frame(158.0); ax.annotate('', xy=tuple((ex[0] + ex[1] * 60)[:2]), xytext=tuple(ex[0][:2]),
                                      arrowprops=dict(arrowstyle='->', color='#da8bc3', lw=2))
    ax.text(*(ex[0] + ex[1] * 60)[:2], ' 鯨の出ていく向き\n （月の方角から43°ずれ）', fontsize=9, color='#a0407a')
    pc = vc.PC; ax.plot(pc[0], pc[1], 'k^', ms=9); ax.text(pc[0] - 30, pc[1] - 10, '冒険者', fontsize=9)
    ax.set_aspect('equal'); ax.grid(alpha=0.2); ax.set_xlabel('x（東） m'); ax.set_ylabel('y（北） m')
    ax.set_title('上から見た鯨の経路とカメラ（矢印＝画面上の鯨の進む向き、赤点線＝どのカメラも見ていない経路）', fontsize=11)
    # side view: the beam and the climb
    yy = np.linspace(-90, 260, 2)
    bx.plot(P[:, 1], P[:, 2], color='#ccc', lw=1.2, zorder=1)
    bx.plot(yy, (yy - foot[1]) * md[2] / md[1], color='#d4b000', lw=8, alpha=0.25, label='月光の柱（月の方角）')
    bx.axhline(w.RIM_Z if hasattr(w, 'RIM_Z') else 190, color='#999', ls='--', lw=1); bx.text(-90, 193, '天井（裂け目）', fontsize=9, color='#777')
    bx.plot(vc.MOON_P[1], vc.MOON_P[2], 'o', color='#ffe680', ms=14, mec='#a08000'); bx.text(vc.MOON_P[1] + 5, vc.MOON_P[2], '今の月', fontsize=9)
    bx.set_aspect('equal'); bx.grid(alpha=0.2); bx.set_xlabel('y（北） m'); bx.set_ylabel('高さ m')
    bx.set_title('横から見た上昇（北が右）', fontsize=11); bx.legend(loc='upper left', fontsize=9)
    fig.tight_layout(); fig.savefig(out, dpi=110); print('wrote', out)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'map_v16.png')


def route_compare(out):
    """v15's route (grey) and v16_route (by path time): the straight crossing and the turn at the surface, the loop
    and the climb up the moon's column"""
    import v16_route as nr
    import v15_route as orr
    fig, (ax, bx) = plt.subplots(1, 2, figsize=(19, 9.5), gridspec_kw=dict(width_ratios=[1.25, 1]))
    T0 = np.arange(0, orr.PATH.tau_end, 0.25); P0 = orr.PATH.pos(T0)
    T1 = np.arange(0, nr.PATH.tau_end, 0.25); P1 = nr.PATH.pos(T1)
    ax.plot(P0[:, 0], P0[:, 1], color='#bbb', lw=2, label='いまの経路（v15）')
    sc = ax.scatter(P1[:, 0], P1[:, 1], c=T1, cmap='viridis', s=4, label='新しい経路（v16）')
    bx.plot(P0[:, 1], P0[:, 2], color='#bbb', lw=2); bx.scatter(P1[:, 1], P1[:, 2], c=T1, cmap='viridis', s=4)
    for t in range(0, int(nr.PATH.tau_end), 10):
        p = nr.PATH.pos(float(t)); ax.text(p[0] + 2, p[1] + 2, f'{t}', fontsize=8)
        if p[2] > 30:
            bx.text(p[1] + 3, p[2], f'{t}', fontsize=8)
    sx = np.array([s[0] for s in w.SHORE]); sy = np.array([s[1] for s in w.SHORE]); ax.plot(sx, sy, color='#999', ls='--', lw=1)
    foot = nr.BEAM_FOOT; md = nr.MOON_DIR
    yy = np.linspace(-90, 380, 2); bx.plot(yy, (yy - foot[1]) * md[2] / md[1], color='#d4b000', lw=10, alpha=0.25, label='月光の柱（この先に月）')
    ax.plot([foot[0], foot[0]], [foot[1], 150], color='#d4b000', lw=10, alpha=0.25)
    ax.plot(*foot[:2], marker='*', color='#d4b000', ms=16, mec='k')
    pc = vc.PC; ax.plot(pc[0], pc[1], 'k^', ms=9); ax.text(pc[0] - 30, pc[1] - 10, '冒険者', fontsize=9)
    ax.text(-20, 15, '月光の柱（上から見た帯）', color='#a08000', fontsize=9, rotation=90)
    ax.annotate('最初：まっすぐ湖の下を渡り、\n水面で背を出しながら冒険者へ向き直る', (-50, -12), xytext=(-190, 40), fontsize=9,
                arrowprops=dict(arrowstyle='->', color='#555'))
    ax.annotate('最後：左回りの輪で冒険者の頭上を\n高く通り、南から柱に入って昇る', (-56, -86), xytext=(-200, -140), fontsize=9,
                arrowprops=dict(arrowstyle='->', color='#555'))
    bx.axhline(190, color='#999', ls='--', lw=1); bx.text(-90, 194, '天井（裂け目）', fontsize=9, color='#777')
    bx.annotate('柱の軸に沿って月へ\n（どのカメラからも月の円に吸い込まれる）', (250, 310), xytext=(20, 360), fontsize=9,
                arrowprops=dict(arrowstyle='->', color='#555'))
    ax.set_aspect('equal'); ax.grid(alpha=0.2); ax.legend(loc='upper right'); ax.set_title('上から見た経路：いま（灰）と新しい経路（色＝経路の時刻）')
    bx.set_aspect('equal'); bx.grid(alpha=0.2); bx.legend(loc='upper left'); bx.set_title('横から見た上昇（北が右）')
    fig.colorbar(sc, ax=ax, shrink=0.6, label='経路の時刻（秒）')
    fig.tight_layout(); fig.savefig(out, dpi=110); print('wrote', out)
