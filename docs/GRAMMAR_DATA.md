# Grammatikdaten

Alle Daten liegen als JSON in `data/`. Lateinische Formen entstehen aus diesen Daten und den
Regeln in `js/grammar/`.

## Längenzeichen

Alle Wortdaten stehen **mit** Längenzeichen (`amāre`, `fēmin`, Endung `ō`). Die App entfernt sie
beim Laden, solange „Längenzeichen anzeigen“ aus ist. `id`-Felder bleiben ohne. Im Wörterbuch
stehen `pp` (ohne) und `mpp`/`mx`/`mfs` (mit) nebeneinander. Sätze und Erklärtexte werden nicht
verändert.

## Unregelmäßige Wörter

`data/grammar/irregular.json` ist die feste, ausgeschriebene Fassung für die Seite
„Unregelmäßige Wörter“. Je Eintrag: `id`, `group` (`verben`, `pronomen`, `nomen`, `adjektive`,
`stammformen`), `label`, `head`, `de`, `note` und entweder `tables` (`title`, `corner`, `columns`,
`rows` mit Zeilenbeschriftung und Zellen) oder `pronoun` (Verweis auf die Tabelle in
`data/pronouns/pronouns.json`). Ein `|` in einer Zelle markiert den Beginn der hervorgehobenen Endung. `check`
nennt die Stammformen, mit denen ein Test jede Zelle gegen die Formenbildung vergleicht; Einträge
ohne `check` (z. B. *aliquis, quisque, inquit, duo, trēs, nēmō*) prüft kein Test auf die Formen.

Abgleich am 17.12.2026 mit dem Wiktionary (Kaikki-Auszug), rund 2000 Formen. Übrig bleiben:

| Stelle | hier | Wiktionary | Grund |
| --- | --- | --- | --- |
| Imperativ II von *nōlle* | nōlītō, nōlītōte | nōlitō | Allen & Greenough § 199 |
| *āiō* | āiō, āiēbam … | aiō … | Allen & Greenough § 206 schreibt das a lang |
| *mihi, tibi, sibi* | kurzes End-i | kurz oder lang | Schulschreibung |
| *māior, māius* | ā | a | Schulschreibung |
| zusammengesetzte Zeiten (*lātī sumus*) | ausgeschrieben | nicht einzeln geführt | aus Partizip und *esse* |
| *nihil, quid*: Gen., Dat., Abl. | nūllīus reī, cuius reī … | nicht geführt | Ersatzformen mit *rēs* |

## Grundwortschatz (Übungen, Spiele, Arbeitsblätter)

| Datei | Inhalt |
| --- | --- |
| `verbs/paradigms.json` | Personen, Zeiten, Endungen, Bindevokale je Konjugation |
| `verbs/verbs.json` | Verben mit Stamm, Perfektstamm, deutschen Formen; dazu esse, posse, ire, ferre, velle, nolle, malle |
| `verbs/deponents.json` | Deponentien (`p1`, `perf`, Imperativ, deutsche Formen); alle Formen bildet die Formen-Maschine |
| `nouns/declensions.json` | Endungen je Deklination, Fälle mit Fragen und Beispielen |
| `nouns/nouns.json` | Nomen mit Stamm, Typ, Genus, Bedeutung |
| `adjectives/adjectives.json` | Adjektive auf -us/-er, -a, -um |
| `pronouns/pronouns.json` | zehn Pronomentabellen (Formen ausgeschrieben) |
| `vocabulary/words.json` | Präpositionen, Wortarten |
| `exercises/sentences.json` | Sätze mit ausgezeichneten Satzgliedern |
| `exercises/questions.json` | Fragewörter und Fragesätze mit Antwort |
| `exercises/participial.json` | Sätze mit PC und Ablativus absolutus samt Übersetzungen |
| `grammar/topics.json` | Texte und Tabellen der Grammatikseiten, Merksprüche |

`verbs/verbs-extra.json`, `nouns/nouns-extra.json` und `adjectives/adjectives-extra.json`
(Wortschatz „groß“) werden erzeugt, siehe unten.

Verben in `verbs.json` haben zusätzlich `sup` (Supinum) und, wenn das Passiv geübt werden darf,
`"passive": true`. Futur, Plusquamperfekt, Passiv und Konjunktiv bildet die Formen-Maschine.

### Regeln

- Verb: Stamm + Bindevokal + (Zeitzeichen) + Endung. Konjugationen: `a`, `e`, `kons`, `i`,
  `gemischt`, dazu `unregelmaessig` mit ausgeschriebenen Formen (`forms`).
- Nomen: Stamm + Endung. Eine Endung `null` bedeutet „wie Nominativ Singular“ (senator, rex).

### Ein Wort hinzufügen

```json
{ "id": "rosa", "nom": "rosa", "stem": "ros", "type": "a", "gender": "f", "de": "die Rose" }
```

Danach `node --test tests/unit/*.test.js` und `python tools/build_precache.py`. Neue Formen immer
mit einem Wörterbuch oder einer Grammatik prüfen.

## Wörterbuch (Seite „Wörter“)

`dictionary/words.json` wird erzeugt und **nicht von Hand bearbeitet**. Ein Eintrag:

```json
{ "id": "abeo", "la": "abeo -ire -ii -itum", "de": "weggehen", "k": "Verb", "r": 553,
  "pp": ["abeo", "abire", "abii", "abitum"], "np": 1 }
```

