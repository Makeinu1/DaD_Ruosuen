"""v15 C3 (2026-11-30, approved addition): water drops on the lens as the whale passes overhead.

The water still running off its body falls on the players; a few drops hit the lens at the pass and stay through
the look-back, sliding a little. Each drop is a tiny inverted lens: inside it the picture is seen upside down and
small, softened, with a darker rim and one specular glint, faded at the edge.

Runs with any Python that has numpy (Blender's works); PNG in/out through ffmpeg pipes.
  python lens_drops.py <beauty dir> <out dir> <first frame> [--n 7] [--seed 5] [--ffmpeg path]
Frames before <first frame> are copied unchanged.
"""
import argparse, os, shutil, subprocess
import numpy as np


def size_of(ff, path):
    r = subprocess.run([ff, '-i', path], capture_output=True, text=True)
    import re
    m = re.search(r', (\d{2,5})x(\d{2,5})', r.stderr)
    return int(m.group(1)), int(m.group(2))


def load(ff, path, w, h):
    raw = subprocess.run([ff, '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3).astype(np.float32) / 255.0


def save(ff, path, img):
    h, w = img.shape[:2]
    data = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()
    subprocess.run([ff, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-i', '-', path],
                   input=data, check=True)


def blur3(a):
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge')
    return sum(p[i:i + a.shape[0], j:j + a.shape[1]] for i in range(3) for j in range(3)) / 9.0


def drops(n, seed, w, h, k0):
    g = np.random.default_rng(seed)
    out = []
    for i in range(n):
        r = w * g.uniform(0.008, 0.022) * (1.6 if i == 0 else 1.0)          # one bigger drop
        out.append(dict(x=g.uniform(0.12, 0.88) * w, y=g.uniform(0.10, 0.70) * h, r=r,
                        k=k0 + int(g.integers(0, 10)), vy=g.uniform(0.0, 0.25) * (r / (0.015 * w)),
                        e=g.uniform(1.0, 1.25)))
    return out


def apply(img, src_soft, D, k):
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    out = img.copy()
    for d in D:
        age = k - d['k']
        if age < 0:
            continue
        cx = d['x']; cy = d['y'] + d['vy'] * max(0, age - 6)              # slides once it has settled
        rx = d['r']; ry = d['r'] * d['e']
        grow = min(1.0, (age + 1) / 2.0)                                   # spreads over 2 frames on impact
        rx *= grow; ry *= grow
        x0, x1 = int(max(0, cx - rx - 2)), int(min(w, cx + rx + 3))
        y0, y1 = int(max(0, cy - ry - 2)), int(min(h, cy + ry + 3))
        if x1 <= x0 or y1 <= y0:
            continue
        X = xx[y0:y1, x0:x1]; Y = yy[y0:y1, x0:x1]
        u = (X - cx) / rx; v = (Y - cy) / ry; q = np.sqrt(u * u + v * v)
        inside = q < 1.0
        # the drop sees a wide patch of the scene, inverted and small
        sx = np.clip(cx - u * rx * 4.0, 0, w - 1).astype(int); sy = np.clip(cy - v * ry * 4.0, 0, h - 1).astype(int)
        lens = src_soft[sy, sx] * 1.08
        rim = 1.0 - 0.45 * np.clip((q - 0.65) / 0.35, 0, 1) ** 1.5
        glint = 0.35 * np.exp(-(((u + 0.35) / 0.18) ** 2 + ((v + 0.40) / 0.14) ** 2))
        a = np.clip((1.0 - q) / 0.12, 0, 1)[..., None] * inside[..., None] * 0.92
        val = lens * rim[..., None] + glint[..., None]
        out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - a) + val * a
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('k0', type=int)
    ap.add_argument('--n', type=int, default=7); ap.add_argument('--seed', type=int, default=5)
    ap.add_argument('--ffmpeg', default='ffmpeg')
    a = ap.parse_args()
    os.makedirs(a.dst, exist_ok=True)
    files = sorted(f for f in os.listdir(a.src) if f.endswith('.png'))
    w, h = size_of(a.ffmpeg, os.path.join(a.src, files[0]))
    D = drops(a.n, a.seed, w, h, a.k0)
    for f in files:
        k = int(os.path.splitext(f)[0])
        if k < a.k0:
            if os.path.abspath(a.src) != os.path.abspath(a.dst):
                shutil.copy(os.path.join(a.src, f), os.path.join(a.dst, f))
            continue
        img = load(a.ffmpeg, os.path.join(a.src, f), w, h)
        save(a.ffmpeg, os.path.join(a.dst, f), apply(img, blur3(blur3(img)), D, k))
    print('lens drops:', len(D), 'from frame', a.k0, 'on', len(files), 'frames')


if __name__ == '__main__':
    main()
