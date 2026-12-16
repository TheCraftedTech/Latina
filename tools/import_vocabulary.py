"""Baut data/dictionary/words.json aus zwei frei lizenzierten Quellen.

Quellen:
  Wortliste  DCC Latin Core Vocabulary (CC BY-SA), vor dem Lauf herunterladen:
             https://dcc.dickinson.edu/latin-core-list.csv?page&_format=csv
  Formen     Englisches Wiktionary (CC BY-SA 4.0), ausgelesen von wiktextract / kaikki.org.
             Die Wortseiten holt dieses Skript selbst und legt sie im Zwischenordner ab.

Aufruf:
    python tools/import_vocabulary.py <core.csv> <zwischenordner> [--report]

Grundsatz: Es werden keine Formen gebildet. Jede Tabelle stammt aus der Quelle. Einzige
Ausnahme sind die zusammengesetzten Formen der Deponentien (hortatus sum), die aus dem
Partizip und den Formen von „sum“ aus derselben Quelle zusammengesetzt werden.
"""
import collections
import csv
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MEANINGS = ROOT / "tools" / "vocab" / "meanings.txt"
TARGET = ROOT / "data" / "dictionary" / "words.json"
PAGES = "https://kaikki.org/dictionary/Latin/meaning"

CASES = ["nominative", "genitive", "dative", "accusative", "ablative"]
NUMBERS = {"sg": "singular", "pl": "plural"}
GENDER_TAGS = ["masculine", "feminine", "neuter"]
PERSONS = [(p, n) for n in ("singular", "plural") for p in ("first-person", "second-person", "third-person")]
# Zeit -> (Zeit-Kennzeichen der Quelle, Kennzeichen, die nicht dabei sein dürfen)
TENSES = {
    "praesens": ({"present"}, {"perfect", "future"}),
    "imperfekt": ({"imperfect"}, set()),
    "perfekt": ({"perfect"}, {"future"}),
    "futur": ({"future"}, {"perfect"}),
    "plusquamperfekt": ({"pluperfect"}, set()),
    "futur2": ({"future", "perfect"}, set()),
}
# Hilfsverb der zusammengesetzten Formen: Zeit des Deponens -> Zeit von „sum“.
AUXILIARY_TENSE = {"perfekt": "praesens", "plusquamperfekt": "imperfekt", "futur2": "futur"}

# Diese Pronomen hat die App schon als eigene, geprüfte Tabellen.
OWN_PRONOUNS = {"ego": "personal", "tu": "personal", "nos": "personal", "vos": "personal", "hic": "hic", "is": "is-ea-id"}

WORD_CLASSES = {
    "Adverb": "Adverb", "Conjunction": "Konjunktion / Subjunktion", "Preposition": "Präposition",
    "Pronoun": "Pronomen", "Verb": "Verb", "Noun": "Nomen", "Adjective": "Adjektiv",
}
SOURCE_CLASSES = {
    "Verb": ["verb"], "Noun": ["noun"], "Adjective": ["adj", "num", "det"], "Pronoun": ["pron", "det", "adj"],
}


def nfd_without(text, marks):
    decomposed = unicodedata.normalize("NFD", text)
    return unicodedata.normalize("NFC", "".join(c for c in decomposed if c not in marks))


def unmarked(text):
    """Ohne Längen- und Kürzezeichen, Groß/Klein bleibt."""
    decomposed = unicodedata.normalize("NFD", text)
    return unicodedata.normalize("NFC", "".join(c for c in decomposed if unicodedata.category(c) != "Mn"))


def plain(text):
    return unmarked(text).lower().strip()


def macrons(text):
    """Nur Kürzezeichen entfernen – zum Unterscheiden von os (Mund) und os (Knochen)."""
    return nfd_without(text, {"̆"}).lower()


# ---------- Quelle holen ----------

def page(word, cache):
    """Alle Einträge einer Wortseite; leere Liste, wenn es die Seite nicht gibt."""
    if not re.fullmatch(r"[a-z]+", word):
        return []
    target = cache / f"{word}.jsonl"
    if not target.exists():
        url = f"{PAGES}/{word[:1]}/{urllib.parse.quote(word[:2])}/{word}.jsonl"
        request = urllib.request.Request(url, headers={"User-Agent": "latina-vocab-import/1.0"})
        try:
            with urllib.request.urlopen(request, timeout=40) as response:
                content = response.read()
        except urllib.error.HTTPError as error:
            if error.code != 404:
                raise
            content = b""
        target.write_bytes(content)
        time.sleep(0.15)
    return [json.loads(line) for line in target.read_text(encoding="utf-8").splitlines() if line]


