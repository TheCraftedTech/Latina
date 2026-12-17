// Wörterverzeichnis mit allen Formen, damit man auch „amavit“ oder „civium“ nachschlagen kann.
import { conjugate, infinitive, isIrregular, principalParts } from './verbs.js';
import { decline, declineAdjective } from './nouns.js';
import { lexemeForms, declineAdjectiveForms } from './morph/index.js';
import { participleParts, participleForms, TENSE_NAMES } from './morph/tables.js';
import { bare, hasMarks, shown } from '../core/macrons.js';

const GENDER_NAMES = { m: 'maskulin', f: 'feminin', n: 'neutrum' };
const NUMBER_NAMES = { sg: 'Singular', pl: 'Plural' };
const PREPOSITION_CASES = { akk: 'mit Akkusativ', abl: 'mit Ablativ', both: 'mit Akkusativ oder Ablativ' };
const PERSONAL_WORDS = ['ich', 'du', 'wir', 'ihr'];
const PERSON_NAMES = ['1. Person Singular', '2. Person Singular', '3. Person Singular', '1. Person Plural', '2. Person Plural', '3. Person Plural'];
const FULL_CASE_NAMES = ['Nominativ', 'Genitiv', 'Dativ', 'Akkusativ', 'Ablativ', 'Vokativ'];
const PRONOUN_HEADS = {
  personal: { la: 'ego, tū, nōs, vōs', de: 'ich, du, wir, ihr' },
  'is-ea-id': { la: 'is, ea, id', de: 'er, sie, es; dieser, diese, dieses' },
  hic: { la: 'hic, haec, hoc', de: 'dieser, diese, dieses (hier)' }
};
const WORD_KINDS = ['Verb', 'Nomen', 'Adjektiv'];

