"""Reproduce the supplemental r05 decorative-rock collision check."""
import argparse
from pathlib import Path
import json
import numpy as np
from whale_sweep import frames, P, HALF, collision, load

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--layer", type=Path, required=True)
    args = parser.parse_args()
    g = load(args.layer)
    q, r, *_ = frames(P)
    hits = []
    extent = np.einsum("nij,j->ni", abs(r), HALF + 1)
    for name, m in g.items():
        lo, hi = m.bounds
        ix = np.flatnonzero(np.all((lo <= q + extent) & (hi >= q - extent), axis=1))
        hits.extend((name, int(i)) for i in ix if collision(m.triangles, q[i], r[i], HALF + 1))
    result = dict(poses=len(q), meshes=len(g), extra_1m_collision_count=len(hits), hits=hits)
    print(json.dumps(result, indent=2))
    return bool(hits)

if __name__ == "__main__":
    raise SystemExit(main())
