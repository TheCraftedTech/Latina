// Das große Formenverzeichnis: über 40 000 Wörter, je Zeile eines.
// Zeile: Art \t Stammformen(,) \t Genus \t Merkmale \t Deutsch \t Ausnahmen(JSON)

import { entryForms } from './lexicon.js';

const KIND_CODES = { Verb: 'V', Nomen: 'N', Adjektiv: 'A' };
const KINDS = Object.fromEntries(Object.entries(KIND_CODES).map(([kind, code]) => [code, kind]));

export function packEntry(entry) {
  const flags = [entry.np ? 'np' : '', entry.pl ? 'pl' : '', entry.name ? 'name' : '', entry.fs ? `fs=${entry.fs}` : ''];
  const fields = [
    KIND_CODES[entry.k],
    entry.pp.join(','),
    (entry.gender ?? '').charAt(0),
    flags.filter(Boolean).join(' '),
    (entry.de ?? '').replace(/\s+/g, ' '),
    entry.x ? JSON.stringify(entry.x) : ''
  ];
  return fields.join('\t').replace(/\t+$/, '');
}

export function unpackEntry(line) {
  const [code, parts, gender, flags, de, exceptions] = line.split('\t');
  const entry = { k: KINDS[code], pp: parts.split(',') };
  if (gender) entry.gender = `${gender}.`;
  for (const flag of flags ? flags.split(' ') : []) {
    const [name, value] = flag.split('=');
    entry[name] = value ?? 1;
  }
  if (de) entry.de = de;
  if (exceptions) entry.x = JSON.parse(exceptions);
  return entry;
}

// ---------- Laden und Suchen ----------

export const BIG_LEXICON_PATH = 'data/lexicon/lexicon.txt';

let loading = null;

/** Lädt das Verzeichnis erst beim ersten Suchen. */
export function loadBigLexicon() {
  loading ??= fetch(BIG_LEXICON_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`${BIG_LEXICON_PATH}: HTTP ${response.status}`);
      return response.text();
    })
    .then(buildIndex)
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

/**
 * Anfang einer Stammform, den alle daraus gebildeten Formen teilen:
 * die Stammform ohne ihre letzten drei Buchstaben (regis -> „re“, amavi -> „am“).
 */
const searchKey = (part) => {
  const word = part.split(' ')[0].toLowerCase();
  return word.slice(0, Math.max(1, word.length - 3));
};

function headline(entry) {
  const parts = entry.pp.filter(Boolean).join(', ');
  return entry.gender && entry.k === 'Nomen' ? `${parts} ${entry.gender}` : parts;
}

export function buildIndex(text) {
  const entries = [];
  const keys = new Map();
  for (const line of text.split('\n')) {
    if (!line) continue;
    const lexeme = unpackEntry(line);
    const entry = { id: `g${entries.length}`, kind: lexeme.k, la: headline(lexeme), de: lexeme.de ?? '', big: true, lexeme };
    entries.push(entry);
    for (const key of new Set(lexeme.pp.filter(Boolean).map(searchKey))) {
      let list = keys.get(key);
      if (!list) keys.set(key, (list = []));
      list.push(entry);
    }
  }
  return { entries, keys };
}

/** Wörter, zu denen diese Form gehören könnte. */
function candidates(index, query) {
  const found = new Set();
  for (let length = 1; length <= query.length; length += 1) {
    for (const entry of index.keys.get(query.slice(0, length)) ?? []) found.add(entry);
  }
  return found;
}

// Gebräuchliche zuerst: mit deutscher Bedeutung, keine Eigennamen, kurzes Stichwort.
const weight = (entry) => (entry.de ? 0 : 2) + (entry.lexeme.name ? 4 : 0);
const byUse = (a, b) => weight(a) - weight(b) || a.lexeme.pp[0].length - b.lexeme.pp[0].length || a.la.localeCompare(b.la, 'de');

/** Alle Wörter, die genau diese Form haben, samt Bestimmung. query ist klein geschrieben. */
export function findForm(index, query) {
  const hits = [];
  for (const entry of candidates(index, query)) {
    const analyses = [];
    let found = false;
    try {
      entryForms(entry, (form, analysis) => {
        if (form.toLowerCase() !== query) return;
        found = true;
        if (analysis && !analyses.includes(analysis)) analyses.push(analysis);
      });
    } catch (error) {
      console.warn(`Formen für ${entry.la} fehlen:`, error.message);
    }
    if (found) hits.push({ entry, analyses: analyses.slice(0, 8), exact: true });
  }
  return hits.sort((a, b) => byUse(a.entry, b.entry));
}

/** Wörter, deren erste oder zweite Stammform so beginnt. */
export function findStart(index, query, limit = 40) {
  if (query.length < 2) return [];
  const starts = (part) => part?.toLowerCase().startsWith(query);
  return index.entries.filter((e) => starts(e.lexeme.pp[0]) || starts(e.lexeme.pp[1])).sort(byUse).slice(0, limit);
}

/** Wörter, deren deutsche Bedeutung dieses Wort enthält. */
export function findGerman(index, query, limit = 40) {
  if (query.length < 3) return [];
  return index.entries
    .filter((e) => e.de && e.de.toLowerCase().split(/[\s,;()/.„“-]+/).includes(query))
    .sort(byUse)
    .slice(0, limit);
}
