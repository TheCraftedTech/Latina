// Wörterverzeichnis mit allen erzeugbaren Formen, damit man auch „amavit“ nachschlagen kann.
import { conjugate, imperative, infinitive, isIrregular, principalParts, TENSE_IDS } from './verbs.js';
import { decline, declineAdjective, CASE_IDS, NUMBER_IDS } from './nouns.js';
import { DICTIONARY_TENSES, hasTables } from './dictionary.js';

const GENDERS = ['m', 'f', 'n'];
const GENDER_NAMES = { m: 'maskulin', f: 'feminin', n: 'neutrum' };
const NUMBER_NAMES = { sg: 'Singular', pl: 'Plural' };
const PREPOSITION_CASES = { akk: 'mit Akkusativ', abl: 'mit Ablativ', both: 'mit Akkusativ oder Ablativ' };
const PERSONAL_WORDS = ['ich', 'du', 'wir', 'ihr'];
const PRONOUN_HEADS = {
  personal: { la: 'ego, tu, nos, vos', de: 'ich, du, wir, ihr' },
  'is-ea-id': { la: 'is, ea, id', de: 'er, sie, es; dieser, diese, dieses' },
  hic: { la: 'hic, haec, hoc', de: 'dieser, diese, dieses (hier)' }
};

function entry(kind, la, de, extra = {}) {
  return { kind, la, de, table: null, word: null, keys: [], forms: new Map(), ...extra };
}

function addForm(target, form, analysis) {
  // „vestri / vestrum“ sind zwei Formen in einer Zelle.
  for (const part of form.split('/')) {
    const key = part.trim().toLowerCase();
    const list = target.forms.get(key) ?? [];
    if (!list.includes(analysis)) target.forms.set(key, [...list, analysis]);
  }
}

function verbEntry(data, verb) {
  const { paradigms } = data;
  const result = entry('Verb', principalParts(verb, paradigms), verb.de.inf, { table: { art: 'verb', wort: verb.id } });
  result.keys = [conjugate(verb, paradigms, 'praesens')[0].text];
  addForm(result, infinitive(verb, paradigms), 'Infinitiv');
  for (const tense of TENSE_IDS) {
    const tenseName = paradigms.tenses.find((t) => t.id === tense).name;
    conjugate(verb, paradigms, tense).forEach((form, i) =>
      addForm(result, form.text, `${paradigms.persons[i].name} ${tenseName}`)
    );
  }
  if (!isIrregular(verb)) {
    imperative(verb, paradigms)?.forEach((form, i) => addForm(result, form, `Imperativ ${NUMBER_NAMES[NUMBER_IDS[i]]}`));
  }
  return result;
}

const caseName = (data, i) => data.declensions.cases.find((c) => c.id === CASE_IDS[i]).name;

function nounEntry(data, noun) {
  const forms = decline(noun, data.declensions);
  const result = entry('Nomen', `${noun.nom}, ${forms.sg[1].text} ${noun.gender}.`, noun.de, {
    table: { art: 'noun', wort: noun.id },
    keys: [noun.nom.toLowerCase()]
  });
  for (const number of NUMBER_IDS) {
    forms[number].forEach((form, i) => addForm(result, form.text, `${caseName(data, i)} ${NUMBER_NAMES[number]}`));
  }
  return result;
}

function adjectiveEntry(data, adjective) {
  const forms = declineAdjective(adjective, data.declensions);
  const head = GENDERS.map((g) => forms[g].sg[0].text).join(', ');
  const result = entry('Adjektiv', head, adjective.de, {
    table: { art: 'adjective', wort: adjective.id },
    keys: [forms.m.sg[0].text]
  });
  for (const gender of GENDERS) {
    for (const number of NUMBER_IDS) {
      forms[gender][number].forEach((form, i) =>
        addForm(result, form.text, `${caseName(data, i)} ${NUMBER_NAMES[number]} ${GENDER_NAMES[gender]}`)
      );
    }
  }
  return result;
}

function pronounEntry(data, pronoun) {
  const head = PRONOUN_HEADS[pronoun.id] ?? { la: pronoun.title, de: '' };
  const result = entry('Pronomen', head.la, head.de, { table: { art: 'pronoun', wort: pronoun.id } });
  for (const group of pronoun.groups) {
    group.rows.forEach((row, c) =>
      row.forEach((form, column) => {
        const detail =
          pronoun.id === 'personal'
            ? `von „${PERSONAL_WORDS[column]}“`
            : `${group.label} ${GENDER_NAMES[GENDERS[column]]}`;
        addForm(result, form, `${caseName(data, c)} ${detail}`);
      })
    );
  }
  return result;
}

