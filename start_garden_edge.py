"""Serve the original game files from a Windows loopback URL."""

import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class GardenHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".wasm": "application/wasm",
        ".json": "application/json",
    }


def main():
    root = Path(__file__).resolve().parent
    if not (root / "index.html").is_file():
        raise SystemExit("Keep the launcher next to the game's index.html.")

    handler = partial(GardenHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/index.html"
        print(f"Gesture Garden: {url}", flush=True)
        print("Keep this window open while playing. Ctrl+C stops the server.", flush=True)
        try:
            os.startfile(f"microsoft-edge:{url}")
        except OSError as error:
            print(f"Could not open Edge automatically: {error}", flush=True)
            print("Paste the address above into Edge.", flush=True)

        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
