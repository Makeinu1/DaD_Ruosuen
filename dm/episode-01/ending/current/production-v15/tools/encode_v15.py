"""v15 encoder as run on the VideoStudio PC: concat the cuts' even frames at 12 fps -> 24 fps with a fade in/out,
two-pass x264 at 950k. A cut rendered at every frame plays at 24 fps.
  python encode_v15.py "<default label>,C3=d3L,C8=c8d" out.mp4      (per-cut labels after the default)"""
import subprocess, glob, os, sys
ROOT = r"C:\VideoStudio\projects\ruosuen"; ff = r"C:\ffmpeg\bin\ffmpeg.exe"
tag = sys.argv[1]; out = sys.argv[2]
parts = tag.split(","); deft = parts[0]; TAGS = {k: v for k, v in (x.split("=") for x in parts[1:])}
tag = deft + "_mix" if TAGS else deft
cuts = ['C1', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11']
lst = ROOT + r"\renders\v15_" + tag + "_list.txt"; n = 0
with open(lst, 'w') as f:
    for c in cuts:
        fr = sorted(glob.glob(ROOT + rf"\renders\v15_{c}_{TAGS.get(c, deft)}\beauty\*.png"))
        k = [int(os.path.basename(p)[:4]) for p in fr]
        step = (k[1] - k[0]) if len(k) > 1 else 2          # every frame (24 fps) or every 2nd (12 fps)
        for p in fr:
            f.write("file '" + p.replace('\\', '/') + f"'\nduration {step / 24.0:.7f}\n"); n += step
    f.write("file '" + p.replace('\\', '/') + "'\n")
dur = n / 24.0
vf = f"fps=24,format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st={dur-1.0:.2f}:d=1.0"
base = [ff, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-b:v', '950k']
os.chdir(ROOT + r"\renders")
r1 = subprocess.run(base + ['-pass', '1', '-an', '-f', 'mp4', 'NUL'], capture_output=True, text=True)
r2 = subprocess.run(base + ['-pass', '2', '-movflags', '+faststart', out], capture_output=True, text=True)
print('frames', n, 'dur', dur, 'size', os.path.getsize(out) if os.path.exists(out) else None, r1.stderr[-300:], r2.stderr[-300:])
