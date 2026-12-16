"""Schreibt die Offline-Dateiliste und eine Inhalts-Version in service-worker.js.

    python tools/build_precache.py          Liste aktualisieren
    python tools/build_precache.py --check  nur prüfen (Rückgabewert 1, wenn veraltet)
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKER = ROOT / "service-worker.js"

SINGLE_FILES = ["index.html", "offline.html", "manifest.webmanifest"]
FOLDERS = ["assets", "css", "js", "data"]
# Nur für Teilen-Vorschau und Installationsdialog nötig, nicht für den Betrieb.
EXCLUDED = ("assets/social.png", "assets/screenshots/")
BINARY = {".png", ".webp", ".woff2", ".pdf"}


def files():
    found = list(SINGLE_FILES)
    for folder in FOLDERS:
        for path in sorted((ROOT / folder).rglob("*")):
            name = path.relative_to(ROOT).as_posix()
            if path.is_file() and not name.startswith(EXCLUDED):
                found.append(name)
    return found


def version(names):
    digest = hashlib.sha256()
    for name in names:
        content = (ROOT / name).read_bytes()
        if Path(name).suffix not in BINARY:
            content = content.replace(b"\r\n", b"\n")
        digest.update(name.encode() + b"\0" + content + b"\0")
    return digest.hexdigest()[:12]


def render(source):
    names = files()
    block = (
        "/* precache:start */\n"
        f"const VERSION = '{version(names)}';\n"
        f"const FILES = {json.dumps(names, indent=2, ensure_ascii=False)};\n"
        "/* precache:end */"
    )
    result, count = re.subn(r"/\* precache:start \*/.*?/\* precache:end \*/", lambda _: block, source, flags=re.S)
    if count != 1:
        raise SystemExit("Markierungen in service-worker.js nicht gefunden.")
    return result, len(names)


def main():
    source = WORKER.read_text(encoding="utf-8")
    updated, count = render(source)
    if "--check" in sys.argv:
        if updated != source:
            raise SystemExit("service-worker.js ist veraltet: python tools/build_precache.py ausführen.")
        print(f"Offline-Liste aktuell ({count} Dateien).")
        return
    WORKER.write_text(updated, encoding="utf-8", newline="\n")
    print(f"Offline-Liste geschrieben ({count} Dateien).")


if __name__ == "__main__":
    main()
