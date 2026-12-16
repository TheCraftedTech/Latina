"""Kleiner Webserver und Browserstart für Tests und Hilfsskripte."""
import contextlib
import functools
import http.server
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class _Handler(http.server.SimpleHTTPRequestHandler):
    # Unter Windows liefert die Registry für .js manchmal den falschen Typ.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".json": "application/json",
        ".svg": "image/svg+xml",
        ".webp": "image/webp",
        ".woff2": "font/woff2",
        ".webmanifest": "application/manifest+json",
    }

    def log_message(self, *args):
        pass


@contextlib.contextmanager
def serve(directory: Path = ROOT):
    """Startet den Server auf einem freien Port und liefert die Adresse der Startseite."""
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(_Handler, directory=str(directory)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/index.html"
    finally:
        server.shutdown()
        server.server_close()


def launch_browser(playwright, **options):
    """Nutzt das installierte Edge; sonst den von Playwright geladenen Chromium."""
    try:
        return playwright.chromium.launch(channel="msedge", **options)
    except Exception:
        return playwright.chromium.launch(**options)


if __name__ == "__main__":
    # python tools/serve.py  ->  lokaler Server mit den richtigen Dateitypen
    print("Latina läuft unter http://127.0.0.1:8000/  (Beenden mit Strg+C)")
    handler = functools.partial(_Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 8000), handler) as local:
        try:
            local.serve_forever()
        except KeyboardInterrupt:
            pass