| Feld | Bedeutung |
| --- | --- |
| `id`, `la` | Stichwort und Anzeige |
| `de` | deutsche Bedeutung |
| `k` | Wortart |
| `r` | Rang in der Häufigkeitsliste (fehlt bei Zusatzwörtern) |
| `pp` | Stammformen (Verb: 4; Nomen: Nominativ, Genitiv; Adjektiv: Grundformen) |
| `gender` | Genus beim Nomen |
| `np`, `fs`, `pl` | Besonderheiten: kein Passiv, abweichender Futurstamm, nur Plural |
| `pron` | Verweis auf eine Tabelle aus `pronouns.json` |

### Neu bauen

```
python tools/import_vocabulary.py <core.csv> <zwischenordner> --report
```

- `core.csv`: <https://dcc.dickinson.edu/latin-core-list.csv?page&_format=csv>
- Der Zwischenordner nimmt die Wortseiten von kaikki.org auf (über 1000 Abrufe) und
  `reference.json` für die Prüfung. Er gehört nicht ins Repository.
- Deutsche Bedeutungen der Kernliste: `tools/vocab/meanings.txt` (`Nummer|Stichwort|Bedeutung`).
- Zusatzwörter: `tools/vocab/extra-words.txt` (`Stichwort[ zweite Stammform]|Art|Bedeutung`,
  Art `V N A ADV K P`).

### Übungswörter ableiten

```
node tools/derive_practice_words.mjs
```

Übernimmt nur Wörter, bei denen die einfachen Übungsregeln alle Formen genauso bilden wie die
Formen-Maschine. Verben brauchen zusätzlich deutsche Formen in `tools/vocab/german-verbs.txt`.

## Großes Formenverzeichnis

`lexicon/lexicon.txt` wird erzeugt. Eine Zeile je Wort, durch Tabulator getrennt:
`Art (V N A)`, Stammformen (Komma), Genus, Merkmale (`np pl name fs=…`), deutsche Bedeutung,
Ausnahmen (JSON, z. B. `{"pl.1":"lendum"}`; `-` = Form gibt es nicht).

```
python -I tools/extract_lexicon.py <latin.jsonl> <dewikt-latein.jsonl> <zwischenordner>
node tools/build_lexicon.mjs <zwischenordner> --report
```

- `latin.jsonl`: <https://kaikki.org/dictionary/Latin/kaikki.org-dictionary-Latin.jsonl> (1,25 GB)
- `--report` schreibt die verworfenen Wörter nach `<zwischenordner>/dropped.txt`.

| Wortart | Wörter | allein nach Regeln | mit Ausnahmen | verworfen |
| --- | --- | --- | --- | --- |
| Nomen | 24 919 | 24 234 | 685 | 19 |
| Adjektiv | 9 810 | 9 721 | 89 | 73 |
| Verb | 6 321 | 6 265 | 56 | 14 |

## Formen-Maschine

| Datei | Aufgabe |
| --- | --- |
| `js/grammar/morph/verb.js` | `conjugateVerb` – alle Verbformen aus vier Stammformen |
| `js/grammar/morph/nominal.js` | `declineNoun`, `declineAdjectiveForms`, `compare` |
| `js/grammar/morph/index.js` | `lexemeForms(entry)` |
| `js/grammar/morph/tables.js` | Formen als Tabellen mit Beschriftung |

Ausnahmen stehen als Listen in diesen Dateien.

## Prüfung

Stand 17.12.2026.

```
node tools/verify_morphology.mjs <zwischenordner> --list
```

| Wortart | Wörter | verglichene Formen | Abweichungen |
| --- | --- | --- | --- |
| Verb | 424 | 43 205 | 5 (seltene Infinitive, werden weggelassen) |
| Adjektiv | 248 | 8 823 | 0 |
| Nomen | 674 | 7 952 | 0 |
| Pronomen | 2 | 72 | 0 |

Die Unit-Tests prüfen eine Stichprobe von 60 Wörtern (`tests/unit/fixtures/morph-reference.json`).

Längenzeichen: `build_lexicon.mjs` übernimmt sie nur, wenn alle markierten Formen eines Wortes mit
den Tabellen der Quelle übereinstimmen (Nomen 24 887, Adjektive 9 804, Verben 6 295); die übrigen
tragen das Merkmal `nm` und bleiben ohne.

```
node tools/check_meanings.mjs <dewikt-latein.jsonl> --list
```

Von 1580 Bedeutungen: 1167 bestätigt, 64 mit anderem Wortlaut (von Hand angesehen), 349 nicht im
deutschen Wiktionary. Das ersetzt keine Prüfung durch eine Lehrkraft.

## Partizipien und AcI

Die Partizipien werden nicht gespeichert, sondern aus den Stammformen gebildet
(`js/grammar/morph`). In den Übungen gibt es das PPP nur bei Verben aus
`tools/vocab/passive-verbs.txt`, das PFA nur bei Verben mit Supinum. Beim PPA steht im Ablativ
Singular -e.

`data/exercises/aci.json` enthält die AcI-Sätze. Je Satz: `parts` (Wort und Rolle: `subj`,
`praed`, `akk`, `inf`, `obj`, `praedn`, `adv`), `de`, `time` (`vor`, `gleich` oder `nach`), zwei falsche
Übersetzungen (`wrong`) und falsche Formen für Akkusativ (`akk`) und Infinitiv (`inf`). Ein neuer
Satz braucht genau einen Subjektsakkusativ, einen Infinitiv und ein Prädikat; die Tests prüfen das.

## Relativsätze

`data/exercises/relative.json`: je Satz `before`, `answer` (das Pronomen), `after`, `de`, `noun`
(Bezugswort), `gender`, `number`, `case`. Ein Test prüft, dass `answer` genau die Form aus der
Tabelle von *qui, quae, quod* ist.
