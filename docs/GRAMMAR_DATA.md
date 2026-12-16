# Grammatikdaten

Alle Daten liegen als JSON in `data/`. Die Oberfläche enthält keine lateinischen Formen.

## Grundwortschatz (Übungen, Spiele, Arbeitsblätter)

| Datei | Inhalt |
| --- | --- |
| `verbs/paradigms.json` | Personen, Zeiten, Endungen, Bindevokale je Konjugation |
| `verbs/verbs.json` | Verben mit Stamm, Perfektstamm, deutschen Formen |
| `nouns/declensions.json` | Endungen je Deklination, Fälle mit Fragen und Beispielen |
| `nouns/nouns.json` | Nomen mit Stamm, Typ, Genus, Bedeutung |
| `adjectives/adjectives.json` | Adjektive auf -us/-er, -a, -um |
| `pronouns/pronouns.json` | Personalpronomen, is/ea/id, hic (Formen ausgeschrieben) |
| `vocabulary/words.json` | Präpositionen, Wortarten |
| `exercises/sentences.json` | Sätze mit ausgezeichneten Satzgliedern |
| `grammar/topics.json` | Texte und Tabellen der Grammatikseiten |

### Regeln

- Verb: Stamm + Bindevokal + (Zeitzeichen) + Endung. Konjugationen: `a`, `e`, `kons`, `i`,
  `gemischt`, dazu `unregelmaessig` mit ausgeschriebenen Formen (`forms`).
- Nomen: Stamm + Endung. Eine Endung `null` bedeutet „wie Nominativ Singular“ (senator, rex).
- Zeiten: Präsens, Imperfekt, Perfekt (Aktiv, Indikativ).

### Ein Wort hinzufügen

```json
{ "id": "rosa", "nom": "rosa", "stem": "ros", "type": "a", "gender": "f", "de": "die Rose" }
```

Danach `node --test tests/unit/` und `python tools/build_precache.py`. Neue Formen immer mit
einem Wörterbuch oder einer Grammatik prüfen; steht das Wort auch im großen Wörterbuch,
vergleicht der Test die Verbformen automatisch.

## Großes Wörterbuch (Wörterliste)

`dictionary/words.json` wird erzeugt und **nicht von Hand bearbeitet**.

```
python tools/import_vocabulary.py <core.csv> <zwischenordner> --report
```

- `core.csv`: <https://dcc.dickinson.edu/latin-core-list.csv?page&_format=csv>
- Der Zwischenordner nimmt die Wortseiten von kaikki.org auf (rund 800 Abrufe). Er gehört nicht
  ins Repository.
- Deutsche Bedeutungen: `tools/vocab/meanings.txt` (`Nummer|Stichwort|Bedeutung`). Dort
  korrigieren und neu importieren. Das Skript bricht ab, wenn Nummer und Stichwort nicht mehr
  zusammenpassen.

Aufbau eines Eintrags: `id`, `la` (Stammformen), `de`, `k` (Wortart) und je nach Wort

- `v`: `t` mit sechs Formen je Zeit, `inf`, `imp`
- `t`: Deklination `sg`/`pl`, je fünf Fälle
- `g`: wie `t`, je Fall `[maskulin, feminin, neutrum]`
- `pron`: Verweis auf eine Tabelle aus `pronouns.json`

Leere Zeichenketten bedeuten: Die Form gibt es nicht oder die Quelle führt sie nicht.

## Prüfung

Beim Import am 16.12.2026 wurden 1206 Formen des Grundwortschatzes mit den Wiktionary-Tabellen
verglichen: keine Abweichung. Die deutschen Bedeutungen sind davon nicht erfasst.
