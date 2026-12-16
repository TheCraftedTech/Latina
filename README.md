# Latina

Latein-Grammatik für den Unterricht (ab Klasse 6): nachschlagen, gemeinsam an der Tafel üben,
spielen und Arbeitsblätter drucken. Reine Website ohne Konto, Server oder Datenbank; nach dem
ersten Aufruf auch ohne Internet nutzbar.

## Was drin ist

- **Unterricht:** Thema wählen, „Übung starten“. Nummerierte Fortschrittsleiste, sofortige
  Rückmeldung mit Erklärung, Ergebnisübersicht.
- **Sieben Übungsarten:** Multiple Choice, Zuordnen, Verbinden, Lückentext, Tabelle
  vervollständigen, Fehler finden, Tabelle zusammensetzen.
- **Grammatik:** zwölf Themen, ein Tabellengenerator und eine Wörterliste mit rund 1000 Wörtern,
  die auch gebeugte Formen findet (z. B. „tulerunt“).
- **Lernspiele:** Tauziehen, Paare finden, Formenwürfel.
- **Arbeitsblätter:** Übungsblätter, Tabellen und Übersichten drucken oder als PDF speichern,
  auf Wunsch mit Lösungsblatt.
- **Fortschritt:** bleibt nur im Speicher des Browsers.

## Lokal starten

Die Seite muss über einen Webserver laufen (Doppelklick auf `index.html` genügt nicht).

```
python tools/serve.py
```

Dann <http://127.0.0.1:8000/> öffnen. Es gibt keinen Build-Schritt.

## Veröffentlichen mit GitHub Pages

1. Änderungen nach GitHub übertragen (`git push`).
2. Im Repository: **Settings → Pages → Build and deployment → Deploy from a branch**,
   Branch `main`, Ordner `/ (root)`.
3. Die Seite erscheint unter `https://thecraftedtech.github.io/Latina/`.

Diese Adresse steht in `index.html` (Vorschaubild, canonical) und in `404.html`. Bei einem anderen
Namen oder einer eigenen Domain dort anpassen.

## Nach jeder Änderung

```
python tools/build_precache.py
```

Das aktualisiert die Liste der Offline-Dateien und die Versionsnummer im Service Worker. Ohne
diesen Schritt sehen Besucher weiter den alten Stand. `--check` prüft nur.

## Tests

Grammatik- und Übungslogik (Node 20 oder neuer, keine Pakete nötig):

```
node --test tests/unit/
```

Browsertests (Python und Microsoft Edge); die Pakete bleiben in der lokalen Umgebung `.venv`:

```
python -m venv .venv
.venv\Scripts\python -m pip install -r tools/requirements.txt
.venv\Scripts\python tests\e2e\test_app.py
```

Unter macOS und Linux heißt der Pfad `.venv/bin/python`. Ohne Edge zusätzlich
`.venv/bin/python -m playwright install chromium`.

## Werkzeuge

| Befehl | Zweck |
| --- | --- |
| `tools/make_assets.py [icons] [screens] [pdfs]` | Icons, Vorschaubild, Screenshots, fertige PDFs neu erzeugen |
| `tools/build_precache.py` | Offline-Liste und Version schreiben |
| `tools/import_vocabulary.py` | großes Wörterbuch neu bauen (siehe [GRAMMAR_DATA](docs/GRAMMAR_DATA.md)) |

## Aufbau

```
index.html, service-worker.js, manifest.webmanifest
css/        Gestaltung, Druckansicht
js/core/    Daten laden, Speicher, Offline, Zufall
js/grammar/ Formenlehre ohne Oberfläche
js/exercises/, js/games/, js/print/
js/views/   je eine Seite
data/       Grammatik, Wortschatz, Sätze, Themen (JSON)
tests/, tools/, docs/
```

## Dokumentation

- [Projektnotizen](docs/PROJECT_NOTES.md): Stand, Entscheidungen, offene Punkte, bekannte Fehler
- [Grammatikdaten](docs/GRAMMAR_DATA.md)
- [Änderungen](docs/CHANGELOG.md)
- [Quellen und Lizenzen](docs/LICENCES.md)

© 2026 TheCraftedTech
