# Latina

Latein-Grammatik für den Unterricht (ab Klasse 6): nachschlagen, gemeinsam an der Tafel üben,
Vokabeln lernen, spielen und Arbeitsblätter drucken. Reine Website ohne Konto, Server oder
Datenbank. Auf Wunsch wird sie auf dem Gerät gespeichert und läuft dann ohne Internet.

![Übung an der Tafel](assets/screenshots/tafel.png)

## Was drin ist

| Bereich | Inhalt |
| --- | --- |
| **Unterricht** | Thema wählen, „Übung starten“. Nummerierte Fortschrittsleiste, sofortige Rückmeldung mit Erklärung, Ergebnisübersicht. |
| **Übungen** | Multiple Choice, Zuordnen, Verbinden, Lückentext, Tabelle vervollständigen, Fehler finden, Tabelle zusammensetzen. |
| **Grammatik** | Sechzehn Themen mit Tabellen, darunter eine Seite mit Merksprüchen und Eselsbrücken. |
| **Unregelmäßige Wörter** | *esse, posse, īre, ferre, velle, nōlle, ille, hic, vīs* und viele mehr: alle Formen fest ausgeschrieben, nebeneinander im Überblick, mit Stammformen zum Lernen, druckbar. „Formen verdecken“ macht daraus eine Tafelabfrage (antippen deckt auf) oder ein Lückenblatt; „Dazu üben“ fragt genau dieses Wort ab. |
| **Wörter** | Irgendeine Form eines lateinischen Wortes eintippen („tulerunt“, „corporibus“) und sofort alle Tabellen sehen. Über 41 000 Wörter; unbekannte werden nach den Regeln gebeugt und als Vermutung gekennzeichnet. |
| **Stammformen selbst eingeben** | Stammformen aus dem Lehrbuch eintippen, alle Tabellen bekommen. |
| **Vokabeltrainer** | Karteikasten mit fünf Fächern; häufigste Wörter, eine Wortart oder eine eigene Lektionsliste. |
| **Lektionen** | Vokabeln einer Lektion zusammenstellen und als Link an die Klasse geben; damit üben, spielen, Arbeitsblätter erstellen. |
| **Lernspiele** | Für die Tafel: Quizwand, Satz-Detektiv, Sortierkisten, Tauziehen, Paare finden, Formenwürfel und „Wer ist dran?“ (Namen auslosen). Tauziehen und Paare finden auch mit den Vokabeln einer Lektion. |
| **Arbeitsblätter** | Übungsblätter, Tabellen und Übersichten drucken oder als PDF speichern, auf Wunsch mit Lösungsblatt. |
| **Fortschritt** | Bleibt im Speicher des Browsers und lässt sich löschen. |

Dazu kommen Übungen zu den **unregelmäßigen Formen** (alle Wörter der Seite oben) und zu den **Stammformen**.
Außerdem gibt es eigene Übungen zu **Participium coniunctum und Ablativus absolutus** (16 feste Sätze mit
Erklärseite), zu den **Fragewörtern** (quis, quid, ubi, cur …), zu **ire, ferre, velle, nolle, malle**, zu den **i-Stämmen** (civis, urbs, mare; unter Deklinationen zuschalten), zu **Deponentien** (aktiv oder
passiv übersetzen?), zu **Partizipien** (PPA, PPP, PFA: erkennen, übersetzen, KNG,
Tabellen) und zum **AcI** (20 feste Sätze: Satzteile bestimmen, ergänzen, übersetzen,
Zeitverhältnis). Außerdem **Relativsätze** (21 feste Sätze: Form wählen, Kasus und Bezugswort
bestimmen) und **ille, iste, ipse, idem**. Dieser spätere Stoff gehört nicht zu „Alles gemischt“.

Übungen und Spiele laufen wahlweise mit dem Grundwortschatz oder mit dem großen Wortschatz
(rund 970 Verben, Nomen und Adjektive). Für die Verbaufgaben stellt die Lehrkraft ein, was die
Klasse kennt: sechs Zeiten, Aktiv und Passiv, Indikativ und Konjunktiv. Voreingestellt ist das
Präsens Indikativ Aktiv.

### Längenzeichen

Unter **Unterricht → Weitere Einstellungen** lässt sich „Längenzeichen (ā, ē, ī) anzeigen“
einschalten; voreingestellt ist es aus. Die Seite lädt dann einmal neu und zeigt Wörter, Formentabellen,
Aufgaben, Spiele und Arbeitsblätter mit Längen. Gesucht und getippt werden darf weiter ohne.
Ohne Längen bleiben Übungssätze, Wörter, die nicht gebeugt werden (außer in den festen Listen),
64 Wörter des großen Verzeichnisses, deren Längen sich nicht bestätigen ließen, und eigene
Stammformen, die ohne Zeichen eingetippt werden.

### Lektionen weitergeben

Unter **Wörter → Lektionen** tippt die Lehrkraft je Zeile ein Wort ein (`porta`, oder mit der
Bedeutung aus dem Buch: `porta = die Tür`). Der Link der fertigen Lektion enthält die ganze Liste:
Wer ihn öffnet, kann die Wörter im Vokabeltrainer üben oder „In Übungen verwenden“ wählen. Dann
fragt das Thema **Vokabeln** (Unterricht, Übungen, Tauziehen, Paare finden, Arbeitsblätter) genau
diese Wörter mit euren Bedeutungen ab. Es wird nichts hochgeladen.

### Vokabelkärtchen

