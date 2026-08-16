"""Dev server for Ironlog, bound to the LAN so your phone can reach it.

    python tools/serve.py [port]

Prints the address to open on your iPhone. Serves with no-cache headers so
edits show up on reload instead of being shadowed by an old copy.
"""

import http.server
import os
import socket
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

EXTRA_TYPES = {
    ".webmanifest": "application/manifest+json",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".json": "application/json",
    ".svg": "image/svg+xml",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def guess_type(self, path):
        ext = os.path.splitext(path)[1].lower()
        if ext in EXTRA_TYPES:
            return EXTRA_TYPES[ext]
        return super().guess_type(path)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        # Needed for the service worker to control the whole scope.
        self.send_header("Service-Worker-Allowed", "/")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("  %s\n" % (fmt % args))


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    ip = lan_ip()
    srv = http.server.ThreadingHTTPServer(("0.0.0.0", port), Handler)

    print()
    print("  Ironlog dev server")
    print(f"  this computer   http://localhost:{port}")
    print(f"  your iPhone     http://{ip}:{port}")
    print()
    print("  On the phone: open that address in Safari, tap Share, then")
    print("  'Add to Home Screen'. Both devices must be on the same Wi-Fi.")
    print("  Ctrl+C to stop.")
    print()

    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n  stopped")
        srv.server_close()


if __name__ == "__main__":
    main()
