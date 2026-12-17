<p align="center">
  <img src="assets/icons/icon.svg" alt="" width="96" height="96">
</p>

<h1 align="center">Latina</h1>

<p align="center">
  <strong>Latein-Grammatik gemeinsam üben, ab Klasse 6.</strong><br>
  An der Tafel, am Laptop oder auf dem Tablet. Ohne Konto, ohne Werbung, auch ohne Internet.
</p>

<p align="center">
  <a href="https://thecraftedtech.github.io/Latina/"><strong>→ Latina im Browser öffnen</strong></a>
</p>

![Startseite mit der zerlegten Verbform amabamus](assets/screenshots/start.png)

## Was Latina kann

| | |
| --- | --- |
| **Unterricht** | Thema wählen, „Übung starten“, gemeinsam lösen. Sofortige Rückmeldung mit Erklärung. |
| **Übungen** | Sieben Arten: Multiple Choice, Zuordnen, Verbinden, Lückentext, Tabelle vervollständigen, Fehler finden, Tabelle zusammensetzen. |
| **Grammatik** | Sechzehn Themen mit Tabellen, Merksprüchen und Eselsbrücken. |
| **Unregelmäßige Wörter** | *esse, posse, ire, ferre, velle, nolle, ille, hic, vis* und viele mehr mit allen Formen. |
| **Wörter** | Eine beliebige Form eintippen („tulerunt“, „corporibus“) und alle Tabellen sehen. Über 41 000 Wörter. |
| **Vokabeltrainer und Lektionen** | Karteikasten mit fünf Fächern; eigene Wortlisten als Link an die Klasse. |
| **Lernspiele** | Quizwand, Satz-Detektiv, Sortierkisten, Tauziehen, Paare finden, Formenwürfel, „Wer ist dran?“ |
| **Drucken** | Arbeitsblätter mit Lösungen, Vokabelkärtchen, Vokabeltests für zwei Gruppen. |

Geübt werden Deklinationen und Konjugationen, außerdem AcI, Participium coniunctum, Ablativus
absolutus, Relativsätze, Fragewörter, Deponentien, Partizipien, unregelmäßige Formen und
Stammformen.

## Einblicke

| | |
| :---: | :---: |
| ![Eine Übung an der Tafel](assets/screenshots/tafel.png)<br>Üben an der Tafel | ![Nachschlagen der Form tulerunt](assets/screenshots/woerter.png)<br>Jede Form nachschlagen |
| ![Die Formen von ille](assets/screenshots/unregelmaessig.png)<br>Unregelmäßige Wörter | ![Übersicht der Lernspiele](assets/screenshots/spiele.png)<br>Spiele für die Klasse |

## In drei Schritten zur ersten Stunde

