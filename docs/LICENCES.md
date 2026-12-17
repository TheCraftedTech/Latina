# Quellen und Lizenzen

## Wortschatz

### Selbst erstellt

Der Grundwortschatz, die Endungstabellen, Pronomen, Beispielsätze, Erklärtexte und Merksprüche,
die deutschen Verbformen (`tools/vocab/german-verbs.txt`) und die Auswahl der Zusatzwörter
(`tools/vocab/extra-words.txt`) wurden für dieses Projekt geschrieben.

### Aus den Quellen unten abgeleitet – CC BY-SA 4.0

- `data/dictionary/words.json`
- `data/verbs/verbs-extra.json`, `data/nouns/nouns-extra.json`,
  `data/adjectives/adjectives-extra.json`
- `tests/unit/fixtures/morph-reference.json` (Ausschnitt der Wiktionary-Tabellen für die Tests)
- `data/lexicon/lexicon.txt`: Stammformen und Ausnahmen aus dem
  [englischen Wiktionary](https://en.wiktionary.org/), deutsche Bedeutungen (gekürzt) aus dem
  [deutschen Wiktionary](https://de.wiktionary.org/), beide CC BY-SA 4.0, ausgelesen mit
  wiktextract / kaikki.org

Diese Dateien dürfen unter
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de) weitergegeben werden: mit
Nennung der Quellen und unter gleichen Bedingungen.

- **Wortauswahl und Stammformen:** Dickinson College Commentaries, *Latin Core Vocabulary*,
  <https://dcc.dickinson.edu/latin-core-list1>. Nutzungsbedingungen
  (<https://dcc.dickinson.edu/terms-use>): Creative Commons Attribution-ShareAlike (ohne
  Versionsangabe), mit Namensnennung. Die Autorinnen und Autoren bitten außerdem um eine kurze
  E-Mail an `dickinsoncommentaries@gmail.com`, wie das Material genutzt wird.
- **Stammformen und Prüftabellen:** [englisches Wiktionary](https://en.wiktionary.org/), CC BY-SA 4.0, in
  maschinenlesbarer Fassung von <https://kaikki.org/dictionary/Latin/>. Erzeugt mit
  wiktextract: Tatu Ylonen, *Wiktextract: Wiktionary as Machine-Readable Structured Data*,
  LREC 2022.
- **Änderungen:** nur die Stammformen (samt Längenzeichen) übernommen, Formen nach eigenen
  Regeln gebildet, deutsche Bedeutungen ergänzt (`tools/vocab/`, für dieses Projekt formuliert).
- **Gegenprobe der Bedeutungen in `words.json`:** [deutsches Wiktionary](https://de.wiktionary.org/).
  In `words.json` wurde daraus nichts übernommen.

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

Festgelegt am 17.12.2026:

| Teil | Lizenz | Warum |
| --- | --- | --- |
| Programmcode (`js/`, `css/`, `tools/`, `tests/`, HTML, Service Worker) und diese Dokumentation | MIT, [LICENSE](../LICENSE) | selbst geschrieben; darf frei weiterverwendet werden |
| Inhalte (`data/`, `tools/vocab/`, `tests/unit/fixtures/`, `assets/pdf/`) | CC BY-SA 4.0, [data/LICENSE.md](../data/LICENSE.md) | Die aus Wiktionary und Dickinson abgeleiteten Daten verlangen Weitergabe unter gleichen Bedingungen; die eigenen Sätze und Texte stehen der Einfachheit halber darunter mit |
| Schrift, GitHub-Zeichen | SIL OFL 1.1, MIT | wie oben angegeben |
| Name und Logo „TheCraftedTech“, Fußzeilen-Abzeichen | alle Rechte vorbehalten | eigene Marke |

Dickinson nennt keine Versionsnummer seiner CC-BY-SA-Lizenz (geprüft am 17.12.2026 auf
<https://dcc.dickinson.edu/terms-use>).
