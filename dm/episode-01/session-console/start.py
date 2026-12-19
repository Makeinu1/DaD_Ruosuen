#!/usr/bin/env python3
"""ルオスエン第一話 DMコンソール ワンクリック起動ランチャー（macOS / Windows / Linux 共通）."""

from __future__ import annotations

import sys
from pathlib import Path

CONSOLE_DIR = Path(__file__).resolve().parent
if str(CONSOLE_DIR) not in sys.path:
    sys.path.insert(0, str(CONSOLE_DIR))

import serve  # noqa: E402


def main(argv: list[str] | None = None) -> None:
    extra = list(sys.argv[1:] if argv is None else argv)
    if "--open" not in extra:
        extra = ["--open", *extra]
    serve.main(extra)


if __name__ == "__main__":
    main()