/** Kleine, unveränderliche Wörter, die sonst nirgends stehen. */
function otherEntries(data) {
  const { prepositions, words, wordClasses } = data.vocabulary;
  const plain = (kind, la, de) => {
    const result = entry(kind, la, de, { keys: la.split('/').map((part) => part.trim()) });
    for (const form of result.keys) result.forms.set(form, []);
    return result;
  };
  return [
    ...prepositions.map((p) => plain('Präposition', p.la, `${p.de} (${PREPOSITION_CASES[p.case]})`)),
    ...words
      .filter((w) => w.class === 'adverb' || w.class === 'konjunktion')
      .map((w) => plain(wordClasses.find((c) => c.id === w.class).name, w.la, w.de))
  ];
}

function dictionaryEntry(data, source) {
  const result = entry(source.k, source.la, source.de, { word: hasTables(source) ? source.id : null });
  const head = source.la.split(/[\s,;:(]+/)[0].toLowerCase();
  result.keys = [head];
  result.forms.set(head, []);
  if (source.v) {
    for (const [tense, cells] of Object.entries(source.v.t)) {
      const tenseName = DICTIONARY_TENSES.find((t) => t.id === tense).name;
      cells.forEach((form, i) => form && addForm(result, form, `${data.paradigms.persons[i].name} ${tenseName}`));
    }
    if (source.v.inf) addForm(result, source.v.inf, 'Infinitiv');
    source.v.imp?.forEach((form, i) => addForm(result, form, `Imperativ ${NUMBER_NAMES[NUMBER_IDS[i]]}`));
  }
  if (source.t) {
    for (const number of NUMBER_IDS) {
      source.t[number].forEach((form, i) => form && addForm(result, form, `${caseName(data, i)} ${NUMBER_NAMES[number]}`));
    }
  }
  if (source.g) {
    for (const number of NUMBER_IDS) {
      source.g[number].forEach((row, i) =>
        row.forEach(
          (form, g) =>
            form && addForm(result, form, `${caseName(data, i)} ${NUMBER_NAMES[number]} ${GENDER_NAMES[GENDERS[g]]}`)
        )
      );
    }
  }
  return result;
}

/**
 * Alle nachschlagbaren Wörter. Die geprüften Wörter der App gehen vor; aus dem großen
 * Wörterbuch kommt nur hinzu, was dort noch fehlt.
 */
export function buildLexicon(data, dictionary = null) {
  const own = [
    ...data.verbs.map((v) => verbEntry(data, v)),
    ...data.nouns.map((n) => nounEntry(data, n)),
    ...data.adjectives.map((a) => adjectiveEntry(data, a)),
    ...data.pronouns.map((p) => pronounEntry(data, p)),
    ...otherEntries(data)
  ];
  const known = new Set(own.flatMap((e) => e.keys.map((key) => `${e.kind}|${key}`)));
  const more = (dictionary?.entries ?? [])
    // Einträge mit „pron“ (ego, is, hic …) hat die App schon als eigene Tabellen.
    .filter((source) => !source.pron)
    .map((source) => dictionaryEntry(data, source))
    .filter((e) => !known.has(`${e.kind}|${e.keys[0]}`));
  return [...own, ...more].sort((a, b) => a.la.localeCompare(b.la, 'de'));
}

const startsAnyWord = (text, query) => text.toLowerCase().split(/[\s,;()/.„“]+/).some((w) => w.startsWith(query));

/**
 * Treffer in der Reihenfolge: genau diese lateinische Form (mit Bestimmungen),
 * dann Wörter, die so anfangen – lateinisch oder deutsch.
 */
export function searchLexicon(lexicon, query) {
  const q = query.trim().toLowerCase();
  if (!q) return lexicon.map((e) => ({ entry: e, analyses: [] }));
  const exact = [];
  const rest = [];
  for (const e of lexicon) {
    const analyses = e.forms.get(q);
    if (analyses) exact.push({ entry: e, analyses });
    else if (startsAnyWord(e.la, q) || startsAnyWord(e.de, q)) rest.push({ entry: e, analyses: [] });
  }
  return [...exact, ...rest];
}