Aus einer Lektion („Kärtchen“) oder aus dem Vokabeltrainer („Kärtchen drucken“): 8 oder 16 je
A4-Blatt, beidseitig (an der langen Kante wenden) oder als Streifen zum Falten.

### Vokabeltest

An derselben Stelle: ein Test zum Ausdrucken mit Namenszeile, Punkten und Note, Latein → Deutsch,
Deutsch → Latein oder gemischt, für eine oder zwei Gruppen. Gruppe A und B bekommen dieselben
Wörter in anderer Reihenfolge; Lösungsblätter sind auf Wunsch dabei.

### Unregelmäßige Wörter

Unter **Grammatik → Unregelmäßige Wörter**. Die Formen stehen ausgeschrieben in
`data/grammar/irregular.json` (Pronomen in `data/pronouns/pronouns.json`), sie entstehen nicht erst
beim Anzeigen. Verglichen wurden sie mit dem Wiktionary (Stand 17.12.2026); wo dieses abweicht oder
nichts führt, gilt die Grammatik von Allen & Greenough. Einzelheiten:
[docs/GRAMMAR_DATA.md](docs/GRAMMAR_DATA.md).

### Formenbildung

Für alle anderen Wörter sind nur die Stammformen gespeichert (z. B. `mitto, mittere, misi, missum`). Alle Formen bildet
die App selbst nach den Regeln:

- **Verben:** alle Konjugationen; Indikativ und Konjunktiv in allen Zeiten, Aktiv und Passiv,
  Imperative, Infinitive, Partizipien, Gerundium, Gerundivum, Supinum. Deponentien,
  Semideponentien, unpersönliche und unvollständige Verben, *sum, possum, eo, fero, volo, nolo,
  malo, fio* samt Zusammensetzungen.
- **Nomen:** alle fünf Deklinationen, i-Stämme, Neutra, Pluralwörter und Sonderfälle
  (*vis, domus, deus, bos, nemo* …).
- **Adjektive:** drei Formenklassen, Steigerung (auch unregelmäßig) und Adverbien; Zahlwörter.
- **Pronomen:** ausgeschriebene Tabellen.

Geprüft ist jedes Wort des großen Verzeichnisses gegen die Tabellen des Wiktionary, zusammen über
1,2 Millionen Formen. 99,6 % der Wörter entstehen allein nach Regeln; bei den übrigen sind die
abweichenden Formen als Ausnahme zum Wort gespeichert. Wörter, die sich auch so nicht fehlerfrei
bilden lassen (rund 100), fehlen im Verzeichnis.

### Offline

Unter **Hilfe → Ohne Internet** (oder über die Anzeige „Online“ in der Fußzeile) lässt sich das
Speichern auf dem Gerät ein- und ausschalten. Beim Ausschalten werden die gespeicherten Dateien
gelöscht.

## Lokal starten

Die Seite muss über einen Webserver laufen (Doppelklick auf `index.html` genügt nicht).

```
python tools/serve.py
```

Dann <http://127.0.0.1:8000/> öffnen. Es gibt keinen Build-Schritt und keine Pakete.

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
diesen Schritt sehen Besucher mit Offline-Speicher weiter den alten Stand. `--check` prüft nur.

## Tests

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

## Werkzeuge

| Befehl | Zweck |
| --- | --- |
| `tools/build_precache.py` | Offline-Liste und Version schreiben |
| `tools/make_assets.py [icons] [screens] [pdfs]` | Icons, Vorschaubild, Screenshots, fertige PDFs neu erzeugen |
| `tools/import_vocabulary.py <core.csv> <ordner>` | Wörterbuch neu bauen |
| `tools/derive_practice_words.mjs` | Zusatzwörter für Übungen und Spiele ableiten |
| `tools/extract_lexicon.py`, `tools/build_lexicon.mjs` | großes Formenverzeichnis neu bauen und prüfen |
| `tools/verify_morphology.mjs <ordner>` | gebildete Formen mit der Quelle vergleichen |
| `tools/check_meanings.mjs <datei>` | deutsche Bedeutungen mit dem deutschen Wiktionary vergleichen |

Einzelheiten in [GRAMMAR_DATA](docs/GRAMMAR_DATA.md).

## Aufbau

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

## Woher der Wortschatz kommt

- **Auswahl der häufigsten Wörter:** Dickinson College Commentaries, *Latin Core Vocabulary*
  (CC BY-SA).
- **Zusätzlicher Schulwortschatz:** eigene Auswahl für dieses Projekt.
- **Stammformen:** englisches Wiktionary (CC BY-SA 4.0) über kaikki.org.
- **Großes Formenverzeichnis** (`data/lexicon/`): englisches Wiktionary, deutsche Bedeutungen aus
  dem deutschen Wiktionary (beide CC BY-SA 4.0).
- **Deutsche Bedeutungen im Grundwortschatz:** für dieses Projekt formuliert. Sie sind noch **nicht von einer
  Lehrkraft geprüft**; eine maschinelle Gegenprobe mit dem deutschen Wiktionary bestätigte 1167
  von 1580 Einträgen, 64 wichen im Wortlaut ab, 349 führt es nicht.

Vollständig in [Quellen und Lizenzen](docs/LICENCES.md).

## Dokumentation

- [Projektnotizen](docs/PROJECT_NOTES.md): Stand, Entscheidungen, offene Punkte
- [Grammatikdaten](docs/GRAMMAR_DATA.md)
- [Änderungen](docs/CHANGELOG.md)
- [Quellen und Lizenzen](docs/LICENCES.md)

© 2026 TheCraftedTech
