"""Create lightweight previews while preserving the original renders."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
for name in ("birdseye", "center", "plan"):
    source = root / f"{name}.png"
    target = root / f"{name}.webp"
    with Image.open(source) as original:
        preview = original.convert("RGB")
        preview.thumbnail((1200, 900))
        preview.save(target, "WEBP", quality=82, method=6)
    print(f"{source.name}: {source.stat().st_size} -> {target.stat().st_size} bytes")