def table_forms(entry):
    return [
        (f["form"], set(f.get("tags") or []))
        for f in entry.get("forms") or []
        if f.get("source") in ("conjugation", "declension", "inflection")
    ]


def first(forms, required, forbidden=frozenset()):
    for text, tags in forms:
        if required <= tags and not forbidden & tags:
            return "" if text == "-" else unmarked(text).rstrip("!").strip()
    return ""


# ---------- Tabellen ----------

def noun_table(forms):
    return {
        short: [first(forms, {case, number}) for case in CASES] for short, number in NUMBERS.items()
    }


def gender_table(forms):
    def cell(case, number, gender):
        others = set(GENDER_TAGS) - {gender}
        for text, tags in forms:
            if case in tags and number in tags and (gender in tags or not tags & others):
                return "" if text == "-" else unmarked(text)
        return ""

    return {
        short: [[cell(case, number, gender) for gender in GENDER_TAGS] for case in CASES]
        for short, number in NUMBERS.items()
    }


def verb_table(forms, sum_tables, participle=None):
    tenses = {}
    for tense, (wanted, unwanted) in TENSES.items():
        base = wanted | {"indicative"}
        banned = unwanted | {"passive", "subjunctive"}
        cells = [first(forms, base | {person, number}, banned) for person, number in PERSONS]
        # Deponentien und Semideponentien: immer zusammengesetzt, sonst stünde „ausi“ da.
        if participle and tense in AUXILIARY_TENSE:
            cells = composite(participle, sum_tables[AUXILIARY_TENSE[tense]])
        if any(cells):
            tenses[tense] = cells
    result = {"t": tenses}
    infinitive = first(forms, {"infinitive", "present"}, {"passive", "future", "perfect"})
    if infinitive:
        result["inf"] = infinitive
    imperative = [
        first(forms, {"imperative", "present", "second-person", number}, {"passive", "future"})
        for number in ("singular", "plural")
    ]
    if all(imperative):
        result["imp"] = imperative
    return result


def deponent_participle(entry, partial):
    """Partizip aus den Stammformen der Quelle, passend zur Kurzangabe der Kernliste.

    Die Quelle nennt oft auch alte Nebenformen (sequutus, gnatus) – daher der Abgleich.
    """
    found = [
        unmarked(f["form"])[: -len(" sum")]
        for f in entry.get("forms") or []
        if "perfect" in (f.get("tags") or []) and f["form"].endswith(" sum") and "+" not in f["form"]
    ]
    matching = [p for p in found if ends_like(p, partial)]
    return (matching or found or [None])[0]


def composite(participle, auxiliary):
    """hortatus + „sum“ -> hortatus sum, …, hortati sumus, …"""
    if not participle or not participle.endswith("us"):
        return [""] * 6
    plural = participle[:-2] + "i"
    return [f"{participle if i < 3 else plural} {auxiliary[i]}" for i in range(6)]


# ---------- Den richtigen Eintrag wählen ----------

def headword_parts(headword):
    text = headword.split(";")[0].rstrip(":").strip()
    return [p.rstrip(",:") for p in text.split()]


def ends_like(full, partial):
    """Passt die volle Form zur Kurzangabe ('-cēdere', 'agrī')?"""
    partial = plain(partial)
    full = plain(full)
    if partial.startswith("-"):
        return full.endswith(partial[1:])
    return full == partial


def canonical(entry):
    for form in entry.get("forms") or []:
        if "canonical" in (form.get("tags") or []):
            return form["form"]
    return entry.get("word", "")


