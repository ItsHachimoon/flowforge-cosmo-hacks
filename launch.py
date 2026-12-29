"""Offline FLOWFORGE launcher. Serves the app on loopback only."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse

class Market(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ('/', '/index.html'):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(page)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(page)

if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--port', type=int, default=3000)
    port = args.parse_args().port
    folder = Path(__file__).resolve().parent
    path = folder / 'index.html'
    page = (path if path.exists() else folder / 'dist/index.html').read_bytes()
    with ThreadingHTTPServer(('127.0.0.1', port), Market) as server:
        print(f'Open http://127.0.0.1:{port}/ in your browser. Press Ctrl+C to stop.', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
