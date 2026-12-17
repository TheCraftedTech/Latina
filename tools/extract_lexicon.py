"""Zieht aus dem vollständigen Latein-Auszug des englischen Wiktionary alle beugbaren Wörter.

Aufruf:
    python tools/extract_lexicon.py <latin.jsonl> <dewikt-latein.jsonl> <zwischenordner>

  latin.jsonl          https://kaikki.org/dictionary/Latin/kaikki.org-dictionary-Latin.jsonl (1,25 GB)
  dewikt-latein.jsonl  Latein-Auszug des deutschen Wiktionary (für deutsche Bedeutungen)

Ergebnis: <zwischenordner>/candidates.jsonl mit Stammformen, Bedeutung und den Formentabellen
der Quelle. tools/build_lexicon.mjs prüft sie und schreibt data/lexicon/.
"""
import collections
import json
import re
import sys
from pathlib import Path

# Damit der Import auch mit „python -I“ gelingt.
sys.path.insert(0, str(Path(__file__).resolve().parent))

from import_vocabulary import adjective_parts, canonical, noun_parts, plain, table_forms, unmarked, verb_parts

KINDS = {"verb": "Verb", "noun": "Nomen", "name": "Nomen", "adj": "Adjektiv", "num": "Adjektiv"}
GERMAN_KINDS = {"verb": "Verb", "noun": "Nomen", "name": "Nomen", "adj": "Adjektiv", "num": "Adjektiv"}
WORD = re.compile(r"[A-Za-z]+")
MAX_GERMAN = 60


def is_form_of(entry):
    senses = entry.get("senses") or []
    return bool(senses) and all("form_of" in s or "form-of" in (s.get("tags") or []) for s in senses)


def german_glosses(path):
    """(Wortart, Stichwort) -> kurze deutsche Bedeutung. Verben stehen unter dem Infinitiv."""
    result = {}
    with open(path, encoding="utf-8") as handle:
        for line in handle:
            entry = json.loads(line)
            kind = GERMAN_KINDS.get(entry.get("pos"))
            if not kind or is_form_of(entry):
                continue
            glosses = []
            for sense in entry.get("senses") or []:
                if "form_of" in sense or "form-of" in (sense.get("tags") or []):
                    continue
                for gloss in sense.get("glosses") or []:
                    text = re.sub(r"\s+", " ", gloss).strip().rstrip(".;,")
                    if text and len(text) <= MAX_GERMAN and "|" not in text and text not in glosses:
                        glosses.append(text)
            if not glosses:
                continue
            short = glosses[0]
            if len(glosses) > 1 and len(short) + len(glosses[1]) + 2 <= MAX_GERMAN:
                short += "; " + glosses[1]
            result.setdefault((kind, plain(entry.get("word", ""))), short)
    return result


def parts_for(entry, kind, forms):
    if kind == "Verb":
        return verb_parts(entry, forms)
    if kind == "Nomen":
        return noun_parts(entry, "")
    return adjective_parts(entry)


def usable(kind, result):
    pp = result.get("pp") or []
    if not pp or not WORD.fullmatch(pp[0]):
        return False
    for index, part in enumerate(pp):
        if not part:
            continue
        # Nur beim Deponens besteht eine Stammform aus zwei Wörtern („locutus sum“).
        if not (WORD.fullmatch(part) or (kind == "Verb" and index == 2 and re.fullmatch(r"[A-Za-z]+ (sum|est)", part))):
            return False
    return len(pp) >= 2 and (kind == "Verb" or bool(pp[1]))


def main():
    dump, german_dump, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    out.mkdir(parents=True, exist_ok=True)
    german = german_glosses(german_dump)
    seen, counts = set(), collections.Counter()
    with open(dump, encoding="utf-8") as source, open(out / "candidates.jsonl", "w", encoding="utf-8", newline="\n") as target:
        for line in source:
            entry = json.loads(line)
            kind = KINDS.get(entry.get("pos"))
            if not kind or is_form_of(entry):
                continue
            forms = table_forms(entry)
            if not forms:
                counts["ohne Tabelle"] += 1
                continue
            # Manche Partizipien stehen als „verb“ mit Deklinationstabelle da – kein Konjugationswort.
            if kind == "Verb" and not any(f.get("source") == "conjugation" for f in entry.get("forms") or []):
                counts["Verbform ohne Konjugation"] += 1
                continue
            if not WORD.fullmatch(unmarked(canonical(entry))):
                counts["mehrteilig oder Sonderzeichen"] += 1
                continue
            result = parts_for(entry, kind, forms)
            if not result or not usable(kind, result):
                counts[f"{kind}: Stammformen unklar"] += 1
                continue
            key = (kind, *result["pp"], result.get("gender", ""))
            if key in seen:
                counts["doppelt"] += 1
                continue
            seen.add(key)
            record = {"k": kind, **result}
            headword = plain(result["pp"][1] if kind == "Verb" and result["pp"][1] else result["pp"][0])
            meaning = german.get((kind, headword)) or german.get((kind, plain(result["pp"][0])))
            if meaning:
                record["de"] = meaning
                counts["mit deutscher Bedeutung"] += 1
            if entry.get("pos") == "name":
                record["name"] = 1
            counts[kind] += 1
            target.write(json.dumps({"entry": record, "source": forms}, ensure_ascii=False, default=sorted) + "\n")
    for title, number in sorted(counts.items()):
        print(f"{title}: {number}")


if __name__ == "__main__":
    main()
