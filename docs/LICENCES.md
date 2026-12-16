# Quellen und Lizenzen

## Wortschatz

### Selbst erstellt

Der Grundwortschatz, die Endungstabellen, Pronomen, Beispielsätze und Erklärtexte (alles in
`data/` außer `data/dictionary/`) wurden für dieses Projekt geschrieben.

### `data/dictionary/words.json` – CC BY-SA 4.0

Die Datei darf unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de)
weitergegeben werden: mit Nennung der Quellen und unter gleichen Bedingungen.

- **Wortauswahl und Stammformen:** Dickinson College Commentaries, *Latin Core Vocabulary*,
  <https://dcc.dickinson.edu/latin-core-list1>. Nutzungsbedingungen
  (<https://dcc.dickinson.edu/terms-use>): Creative Commons Attribution-ShareAlike (ohne
  Versionsangabe), mit Namensnennung. Die Autorinnen und Autoren bitten außerdem um eine kurze
  E-Mail an `dickinsoncommentaries@gmail.com`, wie das Material genutzt wird.
- **Formen:** [englisches Wiktionary](https://en.wiktionary.org/), CC BY-SA 4.0, in
  maschinenlesbarer Fassung von <https://kaikki.org/dictionary/Latin/>. Erzeugt mit
  wiktextract: Tatu Ylonen, *Wiktextract: Wiktionary as Machine-Readable Structured Data*,
  LREC 2022.
- **Änderungen:** Auswahl der Zeiten und Formen, Längenzeichen entfernt, Deponens-Perfekt aus
  Partizip und „sum“ zusammengesetzt, deutsche Bedeutungen ergänzt
  (`tools/vocab/meanings.txt`, für dieses Projekt formuliert).

## Schrift, Logo, Zeichen

| Datei | Herkunft | Lizenz |
| --- | --- | --- |
| `assets/brand/jakarta.woff2` | Plus Jakarta Sans | SIL Open Font License 1.1, Text in `assets/brand/OFL-PlusJakartaSans.txt` |
| `assets/brand/tct-logo.webp`, Gestaltung des Fußzeilen-Abzeichens | thecraftedtech.github.io (eigene Marke) | Rechte bei TheCraftedTech |
| GitHub-Zeichen im Abzeichen | GitHub Octicons | MIT; Marke von GitHub |
| übrige Icons, App-Icon, Mäander, Vorschaubild | für dieses Projekt erstellt | – |

Die Website lädt nichts von fremden Servern.

## Nur für die Entwicklung

Playwright (Apache 2.0) und pypdf (BSD) in der lokalen `.venv`; nicht Teil der Website.

## Lizenz des Projekts

Noch nicht festgelegt. Ohne Lizenzdatei bleiben alle Rechte am eigenen Code vorbehalten;
`data/dictionary/words.json` steht unabhängig davon unter CC BY-SA 4.0.
