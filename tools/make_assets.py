"""Erzeugt Icons, Vorschaubild, App-Screenshots und die fertigen PDF-Blätter.

    .venv/Scripts/python tools/make_assets.py [icons] [screens] [pdfs]

Ohne Angabe wird alles erzeugt. Braucht Playwright und Microsoft Edge (siehe README).
"""
import json
import math
import sys

from playwright.sync_api import sync_playwright

from serve import ROOT, launch_browser, serve

RED, CREAM = "#8e2e22", "#fbf7ee"


def laurel() -> str:
    """Zwei Lorbeerzweige als Blätter entlang eines Kreisbogens (Mitte 256/262)."""
    cx, cy, radius = 256, 262, 172
    parts = []
    for side in (1, -1):  # 1 = links, -1 = rechts (gespiegelt)
        for i in range(7):
            angle = math.radians(112 + i * 21)
            for offset, tilt in ((-19, 38), (19, -38)):
                r = radius + offset
                x = cx + side * r * math.cos(angle)
                y = cy + r * math.sin(angle)
                # Blattachse: Tangente des Bogens, leicht nach außen bzw. innen gekippt.
                tangent = math.degrees(angle) + 90 + tilt
                rotation = tangent if side == 1 else 180 - tangent
                size = 1 - i * 0.055
                parts.append(
                    f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{27 * size:.1f}" ry="{11.5 * size:.1f}" '
                    f'transform="rotate({rotation:.1f} {x:.1f} {y:.1f})"/>'
                )
        start, end = math.radians(96), math.radians(244)
        x1, y1 = cx + side * radius * math.cos(start), cy + radius * math.sin(start)
        x2, y2 = cx + side * radius * math.cos(end), cy + radius * math.sin(end)
        parts.append(
            f'<path d="M{x1:.1f} {y1:.1f}A{radius} {radius} 0 0 {1 if side == 1 else 0} {x2:.1f} {y2:.1f}" '
            f'fill="none" stroke="{CREAM}" stroke-width="7" stroke-linecap="round"/>'
        )
    return f'<g fill="{CREAM}">{"".join(parts)}</g>'


# Ein „L“ in Antiqua, als Pfad, damit keine Schrift nötig ist.
LETTER = (
    f'<path fill="{CREAM}" d="M184 150H286V166C262 168 256 176 256 195V323C256 334 261 337 272 337H290'
    "C320 337 335 318 345 283H361L353 362H184V347C205 345 210 338 210 318V195C210 176 204 168 184 166Z\"/>"
)


def icon_svg(radius: int, scale: float = 1.0) -> str:
    content = laurel() + LETTER
    if scale != 1.0:
        content = f'<g transform="translate(256 256) scale({scale}) translate(-256 -256)">{content}</g>'
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
        f'<rect width="512" height="512" rx="{radius}" fill="{RED}"/>{content}</svg>\n'
    )


def make_icons(page, base):
    folder = ROOT / "assets" / "icons"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "icon.svg").write_text(icon_svg(104), encoding="utf-8", newline="\n")
    renders = [
        ("favicon-32.png", 32, icon_svg(96, 1.08)),
        ("icon-192.png", 192, icon_svg(104)),
        ("icon-512.png", 512, icon_svg(104)),
        # Maskable und Apple: randlos, Motiv innerhalb der sicheren Zone.
        ("maskable-512.png", 512, icon_svg(0, 0.8)),
        ("apple-touch-icon.png", 180, icon_svg(0, 0.92)),
    ]
    for name, size, svg in renders:
        page.set_viewport_size({"width": size, "height": size})
        page.set_content(f'<style>html,body{{margin:0;background:transparent}}svg{{display:block;width:{size}px;height:{size}px}}</style>{svg}')
        page.screenshot(path=folder / name, omit_background=True)
        print("Icon", name)


def make_social(page, base):
    page.set_viewport_size({"width": 1200, "height": 630})
    page.goto(base + "#/")
    page.wait_for_selector("html[data-ready]")
    icon = icon_svg(104)
    page.evaluate(
        """(icon) => {
            const form = document.querySelector('.anatomy-form').outerHTML;
            document.body.innerHTML = `
              <div style="height:630px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:26px;padding:0 60px">
                <div style="display:flex;align-items:center;gap:26px">
                  <div style="width:112px;height:112px">${icon}</div>
                  <span style="font:700 108px var(--font-display);letter-spacing:.04em">Latina</span>
                </div>
                <div style="font:400 38px var(--font-body);color:var(--ink-soft)">Latein-Grammatik gemeinsam üben</div>
                <div class="tabula anatomy" style="width:860px;margin:0">${form}</div>
                <div style="font:600 26px var(--font-body);color:var(--rubrica)">thecraftedtech.github.io/Latina</div>
              </div>`;
        }""",
        icon,
    )
    page.screenshot(path=ROOT / "assets" / "social.png")
    print("Vorschaubild social.png")


def make_screens(page, base):
    make_social(page, base)
    folder = ROOT / "assets" / "screenshots"
    folder.mkdir(parents=True, exist_ok=True)
    # tafel.png und handy.png stehen auch im Manifest; die übrigen nur in der README.
    for name, width, height, route in (
        ("tafel.png", 1280, 800, "#/uebung?thema=personalendungen&art=mc&n=10"),
        ("handy.png", 390, 844, "#/unterricht"),
        ("start.png", 1280, 800, "#/"),
        ("woerter.png", 1280, 800, "#/woerter?q=tulerunt"),
        ("unregelmaessig.png", 1280, 800, "#/grammatik/unregelmaessig?wort=ille"),
        ("spiele.png", 1280, 800, "#/spiele"),
    ):
        page.set_viewport_size({"width": width, "height": height})
        page.goto(base + route)
        page.reload()
        page.wait_for_selector("html[data-ready]")
        page.wait_for_timeout(300)
        page.screenshot(path=folder / name)
        print("Screenshot", name)


def make_pdfs(page, base):
    folder = ROOT / "assets" / "pdf"
    folder.mkdir(parents=True, exist_ok=True)
    entries = json.loads((ROOT / "data" / "exercises" / "pdfs.json").read_text(encoding="utf-8"))
    page.set_viewport_size({"width": 1000, "height": 1300})
    for entry in entries:
        page.goto(base + entry["route"])
        page.reload()
        page.wait_for_selector("html[data-ready] .sheet")
        page.pdf(path=folder / entry["file"], prefer_css_page_size=True, print_background=True)
        print("PDF", entry["file"])


def main():
    wanted = set(sys.argv[1:]) or {"icons", "screens", "pdfs"}
    with serve() as base, sync_playwright() as playwright:
        browser = launch_browser(playwright)
        page = browser.new_page(service_workers="block")
        for name, task in (("icons", make_icons), ("screens", make_screens), ("pdfs", make_pdfs)):
            if name in wanted:
                task(page, base)
        browser.close()


if __name__ == "__main__":
    main()
