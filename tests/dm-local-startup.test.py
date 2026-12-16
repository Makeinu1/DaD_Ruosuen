"""Exercise the actual local Python server, without an external dependency."""
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import tempfile
import time
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SERVE = ROOT / "dm/episode-01/session-console/serve.py"
PREVIEW = ROOT / "dm/episode-01/proposals/e01-q24/preview.py"
ENV = {**os.environ, "PYTHONUTF8": "1"}


def test_occupied() -> None:
    with socket.socket() as incumbent:
        incumbent.bind(("127.0.0.1", 0))
        incumbent.listen()
        port = incumbent.getsockname()[1]
        for script in (SERVE, PREVIEW):
            run = subprocess.run(
                [sys.executable, str(script), "--port", str(port)], env=ENV,
                encoding="utf-8", capture_output=True, timeout=15,
            )
            assert run.returncode == 1, run
            assert "起動できません" in run.stderr and f":{port}" in run.stderr, run.stderr
            assert "起動完了" not in run.stdout and "/dm.html" not in run.stdout, run.stdout
            with socket.create_connection(("127.0.0.1", port), timeout=2):
                incoming, _ = incumbent.accept()
                incoming.close()


def test_incomplete_archive() -> None:
    with tempfile.TemporaryDirectory() as temp:
        workspace = Path(temp)
        legacy = workspace / "dm/episode-01/session-console/serve.py"
        legacy.parent.mkdir(parents=True)
        legacy.write_text('print("wrong version")\n', encoding="utf-8")
        broken = workspace / "開いてはいけない古い版" / "preview.py"
        broken.parent.mkdir()
        broken.write_bytes(PREVIEW.read_bytes())
        run = subprocess.run([sys.executable, str(broken)], env=ENV, encoding="utf-8", capture_output=True, timeout=8)
        assert run.returncode == 1 and "ZIP全体" in run.stderr, run
        assert not run.stdout, run.stdout


def test_success() -> None:
    with tempfile.TemporaryFile() as log:
        command = [sys.executable, "-u", str(SERVE), "--port", "0"]
        with subprocess.Popen(command, env=ENV, stdout=log, stderr=subprocess.STDOUT) as process:
            try:
                start = time.monotonic()
                while True:
                    log.seek(0)
                    output = log.read().decode("utf-8", errors="replace")
                    url = re.search(r"(http://127\.0\.0\.1:([0-9]+))/dm\.html", output)
                    if url or process.poll() is not None or time.monotonic() - start > 12:
                        break
                    time.sleep(.06)
                assert url and int(url[2]) > 0 and "起動完了" in output, output
                for route in ("/dm.html", "/projector.html", "/api/assets"):
                    with urlopen(url[1] + route, timeout=4) as response:
                        assert response.status == 200 and response.read(), route
            finally:
                process.terminate()
                process.wait(timeout=8)


if __name__ == "__main__":
    test_occupied()
    test_incomplete_archive()
    test_success()
    print("PASS local server startup: no false DM URL on collision or incomplete expansion; real bound URL serves DM, projector, and assets.")
