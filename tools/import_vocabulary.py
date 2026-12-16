"""Baut data/dictionary/words.json aus zwei frei lizenzierten Quellen.

Quellen:
  Wortliste  DCC Latin Core Vocabulary (CC BY-SA), vor dem Lauf herunterladen:
             https://dcc.dickinson.edu/latin-core-list.csv?page&_format=csv
  Formen     Englisches Wiktionary (CC BY-SA 4.0), ausgelesen von wiktextract / kaikki.org.
             Die Wortseiten holt dieses Skript selbst und legt sie im Zwischenordner ab.

Aufruf:
    python tools/import_vocabulary.py <core.csv> <zwischenordner> [--report]

Grundsatz: Gespeichert werden nur die Stammformen aus der Quelle. Die Formen bildet die App
(js/grammar/morph). tools/verify_morphology.mjs vergleicht jede gebildete Form mit der Quelle.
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
EXTRA = ROOT / "tools" / "vocab" / "extra-words.txt"
EXTRA_CLASSES = {"V": "Verb", "N": "Noun", "A": "Adjective", "ADV": "Adverb", "K": "Conjunction", "P": "Preposition"}
TARGET = ROOT / "data" / "dictionary" / "words.json"
PAGES = "https://kaikki.org/dictionary/Latin/meaning"

GENDER_TAGS = ["masculine", "feminine", "neuter"]
# Diese Pronomen hat die App schon als eigene, geprüfte Tabellen.
OWN_PRONOUNS = {
    "ego": "personal", "tu": "personal", "nos": "personal", "vos": "personal", "hic": "hic", "is": "is-ea-id",
    "ille": "ille", "iste": "iste", "ipse": "ipse", "idem": "idem", "qui": "qui", "quis": "quis", "sui": "se",
}
# Diese Pronomen werden wie Adjektive dekliniert.
POSSESSIVES = {"meus", "tuus", "suus", "noster", "vester", "quantus", "tantus"}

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
    if not re.fullmatch(r"[A-Za-z]+", word):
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


# ---------- Stammformen ----------

def head_forms(entry):
    """Formen der Kopfzeile (ohne die Tabellen): Stammformen, Genitiv, Geschlecht."""
    return [(f["form"], set(f.get("tags") or [])) for f in entry.get("forms") or [] if not f.get("source")]


def head_form(entry, required, forbidden=frozenset()):
    for text, tags in head_forms(entry):
        if required <= tags and not forbidden & tags and text != "-":
            return unmarked(text)
    return ""


def has_cell(forms, required, forbidden=frozenset()):
    return any(required <= tags and not forbidden & tags and text != "-" for text, tags in forms)


def verb_parts(entry, forms):
    lemma = unmarked(canonical(entry))
    present = first(forms, {"indicative", "present", "active", "first-person", "singular"}, {"perfect", "future", "subjunctive"})
    infinitive = head_form(entry, {"infinitive", "present"}, {"alternative"}) or first(forms, {"infinitive", "present"}, {"perfect", "future"})
    perfect = head_form(entry, {"perfect"}, {"infinitive", "participle", "alternative"})
    supine = head_form(entry, {"supine"})
    result = {"pp": [lemma if present in ("", "-") else present, infinitive, perfect, supine]}
    # moriturus, iuvaturus: das Partizip Futur folgt nicht immer dem Supinum.
    future = head_form(entry, {"future", "participle"}, {"passive"}) or first(
        forms, {"future", "participle", "active"}, {"passive", "infinitive", "perfect"}
    )
    if future.endswith("urus") and future[: -len("urus")] != supine[: -len("um")]:
        result["fs"] = future[: -len("urus")]
    # Kein persönliches Passiv: in der 1. Person steht nirgends eine Form.
    if not has_cell(forms, {"passive", "indicative", "present", "first-person", "singular"}):
        result["np"] = 1
    return result


def noun_parts(entry, lemma):
    nom = unmarked(canonical(entry))
    genitive = head_form(entry, {"genitive"}, {"alternative"})
    tags = next((t for _, t in head_forms(entry) if "canonical" in t), set())
    gender = "".join(g[0] + "." for g in GENDER_TAGS if g in tags)
    if not genitive:
        forms = table_forms(entry)
        genitive = first(forms, {"genitive", "singular"}) or first(forms, {"genitive", "plural"})
    result = {"pp": [nom, genitive]}
    if gender:
        result["gender"] = gender[:2]
    else:
        expansion = (entry.get("head_templates") or [{}])[0].get("expansion", "")
        match = re.match(r"\S+\s+([mfn])\b", expansion)
        if match:
            result["gender"] = match.group(1) + "."
    if not has_cell(table_forms(entry), {"singular"}):
        result["pl"] = 1
    return result


def adjective_parts(entry):
    forms = table_forms(entry)
    nom = unmarked(canonical(entry))
    feminine = head_form(entry, {"feminine"}, {"alternative", "comparative", "superlative"})
    neuter = head_form(entry, {"neuter"}, {"alternative", "comparative", "superlative"})
    if feminine and neuter:
        return {"pp": [nom, feminine, neuter]}
    genitive = head_form(entry, {"genitive"}, {"alternative"}) or first(forms, {"genitive", "singular"})
    if neuter:
        return {"pp": [nom, neuter]}
    return {"pp": [nom, genitive]} if genitive else None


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
        proper = parts[0][:1].isupper() and entry.get("pos") == "name"
        if entry.get("pos") not in SOURCE_CLASSES[family] and not participle and not proper:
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


def load_extra():
    """Zusatzwörter: Stichwort[ zweite Stammform]|Art|Bedeutung."""
    rows = []
    for line in EXTRA.read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            head, kind, german = line.split("|")
            rows.append((head.split(), EXTRA_CLASSES[kind], german))
    return rows


def attach_parts(entry, family, found):
    forms = table_forms(found)
    if family == "Verb":
        entry.update(verb_parts(found, forms))
    elif family == "Noun":
        listed = re.search(r"\b([mfn]\.)", entry["la"] or "")
        entry.update(noun_parts(found, entry["id"]))
        if listed:
            entry["gender"] = listed.group(1)
    elif family == "Adjective" or entry["id"] in POSSESSIVES:
        parts = adjective_parts(found)
        if parts:
            entry.update(parts)


def main():
    csv_path, cache = sys.argv[1], Path(sys.argv[2])
    cache.mkdir(parents=True, exist_ok=True)
    with open(csv_path, encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    meanings = load_meanings(rows)

    problems = collections.defaultdict(list)
    entries, seen, known, reference = [], collections.Counter(), set(), {}

    def add(head, family, german, parts, label, rank):
        seen[head] += 1
        entry = {"id": head if seen[head] == 1 else f"{head}-{seen[head]}", "la": label, "de": german, "k": WORD_CLASSES[family]}
        if rank:
            entry["r"] = rank
        if family in ("Pronoun", "Adjective") and head in OWN_PRONOUNS:
            entry["pron"] = OWN_PRONOUNS[head]
        elif family in SOURCE_CLASSES:
            word = unmarked(parts[0]).strip("-,")
            found = choose(page(word if word[:1].isupper() else head, cache), family, parts)
            if not found:
                if not rank:
                    seen[head] -= 1
                    problems["nicht gefunden"].append(f"{head} ({family})")
                    return
                problems[f"{family} ohne Tabelle"].append(label)
            else:
                attach_parts(entry, family, found)
                reference[entry["id"]] = table_forms(found)
        known.add((head, family))
        entries.append(entry)
        if len(entries) % 200 == 0:
            print(len(entries), flush=True)

    for number, row in enumerate(rows):
        parts = headword_parts(row["Headword"])
        family = row["Part of Speech"].split(":")[0]
        head = plain(parts[0]).strip("-,")
        rank = int(row["Frequency Rank"] or 0)
        add(head, family, meanings[number], parts, unmarked(row["Headword"].strip().rstrip(":")), rank)

    for parts, family, german in load_extra():
        head = plain(parts[0])
        if (head, family) in known:
            problems["schon in der Kernliste"].append(head)
            continue
        add(head, family, german, parts, None, 0)

    data = {
        "source": {
            "words": "Dickinson College Commentaries, Latin Core Vocabulary (CC BY-SA); Zusatzwörter eigene Auswahl",
            "forms": "Stammformen aus dem englischen Wiktionary (CC BY-SA 4.0), ausgelesen mit wiktextract / kaikki.org",
            "meanings": "Eigene Kurzbedeutungen für Latina",
            "license": "CC BY-SA 4.0",
        },
        "entries": [e for e in entries if e["la"] is not None or "pp" in e or e["k"] not in ("Verb", "Nomen", "Adjektiv")],
    }
    for e in data["entries"]:
        if e["la"] is None:
            parts = [p for p in e.get("pp", [e["id"].split("-")[0]]) if p]
            e["la"] = ", ".join(parts) + (f" {e['gender']}" if "gender" in e else "")
    TARGET.write_text(dump(data), encoding="utf-8", newline="\n")
    (cache / "reference.json").write_text(json.dumps(reference, ensure_ascii=False, default=sorted), encoding="utf-8")

    print(f"{len(data['entries'])} Wörter, {sum('pp' in e for e in data['entries'])} mit Stammformen -> {TARGET.name}")
    for title, items in problems.items():
        print(f"{title}: {len(items)}")
        if "--report" in sys.argv:
            print("   ", ", ".join(items))


def dump(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace('},{"id"', '},\n{"id"') + "\n"


if __name__ == "__main__":
    main()