1. **[Latina öffnen](https://thecraftedtech.github.io/Latina/)** und „Unterricht“ wählen.
2. Unter **Weitere Einstellungen** festlegen, was die Klasse schon kennt (voreingestellt ist nur
   das Präsens Indikativ Aktiv).
3. Thema antippen und **Übung starten**.

Es gibt nichts zu installieren und niemanden anzumelden.

### Gut zu wissen

- **Ohne Internet:** Latina speichert sich beim ersten Besuch auf dem Gerät. Unter
  **Hilfe → Ohne Internet** lässt sich das abschalten; die gespeicherten Dateien werden dann
  gelöscht.
- **Längenzeichen (ā, ē, ī):** unter **Unterricht → Weitere Einstellungen** zuschaltbar. Ohne
  Längen bleiben Übungssätze, einige unveränderliche Wörter, 64 Wörter des großen Verzeichnisses
  und eigene Stammformen, die ohne Zeichen eingetippt werden.
- **Grundwortschatz oder groß:** Übungen und Spiele laufen auf Wunsch mit rund 970 Verben, Nomen
  und Adjektiven.
- **Lektionen:** Unter **Wörter → Lektionen** je Zeile ein Wort eintragen (`porta` oder mit der
  Bedeutung aus dem Buch `porta = die Tür`). Der Link enthält die ganze Liste, hochgeladen wird
  nichts.
- **Unregelmäßige Wörter:** unter **Grammatik**. „Formen verdecken“ macht daraus eine
  Tafelabfrage oder ein Lückenblatt, „Dazu üben“ fragt genau dieses Wort ab.

## Stand der Inhalte

Die Wortformen wurden gegen das Wiktionary geprüft. **Von einer Lehrkraft gegengelesen sind die
Inhalte noch nicht**, vor allem die deutschen Bedeutungen, die Beispielsätze und die
Merksprüche. Fehler bitte als [Issue melden](https://github.com/TheCraftedTech/Latina/issues).

## Datenschutz

Kein Konto, keine Cookies, kein Tracking. Ergebnisse, Einstellungen und Namen bleiben im Browser.
Beim Aufruf speichert der Hoster GitHub Pages die IP-Adresse. Die vollständige Erklärung steht
[auf der Website](https://thecraftedtech.github.io/Latina/#/datenschutz).

## Für Entwickler

Vanilla JavaScript, HTML und CSS. Kein Build-Schritt, keine Laufzeit-Pakete, keine fremden Server.

<details>
<summary><strong>Lokal starten</strong></summary>

Die Seite muss über einen Webserver laufen (Doppelklick auf `index.html` genügt nicht).

```
python tools/serve.py
```

Dann <http://127.0.0.1:8000/> öffnen.

</details>

<details>
<summary><strong>Mit GitHub Pages veröffentlichen</strong></summary>

1. Änderungen nach GitHub übertragen (`git push`).
2. Im Repository: **Settings → Pages → Build and deployment → Deploy from a branch**,
   Branch `main`, Ordner `/ (root)`.
3. Die Seite erscheint unter `https://thecraftedtech.github.io/Latina/`.

Diese Adresse steht in `index.html` (Vorschaubild, canonical) und in `404.html`. Bei einem anderen
Namen oder einer eigenen Domain dort anpassen, ebenso in dieser README. Die Datenschutzseite
(`js/views/privacy.js`) nennt GitHub Pages und TheCraftedTech; wer die Website selbst betreibt,
ersetzt diese Angaben durch die eigenen.

**Bei Google anmelden:** In der [Search Console](https://search.google.com/search-console) die
Property `https://thecraftedtech.github.io/Latina/` („URL-Präfix“) anlegen, bestätigen und unter
„Sitemaps“ `sitemap.xml` einreichen. Google führt nur die Startseite, weil alle anderen Ansichten
hinter `#` liegen.

</details>

<details>
<summary><strong>Nach jeder Änderung und Tests</strong></summary>

```
python tools/build_precache.py
```

Das aktualisiert die Liste der Offline-Dateien und die Versionsnummer im Service Worker. Ohne
diesen Schritt sehen Besucher mit Offline-Speicher weiter den alten Stand. `--check` prüft nur.

Grammatik- und Übungslogik (Node 20 oder neuer, keine Pakete nötig):

```
node --test tests/unit/*.test.js
```

Browsertests (Python und Microsoft Edge); die Pakete bleiben in der lokalen Umgebung `.venv`:

```
python -m venv .venv
.venv\Scripts\python -m pip install -r tools/requirements.txt
.venv\Scripts\python tests\e2e\test_app.py
```

Unter macOS und Linux heißt der Pfad `.venv/bin/python`. Ohne Edge zusätzlich
`.venv/bin/python -m playwright install chromium`.

</details>

<details>
<summary><strong>Aufbau und Werkzeuge</strong></summary>

```
index.html, service-worker.js, manifest.webmanifest
css/              Gestaltung, Druckansicht
js/core/          Daten laden, Speicher, Offline, Zufall
js/grammar/       Formenlehre ohne Oberfläche
js/grammar/morph/ Formenbildung aus den Stammformen
js/exercises/, js/games/, js/print/
js/views/         je eine Seite
data/             Grammatik, Wortschatz, Sätze, Themen (JSON)
tests/, tools/, docs/
```

| Befehl | Zweck |
| --- | --- |
| `tools/build_precache.py` | Offline-Liste und Version schreiben |
| `tools/make_assets.py [icons] [screens] [pdfs]` | Icons, Vorschaubild, Screenshots, fertige PDFs neu erzeugen |
| `tools/import_vocabulary.py <core.csv> <ordner>` | Wörterbuch neu bauen |
| `tools/derive_practice_words.mjs` | Zusatzwörter für Übungen und Spiele ableiten |
| `tools/extract_lexicon.py`, `tools/build_lexicon.mjs` | großes Formenverzeichnis neu bauen und prüfen |
| `tools/verify_morphology.mjs <ordner>` | gebildete Formen mit der Quelle vergleichen |
| `tools/check_meanings.mjs <datei>` | deutsche Bedeutungen mit dem deutschen Wiktionary vergleichen |

</details>

<details>
<summary><strong>Wie die Formen entstehen</strong></summary>

Die unregelmäßigen Wörter stehen ausgeschrieben in `data/grammar/irregular.json` und
`data/pronouns/pronouns.json`. Von allen anderen Wörtern sind nur die Stammformen gespeichert
(z. B. `mitto, mittere, misi, missum`); alle Formen bildet die App nach den Regeln:

- **Verben:** alle Konjugationen; Indikativ und Konjunktiv in allen Zeiten, Aktiv und Passiv,
  Imperative, Infinitive, Partizipien, Gerundium, Gerundivum, Supinum; dazu Deponentien,
  Semideponentien, unpersönliche und unregelmäßige Verben samt Zusammensetzungen.
- **Nomen:** alle fünf Deklinationen, i-Stämme, Neutra, Pluralwörter und Sonderfälle.
- **Adjektive:** drei Formenklassen, Steigerung und Adverbien; Zahlwörter.
- **Pronomen:** ausgeschriebene Tabellen.

Jedes Wort des großen Verzeichnisses ist gegen die Tabellen des Wiktionary geprüft, zusammen über
1,2 Millionen Formen. 99,6 % der Wörter entstehen allein nach Regeln; bei den übrigen sind die
abweichenden Formen als Ausnahme gespeichert. Rund 100 Wörter, die sich auch so nicht fehlerfrei
bilden lassen, fehlen.

</details>

Mehr in den [Projektnotizen](docs/PROJECT_NOTES.md), den [Grammatikdaten](docs/GRAMMAR_DATA.md)
und den [Änderungen](docs/CHANGELOG.md).

## Lizenz

| Was | Lizenz |
| --- | --- |
| Programmcode | [MIT](LICENSE) |
| Wortdaten, Sätze, Erklärtexte, fertige PDFs | [CC BY-SA 4.0](data/LICENSE.md) |
| Schrift Plus Jakarta Sans | [SIL OFL 1.1](assets/brand/OFL-PlusJakartaSans.txt) |
| Name und Logo „TheCraftedTech“ | nicht freigegeben |

Der Wortschatz stützt sich auf die *Latin Core Vocabulary* der Dickinson College Commentaries
(CC BY-SA) sowie das englische und deutsche Wiktionary (CC BY-SA 4.0). Alle Einzelheiten stehen
unter [Quellen und Lizenzen](docs/LICENCES.md).

---

© 2026 TheCraftedTech