const headOf = (la) => bare(la.split(/[\s,;:(]+/)[0].toLowerCase());

/** Die geprüften Wörter der App als Stammformen, wie im großen Wörterbuch. */
function curatedEntries(data) {
  const verbs = data.verbs.map((verb) => {
    const first = (tense) => conjugate(verb, data.paradigms, tense)[0].text;
    return {
      id: verb.id,
      kind: 'Verb',
      // Bei „ferre“ und „ire“ gehört das Supinum (latum, itum) zum Merken dazu.
      la: [principalParts(verb, data.paradigms), isIrregular(verb) ? verb.sup : ''].filter(Boolean).join(', '),
      de: verb.de.inf,
      key: bare(first('praesens')),
      lexeme: { type: 'verb', pp: [first('praesens'), infinitive(verb, data.paradigms), first('perfekt'), isIrregular(verb) ? verb.sup ?? '' : ''] }
    };
  });
  const nouns = data.nouns.map((noun) => {
    const genitive = decline(noun, data.declensions).sg[1].text;
    return {
      id: noun.id,
      kind: 'Nomen',
      la: `${noun.nom}, ${genitive} ${noun.gender}.`,
      de: noun.de,
      key: bare(noun.nom.toLowerCase()),
      lexeme: { type: 'noun', pp: [noun.nom, genitive], gender: noun.gender }
    };
  });
  const adjectives = data.adjectives.map((adjective) => {
    const forms = declineAdjective(adjective, data.declensions);
    const pp = ['m', 'f', 'n'].map((g) => forms[g].sg[0].text);
    return {
      id: adjective.id,
      kind: 'Adjektiv',
      la: pp.join(', '),
      de: adjective.de,
      key: bare(pp[0].toLowerCase()),
      lexeme: { type: 'adjective', pp }
    };
  });
  return [...verbs, ...nouns, ...adjectives];
}

function pronounEntries(data) {
  return data.pronouns.map((pronoun) => {
    const head = PRONOUN_HEADS[pronoun.id] ?? {
      la: pronoun.title.split(' (')[0].split(' –')[0],
      de: pronoun.title.match(/\((.*)\)/)?.[1] ?? pronoun.title.split('– ')[1] ?? ''
    };
    return { id: `pronomen-${pronoun.id}`, kind: 'Pronomen', la: shown(head.la), de: head.de, key: headOf(head.la), pronoun };
  });
}

/** Kleine, unveränderliche Wörter, die sonst nirgends stehen. */
function otherEntries(data) {
  const { prepositions, words, wordClasses } = data.vocabulary;
  const plain = (kind, la, de) => ({ kind, la, de, key: headOf(la), extraForms: la.split('/').map((part) => part.trim()) });
  return [
    ...prepositions.map((p) => plain('Präposition', p.la, `${p.de} (${PREPOSITION_CASES[p.case]})`)),
    ...words
      .filter((w) => w.class === 'adverb' || w.class === 'konjunktion')
      .map((w) => plain(wordClasses.find((c) => c.id === w.class).name, w.la, w.de))
  ];
}

/**
 * Alle nachschlagbaren Wörter. Die geprüften Wörter der App gehen vor; aus dem großen
 * Wörterbuch kommt hinzu, was dort fehlt, und für gemeinsame Wörter die vollen Stammformen.
 * „word“ ist die Adresse der Wortseite (null: keine Formentabellen).
 */
export function buildLexicon(data, dictionary = null) {
  const own = [...curatedEntries(data), ...pronounEntries(data), ...otherEntries(data)];
  const byKey = new Map(own.map((entry) => [`${entry.kind}|${entry.key}`, entry]));
  const result = [...own];

  for (const source of dictionary?.entries ?? []) {
    // Pronomen mit eigenen Tabellen (ego, is, hic …) stehen schon da.
    if (source.pron) continue;
    // Die erste Stammform, nicht die Anzeige: bei Verben steht dort der Infinitiv vorn.
    const key = source.pp ? bare(source.pp[0].toLowerCase()) : headOf(source.la);
    const lexeme = source.pp ? source : null;
    const known = byKey.get(`${source.k}|${key}`);
    if (known) {
      known.rank ??= source.r;
      // Aus dem Wörterbuch kommen Supinum und Besonderheiten dazu.
      if (lexeme && WORD_KINDS.includes(source.k)) Object.assign(known, { lexeme, dictionaryId: source.id });
      continue;
    }
    const entry = { id: source.id, kind: source.k, la: source.la, de: source.de, key, rank: source.r, lexeme };
    if (!lexeme) entry.extraForms = [key];
    byKey.set(`${source.k}|${key}`, entry);
    result.push(entry);
  }

  for (const entry of result) {
    entry.word = entry.lexeme || entry.pronoun ? entry.dictionaryId ?? entry.id : null;
  }
  return result.sort((a, b) => a.la.localeCompare(b.la, 'de'));
}

// ---------- alle Formen eines Eintrags ----------

const MOODS = { ind: '', sub: 'Konjunktiv' };
const INFINITIVE_NAMES = ['Präsens Aktiv', 'Perfekt Aktiv', 'Futur Aktiv', 'Präsens Passiv', 'Perfekt Passiv', 'Futur Passiv'];

const join = (cell) => cell?.join('');

/** Ruft add(Form, Bestimmung) für jede Deklinationsform auf. */
function nominalForms(table, add, prefix = '', suffix = '') {
  for (const number of ['sg', 'pl']) {
    table[number].forEach((cell, i) => {
      if (!cell) return;
      // Den Vokativ nur nennen, wenn er anders aussieht als der Nominativ.
      if (i === 5 && join(cell) === join(table[number][0])) return;
      add(join(cell), [prefix, FULL_CASE_NAMES[i], NUMBER_NAMES[number], suffix].filter(Boolean).join(' '));
    });
  }
}

function genderedForms(forms, add, prefix = '') {
  for (const g of ['m', 'f', 'n']) nominalForms(forms[g], add, prefix, GENDER_NAMES[g]);
}

function verbForms(result, add) {
  for (const [key, cells] of Object.entries(result.forms)) {
    const [mood, voice, tense] = key.split('.');
    if (mood !== 'ind' && mood !== 'sub') continue;
    const passive = voice === 'pass' ? 'Passiv' : '';
    cells.forEach((cell, i) => {
      if (cell) add(join(cell), [PERSON_NAMES[i], TENSE_NAMES[tense], MOODS[mood], passive].filter(Boolean).join(' '));
    });
  }
  for (const [voice, suffix] of [['act', ''], ['pass', ' Passiv']]) {
    result.forms[`imp1.${voice}`]?.forEach((cell, i) => cell && add(join(cell), `Imperativ ${NUMBER_NAMES[i ? 'pl' : 'sg']}${suffix}`));
    result.forms[`imp2.${voice}`]?.forEach((cell) => cell && add(join(cell), `Imperativ II${suffix}`));
  }
  result.forms.inf?.forEach((cell, i) => cell && add(join(cell), i ? `Infinitiv ${INFINITIVE_NAMES[i]}` : 'Infinitiv'));
  result.forms.gerund?.forEach((cell, i) => cell && add(join(cell), `Gerundium ${FULL_CASE_NAMES[i + 1]}`));
  result.forms.supine?.forEach((cell) => cell && add(join(cell), 'Supinum'));
  for (const participle of participleParts(result)) {
    genderedForms(participleForms(participle), add, `${participle.title}:`);
    if (participle.id !== 'ppa') continue;
    const adjective = declineAdjectiveForms(participle.pp, { marks: participle.pp.some(hasMarks) });
    add(join(adjective.m.sg[4]), `${participle.title}: Ablativ Singular als Eigenschaftswort`);
  }
}

/** Ruft add(Form, Bestimmung) für jede Form eines Eintrags auf. */
export function entryForms(entry, add) {
  for (const form of entry.extraForms ?? []) add(form, '');
  if (entry.pronoun) {
    const personal = entry.pronoun.id === 'personal';
    for (const group of entry.pronoun.groups) {
      group.rows.forEach((row, c) =>
        row.forEach((form, column) => {
          const detail = personal ? `von „${PERSONAL_WORDS[column]}“` : `${group.label} ${group.columns[column]}`.trim();
          add(form, `${FULL_CASE_NAMES[c]} ${detail}`);
        })
      );
    }
    return;
  }
  if (!entry.lexeme) return;
  const result = lexemeForms(entry.lexeme);
  if (result.type === 'verb') verbForms(result, add);
  else if (result.type === 'noun') nominalForms(result.table, add);
  else {
    genderedForms(result.forms, add);
    const comparison = result.comparison;
    if (comparison?.comparativeForms) genderedForms(comparison.comparativeForms, add, 'Komparativ:');
    if (comparison?.superlativeForms) genderedForms(comparison.superlativeForms, add, 'Superlativ:');
    comparison?.adverbs.forEach((adverb) => adverb && add(adverb, 'Adverb'));
  }
}

const indexes = new WeakMap();

/** Form (klein geschrieben) -> Map(Eintrag -> Bestimmungen). Entsteht beim ersten Suchen. */
function formIndex(lexicon) {
  let index = indexes.get(lexicon);
  if (index) return index;
  index = new Map();
  for (const entry of lexicon) {
    const add = (form, analysis) => {
      // „vestri / vestrum“ sind zwei Formen in einer Zelle.
      for (const part of form.split('/')) {
        const key = bare(part.trim().toLowerCase());
        if (!key || key === '–') continue;
        let hits = index.get(key);
        if (!hits) index.set(key, (hits = new Map()));
        let list = hits.get(entry);
        if (!list) hits.set(entry, (list = []));
        if (analysis && !list.includes(analysis)) list.push(analysis);
      }
    };
    try {
      entryForms(entry, add);
    } catch (error) {
      console.warn(`Formen für ${entry.la} fehlen:`, error.message);
    }
  }
  indexes.set(lexicon, index);
  return index;
}

export const plainText = (text) => text.normalize('NFD').replace(/[̄̆]/g, '').normalize('NFC').trim().toLowerCase();

const startsAnyWord = (text, query) => text.toLowerCase().split(/[\s,;()/.„“]+/).some((w) => w.startsWith(query));
const byFrequency = (a, b) => (a.entry.rank || 9999) - (b.entry.rank || 9999);
const MAX_ANALYSES = 8;

/**
 * Treffer in der Reihenfolge: genau diese lateinische Form (mit Bestimmungen),
 * dann Wörter, die so anfangen – lateinisch oder deutsch.
 */
export function searchLexicon(lexicon, query) {
  const q = plainText(query);
  if (!q) return lexicon.map((entry) => ({ entry, analyses: [] }));
  const found = formIndex(lexicon).get(q) ?? new Map();
  const exact = [...found].map(([entry, analyses]) => ({ entry, analyses: analyses.slice(0, MAX_ANALYSES), exact: true })).sort(byFrequency);
  const rest = lexicon
    .filter((entry) => !found.has(entry) && (startsAnyWord(entry.la, q) || startsAnyWord(entry.de, q)))
    .map((entry) => ({ entry, analyses: [] }))
    .sort(byFrequency);
  return [...exact, ...rest];
}
