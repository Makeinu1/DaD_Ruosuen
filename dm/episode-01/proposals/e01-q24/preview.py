"""Start the DM review version at a fixed loopback address."""
import argparse
from pathlib import Path
import subprocess
import sys

DEFAULT_PORT = 8798
SERVE = Path("dm/episode-01/session-console/serve.py")


def main() -> int:
    parser = argparse.ArgumentParser(description="ルオスエン第一話・DM専用の試演パッケージ")
    parser.add_argument("--port", default=DEFAULT_PORT, type=int, help=f"試演用ポート（既定: {DEFAULT_PORT}）")
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("--port は 1024〜65535 を指定してください。")
    launcher = Path(__file__).resolve()
    root = launcher.parent                # When expanded from the review ZIP.
    repo_location = Path("dm/episode-01/proposals/e01-q24/preview.py")
    if launcher.parts[-len(repo_location.parts):] == repo_location.parts:
        root = launcher.parents[len(repo_location.parts) - 1]
    serve = root / SERVE
    if not serve.is_file():
        parser.exit(1, "DMコンソールがありません。ZIP全体を一つのフォルダーへ展開してください。\n")
    try:
        return subprocess.call(
            [sys.executable, str(serve), "--host", "127.0.0.1", "--port", str(args.port)], cwd=root,
        )
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
