"""Exercise the actual local Python server, without an external dependency."""
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import tempfile
import time
import json
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SERVE = ROOT / "dm/episode-01/session-console/serve.py"
ENV = {**os.environ, "PYTHONUTF8": "1"}


def test_occupied() -> None:
    with socket.socket() as incumbent:
        incumbent.bind(("127.0.0.1", 0))
        incumbent.listen()
        port = incumbent.getsockname()[1]
        run = subprocess.run(
            [sys.executable, str(SERVE), "--port", str(port)],
            env=ENV,
            encoding="utf-8",
            capture_output=True,
            timeout=15,
        )
        assert run.returncode == 1, run
        assert "起動できません" in run.stderr and f":{port}" in run.stderr, run.stderr
        assert "起動完了" not in run.stdout and "/dm.html" not in run.stdout, run.stdout
        with socket.create_connection(("127.0.0.1", port), timeout=2):
            incoming, _ = incumbent.accept()
            incoming.close()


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
                    time.sleep(0.06)
                assert url and int(url[2]) > 0 and "起動完了" in output, output
                for route in ("/dm.html", "/projector.html", "/api/assets", "/api/health"):
                    with urlopen(url[1] + route, timeout=4) as response:
                        body = response.read()
                        assert response.status == 200 and body, route
                        if route == "/api/health":
                            health = json.loads(body.decode("utf-8"))
                            assert health["ok"] is True, health
                            assert health["ver4"]["ok"] is True and health["ver4"]["ready"] == 18 and health["ver4"]["expected"] == 18, health
                            assert health["bgm"]["ok"] is True and health["bgm"]["ready"] == 6, health
                            assert health["stills"]["ok"] is True and health["specimen"]["ok"] is True, health
            finally:
                process.terminate()
                process.wait(timeout=8)




def test_launchers_and_health_failure() -> None:
    console_dir = ROOT / "dm/episode-01/session-console"
    for name in ("start.py", "start.command", "start.bat"):
        fp = console_dir / name
        assert fp.is_file(), f"missing launcher: {name}"
    assert os.access(console_dir / "start.command", os.X_OK), "start.command must be executable"

    sys.path.insert(0, str(console_dir))
    import serve  # noqa: E402
    parsed = serve.build_parser().parse_args(["--open", "--port", "0"])
    assert parsed.open is True and parsed.port == 0

    # Verify missing Ver.4 root is surfaced as issues instead of silently swallowed.
    orig_voice_dir = serve.VOICE_DIR
    try:
        serve.VOICE_DIR = console_dir / "_nonexistent_voice_dir"
        score, paths, issues = serve.inspect_ver4()
        assert score == [] and paths == {} and issues, (score, paths, issues)
    finally:
        serve.VOICE_DIR = orig_voice_dir


if __name__ == "__main__":
    test_occupied()
    test_success()
    test_launchers_and_health_failure()
    print("PASS local server startup: no false DM URL on collision; real bound URL serves DM, projector, assets, /api/health, and launchers.")
