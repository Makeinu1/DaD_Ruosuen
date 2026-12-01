"""v16 assemble: the rendered cuts (render_v16 --out DIR: DIR/S1/0000.png ...) into one film, with the sound we
have so far (the whale's voice, once, in S8). Frames rendered every N are held for N frames, so a sparse pass
still plays at its true length (gate D judges motion - render every 1 for that).

  blender -b --factory-startup --python assemble_v16.py -- --src DIR --out film.mp4 [--every 1] [--voice A]
        [--voice-at 58.4] [--music track.wav] [--width 1280]
"""
import argparse
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE / 'audio'))
import v16_cuts as vc            # noqa: E402

FPS = 24
_s8 = vc.CUTS['S8']
VOICE_AT = _s8[0] + (103.16 - _s8[2]) - 1.26   # film s: 1.26 s before the tail's stroke (path 103.16) - the voice
                                 # rises through the ring and turns as the snow fills the frame (gate D: 58.4 for 59.66)


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--every', type=int, default=1); ap.add_argument('--width', type=int, default=1280)
    ap.add_argument('--voice', default='B')   # author 2026-12-01: B (lower, longer, more body)
    ap.add_argument('--voice-at', type=float, default=VOICE_AT)
    ap.add_argument('--music', default=''); ap.add_argument('--ffmpeg', default='ffmpeg')
    ap.add_argument('--no-sfx', action='store_true'); ap.add_argument('--allow-mixed', action='store_true')
    a = ap.parse_args(argv)
    src = Path(a.src); out = Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)
    cuts = sorted(vc.CUTS, key=lambda c: vc.CUTS[c][0])
    import check_v16                       # gate D: frames of two versions in one cut (S6's seam) - refuse them
    check_v16.check_stamps(src)
    bad = [o for o in check_v16.OUT if o[0] == 'FAIL']
    for o in check_v16.OUT:
        print(*o, flush=True)
    if bad and not a.allow_mixed:
        raise SystemExit('mixed versions in a cut (see above) - render the cut again in one pass, or --allow-mixed')
    lst = out.with_suffix('.txt'); lines = []; last = None; film = 0.0
    for c in cuts:
        s0, s1 = vc.CUTS[c][:2]
        n = int(round((s1 - s0) * FPS))
        for k in range(0, n, a.every):
            p = src / c / f'{k:04d}.png'
            if p.exists():
                last = p
            if last is None:
                continue
            lines.append(f"file '{last.as_posix()}'\nduration {min(a.every, n - k) / FPS:.6f}")
        film = s1
    lines.append(f"file '{last.as_posix()}'")              # the concat demuxer drops the last entry's duration
    lst.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    cmd = [a.ffmpeg, '-y', '-f', 'concat', '-safe', '0', '-i', str(lst)]
    fl = []; tags = []
    def add(path, chain, tag):
        cmd.extend(['-i', str(path)]); fl.append(f'[{len(tags) + 1}:a]{chain}[{tag}]'); tags.append(f'[{tag}]')
    if a.voice:
        import whale_voice_v16 as wv
        wav = out.parent / f'whale_{a.voice}.wav'
        wv.write(wav, wv.render(wv.voice(**wv.VARIANTS[a.voice])))
        ms = int(a.voice_at * 1000); add(wav, f'adelay={ms}|{ms},volume=0.9', 'v')
    if not a.no_sfx:
        import sfx_v16
        bed = out.parent / 'sfx_bed.wav'; sfx_v16.wv.write(bed, sfx_v16.bed()); add(bed, 'volume=0.8', 's')
    if a.music:
        add(a.music, 'volume=1.0', 'm')
    vf = f'fps={FPS},scale={a.width}:-2:flags=lanczos,format=yuv420p'
    if fl:
        fl.append(f'{"".join(tags)}amix=inputs={len(tags)}:normalize=0,apad,atrim=0:{film:.3f}[a]')
        cmd += ['-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k']
    cmd += ['-vf', vf, '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-t', f'{film:.3f}', str(out)]
    print(' '.join(cmd), flush=True)
    subprocess.run(cmd, check=True)
    print('DONE', out, f'{film:.1f}s', flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
