"""Cross-platform local HTTP launcher for Grow by Hand."""
from __future__ import annotations

import http.server
import threading
import webbrowser
from functools import partial
from pathlib import Path


def main() -> None:
    root = Path(__file__).resolve().parent
    if not (root / "index.html").is_file():
        raise SystemExit("Keep start_garden.py beside index.html in the project folder.")

    handler = partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    url = f"http://127.0.0.1:{server.server_port}/index.html"
    print(f"Grow by Hand is running at {url}", flush=True)
    print("Keep this window open while playing. Press Ctrl+C to stop.", flush=True)
    threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Grow by Hand.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
