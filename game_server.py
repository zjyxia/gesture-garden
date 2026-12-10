"""Loopback game server with the original Mara API (no browser-side secret)."""
import argparse
import functools
import json
import os
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from urllib.error import HTTPError, URLError
from mara_chat import chat, ChatReplyError

ROOT = Path(__file__).resolve().parent
PUBLIC_DIRS = {'css', 'js', 'assets', 'vendor', 'restaurant', 'market-assets', 'story-assets'}
PUBLIC_EXTENSIONS = {'.html', '.js', '.mjs', '.css', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.wav', '.mp3', '.ogg', '.json', '.wasm', '.task', '.ico', '.woff', '.woff2'}

class GameHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.wasm': 'application/wasm'}

    def json_response(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def trusted(self):
        hosts = {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}
        return self.headers.get('Host') in hosts and self.headers.get('Origin') in {None, *(f'http://{h}' for h in hosts)}

    def public_path(self):
        path = unquote(urlsplit(self.path).path)
        parts = Path(path.lstrip('/')).parts
        if any(x.startswith('.') for x in parts):
            return False
        candidate = (ROOT / path.lstrip('/')).resolve()
        if not candidate.is_relative_to(ROOT):
            return False
        return path in ('/', '/index.html', '/garden.html', '/gesture-test-hub.html') or (
            bool(parts) and parts[0] in PUBLIC_DIRS and candidate.suffix.lower() in PUBLIC_EXTENSIONS and candidate.is_file())

    def do_GET(self):
        if not self.trusted():
            return self.send_error(403)
        if self.path == '/api/health':
            return self.json_response(200, {'app': 'little-garden', 'chat': True, 'configured': bool(self.server.api_key)})
        if not self.public_path():
            return self.send_error(404)
        return super().do_GET()

    def do_HEAD(self):
        if not self.trusted() or not self.public_path():
            return self.send_error(404)
        return super().do_HEAD()

    def do_POST(self):
        if not self.trusted():
            return self.json_response(403, {'error': 'origin'})
        if self.path not in ('/api/mara/chat', '/api/config/key'):
            return self.json_response(404, {'error': 'not_found'})
        if self.headers.get_content_type() != 'application/json':
            return self.json_response(415, {'error': 'content_type'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 131072:
                return self.json_response(413, {'error': 'request_too_large'})
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError()
            if self.path == '/api/config/key':
                key = data.get('key')
                if not isinstance(key, str) or not 1 <= len(key.strip()) <= 500 or any(c.isspace() for c in key.strip()):
                    raise ValueError()
                # Session-only: never write API keys into the served project or browser storage.
                self.server.api_key = key.strip()
                return self.json_response(200, {'saved': True, 'storage': 'session'})
            if not self.server.api_key:
                return self.json_response(503, {'error': 'missing_key'})
            if not self.server.chat_lock.acquire(blocking=False):
                return self.json_response(429, {'error': 'busy'})
            try:
                result = chat(self.server.api_key, data)
            finally:
                self.server.chat_lock.release()
            return self.json_response(200 if result else 502, result or {'error': 'empty_reply'})
        except ChatReplyError as error:
            return self.json_response(502, {'error': str(error)})
        except HTTPError as error:
            return self.json_response(502, {'error': f'deepseek_{error.code}'})
        except TimeoutError:
            return self.json_response(504, {'error': 'timeout'})
        except URLError:
            return self.json_response(502, {'error': 'network'})
        except (ValueError, TypeError):
            return self.json_response(400, {'error': 'invalid_request'})
        except (OSError, KeyError, IndexError, AttributeError):
            return self.json_response(502, {'error': 'invalid_response'})

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8123)
    parser.add_argument('--open-browser', action='store_true')
    args = parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1', args.port), functools.partial(GameHandler, directory=str(ROOT))) as server:
        server.api_key = os.environ.get('DEEPSEEK_API_KEY', '').strip()
        server.chat_lock = threading.Lock()
        print(f'Little Garden with Mara chat: http://127.0.0.1:{server.server_port}/', flush=True)
        print('API key configured.' if server.api_key else 'Set your DeepSeek key in the Sunday Chat connection panel.', flush=True)
        if args.open_browser:
            threading.Timer(0.5, lambda: webbrowser.open(f'http://127.0.0.1:{server.server_port}/index.html')).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == '__main__':
    main()