def choose(entries, family, parts):
    """Bester Eintrag der Seite; None, wenn keiner sicher zur Kernliste passt."""
    best, best_score = None, -1
    for entry in entries:
        # Adjektive wie „aptus“ führt die Quelle teils als Partizip (Verbform mit Deklination).
        templates = {t.get("name") for t in entry.get("inflection_templates") or []}
        participle = family == "Adjective" and "la-adecl" in templates
        if entry.get("pos") not in SOURCE_CLASSES[family] and not participle:
            continue
        forms = table_forms(entry)
        if not forms:
            continue
        score = 4 if macrons(canonical(entry)) == macrons(parts[0]) else 0
        # Nach dem Stichwort steht bei Nomen der Genitiv – außer bei „vīs f.“.
        if family == "Noun" and len(parts) > 1 and parts[1] not in ("m.", "f.", "n.", "indecl."):
            genitives = [unmarked(t) for t, tags in forms if "genitive" in tags]
            if not any(ends_like(g, parts[1]) for g in genitives):
                continue
            score += 2
        if family == "Verb" and len(parts) > 1 and "/" not in parts[1]:
            infinitives = [unmarked(t) for t, tags in forms if "infinitive" in tags and "present" in tags]
            if infinitives and not any(ends_like(i, parts[1]) for i in infinitives):
                continue
            score += 2
        if score > best_score:
            best, best_score = entry, score
    return best


def load_meanings(rows):
    meanings = {}
    for line in MEANINGS.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        number, head, german = line.split("|", 2)
        row = rows[int(number)]
        found = plain(re.split(r"[\s,;:/(]+", row["Headword"].strip())[0]).rstrip("-")
        if found != head:
            raise SystemExit(f"Bedeutungsliste verschoben bei {number}: {head} != {found}")
        meanings[int(number)] = german
    return meanings


def main():
    csv_path, cache = sys.argv[1], Path(sys.argv[2])
    cache.mkdir(parents=True, exist_ok=True)
    with open(csv_path, encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    meanings = load_meanings(rows)

    sum_entry = choose(page("sum", cache), "Verb", ["sum", "esse"])
    sum_tables = verb_table(table_forms(sum_entry), None)["t"]

    problems = collections.defaultdict(list)
    entries, seen = [], collections.Counter()
    for number, row in enumerate(rows):
        parts = headword_parts(row["Headword"])
        family = row["Part of Speech"].split(":")[0]
        head = plain(parts[0]).strip("-,")
        seen[head] += 1
        entry = {
            "id": head if seen[head] == 1 else f"{head}-{seen[head]}",
            "la": unmarked(row["Headword"].strip().rstrip(":")),
            "de": meanings[number],
            "k": WORD_CLASSES[family],
        }
        entries.append(entry)

        if family == "Pronoun" and head in OWN_PRONOUNS:
            entry["pron"] = OWN_PRONOUNS[head]
            continue
        if family not in SOURCE_CLASSES:
            continue
        found = choose(page(head, cache), family, parts)
        if not found:
            problems[f"{family} ohne Tabelle"].append(row["Headword"])
            continue
        forms = table_forms(found)
        if family == "Verb":
            participle = None
            if parts[-1] == "sum" and head != "sum":
                participle = deponent_participle(found, parts[-2])
            entry["v"] = verb_table(forms, sum_tables, participle)
        elif family == "Noun":
            entry["t"] = noun_table(forms)
            gender = next((p for p in parts if p in ("m.", "f.", "n.", "m./f.", "f./m.")), None)
            if gender:
                entry["gender"] = gender
        else:
            table = gender_table(forms)
            # „nemo“ hat keine drei Genera, nur eine Form je Fall.
            if head != "nemo" and any(any(cells) for rows_ in table.values() for cells in rows_):
                entry["g"] = table
            else:
                entry["t"] = noun_table(forms)
        if (number + 1) % 100 == 0:
            print(f"{number + 1}/{len(rows)}", flush=True)

    data = {
        "source": {
            "words": "Dickinson College Commentaries, Latin Core Vocabulary (CC BY-SA)",
            "forms": "Englisches Wiktionary (CC BY-SA 4.0), ausgelesen mit wiktextract / kaikki.org",
            "meanings": "Eigene Kurzbedeutungen für Latina",
            "license": "CC BY-SA 4.0",
        },
        "entries": entries,
    }
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace('},{"id"', '},\n{"id"') + "\n",
        encoding="utf-8",
        newline="\n",
    )

    with_table = sum(1 for e in entries if any(k in e for k in ("v", "t", "g", "pron")))
    print(f"{len(entries)} Wörter, davon {with_table} mit Formen -> {TARGET.name}")
    for title, items in problems.items():
        print(f"{title}: {len(items)}")
        if "--report" in sys.argv:
            for item in items:
                print("   ", item)


if __name__ == "__main__":
    main()
