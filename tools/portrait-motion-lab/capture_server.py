#!/usr/bin/env python3
"""試作の表示と撮影用の小さなサーバー（標準ライブラリだけ・127.0.0.1 のみ）。

  python3 tools/portrait-motion-lab/capture_server.py --out /tmp/frames
  → http://127.0.0.1:8792/demo.html                 （見るだけ）
  → http://127.0.0.1:8792/demo.html?capture=8&fps=30 （8 秒分のコマを --out へ PNG で保存）
  ffmpeg -framerate 30 -i /tmp/frames/%04d.png -pix_fmt yuv420p -crf 20 out.mp4
"""
import argparse
import functools
import http.server
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    out: Path

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != "/__frame":
            self.send_error(404)
            return
        i = int(parse_qs(url.query).get("i", ["0"])[0])
        body = self.rfile.read(int(self.headers["Content-Length"]))
        (self.out / f"{i:04d}.png").write_bytes(body)
        self.send_response(204)
        self.end_headers()

    def log_message(self, *args):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--port", type=int, default=8792)
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    Handler.out = a.out
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", a.port), functools.partial(Handler, directory=str(HERE)))
    print(f"http://127.0.0.1:{a.port}/demo.html", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
