"""Browsertests (Playwright, Microsoft Edge).

    .venv/Scripts/python tests/e2e/test_app.py

Damit die Tests die richtigen Antworten kennen, wird Date.now() festgehalten: Die Seite
würfelt dann dieselben Aufgaben, die der Test mit denselben Modulen nachbaut.
"""
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))

from playwright.sync_api import expect, sync_playwright  # noqa: E402

from serve import launch_browser, serve  # noqa: E402

SEED = 424242
FIXED_CLOCK = f"Date.now = () => {SEED};"

ROUTES = [
    "#/", "#/grammatik", "#/grammatik/konjugationen", "#/grammatik/partizipien", "#/grammatik/aci", "#/grammatik/relativ", "#/grammatik/kasus", "#/grammatik/tabellen",
    "#/grammatik/woerter", "#/grammatik/unregelmaessig", "#/grammatik/unregelmaessig?wort=ille", "#/grammatik/wort/fero", "#/grammatik/merksaetze",
    "#/woerter", "#/woerter/fero", "#/woerter/acer", "#/woerter/civis", "#/woerter/pronomen-ille",
    "#/woerter/formen", "#/woerter/trainer", "#/woerter/lektion", "#/hilfe/offline",
    "#/uebungen", "#/unterricht", "#/spiele", "#/spiele/tauziehen", "#/spiele/paare", "#/spiele/wuerfel",
    "#/spiele/quizwand", "#/spiele/detektiv", "#/spiele/sortieren", "#/spiele/los",
    "#/arbeitsblaetter", "#/fortschritt", "#/hilfe",
    "#/uebung?thema=konjugationen&art=table&n=3",
]

# Ein Thema je Übungsart, dazu die übrigen Themen gemischt.
SESSIONS = [
    ("personalendungen", "mc"), ("personalendungen", "assign"), ("personalendungen", "connect"),
    ("personalendungen", "cloze"), ("konjugationen", "table"), ("deklinationen", "errors"),
    ("esse", "build"), ("kasus", "mixed"), ("pronomen", "mixed"), ("hic", "mixed"), ("adjektive", "mixed"),
    ("praepositionen", "mixed"), ("wortarten", "mixed"), ("satzglieder", "mixed"), ("alles", "mixed"),
    ("vokabeln", "mixed"), ("relativ", "mixed"), ("demonstrativ", "table"), ("partizipien", "mixed"), ("partizipien", "table"), ("aci", "mixed"), ("aci", "assign"),
]

BUILD_QUESTIONS = """async ({ topic, type, count, seed }) => {
  const at = (path) => new URL(path, document.baseURI).href;
  const { loadData } = await import(at('js/core/data.js'));
  const { buildSession } = await import(at('js/exercises/session.js'));
  const { createRandom } = await import(at('js/core/random.js'));
  const { createStore } = await import(at('js/core/storage.js'));
  return buildSession({ topic, type, count }, await loadData(), createStore(localStorage).settings, createRandom(seed));
}"""


class AppTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = serve()
        cls.base = cls.server.__enter__()
        cls.playwright = sync_playwright().start()
        cls.browser = launch_browser(cls.playwright)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.__exit__(None, None, None)

    def open(self, route="#/", clock=True, workers="block", **options):
        options.setdefault("viewport", {"width": 1366, "height": 850})
        context = self.browser.new_context(service_workers=workers, locale="de-DE", **options)
        self.addCleanup(context.close)
        if clock:
            context.add_init_script(FIXED_CLOCK)
        page = context.new_page()
        page.set_default_timeout(8000)
        self.errors = []
        page.on("console", lambda m: self.errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.goto(page, route)
        return page

    def goto(self, page, route):
        page.goto(self.base + route)
        page.wait_for_selector("html[data-ready]")

    # ---------- Hilfen zum Lösen ----------

    def solve(self, page, question, press):
        """Löst die sichtbare Aufgabe richtig. press ist 'click' oder 'tap'."""
        do = lambda locator: getattr(locator, press)()
        card = page.locator(".question")
        kind = question["type"]
        if kind == "mc":
            do(card.locator(f'[data-option="{question["answer"] + 1}"]'))
            return
        if kind == "cloze":
            card.locator("input.gap").fill(question["answer"])
        elif kind == "connect":
            for pair in question["pairs"]:
                do(card.locator('[data-side="left"]').and_(card.locator(f'[data-text="{pair["left"]}"]')))
                do(card.locator('[data-side="right"]').and_(card.locator(f'[data-text="{pair["right"]}"]')))
        elif kind == "errors":
            columns = len(question["table"]["columns"])
            for error in question["errors"]:
                row, column = error["cell"]
                do(card.locator("button.slot").nth(row * columns + column))
        else:
            if kind == "assign":
                expected = [slot["answer"] for slot in question["slots"]]
            else:
                expected = [question["table"]["rows"][r]["cells"][c]["text"] for r, c in question["blanks"]]
            for index, text in enumerate(expected):
                do(card.locator(".bank .tile").get_by_text(text, exact=True).first)
                do(card.locator("[data-slot]").nth(index))
        do(card.locator("[data-check]"))

    def fail(self, msg=None):  # unittest
        raise self.failureException(msg)

    def give_up(self, page, question):
        card = page.locator(".question")
        if question["type"] == "mc":
            wrong = (question["answer"] + 1) % len(question["options"])
            card.locator(f'[data-option="{wrong + 1}"]').click()
        else:
            card.get_by_role("button", name="Lösung zeigen").click()

    def play(self, page, topic, kind, count=5, press="click", wrong_every=0):
        questions = page.evaluate(BUILD_QUESTIONS, {"topic": topic, "type": kind, "count": count, "seed": SEED})
        self.goto(page, f"#/uebung?thema={topic}&art={kind}&n={count}")
        page.reload()
        page.wait_for_selector("html[data-ready] .question")
        right = 0
        for number, question in enumerate(questions, start=1):
            where = f"{topic}/{kind} Frage {number} ({question['type']})"
            expect(page.locator(".session-count")).to_have_text(f"Frage {number} von {count}")
            expect(page.locator(".question-prompt")).to_have_text(question["prompt"])
            if wrong_every and number % wrong_every == 0:
                self.give_up(page, question)
                expect(page.locator(".feedback"), where).to_have_class("feedback is-wrong")
            else:
                self.solve(page, question, press)
                expect(page.locator(".feedback"), where).to_have_class("feedback is-right")
                right += 1
            expect(page.locator(".progress-steps li").nth(number - 1)).to_have_class(
                "step-wrong" if wrong_every and number % wrong_every == 0 else "step-right"
            )
            button = page.locator(".feedback button")
            getattr(button, press)()
        expect(page.locator(".result-score")).to_have_text(f"{right} von {count}")
        return right

    # ---------- Tests ----------

    def test_word_search(self):
        page = self.open()
        page.click('#main-nav a[href="#/woerter"]')
        page.locator("#word-search").fill("amavit")
        area = page.locator(".search-area")
        expect(area.locator("h2.word-title")).to_contain_text("amare, amo, amavi")
        expect(area.locator(".word-analysis")).to_contain_text("3. Person Singular Perfekt")
        expect(area.locator(".forms")).to_contain_text("amabimus")
        expect(area.locator("td.found").first).to_have_text("amavit")
        self.assertIn("q=amavit", page.url)
        self.assertEqual(self.errors, [])

    def test_any_word(self):
        page = self.open("#/woerter")
        box = page.locator("#word-search")
        area = page.locator(".search-area")
        # Nicht im Grundwortschatz: kommt aus dem großen Verzeichnis.
        box.fill("corporibus")
        expect(area.locator("h2.word-title")).to_contain_text("corpus, corporis")
        box.fill("abominamini")
        # Aktive Nebenform und Deponens haben diese Form: beide stehen zur Wahl.
        area.locator(".hit", has_text="abominor").click()
        expect(area.locator("h2.word-title")).to_contain_text("abominor")
        expect(area.locator(".word-facts")).to_contain_text("Deponens")
        # Stammformen mit Komma direkt ins Suchfeld.
        box.fill("rex, regis m")
        expect(area.locator(".forms")).to_contain_text("regibus")
        # Erfundenes Wort: nach den Regeln vermutet und als Vermutung gekennzeichnet.
        box.fill("blubare")
        expect(area.locator(".guess-note")).to_contain_text("Vermutung")
        expect(area.locator(".forms")).to_contain_text("blubabamus")
        # Die Adresse öffnet dieselbe Suche wieder.
        self.goto(page, "#/woerter?q=tulerunt")
        expect(area.locator("h2.word-title")).to_contain_text("fero")
        self.assertEqual(self.errors, [])

    def test_verb_settings(self):
        page = self.open("#/unterricht")
        page.get_by_role("button", name="Konjugationen").click()
        page.get_by_text("Weitere Einstellungen").click()
        for name in ("Plusquamperfekt", "Passiv", "Konjunktiv"):
            page.get_by_role("button", name=name, exact=True).click()
        page.get_by_role("button", name="Multiple Choice").click()
        page.get_by_role("button", name="Übung starten").click()
        expect(page.locator(".question-prompt")).to_be_visible()
        self.assertEqual(self.errors, [])

    def test_full_tables(self):
        page = self.open("#/woerter/fero")
        expect(page.locator("h1")).to_contain_text("ferre, fero, tuli, latum")
        forms = page.locator(".forms")
        expect(forms).to_contain_text("tulero")
        expect(forms).not_to_contain_text("ferrentur")
        page.get_by_role("button", name="Konjunktiv").click()
        page.get_by_role("button", name="Passiv").click()
        expect(forms).to_contain_text("ferrentur")
        expect(forms).to_contain_text("latus essem")
        page.get_by_role("button", name="Infinitive und Partizipien").click()
        expect(forms).to_contain_text("ferendi")
        self.goto(page, "#/woerter/civis")
        expect(page.locator(".forms")).to_contain_text("civium")
        self.goto(page, "#/woerter/fortis")
        page.get_by_role("button", name="Komparativ").click()
        expect(page.locator(".forms")).to_contain_text("fortiorum")
        self.assertEqual(self.errors, [])

    def test_own_word(self):
        page = self.open("#/woerter/formen")
        page.locator("#own-p1").fill("porto")
        page.locator("#own-inf").fill("portare")
        page.locator("#own-perf").fill("portavi")
        page.locator("#own-sup").fill("portatum")
        expect(page.locator(".forms")).to_contain_text("portaverunt")
        page.get_by_role("group", name="Wortart").get_by_role("button", name="Nomen").click()
        page.locator("#own-nom").fill("tempestas")
        page.locator("#own-gen").fill("tempestatis")
        page.get_by_role("group", name="Genus").get_by_role("button", name="feminin").click()
        expect(page.locator(".forms")).to_contain_text("tempestatibus")
        page.locator("#own-gen").fill("xyz")
        expect(page.locator(".hint")).to_contain_text("nicht erkennen")
        self.assertEqual(self.errors, [])

    def test_vocabulary_trainer(self):
        page = self.open("#/woerter/trainer")
        page.get_by_role("button", name="Eigene Liste").click()
        page.locator("#trainer-list").fill("porta\nrex\nquatschwort")
        expect(page.locator(".trainer-stage")).to_contain_text("Nicht im Wörterbuch: quatschwort")
        page.click("#trainer-start")
        # Erste Karte nicht gewusst: sie kommt noch einmal.
        page.get_by_role("button", name="Aufdecken").click()
        page.get_by_role("button", name="Noch nicht").click()
        for _ in range(2):
            page.keyboard.press("Enter")
            page.keyboard.press("2")
        expect(page.locator(".trainer-result")).to_have_text("1 von 2 beim ersten Mal gewusst.")
        page.reload()
        page.wait_for_selector(".leitner-box")
        boxes = page.locator(".leitner-box strong").all_inner_texts()
        self.assertEqual(boxes[:2], ["0", "1"])
        self.assertEqual(self.errors, [])

    def test_lesson_package(self):
        page = self.open("#/woerter/lektion")
        page.locator("#lesson-name").fill("Lektion 3")
        page.locator("#lesson-words").fill("porta\nvia = der Weg\namica\namare\nmonere\nquatschwort")
        expect(page.locator(".lesson-table")).to_contain_text("nicht gefunden")
        page.click("#lesson-open")
        expect(page.locator("main h2").first).to_have_text("Lektion 3")
        expect(page.locator(".lesson-table tbody tr")).to_have_count(6)
        expect(page.locator(".lesson-table")).to_contain_text("der Weg")
        url = page.url
        page.click("#lesson-save")
        page.click("#lesson-use")
        expect(page.locator(".notice")).to_contain_text("„Vokabeln“ fragt 5 Wörter ab; in den Formenübungen kommen 5 von 6 vor")
        self.goto(page, "#/uebungen")
        expect(page.locator(".lesson-notice")).to_contain_text("Lektion „Lektion 3“ ist aktiv")
        # In den Aufgaben kommen nur die Lektionswörter vor.
        asked = page.evaluate(BUILD_QUESTIONS, {"topic": "konjugationen", "type": "table", "count": 4, "seed": 1})
        self.assertTrue(asked)
        text = str(asked)
        self.assertTrue("am" in text and "audi" not in text, text[:600])
        vocab = str(page.evaluate(BUILD_QUESTIONS, {"topic": "vokabeln", "type": "mc", "count": 6, "seed": 2}))
        self.assertIn("der Weg", vocab)
        self.assertNotIn("Krieg", vocab)
        self.goto(page, "#/spiele/paare")
        page.get_by_role("button", name="Spiel starten").click()
        expect(page.locator(".memory-card")).to_have_count(10)
        self.goto(page, "#/uebungen")
        page.get_by_role("button", name="Lektion aufheben").click()
        expect(page.locator(".lesson-notice")).to_have_count(0)
        # Der Link allein genügt auf einem anderen Gerät.
        other = self.open(url.split("/", 3)[3][url.split("/", 3)[3].index("#"):])
        expect(other.locator(".lesson-table")).to_contain_text("der Weg")
        other.click("#lesson-cards")
        expect(other.locator("#trainer-start")).to_have_text("5 Karten üben")
        self.goto(other, "#/woerter/lektion")
        expect(other.locator(".lesson-list")).to_have_count(0)
        self.goto(page, "#/woerter/lektion")
        expect(page.locator(".lesson-list")).to_contain_text("Lektion 3")
        self.assertEqual(self.errors, [])

    def test_vocabulary_cards(self):
        words = "porta%3Brex%3Bamare%3Bvia%3Bbellum%3Bservus%3Bdonum%3Bmonere%3Bamica"
        page = self.open(f"#/woerter/lektion?n=Karten&w={words}")
        page.click("#lesson-print-cards")
        expect(page.locator(".card-page")).to_have_count(4)
        for mode, size, expected in (("Beidseitig", "Groß", 4), ("Zum Falten", "Groß", 3), ("Zum Falten", "Klein", 2), ("Beidseitig", "Klein", 2)):
            page.get_by_role("button", name=mode).click()
            page.get_by_role("button", name=size).click()
            expect(page.locator(".card-page")).to_have_count(expected)
            pdf = page.pdf(format="A4", prefer_css_page_size=True)
            self.assertEqual(len(re.findall(rb"/Type\s*/Page\b", pdf)), expected, (mode, size))
        page.get_by_role("button", name="Zurück").click()
        expect(page.locator(".lesson-table tbody tr")).to_have_count(9)
        self.goto(page, "#/woerter/trainer")
        page.click("#trainer-print")
        expect(page.locator(".vcard.la")).to_have_count(50)
        self.assertEqual(self.errors, [])

    def test_vocabulary_test_sheet(self):
        words = "porta%3Brex%3Bamare%3Bvia%3Bbellum%3Bservus%3Bdonum%3Bmonere%3Bamica"
        page = self.open(f"#/woerter/lektion?n=Lektion+3&w={words}")
        page.click("#lesson-print-test")
        expect(page.locator(".vtest")).to_have_count(4)
        expect(page.locator(".vtest h2").first).to_have_text("Vokabeltest · Lektion 3 · Gruppe A")
        expect(page.locator(".vtest.solved tbody tr")).to_have_count(18)
        pdf = page.pdf(format="A4", prefer_css_page_size=True)
        self.assertEqual(len(re.findall(rb"/Type\s*/Page\b", pdf)), 4)
        page.get_by_role("button", name="Eine", exact=True).click()
        page.get_by_role("button", name="Nein").click()
        page.get_by_role("button", name="Deutsch → Latein").click()
        expect(page.locator(".vtest")).to_have_count(1)
        expect(page.locator(".vtest tbody")).to_contain_text("das Tor")
        self.assertNotIn("porta", page.locator(".vtest tbody").inner_text())
        page.get_by_role("button", name="Zurück").click()
        expect(page.locator(".lesson-table tbody tr")).to_have_count(9)
        self.assertEqual(self.errors, [])

    def test_quiz_wall(self):
        page = self.open("#/spiele/quizwand")
        page.click("#quiz-start")
        tiles = page.locator(".quiz-tile")
        expect(tiles).to_have_count(16)
        page.locator('[data-tile="0-0"]').click()
        page.locator('[data-option="1"]').click()
        page.get_by_role("button", name="Zurück zur Wand").click()
        expect(page.locator('[data-tile="0-0"]')).to_be_disabled()
        expect(page.locator(".session-count")).to_contain_text("Team Remus wählt")
        self.assertEqual(self.errors, [])

    def test_sentence_detective(self):
        page = self.open("#/spiele/detektiv")
        parts = page.locator(".detective-part")
        page.locator('[data-role="praedikat"]').click()
        for index in range(parts.count()):
            parts.nth(index).click()
        page.click("#detective-check")
        expect(page.locator(".detective-part.is-right")).to_have_count(1)
        expect(page.locator(".detective-translation")).to_be_visible()
        page.click("#detective-next")
        expect(page.locator(".session-count")).to_contain_text("Satz 2 von")
        self.assertEqual(self.errors, [])

    def test_sorting_boxes(self):
        page = self.open("#/spiele/sortieren")
        cards = page.locator(".sort-pool .sort-card")
        expect(cards).to_have_count(12)
        # Alles in die erste Kiste: nur deren Karten sind richtig.
        for _ in range(12):
            page.locator(".sort-title").first.click()
        expect(cards).to_have_count(0)
        page.click("#sort-check")
        expect(page.locator(".sort-status")).to_contain_text("von 12 richtig")
        wrong = page.locator(".sort-card.is-wrong").count()
        self.assertTrue(0 < wrong < 12)
        page.click("#sort-retry")
        expect(cards).to_have_count(wrong)
        self.assertEqual(self.errors, [])

    def test_name_picker(self):
        page = self.open("#/spiele/los")
        page.locator("#picker-names").fill("Anna\nBen")
        seen = set()
        for _ in range(2):
            page.click("#picker-draw")
            seen.add(page.locator(".picker-name").inner_text())
        self.assertEqual(seen, {"Anna", "Ben"})
        page.reload()
        page.wait_for_selector("#picker-names")
        expect(page.locator("#picker-names")).to_have_value("Anna\nBen")
        self.assertEqual(self.errors, [])

    def test_more_topics(self):
        page = self.open("#/unterricht")
        chip = page.get_by_role("button", name="PC und Abl. abs.")
        expect(chip).to_be_hidden()
        page.click(".more-topics")
        chip.click()
        expect(page.locator(".start-bar p")).to_contain_text("PC und Abl. abs.")
        self.goto(page, "#/unterricht?thema=deponentien")
        expect(page.get_by_role("button", name="Deponentien")).to_be_visible()
        self.assertEqual(self.errors, [])

    def test_irregular_words(self):
        page = self.open("#/grammatik")
        page.click(".irregular-link")
        expect(page.locator("h1")).to_have_text("Unregelmäßige Wörter")
        expect(page.locator(".overview-tables table")).to_have_count(6)
        page.get_by_role("button", name="Verben", exact=True).click()
        page.get_by_role("button", name="velle", exact=True).click()
        expect(page.locator(".irregular-word h2")).to_have_text("velle, volo, volui")
        expect(page.locator(".irregular-word")).to_contain_text("vultis")
        self.assertIn("wort=velle", page.url)
        page.get_by_role("button", name="Pronomen", exact=True).click()
        page.get_by_role("button", name="ille", exact=True).click()
        expect(page.locator(".irregular-word")).to_contain_text("illius")
        page.get_by_role("button", name="Formen verdecken").click()
        hidden = page.locator(".irregular-word .cover").count()
        self.assertGreater(hidden, 20)
        expect(page.locator(".irregular-word table")).not_to_contain_text(["illius"])
        page.locator(".irregular-word .cover").first.click()
        expect(page.locator(".irregular-word .cover")).to_have_count(hidden - 1)
        page.emulate_media(media="print")
        expect(page.locator(".irregular-word .cover").first).to_be_visible()
        page.emulate_media(media="screen")
        page.get_by_role("button", name="Alle Formen aufdecken").click()
        expect(page.locator(".irregular-word .cover")).to_have_count(0)
        page.get_by_role("button", name="Stammformen").click()
        expect(page.locator(".irregular-word")).to_contain_text("sustuli")
        page.get_by_role("button", name="Alles zum Drucken").click()
        self.assertGreater(page.locator(".irregular-word").count(), 40)
        self.assertEqual(page.evaluate("document.documentElement.scrollWidth - window.innerWidth"), 0)
        self.assertEqual(self.errors, [])

    def test_irregular_practice(self):
        page = self.open("#/grammatik/unregelmaessig?wort=ille")
        page.get_by_role("link", name="Dazu üben").click()
        expect(page.locator(".session-head h1")).to_have_text("ille · Gemischt")
        expect(page.locator(".tabula")).to_be_visible()
        page.click(".session-actions a")
        expect(page.locator(".irregular-word h2")).to_contain_text("ille")
        self.goto(page, "#/grammatik/unregelmaessig?wort=stammformen")
        page.get_by_role("link", name="Dazu üben").click()
        expect(page.locator(".session-head h1")).to_have_text("Stammformen · Gemischt")
        for thema in ("formen", "stammformen"):
            for art in ("mc", "connect", "table", "errors", "build"):
                self.goto(page, f"#/uebung?thema={thema}&art={art}&n=3")
                expect(page.locator(".tabula")).to_be_visible()
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth - window.innerWidth"), 0, f"{thema}/{art}")
        self.assertEqual(self.errors, [])

    def test_macrons_switch(self):
        page = self.open("#/unterricht")
        box = page.get_by_label("Längenzeichen (ā, ē, ī) anzeigen")
        page.click("summary:has-text('Weitere Einstellungen')")
        expect(box).not_to_be_checked()
        with page.expect_navigation():
            box.check()
        page.wait_for_selector("html[data-ready]")
        page.click("summary:has-text('Weitere Einstellungen')")
        expect(box).to_be_checked()
        self.goto(page, "#/grammatik/wort/fero")
        expect(page.locator("main")).to_contain_text("ferēbāmus")
        self.goto(page, "#/woerter/acer")
        expect(page.locator("main")).to_contain_text("ācrī")
        self.goto(page, "#/woerter?q=amabamus")
        expect(page.locator("td.found").first).to_have_text("amābāmus")
        for route in ("#/grammatik/tabellen", "#/woerter/pronomen-ille", "#/spiele/wuerfel", "#/spiele/paare", "#/arbeitsblaetter", "#/uebung?thema=alles&art=mixed&n=6"):
            self.goto(page, route)
            self.assertNotIn("konnte nicht", page.locator("main").inner_text(), route)
        self.assertEqual(self.errors, [])
        self.goto(page, "#/unterricht")
        page.click("summary:has-text('Weitere Einstellungen')")
        with page.expect_navigation():
            box.uncheck()
        page.wait_for_selector("html[data-ready]")
        self.goto(page, "#/grammatik/wort/fero")
        expect(page.locator("main")).to_contain_text("ferebamus")
        self.assertEqual(self.errors, [])

    def test_privacy_page(self):
        page = self.open("#/")
        page.click(".site-footer a[href='#/datenschutz']")
        expect(page.locator("main h1")).to_have_text("Datenschutz")
        expect(page.locator("main")).to_contain_text("GitHub Pages")
        self.assertEqual(page.evaluate("document.documentElement.scrollWidth - window.innerWidth"), 0)
        self.assertEqual(self.errors, [])

    def test_copy_without_clipboard_api(self):
        # So verhält sich der Browser, wenn die Seite ohne „https“ über eine IP-Adresse läuft.
        page = self.open("#/spiele")
        page.evaluate("""() => {
            Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined, configurable: true });
            document.addEventListener('copy', () => {
                const field = document.activeElement;
                window.copied = field.value.slice(field.selectionStart, field.selectionEnd);
            });
        }""")
        page.get_by_role("button", name="Link kopieren").click()
        expect(page.locator(".share-toast")).to_have_text("Link kopiert.")
        self.assertEqual(page.evaluate("window.copied"), page.url)
        self.assertEqual(page.locator("textarea").count(), 0)
        self.assertEqual(self.errors, [])

    def test_offline_switch(self):
        page = self.open("#/hilfe/offline", workers="allow", clock=False)
        state = page.locator("#offline-state")
        expect(state).to_have_text("vollständig gespeichert", timeout=20000)
        counts = "async () => [(await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length]"
        page.locator("#offline-toggle").click()
        expect(state).to_have_text("ausgeschaltet")
        self.assertEqual(page.evaluate(counts), [0, 0])
        page.reload()
        page.wait_for_selector("html[data-ready]")
        expect(page.locator("#net-status")).to_have_text("Offline-Speicher aus")
        self.assertEqual(page.evaluate(counts), [0, 0])
        page.locator("#offline-toggle").click()
        expect(state).to_have_text("vollständig gespeichert", timeout=20000)
        self.assertEqual(self.errors, [])

    def test_navigation(self):
        page = self.open()
        for route in ROUTES:
            self.goto(page, route)
            expect(page.locator("main h1"), route).to_be_visible()
            self.assertNotIn("konnte nicht", page.locator("main").inner_text(), route)
        # Die letzte Seite ist eine laufende Übung: Dort ist die Navigation ausgeblendet.
        expect(page.locator(".site-header")).to_be_hidden()
        page.get_by_role("link", name="Beenden").click()
        page.click('#main-nav a[href="#/grammatik"]')
        expect(page.locator('#main-nav a[aria-current="page"]')).to_have_text("Grammatik")
        self.assertEqual(self.errors, [])

    def test_laptop_fits_without_scrolling(self):
        page = self.open(viewport={"width": 1366, "height": 650})
        for topic, kind in SESSIONS:
            with self.subTest(topic=topic, kind=kind):
                self.goto(page, f"#/uebung?thema={topic}&art={kind}&n=5")
                page.reload()
                page.wait_for_selector(".question")
                bottom = page.evaluate(
                    "Math.max(...[...document.querySelectorAll('.question button, .question input, .question td')]"
                    ".map(e => e.getBoundingClientRect().bottom))"
                )
                self.assertLessEqual(bottom, 650)

    def test_all_exercise_types_right_and_wrong(self):
        page = self.open()
        for topic, kind in SESSIONS:
            with self.subTest(topic=topic, kind=kind):
                self.play(page, topic, kind, count=5, wrong_every=3)
        self.assertEqual(self.errors, [])

    def test_progress_is_saved(self):
        page = self.open()
        self.play(page, "kasus", "mc", count=5, wrong_every=5)
        page.reload()
        self.goto(page, "#/fortschritt")
        stats = page.locator(".stat strong").all_inner_texts()
        self.assertEqual(stats, ["1", "5", "4", "1", "80 %"])
        expect(page.locator(".meter-row")).to_contain_text("80 % · 4 von 5")
        page.get_by_role("button", name="Fortschritt löschen").click()
        page.get_by_role("button", name="Endgültig löschen").click()
        expect(page.locator(".stat strong").first).to_have_text("0")

    def test_touch(self):
        page = self.open(viewport={"width": 1280, "height": 800}, has_touch=True)
        for kind in ("mc", "assign", "connect"):
            with self.subTest(kind=kind):
                self.play(page, "personalendungen", kind, count=3, press="tap")
        self.play(page, "konjugationen", "table", count=3, press="tap")

    def test_drag_and_drop(self):
        page = self.open("#/uebung?thema=kasus&art=assign&n=3")
        tile = page.locator(".bank .tile").first
        text = tile.inner_text()
        target = page.locator("[data-slot]").nth(2)
        start, end = tile.bounding_box(), target.bounding_box()
        page.mouse.move(start["x"] + start["width"] / 2, start["y"] + start["height"] / 2)
        page.mouse.down()
        page.mouse.move(end["x"] + end["width"] / 2, end["y"] + end["height"] / 2, steps=8)
        page.mouse.up()
        expect(target).to_have_text(text)
        expect(page.locator(".bank .tile")).to_have_count(4)

    def test_keyboard(self):
        page = self.open("#/uebung?thema=personalendungen&art=mc&n=3")
        page.keyboard.press("1")
        expect(page.locator(".feedback")).to_be_visible()
        page.keyboard.press("Enter")
        expect(page.locator(".session-count")).to_have_text("Frage 2 von 3")

    def test_classroom_start(self):
        page = self.open("#/unterricht")
        page.get_by_role("button", name="Konjugationen").click()
        page.get_by_role("button", name="Lückentext").click()
        page.get_by_role("group", name="Anzahl der Fragen").get_by_role("button", name="5", exact=True).click()
        page.click("#start-session")
        expect(page.locator(".progress-steps li")).to_have_count(5)
        expect(page.locator(".session-head h1")).to_have_text("Konjugationen · Lückentext")

    def test_tug_of_war(self):
        page = self.open("#/spiele/tauziehen")
        questions = page.evaluate(BUILD_QUESTIONS, {"topic": "personalendungen", "type": "mc", "count": 20, "seed": SEED})
        page.get_by_role("button", name="Spiel starten").click()
        # Romulus antwortet immer richtig, Remus immer falsch: Sieg nach vier Zügen.
        for turn in range(7):
            question = questions[turn]
            answer = question["answer"] if turn % 2 == 0 else (question["answer"] + 1) % len(question["options"])
            page.locator(f'[data-option="{answer + 1}"]').click()
            page.locator(".question-controls button").click()
        expect(page.locator(".result")).to_contain_text("Team Romulus gewinnt.")

    def test_memory(self):
        page = self.open("#/spiele/paare")
        page.get_by_role("button", name="Spiel starten").click()
        cards = page.locator(".memory-card")
        expect(cards).to_have_count(12)
        positions = {}
        for index in range(12):
            positions.setdefault(cards.nth(index).get_attribute("data-pair"), []).append(index)
        for first, second in positions.values():
            cards.nth(first).click()
            cards.nth(second).click()
        expect(page.locator(".memory-status")).to_contain_text("Team Romulus gewinnt!")

    def test_dice(self):
        page = self.open("#/spiele/wuerfel")
        page.get_by_role("button", name="Aufdecken").click()
        expect(page.locator(".dice-solution .latin")).to_be_visible()
        page.get_by_role("button", name="Nomen").click()
        expect(page.locator(".dice-hidden")).to_be_visible()

    def test_responsive(self):
        page = self.open()
        for width, height in ((360, 740), (768, 1024), (1366, 768), (1920, 1080), (3840, 2160)):
            page.set_viewport_size({"width": width, "height": height})
            for route in ROUTES:
                with self.subTest(width=width, route=route):
                    self.goto(page, route)
                    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                    self.assertLessEqual(overflow, 0)

    def test_touch_targets(self):
        page = self.open(viewport={"width": 390, "height": 844}, has_touch=True)
        for route in ROUTES:
            with self.subTest(route=route):
                self.goto(page, route)
                small = page.evaluate(
                    """() => [...document.querySelectorAll('main button, main .button, main .chip, main select, main input[type=text]')]
                          .filter(e => e.offsetParent)
                          .map(e => ({ text: e.textContent.trim().slice(0, 30), h: e.getBoundingClientRect().height }))
                          .filter(e => e.h < 40)"""
                )
                self.assertEqual(small, [])

    def test_mobile_menu(self):
        page = self.open(viewport={"width": 390, "height": 844})
        expect(page.locator("#main-nav")).to_be_hidden()
        page.click("#menu-button")
        page.click('#main-nav a[href="#/unterricht"]')
        expect(page.locator("main h1")).to_have_text("Unterricht")
        expect(page.locator("#main-nav")).to_be_hidden()

    def test_share_and_footer(self):
        page = self.open("#/unterricht", permissions=["clipboard-read", "clipboard-write"])
        expect(page.locator(".tct")).to_contain_text("TheCraftedTech")
        page.get_by_role("button", name="Link kopieren").click()
        expect(page.locator(".share-toast")).to_have_text("Link kopiert.")
        self.assertTrue(page.evaluate("navigator.clipboard.readText()").endswith("#/unterricht"))

    def test_native_share_menu(self):
        page = self.open("#/")
        # System-Teilen (Apple, Android, Windows) nachstellen und den Aufruf abfangen.
        page.context.add_init_script("navigator.share = async (data) => { window.shared = data; };")
        self.goto(page, "#/grammatik")
        page.reload()
        page.wait_for_selector("html[data-ready]")
        page.get_by_role("button", name="Teilen", exact=True).click()
        self.assertTrue(page.evaluate("window.shared.url").endswith("#/grammatik"))

    def test_exercise_overview(self):
        page = self.open("#/uebungen")
        expect(page.locator(".type-list .chip:visible")).to_have_count(0)
        page.locator("#art-build summary").click()
        page.locator("#art-build").get_by_role("link", name="Deklinationen").click()
        expect(page.locator(".session-head h1")).to_have_text("Deklinationen · Tabelle zusammensetzen")

    def test_worksheet_print(self):
        import io

        from pypdf import PdfReader

        page = self.open("#/arbeitsblaetter?art=uebung&thema=konjugationen&arten=mc,cloze,table&nummer=5&loesung=1")
        expect(page.locator(".sheet .sheet-section")).to_have_count(6)
        page.emulate_media(media="print")
        for selector in (".site-header", ".site-footer", "main .card", ".print-credit"):
            expect(page.locator(selector).first).to_be_hidden()
        expect(page.locator(".sheet")).to_be_visible()
        texts = [p.extract_text() for p in PdfReader(io.BytesIO(page.pdf(prefer_css_page_size=True))).pages]
        self.assertGreaterEqual(len(texts), 2)
        for number, text in enumerate(texts, start=1):
            self.assertIn("TheCraftedTech", text, f"Seite {number}")
        self.assertIn("Lösungen", "".join(texts))

    def test_static_pdfs(self):
        import json

        from pypdf import PdfReader

        root = Path(__file__).resolve().parents[2]
        for entry in json.loads((root / "data/exercises/pdfs.json").read_text(encoding="utf-8")):
            with self.subTest(file=entry["file"]):
                pages = PdfReader(root / "assets/pdf" / entry["file"]).pages
                self.assertGreaterEqual(len(pages), 1)
                for page in pages:
                    self.assertIn("TheCraftedTech", page.extract_text())

    def test_worksheet_options(self):
        page = self.open("#/arbeitsblaetter")
        page.get_by_role("button", name="Tabelle", exact=True).click()
        expect(page.locator(".sheet table")).to_have_count(1)
        page.get_by_label("Leer zum Ausfüllen").check()
        self.assertEqual(page.locator(".sheet tbody td").all_inner_texts(), [""] * 6)
        page.get_by_role("button", name="Grammatikübersicht").click()
        expect(page.locator(".sheet-head h2")).to_have_text("Personalendungen")

    def test_offline(self):
        page = self.open(workers="allow", clock=False)
        expect(page.locator("#net-status")).to_have_text("Offline bereit", timeout=20000)
        page.context.set_offline(True)
        page.reload()
        page.wait_for_selector("html[data-ready]")
        expect(page.locator("#net-status")).to_have_text("Offline")
        for route in ROUTES:
            self.goto(page, route)
            self.assertNotIn("konnte nicht", page.locator("main").inner_text(), route)
        self.goto(page, "#/uebung?thema=deklinationen&art=mc&n=3")
        expect(page.locator(".option").first).to_be_visible()
        for path in ("assets/pdf/kasus-uebersicht.pdf", "assets/brand/tct-logo.webp", "assets/icons/icon.svg"):
            self.assertEqual(page.evaluate("async (p) => (await fetch(p)).status", path), 200, path)
        # Auch der Aufruf ohne „index.html“ muss offline gehen.
        page.goto(self.base.replace("index.html", ""))
        page.wait_for_selector("html[data-ready]")


if __name__ == "__main__":
    unittest.main(verbosity=2)
